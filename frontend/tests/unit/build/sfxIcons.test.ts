import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { extractIconBody, loadIconModule, sfxIcons } from '../../../build/sfxIcons'
import { designDir } from '../designDir'

const open =
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">'

describe('extractIconBody', () => {
  it('liefert nur den Inhalt des SVG', () => {
    expect(extractIconBody(`${open}<path d="M4 4h16"/></svg>`)).toBe('<path d="M4 4h16"/>')
  })

  it('entfernt Metadaten', () => {
    const svg = `${open}<path d="M4 4h16"/><metadata><c2pa:manifest>AAAA</c2pa:manifest></metadata></svg>`
    expect(extractIconBody(svg)).toBe('<path d="M4 4h16"/>')
  })

  it('macht aus der gezeichneten Farbe currentColor', () => {
    const svg = `${open}<path stroke="#1F242C" d="M4 4h16"/><circle fill="#1f242c" r="1"/></svg>`
    expect(extractIconBody(svg)).toBe(
      '<path stroke="currentColor" d="M4 4h16"/><circle fill="currentColor" r="1"/>',
    )
  })

  it('lehnt Text ohne SVG ab', () => {
    expect(() => extractIconBody('<p>Hallo</p>')).toThrow('Icon ist kein SVG')
  })

  it('lehnt ein anderes Raster ab', () => {
    expect(() => extractIconBody('<svg viewBox="0 0 48 48"><path d="M0 0"/></svg>')).toThrow(
      'Icon liegt nicht im 24er Raster',
    )
  })
})

describe('loadIconModule', () => {
  it('lädt ein Icon aus dem Designsystem als Modul', async () => {
    const file = join(designDir, 'icons/heute.svg')
    expect(await loadIconModule(`${file}?sfx-icon`)).toBe(
      'export default "<path d=\\"M4 11l8-7 8 7v9h-5v-6h-6v6H4z\\"/>"',
    )
  })

  it('lässt andere Dateien in Ruhe', async () => {
    expect(await loadIconModule('/irgendwo/datei.svg')).toBeNull()
  })
})

describe('sfxIcons', () => {
  it('hängt das Laden vor die übrigen Plugins', () => {
    const plugin = sfxIcons()
    expect(plugin.name).toBe('sfx-icons')
    expect(plugin.enforce).toBe('pre')
    expect(plugin.load).toBe(loadIconModule)
  })
})
