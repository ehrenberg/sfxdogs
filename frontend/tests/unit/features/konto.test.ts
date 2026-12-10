import { describe, expect, it, vi } from 'vitest'
import { ApiError, KeyAlreadyExistsError, OfflineError, WrongRecoveryCodeError } from '@/data'
import {
  accountSubtitle,
  errorText,
  fallbackError,
  lastSyncText,
  offlineError,
  pendingText,
  shouldSuggestAccount,
  syncProblemText,
} from '@/features/konto/domain/accountText'
import { useAccountStore } from '@/features/konto/store'
import { createFakeServer } from '../data/sync/fakeServer'
import type { FakeServer } from '../data/sync/fakeServer'
import { openTestLayer } from '../data/helpers'
import { click, createHarness, fill, settle } from '../harness'
import type { Harness } from '../harness'

const email = 'basti@example.org'
const now = new Date(2026, 11, 8, 18, 40)

async function check(label: string): Promise<void> {
  const row = [...document.querySelectorAll('label')].find(
    (candidate) => candidate.textContent.trim() === label,
  )
  const box = row?.querySelector('input')
  if (!box) {
    throw new Error(`Kein Haken mit dem Label ${label}`)
  }
  box.checked = true
  box.dispatchEvent(new Event('change', { bubbles: true }))
  await settle()
}

async function signInOnPage(server: FakeServer): Promise<void> {
  await fill('Deine Mailadresse', email)
  await click('Code schicken')
  await fill('Code aus der Mail', server.code)
  await click('Anmelden')
}

function shownCode(): string {
  return document.querySelector('.konto__code')?.textContent.trim() ?? ''
}

async function accountWithDog(server: FakeServer): Promise<string> {
  const layer = await openTestLayer({ fetcher: server.device() })
  await layer.dogs.create({ name: 'Frieda' })
  await layer.account.requestLogin(email)
  await layer.account.verify({ email, code: server.code })
  const recoveryCode = layer.account.newRecoveryCode()
  await layer.account.setUpKey(recoveryCode)
  await layer.account.sync()
  return recoveryCode
}

async function waitForText(harness: { text: () => string }, text: string): Promise<void> {
  await vi.waitFor(
    async () => {
      await settle(2)
      expect(harness.text()).toContain(text)
    },
    { timeout: 4000 },
  )
}

describe('accountText', () => {
  it('sagt bei Fehlern, was jetzt hilft', () => {
    expect(errorText(new OfflineError())).toBe(offlineError)
    expect(errorText(new WrongRecoveryCodeError())).toBe(
      'Der Code passt nicht zu diesem Konto. Schau noch einmal drauf.',
    )
    expect(errorText(new KeyAlreadyExistsError())).toContain('Gib ihn hier ein.')
    expect(errorText(new ApiError(429, 'Warte kurz.'))).toBe('Warte kurz.')
    expect(errorText(new ApiError(500, ''))).toBe(fallbackError)
    expect(errorText(new Error('kaputt'))).toBe(fallbackError)
  })

  it('beschreibt Konto und Abgleich', () => {
    const state = { email, admin: false, lastSyncAt: null }
    expect(accountSubtitle({ ...state, status: 'signedOut' })).toBe('Noch kein Konto')
    expect(accountSubtitle({ ...state, status: 'locked' })).toBe('Noch ein Schritt fehlt')
    expect(accountSubtitle({ ...state, status: 'ready' })).toBe(email)
    expect(pendingText(0)).toBe('Alles ist abgeglichen.')
    expect(pendingText(1)).toBe('1 Eintrag wartet auf den Abgleich.')
    expect(pendingText(4)).toBe('4 Einträge warten auf den Abgleich.')
    expect(lastSyncText(null, now)).toBe('Noch nicht abgeglichen')
    expect(lastSyncText(new Date(2026, 11, 8, 9, 5).toISOString(), now)).toBe(
      'Zuletzt abgeglichen heute 09:05',
    )
    expect(syncProblemText('none')).toBe('')
    expect(syncProblemText('offline')).toBe(offlineError)
    expect(syncProblemText('failed')).toContain('Es geht später von selbst weiter.')
  })

  it('empfiehlt das Konto ab fünf Einträgen und höchstens einmal pro Woche', () => {
    expect(shouldSuggestAccount(4, null, now)).toBe(false)
    expect(shouldSuggestAccount(5, null, now)).toBe(true)
    expect(shouldSuggestAccount(9, new Date(2026, 11, 2, 18, 40).toISOString(), now)).toBe(false)
    expect(shouldSuggestAccount(9, new Date(2026, 11, 1, 18, 40).toISOString(), now)).toBe(true)
  })
})

