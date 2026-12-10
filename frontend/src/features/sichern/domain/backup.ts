import { toLocalDate } from '@/data'

export const lastBackupKey = 'device.lastBackupAt'

export function backupFileName(now: Date): string {
  return `sfxdogs-sicherung-${toLocalDate(now)}.json`
}

export function parseBackupText(text: string): unknown {
  try {
    const parsed: unknown = JSON.parse(text)
    return parsed
  } catch {
    return undefined
  }
}

export function lastBackupText(lastBackupAt: string | null, now: Date): string {
  if (lastBackupAt === null) {
    return 'Noch keine Sicherung'
  }
  const days = Math.floor((now.getTime() - Date.parse(lastBackupAt)) / 86_400_000)
  if (days <= 0) {
    return 'Zuletzt heute gesichert'
  }
  return days === 1 ? 'Zuletzt gestern gesichert' : `Zuletzt vor ${String(days)} Tagen gesichert`
}

export function importSummaryText(added: number, updated: number): string {
  const changed = added + updated
  if (changed === 0) {
    return 'Alles aus der Datei war schon da.'
  }
  return changed === 1 ? '1 Eintrag übernommen.' : `${String(changed)} Einträge übernommen.`
}
