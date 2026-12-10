import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { dataLayer } from '@/app/dataLayer'
import { addDays, dayRange } from '@/app/dates'
import { useLive } from '@/app/useLive'
import { useDogsStore } from '@/features/hunde/store'
import { walkPathDays } from '@/features/heute/domain/walkPath'
import type { WeekCardInput } from './domain/weekCard'

export const useWeekStore = defineStore('week', () => {
  const data = dataLayer()
  const dogs = useDogsStore()
  const today = ref(data.clock())
  const range = computed(() => dayRange(addDays(today.value, 1 - walkPathDays), walkPathDays))

  const moments = useLive(
    () =>
      dogs.currentDogId === ''
        ? undefined
        : data.moments.watchForDog(dogs.currentDogId, range.value),
    [],
  )
  const walks = useLive(
    () =>
      dogs.currentDogId === '' ? undefined : data.walks.watchForDog(dogs.currentDogId, range.value),
    [],
  )
  const firstTimes = useLive(
    () => (dogs.currentDogId === '' ? undefined : data.firstTimes.watchForDog(dogs.currentDogId)),
    [],
  )

  const input = computed<WeekCardInput>(() => ({
    dogName: dogs.currentDog?.name ?? '',
    momentTimes: moments.state.value.map((moment) => moment.happenedAt),
    walks: walks.state.value,
    firstTimes: firstTimes.state.value,
    today: today.value,
  }))

  function refreshToday(): void {
    today.value = data.clock()
  }

  return { today, input, refreshToday }
})
