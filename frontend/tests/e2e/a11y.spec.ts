import AxeBuilder from '@axe-core/playwright'
import { expect, test } from './fixtures'
import { innerPages, pages, sidebarFrom, wcagTags } from './pages'

for (const entry of [...pages, ...innerPages]) {
  test(`${entry.label} hat keine Verstöße gegen WCAG 2.2 AA`, async ({ page }) => {
    await page.goto(entry.path)
    await expect(page.getByRole('heading', { level: 1, name: entry.heading })).toBeVisible()
    const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze()
    expect(results.violations).toEqual([])
  })

  test(`${entry.label} hat mit Sidebar keine Verstöße gegen WCAG 2.2 AA`, async ({ page }) => {
    await page.setViewportSize({ width: sidebarFrom, height: 800 })
    await page.goto(entry.path)
    await expect(page.getByRole('heading', { level: 1, name: entry.heading })).toBeVisible()
    const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze()
    expect(results.violations).toEqual([])
  })
}

test('die Seite ist deutsch ausgezeichnet', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'de')
})
