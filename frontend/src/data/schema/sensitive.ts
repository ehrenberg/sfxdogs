import type { TableName } from './entities'
import type { FieldsOf, TagGroup } from './records'

export type SensitivityCondition = 'always' | 'whenTagGroupIsSensitive'

export type SensitiveFieldMap = {
  readonly [Table in TableName]: {
    readonly [Field in keyof FieldsOf<Table>]?: SensitivityCondition
  }
}

export const sensitiveFields = {
  dogs: {},
  walks: {},
  taskChecks: {},
  moments: {},
  firstTimes: { note: 'always' },
  topics: {},
  methods: {},
  tasks: {},
  tags: { name: 'whenTagGroupIsSensitive' },
  walkTags: { tagId: 'whenTagGroupIsSensitive' },
  notes: { text: 'always' },
  affirmations: {},
  inboxItems: {},
  settings: {},
  aids: {},
  healthEntries: {
    kind: 'always',
    title: 'always',
    note: 'always',
    happenedOn: 'always',
    time: 'always',
    until: 'always',
    weightGrams: 'always',
  },
  photos: { data: 'always' },
  dogLooks: {},
} as const satisfies SensitiveFieldMap

export const sensitiveTagGroups = ['self', 'dog'] as const satisfies readonly TagGroup[]

export type SensitiveTagGroup = (typeof sensitiveTagGroups)[number]

export function isSensitiveTagGroup(group: TagGroup): group is SensitiveTagGroup {
  return sensitiveTagGroups.some((sensitive) => sensitive === group)
}
