import { describe, expect, it } from 'vitest'
import type { HealthEntry } from '@/data'
import { healthSyncKey } from '@/data'
import {
  consentText,
  dateLabel,
  draftOf,
  emptyDraft,
  entrySubtitle,
  entryTitle,
  healthSections,
  isCurrentMedication,
  kindOf,
  kindOptions,
  nextHeatText,
  nextVetVisit,
  parseWeight,
  readDraft,
  titleLabel,
  vetVisitText,
  weightComparison,
  weightText,
} from '@/features/gesundheit/domain/healthText'
import { click, createHarness, fill, settle } from '../harness'
import { createFakeServer } from '../data/sync/fakeServer'

const today = new Date('2026-12-08T17:40:00.000Z')
const dialog = (): ParentNode => document.querySelector('[role="dialog"]') ?? document
const alertDialog = (): ParentNode => document.querySelector('[role="alertdialog"]') ?? document

function entry(
  fields: Partial<HealthEntry> & Pick<HealthEntry, 'kind' | 'happenedOn'>,
): HealthEntry {
  return {
    id: `${fields.kind}-${fields.happenedOn}`,
    createdAt: '',
    updatedAt: '',
    deletedAt: null,
    deviceId: '',
    rev: null,
    dirty: true,
    dogId: 'dog',
    title: null,
    note: null,
    time: null,
    until: null,
    weightGrams: null,
    ...fields,
  }
}

