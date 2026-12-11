import { defineStore } from 'pinia'
import { ref } from 'vue'
import { dataLayer } from '@/app/dataLayer'
import type { AdminFeedback, AdminLearning, AdminOverview, AdminQuestion } from '@/data'

export const useAdminStore = defineStore('admin', () => {
  const data = dataLayer()
  const feedback = ref<AdminFeedback[]>([])
  const questions = ref<AdminQuestion[]>([])
  const learning = ref<AdminLearning>({ visibleFrom: 0, contributors: 0, terms: [] })

  const overview = ref<AdminOverview | null>(null)

  async function loadOverview(): Promise<void> {
    overview.value = await data.admin.overview()
  }

  async function load(): Promise<void> {
    feedback.value = await data.admin.feedback()
    questions.value = await data.admin.questions()
    learning.value = await data.admin.learning()
  }

  async function deleteFeedback(id: string): Promise<void> {
    await data.admin.deleteFeedback(id)
    await load()
  }

  async function createQuestion(text: string, options: readonly string[]): Promise<void> {
    await data.admin.createQuestion(text, options)
    await load()
  }

  async function setActive(id: string, active: boolean): Promise<void> {
    await data.admin.setActive(id, active)
    await load()
  }

  async function deleteQuestion(id: string): Promise<void> {
    await data.admin.deleteQuestion(id)
    await load()
  }

  async function setTermApproved(id: string, approved: boolean): Promise<void> {
    await data.admin.setTermApproved(id, approved)
    await load()
  }

  async function setTermLabel(id: string, label: string): Promise<void> {
    await data.admin.setTermLabel(id, label)
    await load()
  }

  return {
    overview,
    feedback,
    questions,
    learning,
    load,
    loadOverview,
    deleteFeedback,
    createQuestion,
    setActive,
    deleteQuestion,
    setTermApproved,
    setTermLabel,
  }
})
