import 'fake-indexeddb/auto'

let blobCounter = 0

if (typeof URL.createObjectURL !== 'function') {
  URL.createObjectURL = () => {
    blobCounter += 1
    return `blob:test-${String(blobCounter)}`
  }
  URL.revokeObjectURL = () => undefined
}
