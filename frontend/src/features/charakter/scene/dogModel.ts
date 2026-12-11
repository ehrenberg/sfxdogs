import {
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
} from 'three'
import type { BufferGeometry, Material } from 'three'
import type { Look } from '../domain/look'
import type { Palette } from '../domain/palette'
import type { Pose } from '../domain/pose'

export const legNames = ['frontLeft', 'frontRight', 'backLeft', 'backRight'] as const
export type LegName = (typeof legNames)[number]

export interface DogRig {
  root: Group
  tilt: Group
  head: Group
  jaw: Group
  tail: Group
  tailSegments: Group[]
  tailCurve: number
  ears: [Group, Group]
  eyes: [Group, Group]
  tongue: Mesh
  legs: Record<LegName, Group>
  knees: Record<LegName, Group>
  standHeight: number
  dispose: () => void
}

const sizeScale: Readonly<Record<Look['size'], number>> = { small: 0.78, medium: 1, large: 1.2 }
const legLength: Readonly<Record<Look['size'], number>> = { small: 0.26, medium: 0.36, large: 0.42 }
const snoutLength: Readonly<Record<Look['snout'], number>> = {
  short: 0.09,
  medium: 0.17,
  long: 0.26,
}

const chestRadius = 0.28
const hipRadius = 0.25
const torsoLength = 0.42
const legTop = -0.12
const pawHeight = 0.045
const headRadius = 0.23
const neckRadius = 0.135
const neckLean = 0.65
const neckBase = { y: 0.17, z: 0.3 }
const smooth = 24

interface Kit {
  coat: Material
  second: Material
  dark: Material
  nose: Material
  white: Material
  glint: Material
  inner: Material
  collar: Material
  accent: Material
  tag: Material
  track: <Item extends BufferGeometry>(geometry: Item) => Item
}

function part(geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0): Mesh {
  const mesh = new Mesh(geometry, material)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  return mesh
}

function pair<Item>(make: (side: 1 | -1) => Item): [Item, Item] {
  return [make(1), make(-1)]
}

function ball(kit: Kit, radius: number, material: Material, x = 0, y = 0, z = 0): Mesh {
  return part(kit.track(new SphereGeometry(radius, smooth, 18)), material, x, y, z)
}

interface Leg {
  hip: Group
  knee: Group
}

function buildLeg(kit: Kit, look: Look, x: number, z: number, back: boolean): Leg {
  const length = legLength[look.size]
  const half = length / 2
  const lower = look.pattern === 'socks' ? kit.second : kit.coat
  const thick = look.fur === 'fluffy' ? 1.15 : 1
  const hip = new Group()
  hip.position.set(x, legTop, z)

  const thigh = ball(kit, back ? 0.125 : 0.105, kit.coat, 0, 0.02, back ? -0.02 : 0)
  thigh.scale.set(0.85 * thick, 1.1, back ? 1.25 : 1)
  hip.add(thigh)
  const upper = part(kit.track(new CapsuleGeometry(0.08, half, 6, 14)), kit.coat, 0, -half / 2, 0)
  upper.scale.set(thick, 1, thick)
  hip.add(upper)

  const knee = new Group()
  knee.position.set(0, -half, 0)
  hip.add(knee)
  const shin = part(kit.track(new CapsuleGeometry(0.062, half, 6, 14)), lower, 0, -half / 2, 0)
  shin.scale.set(thick, 1, thick)
  knee.add(shin)
  const paw = ball(kit, 0.085, lower, 0, -half, 0.035)
  paw.scale.set(1.05, 0.6, 1.35)
  knee.add(paw)
  for (const toe of [-0.048, 0, 0.048]) {
    const pad = ball(kit, 0.036, lower, toe, -half - 0.012, 0.115)
    pad.scale.set(1, 0.75, 1.1)
    knee.add(pad)
  }
  return { hip, knee }
}

