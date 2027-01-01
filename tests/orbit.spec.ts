import { test, expect } from '@playwright/test'

for (const width of [390, 1440]) {
  test('Orbit capture, score and calendar at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('./?app')
    await page.getByRole('button', { name: 'Start with a blank day' }).click()
    await page.getByRole('button', { name: 'Start tracking today' }).click()
    const score = page.locator('.orbit-score')
    const initial = await score.getAttribute('aria-label')
    await page.locator('.ritual').first().click()
    await expect(score).not.toHaveAttribute('aria-label', initial!)
    await page.locator('.show-entry').click()
    const input = page.locator('.orbit-input input')
    await input.fill('Review launch 2pm')
    await page.locator('.orbit-input button').click()
    await expect(input).toHaveValue('')
    await expect(page.getByRole('checkbox', { name: 'Review launch' })).toBeVisible()
    await expect(page.locator('.water .level')).toHaveCSS('transition-duration', '0s')
    const dates = page.locator('.horizon-track button:visible')
    if (width === 390) await expect(dates).toHaveCount(7)
    else await expect(dates).toHaveCount(14)
    expect((await dates.nth(1).boundingBox())!.x).toBeGreaterThan((await dates.first().boundingBox())!.x)
    const expand = page.locator('.month-head button').first()
    await expand.click()
    expect([28, 35, 42]).toContain(await dates.count())
    await expand.click()
    await page.locator('.horizon-track button:not([aria-current])').first().click()
    await expect(page.getByRole('button', { name: 'Back to today' })).toBeVisible()
    await page.getByRole('button', { name: 'Back to today' }).click()
    await page.locator('.focus-jump').click()
    await expect(page.locator('.daily-goal')).toBeFocused()
    await page.locator('.deep-work .pill').click()
    await expect(page.locator('.project-banner')).toBeVisible()
  })
}

test('exercise highlights follow selection and the next task gets focus', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 15, 13, 27))
  await page.goto('./?app')
  await page.getByRole('button', { name: 'Explore sample' }).click()
  await page.locator('.next-link').click()
  await expect(page.locator('.task.current .task-label')).toBeFocused()
  const figure = page.locator('.training canvas')
  await expect(figure).toHaveAttribute('aria-label', /shoulders, chest highlighted/)
  await page.locator('.start-lifts').click()
  await page.locator('.lift').nth(1).click()
  await expect(figure).toHaveAttribute('aria-label', /Muscles · chest highlighted/)
  await page.locator('.lift').nth(1).click()
  await expect(figure).toHaveAttribute('aria-label', /shoulders, chest highlighted/)
})
test('workout preview supports small screens and the canvas fallback', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      return type.startsWith('webgl') ? null : Reflect.apply(original, this, [type, ...args])
    } as typeof original
  })
  await page.goto('./')
  await page.locator('#training').scrollIntoViewIfNeeded()
  await page.locator('#training').getByText('Squats').click()
  const model = page.locator('#training canvas')
  await expect(model).toHaveAttribute('data-engine', 'Canvas')
  await expect(model).toHaveAttribute('aria-label', /thighs, glutes highlighted/)
  await page.locator('#training').getByText('Skeleton').click()
  await expect(model).toHaveAttribute('aria-label', /Skeleton/)
  expect(
    await page.locator('#training').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  ).toBeTruthy()
})
