import type { Pinia } from 'pinia'
import type { Router } from 'vue-router'
import { useDogsStore } from '@/features/hunde/store'

export const welcomePath = '/willkommen'

export function installOnboardingGuard(router: Router, pinia: Pinia): void {
  router.beforeEach(async (to) => {
    const hasDog = await useDogsStore(pinia).hasAnyDog()
    if (!hasDog && to.meta.public !== true) {
      return welcomePath
    }
    if (hasDog && to.meta.onboarding === true) {
      return '/'
    }
    return true
  })
}
