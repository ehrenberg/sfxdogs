import type Dexie from 'dexie'
import type { Clock } from '../clock'
import { observe } from '../repositories/liveQuery'
import type { LiveQuery } from '../repositories/liveQuery'
import { ApiError } from './api'
import type { ApiClient, VerifyInput } from './api'
import { createKeyBundle, openKeyBundle, WrongRecoveryCodeError } from './crypto'
import { countHealthOnServer, countPending, forgetHealthOnServer, synchronize } from './engine'
import type { SyncSummary } from './engine'
import { generateRecoveryCode } from './recoveryCode'
import type { AccountState, SyncStateStore } from './syncState'

const unauthorized = 401
const conflict = 409

export class NotReadyToSyncError extends Error {
  constructor() {
    super('Der Abgleich braucht ein Konto und den Schlüssel.')
    this.name = 'NotReadyToSyncError'
  }
}

export class KeyAlreadyExistsError extends Error {
  constructor() {
    super('Für dieses Konto gibt es schon einen Schlüssel.')
    this.name = 'KeyAlreadyExistsError'
  }
}

export interface AccountDependencies {
  database: Dexie
  api: ApiClient
  state: SyncStateStore
  clock: Clock
  deviceId: string
}

export class AccountService {
  private running: Promise<SyncSummary> | undefined

  constructor(private readonly dependencies: AccountDependencies) {}

  state(): Promise<AccountState> {
    return this.dependencies.state.state()
  }

  watchState(): LiveQuery<AccountState> {
    return this.dependencies.state.watchState()
  }

  watchPending(): LiveQuery<number> {
    return observe(() => countPending(this.dependencies.database))
  }

  healthOnServer(): Promise<number> {
    return countHealthOnServer(this.dependencies.database)
  }

  watchHealthOnServer(): LiveQuery<number> {
    return observe(() => this.healthOnServer())
  }

  forgetHealth(): Promise<number> {
    return forgetHealthOnServer(this.dependencies.database, this.dependencies.api)
  }

  newRecoveryCode(): string {
    return generateRecoveryCode()
  }

  requestLogin(email: string): Promise<void> {
    return this.dependencies.api.requestLogin(email)
  }

  async verify(input: VerifyInput): Promise<AccountState> {
    const { api, state } = this.dependencies
    await state.saveSession(await api.verify(input))
    return state.state()
  }

  async setUpKey(recoveryCode: string): Promise<void> {
    const { api, state } = this.dependencies
    const { key, keyBundle } = await createKeyBundle(recoveryCode)
    try {
      const session = await api.storeKey(keyBundle)
      await state.saveKey(session.accountId, key)
      await state.saveSession(session)
    } catch (error) {
      if (error instanceof ApiError && error.status === conflict) {
        await state.saveSession(await api.account())
        throw new KeyAlreadyExistsError()
      }
      throw error
    }
  }

  async unlock(recoveryCode: string): Promise<void> {
    const { state } = this.dependencies
    const session = await state.session()
    const keyBundle = session?.keyBundle ?? null
    if (!session || keyBundle === null) {
      throw new WrongRecoveryCodeError()
    }
    await state.saveKey(session.accountId, await openKeyBundle(keyBundle, recoveryCode))
  }

  sync(): Promise<SyncSummary> {
    this.running ??= this.run().finally(() => {
      this.running = undefined
    })
    return this.running
  }

  private async run(): Promise<SyncSummary> {
    const { state } = this.dependencies
    const session = await state.session()
    const key = session ? await state.keyFor(session.accountId) : undefined
    if (!session || !key) {
      throw new NotReadyToSyncError()
    }
    try {
      return await synchronize({ ...this.dependencies, accountId: session.accountId, key })
    } catch (error) {
      if (error instanceof ApiError && error.status === unauthorized) {
        await state.endSession()
      }
      throw error
    }
  }

  async logout(): Promise<void> {
    const { api, state } = this.dependencies
    try {
      await api.logout()
    } finally {
      await state.endSession()
    }
  }

  async deleteAccount(): Promise<void> {
    const { api, state } = this.dependencies
    await api.deleteAccount()
    await state.forgetAccount()
  }
}
