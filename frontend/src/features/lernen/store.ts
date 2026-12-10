import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { dataLayer } from '@/app/dataLayer'
import { useLive } from '@/app/useLive'
import { learningEnabledKey } from '@/data'
import type { LearningPreview } from './domain/learningText'

export const useLearningStore = defineStore('learning', () => {
  const data = dataLayer()
  const enabledSetting = useLive(() => data.settings.watch(learningEnabledKey), null)
  const preview = ref<LearningPreview | null>(null)

  const enabled = computed(() => enabledSetting.state.value === true)

  async function loadPreview(): Promise<void> {
    preview.value = await data.learning.preview()
  }

  async function sendQuietly(): Promise<void> {
    try {
      await data.learning.sendIfDue()
    } catch {
      return
    }
  }

  async function setEnabled(wanted: boolean): Promise<void> {
    if (wanted) {
      await data.learning.enable()
      await data.learning.sendIfDue()
    } else {
      await data.learning.disable()
    }
  }

  return { enabled, preview, loadPreview, sendQuietly, setEnabled }
})
