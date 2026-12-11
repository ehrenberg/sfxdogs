import { DirectionalLight, Mesh } from 'three'
import type { Object3D } from 'three'
import { describe, expect, it, vi } from 'vitest'
import { firstStep, homeSpot } from '@/features/charakter/domain/behaviour'
import type { BehaviourKind, Step } from '@/features/charakter/domain/behaviour'
import { lookTraits, optionsFor, withTrait } from '@/features/charakter/domain/look'
import type { Look } from '@/features/charakter/domain/look'
import { readPalette } from '@/features/charakter/domain/palette'
import { restPose } from '@/features/charakter/domain/pose'
import { seededRandom } from '@/features/charakter/domain/random'
import { applyPose, buildDog } from '@/features/charakter/scene/dogModel'
import { createStage, maxPixelRatio } from '@/features/charakter/scene/stage'
import type { StageRenderer } from '@/features/charakter/scene/stage'
import { createWebglRenderer, rendererFactory } from '@/features/charakter/scene/webgl'
import { animateWorld, buildWorld, skyFor } from '@/features/charakter/scene/world'

const palette = readPalette(() => '#808080')

const plain: Look = {
  size: 'medium',
  coat: 'gold',
  secondCoat: 'white',
  pattern: 'plain',
  ears: 'floppy',
  tail: 'long',
  snout: 'medium',
  fur: 'short',
  collar: 'none',
  extra: 'none',
}

function meshCount(root: Object3D): number {
  let count = 0
  root.traverse((child) => {
    count += child instanceof Mesh ? 1 : 0
  })
  return count
}

function fakeRenderer() {
  return {
    setPixelRatio: vi.fn<(ratio: number) => void>(),
    setSize: vi.fn<(width: number, height: number, updateStyle: boolean) => void>(),
    render: vi.fn<StageRenderer['render']>(),
    dispose: vi.fn<() => void>(),
  }
}

describe('Hundemodell', () => {
  it('baut für jede Auswahl ein Modell und räumt es wieder ab', () => {
    for (const trait of lookTraits) {
      for (const option of optionsFor(trait)) {
        const rig = buildDog(withTrait(plain, trait, option.value), palette)
        expect(meshCount(rig.root)).toBeGreaterThan(12)
        rig.dispose()
      }
    }
  })

  it('zeigt Zeichnung, Halsband und Extras als zusätzliche Teile', () => {
    const base = meshCount(buildDog(plain, palette).root)
    for (const [trait, value] of [
      ['pattern', 'belly'],
      ['pattern', 'patches'],
      ['pattern', 'spots'],
      ['collar', 'dusk'],
      ['extra', 'bandana'],
      ['extra', 'harness'],
      ['extra', 'bow'],
      ['fur', 'fluffy'],
    ] as const) {
      expect(meshCount(buildDog(withTrait(plain, trait, value), palette).root)).toBeGreaterThan(
        base,
      )
    }
  })

  it('färbt bei Socken die Pfoten in der zweiten Farbe', () => {
    const materialsOf = (look: Look): number => {
      const seen = new Set<unknown>()
      buildDog(look, palette).legs.frontLeft.traverse((child) => {
        if (child instanceof Mesh) {
          seen.add(child.material)
        }
      })
      return seen.size
    }
    expect(materialsOf(plain)).toBe(1)
    expect(materialsOf({ ...plain, pattern: 'socks' })).toBe(2)
  })

  it('biegt Knie und Rute mit der Bewegung', () => {
    const rig = buildDog(plain, palette)
    applyPose(rig, { ...restPose, frontLeft: 0.5, frontRight: -0.5, tailWag: 0.4 })
    expect(rig.knees.frontLeft.rotation.x).toBeGreaterThan(0)
    expect(rig.knees.frontRight.rotation.x).toBe(0)
    expect(rig.tailSegments.length).toBeGreaterThan(3)
    expect(rig.tailSegments[0]?.rotation.y).toBe(0)
    expect(rig.tailSegments[2]?.rotation.y).toBeGreaterThan(0)
    applyPose(rig, { ...restPose, sit: 1 })
    expect(rig.knees.backLeft.rotation.x).toBeGreaterThan(0.3)
  })

  it('macht kleine Hunde kleiner als große', () => {
    const small = buildDog({ ...plain, size: 'small' }, palette)
    const large = buildDog({ ...plain, size: 'large' }, palette)
    expect(small.root.scale.x).toBeLessThan(large.root.scale.x)
    expect(small.tilt.position.y).toBeLessThan(large.tilt.position.y)
  })

  it('setzt eine Pose auf die Gelenke', () => {
    const rig = buildDog(plain, palette)
    applyPose(rig, restPose)
    const standing = rig.tilt.position.y
    expect(rig.tongue.visible).toBe(false)
    applyPose(rig, {
      ...restPose,
      x: 1,
      z: -1,
      heading: 0.5,
      sit: 1,
      mouth: 1,
      blink: 1,
      tailWag: 0.4,
      earLift: 1,
      headYaw: 0.3,
    })
    expect(rig.root.position.x).toBe(1)
    expect(rig.root.position.z).toBe(-1)
    expect(rig.root.rotation.y).toBe(0.5)
    expect(rig.tilt.position.y).toBeLessThan(standing)
    expect(rig.tilt.rotation.x).toBeLessThan(0)
    expect(rig.legs.backLeft.rotation.x).toBeLessThan(-1)
    expect(rig.tongue.visible).toBe(true)
    expect(rig.eyes[0].scale.y).toBeLessThan(0.5)
    expect(rig.tail.rotation.y).toBe(0.4)
    expect(rig.ears[0].rotation.z).toBe(-rig.ears[1].rotation.z)
    applyPose(rig, { ...restPose, crouch: 1 })
    expect(rig.tilt.position.y).toBeLessThan(0.4)
  })
})

