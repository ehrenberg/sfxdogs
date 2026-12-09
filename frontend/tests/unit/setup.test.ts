import { describe, expect, it } from 'vitest'

describe('Testumgebung', () => {
  it('stellt IndexedDB bereit', () => {
    expect(typeof indexedDB.open).toBe('function')
  })
})
