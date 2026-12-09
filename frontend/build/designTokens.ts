import { readFileSync } from 'node:fs'

interface ColorToken {
  name: string
  value: string
}

interface DesignTokens {
  color: { tokens: ColorToken[] }
}

function isDesignTokens(value: unknown): value is DesignTokens {
  if (typeof value !== 'object' || value === null || !('color' in value)) {
    return false
  }
  const color = value.color
  if (typeof color !== 'object' || color === null || !('tokens' in color)) {
    return false
  }
  return Array.isArray(color.tokens)
}

export function readColorToken(tokensFile: string, name: string): string {
  const parsed: unknown = JSON.parse(readFileSync(tokensFile, 'utf8'))
  if (!isDesignTokens(parsed)) {
    throw new Error('tokens.json hat keine Farben')
  }
  const token = parsed.color.tokens.find((candidate) => candidate.name === name)
  if (token === undefined) {
    throw new Error(`Farbe ${name} fehlt in tokens.json`)
  }
  return token.value
}
