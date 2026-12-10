import type { AccountSession } from './syncState'

export interface SyncEnvelope {
  table: string
  id: string
  updatedAt: string
  deviceId: string
  deleted: boolean
  payload: string
}

export interface PulledEnvelope extends SyncEnvelope {
  rev: number
}

export interface PushResult {
  rev: number
  accepted: string[]
  rejected: string[]
}

export interface PullResult {
  rev: number
  more: boolean
  records: PulledEnvelope[]
}

export type Fetcher = (input: string, init?: RequestInit) => Promise<Response>

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly detail: string,
  ) {
    super(detail === '' ? `Der Server antwortet mit ${String(status)}.` : detail)
    this.name = 'ApiError'
  }
}

export class OfflineError extends Error {
  constructor() {
    super('Der Server ist gerade nicht erreichbar.')
    this.name = 'OfflineError'
  }
}

export class UnexpectedResponseError extends Error {
  constructor() {
    super('Die Antwort des Servers passt nicht.')
    this.name = 'UnexpectedResponseError'
  }
}

type Json = Record<string, unknown>

export function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string')
}

function readAccount(value: unknown): AccountSession {
  if (
    isObject(value) &&
    typeof value.id === 'string' &&
    typeof value.email === 'string' &&
    (typeof value.keyBundle === 'string' || value.keyBundle === null) &&
    typeof value.admin === 'boolean'
  ) {
    return {
      accountId: value.id,
      email: value.email,
      keyBundle: value.keyBundle,
      admin: value.admin,
    }
  }
  throw new UnexpectedResponseError()
}

function readPushResult(value: unknown): PushResult {
  if (
    isObject(value) &&
    typeof value.rev === 'number' &&
    isStringList(value.accepted) &&
    isStringList(value.rejected)
  ) {
    return { rev: value.rev, accepted: value.accepted, rejected: value.rejected }
  }
  throw new UnexpectedResponseError()
}

function isPulledEnvelope(value: unknown): value is PulledEnvelope {
  return (
    isObject(value) &&
    typeof value.table === 'string' &&
    typeof value.id === 'string' &&
    typeof value.rev === 'number' &&
    typeof value.updatedAt === 'string' &&
    typeof value.deviceId === 'string' &&
    typeof value.deleted === 'boolean' &&
    typeof value.payload === 'string'
  )
}

function readPullResult(value: unknown): PullResult {
  if (
    isObject(value) &&
    typeof value.rev === 'number' &&
    typeof value.more === 'boolean' &&
    Array.isArray(value.records) &&
    value.records.every(isPulledEnvelope)
  ) {
    return { rev: value.rev, more: value.more, records: value.records }
  }
  throw new UnexpectedResponseError()
}

export type VerifyInput = { email: string; code: string } | { token: string }

export class ApiClient {
  constructor(
    private readonly fetcher: Fetcher,
    private readonly base = '/api',
  ) {}

  async send(method: string, path: string, body?: unknown): Promise<unknown> {
    let response: Response
    try {
      response = await this.fetcher(`${this.base}${path}`, {
        method,
        credentials: 'same-origin',
        headers:
          body === undefined
            ? { Accept: 'application/json' }
            : { Accept: 'application/json', 'Content-Type': 'application/json' },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      })
    } catch {
      throw new OfflineError()
    }
    const text = await response.text()
    let parsed: unknown = null
    if (text !== '') {
      try {
        parsed = JSON.parse(text)
      } catch {
        parsed = null
      }
    }
    if (!response.ok) {
      const detail = isObject(parsed) && typeof parsed.detail === 'string' ? parsed.detail : ''
      throw new ApiError(response.status, detail)
    }
    return parsed
  }

  async requestLogin(email: string): Promise<void> {
    await this.send('POST', '/account/login', { email })
  }

  async verify(input: VerifyInput): Promise<AccountSession> {
    return readAccount(await this.send('POST', '/account/verify', input))
  }

  async account(): Promise<AccountSession> {
    return readAccount(await this.send('GET', '/account'))
  }

  async storeKey(keyBundle: string): Promise<AccountSession> {
    return readAccount(await this.send('PUT', '/account/key', { keyBundle }))
  }

  async logout(): Promise<void> {
    await this.send('POST', '/account/logout')
  }

  async deleteAccount(): Promise<void> {
    await this.send('DELETE', '/account')
  }

  async push(records: readonly SyncEnvelope[]): Promise<PushResult> {
    return readPushResult(await this.send('POST', '/sync/push', { records }))
  }

  async pull(since: number): Promise<PullResult> {
    return readPullResult(await this.send('GET', `/sync/pull?since=${String(since)}`))
  }

  async forgetTable(table: string): Promise<number> {
    const result = await this.send('DELETE', `/sync/tables/${table}`)
    if (isObject(result) && typeof result.deleted === 'number') {
      return result.deleted
    }
    throw new UnexpectedResponseError()
  }
}
