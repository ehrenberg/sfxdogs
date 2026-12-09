export type JsonPrimitive = string | number | boolean | null

export type JsonTypeName = 'string' | 'integer' | 'number' | 'boolean' | 'null' | 'object' | 'array'

export interface JsonSchema {
  readonly $schema?: string
  readonly $id?: string
  readonly $ref?: string
  readonly title?: string
  readonly description?: string
  readonly type?: JsonTypeName | readonly JsonTypeName[]
  readonly enum?: readonly JsonPrimitive[]
  readonly const?: JsonPrimitive
  readonly pattern?: string
  readonly minLength?: number
  readonly maxLength?: number
  readonly minimum?: number
  readonly maximum?: number
  readonly properties?: Readonly<Record<string, JsonSchema>>
  readonly required?: readonly string[]
  readonly additionalProperties?: false
  readonly items?: JsonSchema
}

export const supportedKeywords: readonly string[] = [
  '$schema',
  '$id',
  '$ref',
  'title',
  'description',
  'type',
  'enum',
  'const',
  'pattern',
  'minLength',
  'maxLength',
  'minimum',
  'maximum',
  'properties',
  'required',
  'additionalProperties',
  'items',
]

interface TypeByName {
  string: string
  integer: number
  number: number
  boolean: boolean
  null: null
}

type FromTypeName<Name> = Name extends keyof TypeByName ? TypeByName[Name] : never

export type FromSchema<Schema> = Schema extends { readonly enum: readonly (infer Member)[] }
  ? Member
  : Schema extends { readonly const: infer Constant }
    ? Constant
    : Schema extends { readonly type: 'object'; readonly properties: infer Properties }
      ? { -readonly [Key in keyof Properties]: FromSchema<Properties[Key]> }
      : Schema extends { readonly type: 'array'; readonly items: infer Item }
        ? FromSchema<Item>[]
        : Schema extends { readonly type: readonly (infer Name)[] }
          ? FromTypeName<Name>
          : Schema extends { readonly type: infer Name }
            ? FromTypeName<Name>
            : never
