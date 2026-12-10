import type { LearningKind, LearningPackage } from '@/data'

export type LearningPreview = Omit<LearningPackage, 'contributorId'>

export interface PreviewRow {
  label: string
  value: string
}

const kindLabels: Readonly<Record<LearningKind, string>> = {
  tag: 'Eigene Tags',
  topic: 'Themen',
  aid: 'Hilfsmittel',
  method: 'Methoden',
}

const adminKindLabels: Readonly<Record<string, string>> = {
  tag: 'Tag',
  topic: 'Thema',
  aid: 'Hilfsmittel',
  method: 'Methode',
}

export const neverSent: readonly string[] = [
  'Notizen',
  'Freitexte',
  'Gesundheit',
  'Namen deiner Hunde',
  'Orte',
  'Fotos',
  'Mailadresse',
]

function plural(count: number, one: string, many: string): string {
  return `${String(count)} ${count === 1 ? one : many}`
}

export function previewRows(preview: LearningPreview): PreviewRow[] {
  const kinds: readonly LearningKind[] = ['tag', 'topic', 'aid', 'method']
  return [
    ...kinds.map((kind) => {
      const texts = preview.terms.filter((term) => term.kind === kind).map((term) => term.text)
      return { label: kindLabels[kind], value: texts.length === 0 ? 'nichts' : texts.join(', ') }
    }),
    {
      label: 'Zähler',
      value: [
        plural(preview.entries, 'Eintrag', 'Einträge'),
        plural(preview.walks, 'Schnellcheck', 'Schnellchecks'),
        plural(preview.dogs, 'Hund', 'Hunde'),
      ].join(', '),
    },
    { label: 'App Version', value: preview.appVersion },
    { label: 'Kennung', value: 'zufällig, ohne Bezug zu deinem Konto oder Gerät' },
  ]
}

export function learningSubtitle(enabled: boolean): string {
  return enabled ? 'Ist an' : 'Ist aus'
}

export function toggleDescription(enabled: boolean): string {
  return enabled
    ? 'An. Einmal pro Woche geht dein Paket raus.'
    : 'Aus. Du kannst es jederzeit ändern.'
}

export function adminKindLabel(kind: string): string {
  return adminKindLabels[kind] ?? kind
}

export function devicesText(devices: number): string {
  return plural(devices, 'Gerät', 'Geräte')
}
