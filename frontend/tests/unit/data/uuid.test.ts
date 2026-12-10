import { describe, expect, it } from 'vitest'
import { createUuidV7Generator, timeOfUuidV7 } from '@/data/uuid'

const uuidV7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

describe('createUuidV7Generator', () => {
  it('erzeugt gültige UUID v7 mit der Zeit im Kopf', () => {
    const newId = createUuidV7Generator({ now: () => 1_800_000_000_123 })
    const id = newId()
    expect(id).toMatch(uuidV7)
    expect(timeOfUuidV7(id)).toBe(1_800_000_000_123)
  })

  it('nutzt ohne Angaben die Uhr und den Zufall des Browsers', () => {
    const before = Date.now()
    const id = createUuidV7Generator()()
    expect(id).toMatch(uuidV7)
    expect(timeOfUuidV7(id)).toBeGreaterThanOrEqual(before)
  })

  it('bleibt in derselben Millisekunde eindeutig und aufsteigend', () => {
    const newId = createUuidV7Generator({ now: () => 1_800_000_000_000 })
    const ids = Array.from({ length: 500 }, () => newId())
    expect(new Set(ids).size).toBe(500)
    expect([...ids].sort()).toEqual(ids)
  })

  it('bleibt aufsteigend, wenn die Uhr zurückspringt', () => {
    let time = 1_800_000_000_500
    const newId = createUuidV7Generator({ now: () => time })
    const first = newId()
    time = 1_800_000_000_100
    const second = newId()
    expect(second > first).toBe(true)
    expect(timeOfUuidV7(second)).toBe(1_800_000_000_500)
  })

  it('rückt die Zeit vor, wenn der Zähler überläuft', () => {
    const newId = createUuidV7Generator({
      now: () => 1_800_000_000_000,
      randomBytes: (bytes) => {
        bytes.fill(255)
      },
    })
    const first = newId()
    const second = newId()
    expect(second).toMatch(uuidV7)
    expect(timeOfUuidV7(second)).toBe(timeOfUuidV7(first) + 1)
  })
})
