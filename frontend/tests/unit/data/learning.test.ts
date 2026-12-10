import { describe, expect, it } from 'vitest'
import {
  learningEnabledKey,
  learningForgetKey,
  learningIdKey,
  learningSentKey,
  OfflineError,
} from '@/data'
import { UnexpectedResponseError } from '@/data/sync/api'
import { isLearningDue, readAdminLearning, readSuggestions } from '@/data/learning/learningService'
import { createTestClock, nextValue, openTestLayer } from './helpers'
import { createFakeServer } from './sync/fakeServer'

async function filledLayer() {
  const server = createFakeServer()
  const time = createTestClock('2026-12-08T17:40:00.000Z')
  const layer = await openTestLayer({
    clock: time.clock,
    fetcher: server.device(),
    appVersion: '0.1.0',
  })
  const bruno = await layer.dogs.create({ name: 'Bruno' })
  await layer.dogs.create({ name: 'Lotte' })
  const topic = await layer.topics.create({ dogId: bruno.id, title: 'Bahn fahren' })
  await layer.topics.create({ dogId: bruno.id, title: ' bahn   fahren ' })
  await layer.methods.create({ topicId: topic.id, title: 'Im Bogen vorbeigehen' })
  await layer.aids.create({ dogId: bruno.id, name: 'Schnüffelteppich' })
  await layer.tags.create({ name: 'Baustelle', group: 'environment', builtIn: false })
  await layer.tags.create({ name: 'Bauchweh', group: 'dog', builtIn: false })
  await layer.tags.create({ name: 'Müde', group: 'self', builtIn: false })
  const walk = await layer.walks.create({ dogId: bruno.id, managed: 1, avoided: 0, escalated: 0 })
  await layer.notes.setForWalk(walk.id, 'Geheime Notiz')
  await layer.moments.create({ dogId: bruno.id, text: 'Freitext mit Ort', snack: 'Käse' })
  await layer.firstTimes.create({ dogId: bruno.id, title: 'Am Nachbarhund vorbei' })
  await layer.healthEntries.create({
    dogId: bruno.id,
    kind: 'medication',
    title: 'Schmerzmittel',
    happenedOn: '2026-12-01',
  })
  const gone = await layer.topics.create({ dogId: bruno.id, title: 'Gelöscht' })
  await layer.topics.softDelete(gone.id)
  return { server, time, layer }
}

