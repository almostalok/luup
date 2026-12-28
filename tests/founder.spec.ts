import { test, expect } from '@playwright/test'
import { understand, initial } from '../src/model'
import { parsePlanner } from '../src/backup'
test('deadline is separate from scheduling', () => {
  const p = initial('', false)
  const t = understand('Patch checkout by Friday 45m high priority', '2026-12-15', p)
  expect(t).toMatchObject({
    title: 'Patch checkout',
    planned: false,
    meta: { deadline: '2026-12-18', minutes: 45, high: true },
  })
  expect(
    parsePlanner(JSON.stringify({ ...p, hours: { start: '09:00', end: '18:00' } })).hours?.end,
  ).toBe('18:00')
})
for (const width of [390, 1340])
  test('interrupt and resume ' + width, async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 11, 15, 9, 0))
    await page.setViewportSize({ width, height: 820 })
    await page.goto('./?app')
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
    await click('Explore sample')
    await click('Start focus')
    const current = await page.locator('.founder .focus-title').innerText()
    const add = page.getByPlaceholder('Add to list')
    await add.fill('urgent Fix checkout 15m')
    await add.press('Enter')
    await page.clock.setFixedTime(new Date(2026, 11, 15, 9, 32))
    await click('Pause and switch')
    await expect(page.locator('.founder .focus-title')).toHaveText('Fix checkout')
    await page.clock.setFixedTime(new Date(2026, 11, 15, 9, 45))
    await page.reload()
    await click('Complete')
    await expect(page.locator('.founder .focus-title')).toHaveText(current)
    await expect(page.locator('.founder strong')).toHaveText('32:00')
    await click('Resume')
    await expect(page.locator('.founder')).toContainText('Pause')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  })
test('linked priorities and declining a switch preserve work', async ({ page }) => {
  await page.goto('./?app')
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await click('Start with a blank day')
  const input = page.getByPlaceholder('Add a priority')
  await input.fill('Ship dashboard')
  await input.press('Enter')
  await click('Start focus')
  const quick = page.getByPlaceholder('Add to list')
  await quick.fill('urgent Test payments')
  await quick.press('Enter')
  await click('Keep working')
  await expect(page.locator('.founder .focus-title')).toHaveText('Ship dashboard')
  await click('Complete')
  for (const card of ['.plan', '.top'])
    await expect(page.locator(card).getByRole('checkbox', { name: 'Ship dashboard' })).toBeChecked()
  await page.reload()
  await expect(page.locator('.founder .focus-title')).toHaveText('Test payments')
})
