import {
  CylinderGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  Scene,
} from 'three'
import type { Camera } from 'three'
import { greetingStep, moodFor } from '../domain/behaviour'
import type { BehaviourKind, Point, UserAction } from '../domain/behaviour'
import { Director } from '../domain/director'
import type { Frame } from '../domain/director'
import type { Look } from '../domain/look'
import type { Palette } from '../domain/palette'
import { restPose } from '../domain/pose'
import type { Random } from '../domain/random'
import { applyPose, buildDog } from './dogModel'
import type { DogRig } from './dogModel'
import { animateWorld, buildWorld, skyFor, sunLight } from './world'

export interface StageRenderer {
  setPixelRatio: (ratio: number) => void
  setSize: (width: number, height: number, updateStyle: boolean) => void
  render: (scene: Scene, camera: Camera) => void
  dispose: () => void
}

export type StageView = 'meadow' | 'portrait'

export interface StageOptions {
  view: StageView
  look: Look
  palette: Palette
  hour: number
  goodMomentsToday: number
  random: Random
  renderer: StageRenderer
  still: boolean
  onBehaviour: (kind: BehaviourKind) => void
}

export interface Stage {
  frame: (seconds: number) => void
  act: (action: UserAction) => void
  setLook: (look: Look) => void
  setStill: (still: boolean) => void
  resize: (width: number, height: number, pixelRatio: number) => void
  simplify: () => void
  dispose: () => void
}

export const maxPixelRatio = 2
export const turnsPerSecond = 0.08
export const cameraFollow = 0.6
export const cameraHeight = 2.3
export const cameraDistance = 5.9

interface Backdrop {
  scene: Scene
  dispose: () => void
}

function buildStudio(palette: Palette): Backdrop {
  const scene = new Scene()
  scene.background = new Color(palette.studio)
  scene.add(new HemisphereLight(palette.cloud, palette.grassDeep, 2.2))
  scene.add(sunLight(palette.light, 2.2))
  const geometry = new CylinderGeometry(0.95, 1.05, 0.16, 36)
  const material = new MeshLambertMaterial({ color: palette.grass })
  const pedestal = new Mesh(geometry, material)
  pedestal.position.y = -0.08
  pedestal.receiveShadow = true
  scene.add(pedestal)
  return {
    scene,
    dispose: () => {
      geometry.dispose()
      material.dispose()
    },
  }
}

export function createStage(options: StageOptions): Stage {
  const { view, palette, renderer } = options
  const world = view === 'meadow' ? buildWorld(palette, skyFor(options.hour)) : null
  const backdrop: Backdrop = world ?? buildStudio(palette)
  const scene = backdrop.scene
  const camera = new PerspectiveCamera(32, 1, 0.1, 80)

  function aim(dog: Point): void {
    if (view === 'portrait') {
      camera.position.set(0, 1.3, 4)
      camera.lookAt(0, 0.66, 0)
      return
    }
    const focus = { x: dog.x * cameraFollow, z: dog.z * cameraFollow }
    camera.position.set(focus.x * 0.5, cameraHeight, focus.z + cameraDistance)
    camera.lookAt(focus.x, 0.45, focus.z)
  }

  const director = new Director(
    options.random,
    moodFor(options.hour),
    greetingStep(options.goodMomentsToday),
  )
  let rig: DogRig = buildDog(options.look, palette)
  scene.add(rig.root)
  let still = options.still
  let clock = 0
  let announced: BehaviourKind | null = null
  let simple = false
  const origin: Point = { x: 0, z: 0 }

  function announce(kind: BehaviourKind): void {
    if (kind !== announced) {
      announced = kind
      options.onBehaviour(kind)
    }
  }

  function draw(frame: Frame | null): void {
    aim(frame === null ? origin : { x: frame.pose.x, z: frame.pose.z })
    if (frame === null) {
      applyPose(rig, { ...restPose, heading: 0.6 + clock * turnsPerSecond * Math.PI * 2 })
    } else {
      applyPose(rig, frame.pose)
      if (world !== null) {
        animateWorld(world, frame.step, frame.time, clock, { x: frame.pose.x, z: frame.pose.z })
      }
      announce(frame.step.kind)
    }
    renderer.render(scene, camera)
  }

  function frame(seconds: number): void {
    if (still) {
      draw(view === 'portrait' ? null : director.still())
      return
    }
    clock += Math.max(0, seconds)
    draw(view === 'portrait' ? null : director.advance(seconds))
  }

  return {
    frame,
    act: (action) => {
      director.act(action)
      frame(0)
    },
    setLook: (look) => {
      scene.remove(rig.root)
      rig.dispose()
      rig = buildDog(look, palette)
      scene.add(rig.root)
      frame(0)
    },
    setStill: (value) => {
      still = value
      frame(0)
    },
    simplify: () => {
      simple = true
      scene.traverse((child) => {
        if (child instanceof DirectionalLight) {
          child.castShadow = false
        }
      })
      renderer.setPixelRatio(1)
      frame(0)
    },
    resize: (width, height, pixelRatio) => {
      renderer.setPixelRatio(simple ? 1 : Math.min(maxPixelRatio, pixelRatio))
      renderer.setSize(width, height, false)
      camera.aspect = width / Math.max(1, height)
      camera.updateProjectionMatrix()
      frame(0)
    },
    dispose: () => {
      rig.dispose()
      backdrop.dispose()
      renderer.dispose()
    },
  }
}
