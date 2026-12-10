import { describe, expect, it } from 'vitest'
import {
  displayLink,
  extractSharedLink,
  isLink,
  sourceOfLink,
} from '@/features/themen/domain/sharedLink'
import {
  activeTasksText,
  distanceComparison,
  filterByPlace,
  groupByStatus,
  inboxText,
  methodCountText,
  methodStatusOf,
  methodSubtitle,
  placeOf,
  settledSince,
  topicCountText,
  topicStatusOf,
  topicSubtitle,
} from '@/features/themen/domain/topicText'
import { click, createHarness, fill, settle } from '../harness'

const now = new Date('2026-12-08T17:40:00.000Z')
const dialog = (): ParentNode => document.querySelector('[role="dialog"]') ?? document

describe('topicText', () => {
  it('zählt Methoden und was hilft', () => {
    expect(methodCountText([])).toBe('noch keine Methode')
    expect(methodCountText([{ status: 'running' }])).toBe('1 Methode')
    expect(methodCountText([{ status: 'helps' }, { status: 'running' }])).toBe(
      '2 Methoden, 1 hilft',
    )
    expect(methodCountText([{ status: 'helps' }, { status: 'helps' }])).toBe('2 Methoden, 2 helfen')
  })

  it('beschreibt ein Thema mit Ort und Stand', () => {
    const open = { place: 'outdoors' as const, status: 'open' as const, statusChangedAt: '' }
    expect(topicSubtitle(open, [], now)).toBe('Draußen · noch keine Methode')
    expect(topicSubtitle({ ...open, place: null }, [{ status: 'helps' }], now)).toBe(
      '1 Methode, 1 hilft',
    )
    expect(
      topicSubtitle(
        { place: 'onTheGo', status: 'settled', statusChangedAt: '2026-11-17T10:00:00.000Z' },
        [],
        now,
      ),
    ).toBe('Unterwegs · seit 3 Wochen')
  })

  it('sagt, seit wann etwas gefestigt ist', () => {
    expect(settledSince('2026-12-08T10:00:00.000Z', now)).toBe('seit heute')
    expect(settledSince('2026-12-07T10:00:00.000Z', now)).toBe('seit 1 Tag')
    expect(settledSince('2026-12-01T10:00:00.000Z', now)).toBe('seit 7 Tagen')
    expect(settledSince('2026-12-20T10:00:00.000Z', now)).toBe('seit heute')
  })

  it('ordnet nach Stand und filtert nach Ort', () => {
    const topics = [
      { status: 'settled' as const, place: 'atHome' as const },
      { status: 'open' as const, place: null },
      { status: 'inProgress' as const, place: 'atHome' as const },
    ]
    expect(groupByStatus(topics).map((group) => group.label)).toEqual([
      'In Arbeit',
      'Offen',
      'Gefestigt',
    ])
    expect(groupByStatus([])).toEqual([])
    expect(filterByPlace(topics, 'all')).toHaveLength(3)
    expect(filterByPlace(topics, 'atHome')).toHaveLength(2)
  })

  it('liest Auswahlwerte sicher', () => {
    expect(placeOf('onTheGo')).toBe('onTheGo')
    expect(placeOf(undefined)).toBeNull()
    expect(topicStatusOf('settled')).toBe('settled')
    expect(topicStatusOf('quatsch')).toBeUndefined()
    expect(methodStatusOf('helps')).toBe('helps')
    expect(methodStatusOf(undefined)).toBe('wantToTry')
  })

  it('schreibt kurze Zähltexte', () => {
    expect(topicCountText(0)).toBe('Noch keine Themen')
    expect(topicCountText(1)).toBe('1 Thema')
    expect(topicCountText(5)).toBe('5 Themen')
    expect(inboxText(1)).toBe('1 geteilter Link wartet auf ein Thema')
    expect(inboxText(2)).toBe('2 geteilte Links warten auf ein Thema')
    expect(activeTasksText(1)).toBe('1 von höchstens 3 aktiv')
    expect(methodSubtitle({ source: 'Trainerin Anna', url: null })).toBe('Trainerin Anna')
    expect(methodSubtitle({ source: null, url: 'https://example.org' })).toBe('Link')
    expect(methodSubtitle({ source: null, url: null })).toBe('')
  })

  it('vergleicht den Abstand vom Anfang mit zuletzt', () => {
    const moments = [
      { happenedAt: '2026-10-20T10:00:00.000Z', distanceMeters: 42 },
      { happenedAt: '2026-10-25T10:00:00.000Z', distanceMeters: 38 },
      { happenedAt: '2026-11-10T10:00:00.000Z', distanceMeters: 25 },
      { happenedAt: '2026-12-01T10:00:00.000Z', distanceMeters: 14 },
      { happenedAt: '2026-12-07T10:00:00.000Z', distanceMeters: 10 },
      { happenedAt: '2026-12-07T11:00:00.000Z', distanceMeters: null },
    ]
    expect(distanceComparison(moments, now)).toBe(
      'Abstand im Schnitt 40 m am Anfang, zuletzt 12 m.',
    )
    expect(distanceComparison(moments.slice(0, 3), now)).toBe('')
    expect(distanceComparison(moments.slice(3), now)).toBe('')
    expect(distanceComparison([], now)).toBe('')
  })
})

