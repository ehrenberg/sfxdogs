import {
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Scene,
  SphereGeometry,
} from 'three'
import type { BufferGeometry, Material } from 'three'
import { bowlSpot, treeSpot } from '../domain/behaviour'
import type { BehaviourKind, Point, Step } from '../domain/behaviour'
import type { Palette, SkyName } from '../domain/palette'

export const islandRadius = 3.1

export interface World {
  scene: Scene
  shadow: Mesh
  ball: Mesh
  butterfly: Group
  clouds: Group
  sparkles: Mesh[]
  sparkleMaterials: Material[]
  dispose: () => void
}

export function skyFor(hour: number): SkyName {
  if (hour >= 21 || hour < 6) {
    return 'night'
  }
  if (hour < 9) {
    return 'morning'
  }
  return hour >= 18 ? 'evening' : 'day'
}

export function sunLight(color: string, intensity: number): DirectionalLight {
  const sun = new DirectionalLight(color, intensity)
  sun.position.set(3, 6, 4)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.camera.left = -4
  sun.shadow.camera.right = 4
  sun.shadow.camera.top = 4
  sun.shadow.camera.bottom = -4
  sun.shadow.camera.near = 1
  sun.shadow.camera.far = 16
  sun.shadow.bias = -0.0015
  sun.shadow.radius = 4
  return sun
}

