import { pick } from './random'
import type { Random } from './random'

export const behaviourKinds = [
  'idle',
  'walk',
  'sniff',
  'sit',
  'nap',
  'chaseTail',
  'fetch',
  'dig',
  'roll',
  'bow',
  'zoomies',
  'butterfly',
  'shake',
  'drink',
  'howl',
  'happy',
  'treat',
] as const

export type BehaviourKind = (typeof behaviourKinds)[number]

export const userActions = ['pet', 'ball', 'treat'] as const
export type UserAction = (typeof userActions)[number]

export interface Point {
  x: number
  z: number
}

export interface Step {
  kind: BehaviourKind
  duration: number
  from: Point
  to: Point
  heading: number
}

export const roamRadius = 2.1
export const bowlSpot: Point = { x: 1.7, z: -1.1 }
export const treeSpot: Point = { x: -2.1, z: -1.6 }
export const homeSpot: Point = { x: 0, z: 0.4 }
export const walkSpeed = 0.9
export const runSpeed = 2.6
export const zoomiesRadius = 0.8

const durations: Readonly<Record<BehaviourKind, number>> = {
  idle: 2.6,
  walk: 0,
  sniff: 3.2,
  sit: 4,
  nap: 7,
  chaseTail: 3.4,
  fetch: 0,
  dig: 3.6,
  roll: 3.2,
  bow: 2.2,
  zoomies: 4.2,
  butterfly: 4,
  shake: 1.6,
  drink: 3,
  howl: 2.8,
  happy: 2.2,
  treat: 2.4,
}

const captions: Readonly<Record<BehaviourKind, string>> = {
  idle: 'schaut sich um.',
  walk: 'schlendert über die Wiese.',
  sniff: 'schnüffelt im Gras.',
  sit: 'sitzt und genießt die Ruhe.',
  nap: 'macht ein Nickerchen.',
  chaseTail: 'jagt die eigene Rute.',
  fetch: 'flitzt dem Ball hinterher.',
  dig: 'buddelt ein Loch.',
  roll: 'wälzt sich im Gras.',
  bow: 'macht eine Spielverbeugung.',
  zoomies: 'hat die wilden fünf Minuten.',
  butterfly: 'staunt über einen Schmetterling.',
  shake: 'schüttelt sich einmal durch.',
  drink: 'trinkt einen Schluck.',
  howl: 'singt ein kleines Lied.',
  happy: 'freut sich über dich.',
  treat: 'schnappt sich das Leckerli.',
}

const calmKinds = ['idle', 'sit', 'sniff', 'nap', 'butterfly', 'drink'] as const
const livelyKinds = [
  'idle',
  'sniff',
  'chaseTail',
  'dig',
  'roll',
  'bow',
  'zoomies',
  'butterfly',
  'shake',
  'howl',
  'sit',
  'drink',
  'fetch',
] as const

export type Mood = 'calm' | 'lively'

export function caption(name: string, kind: BehaviourKind): string {
  return `${name} ${captions[kind]}`
}

export function distance(first: Point, second: Point): number {
  return Math.hypot(second.x - first.x, second.z - first.z)
}

export function headingBetween(from: Point, to: Point): number {
  return Math.atan2(to.x - from.x, to.z - from.z)
}

export function randomSpot(random: Random): Point {
  const angle = random() * Math.PI * 2
  const radius = Math.sqrt(random()) * roamRadius
  return { x: Math.sin(angle) * radius, z: Math.cos(angle) * radius }
}

export function firstStep(): Step {
  return { kind: 'idle', duration: durations.idle, from: homeSpot, to: homeSpot, heading: 0 }
}

function stay(kind: BehaviourKind, at: Point, heading: number): Step {
  return { kind, duration: durations[kind], from: at, to: at, heading }
}

function move(kind: 'walk' | 'fetch', from: Point, to: Point): Step {
  const speed = kind === 'fetch' ? runSpeed : walkSpeed
  const far = distance(from, to)
  return {
    kind,
    duration: Math.max(0.6, far / speed),
    from,
    to,
    heading: far < 0.01 ? 0 : headingBetween(from, to),
  }
}

export function walkTo(previous: Step, target: Point): Step {
  return move('walk', previous.to, target)
}

export function nextStep(previous: Step, random: Random, mood: Mood): Step {
  const here = previous.to
  if (previous.kind !== 'walk' && previous.kind !== 'fetch' && random() < 0.45) {
    return move('walk', here, randomSpot(random))
  }
  const kind = mood === 'calm' ? pick(calmKinds, random) : pick(livelyKinds, random)
  if (kind === previous.kind) {
    return stay('idle', here, previous.heading)
  }
  if (kind === 'drink' && distance(here, bowlSpot) > 0.5) {
    const beside = { x: bowlSpot.x - 0.45, z: bowlSpot.z }
    return move('walk', here, beside)
  }
  if (kind === 'drink') {
    return stay('drink', here, headingBetween(here, bowlSpot))
  }
  if (kind === 'fetch') {
    return move('fetch', here, randomSpot(random))
  }
  return stay(kind, here, previous.heading)
}

export function stepForAction(action: UserAction, previous: Step, random: Random): Step {
  const here = previous.to
  if (action === 'ball') {
    return move('fetch', here, randomSpot(random))
  }
  return stay(action === 'pet' ? 'happy' : 'treat', here, 0)
}

export function positionAt(step: Step, time: number): Point {
  const progress = step.duration <= 0 ? 1 : Math.min(1, Math.max(0, time / step.duration))
  const eased = progress * progress * (3 - 2 * progress)
  const base = {
    x: step.from.x + (step.to.x - step.from.x) * eased,
    z: step.from.z + (step.to.z - step.from.z) * eased,
  }
  if (step.kind !== 'zoomies') {
    return base
  }
  const reach = Math.sin(progress * Math.PI) * zoomiesRadius
  const angle = progress * Math.PI * 4
  const far = Math.hypot(base.x, base.z)
  const inward = far < 0.01 ? { x: 0, z: -1 } : { x: -base.x / far, z: -base.z / far }
  const along = (1 - Math.cos(angle)) * reach
  const across = Math.sin(angle) * reach
  return {
    x: base.x + inward.x * along - inward.z * across,
    z: base.z + inward.z * along + inward.x * across,
  }
}

export function moodFor(hour: number): Mood {
  return hour >= 21 || hour < 6 ? 'calm' : 'lively'
}

export function greetingStep(goodMomentsToday: number): Step {
  return goodMomentsToday > 0 ? stay('happy', homeSpot, 0) : firstStep()
}
