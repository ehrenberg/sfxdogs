import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { wcagTags } from './pages'

async function expectNoViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze()
  expect(results.violations).toEqual([])
}

test('ein Gewicht und ein Medikament werden eingetragen und bleiben auf dem Gerät', async ({
  page,
}) => {
  const sent: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/') && request.method() !== 'GET') {
      sent.push(request.url())
    }
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/mehr')
  await page.getByRole('link', { name: /Gesundheit/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Gesundheit' })).toBeVisible()
  await expect(page.getByText('Gesundheitsdaten bleiben auf diesem Gerät.')).toBeVisible()
  await expectNoViolations(page)

  await page.getByRole('button', { name: 'Eintrag hinzufügen' }).click()
  const sheet = page.getByRole('dialog', { name: 'Neuer Eintrag' })
  await sheet.getByRole('button', { name: 'Gewicht' }).click()
  await sheet.getByLabel('Gewicht').fill('21,4')
  await expectNoViolations(page)
  await sheet.getByRole('button', { name: 'Eintrag speichern' }).click()
  await expect(page.getByRole('button', { name: /21,4 kg/ })).toBeVisible()

  await page.getByRole('button', { name: 'Eintrag hinzufügen' }).click()
  await sheet.getByRole('button', { name: 'Medikament' }).click()
  await sheet.getByRole('button', { name: 'Eintrag speichern' }).click()
  await expect(sheet.getByText('Wie heißt das Medikament?')).toBeVisible()
  await expectNoViolations(page)
  await sheet.getByLabel('Medikament').fill('Schmerzmittel')
  await sheet.getByRole('button', { name: 'Eintrag speichern' }).click()
  await expect(page.getByRole('button', { name: /Schmerzmittel/ })).toBeVisible()
  await expectNoViolations(page)

  await page.reload()
  await expect(page.getByRole('button', { name: /Schmerzmittel/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /21,4 kg/ })).toBeVisible()
  expect(sent).toEqual([])
})
