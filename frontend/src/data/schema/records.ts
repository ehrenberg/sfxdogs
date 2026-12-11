import { entitySchemas, exportSchema, resolveSchema } from './entities'
import type { LaterTable, TableName } from './entities'
import type { FromSchema } from './jsonSchema'
import { validate } from './validate'
import type { ValidationIssue } from './validate'

export interface SyncFields {
  id: string
  createdAt: string
  updatedAt: string
  deletedAt: string | null
  deviceId: string
  rev: number | null
}

export interface ContractRecords {
  dogs: FromSchema<typeof entitySchemas.dogs>
  walks: FromSchema<typeof entitySchemas.walks>
  taskChecks: FromSchema<typeof entitySchemas.taskChecks>
  moments: FromSchema<typeof entitySchemas.moments>
  firstTimes: FromSchema<typeof entitySchemas.firstTimes>
  topics: FromSchema<typeof entitySchemas.topics>
  methods: FromSchema<typeof entitySchemas.methods>
  tasks: FromSchema<typeof entitySchemas.tasks>
  tags: FromSchema<typeof entitySchemas.tags>
  walkTags: FromSchema<typeof entitySchemas.walkTags>
  notes: FromSchema<typeof entitySchemas.notes>
  affirmations: FromSchema<typeof entitySchemas.affirmations>
  inboxItems: FromSchema<typeof entitySchemas.inboxItems>
  settings: FromSchema<typeof entitySchemas.settings>
  aids: FromSchema<typeof entitySchemas.aids>
  healthEntries: FromSchema<typeof entitySchemas.healthEntries>
  photos: FromSchema<typeof entitySchemas.photos>
  dogLooks: FromSchema<typeof entitySchemas.dogLooks>
}

export type ContractRecord<Table extends TableName> = ContractRecords[Table]

export type DirtyFlag = 0 | 1

export type StoredRecord<Table extends TableName> = ContractRecord<Table> & { dirty: DirtyFlag }

export type LocalRecord<Table extends TableName> = Omit<StoredRecord<Table>, 'dirty'> & {
  dirty: boolean
}

export type FieldsOf<Table extends TableName> = Omit<ContractRecord<Table>, keyof SyncFields>

interface DefaultedFields {
  dogs: 'color' | 'sex' | 'born' | 'archivedAt'
  walks: 'walkedAt' | 'managed' | 'avoided' | 'escalated'
  taskChecks: never
  moments: 'topicId' | 'distanceMeters' | 'snack' | 'happenedAt'
  firstTimes: 'happenedOn' | 'category' | 'note' | 'noteColor' | 'momentId'
  topics: 'place' | 'status' | 'statusChangedAt'
  methods: 'source' | 'url' | 'status'
  tasks: 'topicId' | 'methodId' | 'active' | 'position'
  tags: 'builtIn'
  walkTags: never
  notes: never
  affirmations: 'builtIn'
  inboxItems: 'title' | 'receivedAt'
  settings: never
  aids: 'rating' | 'note'
  healthEntries: 'title' | 'note' | 'time' | 'until' | 'weightGrams'
  photos: never
  dogLooks: never
}

type DefaultedKey<Table extends TableName> = DefaultedFields[Table] & keyof FieldsOf<Table>

export type DefaultsOf<Table extends TableName> = Pick<FieldsOf<Table>, DefaultedKey<Table>>

export type CreateInput<Table extends TableName> = Omit<FieldsOf<Table>, DefaultedKey<Table>> &
  Partial<DefaultsOf<Table>>

export type Dog = LocalRecord<'dogs'>
export type Walk = LocalRecord<'walks'>
export type TaskCheck = LocalRecord<'taskChecks'>
export type Moment = LocalRecord<'moments'>
export type FirstTime = LocalRecord<'firstTimes'>
export type Topic = LocalRecord<'topics'>
export type Method = LocalRecord<'methods'>
export type Task = LocalRecord<'tasks'>
export type Tag = LocalRecord<'tags'>
export type WalkTag = LocalRecord<'walkTags'>
export type Note = LocalRecord<'notes'>
export type Affirmation = LocalRecord<'affirmations'>
export type InboxItem = LocalRecord<'inboxItems'>
export type Setting = LocalRecord<'settings'>
export type Aid = LocalRecord<'aids'>
export type HealthEntry = LocalRecord<'healthEntries'>
export type Photo = LocalRecord<'photos'>
export type DogLook = LocalRecord<'dogLooks'>

export type DogColor = Dog['color']
export type DogSex = NonNullable<Dog['sex']>
export type DogLookFields = FieldsOf<'dogLooks'>
export type DogLookTraits = Omit<DogLookFields, 'dogId'>
export type DogLookCoat = DogLook['coat']
export type DogLookCollar = DogLook['collar']
export type FirstTimeCategory = FirstTime['category']
export type NoteColor = FirstTime['noteColor']
export type TopicPlace = NonNullable<Topic['place']>
export type TopicStatus = Topic['status']
export type MethodStatus = Method['status']
export type TagGroup = Tag['group']
export type SettingValue = Setting['value']
export type AidRating = NonNullable<Aid['rating']>
export type HealthKind = HealthEntry['kind']

export interface ExportFile {
  formatVersion: 1
  exportedAt: string
  appVersion: string
  records: { [Table in Exclude<TableName, LaterTable>]: ContractRecord<Table>[] } & {
    [Table in LaterTable]?: ContractRecord<Table>[]
  }
}

export function recordIssues(table: TableName, value: unknown): ValidationIssue[] {
  return validate(entitySchemas[table], value, resolveSchema)
}

export function isRecordOf<Table extends TableName>(
  table: Table,
  value: unknown,
): value is ContractRecord<Table> {
  return recordIssues(table, value).length === 0
}

export function exportFileIssues(value: unknown): ValidationIssue[] {
  return validate(exportSchema, value, resolveSchema)
}

export function isExportFile(value: unknown): value is ExportFile {
  return exportFileIssues(value).length === 0
}

export function toLocal<Stored extends { dirty: DirtyFlag }>(
  stored: Stored,
): Omit<Stored, 'dirty'> & { dirty: boolean } {
  const { dirty, ...rest } = stored
  return { ...rest, dirty: dirty === 1 }
}
