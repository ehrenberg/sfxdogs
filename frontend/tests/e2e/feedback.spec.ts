import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { wcagTags } from './pages'

test.use({ serviceWorkers: 'block' })

interface Sent {
  path: string
  body: string
}

async function expectNoViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze()
  expect(results.violations).toEqual([])
}

async function mockApi(page: Page): Promise<Sent[]> {
  const sent: Sent[] = []
  await page.route('**/api/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    sent.push({ path, body: request.postData() ?? '' })
    if (path === '/api/survey/current') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: '01938f6e-0000-7000-8000-0000000000bb',
          text: 'Wie oft schreibst du etwas auf?',
          options: ['Täglich', 'Selten'],
        }),
      })
      return
    }
    await route.fulfill({ status: 204, body: '' })
  })
  return sent
}

test('Feedback zeigt vorher, was gesendet wird, und sendet nur das', async ({ page }) => {
  const sent = await mockApi(page)
  await page.goto('/mehr')
  await page.getByRole('link', { name: /Feedback/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Feedback' })).toBeVisible()

  await page.getByRole('button', { name: 'Feedback senden' }).click()
  await expect(page.getByText('Schreib erst ein paar Worte.')).toBeVisible()
  await page.getByText('Lob', { exact: true }).click()
  await page.getByLabel('Deine Nachricht').fill('Der Spazierweg macht mir Mut.')
  await expect(page.locator('.feedback__preview')).toContainText('Lob')
  await expect(page.locator('.feedback__preview')).toContainText('Der Spazierweg macht mir Mut.')
  await expect(page.locator('.feedback__preview')).toContainText('Keine Adresse')
  await expectNoViolations(page)
  expect(sent).toEqual([])

  await page.getByRole('button', { name: 'Feedback senden' }).click()
  await expect(page.getByText('Dein Feedback ist angekommen.')).toBeVisible()
  expect(sent.map((entry) => entry.path)).toEqual(['/api/feedback'])
  expect(Object.keys(JSON.parse(sent[0]?.body ?? '{}') as object).sort()).toEqual([
    'appVersion',
    'kind',
    'message',
    'website',
  ])
  await expectNoViolations(page)
})

test('Mini Fragen sind aus, bis man sie einschaltet', async ({ page }) => {
  const sent = await mockApi(page)
  await page.goto('/mehr/feedback')
  const toggle = page.getByRole('switch', { name: /Mini Fragen anzeigen/ })
  await expect(toggle).not.toBeChecked()
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(sent).toEqual([])

  await page.goto('/mehr/feedback')
  await toggle.click()
  await expect(page.getByText('Wie oft schreibst du etwas auf?')).toBeVisible()
  await expectNoViolations(page)
  await page.getByRole('button', { name: 'Selten' }).click()
  await expect(page.getByText('Danke für deine Antwort.')).toBeVisible()
  expect(sent.at(-1)).toEqual({
    path: '/api/survey/answers',
    body: JSON.stringify({ questionId: '01938f6e-0000-7000-8000-0000000000bb', option: 1 }),
  })
})
