import { isObject, isStringList, UnexpectedResponseError } from '../sync/api'
import { readAdminLearning } from '../learning/learningService'
import type { AdminLearning } from '../learning/learningService'
import type { ApiClient } from '../sync/api'

export const feedbackKinds = ['idea', 'bug', 'praise'] as const
export type FeedbackKind = (typeof feedbackKinds)[number]

export interface FeedbackDraft {
  kind: FeedbackKind
  message: string
  contact: string
}

export interface FeedbackPayload {
  kind: FeedbackKind
  message: string
  appVersion: string
  contact?: string
}

export interface SurveyQuestion {
  id: string
  text: string
  options: string[]
}

export interface AdminFeedback {
  id: string
  kind: string
  message: string
  appVersion: string
  contact: string | null
  createdAt: string
}

export interface AdminQuestion extends SurveyQuestion {
  active: boolean
  createdAt: string
  counts: number[]
}

export interface AdminOverview {
  accounts: number
  sessions: number
  syncRecords: number
  feedback: number
  questions: number
  answers: number
  contributors: number
  openTerms: number
  approvedTerms: number
}

const overviewKeys = [
  'accounts',
  'sessions',
  'syncRecords',
  'feedback',
  'questions',
  'answers',
  'contributors',
  'openTerms',
  'approvedTerms',
] as const

export function readAdminOverview(value: unknown): AdminOverview {
  if (isObject(value) && overviewKeys.every((key) => typeof value[key] === 'number')) {
    const numbers = value as Record<(typeof overviewKeys)[number], number>
    return {
      accounts: numbers.accounts,
      sessions: numbers.sessions,
      syncRecords: numbers.syncRecords,
      feedback: numbers.feedback,
      questions: numbers.questions,
      answers: numbers.answers,
      contributors: numbers.contributors,
      openTerms: numbers.openTerms,
      approvedTerms: numbers.approvedTerms,
    }
  }
  throw new UnexpectedResponseError()
}

function isQuestion(value: unknown): value is SurveyQuestion {
  return (
    isObject(value) &&
    typeof value.id === 'string' &&
    typeof value.text === 'string' &&
    isStringList(value.options)
  )
}

function isAdminQuestion(value: unknown): value is AdminQuestion {
  return (
    isQuestion(value) &&
    isObject(value) &&
    typeof value.active === 'boolean' &&
    typeof value.createdAt === 'string' &&
    Array.isArray(value.counts) &&
    value.counts.every((count) => typeof count === 'number')
  )
}

function isAdminFeedback(value: unknown): value is AdminFeedback {
  return (
    isObject(value) &&
    typeof value.id === 'string' &&
    typeof value.kind === 'string' &&
    typeof value.message === 'string' &&
    typeof value.appVersion === 'string' &&
    (typeof value.contact === 'string' || value.contact === null) &&
    typeof value.createdAt === 'string'
  )
}

function listOf<Item>(
  value: unknown,
  key: string,
  isItem: (candidate: unknown) => candidate is Item,
): Item[] {
  const list = isObject(value) ? value[key] : undefined
  if (Array.isArray(list) && list.every(isItem)) {
    return list
  }
  throw new UnexpectedResponseError()
}

export class FeedbackService {
  constructor(
    private readonly api: ApiClient,
    private readonly appVersion: string,
  ) {}

  payload(draft: FeedbackDraft): FeedbackPayload {
    const contact = draft.contact.trim()
    return {
      kind: draft.kind,
      message: draft.message.trim(),
      appVersion: this.appVersion,
      ...(contact === '' ? {} : { contact }),
    }
  }

  async send(draft: FeedbackDraft, trap = ''): Promise<void> {
    await this.api.send('POST', '/feedback', { ...this.payload(draft), website: trap })
  }

  async currentQuestion(): Promise<SurveyQuestion | null> {
    const response = await this.api.send('GET', '/survey/current')
    if (response === null) {
      return null
    }
    if (isQuestion(response)) {
      return { id: response.id, text: response.text, options: response.options }
    }
    throw new UnexpectedResponseError()
  }

  async answer(questionId: string, option: number): Promise<void> {
    await this.api.send('POST', '/survey/answers', { questionId, option })
  }
}

export class AdminService {
  constructor(private readonly api: ApiClient) {}

  async overview(): Promise<AdminOverview> {
    return readAdminOverview(await this.api.send('GET', '/admin/overview'))
  }

  async feedback(): Promise<AdminFeedback[]> {
    return listOf(await this.api.send('GET', '/admin/feedback'), 'feedback', isAdminFeedback)
  }

  async deleteFeedback(id: string): Promise<void> {
    await this.api.send('DELETE', `/admin/feedback/${encodeURIComponent(id)}`)
  }

  async questions(): Promise<AdminQuestion[]> {
    return listOf(await this.api.send('GET', '/admin/questions'), 'questions', isAdminQuestion)
  }

  async createQuestion(text: string, options: readonly string[]): Promise<void> {
    await this.api.send('POST', '/admin/questions', { text, options })
  }

  async setActive(id: string, active: boolean): Promise<void> {
    await this.api.send('PUT', `/admin/questions/${encodeURIComponent(id)}/active`, { active })
  }

  async deleteQuestion(id: string): Promise<void> {
    await this.api.send('DELETE', `/admin/questions/${encodeURIComponent(id)}`)
  }

  async learning(): Promise<AdminLearning> {
    return readAdminLearning(await this.api.send('GET', '/admin/learning'))
  }

  async setTermApproved(id: string, approved: boolean): Promise<void> {
    await this.api.send('PUT', `/admin/learning/${encodeURIComponent(id)}/approved`, { approved })
  }

  async setTermLabel(id: string, label: string): Promise<void> {
    await this.api.send('PUT', `/admin/learning/${encodeURIComponent(id)}/label`, { label })
  }
}
