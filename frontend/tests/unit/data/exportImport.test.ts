import { describe, expect, it } from 'vitest'
import { ImportFormatError } from '@/data'
import type { DataLayer } from '@/data'
import { tableNames } from '@/data/schema/entities'
import { exportFileIssues } from '@/data/schema/records'
import { createTestClock, openTestLayer, sampleLook } from './helpers'

async function fillWithEverything(layer: DataLayer): Promise<void> {
  const dog = await layer.dogs.create({ name: 'Bruno', born: '2021-05', sex: 'male' })
  const topic = await layer.topics.create({ dogId: dog.id, title: 'Hundebegegnungen' })
  const method = await layer.methods.create({ topicId: topic.id, title: 'Bogen laufen' })
  const task = await layer.tasks.create({
    dogId: dog.id,
    title: 'Blickkontakt',
    topicId: topic.id,
    methodId: method.id,
  })
  const walk = await layer.walks.create({ dogId: dog.id, managed: 4, avoided: 1, escalated: 1 })
  await layer.taskChecks.setForWalk(walk.id, task.id, true)
  const [windy] = await layer.tags.listOrdered()
  await layer.walkTags.setForWalk(walk.id, windy ? [windy.id] : [])
  await layer.notes.setForWalk(walk.id, 'Schäferhund kam um die Ecke.')
  const moment = await layer.moments.create({ dogId: dog.id, text: 'Umgedreht', topicId: topic.id })
  await layer.firstTimes.create({
    dogId: dog.id,
    title: 'Am Nachbarhund vorbei',
    momentId: moment.id,
  })
  await layer.inboxItems.create({ url: 'https://example.org/video' })
  await layer.aids.create({ dogId: dog.id, name: 'Futterdummy', rating: 'helps' })
  await layer.dogPhotos.set({
    dogId: dog.id,
    mimeType: 'image/jpeg',
    bytes: new Uint8Array([1, 2, 3]).buffer,
  })
  await layer.dogLooks.setForDog(dog.id, sampleLook)
  await layer.healthEntries.create({
    dogId: dog.id,
    kind: 'weight',
    happenedOn: '2026-12-01',
    weightGrams: 21400,
  })
  await layer.settings.set('dogs.current', dog.id)
  const gone = await layer.moments.create({ dogId: dog.id, text: 'Gelöscht' })
  await layer.moments.softDelete(gone.id)
}

describe('Export', () => {
  it('enthält alle Tabellen, auch weich Gelöschtes, und passt zum Schema', async () => {
    const time = createTestClock('2026-12-10T09:30:00.000Z')
    const layer = await openTestLayer({ clock: time.clock, appVersion: '0.1.0' })
    await fillWithEverything(layer)
    const file = await layer.exportData()

    expect(exportFileIssues(file)).toEqual([])
    expect(file).toMatchObject({
      formatVersion: 1,
      exportedAt: '2026-12-10T09:30:00.000Z',
      appVersion: '0.1.0',
    })
    expect(Object.keys(file.records)).toEqual([...tableNames])
    expect(file.records.moments).toHaveLength(2)
    expect(file.records.moments.filter((moment) => moment.deletedAt !== null)).toHaveLength(1)
    expect(file.records.tags).toHaveLength(13)
  })

  it('lässt dirty und lokale Einstellungen weg', async () => {
    const layer = await openTestLayer()
    await layer.settings.set('device.onboardingDone', true)
    await layer.settings.set('dogs.current', null)
    const file = await layer.exportData()

    expect(file.records.settings.map((setting) => setting.key)).toEqual(['dogs.current'])
    expect(JSON.stringify(file)).not.toContain('"dirty"')
    expect(JSON.stringify(file)).not.toContain(layer.deviceId.concat('","rev":null,"key":"device'))
  })
})

