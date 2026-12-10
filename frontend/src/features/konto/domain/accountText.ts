import { formatDayAndTime } from '@/app/dates'
import { ApiError, KeyAlreadyExistsError, OfflineError, WrongRecoveryCodeError } from '@/data'
import type { AccountState } from '@/data'

export const accountHintKey = 'device.accountHintAt'
export const entriesBeforeHint = 5
export const daysBetweenHints = 7
export type SyncProblem = 'none' | 'offline' | 'failed'

const millisecondsPerDay = 86_400_000

export const fallbackError =
  'Das hat nicht geklappt. Deine Daten sind noch da. Versuch es gleich nochmal.'
export const offlineError =
  'Gerade gibt es keine Verbindung. Deine Einträge sind auf dem Gerät sicher. Versuch es später nochmal.'

export function errorText(error: unknown): string {
  if (error instanceof OfflineError) {
    return offlineError
  }
  if (error instanceof WrongRecoveryCodeError) {
    return 'Der Code passt nicht zu diesem Konto. Schau noch einmal drauf.'
  }
  if (error instanceof KeyAlreadyExistsError) {
    return 'Für dieses Konto gibt es schon einen Wiederherstellungscode. Gib ihn hier ein.'
  }
  if (error instanceof ApiError && error.detail !== '') {
    return error.detail
  }
  return fallbackError
}

export function accountSubtitle(state: AccountState): string {
  if (state.status === 'signedOut') {
    return 'Noch kein Konto'
  }
  return state.status === 'ready' ? state.email : 'Noch ein Schritt fehlt'
}

export function pendingText(pending: number): string {
  if (pending === 0) {
    return 'Alles ist abgeglichen.'
  }
  return pending === 1
    ? '1 Eintrag wartet auf den Abgleich.'
    : `${String(pending)} Einträge warten auf den Abgleich.`
}

export function lastSyncText(lastSyncAt: string | null, now: Date): string {
  return lastSyncAt === null
    ? 'Noch nicht abgeglichen'
    : `Zuletzt abgeglichen ${formatDayAndTime(lastSyncAt, now)}`
}

export function syncProblemText(problem: SyncProblem): string {
  if (problem === 'offline') {
    return offlineError
  }
  return problem === 'failed'
    ? 'Der Abgleich hat gerade nicht geklappt. Deine Einträge sind auf dem Gerät sicher. Es geht später von selbst weiter.'
    : ''
}

export function shouldSuggestAccount(
  entries: number,
  lastHintAt: string | null,
  now: Date,
): boolean {
  if (entries < entriesBeforeHint) {
    return false
  }
  if (lastHintAt === null) {
    return true
  }
  return now.getTime() - Date.parse(lastHintAt) >= daysBetweenHints * millisecondsPerDay
}