function buildEar(kit: Kit, look: Look, side: 1 | -1): Group {
  const ear = new Group()
  ear.position.set(side * headRadius * 0.66, headRadius * 0.6, -0.03)
  const material = look.pattern === 'patches' && side === 1 ? kit.second : kit.coat
  if (look.ears === 'floppy') {
    const flap = ball(kit, 0.115, material, side * 0.07, -0.17, 0.01)
    flap.scale.set(0.38, 1.45, 0.9)
    flap.rotation.z = side * -0.2
    const root = ball(kit, 0.07, material, side * 0.03, -0.02, 0)
    ear.add(flap, root)
    return ear
  }
  const tipped = look.ears === 'tipped'
  const height = tipped ? 0.15 : 0.24
  const outer = part(
    kit.track(new ConeGeometry(0.095, height, 18)),
    material,
    0,
    height / 2 - 0.02,
    0,
  )
  outer.scale.set(1, 1, 0.55)
  outer.rotation.z = side * -0.22
  const inside = part(
    kit.track(new ConeGeometry(0.058, height * 0.7, 14)),
    kit.inner,
    side * 0.004,
    height / 2 - 0.035,
    0.03,
  )
  inside.scale.set(1, 1, 0.3)
  inside.rotation.z = side * -0.22
  inside.castShadow = false
  ear.add(outer, inside)
  if (tipped) {
    const fold = part(
      kit.track(new ConeGeometry(0.07, 0.13, 14)),
      material,
      side * 0.03,
      0.12,
      0.06,
    )
    fold.scale.set(1, 1, 0.5)
    fold.rotation.set(1.95, 0, side * -0.22)
    ear.add(fold)
  }
  return ear
}

interface TailShape {
  radii: readonly number[]
  step: number
  curve: number
}

function tailShape(look: Look): TailShape {
  const thick = look.fur === 'fluffy' ? 1.45 : 1
  const scaled = (radii: readonly number[]): number[] => radii.map((radius) => radius * thick)
  switch (look.tail) {
    case 'short':
      return { radii: scaled([0.06, 0.05]), step: 0.06, curve: 0.2 }
    case 'curled':
      return { radii: scaled([0.05, 0.048, 0.044, 0.04, 0.034, 0.028]), step: 0.075, curve: 0.72 }
    case 'bushy':
      return { radii: scaled([0.06, 0.09, 0.105, 0.1, 0.08, 0.05]), step: 0.085, curve: 0.14 }
    case 'long':
      return { radii: scaled([0.045, 0.042, 0.038, 0.034, 0.03, 0.024]), step: 0.085, curve: 0.12 }
  }
}

interface Tail {
  root: Group
  segments: Group[]
  curve: number
}

function buildTail(kit: Kit, look: Look): Tail {
  const shape = tailShape(look)
  const root = new Group()
  root.rotation.order = 'YXZ'
  const segments: Group[] = []
  let parent = root
  shape.radii.forEach((radius, index) => {
    const segment = new Group()
    segment.position.y = index === 0 ? 0 : shape.step
    segment.rotation.x = shape.curve
    const last = index === shape.radii.length - 1
    const material =
      last && look.pattern !== 'plain' && look.tail !== 'short' ? kit.second : kit.coat
    const piece = ball(kit, radius, material, 0, shape.step / 2, 0)
    piece.scale.set(1, Math.max(1, (shape.step * 1.3) / radius), 1)
    segment.add(piece)
    parent.add(segment)
    segments.push(segment)
    parent = segment
  })
  return { root, segments, curve: shape.curve }
}

function addPattern(kit: Kit, look: Look, torso: Group, head: Group): void {
  if (look.pattern === 'belly') {
    const bib = ball(kit, 0.21, kit.second, 0, -0.05, torsoLength / 2 + 0.13)
    bib.scale.set(0.85, 1, 0.72)
    const belly = part(kit.track(new CapsuleGeometry(0.19, torsoLength, 6, 16)), kit.second)
    belly.position.set(0, -0.085, 0)
    belly.rotation.x = Math.PI / 2
    belly.scale.set(0.9, 1, 1)
    torso.add(bib, belly)
  }
  if (look.pattern === 'patches') {
    const patches: readonly (readonly [number, number, number, number])[] = [
      [0.17, 0.13, 0.16, 0.17],
      [-0.2, 0.06, -0.16, 0.16],
      [0.03, 0.19, -0.22, 0.14],
      [-0.12, 0.17, 0.2, 0.12],
    ]
    for (const [x, y, z, radius] of patches) {
      const patch = ball(kit, radius, kit.second, x, y, z)
      patch.scale.set(0.8, 0.7, 1)
      torso.add(patch)
    }
    const eyePatch = ball(kit, 0.105, kit.second, -0.1, 0.07, headRadius * 0.68)
    eyePatch.scale.set(1, 1.05, 0.5)
    head.add(eyePatch)
  }
  if (look.pattern === 'spots') {
    for (let index = 0; index < 16; index += 1) {
      const around = index * 2.399
      const along = ((index * 7) % 16) / 15 - 0.5
      const radius = (along > 0 ? chestRadius : hipRadius) + 0.012
      const lift = 0.25 + 0.75 * Math.abs(Math.cos(around))
      const spot = ball(
        kit,
        0.04 + (index % 3) * 0.012,
        kit.second,
        Math.sin(around) * radius * 0.96,
        lift * radius * 0.9 - 0.03,
        along * (torsoLength + 0.3),
      )
      spot.scale.set(1, 1, 1.2)
      torso.add(spot)
    }
    head.add(ball(kit, 0.05, kit.second, 0.14, 0.14, 0.08))
    head.add(ball(kit, 0.04, kit.second, -0.1, 0.19, 0.02))
  }
}

