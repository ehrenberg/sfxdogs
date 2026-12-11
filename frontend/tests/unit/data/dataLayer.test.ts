import { describe, expect, it } from 'vitest'
import { openDataLayer } from '@/data'
import { schemaVersions } from '@/data/db/schemaVersions'
import type { SchemaVersion } from '@/data/db/schemaVersions'
import { affirmationSeeds, seedDeviceId, tagSeeds } from '@/data/seeds/seedData'
import { recordIssues } from '@/data/schema/records'
import { createTestClock, openTestLayer, sampleLook, uniqueDatabaseName } from './helpers'

describe('openDataLayer', () => {
  it('erzeugt die Kennung des Geräts einmal und behält sie', async () => {
    const name = uniqueDatabaseName()
    const first = await openDataLayer({ appVersion: '0.0.0', name })
    const deviceId = first.deviceId
    first.close()
    const second = await openTestLayer({ name })

    expect(deviceId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/)
    expect(second.deviceId).toBe(deviceId)
    expect(await second.database.table('settings').count()).toBe(1)
  })

  it('gibt neuen Datensätzen eine ID mit der Zeit der Uhr', async () => {
    const layer = await openTestLayer({ clock: () => new Date('2030-01-01T00:00:00.000Z') })
    const dog = await layer.dogs.create({ name: 'Bruno' })
    expect(Number.parseInt(dog.id.slice(0, 8) + dog.id.slice(9, 13), 16)).toBe(
      Date.parse('2030-01-01T00:00:00.000Z'),
    )
    expect(layer.clock().toISOString()).toBe('2030-01-01T00:00:00.000Z')
  })
})

describe('Seeds', () => {
  it('liefert 13 Tags in drei Gruppen und 12 Sätze mit festen IDs', async () => {
    const layer = await openTestLayer()
    const tags = await layer.tags.listOrdered()
    const affirmations = await layer.affirmations.listOrdered()

    expect(tags.map((tag) => tag.id)).toEqual(tagSeeds.map((tag) => tag.id))
    expect(tags.filter((tag) => tag.group === 'environment')).toHaveLength(5)
    expect(tags.filter((tag) => tag.group === 'self')).toHaveLength(4)
    expect(tags.filter((tag) => tag.group === 'dog')).toHaveLength(4)
    expect(affirmations.map((entry) => entry.text)).toEqual(
      affirmationSeeds.map((entry) => entry.text),
    )
    expect(affirmations).toHaveLength(12)
    expect(new Set([...tags, ...affirmations].map((entry) => entry.id)).size).toBe(25)
    for (const entry of [...tags, ...affirmations]) {
      expect(entry).toMatchObject({ builtIn: true, dirty: false, deviceId: seedDeviceId })
    }
  })

  it('erzeugt Datensätze, die zum Schema passen', async () => {
    const layer = await openTestLayer()
    for (const table of ['tags', 'affirmations'] as const) {
      const stored = await layer.database.table<Record<string, unknown>, string>(table).toArray()
      for (const record of stored) {
        const contract = Object.fromEntries(
          Object.entries(record).filter(([key]) => key !== 'dirty'),
        )
        expect(recordIssues(table, contract)).toEqual([])
      }
    }
  })

  it('kommen ohne Ausrufezeichen, Bindestrich und Gedankenstrich aus', () => {
    for (const { text } of affirmationSeeds) {
      expect(text).not.toMatch(/[!–—-]/)
    }
  })

  it('legen beim zweiten Start nichts doppelt an und holen Gelöschtes nicht zurück', async () => {
    const name = uniqueDatabaseName()
    const first = await openDataLayer({ appVersion: '0.0.0', name })
    const windy = tagSeeds[0]
    if (!windy) {
      throw new Error('Die Seeds fehlen')
    }
    await first.tags.softDelete(windy.id)
    first.close()
    const second = await openTestLayer({ name })

    expect(await second.database.table('tags').count()).toBe(13)
    expect(await second.tags.list()).toHaveLength(12)
  })
})

