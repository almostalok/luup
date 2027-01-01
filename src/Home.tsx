import { useDictation } from './useDictation'
import { useRef, useState, type MouseEvent } from 'react'
import { dateKey, isDate, item, label, localDate, schedule, shift, type Context } from './model'
import { Modal } from './ui'
import { Mic, ChevronLeft, ChevronRight, ArrowRight } from './icons'
import { quick } from './Founder'

export function Mind({ p, date, today, commit, day, notify }: Context) {
  const [open, set] = useState(false)
  const [draft, write] = useState('')
  const { record, listening } = useDictation((text) => {
    write((prev) => [prev, text].filter(Boolean).join('\n'))
    set(true)
  }, notify)
  const lines = draft
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
  function save(plan: boolean) {
    if (!lines.length) return
    // Destination is explicit. Keep the separate smart-sort scratchpad intact.
    if (plan)
      commit(
        { days: { ...p.days, [date]: { ...day, tasks: [...day.tasks, ...lines.map((t) => item(t))] } } },
        'Added to your plan',
      )
    else
      commit(
        { list: [...p.list, ...lines.map((t) => quick(item(t), p, date))] },
        'Saved to your quick list',
      )
    write('')
    set(false)
  }
  return (
    <>
      <div className="thought-bar">
        <button className="mind" aria-keyshortcuts="/" onClick={() => set(true)}>
          Clear your mind…
        </button>
        <button
          aria-label={listening ? 'Stop voice capture' : 'Voice capture'}
          aria-pressed={listening}
          onClick={record}
        >
          <Mic size={19} />
        </button>
        <button className="thought-add" onClick={() => set(true)}>
          Add
        </button>
      </div>
      {open && (
        <Modal title="Clear your mind" close={() => set(false)}>
          <p>One thought per line. Choose where to put them.</p>
          <textarea
            className="thought-pad"
            aria-label="Capture thoughts"
            value={draft}
            placeholder={'Plan the launch walkthrough\nCall the print shop'}
            onChange={(e) => write(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault()
                save(true)
              }
            }}
          />
          <div className="actions thought-actions">
            <button disabled={!lines.length} onClick={() => save(false)}>
              Save to quick list
            </button>
            <button className="primary" disabled={!lines.length} onClick={() => save(true)}>
              Add to {date === today ? 'today' : 'plan'}
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}

export function Calendar({ p, date, today, openDay }: Context) {
  const [full, expand] = useState(false)
  const [cursor, select] = useState(date)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const first = full ? cursor.slice(0, 8) + '01' : cursor
  const start = shift(first, -((localDate(first).getDay() + 6) % 7))
  const dates = Array.from({ length: full ? 42 : 14 }, (_, i) => shift(start, i)).filter(
    (d, i) => i < 28 || shift(start, Math.floor(i / 7) * 7).slice(0, 7) === cursor.slice(0, 7),
  )
  function offset(delta: number) {
    if (!full) return shift(cursor, delta * 7)
    const d = localDate(first)
    d.setMonth(d.getMonth() + delta)
    return dateKey(d)
  }
  function go(next: string) {
    if (isDate(next)) select(next)
  }
  const summary = schedule(p, cursor).find((t) => !t.done)
  return (
    <section
      className="horizon month"
      data-full={full}
      onTouchStart={(e) => {
        const t = e.touches[0]
        touch.current = { x: t.clientX, y: t.clientY }
      }}
      onTouchEnd={(e) => {
        const t = touch.current
        touch.current = null
        if (!t) return
        const dx = e.changedTouches[0].clientX - t.x
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - t.y) * 2)
          go(offset(dx < 0 ? 1 : -1))
      }}
    >
      <div className="month-head">
        <button aria-expanded={full} onClick={() => expand(!full)}>
          {label(cursor, { month: 'long', year: 'numeric' })}
          <span>{full ? '⌃' : '⌄'}</span>
        </button>
        <button
          aria-label="Previous period"
          disabled={!isDate(offset(-1))}
          onClick={() => go(offset(-1))}
        >
          <ChevronLeft size={16} />
        </button>
        <button
          className="reset-day"
          data-current={cursor === today && date === today}
          onClick={() => {
            select(today)
            openDay(today)
          }}
          aria-label="Return calendar to today"
        >
          Today
        </button>
        <button aria-label="Next period" disabled={!isDate(offset(1))} onClick={() => go(offset(1))}>
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="horizon-track" key={start}>
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
          <small key={d}>{d}</small>
        ))}
        {dates.map((d) =>
          isDate(d) ? (
            <button
              key={d}
              aria-current={date === d ? 'date' : undefined}
              title={'Plan ' + d}
              data-event={!!p.days[d]?.tasks.length}
              data-muted={full && d.slice(0, 7) !== cursor.slice(0, 7)}
              onClick={() => {
                select(d)
                openDay(d)
              }}
            >
              {!full && <small>{label(d, { weekday: 'short' })}</small>}
              {Number(d.slice(-2))}
              <span className="sr-only">
                {' · Plan ' + label(d, { month: 'long', day: 'numeric', year: 'numeric' })}
              </span>
              {!full && <i aria-hidden>{'•'.repeat(Math.min(3, p.days[d]?.tasks.length || 0))}</i>}
            </button>
          ) : (
            <span key={d} />
          ),
        )}
      </div>
      {(full || cursor !== date) && (
        <button className="month-foot" onClick={() => openDay(cursor)}>
          <span>{label(cursor, { month: 'short', day: 'numeric' })}</span>
          <strong>{summary?.title || 'Open day'}</strong>
        </button>
      )}
    </section>
  )
}

