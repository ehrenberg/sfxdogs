import { describe, expect, it } from 'vitest'
import { affirmationIndex, dayNumber } from '@/features/heute/domain/affirmation'
import { genitive, momentMeta, recentSnacks } from '@/features/heute/domain/momentText'
import { pathCaption, pathLabel, totalOf, walkDays } from '@/features/heute/domain/walkPath'
import { affirmationSeeds } from '@/data/seeds/seedData'
import { click, createHarness, fill, settle } from '../harness'

const today = new Date(2026, 11, 8, 18, 40)

describe('walkPath', () => {
  it('zählt Momente je lokalem Tag über 14 Tage', () => {
    const days = walkDays(
      [
        new Date(2026, 11, 8, 9).toISOString(),
        new Date(2026, 11, 8, 17).toISOString(),
        new Date(2026, 10, 25, 12).toISOString(),
        new Date(2026, 10, 1, 12).toISOString(),
      ],
      today,
    )
    expect(days).toHaveLength(14)
    expect(days[0]).toEqual({ date: '2026-11-25', count: 1 })
    expect(days[13]).toEqual({ date: '2026-12-08', count: 2 })
    expect(totalOf(days)).toBe(3)
  })

  it('beschriftet den Weg', () => {
    expect(pathLabel(0)).toBe('Euer Weg beginnt heute')
    expect(pathLabel(1)).toBe('1 guter Moment in 14 Tagen')
    expect(pathLabel(16)).toBe('16 gute Momente in 14 Tagen')
    expect(pathCaption(16)).toBe('gute Momente in 14 Tagen')
  })
})

describe('affirmation', () => {
  it('wechselt mit dem Tag und mit jedem Schritt', () => {
    const first = affirmationIndex(today, 0, 12)
    expect(affirmationIndex(today, 1, 12)).toBe((first + 1) % 12)
    expect(affirmationIndex(new Date(2026, 11, 9), 0, 12)).toBe((first + 1) % 12)
    expect(affirmationIndex(today, 0, 0)).toBe(-1)
    expect(dayNumber(new Date(1970, 0, 2))).toBe(1)
  })
})

describe('momentText', () => {
  it('baut die Zeile aus Thema, Abstand und Snack', () => {
    const topics = [{ id: 't1', title: 'Jogger' }]
    expect(momentMeta({ topicId: 't1', distanceMeters: 12, snack: 'Käse' }, topics)).toEqual([
      'Jogger',
      '12 m',
      'Käse',
    ])
    expect(momentMeta({ topicId: 'weg', distanceMeters: null, snack: null }, topics)).toEqual([])
  })

  it('sammelt zuletzt genutzte Snacks ohne Doppelte', () => {
    const snacks = [{ snack: 'Käse' }, { snack: null }, { snack: 'Wurst' }, { snack: 'Käse' }]
    expect(recentSnacks(snacks)).toEqual(['Käse', 'Wurst'])
    expect(recentSnacks(snacks, 1)).toEqual(['Käse'])
  })

  it('bildet den Genitiv von Namen', () => {
    expect(genitive('Bruno')).toBe('Brunos')
    expect(genitive('Max')).toBe('Max’')
    expect(genitive('Balus')).toBe('Balus’')
  })
})

describe('HeutePage', () => {
  it('lädt am ersten Tag ein, statt Leere zu zeigen', async () => {
    const { mountApp } = await createHarness()
    const app = await mountApp('/')
    expect(app.text()).toContain('Dienstag, 8. Dezember')
    expect(app.text()).toContain('Euer Weg beginnt heute')
    expect(app.text()).toContain('Jeder gute Moment füllt einen Stein.')
    expect(app.text()).toContain('Was hat heute gut geklappt?')
    expect(app.findAll('.walk-path circle')).toHaveLength(14)
    expect(app.find('a[href="/eintrag"]').text()).toBe('Gut geklappt')
    expect(app.find('a[href="/schnellcheck"]').exists()).toBe(true)
  })

  it('zeigt Weg, Affirmation, erstes Mal, Einträge und Gassi', async () => {
    const { mountApp, layer, dogs, time } = await createHarness()
    const dogId = dogs[0]?.id ?? ''
    const topic = await layer.topics.create({ dogId, title: 'Jogger' })
    const moment = await layer.moments.create({
      dogId,
      text: 'Jogger kam entgegen.',
      topicId: topic.id,
      distanceMeters: 12,
      snack: 'Käse',
    })
    await layer.moments.create({
      dogId,
      text: 'Gestern ruhig',
      happenedAt: '2026-12-07T10:00:00.000Z',
    })
    await layer.firstTimes.create({ dogId, title: 'Am Nachbarhund vorbei', momentId: moment.id })
    await layer.firstTimes.create({ dogId, title: 'Lange her', happenedOn: '2026-10-01' })
    const walk = await layer.walks.create({ dogId, managed: 3, avoided: 1, escalated: 1 })
    time.advance(60_000)

    const app = await mountApp('/')
    expect(app.find('.walk-path__total').text()).toBe('2')
    expect(app.text()).toContain('gute Momente in 14 Tagen')
    expect(app.find('.highlight-card').text()).toContain('Am Nachbarhund vorbei')
    const entries = app.findAll('.heute__entry')
    expect(entries).toHaveLength(1)
    expect(entries[0]?.attributes('href')).toBe(`/eintrag/${moment.id}`)
    expect(entries[0]?.text()).toContain('Jogger · 12 m · Käse')
    expect(entries[0]?.find('svg[aria-label="Erstes Mal"]').exists()).toBe(true)
    const row = app.find(`a[href="/gassi/${walk.id}"]`)
    expect(row.text()).toContain('4 von 5 gut gelöst')
    expect(row.text()).toContain('Gassi heute 17:40')
  })

  it('blättert durch die Affirmationen', async () => {
    const { mountApp } = await createHarness()
    const app = await mountApp('/')
    const texts = affirmationSeeds.map((seed) => seed.text)
    const first = app.find('.affirmation-card p').text()
    expect(texts).toContain(first)
    await click('Nächste Affirmation')
    const second = app.find('.affirmation-card p').text()
    expect(second).not.toBe(first)
    expect(texts[(texts.indexOf(first) + 1) % texts.length]).toBe(second)
  })

  it('zeigt nur die Einträge des gewählten Hundes', async () => {
    const { mountApp, layer, dogs } = await createHarness({ dogs: ['Bruno', 'Lotte'] })
    await layer.moments.create({ dogId: dogs[1]?.id ?? '', text: 'Lotte war mutig' })
    const app = await mountApp('/')
    expect(app.text()).not.toContain('Lotte war mutig')
    await click('Hund wechseln, aktuell Bruno')
    document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')[1]?.click()
    await settle()
    expect(app.text()).toContain('Lotte war mutig')
  })
})

