import { describe, expect, it } from 'vitest'
import {
  bucketText,
  compareWeeks,
  daysUntilFirstComparison,
  distanceTrend,
  entryStreak,
  firstEntryAt,
  isoWeek,
  memoryClosing,
  patternWaitingText,
  rangeOf,
  rangeStart,
  rememberWhen,
  resolvedShareText,
  since,
  sinceText,
  sumEncounters,
  taggedDays,
  tagPatterns,
  timeOfDayPattern,
  waitingText,
  weekBuckets,
} from '@/features/fortschritt/domain/progress'
import { click, createHarness, settle } from '../harness'

const now = new Date('2026-12-08T17:40:00.000Z')

function walk(walkedAt: string, managed = 0, avoided = 0, escalated = 0, id = walkedAt) {
  return { id, walkedAt, managed, avoided, escalated }
}

describe('Zeiträume und Kennzahlen', () => {
  it('rechnet den Beginn von Woche und Monat', () => {
    expect(rangeStart('week', now)).toBe('2026-12-02T00:00:00.000Z')
    expect(rangeStart('month', now)).toBe('2026-11-09T00:00:00.000Z')
    expect(rangeStart('all', now)).toBe('')
    expect(rangeOf('month')).toBe('month')
    expect(rangeOf(undefined)).toBe('all')
    const entries = ['2026-12-01T10:00:00.000Z', '2026-12-05T10:00:00.000Z']
    expect(since(entries, (entry) => entry, rangeStart('week', now))).toEqual([entries[1]])
    expect(since(entries, (entry) => entry, '')).toEqual(entries)
  })

  it('summiert Begegnungen und nennt den Anteil', () => {
    const counted = sumEncounters([walk('a', 3, 1, 1), walk('b', 4, 0, 1)])
    expect(counted).toEqual({ managed: 7, avoided: 1, escalated: 2 })
    expect(resolvedShareText(counted)).toBe('80 %')
    expect(resolvedShareText(sumEncounters([]))).toBe('0')
  })

  it('zählt Tage am Stück, auch wenn heute noch nichts steht', () => {
    const days = [
      '2026-12-08T09:00:00.000Z',
      '2026-12-07T09:00:00.000Z',
      '2026-12-06T20:00:00.000Z',
    ]
    expect(entryStreak(days, now)).toBe(3)
    expect(entryStreak(days.slice(1), now)).toBe(2)
    expect(entryStreak([...days, '2026-12-04T09:00:00.000Z'], now)).toBe(3)
    expect(entryStreak(['2026-12-01T09:00:00.000Z'], now)).toBe(0)
    expect(entryStreak([], now)).toBe(0)
  })

  it('sagt, seit wann es Einträge gibt', () => {
    expect(firstEntryAt(['2026-12-02T09:00:00.000Z', '2026-11-01T09:00:00.000Z'])).toBe(
      '2026-11-01T09:00:00.000Z',
    )
    expect(firstEntryAt([])).toBe('')
    expect(sinceText('', now)).toBe('ganz am Anfang')
    expect(sinceText('2026-12-08T06:00:00.000Z', now)).toBe('seit heute')
    expect(sinceText('2026-12-07T23:00:00.000Z', now)).toBe('seit 1 Tag')
    expect(sinceText('2026-11-30T10:00:00.000Z', now)).toBe('seit 8 Tagen')
    expect(sinceText('2026-10-13T10:00:00.000Z', now)).toBe('seit 8 Wochen')
  })

  it('zählt die Tage bis zum ersten Vergleich', () => {
    expect(daysUntilFirstComparison('', now)).toBe(7)
    expect(daysUntilFirstComparison('2026-12-04T10:00:00.000Z', now)).toBe(3)
    expect(daysUntilFirstComparison('2026-11-01T10:00:00.000Z', now)).toBe(0)
    expect(waitingText(1)).toBe('Noch 1 Tag bis zum ersten Vergleich')
    expect(waitingText(4)).toBe('Noch 4 Tage bis zum ersten Vergleich')
  })
})

