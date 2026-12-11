import type { LearningCandidate, LearningKind, LearningPackage, LearningTerm } from '@/data'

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

export const onboardingDescription =
  'Einmal pro Woche gehen Begriffe wie Themen und Hilfsmittel raus, ohne Bezug zu dir. Nie Notizen, Namen oder Gesundheit. Unter Mehr siehst du jede Zeile und kannst es ausschalten.'

export const inviteTitle = 'Hilfst du beim Lernen mit?'
export const inviteText =
  'Einmal pro Woche gehen Begriffe wie Themen und Hilfsmittel raus, ohne Bezug zu dir. Daraus werden Vorschläge für alle. Nie Notizen, Namen oder Gesundheit.'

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

export interface CandidateGroup {
  kind: LearningKind
  label: string
  candidates: LearningCandidate[]
}

export function candidateGroups(candidates: readonly LearningCandidate[]): CandidateGroup[] {
  const kinds: readonly LearningKind[] = ['tag', 'topic', 'aid', 'method']
  return kinds
    .map((kind) => ({
      kind,
      label: kindLabels[kind],
      candidates: candidates.filter((candidate) => candidate.kind === kind),
    }))
    .filter((group) => group.candidates.length > 0)
}

export const suggestionLimit = 6

export function suggestionsFor(
  terms: readonly LearningTerm[],
  kind: LearningKind,
  query: string,
  taken: readonly string[],
): string[] {
  const lower = (text: string): string => text.trim().toLocaleLowerCase('de')
  const known = new Set(taken.map(lower))
  const wanted = lower(query)
  return terms
    .filter((term) => term.kind === kind)
    .map((term) => term.text)
    .filter((text) => !known.has(lower(text)) && lower(text) !== wanted)
    .filter((text) => wanted === '' || lower(text).includes(wanted))
    .slice(0, suggestionLimit)
}
