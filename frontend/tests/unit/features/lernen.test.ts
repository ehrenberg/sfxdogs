import { describe, expect, it } from 'vitest'
import { learningEnabledKey } from '@/data'
import {
  adminKindLabel,
  devicesText,
  learningSubtitle,
  previewRows,
  toggleDescription,
} from '@/features/lernen/domain/learningText'
import { createFakeServer } from '../data/sync/fakeServer'
import { click, createHarness, settle } from '../harness'

describe('learningText', () => {
  it('schreibt die Vorschau Zeile für Zeile aus', () => {
    expect(
      previewRows({
        appVersion: '0.1.0',
        terms: [
          { kind: 'tag', text: 'Baustelle' },
          { kind: 'tag', text: 'Kinderwagen' },
          { kind: 'method', text: 'Im Bogen vorbeigehen' },
        ],
        entries: 46,
        walks: 1,
        dogs: 2,
      }),
    ).toEqual([
      { label: 'Eigene Tags', value: 'Baustelle, Kinderwagen' },
      { label: 'Themen', value: 'nichts' },
      { label: 'Hilfsmittel', value: 'nichts' },
      { label: 'Methoden', value: 'Im Bogen vorbeigehen' },
      { label: 'Zähler', value: '46 Einträge, 1 Schnellcheck, 2 Hunde' },
      { label: 'App Version', value: '0.1.0' },
      { label: 'Kennung', value: 'zufällig, ohne Bezug zu deinem Konto oder Gerät' },
    ])
  })

  it('beschreibt den Zustand', () => {
    expect(learningSubtitle(false)).toBe('Ist aus')
    expect(learningSubtitle(true)).toBe('Ist an')
    expect(toggleDescription(false)).toContain('Aus.')
    expect(toggleDescription(true)).toContain('An.')
    expect(adminKindLabel('topic')).toBe('Thema')
    expect(adminKindLabel('neu')).toBe('neu')
    expect(devicesText(1)).toBe('1 Gerät')
    expect(devicesText(12)).toBe('12 Geräte')
  })
})

describe('LernenPage', () => {
  it('ist aus, zeigt das Paket und sendet beim Start nichts', async () => {
    const server = createFakeServer()
    const { mountApp, layer, dogs } = await createHarness({ fetcher: server.device() })
    await layer.topics.create({ dogId: dogs[0]?.id ?? '', title: 'Bahn fahren' })
    const app = await mountApp('/mehr/lernen')

    expect(app.find('h1').text()).toBe('Beim Lernen helfen')
    expect(app.find('[role="switch"]').attributes('aria-checked')).toBe('false')
    expect(app.text()).toContain('Genau diese Zeilen würden diese Woche gesendet.')
    expect(app.text()).toContain('ThemenBahn fahren')
    expect(app.text()).toContain('Zähler0 Einträge, 0 Schnellchecks, 1 Hund')
    expect(app.text()).toContain('Namen deiner Hunde')
    expect(server.learningPackages.size).toBe(0)
    expect(server.requests.filter((request) => request.path.includes('learning'))).toEqual([])
  })

  it('sendet nach dem Einschalten und löscht nach dem Ausschalten', async () => {
    const server = createFakeServer()
    const { mountApp, layer, dogs } = await createHarness({ fetcher: server.device() })
    await layer.aids.create({ dogId: dogs[0]?.id ?? '', name: 'Schnüffelteppich' })
    const app = await mountApp('/mehr/lernen')

    await click('Beim Lernen helfen')
    expect(await layer.settings.get(learningEnabledKey)).toBe(true)
    expect(app.find('[role="switch"]').attributes('aria-checked')).toBe('true')
    expect(app.find('[role="status"]').text()).toContain('Dein erstes Paket ist gesendet.')
    expect([...server.learningPackages.values()][0]).toMatchObject({
      terms: [{ kind: 'aid', text: 'Schnüffelteppich' }],
      dogs: 1,
    })

    await click('Beim Lernen helfen')
    expect(server.learningPackages.size).toBe(0)
    expect(app.find('[role="status"]').text()).toContain('auf dem Server gelöscht')
  })

  it('bleibt ohne Netz ruhig und holt beides nach', async () => {
    const server = createFakeServer()
    const { mountApp, layer } = await createHarness({ fetcher: server.device() })
    const app = await mountApp('/mehr/lernen')
    server.offline = true

    await click('Beim Lernen helfen')
    expect(app.find('[role="status"]').text()).toContain('sobald du wieder Netz hast')
    expect(await layer.settings.get(learningEnabledKey)).toBe(true)

    server.offline = false
    await layer.learning.sendIfDue()
    expect(server.learningPackages.size).toBe(1)
    server.offline = true
    await click('Beim Lernen helfen')
    expect(app.find('[role="status"]').text()).toContain('holt die App nach')
    expect(await layer.settings.get(learningEnabledKey)).toBe(false)
  })

  it('sendet beim Start der App das fällige Paket und zeigt den Zustand unter Mehr', async () => {
    const server = createFakeServer()
    const { mountApp, layer } = await createHarness({ fetcher: server.device() })
    await layer.learning.enable()
    const app = await mountApp('/mehr')
    await settle()

    expect(server.learningPackages.size).toBe(1)
    const row = app.find('a[href="/mehr/lernen"]')
    expect(row.text()).toContain('Beim Lernen helfen')
    expect(row.text()).toContain('Ist an')
  })

  it('stört den Start nicht, wenn der Server nicht antwortet', async () => {
    const server = createFakeServer()
    server.offline = true
    const { mountApp, layer } = await createHarness({ fetcher: server.device() })
    await layer.learning.enable()
    const app = await mountApp('/')
    expect(app.find('h1').text()).toBe('Heute mit Bruno')
  })
})

describe('Pflege: Lernen aus Eingaben', () => {
  it('zeigt Begriffe über der Schwelle und gibt sie frei', async () => {
    const server = createFakeServer()
    server.adminEmails = ['admin@example.org']
    server.learningTerms.push({
      id: 't1',
      kind: 'tag',
      text: 'baustelle',
      devices: 12,
      approved: false,
    })
    const { mountApp, layer } = await createHarness({ fetcher: server.device() })
    await layer.account.requestLogin('admin@example.org')
    await layer.account.verify({ email: 'admin@example.org', code: server.code })
    const app = await mountApp('/admin')

    expect(app.text()).toContain('Lernen aus Eingaben')
    expect(app.text()).toContain('Begriffe erscheinen ab 10 Geräten.')
    expect(app.text()).toContain('baustelle')
    expect(app.text()).toContain('12 Geräte')

    await click('Begriff freigeben')
    expect(server.learningTerms[0]?.approved).toBe(true)
    expect(app.text()).toContain('Freigegeben')
    await click('Freigabe zurückziehen')
    expect(server.learningTerms[0]?.approved).toBe(false)
  })

  it('sagt, wenn noch nichts über der Schwelle liegt', async () => {
    const server = createFakeServer()
    server.adminEmails = ['admin@example.org']
    const { mountApp, layer } = await createHarness({ fetcher: server.device() })
    await layer.account.requestLogin('admin@example.org')
    await layer.account.verify({ email: 'admin@example.org', code: server.code })
    const app = await mountApp('/admin')
    expect(app.text()).toContain('Noch kein Begriff über der Schwelle.')
  })
})
