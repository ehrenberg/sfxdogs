import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { dataLayer } from '@/app/dataLayer'
import { useLive } from '@/app/useLive'
import { signedOutState } from '@/data'
import type { HealthEntry } from '@/data'
import { useDogsStore } from '@/features/hunde/store'
import type { HealthFields } from './domain/healthText'

export const useHealthStore = defineStore('health', () => {
  const data = dataLayer()
  const dogs = useDogsStore()
  const today = ref(data.clock())

  const entries = useLive(
    () =>
      dogs.currentDogId === '' ? undefined : data.healthEntries.watchForDog(dogs.currentDogId),
    [],
  )
  const account = useLive(() => data.account.watchState(), signedOutState)

  const hasAccount = computed(() => account.state.value.status !== 'signedOut')

  function refreshToday(): void {
    today.value = data.clock()
  }

  function add(fields: HealthFields): Promise<HealthEntry> {
    return data.healthEntries.create({ dogId: dogs.currentDogId, ...fields })
  }

  async function change(id: string, fields: HealthFields): Promise<void> {
    await data.healthEntries.update(id, fields)
  }

  async function remove(id: string): Promise<void> {
    await data.healthEntries.softDelete(id)
  }

  async function restore(id: string): Promise<void> {
    await data.healthEntries.restore(id)
  }

  return {
    today,
    entries: entries.state,
    hasAccount,
    refreshToday,
    add,
    change,
    remove,
    restore,
  }
})