function addExtra(kit: Kit, look: Look, tilt: Group, torso: Group, head: Group): void {
  if (look.collar !== 'none') {
    const collar = part(kit.track(new TorusGeometry(neckRadius * 1.1, 0.034, 10, 28)), kit.collar)
    collar.position.set(0, neckBase.y + 0.07, neckBase.z + 0.05)
    collar.rotation.x = neckLean - Math.PI / 2
    const tag = ball(kit, 0.032, kit.tag, 0, neckBase.y - 0.035, neckBase.z + 0.17)
    tag.scale.set(1, 1, 0.4)
    tilt.add(collar, tag)
  }
  if (look.extra === 'bandana') {
    const knot = part(kit.track(new TorusGeometry(neckRadius * 1.12, 0.03, 10, 28)), kit.accent)
    knot.position.set(0, neckBase.y + 0.03, neckBase.z + 0.02)
    knot.rotation.x = neckLean - Math.PI / 2
    const cloth = part(kit.track(new ConeGeometry(0.18, 0.26, 3)), kit.accent)
    cloth.position.set(0, 0.06, torsoLength / 2 + chestRadius * 0.97)
    cloth.rotation.set(Math.PI + 0.35, Math.PI, 0)
    cloth.scale.set(1, 1, 0.3)
    tilt.add(knot, cloth)
  }
  if (look.extra === 'harness') {
    const girth = part(kit.track(new TorusGeometry(chestRadius * 1.03, 0.03, 10, 32)), kit.accent)
    girth.position.set(0, 0.01, torsoLength / 2 - 0.1)
    const chest = part(kit.track(new TorusGeometry(chestRadius * 0.82, 0.03, 10, 32)), kit.accent)
    chest.position.set(0, 0.03, torsoLength / 2 + 0.12)
    chest.rotation.x = 0.5
    const strap = part(kit.track(new CapsuleGeometry(0.03, 0.2, 4, 10)), kit.accent)
    strap.position.set(0, chestRadius * 1.02, torsoLength / 2 - 0.02)
    strap.rotation.x = Math.PI / 2
    const ring = part(kit.track(new TorusGeometry(0.035, 0.012, 8, 16)), kit.tag)
    ring.position.set(0, chestRadius * 1.08, torsoLength / 2 - 0.1)
    torso.add(girth, chest, strap, ring)
  }
  if (look.extra === 'bow') {
    for (const side of [1, -1] as const) {
      const loop = part(kit.track(new ConeGeometry(0.065, 0.13, 12)), kit.accent)
      loop.position.set(side * 0.075, headRadius * 0.97, 0.02)
      loop.rotation.z = side * (Math.PI / 2)
      loop.scale.set(1, 1, 0.6)
      head.add(loop)
    }
    head.add(ball(kit, 0.036, kit.accent, 0, headRadius * 0.97, 0.02))
  }
}

