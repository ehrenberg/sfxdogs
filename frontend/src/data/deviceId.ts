import type Dexie from 'dexie'
import { toTimestamp } from './clock'
import type { Clock } from './clock'
import { deviceIdKey } from './repositories/settingRepository'
import type { StoredRecord } from './schema/records'
import type { IdGenerator } from './uuid'

export function ensureDeviceId(database: Dexie, clock: Clock, newId: IdGenerator): Promise<string> {
  const settings = database.table<StoredRecord<'settings'>, string>('settings')
  return database.transaction('rw', settings, async () => {
    const existing = await settings.where('key').equals(deviceIdKey).first()
    if (existing && typeof existing.value === 'string') {
      return existing.value
    }
    const deviceId = newId()
    const now = toTimestamp(clock())
    await settings.put({
      id: newId(),
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      deviceId,
      rev: null,
      key: deviceIdKey,
      value: deviceId,
      dirty: 0,
    })
    return deviceId
  })
}
