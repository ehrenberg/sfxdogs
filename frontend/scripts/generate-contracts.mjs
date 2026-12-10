import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { contractFiles } from '../src/data/schema/entities.ts'

const schemaDir = fileURLToPath(new URL('../../contracts/schema/', import.meta.url))

mkdirSync(schemaDir, { recursive: true })
for (const stale of readdirSync(schemaDir)) {
  rmSync(`${schemaDir}${stale}`)
}
for (const { fileName, schema } of contractFiles) {
  writeFileSync(`${schemaDir}${fileName}`, `${JSON.stringify(schema, null, 2)}\n`)
}
console.log(`${String(contractFiles.length)} Schemas nach contracts/schema geschrieben`)
