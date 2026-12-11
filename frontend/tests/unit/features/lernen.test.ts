import { describe, expect, it } from 'vitest'
import { learningEnabledKey } from '@/data'
import {
  adminKindLabel,
  candidateGroups,
  devicesText,
  learningSubtitle,
  previewRows,
  suggestionsFor,
  toggleDescription,
} from '@/features/lernen/domain/learningText'
import { createFakeServer } from '../data/sync/fakeServer'
import { click, createHarness, fill, settle } from '../harness'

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

  it('ordnet die Auswahl nach Art und filtert Vorschläge', () => {
    expect(
      candidateGroups([
        { kind: 'method', text: 'Im Bogen', included: true },
        { kind: 'tag', text: 'Baustelle', included: false },
      ]).map((group) => [group.label, group.candidates.length]),
    ).toEqual([
      ['Eigene Tags', 1],
      ['Methoden', 1],
    ])

    const terms = [
      { kind: 'aid' as const, text: 'Schleppleine' },
      { kind: 'aid' as const, text: 'Futterdummy' },
      { kind: 'aid' as const, text: 'Schnüffelteppich' },
      { kind: 'topic' as const, text: 'Bahn fahren' },
    ]
    expect(suggestionsFor(terms, 'aid', '', [])).toEqual([
      'Schleppleine',
      'Futterdummy',
      'Schnüffelteppich',
    ])
    expect(suggestionsFor(terms, 'aid', ' SCH', ['schnüffelteppich '])).toEqual(['Schleppleine'])
    expect(suggestionsFor(terms, 'aid', 'Schleppleine', [])).toEqual([])
    expect(
      suggestionsFor(
        Array.from({ length: 9 }, (_, index) => ({
          kind: 'tag' as const,
          text: `Tag ${String(index)}`,
        })),
        'tag',
        '',
        [],
      ),
    ).toHaveLength(6)
  })
})

describe('Vorschläge beim Anlegen', () => {
  async function withSuggestions() {
    const server = createFakeServer()
    server.learningTerms.push(
      { id: 't1', kind: 'topic', text: 'Bahn fahren', devices: 12, approved: true },
      { id: 't2', kind: 'aid', text: 'Schleppleine', devices: 12, approved: true },
      { id: 't3', kind: 'method', text: 'Im Bogen vorbeigehen', devices: 12, approved: true },
      { id: 't4', kind: 'tag', text: 'Roller', devices: 12, approved: true },
    )
    const harness = await createHarness({ fetcher: server.device() })
    return { server, ...harness }
  }
  const dialog = (): ParentNode => document.querySelector('[role="dialog"]') ?? document

  it('zeigt ohne Opt in keine Vorschläge und lädt nichts', async () => {
    const { mountApp, server } = await withSuggestions()
    await mountApp('/themen')
    await click('Thema anlegen')
    expect(dialog().textContent).not.toContain('Das nutzen auch andere')
    expect(server.requests).toEqual([])
  })

  it('schlägt ein Thema und eine Methode vor und übernimmt sie', async () => {
    const { mountApp, layer, router } = await withSuggestions()
    await layer.learning.enable()
    await mountApp('/themen')
    await settle()
    await click('Thema anlegen')
    expect(dialog().textContent).toContain('Das nutzen auch andere')
    await click('Bahn fahren', dialog())
    await click('Thema speichern', dialog())
    expect((await layer.topics.list()).map((topic) => topic.title)).toEqual(['Bahn fahren'])
    expect(router.currentRoute.value.path).toContain('/themen/')

    await click('Methode hinzufügen')
    await click('Im Bogen vorbeigehen', dialog())
    await click('Methode speichern', dialog())
    expect((await layer.methods.list()).map((method) => method.title)).toEqual([
      'Im Bogen vorbeigehen',
    ])

    await router.push('/themen')
    await settle()
    await click('Thema anlegen')
    expect(dialog().textContent).not.toContain('Das nutzen auch andere')
  })

  it('schlägt ein Hilfsmittel vor', async () => {
    const { mountApp, layer } = await withSuggestions()
    await layer.learning.enable()
    await mountApp('/tasche')
    await settle()
    await click('Hilfsmittel')
    await click('Hilfsmittel anlegen')
    await fill('Was nutzt ihr?', 'fut', dialog())
    expect(dialog().textContent).not.toContain('Das nutzen auch andere')
    await fill('Was nutzt ihr?', 'schl', dialog())
    await click('Schleppleine', dialog())
    await click('Hilfsmittel speichern', dialog())
    expect((await layer.aids.list()).map((aid) => aid.name)).toEqual(['Schleppleine'])
  })

  it('schlägt einen Tag nur für die Umgebung vor', async () => {
    const { mountApp, layer, dogs } = await withSuggestions()
    await layer.learning.enable()
    const walk = await layer.walks.create({
      dogId: dogs[0]?.id ?? '',
      managed: 1,
      avoided: 0,
      escalated: 0,
    })
    const app = await mountApp(`/gassi/${walk.id}`)
    await settle()
    const adders = app.findAll('.tag-chip--add')
    await adders[1]?.trigger('click')
    await settle()
    expect(dialog().textContent).not.toContain('Roller')
    await click('Schließen', dialog())
    await adders[0]?.trigger('click')
    await settle()
    await click('Roller', dialog())
    await click('Tag anlegen', dialog())
    expect((await layer.tags.list()).map((tag) => tag.name)).toContain('Roller')
  })
})

