import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import ConfirmDialog from '@/ui/ConfirmDialog.vue'
import InfoBanner from '@/ui/InfoBanner.vue'
import SfxSheet from '@/ui/SfxSheet.vue'
import UndoToast from '@/ui/UndoToast.vue'

afterEach(() => {
  document.body.innerHTML = ''
  document.documentElement.className = ''
})

function mountSheetHost() {
  const open = ref(false)
  const Host = defineComponent({
    setup() {
      return () => [
        h('button', { id: 'opener', onClick: () => (open.value = true) }, 'Öffnen'),
        h(
          SfxSheet,
          {
            open: open.value,
            'onUpdate:open': (value: boolean) => (open.value = value),
            title: 'Hund wählen',
          },
          {
            default: () => [
              h('button', { id: 'first' }, 'Eins'),
              h('button', { id: 'last' }, 'Zwei'),
            ],
            footer: () => h('p', 'Fuß'),
          },
        ),
      ]
    },
  })
  const host = mount(Host, { attachTo: document.body })
  return { host, open }
}

function inertSiblings(): number {
  return [...document.body.children].filter((element) => element.hasAttribute('inert')).length
}

function panel(): HTMLElement {
  const element = document.querySelector<HTMLElement>('[role="dialog"], [role="alertdialog"]')
  if (!element) {
    throw new Error('Das Blatt ist nicht offen')
  }
  return element
}

function press(key: string, shiftKey = false): void {
  panel().dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true }))
}

describe('SfxSheet', () => {
  it('öffnet als Dialog, sperrt den Hintergrund und nimmt den Fokus', async () => {
    const { host } = mountSheetHost()
    const opener = host.find('#opener')
    ;(opener.element as HTMLElement).focus()
    await opener.trigger('click')
    await nextTick()

    expect(panel().getAttribute('aria-modal')).toBe('true')
    expect(
      document.getElementById(panel().getAttribute('aria-labelledby') ?? '')?.textContent,
    ).toBe('Hund wählen')
    expect(document.activeElement).toBe(panel())
    expect(document.documentElement.classList.contains('sfx-scroll-lock')).toBe(true)
    expect(inertSiblings()).toBe(1)
    host.unmount()
  })

  it('hält den Fokus mit Tab im Blatt', async () => {
    const { host, open } = mountSheetHost()
    open.value = true
    await nextTick()
    await nextTick()
    const close = panel().querySelector<HTMLElement>('.sfx-sheet__close')
    const last = panel().querySelector<HTMLElement>('#last')

    press('Tab', true)
    expect(document.activeElement).toBe(last)
    press('Tab')
    expect(document.activeElement).toBe(close)
    close?.focus()
    press('Tab', true)
    expect(document.activeElement).toBe(last)
    press('a')
    expect(document.activeElement).toBe(last)
    host.unmount()
  })

  it('schließt mit Escape, Hintergrund und Knopf und gibt den Fokus zurück', async () => {
    const { host, open } = mountSheetHost()
    const opener = host.find('#opener').element as HTMLElement
    opener.focus()
    open.value = true
    await nextTick()
    await nextTick()
    press('Escape')
    await nextTick()

    expect(open.value).toBe(false)
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(document.activeElement).toBe(opener)
    expect(document.documentElement.classList.contains('sfx-scroll-lock')).toBe(false)
    expect(inertSiblings()).toBe(0)

    open.value = true
    await nextTick()
    document.querySelector<HTMLElement>('.sfx-sheet__backdrop')?.click()
    await nextTick()
    expect(open.value).toBe(false)

    open.value = true
    await nextTick()
    panel().querySelector<HTMLElement>('.sfx-sheet__close')?.click()
    await nextTick()
    expect(open.value).toBe(false)
    host.unmount()
  })

  it('räumt auf, wenn es offen entfernt wird', async () => {
    const { host, open } = mountSheetHost()
    open.value = true
    await nextTick()
    await nextTick()
    host.unmount()
    expect(document.documentElement.classList.contains('sfx-scroll-lock')).toBe(false)
  })

  it('hält Tab fest, wenn nichts fokussierbar ist', async () => {
    const sheet = mount(SfxSheet, {
      props: { open: true, title: 'Leer' },
      attachTo: document.body,
    })
    await nextTick()
    await nextTick()
    panel().querySelector('.sfx-sheet__close')?.remove()
    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    panel().dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    sheet.unmount()
  })
})

