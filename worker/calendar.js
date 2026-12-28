const google = 'https://www.googleapis.com/auth/calendar.freebusy'
const ms = 'https://login.microsoftonline.com/common/oauth2/v2.0/'
const encode = new TextEncoder()
function config(env, name) {
  const g = name === 'Google'
  if (!g && name !== 'Outlook') throw Error()
  const client_id = g ? env.GOOGLE_ID : env.OUTLOOK_ID
  const client_secret = g ? env.GOOGLE_SECRET : env.OUTLOOK_SECRET
  if (!client_id || !client_secret || !env.CALENDAR_KEY) throw Error()
  return {
    client_id,
    client_secret,
    scope: g ? google : 'offline_access https://graph.microsoft.com/Calendars.ReadBasic',
    authorize: g ? 'https://accounts.google.com/o/oauth2/v2/auth' : ms + 'authorize',
    token: g ? 'https://oauth2.googleapis.com/token' : ms + 'token',
  }
}
async function crypt(env, name, input, decrypt = false) {
  const key = await crypto.subtle.importKey(
    'raw',
    Uint8Array.from(atob(env.CALENDAR_KEY), (c) => c.charCodeAt(0)),
    'AES-GCM',
    false,
    ['encrypt', 'decrypt'],
  )
  const bytes = decrypt ? Uint8Array.from(atob(input), (c) => c.charCodeAt(0)) : encode.encode(input)
  const iv = decrypt ? bytes.slice(0, 12) : crypto.getRandomValues(new Uint8Array(12))
  const opts = { name: 'AES-GCM', iv, additionalData: encode.encode(env.KEY_HASH + name) }
  if (decrypt) return new TextDecoder().decode(await crypto.subtle.decrypt(opts, key, bytes.slice(12)))
  return btoa(
    String.fromCharCode(...iv, ...new Uint8Array(await crypto.subtle.encrypt(opts, key, bytes))),
  )
}
async function json(url, options) {
  const result = await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(10000) })
  if (!result.ok) throw Error()
  return result.json()
}
async function exchange(env, name, fields) {
  const { client_id, client_secret, token } = config(env, name)
  return json(token, {
    method: 'POST',
    body: new URLSearchParams({ client_id, client_secret, ...fields }),
  })
}
export async function callback(env, url) {
  const state = url.searchParams.get('state'),
    code = url.searchParams.get('code')
  if (!state || !code) throw Error()
  const grant = await env.DB.prepare(
    'DELETE FROM cal_pending WHERE state=? AND owner=? AND expires>unixepoch() RETURNING provider, verifier',
  )
    .bind(state, env.KEY_HASH)
    .first()
  if (!grant) throw Error()
  const name = grant.provider
  const data = await exchange(env, name, {
    code,
    grant_type: 'authorization_code',
    redirect_uri: url.origin + '/calendar/callback',
    code_verifier: grant.verifier,
  })
  if (!data.refresh_token) throw Error()
  await env.DB.prepare('INSERT OR REPLACE INTO cal_tokens(provider,owner,value) VALUES(?,?,?)')
    .bind(name, env.KEY_HASH, await crypt(env, name, data.refresh_token))
    .run()
}
export async function calendar(env, url, body) {
  const db = env.DB,
    name = body.provider
  if (body.action === 'connect') {
    const { authorize, client_id, scope } = config(env, name)
    const state = crypto.randomUUID(),
      verifier = crypto.randomUUID() + crypto.randomUUID()
    const challenge = btoa(
      String.fromCharCode(
        ...new Uint8Array(await crypto.subtle.digest('SHA-256', encode.encode(verifier))),
      ),
    )
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replaceAll('=', '')
    await db
      .prepare(
        'INSERT OR REPLACE INTO cal_pending(provider,owner,state,verifier,expires) VALUES(?,?,?,?,unixepoch()+600)',
      )
      .bind(name, env.KEY_HASH, state, verifier)
      .run()
    return {
      url:
        authorize +
        '?' +
        new URLSearchParams({
          client_id,
          scope,
          response_type: 'code',
          redirect_uri: url.origin + '/calendar/callback',
          state,
          code_challenge: challenge,
          code_challenge_method: 'S256',
          ...(name === 'Google' ? { access_type: 'offline', prompt: 'consent' } : {}),
        }),
    }
  }
  if (body.action === 'disconnect') {
    await db.batch(
      ['cal_tokens', 'cal_pending'].map((t) =>
        db.prepare('DELETE FROM ' + t + ' WHERE provider=? AND owner=?').bind(name, env.KEY_HASH),
      ),
    )
    return {}
  }
  const rows = (
    await db.prepare('SELECT provider,value FROM cal_tokens WHERE owner=?').bind(env.KEY_HASH).all()
  ).results
  const start = new Date().toISOString(),
    end = new Date(Date.now() + 86400000).toISOString()
  return Promise.all(
    rows.map(async ({ provider, value }) => {
      try {
        const data = await exchange(env, provider, {
          grant_type: 'refresh_token',
          refresh_token: await crypt(env, provider, value, true),
        })
        if (data.refresh_token)
          await db
            .prepare('UPDATE cal_tokens SET value=? WHERE provider=? AND value=?')
            .bind(await crypt(env, provider, data.refresh_token), provider, value)
            .run()
        const headers = { Authorization: 'Bearer ' + data.access_token }
        if (provider === 'Google') {
          const r = await json('https://www.googleapis.com/calendar/v3/freeBusy', {
            method: 'POST',
            headers: { ...headers, 'Content-Type': 'application/json' },
            body: JSON.stringify({ timeMin: start, timeMax: end, items: [{ id: 'primary' }] }),
          })
          if (r.calendars.primary.errors?.length) throw Error()
          return { provider, busy: r.calendars.primary.busy }
        }
        const r = await json(
          'https://graph.microsoft.com/v1.0/me/calendarView?' +
            new URLSearchParams({
              startDateTime: start,
              endDateTime: end,
              $select: 'start,end,showAs,isCancelled',
              $top: '500',
            }),
          { headers },
        )
        if (r['@odata.nextLink']) throw Error()
        return {
          provider,
          busy: r.value
            .filter((e) => !e.isCancelled && e.showAs !== 'free')
            .map((e) => ({ start: e.start.dateTime + 'Z', end: e.end.dateTime + 'Z' })),
        }
      } catch {
        return { provider, error: true }
      }
    }),
  )
}
