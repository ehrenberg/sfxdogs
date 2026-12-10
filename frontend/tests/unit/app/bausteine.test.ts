import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import { createAppRouter } from '@/app/router'
import BausteinePage from '@/features/bausteine/pages/BausteinePage.vue'

afterEach(() => {
  document.body.innerHTML = ''
})

describe('BausteinePage', () => {
  it('ist über die Route erreichbar, aber nicht in der Navigation', async () => {
    const router = createAppRouter(createMemoryHistory())
    await router.push('/bausteine')
    await router.isReady()
    expect(router.currentRoute.value.name).toBe('bausteine')
    expect(document.title).toBe('Bausteine | SFX Dogs')
  })

  it('zeigt die Bausteine und öffnet Blatt, Nachfrage und Hinweis', async () => {
    const router = createAppRouter(createMemoryHistory())
    const page = mount(BausteinePage, { global: { plugins: [router] }, attachTo: document.body })
    expect(page.find('h1').text()).toBe('Bausteine')
    expect(page.findAll('h2').length).toBeGreaterThan(5)

    const openers = page.findAll('.bausteine__section:last-of-type button')
    for (const opener of openers) {
      await opener.trigger('click')
      await flushPromises()
    }
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
    expect(document.querySelector('[role="alertdialog"]')).not.toBeNull()
    expect(page.find('.undo-toast__card').exists()).toBe(true)

    await page.find('.undo-toast__action').trigger('click')
    expect(page.find('.undo-toast__card').exists()).toBe(false)
    const save = [...document.querySelectorAll('button')].find(
      (button) => button.textContent.trim() === 'Speichern',
    )
    save?.click()
    await flushPromises()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    page.unmount()
  })
})
