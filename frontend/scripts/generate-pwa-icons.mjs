import { mkdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const design = new URL('../../design/', import.meta.url)
const target = new URL('../public/', import.meta.url)
const source = fileURLToPath(new URL('logos/app-icon.svg', design))
const tokens = JSON.parse(await readFile(new URL('tokens.json', design), 'utf8'))
const sun = tokens.color.tokens.find((token) => token.name === 'sun').value
const density = 1200
const safeZone = 0.8

function file(name) {
  return fileURLToPath(new URL(name, target))
}

async function transparent(name, size) {
  await sharp(source, { density }).resize(size, size).png().toFile(file(name))
}

async function filled(name, size, share) {
  const inner = Math.round(size * share)
  const before = Math.floor((size - inner) / 2)
  const after = size - inner - before
  await sharp(source, { density })
    .resize(inner, inner)
    .extend({ top: before, bottom: after, left: before, right: after, background: sun })
    .flatten({ background: sun })
    .png()
    .toFile(file(name))
}

await mkdir(target, { recursive: true })
await transparent('pwa-192.png', 192)
await transparent('pwa-512.png', 512)
await transparent('favicon.png', 64)
await filled('pwa-maskable-192.png', 192, safeZone)
await filled('pwa-maskable-512.png', 512, safeZone)
await filled('apple-touch-icon.png', 180, 1)
