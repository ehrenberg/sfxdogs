import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { dataLayer } from '@/app/dataLayer'
import { useLive } from '@/app/useLive'
import { toTimestamp } from '@/data'
import type { FeedbackDraft, FeedbackPayload, SurveyQuestion } from '@/data'
import {
  isSurveyCheckDue,
  surveyCheckedKey,
  surveyEnabledKey,
  surveyHandledKey,
} from './domain/feedbackText'

export const useFeedbackStore = defineStore('feedback', () => {
  const data = dataLayer()
  const enabledSetting = useLive(() => data.settings.watch(surveyEnabledKey), null)
  const question = ref<SurveyQuestion | null>(null)
  const thanked = ref(false)

  const surveyEnabled = computed(() => enabledSetting.state.value === true)

  function payload(draft: FeedbackDraft): FeedbackPayload {
    return data.feedback.payload(draft)
  }

  function send(draft: FeedbackDraft, trap: string): Promise<void> {
    return data.feedback.send(draft, trap)
  }

  async function loadQuestion(force = false): Promise<void> {
    if ((await data.settings.get(surveyEnabledKey)) !== true) {
      question.value = null
      return
    }
    const checkedAt = await data.settings.get(surveyCheckedKey)
    if (
      !force &&
      !isSurveyCheckDue(typeof checkedAt === 'string' ? checkedAt : null, data.clock())
    ) {
      return
    }
    try {
      const current = await data.feedback.currentQuestion()
      await data.settings.set(surveyCheckedKey, toTimestamp(data.clock()))
      const handled = await data.settings.get(surveyHandledKey)
      question.value = current !== null && current.id !== handled ? current : null
    } catch {
      question.value = null
    }
  }

  async function setSurveyEnabled(enabled: boolean): Promise<void> {
    await data.settings.set(surveyEnabledKey, enabled)
    thanked.value = false
    await loadQuestion(true)
  }

  async function close(): Promise<void> {
    if (question.value) {
      await data.settings.set(surveyHandledKey, question.value.id)
      question.value = null
    }
  }

  async function answer(option: number): Promise<void> {
    if (!question.value) {
      return
    }
    await data.feedback.answer(question.value.id, option)
    thanked.value = true
    await close()
  }

  return {
    surveyEnabled,
    question,
    thanked,
    payload,
    send,
    loadQuestion,
    setSurveyEnabled,
    answer,
    dismiss: close,
  }
})
