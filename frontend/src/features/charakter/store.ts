import { defineStore } from 'pinia'
import { computed } from 'vue'
import { dataLayer } from '@/app/dataLayer'
import { useLive } from '@/app/useLive'
import { defaultLook, lookOf } from './domain/look'
import type { Look } from './domain/look'

export const scenePausedKey = 'device.scenePaused'
export const sceneEnabledKey = 'device.sceneEnabled'

export const useCharacterStore = defineStore('character', () => {
  const data = dataLayer()
  const stored = useLive(() => data.dogLooks.watchList(), [])
  const pausedSetting = useLive(() => data.settings.watch(scenePausedKey), null)

  const byDog = computed(
    () =>
      new Map(
        stored.state.value
          .filter((record) => record.deletedAt === null)
          .map((record) => [record.dogId, lookOf(record)]),
      ),
  )
  const enabledSetting = useLive(() => data.settings.watch(sceneEnabledKey), null)
  const paused = computed(() => pausedSetting.state.value === true)
  const enabled = computed(() => enabledSetting.state.value === true)

  function lookFor(dogId: string): Look {
    return byDog.value.get(dogId) ?? defaultLook(dogId)
  }

  function isCustom(dogId: string): boolean {
    return byDog.value.has(dogId)
  }

  async function save(dogId: string, look: Look): Promise<void> {
    await data.dogLooks.setForDog(dogId, look)
  }

  async function setPaused(wanted: boolean): Promise<void> {
    await data.settings.set(scenePausedKey, wanted)
  }

  async function setEnabled(wanted: boolean): Promise<void> {
    await data.settings.set(sceneEnabledKey, wanted)
  }

  return { paused, enabled, lookFor, isCustom, save, setPaused, setEnabled }
})
