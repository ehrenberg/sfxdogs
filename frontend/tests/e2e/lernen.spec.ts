import AxeBuilder from '@axe-core/playwright'
import { test as bare } from '@playwright/test'
import type { Page } from '@playwright/test'
import { createFirstDog, dogName, expect } from './fixtures'
import { wcagTags } from './pages'

bare.use({ serviceWorkers: 'block' })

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

bare(
  'Lernen ist nach dem Einrichten an, zeigt das Paket und sendet genau das',
  async ({ page }) => {
    await createFirstDog(page, true)
    const sent = await mockApi(page)
    const packages = (): Sent[] =>
      sent.filter((request) => request.path === '/api/learning/packages')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/mehr')
    await page.getByRole('link', { name: /Beim Lernen helfen/ }).click()
    const toggle = page.getByRole('switch', { name: 'Beim Lernen helfen' })
    await expect(toggle).toHaveAttribute('aria-checked', 'true')
    await expect.poll(() => packages().length).toBe(1)
    const first: unknown = JSON.parse(packages()[0]?.body ?? '{}')
    expect(first).toMatchObject({ terms: [], entries: 0, walks: 0, dogs: 1 })
    expect(Object.keys(first as object).sort()).toEqual([
      'appVersion',
      'contributorId',
      'dogs',
      'entries',
      'terms',
      'walks',
    ])
    expect(packages()[0]?.body).not.toContain(dogName)
    await expectNoViolations(page)

    await toggle.click()
    await expect(page.getByText('auf dem Server gelöscht')).toBeVisible()
    expect(
      sent.filter(
        (request) =>
          request.method === 'DELETE' && request.path.startsWith('/api/learning/packages/'),
      ),
    ).toHaveLength(1)

    await page.goto('/themen')
    await page.getByRole('button', { name: 'Thema anlegen' }).click()
    const sheet = page.getByRole('dialog', { name: 'Neues Thema' })
    await sheet.getByLabel('Was übt ihr?').fill('Bahn fahren')
    await sheet.getByRole('button', { name: 'Thema speichern' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Bahn fahren' })).toBeVisible()

    await page.goto('/mehr/lernen')
    await expect(toggle).toHaveAttribute('aria-checked', 'false')
    await expect(page.getByRole('definition').filter({ hasText: 'Bahn fahren' })).toBeVisible()
    await expect(page.getByRole('checkbox', { name: 'Bahn fahren' })).toBeChecked()
    expect(packages()).toHaveLength(1)

    await toggle.click()
    await expect(page.getByText('Dein erstes Paket ist gesendet.')).toBeVisible()
    expect(packages()).toHaveLength(2)
    expect(JSON.parse(packages()[1]?.body ?? '{}')).toMatchObject({
      terms: [{ kind: 'topic', text: 'Bahn fahren' }],
    })

    await page.getByText('Bahn fahren', { exact: true }).last().click()
    await expect(page.getByRole('checkbox', { name: 'Bahn fahren' })).not.toBeChecked()
    await expect(page.getByRole('definition').filter({ hasText: 'Bahn fahren' })).toBeHidden()
    await expect.poll(() => packages().length).toBe(3)
    expect(JSON.parse(packages()[2]?.body ?? '{}')).toMatchObject({ terms: [] })
    await expectNoViolations(page)
  },
)

bare(
  'beim Einrichten lässt sich Lernen ausschalten, dann wird nichts gesendet',
  async ({ page }) => {
    const sent = await mockApi(page)
    await page.goto('/')
    await page.getByRole('link', { name: 'Los geht’s' }).click()
    const toggle = page.getByRole('switch', { name: /Beim Lernen helfen/ })
    await expect(toggle).toHaveAttribute('aria-checked', 'true')
    await expectNoViolations(page)
    await toggle.click()
    await page.getByLabel('Name').fill(dogName)
    await page.getByRole('button', { name: 'Weiter' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText(dogName)
    await expect(page.getByText('Hilfst du beim Lernen mit?')).toBeHidden()
    await page.goto('/mehr/lernen')
    await expect(page.getByRole('switch', { name: 'Beim Lernen helfen' })).toHaveAttribute(
      'aria-checked',
      'false',
    )
    expect(sent.filter((request) => request.path.includes('learning'))).toEqual([])
  },
)
