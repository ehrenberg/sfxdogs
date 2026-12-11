import type Dexie from 'dexie'
import { systemClock } from './clock'
import type { Clock } from './clock'
import { createDatabase, defaultDatabaseName } from './db/database'
import { DeviceCache } from './db/deviceCache'
import { schemaVersions } from './db/schemaVersions'
import type { SchemaVersion } from './db/schemaVersions'
import { ensureDeviceId } from './deviceId'
import { DogPhotoStore } from './dogPhotos'
import { exportData, importData } from './exportImport'
import { AdminService, FeedbackService } from './feedback/feedbackService'
import { LearningService } from './learning/learningService'
import type { ImportSummary } from './exportImport'
import { AffirmationRepository } from './repositories/affirmationRepository'
import { AidRepository } from './repositories/aidRepository'
import { DogLookRepository } from './repositories/dogLookRepository'
import { DogRepository } from './repositories/dogRepository'
import { FirstTimeRepository } from './repositories/firstTimeRepository'
import { HealthEntryRepository } from './repositories/healthEntryRepository'
import { InboxItemRepository } from './repositories/inboxItemRepository'
import { MethodRepository } from './repositories/methodRepository'
import { MomentRepository } from './repositories/momentRepository'
import { NoteRepository } from './repositories/noteRepository'
import { PhotoRepository } from './repositories/photoRepository'
import type { DataContext } from './repositories/repository'
import { SettingRepository } from './repositories/settingRepository'
import { TagRepository } from './repositories/tagRepository'
import { TaskCheckRepository } from './repositories/taskCheckRepository'
import { TaskRepository } from './repositories/taskRepository'
import { TopicRepository } from './repositories/topicRepository'
import { WalkRepository } from './repositories/walkRepository'
import { WalkTagRepository } from './repositories/walkTagRepository'
import type { ExportFile } from './schema/records'
import { seedDatabase } from './seeds/seed'
import { AccountService } from './sync/accountService'
import { ApiClient } from './sync/api'
import type { Fetcher } from './sync/api'
import { SyncStateStore } from './sync/syncState'
import { createUuidV7Generator } from './uuid'
import type { IdGenerator } from './uuid'

export interface DataLayerOptions {
  readonly appVersion: string
  readonly name?: string
  readonly clock?: Clock
  readonly newId?: IdGenerator
  readonly versions?: readonly SchemaVersion[]
  readonly fetcher?: Fetcher
}

export interface DataLayer {
  readonly database: Dexie
  readonly deviceId: string
  readonly clock: Clock
  readonly dogs: DogRepository
  readonly walks: WalkRepository
  readonly taskChecks: TaskCheckRepository
  readonly moments: MomentRepository
  readonly firstTimes: FirstTimeRepository
  readonly topics: TopicRepository
  readonly methods: MethodRepository
  readonly tasks: TaskRepository
  readonly tags: TagRepository
  readonly walkTags: WalkTagRepository
  readonly notes: NoteRepository
  readonly affirmations: AffirmationRepository
  readonly inboxItems: InboxItemRepository
  readonly settings: SettingRepository
  readonly aids: AidRepository
  readonly healthEntries: HealthEntryRepository
  readonly dogPhotos: DogPhotoStore
  readonly dogLooks: DogLookRepository
  readonly account: AccountService
  readonly feedback: FeedbackService
  readonly admin: AdminService
  readonly learning: LearningService
  exportData(): Promise<ExportFile>
  importData(candidate: unknown): Promise<ImportSummary>
  close(): void
}