describe('Wochen', () => {
  it('kennt die Kalenderwoche nach ISO', () => {
    expect(isoWeek(now)).toBe(50)
    expect(isoWeek(new Date(2027, 0, 1))).toBe(53)
    expect(isoWeek(new Date(2024, 11, 30))).toBe(1)
    expect(isoWeek(new Date(2026, 0, 4))).toBe(1)
  })

  it('verteilt gute Momente auf acht Wochen', () => {
    const buckets = weekBuckets(
      ['2026-12-07T08:00:00.000Z', '2026-12-08T08:00:00.000Z', '2026-11-18T08:00:00.000Z'],
      now,
    )
    expect(buckets).toHaveLength(8)
    expect(buckets[0]).toEqual({ label: 'KW 43', count: 0, current: false })
    expect(buckets[4]).toEqual({ label: 'KW 47', count: 1, current: false })
    expect(buckets[7]).toEqual({ label: 'KW 50', count: 2, current: true })
    expect(bucketText({ label: 'KW 47', count: 1, current: false })).toBe('KW 47: 1 guter Moment')
    expect(bucketText({ label: 'KW 50', count: 2, current: true })).toBe('KW 50: 2 gute Momente')
  })

  it('vergleicht die erste gezählte Woche mit der letzten', () => {
    const early = walk('2026-11-17T10:00:00.000Z', 1, 0, 3)
    const current = walk('2026-12-08T10:00:00.000Z', 3, 1, 1)
    const comparison = compareWeeks([early, current, walk('2026-12-07T10:00:00.000Z')], now)
    expect(comparison?.text).toBe(
      'Vor 3 Wochen 1 von 4 Begegnungen gut gelöst. Diese Woche 4 von 5.',
    )
    expect(comparison?.earlier.label).toBe('KW 47')
    expect(comparison?.latest).toEqual({
      label: 'KW 50',
      counted: { managed: 3, avoided: 1, escalated: 1 },
    })
    expect(compareWeeks([early, walk('2026-12-02T10:00:00.000Z', 2)], now)?.text).toBe(
      'Vor 3 Wochen 1 von 4 Begegnungen gut gelöst. Zuletzt 2 von 2.',
    )
    expect(compareWeeks([walk('2026-12-01T10:00:00.000Z', 1), current], now)).toBeUndefined()
    expect(compareWeeks([walk('2026-11-17T10:00:00.000Z')], now)).toBeUndefined()
  })
})

describe('Damals und heute', () => {
  it('vergleicht den Abstand vom Anfang mit zuletzt', () => {
    const moments = [
      { happenedAt: '2026-10-20T10:00:00.000Z', distanceMeters: 40 },
      { happenedAt: '2026-12-07T10:00:00.000Z', distanceMeters: 12 },
      { happenedAt: '2026-12-07T11:00:00.000Z', distanceMeters: null },
    ]
    expect(distanceTrend(moments, now)).toEqual({ early: 40, recent: 12 })
    expect(distanceTrend(moments.slice(0, 1), now)).toBeUndefined()
    expect(distanceTrend(moments.slice(1), now)).toBeUndefined()
  })

  it('holt die älteste Notiz hervor, wenn sie drei Wochen alt ist', () => {
    const walks = [
      walk('2026-11-03T10:00:00.000Z', 0, 0, 1, 'alt'),
      walk('2026-12-06T10:00:00.000Z', 0, 0, 1, 'neu'),
    ]
    const notes = [
      { walkId: 'neu', text: 'Gestern erst' },
      { walkId: 'alt', text: ' Bruno springt in die Leine. ' },
      { walkId: 'weg', text: 'Ohne Gassi' },
    ]
    const memory = rememberWhen(notes, walks, now)
    expect(memory).toEqual({ text: 'Bruno springt in die Leine.', day: '2026-11-03', weeksAgo: 5 })
    expect(rememberWhen(notes.slice(0, 1), walks, now)).toBeUndefined()
    const found = memory ?? { text: '', day: '', weeksAgo: 0 }
    expect(memoryClosing(found, { early: 40, recent: 12 })).toBe(
      'Vor 5 Wochen wäre das undenkbar gewesen.',
    )
    expect(memoryClosing(found, undefined)).toBe('Ihr seid seitdem jeden Tag weitergegangen.')
    expect(memoryClosing(found, { early: 10, recent: 12 })).toBe(
      'Ihr seid seitdem jeden Tag weitergegangen.',
    )
  })
})

