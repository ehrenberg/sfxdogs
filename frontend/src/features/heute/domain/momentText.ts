import type { Moment, Topic } from '@/data'

export function momentMeta(
  moment: Pick<Moment, 'topicId' | 'distanceMeters' | 'snack'>,
  topics: readonly Pick<Topic, 'id' | 'title'>[],
): string[] {
  const topic = topics.find((candidate) => candidate.id === moment.topicId)
  return [
    ...(topic ? [topic.title] : []),
    ...(moment.distanceMeters === null ? [] : [`${String(moment.distanceMeters)} m`]),
    ...(moment.snack === null ? [] : [moment.snack]),
  ]
}

export function recentSnacks(moments: readonly Pick<Moment, 'snack'>[], limit = 4): string[] {
  const seen = new Set<string>()
  for (const moment of moments) {
    if (moment.snack !== null) {
      seen.add(moment.snack)
    }
  }
  return [...seen].slice(0, limit)
}

export function genitive(name: string): string {
  return /[sxzß]$/i.test(name) ? `${name}’` : `${name}s`
}