export function DayDial({ value, rest }: { value: number | null; rest: boolean }) {
  const pct = Math.round(value ?? 0)
  const note = rest ? 'Rest day' : value === null ? 'No commitments' : 100 - pct + ' points left'
  return (
    <div
      className="orbit-score day-dial"
      role="img"
      aria-label={'Discipline ' + (value === null ? '' : pct + '% ') + note}
    >
      <svg viewBox="0 0 240 240" aria-hidden="true">
        <defs>
          <linearGradient id="ember" x2="1" y2="1">
            <stop stopColor="#ffe3a1" />
            <stop offset=".4" stopColor="#ff9845" />
            <stop offset="1" stopColor="#ff5c16" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3].map((i) => {
          const left = 100 - Math.min(100, Math.max(0, pct * 4 - 100 * i))
          return (
            <g key={i} transform={'rotate(' + i * 90 + ' 120 120)'} fill="none" strokeLinecap="round">
              {['#e6986450', 'url(#ember)', '#fff3ca'].map((stroke, j) => (
                <path
                  key={stroke}
                  d="M129 19 A101.4 101.4 0 0 1 221 111"
                  pathLength={100}
                  stroke={stroke}
                  strokeWidth={j === 2 ? 1.3 : 8}
                  strokeDasharray="100 101"
                  strokeDashoffset={j ? left : 0}
                  opacity={j && left === 100 ? 0 : 1}
                />
              ))}
            </g>
          )
        })}
      </svg>
      <div>
        <span>Discipline</span>
        <strong>
          {value === null ? '—' : pct}
          {value !== null && <sup>%</sup>}
        </strong>
        <small>{note}</small>
      </div>
    </div>
  )
}

export function ActiveProjects({ p, navigate, openProject }: Context) {
  const active = p.projects.filter((x) => x.status === 'Open')
  return (
    <section className="active-projects">
      <button className="ctitle" onClick={() => navigate?.('Projects')}>
        Open projects <ArrowRight size={17} />
      </button>
      {active.length === 0 && <button onClick={() => navigate?.('Projects')}>Start a project</button>}
      {active.map((x) => {
        const total = x.steps.length,
          done = x.steps.filter((s) => s.done).length
        return (
          <button className="home-project" key={x.id} onClick={() => openProject?.(x.id)}>
            <span>{x.title}</span>
            <small>{total ? Math.round((100 * done) / total) + '%' : 'No steps yet'}</small>
            <progress value={done} max={total || 1} />
          </button>
        )
      })}
    </section>
  )
}

// Only animate direct user actions, never incoming sync changes.
export function feedback(e: MouseEvent<HTMLDivElement>) {
  const b = (e.target as HTMLElement).closest('button')
  if (!b || !b.closest('[data-paused=false]') || matchMedia('(prefers-reduced-motion: reduce)').matches)
    return
  if (
    !b.matches(
      '.check:not(.done),.ritual[aria-pressed=false],.training .pill[aria-pressed=false],.water .primary,.reading .primary,.reading .chip',
    )
  )
    return
  const card = b.closest('section')
  const target = card?.querySelector<HTMLElement>('.book,.glass,.ritual:focus i') ?? b
  target.animate([{ scale: '.88' }, { scale: '1.1' }, { scale: '1' }], {
    duration: 350,
    easing: 'ease-out',
  })
  const r = b.getBoundingClientRect()
  for (let i = 0; i < 9; i++) {
    const dot = document.createElement('i'),
      a = (i * Math.PI * 2) / 9
    dot.className = 'home-spark'
    dot.style.left = r.left + r.width / 2 + 'px'
    dot.style.top = r.top + r.height / 2 + 'px'
    if (card?.classList.contains('water')) dot.style.background = '#93dbff'
    document.body.append(dot)
    dot
      .animate(
        [
          { transform: 'scale(.5)' },
          { opacity: 1, offset: 0.35 },
          {
            transform: 'translate(' + 32 * Math.cos(a) + 'px,' + 32 * Math.sin(a) + 'px) rotate(180deg)',
            opacity: 0,
          },
        ],
        { duration: 490, easing: 'ease-out' },
      )
      .finished.finally(() => dot.remove())
      .catch(() => {})
  }
}
