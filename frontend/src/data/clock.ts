export type Clock = () => Date

export const systemClock: Clock = () => new Date()

export function toTimestamp(date: Date): string {
  return date.toISOString()
}

export function toLocalDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
