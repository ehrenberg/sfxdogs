import { describe, expect, it } from 'vitest'
import { themeColorMeta, themeColorTag } from '../../../build/themeColorMeta'

describe('themeColorTag', () => {
  it('beschreibt das Meta Element im Kopf', () => {
    expect(themeColorTag('farbe')).toEqual({
      tag: 'meta',
      attrs: { name: 'theme-color', content: 'farbe' },
      injectTo: 'head',
    })
  })
})

describe('themeColorMeta', () => {
  it('ergänzt das Meta Element in index.html', () => {
    const transform = themeColorMeta('farbe').transformIndexHtml
    if (typeof transform !== 'function') {
      throw new Error('transformIndexHtml fehlt')
    }
    expect(Reflect.apply(transform, {}, [])).toEqual([themeColorTag('farbe')])
  })
})