export async function openDataLayer(options: DataLayerOptions): Promise<DataLayer> {
  const clock = options.clock ?? systemClock
  const newId = options.newId ?? createUuidV7Generator({ now: () => clock().getTime() })
  const database = createDatabase(
    options.name ?? defaultDatabaseName,
    options.versions ?? schemaVersions,
  )
  await database.open()
  const deviceId = await ensureDeviceId(database, clock, newId)
  await seedDatabase(database)
  const context: DataContext = { database, clock, newId, deviceId }
  const fetcher = options.fetcher ?? ((input, init) => fetch(input, init))
  const api = new ApiClient(fetcher)

  const sources = {
    dogs: new DogRepository(context, 'dogs'),
    walks: new WalkRepository(context, 'walks'),
    moments: new MomentRepository(context, 'moments'),
    firstTimes: new FirstTimeRepository(context, 'firstTimes'),
    topics: new TopicRepository(context, 'topics'),
    methods: new MethodRepository(context, 'methods'),
    tags: new TagRepository(context, 'tags'),
    settings: new SettingRepository(context, 'settings'),
    aids: new AidRepository(context, 'aids'),
  }

  return {
    database,
    deviceId,
    clock,
    ...sources,
    taskChecks: new TaskCheckRepository(context, 'taskChecks'),
    tasks: new TaskRepository(context, 'tasks'),
    walkTags: new WalkTagRepository(context, 'walkTags'),
    notes: new NoteRepository(context, 'notes'),
    affirmations: new AffirmationRepository(context, 'affirmations'),
    inboxItems: new InboxItemRepository(context, 'inboxItems'),
    healthEntries: new HealthEntryRepository(context, 'healthEntries'),
    dogPhotos: new DogPhotoStore(new PhotoRepository(context, 'photos')),
    dogLooks: new DogLookRepository(context, 'dogLooks'),
    account: new AccountService({
      database,
      api,
      state: new SyncStateStore(database),
      clock,
      deviceId,
    }),
    feedback: new FeedbackService(api, options.appVersion),
    admin: new AdminService(api),
    learning: new LearningService(
      api,
      sources,
      clock,
      options.appVersion,
      () => crypto.randomUUID(),
      new DeviceCache(database),
    ),
    exportData: () => exportData(database, clock, options.appVersion),
    importData: (candidate) => importData(database, candidate),
    close: () => {
      database.close()
    },
  }
}

export { toLocalDate, toTimestamp } from './clock'
export type { Clock } from './clock'
export {
  DataError,
  maxActiveTasksPerDog,
  RecordNotFoundError,
  RuleViolationError,
  ValidationError,
} from './errors'
export { ImportFormatError } from './exportImport'
export { feedbackKinds } from './feedback/feedbackService'
export {
  learningEnabledKey,
  learningForgetKey,
  learningIdKey,
  learningSentKey,
} from './learning/learningService'
export type {
  AdminLearning,
  AdminTerm,
  LearningCandidate,
  LearningKind,
  LearningOutcome,
  LearningPackage,
  LearningTerm,
} from './learning/learningService'
export type {
  AdminFeedback,
  AdminOverview,
  AdminQuestion,
  FeedbackDraft,
  FeedbackKind,
  FeedbackPayload,
  SurveyQuestion,
} from './feedback/feedbackService'
export type { ImportSummary } from './exportImport'
export type { DogPhoto } from './dogPhotos'
export { dogPhotoMimeTypes, maxDogPhotoBytes } from './dogPhotos'
export type { LiveQuery, LiveSubscription } from './repositories/liveQuery'
export type { TimeRange } from './repositories/repository'
export { KeyAlreadyExistsError, NotReadyToSyncError } from './sync/accountService'
export { ApiError, OfflineError } from './sync/api'
export type { Fetcher } from './sync/api'
export { WrongRecoveryCodeError } from './sync/crypto'
export type { SyncSummary } from './sync/engine'
export { isRecoveryCode } from './sync/recoveryCode'
export { signedOutState } from './sync/syncState'
export type { AccountState, AccountStatus } from './sync/syncState'
export {
  aidRatings,
  healthKinds,
  dogColors,
  dogLookCoats,
  dogLookCollars,
  dogLookEars,
  dogLookExtras,
  dogLookFurs,
  dogLookPatterns,
  dogLookSizes,
  dogLookSnouts,
  dogLookTails,
  dogSexes,
  firstTimeCategories,
  methodStatuses,
  noteColors,
  tagGroups,
  topicPlaces,
  topicStatuses,
} from './schema/entities'
export type * from './schema/records'
export { isSensitiveTagGroup } from './schema/sensitive'
export {
  estimateStorageUsage,
  isStoragePersistent,
  requestPersistentStorage,
} from './storagePersistence'
