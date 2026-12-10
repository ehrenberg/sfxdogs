import { maxActiveTasksPerDog } from '@/data'
import type { IconName } from '@/ui/icons'
import type { Method, MethodStatus, Moment, Topic, TopicPlace, TopicStatus } from '@/data'

const dayLength = 86_400_000
const comparisonWindowDays = 14
const comparisonMinimumDays = 28

export const placeLabels: Record<TopicPlace, string> = {
  outdoors: 'Draußen',
  onTheGo: 'Unterwegs',
  atHome: 'Zu Hause',
}

export const placeIcons: Record<TopicPlace, IconName> = {
  outdoors: 'draussen',
  onTheGo: 'unterwegs',
  atHome: 'zuhause',
}

export const topicStatusLabels: Record<TopicStatus, string> = {
  open: 'Offen',
  inProgress: 'In Arbeit',
  settled: 'Gefestigt',
}

export const methodStatusLabels: Record<MethodStatus, string> = {
  wantToTry: 'Will ich probieren',
  running: 'Läuft',
  helps: 'Hilft',
  doesNotFit: 'Passt nicht',
}

export const allPlaces = 'all'

export const placeOptions: readonly { value: TopicPlace; label: string }[] = [
  { value: 'outdoors', label: placeLabels.outdoors },
  { value: 'onTheGo', label: placeLabels.onTheGo },
  { value: 'atHome', label: placeLabels.atHome },
]

export const placeFilterOptions: readonly { value: string; label: string }[] = [
  { value: allPlaces, label: 'Alle' },
  ...placeOptions,
]

export const topicStatusOptions: readonly { value: TopicStatus; label: string }[] = [
  { value: 'open', label: topicStatusLabels.open },
  { value: 'inProgress', label: topicStatusLabels.inProgress },
  { value: 'settled', label: topicStatusLabels.settled },
]

export const methodStatusOptions: readonly { value: MethodStatus; label: string }[] = [
  { value: 'wantToTry', label: methodStatusLabels.wantToTry },
  { value: 'running', label: methodStatusLabels.running },
  { value: 'helps', label: methodStatusLabels.helps },
  { value: 'doesNotFit', label: methodStatusLabels.doesNotFit },
]

const statusOrder: readonly TopicStatus[] = ['inProgress', 'open', 'settled']

export function placeOf(value: string | undefined): TopicPlace | null {
  return placeOptions.find((option) => option.value === value)?.value ?? null
}

export function topicStatusOf(value: string | undefined): TopicStatus | undefined {
  return topicStatusOptions.find((option) => option.value === value)?.value
}

export function methodStatusOf(value: string | undefined): MethodStatus {
  return methodStatusOptions.find((option) => option.value === value)?.value ?? 'wantToTry'
}

export function filterByPlace<Entry extends Pick<Topic, 'place'>>(
  topics: readonly Entry[],
  filter: string,
): Entry[] {
  return filter === allPlaces ? [...topics] : topics.filter((topic) => topic.place === filter)
}

export function groupByStatus<Entry extends Pick<Topic, 'status'>>(
  topics: readonly Entry[],
): { status: TopicStatus; label: string; topics: Entry[] }[] {
  return statusOrder
    .map((status) => ({
      status,
      label: topicStatusLabels[status],
      topics: topics.filter((topic) => topic.status === status),
    }))
    .filter((group) => group.topics.length > 0)
}

export function methodCountText(methods: readonly Pick<Method, 'status'>[]): string {
  if (methods.length === 0) {
    return 'noch keine Methode'
  }
  const count = methods.length === 1 ? '1 Methode' : `${String(methods.length)} Methoden`
  const helping = methods.filter((method) => method.status === 'helps').length
  if (helping === 0) {
    return count
  }
  return `${count}, ${String(helping)} ${helping === 1 ? 'hilft' : 'helfen'}`
}

export function settledSince(statusChangedAt: string, now: Date): string {
  const days = Math.max(0, Math.floor((now.getTime() - Date.parse(statusChangedAt)) / dayLength))
  if (days === 0) {
    return 'seit heute'
  }
  if (days < 14) {
    return days === 1 ? 'seit 1 Tag' : `seit ${String(days)} Tagen`
  }
  return `seit ${String(Math.floor(days / 7))} Wochen`
}

export function topicSubtitle(
  topic: Pick<Topic, 'place' | 'status' | 'statusChangedAt'>,
  methods: readonly Pick<Method, 'status'>[],
  now: Date,
): string {
  const detail =
    topic.status === 'settled' ? settledSince(topic.statusChangedAt, now) : methodCountText(methods)
  return topic.place === null ? detail : `${placeLabels[topic.place]} · ${detail}`
}

export function topicCountText(count: number): string {
  if (count === 0) {
    return 'Noch keine Themen'
  }
  return count === 1 ? '1 Thema' : `${String(count)} Themen`
}

export function inboxText(count: number): string {
  return count === 1
    ? '1 geteilter Link wartet auf ein Thema'
    : `${String(count)} geteilte Links warten auf ein Thema`
}

export function activeTasksText(active: number): string {
  return `${String(active)} von höchstens ${String(maxActiveTasksPerDog)} aktiv`
}

export function methodSubtitle(method: Pick<Method, 'source' | 'url'>): string {
  if (method.source !== null) {
    return method.source
  }
  return method.url === null ? '' : 'Link'
}

function average(values: readonly number[]): number {
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
}

export function distanceComparison(
  moments: readonly Pick<Moment, 'happenedAt' | 'distanceMeters'>[],
  now: Date,
): string {
  const measured = moments
    .flatMap((moment) =>
      moment.distanceMeters === null
        ? []
        : [{ at: Date.parse(moment.happenedAt), meters: moment.distanceMeters }],
    )
    .sort((first, second) => first.at - second.at)
  const start = measured[0]?.at
  if (start === undefined || now.getTime() - start < comparisonMinimumDays * dayLength) {
    return ''
  }
  const window = comparisonWindowDays * dayLength
  const early = measured.filter((entry) => entry.at < start + window)
  const recent = measured.filter((entry) => entry.at >= now.getTime() - window)
  if (recent.length === 0) {
    return ''
  }
  return `Abstand im Schnitt ${String(average(early.map((entry) => entry.meters)))} m am Anfang, zuletzt ${String(average(recent.map((entry) => entry.meters)))} m.`
}
