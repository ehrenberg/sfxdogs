import { describe, expect, it } from 'vitest'
import { ageInYears, ageText, describeDog, parseBirthYear } from '@/features/hunde/domain/dogText'
import { fitInto, preparePhoto, resizeInBrowser } from '@/features/hunde/domain/photo'
import { useDogsStore } from '@/features/hunde/store'
import { buttonNamed, chooseFile, click, createHarness, fill, settle } from '../harness'

const today = new Date(2026, 11, 8)

describe('dogText', () => {
  it('rechnet das Alter aus Jahr oder Monat', () => {
    expect(ageInYears('2022', today)).toBe(4)
    expect(ageInYears('2022-12', today)).toBe(4)
    expect(ageInYears('2023-01', new Date(2026, 0, 1))).toBe(3)
    expect(ageInYears('2022-12', new Date(2026, 10, 1))).toBe(3)
    expect(ageInYears('2030', today)).toBe(0)
  })

  it('schreibt das Alter in Worten', () => {
    expect(ageText('2026', today)).toBe('noch kein Jahr alt')
    expect(ageText('2025', today)).toBe('1 Jahr')
    expect(ageText('2022', today)).toBe('4 Jahre')
  })

  it('beschreibt einen Hund mit dem, was bekannt ist', () => {
    expect(describeDog({ sex: 'male', born: '2022' }, today)).toBe('Rüde, 4 Jahre')
    expect(describeDog({ sex: 'female', born: null }, today)).toBe('Hündin')
    expect(describeDog({ sex: null, born: null }, today)).toBe('')
  })

  it('prüft das Geburtsjahr', () => {
    expect(parseBirthYear('', today)).toBeNull()
    expect(parseBirthYear(' 2021 ', today)).toBe('2021')
    expect(parseBirthYear('2', today)).toBe('2024')
    expect(parseBirthYear('0', today)).toBe('2026')
    expect(parseBirthYear('30', today)).toBe('1996')
    expect(parseBirthYear('31', today)).toBeUndefined()
    expect(parseBirthYear('202', today)).toBeUndefined()
    expect(parseBirthYear('zwei', today)).toBeUndefined()
    expect(parseBirthYear('2027', today)).toBeUndefined()
    expect(parseBirthYear('1990', today)).toBeUndefined()
  })
})

describe('photo', () => {
  it('verkleinert nur, was zu groß ist', () => {
    expect(fitInto(2000, 1000, 512)).toEqual([512, 256])
    expect(fitInto(300, 200, 512)).toEqual([300, 200])
    expect(fitInto(0, 0, 512)).toEqual([1, 1])
  })

  it('nimmt nur Bilder an', async () => {
    const text = new File(['x'], 'notiz.txt', { type: 'text/plain' })
    expect(await preparePhoto(text)).toBeUndefined()
  })

  it('liefert die Bytes des verkleinerten Bildes', async () => {
    const image = new File(['abc'], 'bruno.png', { type: 'image/png' })
    const prepared = await preparePhoto(image, () =>
      Promise.resolve(new Blob(['klein'], { type: 'image/jpeg' })),
    )
    expect(prepared?.mimeType).toBe('image/jpeg')
    expect(prepared?.bytes.byteLength).toBe(5)
  })

  it('gibt auf, wenn das Bild leer, zu groß oder nicht lesbar ist', async () => {
    const image = new File(['abc'], 'bruno.png', { type: 'image/png' })
    expect(await preparePhoto(image, () => Promise.resolve(new Blob([])))).toBeUndefined()
    expect(
      await preparePhoto(image, () => Promise.resolve(new Blob([new Uint8Array(2_000_001)]))),
    ).toBeUndefined()
    expect(await preparePhoto(image, () => Promise.reject(new Error('kaputt')))).toBeUndefined()
    expect(await preparePhoto(image, resizeInBrowser)).toBeUndefined()
  })
})

