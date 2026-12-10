import { addDays, formatDay, parseLocalDate } from '@/app/dates'
import { healthKinds, toLocalDate } from '@/data'
import type { DogSex, HealthEntry, HealthKind } from '@/data'
import type { IconName } from '@/ui/icons'

export type HealthFields = Pick<
  HealthEntry,
  'kind' | 'title' | 'note' | 'happenedOn' | 'time' | 'until' | 'weightGrams'
>

export interface HealthDraft {
  kind: string
  title: string
  happenedOn: string
  time: string
  until: string
  weight: string
  note: string
}

export type HealthDraftErrors = Partial<
  Record<'title' | 'happenedOn' | 'time' | 'until' | 'weight', string>
>

export type HealthDraftResult =
  { ok: true; fields: HealthFields } | { ok: false; errors: HealthDraftErrors }

export interface HealthKindOption {
  value: HealthKind
  label: string
  icon: IconName
}

export interface HealthSection {
  kind: HealthKind
  label: string
  entries: HealthEntry[]
}

export const kindLabels: Readonly<Record<HealthKind, string>> = {
  vet: 'Tierarzt',
  medication: 'Medikamente',
  weight: 'Gewicht',
  heat: 'Läufigkeit',
  pain: 'Schmerzen und Auffälliges',
}

export const kindIcons: Readonly<Record<HealthKind, IconName>> = {
  vet: 'kalender',
  medication: 'medikament',
  weight: 'gewicht',
  heat: 'herz',
  pain: 'gesundheit',
}

const chipLabels: Readonly<Record<HealthKind, string>> = {
  vet: 'Tierarzt',
  medication: 'Medikament',
  weight: 'Gewicht',
  heat: 'Läufigkeit',
  pain: 'Auffälliges',
}

const titleLabels: Readonly<Record<HealthKind, string>> = {
  vet: 'Worum geht es?',
  medication: 'Medikament',
  weight: '',
  heat: '',
  pain: 'Was ist dir aufgefallen?',
}

const dateLabels: Readonly<Record<HealthKind, string>> = {
  vet: 'Termin am',
  medication: 'Seit',
  weight: 'Gewogen am',
  heat: 'Beginn',
  pain: 'Wann',
}

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/
const weightPattern = /^\d{1,3}([.,]\d{1,3})?$/
const maxWeightGrams = 200000
const titleLimit = 200
const noteLimit = 2000
const monthFormat = new Intl.DateTimeFormat('de-DE', { month: 'long' })
const weightFormat = new Intl.NumberFormat('de-DE', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

export function kindOf(value: string | undefined): HealthKind {
  return healthKinds.find((kind) => kind === value) ?? 'vet'
}

export function kindOptions(sex: DogSex | null | undefined): HealthKindOption[] {
  return healthKinds
    .filter((kind) => kind !== 'heat' || sex !== 'male')
    .map((kind) => ({ value: kind, label: chipLabels[kind], icon: kindIcons[kind] }))
}

export function titleLabel(kind: HealthKind): string {
  return titleLabels[kind]
}

export function dateLabel(kind: HealthKind): string {
  return dateLabels[kind]
}

export function weightText(grams: number): string {
  return `${weightFormat.format(grams / 1000)} kg`
}

export function parseWeight(input: string): number | null {
  const trimmed = input.trim()
  if (!weightPattern.test(trimmed)) {
    return null
  }
  const grams = Math.round(Number(trimmed.replace(',', '.')) * 1000)
  return grams >= 1 && grams <= maxWeightGrams ? grams : null
}

export function emptyDraft(kind: HealthKind, today: string): HealthDraft {
  return { kind, title: '', happenedOn: today, time: '', until: '', weight: '', note: '' }
}

export function draftOf(entry: HealthFields): HealthDraft {
  return {
    kind: entry.kind,
    title: entry.title ?? '',
    happenedOn: entry.happenedOn,
    time: entry.time ?? '',
    until: entry.until ?? '',
    weight: entry.weightGrams === null ? '' : String(entry.weightGrams / 1000).replace('.', ','),
    note: entry.note ?? '',
  }
}

function optional(text: string, limit: number): string | null {
  const trimmed = text.trim()
  return trimmed === '' ? null : trimmed.slice(0, limit)
}

export function readDraft(draft: HealthDraft): HealthDraftResult {
  const kind = kindOf(draft.kind)
  const errors: HealthDraftErrors = {}
  const title = kind === 'weight' || kind === 'heat' ? null : optional(draft.title, titleLimit)
  const time = kind === 'vet' ? optional(draft.time, 5) : null
  const until = kind === 'medication' ? optional(draft.until, 10) : null
  const weightGrams = kind === 'weight' ? parseWeight(draft.weight) : null

  if (draft.happenedOn === '') {
    errors.happenedOn = 'Wähl einen Tag aus.'
  }
  if (title === null && (kind === 'medication' || kind === 'pain')) {
    errors.title =
      kind === 'medication'
        ? 'Wie heißt das Medikament?'
        : 'Schreib kurz auf, was dir aufgefallen ist.'
  }
  if (time !== null && !timePattern.test(time)) {
    errors.time = 'Schreib die Uhrzeit so: 10:30.'
  }
  if (until !== null && until < draft.happenedOn) {
    errors.until = 'Das Ende liegt vor dem Anfang.'
  }
  if (kind === 'weight' && weightGrams === null) {
    errors.weight = 'Trag das Gewicht in Kilo ein, zum Beispiel 21,4.'
  }
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors }
  }
  return {
    ok: true,
    fields: {
      kind,
      title,
      note: optional(draft.note, noteLimit),
      happenedOn: draft.happenedOn,
      time,
      until,
      weightGrams,
    },
  }
}

