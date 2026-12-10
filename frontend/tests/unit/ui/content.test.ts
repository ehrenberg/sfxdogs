import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { createMemoryHistory } from 'vue-router'
import { createAppRouter } from '@/app/router'
import AffirmationCard from '@/ui/AffirmationCard.vue'
import CounterButton from '@/ui/CounterButton.vue'
import EmptyState from '@/ui/EmptyState.vue'
import EntryCard from '@/ui/EntryCard.vue'
import HighlightCard from '@/ui/HighlightCard.vue'
import InviteCard from '@/ui/InviteCard.vue'
import ListGroup from '@/ui/ListGroup.vue'
import ListRow from '@/ui/ListRow.vue'
import MediaRow from '@/ui/MediaRow.vue'
import MilestoneNote from '@/ui/MilestoneNote.vue'
import MilestoneWall from '@/ui/MilestoneWall.vue'
import ProgressBar from '@/ui/ProgressBar.vue'
import ProgressDots from '@/ui/ProgressDots.vue'
import RatioResult from '@/ui/RatioResult.vue'
import TaskCheckRow from '@/ui/TaskCheckRow.vue'
import WalkPath from '@/ui/WalkPath.vue'
import { clampRotation, noteColorAt, noteRotationAt } from '@/ui/notes'

describe('Schnellcheck', () => {
  it('CounterButton zählt hoch und sagt den Stand an', async () => {
    const counter = mount(CounterButton, {
      props: { label: 'Geschafft', variant: 'done', modelValue: 2 },
    })
    expect(counter.find('button').text()).toContain('2')
    await counter.find('button').trigger('click')
    expect(counter.emitted('update:modelValue')).toEqual([[3]])
    expect(counter.emitted('increment')).toHaveLength(1)
    await counter.setProps({ modelValue: 3 })
    expect(counter.find('[role="status"]').text()).toBe('Geschafft: 3')
  })

  it('RatioResult zeigt Verhältnis und Satz', () => {
    const result = mount(RatioResult, {
      props: { ratio: '4 von 5 gut gelöst', sentence: 'Das war ein guter Gang.' },
    })
    expect(result.findAll('p').map((line) => line.text())).toEqual([
      '4 von 5 gut gelöst',
      'Das war ein guter Gang.',
    ])
    expect(mount(RatioResult, { props: { ratio: '0 von 0' } }).findAll('p')).toHaveLength(1)
  })

  it('TaskCheckRow wählt Haken oder Kreuz und nimmt die Wahl zurück', async () => {
    const row = mount(TaskCheckRow, {
      props: { title: 'Blickkontakt', source: 'Hundebegegnungen', modelValue: 'open' },
    })
    const [done, missed] = row.findAll('button')
    expect(row.attributes('aria-label')).toBe('Blickkontakt')
    expect(done?.attributes('aria-label')).toBe('Hat geklappt')
    await done?.trigger('click')
    expect(row.emitted('update:modelValue')?.at(-1)).toEqual(['done'])
    await row.setProps({ modelValue: 'done' })
    expect(done?.attributes('aria-pressed')).toBe('true')
    await done?.trigger('click')
    expect(row.emitted('update:modelValue')?.at(-1)).toEqual(['open'])
    await missed?.trigger('click')
    expect(row.emitted('update:modelValue')?.at(-1)).toEqual(['missed'])
  })
})

describe('Zettel', () => {
  it('verteilt Farben und Drehung der Reihe nach', () => {
    expect([0, 1, 2, 3, 4].map(noteColorAt)).toEqual(['yellow', 'rose', 'blue', 'green', 'yellow'])
    expect(noteRotationAt(0)).toBe(-2.5)
    expect(noteRotationAt(6)).toBe(-2.5)
    expect(clampRotation(10)).toBe(3)
    expect(clampRotation(-10)).toBe(-3)
  })

  it('MilestoneNote begrenzt die Drehung', () => {
    const note = mount(MilestoneNote, {
      props: { text: 'Erste Busfahrt', date: '2. November', color: 'blue', rotation: 9 },
    })
    expect(note.classes()).toContain('milestone-note--blue')
    expect(note.attributes('style')).toContain('--note-rotation: 3deg')
    expect(note.text()).toContain('2. November')
    expect(mount(MilestoneNote, { props: { text: 'Ohne Datum' } }).findAll('p')).toHaveLength(1)
  })

  it('MilestoneWall ist eine benannte Liste', () => {
    const wall = mount(MilestoneWall, {
      props: {
        label: 'Erste Male von Bruno',
        notes: [
          { id: '1', text: 'Erste Busfahrt' },
          { id: '2', text: 'Am Nachbarhund vorbei', color: 'green', rotation: 1, date: 'Heute' },
        ],
      },
    })
    expect(wall.attributes('aria-label')).toBe('Erste Male von Bruno')
    expect(wall.findAll('li')).toHaveLength(2)
    expect(wall.findAll('.milestone-note')[1]?.classes()).toContain('milestone-note--green')
  })
})

