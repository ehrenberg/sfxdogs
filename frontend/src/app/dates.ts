import { toLocalDate, toTimestamp } from '@/data'

const locale = 'de-DE'
const longDateFormat = new Intl.DateTimeFormat(locale, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})
const dayMonthFormat = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' })
const dayMonthYearFormat = new Intl.DateTimeFormat(locale, {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
const timeFormat = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' })

export function parseLocalDate(day: string): Date {
  const [year = 1970, month = 1, date = 1] = day.split('-').map(Number)
  return new Date(year, month - 1, date)
}

export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

export function localDayOf(timestamp: string): string {
  return toLocalDate(new Date(timestamp))
}

export function lastDays(today: Date, count: number): string[] {
  return Array.from({ length: count }, (_, index) => toLocalDate(addDays(today, index - count + 1)))
}

export function dayRange(from: Date, days: number): { from: string; to: string } {
  const start = startOfLocalDay(from)
  return { from: toTimestamp(start), to: toTimestamp(addDays(start, days)) }
}

export function formatLongDate(date: Date): string {
  return longDateFormat.format(date)
}

export function formatDay(day: string, today: Date): string {
  const date = parseLocalDate(day)
  return date.getFullYear() === today.getFullYear()
    ? dayMonthFormat.format(date)
    : dayMonthYearFormat.format(date)
}

export function formatTime(timestamp: string): string {
  return timeFormat.format(new Date(timestamp))
}

export function formatDayAndTime(timestamp: string, today: Date): string {
  const day = localDayOf(timestamp)
  const time = formatTime(timestamp)
  if (day === toLocalDate(today)) {
    return `heute ${time}`
  }
  if (day === toLocalDate(addDays(today, -1))) {
    return `gestern ${time}`
  }
  return `${formatDay(day, today)}, ${time}`
}
