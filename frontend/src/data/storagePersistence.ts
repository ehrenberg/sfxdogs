export type PersistenceResult = 'granted' | 'denied' | 'unsupported' | 'failed'

export interface StorageAccess {
  readonly persist?: () => Promise<boolean>
  readonly persisted?: () => Promise<boolean>
  readonly estimate?: () => Promise<{ usage?: number }>
}

function browserStorage(): StorageAccess | undefined {
  const host: { readonly storage?: StorageAccess } = navigator
  return host.storage
}

export async function isStoragePersistent(
  storage: StorageAccess | undefined = browserStorage(),
): Promise<boolean> {
  if (!storage?.persisted) {
    return false
  }
  try {
    return await storage.persisted()
  } catch {
    return false
  }
}

export async function requestPersistentStorage(
  storage: StorageAccess | undefined = browserStorage(),
): Promise<PersistenceResult> {
  if (!storage?.persist) {
    return 'unsupported'
  }
  try {
    if (await isStoragePersistent(storage)) {
      return 'granted'
    }
    return (await storage.persist()) ? 'granted' : 'denied'
  } catch {
    return 'failed'
  }
}

export async function estimateStorageUsage(
  storage: StorageAccess | undefined = browserStorage(),
): Promise<number | null> {
  if (!storage?.estimate) {
    return null
  }
  try {
    const estimate = await storage.estimate()
    return estimate.usage ?? null
  } catch {
    return null
  }
}
