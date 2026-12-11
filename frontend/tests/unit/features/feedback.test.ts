import { describe, expect, it } from 'vitest'
import { UnexpectedResponseError } from '@/data/sync/api'
import {
  countText,
  isSurveyCheckDue,
  kindLabel,
  parseOptions,
  previewRows,
} from '@/features/feedback/domain/feedbackText'
import { useFeedbackStore } from '@/features/feedback/store'
import { offlineError } from '@/features/konto/domain/accountText'
import { openTestLayer } from '../data/helpers'
import { createFakeServer } from '../data/sync/fakeServer'
import type { FakeServer } from '../data/sync/fakeServer'
import { click, createHarness, fill, settle } from '../harness'

const email = 'admin@example.org'
const now = new Date(2026, 11, 8, 18, 40)

function withQuestion(server: FakeServer): void {
  server.questions.push({
    id: 'question-1',
    text: 'Wie oft schreibst du etwas auf?',
    options: ['Täglich', 'Selten'],
    active: true,
    createdAt: '2026-12-08T09:00:00+00:00',
    counts: [0, 0],
  })
}

async function toggle(label: string): Promise<void> {
  const button = [...document.querySelectorAll<HTMLElement>('[role="switch"]')].find((candidate) =>
    candidate.textContent.includes(label),
  )
  if (!button) {
    throw new Error(`Kein Schalter mit dem Label ${label}`)
  }
  button.click()
  await settle()
}

describe('feedbackText', () => {
  it('zeigt genau, was gesendet wird', () => {
    expect(previewRows({ kind: 'bug', message: '', appVersion: '0.1.0' })).toEqual([
      { label: 'Art', value: 'Fehler' },
      { label: 'Nachricht', value: 'Noch leer' },
      { label: 'Version der App', value: '0.1.0' },
      { label: 'Antwort an', value: 'Keine Adresse' },
    ])
    expect(
      previewRows({ kind: 'praise', message: 'Schön', appVersion: '0.1.0', contact: 'a@b.de' }).map(
        (row) => row.value,
      ),
    ).toEqual(['Lob', 'Schön', '0.1.0', 'a@b.de'])
    expect(kindLabel('idea')).toBe('Idee')
    expect(kindLabel('anderes')).toBe('anderes')
  })

  it('fragt höchstens alle zwölf Stunden nach einer Frage', () => {
    expect(isSurveyCheckDue(null, now)).toBe(true)
    expect(isSurveyCheckDue(new Date(2026, 11, 8, 8, 40).toISOString(), now)).toBe(false)
    expect(isSurveyCheckDue(new Date(2026, 11, 8, 6, 40).toISOString(), now)).toBe(true)
  })

  it('liest Antworten zeilenweise', () => {
    expect(parseOptions(' Ja \n\n Nein\n')).toEqual(['Ja', 'Nein'])
    expect(countText('Ja', 3)).toBe('Ja: 3')
  })
})

