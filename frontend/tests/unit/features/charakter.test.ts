import { describe, expect, it } from 'vitest'
import {
  behaviourKinds,
  bowlSpot,
  caption,
  distance,
  firstStep,
  greetingStep,
  headingBetween,
  homeSpot,
  moodFor,
  nextStep,
  positionAt,
  randomSpot,
  roamRadius,
  stepForAction,
  walkTo,
} from '@/features/charakter/domain/behaviour'
import type { Step } from '@/features/charakter/domain/behaviour'
import { blendSeconds, Director } from '@/features/charakter/domain/director'
import {
  defaultLook,
  describeLook,
  labelOf,
  lookOf,
  lookTraits,
  optionsFor,
  randomLook,
  traitTitles,
  withTrait,
} from '@/features/charakter/domain/look'
import type { Look } from '@/features/charakter/domain/look'
import { paletteFrom, readPalette } from '@/features/charakter/domain/palette'
import { blendPose, poseFor, restPose, stillPose } from '@/features/charakter/domain/pose'
import { pick, seededRandom } from '@/features/charakter/domain/random'

const plain: Look = {
  size: 'medium',
  coat: 'gold',
  secondCoat: 'white',
  pattern: 'plain',
  ears: 'floppy',
  tail: 'long',
  snout: 'medium',
  fur: 'short',
  collar: 'none',
  extra: 'none',
}

function round(): Step {
  return { kind: 'zoomies', duration: 4, from: homeSpot, to: homeSpot, heading: 0 }
}

function sequence(values: readonly number[]): () => number {
  let index = 0
  return () => {
    const value = values[index % values.length] ?? 0
    index += 1
    return value
  }
}

describe('seededRandom', () => {
  it('liefert für denselben Samen dieselbe Folge zwischen 0 und 1', () => {
    const first = seededRandom('bruno')
    const second = seededRandom('bruno')
    const other = seededRandom('mila')
    const values = [first(), first(), first()]
    expect([second(), second(), second()]).toEqual(values)
    expect([other(), other(), other()]).not.toEqual(values)
    for (const value of values) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })

  it('wählt auch am oberen Rand ein Element', () => {
    expect(pick(['a', 'b'], () => 0)).toBe('a')
    expect(pick(['a', 'b'], () => 0.999)).toBe('b')
    expect(pick(['a', 'b'], () => 1)).toBe('b')
  })
})

describe('Aussehen', () => {
  it('gibt jedem Hund ein festes Aussehen aus seiner Kennung, ohne Dazu', () => {
    const look = defaultLook('0195f0c0-0000-7000-8000-000000000001')
    expect(defaultLook('0195f0c0-0000-7000-8000-000000000001')).toEqual(look)
    expect(look.extra).toBe('none')
    expect(look.secondCoat).not.toBe(look.coat)
    expect(Object.keys(look).sort()).toEqual([...lookTraits].sort())
  })

  it('würfelt nur erlaubte Werte', () => {
    const random = seededRandom('wurf')
    for (let round = 0; round < 40; round += 1) {
      const look = randomLook(random)
      for (const trait of lookTraits) {
        expect(optionsFor(trait).map((option) => option.value)).toContain(look[trait])
      }
      expect(look.secondCoat).not.toBe(look.coat)
    }
  })

  it('nennt jede Auswahl auf Deutsch', () => {
    expect(optionsFor('ears')).toEqual([
      { value: 'upright', label: 'Stehohren' },
      { value: 'floppy', label: 'Schlappohren' },
      { value: 'tipped', label: 'Kippohren' },
    ])
    expect(labelOf('coat', 'fox')).toBe('Fuchsrot')
    expect(traitTitles.tail).toBe('Rute')
    for (const trait of lookTraits) {
      expect(optionsFor(trait).length).toBeGreaterThan(1)
    }
  })

  it('ändert ein Merkmal und lässt Unbekanntes liegen', () => {
    expect(withTrait(plain, 'ears', 'upright').ears).toBe('upright')
    expect(withTrait(plain, 'ears', 'quatsch')).toBe(plain)
  })

  it('löst das Aussehen aus einem Datensatz', () => {
    const record = { ...plain, id: 'x', dogId: 'y' }
    expect(lookOf(record)).toEqual(plain)
  })

  it('beschreibt das Aussehen in einem Satz', () => {
    expect(describeLook('Bruno', plain)).toBe(
      'Bruno ist mittelgroß. Fell in Gold, Schlappohren, Rute lang.',
    )
    expect(
      describeLook('Mila', { ...plain, pattern: 'socks', collar: 'dusk', extra: 'bandana' }),
    ).toBe(
      'Mila ist mittelgroß. Fell in Gold und Weiß, Socken, Schlappohren, Rute lang, Halsband in Blau, Halstuch.',
    )
  })
})