describe('Upgrade des Schemas', () => {
  it('führt bestehende Daten in eine neue Version über', async () => {
    const name = uniqueDatabaseName()
    const first = await openDataLayer({ appVersion: '0.0.0', name })
    const dog = await first.dogs.create({ name: 'Bruno' })
    first.close()

    const nextVersion: SchemaVersion = {
      version: schemaVersions.length + 1,
      stores: { dogs: 'id, updatedAt, dirty, name' },
      upgrade: async (transaction) => {
        await transaction
          .table('dogs')
          .toCollection()
          .modify((stored: { name: string }) => {
            stored.name = stored.name.toUpperCase()
          })
      },
    }
    const second = await openTestLayer({ name, versions: [...schemaVersions, nextVersion] })

    expect(second.database.verno).toBe(schemaVersions.length + 1)
    expect((await second.dogs.byId(dog.id))?.name).toBe('BRUNO')
    expect(await second.database.table('dogs').where('name').equals('BRUNO').count()).toBe(1)
    expect(await second.tags.list()).toHaveLength(13)
  })

  it('bringt Daten aus Version 1 unverändert in Version 2 und legt den Zustand des Abgleichs an', async () => {
    const name = uniqueDatabaseName()
    const first = await openDataLayer({
      appVersion: '0.0.0',
      name,
      versions: schemaVersions.slice(0, 1),
    })
    const dog = await first.dogs.create({ name: 'Bruno' })
    expect(first.database.tables.map((table) => table.name)).not.toContain('syncState')
    first.close()

    const second = await openTestLayer({ name, versions: schemaVersions.slice(0, 2) })

    expect(second.database.verno).toBe(2)
    expect(await second.dogs.byId(dog.id)).toEqual(dog)
    expect(second.deviceId).toBe(first.deviceId)
    expect(await second.database.table('syncState').count()).toBe(0)
    expect((await second.account.state()).status).toBe('signedOut')
  })

  it('hat für jede Version eine fortlaufende Nummer', () => {
    expect(schemaVersions.map((entry) => entry.version)).toEqual(
      schemaVersions.map((_, index) => index + 1),
    )
  })
})

