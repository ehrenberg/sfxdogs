import { describe, expect, it } from 'vitest'
import {
  estimateStorageUsage,
  isStoragePersistent,
  requestPersistentStorage,
} from '@/data/storagePersistence'

const failing = () => Promise.reject(new Error('gesperrt'))

describe('isStoragePersistent', () => {
  it('ist ohne Unterstützung falsch', async () => {
    expect(await isStoragePersistent({})).toBe(false)
    expect(await isStoragePersistent()).toBe(false)
  })

  it('gibt die Antwort des Browsers weiter', async () => {
    expect(await isStoragePersistent({ persisted: () => Promise.resolve(true) })).toBe(true)
  })

  it('ist bei einem Fehler falsch', async () => {
    expect(await isStoragePersistent({ persisted: failing })).toBe(false)
  })
})

describe('requestPersistentStorage', () => {
  it('meldet fehlende Unterstützung', async () => {
    expect(await requestPersistentStorage({})).toBe('unsupported')
    expect(await requestPersistentStorage()).toBe('unsupported')
  })

  it('fragt nicht erneut, wenn der Speicher schon dauerhaft ist', async () => {
    let asked = false
    const result = await requestPersistentStorage({
      persisted: () => Promise.resolve(true),
      persist: () => {
        asked = true
        return Promise.resolve(true)
      },
    })
    expect(result).toBe('granted')
    expect(asked).toBe(false)
  })

  it('meldet Zusage und Absage', async () => {
    expect(await requestPersistentStorage({ persist: () => Promise.resolve(true) })).toBe('granted')
    expect(await requestPersistentStorage({ persist: () => Promise.resolve(false) })).toBe('denied')
  })

  it('meldet einen Fehler, ohne ihn zu werfen', async () => {
    expect(await requestPersistentStorage({ persist: failing })).toBe('failed')
  })
})

describe('estimateStorageUsage', () => {
  it('ist ohne Unterstützung leer', async () => {
    expect(await estimateStorageUsage({})).toBeNull()
    expect(await estimateStorageUsage()).toBeNull()
  })

  it('liefert die belegten Bytes', async () => {
    expect(await estimateStorageUsage({ estimate: () => Promise.resolve({ usage: 2048 }) })).toBe(
      2048,
    )
    expect(await estimateStorageUsage({ estimate: () => Promise.resolve({}) })).toBeNull()
  })

  it('ist bei einem Fehler leer', async () => {
    expect(await estimateStorageUsage({ estimate: failing })).toBeNull()
  })
})
