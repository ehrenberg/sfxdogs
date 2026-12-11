import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import { createAppRouter } from '@/app/router'
import { navigationEntries } from '@/app/navigation'
import BottomNav from '@/ui/BottomNav.vue'
import EmptyState from '@/ui/EmptyState.vue'
import SfxButton from '@/ui/SfxButton.vue'
import SfxIcon from '@/ui/SfxIcon.vue'
import Sidebar from '@/ui/Sidebar.vue'

async function routerAt(path: string) {
  const router = createAppRouter(createMemoryHistory())
  await router.push(path)
  await router.isReady()
  return router
}

describe('SfxIcon', () => {
  it('setzt das Icon inline in currentColor ein und ist dekorativ', () => {
    const icon = mount(SfxIcon, { props: { name: 'heute' } })
    expect(icon.html()).toMatch(/^<svg/)
    expect(icon.attributes('stroke')).toBe('currentColor')
    expect(icon.attributes('aria-hidden')).toBe('true')
    expect(icon.attributes('role')).toBeUndefined()
    expect(icon.attributes('width')).toBe('24')
    expect(icon.find('path').exists()).toBe(true)
  })

  it('bekommt mit Label eine Rolle und einen Namen', () => {
    const icon = mount(SfxIcon, { props: { name: 'herz', label: 'Guter Moment', size: 32 } })
    expect(icon.attributes('role')).toBe('img')
    expect(icon.attributes('aria-label')).toBe('Guter Moment')
    expect(icon.attributes('aria-hidden')).toBeUndefined()
    expect(icon.attributes('height')).toBe('32')
  })
})

describe('SfxButton', () => {
  it('ist ohne Angaben ein primärer Knopf vom Typ button', () => {
    const button = mount(SfxButton, { slots: { default: 'Gut geklappt' } })
    expect(button.html()).toMatch(/^<button/)
    expect(button.attributes('type')).toBe('button')
    expect(button.classes()).toContain('sfx-button--primary')
    expect(button.classes()).not.toContain('sfx-button--main')
    expect(button.text()).toBe('Gut geklappt')
  })

  it.each(['primary', 'spark', 'soft', 'ghost', 'icon'] as const)(
    'kennt die Variante %s',
    (variant) => {
      const button = mount(SfxButton, { props: { variant } })
      expect(button.classes()).toContain(`sfx-button--${variant}`)
    },
  )

  it('wird als Hauptknopf größer und kann ein Formular senden', () => {
    const button = mount(SfxButton, { props: { main: true, type: 'submit' } })
    expect(button.classes()).toContain('sfx-button--main')
    expect(button.attributes('type')).toBe('submit')
  })

  it('meldet einen Klick', async () => {
    const button = mount(SfxButton)
    await button.trigger('click')
    expect(button.emitted('click')).toHaveLength(1)
  })
})

describe('EmptyState', () => {
  it('zeigt Icon und Satz ohne Knopf', () => {
    const state = mount(EmptyState, { props: { icon: 'pfote', text: 'Hier steht bald etwas.' } })
    expect(state.find('svg').exists()).toBe(true)
    expect(state.find('p').text()).toBe('Hier steht bald etwas.')
    expect(state.find('.empty-state__action').exists()).toBe(false)
  })

  it('zeigt einen Knopf, wenn einer mitkommt', () => {
    const state = mount(EmptyState, {
      props: { icon: 'pfote', text: 'Hier steht bald etwas.' },
      slots: { default: '<button>Eintragen</button>' },
    })
    expect(state.find('.empty-state__action button').text()).toBe('Eintragen')
  })
})

describe('BottomNav', () => {
  it('zeigt alle Ziele und markiert das aktive', async () => {
    const router = await routerAt('/fortschritt')
    const nav = mount(BottomNav, {
      props: { items: navigationEntries, label: 'Hauptnavigation' },
      global: { plugins: [router] },
    })
    expect(nav.attributes('aria-label')).toBe('Hauptnavigation')
    const links = nav.findAll('a')
    expect(links.map((link) => link.text())).toEqual([
      'Home',
      'Erste Male',
      'Fortschritt',
      'Tasche',
      'Mehr',
    ])
    const current = links.filter((link) => link.attributes('aria-current') === 'page')
    expect(current.map((link) => link.text())).toEqual(['Fortschritt'])
    expect(links[0]?.attributes('href')).toBe('/')
  })
})

describe('Sidebar', () => {
  it('zeigt Logo, Namen und alle Ziele und markiert das aktive', async () => {
    const router = await routerAt('/')
    const sidebar = mount(Sidebar, {
      props: {
        items: navigationEntries,
        label: 'Hauptnavigation',
        appName: 'SFX Dogs',
        homePath: '/',
        homeLabel: 'SFX Dogs, zur Startseite',
      },
      global: { plugins: [router] },
    })
    expect(sidebar.find('.sidebar__brand').text()).toBe('SFX Dogs')
    expect(sidebar.find('.sidebar__brand a').attributes('href')).toBe('/')
    expect(sidebar.find('img').attributes('alt')).toBe('')
    expect(sidebar.find('nav').attributes('aria-label')).toBe('Hauptnavigation')
    const links = sidebar.findAll('nav a')
    expect(links).toHaveLength(5)
    const current = links.filter((link) => link.attributes('aria-current') === 'page')
    expect(current.map((link) => link.text())).toEqual(['Home'])
  })
})
