import { addDays, localDayOf, startOfLocalDay } from '@/app/dates'
import { toLocalDate } from '@/data'
import type { Moment, Note, Tag, Walk, WalkTag } from '@/data'

const dayLength = 86_400_000
const weekLength = 7 * dayLength
const comparisonGapWeeks = 2
const rememberAfterDays = 21
const trendWindowDays = 14
const trendMinimumDays = 28
const patternMinimumWalks = 3
const patternMinimumDifference = 0.25
export const patternMinimumDays = 10
export const firstComparisonAfterDays = 7
export const weeksShown = 8

export type ProgressRange = 'week' | 'month' | 'all'

export const rangeOptions: readonly { value: ProgressRange; label: string }[] = [
  { value: 'week', label: 'Woche' },
  { value: 'month', label: 'Monat' },
  { value: 'all', label: 'Alles' },
]

export interface Counted {
  managed: number
  avoided: number
  escalated: number
}

type WalkCounts = Pick<Walk, 'walkedAt' | 'managed' | 'avoided' | 'escalated'>

export function rangeOf(value: string | undefined): ProgressRange {
  return rangeOptions.find((option) => option.value === value)?.value ?? 'all'
}

export function rangeStart(range: ProgressRange, now: Date): string {
  if (range === 'all') {
    return ''
  }
  return addDays(startOfLocalDay(now), range === 'week' ? -6 : -29).toISOString()
}

export function since<Entry>(
  entries: readonly Entry[],
  at: (entry: Entry) => string,
  from: string,
): Entry[] {
  return from === '' ? [...entries] : entries.filter((entry) => at(entry) >= from)
}

export function sumEncounters(walks: readonly Counted[]): Counted {
  return walks.reduce<Counted>(
    (sum, walk) => ({
      managed: sum.managed + walk.managed,
      avoided: sum.avoided + walk.avoided,
      escalated: sum.escalated + walk.escalated,
    }),
    { managed: 0, avoided: 0, escalated: 0 },
  )
}

export function totalOf(counted: Counted): number {
  return counted.managed + counted.avoided + counted.escalated
}

export function goodOf(counted: Counted): number {
  return counted.managed + counted.avoided
}

export function resolvedShareText(counted: Counted): string {
  const total = totalOf(counted)
  return total === 0 ? '0' : `${String(Math.round((goodOf(counted) / total) * 100))} %`
}

export function entryStreak(timestamps: readonly string[], now: Date): number {
  const days = new Set(timestamps.map((timestamp) => localDayOf(timestamp)))
  const today = startOfLocalDay(now)
  const start = days.has(toLocalDate(today)) ? today : addDays(today, -1)
  let streak = 0
  while (days.has(toLocalDate(addDays(start, -streak)))) {
    streak += 1
  }
  return streak
}

export function firstEntryAt(timestamps: readonly string[]): string {
  return timestamps.reduce(
    (earliest, timestamp) => (earliest === '' || timestamp < earliest ? timestamp : earliest),
    '',
  )
}

function daysBetween(from: string, now: Date): number {
  return Math.max(
    0,
    Math.round(
      (startOfLocalDay(now).getTime() - startOfLocalDay(new Date(from)).getTime()) / dayLength,
    ),
  )
}

export function sinceText(firstAt: string, now: Date): string {
  if (firstAt === '') {
    return 'ganz am Anfang'
  }
  const days = daysBetween(firstAt, now)
  if (days === 0) {
    return 'seit heute'
  }
  if (days < 14) {
    return days === 1 ? 'seit 1 Tag' : `seit ${String(days)} Tagen`
  }
  return `seit ${String(Math.floor(days / 7))} Wochen`
}

export function daysUntilFirstComparison(firstAt: string, now: Date): number {
  return firstAt === ''
    ? firstComparisonAfterDays
    : Math.max(0, firstComparisonAfterDays - daysBetween(firstAt, now))
}

export function waitingText(days: number): string {
  return days === 1
    ? 'Noch 1 Tag bis zum ersten Vergleich'
    : `Noch ${String(days)} Tage bis zum ersten Vergleich`
}

export function startOfWeek(date: Date): Date {
  const day = startOfLocalDay(date)
  return addDays(day, -((day.getDay() + 6) % 7))
}

