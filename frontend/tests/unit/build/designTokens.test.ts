import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readColorToken } from '../../../build/designTokens'
import { designDir } from '../designDir'

const tokensFile = join(designDir, 'tokens.json')

function temporaryFile(content: string): string {
  const file = join(mkdtempSync(join(tmpdir(), 'sfx-tokens-')), 'tokens.json')
  writeFileSync(file, content)
  return file
}

describe('readColorToken', () => {
  it('liest eine Farbe aus dem Designsystem', () => {
    expect(readColorToken(tokensFile, 'sun')).toMatch(/^#[0-9a-f]{6}$/)
  })

  it('meldet eine fehlende Farbe', () => {
    expect(() => readColorToken(tokensFile, 'gibt-es-nicht')).toThrow(
      'Farbe gibt-es-nicht fehlt in tokens.json',
    )
  })

  it.each(['{}', '{"color":null}', '{"color":{}}', '{"color":{"tokens":"nein"}}', 'null'])(
    'meldet eine Datei ohne Farben: %s',
    (content) => {
      expect(() => readColorToken(temporaryFile(content), 'sun')).toThrow(
        'tokens.json hat keine Farben',
      )
    },
  )
})