describe('Import', () => {
  it('übersteht die Runde über JSON in eine leere Datenbank', async () => {
    const source = await openTestLayer()
    await fillWithEverything(source)
    const file = await source.exportData()
    const target = await openTestLayer()

    const summary = await target.importData(JSON.parse(JSON.stringify(file)))
    const copy = await target.exportData()

    expect(copy.records).toEqual(file.records)
    expect(summary).toEqual({ added: 17, updated: 0, kept: 25 })
    expect(await target.importData(file)).toEqual({ added: 0, updated: 0, kept: 42 })
  })

  it('markiert Übernommenes für den Upload und behält die fremde Gerätekennung', async () => {
    const source = await openTestLayer()
    const dog = await source.dogs.create({ name: 'Bruno' })
    const target = await openTestLayer()
    await target.importData(await source.exportData())

    const imported = await target.dogs.byId(dog.id)
    expect(imported).toMatchObject({ dirty: true, deviceId: source.deviceId })
    expect(await target.settings.get('device.id')).toBe(target.deviceId)
  })

  it('lässt bei gleicher ID den neueren Stand gewinnen, bei Gleichstand den lokalen', async () => {
    const time = createTestClock()
    const source = await openTestLayer({ clock: time.clock })
    const older = await source.dogs.create({ name: 'Bruno' })
    const newer = await source.dogs.create({ name: 'Mila' })
    const same = await source.dogs.create({ name: 'Otto' })
    const snapshot = await source.exportData()

    const target = await openTestLayer({ clock: time.clock })
    await target.importData(snapshot)
    time.advance(60_000)
    await target.dogs.update(older.id, { name: 'Bruno lokal' })
    await source.dogs.update(newer.id, { name: 'Mila aus der Datei' })
    await source.dogs.softDelete(same.id)
    await source.dogs.restore(same.id)
    const tie = await source.exportData()
    tie.records.dogs = tie.records.dogs.map((dog) =>
      dog.id === same.id ? { ...dog, name: 'Otto aus der Datei', updatedAt: same.updatedAt } : dog,
    )

    const summary = await target.importData(tie)

    expect(summary).toEqual({ added: 0, updated: 1, kept: 27 })
    expect((await target.dogs.byId(older.id))?.name).toBe('Bruno lokal')
    expect((await target.dogs.byId(newer.id))?.name).toBe('Mila aus der Datei')
    expect((await target.dogs.byId(same.id))?.name).toBe('Otto')
  })

  it('übernimmt auch das Löschen aus der Datei', async () => {
    const time = createTestClock()
    const source = await openTestLayer({ clock: time.clock })
    const dog = await source.dogs.create({ name: 'Bruno' })
    const target = await openTestLayer({ clock: time.clock })
    await target.importData(await source.exportData())
    time.advance(1000)
    await source.dogs.softDelete(dog.id)
    await target.importData(await source.exportData())

    expect(await target.dogs.byId(dog.id)).toBeUndefined()
  })

  it('lehnt fremde Dateien ab und ändert dann nichts', async () => {
    const target = await openTestLayer()
    const source = await openTestLayer()
    await source.dogs.create({ name: 'Bruno' })
    const file = await source.exportData()
    const broken = {
      ...file,
      records: { ...file.records, walks: [{ id: 'kaputt' }] },
    }

    const failure = await Promise.resolve()
      .then(() => target.importData(broken))
      .catch((error: unknown) => error)
    expect(failure).toBeInstanceOf(ImportFormatError)
    expect(failure).toMatchObject({
      code: 'validation',
      message: 'Die Datei passt nicht zum Format von SFX Dogs.',
    })
    expect(failure instanceof ImportFormatError && failure.issues.length).toBeGreaterThan(0)
    expect(await target.dogs.list()).toEqual([])
    await expect(Promise.resolve().then(() => target.importData('{}'))).rejects.toBeInstanceOf(
      ImportFormatError,
    )
  })

  it('übergeht lokale Einstellungen aus einer bearbeiteten Datei', async () => {
    const source = await openTestLayer()
    const target = await openTestLayer()
    const file = await source.exportData()
    file.records.settings.push({
      id: '01938f6e-0000-7000-8000-000000000001',
      createdAt: '2026-12-10T08:00:00.000Z',
      updatedAt: '2026-12-10T08:00:00.000Z',
      deletedAt: null,
      deviceId: source.deviceId,
      rev: null,
      key: 'device.id',
      value: source.deviceId,
    })
    await target.importData(file)

    expect(await target.database.table('settings').count()).toBe(1)
    expect(await target.settings.get('device.id')).toBe(target.deviceId)
  })

  it('rollt bei einem Fehler mitten im Schreiben alles zurück', async () => {
    const source = await openTestLayer()
    await source.dogs.create({ name: 'Bruno' })
    const file = await source.exportData()
    const target = await openTestLayer()
    const table = target.database.table('settings')
    table.hook('creating', () => {
      throw new Error('Speicher voll')
    })
    await source.settings.set('dogs.current', null)
    const withSetting = await source.exportData()

    await expect(target.importData(withSetting)).rejects.toThrow()
    expect(await target.dogs.list()).toEqual([])
    expect(file.records.dogs).toHaveLength(1)
  })
})

describe('Dateien aus der Zeit vor Hilfsmitteln und Gesundheit', () => {
  it('werden weiter angenommen', async () => {
    const source = await openTestLayer()
    await fillWithEverything(source)
    const file = await source.exportData()
    const { aids, healthEntries, photos, dogLooks, ...records } = file.records
    const older = { ...file, records }

    expect(aids).toHaveLength(1)
    expect(healthEntries).toHaveLength(1)
    expect(photos).toHaveLength(1)
    expect(dogLooks).toHaveLength(1)
    expect(exportFileIssues(older)).toEqual([])

    const target = await openTestLayer()
    await target.importData(older)
    expect(await target.dogs.list()).toHaveLength(1)
    expect(await target.aids.list()).toEqual([])
  })

  it('bringen Hilfsmittel und Gesundheit mit, wenn sie drin sind', async () => {
    const source = await openTestLayer()
    await fillWithEverything(source)
    const target = await openTestLayer()
    await target.importData(await source.exportData())

    expect((await target.aids.list()).map((aid) => aid.name)).toEqual(['Futterdummy'])
    expect((await target.healthEntries.list()).map((entry) => entry.weightGrams)).toEqual([21400])
    expect((await target.dogPhotos.list()).map((photo) => photo.mimeType)).toEqual(['image/jpeg'])
    expect((await target.dogLooks.list()).map((look) => look.coat)).toEqual(['gold'])
  })
})