describe('Farben der Szene', () => {
  it('liest jede Farbe aus einem Token', () => {
    const asked: string[] = []
    const palette = readPalette((token) => {
      asked.push(token)
      return `wert${token}`
    })
    expect(palette.fur.gold).toBe('wert--fur-gold')
    expect(palette.collar.leaf).toBe('wert--scene-leaf')
    expect(palette.sky.night).toBe('wert--sky-night')
    expect(palette.ink).toBe('wert--leash')
    expect(asked.every((token) => token.startsWith('--'))).toBe(true)
  })

  it('liest die Tokens vom Dokument', () => {
    const style = document.createElement('style')
    style.textContent = ':root { --fur-gold: #d9a441 ; }'
    document.head.append(style)
    expect(paletteFrom(document.documentElement).fur.gold).toBe('#d9a441')
    style.remove()
  })
})

describe('Verhalten', () => {
  it('beschreibt jedes Verhalten mit dem Namen des Hundes', () => {
    for (const kind of behaviourKinds) {
      const text = caption('Bruno', kind)
      expect(text.startsWith('Bruno ')).toBe(true)
      expect(text.endsWith('.')).toBe(true)
      expect(text).not.toContain('!')
    }
  })

  it('rechnet Abstand und Richtung', () => {
    expect(distance({ x: 0, z: 0 }, { x: 3, z: 4 })).toBe(5)
    expect(headingBetween({ x: 0, z: 0 }, { x: 0, z: 1 })).toBe(0)
    expect(headingBetween({ x: 0, z: 0 }, { x: 1, z: 0 })).toBeCloseTo(Math.PI / 2)
  })

  it('bleibt mit zufälligen Zielen auf der Wiese', () => {
    const random = seededRandom('wiese')
    for (let round = 0; round < 50; round += 1) {
      expect(distance({ x: 0, z: 0 }, randomSpot(random))).toBeLessThanOrEqual(roamRadius)
    }
  })

  it('ist nachts ruhig und begrüßt nach guten Momenten', () => {
    expect(moodFor(23)).toBe('calm')
    expect(moodFor(5)).toBe('calm')
    expect(moodFor(14)).toBe('lively')
    expect(greetingStep(0).kind).toBe('idle')
    expect(greetingStep(2).kind).toBe('happy')
    expect(firstStep().to).toEqual(homeSpot)
  })

  it('läuft nach einer Pause oft los und kommt am Ziel an', () => {
    const step = nextStep(firstStep(), sequence([0.1, 0.25, 0.25]), 'lively')
    expect(step.kind).toBe('walk')
    expect(step.from).toEqual(homeSpot)
    expect(step.duration).toBeGreaterThan(0.5)
    expect(positionAt(step, 0)).toEqual(step.from)
    expect(positionAt(step, step.duration).x).toBeCloseTo(step.to.x)
    expect(positionAt(step, step.duration * 2).z).toBeCloseTo(step.to.z)
  })

  it('wiederholt kein Verhalten direkt und bleibt dann stehen', () => {
    const sitting: Step = { kind: 'sit', duration: 4, from: homeSpot, to: homeSpot, heading: 1 }
    const step = nextStep(sitting, sequence([0.9, 0.2]), 'calm')
    expect(step.kind).toBe('idle')
    expect(step.heading).toBe(1)
  })

  it('geht zum Napf, bevor getrunken wird, und trinkt dann', () => {
    const toBowl = nextStep(firstStep(), sequence([0.9, 0.99]), 'calm')
    expect(toBowl.kind).toBe('walk')
    expect(distance(toBowl.to, bowlSpot)).toBeLessThan(0.5)
    const drinking = nextStep(toBowl, sequence([0.99]), 'calm')
    expect(drinking.kind).toBe('drink')
    expect(drinking.to).toEqual(toBowl.to)
  })

  it('rennt beim Apportieren und bleibt sonst an Ort und Stelle', () => {
    const fetching = nextStep(firstStep(), sequence([0.9, 0.99, 0.5, 0.5]), 'lively')
    expect(fetching.kind).toBe('fetch')
    const walking = walkTo(firstStep(), fetching.to)
    expect(fetching.duration).toBeLessThan(walking.duration)
    const digging = nextStep(firstStep(), sequence([0.9, 0.25]), 'lively')
    expect(digging.kind).toBe('dig')
    expect(digging.to).toEqual(homeSpot)
    expect(walkTo(firstStep(), homeSpot).heading).toBe(0)
  })

  it('reagiert auf Streicheln, Ball und Leckerli', () => {
    const random = seededRandom('aktion')
    expect(stepForAction('pet', firstStep(), random).kind).toBe('happy')
    expect(stepForAction('treat', firstStep(), random).kind).toBe('treat')
    const ball = stepForAction('ball', firstStep(), random)
    expect(ball.kind).toBe('fetch')
    expect(ball.from).toEqual(homeSpot)
  })

  it('dreht bei den wilden fünf Minuten eine Runde und kommt zurück', () => {
    const zoomies: Step = { kind: 'zoomies', duration: 4, from: homeSpot, to: homeSpot, heading: 0 }
    const middle = positionAt(zoomies, 1.3)
    expect(distance(middle, homeSpot)).toBeGreaterThan(0.2)
    expect(positionAt(zoomies, 4).x).toBeCloseTo(homeSpot.x)
    const instant: Step = { ...zoomies, kind: 'idle', duration: 0, to: { x: 1, z: 1 } }
    expect(positionAt(instant, 0).x).toBeCloseTo(1)
    expect(positionAt(instant, 0).z).toBeCloseTo(1)
    for (const from of [
      { x: 0, z: 0 },
      { x: roamRadius, z: 0 },
      { x: -1.2, z: 1.5 },
    ]) {
      const round: Step = { ...zoomies, from, to: from }
      for (let time = 0; time <= 4; time += 0.1) {
        expect(distance({ x: 0, z: 0 }, positionAt(round, time))).toBeLessThanOrEqual(
          roamRadius + 0.01,
        )
      }
    }
    expect(poseFor(round(), 1).heading).not.toBe(0)
    expect(poseFor(round(), 4).heading).toBe(0)
  })
})

