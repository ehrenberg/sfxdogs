import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { dataLayer } from '@/app/dataLayer'
import { addDays, dayRange } from '@/app/dates'
import { useLive } from '@/app/useLive'
import type { Aid, AidRating } from '@/data'
import { useDogsStore } from '@/features/hunde/store'
import { rankSnacks, snackWindowDays } from './domain/snackRanking'

export interface AidDraft {
  name: string
  rating: AidRating | null
  note: string | null
}

export const useSnacksStore = defineStore('snacks', () => {
  const data = dataLayer()
  const dogs = useDogsStore()
  const today = ref(data.clock())
  const range = computed(() => dayRange(addDays(today.value, 1 - snackWindowDays), snackWindowDays))

  const moments = useLive(
    () =>
      dogs.currentDogId === ''
        ? undefined
        : data.moments.watchForDog(dogs.currentDogId, range.value),
    [],
  )
  const aids = useLive(
    () => (dogs.currentDogId === '' ? undefined : data.aids.watchForDog(dogs.currentDogId)),
    [],
  )
  const ranking = computed(() => rankSnacks(moments.state.value))

  function refreshToday(): void {
    today.value = data.clock()
  }

  function addAid(draft: AidDraft): Promise<Aid> {
    return data.aids.create({ dogId: dogs.currentDogId, ...draft })
  }

  async function changeAid(id: string, draft: AidDraft): Promise<void> {
    await data.aids.update(id, draft)
  }

  async function removeAid(id: string): Promise<void> {
    await data.aids.softDelete(id)
  }

  async function restoreAid(id: string): Promise<void> {
    await data.aids.restore(id)
  }

  return { ranking, aids: aids.state, refreshToday, addAid, changeAid, removeAid, restoreAid }
})