describe('Lernen aus Eingaben', () => {
  it('zeigt als Vorschau nur Begriffe und Zähler', async () => {
    const { layer } = await filledLayer()
    expect(await layer.learning.preview()).toEqual({
      appVersion: '0.1.0',
      terms: [
        { kind: 'tag', text: 'Baustelle' },
        { kind: 'topic', text: 'Bahn fahren' },
        { kind: 'aid', text: 'Schnüffelteppich' },
        { kind: 'method', text: 'Im Bogen vorbeigehen' },
      ],
      entries: 2,
      walks: 1,
      dogs: 2,
    })
  })

  it('sendet nichts, solange es aus ist', async () => {
    const { layer, server } = await filledLayer()
    expect(await layer.learning.sendIfDue()).toBe('off')
    expect(server.requests).toEqual([])
  })

  it('sendet nach dem Einschalten genau die Vorschau, höchstens einmal pro Woche', async () => {
    const { layer, server, time } = await filledLayer()
    await layer.learning.enable()
    expect(await layer.learning.sendIfDue()).toBe('sent')

    const contributorId = await layer.settings.get(learningIdKey)
    expect(contributorId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4/)
    expect(contributorId).not.toBe(layer.deviceId)
    expect(server.learningPackages.get(String(contributorId))).toEqual({
      contributorId,
      ...(await layer.learning.preview()),
    })
    const sent = server.requests.map((request) => request.body).join('\n')
    for (const secret of [
      'Bruno',
      'Lotte',
      'Geheime',
      'Freitext',
      'Käse',
      'Schmerzmittel',
      'Bauchweh',
      'Müde',
      'Nachbarhund',
      'Gelöscht',
      layer.deviceId,
    ]) {
      expect(sent).not.toContain(secret)
    }

    expect(await layer.learning.sendIfDue()).toBe('notDue')
    time.advance(6 * 24 * 60 * 60 * 1000)
    expect(await layer.learning.sendIfDue()).toBe('notDue')
    time.advance(24 * 60 * 60 * 1000)
    expect(await layer.learning.sendIfDue()).toBe('sent')
    expect(server.requests.filter((request) => request.method === 'POST')).toHaveLength(2)
    expect(await layer.settings.get(learningIdKey)).toBe(contributorId)
  })

  it('lässt beim Ausschalten alles auf dem Server vergessen und nimmt später eine neue Kennung', async () => {
    const { layer, server } = await filledLayer()
    await layer.learning.enable()
    await layer.learning.sendIfDue()
    const first = await layer.settings.get(learningIdKey)

    await layer.learning.disable()
    expect(server.learningPackages.size).toBe(0)
    expect(await layer.settings.get(learningIdKey)).toBeNull()
    expect(await layer.settings.get(learningEnabledKey)).toBe(false)
    expect(await layer.learning.sendIfDue()).toBe('off')

    await layer.learning.enable()
    expect(await layer.learning.sendIfDue()).toBe('sent')
    expect(await layer.settings.get(learningIdKey)).not.toBe(first)
  })

  it('holt das Vergessen nach, wenn beim Ausschalten kein Netz da war', async () => {
    const { layer, server } = await filledLayer()
    await layer.learning.enable()
    await layer.learning.sendIfDue()
    server.offline = true
    await expect(layer.learning.disable()).rejects.toBeInstanceOf(OfflineError)
    expect(await layer.settings.get(learningEnabledKey)).toBe(false)
    expect(await layer.settings.get(learningForgetKey)).toBe(true)
    expect(server.learningPackages.size).toBe(1)

    server.offline = false
    expect(await layer.learning.sendIfDue()).toBe('off')
    expect(server.learningPackages.size).toBe(0)
    expect(await layer.settings.get(learningForgetKey)).toBe(false)
  })

  it('schaltet aus, ohne etwas zu senden, wenn nie gesendet wurde', async () => {
    const { layer, server } = await filledLayer()
    await layer.learning.enable()
    await layer.learning.disable()
    expect(server.requests).toEqual([])
    expect(await layer.settings.get(learningSentKey)).toBeNull()
  })

  it('versucht es nach einem Fehler beim nächsten Mal wieder', async () => {
    const { layer, server } = await filledLayer()
    await layer.learning.enable()
    server.failWith = 500
    await expect(layer.learning.sendIfDue()).rejects.toThrow()
    server.failWith = undefined
    expect(await layer.learning.sendIfDue()).toBe('sent')
  })

  it('rechnet die Woche und liest die Antwort der Pflege', () => {
    const now = new Date('2026-12-08T17:40:00.000Z')
    expect(isLearningDue(null, now)).toBe(true)
    expect(isLearningDue('2026-12-01T17:40:00.000Z', now)).toBe(true)
    expect(isLearningDue('2026-12-01T17:40:01.000Z', now)).toBe(false)
    const term = { id: 'a', kind: 'tag', text: 'baustelle', devices: 12, approved: false }
    expect(readAdminLearning({ visibleFrom: 10, contributors: 12, terms: [term] }).terms).toEqual([
      term,
    ])
    expect(() => readAdminLearning({ visibleFrom: 10, contributors: 12, terms: [{}] })).toThrow(
      UnexpectedResponseError,
    )
    expect(() => readAdminLearning(null)).toThrow(UnexpectedResponseError)
  })

  it('lässt einzelne Begriffe dauerhaft weg und ersetzt das Paket gleich', async () => {
    const { layer, server } = await filledLayer()
    expect((await layer.learning.candidates()).every((candidate) => candidate.included)).toBe(true)

    await layer.learning.setIncluded({ kind: 'topic', text: 'BAHN fahren' }, false)
    expect(await layer.learning.candidates()).toContainEqual({
      kind: 'topic',
      text: 'Bahn fahren',
      included: false,
    })
    expect((await layer.learning.preview()).terms.map((term) => term.text)).toEqual([
      'Baustelle',
      'Schnüffelteppich',
      'Im Bogen vorbeigehen',
    ])

    await layer.learning.enable()
    await layer.learning.sendIfDue()
    await layer.learning.setIncluded({ kind: 'aid', text: 'Schnüffelteppich' }, false)
    expect(await layer.learning.sendIfDue()).toBe('sent')
    const sent = [...server.learningPackages.values()][0]
    expect(sent).toMatchObject({
      terms: [
        { kind: 'tag', text: 'Baustelle' },
        { kind: 'method', text: 'Im Bogen vorbeigehen' },
      ],
    })

    await layer.learning.setIncluded({ kind: 'aid', text: 'Schnüffelteppich' }, true)
    expect((await layer.learning.preview()).terms).toHaveLength(3)
  })

  it('holt freigegebene Begriffe nur nach dem Senden und vergisst sie beim Ausschalten', async () => {
    const { layer, server } = await filledLayer()
    server.learningTerms.push(
      { id: 't1', kind: 'aid', text: 'Schleppleine', devices: 12, approved: true },
      { id: 't2', kind: 'tag', text: 'Roller', devices: 12, approved: false },
      { id: 't3', kind: 'note', text: 'Unbekannte Art', devices: 12, approved: true },
    )
    expect(await layer.learning.suggestions()).toEqual([])
    await layer.learning.sendIfDue()
    expect(server.requests).toEqual([])

    await layer.learning.enable()
    await layer.learning.sendIfDue()
    expect(await nextValue(layer.learning.watchSuggestions())).toEqual([
      { kind: 'aid', text: 'Schleppleine' },
    ])

    await layer.learning.disable()
    expect(await layer.learning.suggestions()).toEqual([])
  })

  it('bleibt ruhig, wenn die Liste der Begriffe nicht passt', async () => {
    const { layer } = await filledLayer()
    expect(() => readSuggestions({ terms: 'viele' })).toThrow(UnexpectedResponseError)
    expect(() => readSuggestions(null)).toThrow(UnexpectedResponseError)
    const broken = await openTestLayer({
      fetcher: () => Promise.resolve(new Response('{"terms":"viele"}', { status: 200 })),
    })
    await broken.learning.enable()
    expect(await broken.learning.sendIfDue()).toBe('sent')
    expect(await broken.learning.suggestions()).toEqual([])
    await layer.database.table('deviceCache').put({ key: 'learningSuggestions', value: 'kaputt' })
    await layer.database.table('deviceCache').put({ key: 'learningExcluded', value: 12 })
    expect(await layer.learning.suggestions()).toEqual([])
    expect((await layer.learning.preview()).terms).toHaveLength(4)
  })
})
