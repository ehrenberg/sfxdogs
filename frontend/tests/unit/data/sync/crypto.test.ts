import { describe, expect, it } from 'vitest'
import {
  createKeyBundle,
  decryptPayload,
  encryptPayload,
  openKeyBundle,
  UnreadablePayloadError,
  WrongRecoveryCodeError,
} from '@/data/sync/crypto'
import { fromBase64, toBase64 } from '@/data/sync/encoding'
import {
  encodeRecoveryCode,
  formatRecoveryCode,
  generateRecoveryCode,
  isRecoveryCode,
  normalizeRecoveryCode,
} from '@/data/sync/recoveryCode'

describe('Wiederherstellungscode', () => {
  it('hat 160 Bit in acht Gruppen ohne verwechselbare Zeichen', () => {
    const code = generateRecoveryCode()
    expect(code).toMatch(/^([0-9A-HJKMNP-TV-Z]{4} ){7}[0-9A-HJKMNP-TV-Z]{4}$/)
    expect(generateRecoveryCode()).not.toBe(code)
    expect(isRecoveryCode(code)).toBe(true)
  })

  it('kodiert Bytes in Base32', () => {
    expect(encodeRecoveryCode(new Uint8Array([0, 0, 0, 0, 0]))).toBe('00000000')
    expect(encodeRecoveryCode(new Uint8Array([255, 255, 255, 255, 255]))).toBe('ZZZZZZZZ')
    expect(formatRecoveryCode('ABCDEFGH')).toBe('ABCD EFGH')
  })

  it('verzeiht Kleinschreibung, Trennzeichen und verwechselte Zeichen', () => {
    expect(normalizeRecoveryCode(' ab1d-o0il ')).toBe('AB1D0011')
    expect(isRecoveryCode('zu kurz')).toBe(false)
  })
})

describe('Base64', () => {
  it('geht hin und zurück', () => {
    const bytes = new Uint8Array([0, 1, 2, 250, 255])
    expect([...fromBase64(toBase64(bytes))]).toEqual([...bytes])
  })
})

describe('Schlüssel', () => {
  it('lässt sich nur mit dem richtigen Code wieder öffnen', async () => {
    const code = generateRecoveryCode()
    const { key, keyBundle } = await createKeyBundle(code)
    const payload = await encryptPayload(key, { name: 'Bruno' }, 'dogs:1')

    expect(key.extractable).toBe(false)
    expect(keyBundle).not.toContain(normalizeRecoveryCode(code))
    const reopened = await openKeyBundle(keyBundle, code.toLowerCase().replaceAll(' ', '-'))
    expect(await decryptPayload(reopened, payload, 'dogs:1')).toEqual({ name: 'Bruno' })

    await expect(openKeyBundle(keyBundle, generateRecoveryCode())).rejects.toBeInstanceOf(
      WrongRecoveryCodeError,
    )
    await expect(openKeyBundle('kein json', code)).rejects.toBeInstanceOf(WrongRecoveryCodeError)
    await expect(openKeyBundle('{"v":2}', code)).rejects.toBeInstanceOf(WrongRecoveryCodeError)
    await expect(openKeyBundle('null', code)).rejects.toBeInstanceOf(WrongRecoveryCodeError)
  })
})

describe('Nutzlast', () => {
  it('ist verschlüsselt, jedes Mal anders und an Tabelle und ID gebunden', async () => {
    const { key } = await createKeyBundle(generateRecoveryCode())
    const other = await createKeyBundle(generateRecoveryCode())
    const first = await encryptPayload(key, { note: 'Tierarzt' }, 'notes:1')
    const second = await encryptPayload(key, { note: 'Tierarzt' }, 'notes:1')

    expect(first).not.toContain('Tierarzt')
    expect(first).not.toBe(second)
    expect(await decryptPayload(key, first, 'notes:1')).toEqual({ note: 'Tierarzt' })
    for (const [candidateKey, payload, bound] of [
      [key, first, 'notes:2'],
      [other.key, first, 'notes:1'],
      [key, 'unsinn', 'notes:1'],
      [key, `2.${first.slice(2)}`, 'notes:1'],
      [key, `${first.slice(0, -6)}AAAAAA`, 'notes:1'],
    ] as const) {
      const attempt = decryptPayload(candidateKey, payload, bound)
      await expect(attempt).rejects.toBeInstanceOf(UnreadablePayloadError)
    }
  })
})