describe('KontoPage', () => {
  it('zeigt vor dem Anmelden, was gesendet wird, und führt bis zum Abgleich', async () => {
    const server = createFakeServer()
    const { mountApp } = await createHarness({ fetcher: server.device() })
    const app = await mountApp('/mehr/konto')

    expect(app.text()).toContain('Die App geht auch ohne Konto vollständig.')
    expect(app.text()).toContain('Wir können sie nicht lesen.')
    expect(server.requests).toEqual([])

    await fill('Deine Mailadresse', 'keine adresse')
    await click('Code schicken')
    expect(app.text()).toContain('Diese Mailadresse sieht nicht richtig aus.')

    await fill('Deine Mailadresse', email)
    await click('Code schicken')
    expect(app.text()).toContain(`Wir haben dir einen Code an ${email} geschickt.`)
    await fill('Code aus der Mail', '000000')
    await click('Anmelden')
    expect(app.text()).toContain('Der Code passt nicht oder ist abgelaufen.')
    await click('Andere Adresse nehmen')
    await click('Code schicken')
    await fill('Code aus der Mail', server.code)
    await click('Anmelden')

    expect(app.text()).toContain('Dein Wiederherstellungscode')
    expect(app.text()).toContain('Auch wir nicht.')
    const code = shownCode()
    expect(code).toMatch(/^([0-9A-Z]{4} ){7}[0-9A-Z]{4}$/)
    await click('Weiter')
    expect(app.text()).toContain('Bestätige erst, dass du den Code gesichert hast.')
    expect(server.recordsOf(email)).toEqual([])

    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    await click('Code kopieren')
    expect(writeText).toHaveBeenCalledWith(code)
    expect(app.text()).toContain('Der Code liegt in der Zwischenablage.')

    await check('Ich habe den Code gesichert')
    await click('Weiter')
    await waitForText(app, 'Alles ist abgeglichen.')
    expect(app.text()).toContain('Angemeldet')
    expect(app.text()).toContain(email)
    await waitForText(app, 'Zuletzt abgeglichen heute')
    expect(server.recordsOf(email).map((record) => record.table)).toEqual(['dogs'])
    expect(server.requests.map((request) => request.body).join('')).not.toContain('Bruno')
  })

  it('bleibt ohne Netz ruhig', async () => {
    const server = createFakeServer()
    const { mountApp, layer } = await createHarness({ fetcher: server.device() })
    const app = await mountApp('/mehr/konto')
    server.offline = true
    await fill('Deine Mailadresse', email)
    await click('Code schicken')
    expect(app.text()).toContain(offlineError)

    server.offline = false
    await signInOnPage(server)
    await check('Ich habe den Code gesichert')
    await click('Weiter')
    await waitForText(app, 'Alles ist abgeglichen.')

    server.offline = true
    await layer.dogs.create({ name: 'Frieda' })
    await click('Jetzt abgleichen')
    await waitForText(app, offlineError)
    expect(app.text()).toContain('1 Eintrag wartet auf den Abgleich.')
    server.offline = false
    server.failWith = 500
    await click('Jetzt abgleichen')
    await waitForText(app, 'Es geht später von selbst weiter.')
    server.failWith = undefined
    await click('Jetzt abgleichen')
    await waitForText(app, 'Alles ist abgeglichen.')
  })

  it('holt auf einem zweiten Gerät die Einträge mit dem Wiederherstellungscode', async () => {
    const server = createFakeServer()
    const recoveryCode = await accountWithDog(server)
    const { mountApp, layer } = await createHarness({ fetcher: server.device() })
    const app = await mountApp('/mehr/konto')
    await signInOnPage(server)

    expect(app.text()).toContain('Gib deinen Wiederherstellungscode ein')
    await fill('Wiederherstellungscode', 'AAAA BBBB')
    await click('Entsperren')
    await waitForText(app, 'Der Code passt nicht zu diesem Konto.')
    await fill('Wiederherstellungscode', recoveryCode.toLowerCase())
    await click('Entsperren')
    await waitForText(app, 'Alles ist abgeglichen.')

    expect((await layer.dogs.list()).map((dog) => dog.name).sort()).toEqual(['Bruno', 'Frieda'])
    expect(server.recordsOf(email).filter((record) => record.table === 'dogs')).toHaveLength(2)
  })

  it('meldet ab und löscht das Konto erst nach Rückfrage', async () => {
    const server = createFakeServer()
    const { mountApp, layer } = await createHarness({ fetcher: server.device() })
    const app = await mountApp('/mehr/konto')
    await signInOnPage(server)
    await click('Abmelden')
    expect(app.text()).toContain('Wozu ein Konto')

    await signInOnPage(server)
    await check('Ich habe den Code gesichert')
    await click('Weiter')
    await waitForText(app, 'Alles ist abgeglichen.')
    await click('Abmelden')
    expect(app.text()).toContain('Wozu ein Konto')

    await signInOnPage(server)
    await waitForText(app, 'Angemeldet')
    await click('Konto löschen')
    expect(document.body.textContent).toContain('Auf diesem Gerät bleibt alles, wie es ist.')
    await click('Abbrechen')
    expect(server.hasAccount(email)).toBe(true)
    await click('Konto löschen')
    const dialog = document.querySelector('[role="alertdialog"]')
    expect(dialog).not.toBeNull()
    await click('Konto löschen', dialog ?? document)
    await waitForText(app, 'Wozu ein Konto')
    expect(server.hasAccount(email)).toBe(false)
    expect(await layer.dogs.list()).toHaveLength(1)
  })

  it('bringt beim Start ohne Hund die Einträge aus dem Konto und führt zu Heute', async () => {
    const server = createFakeServer()
    const recoveryCode = await accountWithDog(server)
    const { mountApp, router } = await createHarness({ dogs: [], fetcher: server.device() })
    const app = await mountApp('/')
    expect(router.currentRoute.value.path).toBe('/willkommen')
    await click('Ich habe schon ein Konto')
    expect(router.currentRoute.value.path).toBe('/willkommen/konto')

    await signInOnPage(server)
    await fill('Wiederherstellungscode', recoveryCode)
    await click('Entsperren')
    await waitForText(app, 'Weiter zu Heute')
    await click('Weiter zu Heute')
    expect(router.currentRoute.value.path).toBe('/')
    expect(app.text()).toContain('Heute mit Frieda')
  })

  it('bietet beim Start mit leerem Konto an, den Hund anzulegen', async () => {
    const server = createFakeServer()
    const { mountApp } = await createHarness({ dogs: [], fetcher: server.device() })
    const app = await mountApp('/willkommen/konto')
    await signInOnPage(server)
    await check('Ich habe den Code gesichert')
    await click('Weiter')
    await waitForText(app, 'Jetzt deinen Hund anlegen')
  })
})

