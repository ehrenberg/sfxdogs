import type { Transaction } from 'dexie'
import type { LaterTable, TableName } from '../schema/entities'
import { legacyPhotoTable, movePhotosIntoRecords } from './photoUpgrade'

export interface SchemaVersion {
  readonly version: number
  readonly stores: Readonly<Record<string, string | null>>
  readonly upgrade?: (transaction: Transaction) => Promise<void>
}

const syncIndexes = 'id, updatedAt, dirty'

const versionOneStores: Readonly<
  Record<Exclude<TableName, LaterTable> | typeof legacyPhotoTable, string>
> = {
  dogs: syncIndexes,
  walks: `${syncIndexes}, dogId, [dogId+walkedAt]`,
  taskChecks: `${syncIndexes}, walkId, taskId, [walkId+taskId]`,
  moments: `${syncIndexes}, dogId, topicId, [dogId+happenedAt]`,
  firstTimes: `${syncIndexes}, dogId, momentId, [dogId+happenedOn]`,
  topics: `${syncIndexes}, dogId`,
  methods: `${syncIndexes}, topicId`,
  tasks: `${syncIndexes}, dogId, topicId, methodId`,
  tags: `${syncIndexes}, group`,
  walkTags: `${syncIndexes}, walkId, tagId`,
  notes: `${syncIndexes}, walkId`,
  affirmations: syncIndexes,
  inboxItems: syncIndexes,
  settings: `${syncIndexes}, key`,
  dogPhotos: 'dogId',
}

export const syncStateTable = 'syncState'

const versionTwoStores: Readonly<Record<typeof syncStateTable, string>> = {
  syncState: 'key',
}

const versionThreeStores: Readonly<Record<'aids' | 'healthEntries', string>> = {
  aids: `${syncIndexes}, dogId`,
  healthEntries: `${syncIndexes}, dogId, [dogId+happenedOn]`,
}

export const deviceCacheTable = 'deviceCache'

const versionFourStores: Readonly<Record<typeof deviceCacheTable, string>> = {
  deviceCache: 'key',
}

const versionFiveStores: Readonly<Record<'photos' | typeof legacyPhotoTable, string | null>> = {
  photos: `${syncIndexes}, dogId`,
  dogPhotos: null,
}

const versionSixStores: Readonly<Record<'dogLooks', string>> = {
  dogLooks: `${syncIndexes}, dogId`,
}

export const schemaVersions: readonly SchemaVersion[] = [
  { version: 1, stores: versionOneStores },
  { version: 2, stores: versionTwoStores },
  { version: 3, stores: versionThreeStores },
  { version: 4, stores: versionFourStores },
  { version: 5, stores: versionFiveStores, upgrade: movePhotosIntoRecords },
  { version: 6, stores: versionSixStores },
]
