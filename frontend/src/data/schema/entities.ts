import type { JsonSchema } from './jsonSchema'

export const schemaDialect = 'https://json-schema.org/draft/2020-12/schema'
export const schemaBaseUrl = 'https://sfxdogs.bastianswelt.de/schema/'

const timestampPattern =
  '^\\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])T([01]\\d|2[0-3]):[0-5]\\d:[0-5]\\d\\.\\d{3}Z$'
const datePattern = '^\\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])$'
const yearOrMonthPattern = '^\\d{4}(-(0[1-9]|1[0-2]))?$'
const uuidPattern = '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
const uuidV7Pattern = '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
const urlPattern = '^https?://\\S+$'
const timeOfDayPattern = '^([01]\\d|2[0-3]):[0-5]\\d$'
const settingKeyPattern = '^[a-z][a-zA-Z0-9]*(\\.[a-z][a-zA-Z0-9]*)*$'

const recordId = { type: 'string', pattern: uuidV7Pattern } as const
const optionalRecordId = { type: ['string', 'null'], pattern: uuidV7Pattern } as const
const timestamp = { type: 'string', pattern: timestampPattern } as const
const optionalTimestamp = { type: ['string', 'null'], pattern: timestampPattern } as const
const calendarDate = { type: 'string', pattern: datePattern } as const
const flag = { type: 'boolean' } as const
const count = { type: 'integer', minimum: 0, maximum: 999 } as const

function text(maxLength: number) {
  return { type: 'string', minLength: 1, maxLength } as const
}

function optionalText(maxLength: number) {
  return { type: ['string', 'null'], minLength: 1, maxLength } as const
}

function oneOf<const Members extends readonly string[]>(members: Members) {
  return { type: 'string', enum: members } as const
}

function optionalOneOf<const Members extends readonly string[]>(members: Members) {
  return { type: ['string', 'null'], enum: [...members, null] } as const
}

export const dogColors = ['spark', 'dusk', 'leash', 'calm'] as const
export const dogSexes = ['male', 'female'] as const
export const firstTimeCategories = ['training', 'everyday', 'health'] as const
export const noteColors = ['yellow', 'rose', 'blue', 'green'] as const
export const topicPlaces = ['outdoors', 'onTheGo', 'atHome'] as const
export const topicStatuses = ['open', 'inProgress', 'settled'] as const
export const methodStatuses = ['wantToTry', 'running', 'helps', 'doesNotFit'] as const
export const tagGroups = ['environment', 'self', 'dog'] as const
export const aidRatings = ['helps', 'okay', 'doesNotFit'] as const
export const healthKinds = ['vet', 'medication', 'weight', 'heat', 'pain'] as const
export const photoMimeTypes = ['image/jpeg', 'image/png', 'image/webp'] as const
export const dogLookSizes = ['small', 'medium', 'large'] as const
export const dogLookCoats = [
  'cream',
  'gold',
  'fox',
  'brown',
  'chocolate',
  'black',
  'grey',
  'white',
] as const
export const dogLookPatterns = ['plain', 'socks', 'mask', 'belly', 'patches', 'spots'] as const
export const dogLookEars = ['upright', 'floppy', 'tipped'] as const
export const dogLookTails = ['long', 'curled', 'short', 'bushy'] as const
export const dogLookSnouts = ['short', 'medium', 'long'] as const
export const dogLookFurs = ['short', 'fluffy'] as const
export const dogLookCollars = ['none', 'spark', 'dusk', 'sun', 'leaf'] as const
export const dogLookExtras = ['none', 'bandana', 'harness', 'bow'] as const
export const maxPhotoBytes = 200_000
export const maxPhotoDataLength = Math.ceil(maxPhotoBytes / 3) * 4

const syncProperties = {
  id: recordId,
  createdAt: timestamp,
  updatedAt: timestamp,
  deletedAt: optionalTimestamp,
  deviceId: { type: 'string', pattern: uuidPattern },
  rev: { type: ['integer', 'null'], minimum: 0 },
} as const

