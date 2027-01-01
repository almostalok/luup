import { portions } from './discipline'
import { useEffect, useState } from 'react'
import {
  type Planner,
  type Context,
  type Item,
  type Session,
  uid,
  moveTask,
  schedule,
  pad,
  clock,
  understand,
} from './model'
import { Checklist, Heading, Modal } from './ui'
import { Priority, Clock3 } from './icons'
import './founder.css'
import { useCalendar } from './useCalendar'

function records(p: Planner) {
  return [
    ...p.list,
    ...Object.values(p.days).flatMap((d) => [...d.tasks, ...d.priorities.filter((t) => !t.ref)]),
  ]
}
function modify(p: Planner, id: string, fields: Partial<Item>) {
  const patch = (a: Item[]) => a.map((t) => (t.id === id || t.ref === id ? { ...t, ...fields } : t))
  return {
    list: patch(p.list),
    days: Object.fromEntries(
      Object.entries(p.days).map(([date, d]) => [
        date,
        { ...d, tasks: patch(d.tasks), priorities: patch(d.priorities) },
      ]),
    ),
  }
}
export function Priorities({ day, p, change, update }: Context) {
  const all = records(p)
  const items = day.priorities.map((t) => {
    const linked = all.find((a) => a.id === t.ref)
    return linked ? { ...linked, id: t.id, ref: linked.id } : { ...t, ref: undefined }
  })
  return (
    <section className="top">
      <Heading icon={Priority} title="Top 3">
        {items.filter((t) => t.done).length}/3
      </Heading>
      <Checklist
        items={items}
        limit={3}
        placeholder="Add a priority"
        save={(priorities) => {
          if (priorities.length > items.length) {
            const task = priorities[priorities.length - 1]
            change({
              tasks: [...day.tasks, task],
              priorities: [...items, { ...task, id: uid(), ref: task.id }],
            })
            return
          }
          const edit = priorities.find((t) => t.ref && items.find((a) => a.id === t.id) !== t)
          if (edit?.ref) update(modify(p, edit.ref, { title: edit.title, done: edit.done }))
          else change({ priorities })
        }}
      />
      {items.length < 3 && (
        <select
          className="pick"
          aria-label="Link a task"
          value=""
          onChange={(e) => {
            const t = all.find((a) => a.id === e.target.value)
            if (t) change({ priorities: [...items, { ...t, ref: t.id, id: uid() }] })
          }}
        >
          <option value="">Link an existing task</option>
          {[...day.tasks, ...p.list]
            .filter((t) => !t.done && !items.some((a) => a.ref === t.id))
            .map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
        </select>
      )}
    </section>
  )
}
export function Backlog({ p, date, commit }: Pick<Context, 'p' | 'date' | 'commit'>) {
  const left = Object.entries(p.days)
    .filter(([k]) => k < date)
    .flatMap(([k, d]) => d.tasks.filter((t) => !t.done).map((t) => ({ k, t })))
  return left.length ? (
    <details className="work">
      <summary>Review unfinished work · {left.length}</summary>
      {left.map(({ k, t }) => (
        <button key={t.id} onClick={() => commit({ days: moveTask(p, k, date, t) }, 'Moved to today')}>
          {k} · {t.title} → Today
        </button>
      ))}
    </details>
  ) : null
}
function device() {
  const k = 'luup.focus.device'
  try {
    let id = localStorage.getItem(k)
    if (!id) {
      id = uid()
      localStorage.setItem(k, id)
    }
    return id
  } catch {
    return uid()
  }
}
const elapsed = (s: Session) => s.elapsed + (s.started ? Math.max(0, Date.now() - s.started) : 0)
export function FocusClock({ p }: { p: Planner }) {
  const session = p.focus?.active
  if (!session) return <strong>25:00</strong>
  const task = records(p).find((t) => t.id === session.id)
  return <Timer countdown s={session} minutes={task?.minutes} />
}

function Timer({ s, minutes, countdown }: { s: Session; minutes?: number; countdown?: boolean }) {
  const [, tick] = useState(0)
  useEffect(() => {
    let timer = 0
    function run() {
      clearInterval(timer)
      if (!document.hidden && s.started) {
        tick((i) => i + 1)
        timer = window.setInterval(() => tick((i) => i + 1), 1000)
      }
    }
    run()
    document.addEventListener('visibilitychange', run)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', run)
    }
  }, [s.started])
  const sec = Math.floor(elapsed(s) / 1000)
  if (countdown) {
    const left = (minutes || 25) * 60 - sec
    return (
      <strong>
        {left < 0 ? '+' : ''}
        {pad(Math.floor(Math.abs(left) / 60))}:{pad(Math.abs(left) % 60)}
      </strong>
    )
  }
  return (
    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      {minutes && (
        <svg
          viewBox="0 0 32 32"
          width="28"
          height="28"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          aria-label={'Elapsed time against ' + minutes + ' minute estimate'}
          role="img"
        >
          <circle cx="16" cy="16" r="13" opacity=".18" />
          <circle
            cx="16"
            cy="16"
            r="13"
            pathLength="100"
            strokeDasharray="100"
            strokeDashoffset={Math.max(0, 100 - (100 * sec) / (60 * minutes))}
            transform="rotate(-90 16 16)"
            strokeLinecap="round"
          />
        </svg>
      )}
      {pad(Math.floor(sec / 60))}:{pad(sec % 60)}
    </strong>
  )
}
const min = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
export function Founder(ctx: Context) {
  const { p, date, day, now, update, notify, today } = ctx
  const [owner] = useState(device),
    [choice, choose] = useState(''),
    [show, setShow] = useState(false),
    [dismiss, setDismiss] = useState(''),
    [busy, setBusy] = useState(false)
  const focus = p.focus,
    a = focus?.active,
    stack = focus?.stack ?? [],
    mine = a?.owner === owner
  const hours = p.hours ?? { start: '09:00', end: '18:00' }
  const time = now.getHours() * 60 + now.getMinutes()
  const slots = schedule(p, date).filter((t) => !t.done && t.time)
  const calendar = useCalendar(!!ctx.syncState, now)
  const next = Math.min(
    time + calendar.gap,
    min(hours.end),
    ...slots.map((t) => min(t.time!)).filter((n) => n > time),
  )
  const available =
    date === today &&
    time >= min(hours.start) &&
    time < next &&
    !slots.some(
      (t) => min(t.time!) <= time && time < min(t.time!) + ('minutes' in t ? (t.minutes ?? 1) : 1),
    )
      ? next - time
      : 0
  const top = day.priorities.map((t) => t.ref || t.id)
  const project = (t: Item) =>
    p.projects.find((x) => x.id === t.project || x.steps.some((s) => s.taskId === t.id))
  const deadline = (t: Item) => t.deadline || project(t)?.due
  const score = (t: Item) =>
    (t.urgent ? 100 : 0) +
    (t.high ? 12 : 0) +
    (t.time && date === today ? (min(t.time) > time ? -40 : 8) : 0) +
    (top.includes(t.id) ? 15 : 0) +
    (project(t)?.status === 'Open' ? 8 : 0) +
    (deadline(t) && deadline(t)! <= today ? 20 : 0) +
    (available && t.minutes ? (t.minutes <= available ? 10 : -12) : 0)
  const tasks = [...day.tasks, ...p.list, ...day.priorities.filter((t) => !t.ref)]
    .filter((t) => !t.done)
    .sort((x, y) => score(y) - score(x))
  const selected = tasks.find((t) => t.id === choice) ?? tasks[0]
  const task = a ? records(p).find((t) => t.id === a.id) : selected
  const urgent = tasks.find((t) => t.urgent && t.id !== a?.id && !stack.some((s) => s.id === t.id))
  const pause = (s: Session) => {
    const end = Date.now()
    return {
      ...s,
      portions: p.discipline ? portions(s, p.discipline.zone, end) : undefined,
      elapsed: s.elapsed + (s.started ? Math.max(0, end - s.started) : 0),
      started: 0,
    }
  }
  function start(t: Item) {
    update({
      focus: {
        active: { owner, id: t.id, title: t.title, started: Date.now(), elapsed: 0 },
        stack: a ? [...stack, pause(a)] : [],
      },
    })
    choose('')
  }
  function finish(done: boolean) {
    if (!a) return
    const previous = stack.at(-1)
    update({
      ...(done && modify(p, a.id, { done: true })),
      focus: previous ? { active: { ...previous, owner }, stack: stack.slice(0, -1) } : undefined,
      history: [...(p.history ?? []), { ...pause(a), task: a.id, id: uid(), ended: Date.now() }],
    })
  }
  const linked = task && project(task)
  const reasons = task
    ? [
        task.urgent ? 'Urgent' : task.high ? 'High priority' : '',
        top.includes(task.id) ? 'Top 3' : '',
        linked?.title,
        deadline(task) && 'Due ' + deadline(task),
        task.minutes &&
          task.minutes +
            ' min' +
            (available && task.minutes <= available
              ? ' · fits before ' + clock(pad(Math.floor(next / 60)) + ':' + pad(next % 60))
              : ''),
      ]
        .filter(Boolean)
        .join(' · ')
    : ''
  return (
    <section className="founder work">
      <Heading icon={Clock3} title={a ? 'Focus session' : 'Next action'}>
        {a ? (
          <Timer s={a} minutes={task?.minutes} />
        ) : available ? (
          available + ' min until next block'
        ) : (
          'Your plan'
        )}
      </Heading>
      <input
        className="daily-goal"
        aria-label="Daily goal"
        placeholder="What will you ship today?"
        value={day.goal ?? ''}
        onChange={(e) => ctx.change({ goal: e.target.value })}
      />
      {calendar.status && <small>{calendar.status}</small>}
      <h3 className="focus-title">{task?.title || a?.title || 'Add a task to get started'}</h3>
      {reasons && <small>{reasons}</small>}
      {linked?.outcome && <span>{linked.outcome}</span>}
      {!a && p.projects.some((x) => x.status === 'Open') && (
        <details>
          <summary>Active projects · {p.projects.filter((x) => x.status === 'Open').length}</summary>
          {p.projects
            .filter((x) => x.status === 'Open')
            .map((x) => {
              const all = records(p)
              const remaining = x.steps.filter((s) => !(all.find((t) => t.id === s.taskId) ?? s).done)
              return (
                <p key={x.id}>
                  {x.title} · {x.steps.length - remaining.length}/{x.steps.length} steps
                  <span className="project-meter">
                    <i
                      style={{
                        width:
                          (x.steps.length
                            ? (100 * (x.steps.length - remaining.length)) / x.steps.length
                            : 0) + '%',
                      }}
                    />
                  </span>
                  <small>
                    {remaining[0]?.title || x.outcome} {x.due}
                  </small>
                </p>
              )
            })}
        </details>
      )}
      <div className="workline">
        {a ? (
          mine ? (
            <>
              <button
                className="primary"
                onClick={() =>
                  update({
                    focus: { stack, active: a.started ? pause(a) : { ...a, started: Date.now() } },
                  })
                }
              >
                {a.started ? 'Pause' : 'Resume'}
              </button>
              <button onClick={() => finish(true)}>Complete</button>
              <button onClick={() => finish(false)}>End session</button>
            </>
          ) : (
            <button
              disabled={
                busy ||
                ctx.syncState === 'Updating planner' ||
                ctx.syncState === 'Checking sync' ||
                ctx.syncState === 'Saving to cloud' ||
                ctx.syncState === 'Changes pending'
              }
              onClick={async () => {
                if (!ctx.syncState) {
                  update({ focus: { stack, active: { ...a, owner } } })
                  return
                }
                setBusy(true)
                try {
                  if (!(await ctx.transfer?.(owner)))
                    notify('Connect and sync both devices before transferring.')
                } catch {
                  notify('Transfer unconfirmed. Check sync.')
                } finally {
                  setBusy(false)
                }
              }}
            >
              Continue here
            </button>
          )
        ) : (
          selected && (
            <button className="primary" onClick={() => start(selected)}>
              Start focus
            </button>
          )
        )}
        <button onClick={() => setShow(true)}>Plan & history</button>
      </div>
      {a && mine && urgent && dismiss !== urgent.id && (
        <div role="status">
          Urgent · {urgent.title}
          <div className="workline">
            <button onClick={() => start(urgent)}>Pause and switch</button>
            <button onClick={() => setDismiss(urgent.id)}>Keep working</button>
          </div>
        </div>
      )}
      {!a && tasks.length > 1 && (
        <select
          aria-label="Choose another task"
          value={selected.id}
          onChange={(e) => choose(e.target.value)}
        >
          {tasks.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>
      )}
      {show && (
        <Modal title="Plan & history" close={() => setShow(false)}>
          <div className="work">
            <form
              className="workline"
              onSubmit={(e) => {
                e.preventDefault()
                const f = new FormData(e.currentTarget)
                const start = String(f.get('start')),
                  end = String(f.get('end'))
                if (start >= end) return notify('End must follow start')
                update({ hours: { start, end } })
                notify('Hours saved')
              }}
            >
              <label>
                Start
                <input name="start" type="time" required defaultValue={hours.start} />
              </label>
              <label>
                End
                <input name="end" type="time" required defaultValue={hours.end} />
              </label>
              <button>Save hours</button>
            </form>
            {calendar.controls}
            <h3>Open projects</h3>
            {p.projects
              .filter((x) => x.status === 'Open')
              .map((x) => (
                <p key={x.id}>
                  {x.title} · {x.outcome} {x.due}
                </p>
              ))}
            <h3>Tasks</h3>
            {tasks.map((t) => (
              <details key={t.id}>
                <summary>{t.title}</summary>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    const f = new FormData(e.currentTarget)
                    update(
                      modify(p, t.id, {
                        urgent: f.has('urgent'),
                        high: f.has('high'),
                        minutes: Number(f.get('minutes')) || undefined,
                        deadline: String(f.get('deadline')) || undefined,
                        project: String(f.get('project')) || undefined,
                      }),
                    )
                    setShow(false)
                  }}
                >
                  <label>
                    Minutes
                    <input name="minutes" type="number" min="1" max="1440" defaultValue={t.minutes} />
                  </label>
                  <label>
                    Deadline
                    <input type="date" name="deadline" defaultValue={t.deadline} />
                  </label>
                  <label>
                    Project
                    <select name="project" defaultValue={t.project}>
                      <option value="">None</option>
                      {p.projects.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <input type="checkbox" name="high" defaultChecked={t.high} />
                    High priority
                  </label>
                  <label>
                    <input type="checkbox" name="urgent" defaultChecked={t.urgent} />
                    Urgent
                  </label>
                  <button>Save task</button>
                </form>
              </details>
            ))}
            <h3>Focus history</h3>
            {p.history?.length
              ? p.history
                  .slice(-30)
                  .reverse()
                  .map((h) => (
                    <p key={h.id}>
                      {new Date(h.ended).toLocaleDateString()} · {h.title} ·{' '}
                      {Math.round(h.elapsed / 60000)} min
                    </p>
                  ))
              : 'No sessions yet.'}
          </div>
        </Modal>
      )}
    </section>
  )
}
export function quick(t: Item, p: Planner, date: string) {
  const { title, meta, planned } = understand(t.title, date, p)
  return {
    ...t,
    ...meta,
    title: planned
      ? t.title
      : meta.urgent || meta.minutes || meta.project || meta.deadline || meta.high
        ? title
        : t.title,
  }
}
