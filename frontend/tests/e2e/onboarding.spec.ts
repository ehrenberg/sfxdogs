import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { createFirstDog, heuteHeading } from './fixtures'
import { sidebarFrom, wcagTags, welcomePages } from './pages'

for (const entry of welcomePages) {
  for (const width of [390, sidebarFrom]) {
    test(`${entry.label} hat bei ${String(width)}px keine Verstöße gegen WCAG 2.2 AA`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.goto(entry.path)
      await expect(page.getByRole('heading', { level: 1, name: entry.heading })).toBeVisible()
      await expect(page.getByRole('navigation')).toHaveCount(0)
      const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze()
      expect(results.violations).toEqual([])
    })
  }
}

test('ohne Hund führt jede Adresse zum Willkommen', async ({ page }) => {
  await page.goto('/fortschritt')
  await expect(page).toHaveURL('/willkommen')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Schön, dass ihr da seid' }),
  ).toBeVisible()
})

test('der erste Hund bleibt nach dem Neuladen erhalten', async ({ page }) => {
  await createFirstDog(page)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: heuteHeading })).toBeVisible()
  await page.goto('/willkommen')
  await expect(page).toHaveURL('/')
})
