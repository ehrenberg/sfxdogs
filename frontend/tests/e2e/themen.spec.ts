import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { touchMin, wcagTags } from './pages'

async function expectNoViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze()
  expect(results.violations).toEqual([])
}

test('ein Thema bekommt Methode und Aufgabe, die Aufgabe erscheint im Schnellcheck', async ({
  page,
}) => {
  await page.goto('/mehr')
  await page.getByRole('link', { name: /Themen und Methoden/ }).click()
  await page.getByRole('button', { name: 'Thema anlegen' }).click()
  const topicSheet = page.getByRole('dialog', { name: 'Neues Thema' })
  await topicSheet.getByLabel('Was übt ihr?').fill('Hundebegegnungen')
  await topicSheet.getByRole('button', { name: 'Draußen' }).click()
  await expectNoViolations(page)
  await topicSheet.getByRole('button', { name: 'Thema speichern' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Hundebegegnungen' })).toBeVisible()

  await page.getByRole('button', { name: 'Methode hinzufügen' }).click()
  const methodSheet = page.getByRole('dialog', { name: 'Neue Methode' })
  await methodSheet.getByLabel('Methode').fill('Im Bogen vorbeigehen')
  await methodSheet.getByRole('button', { name: 'Hilft' }).click()
  await expectNoViolations(page)
  await methodSheet.getByRole('button', { name: 'Methode speichern' }).click()
  await expect(page.getByRole('button', { name: /Im Bogen vorbeigehen/ })).toBeVisible()

  await page.getByLabel('Neue Aufgabe').fill('Blickkontakt auf Signal')
  await page.getByRole('button', { name: 'Aufgabe anlegen' }).click()
  await expect(page.getByRole('switch', { name: /Blickkontakt auf Signal/ })).toBeChecked()
  await expect(page.getByText('1 von höchstens 3 aktiv')).toBeVisible()
  await expectNoViolations(page)

  const targets = page.locator('main button:visible, main a:visible')
  for (const target of await targets.all()) {
    const box = await target.boundingBox()
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(touchMin)
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(touchMin)
  }

  await page.goto('/themen')
  await expect(page.getByText('Draußen · 1 Methode, 1 hilft')).toBeVisible()
  await expectNoViolations(page)

  await page.goto('/schnellcheck')
  await expect(page.getByText('Blickkontakt auf Signal')).toBeVisible()
  await expect(page.getByText('Thema Hundebegegnungen')).toBeVisible()
  await expectNoViolations(page)
})

test('ein geteilter Link wartet im Eingang und wird zur Methode', async ({ page }) => {
  await page.goto(
    `/teilen?title=${encodeURIComponent('Video zum Bogen')}&text=${encodeURIComponent('https://www.youtube.com/watch?v=abc')}`,
  )
  await expect(page.getByLabel('Link', { exact: true })).toHaveValue(
    'https://www.youtube.com/watch?v=abc',
  )
  await page.getByRole('button', { name: 'Später' }).click()
  await expect(page).toHaveURL('/themen')
  await page.getByRole('link', { name: /1 geteilter Link wartet auf ein Thema/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Geteilte Links' })).toBeVisible()
  await expectNoViolations(page)

  await page.getByRole('link', { name: /Video zum Bogen/ }).click()
  await page.getByRole('button', { name: 'Neues Thema' }).click()
  await page.getByLabel('Neues Thema').fill('Radfahrer')
  await expectNoViolations(page)
  await page.getByRole('button', { name: 'Speichern' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Radfahrer' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Video zum Bogen/ })).toBeVisible()
  await expect(page.getByText('Video, YouTube')).toBeVisible()

  await page.goto('/themen/eingang')
  await expect(page.getByText('Hier wartet nichts')).toBeVisible()
})
