import { addDays, formatDay, localDayOf } from '@/app/dates'
import { toLocalDate } from '@/data'
import type { FirstTime, Walk } from '@/data'
import { goodOf, startOfWeek, sumEncounters, totalOf } from '@/features/fortschritt/domain/progress'
import { genitive } from '@/features/heute/domain/momentText'
import { walkDays } from '@/features/heute/domain/walkPath'
import type { PathDay } from '@/features/heute/domain/walkPath'

export const cardWidth = 1080
export const cardHeight = 1350

export interface WeekCardOptions {
  numbers: boolean
  firstTime: boolean
  path: boolean
  dogName: boolean
}

export const defaultOptions: WeekCardOptions = {
  numbers: true,
  firstTime: true,
  path: true,
  dogName: true,
}

export interface WeekCardInput {
  dogName: string
  momentTimes: readonly string[]
  walks: readonly Pick<Walk, 'walkedAt' | 'managed' | 'avoided' | 'escalated'>[]
  firstTimes: readonly Pick<FirstTime, 'title' | 'happenedOn'>[]
  today: Date
}

export interface WeekCardContent {
  range: string
  title: string
  momentCount: number | null
  encounters: string | null
  firstTime: string | null
  path: PathDay[] | null
}

export interface Palette {
  sun: string
  sunDeep: string
  sunLine: string
  card: string
  leash: string
  muted: string
  spark: string
  sparkStrong: string
  dusk: string
  noteRose: string
  fontDisplay: string
  fontText: string
}

export type DrawOp =
  | {
      kind: 'rect'
      x: number
      y: number
      width: number
      height: number
      radius: number
      color: string
    }
  | {
      kind: 'text'
      x: number
      y: number
      text: string
      font: string
      color: string
      align: 'left' | 'right'
    }
  | { kind: 'path'; points: readonly (readonly [number, number])[]; color: string; width: number }
  | { kind: 'dot'; x: number; y: number; radius: number; fill: string; stroke: string | null }

export type Measure = (text: string, font: string) => number

const paletteTokens: Readonly<Record<keyof Palette, string>> = {
  sun: '--sun',
  sunDeep: '--sun-deep',
  sunLine: '--sun-line',
  card: '--card',
  leash: '--leash',
  muted: '--muted',
  spark: '--spark',
  sparkStrong: '--spark-strong',
  dusk: '--dusk',
  noteRose: '--note-rose',
  fontDisplay: '--font-display',
  fontText: '--font-text',
}

export function readPalette(style: Pick<CSSStyleDeclaration, 'getPropertyValue'>): Palette {
  const read = (key: keyof Palette): string => style.getPropertyValue(paletteTokens[key]).trim()
  return {
    sun: read('sun'),
    sunDeep: read('sunDeep'),
    sunLine: read('sunLine'),
    card: read('card'),
    leash: read('leash'),
    muted: read('muted'),
    spark: read('spark'),
    sparkStrong: read('sparkStrong'),
    dusk: read('dusk'),
    noteRose: read('noteRose'),
    fontDisplay: read('fontDisplay'),
    fontText: read('fontText'),
  }
}

export function weekRangeText(today: Date): string {
  const start = startOfWeek(today)
  const end = addDays(start, 6)
  const endText = formatDay(toLocalDate(end), today)
  return start.getMonth() === end.getMonth()
    ? `${String(start.getDate())}. bis ${endText}`
    : `${formatDay(toLocalDate(start), today)} bis ${endText}`
}

export function buildWeekCard(input: WeekCardInput, options: WeekCardOptions): WeekCardContent {
  const from = toLocalDate(startOfWeek(input.today))
  const to = toLocalDate(addDays(startOfWeek(input.today), 6))
  const inWeek = (day: string): boolean => day >= from && day <= to
  const encounters = sumEncounters(input.walks.filter((walk) => inWeek(localDayOf(walk.walkedAt))))
  const firstTime = input.firstTimes.find((candidate) => inWeek(candidate.happenedOn))
  return {
    range: weekRangeText(input.today),
    title:
      options.dogName && input.dogName !== '' ? `${genitive(input.dogName)} Woche` : 'Unsere Woche',
    momentCount: options.numbers
      ? input.momentTimes.filter((time) => inWeek(localDayOf(time))).length
      : null,
    encounters:
      options.numbers && totalOf(encounters) > 0
        ? `${String(goodOf(encounters))} von ${String(totalOf(encounters))}`
        : null,
    firstTime: options.firstTime && firstTime ? firstTime.title : null,
    path: options.path ? walkDays(input.momentTimes, input.today) : null,
  }
}

export function momentLabel(count: number): string {
  return count === 1 ? 'guter Moment' : 'gute Momente'
}

export function cardSummary(content: WeekCardContent): string {
  return [
    `${content.title}, ${content.range}.`,
    content.momentCount === null
      ? ''
      : `${String(content.momentCount)} ${momentLabel(content.momentCount)}.`,
    content.encounters === null ? '' : `${content.encounters} Begegnungen gut gelöst.`,
    content.firstTime === null ? '' : `Neues erstes Mal: ${content.firstTime}`,
  ]
    .filter((part) => part !== '')
    .join(' ')
}