export function buildWorld(palette: Palette, sky: SkyName): World {
  const geometries: BufferGeometry[] = []
  const materials: Material[] = []
  function solid(color: string): MeshLambertMaterial {
    const material = new MeshLambertMaterial({ color })
    materials.push(material)
    return material
  }
  function mesh(geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0): Mesh {
    geometries.push(geometry)
    const made = new Mesh(geometry, material)
    made.position.set(x, y, z)
    made.castShadow = true
    return made
  }

  const scene = new Scene()
  scene.background = new Color(palette.sky[sky])
  const night = sky === 'night'
  scene.add(new HemisphereLight(palette.sky[sky], palette.grassDeep, night ? 1.1 : 2.2))
  scene.add(sunLight(night ? palette.cloud : palette.light, night ? 0.9 : 2.4))

  const grass = solid(palette.grass)
  const grassDeep = solid(palette.grassDeep)
  const soil = solid(palette.soil)
  const ground = mesh(
    new CylinderGeometry(islandRadius, islandRadius * 0.94, 0.3, 56),
    grass,
    0,
    -0.15,
  )
  ground.castShadow = false
  ground.receiveShadow = true
  scene.add(ground)
  const rim = mesh(
    new CylinderGeometry(islandRadius * 1.01, islandRadius, 0.12, 56),
    grassDeep,
    0,
    -0.26,
  )
  rim.castShadow = false
  scene.add(rim)
  scene.add(
    mesh(new CylinderGeometry(islandRadius * 0.94, islandRadius * 0.5, 0.9, 56), soil, 0, -0.75),
  )

  const trunk = solid(palette.bark)
  const leaf = solid(palette.leaf)
  scene.add(mesh(new CylinderGeometry(0.13, 0.18, 1.2, 10), trunk, treeSpot.x, 0.6, treeSpot.z))
  const crowns: readonly (readonly [number, number, number, number])[] = [
    [0, 1.55, 0, 0.62],
    [0.4, 1.3, 0.15, 0.42],
    [-0.38, 1.35, -0.1, 0.45],
  ]
  for (const [x, y, z, radius] of crowns) {
    scene.add(mesh(new SphereGeometry(radius, 14, 12), leaf, treeSpot.x + x, y, treeSpot.z + z))
  }
  const bushes: readonly (readonly [number, number, number])[] = [
    [2.3, 0.6, 0.3],
    [2.0, 1.0, 0.22],
    [-1.2, -2.5, 0.28],
  ]
  for (const [x, z, radius] of bushes) {
    scene.add(mesh(new SphereGeometry(radius, 12, 10), grassDeep, x, radius * 0.7, z))
  }
  const leafLight = solid(palette.grass)
  scene.add(
    mesh(new SphereGeometry(0.34, 14, 12), leafLight, treeSpot.x + 0.12, 1.92, treeSpot.z + 0.2),
  )
  scene.add(mesh(new SphereGeometry(0.3, 14, 12), leaf, treeSpot.x - 0.2, 1.75, treeSpot.z + 0.3))
  scene.add(
    mesh(new CylinderGeometry(0.04, 0.06, 0.5, 8), trunk, treeSpot.x + 0.22, 1.0, treeSpot.z),
  )

  for (let index = 0; index < 46; index += 1) {
    const angle = index * 2.399
    const radius = 0.5 + Math.sqrt((index + 1) / 47) * (islandRadius - 0.75)
    const blade = mesh(
      new ConeGeometry(0.035, 0.11 + (index % 4) * 0.03, 5),
      index % 3 === 0 ? leafLight : grassDeep,
      Math.sin(angle) * radius,
      0.05,
      Math.cos(angle) * radius,
    )
    blade.rotation.z = ((index % 5) - 2) * 0.12
    blade.castShadow = false
    scene.add(blade)
  }

  const stone = solid(palette.fur.grey)
  const stones: readonly (readonly [number, number, number])[] = [
    [-2.5, 0.4, 0.2],
    [-2.25, 0.62, 0.12],
    [1.5, -2.2, 0.17],
    [2.55, 1.1, 0.13],
    [0.6, 2.55, 0.15],
  ]
  for (const [x, z, radius] of stones) {
    const rock = mesh(new SphereGeometry(radius, 9, 7), stone, x, radius * 0.45, z)
    rock.scale.set(1.2, 0.7, 1)
    scene.add(rock)
  }

  const wood = solid(palette.bark)
  const fenceRadius = islandRadius - 0.22
  const posts = [0.66, 0.74, 0.82, 0.9, 0.98, 1.06, 1.14, 1.22, 1.3].map((share) => ({
    x: Math.sin(share * Math.PI) * fenceRadius,
    z: Math.cos(share * Math.PI) * fenceRadius,
  }))
  posts.forEach((post, index) => {
    scene.add(mesh(new CylinderGeometry(0.045, 0.05, 0.62, 8), wood, post.x, 0.31, post.z))
    scene.add(mesh(new ConeGeometry(0.06, 0.09, 8), wood, post.x, 0.66, post.z))
    const next = posts[index + 1]
    if (next === undefined) {
      return
    }
    const length = Math.hypot(next.x - post.x, next.z - post.z)
    for (const height of [0.24, 0.48]) {
      const rail = mesh(
        new CylinderGeometry(0.025, 0.025, length, 6),
        wood,
        (post.x + next.x) / 2,
        height,
        (post.z + next.z) / 2,
      )
      rail.rotation.order = 'YXZ'
      rail.rotation.set(Math.PI / 2, Math.atan2(next.x - post.x, next.z - post.z), 0)
      scene.add(rail)
    }
  })

  const cap = solid(palette.ball)
  const stem = solid(palette.cloud)
  const mushrooms: readonly (readonly [number, number, number])[] = [
    [treeSpot.x + 0.55, treeSpot.z + 0.5, 1],
    [treeSpot.x + 0.75, treeSpot.z + 0.38, 0.7],
  ]
  for (const [x, z, size] of mushrooms) {
    scene.add(
      mesh(new CylinderGeometry(0.03 * size, 0.04 * size, 0.12 * size, 8), stem, x, 0.06 * size, z),
    )
    const hat = mesh(new SphereGeometry(0.09 * size, 12, 8), cap, x, 0.12 * size, z)
    hat.scale.set(1, 0.6, 1)
    scene.add(hat)
  }

  const petals = [solid(palette.flowerWarm), solid(palette.flowerCool), solid(palette.cloud)]
  const flowers: readonly (readonly [number, number])[] = [
    [-2.2, 0.9],
    [-1.7, 1.6],
    [1.2, 2.2],
    [2.4, -0.4],
    [0.4, -2.4],
    [-0.6, 2.5],
    [-2.6, -0.3],
  ]
  flowers.forEach(([x, z], index) => {
    scene.add(mesh(new CylinderGeometry(0.012, 0.012, 0.16, 5), grassDeep, x, 0.08, z))
    scene.add(
      mesh(new SphereGeometry(0.06, 8, 6), petals[index % petals.length] ?? grass, x, 0.18, z),
    )
  })

  scene.add(
    mesh(
      new CylinderGeometry(0.22, 0.17, 0.1, 16),
      solid(palette.bowl),
      bowlSpot.x,
      0.05,
      bowlSpot.z,
    ),
  )
  scene.add(
    mesh(
      new CylinderGeometry(0.18, 0.18, 0.02, 16),
      solid(palette.water),
      bowlSpot.x,
      0.1,
      bowlSpot.z,
    ),
  )

  const ball = mesh(new SphereGeometry(0.11, 14, 12), solid(palette.ball), 1.1, 0.11, 1.3)
  scene.add(ball)

  const shadowMaterial = new MeshBasicMaterial({
    color: palette.ink,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  })
  materials.push(shadowMaterial)
  const shadow = mesh(new CircleGeometry(0.42, 20), shadowMaterial, 0, 0.012, 0)
  shadow.rotation.x = -Math.PI / 2
  scene.add(shadow)

  const butterfly = new Group()
  const wingMaterial = solid(palette.flowerWarm)
  for (const side of [1, -1] as const) {
    const wing = mesh(new ConeGeometry(0.07, 0.12, 3), wingMaterial, side * 0.05, 0, 0)
    wing.rotation.z = side * (Math.PI / 2)
    wing.scale.set(1, 1, 0.15)
    butterfly.add(wing)
  }
  butterfly.visible = !night
  scene.add(butterfly)

  const clouds = new Group()
  const cloudMaterial = solid(palette.cloud)
  const puffs: readonly (readonly [number, number, number])[] = [
    [-3.2, 3.4, -4],
    [2.6, 3.9, -5],
    [0.2, 4.4, -6],
  ]
  for (const [x, y, z] of puffs) {
    const cloud = new Group()
    cloud.position.set(x, y, z)
    cloud.add(mesh(new SphereGeometry(0.5, 12, 10), cloudMaterial))
    cloud.add(mesh(new SphereGeometry(0.36, 12, 10), cloudMaterial, 0.5, -0.08, 0))
    cloud.add(mesh(new SphereGeometry(0.32, 12, 10), cloudMaterial, -0.48, -0.1, 0))
    clouds.add(cloud)
  }
  clouds.visible = !night
  scene.add(clouds)

  const glow = new MeshBasicMaterial({ color: night ? palette.cloud : palette.light })
  materials.push(glow)
  scene.add(mesh(new SphereGeometry(night ? 0.45 : 0.6, 16, 12), glow, night ? -3 : 3.4, 5, -8))
  if (night) {
    for (let index = 0; index < 28; index += 1) {
      const angle = index * 2.399
      scene.add(
        mesh(
          new SphereGeometry(0.035, 6, 4),
          glow,
          Math.sin(angle) * (2 + (index % 5)),
          3.2 + ((index * 7) % 10) * 0.28,
          -7 - (index % 3),
        ),
      )
    }
  }

  const sparkleMaterials = [solid(palette.flowerWarm), solid(palette.soil), solid(palette.cloud)]
  const sparkles: Mesh[] = []
  for (let index = 0; index < 6; index += 1) {
    const sparkle = mesh(new SphereGeometry(0.05, 8, 6), cloudMaterial)
    sparkle.visible = false
    sparkles.push(sparkle)
    scene.add(sparkle)
  }

  return {
    scene,
    shadow,
    ball,
    butterfly,
    clouds,
    sparkles,
    sparkleMaterials,
    dispose: () => {
      for (const geometry of geometries) {
        geometry.dispose()
      }
      for (const material of materials) {
        material.dispose()
      }
    },
  }
}