describe('BestaetigenPage', () => {
  it('meldet mit dem Link aus der Mail an', async () => {
    const server = createFakeServer()
    const { mountApp, layer, router } = await createHarness({ fetcher: server.device() })
    await layer.account.requestLogin(email)
    const app = await mountApp(`/konto/bestaetigen#token=${server.tokenFor(email)}`)

    await waitForText(app, 'Dein Wiederherstellungscode')
    expect(router.currentRoute.value.fullPath).toBe('/mehr/konto')
  })

  it('führt ohne Hund zur Anmeldung beim Start', async () => {
    const server = createFakeServer()
    const { mountApp, layer, router } = await createHarness({ dogs: [], fetcher: server.device() })
    await layer.account.requestLogin(email)
    const app = await mountApp(`/konto/bestaetigen#token=${server.tokenFor(email)}`)

    await waitForText(app, 'Dein Wiederherstellungscode')
    expect(router.currentRoute.value.path).toBe('/willkommen/konto')
  })

  it('sagt ruhig, wenn der Link fehlt oder abgelaufen ist', async () => {
    const server = createFakeServer()
    const first = await createHarness({ fetcher: server.device() })
    const app = await first.mountApp('/konto/bestaetigen')
    expect(app.text()).toContain('In diesem Link fehlt der Schlüssel zur Anmeldung.')
    expect(server.requests).toEqual([])
    app.unmount()

    const second = await createHarness({ fetcher: server.device() })
    const expired = await second.mountApp('/konto/bestaetigen#token=abgelaufen')
    await waitForText(expired, 'Der Code passt nicht oder ist abgelaufen.')
    await click('Zur Anmeldung')
    expect(second.router.currentRoute.value.path).toBe('/mehr/konto')
  })
})

