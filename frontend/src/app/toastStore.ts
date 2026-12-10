import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface ToastRequest {
  message: string
  undo?: () => Promise<void> | void
}

export const toastDuration = 6000

export const useToastStore = defineStore('toast', () => {
  const open = ref(false)
  const message = ref('')
  const canUndo = ref(false)
  let undoAction: (() => Promise<void> | void) | undefined

  function show(request: ToastRequest): void {
    message.value = request.message
    undoAction = request.undo
    canUndo.value = request.undo !== undefined
    open.value = true
  }

  function dismiss(): void {
    open.value = false
    undoAction = undefined
    canUndo.value = false
  }

  async function undo(): Promise<void> {
    const action = undoAction
    dismiss()
    await action?.()
  }

  return { open, message, canUndo, show, dismiss, undo }
})
