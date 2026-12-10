import { lastDays, localDayOf } from '@/app/dates'

export const walkPathDays = 14

export interface PathDay {
  date: string
  count: number
}

export function walkDays(
  happenedAt: readonly string[],
  today: Date,
  count: number = walkPathDays,
): PathDay[] {
  const perDay = new Map<string, number>()
  for (const timestamp of happenedAt) {
    const day = localDayOf(timestamp)
    perDay.set(day, (perDay.get(day) ?? 0) + 1)
  }
  return lastDays(today, count).map((date) => ({ date, count: perDay.get(date) ?? 0 }))
}

export function totalOf(days: readonly PathDay[]): number {
  return days.reduce((sum, day) => sum + day.count, 0)
}

export function pathCaption(total: number, days: number = walkPathDays): string {
  const noun = total === 1 ? 'guter Moment' : 'gute Momente'
  return `${noun} in ${String(days)} Tagen`
}

export function pathLabel(total: number, days: number = walkPathDays): string {
  return total === 0 ? 'Euer Weg beginnt heute' : `${String(total)} ${pathCaption(total, days)}`
}
