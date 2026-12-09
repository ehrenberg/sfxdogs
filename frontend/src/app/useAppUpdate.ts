import { useRegisterSW } from 'virtual:pwa-register/vue'
import type { Ref } from 'vue'

export interface AppUpdate {
  updateReady: Ref<boolean>
  applyUpdate: () => Promise<void>
  postpone: () => void
}

export function useAppUpdate(): AppUpdate {
  const { needRefresh, updateServiceWorker } = useRegisterSW()
  return {
    updateReady: needRefresh,
    applyUpdate: () => updateServiceWorker(),
    postpone: () => {
      needRefresh.value = false
    },
  }
}