describe('Welt', () => {
  it('wählt den Himmel nach der Uhrzeit', () => {
    expect([3, 7, 12, 19, 22].map(skyFor)).toEqual(['night', 'morning', 'day', 'evening', 'night'])
  })

  it('zeigt nachts keinen Schmetterling und keine Wolken', () => {
    const day = buildWorld(palette, 'day')
    const night = buildWorld(palette, 'night')
    expect(day.butterfly.visible).toBe(true)
    expect(night.butterfly.visible).toBe(false)
    expect(night.clouds.visible).toBe(false)
    expect(meshCount(night.scene)).toBeGreaterThan(meshCount(day.scene))
    day.dispose()
    night.dispose()
  })

  it('bewegt Schatten, Ball und Funken mit dem Verhalten', () => {
    const world = buildWorld(palette, 'day')
    const fetching: Step = {
      kind: 'fetch',
      duration: 2,
      from: homeSpot,
      to: { x: 2, z: 0.4 },
      heading: 0,
    }
    animateWorld(world, fetching, 0.5, 3, { x: 0.5, z: 0.4 })
    expect(world.shadow.position.x).toBe(0.5)
    expect(world.ball.position.y).toBeGreaterThan(0.2)
    expect(world.sparkles.every((sparkle) => !sparkle.visible)).toBe(true)
    animateWorld(world, fetching, 2, 4, { x: 2, z: 0.4 })
    expect(world.ball.position.x).toBeCloseTo(2)
    expect(world.ball.position.y).toBeCloseTo(0.11)

    for (const kind of ['happy', 'dig', 'nap'] as const) {
      animateWorld(world, { ...firstStep(), kind }, 0.4, 5, homeSpot)
      expect(world.sparkles.every((sparkle) => sparkle.visible)).toBe(true)
    }
    animateWorld(world, firstStep(), 0.4, 6, homeSpot)
    expect(world.sparkles.some((sparkle) => sparkle.visible)).toBe(false)
  })
})

