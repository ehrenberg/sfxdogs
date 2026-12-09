import Dexie from 'dexie'
import { schemaVersions } from './schemaVersions'
import type { SchemaVersion } from './schemaVersions'

export const defaultDatabaseName = 'sfxdogs'

export function createDatabase(
  name: string = defaultDatabaseName,
  versions: readonly SchemaVersion[] = schemaVersions,
): Dexie {
  const database = new Dexie(name)
  for (const { version, stores, upgrade } of versions) {
    const declared = database.version(version).stores(stores)
    if (upgrade) {
      declared.upgrade(upgrade)
    }
  }
  return database
}
