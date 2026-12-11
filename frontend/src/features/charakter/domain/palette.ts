import type { DogLookCoat, DogLookCollar } from '@/data'

export const skyNames = ['morning', 'day', 'evening', 'night'] as const
export type SkyName = (typeof skyNames)[number]

export interface Palette {
  fur: Record<DogLookCoat, string>
  collar: Record<Exclude<DogLookCollar, 'none'>, string>
  sky: Record<SkyName, string>
  ink: string
  tongue: string
  grass: string
  grassDeep: string
  soil: string
  bark: string
  leaf: string
  bowl: string
  water: string
  ball: string
  flowerWarm: string
  flowerCool: string
  cloud: string
  light: string
  studio: string
}

export const furTokens: Readonly<Record<DogLookCoat, string>> = {
  cream: '--fur-cream',
  gold: '--fur-gold',
  fox: '--fur-fox',
  brown: '--fur-brown',
  chocolate: '--fur-chocolate',
  black: '--fur-black',
  grey: '--fur-grey',
  white: '--fur-white',
}

export const collarTokens: Readonly<Record<Exclude<DogLookCollar, 'none'>, string>> = {
  spark: '--spark',
  dusk: '--dusk',
  sun: '--sun-deep',
  leaf: '--scene-leaf',
}

const skyTokens: Readonly<Record<SkyName, string>> = {
  morning: '--sky-morning',
  day: '--sky-day',
  evening: '--sky-evening',
  night: '--sky-night',
}

function mapValues<Key extends string>(
  tokens: Readonly<Record<Key, string>>,
  read: (token: string) => string,
): Record<Key, string> {
  const entries = Object.entries<string>(tokens).map(([key, token]) => [key, read(token)])
  return Object.fromEntries(entries) as Record<Key, string>
}

export function readPalette(read: (token: string) => string): Palette {
  return {
    fur: mapValues(furTokens, read),
    collar: mapValues(collarTokens, read),
    sky: mapValues(skyTokens, read),
    ink: read('--leash'),
    tongue: read('--scene-tongue'),
    grass: read('--scene-grass'),
    grassDeep: read('--scene-grass-deep'),
    soil: read('--scene-soil'),
    bark: read('--scene-bark'),
    leaf: read('--scene-leaf'),
    bowl: read('--dusk'),
    water: read('--dusk-soft'),
    ball: read('--spark'),
    flowerWarm: read('--spark'),
    flowerCool: read('--dusk-soft'),
    cloud: read('--white'),
    light: read('--sun'),
    studio: read('--card'),
  }
}

export function paletteFrom(element: Element): Palette {
  const style = getComputedStyle(element)
  return readPalette((token) => style.getPropertyValue(token).trim())
}
