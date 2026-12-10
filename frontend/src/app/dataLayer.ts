import type { DataLayer } from '@/data'

let current: DataLayer | undefined

export function setDataLayer(layer: DataLayer | undefined): void {
  current = layer
}

export function dataLayer(): DataLayer {
  if (!current) {
    throw new Error('Die Datenschicht ist noch nicht geöffnet.')
  }
  return current
}
