import { expect, test } from '@playwright/test'
import { initial, emptyDay, shift } from '../src/model'
import {
  createSnapshot,
  defaults,
  recordDay,
  score,
  history,
  portions,
  type Snapshot,
} from '../src/discipline'
import { parsePlanner } from '../src/backup'
import { reconcile } from '../src/merge'
const date = '2026-12-30'
function sample(): Snapshot {
  const habits = {
    title: 'Wake',
    category: 'Habits' as const,
    importance: 3,
    target: 1,
    amount: 1,
    rest: false,
    enabled: true,
  }
  return {
    rest: false,
    weights: { Habits: 60, Focus: 40, Routines: 0, Priorities: 0 },
    goals: {
      a: habits,
      b: { ...habits, title: 'Walk', importance: 1, amount: 0 },
      focus: { ...habits, title: 'Focus', category: 'Focus', target: 60, amount: 45 },
    },
  }
}
test('weighted points, rest, caps, and neutral days', () => {
  const s = sample()
  expect(score(s).value).toBe(75)
  expect(score(s).points.reduce((n, g) => n + g.left, 0)).toBe(25)
  s.goals.focus.rest = true
  expect(score(s).value).toBe(75)
  expect(s.goals.focus.amount).toBe(45)
  s.rest = true
  expect(score(s).value).toBe(100)
  s.weights.Habits = 0
  expect(score(s).value).toBeNull()
  s.goals.focus.rest = false
  s.goals.focus.amount = 180
  expect(score(s).value).toBe(100)
})
test('a partial day breaks a streak, rest pauses it, and completed days stay frozen', () => {
  const d = defaults(date)
  for (let i = 0; i < 4; i++) {
    const s = sample()
    if (i !== 3) s.goals.focus.amount = 60
    if (i === 1) s.goals.focus.rest = true
    d.ledger[shift(date, i)] = s
  }
  const today = shift(date, 4)
  const r = history(d, today).stats.get('focus')!
  expect([r.best, r.run, r.miss]).toEqual([2, 0, 1])
  d.weights.Focus = 12
  const next = recordDay({ ...initial(date, false), discipline: d }, today)
  expect(next.discipline!.ledger[date].weights.Focus).toBe(40)
  expect(next.discipline!.ledger[today].weights.Focus).toBe(12)
})
test('a linked priority counts once, moved work counts until excused, additions await approval', () => {
  const p = initial(date, false),
    d = defaults(date)
  d.weights = { Habits: 0, Routines: 0, Priorities: 100, Focus: 0 }
  const day = (p.days[date] = emptyDay())
  day.tasks = Array.from({ length: 5 }, (_, i) => ({ id: String(i), title: 'Test ' + i, done: i !== 4 }))
  day.priorities = [{ ...day.tasks[0], id: 'copy', ref: '0' }]
  const start = createSnapshot(p, d, date)
  expect(score(start).points).toHaveLength(5)
  day.tasks.pop()
  day.tasks.push({ id: 'later', title: 'Later', done: false })
  const s = createSnapshot(p, d, date, start)
  expect(s.goals['t:later'].pending).toBeTruthy()
  expect(score(s).value).toBe(80)
  s.goals['t:4'].rest = true
  expect(score(s).value).toBe(100)
})
test('split focus at midnight in the saved timezone and preserve paused minutes', () => {
  const s = {
    id: 'id',
    title: 'work',
    started: Date.parse('2026-12-30T18:15Z'),
    elapsed: 0,
    owner: 'one',
  }
  const parts = portions(s, 'Asia/Kolkata', s.started + 1800000)
  expect(parts).toEqual({ [date]: 900000, '2026-12-31': 900000 })
  expect(
    portions({ ...s, started: 0, elapsed: 1800000, portions: parts }, 'Asia/Kolkata', Date.now()),
  ).toEqual(parts)
})
test('restore and merge offline routines without losing a workout or rest decision', () => {
  const base = recordDay({ ...initial(date, false), discipline: defaults(date) }, date)
  const a = parsePlanner(JSON.stringify(base)),
    b = structuredClone(base)
  a.discipline!.ledger[date].goals['s:step-0'].amount = 1
  b.discipline!.ledger[date].goals['s:step-1'].rest = true
  b.discipline!.ledger[date].workout = true
  for (const [l, r] of [
    [a, b],
    [b, a],
  ]) {
    const s = reconcile(base, l, r)!.discipline!.ledger[date]
    expect(s.goals['s:step-0'].amount).toBe(1)
    expect(s.goals['s:step-1'].rest && s.workout).toBe(true)
  }
})
for (const width of [390, 1360])
  test('daily routines, workout model and progress survive reload ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 855 })
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
    await page.goto('./?app')
    await click('Start with a blank day')
    await click('Start tracking today')
    await page.locator('.ritual').first().click()
    await page.locator('.start-lifts').click()
    await click('Skeleton')
    await expect(page.locator('.figure canvas')).toHaveAttribute('aria-label', /Skeleton/)
    await page.locator('.figure canvas').press('ArrowRight')
    await click('Reset rotation')
    await click('Muscles')

    await click('Log workout')
    await page.reload()
    await expect(page.locator('.training .pill')).toHaveText('Logged ✓')
    await expect(page.locator('.ritual').first()).toHaveAttribute('aria-pressed', 'true')
    if (width === 390) await click('More')
    await click('Progress')
    await click('Commitments')
    await click('Rest today')
    await click('Resume day')
    await click('Routines')
    await page.getByPlaceholder('New routine step').fill('Open curtains')
    await click('Add step')
    await expect(page.locator('.routines')).toContainText('Open curtains')
    await click('Scoring')
    await expect(page.locator('.progress-view')).toContainText('Effective tomorrow')
    await click('Overview')
    await click('90 days')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  })
