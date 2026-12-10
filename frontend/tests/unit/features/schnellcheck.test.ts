import { describe, expect, it } from 'vitest'
import {
  cheerText,
  goodOf,
  ratioText,
  totalOf,
  undoLast,
  undoMessage,
} from '@/features/schnellcheck/domain/ratio'
import { click, createHarness, fill, settle } from '../harness'

function encounters(managed: number, avoided: number, escalated: number) {
  return { managed, avoided, escalated }
}

describe('ratio', () => {
  it('zählt Ausweichen als gut gelöst', () => {
    expect(goodOf(encounters(3, 1, 1))).toBe(4)
    expect(totalOf(encounters(3, 1, 1))).toBe(5)
    expect(ratioText(encounters(3, 1, 1))).toBe('4 von 5 gut gelöst')
    expect(ratioText(encounters(0, 0, 0))).toBe('Noch keine Begegnung gezählt')
  })

  it.each([
    [encounters(0, 0, 0), 'Auch ein ruhiger Spaziergang ist ein Erfolg.'],
    [encounters(4, 1, 0), 'Kein einziger Ausraster. Das wird gefeiert.'],
    [encounters(0, 0, 3), 'Heute war viel los. Morgen ist ein neuer Spaziergang.'],
    [encounters(1, 0, 1), 'Der eine Ausraster gehört dazu. Der gute Moment zählt genauso.'],
    [encounters(3, 1, 1), 'Der eine Ausraster gehört dazu. Die anderen 4 zählen genauso.'],
    [encounters(0, 1, 2), 'Schwerer Tag. Trotzdem ein guter Moment, der bleibt.'],
    [encounters(2, 1, 2), 'Schwerer Tag. Trotzdem 3 gute Momente, die bleiben.'],
  ])('findet für %j einen aufbauenden Satz', (counted, sentence) => {
    expect(cheerText(counted)).toBe(sentence)
    expect(sentence).not.toMatch(/leider|!/)
  })

  it('nimmt den letzten Tipp zurück', () => {
    expect(undoLast(encounters(1, 0, 1), ['managed', 'escalated'])).toEqual({
      encounters: encounters(1, 0, 0),
      log: ['managed'],
    })
    expect(undoLast(encounters(0, 0, 0), [])).toEqual({ encounters: encounters(0, 0, 0), log: [] })
    expect(undoMessage('escalated', 0)).toBe('Eskaliert wieder auf 0')
  })
})

describe('SchnellcheckPage', () => {
  it('zählt Begegnungen, zeigt das Verhältnis und nimmt Tipps zurück', async () => {
    const { mountApp } = await createHarness()
    const app = await mountApp('/schnellcheck')
    expect(app.find('h1').text()).toBe('Wie war’s?')
    expect(app.text()).toContain('Gassi mit Bruno · heute 17:40')
    expect(app.text()).toContain('Noch keine Begegnung gezählt')
    expect(app.text()).not.toContain('Eure Aufgaben')
    expect(app.find('.schnellcheck__undo button').attributes('disabled')).toBeDefined()

    const counters = app.findAll('.counter-button__button')
    await counters[0]?.trigger('click')
    await counters[0]?.trigger('click')
    await counters[1]?.trigger('click')
    await counters[2]?.trigger('click')
    expect(app.text()).toContain('3 von 4 gut gelöst')
    expect(app.text()).toContain('Die anderen 3 zählen genauso.')

    await click('Rückgängig')
    expect(app.text()).toContain('3 von 3 gut gelöst')
    expect(app.find('.schnellcheck__announcement').text()).toBe('Eskaliert wieder auf 0')
  })

  it('speichert das Gassi mit Haken der Aufgaben und bietet Rückgängig', async () => {
    const { mountApp, layer, dogs, router } = await createHarness()
    const dogId = dogs[0]?.id ?? ''
    const topic = await layer.topics.create({ dogId, title: 'Jogger' })
    const first = await layer.tasks.create({ dogId, title: 'Blickkontakt', topicId: topic.id })
    const second = await layer.tasks.create({ dogId, title: 'Bogen laufen' })
    await layer.tasks.create({ dogId, title: 'Pausiert', active: false })
    const app = await mountApp('/schnellcheck')

    const rows = app.findAll('.task-check-row')
    expect(rows).toHaveLength(2)
    expect(rows[0]?.text()).toContain('Thema Jogger')
    await rows[0]?.find('[aria-label="Hat geklappt"]').trigger('click')
    await rows[1]?.find('[aria-label="Hat nicht geklappt"]').trigger('click')
    await app.findAll('.counter-button__button')[0]?.trigger('click')
    await click('Speichern')

    expect(router.currentRoute.value.path).toBe('/')
    const [walk] = await layer.walks.listForDog(dogId)
    expect(walk).toMatchObject({ managed: 1, avoided: 0, escalated: 0 })
    const checks = await layer.taskChecks.listForWalk(walk?.id ?? '')
    expect(checks.find((check) => check.taskId === first.id)?.done).toBe(true)
    expect(checks.find((check) => check.taskId === second.id)?.done).toBe(false)
    expect(app.text()).toContain('1 von 1 gut gelöst')

    await click('Rückgängig')
    expect(await layer.walks.listForDog(dogId)).toEqual([])
  })

  it('führt auf Wunsch gleich zu den Details', async () => {
    const { mountApp, layer, dogs, router } = await createHarness()
    await mountApp('/schnellcheck')
    await click('Details ergänzen')
    const [walk] = await layer.walks.listForDog(dogs[0]?.id ?? '')
    expect(router.currentRoute.value.path).toBe(`/gassi/${walk?.id ?? ''}`)
  })

  it('meldet Fehler ruhig und lässt einen zweiten Versuch zu', async () => {
    const { mountApp, layer, dogs } = await createHarness()
    const app = await mountApp('/schnellcheck')
    let fail = true
    layer.database.table('walks').hook('creating', () => {
      if (fail) {
        throw new Error('Speicher voll')
      }
    })
    await click('Speichern')
    expect(app.find('[role="alert"]').text()).toContain('Versuch es gleich nochmal.')
    fail = false
    await click('Speichern')
    expect(await layer.walks.listForDog(dogs[0]?.id ?? '')).toHaveLength(1)
  })
})

