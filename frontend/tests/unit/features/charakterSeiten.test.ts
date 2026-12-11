import { afterEach, describe, expect, it, vi } from 'vitest'
import type { StageRenderer } from '@/features/charakter/scene/stage'
import { sceneEnabledKey, scenePausedKey, useCharacterStore } from '@/features/charakter/store'
import { sampleLook } from '../data/helpers'
import { buttonNamed, click, createHarness, settle, useSceneRenderer } from '../harness'
import type { Harness } from '../harness'

function fakeRenderer() {
  return {
    setPixelRatio: vi.fn<(ratio: number) => void>(),
    setSize: vi.fn<(width: number, height: number, updateStyle: boolean) => void>(),
    render: vi.fn<StageRenderer['render']>(),
    dispose: vi.fn<() => void>(),
  }
}

async function mountWithScene(harness: Harness, path = '/'): Promise<void> {
  await harness.mountApp(path)
  await vi.waitFor(() => {
    expect(document.querySelector('.dog-scene__frame')?.getAttribute('data-status')).not.toBe(
      'loading',
    )
  })
  await settle()
}

function sceneOf(label: string): HTMLElement {
  const scene = document.querySelector<HTMLElement>(`section[aria-label="${label}"]`)
  if (!scene) {
    throw new Error(`Keine Szene mit dem Namen ${label}`)
  }
  return scene
}

function captionOf(scene: HTMLElement): string {
  return scene.querySelector('.dog-scene__caption')?.textContent.trim() ?? ''
}

function groupNamed(label: string): HTMLElement {
  const group = [...document.querySelectorAll<HTMLElement>('[role="group"]')].find(
    (candidate) => candidate.querySelector('.chip-group__label')?.textContent.trim() === label,
  )
  if (!group) {
    throw new Error(`Keine Gruppe mit dem Namen ${label}`)
  }
  return group
}

function groupNames(): string[] {
  return [...document.querySelectorAll('.chip-group__label')].map((label) =>
    label.textContent.trim(),
  )
}

interface Frames {
  run: (time: number) => void
  waiting: () => number
}

function stubFrames(): Frames {
  const queue = new Map<number, FrameRequestCallback>()
  let handle = 0
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    handle += 1
    queue.set(handle, callback)
    return handle
  })
  vi.stubGlobal('cancelAnimationFrame', (cancelled: number) => {
    queue.delete(cancelled)
  })
  return {
    run: (time) => {
      const callbacks = [...queue.values()]
      queue.clear()
      for (const callback of callbacks) {
        callback(time)
      }
    },
    waiting: () => queue.size,
  }
}