describe('healthText', () => {
  it('liest und schreibt Gewicht', () => {
    expect(parseWeight('21,4')).toBe(21400)
    expect(parseWeight(' 21.45 ')).toBe(21450)
    expect(parseWeight('7')).toBe(7000)
    expect(parseWeight('0')).toBeNull()
    expect(parseWeight('250')).toBeNull()
    expect(parseWeight('schwer')).toBeNull()
    expect(weightText(21400)).toBe('21,4 kg')
    expect(weightText(7000)).toBe('7,0 kg')
  })

  it('bietet Läufigkeit nicht für Rüden an', () => {
    expect(kindOptions('male').map((option) => option.value)).toEqual([
      'vet',
      'medication',
      'weight',
      'pain',
    ])
    expect(kindOptions('female')).toHaveLength(5)
    expect(kindOptions(null)).toHaveLength(5)
    expect(kindOf('weight')).toBe('weight')
    expect(kindOf('quatsch')).toBe('vet')
    expect(titleLabel('medication')).toBe('Medikament')
    expect(dateLabel('heat')).toBe('Beginn')
  })

  it('prüft einen Entwurf je Art', () => {
    const draft = emptyDraft('vet', '2026-12-17')
    expect(readDraft({ ...draft, time: '10:30', title: ' Impfung ', note: ' Pfote ' })).toEqual({
      ok: true,
      fields: {
        kind: 'vet',
        title: 'Impfung',
        note: 'Pfote',
        happenedOn: '2026-12-17',
        time: '10:30',
        until: null,
        weightGrams: null,
      },
    })
    expect(readDraft({ ...draft, time: '25:00' })).toEqual({
      ok: false,
      errors: { time: 'Schreib die Uhrzeit so: 10:30.' },
    })
    expect(readDraft({ ...draft, happenedOn: '' })).toMatchObject({
      errors: { happenedOn: 'Wähl einen Tag aus.' },
    })
    expect(readDraft({ ...draft, kind: 'medication' })).toMatchObject({
      errors: { title: 'Wie heißt das Medikament?' },
    })
    expect(
      readDraft({ ...draft, kind: 'medication', title: 'Schmerzmittel', until: '2026-12-01' }),
    ).toMatchObject({ errors: { until: 'Das Ende liegt vor dem Anfang.' } })
    expect(readDraft({ ...draft, kind: 'pain' })).toMatchObject({
      errors: { title: 'Schreib kurz auf, was dir aufgefallen ist.' },
    })
    expect(readDraft({ ...draft, kind: 'weight', weight: 'x' })).toMatchObject({
      errors: { weight: 'Trag das Gewicht in Kilo ein, zum Beispiel 21,4.' },
    })
    expect(
      readDraft({ ...draft, kind: 'weight', weight: '21,4', title: 'egal', time: '10:30' }),
    ).toMatchObject({ ok: true, fields: { weightGrams: 21400, title: null, time: null } })
    expect(readDraft({ ...draft, kind: 'heat', until: '2026-01-01' })).toMatchObject({
      ok: true,
      fields: { kind: 'heat', until: null },
    })
  })

  it('macht aus einem Eintrag wieder einen Entwurf', () => {
    expect(
      draftOf(entry({ kind: 'weight', happenedOn: '2026-12-01', weightGrams: 21400 })),
    ).toEqual({
      kind: 'weight',
      title: '',
      happenedOn: '2026-12-01',
      time: '',
      until: '',
      weight: '21,4',
      note: '',
    })
    expect(
      draftOf(
        entry({
          kind: 'medication',
          happenedOn: '2026-12-01',
          title: 'Schmerzmittel',
          until: '2026-12-20',
          note: 'morgens',
        }),
      ),
    ).toMatchObject({ title: 'Schmerzmittel', until: '2026-12-20', note: 'morgens', weight: '' })
    expect(draftOf(entry({ kind: 'vet', happenedOn: '2026-12-17', time: '10:30' })).time).toBe(
      '10:30',
    )
  })

  it('findet den nächsten Termin und laufende Medikamente', () => {
    const entries = [
      entry({ kind: 'vet', happenedOn: '2027-01-10' }),
      entry({ kind: 'vet', happenedOn: '2026-12-17', time: '15:00' }),
      entry({ kind: 'vet', happenedOn: '2026-12-17', time: '10:30' }),
      entry({ kind: 'vet', happenedOn: '2026-11-01' }),
      entry({ kind: 'pain', happenedOn: '2026-12-30' }),
    ]
    expect(nextVetVisit(entries, today)).toMatchObject({ happenedOn: '2026-12-17', time: '10:30' })
    expect(nextVetVisit(entries.slice(3), today)).toBeUndefined()
    expect(vetVisitText({ happenedOn: '2026-12-17', time: '10:30' }, today)).toBe(
      '17. Dezember, 10:30 Uhr',
    )
    expect(vetVisitText({ happenedOn: '2027-01-10', time: null }, today)).toBe('10. Januar 2027')
    expect(isCurrentMedication({ until: null }, today)).toBe(true)
    expect(isCurrentMedication({ until: '2026-12-08' }, today)).toBe(true)
    expect(isCurrentMedication({ until: '2026-12-07' }, today)).toBe(false)
  })

  it('vergleicht Gewicht und schätzt die nächste Läufigkeit erst ab zwei Einträgen', () => {
    const weights = [
      entry({ kind: 'weight', happenedOn: '2026-12-01', weightGrams: 21400 }),
      entry({ kind: 'weight', happenedOn: '2026-08-03', weightGrams: 21100 }),
    ]
    expect(weightComparison(weights, today)).toBe('Davor 21,1 kg am 3. August')
    expect(weightComparison(weights.slice(0, 1), today)).toBe('')

    const heats = [
      entry({ kind: 'heat', happenedOn: '2026-09-14' }),
      entry({ kind: 'heat', happenedOn: '2026-03-10' }),
    ]
    expect(nextHeatText(heats, today)).toBe('Nächste etwa im März')
    expect(nextHeatText(heats.slice(0, 1), today)).toBe('')
    expect(nextHeatText(heats, new Date('2027-06-01T10:00:00.000Z'))).toBe('')
    expect(nextHeatText([], today)).toBe('')
  })

  it('beschriftet Einträge', () => {
    const vet = entry({ kind: 'vet', happenedOn: '2026-12-17', time: '10:30', note: 'Pfote' })
    expect(entryTitle(vet, today)).toBe('Tierarzt')
    expect(entryTitle({ ...vet, title: 'Impfung' }, today)).toBe('Impfung')
    expect(entrySubtitle(vet, today)).toBe('17. Dezember, 10:30 Uhr · Pfote')

    const medication = entry({
      kind: 'medication',
      happenedOn: '2026-12-01',
      title: 'Schmerzmittel',
    })
    expect(entryTitle(medication, today)).toBe('Schmerzmittel')
    expect(entryTitle({ ...medication, title: null }, today)).toBe('Medikamente')
    expect(entrySubtitle(medication, today)).toBe('seit 1. Dezember')
    expect(entrySubtitle({ ...medication, until: '2026-12-20', note: 'morgens' }, today)).toBe(
      'seit 1. Dezember, bis 20. Dezember · morgens',
    )

    const weight = entry({ kind: 'weight', happenedOn: '2026-12-01', weightGrams: 21400 })
    expect(entryTitle(weight, today)).toBe('21,4 kg')
    expect(entryTitle({ ...weight, weightGrams: null }, today)).toBe('Gewicht')
    expect(entrySubtitle(weight, today)).toBe('1. Dezember')

    const heat = entry({ kind: 'heat', happenedOn: '2026-09-14' })
    expect(entryTitle(heat, today)).toBe('Ab 14. September')
    expect(entrySubtitle(heat, today)).toBe('')

    const pain = entry({
      kind: 'pain',
      happenedOn: '2026-12-02',
      title: 'Gehumpelt',
      note: 'vorne links',
    })
    expect(entrySubtitle(pain, today)).toBe('2. Dezember · vorne links')
  })

  it('ordnet in Abschnitte und nennt, was gesendet würde', () => {
    const sections = healthSections([
      entry({ kind: 'pain', happenedOn: '2026-12-02' }),
      entry({ kind: 'vet', happenedOn: '2026-12-17' }),
    ])
    expect(sections.map((section) => section.label)).toEqual([
      'Tierarzt',
      'Schmerzen und Auffälliges',
    ])
    expect(consentText(1)).toContain('gerade 1 Eintrag:')
    expect(consentText(3)).toContain('gerade 3 Einträge:')
  })
})

