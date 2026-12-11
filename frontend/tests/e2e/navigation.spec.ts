import { expect, test } from './fixtures'
import { navigationName, pages, sidebarFrom, touchMin } from './pages'

test('die Navigation führt zu allen fünf Zielen', async ({ page }) => {
  await page.goto('/')
  const navigation = page.getByRole('navigation', { name: navigationName })
  await expect(navigation).toHaveCount(1)
  for (const entry of [...pages].reverse()) {
    const link = navigation.getByRole('link', { name: entry.label, exact: true })
    await link.click()
    await expect(page).toHaveURL(entry.path)
    await expect(page.getByRole('heading', { level: 1, name: entry.heading })).toBeVisible()
    await expect(page).toHaveTitle(`${entry.label} | SFX Dogs`)
    await expect(link).toHaveAttribute('aria-current', 'page')
    await expect(navigation.locator('[aria-current="page"]')).toHaveCount(1)
    await expect(page.getByRole('main')).toBeFocused()
  }
})

test('eine unbekannte Adresse führt zu Heute', async ({ page }) => {
  await page.goto('/gibt-es-nicht')
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Heute mit Bruno' })).toBeVisible()
})

test('bei 390px ist die BottomNav sichtbar und die Sidebar nicht', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.locator('.bottom-nav')).toBeVisible()
  await expect(page.locator('.sidebar')).toBeHidden()
  const box = await page.locator('.bottom-nav').boundingBox()
  expect(box?.width).toBe(390)
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBe(844)
})

test('beim Scrollen bleibt die BottomNav stehen, weil nur der Inhalt scrollt', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 })
  await page.goto('/mehr')
  const main = page.getByRole('main')
  await main.evaluate((element) => {
    element.scrollTop = element.scrollHeight
  })
  expect(await main.evaluate((element) => element.scrollTop)).toBeGreaterThan(0)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(500)
  const box = await page.locator('.bottom-nav').boundingBox()
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBe(500)
  await expect(page.getByText('sfxdogs.bastianswelt.de')).toBeInViewport()
})

test('die Marke im Kopf führt zur Startseite', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/mehr')
  const home = page.getByRole('link', { name: 'SFX Dogs, zur Startseite' })
  const box = await home.boundingBox()
  expect(box?.height).toBeGreaterThanOrEqual(touchMin)
  await home.click()
  await expect(page).toHaveURL('/')
})

test('ein neuer Seitenaufruf beginnt oben, Zurück führt an die alte Stelle', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 })
  await page.goto('/mehr')
  const main = page.getByRole('main')
  await main.evaluate((element) => {
    element.scrollTop = element.scrollHeight
  })
  const before = await main.evaluate((element) => element.scrollTop)
  expect(before).toBeGreaterThan(0)
  await page.getByRole('link', { name: 'Datenschutz' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Datenschutz' })).toBeVisible()
  expect(await main.evaluate((element) => element.scrollTop)).toBe(0)
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1, name: 'Mehr' })).toBeVisible()
  await expect.poll(() => main.evaluate((element) => element.scrollTop)).toBe(before)
})

test('knapp unter 960px bleibt die BottomNav', async ({ page }) => {
  await page.setViewportSize({ width: sidebarFrom - 1, height: 800 })
  await page.goto('/')
  await expect(page.locator('.bottom-nav')).toBeVisible()
  await expect(page.locator('.sidebar')).toBeHidden()
})

test('ab 960px ersetzt die Sidebar die BottomNav', async ({ page }) => {
  await page.setViewportSize({ width: sidebarFrom, height: 800 })
  await page.goto('/')
  await expect(page.locator('.sidebar')).toBeVisible()
  await expect(page.locator('.bottom-nav')).toBeHidden()
  await expect(page.locator('.sidebar').getByText('SFX Dogs')).toBeVisible()
})

for (const width of [390, sidebarFrom]) {
  test(`die Treffflächen der Navigation sind bei ${String(width)}px mindestens 44px groß`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/')
    const links = page.getByRole('navigation', { name: navigationName }).getByRole('link')
    await expect(links).toHaveCount(pages.length)
    for (const link of await links.all()) {
      const box = await link.boundingBox()
      expect(box?.width).toBeGreaterThanOrEqual(touchMin)
      expect(box?.height).toBeGreaterThanOrEqual(touchMin)
    }
  })
}

test('der Skip Link führt mit der Tastatur zum Inhalt', async ({ page }) => {
  await page.goto('/')
  const skip = page.getByRole('link', { name: 'Zum Inhalt springen' })
  await expect(skip).not.toBeInViewport()
  await skip.focus()
  await expect(skip).toBeInViewport()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
})

test('Schriften und Farben kommen aus dem Designsystem', async ({ page }) => {
  const foreign: string[] = []
  page.on('request', (request) => {
    if (!request.url().startsWith('http://127.0.0.1:4173/')) {
      foreign.push(request.url())
    }
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready
    return {
      display: document.fonts.check('800 32px "Baloo 2"'),
      text: document.fonts.check('700 16px "Nunito"'),
      families: [...document.fonts]
        .filter((font) => font.status === 'loaded')
        .map((font) => font.family),
      heading: getComputedStyle(document.querySelector('h1') ?? document.body).fontFamily,
      ground: getComputedStyle(document.body).backgroundColor,
      sun: getComputedStyle(document.documentElement).getPropertyValue('--sun').trim(),
    }
  })
  expect(loaded.display).toBe(true)
  expect(loaded.text).toBe(true)
  expect(loaded.families.join(' ')).toContain('Baloo 2')
  expect(loaded.families.join(' ')).toContain('Nunito')
  expect(loaded.heading).toContain('Baloo 2')
  expect(loaded.sun).toBe('#fbe7a1')
  expect(loaded.ground).toBe('rgb(251, 231, 161)')
  expect(foreign).toEqual([])
})
