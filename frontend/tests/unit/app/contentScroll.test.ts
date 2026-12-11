import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { contentId, rememberContentScroll, restoreContentScroll } from '@/app/contentScroll'

function addContent(): HTMLElement {
  const element = document.createElement('main')
  element.id = contentId
  document.body.append(element)
  return element
}

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(0)
    return 0
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('contentScroll', () => {
  it('beginnt bei einem neuen Aufruf oben', () => {
    const element = addContent()
    element.scrollTop = 120
    rememberContentScroll('/mehr')
    restoreContentScroll('/mehr', false)
    expect(element.scrollTop).toBe(0)
  })

  it('führt bei Zurück an die gemerkte Stelle', () => {
    const element = addContent()
    element.scrollTop = 120
    rememberContentScroll('/mehr')
    element.scrollTop = 0
    restoreContentScroll('/mehr', true)
    expect(element.scrollTop).toBe(120)
  })

  it('beginnt bei Zurück oben, wenn nichts gemerkt ist', () => {
    const element = addContent()
    element.scrollTop = 80
    restoreContentScroll('/nie-besucht', true)
    expect(element.scrollTop).toBe(0)
  })

  it('gibt auf, wenn die Seite kürzer ist als die gemerkte Stelle', () => {
    const element = addContent()
    element.scrollTop = 300
    rememberContentScroll('/kurz')
    let attempts = 0
    Object.defineProperty(element, 'scrollTop', {
      get: () => 0,
      set: () => {
        attempts += 1
      },
    })
    restoreContentScroll('/kurz', true)
    expect(attempts).toBe(12)
  })

  it('tut ohne Inhalt nichts', () => {
    rememberContentScroll('/mehr')
    expect(() => {
      restoreContentScroll('/mehr', true)
    }).not.toThrow()
  })
})
