import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import CheckRow from '@/ui/CheckRow.vue'
import ChipGroup from '@/ui/ChipGroup.vue'
import ChoiceCard from '@/ui/ChoiceCard.vue'
import ChoiceGroup from '@/ui/ChoiceGroup.vue'
import DateField from '@/ui/DateField.vue'
import NoteColorPicker from '@/ui/NoteColorPicker.vue'
import NumberStepper from '@/ui/NumberStepper.vue'
import SfxToggle from '@/ui/SfxToggle.vue'
import TagChip from '@/ui/TagChip.vue'
import TextArea from '@/ui/TextArea.vue'
import TextField from '@/ui/TextField.vue'
import { describedBy, errorId, hintId } from '@/ui/field'

describe('field', () => {
  it('baut die Verweise für Hinweis und Fehler', () => {
    expect(hintId('a')).toBe('a-hinweis')
    expect(errorId('a')).toBe('a-fehler')
    expect(describedBy('a', '', '')).toBeUndefined()
    expect(describedBy('a', 'Hinweis', 'Fehler')).toBe('a-hinweis a-fehler')
  })
})

describe('TextField', () => {
  it('verbindet Label, Hinweis und Feld', async () => {
    const field = mount(TextField, {
      props: { label: 'Name', hint: 'So heißt dein Hund.', id: 'name', unit: 'm', required: true },
    })
    const input = field.find('input')
    expect(field.find('label').attributes('for')).toBe('name')
    expect(input.attributes('id')).toBe('name')
    expect(input.attributes('aria-describedby')).toBe('name-hinweis')
    expect(input.attributes('aria-invalid')).toBeUndefined()
    expect(field.find('.text-field__unit').text()).toBe('m')
    await input.setValue('Bruno')
    expect(field.emitted('update:modelValue')).toEqual([['Bruno']])
  })

  it('zeigt einen Fehler und markiert das Feld', () => {
    const field = mount(TextField, { props: { label: 'Name', error: 'Gib einen Namen ein.' } })
    const input = field.find('input')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(field.find(`[id="${input.attributes('aria-describedby') ?? ''}"]`).text()).toBe(
      'Gib einen Namen ein.',
    )
    expect(field.find('label').attributes('for')).toBe(input.attributes('id'))
  })
})

describe('TextArea und DateField', () => {
  it('TextArea gibt den Text weiter', async () => {
    const area = mount(TextArea, { props: { label: 'Notiz', rows: 5, error: 'Zu lang.' } })
    const textarea = area.find('textarea')
    expect(textarea.attributes('rows')).toBe('5')
    expect(textarea.attributes('aria-invalid')).toBe('true')
    await textarea.setValue('Ruhig geblieben')
    expect(area.emitted('update:modelValue')).toEqual([['Ruhig geblieben']])
    expect(
      mount(TextArea, { props: { label: 'Notiz', id: 'n' } })
        .find('#n')
        .exists(),
    ).toBe(true)
  })

  it('DateField setzt Grenzen nur mit Wert', async () => {
    const open = mount(DateField, { props: { label: 'Datum' } })
    expect(open.find('input').attributes('min')).toBeUndefined()
    const bounded = mount(DateField, {
      props: { label: 'Datum', min: '2026-01-01', max: '2026-12-10', id: 'd', error: 'Fehlt.' },
    })
    const input = bounded.find('input')
    expect(input.attributes('type')).toBe('date')
    expect(input.attributes('max')).toBe('2026-12-10')
    expect(input.attributes('min')).toBe('2026-01-01')
    expect(input.attributes('aria-invalid')).toBe('true')
    await input.setValue('2026-12-01')
    expect(bounded.emitted('update:modelValue')).toEqual([['2026-12-01']])
  })
})

describe('NumberStepper', () => {
  const labels = { label: 'Abstand', decreaseLabel: 'Weniger', increaseLabel: 'Mehr' }

  it('zählt von leer aus hoch und runter in den Grenzen', async () => {
    const stepper = mount(NumberStepper, {
      props: { ...labels, min: 0, max: 2, unit: 'm', modelValue: null },
    })
    const [less, more] = stepper.findAll('button')
    await more?.trigger('click')
    expect(stepper.emitted('update:modelValue')?.at(-1)).toEqual([1])
    await stepper.setProps({ modelValue: 2 })
    expect(more?.attributes('disabled')).toBeDefined()
    await less?.trigger('click')
    expect(stepper.emitted('update:modelValue')?.at(-1)).toEqual([1])
    await stepper.setProps({ modelValue: 0 })
    expect(less?.attributes('disabled')).toBeDefined()
    expect(stepper.find('.number-stepper__unit').text()).toBe('m')
  })

  it('nimmt nur Ziffern an und begrenzt die Eingabe', async () => {
    const stepper = mount(NumberStepper, {
      props: { ...labels, max: 50, id: 'abstand', error: 'Zu weit.', modelValue: 5 },
    })
    const input = stepper.find('input')
    expect(input.element.value).toBe('5')
    await input.setValue('12a')
    expect(stepper.emitted('update:modelValue')?.at(-1)).toEqual([12])
    await input.setValue('999')
    expect(stepper.emitted('update:modelValue')?.at(-1)).toEqual([50])
    await input.setValue('')
    expect(stepper.emitted('update:modelValue')?.at(-1)).toEqual([null])
    expect(input.attributes('aria-invalid')).toBe('true')
  })
})