describe('useDogsStore', () => {
  it('führt aktive und archivierte Hunde und merkt sich die Wahl', async () => {
    const { layer, dogs: created } = await createHarness({ dogs: ['Bruno', 'Lotte'] })
    const store = useDogsStore()
    await store.whenLoaded()
    await store.whenLoaded()
    expect(store.dogs.map((dog) => dog.name)).toEqual(['Bruno', 'Lotte'])
    expect(store.currentDog?.name).toBe('Bruno')

    await store.select(created[1]?.id ?? '')
    await settle()
    expect(store.currentDogId).toBe(created[1]?.id)
    expect(await layer.settings.get('device.currentDog')).toBe(created[1]?.id)

    await store.archive(created[1]?.id ?? '')
    await settle()
    expect(store.archivedDogs.map((dog) => dog.name)).toEqual(['Lotte'])
    expect(store.currentDog?.name).toBe('Bruno')
    await store.unarchive(created[1]?.id ?? '')
    await settle()
    expect(store.archivedDogs).toEqual([])
  })

  it('legt Hunde mit Foto an, ändert und entfernt das Foto', async () => {
    await createHarness({ dogs: [] })
    const store = useDogsStore()
    const photo = { mimeType: 'image/jpeg', bytes: new Uint8Array([1, 2]).buffer }
    const dog = await store.add({ name: 'Mila', born: '2021', sex: 'female' }, photo)
    await settle()
    expect(store.currentDogId).toBe(dog.id)
    expect(store.photoUrls[dog.id]).toMatch(/^blob:/)

    await store.change(dog.id, { name: 'Mila Maus', born: null, sex: null })
    expect(await store.setPhoto(dog.id, photo)).toBe(true)
    await settle()
    expect(store.dogs[0]?.name).toBe('Mila Maus')
    await store.removePhoto(dog.id)
    await settle()
    expect(store.photoUrls[dog.id]).toBeUndefined()
  })
})

describe('Onboarding', () => {
  it('führt ohne Hund zum Willkommen und mit Hund davon weg', async () => {
    const empty = await createHarness({ dogs: [] })
    const app = await empty.mountApp('/erste-male')
    expect(empty.router.currentRoute.value.path).toBe('/willkommen')
    expect(app.find('h1').text()).toBe('Schön, dass ihr da seid')
    await empty.router.push('/mehr/datenschutz')
    expect(empty.router.currentRoute.value.name).toBe('datenschutz')

    const filled = await createHarness()
    await filled.mountApp('/willkommen/hund')
    expect(filled.router.currentRoute.value.path).toBe('/')
  })

  it('nimmt beim ersten Hund auch das Alter statt des Jahres', async () => {
    const { mountApp, router, layer } = await createHarness({ dogs: [] })
    await mountApp('/willkommen/hund')
    await fill('Name', 'Mila')
    await fill('Geburtsjahr oder Alter', '2')
    await click('Weiter')
    expect(router.currentRoute.value.path).toBe('/')
    expect((await layer.dogs.listActive())[0]?.born).toBe('2024')
  })

  it('legt den ersten Hund mit Themen an und zeigt dann Heute', async () => {
    const { mountApp, router, layer } = await createHarness({ dogs: [] })
    const app = await mountApp('/willkommen')
    await click('Los geht’s')
    expect(router.currentRoute.value.path).toBe('/willkommen/hund')

    await click('Weiter')
    expect(app.text()).toContain('Wie heißt dein Hund? Ein Name reicht.')
    expect(app.find('[role="alert"]').text()).toContain('Fast geschafft. Wie heißt dein Hund?')
    expect(document.activeElement?.getAttribute('aria-invalid')).toBe('true')
    await fill('Name', '  Bruno ')
    await fill('Geburtsjahr oder Alter', '202')
    await click('Weiter')
    expect(app.find('[role="alert"]').text()).toContain('Schreib das Geburtsjahr, etwa 2021')
    expect(document.activeElement).toBe(
      app.findAll('input').find((input) => input.element.value === '202')?.element,
    )

    await fill('Geburtsjahr oder Alter', '2022')
    await click('Rüde')
    await click('Jogger')
    await click('Geräusche')
    await click('Weiter')

    expect(router.currentRoute.value.path).toBe('/')
    expect(app.find('h1').text()).toBe('Heute mit Bruno')
    const [dog] = await layer.dogs.list()
    expect(dog).toMatchObject({ name: 'Bruno', born: '2022', sex: 'male' })
    const topics = await layer.topics.listForDog(dog?.id ?? '')
    expect(topics.map((topic) => topic.title).sort()).toEqual(['Geräusche', 'Jogger'])
  })

  it('sagt ruhig Bescheid, wenn das Speichern scheitert', async () => {
    const { mountApp, layer } = await createHarness({ dogs: [] })
    const app = await mountApp('/willkommen/hund')
    await fill('Name', 'Bruno')
    layer.database.table('dogs').hook('creating', () => {
      throw new Error('Speicher voll')
    })
    await click('Weiter')
    expect(app.find('[role="alert"]').text()).toBe(
      'Das hat nicht geklappt. Deine Daten sind noch da. Versuch es gleich nochmal.',
    )
  })
})

