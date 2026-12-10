import type Dexie from 'dexie'
import type { Table } from 'dexie'
import { syncStateTable } from '../db/schemaVersions'
import { observe } from '../repositories/liveQuery'
import type { LiveQuery } from '../repositories/liveQuery'

export interface AccountSession {
  accountId: string
  email: string
  keyBundle: string | null
  admin: boolean
}

interface StoredKey {
  accountId: string
  key: CryptoKey
}

interface StoredProgress {
  accountId: string
  rev: number
}

interface SyncStateValues {
  session: AccountSession
  dataKey: StoredKey
  progress: StoredProgress
  lastSyncAt: string
}

type SyncStateKey = keyof SyncStateValues

interface SyncStateRow {
  key: SyncStateKey
  value: SyncStateValues[SyncStateKey]
}

export type AccountStatus = 'signedOut' | 'needsKey' | 'locked' | 'ready'

export interface AccountState {
  status: AccountStatus
  email: string
  admin: boolean
  lastSyncAt: string | null
}

export const signedOutState: AccountState = {
  status: 'signedOut',
  email: '',
  admin: false,
  lastSyncAt: null,
}

export class SyncStateStore {
  constructor(private readonly database: Dexie) {}

  private get table(): Table<SyncStateRow, string> {
    return this.database.table(syncStateTable)
  }

  private async read<Key extends SyncStateKey>(
    key: Key,
  ): Promise<SyncStateValues[Key] | undefined> {
    const row = await this.table.get(key)
    return row?.value as SyncStateValues[Key] | undefined
  }

  private async write<Key extends SyncStateKey>(
    key: Key,
    value: SyncStateValues[Key],
  ): Promise<void> {
    await this.table.put({ key, value })
  }

  session(): Promise<AccountSession | undefined> {
    return this.read('session')
  }

  async saveSession(session: AccountSession): Promise<void> {
    await this.write('session', session)
  }

  async endSession(): Promise<void> {
    await this.table.delete('session')
  }

  async keyFor(accountId: string): Promise<CryptoKey | undefined> {
    const stored = await this.read('dataKey')
    return stored?.accountId === accountId ? stored.key : undefined
  }

  async saveKey(accountId: string, key: CryptoKey): Promise<void> {
    await this.write('dataKey', { accountId, key })
  }

  async pulledRev(accountId: string): Promise<number | undefined> {
    const stored = await this.read('progress')
    return stored?.accountId === accountId ? stored.rev : undefined
  }

  async savePulledRev(accountId: string, rev: number): Promise<void> {
    await this.write('progress', { accountId, rev })
  }

  async saveLastSyncAt(timestamp: string): Promise<void> {
    await this.write('lastSyncAt', timestamp)
  }

  async forgetAccount(): Promise<void> {
    await this.table.clear()
  }

  async state(): Promise<AccountState> {
    const session = await this.session()
    if (!session) {
      return signedOutState
    }
    const key = await this.keyFor(session.accountId)
    const status: AccountStatus = key ? 'ready' : session.keyBundle === null ? 'needsKey' : 'locked'
    return {
      status,
      email: session.email,
      admin: session.admin,
      lastSyncAt: (await this.read('lastSyncAt')) ?? null,
    }
  }

  watchState(): LiveQuery<AccountState> {
    return observe(() => this.state())
  }
}
