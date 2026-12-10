import type Dexie from 'dexie'
import type { TableName } from '../schema/entities'
import type { StoredRecord, SyncFields } from '../schema/records'
import { affirmationSeeds, seedDeviceId, seedTimestamp, tagSeeds } from './seedData'

function seedSyncFields(id: string): SyncFields & { dirty: 0 } {
  return {
    id,
    createdAt: seedTimestamp,
    updatedAt: seedTimestamp,
    deletedAt: null,
    deviceId: seedDeviceId,
    rev: null,
    dirty: 0,
  }
}

async function addMissing<Table extends TableName>(
  database: Dexie,
  tableName: Table,
  records: readonly StoredRecord<Table>[],
): Promise<void> {
  const table = database.table<StoredRecord<Table>, string>(tableName)
  const existing = await table.bulkGet(records.map((record) => record.id))
  const missing = records.filter((_, index) => existing[index] === undefined)
  await table.bulkAdd(missing)
}

export function seedDatabase(database: Dexie): Promise<void> {
  return database.transaction('rw', ['tags', 'affirmations'], async () => {
    await addMissing(
      database,
      'tags',
      tagSeeds.map((tag) => ({
        ...seedSyncFields(tag.id),
        name: tag.name,
        group: tag.group,
        builtIn: true,
      })),
    )
    await addMissing(
      database,
      'affirmations',
      affirmationSeeds.map((affirmation) => ({
        ...seedSyncFields(affirmation.id),
        text: affirmation.text,
        builtIn: true,
      })),
    )
  })
}
