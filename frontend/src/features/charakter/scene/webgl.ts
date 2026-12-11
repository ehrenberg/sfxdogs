import { PCFShadowMap, WebGLRenderer } from 'three'
import type { StageRenderer } from './stage'

export function createWebglRenderer(canvas: HTMLCanvasElement): StageRenderer | null {
  try {
    const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' })
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = PCFShadowMap
    return renderer
  } catch {
    return null
  }
}

export const rendererFactory: {
  create: (canvas: HTMLCanvasElement) => StageRenderer | null
} = {
  create: createWebglRenderer,
}
