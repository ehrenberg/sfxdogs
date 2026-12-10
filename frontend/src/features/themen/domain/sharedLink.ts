const linkPattern = /https?:\/\/\S+/i
const wholeLinkPattern = /^https?:\/\/\S+$/i
const maxLinkLength = 2000
const maxTitleLength = 200

export interface SharedLink {
  url: string
  title: string
}

const knownSources: readonly { hosts: readonly string[]; source: string }[] = [
  { hosts: ['youtube.com', 'youtu.be'], source: 'Video, YouTube' },
  { hosts: ['instagram.com'], source: 'Instagram' },
  { hosts: ['tiktok.com'], source: 'TikTok' },
  { hosts: ['facebook.com', 'fb.watch'], source: 'Facebook' },
]

export function isLink(value: string): boolean {
  return wholeLinkPattern.test(value) && value.length <= maxLinkLength
}

function firstLink(value: string): string {
  return linkPattern.exec(value)?.[0] ?? ''
}

export function extractSharedLink(shared: {
  title?: string
  text?: string
  url?: string
}): SharedLink {
  const text = shared.text ?? ''
  const url = firstLink(shared.url ?? '') || firstLink(text)
  const rest = text.replace(url, '').trim()
  const title = (shared.title ?? '').trim() || rest
  return { url: url.slice(0, maxLinkLength), title: title.slice(0, maxTitleLength) }
}

function hostOf(url: string): string {
  return (/^https?:\/\/([^/?#]+)/i.exec(url)?.[1] ?? '').replace(/^(www|m)\./i, '').toLowerCase()
}

export function displayLink(url: string, limit = 48): string {
  const short = url
    .replace(/^https?:\/\/(www\.)?/i, '')
    .replace(/[?#].*$/, '')
    .replace(/\/$/, '')
  return short.length > limit ? `${short.slice(0, limit - 1)}…` : short
}

export function sourceOfLink(url: string): string {
  const host = hostOf(url)
  const known = knownSources.find((entry) =>
    entry.hosts.some((candidate) => host === candidate || host.endsWith(`.${candidate}`)),
  )
  return known?.source ?? `Link, ${host}`
}
