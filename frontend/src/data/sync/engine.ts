import type Dexie from 'dexie'
import { toTimestamp } from '../clock'
import { syncStateTable } from '../db/schemaVersions'
import type { Clock } from '../clock'
import { isLocalSettingKey } from '../repositories/settingRepository'
import { tableNames } from '../schema/entities'
import type { TableName } from '../schema/entities'
import { isRecordOf } from '../schema/records'
import type { ContractRecord, StoredRecord, SyncFields } from '../schema/records'
import { seedDeviceId } from '../seeds/seedData'
import type { ApiClient, PulledEnvelope, SyncEnvelope } from './api'
import { decryptPayload, encryptPayload } from './crypto'
import type { SyncStateStore } from './syncState'

export const pushBatchSize = 100
export const healthSyncKey = 'device.healthSync'

export interface SyncContext {
  database: Dexie
  api: ApiClient
  state: SyncStateStore
  clock: Clock
  deviceId: string
  accountId: string
  key: CryptoKey
}

export interface SyncSummary {
  pulled: number
  pushed: number
  skipped: number
}

type Version = Pick<SyncFields, 'updatedAt' | 'deviceId'>

type AnyStored = StoredRecord<TableName>

interface Incoming {
  table: TableName
  rev: number
  record: ContractRecord<TableName>
}

export function compareVersions(left: Version, right: Version): number {
  if (left.updatedAt !== right.updatedAt) {
    return left.updatedAt < right.updatedAt ? -1 : 1
  }
  if (left.deviceId !== right.deviceId) {
    return left.deviceId < right.deviceId ? -1 : 1
  }
  return 0
}

function isTableName(name: string): name is TableName {
  return (tableNames as readonly string[]).includes(name)
}

function bound(table: string, id: string): string {
  return `${table}:${id}`
}

function staysOnDevice(table: TableName, record: AnyStored): boolean {
  return table === 'settings' && 'key' in record && isLocalSettingKey(record.key)
}

function storeOf(database: Dexie, table: TableName): Dexie.Table<AnyStored, string> {
  return database.table<AnyStored, string>(table)
}

export async function adoptLocalData(context: Omit<SyncContext, 'api' | 'key'>): Promise<void> {
  const { database, state, accountId } = context
  if ((await state.pulledRev(accountId)) !== undefined) {
    return
  }
  await database.transaction('rw', [...tableNames, syncStateTable], async () => {
    for (const table of tableNames) {
      await storeOf(database, table)
        .toCollection()
        .modify((record) => {
          const untouchedSeed = record.deviceId === seedDeviceId
          if (!untouchedSeed && !staysOnDevice(table, record)) {
            record.dirty = 1
            record.rev = null
          }
        })
    }
    await state.savePulledRev(accountId, 0)
  })
}

async function open(context: SyncContext, envelope: PulledEnvelope): Promise<Incoming | undefined> {
  if (!isTableName(envelope.table)) {
    return undefined
  }
  let candidate: unknown
  try {
    candidate = await decryptPayload(
      context.key,
      envelope.payload,
      bound(envelope.table, envelope.id),
    )
  } catch {
    return undefined
  }
  if (!isRecordOf(envelope.table, candidate) || candidate.id !== envelope.id) {
    return undefined
  }
  return { table: envelope.table, rev: envelope.rev, record: candidate }
}

async function retireOlderSettings(
  context: SyncContext,
  winner: StoredRecord<'settings'>,
): Promise<void> {
  const settings = context.database.table<StoredRecord<'settings'>, string>('settings')
  const sameKey = await settings.where('key').equals(winner.key).toArray()
  const now = toTimestamp(context.clock())
  for (const other of sameKey) {
    if (other.id === winner.id || other.deletedAt !== null) {
      continue
    }
    const loser =
      compareVersions(other, winner) > 0 ||
      (compareVersions(other, winner) === 0 && other.id > winner.id)
        ? winner
        : other
    await settings.put({
      ...loser,
      deletedAt: now,
      updatedAt: now,
      deviceId: context.deviceId,
      dirty: 1,
    })
  }
}