describe('Muster', () => {
  const windy = { id: 'wind', name: 'windig' }
  const rain = { id: 'rain', name: 'Regen' }
  const walks = [
    walk('2026-11-16T18:00:00.000Z', 0, 0, 1),
    walk('2026-11-17T18:00:00.000Z', 0, 0, 1),
    walk('2026-11-18T18:00:00.000Z', 0, 0, 2),
    walk('2026-11-19T18:00:00.000Z', 1, 0, 0),
    walk('2026-11-30T08:00:00.000Z', 1, 0, 1),
    walk('2026-12-01T08:00:00.000Z', 1, 0, 0),
    walk('2026-12-02T08:00:00.000Z', 1, 0, 0),
    walk('2026-12-03T08:00:00.000Z', 1, 0, 0),
  ]
  const walkTags = [
    ...walks.slice(0, 4).map((entry) => ({ walkId: entry.id, tagId: 'wind' })),
    ...walks.slice(4).map((entry) => ({ walkId: entry.id, tagId: 'rain' })),
  ]

  it('zählt Tage mit Tags', () => {
    expect(taggedDays(walks, walkTags)).toBe(8)
    expect(taggedDays(walks, [])).toBe(0)
    expect(patternWaitingText(6)).toBe(
      'Mit Tags an zehn Tagen erkennt die App erste Zusammenhänge. Bis jetzt: 6 Tage.',
    )
    expect(patternWaitingText(1)).toContain('Bis jetzt: 1 Tag.')
  })

  it('nennt Zusammenhänge als Verhältnis und ohne Urteil', () => {
    const patterns = tagPatterns(walks, walkTags, [windy, rain, { id: 'leer', name: 'dunkel' }])
    expect(patterns).toEqual([
      {
        id: 'wind',
        text: 'Bei „windig“ gab es öfter einen Ausraster.',
        detail: 'Mit Ausraster: 3 von 4 Gassis mit „windig“, sonst 1 von 4.',
      },
      {
        id: 'rain',
        text: 'Bei „Regen“ blieb es öfter ruhig.',
        detail: 'Mit Ausraster: 1 von 4 Gassis mit „Regen“, sonst 3 von 4.',
      },
    ])
    expect(tagPatterns(walks, walkTags.slice(0, 2), [windy])).toEqual([])
    const even = walks.map((entry) => ({ ...entry, escalated: 1 }))
    expect(tagPatterns(even, walkTags, [windy])).toEqual([])
  })

  it('vergleicht morgens und abends', () => {
    expect(timeOfDayPattern(walks)).toEqual({
      id: 'time-of-day',
      text: 'Morgens klappt es öfter als abends.',
      detail: 'Mit Ausraster: morgens 1 von 4 Gassis, abends 3 von 4.',
    })
    const swapped = walks.map((entry) => ({
      ...entry,
      walkedAt: entry.walkedAt.includes('T18')
        ? entry.walkedAt.replace('T18', 'T08')
        : entry.walkedAt.replace('T08', 'T18'),
    }))
    expect(timeOfDayPattern(swapped)?.text).toBe('Abends klappt es öfter als morgens.')
    expect(timeOfDayPattern(walks.slice(0, 5))).toBeUndefined()
    expect(timeOfDayPattern(walks.map((entry) => ({ ...entry, escalated: 0 })))).toBeUndefined()
  })
})

