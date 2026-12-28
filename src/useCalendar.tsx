import { useState, useEffect } from 'react'
import { settings } from './cloud'
type Account = { provider: string; busy?: { start: string; end: string }[]; error?: boolean }
async function request(action: string, provider?: string) {
  const pair = settings()
  if (!pair) throw Error()
  const res = await fetch('https://' + pair.host + '/calendar', {
    method: 'POST',
    redirect: 'error',
    credentials: 'omit',
    headers: { Authorization: 'Bearer ' + pair.key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, provider }),
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw Error()
  return res.json()
}
export function useCalendar(enabled: boolean, now: Date) {
  const configured = import.meta.env.VITE_LUUP_CALENDARS === 'true'
  enabled = enabled && configured
  const [accounts, set] = useState<Account[]>([]),
    [status, note] = useState(''),
    [revision, reload] = useState(0)
  useEffect(() => {
    if (!enabled) {
      set([])
      return
    }
    let live = true,
      at = 0
    async function read() {
      if (document.hidden || Date.now() - at < 60000) return
      at = Date.now()
      try {
        const rows: Account[] = await request('read')
        if (live) {
          set(rows)
          note(rows.some((x) => x.error) ? 'Calendar unavailable · check connection' : '')
        }
      } catch {
        if (live) {
          set([])
          note('Calendar unavailable · using Luup schedule')
        }
      }
    }
    void read()
    const timer = setInterval(read, 900000)
    document.addEventListener('visibilitychange', read)
    return () => {
      live = false
      clearInterval(timer)
      document.removeEventListener('visibilitychange', read)
    }
  }, [enabled, revision])
  async function change(provider: string, connected: boolean) {
    try {
      const data = await request(connected ? 'disconnect' : 'connect', provider)
      if (!connected) {
        const url = new URL(data.url)
        if (
          url.origin !==
          (provider === 'Google' ? 'https://accounts.google.com' : 'https://login.microsoftonline.com')
        )
          throw Error()
        window.location.assign(url.href)
      } else reload((x) => x + 1)
    } catch {
      note('Could not update calendar. Check provider setup and connection.')
    }
  }
  const busy = accounts.flatMap((x) => x.busy ?? []).filter((b) => Date.parse(b.end) > now.getTime())
  const gap = Math.min(
    Infinity,
    ...busy.map((b) => Math.max(0, Math.floor((Date.parse(b.start) - now.getTime()) / 60000))),
  )
  return {
    gap,
    status,
    controls: !configured ? null : (
      <>
        <h3>Calendars</h3>
        {!enabled ? (
          'Pair your personal planner to use calendars.'
        ) : (
          <>
            <p>Use busy times from your primary calendars. Event titles stay private.</p>
            {['Google', 'Outlook'].map((name) => {
              const linked = accounts.some((a) => a.provider === name)
              return linked || (location.protocol === 'https:' && location.hostname !== 'localhost') ? (
                <button key={name} onClick={() => change(name, linked)}>
                  {linked ? 'Disconnect' : 'Connect'} {name}
                </button>
              ) : (
                <p key={name}>Connect {name} in Luup on the web.</p>
              )
            })}
            <button onClick={() => reload((x) => x + 1)}>Refresh availability</button>
            {status}
          </>
        )}
      </>
    ),
  }
}
