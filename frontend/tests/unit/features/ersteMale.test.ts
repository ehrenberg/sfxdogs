import { describe, expect, it } from 'vitest'
import { filterByCategory, isRecent, wallCount } from '@/features/erste-male/domain/firstTimeText'
import { click, createHarness, fill, settle } from '../harness'

describe('firstTimeText', () => {
  it('filtert nach Bereich', () => {
    const entries = [{ category: 'training' as const }, { category: 'health' as const }]
    expect(filterByCategory(entries, 'all')).toHaveLength(2)
    expect(filterByCategory(entries, 'health')).toEqual([{ category: 'health' }])
  })

  it('zählt die Zettel an der Wand', () => {
    expect(wallCount(0, 'Brunos')).toBe('Noch kein Zettel an Brunos Wand')
    expect(wallCount(1, 'Brunos')).toBe('1 Zettel an Brunos Wand')
    expect(wallCount(14, 'Max’')).toBe('14 Zettel an Max’ Wand')
  })

  it('erkennt neue erste Male', () => {
    expect(isRecent('2026-12-07', '2026-12-06')).toBe(true)
    expect(isRecent('2026-12-01', '2026-12-06')).toBe(false)
  })
})

describe('ErsteMalePage', () => {
  it('lädt bei leerer Wand zum ersten Zettel ein', async () => {
    const { mountApp } = await createHarness()
    const app = await mountApp('/erste-male')
    expect(app.text()).toContain('Noch kein Zettel an Brunos Wand')
    expect(app.text()).toContain('Hier ist noch Platz')
    expect(app.find('main a[href="/erste-male/neu"]').text()).toBe('Erstes Mal eintragen')
  })

  it('zeigt die Zettel, neueste zuerst, und filtert nach Bereich', async () => {
    const { mountApp, layer, dogs } = await createHarness()
    const dogId = dogs[0]?.id ?? ''
    await layer.firstTimes.create({
      dogId,
      title: 'Gebadet ohne Zittern',
      happenedOn: '2026-11-03',
      category: 'health',
      noteColor: 'blue',
    })
    const newest = await layer.firstTimes.create({ dogId, title: 'Am Nachbarhund vorbei' })
    const app = await mountApp('/erste-male')

    expect(app.text()).toContain('2 Zettel an Brunos Wand')
    const notes = app.findAll('.milestone-wall__link')
    expect(notes.map((note) => note.find('.milestone-note__text').text())).toEqual([
      'Am Nachbarhund vorbei',
      'Gebadet ohne Zittern',
    ])
    expect(notes[0]?.attributes('href')).toBe(`/erste-male/${newest.id}`)
    expect(notes[0]?.text()).toContain('8. Dezember')
    expect(notes[1]?.find('.milestone-note').classes()).toContain('milestone-note--blue')

    await click('Gesundheit')
    expect(app.findAll('.milestone-wall__link')).toHaveLength(1)
    await click('Alltag')
    expect(app.text()).toContain('In diesem Bereich hängt noch kein Zettel.')
    await click('Alle')
    expect(app.findAll('.milestone-wall__link')).toHaveLength(2)
  })
})

describe('ErstesMalPage', () => {
  it('prüft die Eingaben und hängt den Zettel an die Wand', async () => {
    const { mountApp, layer, dogs, router } = await createHarness()
    const dogId = dogs[0]?.id ?? ''
    const app = await mountApp('/erste-male/neu')
    expect(app.find('h1').text()).toBe('Neues erstes Mal')
    expect(app.find('.milestone-note__text').text()).toBe('Dein erstes Mal')

    await fill('Wann', '2027-01-01')
    await click('An die Wand hängen')
    expect(app.text()).toContain('Schreib kurz auf, was zum ersten Mal geklappt hat.')
    expect(app.text()).toContain('Wähle einen Tag bis heute.')

    await fill('Was war zum ersten Mal?', 'Im Bus bis zur Endstation')
    await fill('Wann', '2026-11-21')
    await click('Alltag')
    await click('Zettelfarbe Grün')
    expect(app.find('.milestone-note').classes()).toContain('milestone-note--green')
    expect(app.find('.milestone-note__date').text()).toBe('21. November')
    await click('An die Wand hängen')

    expect(router.currentRoute.value.path).toBe('/erste-male')
    expect(await layer.firstTimes.listForDog(dogId)).toMatchObject([
      {
        title: 'Im Bus bis zur Endstation',
        happenedOn: '2026-11-21',
        category: 'everyday',
        noteColor: 'green',
      },
    ])
    expect(app.text()).toContain('Neuer Zettel an der Wand')
    await click('Rückgängig')
    expect(await layer.firstTimes.listForDog(dogId)).toEqual([])
  })

  it('ändert einen Zettel und nimmt ihn mit Rückweg ab', async () => {
    const { mountApp, layer, dogs, router } = await createHarness()
    const entry = await layer.firstTimes.create({
      dogId: dogs[0]?.id ?? '',
      title: 'Erste Busfahrt',
      category: 'everyday',
    })
    const app = await mountApp(`/erste-male/${entry.id}`)
    expect(app.find('h1').text()).toBe('Erstes Mal bearbeiten')
    await fill('Was war zum ersten Mal?', 'Erste Busfahrt ganz entspannt')
    await click('Speichern')
    expect(await layer.firstTimes.byId(entry.id)).toMatchObject({
      title: 'Erste Busfahrt ganz entspannt',
      category: 'everyday',
    })

    await router.push(`/erste-male/${entry.id}`)
    await settle()
    await click('Zettel abnehmen')
    expect(await layer.firstTimes.byId(entry.id)).toBeUndefined()
    await click('Rückgängig')
    expect(await layer.firstTimes.byId(entry.id)).toBeDefined()
  })

  it('führt bei unbekanntem Zettel zurück und meldet Fehler ruhig', async () => {
    const { mountApp, layer, router } = await createHarness()
    const app = await mountApp('/erste-male/01938f6e-0000-7000-8000-000000000001')
    expect(router.currentRoute.value.path).toBe('/erste-male')

    await router.push('/erste-male/neu')
    await settle()
    await fill('Was war zum ersten Mal?', 'Etwas')
    layer.database.table('firstTimes').hook('creating', () => {
      throw new Error('Speicher voll')
    })
    await click('An die Wand hängen')
    expect(app.find('[role="alert"]').text()).toContain('Deine Daten sind noch da.')
  })
})