describe('GesundheitPage', () => {
  it('lädt ein und sagt, wo die Daten bleiben', async () => {
    const { mountApp } = await createHarness()
    const app = await mountApp('/mehr/gesundheit')
    expect(app.find('h1').text()).toBe('Gesundheit')
    expect(app.text()).toContain('Noch nichts eingetragen')
    expect(app.text()).toContain('Gesundheitsdaten bleiben auf diesem Gerät.')
    expect(app.text()).not.toContain('Mit dem Konto abgleichen')
  })

  it('ist von Mehr aus erreichbar', async () => {
    const { mountApp } = await createHarness()
    const app = await mountApp('/mehr')
    expect(app.find('a[href="/mehr/gesundheit"]').text()).toContain('Gesundheit')
  })

  it('legt einen Termin, ein Gewicht und ein Medikament an und zeigt die Übersicht', async () => {
    const { mountApp, layer, dogs } = await createHarness()
    const app = await mountApp('/mehr/gesundheit')

    await click('Eintrag hinzufügen')
    await fill('Worum geht es?', 'Impfung und Pfote ansehen', dialog())
    await fill('Termin am', '2026-12-17', dialog())
    await fill('Uhrzeit', '10:30', dialog())
    await click('Eintrag speichern', dialog())

    await click('Eintrag hinzufügen')
    await click('Gewicht', dialog())
    await click('Eintrag speichern', dialog())
    expect(document.body.textContent).toContain('Trag das Gewicht in Kilo ein')
    await fill('Gewicht', '21,4', dialog())
    await click('Eintrag speichern', dialog())

    await click('Eintrag hinzufügen')
    await click('Medikament', dialog())
    await fill('Medikament', 'Schmerzmittel', dialog())
    await fill('Bis', '2026-12-20', dialog())
    await fill('Notiz', 'morgens', dialog())
    await click('Eintrag speichern', dialog())

    const entries = await layer.healthEntries.listForDog(dogs[0]?.id ?? '')
    expect(entries.map((item) => item.kind).sort()).toEqual(['medication', 'vet', 'weight'])
    expect(app.text()).toContain('Nächster Termin')
    expect(app.text()).toContain('17. Dezember, 10:30 Uhr')
    expect(app.text()).toContain('21,4 kg')
    expect(app.text()).toContain('Schmerzmittel')
    expect(app.text()).toContain('bis 20. Dezember · morgens')
    expect(app.findAll('h2').map((heading) => heading.text())).toEqual([
      'Tierarzt',
      'Medikamente',
      'Gewicht',
      'Wo die Daten bleiben',
    ])
  })

  it('ändert und entfernt einen Eintrag mit Rückweg', async () => {
    const { mountApp, layer, dogs } = await createHarness()
    const dogId = dogs[0]?.id ?? ''
    const pain = await layer.healthEntries.create({
      dogId,
      kind: 'pain',
      title: 'Leicht gehumpelt',
      happenedOn: '2026-12-02',
    })
    const app = await mountApp('/mehr/gesundheit')

    await click('Leicht gehumpelt2. Dezember')
    expect(document.body.textContent).toContain('Eintrag bearbeiten')
    await fill('Notiz', 'vorne links', dialog())
    await click('Eintrag speichern', dialog())
    expect((await layer.healthEntries.byId(pain.id))?.note).toBe('vorne links')

    await click('Leicht gehumpelt2. Dezember · vorne links')
    await click('Eintrag entfernen', dialog())
    expect(app.text()).toContain('Noch nichts eingetragen')
    await click('Rückgängig')
    await settle()
    expect(await layer.healthEntries.listForDog(dogId)).toHaveLength(1)
  })

  it('bietet Läufigkeit nur an, wenn es passt', async () => {
    const { mountApp, layer, dogs } = await createHarness()
    await layer.dogs.update(dogs[0]?.id ?? '', { sex: 'male' })
    await mountApp('/mehr/gesundheit')
    await click('Eintrag hinzufügen')
    expect(dialog().textContent).not.toContain('Läufigkeit')
  })

  it('meldet Fehler beim Speichern ruhig', async () => {
    const { mountApp, layer } = await createHarness()
    await mountApp('/mehr/gesundheit')
    layer.database.table('healthEntries').hook('creating', () => {
      throw new Error('Speicher voll')
    })
    await click('Eintrag hinzufügen')
    await click('Eintrag speichern', dialog())
    expect(document.querySelector('[role="alert"]')?.textContent).toContain(
      'Deine Daten sind noch da.',
    )
  })

  it('gleicht Gesundheit erst nach ausdrücklicher Einwilligung ab', async () => {
    const server = createFakeServer()
    const { mountApp, layer, dogs } = await createHarness({ fetcher: server.device() })
    await layer.account.requestLogin('basti@example.org')
    await layer.account.verify({ email: 'basti@example.org', code: server.code })
    await layer.account.setUpKey(layer.account.newRecoveryCode())
    await layer.healthEntries.create({
      dogId: dogs[0]?.id ?? '',
      kind: 'pain',
      title: 'Leicht gehumpelt',
      happenedOn: '2026-12-02',
    })
    const app = await mountApp('/mehr/gesundheit')

    expect(app.text()).toContain('Mit dem Konto abgleichen')
    expect(await layer.settings.get(healthSyncKey)).not.toBe(true)

    await click('Mit dem Konto abgleichen')
    expect(alertDialog().textContent).toContain('gerade 1 Eintrag')
    expect(alertDialog().textContent).toContain('verschlüsselt')
    await click('Abbrechen', alertDialog())
    expect(await layer.settings.get(healthSyncKey)).not.toBe(true)

    await click('Mit dem Konto abgleichen')
    await click('Einwilligen', alertDialog())
    expect(await layer.settings.get(healthSyncKey)).toBe(true)
    expect(app.find('button[aria-pressed="true"], button[aria-checked="true"]').exists()).toBe(true)

    await click('Mit dem Konto abgleichen')
    expect(await layer.settings.get(healthSyncKey)).toBe(false)
    expect(app.text()).toContain('Neue Einträge bleiben ab jetzt auf diesem Gerät')
    expect(app.text()).not.toContain('Im Konto löschen')
  })

  it('fragt beim Widerruf, ob die Einträge im Konto bleiben oder gelöscht werden', async () => {
    const server = createFakeServer()
    const { mountApp, layer, dogs } = await createHarness({ fetcher: server.device() })
    await layer.account.requestLogin('basti@example.org')
    await layer.account.verify({ email: 'basti@example.org', code: server.code })
    await layer.account.setUpKey(layer.account.newRecoveryCode())
    await layer.healthEntries.create({
      dogId: dogs[0]?.id ?? '',
      kind: 'pain',
      title: 'Leicht gehumpelt',
      happenedOn: '2026-12-02',
    })
    await layer.settings.set(healthSyncKey, true)
    await layer.account.sync()
    const onServer = (): number =>
      server.recordsOf('basti@example.org').filter((record) => record.table === 'healthEntries')
        .length
    expect(onServer()).toBe(1)
    const app = await mountApp('/mehr/gesundheit')

    await click('Mit dem Konto abgleichen')
    expect(alertDialog().textContent).toContain('1 Eintrag liegt schon verschlüsselt')
    await click('Abbrechen', alertDialog())
    expect(await layer.settings.get(healthSyncKey)).toBe(true)

    await click('Mit dem Konto abgleichen')
    await click('Im Konto behalten', alertDialog())
    await settle()
    expect(await layer.settings.get(healthSyncKey)).toBe(false)
    expect(onServer()).toBe(1)
    expect(app.text()).toContain('1 Eintrag liegt noch verschlüsselt in deinem Konto.')

    server.offline = true
    await click('Im Konto löschen')
    await settle()
    expect(app.text()).toContain('Das Löschen im Konto hat nicht geklappt')
    server.offline = false
    await click('Im Konto löschen')
    await settle()
    expect(onServer()).toBe(0)
    expect(app.text()).not.toContain('Das Löschen im Konto hat nicht geklappt')
    expect(app.text()).not.toContain('noch verschlüsselt in deinem Konto')

    await click('Mit dem Konto abgleichen')
    await click('Einwilligen', alertDialog())
    await layer.account.sync()
    expect(onServer()).toBe(1)
    await settle()
    await click('Mit dem Konto abgleichen')
    await click('Im Konto löschen', alertDialog())
    await settle()
    expect(await layer.settings.get(healthSyncKey)).toBe(false)
    expect(onServer()).toBe(0)
    expect(document.body.textContent).toContain('Leicht gehumpelt')
  })
})
