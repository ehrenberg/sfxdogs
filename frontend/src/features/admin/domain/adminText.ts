import type { AdminOverview, AdminTerm } from '@/data'

export const adminOnlyText = 'Dieser Bereich ist nur für die Pflege der App.'
export const adminSignInText =
  'Melde dich mit der Mailadresse an, die auf dem Server als Admin eingetragen ist.'

export interface AdminFigure {
  label: string
  value: string
}

export interface AdminArea {
  title: string
  subtitle: string
  to: string
  icon: 'feedback' | 'frage' | 'funke'
}

function plural(count: number, one: string, many: string): string {
  return `${String(count)} ${count === 1 ? one : many}`
}

export function overviewFigures(overview: AdminOverview): AdminFigure[] {
  return [
    { label: 'Konten', value: String(overview.accounts) },
    { label: 'Angemeldete Geräte', value: String(overview.sessions) },
    { label: 'Gesicherte Datensätze', value: String(overview.syncRecords) },
    { label: 'Geräte, die beim Lernen helfen', value: String(overview.contributors) },
    { label: 'Antworten auf Mini Fragen', value: String(overview.answers) },
  ]
}

export function overviewAreas(overview: AdminOverview | null): AdminArea[] {
  return [
    {
      title: 'Feedback',
      subtitle: overview === null ? '' : plural(overview.feedback, 'Nachricht', 'Nachrichten'),
      to: '/admin/feedback',
      icon: 'feedback',
    },
    {
      title: 'Mini Fragen',
      subtitle: overview === null ? '' : plural(overview.questions, 'Frage', 'Fragen'),
      to: '/admin/fragen',
      icon: 'frage',
    },
    {
      title: 'Begriffe',
      subtitle:
        overview === null
          ? ''
          : `${String(overview.openTerms)} neu, ${String(overview.approvedTerms)} in der Auswahl`,
      to: '/admin/begriffe',
      icon: 'funke',
    },
  ]
}

export function adminSubtitle(overview: AdminOverview | null): string {
  if (overview === null) {
    return 'Feedback, Mini Fragen, Begriffe'
  }
  return `${plural(overview.openTerms, 'neuer Begriff', 'neue Begriffe')}, ${plural(overview.feedback, 'Nachricht', 'Nachrichten')}`
}

export function splitTerms(terms: readonly AdminTerm[]): {
  open: AdminTerm[]
  approved: AdminTerm[]
} {
  return {
    open: terms.filter((term) => !term.approved),
    approved: terms.filter((term) => term.approved),
  }
}
