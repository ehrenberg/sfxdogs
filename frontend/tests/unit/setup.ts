import 'fake-indexeddb/auto'

if (typeof window.matchMedia !== 'function') {
  window.matchMedia = (query: string): MediaQueryList => {
    const list = new EventTarget()
    return Object.assign(list, {
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
    })
  }
}

let blobCounter = 0

if (typeof URL.createObjectURL !== 'function') {
  URL.createObjectURL = () => {
    blobCounter += 1
    return `blob:test-${String(blobCounter)}`
  }
  URL.revokeObjectURL = () => undefined
}