function buildHead(
  kit: Kit,
  look: Look,
  fluff: number,
): Pick<DogRig, 'head' | 'jaw' | 'tongue' | 'eyes' | 'ears'> {
  const masked = look.pattern === 'mask'
  const muzzle = masked || look.pattern === 'belly' ? kit.second : kit.coat
  const points = masked ? kit.second : kit.coat
  const reach = snoutLength[look.snout]
  const head = new Group()
  head.position.set(0, neckBase.y + 0.25, neckBase.z + 0.18)

  const skull = ball(kit, headRadius, kit.coat)
  skull.scale.set(fluff, 0.95, 1)
  head.add(skull)
  for (const side of [1, -1] as const) {
    const cheek = ball(kit, 0.115, points, side * 0.115, -0.075, 0.1)
    cheek.scale.set(fluff, 0.9, 1)
    const brow = ball(kit, 0.05, points, side * 0.1, 0.135, 0.165)
    brow.scale.set(1.1, 0.42, 0.75)
    brow.rotation.z = side * -0.06
    head.add(cheek, brow)
  }

  const snoutStart = headRadius * 0.62
  const bridge = part(
    kit.track(new CylinderGeometry(0.078, 0.12, reach + 0.1, smooth)),
    muzzle,
    0,
    -0.055,
    snoutStart + (reach + 0.1) / 2,
  )
  bridge.rotation.x = Math.PI / 2
  bridge.scale.set(1, 1, 0.82)
  const tip = snoutStart + reach + 0.1
  const lip = ball(kit, 0.082, muzzle, 0, -0.06, tip - 0.01)
  lip.scale.set(1, 0.84, 0.8)
  const nose = ball(kit, 0.05, kit.nose, 0, -0.025, tip + 0.035)
  nose.scale.set(1.15, 0.85, 0.9)
  head.add(bridge, lip, nose)

  const jaw = new Group()
  jaw.position.set(0, -0.125, snoutStart - 0.02)
  const chin = part(
    kit.track(new CylinderGeometry(0.055, 0.09, reach + 0.08, smooth)),
    muzzle,
    0,
    0,
    (reach + 0.08) / 2,
  )
  chin.rotation.x = Math.PI / 2
  chin.scale.set(1, 1, 0.55)
  const tongue = ball(kit, 0.05, kit.inner, 0, 0.028, reach + 0.03)
  tongue.scale.set(0.85, 0.3, 1.5)
  tongue.visible = false
  jaw.add(chin, tongue)
  head.add(jaw)

  const eyes = pair((side) => {
    const eye = new Group()
    eye.position.set(side * 0.098, 0.062, headRadius * 0.8)
    const white = ball(kit, 0.05, kit.white)
    white.scale.set(1, 1.05, 0.6)
    const iris = ball(kit, 0.037, kit.dark, side * -0.004, -0.002, 0.022)
    iris.scale.set(1, 1.05, 0.6)
    const glint = ball(kit, 0.011, kit.glint, 0.012, 0.014, 0.043)
    glint.castShadow = false
    eye.add(white, iris, glint)
    head.add(eye)
    return eye
  })
  const ears = pair((side) => {
    const ear = buildEar(kit, look, side)
    head.add(ear)
    return ear
  })

  if (look.fur === 'fluffy') {
    for (const side of [1, -1] as const) {
      const ruff = ball(kit, 0.1, points, side * 0.2, -0.1, 0.02)
      ruff.scale.set(1, 1.1, 0.9)
      head.add(ruff)
    }
    const tufts: readonly (readonly [number, number])[] = [
      [0, 0.02],
      [0.05, -0.04],
      [-0.05, -0.03],
    ]
    for (const [x, z] of tufts) {
      const tuft = part(
        kit.track(new ConeGeometry(0.045, 0.12, 10)),
        kit.coat,
        x,
        headRadius * 0.93,
        z,
      )
      tuft.rotation.set(-0.3, 0, x * -6)
      head.add(tuft)
    }
  }
  return { head, jaw, tongue, eyes, ears }
}

function fur(color: string, rough: number): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, roughness: rough, metalness: 0 })
}

