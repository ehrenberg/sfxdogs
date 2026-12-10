import { fromBase64, randomBytes, toBase64, utf8 } from './encoding'
import { normalizeRecoveryCode } from './recoveryCode'

const bundleVersion = 1
const payloadVersion = '1'
const iterations = 210_000
const saltBytes = 16
const ivBytes = 12
const keyBytes = 32
const cipher = 'AES-GCM'

export class WrongRecoveryCodeError extends Error {
  constructor() {
    super('Der Wiederherstellungscode passt nicht zu diesem Konto.')
    this.name = 'WrongRecoveryCodeError'
  }
}

export class UnreadablePayloadError extends Error {
  constructor() {
    super('Ein Datensatz vom Server lässt sich nicht entschlüsseln.')
    this.name = 'UnreadablePayloadError'
  }
}

interface KeyBundle {
  v: number
  iterations: number
  salt: string
  iv: string
  wrappedKey: string
}

function isKeyBundle(value: unknown): value is KeyBundle {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const candidate = value as Record<string, unknown>
  return (
    candidate.v === bundleVersion &&
    typeof candidate.iterations === 'number' &&
    typeof candidate.salt === 'string' &&
    typeof candidate.iv === 'string' &&
    typeof candidate.wrappedKey === 'string'
  )
}

function parseKeyBundle(text: string): KeyBundle {
  try {
    const parsed: unknown = JSON.parse(text)
    if (isKeyBundle(parsed)) {
      return parsed
    }
  } catch {
    throw new WrongRecoveryCodeError()
  }
  throw new WrongRecoveryCodeError()
}

async function wrappingKey(
  recoveryCode: string,
  salt: Uint8Array<ArrayBuffer>,
  rounds: number,
): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey(
    'raw',
    utf8(normalizeRecoveryCode(recoveryCode)),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds },
    material,
    { name: cipher, length: keyBytes * 8 },
    false,
    ['encrypt', 'decrypt'],
  )
}

function importDataKey(raw: BufferSource): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', raw, cipher, false, ['encrypt', 'decrypt'])
}

export interface NewKey {
  key: CryptoKey
  keyBundle: string
}

export async function createKeyBundle(recoveryCode: string): Promise<NewKey> {
  const raw = randomBytes(keyBytes)
  const salt = randomBytes(saltBytes)
  const iv = randomBytes(ivBytes)
  const wrapped = await crypto.subtle.encrypt(
    { name: cipher, iv },
    await wrappingKey(recoveryCode, salt, iterations),
    raw,
  )
  const key = await importDataKey(raw)
  raw.fill(0)
  const bundle: KeyBundle = {
    v: bundleVersion,
    iterations,
    salt: toBase64(salt),
    iv: toBase64(iv),
    wrappedKey: toBase64(new Uint8Array(wrapped)),
  }
  return { key, keyBundle: JSON.stringify(bundle) }
}

export async function openKeyBundle(keyBundle: string, recoveryCode: string): Promise<CryptoKey> {
  const bundle = parseKeyBundle(keyBundle)
  try {
    const raw = await crypto.subtle.decrypt(
      { name: cipher, iv: fromBase64(bundle.iv) },
      await wrappingKey(recoveryCode, fromBase64(bundle.salt), bundle.iterations),
      fromBase64(bundle.wrappedKey),
    )
    return await importDataKey(raw)
  } catch {
    throw new WrongRecoveryCodeError()
  }
}

export async function encryptPayload(
  key: CryptoKey,
  value: unknown,
  bound: string,
): Promise<string> {
  const iv = randomBytes(ivBytes)
  const encrypted = await crypto.subtle.encrypt(
    { name: cipher, iv, additionalData: utf8(bound) },
    key,
    utf8(JSON.stringify(value)),
  )
  return [payloadVersion, toBase64(iv), toBase64(new Uint8Array(encrypted))].join('.')
}

export async function decryptPayload(
  key: CryptoKey,
  payload: string,
  bound: string,
): Promise<unknown> {
  const [version, iv, encrypted] = payload.split('.')
  if (version !== payloadVersion || iv === undefined || encrypted === undefined) {
    throw new UnreadablePayloadError()
  }
  try {
    const decrypted = await crypto.subtle.decrypt(
      { name: cipher, iv: fromBase64(iv), additionalData: utf8(bound) },
      key,
      fromBase64(encrypted),
    )
    const parsed: unknown = JSON.parse(new TextDecoder().decode(decrypted))
    return parsed
  } catch {
    throw new UnreadablePayloadError()
  }
}