describe('FortschrittPage', () => {
  it('lädt am Anfang ein, statt Leere zu zeigen', async () => {
    const { mountApp } = await createHarness()
    const app = await mountApp('/fortschritt')
    expect(app.find('h1').text()).toBe('Fortschritt')
    expect(app.text()).toContain('Bruno, ganz am Anfang')
    expect(app.findAll('.fortschritt__value').map((value) => value.text())).toEqual([
      '0',
      '0',
      '0',
      '0',
    ])
    expect(app.text()).toContain('Begegnungen gezählt')
    expect(app.text()).toContain('Noch 7 Tage bis zum ersten Vergleich')
    expect(app.text()).toContain('Noch zu wenig für ein Muster')
    expect(app.text()).toContain('Bis jetzt: 0 Tage.')
    expect(app.findAll('.fortschritt__bar')).toHaveLength(8)
    expect(app.text()).not.toContain('Weißt du noch?')
    expect(app.text()).not.toContain('Gefestigt')
  })

  it('zeigt Kennzahlen, Wochen, Vergleich, Erinnerung und Muster', async () => {
    const { mountApp, layer, dogs } = await createHarness()
    const dogId = dogs[0]?.id ?? ''
    const tags = await layer.tags.listOrdered()
    const windy = tags.find((tag) => tag.name === 'windig')?.id ?? ''
    const rain = tags.find((tag) => tag.name === 'Regen')?.id ?? ''
    await layer.moments.create({
      dogId,
      text: 'Weit weg',
      happenedAt: '2026-10-20T10:00:00.000Z',
      distanceMeters: 40,
    })
    await layer.moments.create({
      dogId,
      text: 'Ganz nah',
      happenedAt: '2026-12-07T10:00:00.000Z',
      distanceMeters: 12,
    })
    const windyDays = ['16', '17', '18', '19', '20']
    for (const day of windyDays) {
      const created = await layer.walks.create({
        dogId,
        walkedAt: `2026-11-${day}T18:00:00.000Z`,
        managed: day === '20' ? 1 : 0,
        escalated: day === '20' ? 0 : 1,
      })
      await layer.walkTags.setForWalk(created.id, [windy])
      if (day === '16') {
        await layer.notes.setForWalk(created.id, 'Hund auf der anderen Straßenseite.')
      }
    }
    for (const day of ['11-30', '12-01', '12-02', '12-03', '12-04']) {
      const created = await layer.walks.create({
        dogId,
        walkedAt: `2026-${day}T08:00:00.000Z`,
        managed: 1,
        escalated: day === '11-30' ? 1 : 0,
      })
      await layer.walkTags.setForWalk(created.id, [rain])
    }
    await layer.topics.create({ dogId, title: 'Wartezimmer', status: 'settled' })
    await layer.topics.create({ dogId, title: 'Jogger' })

    const app = await mountApp('/fortschritt')
    expect(app.text()).toContain('Bruno, seit 7 Wochen')
    expect(app.findAll('.fortschritt__value').map((value) => value.text())).toEqual([
      '2',
      '1',
      '1',
      '55 %',
    ])
    expect(app.text()).toContain('Begegnungen gut gelöst')
    expect(app.text()).toContain('KW 50: 1 guter Moment')
    expect(app.text()).toContain('Vor 3 Wochen 1 von 5 Begegnungen gut gelöst. Zuletzt 5 von 6.')
    expect(app.findAll('.fortschritt__week')).toHaveLength(2)
    expect(app.findAll('.fortschritt__week')[0]?.findAll('.fortschritt__segment')).toHaveLength(2)
    expect(app.text()).toContain('Weißt du noch? 16. November')
    expect(app.find('blockquote').text()).toBe('„Hund auf der anderen Straßenseite.“')
    expect(app.find('.fortschritt__trend').text()).toContain('40 m')
    expect(app.find('.fortschritt__trend').text()).toContain('12 m')
    expect(app.text()).toContain('Vor 3 Wochen wäre das undenkbar gewesen.')
    expect(app.text()).toContain('Bei „windig“ gab es öfter einen Ausraster.')
    expect(app.text()).toContain('Mit Ausraster: 4 von 5 Gassis mit „windig“, sonst 1 von 5.')
    expect(app.text()).toContain('Morgens klappt es öfter als abends.')
    expect(app.text()).toContain('Kein Urteil, nur ein Hinweis.')
    expect(app.find('.fortschritt__settled').text()).toBe('Wartezimmer')

    await click('Woche')
    expect(app.findAll('.fortschritt__value').map((value) => value.text())).toEqual([
      '1',
      '1',
      '1',
      '100 %',
    ])
  })

  it('sagt ehrlich, wenn sich kein Muster zeigt oder der Vergleich noch wächst', async () => {
    const { mountApp, layer, dogs } = await createHarness()
    const dogId = dogs[0]?.id ?? ''
    const tag = (await layer.tags.listOrdered())[0]?.id ?? ''
    for (let day = 20; day < 30; day += 1) {
      const created = await layer.walks.create({
        dogId,
        walkedAt: `2026-11-${String(day)}T13:00:00.000Z`,
      })
      await layer.walkTags.setForWalk(created.id, [tag])
    }
    const app = await mountApp('/fortschritt')
    expect(app.text()).toContain(
      'Bis jetzt zeigt sich kein klares Muster. Auch das ist eine Antwort.',
    )
    expect(app.text()).toContain('Der Vergleich wächst noch')
  })

  it('wechselt mit dem Hund und meldet Fehler ruhig', async () => {
    const { mountApp, layer, dogs } = await createHarness({ dogs: ['Bruno', 'Lotte'] })
    await layer.moments.create({ dogId: dogs[1]?.id ?? '', text: 'Lotte war mutig' })
    const app = await mountApp('/fortschritt')
    expect(app.find('.fortschritt__value').text()).toBe('0')
    await click('Hund wechseln, aktuell Bruno')
    document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')[1]?.click()
    await settle()
    expect(app.text()).toContain('Lotte, seit heute')
    expect(app.find('.fortschritt__value').text()).toBe('1')

    layer.walks.listForDog = () => Promise.reject(new Error('Speicher gesperrt'))
    await click('Hund wechseln, aktuell Lotte')
    document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')[0]?.click()
    await settle()
    expect(app.find('[role="alert"]').text()).toContain('Deine Daten sind noch da.')
  })
})
