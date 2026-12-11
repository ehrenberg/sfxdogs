import { afterEach } from 'vitest'
import { openDataLayer } from '@/data'
import type { DataLayer, DataLayerOptions, DogLookTraits } from '@/data'

export const sampleLook: DogLookTraits = {
  size: 'medium',
  coat: 'gold',
  secondCoat: 'white',
  pattern: 'plain',
  ears: 'floppy',
  tail: 'long',
  snout: 'medium',
  fur: 'short',
  collar: 'none',
  extra: 'none',
}

export interface TestClock {
  clock: () => Date
  advance: (milliseconds: number) => void
  set: (timestamp: string) => void
}

export function createTestClock(start = '2026-12-10T08:00:00.000Z'): TestClock {
  let current = Date.parse(start)
  return {
    clock: () => new Date(current),
    advance: (milliseconds) => {
      current += milliseconds
    },
    set: (timestamp) => {
      current = Date.parse(timestamp)
    },
  }
}

let databaseCounter = 0
const openLayers: DataLayer[] = []

export function uniqueDatabaseName(): string {
  databaseCounter += 1
  return `sfxdogs-test-${String(databaseCounter)}-${String(Date.now())}`
}

export async function openTestLayer(options: Partial<DataLayerOptions> = {}): Promise<DataLayer> {
  const layer = await openDataLayer({
    appVersion: '0.0.0-test',
    name: uniqueDatabaseName(),
    ...options,
  })
  openLayers.push(layer)
  return layer
}

afterEach(() => {
  for (const layer of openLayers.splice(0)) {
    layer.close()
  }
})

export function nextValue<Value>(query: {
  subscribe: (observer: { next: (value: Value) => void; error: (error: unknown) => void }) => {
    unsubscribe: () => void
  }
}): Promise<Value> {
  return new Promise((resolve, reject) => {
    const subscription = query.subscribe({
      next: (value) => {
        queueMicrotask(() => {
          subscription.unsubscribe()
        })
        resolve(value)
      },
      error: reject,
    })
  })
}
