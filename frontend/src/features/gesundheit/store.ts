import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { dataLayer } from '@/app/dataLayer'
import { useLive } from '@/app/useLive'
import { healthSyncKey, signedOutState } from '@/data'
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
  const all = useLive(() => data.healthEntries.watchList(), [])
  const consentSetting = useLive(() => data.settings.watch(healthSyncKey), null)
  const account = useLive(() => data.account.watchState(), signedOutState)
  const onServer = useLive(() => data.account.watchHealthOnServer(), 0)

  const syncAllowed = computed(() => consentSetting.state.value === true)
  const syncRevoked = computed(() => consentSetting.state.value === false)
  const hasAccount = computed(() => account.state.value.status !== 'signedOut')
  const syncLoaded = computed(() => consentSetting.loaded.value && onServer.loaded.value)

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

  async function allowSync(allowed: boolean): Promise<void> {
    await data.settings.set(healthSyncKey, allowed)
  }

  async function isOnServer(): Promise<boolean> {
    return (await data.account.healthOnServer()) > 0
  }

  async function forgetOnServer(): Promise<void> {
    await data.account.forgetHealth()
  }

  return {
    today,
    entries: entries.state,
    totalCount: computed(() => all.state.value.length),
    syncAllowed,
    syncRevoked,
    hasAccount,
    syncLoaded,
    onServerCount: onServer.state,
    isOnServer,
    forgetOnServer,
    refreshToday,
    add,
    change,
    remove,
    restore,
    allowSync,
  }
})