describe('Karten', () => {
  it('EntryCard zeigt Text, Meta und den Stern', () => {
    const card = mount(EntryCard, {
      props: { text: 'Jogger kam entgegen.', meta: ['Jogger', '12 m', 'Käse'], firstTime: true },
    })
    expect(card.find('.entry-card__meta').text()).toBe('Jogger · 12 m · Käse')
    expect(card.find('svg').attributes('aria-label')).toBe('Erstes Mal')
    const plain = mount(EntryCard, { props: { text: 'Ruhig' } })
    expect(plain.find('.entry-card__meta').exists()).toBe(false)
    expect(plain.find('svg').exists()).toBe(false)
  })

  it('AffirmationCard blättert weiter', async () => {
    const card = mount(AffirmationCard, { props: { text: 'Klein anfangen ist auch anfangen.' } })
    expect(card.find('p').attributes('aria-live')).toBe('polite')
    await card.find('button').trigger('click')
    expect(card.emitted('next')).toHaveLength(1)
    expect(
      mount(AffirmationCard, { props: { text: 'x', nextLabel: '' } })
        .find('button')
        .exists(),
    ).toBe(false)
  })

  it('HighlightCard, MediaRow und EmptyState zeigen ihre Inhalte', () => {
    const highlight = mount(HighlightCard, {
      props: { eyebrow: 'Neues erstes Mal', text: 'Am Nachbarhund vorbei.' },
    })
    expect(highlight.text()).toContain('Neues erstes Mal')

    const media = mount(MediaRow, {
      props: { title: 'Bruno', text: '4 Jahre', icon: 'hund', display: true },
      slots: { trailing: '<button>Mehr</button>' },
    })
    expect(media.classes()).toContain('media-row--display')
    expect(media.find('.icon-circle').exists()).toBe(true)
    expect(
      mount(MediaRow, { props: { title: 'Ohne' } })
        .find('.icon-circle')
        .exists(),
    ).toBe(false)

    const empty = mount(EmptyState, {
      props: { icon: 'pfote', text: 'Noch nichts.', title: 'Euer Weg beginnt heute', plain: true },
      slots: { default: '<button>Los</button>' },
    })
    expect(empty.find('h2').text()).toBe('Euer Weg beginnt heute')
    expect(empty.classes()).toContain('empty-state--plain')
    expect(empty.find('.empty-state__action button').exists()).toBe(true)
  })

  it('InviteCard und ListRow sind Knopf oder Link', async () => {
    const router = createAppRouter(createMemoryHistory())
    const invite = mount(InviteCard, {
      props: { title: 'Konto anlegen', text: 'Gesichert auf allen Geräten.', to: '/mehr' },
      global: { plugins: [router] },
    })
    expect(invite.html()).toMatch(/^<a[ >]/)
    expect(invite.text()).toContain('Gesichert')

    const list = mount(ListGroup, { slots: { default: '<li>Eins</li>' } })
    expect(list.html()).toMatch(/^<ul[ >]/)

    const row = mount(ListRow, {
      props: { title: 'Daten sichern', subtitle: 'Export als Datei', icon: 'export', badge: 'Neu' },
      attrs: { 'data-test': 'row' },
    })
    expect(row.html()).toMatch(/^<li[ >]/)
    expect(row.find('button').attributes('data-test')).toBe('row')
    expect(row.text()).toContain('Neu')
    await row.find('button').trigger('click')
    const link = mount(ListRow, { props: { title: 'Impressum', href: 'https://bastianswelt.de' } })
    expect(link.find('a').attributes('href')).toBe('https://bastianswelt.de')
    expect(link.findAll('svg')).toHaveLength(1)
  })
})

describe('Fortschritt', () => {
  it('ProgressDots nennt den Schritt', () => {
    const dots = mount(ProgressDots, { props: { current: 2, total: 3 } })
    expect(dots.attributes('aria-label')).toBe('Schritt 2 von 3')
    expect(dots.findAll('.progress-dots__dot--current')).toHaveLength(1)
    expect(
      mount(ProgressDots, { props: { current: 1, total: 2, label: 'Start' } }).attributes(
        'aria-label',
      ),
    ).toBe('Start')
  })

  it('ProgressBar rechnet in Prozent und begrenzt', async () => {
    const bar = mount(ProgressBar, { props: { value: 0.456, label: 'Übernahme' } })
    expect(bar.attributes('aria-valuenow')).toBe('46')
    await bar.setProps({ value: 3 })
    expect(bar.attributes('aria-valuenow')).toBe('100')
    await bar.setProps({ value: -1 })
    expect(bar.attributes('aria-valuenow')).toBe('0')
  })

  it('WalkPath zeichnet einen Stein je Tag und füllt gute Tage', async () => {
    const days = [0, 1, 3, 5].map((count, index) => ({
      date: `2026-12-0${String(index + 1)}`,
      count,
    }))
    const path = mount(WalkPath, {
      props: {
        days,
        label: '9 gute Momente in 4 Tagen',
        total: 9,
        caption: 'gute Momente in 4 Tagen',
        hint: 'Jeder gute Moment füllt einen Stein.',
        showCounts: true,
        todayLabel: 'Heute',
      },
    })
    await nextTick()
    const stones = path.findAll('circle')
    expect(path.find('svg').attributes('aria-label')).toBe('9 gute Momente in 4 Tagen')
    expect(stones).toHaveLength(4)
    expect(stones.map((stone) => stone.attributes('r'))).toEqual(['7', '12', '15', '18'])
    expect(path.findAll('.walk-path__stone--filled')).toHaveLength(3)
    expect(path.findAll('.walk-path__count')).toHaveLength(3)
    expect(path.find('.walk-path__today').text()).toBe('Heute')
    expect(path.find('.walk-path__total').text()).toBe('9')
  })

  it('WalkPath kommt mit einem Tag und ohne Beiwerk aus', () => {
    const path = mount(WalkPath, {
      props: { days: [{ date: '2026-12-10', count: 0 }], label: 'Euer Weg beginnt heute' },
    })
    expect(path.findAll('circle')).toHaveLength(1)
    expect(path.find('.walk-path__head').exists()).toBe(false)
    expect(path.find('.walk-path__hint').exists()).toBe(false)
  })
})
