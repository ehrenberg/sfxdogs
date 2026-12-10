import type { Dog, DogSex } from '@/data'

const sexLabels: Record<DogSex, string> = { male: 'Rüde', female: 'Hündin' }

export const sexOptions: readonly { value: DogSex; label: string }[] = [
  { value: 'male', label: sexLabels.male },
  { value: 'female', label: sexLabels.female },
]

export function ageInYears(born: string, today: Date): number {
  const [year = today.getFullYear(), month = 1] = born.split('-').map(Number)
  const hadBirthday = born.length === 4 || today.getMonth() + 1 >= month
  return Math.max(0, today.getFullYear() - year - (hadBirthday ? 0 : 1))
}

export function ageText(born: string, today: Date): string {
  const years = ageInYears(born, today)
  if (years === 0) {
    return 'noch kein Jahr alt'
  }
  return years === 1 ? '1 Jahr' : `${String(years)} Jahre`
}

export function describeDog(dog: Pick<Dog, 'sex' | 'born'>, today: Date): string {
  const parts = [
    ...(dog.sex === null ? [] : [sexLabels[dog.sex]]),
    ...(dog.born === null ? [] : [ageText(dog.born, today)]),
  ]
  return parts.join(', ')
}

export function parseBirthYear(input: string, today: Date): string | null | undefined {
  const trimmed = input.trim()
  if (trimmed === '') {
    return null
  }
  if (!/^\d{4}$/.test(trimmed)) {
    return undefined
  }
  const year = Number(trimmed)
  return year >= today.getFullYear() - 30 && year <= today.getFullYear() ? trimmed : undefined
}
