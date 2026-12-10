import AxeBuilder from '@axe-core/playwright'
import { expect, heuteHeading, test } from './fixtures'
import { wcagTags } from './pages'

test('die Wochenkarte wird gezeichnet und als Bild gespeichert, ohne etwas zu senden', async ({
  page,
}) => {
  const sent: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/') && request.method() !== 'GET') {
      sent.push(request.url())
    }
  })
  await page.goto('/eintrag')
  await page.getByLabel('Was hat gut geklappt?').fill('Am Radfahrer vorbei')
  await page.getByRole('button', { name: 'Speichern' }).click()
  await expect(page.getByRole('heading', { level: 1, name: heuteHeading })).toBeVisible()

  await page.goto('/fortschritt')
  await page.getByRole('link', { name: /Unsere Woche teilen/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Unsere Woche' })).toBeVisible()
  const card = page.getByRole('img', { name: /Brunos Woche/ })
  await expect(card).toBeVisible()
  await expect(card).toHaveAccessibleName(/1 guter Moment/)

  const painted = await card.evaluate((element) => {
    if (!(element instanceof HTMLCanvasElement)) {
      return false
    }
    const pixels = element.getContext('2d')?.getImageData(0, 0, element.width, element.height).data
    return pixels !== undefined && new Set(pixels.filter((_, index) => index % 4 === 0)).size > 3
  })
  expect(painted).toBe(true)

  await page.getByRole('switch', { name: 'Name des Hundes' }).click()
  await expect(page.getByRole('img', { name: /Unsere Woche, / })).toBeVisible()
  const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze()
  expect(results.violations).toEqual([])

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Als Bild speichern' }).click()
  expect((await download).suggestedFilename()).toMatch(/^unsere-woche-\d{4}-\d{2}-\d{2}\.png$/)
  expect(sent).toEqual([])
})