export function buildDog(look: Look, palette: Palette): DogRig {
  const geometries: BufferGeometry[] = []
  const fluffy = look.fur === 'fluffy'
  const rough = fluffy ? 1 : 0.82
  const collarColor = look.collar === 'none' ? palette.collar.spark : palette.collar[look.collar]
  const materials = {
    coat: fur(palette.fur[look.coat], rough),
    second: fur(palette.fur[look.secondCoat], rough),
    dark: fur(palette.ink, 0.35),
    nose: fur(palette.ink, 0.25),
    white: fur(palette.cloud, 0.5),
    glint: new MeshBasicMaterial({ color: palette.cloud }),
    inner: fur(palette.tongue, 0.7),
    collar: fur(collarColor, 0.6),
    accent: fur(look.collar === 'dusk' ? palette.collar.spark : palette.collar.dusk, 0.75),
    tag: new MeshStandardMaterial({ color: palette.light, roughness: 0.3, metalness: 0.6 }),
  }
  const kit: Kit = {
    ...materials,
    track: (geometry) => {
      geometries.push(geometry)
      return geometry
    },
  }
  const fluff = fluffy ? 1.1 : 1
  const standHeight = legLength[look.size] - legTop + pawHeight

  const root = new Group()
  root.scale.setScalar(sizeScale[look.size])
  const tilt = new Group()
  tilt.position.y = standHeight
  root.add(tilt)

  const torso = new Group()
  const chest = ball(kit, chestRadius, kit.coat, 0, 0.01, torsoLength / 2)
  chest.scale.set(fluff, 1, 1.02)
  const middle = part(kit.track(new CapsuleGeometry(0.245, torsoLength, 8, smooth)), kit.coat)
  middle.rotation.x = Math.PI / 2
  middle.scale.set(fluff, 1, 1)
  const hips = ball(kit, hipRadius, kit.coat, 0, 0, -torsoLength / 2)
  hips.scale.set(fluff * 0.97, 0.97, 1)
  torso.add(chest, middle, hips)
  tilt.add(torso)

  const neck = part(kit.track(new CapsuleGeometry(neckRadius, 0.2, 6, 16)), kit.coat)
  neck.position.set(0, neckBase.y + 0.08, neckBase.z + 0.06)
  neck.rotation.x = neckLean
  neck.scale.set(fluff, 1, fluff)
  tilt.add(neck)

  const face = buildHead(kit, look, fluff)
  tilt.add(face.head)

  if (fluffy) {
    const ruff = ball(kit, 0.2, kit.coat, 0, 0.02, torsoLength / 2 + 0.16)
    ruff.scale.set(1.05, 1.1, 0.8)
    const rump = ball(kit, 0.17, kit.coat, 0, -0.02, -torsoLength / 2 - 0.12)
    torso.add(ruff, rump)
  }

  const tail = buildTail(kit, look)
  tail.root.position.set(0, hipRadius * 0.5, -(torsoLength / 2 + hipRadius * 0.8))
  tilt.add(tail.root)

  const spread = 0.155
  const front = buildLeg(kit, look, spread, torsoLength / 2, false)
  const frontOther = buildLeg(kit, look, -spread, torsoLength / 2, false)
  const back = buildLeg(kit, look, spread, -torsoLength / 2, true)
  const backOther = buildLeg(kit, look, -spread, -torsoLength / 2, true)
  tilt.add(front.hip, frontOther.hip, back.hip, backOther.hip)

  addPattern(kit, look, torso, face.head)
  addExtra(kit, look, tilt, torso, face.head)

  return {
    root,
    tilt,
    ...face,
    tail: tail.root,
    tailSegments: tail.segments,
    tailCurve: tail.curve,
    legs: {
      frontLeft: front.hip,
      frontRight: frontOther.hip,
      backLeft: back.hip,
      backRight: backOther.hip,
    },
    knees: {
      frontLeft: front.knee,
      frontRight: frontOther.knee,
      backLeft: back.knee,
      backRight: backOther.knee,
    },
    standHeight,
    dispose: () => {
      for (const geometry of geometries) {
        geometry.dispose()
      }
      for (const material of Object.values(materials)) {
        material.dispose()
      }
    },
  }
}

export function applyPose(rig: DogRig, pose: Pose): void {
  const scale = rig.root.scale.x
  const lying = rig.standHeight - 0.27
  rig.root.position.set(pose.x, 0, pose.z)
  rig.root.rotation.y = pose.heading
  rig.tilt.position.y = rig.standHeight + pose.lift / scale - pose.sit * 0.09 - pose.crouch * lying
  rig.tilt.rotation.set(pose.pitch - pose.sit * 0.55, 0, pose.roll)

  rig.head.rotation.set(pose.headPitch + pose.sit * 0.45, pose.headYaw, pose.headRoll)
  rig.jaw.rotation.x = pose.mouth * 0.5
  rig.tongue.visible = pose.mouth > 0.35
  rig.tail.rotation.set(-(Math.PI / 2) * (1 - 0.6 * pose.tailLift), pose.tailWag, 0)
  rig.tailSegments.forEach((segment, index) => {
    segment.rotation.set(rig.tailCurve, index === 0 ? 0 : pose.tailWag * 0.45, 0)
  })
  rig.ears[0].rotation.z = -pose.earLift * 0.35
  rig.ears[1].rotation.z = pose.earLift * 0.35
  for (const eye of rig.eyes) {
    eye.scale.y = 1 - 0.88 * pose.blink
  }

  const backFold = pose.sit * 1.5 + pose.crouch * 1.45
  const frontFold = pose.sit * 0.55 - pose.crouch * 1.45
  for (const name of legNames) {
    const isBack = name === 'backLeft' || name === 'backRight'
    const swing = pose[name]
    rig.legs[name].rotation.x = swing + (isBack ? -backFold : frontFold)
    rig.knees[name].rotation.x = Math.max(0, swing) * 0.7 + (isBack ? pose.sit * 0.35 : 0)
  }
}
