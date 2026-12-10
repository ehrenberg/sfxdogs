import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { touchMin } from './pages'

const wcagTags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

test.beforeEach(async ({ page }) => {
  await page.goto('/bausteine')
  await expect(page.getByRole('heading', { level: 1, name: 'Bausteine' })).toBeVisible()
})

test('die Bausteine haben keine Verstöße gegen WCAG 2.2 AA', async ({ page }) => {
  const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze()
  expect(results.violations).toEqual([])
})

test('jede Trefffläche ist mindestens 44px groß', async ({ page }) => {
  const targets = page.locator(
    'main button:visible, main a:visible, main input:visible, main textarea:visible',
  )
  const count = await targets.count()
  expect(count).toBeGreaterThan(30)
  for (let index = 0; index < count; index += 1) {
    const target = targets.nth(index)
    const box = await target.boundingBox()
    const type = await target.getAttribute('type')
    if (box === null || type === 'checkbox' || type === 'radio') {
      continue
    }
    const name = (await target.textContent()) ?? (await target.getAttribute('aria-label')) ?? ''
    expect(box.height, `Höhe von ${name}`).toBeGreaterThanOrEqual(touchMin)
    expect(box.width, `Breite von ${name}`).toBeGreaterThanOrEqual(touchMin)
  }
})

test('Hauptknöpfe und Zähler sind mindestens 56px hoch', async ({ page }) => {
  for (const name of ['Gut geklappt', 'Geschafft', 'Ausgewichen', 'Eskaliert']) {
    const box = await page.getByRole('button', { name }).first().boundingBox()
    expect(box?.height ?? 0, name).toBeGreaterThanOrEqual(56)
  }
})

test('das Blatt hält den Fokus, schließt mit Escape und gibt den Fokus zurück', async ({
  page,
  browserName,
}) => {
  test.skip(browserName === 'webkit', 'WebKit fokussiert Knöpfe mit Tab nur nach Systemeinstellung')
  const opener = page.getByRole('button', { name: 'Blatt öffnen' })
  await opener.focus()
  await page.keyboard.press('Enter')
  const sheet = page.getByRole('dialog', { name: 'Hund wählen' })
  await expect(sheet).toBeVisible()
  for (let step = 0; step < 6; step += 1) {
    await page.keyboard.press('Tab')
    expect(await sheet.evaluate((element) => element.contains(document.activeElement))).toBe(true)
  }
  const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze()
  expect(results.violations).toEqual([])
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await expect(opener).toBeFocused()
})

test('die Nachfrage startet auf Abbrechen', async ({ page }) => {
  await page.getByRole('button', { name: 'Nachfrage öffnen' }).click()
  const dialog = page.getByRole('alertdialog', { name: 'Eintrag löschen?' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Abbrechen' }).last()).toBeFocused()
})

test('Chips, Schalter und Hundeumschalter gehen mit der Tastatur', async ({ page }) => {
  const chip = page.getByRole('button', { name: 'Regen' })
  await chip.focus()
  await page.keyboard.press('Space')
  await expect(chip).toHaveAttribute('aria-pressed', 'true')

  const toggle = page.getByRole('switch', { name: /Mini Fragen/ })
  await toggle.focus()
  await page.keyboard.press('Enter')
  await expect(toggle).toHaveAttribute('aria-checked', 'true')

  const switcher = page.getByRole('button', { name: /Hund wechseln/ })
  await switcher.focus()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('menu')).toBeVisible()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('menu')).toBeHidden()
  await expect(switcher).toHaveText('Mila')
})

test('Zähler sagen ihren Stand an', async ({ page }) => {
  await page.getByRole('button', { name: /Geschafft/ }).click()
  await expect(page.getByText('Geschafft: 5')).toBeAttached()
})

test('ohne Bewegung laufen keine langen Übergänge', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.getByRole('button', { name: 'Blatt öffnen' }).click()
  const panel = page.getByRole('dialog', { name: 'Hund wählen' })
  await expect(panel).toBeVisible()
  const seconds = await panel.evaluate((element) => {
    const style = getComputedStyle(element)
    return Math.max(
      Number.parseFloat(style.animationDuration) || 0,
      Number.parseFloat(style.transitionDuration) || 0,
    )
  })
  expect(seconds).toBeLessThan(0.01)
})
