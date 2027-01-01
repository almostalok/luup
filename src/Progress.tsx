import { DayDial } from './Home'
import { Anatomy } from './BodyPreview'
import { Orbit } from './Orbit'
import { SquareCheck, Activity, Clock3 } from './icons'
import { useState, useMemo } from 'react'
import { uid, label, shift, clock, isDate, type Context } from './model'
import {
  running,
  categories,
  defaults,
  createSnapshot,
  score,
  history,
  type Discipline,
  type Snapshot,
  type Goal,
} from './discipline'
import { Modal } from './ui'

function useRecord({ p, today, update, now }: Context) {
  const d = useMemo(() => p.discipline ?? defaults(today), [p.discipline, today])
  const s = d.ledger[today] ?? createSnapshot(p, d, today)
  const save = (patch: Partial<Discipline>) =>
    update({
      discipline: { ...d, ledger: d.ledger[today] ? d.ledger : { ...d.ledger, [today]: s }, ...patch },
    })
  const log = (patch: Partial<Snapshot>) =>
    save({ ledger: { ...d.ledger, [today]: { ...s, ...patch } } })
  const goal = (key: string, patch: Partial<Goal>) =>
    log({ goals: { ...s.goals, [key]: { ...s.goals[key], ...patch } } })
  const minutes = running(p, d.zone, today, now.getTime())
  const live =
    minutes && s.goals.focus
      ? {
          ...s,
          goals: { ...s.goals, focus: { ...s.goals.focus, amount: s.goals.focus.amount + minutes } },
        }
      : s
  return { d, s, save, log, goal, live }
}
const pct = (n: number | null) => (n === null ? '—' : Math.round(n) + '%')
function Gauge({ s }: { s: Snapshot }) {
  return <Orbit value={score(s).value} rest={s.rest} />
}
export function ScoreCard(ctx: Context) {
  const { live, save, goal } = useRecord(ctx)
  const current = ctx.date === ctx.today
  const snap = current ? live : ctx.p.discipline?.ledger[ctx.date]
  const [breakdown, showScore] = useState(false)
  const ask = current && Object.entries(live.goals).find(([, g]) => g.pending)
  return (
    <section className="score-card clarity">
      {snap ? (
        <button className="dial-link" title="Open discipline progress" onClick={() => showScore(true)}>
          {ctx.p.workspace.order.length ? (
            <Gauge s={snap} />
          ) : (
            <DayDial value={score(snap).value} rest={snap.rest} />
          )}
        </button>
      ) : (
        <button onClick={() => ctx.openDay(ctx.today)}>View today’s discipline ↗</button>
      )}
      {breakdown && snap && (
        <Modal title="Discipline" close={() => showScore(false)}>
          <p>
            {snap.rest
              ? 'Rest day'
              : score(snap).value === null
                ? 'No commitments'
                : 'Points earned today'}
          </p>
          {categories.map((c) => {
            const rows = score(snap).points.filter((r) => r.category === c)
            return rows.length ? (
              <div key={c} className="row score-detail">
                <span>{c}</span>
                <strong>
                  {Math.round(rows.reduce((n, r) => n + r.earned, 0))} /{' '}
                  {Math.round(rows.reduce((n, r) => n + r.max, 0))}
                </strong>
              </div>
            ) : null
          })}
          <button className="primary" onClick={() => ctx.navigate?.('Progress')}>
            View progress
          </button>
        </Modal>
      )}
      {current && !ctx.p.discipline ? (
        <button className="pill" onClick={() => save({})}>
          Start tracking today
        </button>
      ) : (
        ask && (
          <div className="decision">
            <span>Count “{ask[1].title}”?</span>
            <button onClick={() => goal(ask[0], { enabled: true, pending: false })}>Count</button>
            <button onClick={() => goal(ask[0], { pending: false })}>Skip</button>
          </div>
        )
      )}
    </section>
  )
}
export function Horizon(ctx: Context) {
  return (
    <section className="horizon">
      <div className="horizon-track">
        {Array.from({ length: 14 }, (_, i) => shift(ctx.date, i))
          .filter(isDate)
          .map((date) => (
            <button
              key={date}
              aria-current={date === ctx.date ? 'date' : undefined}
              title={'Plan ' + date}
              onClick={() => ctx.openDay(date)}
            >
              <span>{date === ctx.today ? 'Today' : label(date, { weekday: 'short' })}</span>
              <strong>{Number(date.slice(-2))}</strong>
              <small>{'•'.repeat(Math.min(5, ctx.p.days[date]?.tasks.length ?? 0))}</small>
            </button>
          ))}
      </div>
    </section>
  )
}
export function Routines(ctx: Context) {
  const { live, goal } = useRecord(ctx)
  const current = ctx.date === ctx.today,
    day = current ? live : ctx.p.discipline?.ledger[ctx.date]
  const rows = Object.entries(day?.goals ?? {}).filter(([, g]) => g.category === 'Routines' && !g.moved)
  return (
    <section className="clarity routines">
      <button className="ctitle" onClick={() => ctx.navigate?.('Progress')}>
        <SquareCheck size={17} /> Daily routines ↗{' '}
        <small>
          {rows.filter(([, g]) => g.amount).length} / {rows.length}
        </small>
      </button>
      {rows.map(([key, g]) => (
        <button
          className="ritual"
          key={key}
          disabled={!current}
          aria-pressed={!!g.amount}
          onClick={() => goal(key, { amount: +!g.amount })}
        >
          <i>{g.amount ? '✓' : ''}</i>
          {g.title}
          <small>
            {g.rest
              ? 'Rest'
              : (g.period ??
                ctx.p.discipline?.steps.find((x) => 's:' + x.id === key)?.period ??
                (key < 's:step-3' ? 'Morning' : 'Evening'))}
          </small>
        </button>
      ))}
      {!rows.length && <p>No routines recorded for this date.</p>}
    </section>
  )
}

