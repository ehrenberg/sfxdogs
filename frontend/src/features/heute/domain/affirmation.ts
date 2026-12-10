const dayLength = 86_400_000

export function dayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / dayLength)
}

export function affirmationIndex(today: Date, steps: number, count: number): number {
  return count === 0 ? -1 : (dayNumber(today) + steps) % count
}
