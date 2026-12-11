import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import UpdatePrompt from '@/app/UpdatePrompt.vue'
import { navigationEntries } from '@/app/navigation'
import { useToastStore } from '@/app/toastStore'
import { useAppUpdate } from '@/app/useAppUpdate'
import { appVersion } from '@/app/version'
import { click, createHarness, settle } from '../harness'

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

describe('App', () => {
  it('zeigt Heute mit dem Namen des Hundes', async () => {
    const { mountApp } = await createHarness()
    const app = await mountApp('/')
    expect(app.find('h1').text()).toBe('Heute mit Bruno')
    expect(document.title).toBe('Home | SFX Dogs')
  })

  it.each(navigationEntries.filter((entry) => entry.name !== 'heute'))(
    'zeigt $label mit eigenem Titel',
    async (entry) => {
      const { mountApp } = await createHarness()
      const app = await mountApp(entry.path)
      expect(app.find('h1').text()).toBe(entry.label)
      expect(document.title).toBe(`${entry.label} | SFX Dogs`)
    },
  )

  it('führt unbekannte Adressen zu Heute', async () => {
    const { mountApp, router } = await createHarness()
    await mountApp('/gibt/es/nicht')
    expect(router.currentRoute.value.name).toBe('heute')
  })

  it('hat genau einen Hauptbereich und zwei Navigationen mit demselben Namen', async () => {
    const { mountApp } = await createHarness()
    const app = await mountApp('/')
    expect(app.findAll('main')).toHaveLength(1)
    expect(app.find('main').attributes('id')).toBe('inhalt')
    const labels = app.findAll('nav').map((nav) => nav.attributes('aria-label'))
    expect(labels).toEqual(['Hauptnavigation', 'Hauptnavigation'])
  })

  it('setzt den Fokus nach einem Seitenwechsel auf den Inhalt', async () => {
    const { mountApp, router } = await createHarness()
    const app = await mountApp('/')
    expect(document.activeElement).toBe(document.body)
    await router.push('/tasche')
    await flushPromises()
    expect(document.activeElement).toBe(app.find('main').element)
  })

  it('führt über die Marke im Kopf zurück zur Startseite', async () => {
    const { mountApp, router } = await createHarness()
    const app = await mountApp('/mehr')
    await app.find('.app-header__brand a').trigger('click')
    await settle()
    expect(router.currentRoute.value.name).toBe('heute')
  })

  it('leitet die alte Adresse der Snacks zur Tasche', async () => {
    const { mountApp, router } = await createHarness()
    await mountApp('/snacks')
    expect(router.currentRoute.value.path).toBe('/tasche')
  })

  it('springt über den Skip Link zum Inhalt', async () => {
    const { mountApp } = await createHarness()
    const app = await mountApp('/')
    const skip = app.find('a[href="#inhalt"]')
    expect(skip.text()).toBe('Zum Inhalt springen')
    await skip.trigger('click')
    expect(document.activeElement).toBe(app.find('main').element)
  })

  it('lässt auf Seiten ohne Leiste die untere Navigation weg', async () => {
    const { mountApp } = await createHarness({ dogs: [] })
    const app = await mountApp('/willkommen')
    expect(app.findAll('nav')).toHaveLength(0)
    expect(app.find('.app-layout').classes()).toEqual(
      expect.arrayContaining(['app-layout--bare', 'app-layout--welcome']),
    )
  })

  it('zeigt Hinweise mit Rückgängig und räumt sie wieder ab', async () => {
    const { mountApp } = await createHarness()
    const app = await mountApp('/')
    const toast = useToastStore()
    const undo = vi.fn()
    toast.show({ message: 'Gespeichert', undo })
    await settle()
    expect(app.find('.undo-toast__card').text()).toContain('Gespeichert')
    await click('Rückgängig')
    expect(undo).toHaveBeenCalledOnce()
    expect(app.find('.undo-toast__card').exists()).toBe(false)

    toast.show({ message: 'Ohne Rückweg' })
    await settle()
    expect(app.find('.undo-toast__action').exists()).toBe(false)
    toast.dismiss()
    await toast.undo()
    expect(toast.open).toBe(false)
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