function stubMotion(reduced: boolean): { change: (matches: boolean) => void } {
  const list = new EventTarget()
  const query = Object.assign(list, {
    matches: reduced,
    media: '',
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
  })
  vi.stubGlobal('matchMedia', () => query)
  return {
    change: (matches) => {
      list.dispatchEvent(Object.assign(new Event('change'), { matches }))
    },
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Szene auf der Startseite', () => {
  it('ist aus, bis man sie einschaltet', async () => {
    useSceneRenderer(fakeRenderer())
    const harness = await createHarness({ dogs: ['Bruno'] })
    await harness.mountApp()

    expect(document.querySelector('.dog-scene')).toBeNull()
    expect(useCharacterStore().enabled).toBe(false)

    await harness.router.push('/mehr/aussehen')
    await settle()
    const toggle = document.querySelector<HTMLElement>('[role="switch"]')
    expect(toggle?.textContent).toContain('Auf der Startseite zeigen')
    expect(toggle?.getAttribute('aria-checked')).toBe('false')
    toggle?.click()
    await settle()
    expect(toggle?.getAttribute('aria-checked')).toBe('true')
    expect(await harness.layer.settings.get(sceneEnabledKey)).toBe(true)

    await harness.router.push('/')
    await settle()
    expect(sceneOf('Bruno auf der Wiese')).toBeTruthy()

    await harness.router.push('/mehr')
    await settle()
    expect(document.querySelector('a[href="/mehr/aussehen"]')?.textContent).toContain(
      'Hund Charakter',
    )
  })

  it('beschreibt den Hund in Worten, wenn das Gerät keine 3D Ansicht kann', async () => {
    const harness = await createHarness()
    await harness.layer.settings.set(sceneEnabledKey, true)
    await mountWithScene(harness)
    const scene = sceneOf('Bruno auf der Wiese')

    expect(scene.textContent).toContain('Die bewegte Ansicht läuft auf diesem Gerät nicht.')
    expect(scene.textContent).toContain('Bruno ist ')
    expect(() => buttonNamed('Streicheln', scene)).toThrow()
    expect(buttonNamed('Aussehen ändern', scene).getAttribute('href')).toContain('/mehr/aussehen/')
    expect(scene.querySelector('canvas')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('zeigt, was der Hund tut, und reagiert auf Streicheln, Ball und Leckerli', async () => {
    const renderer = fakeRenderer()
    useSceneRenderer(renderer)
    const frames = stubFrames()
    const harness = await createHarness()
    await harness.layer.settings.set(sceneEnabledKey, true)
    await mountWithScene(harness)
    const scene = sceneOf('Bruno auf der Wiese')

    expect(scene.querySelector('.dog-scene__frame')?.getAttribute('data-status')).toBe('ready')
    expect(captionOf(scene)).toBe('Bruno schaut sich um.')
    expect(scene.querySelector('[role="status"]')?.textContent).toBe('')
    expect(renderer.setSize).toHaveBeenCalled()
    expect(frames.waiting()).toBe(1)

    await click('Streicheln', scene)
    expect(captionOf(scene)).toBe('Bruno freut sich über dich.')
    expect(scene.querySelector('[role="status"]')?.textContent).toBe('Bruno freut sich über dich.')
    await click('Ball werfen', scene)
    expect(captionOf(scene)).toBe('Bruno flitzt dem Ball hinterher.')
    await click('Leckerli', scene)
    expect(captionOf(scene)).toBe('Bruno schnappt sich das Leckerli.')
    scene.querySelector('canvas')?.click()
    await settle()
    expect(captionOf(scene)).toBe('Bruno freut sich über dich.')

    const link = buttonNamed('Aussehen ändern', scene)
    expect(link.getAttribute('href')).toBe(`/mehr/aussehen/${harness.dogs[0]?.id ?? ''}`)
  })

  it('zeichnet höchstens dreißig Bilder je Sekunde und ruht im Hintergrund', async () => {
    const renderer = fakeRenderer()
    useSceneRenderer(renderer)
    const frames = stubFrames()
    const harness = await createHarness()
    await harness.layer.settings.set(sceneEnabledKey, true)
    await mountWithScene(harness)
    const drawn = (): number => renderer.render.mock.calls.length
    const start = drawn()

    frames.run(1000)
    expect(drawn()).toBe(start)
    frames.run(1010)
    expect(drawn()).toBe(start)
    frames.run(1045)
    expect(drawn()).toBe(start + 1)

    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    frames.run(1100)
    expect(drawn()).toBe(start + 1)
    Object.defineProperty(document, 'hidden', { value: false, configurable: true })
    frames.run(5000)
    expect(drawn()).toBe(start + 1)
    frames.run(5040)
    expect(drawn()).toBe(start + 2)
    expect(frames.waiting()).toBe(1)
  })

  it('schaltet auf langsamen Geräten erst die Schatten ab und zeichnet dann seltener', async () => {
    const renderer = fakeRenderer()
    useSceneRenderer(renderer)
    const frames = stubFrames()
    const harness = await createHarness()
    await harness.layer.settings.set(sceneEnabledKey, true)
    await mountWithScene(harness)
    let clock = 0
    vi.spyOn(performance, 'now').mockImplementation(() => {
      clock += 50
      return clock
    })
    const drawn = (): number => renderer.render.mock.calls.length

    frames.run(1000)
    for (let step = 1; step <= 6; step += 1) {
      frames.run(1000 + step * 40)
    }
    expect(renderer.setPixelRatio).toHaveBeenLastCalledWith(1)
    for (let step = 7; step <= 12; step += 1) {
      frames.run(1000 + step * 40)
    }
    const before = drawn()
    frames.run(1000 + 13 * 40)
    expect(drawn()).toBe(before)
    frames.run(1000 + 16 * 40)
    expect(drawn()).toBe(before + 1)
  })

  it('hält mit Pause an, merkt sich das und spielt auf Wunsch weiter', async () => {
    useSceneRenderer(fakeRenderer())
    const frames = stubFrames()
    const harness = await createHarness()
    await harness.layer.settings.set(sceneEnabledKey, true)
    await mountWithScene(harness)
    const scene = sceneOf('Bruno auf der Wiese')

    await click('Pause', scene)
    expect(await harness.layer.settings.get(scenePausedKey)).toBe(true)
    expect(frames.waiting()).toBe(0)
    expect(buttonNamed('Weiterspielen', scene)).toBeTruthy()

    await click('Leckerli', scene)
    expect(captionOf(scene)).toBe('Bruno schnappt sich das Leckerli.')

    await click('Weiterspielen', scene)
    expect(await harness.layer.settings.get(scenePausedKey)).toBe(false)
    expect(frames.waiting()).toBe(1)
  })

  it('steht still, wenn weniger Bewegung gewünscht ist', async () => {
    const renderer = fakeRenderer()
    useSceneRenderer(renderer)
    const frames = stubFrames()
    const motion = stubMotion(true)
    const harness = await createHarness()
    await harness.layer.settings.set(sceneEnabledKey, true)
    await mountWithScene(harness)
    const scene = sceneOf('Bruno auf der Wiese')

    expect(frames.waiting()).toBe(0)
    expect(renderer.render).toHaveBeenCalled()
    expect(() => buttonNamed('Pause', scene)).toThrow()
    await click('Streicheln', scene)
    expect(captionOf(scene)).toBe('Bruno freut sich über dich.')

    motion.change(false)
    await settle()
    expect(frames.waiting()).toBe(1)
    expect(buttonNamed('Pause', scene)).toBeTruthy()
  })

  it('begrüßt mit Freude, wenn es heute schon einen guten Moment gab', async () => {
    useSceneRenderer(fakeRenderer())
    stubFrames()
    const harness = await createHarness()
    await harness.layer.settings.set(sceneEnabledKey, true)
    await harness.layer.moments.create({ dogId: harness.dogs[0]?.id ?? '', text: 'Blick zu mir' })
    await mountWithScene(harness)

    expect(captionOf(sceneOf('Bruno auf der Wiese'))).toBe('Bruno freut sich über dich.')
  })

  it('räumt beim Verlassen der Seite auf', async () => {
    const renderer = fakeRenderer()
    useSceneRenderer(renderer)
    const frames = stubFrames()
    const harness = await createHarness()
    await harness.layer.settings.set(sceneEnabledKey, true)
    await mountWithScene(harness)

    await harness.router.push('/mehr')
    await settle()
    expect(renderer.dispose).toHaveBeenCalledOnce()
    expect(frames.waiting()).toBe(0)
  })
})

describe('Aussehen gestalten', () => {
  it('führt von der Hundeliste zum Gestalter', async () => {
    const harness = await createHarness()
    await harness.mountApp('/mehr/hunde')

    const link = buttonNamed('Aussehen von Bruno gestalten')
    expect(link.getAttribute('href')).toBe(`/mehr/aussehen/${harness.dogs[0]?.id ?? ''}`)
  })

  it('zeigt jede Auswahl und die zweite Farbe nur mit Zeichnung', async () => {
    const harness = await createHarness()
    const dogId = harness.dogs[0]?.id ?? ''
    await harness.layer.dogLooks.setForDog(dogId, sampleLook)
    await mountWithScene(harness, '/mehr/aussehen')

    expect(document.querySelector('h1')?.textContent).toBe('So sieht Bruno aus')
    expect(groupNames()).toEqual([
      'Größe',
      'Fellfarbe',
      'Zeichnung',
      'Ohren',
      'Rute',
      'Schnauze',
      'Fell',
      'Halsband',
      'Dazu',
    ])
    expect(buttonNamed('Schlappohren', groupNamed('Ohren')).getAttribute('aria-pressed')).toBe(
      'true',
    )

    await click('Socken', groupNamed('Zeichnung'))
    expect(groupNames()).toContain('Zweite Farbe')
  })

  it('zeigt die Wahl sofort und speichert sie für den Hund', async () => {
    const renderer = fakeRenderer()
    useSceneRenderer(renderer)
    stubFrames()
    const harness = await createHarness()
    const dogId = harness.dogs[0]?.id ?? ''
    await harness.layer.dogLooks.setForDog(dogId, sampleLook)
    await mountWithScene(harness, `/mehr/aussehen/${dogId}`)
    const scene = sceneOf('So sieht Bruno aus')
    const drawn = renderer.render.mock.calls.length

    expect(captionOf(scene)).toBe('Bruno ist mittelgroß. Fell in Gold, Schlappohren, Rute lang.')
    expect(scene.querySelector('.dog-scene__actions')).toBeNull()

    await click('Stehohren', groupNamed('Ohren'))
    await click('Schleife', groupNamed('Dazu'))
    await click('Stehohren', groupNamed('Ohren'))
    expect(captionOf(scene)).toBe(
      'Bruno ist mittelgroß. Fell in Gold, Stehohren, Rute lang, Schleife.',
    )
    expect(renderer.render.mock.calls.length).toBeGreaterThan(drawn)
    expect((await harness.layer.dogLooks.forDog(dogId))?.ears).toBe('floppy')

    await click('Aussehen speichern')
    const stored = await harness.layer.dogLooks.forDog(dogId)
    expect(stored).toMatchObject({ ears: 'upright', extra: 'bow', coat: 'gold' })
    expect(document.body.textContent).toContain('Aussehen gespeichert')
    expect(useCharacterStore().isCustom(dogId)).toBe(true)
  })

  it('würfelt ein neues Aussehen, das erst mit Speichern bleibt', async () => {
    const harness = await createHarness()
    const dogId = harness.dogs[0]?.id ?? ''
    await mountWithScene(harness, '/mehr/aussehen')
    const scene = sceneOf('So sieht Bruno aus')
    const seen = new Set([scene.textContent])

    for (let round = 0; round < 4; round += 1) {
      await click('Würfeln')
      seen.add(scene.textContent)
    }
    expect(seen.size).toBeGreaterThan(2)
    expect(useCharacterStore().isCustom(dogId)).toBe(false)
    expect(await harness.layer.dogLooks.list()).toEqual([])
  })

  it('sagt, was hilft, wenn das Speichern scheitert', async () => {
    const harness = await createHarness()
    vi.spyOn(harness.layer.dogLooks, 'setForDog').mockRejectedValue(new Error('voll'))
    await mountWithScene(harness, '/mehr/aussehen')

    await click('Aussehen speichern')
    expect(document.querySelector('[role="alert"]')?.textContent.trim()).toBe(
      'Das hat nicht geklappt. Deine Daten sind noch da. Versuch es gleich nochmal.',
    )
  })

  it('sagt ruhig, wenn es den Hund nicht gibt', async () => {
    const harness = await createHarness()
    await harness.mountApp('/mehr/aussehen/unbekannt')

    expect(document.body.textContent).toContain('Diesen Hund gibt es hier nicht.')
    expect(document.querySelector('.dog-scene')).toBeNull()
  })

  it('gibt jedem Hund ohne eigene Wahl ein festes Aussehen', async () => {
    const harness = await createHarness({ dogs: ['Bruno', 'Mila'] })
    await mountWithScene(harness)
    const store = useCharacterStore()
    const [bruno, mila] = harness.dogs.map((dog) => dog.id)

    expect(store.lookFor(bruno ?? '')).toEqual(store.lookFor(bruno ?? ''))
    expect(store.lookFor(bruno ?? '')).not.toEqual(store.lookFor(mila ?? ''))
    await store.save(mila ?? '', sampleLook)
    await settle()
    expect(store.lookFor(mila ?? '')).toEqual(sampleLook)
    expect(store.paused).toBe(false)
  })
})