const exerciseGroups: [RegExp, string][] = [
  [/\b(bench press|chest press|push[ -]?ups?|chest fly|pec deck)\b/i, 'chest'],
  [/\b(overhead press|shoulder press|lateral raises?|front raises?|military press)\b/i, 'shoulders'],
  [/\b(bicep[s]? curls?|hammer curls?|preacher curls?)\b/i, 'arms'],
  [/\b(squats?|lunges?|leg press|step[ -]?ups?)\b/i, 'thighs glutes'],
  [/\b(leg extensions?)\b/i, 'thighs'],
  [/\b(calf raises?)\b/i, 'calves'],
  [/\b(crunch(es)?|planks?|sit[ -]?ups?)\b/i, 'core'],
  [/\b(pull[ -]?ups?|lat pull[ -]?downs?|barbell rows?|cable rows?)\b/i, 'back'],
  [/\b(hip thrusts?|glute bridges?)\b/i, 'glutes'],
]
function targets(title: string) {
  return exerciseGroups.find(([pattern]) => pattern.test(title))?.[1] ?? ''
}
export function Training(ctx: Context & { standalone?: boolean }) {
  const { d, s, save, log } = useRecord(ctx),
    w = d.workout

  const [draft, edit] = useState<typeof w | null>(null)
  const [picked, select] = useState('')
  const [expanded, expand] = useState(false)
  const chosen = w.exercises.find((x) => x.id === picked && targets(x.title))
  const groups = (chosen ? [chosen] : w.exercises)
    .map((x) => targets(x.title))
    .filter(Boolean)
    .join(' ')
  const muscles = [...new Set(groups.split(' ').filter(Boolean))]
  const current = ctx.date === ctx.today
  return (
    <section className="clarity training" data-expanded={expanded}>
      <button className="ctitle" title="Edit workout" onClick={() => edit(w)}>
        <Activity size={17} />
        {w.title} ↗ <small>{clock(w.time)}</small>
      </button>
      <div className="anatomy">
        {ctx.glass ? <Anatomy groups={muscles.join(' ')} /> : <div>Strength training</div>}
        <div className="lifts">
          {!ctx.standalone && !ctx.p.workspace.order.length && (
            <div className="routine-summary">
              <b>Workout</b>
              <button onClick={() => edit(w)}>{w.title}</button>
              <small>{muscles.join(' · ') || w.exercises.length + ' exercises'}</small>
              <button className="start-lifts" aria-expanded={expanded} onClick={() => expand(!expanded)}>
                {expanded ? 'Back' : !current ? 'View' : s.workout ? 'Logged ✓' : 'Start'}
              </button>
            </div>
          )}
          {w.exercises.map((x) => (
            <button
              key={x.id}
              className="lift"
              disabled={!ctx.glass || !targets(x.title)}
              aria-pressed={chosen?.id === x.id}
              title={
                ctx.glass && targets(x.title)
                  ? chosen?.id === x.id
                    ? 'Show all exercises'
                    : 'Highlight ' + targets(x.title)
                  : undefined
              }
              onClick={() => select(chosen?.id === x.id ? '' : x.id)}
            >
              {x.title}
              <small>
                {x.sets} sets × {x.reps} reps
              </small>
            </button>
          ))}
          {current ? (
            <button
              className="pill"
              aria-pressed={!!s.workout}
              onClick={() => log({ workout: !s.workout })}
            >
              {s.workout ? 'Logged ✓' : 'Log workout'}
            </button>
          ) : (
            <small>{d.ledger[ctx.date]?.workout ? 'Logged' : 'No log'}</small>
          )}
        </div>
      </div>
      {draft && (
        <Modal title="Edit workout" close={() => edit(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              save({ workout: draft })
              edit(null)
            }}
          >
            <label>
              Workout
              <input
                required
                pattern=".*\S.*"
                value={draft.title}
                onChange={(e) => edit({ ...draft, title: e.target.value })}
              />
            </label>
            <label>
              Time
              <input
                type="time"
                required
                value={draft.time}
                onChange={(e) => edit({ ...draft, time: e.target.value })}
              />
            </label>
            {draft.exercises.map((x) => {
              const patch = (change: Partial<typeof x>) =>
                edit({
                  ...draft,
                  exercises: draft.exercises.map((y) => (x === y ? { ...x, ...change } : y)),
                })
              return (
                <div className="exercise" key={x.id}>
                  <label>
                    Exercise
                    <input
                      required
                      pattern=".*\S.*"
                      value={x.title}
                      onChange={(e) => patch({ title: e.target.value })}
                    />
                  </label>
                  {(['sets', 'reps'] as const).map((k) => (
                    <label key={k}>
                      {k}
                      <input
                        required
                        type="number"
                        min="1"
                        max={k === 'sets' ? 99 : 999}
                        value={x[k] || ''}
                        onChange={(e) => patch({ [k]: +e.target.value })}
                      />
                    </label>
                  ))}
                  <button
                    type="button"
                    aria-label={'Remove ' + x.title}
                    onClick={() => edit({ ...draft, exercises: draft.exercises.filter((y) => y !== x) })}
                  >
                    ×
                  </button>
                </div>
              )
            })}
            <button
              type="button"
              className="secondary"
              onClick={() =>
                edit({
                  ...draft,
                  exercises: [...draft.exercises, { id: uid(), title: '', sets: 3, reps: 8 }],
                })
              }
            >
              Add exercise
            </button>
            <button className="primary">Save workout</button>
          </form>
        </Modal>
      )}
    </section>
  )
}
function RoutineEditor({ d, save }: { d: Discipline; save: (p: Partial<Discipline>) => void }) {
  const [period, set] = useState<'Morning' | 'Evening'>('Morning')
  return (
    <section className="clarity">
      <h2>Routine builder</h2>
      <p>Choose your wake-up and wind-down steps. Excuse removed commitments below.</p>
      {d.steps.map((x) => (
        <div className="rule" key={x.id}>
          <strong>{x.title}</strong>
          <button
            onClick={() =>
              save({
                steps: d.steps.map((y) =>
                  x === y ? { ...x, period: x.period === 'Morning' ? 'Evening' : 'Morning' } : y,
                ),
              })
            }
          >
            {x.period} ⇄
          </button>
          <button
            aria-label={'Remove ' + x.title}
            onClick={() => save({ steps: d.steps.filter((y) => x !== y) })}
          >
            Remove
          </button>
          <div className="weekdays">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day, i) => (
              <button
                key={day}
                aria-label={day + ' · ' + x.title}
                aria-pressed={x.weekdays.includes(i)}
                onClick={() =>
                  save({
                    steps: d.steps.map((y) =>
                      x === y
                        ? {
                            ...x,
                            weekdays: x.weekdays.includes(i)
                              ? x.weekdays.filter((n) => n !== i)
                              : [...x.weekdays, i],
                          }
                        : y,
                    ),
                  })
                }
              >
                {day}
              </button>
            ))}
          </div>
        </div>
      ))}
      <form
        className="rule"
        onSubmit={(e) => {
          e.preventDefault()
          const field = e.currentTarget.elements.namedItem('step') as HTMLInputElement
          if (field.value.trim()) {
            save({
              steps: [
                ...d.steps,
                {
                  id: uid(),
                  title: field.value.trim(),
                  period,
                  importance: 2,
                  weekdays: [0, 1, 2, 3, 4, 5, 6],
                },
              ],
            })
            field.value = ''
          }
        }}
      >
        <input name="step" placeholder="New routine step" required />
        <select
          value={period}
          aria-label="Period"
          onChange={(e) => set(e.target.value as typeof period)}
        >
          <option>Morning</option>
          <option>Evening</option>
        </select>
        <button className="pill">Add step</button>
      </form>
    </section>
  )
}

