import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, heuteHeading, test } from './fixtures'
import { wcagTags } from './pages'

async function expectNoViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze()
  expect(results.violations).toEqual([])
}

test('Snacks aus guten Momenten landen in der Rangliste', async ({ page }) => {
  await page.goto('/eintrag')
  await page.getByLabel('Was hat gut geklappt?').fill('Am Radfahrer vorbei')
  await page.getByLabel('Snack').fill('Käsewürfel')
  await page.getByRole('button', { name: 'Speichern' }).click()
  await expect(page.getByRole('heading', { level: 1, name: heuteHeading })).toBeVisible()
  await page.getByRole('link', { name: 'Snacks' }).first().click()

  await expect(page.getByText('Käsewürfel, 1 mal in 4 Wochen')).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'Käsewürfel' })).toContainText(
    '1 mal genutzt',
  )
  await expectNoViolations(page)
})

test('ein Hilfsmittel wird angelegt, bewertet und bleibt nach dem Neuladen', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/snacks')
  await page.getByRole('button', { name: 'Hilfsmittel', exact: true }).click()
  await page.getByRole('button', { name: 'Hilfsmittel anlegen' }).click()
  const sheet = page.getByRole('dialog', { name: 'Neues Hilfsmittel' })
  await sheet.getByLabel('Was nutzt ihr?').fill('Schleppleine 5 m')
  await sheet.getByRole('button', { name: 'Hilft' }).click()
  await expectNoViolations(page)
  await sheet.getByRole('button', { name: 'Hilfsmittel speichern' }).click()

  await expect(page.getByRole('button', { name: /Schleppleine 5 m/ })).toContainText('Hilft')
  await expectNoViolations(page)
  await page.reload()
  await page.getByRole('button', { name: 'Hilfsmittel', exact: true }).click()
  await expect(page.getByRole('button', { name: /Schleppleine 5 m/ })).toBeVisible()
})