describe('FeedbackPage', () => {
  it('sendet nichts ungefragt und zeigt vorher, was rausgeht', async () => {
    const server = createFakeServer()
    withQuestion(server)
    const { mountApp } = await createHarness({ fetcher: server.device() })
    const app = await mountApp('/mehr/feedback')

    expect(server.requests).toEqual([])
    expect(app.text()).toContain('Das wird gesendet')
    expect(app.text()).toContain('Noch leer')
    expect(app.text()).toContain('Sonst nichts. Kein Name, keine Kennung, keine Einträge.')
    await click('Feedback senden')
    expect(app.text()).toContain('Schreib erst ein paar Worte.')
    expect(server.requests).toEqual([])

    document.querySelector<HTMLInputElement>('input[value="bug"]')?.click()
    await fill('Deine Nachricht', ' Der Zähler springt. ')
    await fill('Mailadresse für eine Antwort', 'basti@example.org')
    await settle()
    expect(app.text()).toContain('ArtFehler')
    expect(app.text()).toContain('NachrichtDer Zähler springt.')
    expect(app.text()).toContain('Antwort anbasti@example.org')

    await click('Feedback senden')
    expect(app.text()).toContain('Dein Feedback ist angekommen.')
    expect(server.requests).toHaveLength(1)
    expect(JSON.parse(server.requests[0]?.body ?? '')).toEqual({
      kind: 'bug',
      message: 'Der Zähler springt.',
      appVersion: '0.0.0-test',
      contact: 'basti@example.org',
      website: '',
    })
    expect(server.feedback).toHaveLength(1)
  })

  it('behält den Text, wenn das Senden nicht klappt', async () => {
    const server = createFakeServer()
    server.offline = true
    const { mountApp } = await createHarness({ fetcher: server.device() })
    const app = await mountApp('/mehr/feedback')
    await fill('Deine Nachricht', 'Danke für die App')
    await click('Feedback senden')

    expect(app.text()).toContain(offlineError)
    expect(document.querySelector('textarea')?.value).toBe('Danke für die App')
  })

  it('fragt erst nach dem Einschalten nach einer Mini Frage und sendet nur die Auswahl', async () => {
    const server = createFakeServer()
    withQuestion(server)
    const { mountApp, layer } = await createHarness({ fetcher: server.device() })
    const app = await mountApp('/mehr/feedback')
    expect(app.text()).not.toContain('Wie oft schreibst du etwas auf?')

    await toggle('Mini Fragen anzeigen')
    expect(await layer.settings.get('device.surveyEnabled')).toBe(true)
    expect(app.text()).toContain('Wie oft schreibst du etwas auf?')
    expect(server.requests.map((request) => request.path)).toEqual(['/api/survey/current'])

    await click('Selten')
    expect(app.text()).toContain('Danke für deine Antwort.')
    expect(JSON.parse(server.requests.at(-1)?.body ?? '')).toEqual({
      questionId: 'question-1',
      option: 1,
    })
    expect(server.questions[0]?.counts).toEqual([0, 1])

    await toggle('Mini Fragen anzeigen')
    await toggle('Mini Fragen anzeigen')
    expect(app.text()).not.toContain('Wie oft schreibst du etwas auf?')
  })

  it('zeigt die Frage auf Heute, höchstens alle zwölf Stunden, und lässt sie wegklicken', async () => {
    const server = createFakeServer()
    const harness = await createHarness({ fetcher: server.device() })
    await harness.layer.settings.set('device.surveyEnabled', true)
    const app = await harness.mountApp('/')
    expect(server.requests).toHaveLength(1)
    expect(app.text()).not.toContain('Kurze Frage')
    app.unmount()

    withQuestion(server)
    const store = useFeedbackStore()
    await store.loadQuestion()
    expect(server.requests).toHaveLength(1)
    harness.time.advance(13 * 3_600_000)
    const later = await harness.mountApp('/')
    expect(later.text()).toContain('Wie oft schreibst du etwas auf?')
    expect(later.text()).toContain('Gesendet wird nur deine Auswahl.')

    server.offline = true
    await click('Täglich')
    expect(later.text()).toContain(offlineError)
    server.offline = false
    await click('Nicht jetzt')
    expect(later.text()).not.toContain('Kurze Frage')
    expect(server.questions[0]?.counts).toEqual([0, 0])
    await store.loadQuestion(true)
    expect(store.question).toBeNull()
    await store.answer(0)
    expect(server.questions[0]?.counts).toEqual([0, 0])
  })

  it('bleibt still, wenn der Server nicht antwortet', async () => {
    const server = createFakeServer()
    server.offline = true
    const harness = await createHarness({ fetcher: server.device() })
    await harness.layer.settings.set('device.surveyEnabled', true)
    const app = await harness.mountApp('/')
    expect(app.text()).not.toContain('Kurze Frage')
    expect(await harness.layer.settings.get('device.surveyCheckedAt')).toBeNull()
  })
})