function Analytics({
  d,
  today,
  save,
}: {
  d: Discipline
  today: string
  save: (p: Partial<Discipline>) => void
}) {
  const [range, setRange] = useState(30),
    [selected, select] = useState('')
  const { data, stats } = useMemo(() => history(d, today), [d, today])
  const trend = data.slice(-range),
    day = d.ledger[selected] ?? d.ledger[today]
  const { points } = score(day)
  const records = [...stats].sort((a, b) => b[1].miss - a[1].miss)
  const candidate = records.find(
    ([key, r]) =>
      r.miss >= 2 &&
      d.steps.some(
        (x) =>
          's:' + x.id === key &&
          x.weekdays.length > 0 &&
          r.missed.filter((date) => d.ledger[date].goals[key]?.period === x.period).length >= 2,
      ) &&
      !d.dismissed.some((x) => x.id === key + r.missed.at(-1)),
  )
  const step = d.steps.find((x) => 's:' + x.id === candidate?.[0])
  const [custom, adjust] = useState('')
  const best = (n: number) => {
    let high = -1
    for (let i = n; i <= data.length; i++) {
      const samples = data.slice(i - n, i).filter((x) => x.value !== null)
      if (samples.length)
        high = Math.max(high, samples.reduce((a, b) => a + (b.value ?? 0), 0) / samples.length)
    }
    return high < 0 ? '—' : pct(high)
  }
  return (
    <>
      <section className="clarity trend">
        <h2>Consistency</h2>
        <div className="rule">
          {[7, 30, 90].map((n) => (
            <button
              key={n}
              aria-pressed={range === n}
              onClick={() => {
                setRange(n)
                select('')
              }}
            >
              {n} days
            </button>
          ))}
        </div>
        <svg viewBox="0 0 320 95" aria-label="Discipline trend" role="img">
          <path d="M5 5H315M5 45H315M5 85H315" stroke="currentColor" opacity=".14" />
          {trend.map(({ date, value }, i) => {
            const gap = 310 / (range - 1),
              x = 5 + i * gap,
              prev = trend[i - 1]?.value
            return value === null ? null : (
              <g key={date}>
                {prev != null && (
                  <line
                    x1={x - gap}
                    y1={85 - 0.8 * prev}
                    x2={x}
                    y2={85 - 0.8 * value}
                    stroke="var(--accent)"
                    strokeWidth="2"
                  />
                )}
                <circle cx={x} cy={85 - 0.8 * value} r={range > 30 ? 1.5 : 3} fill="currentColor" />
              </g>
            )
          })}
        </svg>
        <div className="heat">
          {trend.map((x) => (
            <button
              key={x.date}
              title={x.date + ' · ' + pct(x.value)}
              aria-label={Number(x.date.slice(-2)) + ' · ' + x.date + ' · ' + pct(x.value)}
              aria-pressed={x.date === (selected || today)}
              onClick={() => select(x.date)}
              style={{
                background:
                  x.value === null
                    ? '#8884'
                    : 'color-mix(in srgb,var(--accent) ' + (15 + x.value * 0.85) + '%,transparent)',
              }}
            >
              {Number(x.date.slice(-2))}
            </button>
          ))}
        </div>
        <h3>
          {selected || today} · {pct(score(day).value)} {day.rest ? '· Rest' : ''}
        </h3>
        {categories.map((c) => {
          const rows = points.filter((x) => x.category === c),
            max = rows.reduce((a, x) => a + x.max, 0),
            earned = rows.reduce((a, x) => a + x.earned, 0)
          return (
            <div className="rule" key={c}>
              <strong>{c}</strong>
              <progress max={max || 1} value={earned} />
              {earned.toFixed(1)} / {max.toFixed(1)}
            </div>
          )
        })}
        <p>
          Best 7 days {best(7)} · Best 30 days {best(30)}
        </p>
      </section>
      <section className="clarity">
        <h2>Discipline coach</h2>
        {candidate && step ? (
          <>
            <p>
              “{step.title}” was missed on {candidate[1].miss} scheduled days including{' '}
              {candidate[1].missed.slice(-2).join(' and ')}. From tomorrow, try the{' '}
              {step.period === 'Morning' ? 'evening' : 'morning'}.
            </p>
            <div className="rule">
              <select
                aria-label="Adjust suggestion"
                value={custom || (step.period === 'Morning' ? 'Evening' : 'Morning')}
                onChange={(e) => adjust(e.target.value)}
              >
                <option>Morning</option>
                <option>Evening</option>
              </select>
              <button
                className="pill"
                disabled={custom === step.period}
                onClick={() => {
                  save({
                    steps: d.steps.map((x) =>
                      x === step
                        ? {
                            ...x,
                            period: (custom ||
                              (step.period === 'Morning' ? 'Evening' : 'Morning')) as typeof step.period,
                          }
                        : x,
                    ),
                    dismissed: [...d.dismissed, { id: candidate[0] + candidate[1].missed.at(-1) }],
                  })
                  adjust('')
                }}
              >
                Apply
              </button>
              <button
                onClick={() =>
                  save({
                    dismissed: [...d.dismissed, { id: candidate[0] + candidate[1].missed.at(-1) }],
                  })
                }
              >
                Dismiss
              </button>
            </div>
          </>
        ) : (
          <p>No changes suggested. Repeated missed routines will appear here for review.</p>
        )}
        <h3>Streaks & recovery</h3>
        <p>Current / best · missed days · average return after a miss</p>
        {records.map(([k, r]) => (
          <div className="rule" key={k}>
            <strong>
              {r.name}
              <small>
                {r.total ? pct((100 * (r.total - r.miss)) / r.total) : '—'} · {r.total} eligible
              </small>
            </strong>
            {r.run} / {r.best} · {r.miss} missed ·{' '}
            {r.recoveries.length
              ? (r.recoveries.reduce((a, b) => a + b, 0) / r.recoveries.length).toFixed(1) + ' days'
              : '—'}
          </div>
        ))}
        <p>
          {data.filter((x) => d.ledger[x.date].workout).length} workouts logged since {d.start}
        </p>
      </section>
    </>
  )
}
export function Progress(ctx: Context) {
  const { d, live, goal, log, save } = useRecord(ctx)
  const { points } = score(live)
  const [tab, set] = useState('Overview')
  return (
    <div className="progress-view">
      <h2>Progress</h2>
      <div className="clarity subnav">
        {['Overview', 'Commitments', 'Routines', 'Scoring'].map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => set(t)}>
            {t}
          </button>
        ))}
      </div>
      {!ctx.p.discipline && (
        <section className="clarity">
          <h2>Preview your score</h2>
          <p>
            Tracking begins when you start, log a routine or workout, or change a setting. Earlier days
            stay unscored.
          </p>
          <button className="pill" onClick={() => save({})}>
            Start tracking today
          </button>
        </section>
      )}
      <div className="progress-grid">
        {tab === 'Overview' && (
          <>
            <div className="clarity score-card">
              <Gauge s={live} />
              <button className="pill" onClick={() => set('Commitments')}>
                Review today
              </button>
            </div>
            <Analytics
              d={{ ...d, ledger: { ...d.ledger, [ctx.today]: live } }}
              today={ctx.today}
              save={save}
            />
          </>
        )}
        {tab === 'Commitments' && (
          <section className="clarity span">
            <div className="rule">
              <h2>Today · {pct(score(live).value)}</h2>
              <small>
                {live.rest ? 'After resuming' : 'With rest'} ·{' '}
                {pct(score({ ...live, rest: !live.rest }).value)}
              </small>
              <button className="pill" onClick={() => log({ rest: !live.rest })}>
                {live.rest ? 'Resume day' : 'Rest today'}
              </button>
            </div>
            <p>
              Rest keeps your logs and excludes unfinished commitments. Only full completion advances a
              streak. Moved tasks still count until excused.
            </p>
            {Object.entries(live.goals).map(([key, g]) => {
              const row = points.find((x) => x.key === key)
              return (
                <div className="rule" key={key}>
                  <strong>
                    {g.title}
                    {g.moved ? ' · moved' : ''}
                    <small>
                      {g.category} · {Math.floor(g.amount)}/{g.target}
                      {row
                        ? ' · ' + row.earned.toFixed(1) + ' pts · ' + row.left.toFixed(1) + ' left'
                        : ' · excluded'}
                    </small>
                  </strong>
                  <select
                    aria-label={'Importance of ' + g.title}
                    value={g.importance}
                    onChange={(e) => {
                      const importance = +e.target.value
                      save({
                        rules: { ...d.rules, [key]: { importance, enabled: true } },
                        ledger: {
                          ...d.ledger,
                          [ctx.today]: {
                            ...live,
                            goals: { ...live.goals, [key]: { ...g, importance } },
                          },
                        },
                      })
                    }}
                  >
                    <option value="3">Essential ×3</option>
                    <option value="2">Normal ×2</option>
                    <option value="1">Optional ×1</option>
                  </select>
                  <button onClick={() => goal(key, { enabled: !g.enabled, pending: false })}>
                    {g.enabled ? 'Exclude' : 'Count'}
                  </button>
                  {g.pending ? (
                    <button onClick={() => goal(key, { pending: false })}>Skip</button>
                  ) : (
                    g.enabled && (
                      <button onClick={() => goal(key, { rest: !g.rest })}>
                        {g.rest ? 'Restore' : g.moved ? 'Excuse' : 'Rest'} ·{' '}
                        {pct(
                          score({ ...live, goals: { ...live.goals, [key]: { ...g, rest: !g.rest } } })
                            .value,
                        )}
                      </button>
                    )
                  )}
                </div>
              )
            })}
          </section>
        )}
        {tab === 'Routines' && (
          <>
            <Routines {...ctx} date={ctx.today} />
            <RoutineEditor d={d} save={save} />
          </>
        )}
        {tab === 'Scoring' && (
          <section className="clarity span">
            <h2>Category weights</h2>
            <p>
              Effective tomorrow in {d.zone}. Active weights are normalized to 100 points. Set zero to
              exclude a category.
            </p>
            {categories.map((c) => (
              <label className="rule" key={c}>
                <strong>{c}</strong>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={d.weights[c]}
                  onChange={(e) => save({ weights: { ...d.weights, [c]: +e.target.value } })}
                />
                {d.weights[c]}
              </label>
            ))}
            <label className="rule">
              Daily focus minutes
              <input
                type="number"
                min="1"
                max="1440"
                defaultValue={d.minutes}
                onBlur={(e) => {
                  if (e.target.value && e.target.validity.valid) save({ minutes: +e.target.value })
                  else e.target.value = String(d.minutes)
                }}
              />
            </label>
            <p>
              Importance changes apply immediately and repeat for recurring items. Exclude and rest apply
              today only.
            </p>
          </section>
        )}
      </div>
    </div>
  )
}