describe('Posen', () => {
  it('hat für jedes Verhalten eine endliche Pose über die ganze Dauer', () => {
    for (const kind of behaviourKinds) {
      const step: Step = { kind, duration: 3, from: homeSpot, to: { x: 1, z: 1 }, heading: 0.5 }
      for (const time of [0, 0.2, 1.1, 1.3, 1.5, 2.9, 3, 3.3]) {
        const pose = poseFor(step, time)
        for (const value of Object.values(pose)) {
          expect(Number.isFinite(value)).toBe(true)
        }
      }
    }
  })

  it('setzt, legt und streckt den Hund je nach Verhalten', () => {
    const at = (kind: Step['kind']) =>
      poseFor({ kind, duration: 4, from: homeSpot, to: homeSpot, heading: 0 }, 2)
    expect(at('sit').sit).toBe(1)
    expect(at('nap').crouch).toBe(1)
    expect(at('nap').blink).toBe(1)
    expect(at('sniff').headPitch).toBeGreaterThan(0.5)
    expect(at('howl').headPitch).toBeLessThan(-0.5)
    expect(at('bow').frontLeft).toBeLessThan(-0.5)
    expect(at('idle').sit).toBe(0)
    expect(poseFor(firstStep(), 3.3).blink).toBe(1)
  })

  it('mischt zwei Posen und dreht auf dem kurzen Weg', () => {
    const from = { ...restPose, heading: 3, sit: 0 }
    const to = { ...restPose, heading: -3, sit: 1 }
    const half = blendPose(from, to, 0.5)
    expect(half.sit).toBe(0.5)
    expect(Math.abs(half.heading)).toBeGreaterThan(3)
    expect(blendPose(from, to, 2)).toMatchObject({ sit: 1 })
    expect(blendPose(from, to, -1)).toMatchObject({ sit: 0, heading: 3 })
    expect(
      blendPose({ ...restPose, heading: -3 }, { ...restPose, heading: 3 }, 1).heading,
    ).toBeCloseTo(-3 - (Math.PI * 2 - 6))
  })

  it('kennt ruhige Posen ohne Bewegung', () => {
    expect(stillPose('sit').sit).toBe(1)
    expect(stillPose('stand')).toEqual(restPose)
  })
})

describe('Regie', () => {
  it('spielt ein Verhalten zu Ende und beginnt dann das nächste', () => {
    const director = new Director(seededRandom('regie'), 'lively', firstStep())
    expect(director.step.kind).toBe('idle')
    let changes = 0
    const kinds = new Set<string>()
    for (let frame = 0; frame < 3000; frame += 1) {
      const result = director.advance(1 / 30)
      changes += result.changed ? 1 : 0
      kinds.add(result.step.kind)
      expect(Number.isFinite(result.pose.x)).toBe(true)
      expect(Math.hypot(result.pose.x, result.pose.z)).toBeLessThan(roamRadius + 0.2)
    }
    expect(changes).toBeGreaterThan(10)
    expect(kinds.size).toBeGreaterThan(5)
  })

  it('begrenzt lange Pausen zwischen zwei Bildern und ignoriert negative Zeit', () => {
    const director = new Director(seededRandom('pause'), 'calm', firstStep())
    expect(director.advance(60).time).toBeCloseTo(0.1)
    expect(director.advance(-5).time).toBeCloseTo(0.1)
  })

  it('wechselt bei einer Aktion sofort und blendet von der letzten Pose', () => {
    const director = new Director(seededRandom('aktion'), 'calm', firstStep())
    director.advance(0.05)
    expect(director.act('pet').kind).toBe('happy')
    const early = director.advance(blendSeconds / 10)
    const late = director.advance(blendSeconds)
    expect(early.step.kind).toBe('happy')
    expect(late.pose.tailLift).toBeGreaterThan(early.pose.tailLift)
    director.act('ball')
    expect(director.step.kind).toBe('fetch')
  })

  it('zeigt ohne Bewegung die Mitte des Verhaltens', () => {
    const director = new Director(seededRandom('still'), 'calm', greetingStep(1))
    const frame = director.still()
    expect(frame.changed).toBe(false)
    expect(frame.time).toBeCloseTo(director.step.duration / 2)
  })
})
