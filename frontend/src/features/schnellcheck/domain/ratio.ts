export interface Encounters {
  managed: number
  avoided: number
  escalated: number
}

export type EncounterKind = keyof Encounters

export function goodOf(encounters: Encounters): number {
  return encounters.managed + encounters.avoided
}

export function totalOf(encounters: Encounters): number {
  return goodOf(encounters) + encounters.escalated
}

export function ratioText(encounters: Encounters): string {
  const total = totalOf(encounters)
  return total === 0
    ? 'Noch keine Begegnung gezählt'
    : `${String(goodOf(encounters))} von ${String(total)} gut gelöst`
}

export function cheerText(encounters: Encounters): string {
  const good = goodOf(encounters)
  if (totalOf(encounters) === 0) {
    return 'Auch ein ruhiger Spaziergang ist ein Erfolg.'
  }
  if (encounters.escalated === 0) {
    return 'Kein einziger Ausraster. Das wird gefeiert.'
  }
  if (good === 0) {
    return 'Heute war viel los. Morgen ist ein neuer Spaziergang.'
  }
  if (encounters.escalated === 1) {
    return good === 1
      ? 'Der eine Ausraster gehört dazu. Der gute Moment zählt genauso.'
      : `Der eine Ausraster gehört dazu. Die anderen ${String(good)} zählen genauso.`
  }
  return good === 1
    ? 'Schwerer Tag. Trotzdem ein guter Moment, der bleibt.'
    : `Schwerer Tag. Trotzdem ${String(good)} gute Momente, die bleiben.`
}

export function undoLast(
  encounters: Encounters,
  log: readonly EncounterKind[],
): { encounters: Encounters; log: EncounterKind[] } {
  const last = log.at(-1)
  if (last === undefined) {
    return { encounters, log: [] }
  }
  return {
    encounters: { ...encounters, [last]: Math.max(0, encounters[last] - 1) },
    log: log.slice(0, -1),
  }
}

export const encounterLabels: Record<EncounterKind, string> = {
  managed: 'Geschafft',
  avoided: 'Ausgewichen',
  escalated: 'Eskaliert',
}

export function undoMessage(kind: EncounterKind, count: number): string {
  return `${encounterLabels[kind]} wieder auf ${String(count)}`
}