describe('GassiDetailsPage', () => {
  it('speichert Tags und die Notiz zum Ausraster', async () => {
    const { mountApp, layer, dogs, router } = await createHarness()
    const walk = await layer.walks.create({ dogId: dogs[0]?.id ?? '', managed: 3, escalated: 1 })
    const app = await mountApp(`/gassi/${walk.id}`)
    expect(app.find('h1').text()).toBe('Was war los?')
    expect(app.text()).toContain('Gassi heute 17:40 · 3 von 4 gut gelöst')
    const groups = app.findAll('.chip-group__label').map((label) => label.text())
    expect(groups).toEqual(['Umgebung', 'Ich', 'Bruno'])

    await click('windig')
    await click('müde')
    await fill('Beim Ausraster', 'Schäferhund kam um die Ecke.')
    await click('Speichern')

    expect(router.currentRoute.value.path).toBe('/')
    const tags = await layer.tags.listOrdered()
    const chosen = (await layer.walkTags.listForWalk(walk.id)).map(
      (entry) => tags.find((tag) => tag.id === entry.tagId)?.name,
    )
    expect(chosen.sort()).toEqual(['müde', 'windig'])
    expect((await layer.notes.forWalk(walk.id))?.text).toBe('Schäferhund kam um die Ecke.')

    await router.push(`/gassi/${walk.id}`)
    await settle()
    expect(app.find('textarea').element.value).toBe('Schäferhund kam um die Ecke.')
    expect(app.findAll('[aria-pressed="true"]')).toHaveLength(2)
  })

  it('fragt ohne Ausraster nicht nach einer Notiz und legt eigene Tags an', async () => {
    const { mountApp, layer, dogs } = await createHarness()
    const walk = await layer.walks.create({ dogId: dogs[0]?.id ?? '', managed: 2 })
    const app = await mountApp(`/gassi/${walk.id}`)
    expect(app.find('textarea').exists()).toBe(false)

    await app.findAll('.tag-chip--add')[1]?.trigger('click')
    await settle()
    const sheet = document.querySelector('[role="dialog"]') ?? document
    await click('Tag anlegen', sheet)
    expect(await layer.tags.list()).toHaveLength(13)

    await app.findAll('.tag-chip--add')[1]?.trigger('click')
    await settle()
    await fill('Name', 'Kopfweh', document.querySelector('[role="dialog"]') ?? document)
    document.querySelector<HTMLFormElement>('#tag-formular')?.requestSubmit()
    await settle()
    const own = (await layer.tags.list()).find((tag) => tag.name === 'Kopfweh')
    expect(own).toMatchObject({ group: 'self', builtIn: false })

    await click('Speichern')
    expect((await layer.walkTags.listForWalk(walk.id)).map((entry) => entry.tagId)).toEqual([
      own?.id,
    ])
  })

  it('löscht ein Gassi mit Rückweg und führt bei unbekannter ID zurück', async () => {
    const { mountApp, layer, dogs, router } = await createHarness()
    const walk = await layer.walks.create({ dogId: dogs[0]?.id ?? '' })
    const app = await mountApp(`/gassi/${walk.id}`)
    await click('Gassi löschen')
    expect(await layer.walks.byId(walk.id)).toBeUndefined()
    expect(app.text()).toContain('Gassi gelöscht')
    await click('Rückgängig')
    expect(await layer.walks.byId(walk.id)).toBeDefined()

    await router.push('/gassi/01938f6e-0000-7000-8000-000000000001')
    await settle()
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('meldet Fehler beim Speichern ruhig', async () => {
    const { mountApp, layer, dogs } = await createHarness()
    const walk = await layer.walks.create({ dogId: dogs[0]?.id ?? '' })
    const app = await mountApp(`/gassi/${walk.id}`)
    await click('windig')
    layer.database.table('walkTags').hook('creating', () => {
      throw new Error('Speicher voll')
    })
    await click('Speichern')
    expect(app.find('[role="alert"]').text()).toContain('Deine Daten sind noch da.')
  })
})
