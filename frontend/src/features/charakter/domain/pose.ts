import { distance, headingBetween, positionAt } from './behaviour'
import type { Step } from './behaviour'

export interface Pose {
  x: number
  z: number
  heading: number
  lift: number
  pitch: number
  roll: number
  crouch: number
  headPitch: number
  headYaw: number
  headRoll: number
  tailWag: number
  tailLift: number
  earLift: number
  frontLeft: number
  frontRight: number
  backLeft: number
  backRight: number
  sit: number
  mouth: number
  blink: number
}

export const restPose: Pose = {
  x: 0,
  z: 0,
  heading: 0,
  lift: 0,
  pitch: 0,
  roll: 0,
  crouch: 0,
  headPitch: 0,
  headYaw: 0,
  headRoll: 0,
  tailWag: 0,
  tailLift: 0.3,
  earLift: 0,
  frontLeft: 0,
  frontRight: 0,
  backLeft: 0,
  backRight: 0,
  sit: 0,
  mouth: 0,
  blink: 0,
}

const poseKeys = Object.keys(restPose) as (keyof Pose)[]
const turn = Math.PI * 2

function wave(time: number, perSecond: number, phase = 0): number {
  return Math.sin((time * perSecond + phase) * turn)
}

function ramp(time: number, duration: number, edge = 0.35): number {
  const rise = Math.min(1, time / edge)
  const fall = Math.min(1, (duration - time) / edge)
  return Math.max(0, Math.min(rise, fall))
}

function gait(pose: Pose, time: number, perSecond: number, reach: number): void {
  const swing = wave(time, perSecond) * reach
  pose.frontLeft = swing
  pose.backRight = swing
  pose.frontRight = -swing
  pose.backLeft = -swing
  pose.lift = Math.abs(wave(time, perSecond * 2)) * reach * 0.06
}

function blinkAt(time: number): number {
  const cycle = time % 3.4
  return cycle > 3.2 ? 1 : 0
}