export function DeepWork(ctx: Context) {
  const { live, d } = useRecord(ctx)
  const day = ctx.today === ctx.date ? live : d.ledger[ctx.date]
  const amount = Math.floor(day?.goals.focus?.amount ?? 0)
  const target = day?.goals.focus?.target ?? d.minutes
  const task = ctx.date === ctx.today ? ctx.p.focus?.active?.title : undefined
  return (
    <section className="deep-work clarity">
      <h2 className="ctitle">
        <Clock3 size={17} /> Deep work
      </h2>
      <div>
        <svg viewBox="0 0 110 110" role="img" aria-label={amount + ' of ' + target + ' minutes'}>
          <circle cx="55" cy="55" r="48" stroke="#fff2" strokeWidth="6" fill="none" />
          <circle
            cx="55"
            cy="55"
            r="41"
            stroke="#fff6"
            strokeWidth="3"
            strokeDasharray="1 3"
            fill="none"
          />
          <circle
            cx="55"
            cy="55"
            r="48"
            stroke="var(--accent)"
            strokeWidth="6"
            fill="none"
            strokeLinecap="round"
            transform="rotate(-90 55 55)"
            pathLength="100"
            strokeDasharray={Math.min(100, (amount * 100) / target) + ' 100'}
          />
          <g textAnchor="middle" fill="currentColor">
            <text x="55" y="57" fontSize={amount >= 1000 ? 18 : 25}>
              {amount}
            </text>
            <text x="55" y="72" fontSize="9">
              OF {target} MIN
            </text>
          </g>
        </svg>
        <div>
          <button
            className="focus-jump"
            onClick={() => {
              const control = document.querySelector<HTMLElement>('.founder .daily-goal')
              control?.focus({ preventScroll: true })
              control?.scrollIntoView({ block: 'center' })
            }}
          >
            {task || ctx.day.goal || 'Plan focus'} ↘
          </button>
          <button className="pill" onClick={() => ctx.navigate?.('Projects')}>
            Projects ↗
          </button>
        </div>
      </div>
    </section>
  )
}