export function isoWeek(date: Date): number {
  const thursday = addDays(startOfWeek(date), 3)
  const firstThursday = addDays(startOfWeek(new Date(thursday.getFullYear(), 0, 4)), 3)
  return 1 + Math.round((thursday.getTime() - firstThursday.getTime()) / weekLength)
}

export interface WeekBucket {
  label: string
  count: number
  current: boolean
}

export function weekBuckets(
  timestamps: readonly string[],
  now: Date,
  count: number = weeksShown,
): WeekBucket[] {
  const currentWeek = startOfWeek(now)
  return Array.from({ length: count }, (_, index) => {
    const start = addDays(currentWeek, (index - count + 1) * 7)
    const from = start.toISOString()
    const to = addDays(start, 7).toISOString()
    return {
      label: `KW ${String(isoWeek(start))}`,
      count: timestamps.filter((timestamp) => timestamp >= from && timestamp < to).length,
      current: index === count - 1,
    }
  })
}

export function bucketText(bucket: WeekBucket): string {
  return `${bucket.label}: ${String(bucket.count)} ${bucket.count === 1 ? 'guter Moment' : 'gute Momente'}`
}

export interface WeekComparison {
  earlier: { label: string; counted: Counted }
  latest: { label: string; counted: Counted }
  text: string
}

export function ratioOf(counted: Counted): string {
  return `${String(goodOf(counted))} von ${String(totalOf(counted))}`
}

export function compareWeeks(walks: readonly WalkCounts[], now: Date): WeekComparison | undefined {
  const weeks = new Map<number, WalkCounts[]>()
  for (const walk of walks) {
    if (totalOf(walk) > 0) {
      const start = startOfWeek(new Date(walk.walkedAt)).getTime()
      weeks.set(start, [...(weeks.get(start) ?? []), walk])
    }
  }
  const starts = [...weeks.keys()].sort((first, second) => first - second)
  const latestStart = starts.at(-1)
  const earlierStart = starts[0]
  if (latestStart === undefined || earlierStart === undefined) {
    return undefined
  }
  const gap = Math.round((latestStart - earlierStart) / weekLength)
  if (gap < comparisonGapWeeks) {
    return undefined
  }
  const earlier = sumEncounters(weeks.get(earlierStart) ?? [])
  const latest = sumEncounters(weeks.get(latestStart) ?? [])
  const isCurrent = latestStart === startOfWeek(now).getTime()
  const weeksAgo = Math.round((startOfWeek(now).getTime() - earlierStart) / weekLength)
  return {
    earlier: { label: `KW ${String(isoWeek(new Date(earlierStart)))}`, counted: earlier },
    latest: { label: `KW ${String(isoWeek(new Date(latestStart)))}`, counted: latest },
    text: `Vor ${String(weeksAgo)} Wochen ${ratioOf(earlier)} Begegnungen gut gelöst. ${isCurrent ? 'Diese Woche' : 'Zuletzt'} ${ratioOf(latest)}.`,
  }
}

export interface DistanceTrend {
  early: number
  recent: number
}

function average(values: readonly number[]): number {
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
}

export function distanceTrend(
  moments: readonly Pick<Moment, 'happenedAt' | 'distanceMeters'>[],
  now: Date,
): DistanceTrend | undefined {
  const measured = moments
    .flatMap((moment) =>
      moment.distanceMeters === null
        ? []
        : [{ at: Date.parse(moment.happenedAt), meters: moment.distanceMeters }],
    )
    .sort((first, second) => first.at - second.at)
  const start = measured[0]?.at
  if (start === undefined || now.getTime() - start < trendMinimumDays * dayLength) {
    return undefined
  }
  const window = trendWindowDays * dayLength
  const recent = measured.filter((entry) => entry.at >= now.getTime() - window)
  if (recent.length === 0) {
    return undefined
  }
  return {
    early: average(
      measured.filter((entry) => entry.at < start + window).map((entry) => entry.meters),
    ),
    recent: average(recent.map((entry) => entry.meters)),
  }
}

export interface Memory {
  text: string
  day: string
  weeksAgo: number
}