describe('sharedLink', () => {
  it('findet den Link in url oder text', () => {
    expect(
      extractSharedLink({ title: ' Bogen laufen ', text: '', url: 'https://youtu.be/abc' }),
    ).toEqual({ url: 'https://youtu.be/abc', title: 'Bogen laufen' })
    expect(extractSharedLink({ text: 'Schau mal https://example.org/a?b=1 hier' })).toEqual({
      url: 'https://example.org/a?b=1',
      title: 'Schau mal  hier',
    })
    expect(extractSharedLink({ text: 'nur Text', url: 'javascript:alert(1)' })).toEqual({
      url: '',
      title: 'nur Text',
    })
    expect(extractSharedLink({})).toEqual({ url: '', title: '' })
  })

  it('prüft und kürzt Links', () => {
    expect(isLink('https://example.org/a')).toBe(true)
    expect(isLink('example.org')).toBe(false)
    expect(isLink('https://example.org/a b')).toBe(false)
    expect(isLink(`https://example.org/${'a'.repeat(2000)}`)).toBe(false)
    expect(displayLink('https://www.instagram.com/reel/Beispiel/?igsh=1')).toBe(
      'instagram.com/reel/Beispiel',
    )
    expect(displayLink('https://example.org/sehr/langer/pfad', 20)).toBe('example.org/sehr/la…')
  })

  it('errät die Quelle', () => {
    expect(sourceOfLink('https://www.youtube.com/watch?v=1')).toBe('Video, YouTube')
    expect(sourceOfLink('https://m.instagram.com/reel/1')).toBe('Instagram')
    expect(sourceOfLink('https://vm.tiktok.com/1')).toBe('TikTok')
    expect(sourceOfLink('https://hundeschule.example/artikel')).toBe('Link, hundeschule.example')
  })
})

describe('ThemenPage', () => {
  it('lädt ohne Themen ein und legt das erste an', async () => {
    const { mountApp, layer, dogs, router } = await createHarness()
    const app = await mountApp('/themen')
    expect(app.find('h1').text()).toBe('Themen')
    expect(app.text()).toContain('Noch keine Themen')

    await click('Thema anlegen')
    await click('Thema speichern', dialog())
    expect(document.body.textContent).toContain('Gib dem Thema einen Namen. Ein Wort reicht.')
    await fill('Was übt ihr?', ' Radfahrer ', dialog())
    await click('Draußen', dialog())
    await click('Thema speichern', dialog())

    const [topic] = await layer.topics.listForDog(dogs[0]?.id ?? '')
    expect(topic).toMatchObject({ title: 'Radfahrer', place: 'outdoors', status: 'open' })
    expect(router.currentRoute.value.path).toBe(`/themen/${topic?.id ?? ''}`)
    expect(app.find('h1').text()).toBe('Radfahrer')
  })

  it('ordnet nach Stand, filtert nach Ort und zeigt den Eingang', async () => {
    const { mountApp, layer, dogs } = await createHarness()
    const dogId = dogs[0]?.id ?? ''
    const dogsTopic = await layer.topics.create({
      dogId,
      title: 'Hundebegegnungen',
      place: 'outdoors',
      status: 'inProgress',
    })
    await layer.methods.create({ topicId: dogsTopic.id, title: 'Schau mal', status: 'helps' })
    await layer.methods.create({ topicId: dogsTopic.id, title: 'Bogen' })
    await layer.topics.create({ dogId, title: 'Futter verteidigen', place: 'atHome' })
    await layer.topics.create({
      dogId,
      title: 'Wartezimmer',
      place: 'onTheGo',
      status: 'settled',
      statusChangedAt: '2026-11-17T10:00:00.000Z',
    })
    await layer.inboxItems.create({ url: 'https://example.org/a' })
    const app = await mountApp('/themen')

    expect(app.findAll('h2').map((heading) => heading.text())).toEqual([
      'In Arbeit',
      'Offen',
      'Gefestigt',
    ])
    expect(app.text()).toContain('Draußen · 2 Methoden, 1 hilft')
    expect(app.text()).toContain('Zu Hause · noch keine Methode')
    expect(app.text()).toContain('Unterwegs · seit 3 Wochen')
    expect(app.find('a[href="/themen/eingang"]').text()).toContain(
      '1 geteilter Link wartet auf ein Thema',
    )

    await click('Zu Hause')
    expect(app.findAll('h2').map((heading) => heading.text())).toEqual(['Offen'])
    await layer.topics.softDelete((await layer.topics.listForDog(dogId))[1]?.id ?? '')
    await settle()
    expect(app.text()).toContain('An diesem Ort übt ihr gerade nichts.')
  })

  it('ist über Mehr erreichbar', async () => {
    const { mountApp, layer, dogs } = await createHarness()
    await layer.topics.create({ dogId: dogs[0]?.id ?? '', title: 'Jogger' })
    const app = await mountApp('/mehr')
    const row = app.find('a[href="/themen"]')
    expect(row.text()).toContain('Themen und Methoden')
    expect(row.text()).toContain('1 Thema')
  })
})

