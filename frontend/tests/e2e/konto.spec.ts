import AxeBuilder from '@axe-core/playwright'
import type { Page, Route } from '@playwright/test'
import { dogName, expect, test } from './fixtures'
import { touchMin, wcagTags } from './pages'

const email = 'basti@example.org'
const code = '123456'
const layoutRounding = 0.01

interface StoredRecord {
  table: string
  id: string
  rev: number
  payload: string
}

interface FakeApi {
  records: StoredRecord[]
  keyBundle: string | null
  bodies: string[]
}

test.use({ serviceWorkers: 'block' })

async function expectNoViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze()
  expect(results.violations).toEqual([])
}

async function mockApi(page: Page): Promise<FakeApi> {
  const api: FakeApi = { records: [], keyBundle: null, bodies: [] }
  let signedIn = false
  const account = (): object => ({
    id: '01938f6e-0000-7000-8000-0000000000aa',
    email,
    keyBundle: api.keyBundle,
    admin: false,
  })
  const json = (route: Route, status: number, body?: object): Promise<void> =>
    route.fulfill({
      status,
      contentType: status >= 400 ? 'application/problem+json' : 'application/json',
      body: body === undefined ? '' : JSON.stringify(body),
    })

  await page.route('**/api/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    const text = request.postData() ?? ''
    api.bodies.push(text)
    const body = (text === '' ? {} : JSON.parse(text)) as Record<string, unknown>
    if (path === '/api/account/login') {
      return json(route, 204)
    }
    if (path === '/api/account/verify') {
      if (body.code !== code) {
        return json(route, 401, {
          status: 401,
          detail: 'Der Code passt nicht oder ist abgelaufen. Fordere einfach einen neuen an.',
        })
      }
      signedIn = true
      return json(route, 200, account())
    }
    if (!signedIn) {
      return json(route, 401, { status: 401, detail: 'Du bist nicht angemeldet.' })
    }
    if (path === '/api/account/key') {
      api.keyBundle = String(body.keyBundle)
      return json(route, 200, account())
    }
    if (path === '/api/account/logout') {
      signedIn = false
      return json(route, 204)
    }
    if (path === '/api/sync/push') {
      const incoming = body.records as Omit<StoredRecord, 'rev'>[]
      for (const record of incoming) {
        api.records.push({ ...record, rev: api.records.length + 1 })
      }
      return json(route, 200, {
        rev: api.records.length,
        accepted: incoming.map((record) => record.id),
        rejected: [],
      })
    }
    if (path === '/api/sync/pull') {
      const since = Number(new URL(request.url()).searchParams.get('since') ?? '0')
      return json(route, 200, {
        rev: api.records.length,
        more: false,
        records: api.records.filter((record) => record.rev > since),
      })
    }
    return json(route, 404, { status: 404 })
  })
  return api
}

test('ein Konto entsteht, die Einträge gehen verschlüsselt raus und der Schlüssel bleibt auf dem Gerät', async ({
  page,
}) => {
  const api = await mockApi(page)
  await page.goto('/mehr')
  await page.getByRole('link', { name: /Konto/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Konto' })).toBeVisible()
  await expect(page.getByText('Die App geht auch ohne Konto vollständig.')).toBeVisible()
  expect(api.bodies).toEqual([])

  await page.getByLabel('Deine Mailadresse').fill(email)
  await page.getByRole('button', { name: 'Code schicken' }).click()
  await page.getByLabel('Code aus der Mail').fill('000000')
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await expect(page.getByText('Der Code passt nicht oder ist abgelaufen.')).toBeVisible()
  await expectNoViolations(page)
  await page.getByLabel('Code aus der Mail').fill(code)
  await page.getByRole('button', { name: 'Anmelden' }).click()

  await expect(page.getByRole('heading', { name: 'Dein Wiederherstellungscode' })).toBeVisible()
  const recoveryCode = (await page.locator('.konto__code').innerText()).trim()
  expect(recoveryCode).toMatch(/^([0-9A-Z]{4} ){7}[0-9A-Z]{4}$/)
  await expectNoViolations(page)
  const targets = page.locator('main button:visible, main a:visible, main label:visible')
  for (const target of await targets.all()) {
    const box = await target.boundingBox()
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(touchMin - layoutRounding)
  }
  await page.getByRole('button', { name: 'Weiter' }).click()
  await expect(page.getByText('Bestätige erst, dass du den Code gesichert hast.')).toBeVisible()
  await page.getByText('Ich habe den Code gesichert').click()
  await page.getByRole('button', { name: 'Weiter' }).click()

  await expect(page.getByRole('heading', { name: 'Angemeldet' })).toBeVisible()
  await expect(page.getByText('Alles ist abgeglichen.')).toBeVisible()
  await expect(page.getByText(/Zuletzt abgeglichen heute/)).toBeVisible()
  await expectNoViolations(page)

  expect(api.records.map((record) => record.table)).toEqual(['dogs'])
  const sent = api.bodies.join('\n')
  expect(sent).not.toContain(dogName)
  expect(sent).not.toContain(recoveryCode.replaceAll(' ', ''))
  expect(api.keyBundle).not.toBeNull()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Angemeldet' })).toBeVisible()
  await page.goto('/eintrag')
  await page.getByLabel('Was hat gut geklappt?').fill('Ruhig am Radfahrer vorbei')
  await page.getByRole('button', { name: 'Speichern' }).click()
  await expect
    .poll(() => api.records.map((record) => record.table), { timeout: 15_000 })
    .toContain('moments')
  expect(api.bodies.join('\n')).not.toContain('Radfahrer')

  await page.goto('/mehr/konto')
  await page.getByRole('button', { name: 'Abmelden' }).click()
  await expect(page.getByRole('heading', { name: 'Wozu ein Konto' })).toBeVisible()
})

test('der Link aus der Mail ohne Schlüssel sagt ruhig, was hilft', async ({ page }) => {
  await page.goto('/konto/bestaetigen')
  await expect(page.getByText('In diesem Link fehlt der Schlüssel zur Anmeldung.')).toBeVisible()
  await page.getByRole('link', { name: 'Zur Anmeldung' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Konto' })).toBeVisible()
})
