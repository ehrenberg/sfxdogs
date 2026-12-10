import { describe, expect, it } from 'vitest'
import { entitySchemas, resolveSchema, tableNames } from '@/data/schema/entities'
import {
  exportFileIssues,
  isExportFile,
  isRecordOf,
  recordIssues,
  toLocal,
} from '@/data/schema/records'
import { isSensitiveTagGroup, sensitiveFields } from '@/data/schema/sensitive'

describe('entitySchemas', () => {
  it('nennt jede Tabelle genau einmal', () => {
    expect([...tableNames].sort()).toEqual(Object.keys(entitySchemas).sort())
  })

  it('gibt jeder Entität alle Sync Felder als Pflicht', () => {
    for (const table of tableNames) {
      expect(entitySchemas[table].required).toEqual(
        expect.arrayContaining(['id', 'createdAt', 'updatedAt', 'deletedAt', 'deviceId', 'rev']),
      )
      expect(entitySchemas[table].required).not.toContain('dirty')
    }
  })

  it('findet Schemas über ihre Adresse', () => {
    expect(resolveSchema(entitySchemas.walks.$id)).toBe(entitySchemas.walks)
    expect(resolveSchema('https://example.org/unbekannt')).toBeUndefined()
  })
})

describe('Prüfung von Datensätzen', () => {
  const tag = {
    id: '01938f6e-0000-7000-8000-000000000001',
    createdAt: '2026-12-10T08:00:00.000Z',
    updatedAt: '2026-12-10T08:00:00.000Z',
    deletedAt: null,
    deviceId: '01938f6e-0000-7000-8000-0000000000aa',
    rev: null,
    name: 'windig',
    group: 'environment',
    builtIn: true,
  }

  it('erkennt gültige und ungültige Datensätze', () => {
    expect(isRecordOf('tags', tag)).toBe(true)
    expect(isRecordOf('tags', { ...tag, group: 'wetter' })).toBe(false)
    expect(recordIssues('tags', { ...tag, group: 'wetter' })[0]?.path).toBe('/group')
  })

  it('erkennt gültige und ungültige Exporte', () => {
    expect(isExportFile({})).toBe(false)
    expect(exportFileIssues({}).length).toBeGreaterThan(0)
  })

  it('macht aus der Zahl für dirty einen Wahrheitswert', () => {
    expect(toLocal({ ...tag, dirty: 1 as const }).dirty).toBe(true)
    expect(toLocal({ ...tag, dirty: 0 as const }).dirty).toBe(false)
  })
})

describe('sensible Felder', () => {
  it('markiert Notizen immer und Tags je nach Gruppe', () => {
    expect(sensitiveFields.notes.text).toBe('always')
    expect(sensitiveFields.firstTimes.note).toBe('always')
    expect(sensitiveFields.tags.name).toBe('whenTagGroupIsSensitive')
  })

  it('behandelt die Gruppen Ich und Hund als sensibel', () => {
    expect(isSensitiveTagGroup('self')).toBe(true)
    expect(isSensitiveTagGroup('dog')).toBe(true)
    expect(isSensitiveTagGroup('environment')).toBe(false)
  })
})
