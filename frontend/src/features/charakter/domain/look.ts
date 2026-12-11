import {
  dogLookCoats,
  dogLookCollars,
  dogLookEars,
  dogLookExtras,
  dogLookFurs,
  dogLookPatterns,
  dogLookSizes,
  dogLookSnouts,
  dogLookTails,
} from '@/data'
import type { DogLookTraits } from '@/data'
import { pick, seededRandom } from './random'
import type { Random } from './random'

export const lookTraits = [
  'size',
  'coat',
  'secondCoat',
  'pattern',
  'ears',
  'tail',
  'snout',
  'fur',
  'collar',
  'extra',
] as const

export type LookTrait = (typeof lookTraits)[number]
export type Look = DogLookTraits

export interface LookOption {
  value: string
  label: string
}

const coatLabels: Readonly<Record<Look['coat'], string>> = {
  cream: 'Creme',
  gold: 'Gold',
  fox: 'Fuchsrot',
  brown: 'Braun',
  chocolate: 'Schoko',
  black: 'Schwarz',
  grey: 'Grau',
  white: 'Weiß',
}

const labels: { readonly [Trait in LookTrait]: Readonly<Record<Look[Trait], string>> } = {
  size: { small: 'Klein', medium: 'Mittel', large: 'Groß' },
  coat: coatLabels,
  secondCoat: coatLabels,
  pattern: {
    plain: 'Einfarbig',
    socks: 'Socken',
    mask: 'Maske',
    belly: 'Brust und Bauch',
    patches: 'Flecken',
    spots: 'Tupfen',
  },
  ears: { upright: 'Stehohren', floppy: 'Schlappohren', tipped: 'Kippohren' },
  tail: { long: 'Lang', curled: 'Geringelt', short: 'Kurz', bushy: 'Buschig' },
  snout: { short: 'Kurz', medium: 'Mittel', long: 'Lang' },
  fur: { short: 'Kurz', fluffy: 'Flauschig' },
  collar: { none: 'Ohne', spark: 'Rot', dusk: 'Blau', sun: 'Gelb', leaf: 'Grün' },
  extra: { none: 'Nichts', bandana: 'Halstuch', harness: 'Geschirr', bow: 'Schleife' },
}

const values = {
  size: dogLookSizes,
  coat: dogLookCoats,
  secondCoat: dogLookCoats,
  pattern: dogLookPatterns,
  ears: dogLookEars,
  tail: dogLookTails,
  snout: dogLookSnouts,
  fur: dogLookFurs,
  collar: dogLookCollars,
  extra: dogLookExtras,
} as const satisfies { readonly [Trait in LookTrait]: readonly [Look[Trait], ...Look[Trait][]] }

export const traitTitles: Readonly<Record<LookTrait, string>> = {
  size: 'Größe',
  coat: 'Fellfarbe',
  secondCoat: 'Zweite Farbe',
  pattern: 'Zeichnung',
  ears: 'Ohren',
  tail: 'Rute',
  snout: 'Schnauze',
  fur: 'Fell',
  collar: 'Halsband',
  extra: 'Dazu',
}

export function optionsFor(trait: LookTrait): LookOption[] {
  const traitLabels: Readonly<Record<string, string>> = labels[trait]
  return values[trait].map((value) => ({ value, label: traitLabels[value] ?? value }))
}

export function labelOf<Trait extends LookTrait>(trait: Trait, value: Look[Trait]): string {
  return labels[trait][value]
}

export function randomLook(random: Random): Look {
  const coat = pick(values.coat, random)
  const others = values.coat.filter((candidate) => candidate !== coat)
  return {
    size: pick(values.size, random),
    coat,
    secondCoat: others[Math.floor(random() * others.length)] ?? 'white',
    pattern: pick(values.pattern, random),
    ears: pick(values.ears, random),
    tail: pick(values.tail, random),
    snout: pick(values.snout, random),
    fur: pick(values.fur, random),
    collar: pick(values.collar, random),
    extra: pick(values.extra, random),
  }
}

export function defaultLook(dogId: string): Look {
  return { ...randomLook(seededRandom(dogId)), extra: 'none' }
}

export function lookOf(record: Look): Look {
  return {
    size: record.size,
    coat: record.coat,
    secondCoat: record.secondCoat,
    pattern: record.pattern,
    ears: record.ears,
    tail: record.tail,
    snout: record.snout,
    fur: record.fur,
    collar: record.collar,
    extra: record.extra,
  }
}

export function withTrait(look: Look, trait: LookTrait, value: string): Look {
  const allowed: readonly string[] = values[trait]
  return allowed.includes(value) ? { ...look, [trait]: value } : look
}

const sizeWords: Readonly<Record<Look['size'], string>> = {
  small: 'klein',
  medium: 'mittelgroß',
  large: 'groß',
}

export function describeLook(name: string, look: Look): string {
  const coat =
    look.pattern === 'plain'
      ? `Fell in ${labelOf('coat', look.coat)}`
      : `Fell in ${labelOf('coat', look.coat)} und ${labelOf('secondCoat', look.secondCoat)}, ${labelOf('pattern', look.pattern)}`
  const parts = [
    coat,
    labelOf('ears', look.ears),
    `Rute ${labelOf('tail', look.tail).toLocaleLowerCase('de')}`,
  ]
  if (look.collar !== 'none') {
    parts.push(`Halsband in ${labelOf('collar', look.collar)}`)
  }
  if (look.extra !== 'none') {
    parts.push(labelOf('extra', look.extra))
  }
  return `${name} ist ${sizeWords[look.size]}. ${parts.join(', ')}.`
}
