import { expect, test } from '@playwright/test'

test('das Manifest beschreibt die App auf Deutsch', async ({ page, request }) => {
  await page.goto('/')
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(href).not.toBeNull()
  const response = await request.get(href ?? '')
  expect(response.ok()).toBe(true)
  const manifest: unknown = await response.json()
  expect(manifest).toMatchObject({
    name: 'SFX Dogs',
    lang: 'de',
    display: 'standalone',
    theme_color: '#fbe7a1',
    background_color: '#fbe7a1',
    share_target: {
      action: '/teilen',
      method: 'GET',
      params: { title: 'title', text: 'text', url: 'url' },
    },
  })
  for (const icon of ['pwa-192.png', 'pwa-512.png', 'pwa-maskable-512.png']) {
    expect((await request.get(`/${icon}`)).ok()).toBe(true)
  }
})