describe('EintragPage', () => {
  it('verlangt einen Text und speichert dann mit Thema, Abstand und Snack', async () => {
    const { mountApp, layer, dogs, router } = await createHarness()
    const dogId = dogs[0]?.id ?? ''
    await layer.topics.create({ dogId, title: 'Jogger' })
    await layer.moments.create({ dogId, text: 'Früher', snack: 'Käse' })
    const app = await mountApp('/eintrag')
    expect(app.findAll('nav')).toHaveLength(1)

    await click('Speichern')
    expect(app.text()).toContain('Schreib kurz auf, was gut war. Ein Satz reicht.')

    await fill('Was hat gut geklappt?', ' Bruno hat sich umgedreht. ')
    await click('Jogger')
    await click('Abstand vergrößern')
    await click('Käse')
    await click('Speichern')

    expect(router.currentRoute.value.path).toBe('/')
    const [saved] = await layer.moments.listForDog(dogId)
    expect(saved).toMatchObject({
      text: 'Bruno hat sich umgedreht.',
      distanceMeters: 1,
      snack: 'Käse',
    })
    expect(saved?.topicId).not.toBeNull()
    expect(app.text()).toContain('Gut gemacht. Gespeichert.')

    await click('Rückgängig')
    expect(await layer.moments.listForDog(dogId)).toHaveLength(1)
  })

  it('legt ein neues Thema an und hängt auf Wunsch einen Zettel an die Wand', async () => {
    const { mountApp, layer, dogs } = await createHarness()
    const dogId = dogs[0]?.id ?? ''
    const app = await mountApp('/eintrag')
    await fill('Was hat gut geklappt?', 'Am Nachbarhund vorbei')
    await click('Neu')
    await click('Thema anlegen')
    expect(await layer.topics.listForDog(dogId)).toHaveLength(0)
    await click('Neu')
    await fill('Neues Thema', 'Hunde')
    await click('Thema anlegen')
    await app.find('input[type="checkbox"]').setValue(true)
    await click('Speichern')

    const [topic] = await layer.topics.listForDog(dogId)
    const [moment] = await layer.moments.listForDog(dogId)
    const [firstTime] = await layer.firstTimes.listForDog(dogId)
    expect(topic?.title).toBe('Hunde')
    expect(moment?.topicId).toBe(topic?.id)
    expect(firstTime).toMatchObject({ title: 'Am Nachbarhund vorbei', momentId: moment?.id })
    expect(app.text()).toContain('Neuer Zettel an der Wand')
  })

  it('ändert und löscht einen Eintrag mit Rückweg', async () => {
    const { mountApp, layer, dogs, router } = await createHarness()
    const dogId = dogs[0]?.id ?? ''
    const moment = await layer.moments.create({
      dogId,
      text: 'Ruhig geblieben',
      snack: 'Käse',
      distanceMeters: 8,
    })
    const app = await mountApp(`/eintrag/${moment.id}`)
    expect(app.find('h1').text()).toBe('Eintrag bearbeiten')
    expect(app.find('textarea').element.value).toBe('Ruhig geblieben')
    expect(app.find('input[type="checkbox"]').exists()).toBe(false)

    await fill('Was hat gut geklappt?', 'Ganz ruhig geblieben')
    await fill('Snack', '')
    await click('Speichern')
    expect(await layer.moments.byId(moment.id)).toMatchObject({
      text: 'Ganz ruhig geblieben',
      snack: null,
      distanceMeters: 8,
    })

    await router.push(`/eintrag/${moment.id}`)
    await settle()
    await click('Eintrag löschen')
    expect(await layer.moments.byId(moment.id)).toBeUndefined()
    expect(app.text()).toContain('Eintrag gelöscht')
    await click('Rückgängig')
    expect(await layer.moments.byId(moment.id)).toBeDefined()
  })

  it('führt bei unbekanntem Eintrag zurück und meldet Fehler ruhig', async () => {
    const { mountApp, layer, router } = await createHarness()
    const app = await mountApp('/eintrag/01938f6e-0000-7000-8000-000000000001')
    expect(router.currentRoute.value.path).toBe('/')

    await router.push('/eintrag')
    await settle()
    await fill('Was hat gut geklappt?', 'Text')
    layer.database.table('moments').hook('creating', () => {
      throw new Error('Speicher voll')
    })
    await click('Speichern')
    expect(app.find('[role="alert"]').text()).toContain('Deine Daten sind noch da.')
  })
})
