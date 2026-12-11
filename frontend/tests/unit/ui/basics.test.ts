import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import { createAppRouter } from '@/app/router'
import ActionElement from '@/ui/ActionElement.vue'
import AppHeader from '@/ui/AppHeader.vue'
import BackBar from '@/ui/BackBar.vue'
import DogAvatar from '@/ui/DogAvatar.vue'
import ExampleTag from '@/ui/ExampleTag.vue'
import FloatingAction from '@/ui/FloatingAction.vue'
import IconCircle from '@/ui/IconCircle.vue'
import PageTitle from '@/ui/PageTitle.vue'
import SectionHeading from '@/ui/SectionHeading.vue'
import SfxBadge from '@/ui/SfxBadge.vue'
import SfxButton from '@/ui/SfxButton.vue'
import SfxCard from '@/ui/SfxCard.vue'
import Sidebar from '@/ui/Sidebar.vue'
import StatusPill from '@/ui/StatusPill.vue'
import WordMark from '@/ui/WordMark.vue'

function withRouter() {
  return { global: { plugins: [createAppRouter(createMemoryHistory())] } }
}

describe('ActionElement', () => {
  it('ist ohne Ziel ein Knopf', () => {
    const element = mount(ActionElement, { slots: { default: 'Weiter' } })
    expect(element.html()).toMatch(/^<button[ >]/)
    expect(element.attributes('type')).toBe('button')
  })

  it('ist mit href ein Link', () => {
    const element = mount(ActionElement, { props: { href: 'https://bastianswelt.de/impressum' } })
    expect(element.html()).toMatch(/^<a[ >]/)
    expect(element.attributes('href')).toBe('https://bastianswelt.de/impressum')
  })

  it('ist mit to ein Link des Routers', () => {
    const element = mount(ActionElement, { props: { to: '/mehr' }, ...withRouter() })
    expect(element.html()).toMatch(/^<a[ >]/)
    expect(element.attributes('href')).toBe('/mehr')
  })
})

describe('SfxButton', () => {
  it.each(['sun', 'dashed', 'text'] as const)('kennt die Variante %s', (variant) => {
    expect(mount(SfxButton, { props: { variant } }).classes()).toContain(`sfx-button--${variant}`)
  })

  it('füllt als Block die Breite und kann ein Link sein', () => {
    const button = mount(SfxButton, { props: { block: true, to: '/' }, ...withRouter() })
    expect(button.classes()).toContain('sfx-button--block')
    expect(button.html()).toMatch(/^<a[ >]/)
  })
})

describe('SfxCard', () => {
  it('ist ohne Angaben ein Abschnitt in card', () => {
    const card = mount(SfxCard, { slots: { default: 'Inhalt' } })
    expect(card.html()).toMatch(/^<section[ >]/)
    expect(card.classes()).toContain('sfx-card--card')
  })

  it('kennt Töne, Element und die kompakte Form', () => {
    const card = mount(SfxCard, { props: { tone: 'dusk', as: 'li', compact: true } })
    expect(card.html()).toMatch(/^<li[ >]/)
    expect(card.classes()).toEqual(expect.arrayContaining(['sfx-card--dusk', 'sfx-card--compact']))
  })
})

