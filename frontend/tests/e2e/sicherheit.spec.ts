import { expect, test } from './fixtures'
import { innerPages, pages } from './pages'

test('die App läuft unter der strengen Content Security Policy', async ({ page }) => {
  const violations: string[] = []
  page.on('console', (message) => {
    if (
      message.text().includes('Content Security Policy') ||
      message.text().includes('Content-Security-Policy')
    ) {
      violations.push(message.text())
    }
  })

  const response = await page.request.get('/')
  const policy = response.headers()['content-security-policy'] ?? ''
  expect(policy).toContain("default-src 'self'")
  expect(policy).toContain("script-src 'self'")
  expect(policy).not.toContain('unsafe')
  expect(response.headers()['referrer-policy']).toBe('no-referrer')
  expect(response.headers()['x-content-type-options']).toBe('nosniff')

  for (const entry of [...pages, ...innerPages]) {
    await page.goto(entry.path)
    await expect(page.getByRole('heading', { level: 1, name: entry.heading })).toBeVisible()
  }
  expect(violations).toEqual([])
})
