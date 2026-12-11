import { nextStep, stepForAction } from './behaviour'
import type { Mood, Step, UserAction } from './behaviour'
import { blendPose, poseFor } from './pose'
import type { Pose } from './pose'
import type { Random } from './random'

export const blendSeconds = 0.3
export const longestFrame = 0.1

export interface Frame {
  pose: Pose
  step: Step
  time: number
  changed: boolean
}

export class Director {
  private current: Step
  private elapsed = 0
  private last: Pose
  private origin: Pose
  private sinceChange = blendSeconds

  constructor(
    private readonly random: Random,
    private readonly mood: Mood,
    start: Step,
  ) {
    this.current = start
    this.last = poseFor(start, 0)
    this.origin = this.last
  }

  get step(): Step {
    return this.current
  }

  private begin(step: Step): void {
    this.origin = this.last
    this.current = step
    this.elapsed = 0
    this.sinceChange = 0
  }

  act(action: UserAction): Step {
    const here = { x: this.last.x, z: this.last.z }
    this.begin(stepForAction(action, { ...this.current, to: here }, this.random))
    return this.current
  }

  advance(seconds: number): Frame {
    const delta = Math.min(longestFrame, Math.max(0, seconds))
    this.elapsed += delta
    this.sinceChange += delta
    let changed = false
    if (this.elapsed >= this.current.duration) {
      this.begin(nextStep(this.current, this.random, this.mood))
      changed = true
    }
    const target = poseFor(this.current, this.elapsed)
    this.last = blendPose(this.origin, target, this.sinceChange / blendSeconds)
    return { pose: this.last, step: this.current, time: this.elapsed, changed }
  }

  still(): Frame {
    const time = this.current.duration / 2
    this.last = poseFor(this.current, time)
    return { pose: this.last, step: this.current, time, changed: false }
  }
}
