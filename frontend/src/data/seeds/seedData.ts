import type { TagGroup } from '../schema/records'

export const seedDeviceId = '00000000-0000-7000-8000-000000000000'
export const seedTimestamp = '2026-01-01T00:00:00.000Z'

export interface TagSeed {
  readonly id: string
  readonly name: string
  readonly group: TagGroup
}

export interface AffirmationSeed {
  readonly id: string
  readonly text: string
}

function seedId(block: number, index: number): string {
  const suffix = (block * 256 + index + 1).toString(16).padStart(12, '0')
  return `00000000-0000-7000-8000-${suffix}`
}

const tagNames: readonly (readonly [TagGroup, readonly string[]])[] = [
  ['environment', ['windig', 'Regen', 'dunkel', 'viel los', 'neuer Ort']],
  ['self', ['müde', 'gestresst', 'in Eile', 'Zyklus']],
  ['dog', ['Läufigkeit', 'Schmerzen', 'wenig Schlaf', 'Tierarzt heute']],
]

export const tagSeeds: readonly TagSeed[] = tagNames
  .flatMap(([group, names]) => names.map((name) => ({ group, name })))
  .map((tag, index) => ({ ...tag, id: seedId(0, index) }))

const affirmationTexts: readonly string[] = [
  'Ein schwerer Tag löscht keine guten Wochen.',
  'Klein anfangen ist auch anfangen.',
  'Ausweichen ist kluges Handeln.',
  'Ihr lernt beide. Jeden Tag ein Stück.',
  'Dein Hund macht es dir nicht schwer. Er hat es gerade schwer.',
  'Abstand ist kein Rückschritt. Abstand ist Training.',
  'Du siehst deinen Hund. Das ist schon viel.',
  'Fortschritt verläuft selten gerade.',
  'Ein ruhiger Moment zählt genauso wie ein großer.',
  'Heute reicht, was heute geht.',
  'Du musst niemandem etwas beweisen.',
  'Jeder Umweg zur rechten Zeit ist ein guter Weg.',
]

export const affirmationSeeds: readonly AffirmationSeed[] = affirmationTexts.map((text, index) => ({
  id: seedId(1, index),
  text,
}))
