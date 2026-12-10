import { beforeEach, describe, expect, it } from 'vitest'
import { maxActiveTasksPerDog, RuleViolationError } from '@/data'
import type { DataLayer, Dog } from '@/data'
import { createTestClock, nextValue, openTestLayer } from './helpers'
import type { TestClock } from './helpers'

let time: TestClock
let layer: DataLayer
let bruno: Dog

beforeEach(async () => {
  time = createTestClock('2026-12-10T08:00:00.000Z')
  layer = await openTestLayer({ clock: time.clock })
  bruno = await layer.dogs.create({ name: 'Bruno' })
})

describe('DogRepository', () => {
  it('vergibt Farben der Reihe nach und fängt dann von vorn an', async () => {
    const colors = [bruno.color]
    for (const name of ['Mila', 'Otto', 'Frieda', 'Paul']) {
      time.advance(1000)
      colors.push((await layer.dogs.create({ name })).color)
    }
    expect(colors).toEqual(['spark', 'dusk', 'leash', 'calm', 'spark'])
    expect((await layer.dogs.create({ name: 'Ida', color: 'calm' })).color).toBe('calm')
  })

  it('archiviert Hunde, ohne sie zu löschen', async () => {
    time.advance(1000)
    const mila = await layer.dogs.create({ name: 'Mila' })
    await layer.dogs.archive(bruno.id)

    expect((await layer.dogs.listActive()).map((dog) => dog.name)).toEqual(['Mila'])
    expect(await layer.dogs.list()).toHaveLength(2)
    await layer.dogs.unarchive(bruno.id)
    expect((await nextValue(layer.dogs.watchActive())).map((dog) => dog.id)).toEqual([
      bruno.id,
      mila.id,
    ])
  })
})

describe('WalkRepository', () => {
  it('startet mit leeren Zählern und listet je Hund, neueste zuerst', async () => {
    const mila = await layer.dogs.create({ name: 'Mila' })
    const first = await layer.walks.create({ dogId: bruno.id })
    time.advance(3_600_000)
    const second = await layer.walks.create({ dogId: bruno.id, managed: 4, avoided: 1 })
    await layer.walks.create({ dogId: mila.id })

    expect(first).toMatchObject({ managed: 0, avoided: 0, escalated: 0 })
    expect(first.walkedAt).toBe('2026-12-10T08:00:00.000Z')
    expect((await layer.walks.listForDog(bruno.id)).map((walk) => walk.id)).toEqual([
      second.id,
      first.id,
    ])
  })

  it('grenzt auf einen Zeitraum ein, Anfang eingeschlossen, Ende nicht', async () => {
    const days = ['2026-12-01', '2026-12-05', '2026-12-09']
    for (const day of days) {
      await layer.walks.create({ dogId: bruno.id, walkedAt: `${day}T10:00:00.000Z` })
    }
    const range = { from: '2026-12-05T10:00:00.000Z', to: '2026-12-09T10:00:00.000Z' }
    const inRange = await nextValue(layer.walks.watchForDog(bruno.id, range))

    expect(inRange.map((walk) => walk.walkedAt)).toEqual(['2026-12-05T10:00:00.000Z'])
  })

  it('lehnt Zähler außerhalb der Grenzen ab', async () => {
    await expect(layer.walks.create({ dogId: bruno.id, managed: -1 })).rejects.toMatchObject({
      code: 'validation',
    })
  })
})

describe('MomentRepository', () => {
  it('listet je Hund und je Thema', async () => {
    const topic = await layer.topics.create({ dogId: bruno.id, title: 'Jogger' })
    const first = await layer.moments.create({ dogId: bruno.id, text: 'Ruhig geblieben' })
    time.advance(1000)
    const second = await layer.moments.create({
      dogId: bruno.id,
      text: 'Umgedreht',
      topicId: topic.id,
      distanceMeters: 12,
      snack: 'Käse',
    })
    time.advance(1000)
    const third = await layer.moments.create({ dogId: bruno.id, text: 'Blick', topicId: topic.id })

    expect(first).toMatchObject({ topicId: null, distanceMeters: null, snack: null })
    expect((await layer.moments.listForDog(bruno.id)).map((moment) => moment.id)).toEqual([
      third.id,
      second.id,
      first.id,
    ])
    expect((await layer.moments.listForTopic(topic.id)).map((moment) => moment.id)).toEqual([
      third.id,
      second.id,
    ])
    expect(await nextValue(layer.moments.watchForDog(bruno.id))).toHaveLength(3)
  })
})