function defineEntity<const Properties extends Readonly<Record<string, JsonSchema>>>(
  fileName: string,
  title: string,
  description: string,
  properties: Properties,
) {
  const allProperties = { ...syncProperties, ...properties }
  return {
    $schema: schemaDialect,
    $id: `${schemaBaseUrl}${fileName}.schema.json`,
    title,
    description,
    type: 'object',
    additionalProperties: false,
    required: Object.keys(allProperties),
    properties: allProperties,
  } as const
}

export const entitySchemas = {
  dogs: defineEntity('dog', 'Dog', 'Ein Hund. Das Foto ist ein eigener Datensatz.', {
    name: text(80),
    color: oneOf(dogColors),
    sex: optionalOneOf(dogSexes),
    born: { type: ['string', 'null'], pattern: yearOrMonthPattern },
    archivedAt: optionalTimestamp,
  }),
  walks: defineEntity('walk', 'Walk', 'Ein Gassi mit den Zählern der Begegnungen.', {
    dogId: recordId,
    walkedAt: timestamp,
    managed: count,
    avoided: count,
    escalated: count,
  }),
  taskChecks: defineEntity(
    'task-check',
    'TaskCheck',
    'Haken oder Kreuz einer Aufgabe bei einem Gassi.',
    {
      walkId: recordId,
      taskId: recordId,
      done: flag,
    },
  ),
  moments: defineEntity('moment', 'Moment', 'Ein guter Moment: was gut geklappt hat.', {
    dogId: recordId,
    text: text(2000),
    topicId: optionalRecordId,
    distanceMeters: { type: ['integer', 'null'], minimum: 0, maximum: 9999 },
    snack: optionalText(80),
    happenedAt: timestamp,
  }),
  firstTimes: defineEntity('first-time', 'FirstTime', 'Ein erstes Mal als Zettel an der Wand.', {
    dogId: recordId,
    title: text(200),
    happenedOn: calendarDate,
    category: oneOf(firstTimeCategories),
    note: optionalText(2000),
    noteColor: oneOf(noteColors),
    momentId: optionalRecordId,
  }),
  topics: defineEntity('topic', 'Topic', 'Ein Trainingsthema eines Hundes.', {
    dogId: recordId,
    title: text(120),
    place: optionalOneOf(topicPlaces),
    status: oneOf(topicStatuses),
    statusChangedAt: timestamp,
  }),
  methods: defineEntity('method', 'Method', 'Eine Methode zu einem Thema.', {
    topicId: recordId,
    title: text(200),
    source: optionalText(120),
    url: { type: ['string', 'null'], pattern: urlPattern, maxLength: 2000 },
    status: oneOf(methodStatuses),
  }),
  tasks: defineEntity('task', 'Task', 'Eine Trainingsaufgabe. Höchstens drei sind je Hund aktiv.', {
    dogId: recordId,
    topicId: optionalRecordId,
    methodId: optionalRecordId,
    title: text(200),
    active: flag,
    position: { type: 'integer', minimum: 0 },
  }),
  tags: defineEntity('tag', 'Tag', 'Ein Tag für die Details eines Gassi.', {
    name: text(40),
    group: oneOf(tagGroups),
    builtIn: flag,
  }),
  walkTags: defineEntity('walk-tag', 'WalkTag', 'Ordnet einem Gassi einen Tag zu.', {
    walkId: recordId,
    tagId: recordId,
  }),
  notes: defineEntity('note', 'Note', 'Die Notiz zum Ausraster bei einem Gassi.', {
    walkId: recordId,
    text: text(2000),
  }),
  affirmations: defineEntity('affirmation', 'Affirmation', 'Ein warmer Satz.', {
    text: text(200),
    builtIn: flag,
  }),
  inboxItems: defineEntity(
    'inbox-item',
    'InboxItem',
    'Ein geteilter Link, der noch auf ein Thema wartet.',
    {
      url: { type: 'string', pattern: urlPattern, maxLength: 2000 },
      title: optionalText(200),
      receivedAt: timestamp,
    },
  ),
  settings: defineEntity('setting', 'Setting', 'Eine Einstellung als Schlüssel und Wert.', {
    key: { type: 'string', pattern: settingKeyPattern, maxLength: 80 },
    value: { type: ['string', 'number', 'boolean', 'null'], maxLength: 2000 },
  }),
  aids: defineEntity('aid', 'Aid', 'Ein Hilfsmittel eines Hundes mit Bewertung.', {
    dogId: recordId,
    name: text(80),
    rating: optionalOneOf(aidRatings),
    note: optionalText(500),
  }),
  healthEntries: defineEntity(
    'health-entry',
    'HealthEntry',
    'Ein Eintrag zur Gesundheit. Verlässt das Gerät nur verschlüsselt und nur mit eigener Einwilligung.',
    {
      dogId: recordId,
      kind: oneOf(healthKinds),
      title: optionalText(200),
      note: optionalText(2000),
      happenedOn: calendarDate,
      time: { type: ['string', 'null'], pattern: timeOfDayPattern },
      until: { type: ['string', 'null'], pattern: datePattern },
      weightGrams: { type: ['integer', 'null'], minimum: 1, maximum: 200000 },
    },
  ),
  photos: defineEntity(
    'photo',
    'Photo',
    'Das Foto eines Hundes, verkleinert und als Base64. Verlässt das Gerät nur verschlüsselt.',
    {
      dogId: recordId,
      mimeType: oneOf(photoMimeTypes),
      data: { type: 'string', minLength: 4, maxLength: maxPhotoDataLength },
    },
  ),
  dogLooks: defineEntity(
    'dog-look',
    'DogLook',
    'Das Aussehen eines Hundes als Charakter in der Szene. Ein Datensatz je Hund.',
    {
      dogId: recordId,
      size: oneOf(dogLookSizes),
      coat: oneOf(dogLookCoats),
      secondCoat: oneOf(dogLookCoats),
      pattern: oneOf(dogLookPatterns),
      ears: oneOf(dogLookEars),
      tail: oneOf(dogLookTails),
      snout: oneOf(dogLookSnouts),
      fur: oneOf(dogLookFurs),
      collar: oneOf(dogLookCollars),
      extra: oneOf(dogLookExtras),
    },
  ),
} as const