const sparkleKinds: Readonly<Partial<Record<BehaviourKind, number>>> = {
  happy: 0,
  treat: 0,
  dig: 1,
  nap: 2,
  howl: 2,
  shake: 2,
}

export function animateWorld(
  world: World,
  step: Step,
  time: number,
  clock: number,
  dog: Point,
): void {
  world.shadow.position.set(dog.x, 0.012, dog.z)
  world.clouds.children.forEach((cloud, index) => {
    cloud.position.x = ((cloud.position.x + 4.5 + 0.0009 * (index + 1)) % 9) - 4.5
  })
  const flutter = clock * 0.5
  world.butterfly.position.set(
    Math.sin(flutter) * 1.4 + 0.3,
    0.9 + Math.sin(clock * 1.7) * 0.15,
    Math.cos(flutter * 1.3) * 1.1,
  )
  world.butterfly.rotation.y = flutter
  world.butterfly.children.forEach((wing, index) => {
    wing.rotation.y = Math.sin(clock * 14) * 0.9 * (index === 0 ? 1 : -1)
  })

  if (step.kind === 'fetch') {
    const progress = Math.min(1, time / Math.max(0.3, step.duration * 0.55))
    world.ball.position.set(
      step.from.x + (step.to.x - step.from.x) * progress,
      0.11 + Math.sin(progress * Math.PI) * 1.1,
      step.from.z + (step.to.z - step.from.z) * progress,
    )
  }

  const kind = sparkleKinds[step.kind]
  world.sparkles.forEach((sparkle, index) => {
    sparkle.visible = kind !== undefined
    if (kind === undefined) {
      return
    }
    sparkle.material = world.sparkleMaterials[kind] ?? sparkle.material
    const phase = (time * 0.7 + index / 6) % 1
    const angle = index * 1.05
    const digging = step.kind === 'dig'
    const spread = digging ? 0.5 : 0.28
    sparkle.position.set(
      dog.x + Math.sin(angle) * spread * phase,
      digging ? 0.1 + Math.sin(phase * Math.PI) * 0.5 : 0.7 + phase * 0.8,
      dog.z + Math.cos(angle) * spread * phase,
    )
    sparkle.scale.setScalar(1 - phase * 0.7)
  })
}