describe('FirstTimeRepository', () => {
  it('nimmt heute als Datum und sortiert nach Datum', async () => {
    const today = await layer.firstTimes.create({ dogId: bruno.id, title: 'Am Nachbarhund vorbei' })
    const earlier = await layer.firstTimes.create({
      dogId: bruno.id,
      title: 'Erste Busfahrt',
      happenedOn: '2026-11-02',
      category: 'everyday',
      noteColor: 'blue',
    })

    expect(today).toMatchObject({
      happenedOn: '2026-12-10',
      category: 'training',
      noteColor: 'yellow',
      note: null,
      momentId: null,
    })
    expect(
      (await nextValue(layer.firstTimes.watchForDog(bruno.id))).map((item) => item.id),
    ).toEqual([today.id, earlier.id])
  })
})

describe('TopicRepository und MethodRepository', () => {
  it('führt Themen und merkt sich den Wechsel des Status', async () => {
    const topic = await layer.topics.create({ dogId: bruno.id, title: 'Hundebegegnungen' })
    time.advance(5000)
    const moved = await layer.topics.setStatus(topic.id, 'inProgress')

    expect(topic).toMatchObject({ status: 'open', place: null })
    expect(moved.status).toBe('inProgress')
    expect(moved.statusChangedAt).toBe('2026-12-10T08:00:05.000Z')
    expect(await nextValue(layer.topics.watchForDog(bruno.id))).toHaveLength(1)
  })

  it('listet Methoden je Thema in der Reihenfolge des Anlegens', async () => {
    const topic = await layer.topics.create({ dogId: bruno.id, title: 'Hundebegegnungen' })
    const other = await layer.topics.create({ dogId: bruno.id, title: 'Alleine bleiben' })
    const first = await layer.methods.create({ topicId: topic.id, title: 'Zeigen und Benennen' })
    time.advance(1000)
    const second = await layer.methods.create({
      topicId: topic.id,
      title: 'Bogen laufen',
      url: 'https://example.org/bogen',
      source: 'Video',
      status: 'running',
    })
    await layer.methods.create({ topicId: other.id, title: 'Kauartikel' })

    expect(first).toMatchObject({ status: 'wantToTry', url: null, source: null })
    expect(await nextValue(layer.methods.watchForTopics([topic.id, other.id]))).toHaveLength(3)
    expect((await layer.methods.listForTopic(topic.id)).map((method) => method.id)).toEqual([
      first.id,
      second.id,
    ])
    expect(await layer.methods.listForTopics([topic.id, other.id])).toHaveLength(3)
    expect(await nextValue(layer.methods.watchForTopic(other.id))).toHaveLength(1)
    await expect(
      layer.methods.create({ topicId: topic.id, title: 'Link', url: 'javascript:alert(1)' }),
    ).rejects.toMatchObject({ code: 'validation' })
  })
})

describe('TaskRepository', () => {
  it('zählt die Position hoch', async () => {
    const first = await layer.tasks.create({ dogId: bruno.id, title: 'Blickkontakt' })
    const second = await layer.tasks.create({ dogId: bruno.id, title: 'Bogen laufen' })

    expect([first.position, second.position]).toEqual([0, 1])
    expect(first.active).toBe(true)
    expect((await nextValue(layer.tasks.watchForDog(bruno.id))).map((task) => task.title)).toEqual([
      'Blickkontakt',
      'Bogen laufen',
    ])
  })

  it('erlaubt höchstens drei aktive Aufgaben pro Hund', async () => {
    for (const title of ['Eins', 'Zwei', 'Drei']) {
      await layer.tasks.create({ dogId: bruno.id, title })
    }
    expect(await layer.tasks.canActivateAnother(bruno.id)).toBe(false)

    const failure = await layer.tasks
      .create({ dogId: bruno.id, title: 'Vier' })
      .catch((error: unknown) => error)
    expect(failure).toBeInstanceOf(RuleViolationError)
    expect(failure).toMatchObject({
      rule: 'max_active_tasks',
      message: 'Es sind schon drei Aufgaben aktiv. Pausiere erst eine davon.',
    })
    expect(await layer.tasks.listForDog(bruno.id)).toHaveLength(maxActiveTasksPerDog)
  })

  it('zählt pausierte, gelöschte und fremde Aufgaben nicht mit', async () => {
    const mila = await layer.dogs.create({ name: 'Mila' })
    const [first, second] = [
      await layer.tasks.create({ dogId: bruno.id, title: 'Eins' }),
      await layer.tasks.create({ dogId: bruno.id, title: 'Zwei' }),
    ]
    await layer.tasks.create({ dogId: bruno.id, title: 'Drei' })
    const paused = await layer.tasks.create({ dogId: bruno.id, title: 'Vier', active: false })
    await layer.tasks.create({ dogId: mila.id, title: 'Milas Aufgabe' })

    await expect(layer.tasks.update(paused.id, { active: true })).rejects.toBeInstanceOf(
      RuleViolationError,
    )
    await layer.tasks.update(first.id, { active: false })
    expect((await layer.tasks.update(paused.id, { active: true })).active).toBe(true)

    await layer.tasks.softDelete(second.id)
    expect(await layer.tasks.canActivateAnother(bruno.id)).toBe(true)
    expect((await layer.tasks.update(first.id, { active: true })).active).toBe(true)
    await expect(layer.tasks.restore(second.id)).rejects.toBeInstanceOf(RuleViolationError)
    expect((await layer.tasks.update(first.id, { title: 'Eins neu' })).title).toBe('Eins neu')
  })
})