describe('ConfirmDialog', () => {
  async function mountDialog() {
    const dialog = mount(ConfirmDialog, {
      props: {
        open: true,
        title: 'Hund archivieren?',
        text: 'Alle Einträge bleiben erhalten.',
        confirmLabel: 'Archivieren',
      },
      attachTo: document.body,
    })
    await nextTick()
    await nextTick()
    return dialog
  }

  function button(name: string): HTMLButtonElement {
    const found = [...panel().querySelectorAll('button')].find(
      (candidate) => candidate.textContent.trim() === name,
    )
    if (!found) {
      throw new Error(`Kein Knopf ${name}`)
    }
    return found
  }

  it('ist ein Warndialog, beschreibt sich und startet auf Abbrechen', async () => {
    const dialog = await mountDialog()
    expect(panel().getAttribute('role')).toBe('alertdialog')
    expect(
      document.getElementById(panel().getAttribute('aria-describedby') ?? '')?.textContent,
    ).toBe('Alle Einträge bleiben erhalten.')
    expect(document.activeElement).toBe(button('Abbrechen'))
    dialog.unmount()
  })

  it('meldet Bestätigen und Abbrechen', async () => {
    const dialog = await mountDialog()
    button('Archivieren').click()
    expect(dialog.emitted('confirm')).toHaveLength(1)
    expect(dialog.emitted('update:open')).toEqual([[false]])
    button('Abbrechen').click()
    expect(dialog.emitted('cancel')).toHaveLength(1)
    press('Escape')
    expect(dialog.emitted('cancel')).toHaveLength(2)
    dialog.unmount()
  })
})

describe('UndoToast', () => {
  it('ist immer eine Statusregion und zeigt die Karte nur offen', async () => {
    const toast = mount(UndoToast, { props: { open: false, message: 'Gespeichert' } })
    expect(toast.attributes('role')).toBe('status')
    expect(toast.find('.undo-toast__card').exists()).toBe(false)
    await toast.setProps({ open: true })
    expect(toast.text()).toContain('Gespeichert')
    await toast.find('button').trigger('click')
    expect(toast.emitted('action')).toHaveLength(1)
  })

  it('schließt nach der Dauer von selbst und stoppt beim Entfernen', async () => {
    vi.useFakeTimers()
    const toast = mount(UndoToast, {
      props: { open: true, message: 'Gespeichert', duration: 5000, actionLabel: '', tone: 'dusk' },
    })
    expect(toast.find('button').exists()).toBe(false)
    vi.advanceTimersByTime(4999)
    expect(toast.emitted('dismiss')).toBeUndefined()
    vi.advanceTimersByTime(1)
    expect(toast.emitted('dismiss')).toHaveLength(1)
    await toast.setProps({ message: 'Nochmal' })
    expect(vi.getTimerCount()).toBe(1)
    toast.unmount()
    expect(vi.getTimerCount()).toBe(0)
    vi.useRealTimers()
  })
})

describe('InfoBanner', () => {
  it('zeigt Titel, Text und Aktion', () => {
    const banner = mount(InfoBanner, {
      props: { title: 'Du bist offline', icon: 'offline', live: true },
      slots: { default: 'Alles wird gespeichert.', action: '<button>Ok</button>' },
    })
    expect(banner.attributes('role')).toBe('status')
    expect(banner.text()).toContain('Du bist offline')
    expect(banner.find('.info-banner__action button').exists()).toBe(true)
  })

  it('kommt ohne Titel und Rolle aus', () => {
    const banner = mount(InfoBanner, { slots: { default: 'Hinweis' } })
    expect(banner.attributes('role')).toBeUndefined()
    expect(banner.find('.info-banner__title').exists()).toBe(false)
  })
})
