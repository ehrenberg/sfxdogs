export type RandomSource = (bytes: Uint8Array<ArrayBuffer>) => void

export interface UuidV7Options {
  readonly now?: () => number
  readonly randomBytes?: RandomSource
}

export type IdGenerator = () => string

const randomBitCount = 74n
const randomLimit = 1n << randomBitCount
const lowerBitCount = 62n
const lowerMask = (1n << lowerBitCount) - 1n
const variantBits = 0b10n << lowerBitCount

const cryptoRandomBytes: RandomSource = (bytes) => {
  crypto.getRandomValues(bytes)
}

function drawRandom(randomBytes: RandomSource): bigint {
  const bytes = new Uint8Array(10)
  randomBytes(bytes)
  const value = bytes.reduce((sum, byte) => (sum << 8n) | BigInt(byte), 0n)
  return value % randomLimit
}

function formatUuid(time: number, random: bigint): string {
  const timeHex = time.toString(16).padStart(12, '0')
  const upperHex = (random >> lowerBitCount).toString(16).padStart(3, '0')
  const lowerHex = (variantBits | (random & lowerMask)).toString(16).padStart(16, '0')
  return [
    timeHex.slice(0, 8),
    timeHex.slice(8),
    `7${upperHex}`,
    lowerHex.slice(0, 4),
    lowerHex.slice(4),
  ].join('-')
}

export function createUuidV7Generator(options: UuidV7Options = {}): IdGenerator {
  const now = options.now ?? Date.now
  const randomBytes = options.randomBytes ?? cryptoRandomBytes
  let lastTime = -1
  let random = 0n

  return () => {
    const current = Math.floor(now())
    if (current > lastTime) {
      lastTime = current
      random = drawRandom(randomBytes)
    } else if (random + 1n < randomLimit) {
      random += 1n
    } else {
      lastTime += 1
      random = drawRandom(randomBytes)
    }
    return formatUuid(lastTime, random)
  }
}

export function timeOfUuidV7(id: string): number {
  return Number.parseInt(id.slice(0, 8) + id.slice(9, 13), 16)
}