export function rememberWhen(
  notes: readonly Pick<Note, 'walkId' | 'text'>[],
  walks: readonly Pick<Walk, 'id' | 'walkedAt'>[],
  now: Date,
): Memory | undefined {
  const latest = addDays(now, -rememberAfterDays).toISOString()
  const candidates = notes
    .flatMap((note) => {
      const walk = walks.find((entry) => entry.id === note.walkId)
      return walk && walk.walkedAt <= latest && note.text.trim() !== ''
        ? [{ text: note.text.trim(), walkedAt: walk.walkedAt }]
        : []
    })
    .sort((first, second) => first.walkedAt.localeCompare(second.walkedAt))
  const oldest = candidates[0]
  return oldest
    ? {
        text: oldest.text,
        day: localDayOf(oldest.walkedAt),
        weeksAgo: Math.floor(daysBetween(oldest.walkedAt, now) / 7),
      }
    : undefined
}

export function memoryClosing(memory: Memory, trend: DistanceTrend | undefined): string {
  return trend && trend.recent < trend.early
    ? `Vor ${String(memory.weeksAgo)} Wochen wäre das undenkbar gewesen.`
    : 'Ihr seid seitdem jeden Tag weitergegangen.'
}

export function taggedDays(
  walks: readonly Pick<Walk, 'id' | 'walkedAt'>[],
  walkTags: readonly Pick<WalkTag, 'walkId'>[],
): number {
  const tagged = new Set(walkTags.map((entry) => entry.walkId))
  return new Set(
    walks.filter((walk) => tagged.has(walk.id)).map((walk) => localDayOf(walk.walkedAt)),
  ).size
}

export function patternWaitingText(days: number): string {
  return `Mit Tags an zehn Tagen erkennt die App erste Zusammenhänge. Bis jetzt: ${days === 1 ? '1 Tag' : `${String(days)} Tage`}.`
}

export interface Pattern {
  id: string
  text: string
  detail: string
}

function escalatedShare(walks: readonly Pick<Walk, 'escalated'>[]): number {
  return walks.filter((walk) => walk.escalated > 0).length / walks.length
}

function shareText(walks: readonly Pick<Walk, 'escalated'>[]): string {
  return `${String(walks.filter((walk) => walk.escalated > 0).length)} von ${String(walks.length)}`
}

export function tagPatterns(
  walks: readonly Pick<Walk, 'id' | 'escalated'>[],
  walkTags: readonly Pick<WalkTag, 'walkId' | 'tagId'>[],
  tags: readonly Pick<Tag, 'id' | 'name'>[],
): Pattern[] {
  return tags.flatMap((tag) => {
    const tagged = new Set(
      walkTags.filter((entry) => entry.tagId === tag.id).map((entry) => entry.walkId),
    )
    const withTag = walks.filter((walk) => tagged.has(walk.id))
    const without = walks.filter((walk) => !tagged.has(walk.id))
    if (withTag.length < patternMinimumWalks || without.length < patternMinimumWalks) {
      return []
    }
    const difference = escalatedShare(withTag) - escalatedShare(without)
    if (Math.abs(difference) < patternMinimumDifference) {
      return []
    }
    return [
      {
        id: tag.id,
        text:
          difference > 0
            ? `Bei „${tag.name}“ gab es öfter einen Ausraster.`
            : `Bei „${tag.name}“ blieb es öfter ruhig.`,
        detail: `Mit Ausraster: ${shareText(withTag)} Gassis mit „${tag.name}“, sonst ${shareText(without)}.`,
      },
    ]
  })
}

export function timeOfDayPattern(
  walks: readonly Pick<Walk, 'walkedAt' | 'escalated'>[],
): Pattern | undefined {
  const morning = walks.filter((walk) => new Date(walk.walkedAt).getHours() < 12)
  const evening = walks.filter((walk) => new Date(walk.walkedAt).getHours() >= 17)
  if (morning.length < patternMinimumWalks || evening.length < patternMinimumWalks) {
    return undefined
  }
  const difference = escalatedShare(evening) - escalatedShare(morning)
  if (Math.abs(difference) < patternMinimumDifference) {
    return undefined
  }
  return {
    id: 'time-of-day',
    text:
      difference > 0
        ? 'Morgens klappt es öfter als abends.'
        : 'Abends klappt es öfter als morgens.',
    detail: `Mit Ausraster: morgens ${shareText(morning)} Gassis, abends ${shareText(evening)}.`,
  }
}