export function fileName(today: Date): string {
  return `unsere-woche-${toLocalDate(startOfWeek(today))}.png`
}

export function wrapText(
  text: string,
  font: string,
  maxWidth: number,
  maxLines: number,
  measure: Measure,
): string[] {
  const lines: string[] = []
  let current = ''
  for (const word of text.split(/\s+/).filter((part) => part !== '')) {
    const candidate = current === '' ? word : `${current} ${word}`
    if (current !== '' && measure(candidate, font) > maxWidth) {
      lines.push(current)
      current = word
    } else {
      current = candidate
    }
  }
  if (current !== '') {
    lines.push(current)
  }
  if (lines.length <= maxLines) {
    return lines
  }
  const kept = lines.slice(0, maxLines)
  return [...kept.slice(0, -1), `${kept.at(-1) ?? ''} …`]
}

const padding = 72
const inner = cardWidth - 2 * padding
const tileGap = 24
const tileHeight = 240
const noteLineHeight = 54
const notePadding = 36

export function layoutCard(content: WeekCardContent, palette: Palette, measure: Measure): DrawOp[] {
  const display = (size: number): string => `800 ${String(size)}px ${palette.fontDisplay}`
  const body = (size: number): string => `800 ${String(size)}px ${palette.fontText}`
  const ops: DrawOp[] = [
    {
      kind: 'rect',
      x: 0,
      y: 0,
      width: cardWidth,
      height: cardHeight,
      radius: 0,
      color: palette.sun,
    },
    {
      kind: 'text',
      x: padding,
      y: 128,
      text: 'SFX',
      font: display(48),
      color: palette.leash,
      align: 'left',
    },
    {
      kind: 'text',
      x: padding + measure('SFX ', display(48)),
      y: 128,
      text: 'Dogs',
      font: display(48),
      color: palette.sparkStrong,
      align: 'left',
    },
    {
      kind: 'text',
      x: cardWidth - padding,
      y: 128,
      text: content.range,
      font: body(34),
      color: palette.muted,
      align: 'right',
    },
  ]
  const titleFont = [112, 92, 72].map(display).find((font) => measure(content.title, font) <= inner)
  ops.push({
    kind: 'text',
    x: padding,
    y: 290,
    text: content.title,
    font: titleFont ?? display(56),
    color: palette.leash,
    align: 'left',
  })
  let top = 350

  const tiles = [
    ...(content.momentCount === null
      ? []
      : [
          {
            value: String(content.momentCount),
            label: momentLabel(content.momentCount),
            color: palette.spark,
          },
        ]),
    ...(content.encounters === null
      ? []
      : [{ value: content.encounters, label: 'Begegnungen gut gelöst', color: palette.dusk }]),
  ]
  const tileWidth = (inner - tileGap) / 2
  tiles.forEach((tile, index) => {
    const x = padding + index * (tileWidth + tileGap)
    ops.push(
      {
        kind: 'rect',
        x,
        y: top,
        width: tileWidth,
        height: tileHeight,
        radius: 36,
        color: palette.card,
      },
      {
        kind: 'text',
        x: x + 32,
        y: top + 132,
        text: tile.value,
        font: display(112),
        color: tile.color,
        align: 'left',
      },
      {
        kind: 'text',
        x: x + 32,
        y: top + 196,
        text: tile.label,
        font: body(32),
        color: palette.leash,
        align: 'left',
      },
    )
  })
  if (tiles.length > 0) {
    top += tileHeight + 48
  }

  if (content.firstTime !== null) {
    const lines = wrapText(
      `Neues erstes Mal: ${content.firstTime}`,
      body(38),
      inner - 2 * notePadding,
      4,
      measure,
    )
    const height = lines.length * noteLineHeight + 2 * notePadding
    ops.push({
      kind: 'rect',
      x: padding,
      y: top,
      width: inner,
      height,
      radius: 8,
      color: palette.noteRose,
    })
    lines.forEach((line, index) => {
      ops.push({
        kind: 'text',
        x: padding + notePadding,
        y: top + notePadding + 40 + index * noteLineHeight,
        text: line,
        font: body(38),
        color: palette.leash,
        align: 'left',
      })
    })
  }

  if (content.path !== null) {
    const step = (inner - 56) / Math.max(content.path.length - 1, 1)
    const points = content.path.map(
      (_, index) => [padding + 28 + index * step, 1170 + Math.sin(index * 0.9) * 56] as const,
    )
    ops.push({ kind: 'path', points, color: palette.sunDeep, width: 48 })
    content.path.forEach((day, index) => {
      const [x, y] = points[index] ?? [0, 0]
      ops.push(
        day.count === 0
          ? { kind: 'dot', x, y, radius: 12, fill: palette.card, stroke: palette.sunLine }
          : {
              kind: 'dot',
              x,
              y,
              radius: 16 + Math.min(day.count, 3) * 5,
              fill: palette.spark,
              stroke: null,
            },
      )
    })
  }
  return ops
}
