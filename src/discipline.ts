import * as v from 'valibot'
import { due, emptyDay, shift, isDate, type Planner } from './model'

export const categories = ['Habits', 'Priorities', 'Routines', 'Focus'] as const
const date = v.pipe(v.string(), v.check(isDate))
const id = v.pipe(v.string(), v.nonEmpty())
const integer = (max: number, min = 0) =>
  v.pipe(v.number(), v.integer(), v.minValue(min), v.maxValue(max))
const weight = integer(100)
const weights = v.object({ Habits: weight, Priorities: weight, Routines: weight, Focus: weight })
const importance = integer(3, 1)
const rule = v.object({ importance, enabled: v.boolean() })
const step = v.object({
  id,
  title: id,
  period: v.picklist(['Morning', 'Evening']),
  weekdays: v.array(integer(6)),
  importance,
})
const goal = v.object({
  period: v.optional(v.picklist(['Morning', 'Evening'])),
  title: id,
  category: v.picklist(categories),
  importance,
  target: integer(1440, 1),
  amount: v.pipe(v.number(), v.minValue(0)),
  rest: v.boolean(),
  enabled: v.boolean(),
  pending: v.optional(v.boolean()),
  moved: v.optional(v.boolean()),
})
const snapshot = v.object({
  weights,
  goals: v.record(id, goal),
  rest: v.boolean(),
  workout: v.optional(v.boolean()),
})
export const disciplineSchema = v.object({
  zone: v.pipe(
    id,
    v.check((z) => {
      try {
        new Intl.DateTimeFormat('en', { timeZone: z })
        return true
      } catch {
        return false
      }
    }),
  ),
  start: date,
  weights,
  minutes: integer(1440, 1),
  rules: v.record(id, rule),
  steps: v.array(step),
  ledger: v.record(date, snapshot),
  dismissed: v.array(v.object({ id })),
  workout: v.object({
    title: id,
    time: v.pipe(v.string(), v.regex(/^([01]\d|2[0-3]):[0-5]\d$/)),
    exercises: v.array(v.object({ id, title: id, sets: integer(99, 1), reps: integer(999, 1) })),
  }),
})
export type Discipline = v.InferOutput<typeof disciplineSchema>
export type Snapshot = Discipline['ledger'][string]
export type Goal = Snapshot['goals'][string]
export const envSchema = v.picklist(['Auto', 'Volcano', 'Fjord', 'Grove', 'Tide'])
const clocks = new Map<string, Intl.DateTimeFormat>()
export function zoneDay(zone: string, ms = Date.now()) {
  let clock = clocks.get(zone)
  if (!clock) {
    clock = new Intl.DateTimeFormat('sv-SE', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
    clocks.set(zone, clock)
  }
  return clock.format(ms)
}
export function defaults(start: string): Discipline {
  return {
    start,
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    weights: { Habits: 25, Priorities: 25, Routines: 25, Focus: 25 },
    minutes: 60,
    rules: {},
    ledger: {},
    dismissed: [],
    steps: [
      'Drink a glass of water',
      'Stretch for 5 minutes',
      'Set today’s intention',
      'Read 10 pages',
      'Plan tomorrow',
      'Put phone away',
    ].map((title, i) => ({
      title,
      id: 'step-' + i,
      period: i < 3 ? 'Morning' : 'Evening',
      importance: 2,
      weekdays: [0, 1, 2, 3, 4, 5, 6],
    })),
    workout: {
      title: 'Push day',
      time: '18:00',
      exercises: ['Overhead press', 'Bench press', 'Lateral raises'].map((title, i) => ({
        title,
        id: 'lift-' + i,
        sets: i === 1 ? 4 : 3,
        reps: i === 2 ? 12 : 8,
      })),
    },
  }
}
// Split a running interval at the planner's actual midnight, even on DST changes.
export function portions(s: import('./model').Session, zone: string, end: number) {
  const parts = { ...s.portions }
  if (!s.portions && s.elapsed) parts[zoneDay(zone, s.started || end)] = s.elapsed
  let start = s.started
  if (start && start < end - 366 * 86400000) start = end - 366 * 86400000
  while (start && start < end) {
    const key = zoneDay(zone, start)
    let boundary = end
    if (zoneDay(zone, end - 1) !== key) {
      let lo = start
      while (boundary - lo > 1) {
        const mid = Math.floor((lo + boundary) / 2)
        if (zoneDay(zone, mid) === key) lo = mid
        else boundary = mid
      }
    }
    parts[key] = (parts[key] ?? 0) + boundary - start
    start = boundary
  }
  return parts
}
export function running(p: Planner, zone: string, date: string, now: number) {
  return p.focus
    ? [p.focus.active, ...p.focus.stack].reduce(
        (n, x) => n + (portions(x, zone, now)[date] ?? 0) / 60000,
        0,
      )
    : 0
}
export function createSnapshot(p: Planner, d: Discipline, date: string, prior?: Snapshot): Snapshot {
  const day = p.days[date] ?? emptyDay(),
    goals: Snapshot['goals'] = {}
  function put(
    key: string,
    title: string,
    category: Goal['category'],
    amount: number,
    target = 1,
    importance = 2,
  ) {
    const old = prior?.goals[key],
      rule = d.rules[key]
    goals[key] = old
      ? { ...old, title, amount, moved: false }
      : {
          title,
          category,
          amount,
          target,
          importance: rule?.importance ?? importance,
          enabled: rule?.enabled ?? true,
          rest: false,
        }
  }
  for (const h of p.habits)
    if (due(h, date)) put('h:' + h.id, h.title, 'Habits', +day.checked.includes(h.id))
  for (const s of d.steps)
    if (s.weekdays.includes(new Date(date + 'T12:00').getDay())) {
      put('s:' + s.id, s.title, 'Routines', prior?.goals['s:' + s.id]?.amount ?? 0, 1, s.importance)
      goals['s:' + s.id].period ??= s.period
    }
  for (const task of [...day.tasks, ...day.priorities]) {
    const key = 't:' + (task.ref || task.id)
    if (goals[key]) continue
    const source = task.ref
      ? (p.list.find((x) => x.id === task.ref) ??
        Object.values(p.days)
          .flatMap((x) => x.tasks)
          .find((x) => x.id === task.ref) ??
        task)
      : task
    put(key, source.title, 'Priorities', +source.done, 1, source.high ? 3 : 2)
    if (prior && !prior.goals[key]) Object.assign(goals[key], { pending: true, enabled: false })
  }
  const minutes = (p.history ?? []).reduce(
    (n, h) =>
      n +
      (h.portions
        ? (h.portions[date] ?? 0) / 60000
        : zoneDay(d.zone, h.ended) === date
          ? h.elapsed / 60000
          : 0),
    0,
  )
  put('focus', 'Deep work', 'Focus', minutes, d.minutes)
  put('water', 'Water', 'Habits', day.water, p.targets.water)
  put('pages', 'Reading', 'Habits', day.pages, p.targets.pages)
  put(
    'move',
    'Movement',
    'Habits',
    day.move.reduce((a, b) => a + b, 0),
    p.targets.move,
  )
  if (prior)
    for (const [key, g] of Object.entries(prior.goals))
      if (!goals[key]) goals[key] = { ...g, moved: true }
  return { ...prior, goals, weights: prior?.weights ?? d.weights, rest: prior?.rest ?? false }
}
// Only the active day is refreshed. A later edit to a routine never changes a closed day.
export function recordDay(p: Planner, today: string): Planner {
  const d = p.discipline
  if (!d || today < d.start) return p
  const ledger = { ...d.ledger }
  let last = Object.keys(ledger).sort().at(-1)
  if (last && last > today) return p
  let cursor = last ? shift(last, 1) : d.start
  // Limit recovery from corrupt clocks or a very old imported start date.
  if (cursor < shift(today, -366)) cursor = shift(today, -366)
  if (last && last < today && p.focus) {
    const prev = ledger[last],
      g = prev.goals.focus
    if (g)
      ledger[last] = {
        ...prev,
        goals: {
          ...prev.goals,
          focus: { ...g, amount: g.amount + running(p, d.zone, last, Date.now()) },
        },
      }
  }
  while (cursor < today) {
    ledger[cursor] = createSnapshot(p, d, cursor)
    ledger[cursor].goals.focus.amount += running(p, d.zone, cursor, Date.now())
    cursor = shift(cursor, 1)
  }
  ledger[today] = createSnapshot(p, d, today, ledger[today])
  return { ...p, discipline: { ...d, ledger } }
}
export function eligible(s: Snapshot, g: Goal) {
  return g.enabled && !g.rest && (!s.rest || g.amount >= g.target) && s.weights[g.category] > 0
}
export function score(s: Snapshot) {
  const rows = Object.entries(s.goals).filter(([, g]) => eligible(s, g))
  const shares = { Habits: 0, Priorities: 0, Routines: 0, Focus: 0 }
  for (const [, g] of rows) shares[g.category] += g.importance
  const sum = categories.reduce((n, c) => n + (shares[c] ? s.weights[c] : 0), 0)
  const points = rows.map(([key, g]) => {
    const max = (((100 * s.weights[g.category]) / sum) * g.importance) / shares[g.category]
    const earned = max * Math.min(1, g.amount / g.target)
    return { key, ...g, max, earned, left: max - earned }
  })
  return { points, value: sum ? points.reduce((n, x) => n + x.earned, 0) : null }
}
export function history(d: Discipline, today: string) {
  const days = Object.entries(d.ledger)
    .filter(([dt]) => dt <= today)
    .sort(([a], [b]) => a.localeCompare(b))
  const stats = new Map<
    string,
    {
      name: string
      run: number
      best: number
      missed: string[]
      miss: number
      total: number
      recoveries: number[]
      gap: number
    }
  >()
  const data = days.map(([date, s]) => {
    const { value, points } = score(s)
    for (const g of points) {
      if (g.key.startsWith('t:')) continue
      const r = stats.get(g.key) ?? {
        name: g.title,
        run: 0,
        best: 0,
        missed: [] as string[],
        miss: 0,
        total: 0,
        recoveries: [],
        gap: 0,
      }
      if (g.amount >= g.target) {
        r.total++
        r.run++
        r.best = Math.max(r.best, r.run)
        if (r.gap) r.recoveries.push(r.gap)
        r.gap = 0
      } else if (date < today) {
        r.total++
        r.run = 0
        r.miss++
        r.missed.push(date)
        r.gap++
      }
      stats.set(g.key, r)
    }
    return { date, value, rest: s.rest }
  })
  return { data, stats }
}
