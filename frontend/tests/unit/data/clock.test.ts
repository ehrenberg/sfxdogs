import { describe, expect, it } from 'vitest'
import { systemClock, toLocalDate, toTimestamp } from '@/data/clock'

describe('clock', () => {
  it('liefert die aktuelle Zeit', () => {
    const before = Date.now()
    expect(systemClock().getTime()).toBeGreaterThanOrEqual(before)
  })

  it('schreibt Zeitpunkte als ISO Text in UTC mit Millisekunden', () => {
    expect(toTimestamp(new Date(Date.UTC(2026, 11, 10, 7, 5, 9, 42)))).toBe(
      '2026-12-10T07:05:09.042Z',
    )
  })

  it('schreibt das lokale Datum mit führenden Nullen', () => {
    expect(toLocalDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(toLocalDate(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31')
  })
})
