import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { dogName, expect, test } from './fixtures'
import { wcagTags } from './pages'

test.use({ serviceWorkers: 'block' })

interface Sent {
  method: string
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
    sent.push({
      method: request.method(),
      path: new URL(request.url()).pathname,
      body: request.postData() ?? '',
    })
    await route.fulfill({ status: 204, body: '' })
  })
  return sent
}

test('Lernen ist aus, zeigt das Paket und sendet erst nach dem Einschalten genau das', async ({
  page,
}) => {
  const sent = await mockApi(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/themen')
  await page.getByRole('button', { name: 'Thema anlegen' }).click()
  const sheet = page.getByRole('dialog', { name: 'Neues Thema' })
  await sheet.getByLabel('Was übt ihr?').fill('Bahn fahren')
  await sheet.getByRole('button', { name: 'Thema speichern' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Bahn fahren' })).toBeVisible()

  await page.goto('/mehr')
  await page.getByRole('link', { name: /Beim Lernen helfen/ }).click()
  const toggle = page.getByRole('switch', { name: 'Beim Lernen helfen' })
  await expect(toggle).toHaveAttribute('aria-checked', 'false')
  await expect(page.getByRole('definition').filter({ hasText: 'Bahn fahren' })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Bahn fahren' })).toBeChecked()
  await expectNoViolations(page)
  expect(sent.filter((request) => request.path.includes('learning'))).toEqual([])

  await toggle.click()
  await expect(page.getByText('Dein erstes Paket ist gesendet.')).toBeVisible()
  await expectNoViolations(page)
  const packages = sent.filter((request) => request.path === '/api/learning/packages')
  expect(packages).toHaveLength(1)
  const body: unknown = JSON.parse(packages[0]?.body ?? '{}')
  expect(body).toMatchObject({
    terms: [{ kind: 'topic', text: 'Bahn fahren' }],
    entries: 0,
    walks: 0,
    dogs: 1,
  })
  expect(Object.keys(body as object).sort()).toEqual([
    'appVersion',
    'contributorId',
    'dogs',
    'entries',
    'terms',
    'walks',
  ])
  expect(packages[0]?.body).not.toContain(dogName)

  await page.getByText('Bahn fahren', { exact: true }).last().click()
  await expect(page.getByRole('checkbox', { name: 'Bahn fahren' })).not.toBeChecked()
  await expect(page.getByRole('definition').filter({ hasText: 'Bahn fahren' })).toBeHidden()
  await expect
    .poll(() => sent.filter((request) => request.path === '/api/learning/packages').length)
    .toBe(2)
  const replaced: unknown = JSON.parse(
    sent.filter((request) => request.path === '/api/learning/packages')[1]?.body ?? '{}',
  )
  expect(replaced).toMatchObject({ terms: [] })
  await expectNoViolations(page)

  await toggle.click()
  await expect(page.getByText('auf dem Server gelöscht')).toBeVisible()
  expect(
    sent.filter(
      (request) =>
        request.method === 'DELETE' && request.path.startsWith('/api/learning/packages/'),
    ),
  ).toHaveLength(1)
})
