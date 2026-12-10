import { afterEach, describe, expect, it, vi } from 'vitest'
import { measureWith, paintCard } from '@/features/woche/domain/paintCard'
import type { Painter } from '@/features/woche/domain/paintCard'
import {
  buildWeekCard,
  cardSummary,
  defaultOptions,
  fileName,
  layoutCard,
  momentLabel,
  readPalette,
  weekRangeText,
  wrapText,
} from '@/features/woche/domain/weekCard'
import type { DrawOp, Palette, WeekCardInput } from '@/features/woche/domain/weekCard'
import { click, createHarness, settle } from '../harness'

const today = new Date('2026-12-08T17:40:00.000Z')
const palette: Palette = {
  sun: 'sun',
  sunDeep: 'sunDeep',
  sunLine: 'sunLine',
  card: 'card',
  leash: 'leash',
  muted: 'muted',
  spark: 'spark',
  sparkStrong: 'sparkStrong',
  dusk: 'dusk',
  noteRose: 'noteRose',
  fontDisplay: 'Display',
  fontText: 'Text',
}
const measure = (text: string): number => text.length * 20

const input: WeekCardInput = {
  dogName: 'Bruno',
  momentTimes: [
    '2026-12-08T10:00:00.000Z',
    '2026-12-07T10:00:00.000Z',
    '2026-12-06T10:00:00.000Z',
    '2026-11-30T10:00:00.000Z',
  ],
  walks: [
    { walkedAt: '2026-12-08T09:00:00.000Z', managed: 3, avoided: 1, escalated: 1 },
    { walkedAt: '2026-12-01T09:00:00.000Z', managed: 0, avoided: 0, escalated: 4 },
  ],
  firstTimes: [
    { title: 'Am Nachbarhund vorbei, ohne zu bellen.', happenedOn: '2026-12-07' },
    { title: 'Älter', happenedOn: '2026-11-20' },
  ],
  today,
}

function texts(ops: readonly DrawOp[]): string[] {
  return ops.flatMap((op) => (op.kind === 'text' ? [op.text] : []))
}

interface FakePainter extends Painter {
  calls: string[]
}

function fakePainter(): FakePainter {
  const calls: string[] = []
  return {
    calls,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    lineCap: 'butt',
    lineJoin: 'miter',
    font: '',
    textAlign: 'left',
    beginPath: () => calls.push('beginPath'),
    roundRect: (...values) => calls.push(`roundRect ${values.join(' ')}`),
    moveTo: (x, y) => calls.push(`moveTo ${String(x)} ${String(y)}`),
    lineTo: (x, y) => calls.push(`lineTo ${String(x)} ${String(y)}`),
    arc: (x, y, radius) => calls.push(`arc ${String(x)} ${String(y)} ${String(radius)}`),
    fill: () => calls.push('fill'),
    stroke: () => calls.push('stroke'),
    fillText: (text) => calls.push(`fillText ${text}`),
    measureText: (text) => ({ width: text.length * 10 }),
  }
}

