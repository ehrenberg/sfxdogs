import { expect, test } from '@playwright/test'

test('die App startet nach dem ersten Laden ohne Netz', async ({ page, context }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Hallo SFX Dogs' })).toBeVisible()
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready
    const worker = registration.active
    if (worker !== null && worker.state !== 'activated') {
      await new Promise<void>((resolve) => {
        worker.addEventListener('statechange', () => {
          if (worker.state === 'activated') {
            resolve()
          }
        })
      })
    }
  })

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Hallo SFX Dogs' })).toBeVisible()
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready
    return document.fonts.check('800 32px "Baloo 2"') && document.fonts.check('700 16px "Nunito"')
  })
  expect(fonts).toBe(true)

  await page.goto('/fortschritt')
  await expect(page.getByRole('heading', { level: 1, name: 'Fortschritt' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Hauptnavigation' })).toBeVisible()
})