function ofKind(entries: readonly HealthEntry[], kind: HealthKind): HealthEntry[] {
  return entries.filter((entry) => entry.kind === kind)
}

export function nextVetVisit(
  entries: readonly HealthEntry[],
  today: Date,
): HealthEntry | undefined {
  const todayDate = toLocalDate(today)
  return ofKind(entries, 'vet')
    .filter((entry) => entry.happenedOn >= todayDate)
    .sort(
      (first, second) =>
        first.happenedOn.localeCompare(second.happenedOn) ||
        (first.time ?? '').localeCompare(second.time ?? ''),
    )[0]
}

export function isCurrentMedication(entry: Pick<HealthEntry, 'until'>, today: Date): boolean {
  return entry.until === null || entry.until >= toLocalDate(today)
}

export function vetVisitText(entry: Pick<HealthEntry, 'happenedOn' | 'time'>, today: Date): string {
  const day = formatDay(entry.happenedOn, today)
  return entry.time === null ? day : `${day}, ${entry.time} Uhr`
}

export function weightComparison(entries: readonly HealthEntry[], today: Date): string {
  const [, previous] = ofKind(entries, 'weight')
  return previous?.weightGrams == null
    ? ''
    : `Davor ${weightText(previous.weightGrams)} am ${formatDay(previous.happenedOn, today)}`
}

export function nextHeatText(entries: readonly HealthEntry[], today: Date): string {
  const starts = ofKind(entries, 'heat').map((entry) => parseLocalDate(entry.happenedOn))
  const [latest] = starts
  const oldest = starts.at(-1)
  if (latest === undefined || oldest === undefined || starts.length < 2) {
    return ''
  }
  const dayLength = 24 * 60 * 60 * 1000
  const meanDays = Math.round(
    (latest.getTime() - oldest.getTime()) / dayLength / (starts.length - 1),
  )
  const next = addDays(latest, meanDays)
  return next.getTime() < today.getTime() ? '' : `Nächste etwa im ${monthFormat.format(next)}`
}

export function entryTitle(entry: HealthFields, today: Date): string {
  if (entry.kind === 'weight') {
    return entry.weightGrams === null ? 'Gewicht' : weightText(entry.weightGrams)
  }
  if (entry.kind === 'heat') {
    return `Ab ${formatDay(entry.happenedOn, today)}`
  }
  if (entry.kind === 'vet') {
    return entry.title ?? 'Tierarzt'
  }
  return entry.title ?? kindLabels[entry.kind]
}

export function entrySubtitle(entry: HealthFields, today: Date): string {
  const day = formatDay(entry.happenedOn, today)
  const lead: Readonly<Record<HealthKind, string>> = {
    vet: vetVisitText(entry, today),
    medication:
      entry.until === null ? `seit ${day}` : `seit ${day}, bis ${formatDay(entry.until, today)}`,
    weight: day,
    heat: '',
    pain: day,
  }
  return [lead[entry.kind], entry.note ?? ''].filter((part) => part !== '').join(' · ')
}

export function healthSections(entries: readonly HealthEntry[]): HealthSection[] {
  return healthKinds
    .map((kind) => ({ kind, label: kindLabels[kind], entries: ofKind(entries, kind) }))
    .filter((section) => section.entries.length > 0)
}

export function consentText(count: number): string {
  const amount = count === 1 ? '1 Eintrag' : `${String(count)} Einträge`
  return `Gesendet werden alle Einträge zur Gesundheit, gerade ${amount}: Art, Titel, Notiz, Datum, Uhrzeit und Gewicht. Sie werden vorher auf deinem Gerät verschlüsselt. Der Server kann sie nicht lesen. Du kannst das jederzeit wieder ausschalten.`
}

function entryAmount(count: number): string {
  return count === 1 ? '1 Eintrag liegt' : `${String(count)} Einträge liegen`
}

export function revokeText(count: number): string {
  return `Neue Einträge bleiben dann auf diesem Gerät. ${entryAmount(count)} schon verschlüsselt in deinem Konto. Du kannst sie dort löschen oder behalten. Auf diesem Gerät bleibt alles erhalten. Andere Geräte, die schon abgeglichen haben, behalten ihre Kopie.`
}

export function onServerText(count: number): string {
  return `${entryAmount(count)} noch verschlüsselt in deinem Konto.`
}