describe('weekCard', () => {
  it('nennt die Woche von Montag bis Sonntag', () => {
    expect(weekRangeText(today)).toBe('7. bis 13. Dezember')
    expect(weekRangeText(new Date('2026-12-02T10:00:00.000Z'))).toBe('30. November bis 6. Dezember')
    expect(fileName(today)).toBe('unsere-woche-2026-12-07.png')
  })

  it('sammelt die Zahlen der laufenden Woche', () => {
    const content = buildWeekCard(input, defaultOptions)
    expect(content).toMatchObject({
      range: '7. bis 13. Dezember',
      title: 'Brunos Woche',
      momentCount: 2,
      encounters: '4 von 5',
      firstTime: 'Am Nachbarhund vorbei, ohne zu bellen.',
    })
    expect(content.path).toHaveLength(14)
    expect(content.path?.at(-1)).toEqual({ date: '2026-12-08', count: 1 })
    expect(cardSummary(content)).toBe(
      'Brunos Woche, 7. bis 13. Dezember. 2 gute Momente. 4 von 5 Begegnungen gut gelöst. Neues erstes Mal: Am Nachbarhund vorbei, ohne zu bellen.',
    )
  })

  it('lässt weg, was abgewählt ist oder fehlt', () => {
    const bare = buildWeekCard(input, {
      numbers: false,
      firstTime: false,
      path: false,
      dogName: false,
    })
    expect(bare).toEqual({
      range: '7. bis 13. Dezember',
      title: 'Unsere Woche',
      momentCount: null,
      encounters: null,
      firstTime: null,
      path: null,
    })
    expect(cardSummary(bare)).toBe('Unsere Woche, 7. bis 13. Dezember.')

    const quiet = buildWeekCard(
      { ...input, dogName: '', walks: [], firstTimes: [] },
      defaultOptions,
    )
    expect(quiet).toMatchObject({ title: 'Unsere Woche', encounters: null, firstTime: null })
    expect(buildWeekCard({ ...input, dogName: 'Max' }, defaultOptions).title).toBe('Max’ Woche')
    expect(momentLabel(1)).toBe('guter Moment')
  })

  it('bricht Text um und kürzt nach der letzten Zeile', () => {
    expect(wrapText('eins zwei drei', 'f', 200, 4, measure)).toEqual(['eins zwei', 'drei'])
    expect(wrapText('eins zwei drei vier', 'f', 100, 2, measure)).toEqual(['eins', 'zwei …'])
    expect(wrapText('  ', 'f', 100, 2, measure)).toEqual([])
    expect(wrapText('Donaudampfschifffahrt', 'f', 100, 2, measure)).toEqual([
      'Donaudampfschifffahrt',
    ])
  })

  it('legt die volle Karte aus', () => {
    const ops = layoutCard(buildWeekCard(input, defaultOptions), palette, measure)
    expect(ops[0]).toMatchObject({ kind: 'rect', width: 1080, height: 1350, color: 'sun' })
    expect(texts(ops)).toEqual([
      'SFX',
      'Dogs',
      '7. bis 13. Dezember',
      'Brunos Woche',
      '2',
      'gute Momente',
      '4 von 5',
      'Begegnungen gut gelöst',
      'Neues erstes Mal: Am Nachbarhund vorbei,',
      'ohne zu bellen.',
    ])
    expect(ops.filter((op) => op.kind === 'rect')).toHaveLength(4)
    expect(ops.filter((op) => op.kind === 'path')).toHaveLength(1)
    const dots = ops.filter((op) => op.kind === 'dot')
    expect(dots).toHaveLength(14)
    expect(dots.at(-1)).toMatchObject({ fill: 'spark', stroke: null, radius: 21 })
    expect(dots[0]).toMatchObject({ fill: 'card', stroke: 'sunLine', radius: 12 })
  })

  it('legt die kleinste Karte aus und verkleinert lange Titel', () => {
    const bare = buildWeekCard(
      { ...input, dogName: 'Donaudampfschifffahrtskapitänin Lotte von der Au' },
      { numbers: false, firstTime: false, path: false, dogName: true },
    )
    const ops = layoutCard(bare, palette, measure)
    expect(ops.filter((op) => op.kind !== 'text')).toHaveLength(1)
    expect(ops.find((op) => op.kind === 'text' && op.text === bare.title)).toMatchObject({
      font: '800 56px Display',
    })
    const single = layoutCard(
      { ...buildWeekCard(input, defaultOptions), encounters: null },
      palette,
      measure,
    )
    expect(single.filter((op) => op.kind === 'rect')).toHaveLength(3)
  })

  it('liest die Farben aus den Tokens', () => {
    const read = readPalette({ getPropertyValue: (name: string) => ` wert${name} ` })
    expect(read.spark).toBe('wert--spark')
    expect(read.noteRose).toBe('wert--note-rose')
    expect(read.fontDisplay).toBe('wert--font-display')
  })
})

describe('paintCard', () => {
  it('zeichnet Flächen, Text, Weg und Punkte', () => {
    const painter = fakePainter()
    paintCard(painter, [
      { kind: 'rect', x: 0, y: 0, width: 10, height: 20, radius: 4, color: 'sun' },
      { kind: 'text', x: 1, y: 2, text: 'Hallo', font: 'f', color: 'leash', align: 'right' },
      {
        kind: 'path',
        points: [
          [0, 0],
          [5, 5],
        ],
        color: 'deep',
        width: 8,
      },
      { kind: 'dot', x: 3, y: 4, radius: 5, fill: 'card', stroke: 'line' },
      { kind: 'dot', x: 6, y: 7, radius: 8, fill: 'spark', stroke: null },
    ])
    expect(painter.calls).toEqual([
      'beginPath',
      'roundRect 0 0 10 20 4',
      'fill',
      'fillText Hallo',
      'beginPath',
      'moveTo 0 0',
      'lineTo 5 5',
      'stroke',
      'beginPath',
      'arc 3 4 5',
      'fill',
      'stroke',
      'beginPath',
      'arc 6 7 8',
      'fill',
    ])
    expect(painter.textAlign).toBe('right')
    expect(painter.lineCap).toBe('round')
    expect(measureWith(painter)('abc', 'f2')).toBe(30)
    expect(painter.font).toBe('f2')
  })
})

