import type { FeedbackKind, FeedbackPayload } from '@/data'

export const surveyEnabledKey = 'device.surveyEnabled'
export const surveyHandledKey = 'device.surveyHandledId'
export const surveyCheckedKey = 'device.surveyCheckedAt'
export const hoursBetweenSurveyChecks = 12

const millisecondsPerHour = 3_600_000

export const kindLabels: Readonly<Record<FeedbackKind, string>> = {
  idea: 'Idee',
  bug: 'Fehler',
  praise: 'Lob',
}

export function kindLabel(kind: string): string {
  return kind in kindLabels ? kindLabels[kind as FeedbackKind] : kind
}

export interface PreviewRow {
  label: string
  value: string
}

export function previewRows(payload: FeedbackPayload): PreviewRow[] {
  return [
    { label: 'Art', value: kindLabels[payload.kind] },
    { label: 'Nachricht', value: payload.message === '' ? 'Noch leer' : payload.message },
    { label: 'Version der App', value: payload.appVersion },
    { label: 'Antwort an', value: payload.contact ?? 'Keine Adresse' },
  ]
}

export function isSurveyCheckDue(lastCheckedAt: string | null, now: Date): boolean {
  return (
    lastCheckedAt === null ||
    now.getTime() - Date.parse(lastCheckedAt) >= hoursBetweenSurveyChecks * millisecondsPerHour
  )
}

export function parseOptions(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
}

export function countText(option: string, count: number): string {
  return `${option}: ${String(count)}`
}