describe('Überschriften und Marken', () => {
  it('SectionHeading wählt die Ebene', () => {
    expect(
      mount(SectionHeading, { props: { title: 'Heute' } })
        .find('h2')
        .text(),
    ).toBe('Heute')
    expect(
      mount(SectionHeading, { props: { title: 'Ich', level: 3 } })
        .find('h3')
        .exists(),
    ).toBe(true)
    const named = mount(SectionHeading, { props: { title: 'Gassi', id: 'heute-gassi' } })
    expect(named.find('h2').attributes('id')).toBe('heute-gassi')
    expect(named.attributes('id')).toBeUndefined()
    expect(
      mount(SectionHeading, { props: { title: 'Ohne' } })
        .find('h2')
        .attributes('id'),
    ).toBe(undefined)
  })

  it('PageTitle zeigt Zeilen nur mit Inhalt', () => {
    const plain = mount(PageTitle, { props: { title: 'Heute mit Bruno' } })
    expect(plain.find('h1').text()).toBe('Heute mit Bruno')
    expect(plain.findAll('p')).toHaveLength(0)
    const full = mount(PageTitle, {
      props: { title: 'Heute', eyebrow: 'Dienstag', sub: 'Schön, dass du da bist.' },
    })
    expect(full.findAll('p').map((line) => line.text())).toEqual([
      'Dienstag',
      'Schön, dass du da bist.',
    ])
  })

  it('ExampleTag sagt Beispiel', () => {
    expect(mount(ExampleTag).text()).toBe('Beispiel')
    expect(mount(ExampleTag, { props: { label: 'Beispielinhalte' } }).text()).toBe(
      'Beispielinhalte',
    )
  })

  it('SfxBadge kennt drei Töne', () => {
    expect(mount(SfxBadge, { slots: { default: 'Neu' } }).classes()).toContain('sfx-badge--leash')
    expect(mount(SfxBadge, { props: { tone: 'calm' } }).classes()).toContain('sfx-badge--calm')
  })

  it('IconCircle passt das Icon an die Größe an', () => {
    const circle = mount(IconCircle, { props: { icon: 'pfote', size: 'lg', tone: 'card' } })
    expect(circle.classes()).toEqual(
      expect.arrayContaining(['icon-circle--lg', 'icon-circle--card']),
    )
    expect(circle.find('svg').attributes('width')).toBe('30')
  })

  it('WordMark hebt das letzte Wort hervor', () => {
    const mark = mount(WordMark, { props: { name: 'SFX Dogs', onDark: true } })
    expect(mark.find('.word-mark__accent').text()).toBe('Dogs')
    expect(mark.find('.word-mark__lead').text()).toBe('SFX')
    expect(mark.classes()).toContain('word-mark--on-dark')
    expect(
      mount(WordMark, { props: { name: 'Opal' } })
        .find('.word-mark__lead')
        .exists(),
    ).toBe(false)
  })

  it('AppHeader zeigt Marke und Aktionen', () => {
    const props = { appName: 'SFX Dogs', homePath: '/', homeLabel: 'SFX Dogs, zur Startseite' }
    const header = mount(AppHeader, {
      props,
      slots: { default: '<button>Bruno</button>' },
      ...withRouter(),
    })
    expect(header.find('img').attributes('alt')).toBe('')
    expect(header.find('.app-header__actions button').text()).toBe('Bruno')
    expect(
      mount(AppHeader, { props, ...withRouter() })
        .find('.app-header__actions')
        .exists(),
    ).toBe(false)
  })

  it('AppHeader führt über die Marke zur Startseite', () => {
    const header = mount(AppHeader, {
      props: { appName: 'SFX Dogs', homePath: '/', homeLabel: 'SFX Dogs, zur Startseite' },
      ...withRouter(),
    })
    const home = header.find('.app-header__brand a')
    expect(home.attributes('href')).toBe('/')
    expect(home.attributes('aria-label')).toBe('SFX Dogs, zur Startseite')
    expect(home.text()).toBe('SFX Dogs')
  })

  it('Sidebar zeigt den Fuß nur mit Inhalt', () => {
    const options = withRouter()
    const props = {
      items: [],
      label: 'Hauptnavigation',
      appName: 'SFX Dogs',
      homePath: '/',
      homeLabel: 'SFX Dogs, zur Startseite',
    }
    expect(
      mount(Sidebar, { props, ...options })
        .find('.sidebar__footer')
        .exists(),
    ).toBe(false)
    const sidebar = mount(Sidebar, { props, slots: { footer: 'Bruno' }, ...options })
    expect(sidebar.find('.sidebar__footer').text()).toBe('Bruno')
  })
})

describe('BackBar, StatusPill und FloatingAction', () => {
  it('BackBar meldet Zurück und hat einen Namen', async () => {
    const bar = mount(BackBar, { props: { label: 'Schnellcheck' } })
    const button = bar.find('button')
    expect(button.attributes('aria-label')).toBe('Zurück')
    await button.trigger('click')
    expect(bar.emitted('back')).toHaveLength(1)
    expect(bar.text()).toContain('Schnellcheck')
  })

  it('StatusPill zeigt Text und optional ein Icon', () => {
    const pill = mount(StatusPill, { props: { label: 'Nur auf diesem Gerät', icon: 'geraete' } })
    expect(pill.text()).toBe('Nur auf diesem Gerät')
    expect(pill.find('svg').exists()).toBe(true)
    expect(
      mount(StatusPill, { props: { label: 'Offline' } })
        .find('svg')
        .exists(),
    ).toBe(false)
  })

  it('FloatingAction ist ein Hauptknopf mit Icon', () => {
    const action = mount(FloatingAction, { slots: { default: 'Gut geklappt' } })
    expect(action.classes()).toContain('sfx-button--main')
    expect(action.text()).toBe('Gut geklappt')
    expect(action.find('svg').exists()).toBe(true)
  })
})

describe('DogAvatar', () => {
  it('zeigt den Anfangsbuchstaben groß', () => {
    const avatar = mount(DogAvatar, { props: { name: ' ärmel', tone: 'dusk', size: 'lg' } })
    expect(avatar.text()).toBe('Ä')
    expect(avatar.attributes('aria-hidden')).toBe('true')
    expect(avatar.classes()).toEqual(expect.arrayContaining(['dog-avatar--dusk', 'dog-avatar--lg']))
  })

  it('zeigt das Foto, wenn es eines gibt', () => {
    const avatar = mount(DogAvatar, { props: { name: 'Bruno', photo: 'blob:foto' } })
    expect(avatar.find('img').attributes('src')).toBe('blob:foto')
    expect(avatar.text()).toBe('')
  })
})