describe('TaskCheckRepository', () => {
  it('setzt, ändert und entfernt den Haken einer Aufgabe', async () => {
    const walk = await layer.walks.create({ dogId: bruno.id })
    const task = await layer.tasks.create({ dogId: bruno.id, title: 'Blickkontakt' })

    const check = await layer.taskChecks.setForWalk(walk.id, task.id, true)
    expect(await layer.taskChecks.setForWalk(walk.id, task.id, true)).toEqual(check)
    time.advance(1000)
    const changed = await layer.taskChecks.setForWalk(walk.id, task.id, false)

    expect(changed.id).toBe(check.id)
    expect(changed.done).toBe(false)
    expect(await layer.taskChecks.listForWalks([walk.id])).toHaveLength(1)
    expect(await layer.taskChecks.listForTask(task.id)).toHaveLength(1)

    await layer.taskChecks.clearForWalk(walk.id, task.id)
    expect(await layer.taskChecks.listForWalk(walk.id)).toEqual([])
  })
})

describe('TagRepository und WalkTagRepository', () => {
  it('führt eigene Tags neben den mitgelieferten', async () => {
    const own = await layer.tags.create({ name: 'Baustelle', group: 'environment' })
    const tags = await nextValue(layer.tags.watchOrdered())

    expect(own.builtIn).toBe(false)
    expect(tags).toHaveLength(14)
    expect(tags.at(-1)?.id).toBe(own.id)
  })

  it('gleicht die Tags eines Gassi mit der Auswahl ab', async () => {
    const walk = await layer.walks.create({ dogId: bruno.id })
    const [windy, rain, dark] = await layer.tags.listOrdered()
    if (!windy || !rain || !dark) {
      throw new Error('Die Seeds fehlen')
    }

    const first = await layer.walkTags.setForWalk(walk.id, [windy.id, rain.id, rain.id])
    expect(first.map((entry) => entry.tagId).sort()).toEqual([windy.id, rain.id].sort())

    const second = await layer.walkTags.setForWalk(walk.id, [rain.id, dark.id])
    expect(second.map((entry) => entry.tagId).sort()).toEqual([rain.id, dark.id].sort())
    expect(second.find((entry) => entry.tagId === rain.id)?.id).toBe(
      first.find((entry) => entry.tagId === rain.id)?.id,
    )
    expect(await layer.walkTags.listForWalks([walk.id])).toHaveLength(2)
    expect(await layer.database.table('walkTags').count()).toBe(3)
  })
})

describe('NoteRepository', () => {
  it('hält genau eine Notiz je Gassi', async () => {
    const walk = await layer.walks.create({ dogId: bruno.id })

    expect(await layer.notes.setForWalk(walk.id, '   ')).toBeUndefined()
    const note = await layer.notes.setForWalk(walk.id, ' Schäferhund kam um die Ecke. ')
    expect(note?.text).toBe('Schäferhund kam um die Ecke.')
    expect(await layer.notes.setForWalk(walk.id, 'Schäferhund kam um die Ecke.')).toEqual(note)

    const changed = await layer.notes.setForWalk(walk.id, 'Nur 5 m Abstand.')
    expect(changed?.id).toBe(note?.id)
    expect(await layer.notes.listForWalks([walk.id])).toHaveLength(1)

    expect(await layer.notes.setForWalk(walk.id, '')).toBeUndefined()
    expect(await layer.notes.forWalk(walk.id)).toBeUndefined()
  })
})

