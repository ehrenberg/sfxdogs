import { ref, watchEffect } from 'vue'
import type { Ref } from 'vue'
import type { LiveQuery } from '@/data'

export interface Live<Value> {
  state: Ref<Value>
  loaded: Ref<boolean>
  failed: Ref<boolean>
}

export function useLive<Value>(
  source: () => LiveQuery<Value> | undefined,
  initial: Value,
): Live<Value> {
  const state = ref(initial) as Ref<Value>
  const loaded = ref(false)
  const failed = ref(false)

  watchEffect((onCleanup) => {
    const query = source()
    state.value = initial
    failed.value = false
    if (!query) {
      loaded.value = true
      return
    }
    loaded.value = false
    const subscription = query.subscribe({
      next: (value) => {
        state.value = value
        loaded.value = true
      },
      error: () => {
        failed.value = true
        loaded.value = true
      },
    })
    onCleanup(() => {
      subscription.unsubscribe()
    })
  })

  return { state, loaded, failed }
}