describe('WochePage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    Reflect.deleteProperty(document, 'fonts')
    Reflect.deleteProperty(navigator, 'canShare')
    Reflect.deleteProperty(navigator, 'share')
  })

  function prepareCanvas(
    blob: Blob | null = new Blob(['png'], { type: 'image/png' }),
  ): FakePainter {
    const painter = fakePainter()
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: { load: () => Promise.resolve([]) },
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      () => painter as unknown as CanvasRenderingContext2D,
    )
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => {
      callback(blob)
    })
    return painter
  }

  it('zeichnet die Karte und beschreibt sie für Screenreader', async () => {
    const painter = prepareCanvas()
    const { mountApp, layer, dogs } = await createHarness()
    const dogId = dogs[0]?.id ?? ''
    await layer.moments.create({ dogId, text: 'Umgedreht' })
    await layer.walks.create({ dogId, managed: 3, avoided: 1, escalated: 1 })
    await layer.firstTimes.create({ dogId, title: 'Am Nachbarhund vorbei' })
    const app = await mountApp('/fortschritt/woche')

    expect(app.find('h1').text()).toBe('Unsere Woche')
    expect(app.find('canvas').attributes('aria-label')).toBe(
      'Brunos Woche, 7. bis 13. Dezember. 1 guter Moment. 4 von 5 Begegnungen gut gelöst. Neues erstes Mal: Am Nachbarhund vorbei',
    )
    expect(painter.calls).toContain('fillText Brunos Woche')
    expect(painter.calls).toContain('fillText 4 von 5')
    expect(app.text()).not.toContain('Teilen')

    painter.calls.length = 0
    await click('Name des Hundes')
    expect(painter.calls).toContain('fillText Unsere Woche')
    expect(painter.calls).toContain('fillText 4 von 5')
    painter.calls.length = 0
    await click('Zahlen der Woche')
    expect(painter.calls).toContain('fillText Unsere Woche')
    expect(painter.calls).not.toContain('fillText 4 von 5')
    expect(app.find('canvas').attributes('aria-label')).toBe(
      'Unsere Woche, 7. bis 13. Dezember. Neues erstes Mal: Am Nachbarhund vorbei',
    )
  })

  it('ist vom Fortschritt aus erreichbar', async () => {
    prepareCanvas()
    const { mountApp } = await createHarness()
    const app = await mountApp('/fortschritt')
    expect(app.find('a[href="/fortschritt/woche"]').text()).toContain('Unsere Woche teilen')
  })

  it('speichert die Karte als Bild', async () => {
    prepareCanvas()
    const created = vi.fn(() => 'blob:karte')
    const revoked = vi.fn()
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: created, revokeObjectURL: revoked }))
    const clicked: string[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push(`${this.download} ${this.href}`)
    })
    const { mountApp } = await createHarness()
    const app = await mountApp('/fortschritt/woche')
    await click('Als Bild speichern')

    expect(clicked).toEqual(['unsere-woche-2026-12-07.png blob:karte'])
    expect(revoked).toHaveBeenCalledWith('blob:karte')
    expect(app.find('[role="status"]').text()).toContain('Downloads')
  })

  it('teilt die Karte, wenn das Gerät es kann, und bleibt beim Abbrechen ruhig', async () => {
    prepareCanvas()
    const shared: ShareData[] = []
    let outcome: Error | undefined
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true })
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: (data: ShareData) => {
        shared.push(data)
        return outcome ? Promise.reject(outcome) : Promise.resolve()
      },
    })
    const { mountApp } = await createHarness()
    const app = await mountApp('/fortschritt/woche')

    await click('Teilen')
    expect(shared[0]?.title).toBe('Brunos Woche')
    expect(shared[0]?.files?.[0]?.name).toBe('unsere-woche-2026-12-07.png')
    expect(app.find('[role="alert"]').exists()).toBe(false)

    outcome = new DOMException('Abgebrochen', 'AbortError')
    await click('Teilen')
    expect(app.find('[role="alert"]').exists()).toBe(false)

    outcome = new Error('Kaputt')
    await click('Teilen')
    expect(app.find('[role="alert"]').text()).toContain('Das hat nicht geklappt.')
  })

  it('meldet ruhig, wenn kein Bild entsteht', async () => {
    prepareCanvas(null)
    const { mountApp } = await createHarness()
    const app = await mountApp('/fortschritt/woche')
    await click('Als Bild speichern')
    await settle()
    expect(app.find('[role="alert"]').text()).toContain('Das hat nicht geklappt.')
  })
})
