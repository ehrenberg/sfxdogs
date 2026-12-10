import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { dataLayer } from '@/app/dataLayer'
import { useLive } from '@/app/useLive'
import { OfflineError, signedOutState, toTimestamp } from '@/data'
import { accountHintKey, shouldSuggestAccount } from './domain/accountText'
import type { SyncProblem } from './domain/accountText'

export const autoSyncDelay = 3000

export const useAccountStore = defineStore('account', () => {
  const data = dataLayer()
  const live = useLive(() => data.account.watchState(), signedOutState)
  const pendingLive = useLive(() => data.account.watchPending(), 0)
  const syncing = ref(false)
  const syncProblem = ref<SyncProblem>('none')
  const hintDue = ref(false)

  const state = computed(() => live.state.value)
  const status = computed(() => live.state.value.status)
  const pending = computed(() => pendingLive.state.value)

  async function syncNow(): Promise<boolean> {
    if ((await data.account.state()).status !== 'ready') {
      return false
    }
    syncing.value = true
    try {
      await data.account.sync()
      syncProblem.value = 'none'
      return true
    } catch (error) {
      syncProblem.value = error instanceof OfflineError ? 'offline' : 'failed'
      return false
    } finally {
      syncing.value = false
    }
  }

  function startAutoSync(delay = autoSyncDelay): () => void {
    let timer: ReturnType<typeof setTimeout> | undefined
    const stopStatus = watch(
      status,
      (current) => {
        if (current === 'ready') {
          void syncNow()
        }
      },
      { immediate: true },
    )
    const stopPending = watch(pending, (current) => {
      if (current > 0 && status.value === 'ready') {
        clearTimeout(timer)
        timer = setTimeout(() => void syncNow(), delay)
      }
    })
    const onOnline = (): void => {
      void syncNow()
    }
    const onVisible = (): void => {
      if (document.visibilityState === 'visible') {
        void syncNow()
      }
    }
    window.addEventListener('online', onOnline)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      stopStatus()
      stopPending()
      clearTimeout(timer)
      window.removeEventListener('online', onOnline)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }

  async function refreshHint(): Promise<void> {
    if ((await data.account.state()).status !== 'signedOut') {
      hintDue.value = false
      return
    }
    const last = await data.settings.get(accountHintKey)
    const entries = (await data.walks.list()).length + (await data.moments.list()).length
    hintDue.value = shouldSuggestAccount(
      entries,
      typeof last === 'string' ? last : null,
      data.clock(),
    )
  }

  async function postponeHint(): Promise<void> {
    hintDue.value = false
    await data.settings.set(accountHintKey, toTimestamp(data.clock()))
  }

  return {
    state,
    status,
    pending,
    syncing,
    syncProblem,
    hintDue,
    syncNow,
    startAutoSync,
    refreshHint,
    postponeHint,
    requestCode: (email: string) => data.account.requestLogin(email),
    verifyCode: (email: string, code: string) => data.account.verify({ email, code }),
    verifyToken: (token: string) => data.account.verify({ token }),
    newRecoveryCode: () => data.account.newRecoveryCode(),
    setUpKey: (recoveryCode: string) => data.account.setUpKey(recoveryCode),
    unlock: (recoveryCode: string) => data.account.unlock(recoveryCode),
    logout: () => data.account.logout(),
    deleteAccount: () => data.account.deleteAccount(),
  }
})
