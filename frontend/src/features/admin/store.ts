import { defineStore } from 'pinia'
import { ref } from 'vue'
import { dataLayer } from '@/app/dataLayer'
import type { AdminFeedback, AdminQuestion } from '@/data'

export const useAdminStore = defineStore('admin', () => {
  const data = dataLayer()
  const feedback = ref<AdminFeedback[]>([])
  const questions = ref<AdminQuestion[]>([])

  async function load(): Promise<void> {
    feedback.value = await data.admin.feedback()
    questions.value = await data.admin.questions()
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

  return { feedback, questions, load, deleteFeedback, createQuestion, setActive, deleteQuestion }
})