describe('Pflege', () => {
  async function adminHarness(server: FakeServer) {
    server.adminEmails = [email]
    const harness = await createHarness({ fetcher: server.device() })
    await harness.layer.account.requestLogin(email)
    await harness.layer.account.verify({ email, code: server.code })
    return harness
  }

  it('bleibt für alle anderen zu', async () => {
    const server = createFakeServer()
    const { mountApp, layer } = await createHarness({ fetcher: server.device() })
    const app = await mountApp('/admin')
    expect(app.text()).toContain('Dieser Bereich ist nur für die Pflege der App.')
    expect(server.requests).toEqual([])
    await click('Zum Konto')
    expect(app.text()).toContain('Wozu ein Konto')
    app.unmount()

    await layer.account.requestLogin('basti@example.org')
    await layer.account.verify({ email: 'basti@example.org', code: server.code })
    const signedIn = await mountApp('/mehr')
    expect(signedIn.find('a[href="/admin"]').exists()).toBe(false)
    await expect(layer.admin.feedback()).rejects.toMatchObject({ status: 403 })
  })

  it('zeigt Feedback und lässt es löschen', async () => {
    const server = createFakeServer()
    const { mountApp, layer } = await adminHarness(server)
    await layer.feedback.send({ kind: 'idea', message: 'Dunkelmodus', contact: 'a@b.de' })
    await layer.feedback.send({ kind: 'praise', message: 'Spam', contact: '' }, 'https://spam')
    const app = await mountApp('/mehr')
    const row = app.find('a[href="/admin"]')
    expect(row.text()).toContain('0 neue Begriffe, 1 Nachricht')
    document.querySelector<HTMLElement>('a[href="/admin"]')?.click()
    await settle()
    expect(app.find('h1').text()).toBe('Admin')
    expect(app.find('a[href="/admin/feedback"]').text()).toContain('1 Nachricht')
    expect(app.find('a[href="/admin/begriffe"]').text()).toContain('0 neu, 0 in der Auswahl')
    expect(app.text()).toContain('Konten1')
    document.querySelector<HTMLElement>('a[href="/admin/feedback"]')?.click()
    await settle()

    expect(app.text()).toContain('Dunkelmodus')
    expect(app.text()).toContain('Idee')
    expect(app.text()).toContain('Version 0.0.0-test')
    expect(app.text()).toContain('Antwort an a@b.de')
    expect(app.text()).not.toContain('Spam')
    await click('Feedback löschen')
    expect(app.text()).toContain('Noch kein Feedback.')
    expect(server.feedback).toEqual([])
  })

  it('legt Fragen an, schaltet sie frei und zeigt die Antworten', async () => {
    const server = createFakeServer()
    const { mountApp, layer } = await adminHarness(server)
    const app = await mountApp('/admin/fragen')

    await click('Frage anlegen')
    expect(app.text()).toContain('Eine Frage braucht einen Text und mindestens zwei Antworten.')
    await fill('Neue Frage', 'Hilft dir der Schnellcheck?')
    await fill('Antworten, eine pro Zeile', 'Ja\nNein')
    await click('Frage anlegen')
    expect(app.text()).toContain('Hilft dir der Schnellcheck?')
    expect(app.text()).toContain('Ja: 0')
    expect(app.text()).not.toContain('Aktiv')

    await click('Freischalten')
    expect(app.text()).toContain('Aktiv')
    const visitor = await openTestLayer({ fetcher: server.device() })
    const question = await visitor.feedback.currentQuestion()
    expect(question).toEqual({
      id: 'question-1',
      text: 'Hilft dir der Schnellcheck?',
      options: ['Ja', 'Nein'],
    })
    await visitor.feedback.answer('question-1', 0)
    await expect(visitor.feedback.answer('question-1', 5)).rejects.toMatchObject({ status: 404 })
    await layer.admin.questions()
    await click('Zurückziehen')
    expect(app.text()).toContain('Ja: 1')
    expect(app.text()).toContain('Freischalten')
    expect(await visitor.feedback.currentQuestion()).toBeNull()

    server.failWith = 500
    await click('Frage löschen')
    expect(app.text()).toContain('Das hat nicht geklappt.')
    server.failWith = undefined
    await click('Frage löschen')
    expect(app.text()).not.toContain('Hilft dir der Schnellcheck?')
  })

  it('meldet Antworten, die nicht passen', async () => {
    const broken = await openTestLayer({
      fetcher: () => Promise.resolve(new Response('{"feedback":[{"id":1}]}', { status: 200 })),
    })
    await expect(broken.admin.feedback()).rejects.toBeInstanceOf(UnexpectedResponseError)
    await expect(broken.admin.questions()).rejects.toBeInstanceOf(UnexpectedResponseError)
    await expect(broken.feedback.currentQuestion()).rejects.toBeInstanceOf(UnexpectedResponseError)
  })
})