describe('AffirmationRepository und InboxItemRepository', () => {
  it('führt eigene Sätze hinter den mitgelieferten', async () => {
    const own = await layer.affirmations.create({ text: 'Wir schaffen das in unserem Tempo.' })
    const all = await layer.affirmations.listOrdered()

    expect(all).toHaveLength(13)
    expect(all.at(-1)).toEqual(own)
    expect(own.builtIn).toBe(false)
  })

  it('listet den Eingang, neueste zuerst', async () => {
    const first = await layer.inboxItems.create({ url: 'https://example.org/eins' })
    time.advance(1000)
    const second = await layer.inboxItems.create({
      url: 'https://example.org/zwei',
      title: 'Zwei',
    })

    expect(first.title).toBeNull()
    expect((await nextValue(layer.inboxItems.watchNewestFirst())).map((item) => item.id)).toEqual([
      second.id,
      first.id,
    ])
  })
})

describe('SettingRepository', () => {
  it('liest, schreibt und überschreibt Werte', async () => {
    expect(await layer.settings.get('dogs.current')).toBeNull()
    const saved = await layer.settings.set('dogs.current', bruno.id)
    expect(await layer.settings.set('dogs.current', bruno.id)).toEqual(saved)
    expect(saved.dirty).toBe(true)

    const changed = await layer.settings.set('dogs.current', null)
    expect(changed.id).toBe(saved.id)
    expect(await nextValue(layer.settings.watch('dogs.current'))).toBeNull()
  })

  it('hält Werte mit dem Präfix device nur lokal', async () => {
    const local = await layer.settings.set('device.onboardingDone', true)
    expect(local.dirty).toBe(false)
  })

  it('schützt die Kennung des Geräts', async () => {
    expect(await layer.settings.get('device.id')).toBe(layer.deviceId)
    await expect(layer.settings.set('device.id', 'anders')).rejects.toMatchObject({
      rule: 'device_id_is_fixed',
    })
  })
})

describe('Hilfsmittel', () => {
  it('legt an, ändert, sortiert nach Namen und löscht weich', async () => {
    const layer = await openTestLayer()
    const dog = await layer.dogs.create({ name: 'Bruno' })
    const other = await layer.dogs.create({ name: 'Lotte' })
    const line = await layer.aids.create({ dogId: dog.id, name: 'Schleppleine 5 m' })
    const dummy = await layer.aids.create({ dogId: dog.id, name: 'Futterdummy', rating: 'helps' })
    await layer.aids.create({ dogId: other.id, name: 'Maulkorb' })

    expect(line).toMatchObject({ rating: null, note: null, dirty: true, deletedAt: null })
    expect((await layer.aids.listForDog(dog.id)).map((aid) => aid.name)).toEqual([
      'Futterdummy',
      'Schleppleine 5 m',
    ])

    await layer.aids.update(line.id, { rating: 'doesNotFit', note: 'Verheddert sich' })
    expect(await layer.aids.byId(line.id)).toMatchObject({
      rating: 'doesNotFit',
      note: 'Verheddert sich',
    })

    await layer.aids.softDelete(dummy.id)
    expect((await nextValue(layer.aids.watchForDog(dog.id))).map((aid) => aid.id)).toEqual([
      line.id,
    ])
    expect((await layer.aids.byId(dummy.id))?.deletedAt).not.toBeNull()
  })
})

describe('Gesundheit', () => {
  it('legt Einträge an und listet sie je Hund, das Neueste zuerst', async () => {
    const layer = await openTestLayer()
    const dog = await layer.dogs.create({ name: 'Lotte' })
    const other = await layer.dogs.create({ name: 'Bruno' })
    const weight = await layer.healthEntries.create({
      dogId: dog.id,
      kind: 'weight',
      happenedOn: '2026-08-03',
      weightGrams: 21400,
    })
    const vet = await layer.healthEntries.create({
      dogId: dog.id,
      kind: 'vet',
      happenedOn: '2026-12-17',
      time: '10:30',
      title: 'Impfung und Pfote ansehen',
    })
    await layer.healthEntries.create({ dogId: other.id, kind: 'pain', happenedOn: '2026-12-02' })

    expect(weight).toMatchObject({ title: null, note: null, time: null, until: null })
    expect((await layer.healthEntries.listForDog(dog.id)).map((entry) => entry.id)).toEqual([
      vet.id,
      weight.id,
    ])

    await layer.healthEntries.update(vet.id, { time: '11:00' })
    await layer.healthEntries.softDelete(weight.id)
    expect(await nextValue(layer.healthEntries.watchForDog(dog.id))).toMatchObject([
      { id: vet.id, time: '11:00' },
    ])
  })

  it('lehnt eine Uhrzeit ab, die es nicht gibt', async () => {
    const layer = await openTestLayer()
    const dog = await layer.dogs.create({ name: 'Lotte' })
    await expect(
      layer.healthEntries.create({
        dogId: dog.id,
        kind: 'vet',
        happenedOn: '2026-12-17',
        time: '25:00',
      }),
    ).rejects.toThrow()
  })
})