describe('ThemaDetailPage', () => {
  async function withTopic() {
    const harness = await createHarness()
    const dogId = harness.dogs[0]?.id ?? ''
    const topic = await harness.layer.topics.create({
      dogId,
      title: 'Hundebegegnungen',
      place: 'outdoors',
    })
    return { ...harness, dogId, topic }
  }

  it('ändert den Stand und zeigt den Vergleich der Abstände', async () => {
    const { mountApp, layer, dogId, topic } = await withTopic()
    for (const [happenedAt, distanceMeters] of [
      ['2026-10-20T10:00:00.000Z', 40],
      ['2026-12-07T10:00:00.000Z', 12],
    ] as const) {
      await layer.moments.create({
        dogId,
        text: 'Ruhig',
        topicId: topic.id,
        happenedAt,
        distanceMeters,
      })
    }
    const app = await mountApp(`/themen/${topic.id}`)
    expect(app.find('h1').text()).toBe('Hundebegegnungen')
    expect(app.find('.thema__place').text()).toBe('Draußen')
    expect(app.text()).toContain('Abstand im Schnitt 40 m am Anfang, zuletzt 12 m.')

    await click('In Arbeit')
    expect((await layer.topics.byId(topic.id))?.status).toBe('inProgress')
    await click('In Arbeit')
    expect((await layer.topics.byId(topic.id))?.status).toBe('inProgress')
  })

  it('legt Methoden an, ändert und löscht sie', async () => {
    const { mountApp, layer, topic } = await withTopic()
    const app = await mountApp(`/themen/${topic.id}`)
    expect(app.text()).toContain('Noch keine Methode.')

    await click('Methode hinzufügen')
    await fill('Link', 'kein link', dialog())
    await click('Methode speichern', dialog())
    expect(document.body.textContent).toContain('Gib der Methode einen Namen.')
    expect(document.body.textContent).toContain('Ein Link beginnt mit https://')

    await fill('Methode', 'Im Bogen vorbeigehen', dialog())
    await fill('Von wem oder woher', 'Trainerin Anna', dialog())
    await fill('Link', 'https://example.org/bogen', dialog())
    await click('Läuft', dialog())
    await click('Methode speichern', dialog())
    const [method] = await layer.methods.listForTopic(topic.id)
    expect(method).toMatchObject({
      title: 'Im Bogen vorbeigehen',
      source: 'Trainerin Anna',
      url: 'https://example.org/bogen',
      status: 'running',
    })
    expect(app.find('.list-row').text()).toContain('Trainerin Anna')
    expect(app.find('.list-row').text()).toContain('Läuft')

    await app.find('.list-row button').trigger('click')
    await settle()
    expect(dialog().querySelector('a[target="_blank"]')?.getAttribute('rel')).toBe(
      'noopener noreferrer',
    )
    await fill('Von wem oder woher', '', dialog())
    await fill('Link', '', dialog())
    await click('Passt nicht', dialog())
    await click('Methode speichern', dialog())
    expect(await layer.methods.byId(method?.id ?? '')).toMatchObject({
      source: null,
      url: null,
      status: 'doesNotFit',
    })
    expect(app.text()).toContain('„Passt nicht“ ist auch ein Ergebnis.')

    await app.find('.list-row button').trigger('click')
    await settle()
    await click('Methode löschen', dialog())
    expect(await layer.methods.listForTopic(topic.id)).toEqual([])
    await click('Rückgängig')
    expect(await layer.methods.listForTopic(topic.id)).toHaveLength(1)
  })

  it('hält höchstens drei Aufgaben aktiv', async () => {
    const { mountApp, layer, dogId, topic } = await withTopic()
    const app = await mountApp(`/themen/${topic.id}`)
    expect(app.text()).toContain('0 von höchstens 3 aktiv')

    await click('Aufgabe anlegen')
    expect(app.text()).toContain('Schreib kurz auf, was ihr üben wollt.')
    for (const title of ['Blickkontakt', 'Bogen laufen', 'Umdrehen', 'Schnüffeln']) {
      await fill('Neue Aufgabe', title)
      await click('Aufgabe anlegen')
    }
    const tasks = await layer.tasks.listForDog(dogId)
    expect(tasks.map((task) => task.active)).toEqual([true, true, true, false])
    expect(tasks[0]?.topicId).toBe(topic.id)
    expect(app.text()).toContain('3 von höchstens 3 aktiv')
    expect(app.text()).toContain('Die neue wartet, bis du eine andere pausierst.')

    const toggles = app.findAll('[role="switch"]')
    expect(toggles[3]?.text()).toContain('pausiert')
    await toggles[3]?.trigger('click')
    await settle()
    expect(app.text()).toContain('Pausiere erst eine andere.')
    expect((await layer.tasks.listActiveForDog(dogId)).length).toBe(3)

    await toggles[0]?.trigger('click')
    await settle()
    await app.findAll('[role="switch"]')[3]?.trigger('click')
    await settle()
    expect((await layer.tasks.listForDog(dogId)).map((task) => task.active)).toEqual([
      false,
      true,
      true,
      true,
    ])

    await click('Aufgabe löschen: Blickkontakt')
    expect(await layer.tasks.listForDog(dogId)).toHaveLength(3)
    await click('Rückgängig')
    expect(await layer.tasks.listForDog(dogId)).toHaveLength(4)
  })

  it('benennt ein Thema um und löscht es mit Rückweg', async () => {
    const { mountApp, layer, router, topic } = await withTopic()
    const app = await mountApp(`/themen/${topic.id}`)
    await click('Thema bearbeiten')
    await fill('Was übt ihr?', '', dialog())
    await click('Thema speichern', dialog())
    expect(document.body.textContent).toContain('Gib dem Thema einen Namen.')
    await fill('Was übt ihr?', 'Andere Hunde', dialog())
    await click('Draußen', dialog())
    await click('Thema speichern', dialog())
    expect(await layer.topics.byId(topic.id)).toMatchObject({ title: 'Andere Hunde', place: null })
    expect(app.find('.thema__place').exists()).toBe(false)

    await click('Thema löschen')
    await click('Thema löschen', document.querySelector('[role="alertdialog"]') ?? document)
    expect(router.currentRoute.value.path).toBe('/themen')
    expect(await layer.topics.byId(topic.id)).toBeUndefined()
    await click('Rückgängig')
    expect(await layer.topics.byId(topic.id)).toBeDefined()
  })

  it('führt bei unbekanntem Thema zur Liste und meldet Fehler ruhig', async () => {
    const { mountApp, layer, router, topic } = await withTopic()
    const app = await mountApp('/themen/01938f6e-0000-7000-8000-000000000001')
    expect(router.currentRoute.value.path).toBe('/themen')

    await router.push(`/themen/${topic.id}`)
    await settle()
    await click('Methode hinzufügen')
    await fill('Methode', 'Etwas', dialog())
    layer.database.table('methods').hook('creating', () => {
      throw new Error('Speicher voll')
    })
    await click('Methode speichern', dialog())
    expect(document.body.textContent).toContain('Deine Daten sind noch da.')
    expect(app.exists()).toBe(true)
  })
})

