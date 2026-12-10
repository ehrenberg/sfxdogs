import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const mailSink = process.env.SFX_MAIL_SINK ?? 'http://mailsink:8025'

interface SinkAnswer {
  messages: string[]
}

async function mailsFor(email: string): Promise<string[]> {
  const response = await fetch(`${mailSink}/messages?to=${encodeURIComponent(email)}`)
  const answer = (await response.json()) as SinkAnswer
  return answer.messages
}

async function nextCode(email: string, known: number): Promise<string> {
  let code = ''
  await expect
    .poll(
      async () => {
        const mails = await mailsFor(email)
        code = /ist (\d{6})\./.exec(mails.at(-1) ?? '')?.[1] ?? ''
        return mails.length > known && code !== ''
      },
      { timeout: 20_000 },
    )
    .toBe(true)
  return code
}

async function createDog(page: Page, name: string): Promise<void> {
  await page.goto('/')
  await page.getByRole('link', { name: 'Los geht’s' }).click()
  await page.getByLabel('Name').fill(name)
  await page.getByRole('button', { name: 'Weiter' }).click()
  await expect(page.getByRole('heading', { level: 1, name: `Heute mit ${name}` })).toBeVisible()
}

async function signIn(page: Page, email: string): Promise<void> {
  const known = (await mailsFor(email)).length
  await page.goto('/mehr/konto')
  await page.getByLabel('Deine Mailadresse').fill(email)
  await page.getByRole('button', { name: 'Code schicken' }).click()
  await page.getByLabel('Code aus der Mail').fill(await nextCode(email, known))
  await page.getByRole('button', { name: 'Anmelden' }).click()
}

async function syncNow(page: Page): Promise<void> {
  await page.goto('/mehr/konto')
  await page.getByRole('button', { name: 'Jetzt abgleichen' }).click()
  await expect(page.getByText('Alles ist abgeglichen.')).toBeVisible({ timeout: 20_000 })
}

test('Konto, Abgleich über zwei Geräte, Gesundheit, Lernen und Feedback gegen das echte Backend', async ({
  page,
  browser,
}, testInfo) => {
  const email = `e2e-${testInfo.project.name}-${String(Date.now())}@example.org`
  const sent: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/')) {
      sent.push(request.postData() ?? '')
    }
  })

  await createDog(page, 'Bruno')
  await signIn(page, email)
  await expect(page.getByRole('heading', { name: 'Dein Wiederherstellungscode' })).toBeVisible()
  const recoveryCode = (await page.locator('.konto__code').innerText()).trim()
  await page.getByText('Ich habe den Code gesichert').click()
  await page.getByRole('button', { name: 'Weiter' }).click()
  await expect(page.getByRole('heading', { name: 'Angemeldet' })).toBeVisible()
  await expect(page.getByText('Alles ist abgeglichen.')).toBeVisible({ timeout: 20_000 })

  await page.goto('/eintrag')
  await page.getByLabel('Was hat gut geklappt?').fill('Ruhig am Radfahrer vorbei')
  await page.getByRole('button', { name: 'Speichern' }).click()
  await expect(page).toHaveURL('/')
  await page.goto('/mehr/gesundheit')
  await page.getByRole('button', { name: 'Eintrag hinzufügen' }).click()
  const sheet = page.getByRole('dialog', { name: 'Neuer Eintrag' })
  await sheet.getByRole('button', { name: 'Gewicht' }).click()
  await sheet.getByLabel('Gewicht').fill('21,4')
  await sheet.getByRole('button', { name: 'Eintrag speichern' }).click()
  await expect(page.getByRole('button', { name: /21,4 kg/ })).toBeVisible()
  await page.getByRole('switch', { name: 'Mit dem Konto abgleichen' }).click()
  await page.getByRole('button', { name: 'Einwilligen' }).click()
  await expect(
    page.getByText('Gesundheit wird verschlüsselt mit deinem Konto abgeglichen.'),
  ).toBeVisible()
  await syncNow(page)

  const second = await browser.newContext({ locale: 'de-DE', serviceWorkers: 'block' })
  const other = await second.newPage()
  await createDog(other, 'Lotte')
  await signIn(other, email)
  await expect(
    other.getByRole('heading', { name: 'Gib deinen Wiederherstellungscode ein' }),
  ).toBeVisible()
  await other.getByLabel('Wiederherstellungscode').fill('AAAA AAAA AAAA AAAA AAAA AAAA AAAA AAAA')
  await other.getByRole('button', { name: 'Entsperren' }).click()
  await expect(other.getByRole('heading', { name: 'Angemeldet' })).toBeHidden()
  await other.getByLabel('Wiederherstellungscode').fill(recoveryCode)
  await other.getByRole('button', { name: 'Entsperren' }).click()
  await expect(other.getByRole('heading', { name: 'Angemeldet' })).toBeVisible()
  await expect(other.getByText('Alles ist abgeglichen.')).toBeVisible({ timeout: 20_000 })
  await other.goto('/mehr/hunde')
  await expect(other.getByText('Bruno').first()).toBeVisible()
  await expect(other.getByText('Lotte').first()).toBeVisible()

  await syncNow(page)
  await page.goto('/mehr/hunde')
  await expect(page.getByText('Lotte').first()).toBeVisible()

  await page.goto('/mehr/gesundheit')
  await page.getByRole('switch', { name: 'Mit dem Konto abgleichen' }).click()
  await page
    .getByRole('alertdialog', { name: 'Abgleich ausschalten?' })
    .getByRole('button', { name: 'Im Konto löschen' })
    .click()
  await expect(page.getByText('Im Konto gelöscht')).toBeVisible()
  await expect(page.getByText('noch verschlüsselt in deinem Konto')).toBeHidden()

  await page.goto('/mehr/lernen')
  await page.getByRole('switch', { name: 'Beim Lernen helfen' }).click()
  await expect(page.getByText('Dein erstes Paket ist gesendet.')).toBeVisible()
  await page.getByRole('switch', { name: 'Beim Lernen helfen' }).click()
  await expect(page.getByText('auf dem Server gelöscht')).toBeVisible()

  await page.goto('/mehr/feedback')
  await page.getByText('Lob', { exact: true }).click()
  await page.getByLabel('Deine Nachricht').fill('Der Spazierweg macht mir Mut.')
  await page.getByRole('button', { name: 'Feedback senden' }).click()
  await expect(page.getByText('Dein Feedback ist angekommen.')).toBeVisible()

  const everything = sent.join('\n')
  expect(everything).not.toContain('Bruno')
  expect(everything).not.toContain('Radfahrer')
  expect(everything).not.toContain('21400')
  expect(everything).not.toContain(recoveryCode.replaceAll(' ', ''))

  await page.goto('/mehr/konto')
  await page.getByRole('button', { name: 'Konto löschen' }).click()
  await page
    .getByRole('alertdialog', { name: 'Konto löschen?' })
    .getByRole('button', { name: 'Konto löschen' })
    .click()
  await expect(page.getByRole('heading', { name: 'Wozu ein Konto' })).toBeVisible()
  await page.goto('/mehr/hunde')
  await expect(page.getByText('Bruno').first()).toBeVisible()
  await second.close()
})
