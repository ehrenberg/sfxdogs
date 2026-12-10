import { describe, expect, it } from 'vitest'
import {
  aidSubtitle,
  rankSnacks,
  ratingOf,
  topSnackText,
  useCountText,
} from '@/features/snacks/domain/snackRanking'
import { currentDogKey } from '@/features/hunde/store'
import { click, createHarness, fill, settle } from '../harness'

const dialog = (): ParentNode => document.querySelector('[role="dialog"]') ?? document

describe('snackRanking', () => {
  it('zählt Snacks ohne Rücksicht auf Groß und Klein und nimmt die neueste Schreibweise', () => {
    const ranked = rankSnacks([
      { snack: 'Käsewürfel' },
      { snack: 'Wurst' },
      { snack: ' käsewürfel ' },
      { snack: null },
      { snack: 'Apfel' },
    ])
    expect(ranked).toEqual([
      { name: 'Käsewürfel', count: 2 },
      { name: 'Apfel', count: 1 },
      { name: 'Wurst', count: 1 },
    ])
    expect(rankSnacks([])).toEqual([])
  })

  it('schreibt Zähler und Top Snack aus', () => {
    expect(useCountText(34)).toBe('34 mal genutzt')
    expect(topSnackText([{ name: 'Käse', count: 34 }])).toBe('Käse, 34 mal in 4 Wochen')
    expect(topSnackText([])).toBe('')
  })

  it('beschreibt ein Hilfsmittel und liest die Bewertung sicher', () => {
    expect(aidSubtitle({ rating: null, note: null })).toBe('Noch nicht bewertet')
    expect(aidSubtitle({ rating: 'helps', note: 'Nur im Wald' })).toBe('Hilft · Nur im Wald')
    expect(aidSubtitle({ rating: 'doesNotFit', note: null })).toBe('Passt gerade nicht')
    expect(ratingOf('okay')).toBe('okay')
    expect(ratingOf('quatsch')).toBeNull()
    expect(ratingOf(undefined)).toBeNull()
  })
})

describe('SnacksPage', () => {
  it('lädt ein, solange noch kein Snack eingetragen ist', async () => {
    const { mountApp } = await createHarness()
    const app = await mountApp('/snacks')
    expect(app.find('h1').text()).toBe('Snacks')
    expect(app.text()).toContain('Noch keine Snacks')
    expect(app.find('a[href="/eintrag"]').text()).toBe('Guten Moment eintragen')
  })

  it('zeigt die Rangliste der letzten 4 Wochen für den aktuellen Hund', async () => {
    const { mountApp, layer, dogs, time } = await createHarness({ dogs: ['Bruno', 'Lotte'] })
    const [bruno, lotte] = dogs
    const old = new Date(time.clock().getTime() - 40 * 24 * 60 * 60 * 1000).toISOString()
    await layer.moments.create({
      dogId: bruno?.id ?? '',
      text: 'Alt',
      snack: 'Pansen',
      happenedAt: old,
    })
    await layer.moments.create({ dogId: lotte?.id ?? '', text: 'Lotte', snack: 'Möhre' })
    for (const snack of ['Käse', 'Wurst', 'käse']) {
      await layer.moments.create({ dogId: bruno?.id ?? '', text: 'Gut', snack })
      time.advance(1000)
    }
    await layer.settings.set(currentDogKey, bruno?.id ?? '')
    const app = await mountApp('/snacks')

    expect(app.text()).toContain('käse, 2 mal in 4 Wochen')
    expect(app.findAll('ol li').map((row) => row.text())).toEqual([
      '1käse2 mal genutzt',
      '2Wurst1 mal genutzt',
    ])
    expect(app.text()).not.toContain('Pansen')
    expect(app.text()).not.toContain('Möhre')
  })

  it('legt Hilfsmittel an, bewertet sie und entfernt sie mit Rückweg', async () => {
    const { mountApp, layer, dogs } = await createHarness()
    const app = await mountApp('/snacks')
    await click('Hilfsmittel')
    expect(app.text()).toContain('Noch keine Hilfsmittel')

    await click('Hilfsmittel anlegen')
    await click('Hilfsmittel speichern', dialog())
    expect(document.body.textContent).toContain('Wie heißt das Hilfsmittel?')
    await fill('Was nutzt ihr?', 'Schleppleine 5 m', dialog())
    await click('Hilft', dialog())
    await click('Hilfsmittel speichern', dialog())

    const [aid] = await layer.aids.listForDog(dogs[0]?.id ?? '')
    expect(aid).toMatchObject({ name: 'Schleppleine 5 m', rating: 'helps', note: null })
    expect(app.text()).toContain('Schleppleine 5 m')

    await click('Schleppleine 5 mHilft')
    await click('Geht so', dialog())
    await fill('Notiz', 'Verheddert sich im Wald', dialog())
    await click('Hilfsmittel speichern', dialog())
    expect(await layer.aids.byId(aid?.id ?? '')).toMatchObject({
      rating: 'okay',
      note: 'Verheddert sich im Wald',
    })

    await click('Schleppleine 5 mGeht so · Verheddert sich im Wald')
    await click('Hilfsmittel entfernen', dialog())
    expect(app.text()).toContain('Noch keine Hilfsmittel')
    await click('Rückgängig')
    await settle()
    expect(await layer.aids.listForDog(dogs[0]?.id ?? '')).toHaveLength(1)
  })

  it('meldet Fehler beim Speichern ruhig', async () => {
    const { mountApp, layer } = await createHarness()
    await mountApp('/snacks')
    await click('Hilfsmittel')
    layer.database.table('aids').hook('creating', () => {
      throw new Error('Speicher voll')
    })
    await click('Hilfsmittel anlegen')
    await fill('Was nutzt ihr?', 'Futterdummy', dialog())
    await click('Hilfsmittel speichern', dialog())
    expect(document.querySelector('[role="alert"]')?.textContent).toContain(
      'Deine Daten sind noch da.',
    )
  })
})