describe('LernenPage', () => {
  it('lässt Begriffe abwählen und ersetzt das Paket', async () => {
    const server = createFakeServer()
    const { mountApp, layer, dogs } = await createHarness({ fetcher: server.device() })
    await layer.topics.create({ dogId: dogs[0]?.id ?? '', title: 'Bahn fahren' })
    await layer.aids.create({ dogId: dogs[0]?.id ?? '', name: 'Schleppleine' })
    const app = await mountApp('/mehr/lernen')
    await click('Beim Lernen helfen')
    expect([...server.learningPackages.values()][0]).toMatchObject({
      terms: [
        { kind: 'topic', text: 'Bahn fahren' },
        { kind: 'aid', text: 'Schleppleine' },
      ],
    })

    expect(app.text()).toContain('Begriffe auswählen')
    const boxes = app.findAll('input[type="checkbox"]')
    expect(boxes).toHaveLength(2)
    await boxes[0]?.setValue(false)
    await settle()
    expect([...server.learningPackages.values()][0]).toMatchObject({
      terms: [{ kind: 'aid', text: 'Schleppleine' }],
    })
    expect(app.text()).toContain('Themennichts')
    expect(app.findAll('input[type="checkbox"]')[0]?.element).toHaveProperty('checked', false)
  })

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

describe('Lernen ist vorausgewählt', () => {
  it('fragt bestehende Geräte auf der Startseite und sendet erst nach der Antwort', async () => {
    const server = createFakeServer()
    const { mountApp, layer } = await createHarness({ fetcher: server.device() })
    const app = await mountApp('/')
    expect(app.text()).toContain('Hilfst du beim Lernen mit?')
    expect(server.requests.filter((request) => request.path.includes('learning'))).toEqual([])

    await click('Mitmachen')
    expect(await layer.settings.get(learningEnabledKey)).toBe(true)
    expect(server.learningPackages.size).toBe(1)
    expect(app.text()).not.toContain('Hilfst du beim Lernen mit?')
  })

  it('merkt sich ein Nein und fragt nicht wieder', async () => {
    const server = createFakeServer()
    const { mountApp, layer } = await createHarness({ fetcher: server.device() })
    const app = await mountApp('/')
    await click('Lieber nicht')
    expect(await layer.settings.get(learningEnabledKey)).toBe(false)
    expect(app.text()).not.toContain('Hilfst du beim Lernen mit?')
    expect(server.requests).toEqual([])
  })

  it('bleibt ruhig, wenn beim Mitmachen kein Netz da ist', async () => {
    const server = createFakeServer()
    server.offline = true
    const { mountApp, layer } = await createHarness({ fetcher: server.device() })
    const app = await mountApp('/')
    await click('Mitmachen')
    expect(await layer.settings.get(learningEnabledKey)).toBe(true)
    expect(app.find('h1').text()).toBe('Heute mit Bruno')
  })

  it('ist beim Einrichten an und lässt sich dort ausschalten', async () => {
    const server = createFakeServer()
    const { mountApp, layer } = await createHarness({ dogs: [], fetcher: server.device() })
    const app = await mountApp('/willkommen/hund')
    const toggle = app.find('[role="switch"]')
    expect(toggle.attributes('aria-checked')).toBe('true')
    expect(toggle.text()).toContain('Nie Notizen, Namen oder Gesundheit.')
    await toggle.trigger('click')
    await fill('Name', 'Bruno')
    await click('Weiter')
    expect(await layer.settings.get(learningEnabledKey)).toBe(false)
    expect(server.requests).toEqual([])
  })

  it('übernimmt die Vorauswahl beim Einrichten, sendet aber erst beim nächsten Start', async () => {
    const server = createFakeServer()
    const { mountApp, layer } = await createHarness({ dogs: [], fetcher: server.device() })
    const app = await mountApp('/willkommen/hund')
    await fill('Name', 'Bruno')
    await click('Weiter')
    expect(await layer.settings.get(learningEnabledKey)).toBe(true)
    expect(app.text()).not.toContain('Hilfst du beim Lernen mit?')
    expect(server.learningPackages.size).toBe(0)
  })
})

describe('Pflege: Lernen aus Eingaben', () => {
  it('zeigt neue Begriffe und übernimmt sie in die Auswahl', async () => {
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
    const app = await mountApp('/admin/begriffe')

    expect(app.find('h1').text()).toBe('Begriffe')
    expect(app.text()).toContain('sobald ihn ein Gerät sendet')
    expect(app.text()).toContain('Noch nichts übernommen.')
    expect(app.text()).toContain('baustelle')
    expect(app.text()).toContain('12 Geräte')

    await click('In die Auswahl übernehmen')
    expect(server.learningTerms[0]?.approved).toBe(true)
    expect(app.text()).toContain('Gerade kein neuer Begriff.')
    await click('Aus der Auswahl nehmen')
    expect(server.learningTerms[0]?.approved).toBe(false)

    await fill('Schreibweise für baustelle', ' ')
    await click('Schreibweise speichern')
    expect(app.text()).toContain('Ein Begriff braucht eine Schreibweise.')
    await fill('Schreibweise für baustelle', 'Baustelle')
    await click('Schreibweise speichern')
    expect(server.learningTerms[0]?.label).toBe('Baustelle')
    expect(app.find('input').exists()).toBe(true)
  })

  it('sagt, wenn noch kein Begriff da ist', async () => {
    const server = createFakeServer()
    server.adminEmails = ['admin@example.org']
    const { mountApp, layer } = await createHarness({ fetcher: server.device() })
    await layer.account.requestLogin('admin@example.org')
    await layer.account.verify({ email: 'admin@example.org', code: server.code })
    const app = await mountApp('/admin/begriffe')
    expect(app.text()).toContain('Gerade kein neuer Begriff.')
  })
})