export type TableName = keyof typeof entitySchemas

export const tableNames = [
  'dogs',
  'walks',
  'taskChecks',
  'moments',
  'firstTimes',
  'topics',
  'methods',
  'tasks',
  'tags',
  'walkTags',
  'notes',
  'affirmations',
  'inboxItems',
  'settings',
  'aids',
  'healthEntries',
  'photos',
  'dogLooks',
] as const satisfies readonly TableName[]

export const laterTables = [
  'aids',
  'healthEntries',
  'photos',
  'dogLooks',
] as const satisfies readonly TableName[]

export type LaterTable = (typeof laterTables)[number]

const tablesOfFirstExport = tableNames.filter(
  (table) => !laterTables.some((later) => later === table),
)

export const exportFormatVersion = 1

export const exportSchema: JsonSchema & { readonly $id: string } = {
  $schema: schemaDialect,
  $id: `${schemaBaseUrl}export.schema.json`,
  title: 'Export',
  description:
    'Umschlag für Export, Import und Sync. Enthält alle Datensätze je Entität, auch weich gelöschte.',
  type: 'object',
  additionalProperties: false,
  required: ['formatVersion', 'exportedAt', 'appVersion', 'records'],
  properties: {
    formatVersion: { const: exportFormatVersion },
    exportedAt: timestamp,
    appVersion: text(40),
    records: {
      type: 'object',
      additionalProperties: false,
      required: tablesOfFirstExport,
      properties: Object.fromEntries(
        tableNames.map((table) => [
          table,
          { type: 'array', items: { $ref: entitySchemas[table].$id } },
        ]),
      ),
    },
  },
}

export interface ContractFile {
  readonly fileName: string
  readonly schema: JsonSchema
}

function contractFile(schema: JsonSchema & { readonly $id: string }): ContractFile {
  return { fileName: schema.$id.slice(schemaBaseUrl.length), schema }
}

export const contractFiles: readonly ContractFile[] = [
  ...tableNames.map((table) => contractFile(entitySchemas[table])),
  contractFile(exportSchema),
]

const schemasById = new Map<string, JsonSchema>(
  contractFiles.map(({ fileName, schema }) => [`${schemaBaseUrl}${fileName}`, schema]),
)

export function resolveSchema(ref: string): JsonSchema | undefined {
  return schemasById.get(ref)
}