describe('Bühne', () => {
  function stageWith(view: 'meadow' | 'portrait', still = false, goodMomentsToday = 0) {
    const renderer = fakeRenderer()
    const seen: BehaviourKind[] = []
    const stage = createStage({
      view,
      look: plain,
      palette,
      hour: 12,
      goodMomentsToday,
      random: seededRandom('buehne'),
      renderer,
      still,
      onBehaviour: (kind) => seen.push(kind),
    })
    return { stage, renderer, seen }
  }

  it('zeichnet die Wiese, meldet jedes neue Verhalten einmal und räumt auf', () => {
    const { stage, renderer, seen } = stageWith('meadow', false, 2)
    stage.frame(0)
    stage.frame(0.05)
    expect(renderer.render).toHaveBeenCalledTimes(2)
    expect(seen).toEqual(['happy'])
    for (let frame = 0; frame < 600; frame += 1) {
      stage.frame(0.05)
    }
    expect(new Set(seen).size).toBeGreaterThan(2)
    stage.act('ball')
    expect(seen.at(-1)).toBe('fetch')
    stage.dispose()
    expect(renderer.dispose).toHaveBeenCalledOnce()
  })

  it('passt Größe und Blickwinkel an und begrenzt die Pixeldichte', () => {
    const { stage, renderer } = stageWith('meadow')
    stage.resize(390, 244, 3)
    expect(renderer.setPixelRatio).toHaveBeenCalledWith(maxPixelRatio)
    expect(renderer.setSize).toHaveBeenCalledWith(390, 244, false)
    stage.resize(300, 400, 1)
    expect(renderer.setPixelRatio).toHaveBeenLastCalledWith(1)
    stage.resize(300, 0, 1)
    expect(renderer.render).toHaveBeenCalledTimes(3)
  })

  it('steht ohne Bewegung still und zeigt nach einer Aktion deren Mitte', () => {
    const { stage, seen } = stageWith('meadow', true)
    stage.frame(1)
    stage.frame(1)
    expect(seen).toEqual(['idle'])
    stage.act('treat')
    expect(seen).toEqual(['idle', 'treat'])
    stage.setStill(false)
    stage.frame(0.05)
    expect(seen).toEqual(['idle', 'treat'])
  })

  it('spart auf langsamen Geräten Schatten und Pixel', () => {
    const lit: boolean[] = []
    const renderer = fakeRenderer()
    renderer.render.mockImplementation((scene) => {
      scene.traverse((child) => {
        if (child instanceof DirectionalLight) {
          lit.push(child.castShadow)
        }
      })
    })
    const stage = createStage({
      view: 'meadow',
      look: plain,
      palette,
      hour: 12,
      goodMomentsToday: 0,
      random: seededRandom('sparen'),
      renderer,
      still: false,
      onBehaviour: () => undefined,
    })
    stage.resize(390, 244, 3)
    expect(lit.at(-1)).toBe(true)
    stage.simplify()
    expect(lit.at(-1)).toBe(false)
    expect(renderer.setPixelRatio).toHaveBeenLastCalledWith(1)
    stage.resize(390, 244, 3)
    expect(renderer.setPixelRatio).toHaveBeenLastCalledWith(1)
  })

  it('folgt dem Hund mit der Kamera ein Stück', () => {
    const cameras: number[] = []
    const renderer = fakeRenderer()
    renderer.render.mockImplementation((_scene, camera) => {
      cameras.push(camera.position.x)
    })
    const stage = createStage({
      view: 'meadow',
      look: plain,
      palette,
      hour: 12,
      goodMomentsToday: 0,
      random: seededRandom('kamera'),
      renderer,
      still: false,
      onBehaviour: () => undefined,
    })
    for (let frame = 0; frame < 900; frame += 1) {
      stage.frame(0.05)
    }
    expect(Math.max(...cameras)).toBeGreaterThan(0.1)
    expect(Math.min(...cameras)).toBeLessThan(-0.1)
    expect(Math.max(...cameras.map(Math.abs))).toBeLessThan(1)
  })

  it('dreht im Porträt nur das Modell und tauscht das Aussehen', () => {
    const { stage, renderer, seen } = stageWith('portrait')
    stage.frame(0.5)
    stage.setLook({ ...plain, ears: 'upright' })
    stage.setStill(true)
    stage.frame(0.5)
    expect(renderer.render).toHaveBeenCalledTimes(4)
    expect(seen).toEqual([])
    stage.dispose()
  })
})

describe('WebGL', () => {
  it('meldet fehlendes WebGL als null', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(createWebglRenderer(document.createElement('canvas'))).toBeNull()
    expect(rendererFactory.create).toBe(createWebglRenderer)
    vi.restoreAllMocks()
  })
})
