import { nextTick, onBeforeUnmount, watch } from 'vue'
import type { Ref } from 'vue'

const focusableSelector = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

const scrollLockClass = 'sfx-scroll-lock'
let openModals = 0

export interface ModalOptions {
  open: Ref<boolean>
  container: Ref<HTMLElement | null>
  panel: Ref<HTMLElement | null>
  close: () => void
}

export function useModal(options: ModalOptions): { onKeydown: (event: KeyboardEvent) => void } {
  const { open, container, panel, close } = options
  let opener: Element | null = null
  let silenced: HTMLElement[] = []
  let active = false

  function focusables(): HTMLElement[] {
    return [...(panel.value?.querySelectorAll<HTMLElement>(focusableSelector) ?? [])]
  }

  function onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
      return
    }
    if (event.key !== 'Tab') {
      return
    }
    const all = focusables()
    const first = all[0]
    const last = all[all.length - 1]
    if (first === undefined || last === undefined) {
      event.preventDefault()
      return
    }
    const current = document.activeElement
    if (event.shiftKey && (current === first || current === panel.value)) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && current === last) {
      event.preventDefault()
      first.focus()
    }
  }

  async function activate(): Promise<void> {
    active = true
    openModals += 1
    opener = document.activeElement
    silenced = [...document.body.children].filter(
      (element): element is HTMLElement =>
        element instanceof HTMLElement &&
        element !== container.value &&
        !element.hasAttribute('inert'),
    )
    for (const element of silenced) {
      element.setAttribute('inert', '')
    }
    document.documentElement.classList.add(scrollLockClass)
    await nextTick()
    const start = panel.value?.querySelector<HTMLElement>('[data-autofocus]') ?? panel.value
    start?.focus()
  }

  function deactivate(): void {
    active = false
    openModals -= 1
    for (const element of silenced) {
      element.removeAttribute('inert')
    }
    silenced = []
    if (openModals === 0) {
      document.documentElement.classList.remove(scrollLockClass)
    }
    if (opener instanceof HTMLElement) {
      opener.focus()
    }
    opener = null
  }

  watch(
    open,
    (isOpen) => {
      if (isOpen && !active) {
        void activate()
      } else if (!isOpen && active) {
        deactivate()
      }
    },
    { immediate: true, flush: 'post' },
  )

  onBeforeUnmount(() => {
    if (active) {
      deactivate()
    }
  })

  return { onKeydown }
}
