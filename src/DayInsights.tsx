import { useState, useId } from 'react'
import { dateKey, due, label, shift, type Context } from './model'
import './day-insights.css'

const duration = (ms: number) => {
  const minutes = Math.floor(ms / 60000)
  return minutes >= 60
    ? Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm'
    : ms > 0 && !minutes
      ? '<1m'
      : minutes + 'm'
}
export function DayInsights({ date, p, openDay, today }: Context) {
  const [panel, select] = useState(-1)
  const id = useId()
  const minutesByDay = new Map<string, number>()
  for (const entry of p.history ?? []) {
    const key = dateKey(new Date(entry.ended))
    minutesByDay.set(key, (minutesByDay.get(key) ?? 0) + entry.elapsed)
  }
  const days = Array.from({ length: 7 }, (_, i) => {
    const key = shift(date, i - 6),
      d = p.days[key]
    const tasks = d?.tasks ?? [],
      habits = p.habits.filter((h) => due(h, key))
    const complete = tasks.filter((t) => t.done).length,
      checked = habits.filter((h) => d?.checked.includes(h.id)).length
    return {
      key,
      complete,
      checked,
      planned: tasks.length,
      routines: habits.length,
      time: minutesByDay.get(key) ?? 0,
    }
  })
  const current = days[6]
  const periods = ['Morning', 'Afternoon', 'Evening', 'Anytime'].map((name, index) => {
    const tasks = (p.days[date]?.tasks ?? []).filter(
      (t) => (!t.time ? 3 : t.time < '12:00' ? 0 : t.time < '18:00' ? 1 : 2) === index,
    )
    return { name, count: tasks.length, done: tasks.filter((t) => t.done).length }
  })
  const total = days.reduce((n, d) => n + d.complete + d.checked, 0)
  const max = Math.max(1, ...days.map((d) => d.complete + d.checked))
  const peak = Math.max(60000, ...days.map((d) => d.time))
  const points = days.map((d, i) => [4 + i * 21, 44 - (d.time / peak) * 39])
  const path = points.reduce(
    (s, [x, y], i) =>
      i
        ? s + ' C' + (x - 11) + ' ' + points[i - 1][1] + ' ' + (x - 10) + ' ' + y + ' ' + x + ' ' + y
        : 'M' + x + ' ' + y,
    '',
  )
  const titles = ['Day progress', 'Last 7 days', 'Focus time']
  const charts = [
    <svg viewBox="0 0 64 64" key="rings" aria-hidden="true">
      {[
        [26, current.complete, current.planned],
        [18, current.checked, current.routines],
      ].map(([r, value, count], i) => (
        <g key={r} transform="rotate(-90 32 32)" fill="none" strokeWidth="5.5">
          <circle cx="32" cy="32" r={r} stroke="currentColor" opacity=".12" />
          <circle
            cx="32"
            cy="32"
            r={r}
            pathLength="100"
            stroke={i ? '#ffb784' : 'var(--accent)'}
            strokeLinecap="round"
            strokeDasharray="100"
            strokeDashoffset={count ? 100 - (100 * value) / count : 100}
          />
        </g>
      ))}
    </svg>,
    <svg key="activity" viewBox="0 0 136 50" aria-hidden="true">
      {days.map((d, i) => (
        <g key={d.key} transform={'translate(' + (i * 20 + 2) + ' 0)'}>
          <rect width="12" y="3" height="44" rx="4" fill="currentColor" opacity=".09" />
          <rect
            width="12"
            y={47 - (44 * (d.complete + d.checked)) / max}
            height={(44 * (d.complete + d.checked)) / max}
            rx="4"
            fill="var(--accent)"
          />
          <rect
            width="12"
            y={47 - (44 * d.checked) / max}
            height={(44 * d.checked) / max}
            rx="4"
            fill="#ffb784"
          />
        </g>
      ))}
    </svg>,
    <svg key="trend" viewBox="0 0 134 50" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="var(--accent)" stopOpacity=".55" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={path + ' V50 H4 Z'} fill={'url(#' + id + ')'} />
      <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2.6" />
      {points.map(([x, y], i) => (
        <circle key={x} cx={x} cy={y} r={i === 6 ? 3.6 : 2} fill={i === 6 ? '#fff' : 'var(--accent)'} />
      ))}
    </svg>,
  ]
  const text = [current.complete + '/' + current.planned, total, duration(current.time)]
  return (
    <div className="day-insights">
      <div className="insight-summary">
        {titles.map((name, i) => (
          <button key={name} aria-expanded={panel === i} onClick={() => select(panel === i ? -1 : i)}>
            <span>
              {name}
              <b>{text[i]}</b>
              <small>
                {
                  [
                    current.planned ? 'Tasks done' : 'No tasks yet',
                    'Tasks + habits',
                    date === today ? 'Logged today' : 'Logged time',
                  ][i]
                }
              </small>
            </span>
            {charts[i]}
          </button>
        ))}
      </div>
      {panel === 0 && (
        <div className="insight-details">
          <div>
            <strong>{label(date, { month: 'short', day: 'numeric' })}</strong>
            <small>
              Outer ring · {current.complete}/{current.planned} tasks · Inner ring · {current.checked}/
              {current.routines} habits
            </small>
          </div>
          <div className="insight-periods">
            {periods.map(({ name, count, done }) => (
              <div key={name}>
                {name} <small>{count ? done + '/' + count : 'No tasks'}</small>
                <span className="project-meter">
                  <i style={{ width: (count ? (100 * done) / count : 0) + '%' }} />
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      {panel > 0 && (
        <div className="insight-details">
          <div>
            <strong>{titles[panel]}</strong>
            <small>
              {panel === 2
                ? 'Completed sessions by end date'
                : 'Tasks and habits · choose a day to open it'}
            </small>
          </div>
          <div className="insight-days">
            {days.map((d) => (
              <button
                key={d.key}
                onClick={() => openDay(d.key)}
                aria-current={date === d.key ? 'date' : undefined}
              >
                <small>{label(d.key, { weekday: 'short', day: 'numeric' })}</small>
                {panel === 2 ? (
                  duration(d.time)
                ) : (
                  <>
                    <span>
                      {d.complete}/{d.planned} tasks
                    </span>
                    <span>
                      {d.checked}/{d.routines} habits
                    </span>
                  </>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