describe('Konto in der App', () => {
  async function withEntries(harness: Harness, count: number): Promise<void> {
    const dog = harness.dogs[0]
    if (!dog) {
      throw new Error('Kein Hund')
    }
    for (let index = 0; index < count; index += 1) {
      await harness.layer.moments.create({ dogId: dog.id, text: `Moment ${String(index)}` })
    }
  }

  it('zeigt das Konto unter Mehr', async () => {
    const { mountApp } = await createHarness()
    const app = await mountApp('/mehr')
    expect(app.text()).toContain('Noch kein Konto')
    document.querySelector<HTMLElement>('a[href="/mehr/konto"]')?.click()
    await settle()
    expect(app.text()).toContain('Wozu ein Konto')
  })

  it('empfiehlt das Konto nach fünf Einträgen und lässt sich vertagen', async () => {
    const harness = await createHarness()
    await withEntries(harness, 4)
    const app = await harness.mountApp('/')
    expect(app.text()).not.toContain('Deine Einträge liegen nur auf diesem Gerät')
    app.unmount()

    await withEntries(harness, 1)
    const again = await harness.mountApp('/')
    expect(again.text()).toContain('Deine Einträge liegen nur auf diesem Gerät')
    await click('Später')
    expect(again.text()).not.toContain('Deine Einträge liegen nur auf diesem Gerät')
    expect(await harness.layer.settings.get('device.accountHintAt')).toBe(
      harness.time.clock().toISOString(),
    )

    const store = useAccountStore()
    harness.time.advance(6 * 86_400_000)
    await store.refreshHint()
    expect(store.hintDue).toBe(false)
    harness.time.advance(86_400_000)
    await store.refreshHint()
    expect(store.hintDue).toBe(true)
  })

  it('empfiehlt nichts, wenn es schon ein Konto gibt', async () => {
    const server = createFakeServer()
    const harness = await createHarness({ fetcher: server.device() })
    await withEntries(harness, 6)
    await harness.layer.account.requestLogin(email)
    await harness.layer.account.verify({ email, code: server.code })
    const app = await harness.mountApp('/')
    expect(app.text()).not.toContain('Deine Einträge liegen nur auf diesem Gerät')
  })

  it('gleicht nach Änderungen und bei neuer Verbindung von selbst ab', async () => {
    const server = createFakeServer()
    const harness = await createHarness({ fetcher: server.device() })
    await harness.layer.account.requestLogin(email)
    await harness.layer.account.verify({ email, code: server.code })
    await harness.layer.account.setUpKey(harness.layer.account.newRecoveryCode())
    const store = useAccountStore()
    const stop = store.startAutoSync(20)

    await vi.waitFor(() => {
      expect(server.recordsOf(email)).toHaveLength(1)
    })
    await withEntries(harness, 2)
    await vi.waitFor(() => {
      expect(server.recordsOf(email)).toHaveLength(3)
    })

    server.offline = true
    await withEntries(harness, 1)
    await vi.waitFor(() => {
      expect(store.syncProblem).toBe('offline')
    })
    server.offline = false
    window.dispatchEvent(new Event('online'))
    await vi.waitFor(() => {
      expect(server.recordsOf(email)).toHaveLength(4)
    })
    expect(store.syncProblem).toBe('none')

    await withEntries(harness, 1)
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.waitFor(() => {
      expect(server.recordsOf(email)).toHaveLength(5)
    })
    stop()
    expect(await store.syncNow()).toBe(true)
    await harness.layer.account.logout()
    expect(await store.syncNow()).toBe(false)
  })
})
