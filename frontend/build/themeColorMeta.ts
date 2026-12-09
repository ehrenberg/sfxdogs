import type { HtmlTagDescriptor, Plugin } from 'vite'

export function themeColorTag(color: string): HtmlTagDescriptor {
  return {
    tag: 'meta',
    attrs: { name: 'theme-color', content: color },
    injectTo: 'head',
  }
}

export function themeColorMeta(color: string): Plugin {
  return {
    name: 'sfx-theme-color',
    transformIndexHtml: () => [themeColorTag(color)],
  }
}
