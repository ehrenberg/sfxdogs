import { describe, expect, it, vi } from 'vitest'
import {
  backupFileName,
  importSummaryText,
  lastBackupText,
  parseBackupText,
} from '@/features/sichern/domain/backup'
import { openTestLayer } from '../data/helpers'
import { chooseFile, click, createHarness } from '../harness'

const now = new Date(2026, 11, 8, 18, 40)

describe('backup', () => {
  it('benennt die Datei nach dem Tag', () => {
    expect(backupFileName(now)).toBe('sfxdogs-sicherung-2026-12-08.json')
  })

  it('liest JSON und gibt bei Unsinn nichts zurück', () => {
    expect(parseBackupText('{"a":1}')).toEqual({ a: 1 })
    expect(parseBackupText('kein json')).toBeUndefined()
  })

  it('sagt, wie lange die letzte Sicherung her ist', () => {
    expect(lastBackupText(null, now)).toBe('Noch keine Sicherung')
    expect(lastBackupText(now.toISOString(), now)).toBe('Zuletzt heute gesichert')
    expect(lastBackupText(new Date(2026, 11, 7, 12).toISOString(), now)).toBe(
      'Zuletzt gestern gesichert',
    )
    expect(lastBackupText(new Date(2026, 10, 26, 12).toISOString(), now)).toBe(
      'Zuletzt vor 12 Tagen gesichert',
    )
  })

  it('fasst den Import zusammen', () => {
    expect(importSummaryText(0, 0)).toBe('Alles aus der Datei war schon da.')
    expect(importSummaryText(1, 0)).toBe('1 Eintrag übernommen.')
    expect(importSummaryText(3, 2)).toBe('5 Einträge übernommen.')
  })
})

describe('SichernPage', () => {
  it('erstellt eine Sicherung als Datei und merkt sich den Zeitpunkt', async () => {
    const { mountApp, layer } = await createHarness()
    const app = await mountApp('/mehr/sichern')
    expect(app.text()).toContain('Noch keine Sicherung')
    const downloads: string[] = []
    const onClick = (event: Event): void => {
      if (event.target instanceof HTMLAnchorElement && event.target.download !== '') {
        event.preventDefault()
        downloads.push(event.target.download)
      }
    }
    document.addEventListener('click', onClick)
    await click('Sicherung erstellen')
    document.removeEventListener('click', onClick)

    expect(downloads).toEqual(['sfxdogs-sicherung-2026-12-08.json'])
    expect(app.text()).toContain('Sicherung erstellt')
    await vi.waitFor(() => {
      expect(app.text()).toContain('Zuletzt heute gesichert')
    })
    expect(await layer.settings.get('device.lastBackupAt')).toBe('2026-12-08T17:40:01.000Z')
  })

  it('meldet ruhig, wenn die Sicherung scheitert', async () => {
    const { mountApp, layer } = await createHarness()
    const app = await mountApp('/mehr/sichern')
    vi.spyOn(layer, 'exportData').mockRejectedValue(new Error('kaputt'))
    await click('Sicherung erstellen')
    expect(app.text()).toContain('Deine Daten sind noch da. Versuch es gleich nochmal.')
  })

  it('spielt eine Sicherung ein und lehnt fremde Dateien ab', async () => {
    const source = await openTestLayer()
    await source.dogs.create({ name: 'Lotte' })
    const backup = JSON.stringify(await source.exportData())
    const { mountApp, layer } = await createHarness()
    const app = await mountApp('/mehr/sichern')
    const input = app.find('input[type="file"]').element

    await chooseFile(input, new File(['kein json'], 'falsch.json', { type: 'application/json' }))
    expect(app.text()).toContain('Diese Datei können wir nicht lesen')
    expect(app.text()).toContain('Deine Daten auf dem Gerät sind unverändert.')

    await chooseFile(input, new File([backup], 'sicherung.json', { type: 'application/json' }))
    expect(app.text()).toContain('Sicherung eingespielt')
    expect(app.text()).toContain('1 Eintrag übernommen.')
    expect((await layer.dogs.listActive()).map((dog) => dog.name)).toEqual(['Bruno', 'Lotte'])

    Object.defineProperty(input, 'files', { value: [], configurable: true })
    input.dispatchEvent(new Event('change'))
    expect(app.text()).toContain('Sicherung eingespielt')
  })

  it('holt im Onboarding eine Sicherung zurück und führt zu Heute', async () => {
    const source = await openTestLayer()
    await source.dogs.create({ name: 'Lotte' })
    const backup = JSON.stringify(await source.exportData())
    const { mountApp, router } = await createHarness({ dogs: [] })
    const app = await mountApp('/willkommen')
    await click('Ich habe schon eine Sicherung')
    expect(router.currentRoute.value.path).toBe('/willkommen/sicherung')
    expect(app.text()).not.toContain('Sicherung erstellen')

    await chooseFile(
      app.find('input[type="file"]').element,
      new File([backup], 'sicherung.json', { type: 'application/json' }),
    )
    await click('Weiter zu Heute')
    expect(router.currentRoute.value.path).toBe('/')
    expect(app.find('h1').text()).toBe('Heute mit Lotte')
  })
})

describe('MehrPage und Datenschutz', () => {
  it('führt zu Hunden, Sicherung, Datenschutz und Impressum', async () => {
    const { mountApp } = await createHarness({ dogs: ['Bruno', 'Lotte'] })
    const app = await mountApp('/mehr')
    const links = app
      .findAll('main a:not(.app-header__home)')
      .map((link) => link.attributes('href'))
    expect(links).toEqual([
      '/mehr/hunde',
      '/mehr/aussehen',
      '/themen',
      '/mehr/gesundheit',
      '/mehr/konto',
      '/mehr/sichern',
      '/mehr/lernen',
      '/mehr/feedback',
      '/mehr/datenschutz',
      'https://bastianswelt.de/impressum',
    ])
    expect(app.text()).toContain('Bruno, Lotte')
    expect(app.text()).toContain('Noch keine Sicherung')
    expect(app.text()).toMatch(/SFX Dogs \d+\.\d+\.\d+/)
  })

  it('erklärt den Datenschutz und verweist auf das Impressum', async () => {
    const { mountApp } = await createHarness()
    const app = await mountApp('/mehr/datenschutz')
    expect(app.find('h1').text()).toBe('Datenschutz')
    expect(app.find('main a[href="https://bastianswelt.de/impressum"]').exists()).toBe(true)
    expect(app.find('main').text()).not.toMatch(/[!–—]/)
    for (const topic of [
      'Ohne Konto',
      'Wir können die Einträge nicht lesen.',
      'Andere Cookies gibt es nicht.',
      'Mini Fragen sind aus, bis du sie einschaltest.',
      'höchstens eine Stunde',
      'netcup GmbH',
      'Deine Rechte',
    ]) {
      expect(app.find('main').text()).toContain(topic)
    }
  })
})