describe('DogPhotoStore', () => {
  it('speichert, liest und entfernt ein Foto je Hund', async () => {
    const layer = await openTestLayer()
    const dog = await layer.dogs.create({ name: 'Bruno' })
    const bytes = new Uint8Array([1, 2, 3]).buffer

    expect(await layer.dogPhotos.set({ dogId: dog.id, mimeType: 'image/jpeg', bytes })).toBe(true)
    const photo = await layer.dogPhotos.get(dog.id)
    expect(photo?.mimeType).toBe('image/jpeg')
    expect(Array.from(new Uint8Array(photo?.bytes ?? new ArrayBuffer(0)))).toEqual([1, 2, 3])
    expect(await layer.dogPhotos.list()).toHaveLength(1)

    await layer.dogPhotos.remove(dog.id)
    expect(await layer.dogPhotos.get(dog.id)).toBeUndefined()
  })

  it('nimmt nur Bilder bis zur Grenze an', async () => {
    const layer = await openTestLayer()
    const bytes = new Uint8Array([1]).buffer

    expect(await layer.dogPhotos.set({ dogId: 'a', mimeType: 'image/svg+xml', bytes })).toBe(false)
    expect(
      await layer.dogPhotos.set({ dogId: 'a', mimeType: 'image/png', bytes: new ArrayBuffer(0) }),
    ).toBe(false)
    expect(
      await layer.dogPhotos.set({
        dogId: 'a',
        mimeType: 'image/png',
        bytes: new ArrayBuffer(200_001),
      }),
    ).toBe(false)
    const seen = await new Promise((resolve) => {
      const subscription = layer.dogPhotos.watchAll().subscribe({
        next: (photos) => {
          queueMicrotask(() => {
            subscription.unsubscribe()
          })
          resolve(photos)
        },
      })
    })
    expect(seen).toEqual([])
  })

  it('bringt Daten aus Version 2 unverändert in Version 3 mit Hilfsmitteln und Gesundheit', async () => {
    const name = uniqueDatabaseName()
    const first = await openDataLayer({
      appVersion: '0.0.0',
      name,
      versions: schemaVersions.slice(0, 2),
    })
    const dog = await first.dogs.create({ name: 'Bruno' })
    const moment = await first.moments.create({ dogId: dog.id, text: 'Umgedreht', snack: 'Käse' })
    expect(first.database.tables.map((table) => table.name)).not.toContain('aids')
    first.close()

    const second = await openTestLayer({ name })

    expect(second.database.verno).toBe(schemaVersions.length)
    expect(await second.dogs.byId(dog.id)).toEqual(dog)
    expect(await second.moments.byId(moment.id)).toEqual(moment)
    expect(await second.aids.list()).toEqual([])
    expect(await second.healthEntries.list()).toEqual([])
  })

  it('bringt Daten aus Version 3 unverändert in Version 4 mit dem lokalen Zwischenspeicher', async () => {
    const name = uniqueDatabaseName()
    const first = await openDataLayer({
      appVersion: '0.0.0',
      name,
      versions: schemaVersions.slice(0, 3),
    })
    const dog = await first.dogs.create({ name: 'Bruno' })
    const aid = await first.aids.create({ dogId: dog.id, name: 'Schleppleine' })
    expect(first.database.tables.map((table) => table.name)).not.toContain('deviceCache')
    first.close()

    const second = await openTestLayer({ name })

    expect(second.database.verno).toBe(schemaVersions.length)
    expect(await second.dogs.byId(dog.id)).toEqual(dog)
    expect(await second.aids.byId(aid.id)).toEqual(aid)
    expect(await second.learning.candidates()).toEqual([
      { kind: 'aid', text: 'Schleppleine', included: true },
    ])
    expect(Object.keys(await second.exportData())).not.toContain('deviceCache')
  })

  it('ersetzt das Foto eines Hundes und räumt doppelte auf', async () => {
    const time = createTestClock()
    const layer = await openTestLayer({ clock: time.clock })
    const dog = await layer.dogs.create({ name: 'Bruno' })
    const other = await layer.dogs.create({ name: 'Lotte' })
    await layer.dogPhotos.set({ dogId: dog.id, mimeType: 'image/jpeg', bytes: bytesOf([1]) })
    time.advance(1000)
    await layer.database.table('photos').put({
      ...(await layer.database.table<{ id: string }, string>('photos').toCollection().first()),
      id: '01938f6e-0000-7000-8000-000000000099',
      updatedAt: '2026-12-10T08:00:00.500Z',
      data: 'CQ==',
    })
    expect(readBytes(await layer.dogPhotos.get(dog.id))).toEqual([9])
    expect(await layer.dogPhotos.list()).toHaveLength(1)

    await layer.dogPhotos.set({ dogId: dog.id, mimeType: 'image/png', bytes: bytesOf([2, 3]) })
    await layer.dogPhotos.set({ dogId: other.id, mimeType: 'image/webp', bytes: bytesOf([4]) })
    expect(readBytes(await layer.dogPhotos.get(dog.id))).toEqual([2, 3])
    expect((await layer.dogPhotos.get(dog.id))?.mimeType).toBe('image/png')
    expect(await layer.dogPhotos.list()).toHaveLength(2)
    expect(await layer.database.table('photos').count()).toBe(3)

    await layer.dogPhotos.remove(dog.id)
    expect((await layer.dogPhotos.list()).map((photo) => photo.dogId)).toEqual([other.id])
    expect(await layer.database.table('photos').count()).toBe(3)
  })

  it('zieht Fotos aus der alten Tabelle in Version 5 um und lässt unpassende zurück', async () => {
    const name = uniqueDatabaseName()
    const first = await openDataLayer({
      appVersion: '0.0.0',
      name,
      versions: schemaVersions.slice(0, 4),
    })
    const dog = await first.dogs.create({ name: 'Bruno' })
    const legacy = first.database.table('dogPhotos')
    await legacy.put({ dogId: dog.id, mimeType: 'image/jpeg', bytes: bytesOf([1, 2, 3]) })
    await legacy.put({ dogId: 'zu-gross', mimeType: 'image/png', bytes: new ArrayBuffer(200_001) })
    await legacy.put({ dogId: 'leer', mimeType: 'image/png', bytes: new ArrayBuffer(0) })
    await legacy.put({ dogId: 'falsch', mimeType: 'image/gif', bytes: bytesOf([1]) })
    first.close()

    const second = await openTestLayer({ name })

    expect(second.database.verno).toBe(schemaVersions.length)
    expect(second.database.tables.map((table) => table.name)).not.toContain('dogPhotos')
    expect(readBytes(await second.dogPhotos.get(dog.id))).toEqual([1, 2, 3])
    const moved = await second.database.table<Record<string, unknown>, string>('photos').toArray()
    expect(moved).toHaveLength(1)
    expect(moved[0]).toMatchObject({
      dogId: dog.id,
      mimeType: 'image/jpeg',
      deviceId: second.deviceId,
      dirty: 1,
      rev: null,
      deletedAt: null,
    })
    expect(moved[0]?.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/)
    expect(await second.dogs.byId(dog.id)).toEqual(dog)
  })

  it('lässt die alte Fototabelle fallen, auch wenn es noch keine Gerätekennung gibt', async () => {
    const name = uniqueDatabaseName()
    const first = await openDataLayer({
      appVersion: '0.0.0',
      name,
      versions: schemaVersions.slice(0, 4),
    })
    await first.database.table('dogPhotos').put({
      dogId: 'x',
      mimeType: 'image/jpeg',
      bytes: bytesOf([1]),
    })
    await first.database.table('settings').clear()
    first.close()

    const second = await openTestLayer({ name })
    expect(await second.dogPhotos.list()).toEqual([])
  })
})

