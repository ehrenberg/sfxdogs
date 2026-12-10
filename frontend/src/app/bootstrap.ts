import { createPinia } from 'pinia'
import { createApp } from 'vue'
import type { App as VueApp } from 'vue'
import type { RouterHistory } from 'vue-router'
import { openDataLayer } from '@/data'
import type { DataLayerOptions } from '@/data'
import App from './App.vue'
import StartFailed from './StartFailed.vue'
import { setDataLayer } from './dataLayer'
import { installOnboardingGuard } from './guards'
import { createAppRouter } from './router'
import { appVersion } from './version'

export interface StartOptions {
  data?: Partial<DataLayerOptions>
  history?: RouterHistory
}

export async function startApp(root: Element, options: StartOptions = {}): Promise<VueApp> {
  try {
    setDataLayer(await openDataLayer({ appVersion, ...options.data }))
  } catch {
    const fallback = createApp(StartFailed)
    fallback.mount(root)
    return fallback
  }
  const pinia = createPinia()
  const router = createAppRouter(options.history)
  installOnboardingGuard(router, pinia)
  const app = createApp(App).use(pinia).use(router)
  await router.isReady()
  app.mount(root)
  return app
}
