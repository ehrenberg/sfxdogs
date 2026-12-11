import type { Fetcher } from '@/data'

interface StoredRecord {
  table: string
  id: string
  rev: number
  updatedAt: string
  deviceId: string
  deleted: boolean
  payload: string
}

interface Account {
  id: string
  email: string
  keyBundle: string | null
  rev: number
  records: Map<string, StoredRecord>
}

export interface RecordedRequest {
  method: string
  path: string
  body: string
}

export interface FakeFeedback {
  id: string
  kind: string
  message: string
  appVersion: string
  contact: string | null
  createdAt: string
}

export interface FakeQuestion {
  id: string
  text: string
  options: string[]
  active: boolean
  createdAt: string
  counts: number[]
}

export interface FakeLearningTerm {
  id: string
  kind: string
  text: string
  label?: string
  devices: number
  approved: boolean
}

export interface FakeServer {
  readonly feedback: FakeFeedback[]
  readonly learningPackages: Map<string, Record<string, unknown>>
  readonly learningTerms: FakeLearningTerm[]
  readonly questions: FakeQuestion[]
  readonly code: string
  readonly requests: RecordedRequest[]
  offline: boolean
  failWith: number | undefined
  adminEmails: string[]
  device(): Fetcher
  tokenFor(email: string): string
  signOutEverywhere(): void
  recordsOf(email: string): StoredRecord[]
  inject(email: string, record: Omit<StoredRecord, 'rev'>): void
  hasAccount(email: string): boolean
}

const pageSize = 200

function json(status: number, body?: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': status >= 400 ? 'application/problem+json' : 'application/json' },
  })
}

function problem(status: number, detail: string): Response {
  return json(status, { type: 'about:blank', title: 'Fehler', status, detail })
}

function isNewer(stored: StoredRecord, incoming: Omit<StoredRecord, 'rev'>): boolean {
  return stored.updatedAt === incoming.updatedAt
    ? stored.deviceId < incoming.deviceId
    : stored.updatedAt < incoming.updatedAt
}