async function apply(context: SyncContext, incoming: Incoming): Promise<boolean> {
  const store = storeOf(context.database, incoming.table)
  const local = await store.get(incoming.record.id)
  const order = local ? compareVersions(incoming.record, local) : 1
  if (local && order < 0) {
    return false
  }
  if (local && order === 0) {
    await store.put({ ...local, rev: incoming.rev })
    return false
  }
  const stored: AnyStored = { ...incoming.record, rev: incoming.rev, dirty: 0 }
  await store.put(stored)
  if (incoming.table === 'settings' && 'key' in stored && stored.deletedAt === null) {
    await retireOlderSettings(context, stored)
  }
  return true
}

async function pull(context: SyncContext, summary: SyncSummary): Promise<void> {
  const { database, api, state, accountId } = context
  let since = (await state.pulledRev(accountId)) ?? 0
  let more = true
  while (more) {
    const page = await api.pull(since)
    const opened: Incoming[] = []
    for (const envelope of page.records) {
      const incoming = await open(context, envelope)
      if (incoming) {
        opened.push(incoming)
      } else {
        summary.skipped += 1
      }
    }
    await database.transaction('rw', [...tableNames, syncStateTable], async () => {
      for (const incoming of opened) {
        if (await apply(context, incoming)) {
          summary.pulled += 1
        }
      }
      await state.savePulledRev(accountId, page.rev)
    })
    more = page.more && page.rev > since
    since = page.rev
  }
}

interface Outgoing {
  table: TableName
  record: AnyStored
}

async function healthMayLeave(database: Dexie): Promise<boolean> {
  const consent = await database
    .table<StoredRecord<'settings'>, string>('settings')
    .where('key')
    .equals(healthSyncKey)
    .first()
  return consent?.deletedAt === null && consent.value === true
}

async function dirtyRecords(database: Dexie): Promise<Outgoing[]> {
  const outgoing: Outgoing[] = []
  const withHealth = await healthMayLeave(database)
  for (const table of tableNames) {
    if (table === 'healthEntries' && !withHealth) {
      continue
    }
    const dirty = await storeOf(database, table).where('dirty').equals(1).toArray()
    for (const record of dirty) {
      if (!staysOnDevice(table, record)) {
        outgoing.push({ table, record })
      }
    }
  }
  return outgoing
}

async function seal(context: SyncContext, { table, record }: Outgoing): Promise<SyncEnvelope> {
  const plain = Object.fromEntries(Object.entries(record).filter(([field]) => field !== 'dirty'))
  return {
    table,
    id: record.id,
    updatedAt: record.updatedAt,
    deviceId: record.deviceId,
    deleted: record.deletedAt !== null,
    payload: await encryptPayload(context.key, plain, bound(table, record.id)),
  }
}

async function push(context: SyncContext, summary: SyncSummary): Promise<void> {
  const outgoing = await dirtyRecords(context.database)
  for (let start = 0; start < outgoing.length; start += pushBatchSize) {
    const batch = outgoing.slice(start, start + pushBatchSize)
    const envelopes: SyncEnvelope[] = []
    for (const entry of batch) {
      envelopes.push(await seal(context, entry))
    }
    const result = await context.api.push(envelopes)
    const accepted = new Set(result.accepted)
    await context.database.transaction('rw', [...tableNames], async () => {
      for (const { table, record } of batch) {
        if (!accepted.has(record.id)) {
          continue
        }
        const store = storeOf(context.database, table)
        const current = await store.get(record.id)
        if (current && compareVersions(current, record) === 0) {
          await store.put({ ...current, dirty: 0, rev: result.rev })
          summary.pushed += 1
        }
      }
    })
  }
}

export async function synchronize(context: SyncContext): Promise<SyncSummary> {
  const summary: SyncSummary = { pulled: 0, pushed: 0, skipped: 0 }
  await adoptLocalData(context)
  await pull(context, summary)
  await push(context, summary)
  await context.state.saveLastSyncAt(toTimestamp(context.clock()))
  return summary
}

export async function countPending(database: Dexie): Promise<number> {
  return (await dirtyRecords(database)).length
}

export async function countHealthOnServer(database: Dexie): Promise<number> {
  const entries = await storeOf(database, 'healthEntries').toArray()
  return entries.filter((entry) => entry.rev !== null).length
}

export async function forgetHealthOnServer(database: Dexie, api: ApiClient): Promise<number> {
  const deleted = await api.forgetTable('healthEntries')
  await storeOf(database, 'healthEntries')
    .toCollection()
    .modify((record) => {
      record.dirty = 1
      record.rev = null
    })
  return deleted
}