describe('TagChip und ChipGroup', () => {
  it('TagChip schaltet um und sagt seinen Zustand', async () => {
    const chip = mount(TagChip, { props: { icon: 'wind' }, slots: { default: 'windig' } })
    expect(chip.attributes('aria-pressed')).toBe('false')
    await chip.trigger('click')
    expect(chip.emitted('update:modelValue')).toEqual([[true]])
  })

  it('TagChip zum Hinzufügen schaltet nicht um', async () => {
    const chip = mount(TagChip, { props: { variant: 'add' }, slots: { default: 'eigener' } })
    expect(chip.attributes('aria-pressed')).toBeUndefined()
    await chip.trigger('click')
    expect(chip.emitted('update:modelValue')).toBeUndefined()
  })

  const options = [
    { value: 'a', label: 'windig', icon: 'wind' as const },
    { value: 'b', label: 'Regen' },
  ]

  it('ChipGroup wählt bei Einzelwahl genau einen Wert', async () => {
    const group = mount(ChipGroup, {
      props: { options, label: 'Kategorie', required: true, modelValue: ['a'] },
    })
    expect(group.attributes('role')).toBe('group')
    const chips = group.findAll('button')
    await chips[0]?.trigger('click')
    expect(group.emitted('update:modelValue')).toBeUndefined()
    await chips[1]?.trigger('click')
    expect(group.emitted('update:modelValue')).toEqual([[['b']]])
  })

  it('ChipGroup sammelt bei Mehrfachwahl und meldet Hinzufügen', async () => {
    const group = mount(ChipGroup, {
      props: {
        options,
        label: 'Umgebung',
        labelHidden: true,
        hint: 'Mehrere möglich',
        multiple: true,
        addLabel: 'eigener',
        modelValue: ['a'],
      },
    })
    const chips = group.findAll('button')
    await chips[1]?.trigger('click')
    expect(group.emitted('update:modelValue')?.at(-1)).toEqual([['a', 'b']])
    await chips[0]?.trigger('click')
    expect(group.emitted('update:modelValue')?.at(-1)).toEqual([['b']])
    await chips[2]?.trigger('click')
    expect(group.emitted('add')).toHaveLength(1)
    expect(group.find('.chip-group__hint').text()).toBe('Mehrere möglich')
  })
})

describe('Schalter und Auswahl', () => {
  it('SfxToggle ist ein Schalter mit Zustand', async () => {
    const toggle = mount(SfxToggle, {
      props: { label: 'Feedback senden', description: 'Standardmäßig aus.', icon: 'feedback' },
    })
    expect(toggle.attributes('role')).toBe('switch')
    expect(toggle.attributes('aria-checked')).toBe('false')
    await toggle.trigger('click')
    expect(toggle.emitted('update:modelValue')).toEqual([[true]])
    expect(toggle.text()).toContain('Standardmäßig aus.')
  })

  it('CheckRow ist ein Kästchen mit Label', async () => {
    const row = mount(CheckRow, { props: { label: 'Erstes Mal', icon: 'erste-male' } })
    await row.find('input').setValue(true)
    expect(row.emitted('update:modelValue')).toEqual([[true]])
    expect(row.find('label').text()).toBe('Erstes Mal')
  })

  it('ChoiceGroup und ChoiceCard bilden eine Gruppe aus Radios', async () => {
    const group = mount(ChoiceGroup, { props: { legend: 'Wo speichern?', legendHidden: true } })
    expect(group.find('legend').classes()).toContain('visually-hidden')
    const card = mount(ChoiceCard, {
      props: {
        value: 'device',
        name: 'ort',
        title: 'Nur auf diesem Gerät',
        text: 'Ohne Konto.',
        badge: 'Empfohlen',
        icon: 'geraete',
        modelValue: 'account',
      },
    })
    expect(card.classes()).not.toContain('choice-card--checked')
    await card.find('input').setValue(true)
    expect(card.emitted('update:modelValue')).toEqual([['device']])
    expect(card.text()).toContain('Empfohlen')
  })

  it('NoteColorPicker benennt jede Farbe', async () => {
    const picker = mount(NoteColorPicker, { props: { label: 'Zettelfarbe' } })
    const colors = picker.findAll('button')
    expect(colors.map((color) => color.attributes('aria-label'))).toEqual([
      'Zettelfarbe Gelb',
      'Zettelfarbe Rosa',
      'Zettelfarbe Blau',
      'Zettelfarbe Grün',
    ])
    expect(colors[0]?.attributes('aria-pressed')).toBe('true')
    await colors[2]?.trigger('click')
    expect(picker.emitted('update:modelValue')).toEqual([['blue']])
  })
})
