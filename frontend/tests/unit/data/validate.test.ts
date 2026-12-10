import { Ajv2020 } from 'ajv/dist/2020.js'
import { describe, expect, it } from 'vitest'
import {
  contractFiles,
  entitySchemas,
  exportSchema,
  resolveSchema,
  tableNames,
} from '@/data/schema/entities'
import { supportedKeywords } from '@/data/schema/jsonSchema'
import type { JsonSchema } from '@/data/schema/jsonSchema'
import { maxValidationIssues, validate } from '@/data/schema/validate'

function keywords(schema: JsonSchema): string[] {
  const nested = [
    ...Object.values(schema.properties ?? {}),
    ...(schema.items ? [schema.items] : []),
  ]
  return [...Object.keys(schema), ...nested.flatMap((child) => keywords(child))]
}

describe('validate', () => {
  it('prüft den Typ und bricht dort ab', () => {
    const issues = validate({ type: 'string', minLength: 3 }, 5)
    expect(issues).toEqual([{ path: '', keyword: 'type', message: 'Erwartet wird string.' }])
  })

  it('kennt alle Typen', () => {
    expect(validate({ type: 'number' }, 1.5)).toEqual([])
    expect(validate({ type: 'number' }, Number.NaN)).toHaveLength(1)
    expect(validate({ type: 'integer' }, 1.5)).toHaveLength(1)
    expect(validate({ type: 'boolean' }, false)).toEqual([])
    expect(validate({ type: 'null' }, null)).toEqual([])
    expect(validate({ type: 'array' }, [])).toEqual([])
    expect(validate({ type: 'object' }, [])).toHaveLength(1)
    expect(validate({ type: ['string', 'null'] }, null)).toEqual([])
    expect(validate({ type: ['string', 'null'] }, 3)[0]?.message).toBe(
      'Erwartet wird string oder null.',
    )
  })

  it('prüft enum und const', () => {
    expect(validate({ enum: ['a', null] }, null)).toEqual([])
    expect(validate({ enum: ['a'] }, 'b')[0]?.keyword).toBe('enum')
    expect(validate({ const: 1 }, 1)).toEqual([])
    expect(validate({ const: 1 }, 2)[0]?.keyword).toBe('const')
  })

  it('zählt Zeichen und nicht Codeeinheiten', () => {
    expect(validate({ type: 'string', maxLength: 1 }, '𝄞')).toEqual([])
    expect(validate({ type: 'string', maxLength: 1 }, 'ab')[0]?.keyword).toBe('maxLength')
    expect(validate({ type: 'string', minLength: 1 }, '')[0]?.keyword).toBe('minLength')
  })

  it('prüft Muster und merkt sie sich', () => {
    const schema: JsonSchema = { type: 'string', pattern: '^a+$' }
    expect(validate(schema, 'aaa')).toEqual([])
    expect(validate(schema, 'ab')[0]?.keyword).toBe('pattern')
  })

  it('prüft Grenzen von Zahlen', () => {
    const schema: JsonSchema = { type: 'integer', minimum: 0, maximum: 3 }
    expect(validate(schema, 3)).toEqual([])
    expect(validate(schema, -1)[0]?.keyword).toBe('minimum')
    expect(validate(schema, 4)[0]?.keyword).toBe('maximum')
  })

  it('prüft Einträge von Listen mit Pfad', () => {
    const schema: JsonSchema = { type: 'array', items: { type: 'integer' } }
    expect(validate(schema, [1, 'x'])).toEqual([
      { path: '/1', keyword: 'type', message: 'Erwartet wird integer.' },
    ])
    expect(validate({ type: 'array' }, [1, 'x'])).toEqual([])
  })

  it('prüft Pflichtfelder, bekannte und unbekannte Felder', () => {
    const schema: JsonSchema = {
      type: 'object',
      required: ['name'],
      additionalProperties: false,
      properties: { name: { type: 'string' } },
    }
    expect(validate(schema, { name: 'Bruno' })).toEqual([])
    expect(validate(schema, {}).map((issue) => issue.keyword)).toEqual(['required'])
    expect(validate(schema, { name: 1, more: true }).map((issue) => issue.keyword)).toEqual([
      'type',
      'additionalProperties',
    ])
    expect(validate({ type: 'object' }, { anything: 1 })).toEqual([])
    expect(validate(schema, { name: 'a', toString: 1 }).map((issue) => issue.path)).toEqual([
      '/toString',
    ])
  })

  it('löst Verweise auf und meldet unbekannte', () => {
    const resolver = (ref: string) => (ref === 'known' ? { type: 'string' as const } : undefined)
    expect(validate({ $ref: 'known' }, 'x', resolver)).toEqual([])
    expect(validate({ $ref: 'known' }, 1, resolver)).toHaveLength(1)
    expect(validate({ $ref: 'missing' }, 1)[0]?.keyword).toBe('$ref')
  })

  it('sammelt höchstens eine feste Zahl an Meldungen', () => {
    const many = Array.from({ length: 100 }, () => 'x')
    expect(validate({ type: 'array', items: { type: 'integer' } }, many)).toHaveLength(
      maxValidationIssues,
    )
  })
})

