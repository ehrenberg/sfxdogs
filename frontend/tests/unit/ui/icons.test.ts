import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { availableIconNames, iconBody, iconNames, indexIconBodies } from '@/ui/icons'
import type { IconName } from '@/ui/icons'
import { designDir } from '../designDir'

const filesInDesign = readdirSync(join(designDir, 'icons'))
  .filter((file) => file.endsWith('.svg'))
  .map((file) => file.replace(/\.svg$/, ''))
  .sort()

describe('iconNames', () => {
  it('nennt genau die Dateien aus design/icons', () => {
    expect([...iconNames].sort()).toEqual(filesInDesign)
  })

  it('findet zu jedem Namen eine geladene Datei', () => {
    expect(availableIconNames()).toEqual(filesInDesign)
  })
})

describe('iconBody', () => {
  it.each(iconNames)('liefert %s ohne Ballast und in currentColor', (name) => {
    const body = iconBody(name)
    expect(body.length).toBeGreaterThan(0)
    expect(body.length).toBeLessThan(1000)
    expect(body).not.toContain('<svg')
    expect(body).not.toContain('metadata')
    expect(body).not.toMatch(/#[0-9a-f]{3,8}\b/i)
  })

  it('meldet ein unbekanntes Icon', () => {
    const unknown = 'gibt-es-nicht' as IconName
    expect(() => iconBody(unknown)).toThrow('Icon gibt-es-nicht fehlt in design/icons')
  })
})

describe('indexIconBodies', () => {
  it('ordnet Inhalte nach Dateiname', () => {
    const bodies = indexIconBodies({
      '../../design/icons/heute.svg': '<path/>',
      '/design/icons/erste-male.svg': '<circle/>',
    })
    expect(bodies.get('heute')).toBe('<path/>')
    expect(bodies.get('erste-male')).toBe('<circle/>')
  })

  it('übergeht Pfade ohne SVG Datei', () => {
    expect(indexIconBodies({ '/design/icons/liesmich.txt': 'x' }).size).toBe(0)
  })
})
