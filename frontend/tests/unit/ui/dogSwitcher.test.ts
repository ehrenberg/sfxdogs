import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import DogSwitcher from '@/ui/DogSwitcher.vue'

const dogs = [
  { id: 'a', name: 'Bruno' },
  { id: 'b', name: 'Mila', tone: 'dusk' as const, photo: 'blob:mila' },
]

afterEach(() => {
  document.body.innerHTML = ''
})

function mountSwitcher(props: Record<string, unknown> = {}) {
  return mount(DogSwitcher, {
    props: { dogs, modelValue: 'a', addLabel: 'Hund hinzufügen', ...props },
    attachTo: document.body,
  })
}

async function key(target: Element, name: string): Promise<void> {
  target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))
  await nextTick()
  await nextTick()
}

function focusedText(): string {
  return document.activeElement?.querySelector('.dog-switcher__item-name')?.textContent.trim() ?? ''
}

describe('DogSwitcher', () => {
  it('nennt den aktiven Hund am Knopf', () => {
    const switcher = mountSwitcher({ onDark: true, placement: 'above' })
    const trigger = switcher.find('button')
    expect(trigger.text()).toBe('Bruno')
    expect(trigger.attributes('aria-label')).toBe('Hund wechseln, aktuell Bruno')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(switcher.classes()).toEqual(
      expect.arrayContaining(['dog-switcher--above', 'dog-switcher--on-dark']),
    )
  })

  it('fällt ohne aktiven Hund auf das Label zurück', () => {
    const trigger = mountSwitcher({ modelValue: 'x' }).find('button')
    expect(trigger.text()).toBe('Hund wechseln')
    expect(trigger.attributes('aria-label')).toBe('Hund wechseln')
  })

  it('öffnet ein Menü, setzt den Fokus auf den aktiven Hund und wählt', async () => {
    const switcher = mountSwitcher({ modelValue: 'b' })
    await switcher.find('button').trigger('click')
    await nextTick()
    const menu = switcher.find('[role="menu"]')
    expect(menu.exists()).toBe(true)
    expect(focusedText()).toBe('Mila')
    expect(menu.findAll('[role="menuitemradio"]')[1]?.attributes('aria-checked')).toBe('true')

    await menu.findAll('[role="menuitemradio"]')[0]?.trigger('click')
    expect(switcher.emitted('update:modelValue')).toEqual([['a']])
    expect(switcher.find('[role="menu"]').exists()).toBe(false)
    expect(document.activeElement).toBe(switcher.find('button').element)
  })

  it('lässt sich mit Pfeilen, Pos1, Ende und Escape bedienen', async () => {
    const switcher = mountSwitcher()
    const trigger = switcher.find('button').element
    await key(trigger, 'ArrowDown')
    expect(focusedText()).toBe('Bruno')
    const menu = switcher.find('[role="menu"]').element
    await key(menu, 'ArrowDown')
    expect(focusedText()).toBe('Mila')
    await key(menu, 'End')
    expect(focusedText()).toBe('Hund hinzufügen')
    await key(menu, 'ArrowDown')
    expect(focusedText()).toBe('Bruno')
    await key(menu, 'ArrowUp')
    expect(focusedText()).toBe('Hund hinzufügen')
    await key(menu, 'Home')
    expect(focusedText()).toBe('Bruno')
    await key(menu, 'x')
    await key(menu, 'Escape')
    expect(switcher.find('[role="menu"]').exists()).toBe(false)
    expect(document.activeElement).toBe(trigger)

    await key(trigger, 'ArrowUp')
    expect(focusedText()).toBe('Hund hinzufügen')
    await key(trigger, 'x')
    await switcher.find('button').trigger('click')
    expect(switcher.find('[role="menu"]').exists()).toBe(false)
  })

  it('schließt bei Tab und bei einem Klick daneben', async () => {
    const switcher = mountSwitcher({ addLabel: '' })
    await switcher.find('button').trigger('click')
    await nextTick()
    expect(switcher.findAll('[role="menuitem"]')).toHaveLength(0)
    await key(switcher.find('[role="menu"]').element, 'Tab')
    expect(switcher.find('[role="menu"]').exists()).toBe(false)

    await switcher.find('button').trigger('click')
    await nextTick()
    switcher.find('button').element.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await nextTick()
    expect(switcher.find('[role="menu"]').exists()).toBe(true)
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await nextTick()
    expect(switcher.find('[role="menu"]').exists()).toBe(false)
    switcher.unmount()
  })

  it('meldet den Wunsch nach einem weiteren Hund', async () => {
    const switcher = mountSwitcher()
    await switcher.find('button').trigger('click')
    await nextTick()
    await switcher.find('[role="menuitem"]').trigger('click')
    expect(switcher.emitted('add')).toHaveLength(1)
    expect(switcher.find('[role="menu"]').exists()).toBe(false)
  })
})
