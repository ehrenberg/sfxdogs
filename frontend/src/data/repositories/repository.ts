import Dexie from 'dexie'
import type { Collection, Table as DexieTable } from 'dexie'
import { toTimestamp } from '../clock'
import type { Clock } from '../clock'
import { RecordNotFoundError, ValidationError } from '../errors'
import type { TableName } from '../schema/entities'
import { isRecordOf, recordIssues, toLocal } from '../schema/records'
import type {
  ContractRecord,
  CreateInput,
  DefaultsOf,
  DirtyFlag,
  FieldsOf,
  LocalRecord,
  StoredRecord,
  SyncFields,
} from '../schema/records'
import type { IdGenerator } from '../uuid'
import { observe } from './liveQuery'
import type { LiveQuery } from './liveQuery'

export interface DataContext {
  readonly database: Dexie
  readonly clock: Clock
  readonly newId: IdGenerator
  readonly deviceId: string
}

export interface TimeRange {
  readonly from?: string
  readonly to?: string
}

export function isLive(record: Pick<SyncFields, 'deletedAt'>): boolean {
  return record.deletedAt === null
}

export function parseRecord<Table extends TableName>(
  table: Table,
  candidate: unknown,
): ContractRecord<Table> {
  if (isRecordOf(table, candidate)) {
    return candidate
  }
  throw new ValidationError(table, recordIssues(table, candidate))
}

function withoutDirty(stored: object): Record<string, unknown> {
  const entries: [string, unknown][] = Object.entries(stored)
  return Object.fromEntries(entries.filter(([key]) => key !== 'dirty'))
}

export abstract class Repository<Table extends TableName> {
  constructor(
    protected readonly context: DataContext,
    readonly tableName: Table,
  ) {}

  protected abstract defaults(
    input: CreateInput<Table>,
  ): DefaultsOf<Table> | Promise<DefaultsOf<Table>>

  protected checkRules?(next: ContractRecord<Table>): Promise<void>

  protected dirtyFlagFor?(record: ContractRecord<Table>): DirtyFlag

  protected get table(): DexieTable<StoredRecord<Table>, string> {
    return this.context.database.table(this.tableName)
  }

  protected now(): string {
    return toTimestamp(this.context.clock())
  }

  protected async collect(
    collection: Collection<StoredRecord<Table>, string>,
  ): Promise<LocalRecord<Table>[]> {
    const stored = await collection.filter(isLive).toArray()
    return stored.map((record) => toLocal(record))
  }

  protected whereEquals(index: string, value: string): Promise<LocalRecord<Table>[]> {
    return this.collect(this.table.where(index).equals(value))
  }

  protected whereAnyOf(index: string, values: readonly string[]): Promise<LocalRecord<Table>[]> {
    return this.collect(this.table.where(index).anyOf(values))
  }

  protected newestFirstInRange(
    index: string,
    ownerId: string,
    range: TimeRange,
  ): Promise<LocalRecord<Table>[]> {
    const lower = [ownerId, range.from ?? Dexie.minKey]
    const upper = [ownerId, range.to ?? Dexie.maxKey]
    return this.collect(this.table.where(index).between(lower, upper, true, false).reverse())
  }

  protected observe<Value>(query: () => Promise<Value>): LiveQuery<Value> {
    return observe(query)
  }

  protected transaction<Result>(scope: () => Promise<Result>): Promise<Result> {
    return this.context.database.transaction('rw', this.table, scope)
  }

  private async requireStored(id: string): Promise<StoredRecord<Table>> {
    const stored = await this.table.get(id)
    if (!stored) {
      throw new RecordNotFoundError(this.tableName, id)
    }
    return stored
  }

  private async write(candidate: unknown): Promise<LocalRecord<Table>> {
    const record = parseRecord(this.tableName, candidate)
    await this.checkRules?.(record)
    const stored = { ...record, dirty: this.dirtyFlagFor?.(record) ?? 1 }
    await this.table.put(stored)
    return toLocal(stored)
  }

  create(input: CreateInput<Table>): Promise<LocalRecord<Table>> {
    return this.transaction(async () => {
      const now = this.now()
      const defaults = await this.defaults(input)
      return this.write({
        ...defaults,
        ...input,
        id: this.context.newId(),
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        deviceId: this.context.deviceId,
        rev: null,
      })
    })
  }

  update(id: string, changes: Partial<FieldsOf<Table>>): Promise<LocalRecord<Table>> {
    return this.transaction(async () => {
      const current = await this.requireStored(id)
      if (!isLive(current)) {
        throw new RecordNotFoundError(this.tableName, id)
      }
      return this.write({
        ...withoutDirty(current),
        ...changes,
        id: current.id,
        createdAt: current.createdAt,
        updatedAt: this.now(),
        deletedAt: null,
        deviceId: this.context.deviceId,
        rev: current.rev,
      })
    })
  }

  softDelete(id: string): Promise<void> {
    return this.transaction(async () => {
      const current = await this.requireStored(id)
      if (isLive(current)) {
        const now = this.now()
        await this.write({
          ...withoutDirty(current),
          deletedAt: now,
          updatedAt: now,
          deviceId: this.context.deviceId,
        })
      }
    })
  }

  restore(id: string): Promise<LocalRecord<Table>> {
    return this.transaction(async () => {
      const current = await this.requireStored(id)
      if (isLive(current)) {
        return toLocal(current)
      }
      return this.write({
        ...withoutDirty(current),
        deletedAt: null,
        updatedAt: this.now(),
        deviceId: this.context.deviceId,
      })
    })
  }

  async byId(id: string): Promise<LocalRecord<Table> | undefined> {
    const stored = await this.table.get(id)
    return stored && isLive(stored) ? toLocal(stored) : undefined
  }

  list(): Promise<LocalRecord<Table>[]> {
    return this.collect(this.table.toCollection())
  }

  watchById(id: string): LiveQuery<LocalRecord<Table> | undefined> {
    return this.observe(() => this.byId(id))
  }

  watchList(): LiveQuery<LocalRecord<Table>[]> {
    return this.observe(() => this.list())
  }
}
