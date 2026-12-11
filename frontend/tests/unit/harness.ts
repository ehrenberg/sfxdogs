import { flushPromises, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import type { Pinia } from 'pinia'
import { afterEach, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import type { Router } from 'vue-router'
import App from '@/app/App.vue'
import { setDataLayer } from '@/app/dataLayer'
import { installOnboardingGuard } from '@/app/guards'
import { createAppRouter } from '@/app/router'
import type { DataLayer, Dog, Fetcher } from '@/data'
import type { StageRenderer } from '@/features/charakter/scene/stage'
import { createTestClock, openTestLayer } from './data/helpers'
import type { TestClock } from './data/helpers'

const sceneStub = vi.hoisted((): { renderer: StageRenderer | null } => ({ renderer: null }))

export function useSceneRenderer(renderer: StageRenderer | null): void {
  sceneStub.renderer = renderer
}

vi.mock('@/features/charakter/scene/webgl', () => ({
  rendererFactory: { create: () => sceneStub.renderer },
}))

vi.mock('virtual:pwa-register/vue', async () => {
  const { ref } = await import('vue')
  return {
    useRegisterSW: () => ({
      needRefresh: ref(false),
      updateServiceWorker: () => Promise.resolve(),
    }),
  }
})

export interface Harness {
  layer: DataLayer
  time: TestClock
  pinia: Pinia
  router: Router
  dogs: Dog[]
  mountApp: (path?: string) => Promise<VueWrapper>
}

const mounted: VueWrapper[] = []

afterEach(() => {
  for (const wrapper of mounted.splice(0)) {
    wrapper.unmount()
  }
  setDataLayer(undefined)
  sceneStub.renderer = null
  document.body.innerHTML = ''
  document.documentElement.className = ''
})

export async function settle(rounds = 15): Promise<void> {
  for (let round = 0; round < rounds; round += 1) {
    await flushPromises()
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
  await flushPromises()
}

export async function createHarness(
  options: { dogs?: readonly string[]; now?: string; fetcher?: Fetcher } = {},
): Promise<Harness> {
  const time = createTestClock(options.now ?? '2026-12-08T17:40:00.000Z')
  const layer = await openTestLayer({
    clock: time.clock,
    ...(options.fetcher ? { fetcher: options.fetcher } : {}),
  })
  setDataLayer(layer)
  const dogs: Dog[] = []
  for (const name of options.dogs ?? ['Bruno']) {
    dogs.push(await layer.dogs.create({ name }))
    time.advance(1000)
  }
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createAppRouter(createMemoryHistory())
  installOnboardingGuard(router, pinia)

  async function mountApp(path = '/'): Promise<VueWrapper> {
    await router.push(path)
    await router.isReady()
    const app = mount(App, { global: { plugins: [pinia, router] }, attachTo: document.body })
    mounted.push(app)
    await settle()
    return app
  }

  return { layer, time, pinia, router, dogs, mountApp }
}

export function buttonNamed(name: string, root: ParentNode = document): HTMLElement {
  const found = [...root.querySelectorAll<HTMLElement>('button, a')].find(
    (candidate) =>
      candidate.textContent.trim() === name || candidate.getAttribute('aria-label') === name,
  )
  if (!found) {
    throw new Error(`Kein Knopf mit dem Namen ${name}`)
  }
  return found
}

export async function click(name: string, root: ParentNode = document): Promise<void> {
  buttonNamed(name, root).click()
  await settle()
}

export async function fill(
  label: string,
  value: string,
  root: ParentNode = document,
): Promise<void> {
  const labelElement = [...root.querySelectorAll('label')].find(
    (candidate) => candidate.textContent.trim() === label,
  )
  const field = labelElement?.control
  if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) {
    throw new Error(`Kein Feld mit dem Label ${label}`)
  }
  field.value = value
  field.dispatchEvent(new Event('input', { bubbles: true }))
  await flushPromises()
}

export async function chooseFile(input: Element | null, file: File): Promise<void> {
  if (!(input instanceof HTMLInputElement)) {
    throw new Error('Kein Dateifeld gefunden')
  }
  Object.defineProperty(input, 'files', { value: [file], configurable: true })
  input.dispatchEvent(new Event('change', { bubbles: true }))
  await settle()
}
