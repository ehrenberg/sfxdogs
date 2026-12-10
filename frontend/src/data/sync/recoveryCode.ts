import { randomBytes } from './encoding'

const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const codeBytes = 20
const codeLength = 32
const groupSize = 4
const lookAlikes: Readonly<Record<string, string>> = { O: '0', I: '1', L: '1' }

export function encodeRecoveryCode(bytes: Uint8Array): string {
  let bits = 0
  let buffer = 0
  let text = ''
  for (const byte of bytes) {
    buffer = (buffer << 8) | byte
    bits += 8
    while (bits >= 5) {
      bits -= 5
      text += alphabet.charAt((buffer >> bits) & 31)
    }
    buffer &= (1 << bits) - 1
  }
  return text
}

export function formatRecoveryCode(code: string): string {
  const groups: string[] = []
  for (let start = 0; start < code.length; start += groupSize) {
    groups.push(code.slice(start, start + groupSize))
  }
  return groups.join(' ')
}

export function normalizeRecoveryCode(input: string): string {
  return Array.from(input.toUpperCase())
    .map((character) => lookAlikes[character] ?? character)
    .filter((character) => alphabet.includes(character))
    .join('')
}

export function isRecoveryCode(input: string): boolean {
  return normalizeRecoveryCode(input).length === codeLength
}

export function generateRecoveryCode(): string {
  return formatRecoveryCode(encodeRecoveryCode(randomBytes(codeBytes)))
}
