import type Dexie from 'dexie'
import { observe } from '../repositories/liveQuery'
import type { LiveQuery } from '../repositories/liveQuery'
import { deviceCacheTable } from './schemaVersions'

interface CacheRow {
  key: string
  value: unknown
}

export class DeviceCache {
  constructor(private readonly database: Dexie) {}

  async read(key: string): Promise<unknown> {
    const row = await this.database.table<CacheRow, string>(deviceCacheTable).get(key)
    return row?.value
  }

  async write(key: string, value: unknown): Promise<void> {
    await this.database.table<CacheRow, string>(deviceCacheTable).put({ key, value })
  }

  watch(key: string): LiveQuery<unknown> {
    return observe(() => this.read(key))
  }
}