describe('HundePage', () => {
  it('zeigt die Hunde mit Beschreibung und markiert den aktiven', async () => {
    const { mountApp, layer, dogs } = await createHarness({ dogs: ['Bruno', 'Lotte'] })
    await layer.dogs.update(dogs[0]?.id ?? '', { sex: 'male', born: '2022' })
    const app = await mountApp('/mehr/hunde')
    const cards = app.findAll('.hunde__dog')
    expect(cards).toHaveLength(2)
    expect(cards[0]?.text()).toContain('Rüde, 4 Jahre')
    expect(cards[0]?.text()).toContain('Aktiv')
    expect(cards[1]?.text()).not.toContain('Aktiv')
  })

  it('legt über das Blatt einen Hund an', async () => {
    const { mountApp, layer, router } = await createHarness()
    const app = await mountApp('/mehr/hunde?neu=1')
    const sheet = document.querySelector('[role="dialog"]')
    expect(sheet?.textContent).toContain('Hund hinzufügen')
    expect(router.currentRoute.value.query).toEqual({})
    await click('Speichern')
    expect(sheet?.textContent).toContain('Wie heißt dein Hund?')
    await fill('Name', 'Lotte')
    await chooseFile(
      document.querySelector('[role="dialog"] input[type="file"]'),
      new File(['x'], 'kein-bild.txt', { type: 'text/plain' }),
    )
    expect(document.body.textContent).toContain('Das Bild konnten wir nicht lesen.')
    buttonNamed('Speichern').closest('form')
    document.querySelector<HTMLFormElement>('#hund-formular')?.requestSubmit()
    await settle()

    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect((await layer.dogs.listActive()).map((dog) => dog.name)).toEqual(['Bruno', 'Lotte'])
    expect(app.text()).toContain('Gespeichert')
    expect(app.findAll('.hunde__dog')[1]?.text()).toContain('Aktiv')
  })

  it('ändert einen Hund', async () => {
    const { mountApp, layer, dogs } = await createHarness()
    await mountApp('/mehr/hunde')
    await click('Bruno bearbeiten')
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain('Bruno bearbeiten')
    await fill('Name', 'Bruno Bär')
    document.querySelector<HTMLFormElement>('#hund-formular')?.requestSubmit()
    await settle()
    expect((await layer.dogs.byId(dogs[0]?.id ?? ''))?.name).toBe('Bruno Bär')
  })

  it('archiviert nach Rückfrage, bietet Rückgängig und holt zurück', async () => {
    const { mountApp, layer } = await createHarness({ dogs: ['Bruno', 'Lotte'] })
    const app = await mountApp('/mehr/hunde')
    await click('Lotte archivieren')
    expect(document.querySelector('[role="alertdialog"]')?.textContent).toContain(
      'Lotte archivieren?',
    )
    await click('Archivieren', document.querySelector('[role="alertdialog"]') ?? document)
    expect((await layer.dogs.listActive()).map((dog) => dog.name)).toEqual(['Bruno'])
    expect(app.text()).toContain('Lotte ist archiviert')
    expect(app.find('[aria-label="Bruno archivieren"]').exists()).toBe(false)

    await click('Rückgängig')
    expect(await layer.dogs.listActive()).toHaveLength(2)

    await click('Lotte archivieren')
    await click('Archivieren', document.querySelector('[role="alertdialog"]') ?? document)
    await click('Lotte zurückholen')
    expect(await layer.dogs.listActive()).toHaveLength(2)
  })
})

describe('TopBar', () => {
  it('wechselt den Hund und führt zum Anlegen', async () => {
    const { mountApp, router, dogs } = await createHarness({ dogs: ['Bruno', 'Lotte'] })
    const app = await mountApp('/')
    await click('Hund wechseln, aktuell Bruno')
    const items = document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')
    items[1]?.click()
    await settle()
    expect(app.find('h1').text()).toBe('Heute mit Lotte')
    expect(useDogsStore().currentDogId).toBe(dogs[1]?.id)

    await click('Hund wechseln, aktuell Lotte')
    document.querySelector<HTMLElement>('[role="menuitem"]')?.click()
    await settle()
    expect(router.currentRoute.value.path).toBe('/mehr/hunde')
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
  })
})
