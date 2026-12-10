import type { Aid, AidRating, Moment } from '@/data'
import { aidRatings } from '@/data'

export const snackWindowDays = 28
export const snackView = 'snacks'
export const aidView = 'aids'
export const nameLimit = 80
export const noteLimit = 500

export interface SnackOption {
  value: string
  label: string
}

export interface RankedSnack {
  name: string
  count: number
}

export const viewOptions: readonly SnackOption[] = [
  { value: snackView, label: 'Snacks' },
  { value: aidView, label: 'Hilfsmittel' },
]

const ratingLabels: Readonly<Record<AidRating, string>> = {
  helps: 'Hilft',
  okay: 'Geht so',
  doesNotFit: 'Passt gerade nicht',
}

export const ratingOptions: readonly SnackOption[] = aidRatings.map((rating) => ({
  value: rating,
  label: ratingLabels[rating],
}))

export function rankSnacks(newestFirst: readonly Pick<Moment, 'snack'>[]): RankedSnack[] {
  const ranked = new Map<string, RankedSnack>()
  for (const { snack } of newestFirst) {
    const name = snack?.trim() ?? ''
    if (name === '') {
      continue
    }
    const key = name.toLocaleLowerCase('de')
    const known = ranked.get(key)
    if (known) {
      known.count += 1
    } else {
      ranked.set(key, { name, count: 1 })
    }
  }
  return [...ranked.values()].sort(
    (first, second) => second.count - first.count || first.name.localeCompare(second.name, 'de'),
  )
}

export function useCountText(count: number): string {
  return `${String(count)} mal genutzt`
}

export function topSnackText(ranked: readonly RankedSnack[]): string {
  const [top] = ranked
  return top === undefined ? '' : `${top.name}, ${String(top.count)} mal in 4 Wochen`
}

export function ratingOf(value: string | undefined): AidRating | null {
  return aidRatings.find((rating) => rating === value) ?? null
}

export function aidSubtitle(aid: Pick<Aid, 'rating' | 'note'>): string {
  const rating = aid.rating === null ? 'Noch nicht bewertet' : ratingLabels[aid.rating]
  return aid.note === null ? rating : `${rating} · ${aid.note}`
}
