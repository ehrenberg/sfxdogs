import { describe, expect, it } from 'vitest'
import { RecordNotFoundError, ValidationError } from '@/data'
import { createTestClock, nextValue, openTestLayer } from './helpers'

describe('Repository', () => {
  it('legt einen Datensatz mit allen Sync Feldern an', async () => {
    const time = createTestClock('2026-12-10T08:00:00.000Z')
    const layer = await openTestLayer({ clock: time.clock })
    const dog = await layer.dogs.create({ name: 'Bruno' })

    expect(dog).toMatchObject({
      name: 'Bruno',
      createdAt: '2026-12-10T08:00:00.000Z',
      updatedAt: '2026-12-10T08:00:00.000Z',
      deletedAt: null,
      deviceId: layer.deviceId,
      rev: null,
      dirty: true,
    })
    expect(dog.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/)
    expect(await layer.dogs.byId(dog.id)).toEqual(dog)
  })

  it('lehnt ungültige Eingaben mit den Fundstellen ab und speichert nichts', async () => {
    const layer = await openTestLayer()
    const failure = await layer.dogs.create({ name: '' }).catch((error: unknown) => error)

    expect(failure).toBeInstanceOf(ValidationError)
    expect(failure).toMatchObject({ code: 'validation', table: 'dogs' })
    expect(failure instanceof ValidationError && failure.issues[0]?.path).toBe('/name')
    expect(await layer.dogs.list()).toEqual([])
  })

  it('ändert Felder, setzt updatedAt und lässt createdAt stehen', async () => {
    const time = createTestClock()
    const layer = await openTestLayer({ clock: time.clock })
    const dog = await layer.dogs.create({ name: 'Bruno' })
    time.advance(60_000)
    const changed = await layer.dogs.update(dog.id, { name: 'Bruno der Große' })

    expect(changed.name).toBe('Bruno der Große')
    expect(changed.createdAt).toBe(dog.createdAt)
    expect(changed.updatedAt > dog.updatedAt).toBe(true)
    expect(changed.dirty).toBe(true)
  })

  it('meldet unbekannte und gelöschte Datensätze beim Ändern', async () => {
    const layer = await openTestLayer()
    const dog = await layer.dogs.create({ name: 'Bruno' })
    await layer.dogs.softDelete(dog.id)

    await expect(layer.dogs.update(dog.id, { name: 'X' })).rejects.toBeInstanceOf(
      RecordNotFoundError,
    )
    await expect(
      layer.dogs.update('01938f6e-0000-7000-8000-000000000001', { name: 'X' }),
    ).rejects.toMatchObject({ code: 'record_not_found' })
    await expect(layer.dogs.softDelete('01938f6e-0000-7000-8000-000000000001')).rejects.toThrow(
      'wurde nicht gefunden',
    )
  })

  it('löscht weich und stellt wieder her', async () => {
    const time = createTestClock()
    const layer = await openTestLayer({ clock: time.clock })
    const dog = await layer.dogs.create({ name: 'Bruno' })
    time.advance(1000)
    await layer.dogs.softDelete(dog.id)

    expect(await layer.dogs.byId(dog.id)).toBeUndefined()
    expect(await layer.dogs.list()).toEqual([])
    const stored: unknown = await layer.database.table('dogs').get(dog.id)
    expect(stored).toMatchObject({ deletedAt: '2026-12-10T08:00:01.000Z', dirty: 1 })

    await layer.dogs.softDelete(dog.id)
    expect(await layer.database.table('dogs').get(dog.id)).toEqual(stored)

    time.advance(1000)
    const restored = await layer.dogs.restore(dog.id)
    expect(restored.deletedAt).toBeNull()
    expect(restored.updatedAt).toBe('2026-12-10T08:00:02.000Z')
    expect(await layer.dogs.restore(dog.id)).toEqual(restored)
  })

  it('meldet Änderungen an Beobachter', async () => {
    const layer = await openTestLayer()
    const seen: number[] = []
    const subscription = layer.dogs.watchList().subscribe({
      next: (dogs) => {
        seen.push(dogs.length)
      },
    })
    await expect.poll(() => seen).toEqual([0])
    const dog = await layer.dogs.create({ name: 'Bruno' })
    await expect.poll(() => seen).toEqual([0, 1])
    subscription.unsubscribe()

    expect(await nextValue(layer.dogs.watchById(dog.id))).toMatchObject({ name: 'Bruno' })
  })
})
