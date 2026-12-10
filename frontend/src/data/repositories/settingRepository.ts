import { RuleViolationError } from '../errors'
import type { LiveQuery } from './liveQuery'
import { Repository } from './repository'
import type { ContractRecord, DirtyFlag, Setting, SettingValue } from '../schema/records'

export const deviceIdKey = 'device.id'
export const localKeyPrefix = 'device.'

export function isLocalSettingKey(key: string): boolean {
  return key.startsWith(localKeyPrefix)
}

export class SettingRepository extends Repository<'settings'> {
  protected defaults() {
    return {}
  }

  protected override dirtyFlagFor(record: ContractRecord<'settings'>): DirtyFlag {
    return isLocalSettingKey(record.key) ? 0 : 1
  }

  private async find(key: string): Promise<Setting | undefined> {
    const settings = await this.whereEquals('key', key)
    return settings[0]
  }

  async get(key: string): Promise<SettingValue> {
    return (await this.find(key))?.value ?? null
  }

  watch(key: string): LiveQuery<SettingValue> {
    return this.observe(() => this.get(key))
  }

  set(key: string, value: SettingValue): Promise<Setting> {
    if (key === deviceIdKey) {
      return Promise.reject(new RuleViolationError('device_id_is_fixed'))
    }
    return this.transaction(async () => {
      const existing = await this.find(key)
      if (!existing) {
        return this.create({ key, value })
      }
      return existing.value === value ? existing : this.update(existing.id, { value })
    })
  }
}
