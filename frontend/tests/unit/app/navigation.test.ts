import { describe, expect, it } from 'vitest'
import { navigationEntries, pageTitle, routeNames } from '@/app/navigation'
import { iconNames } from '@/ui/icons'

describe('navigationEntries', () => {
  it('nennt die fünf Ziele in der Reihenfolge des Designsystems', () => {
    expect(navigationEntries.map((entry) => entry.label)).toEqual([
      'Heute',
      'Erste Male',
      'Fortschritt',
      'Snacks',
      'Mehr',
    ])
  })

  it('führt Heute auf die Startseite', () => {
    expect(navigationEntries[0]?.path).toBe('/')
  })

  it('hat eindeutige Pfade und deckt jede Route ab', () => {
    expect(new Set(navigationEntries.map((entry) => entry.path)).size).toBe(5)
    expect(navigationEntries.map((entry) => entry.name)).toEqual([...routeNames])
  })

  it('nutzt nur Icons aus dem Designsystem', () => {
    for (const entry of navigationEntries) {
      expect(iconNames).toContain(entry.icon)
    }
  })
})

describe('pageTitle', () => {
  it('stellt den Namen der Seite vor den Namen der App', () => {
    expect(pageTitle('Heute')).toBe('Heute | SFX Dogs')
  })

  it('fällt ohne Namen auf den Namen der App zurück', () => {
    expect(pageTitle(undefined)).toBe('SFX Dogs')
    expect(pageTitle('')).toBe('SFX Dogs')
  })
})
