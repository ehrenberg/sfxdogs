import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { createMemoryHistory } from 'vue-router'
import StartFailed from '@/app/StartFailed.vue'
import { startApp } from '@/app/bootstrap'
import { dataLayer, setDataLayer } from '@/app/dataLayer'
import {
  addDays,
  dayRange,
  formatDay,
  formatDayAndTime,
  formatLongDate,
  formatTime,
  lastDays,
  localDayOf,
  parseLocalDate,
  startOfLocalDay,
} from '@/app/dates'
import { downloadText } from '@/app/download'
import { useLive } from '@/app/useLive'
import type { LiveQuery } from '@/data'
import { uniqueDatabaseName } from '../data/helpers'
import { settle } from '../harness'

describe('dataLayer', () => {
  it('meldet sich, wenn die Datenschicht noch fehlt', () => {
    setDataLayer(undefined)
    expect(() => dataLayer()).toThrow('noch nicht geöffnet')
  })
})

describe('dates', () => {
  const today = new Date(2026, 11, 8, 18, 40)

  it('rechnet mit lokalen Tagen', () => {
    expect(parseLocalDate('2026-12-08').getDate()).toBe(8)
    expect(startOfLocalDay(today).getHours()).toBe(0)
    expect(addDays(today, -8).getMonth()).toBe(10)
    expect(localDayOf(today.toISOString())).toBe('2026-12-08')
    expect(lastDays(today, 3)).toEqual(['2026-12-06', '2026-12-07', '2026-12-08'])
    const range = dayRange(addDays(today, -13), 14)
    expect(Date.parse(range.to) - Date.parse(range.from)).toBe(14 * 86_400_000)
  })

  it('schreibt Datum und Zeit deutsch', () => {
    expect(formatLongDate(today)).toBe('Dienstag, 8. Dezember')
    expect(formatDay('2026-12-08', today)).toBe('8. Dezember')
    expect(formatDay('2025-10-12', today)).toBe('12. Oktober 2025')
    expect(formatTime(today.toISOString())).toBe('18:40')
    expect(formatDayAndTime(today.toISOString(), today)).toBe('heute 18:40')
    expect(formatDayAndTime(addDays(today, -1).toISOString(), today)).toBe('gestern 00:00')
    expect(formatDayAndTime(new Date(2026, 10, 2, 9, 5).toISOString(), today)).toBe(
      '2. November, 09:05',
    )
  })
})

describe('downloadText', () => {
  it('löst einen Download mit Dateinamen aus und räumt auf', () => {
    const clicked: string[] = []
    const onClick = (event: Event): void => {
      event.preventDefault()
      if (event.target instanceof HTMLAnchorElement) {
        clicked.push(event.target.download)
      }
    }
    document.addEventListener('click', onClick)
    downloadText('sicherung.json', '{}', 'application/json')
    document.removeEventListener('click', onClick)
    expect(clicked).toEqual(['sicherung.json'])
    expect(document.querySelector('a[download]')).toBeNull()
  })
})

describe('useLive', () => {
  function fakeQuery<Value>(): {
    query: LiveQuery<Value>
    emit: (value: Value) => void
    fail: () => void
    unsubscribed: () => number
  } {
    let observer: { next: (value: Value) => void; error?: (error: unknown) => void } | undefined
    let stopped = 0
    return {
      query: {
        subscribe: (next) => {
          observer = next
          return {
            unsubscribe: () => {
              stopped += 1
            },
          }
        },
      },
      emit: (value) => observer?.next(value),
      fail: () => observer?.error?.(new Error('kaputt')),
      unsubscribed: () => stopped,
    }
  }

  it('übernimmt Werte, wechselt die Quelle und meldet Fehler', async () => {
    const first = fakeQuery<number[]>()
    const second = fakeQuery<number[]>()
    const which = ref<'first' | 'second' | 'none'>('first')
    let live: ReturnType<typeof useLive<number[]>> | undefined
    const Host = defineComponent({
      setup() {
        live = useLive(() => {
          if (which.value === 'none') {
            return undefined
          }
          return which.value === 'first' ? first.query : second.query
        }, [])
        return () => h('div')
      },
    })
    const host = mount(Host)
    expect(live?.loaded.value).toBe(false)
    first.emit([1])
    expect(live?.state.value).toEqual([1])
    expect(live?.loaded.value).toBe(true)

    which.value = 'second'
    await settle(1)
    expect(first.unsubscribed()).toBe(1)
    expect(live?.state.value).toEqual([])
    expect(live?.loaded.value).toBe(false)
    second.fail()
    expect(live?.failed.value).toBe(true)
    expect(live?.loaded.value).toBe(true)

    which.value = 'none'
    await settle(1)
    expect(live?.loaded.value).toBe(true)
    expect(live?.failed.value).toBe(false)
    host.unmount()
    expect(second.unsubscribed()).toBe(1)
  })
})

describe('startApp', () => {
  it('öffnet die Daten und führt ohne Hund zum Willkommen', async () => {
    const root = document.createElement('div')
    document.body.append(root)
    const app = await startApp(root, {
      data: { name: uniqueDatabaseName() },
      history: createMemoryHistory(),
    })
    await settle()
    expect(root.querySelector('h1')?.textContent).toBe('Schön, dass ihr da seid')
    app.unmount()
    dataLayer().close()
  })

  it('zeigt einen ruhigen Hinweis, wenn der Speicher fehlt', async () => {
    const root = document.createElement('div')
    document.body.append(root)
    const app = await startApp(root, {
      data: {
        name: uniqueDatabaseName(),
        versions: [{ version: 1, stores: { dogs: 'id, [' } }],
      },
    })
    expect(root.textContent).toContain('Der Speicher ist gerade nicht erreichbar')
    expect(root.textContent).not.toContain('!')
    app.unmount()
  })

  it('lädt auf Wunsch neu', async () => {
    const reload = vi.fn()
    vi.stubGlobal('location', { reload })
    const failed = mount(StartFailed)
    await failed.find('button').trigger('click')
    expect(reload).toHaveBeenCalledOnce()
    vi.unstubAllGlobals()
  })
})