export function poseFor(step: Step, time: number): Pose {
  const at = positionAt(step, time)
  const pose: Pose = { ...restPose, x: at.x, z: at.z, heading: step.heading }
  const inOut = ramp(time, step.duration)
  pose.blink = blinkAt(time)
  pose.tailWag = wave(time, 1.2) * 0.25
  pose.lift = wave(time, 0.4) * 0.008

  switch (step.kind) {
    case 'idle':
      pose.headYaw = wave(time, 0.3) * 0.5
      pose.earLift = Math.max(0, wave(time, 0.5)) * 0.3
      break
    case 'walk':
      gait(pose, time, 1.6, 0.5)
      pose.headPitch = wave(time, 3.2) * 0.04
      pose.tailWag = wave(time, 2) * 0.4
      break
    case 'fetch':
      gait(pose, time, 3.2, 0.9)
      pose.pitch = wave(time, 3.2) * 0.08
      pose.tailLift = 0.7
      pose.earLift = -0.5
      pose.mouth = 0.6
      break
    case 'zoomies': {
      const ahead = positionAt(step, time + 0.05)
      gait(pose, time, 3.6, 1)
      pose.heading = distance(at, ahead) < 0.001 ? step.heading : headingBetween(at, ahead)
      pose.roll = 0.2
      pose.tailLift = 0.2
      pose.earLift = -0.6
      pose.mouth = 0.8
      break
    }
    case 'sniff':
      pose.pitch = 0.22 * inOut
      pose.headPitch = 0.75 * inOut
      pose.headYaw = wave(time, 0.9) * 0.3 * inOut
      pose.tailWag = wave(time, 2.4) * 0.3
      pose.tailLift = 0.5
      break
    case 'sit':
      pose.sit = inOut
      pose.headYaw = wave(time, 0.25) * 0.4
      pose.headRoll = wave(time, 0.2, 0.25) * 0.15
      pose.tailWag = wave(time, 1.6) * 0.35
      break
    case 'nap':
      pose.crouch = inOut
      pose.headPitch = 0.5 * inOut
      pose.headRoll = 0.25 * inOut
      pose.blink = inOut > 0.5 ? 1 : 0
      pose.tailWag = 0
      pose.tailLift = -0.2
      pose.earLift = -0.4 * inOut
      pose.lift = wave(time, 0.25) * 0.01
      break
    case 'chaseTail':
      pose.heading = step.heading + (time / step.duration) * turn * 3
      pose.headYaw = 0.9
      pose.roll = 0.12
      gait(pose, time, 3, 0.5)
      pose.tailWag = 0.8
      pose.mouth = 0.5
      break
    case 'dig':
      pose.pitch = 0.3 * inOut
      pose.headPitch = 0.5 * inOut
      pose.frontLeft = wave(time, 4) * 0.8 * inOut
      pose.frontRight = wave(time, 4, 0.5) * 0.8 * inOut
      pose.tailLift = 0.8
      pose.tailWag = wave(time, 3) * 0.5
      break
    case 'roll':
      pose.crouch = inOut * 0.7
      pose.roll = inOut * Math.PI + wave(time, 0.8) * 0.5 * inOut
      pose.frontLeft = wave(time, 2) * 0.5 * inOut
      pose.frontRight = wave(time, 2, 0.3) * 0.5 * inOut
      pose.backLeft = wave(time, 2, 0.6) * 0.5 * inOut
      pose.backRight = wave(time, 2, 0.9) * 0.5 * inOut
      pose.mouth = 0.7 * inOut
      break
    case 'bow':
      pose.pitch = 0.42 * inOut
      pose.headPitch = -0.35 * inOut
      pose.frontLeft = -0.9 * inOut
      pose.frontRight = -0.9 * inOut
      pose.tailLift = 0.9
      pose.tailWag = wave(time, 3.5) * 0.7
      pose.mouth = 0.5 * inOut
      break
    case 'butterfly':
      pose.sit = inOut
      pose.headPitch = -0.45 * inOut
      pose.headYaw = wave(time, 0.35) * 0.8 * inOut
      pose.headRoll = wave(time, 0.35, 0.25) * 0.25 * inOut
      pose.earLift = 0.5 * inOut
      break
    case 'shake':
      pose.roll = wave(time, 7) * 0.22 * inOut
      pose.headRoll = wave(time, 7, 0.2) * 0.5 * inOut
      pose.earLift = wave(time, 7) * 0.6 * inOut
      pose.tailWag = wave(time, 7, 0.4) * 0.8 * inOut
      pose.blink = 1
      break
    case 'drink':
      pose.pitch = 0.2 * inOut
      pose.headPitch = (0.7 + wave(time, 2.5) * 0.06) * inOut
      pose.mouth = Math.max(0, wave(time, 2.5)) * 0.5 * inOut
      break
    case 'howl':
      pose.sit = inOut
      pose.headPitch = -0.9 * inOut
      pose.mouth = (0.5 + wave(time, 1.5) * 0.3) * inOut
      pose.blink = inOut > 0.6 ? 1 : 0
      pose.earLift = -0.4 * inOut
      break
    case 'happy':
      pose.lift = Math.abs(wave(time, 1.6)) * 0.28 * inOut
      pose.pitch = -0.2 * Math.abs(wave(time, 1.6)) * inOut
      pose.tailWag = wave(time, 5) * 0.9
      pose.tailLift = 0.8
      pose.mouth = 0.8 * inOut
      pose.earLift = 0.4
      break
    case 'treat':
      pose.sit = Math.min(1, time / 0.4) * (time < step.duration - 0.5 ? 1 : 0.4)
      pose.headPitch = -0.5 * inOut + (time > 1.2 ? 0.25 : 0)
      pose.mouth = time > 1 && time < 1.5 ? 1 : Math.max(0, wave(time, 3)) * 0.3
      pose.tailWag = wave(time, 4) * 0.8
      break
  }
  return pose
}

export function blendPose(from: Pose, to: Pose, amount: number): Pose {
  const share = Math.min(1, Math.max(0, amount))
  const blended = { ...to }
  for (const key of poseKeys) {
    blended[key] = from[key] + (to[key] - from[key]) * share
  }
  const spin = ((to.heading - from.heading + Math.PI) % turn) - Math.PI
  blended.heading = from.heading + (spin < -Math.PI ? spin + turn : spin) * share
  return blended
}

export function stillPose(name: 'sit' | 'stand'): Pose {
  return name === 'sit' ? { ...restPose, sit: 1, headYaw: 0.25, tailLift: 0.4 } : { ...restPose }
}
