import { test, expect } from '@playwright/test'
for (const width of [390, 1440]) {
  test('Home capture, habit history, calendar and progress at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.clock.setFixedTime(new Date(2026, 11, 15, 13, 27))
    await page.goto('./?app')
    await page.getByRole('button', { name: 'Explore sample' }).click()
    await page.locator('.mind').waitFor()
    if (width === 390) await page.locator('.mind').click()
    else await page.keyboard.press('/')
    await page.getByLabel('Capture thoughts').fill('Review launch\nCall Jo')
    await page.getByRole('button', { name: 'Add to today', exact: true }).click()
    await page.reload()
    for (const name of ['Review launch', 'Call Jo'])
      await expect(page.getByRole('checkbox', { name, exact: true })).toBeVisible()
    await page.locator('.history-toggle').click()
    await expect(page.locator('.habit-days')).toBeVisible()
    await page.locator('.dial-link').click()
    await expect(page.getByRole('dialog', { name: 'Discipline' })).toBeVisible()
    await page.getByRole('button', { name: 'Close', exact: true }).click()
    await page.locator('[title="Plan 2026-12-16"]').click()
    await expect(page.locator('.plan')).toHaveCount(1)
    await page.locator('[title="Plan 2026-12-15"]').click()
    await expect(page.locator('.plan')).toHaveCount(1)
    await expect(page.getByRole('checkbox', { name: 'Call Jo' })).toBeVisible()
  })
}
test('phone quick capture, workout navigation and focus dial use planner state', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.clock.setFixedTime(new Date(2026, 11, 15, 18, 21))
  await page.addInitScript(() => {
    Object.defineProperty(window, 'SpeechRecognition', {
      value: class {
        onresult!: (e: unknown) => void
        onend!: () => void
        start() {
          this.onresult({ results: [[{ transcript: 'Call the studio' }]] })
          this.onend()
        }
        stop() {}
      },
    })
  })
  await page.goto('./?app')
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await click('Explore sample')
  await expect(page.locator('.tools time')).toHaveText('6:21 PM')
  await click('Voice capture')
  await expect(page.getByLabel('Capture thoughts')).toHaveValue('Call the studio')
  await click('Add to today')
  await expect(page.getByRole('checkbox', { name: 'Call the studio' })).toBeVisible()
  await click('More')
  await click('Workout')
  await click('Log workout')
  await click('Today')
  await expect(page.locator('.start-lifts')).toContainText('Logged')
  await page.locator('.session-dial').click()
  await expect(page.locator('.daily-goal')).toBeFocused()
  await click('Start focus')
  await page.clock.setFixedTime(new Date(2026, 11, 15, 18, 24))
  await expect(page.locator('.session-dial strong')).toHaveText('22:00')
  await click('Pause')
  await page.reload()
  await expect(page.locator('.session-dial')).toContainText('Paused')
})
