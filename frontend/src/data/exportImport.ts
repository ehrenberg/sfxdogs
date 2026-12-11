import type Dexie from 'dexie'
import { toTimestamp } from './clock'
import type { Clock } from './clock'
import { DataError } from './errors'
import { isLocalSettingKey } from './repositories/settingRepository'
import { exportFormatVersion, tableNames } from './schema/entities'
import type { TableName } from './schema/entities'
import { exportFileIssues, isExportFile } from './schema/records'
import type { ContractRecord, ExportFile, StoredRecord } from './schema/records'
import type { ValidationIssue } from './schema/validate'

export interface ImportSummary {
  added: number
  updated: number
  kept: number
}

export class ImportFormatError extends DataError {
  constructor(readonly issues: readonly ValidationIssue[]) {
    super('validation', 'Die Datei passt nicht zum Format von SFX Dogs.')
  }
}

function withoutDirty<Table extends TableName>(stored: StoredRecord<Table>): ContractRecord<Table>
function withoutDirty(stored: object): object {
  const entries: [string, unknown][] = Object.entries(stored)
  return Object.fromEntries(entries.filter(([key]) => key !== 'dirty'))
}

function isExportable(table: TableName, record: object): boolean {
  if (table !== 'settings') {
    return true
  }
  return !('key' in record && typeof record.key === 'string' && isLocalSettingKey(record.key))
}

async function readTable<Table extends TableName>(
  database: Dexie,
  tableName: Table,
): Promise<ContractRecord<Table>[]> {
  const stored = await database.table<StoredRecord<Table>, string>(tableName).toArray()
  return stored
    .filter((record) => isExportable(tableName, record))
    .map((record) => withoutDirty(record))
}

export function exportData(database: Dexie, clock: Clock, appVersion: string): Promise<ExportFile> {
  return database.transaction('r', [...tableNames], async () => ({
    formatVersion: exportFormatVersion,
    exportedAt: toTimestamp(clock()),
    appVersion,
    records: {
      dogs: await readTable(database, 'dogs'),
      walks: await readTable(database, 'walks'),
      taskChecks: await readTable(database, 'taskChecks'),
      moments: await readTable(database, 'moments'),
      firstTimes: await readTable(database, 'firstTimes'),
      topics: await readTable(database, 'topics'),
      methods: await readTable(database, 'methods'),
      tasks: await readTable(database, 'tasks'),
      tags: await readTable(database, 'tags'),
      walkTags: await readTable(database, 'walkTags'),
      notes: await readTable(database, 'notes'),
      affirmations: await readTable(database, 'affirmations'),
      inboxItems: await readTable(database, 'inboxItems'),
      settings: await readTable(database, 'settings'),
      aids: await readTable(database, 'aids'),
      healthEntries: await readTable(database, 'healthEntries'),
      photos: await readTable(database, 'photos'),
      dogLooks: await readTable(database, 'dogLooks'),
    },
  }))
}

async function importTable<Table extends TableName>(
  database: Dexie,
  tableName: Table,
  incoming: readonly ContractRecord<Table>[],
  summary: ImportSummary,
): Promise<void> {
  const table = database.table<StoredRecord<Table>, string>(tableName)
  const candidates = incoming.filter((record) => isExportable(tableName, record))
  const existing = await table.bulkGet(candidates.map((record) => record.id))
  const winners: StoredRecord<Table>[] = []
  candidates.forEach((record, index) => {
    const local = existing[index]
    if (local === undefined) {
      summary.added += 1
    } else if (record.updatedAt > local.updatedAt) {
      summary.updated += 1
    } else {
      summary.kept += 1
      return
    }
    winners.push({ ...record, dirty: 1 })
  })
  await table.bulkPut(winners)
}

export function parseExportFile(candidate: unknown): ExportFile {
  if (isExportFile(candidate)) {
    return candidate
  }
  throw new ImportFormatError(exportFileIssues(candidate))
}

export function importData(database: Dexie, candidate: unknown): Promise<ImportSummary> {
  const file = parseExportFile(candidate)
  const summary: ImportSummary = { added: 0, updated: 0, kept: 0 }
  return database.transaction('rw', [...tableNames], async () => {
    await importTable(database, 'dogs', file.records.dogs, summary)
    await importTable(database, 'walks', file.records.walks, summary)
    await importTable(database, 'taskChecks', file.records.taskChecks, summary)
    await importTable(database, 'moments', file.records.moments, summary)
    await importTable(database, 'firstTimes', file.records.firstTimes, summary)
    await importTable(database, 'topics', file.records.topics, summary)
    await importTable(database, 'methods', file.records.methods, summary)
    await importTable(database, 'tasks', file.records.tasks, summary)
    await importTable(database, 'tags', file.records.tags, summary)
    await importTable(database, 'walkTags', file.records.walkTags, summary)
    await importTable(database, 'notes', file.records.notes, summary)
    await importTable(database, 'affirmations', file.records.affirmations, summary)
    await importTable(database, 'inboxItems', file.records.inboxItems, summary)
    await importTable(database, 'settings', file.records.settings, summary)
    await importTable(database, 'aids', file.records.aids ?? [], summary)
    await importTable(database, 'healthEntries', file.records.healthEntries ?? [], summary)
    await importTable(database, 'photos', file.records.photos ?? [], summary)
    await importTable(database, 'dogLooks', file.records.dogLooks ?? [], summary)
    return summary
  })
}
