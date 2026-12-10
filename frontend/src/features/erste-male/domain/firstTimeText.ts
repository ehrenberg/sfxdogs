import type { FirstTime, FirstTimeCategory } from '@/data'

export const categoryLabels: Record<FirstTimeCategory, string> = {
  training: 'Training',
  everyday: 'Alltag',
  health: 'Gesundheit',
}

export const allCategories = 'all'

export type CategoryFilter = FirstTimeCategory | typeof allCategories

export const categoryOptions: readonly { value: FirstTimeCategory; label: string }[] = [
  { value: 'training', label: categoryLabels.training },
  { value: 'everyday', label: categoryLabels.everyday },
  { value: 'health', label: categoryLabels.health },
]

export const filterOptions: readonly { value: CategoryFilter; label: string }[] = [
  { value: allCategories, label: 'Alle' },
  ...categoryOptions,
]

export function filterByCategory<Entry extends Pick<FirstTime, 'category'>>(
  entries: readonly Entry[],
  filter: string,
): Entry[] {
  return filter === allCategories
    ? [...entries]
    : entries.filter((entry) => entry.category === filter)
}

export function wallCount(count: number, owner: string): string {
  if (count === 0) {
    return `Noch kein Zettel an ${owner} Wand`
  }
  return count === 1 ? `1 Zettel an ${owner} Wand` : `${String(count)} Zettel an ${owner} Wand`
}

export function isRecent(happenedOn: string, earliest: string): boolean {
  return happenedOn >= earliest
}