export function createFakeServer(): FakeServer {
  const accounts = new Map<string, Account>()
  const pending = new Set<string>()
  const sessions = new Set<{ email: string | undefined }>()
  let accountCounter = 0

  function store(account: Account, incoming: Omit<StoredRecord, 'rev'>): boolean {
    const key = `${incoming.table}:${incoming.id}`
    const stored = account.records.get(key)
    if (!stored || isNewer(stored, incoming)) {
      account.rev += 1
      account.records.set(key, { ...incoming, rev: account.rev })
      return true
    }
    return stored.updatedAt === incoming.updatedAt && stored.deviceId === incoming.deviceId
  }

  const server: FakeServer = {
    code: '123456',
    feedback: [],
    learningPackages: new Map(),
    learningTerms: [],
    questions: [],
    requests: [],
    offline: false,
    failWith: undefined,
    adminEmails: [],
    tokenFor: (email) => `token-${email}`,
    signOutEverywhere: () => {
      for (const session of sessions) {
        session.email = undefined
      }
    },
    recordsOf: (email) => [...(accounts.get(email)?.records.values() ?? [])],
    inject: (email, record) => {
      const account = accounts.get(email)
      if (account) {
        account.rev += 1
        account.records.set(`${record.table}:${record.id}`, { ...record, rev: account.rev })
      }
    },
    hasAccount: (email) => accounts.has(email),
    device: () => {
      const session: { email: string | undefined } = { email: undefined }
      sessions.add(session)

      function describe(account: Account): unknown {
        return {
          id: account.id,
          email: account.email,
          keyBundle: account.keyBundle,
          admin: server.adminEmails.includes(account.email),
        }
      }

      function signIn(email: string): Response {
        pending.delete(email)
        let account = accounts.get(email)
        if (!account) {
          accountCounter += 1
          account = {
            id: `account-${String(accountCounter)}`,
            email,
            keyBundle: null,
            rev: 0,
            records: new Map(),
          }
          accounts.set(email, account)
        }
        session.email = email
        return json(200, describe(account))
      }

      function handle(method: string, path: string, body: Record<string, unknown>): Response {
        if (method === 'POST' && path === '/api/account/login') {
          const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
          if (!email.includes('@')) {
            return problem(
              422,
              'Diese Mailadresse sieht nicht richtig aus. Schau noch einmal drauf.',
            )
          }
          pending.add(email)
          return json(204)
        }
        if (method === 'POST' && path === '/api/account/verify') {
          const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
          const byToken = [...pending].find(
            (candidate) => body.token === server.tokenFor(candidate),
          )
          if (byToken !== undefined) {
            return signIn(byToken)
          }
          if (pending.has(email) && body.code === server.code) {
            return signIn(email)
          }
          return problem(
            401,
            'Der Code passt nicht oder ist abgelaufen. Fordere einfach einen neuen an.',
          )
        }
        if (method === 'POST' && path === '/api/account/logout') {
          session.email = undefined
          return json(204)
        }
        if (method === 'POST' && path === '/api/feedback') {
          if (body.website === '') {
            server.feedback.unshift({
              id: `feedback-${String(server.feedback.length + 1)}`,
              kind: String(body.kind),
              message: String(body.message),
              appVersion: String(body.appVersion),
              contact: typeof body.contact === 'string' ? body.contact : null,
              createdAt: '2026-12-08T10:00:00+00:00',
            })
          }
          return json(204)
        }
        if (method === 'POST' && path === '/api/learning/packages') {
          server.learningPackages.set(String(body.contributorId), body)
          return json(204)
        }
        if (method === 'GET' && path === '/api/learning/terms') {
          return json(200, {
            terms: server.learningTerms
              .filter((term) => term.approved && term.devices >= 10)
              .map((term) => ({ kind: term.kind, text: term.label ?? term.text })),
          })
        }
        if (method === 'DELETE' && path.startsWith('/api/learning/packages/')) {
          server.learningPackages.delete(path.slice('/api/learning/packages/'.length))
          return json(204)
        }
        if (method === 'GET' && path === '/api/survey/current') {
          const active = server.questions.find((question) => question.active)
          return active
            ? json(200, { id: active.id, text: active.text, options: active.options })
            : json(204)
        }
        if (method === 'POST' && path === '/api/survey/answers') {
          const question = server.questions.find(
            (candidate) => candidate.id === body.questionId && candidate.active,
          )
          const option = typeof body.option === 'number' ? body.option : -1
          const count = question?.counts[option]
          if (!question || count === undefined) {
            return problem(404, 'Diese Frage ist nicht mehr offen.')
          }
          question.counts[option] = count + 1
          return json(204)
        }
        const account = session.email === undefined ? undefined : accounts.get(session.email)
        if (!account) {
          return problem(401, 'Du bist nicht angemeldet.')
        }
        if (method === 'GET' && path === '/api/account') {
          return json(200, describe(account))
        }
        if (method === 'PUT' && path === '/api/account/key') {
          if (account.keyBundle !== null) {
            return problem(409, 'Für dieses Konto gibt es schon einen Schlüssel.')
          }
          account.keyBundle = String(body.keyBundle)
          return json(200, describe(account))
        }
        if (method === 'DELETE' && path === '/api/account') {
          accounts.delete(account.email)
          session.email = undefined
          return json(204)
        }
        if (path.startsWith('/api/admin/')) {
          if (!server.adminEmails.includes(account.email)) {
            return problem(403, 'Dieser Bereich ist nur für die Pflege der App.')
          }
          const [, , , area, id, action] = path.split('/')
          if (area === 'overview' && method === 'GET') {
            const approved = server.learningTerms.filter((entry) => entry.approved).length
            return json(200, {
              accounts: accounts.size,
              sessions: accounts.size,
              syncRecords: 0,
              feedback: server.feedback.length,
              questions: server.questions.length,
              answers: 0,
              contributors: server.learningPackages.size,
              openTerms: server.learningTerms.length - approved,
              approvedTerms: approved,
            })
          }
          if (area === 'feedback' && method === 'GET') {
            return json(200, { feedback: server.feedback })
          }
          if (area === 'feedback' && method === 'DELETE') {
            const index = server.feedback.findIndex((entry) => entry.id === id)
            server.feedback.splice(index, index < 0 ? 0 : 1)
            return json(204)
          }
          if (area === 'learning' && method === 'GET') {
            return json(200, {
              visibleFrom: 1,
              contributors: server.learningPackages.size,
              terms: server.learningTerms,
            })
          }
          const term = server.learningTerms.find((candidate) => candidate.id === id)
          if (area === 'learning' && method === 'PUT' && action === 'approved') {
            if (!term) {
              return problem(404, 'Diesen Begriff gibt es nicht.')
            }
            term.approved = body.approved === true
            return json(204)
          }
          if (area === 'learning' && method === 'PUT' && action === 'label') {
            if (!term) {
              return problem(404, 'Diesen Begriff gibt es nicht.')
            }
            term.label = String(body.label)
            return json(204)
          }
          if (area === 'questions' && method === 'GET') {
            return json(200, { questions: server.questions })
          }
          if (area === 'questions' && method === 'POST') {
            const options = body.options as string[]
            server.questions.unshift({
              id: `question-${String(server.questions.length + 1)}`,
              text: String(body.text),
              options,
              active: false,
              createdAt: '2026-12-08T11:00:00+00:00',
              counts: options.map(() => 0),
            })
            return json(201, server.questions[0])
          }
          if (area === 'questions' && method === 'PUT' && action === 'active') {
            for (const question of server.questions) {
              question.active =
                question.id === id ? body.active === true : question.active && body.active !== true
            }
            return json(204)
          }
          if (area === 'questions' && method === 'DELETE') {
            const index = server.questions.findIndex((entry) => entry.id === id)
            server.questions.splice(index, index < 0 ? 0 : 1)
            return json(204)
          }
        }
        if (method === 'POST' && path === '/api/sync/push') {
          const records = body.records as Omit<StoredRecord, 'rev'>[]
          const accepted: string[] = []
          const rejected: string[] = []
          for (const record of records) {
            ;(store(account, record) ? accepted : rejected).push(record.id)
          }
          return json(200, { rev: account.rev, accepted, rejected })
        }
        if (method === 'GET' && path.startsWith('/api/sync/pull')) {
          const since = Number(new URL(path, 'http://localhost').searchParams.get('since') ?? '0')
          const newer = [...account.records.values()]
            .filter((record) => record.rev > since)
            .sort((left, right) => left.rev - right.rev)
          const page = newer.slice(0, pageSize)
          return json(200, {
            rev: page.at(-1)?.rev ?? since,
            more: newer.length > pageSize,
            records: page,
          })
        }
        return problem(404, '')
      }

      return (input, init) => {
        const method = init?.method ?? 'GET'
        const text = typeof init?.body === 'string' ? init.body : ''
        server.requests.push({ method, path: input, body: text })
        if (server.offline) {
          return Promise.reject(new TypeError('Failed to fetch'))
        }
        if (server.failWith !== undefined) {
          return Promise.resolve(problem(server.failWith, ''))
        }
        const body = text === '' ? {} : (JSON.parse(text) as Record<string, unknown>)
        return Promise.resolve(handle(method, input, body))
      }
    },
  }
  return server
}