describe('Schemas der Verträge', () => {
  it('nutzen nur Schlüsselwörter, die der Interpreter kennt', () => {
    for (const { schema } of contractFiles) {
      for (const keyword of keywords(schema)) {
        expect(supportedKeywords).toContain(keyword)
      }
    }
  })
})

describe('Vergleich mit ajv', () => {
  const ajv = new Ajv2020({
    allErrors: true,
    strict: true,
    allowUnionTypes: true,
    unicodeRegExp: true,
  })
  for (const { schema } of contractFiles) {
    ajv.addSchema(schema)
  }

  const validDog = {
    id: '01938f6e-0000-7000-8000-000000000001',
    createdAt: '2026-12-10T08:00:00.000Z',
    updatedAt: '2026-12-10T08:00:00.000Z',
    deletedAt: null,
    deviceId: '01938f6e-0000-7000-8000-0000000000aa',
    rev: null,
    name: 'Bruno',
    color: 'spark',
    sex: null,
    born: '2021-05',
    archivedAt: null,
  }

  const mutations: readonly Record<string, unknown>[] = [
    {},
    { name: '' },
    { name: 'x'.repeat(81) },
    { name: 7 },
    { color: 'pink' },
    { sex: 'male' },
    { sex: 'other' },
    { born: '2021' },
    { born: '2021-13' },
    { born: 2021 },
    { id: 'kaputt' },
    { id: '01938f6e-0000-4000-8000-000000000001' },
    { createdAt: '2026-12-10' },
    { deletedAt: '2026-12-10T08:00:00.000Z' },
    { rev: 3 },
    { rev: -1 },
    { rev: 1.5 },
    { extra: true },
    { archivedAt: 5 },
  ]

  it.each(mutations)('urteilt über einen Hund mit %j wie ajv', (mutation) => {
    const candidate = { ...validDog, ...mutation }
    const expected = ajv.validate(entitySchemas.dogs.$id, candidate)
    expect(validate(entitySchemas.dogs, candidate, resolveSchema).length === 0).toBe(expected)
  })

  it('urteilt über fehlende Felder wie ajv', () => {
    for (const key of Object.keys(validDog)) {
      const candidate = Object.fromEntries(
        Object.entries(validDog).filter(([name]) => name !== key),
      )
      expect(ajv.validate(entitySchemas.dogs.$id, candidate)).toBe(false)
      expect(validate(entitySchemas.dogs, candidate, resolveSchema)).not.toEqual([])
    }
  })

  it('urteilt über einen Export wie ajv', () => {
    const emptyRecords = Object.fromEntries(tableNames.map((table) => [table, []]))
    const base = {
      formatVersion: 1,
      exportedAt: '2026-12-10T08:00:00.000Z',
      appVersion: '0.1.0',
      records: { ...emptyRecords, dogs: [validDog] },
    }
    const candidates: unknown[] = [
      base,
      { ...base, formatVersion: 2 },
      { ...base, records: { ...base.records, dogs: [{ ...validDog, name: '' }] } },
      { ...base, records: { dogs: [] } },
      { ...base, records: { ...base.records, cats: [] } },
      [],
      null,
    ]
    for (const candidate of candidates) {
      const expected = ajv.validate(exportSchema.$id, candidate)
      expect(validate(exportSchema, candidate, resolveSchema).length === 0).toBe(expected)
    }
  })
})
