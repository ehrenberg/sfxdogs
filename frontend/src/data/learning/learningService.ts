import type { Clock } from '../clock'
import { toTimestamp } from '../clock'
import { isObject, UnexpectedResponseError } from '../sync/api'
import type { ApiClient } from '../sync/api'
import type { SettingValue } from '../schema/records'

export const learningEnabledKey = 'device.learningEnabled'
export const learningIdKey = 'device.learningId'
export const learningSentKey = 'device.learningSentAt'
export const learningForgetKey = 'device.learningForget'
export const learningIntervalDays = 7
export const learningTermLimit = 200
export const learningTextLimit = 120

export const learningKinds = ['tag', 'topic', 'aid', 'method'] as const
export type LearningKind = (typeof learningKinds)[number]

export interface LearningTerm {
  kind: LearningKind
  text: string
}

export interface LearningPackage {
  contributorId: string
  appVersion: string
  terms: LearningTerm[]
  entries: number
  walks: number
  dogs: number
}

export interface AdminTerm {
  id: string
  kind: string
  text: string
  devices: number
  approved: boolean
}

export interface AdminLearning {
  visibleFrom: number
  contributors: number
  terms: AdminTerm[]
}

interface Listing<Item> {
  list: () => Promise<Item[]>
}

export interface LearningSources {
  tags: Listing<{ name: string; group: string; builtIn: boolean }>
  topics: Listing<{ title: string }>
  aids: Listing<{ name: string }>
  methods: Listing<{ title: string }>
  moments: Listing<unknown>
  firstTimes: Listing<unknown>
  walks: Listing<unknown>
  dogs: Listing<unknown>
  settings: {
    get: (key: string) => Promise<SettingValue>
    set: (key: string, value: SettingValue) => Promise<unknown>
  }
}

export type LearningOutcome = 'sent' | 'notDue' | 'off'

function isAdminTerm(value: unknown): value is AdminTerm {
  return (
    isObject(value) &&
    typeof value.id === 'string' &&
    typeof value.kind === 'string' &&
    typeof value.text === 'string' &&
    typeof value.devices === 'number' &&
    typeof value.approved === 'boolean'
  )
}

export function readAdminLearning(value: unknown): AdminLearning {
  if (
    isObject(value) &&
    typeof value.visibleFrom === 'number' &&
    typeof value.contributors === 'number' &&
    Array.isArray(value.terms) &&
    value.terms.every(isAdminTerm)
  ) {
    return { visibleFrom: value.visibleFrom, contributors: value.contributors, terms: value.terms }
  }
  throw new UnexpectedResponseError()
}

function termsOf(kind: LearningKind, texts: readonly string[]): LearningTerm[] {
  const seen = new Set<string>()
  const terms: LearningTerm[] = []
  for (const raw of texts) {
    const text = raw.trim().replace(/\s+/g, ' ').slice(0, learningTextLimit)
    const key = text.toLocaleLowerCase('de')
    if (text !== '' && !seen.has(key)) {
      seen.add(key)
      terms.push({ kind, text })
    }
  }
  return terms.sort((first, second) => first.text.localeCompare(second.text, 'de'))
}

export function isLearningDue(sentAt: SettingValue, now: Date): boolean {
  if (typeof sentAt !== 'string') {
    return true
  }
  const dayLength = 24 * 60 * 60 * 1000
  return now.getTime() - Date.parse(sentAt) >= learningIntervalDays * dayLength
}

export class LearningService {
  constructor(
    private readonly api: ApiClient,
    private readonly sources: LearningSources,
    private readonly clock: Clock,
    private readonly appVersion: string,
    private readonly newContributorId: () => string,
  ) {}

  async preview(): Promise<Omit<LearningPackage, 'contributorId'>> {
    const [tags, topics, aids, methods, moments, firstTimes, walks, dogs] = await Promise.all([
      this.sources.tags.list(),
      this.sources.topics.list(),
      this.sources.aids.list(),
      this.sources.methods.list(),
      this.sources.moments.list(),
      this.sources.firstTimes.list(),
      this.sources.walks.list(),
      this.sources.dogs.list(),
    ])
    const ownTags = tags.filter((tag) => !tag.builtIn && tag.group === 'environment')
    return {
      appVersion: this.appVersion,
      terms: [
        ...termsOf(
          'tag',
          ownTags.map((tag) => tag.name),
        ),
        ...termsOf(
          'topic',
          topics.map((topic) => topic.title),
        ),
        ...termsOf(
          'aid',
          aids.map((aid) => aid.name),
        ),
        ...termsOf(
          'method',
          methods.map((method) => method.title),
        ),
      ].slice(0, learningTermLimit),
      entries: moments.length + firstTimes.length,
      walks: walks.length,
      dogs: dogs.length,
    }
  }

  async isEnabled(): Promise<boolean> {
    return (await this.sources.settings.get(learningEnabledKey)) === true
  }

  async enable(): Promise<void> {
    await this.sources.settings.set(learningForgetKey, false)
    await this.sources.settings.set(learningEnabledKey, true)
  }

  async disable(): Promise<void> {
    await this.sources.settings.set(learningEnabledKey, false)
    await this.sources.settings.set(learningSentKey, null)
    await this.sources.settings.set(learningForgetKey, true)
    await this.forgetIfAsked()
  }

  async forgetIfAsked(): Promise<void> {
    if ((await this.sources.settings.get(learningForgetKey)) !== true) {
      return
    }
    const contributorId = await this.sources.settings.get(learningIdKey)
    if (typeof contributorId === 'string') {
      await this.api.send('DELETE', `/learning/packages/${encodeURIComponent(contributorId)}`)
      await this.sources.settings.set(learningIdKey, null)
    }
    await this.sources.settings.set(learningForgetKey, false)
  }

  async sendIfDue(): Promise<LearningOutcome> {
    await this.forgetIfAsked()
    if (!(await this.isEnabled())) {
      return 'off'
    }
    if (!isLearningDue(await this.sources.settings.get(learningSentKey), this.clock())) {
      return 'notDue'
    }
    const known = await this.sources.settings.get(learningIdKey)
    const contributorId = typeof known === 'string' ? known : this.newContributorId()
    await this.sources.settings.set(learningIdKey, contributorId)
    const body: LearningPackage = { contributorId, ...(await this.preview()) }
    await this.api.send('POST', '/learning/packages', { ...body })
    await this.sources.settings.set(learningSentKey, toTimestamp(this.clock()))
    return 'sent'
  }
}
