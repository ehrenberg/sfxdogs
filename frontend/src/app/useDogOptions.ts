import { computed } from 'vue'
import type { ComputedRef } from 'vue'
import type { DogColor } from '@/data'
import { useDogsStore } from '@/features/hunde/store'

export interface DogChoice {
  id: string
  name: string
  tone: DogColor
  photo: string
}

export function useDogOptions(): ComputedRef<DogChoice[]> {
  const dogs = useDogsStore()
  return computed(() =>
    dogs.dogs.map((dog) => ({
      id: dog.id,
      name: dog.name,
      tone: dog.color,
      photo: dogs.photoUrls[dog.id] ?? '',
    })),
  )
}