describe('TeilenPage', () => {
  it('speichert einen geteilten Link als Methode zu einem Thema', async () => {
    const { mountApp, layer, dogs, router } = await createHarness()
    const topic = await layer.topics.create({ dogId: dogs[0]?.id ?? '', title: 'Radfahrer' })
    const app = await mountApp(
      `/teilen?title=${encodeURIComponent('Bogen laufen')}&text=${encodeURIComponent('Schau https://www.youtube.com/watch?v=1')}`,
    )
    expect(app.find('h1').text()).toBe('Link merken')
    expect(app.find<HTMLInputElement>('input[type="url"]').element.value).toBe(
      'https://www.youtube.com/watch?v=1',
    )
    expect(app.text()).toContain('Wir laden nichts aus dem Netz nach.')

    await click('Speichern')
    expect(app.text()).toContain('Wähle ein Thema oder tippe auf Später.')
    await click('Radfahrer')
    await click('Speichern')

    expect(await layer.methods.listForTopic(topic.id)).toMatchObject([
      {
        title: 'Bogen laufen',
        source: 'Video, YouTube',
        url: 'https://www.youtube.com/watch?v=1',
        status: 'wantToTry',
      },
    ])
    expect(router.currentRoute.value.path).toBe(`/themen/${topic.id}`)
    expect(app.text()).toContain('Als Methode gespeichert')
  })

  it('legt den Link auf Später in den Eingang und prüft ihn vorher', async () => {
    const { mountApp, layer, router } = await createHarness()
    const app = await mountApp('/teilen')
    await click('Später')
    expect(app.text()).toContain('Füge einen Link ein, der mit https:// beginnt.')
    await click('Speichern')
    expect(await layer.inboxItems.list()).toEqual([])

    await fill('Link', 'https://example.org/artikel')
    await click('Später')
    expect(router.currentRoute.value.path).toBe('/themen')
    expect(await layer.inboxItems.list()).toMatchObject([
      { url: 'https://example.org/artikel', title: null },
    ])
    expect(app.text()).toContain('Der Link wartet im Eingang')
    await click('Rückgängig')
    expect(await layer.inboxItems.list()).toEqual([])
  })

  it('ordnet einen Link aus dem Eingang einem neuen Thema zu', async () => {
    const { mountApp, layer, dogs, router } = await createHarness()
    const item = await layer.inboxItems.create({
      url: 'https://example.org/artikel',
      title: 'Artikel',
    })
    const app = await mountApp('/themen/eingang')
    expect(app.find('h1').text()).toBe('Geteilte Links')
    const row = app.find(`a[href="/teilen?eingang=${item.id}"]`)
    expect(row.text()).toContain('Artikel')
    expect(row.text()).toContain('example.org/artikel · 8. Dezember')

    await router.push(`/teilen?eingang=${item.id}`)
    await settle()
    expect(app.find<HTMLInputElement>('input[type="url"]').element.value).toBe(
      'https://example.org/artikel',
    )
    await fill('Wie willst du es dir merken?', '')
    await click('Neues Thema')
    await fill('Neues Thema', 'Bahn fahren')
    await click('Speichern')

    const [topic] = await layer.topics.listForDog(dogs[0]?.id ?? '')
    expect(topic?.title).toBe('Bahn fahren')
    expect(await layer.methods.listForTopic(topic?.id ?? '')).toMatchObject([
      { title: 'example.org/artikel', source: 'Link, example.org' },
    ])
    expect(await layer.inboxItems.list()).toEqual([])
  })

  it('verwirft Links aus dem Eingang mit Rückweg', async () => {
    const { mountApp, layer, router } = await createHarness()
    const item = await layer.inboxItems.create({ url: 'https://example.org/a' })
    const app = await mountApp(`/teilen?eingang=${item.id}`)
    await click('Später')
    expect(router.currentRoute.value.path).toBe('/themen/eingang')
    expect(await layer.inboxItems.list()).toHaveLength(1)

    await router.push(`/teilen?eingang=${item.id}`)
    await settle()
    await click('Link verwerfen')
    expect(app.text()).toContain('Hier wartet nichts')
    await click('Rückgängig')
    expect(await layer.inboxItems.list()).toHaveLength(1)

    await router.push('/teilen?eingang=01938f6e-0000-7000-8000-000000000001')
    await settle()
    expect(router.currentRoute.value.path).toBe('/themen/eingang')
  })

  it('meldet Fehler beim Speichern ruhig', async () => {
    const { mountApp, layer } = await createHarness()
    const app = await mountApp('/teilen?url=https%3A%2F%2Fexample.org%2Fa')
    layer.database.table('inboxItems').hook('creating', () => {
      throw new Error('Speicher voll')
    })
    await click('Später')
    expect(app.find('[role="alert"]').text()).toContain('Deine Daten sind noch da.')
    layer.database.table('topics').hook('creating', () => {
      throw new Error('Speicher voll')
    })
    await click('Neues Thema')
    await fill('Neues Thema', 'Bahn')
    await click('Speichern')
    expect(app.find('[role="alert"]').text()).toContain('Deine Daten sind noch da.')
  })
})