describe('Aussehen eines Hundes', () => {
  it('bringt Daten aus Version 5 unverändert in Version 6 mit dem Aussehen', async () => {
    const name = uniqueDatabaseName()
    const first = await openDataLayer({
      appVersion: '0.0.0',
      name,
      versions: schemaVersions.slice(0, 5),
    })
    const dog = await first.dogs.create({ name: 'Bruno' })
    expect(first.database.tables.map((table) => table.name)).not.toContain('dogLooks')
    first.close()

    const second = await openTestLayer({ name })

    expect(second.database.verno).toBe(schemaVersions.length)
    expect(await second.dogs.byId(dog.id)).toEqual(dog)
    expect(await second.dogLooks.list()).toEqual([])
  })

  it('legt an, ändert denselben Datensatz und löscht weich', async () => {
    const time = createTestClock()
    const layer = await openTestLayer({ clock: time.clock })
    const dog = await layer.dogs.create({ name: 'Bruno' })

    const created = await layer.dogLooks.setForDog(dog.id, sampleLook)
    expect(created).toMatchObject({ ...sampleLook, dogId: dog.id, dirty: true, deletedAt: null })
    expect(created.deviceId).toBe(layer.deviceId)

    time.advance(1000)
    const changed = await layer.dogLooks.setForDog(dog.id, { ...sampleLook, ears: 'upright' })
    expect(changed.id).toBe(created.id)
    expect(changed.ears).toBe('upright')
    expect(changed.updatedAt > created.updatedAt).toBe(true)
    expect(await layer.dogLooks.list()).toHaveLength(1)

    await layer.dogLooks.softDelete(created.id)
    expect(await layer.dogLooks.forDog(dog.id)).toBeUndefined()
    const stored = await layer.database
      .table<{ deletedAt: string | null }, string>('dogLooks')
      .get(created.id)
    expect(stored?.deletedAt).not.toBeNull()
  })

  it('behält je Hund nur das neueste Aussehen, wenn zwei Geräte eines angelegt haben', async () => {
    const time = createTestClock()
    const layer = await openTestLayer({ clock: time.clock })
    const dog = await layer.dogs.create({ name: 'Bruno' })
    const other = await layer.dogs.create({ name: 'Mila' })
    const older = await layer.dogLooks.create({ dogId: dog.id, ...sampleLook })
    time.advance(1000)
    const newer = await layer.dogLooks.create({ dogId: dog.id, ...sampleLook, coat: 'black' })
    await layer.dogLooks.setForDog(other.id, sampleLook)

    expect((await layer.dogLooks.forDog(dog.id))?.id).toBe(newer.id)

    time.advance(1000)
    const kept = await layer.dogLooks.setForDog(dog.id, { ...sampleLook, coat: 'fox' })
    expect(kept.id).toBe(newer.id)
    expect((await layer.dogLooks.listForDog(dog.id)).map((look) => look.id)).toEqual([newer.id])
    expect(await layer.dogLooks.byId(older.id)).toBeUndefined()
    expect(await layer.dogLooks.listForDog(other.id)).toHaveLength(1)
  })

  it('lehnt unbekannte Merkmale ab', async () => {
    const layer = await openTestLayer()
    const dog = await layer.dogs.create({ name: 'Bruno' })
    const wrong = { ...sampleLook, coat: 'pink' } as unknown as typeof sampleLook
    await expect(layer.dogLooks.setForDog(dog.id, wrong)).rejects.toThrow()
  })
})

function bytesOf(values: number[]): ArrayBuffer {
  return new Uint8Array(values).buffer
}

function readBytes(photo: { bytes: ArrayBuffer } | undefined): number[] {
  return Array.from(new Uint8Array(photo?.bytes ?? new ArrayBuffer(0)))
}
