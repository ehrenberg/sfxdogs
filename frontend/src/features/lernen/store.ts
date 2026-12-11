import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { dataLayer } from '@/app/dataLayer'
import { useLive } from '@/app/useLive'
import { learningEnabledKey } from '@/data'
import type { LearningCandidate, LearningTerm } from '@/data'
import type { LearningPreview } from './domain/learningText'

export const useLearningStore = defineStore('learning', () => {
  const data = dataLayer()
  const enabledSetting = useLive(() => data.settings.watch(learningEnabledKey), false)
  const preview = ref<LearningPreview | null>(null)
  const candidates = ref<LearningCandidate[]>([])
  const suggestions = useLive(() => data.learning.watchSuggestions(), [])

  const enabled = computed(() => enabledSetting.state.value === true)
  const undecided = computed(() => enabledSetting.state.value === null)

  async function loadPreview(): Promise<void> {
    preview.value = await data.learning.preview()
    candidates.value = await data.learning.candidates()
  }

  async function setIncluded(term: LearningTerm, included: boolean): Promise<void> {
    await data.learning.setIncluded({ kind: term.kind, text: term.text }, included)
    await loadPreview()
    await sendQuietly()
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

  async function choose(wanted: boolean): Promise<void> {
    if (wanted) {
      await data.learning.enable()
    } else {
      await data.learning.decline()
    }
  }

  async function join(): Promise<void> {
    await data.learning.enable()
    await sendQuietly()
  }

  return {
    enabled,
    undecided,
    choose,
    join,
    preview,
    candidates,
    suggestions: suggestions.state,
    loadPreview,
    sendQuietly,
    setEnabled,
    setIncluded,
  }
})
