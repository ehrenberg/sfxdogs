import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { contractFiles } from '@/data/schema/entities'

const schemaDir = resolve(import.meta.dirname, '../../../../contracts/schema')

describe('contracts/schema', () => {
  it('enthält genau die Dateien aus den Schemas im Code', () => {
    expect(readdirSync(schemaDir).sort()).toEqual(
      contractFiles.map(({ fileName }) => fileName).sort(),
    )
  })

  it.each(contractFiles)('$fileName ist auf dem Stand des Codes', ({ fileName, schema }) => {
    const onDisk = readFileSync(resolve(schemaDir, fileName), 'utf8')
    expect(onDisk).toBe(`${JSON.stringify(schema, null, 2)}\n`)
  })
})
