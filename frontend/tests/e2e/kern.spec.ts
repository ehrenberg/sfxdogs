import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { touchMin, wcagTags } from './pages'

async function expectNoViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze()
  expect(results.violations).toEqual([])
}

async function expectTouchTargets(page: Page): Promise<void> {
  const targets = page.locator('main button:visible, main a:visible, main textarea:visible')
  const count = await targets.count()
  expect(count).toBeGreaterThan(0)
  for (let index = 0; index < count; index += 1) {
    const box = await targets.nth(index).boundingBox()
    const name = (await targets.nth(index).textContent()) ?? ''
    expect(box?.height ?? 0, `Höhe von ${name}`).toBeGreaterThanOrEqual(touchMin)
    expect(box?.width ?? 0, `Breite von ${name}`).toBeGreaterThanOrEqual(touchMin)
  }
}

test('ein guter Moment landet auf Heute und als Zettel an der Wand', async ({ page }) => {
  await page.getByRole('link', { name: 'Gut geklappt' }).click()
  await expect(page).toHaveURL('/eintrag')
  await page.getByLabel('Was hat gut geklappt?').fill('Am Nachbarhund vorbei, ohne zu bellen.')
  await page.getByRole('button', { name: 'Abstand vergrößern' }).click()
  await page.getByLabel('Snack', { exact: true }).fill('Käse')
  await page.getByText('Das war ein erstes Mal').click()
  await page.getByRole('button', { name: 'Speichern' }).click()

  await expect(page).toHaveURL('/')
  await expect(page.getByText('Neuer Zettel an der Wand')).toBeVisible()
  await expect(page.getByText('Am Nachbarhund vorbei, ohne zu bellen.').first()).toBeVisible()
  await expect(page.getByText('1 m · Käse')).toBeVisible()
  await expect(page.getByText('Neues erstes Mal')).toBeVisible()
  await expectNoViolations(page)
  await expectTouchTargets(page)

  await page.goto('/erste-male')
  await expect(page.getByText('1 Zettel an Brunos Wand')).toBeVisible()
  await expect(page.getByRole('list', { name: 'Erste Male an Brunos Wand' })).toBeVisible()
  await expectNoViolations(page)
  await expectTouchTargets(page)

  await page.reload()
  await expect(page.getByText('1 Zettel an Brunos Wand')).toBeVisible()
})

test('der Schnellcheck zählt, speichert und führt zu den Details', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.getByRole('link', { name: 'Schnellcheck nach dem Gassi' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Wie war’s?' })).toBeVisible()
  await page.getByRole('button', { name: /Geschafft/ }).click()
  await page.getByRole('button', { name: /Geschafft/ }).click()
  await page.getByRole('button', { name: /Ausgewichen/ }).click()
  await page.getByRole('button', { name: /Eskaliert/ }).click()
  await expect(page.getByText('3 von 4 gut gelöst')).toBeVisible()
  await expectNoViolations(page)
  await expectTouchTargets(page)

  await page.getByRole('button', { name: 'Details ergänzen' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Was war los?' })).toBeVisible()
  await page.getByRole('button', { name: 'windig' }).click()
  await page.getByLabel('Beim Ausraster').fill('Hund kam um die Ecke.')
  await expectNoViolations(page)
  await expectTouchTargets(page)
  await page.getByRole('button', { name: 'Speichern' }).click()

  await expect(page).toHaveURL('/')
  await expect(page.getByRole('link', { name: /3 von 4 gut gelöst/ })).toBeVisible()
  await expectNoViolations(page)
})

test('der Schnellcheck passt bei 390 mal 700 ohne Scrollen auf den Schirm', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 })
  await page.goto('/schnellcheck')
  await expect(page.getByRole('button', { name: 'Speichern' })).toBeVisible()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollHeight - document.documentElement.clientHeight,
  )
  expect(overflow).toBeLessThanOrEqual(0)
  await expect(page.getByRole('button', { name: 'Speichern' })).toBeInViewport({ ratio: 1 })
})

test('ein erstes Mal lässt sich eintragen und wieder abnehmen', async ({ page }) => {
  await page.goto('/erste-male')
  await page.getByRole('link', { name: 'Erstes Mal eintragen' }).click()
  await page.getByLabel('Was war zum ersten Mal?').fill('Im Bus bis zur Endstation')
  await page.getByRole('button', { name: 'Alltag' }).click()
  await page.getByRole('button', { name: 'An die Wand hängen' }).click()
  await expect(page).toHaveURL('/erste-male')
  await page.getByRole('link', { name: /Im Bus bis zur Endstation/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Erstes Mal bearbeiten' })).toBeVisible()
  await expectNoViolations(page)
  await page.getByRole('button', { name: 'Zettel abnehmen' }).click()
  await expect(page.getByText('Hier ist noch Platz')).toBeVisible()
  await page.getByRole('button', { name: 'Rückgängig' }).click()
  await expect(page.getByText('1 Zettel an Brunos Wand')).toBeVisible()
})
