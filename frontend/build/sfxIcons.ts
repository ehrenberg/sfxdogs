import { readFile } from 'node:fs/promises'
import type { Plugin } from 'vite'

const iconQuery = '?sfx-icon'
const drawnColor = /#1f242c/gi
const metadata = /<metadata[\s\S]*?<\/metadata>/g
const outerSvg = /^\s*<svg\b([^>]*)>([\s\S]*)<\/svg>\s*$/
const expectedViewBox = 'viewBox="0 0 24 24"'

export function extractIconBody(svg: string): string {
  const match = outerSvg.exec(svg.replace(metadata, ''))
  const attributes = match?.[1]
  const body = match?.[2]
  if (attributes === undefined || body === undefined) {
    throw new Error('Icon ist kein SVG')
  }
  if (!attributes.includes(expectedViewBox)) {
    throw new Error('Icon liegt nicht im 24er Raster')
  }
  return body.replace(drawnColor, 'currentColor').trim()
}

export async function loadIconModule(id: string): Promise<string | null> {
  if (!id.endsWith(iconQuery)) {
    return null
  }
  const svg = await readFile(id.slice(0, -iconQuery.length), 'utf8')
  return `export default ${JSON.stringify(extractIconBody(svg))}`
}

export function sfxIcons(): Plugin {
  return {
    name: 'sfx-icons',
    enforce: 'pre',
    load: loadIconModule,
  }
}
