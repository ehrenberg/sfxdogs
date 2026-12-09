export const noteColors = ['yellow', 'rose', 'blue', 'green'] as const

export type NoteColor = (typeof noteColors)[number]

const rotations = [-2.5, 2, -1, 1.5, -2, 2.5] as const
const maxRotation = 3

export function noteColorAt(index: number): NoteColor {
  return noteColors[Math.abs(index) % noteColors.length] ?? 'yellow'
}

export function noteRotationAt(index: number): number {
  return rotations[Math.abs(index) % rotations.length] ?? 0
}

export function clampRotation(degrees: number): number {
  return Math.min(maxRotation, Math.max(-maxRotation, degrees))
}
