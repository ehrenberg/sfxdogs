import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { createMemoryHistory } from 'vue-router'
import App from '@/app/App.vue'
import UpdatePrompt from '@/app/UpdatePrompt.vue'
import { navigationEntries } from '@/app/navigation'
import { createAppRouter } from '@/app/router'
import { useAppUpdate } from '@/app/useAppUpdate'
import { appVersion } from '@/app/version'

const serviceWorker = vi.hoisted(() => ({
  needRefresh: { value: false },
  updateServiceWorker: vi.fn<() => Promise<void>>(),
}))

vi.mock('virtual:pwa-register/vue', () => ({
  useRegisterSW: () => serviceWorker,
}))

beforeEach(() => {
  serviceWorker.needRefresh = ref(false)
  serviceWorker.updateServiceWorker = vi.fn<() => Promise<void>>().mockResolvedValue()
})

async function mountApp(path: string) {
  const router = createAppRouter(createMemoryHistory())
  await router.push(path)
  await router.isReady()
  const app = mount(App, { global: { plugins: [router] }, attachTo: document.body })
  return { app, router }
}

describe('App', () => {
  it('begrüßt auf Heute im Ton der App', async () => {
    const { app } = await mountApp('/')
    expect(app.find('h1').text()).toBe('Hallo SFX Dogs')
    expect(document.title).toBe('Heute | SFX Dogs')
    app.unmount()
  })

  it.each(navigationEntries.filter((entry) => entry.name !== 'heute'))(
    'zeigt $label mit eigenem Titel und leerem Zustand',
    async (entry) => {
      const { app } = await mountApp(entry.path)
      expect(app.find('h1').text()).toBe(entry.label)
      expect(app.find('.empty-state p').text()).not.toBe('')
      expect(document.title).toBe(`${entry.label} | SFX Dogs`)
      app.unmount()
    },
  )

  it('führt unbekannte Adressen zu Heute', async () => {
    const { app, router } = await mountApp('/gibt/es/nicht')
    expect(router.currentRoute.value.name).toBe('heute')
    app.unmount()
  })

  it('hat genau einen Hauptbereich und zwei Navigationen mit demselben Namen', async () => {
    const { app } = await mountApp('/')
    expect(app.findAll('main')).toHaveLength(1)
    expect(app.find('main').attributes('id')).toBe('inhalt')
    const labels = app.findAll('nav').map((nav) => nav.attributes('aria-label'))
    expect(labels).toEqual(['Hauptnavigation', 'Hauptnavigation'])
    app.unmount()
  })

  it('setzt den Fokus nach einem Seitenwechsel auf den Inhalt', async () => {
    const { app, router } = await mountApp('/')
    expect(document.activeElement).toBe(document.body)
    await router.push('/snacks')
    await flushPromises()
    expect(document.activeElement).toBe(app.find('main').element)
    app.unmount()
  })

  it('springt über den Skip Link zum Inhalt', async () => {
    const { app } = await mountApp('/')
    const skip = app.find('a[href="#inhalt"]')
    expect(skip.text()).toBe('Zum Inhalt springen')
    await skip.trigger('click')
    expect(document.activeElement).toBe(app.find('main').element)
    app.unmount()
  })
})

describe('UpdatePrompt', () => {
  it('bleibt still, solange keine neue Version wartet', () => {
    const prompt = mount(UpdatePrompt)
    expect(prompt.attributes('role')).toBe('status')
    expect(prompt.text()).toBe('')
  })

  it('meldet eine neue Version und lädt erst auf Klick neu', async () => {
    serviceWorker.needRefresh.value = true
    const prompt = mount(UpdatePrompt)
    expect(prompt.text()).toContain('Neue Version bereit')
    expect(serviceWorker.updateServiceWorker).not.toHaveBeenCalled()
    await prompt.findAll('button')[0]?.trigger('click')
    expect(serviceWorker.updateServiceWorker).toHaveBeenCalledOnce()
  })

  it('lässt sich auf später verschieben', async () => {
    serviceWorker.needRefresh.value = true
    const prompt = mount(UpdatePrompt)
    await prompt.find('button[aria-label="Später"]').trigger('click')
    expect(prompt.text()).toBe('')
    expect(serviceWorker.updateServiceWorker).not.toHaveBeenCalled()
  })
})

describe('useAppUpdate', () => {
  it('reicht den Zustand des Service Workers durch', async () => {
    const update = useAppUpdate()
    expect(update.updateReady.value).toBe(false)
    serviceWorker.needRefresh.value = true
    expect(update.updateReady.value).toBe(true)
    await update.applyUpdate()
    expect(serviceWorker.updateServiceWorker).toHaveBeenCalledOnce()
    update.postpone()
    expect(serviceWorker.needRefresh.value).toBe(false)
  })
})

describe('appVersion', () => {
  it('kommt zur Bauzeit aus package.json', async () => {
    const packageJson = await import('../../../package.json')
    expect(appVersion).toBe(packageJson.default.version)
    expect(appVersion).toMatch(/^\d+\.\d+\.\d+/)
  })
})
