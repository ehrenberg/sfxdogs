export const iconNames = [
  'auge',
  'blitz',
  'chevron-rechts',
  'chevron-unten',
  'draussen',
  'dunkel',
  'einstellungen',
  'erste-male',
  'export',
  'feedback',
  'fortschritt',
  'frage',
  'funke',
  'geraete',
  'gesundheit',
  'gewicht',
  'haken',
  'herz',
  'heute',
  'hund',
  'import',
  'info',
  'kalender',
  'kreuz',
  'leine',
  'link',
  'mail',
  'medikament',
  'mehr',
  'methode',
  'minus',
  'notiz',
  'offline',
  'ort',
  'papierkorb',
  'passkey',
  'pfeil-links',
  'pfeil-rechts',
  'pfote',
  'plus',
  'regen',
  'rueckgaengig',
  'schloss',
  'snacks',
  'spielzeug',
  'suche',
  'sync',
  'teilen',
  'thema',
  'trainer',
  'umweg',
  'unterwegs',
  'video',
  'wind',
  'wolke-haken',
  'wolke',
  'zuhause',
] as const

export type IconName = (typeof iconNames)[number]

const fileName = /([^/]+)\.svg$/

export function indexIconBodies(modules: Record<string, string>): ReadonlyMap<string, string> {
  const bodies = new Map<string, string>()
  for (const [path, body] of Object.entries(modules)) {
    const name = fileName.exec(path)?.[1]
    if (name !== undefined) {
      bodies.set(name, body)
    }
  }
  return bodies
}

const iconBodies = indexIconBodies(
  import.meta.glob<string>('@design/icons/*.svg', {
    query: '?sfx-icon',
    import: 'default',
    eager: true,
  }),
)

export function availableIconNames(): string[] {
  return [...iconBodies.keys()].sort()
}

export function iconBody(name: IconName): string {
  const body = iconBodies.get(name)
  if (body === undefined) {
    throw new Error(`Icon ${name} fehlt in design/icons`)
  }
  return body
}
