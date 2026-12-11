import type { Clock } from '../clock'
import { observe } from '../repositories/liveQuery'
import type { LiveQuery } from '../repositories/liveQuery'
import { toTimestamp } from '../clock'
import { isObject, isStringList, UnexpectedResponseError } from '../sync/api'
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

export interface LearningCandidate extends LearningTerm {
  included: boolean
}

export interface LearningCache {
  read: (key: string) => Promise<unknown>
  write: (key: string, value: unknown) => Promise<void>
}

export const learningExcludedCacheKey = 'learningExcluded'
export const learningSuggestionsCacheKey = 'learningSuggestions'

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
  label?: string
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

function termKey(term: LearningTerm): string {
  return `${term.kind}:${term.text.toLocaleLowerCase('de')}`
}

function isLearningKind(value: unknown): value is LearningKind {
  return (learningKinds as readonly unknown[]).includes(value)
}

export function readSuggestions(value: unknown): LearningTerm[] {
  if (!isObject(value) || !Array.isArray(value.terms)) {
    throw new UnexpectedResponseError()
  }
  const terms: LearningTerm[] = []
  for (const entry of value.terms as unknown[]) {
    if (isObject(entry) && isLearningKind(entry.kind) && typeof entry.text === 'string') {
      terms.push({ kind: entry.kind, text: entry.text })
    }
  }
  return terms
}

function storedTerms(value: unknown): LearningTerm[] {
  try {
    return readSuggestions({ terms: value })
  } catch {
    return []
  }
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
    private readonly cache: LearningCache,
  ) {}

  private async excluded(): Promise<Set<string>> {
    const stored = await this.cache.read(learningExcludedCacheKey)
    return new Set(isStringList(stored) ? stored : [])
  }

  async candidates(): Promise<LearningCandidate[]> {
    const [all, excluded] = await Promise.all([this.collect(), this.excluded()])
    return all.terms.map((term) => ({ ...term, included: !excluded.has(termKey(term)) }))
  }

  async setIncluded(term: LearningTerm, included: boolean): Promise<void> {
    const excluded = await this.excluded()
    if (included) {
      excluded.delete(termKey(term))
    } else {
      excluded.add(termKey(term))
    }
    await this.cache.write(learningExcludedCacheKey, [...excluded].sort())
    if (await this.isEnabled()) {
      await this.sources.settings.set(learningSentKey, null)
    }
  }

  async preview(): Promise<Omit<LearningPackage, 'contributorId'>> {
    const [all, excluded] = await Promise.all([this.collect(), this.excluded()])
    return { ...all, terms: all.terms.filter((term) => !excluded.has(termKey(term))) }
  }

  async suggestions(): Promise<LearningTerm[]> {
    return storedTerms(await this.cache.read(learningSuggestionsCacheKey))
  }

  watchSuggestions(): LiveQuery<LearningTerm[]> {
    return observe(() => this.suggestions())
  }

  async refreshSuggestions(): Promise<void> {
    const terms = readSuggestions(await this.api.send('GET', '/learning/terms'))
    await this.cache.write(learningSuggestionsCacheKey, terms)
  }

  private async collect(): Promise<Omit<LearningPackage, 'contributorId'>> {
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

  async decline(): Promise<void> {
    await this.sources.settings.set(learningEnabledKey, false)
  }

  async disable(): Promise<void> {
    await this.sources.settings.set(learningEnabledKey, false)
    await this.sources.settings.set(learningSentKey, null)
    await this.sources.settings.set(learningForgetKey, true)
    await this.cache.write(learningSuggestionsCacheKey, [])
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
    try {
      await this.refreshSuggestions()
    } catch {
      return 'sent'
    }
    return 'sent'
  }
}
