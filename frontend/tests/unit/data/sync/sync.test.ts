import { describe, expect, it, vi } from 'vitest'
import {
  ApiError,
  KeyAlreadyExistsError,
  NotReadyToSyncError,
  OfflineError,
  WrongRecoveryCodeError,
} from '@/data'
import type { DataLayer } from '@/data'
import { ApiClient, UnexpectedResponseError } from '@/data/sync/api'
import { createKeyBundle, encryptPayload } from '@/data/sync/crypto'
import { compareVersions, healthSyncKey } from '@/data/sync/engine'
import { createTestClock, nextValue, openTestLayer } from '../helpers'
import type { TestClock } from '../helpers'
import { createFakeServer } from './fakeServer'
import type { FakeServer } from './fakeServer'

const email = 'basti@example.org'

interface Device {
  layer: DataLayer
  time: TestClock
}

async function device(server: FakeServer, now = '2026-12-10T08:00:00.000Z'): Promise<Device> {
  const time = createTestClock(now)
  const layer = await openTestLayer({ clock: time.clock, fetcher: server.device() })
  return { layer, time }
}

async function keyOf(layer: DataLayer): Promise<CryptoKey> {
  const row = await layer.database
    .table<{ value: { key: CryptoKey } }, string>('syncState')
    .get('dataKey')
  if (!row) {
    throw new Error('Kein Schlüssel auf dem Gerät')
  }
  return row.value.key
}

async function signIn(server: FakeServer, target: Device, address = email): Promise<void> {
  await target.layer.account.requestLogin(address)
  await target.layer.account.verify({ email: address, code: server.code })
}

async function firstDevice(server: FakeServer): Promise<Device & { recoveryCode: string }> {
  const first = await device(server)
  await signIn(server, first)
  const recoveryCode = first.layer.account.newRecoveryCode()
  await first.layer.account.setUpKey(recoveryCode)
  return { ...first, recoveryCode }
}

async function secondDevice(server: FakeServer, recoveryCode: string): Promise<Device> {
  const second = await device(server, '2026-12-10T09:00:00.000Z')
  await signIn(server, second)
  await second.layer.account.unlock(recoveryCode)
  return second
}

describe('Konto', () => {
  it('führt von abgemeldet über den Schlüssel bis bereit', async () => {
    const server = createFakeServer()
    const { layer } = await device(server)
    expect(await layer.account.state()).toEqual({
      status: 'signedOut',
      email: '',
      admin: false,
      lastSyncAt: null,
    })
    await expect(layer.account.sync()).rejects.toBeInstanceOf(NotReadyToSyncError)

    await layer.account.requestLogin(email)
    await expect(layer.account.verify({ email, code: '000000' })).rejects.toMatchObject({
      status: 401,
      detail: 'Der Code passt nicht oder ist abgelaufen. Fordere einfach einen neuen an.',
    })
    expect((await layer.account.verify({ token: server.tokenFor(email) })).status).toBe('needsKey')
    await expect(layer.account.sync()).rejects.toBeInstanceOf(NotReadyToSyncError)
    await expect(layer.account.unlock('egal')).rejects.toBeInstanceOf(WrongRecoveryCodeError)

    await layer.account.setUpKey(layer.account.newRecoveryCode())
    expect(await nextValue(layer.account.watchState())).toMatchObject({ status: 'ready', email })
  })

  it('verlangt auf dem zweiten Gerät den Wiederherstellungscode', async () => {
    const server = createFakeServer()
    server.adminEmails = [email]
    const first = await firstDevice(server)
    const second = await device(server)
    await signIn(server, second)

    expect(await second.layer.account.state()).toMatchObject({ status: 'locked', admin: true })
    await expect(
      second.layer.account.unlock(second.layer.account.newRecoveryCode()),
    ).rejects.toBeInstanceOf(WrongRecoveryCodeError)
    expect((await second.layer.account.state()).status).toBe('locked')
    await second.layer.account.unlock(first.recoveryCode)
    expect((await second.layer.account.state()).status).toBe('ready')
  })

  it('merkt, wenn ein anderes Gerät den Schlüssel zuerst angelegt hat', async () => {
    const server = createFakeServer()
    const slow = await device(server)
    await signIn(server, slow)
    await firstDevice(server)

    await expect(
      slow.layer.account.setUpKey(slow.layer.account.newRecoveryCode()),
    ).rejects.toBeInstanceOf(KeyAlreadyExistsError)
    expect((await slow.layer.account.state()).status).toBe('locked')
  })

  it('meldet ab, auch ohne Netz, und braucht danach keinen Code für dasselbe Konto', async () => {
    const server = createFakeServer()
    const { layer } = await firstDevice(server)
    server.offline = true
    await expect(layer.account.logout()).rejects.toBeInstanceOf(OfflineError)
    expect((await layer.account.state()).status).toBe('signedOut')

    server.offline = false
    await layer.account.requestLogin(email)
    expect((await layer.account.verify({ email, code: server.code })).status).toBe('ready')
    await layer.account.logout()
    expect((await layer.account.state()).status).toBe('signedOut')
  })

  it('löscht das Konto auf dem Server und lässt die Einträge auf dem Gerät', async () => {
    const server = createFakeServer()
    const { layer } = await firstDevice(server)
    const dog = await layer.dogs.create({ name: 'Bruno' })
    await layer.account.sync()

    server.offline = true
    await expect(layer.account.deleteAccount()).rejects.toBeInstanceOf(OfflineError)
    expect((await layer.account.state()).status).toBe('ready')
    server.offline = false
    await layer.account.deleteAccount()

    expect(server.hasAccount(email)).toBe(false)
    expect((await layer.account.state()).status).toBe('signedOut')
    expect(await layer.database.table('syncState').count()).toBe(0)
    expect(await layer.dogs.byId(dog.id)).toMatchObject({ name: 'Bruno' })
  })
})

describe('Abgleich', () => {
  it('bringt Einträge verschlüsselt auf ein zweites Gerät und Änderungen zurück', async () => {
    const server = createFakeServer()
    const first = await firstDevice(server)
    const dog = await first.layer.dogs.create({ name: 'Bruno' })
    await first.layer.notes.create({ walkId: dog.id, text: 'Tierarzt am Montag' })
    expect(await nextValue(first.layer.account.watchPending())).toBe(2)

    expect(await first.layer.account.sync()).toEqual({ pulled: 0, pushed: 2, skipped: 0 })
    expect(await nextValue(first.layer.account.watchPending())).toBe(0)
    expect((await first.layer.dogs.byId(dog.id))?.dirty).toBe(false)
    expect((await first.layer.account.state()).lastSyncAt).toBe('2026-12-10T08:00:00.000Z')

    const sent = server.requests.map((request) => request.body).join('\n')
    expect(sent).not.toContain('Bruno')
    expect(sent).not.toContain('Tierarzt')
    expect(sent).not.toContain(first.recoveryCode.replaceAll(' ', ''))
    expect(
      server
        .recordsOf(email)
        .map((record) => record.table)
        .sort(),
    ).toEqual(['dogs', 'notes'])

    const second = await secondDevice(server, first.recoveryCode)
    expect(await second.layer.account.sync()).toEqual({ pulled: 2, pushed: 0, skipped: 0 })
    expect(await second.layer.dogs.byId(dog.id)).toMatchObject({
      name: 'Bruno',
      dirty: false,
      rev: 1,
      deviceId: first.layer.deviceId,
    })

    await second.layer.dogs.update(dog.id, { name: 'Bruno der Große' })
    await second.layer.account.sync()
    expect(await first.layer.account.sync()).toMatchObject({ pulled: 1, pushed: 0 })
    expect((await first.layer.dogs.byId(dog.id))?.name).toBe('Bruno der Große')
    expect(await first.layer.account.sync()).toEqual({ pulled: 0, pushed: 0, skipped: 0 })
  })

  it('übernimmt beim ersten Abgleich alles, was schon auf dem Gerät liegt', async () => {
    const server = createFakeServer()
    const first = await device(server)
    const dog = await first.layer.dogs.create({ name: 'Bruno' })
    await first.layer.settings.set('device.lastBackupAt', '2026-12-01T00:00:00.000Z')
    await first.layer.settings.set('weekStart', 'monday')
    await first.layer.database.table('dogs').update(dog.id, { dirty: 0, rev: 7 })
    const builtIn = (await first.layer.tags.list())[0]
    expect(builtIn).toBeDefined()
    await signIn(server, first)
    await first.layer.account.setUpKey(first.layer.account.newRecoveryCode())

    expect(await first.layer.account.sync()).toMatchObject({ pushed: 2 })
    expect(
      server
        .recordsOf(email)
        .map((record) => record.table)
        .sort(),
    ).toEqual(['dogs', 'settings'])

    await first.layer.tags.softDelete(builtIn?.id ?? '')
    await first.layer.account.sync()
    expect(server.recordsOf(email).filter((record) => record.table === 'tags')).toMatchObject([
      { id: builtIn?.id, deleted: true },
    ])
  })

  it('lässt bei zwei Änderungen die neuere gewinnen, auf beiden Geräten', async () => {
    const server = createFakeServer()
    const first = await firstDevice(server)
    const dog = await first.layer.dogs.create({ name: 'Bruno' })
    await first.layer.account.sync()
    const second = await secondDevice(server, first.recoveryCode)
    await second.layer.account.sync()

    first.time.set('2026-12-10T10:00:00.000Z')
    await first.layer.dogs.update(dog.id, { name: 'Älter' })
    second.time.set('2026-12-10T11:00:00.000Z')
    await second.layer.dogs.update(dog.id, { name: 'Neuer' })

    await second.layer.account.sync()
    expect(await first.layer.account.sync()).toMatchObject({ pulled: 1, pushed: 0 })
    await second.layer.account.sync()
    expect((await first.layer.dogs.byId(dog.id))?.name).toBe('Neuer')
    expect((await second.layer.dogs.byId(dog.id))?.name).toBe('Neuer')
    expect(await nextValue(first.layer.account.watchPending())).toBe(0)
  })

  it('behält die lokale Fassung, wenn sie neuer ist als die vom Server', async () => {
    const server = createFakeServer()
    const first = await firstDevice(server)
    const dog = await first.layer.dogs.create({ name: 'Bruno' })
    await first.layer.account.sync()
    const second = await secondDevice(server, first.recoveryCode)
    await second.layer.account.sync()

    second.time.set('2026-12-10T10:00:00.000Z')
    await second.layer.dogs.update(dog.id, { name: 'Vom zweiten Gerät' })
    await second.layer.account.sync()
    first.time.set('2026-12-10T11:00:00.000Z')
    await first.layer.dogs.update(dog.id, { name: 'Lokal neuer' })

    expect(await first.layer.account.sync()).toMatchObject({ pulled: 0, pushed: 1 })
    expect((await first.layer.dogs.byId(dog.id))?.name).toBe('Lokal neuer')
    await second.layer.account.sync()
    expect((await second.layer.dogs.byId(dog.id))?.name).toBe('Lokal neuer')
  })

  it('trägt Löschen und Wiederherstellen weiter', async () => {
    const server = createFakeServer()
    const first = await firstDevice(server)
    const dog = await first.layer.dogs.create({ name: 'Bruno' })
    await first.layer.account.sync()
    const second = await secondDevice(server, first.recoveryCode)
    await second.layer.account.sync()

    first.time.advance(60_000)
    await first.layer.dogs.softDelete(dog.id)
    await first.layer.account.sync()
    await second.layer.account.sync()
    expect(await second.layer.dogs.byId(dog.id)).toBeUndefined()
    expect(server.recordsOf(email)).toMatchObject([{ deleted: true }])

    second.time.advance(120_000)
    await second.layer.dogs.restore(dog.id)
    await second.layer.account.sync()
    await first.layer.account.sync()
    expect((await first.layer.dogs.byId(dog.id))?.name).toBe('Bruno')
  })

  it('führt dieselbe Einstellung von zwei Geräten zu einer zusammen', async () => {
    const server = createFakeServer()
    const first = await firstDevice(server)
    await first.layer.settings.set('weekStart', 'monday')
    const second = await secondDevice(server, first.recoveryCode)
    await second.layer.settings.set('weekStart', 'sunday')

    await first.layer.account.sync()
    await second.layer.account.sync()
    await first.layer.account.sync()
    await second.layer.account.sync()

    for (const { layer } of [first, second]) {
      expect(await layer.settings.get('weekStart')).toBe('sunday')
      expect(
        (await layer.settings.list()).filter((setting) => setting.key === 'weekStart'),
      ).toHaveLength(1)
      expect(await nextValue(layer.account.watchPending())).toBe(0)
    }
  })

  it('schafft viele Einträge in mehreren Paketen', async () => {
    const server = createFakeServer()
    const first = await firstDevice(server)
    const dog = await first.layer.dogs.create({ name: 'Bruno' })
    for (let index = 0; index < 230; index += 1) {
      await first.layer.notes.create({ walkId: dog.id, text: `Notiz ${String(index)}` })
    }

    expect(await first.layer.account.sync()).toMatchObject({ pushed: 231 })
    expect(server.requests.filter((request) => request.path === '/api/sync/push')).toHaveLength(3)

    const second = await secondDevice(server, first.recoveryCode)
    expect(await second.layer.account.sync()).toMatchObject({ pulled: 231 })
    expect(await second.layer.notes.list()).toHaveLength(230)
    expect(
      server.requests.filter((request) => request.path.startsWith('/api/sync/pull')).at(-1)?.path,
    ).toBe('/api/sync/pull?since=200')
  })

  it('überspringt, was es nicht lesen kann oder nicht kennt', async () => {
    const server = createFakeServer()
    const first = await firstDevice(server)
    const other = await createKeyBundle(first.layer.account.newRecoveryCode())
    const envelope = {
      updatedAt: '2026-12-10T08:00:00.000Z',
      deviceId: first.layer.deviceId,
      deleted: false,
    }
    server.inject(email, { ...envelope, table: 'kommtSpaeter', id: 'a', payload: 'x' })
    await expect(first.layer.account.sync()).resolves.toEqual({ pulled: 0, pushed: 0, skipped: 1 })

    server.inject(email, {
      ...envelope,
      table: 'dogs',
      id: 'b',
      payload: await encryptPayload(other.key, { id: 'b' }, 'dogs:b'),
    })
    await expect(first.layer.account.sync()).resolves.toEqual({ pulled: 0, pushed: 0, skipped: 1 })
    server.inject(email, {
      ...envelope,
      table: 'dogs',
      id: 'c',
      payload: await encryptPayload(await keyOf(first.layer), { id: 'c', name: 7 }, 'dogs:c'),
    })
    await expect(first.layer.account.sync()).resolves.toEqual({ pulled: 0, pushed: 0, skipped: 1 })
    expect(await first.layer.dogs.list()).toEqual([])
  })

  it('beendet die Sitzung, wenn der Server sie nicht mehr kennt', async () => {
    const server = createFakeServer()
    const { layer } = await firstDevice(server)
    await layer.dogs.create({ name: 'Bruno' })
    server.signOutEverywhere()

    await expect(layer.account.sync()).rejects.toMatchObject({ status: 401 })
    expect((await layer.account.state()).status).toBe('signedOut')
    expect(await nextValue(layer.account.watchPending())).toBe(1)

    await signIn(server, { layer, time: createTestClock() })
    expect(await layer.account.sync()).toMatchObject({ pushed: 1 })
  })

  it('bleibt bei Fehlern ruhig und versucht es später neu', async () => {
    const server = createFakeServer()
    const { layer } = await firstDevice(server)
    await layer.dogs.create({ name: 'Bruno' })

    server.offline = true
    await expect(layer.account.sync()).rejects.toBeInstanceOf(OfflineError)
    server.offline = false
    server.failWith = 500
    await expect(layer.account.sync()).rejects.toBeInstanceOf(ApiError)
    expect((await layer.account.state()).status).toBe('ready')
    server.failWith = undefined

    const [left, right] = await Promise.all([layer.account.sync(), layer.account.sync()])
    expect(left).toBe(right)
    expect(left).toMatchObject({ pushed: 1 })
  })
})

describe('Gesundheit im Abgleich', () => {
  it('bleibt auf dem Gerät, bis die Einwilligung gesetzt ist, und geht dann verschlüsselt', async () => {
    const server = createFakeServer()
    const first = await firstDevice(server)
    const dog = await first.layer.dogs.create({ name: 'Lotte' })
    const entry = await first.layer.healthEntries.create({
      dogId: dog.id,
      kind: 'medication',
      title: 'Schmerzmittel',
      happenedOn: '2026-12-01',
    })

    expect(await nextValue(first.layer.account.watchPending())).toBe(1)
    expect(await first.layer.account.sync()).toMatchObject({ pushed: 1 })
    expect(server.recordsOf(email).map((record) => record.table)).toEqual(['dogs'])
    expect((await first.layer.healthEntries.byId(entry.id))?.dirty).toBe(true)

    await first.layer.settings.set(healthSyncKey, true)
    expect(await nextValue(first.layer.account.watchPending())).toBe(1)
    expect(await first.layer.account.sync()).toMatchObject({ pushed: 1 })
    expect(
      server
        .recordsOf(email)
        .map((record) => record.table)
        .sort(),
    ).toEqual(['dogs', 'healthEntries'])
    const sent = server.requests.map((request) => request.body).join('\n')
    expect(sent).not.toContain('Schmerzmittel')
    expect(sent).not.toContain('medication')
    expect(sent).not.toContain('2026-12-01')

    const second = await secondDevice(server, first.recoveryCode)
    await second.layer.account.sync()
    expect(await second.layer.healthEntries.byId(entry.id)).toMatchObject({
      title: 'Schmerzmittel',
      kind: 'medication',
    })

    await second.layer.healthEntries.update(entry.id, { title: 'Schmerzmittel abends' })
    expect(await second.layer.account.sync()).toMatchObject({ pushed: 0 })
    await first.layer.settings.set(healthSyncKey, false)
    await first.layer.healthEntries.update(entry.id, { note: 'Nur noch morgens' })
    expect(await first.layer.account.sync()).toMatchObject({ pushed: 0 })
  })
})

describe('Gesundheit im Konto löschen', () => {
  it('löscht nur die Gesundheit auf dem Server und schickt sie nach neuer Einwilligung wieder', async () => {
    const server = createFakeServer()
    const first = await firstDevice(server)
    const dog = await first.layer.dogs.create({ name: 'Lotte' })
    const entry = await first.layer.healthEntries.create({
      dogId: dog.id,
      kind: 'pain',
      title: 'Leicht gehumpelt',
      happenedOn: '2026-12-02',
    })
    const gone = await first.layer.healthEntries.create({
      dogId: dog.id,
      kind: 'weight',
      weightGrams: 21400,
      happenedOn: '2026-12-03',
    })
    await first.layer.healthEntries.softDelete(gone.id)
    expect(await nextValue(first.layer.account.watchHealthOnServer())).toBe(0)

    await first.layer.settings.set(healthSyncKey, true)
    await first.layer.account.sync()
    expect(await nextValue(first.layer.account.watchHealthOnServer())).toBe(2)
    const before = await first.layer.healthEntries.byId(entry.id)

    await first.layer.settings.set(healthSyncKey, false)
    expect(await first.layer.account.forgetHealth()).toBe(2)
    expect(server.recordsOf(email).map((record) => record.table)).toEqual(['dogs'])
    expect(await nextValue(first.layer.account.watchHealthOnServer())).toBe(0)
    expect(await first.layer.healthEntries.byId(entry.id)).toMatchObject({
      title: 'Leicht gehumpelt',
      updatedAt: before?.updatedAt,
      rev: null,
      dirty: true,
    })
    expect(await first.layer.account.sync()).toMatchObject({ pushed: 0 })
    expect(server.recordsOf(email).map((record) => record.table)).toEqual(['dogs'])

    await first.layer.settings.set(healthSyncKey, true)
    expect(await first.layer.account.sync()).toMatchObject({ pushed: 2 })
    expect(await nextValue(first.layer.account.watchHealthOnServer())).toBe(2)
  })

  it('lässt alles, wie es ist, wenn der Server nicht erreichbar ist', async () => {
    const server = createFakeServer()
    const first = await firstDevice(server)
    const dog = await first.layer.dogs.create({ name: 'Lotte' })
    await first.layer.healthEntries.create({
      dogId: dog.id,
      kind: 'pain',
      happenedOn: '2026-12-02',
    })
    await first.layer.settings.set(healthSyncKey, true)
    await first.layer.account.sync()

    server.offline = true
    await expect(first.layer.account.forgetHealth()).rejects.toBeInstanceOf(OfflineError)
    expect(await nextValue(first.layer.account.watchHealthOnServer())).toBe(1)
    server.offline = false
    server.failWith = 200
    await expect(first.layer.account.forgetHealth()).rejects.toBeInstanceOf(UnexpectedResponseError)
  })
})

describe('Fotos im Abgleich', () => {
  it('gehen verschlüsselt mit und kommen auf dem zweiten Gerät an', async () => {
    const server = createFakeServer()
    const first = await firstDevice(server)
    const dog = await first.layer.dogs.create({ name: 'Lotte' })
    const bytes = new Uint8Array(150_000).fill(7).buffer
    expect(await first.layer.dogPhotos.set({ dogId: dog.id, mimeType: 'image/jpeg', bytes })).toBe(
      true,
    )
    await first.layer.account.sync()

    const stored = server.recordsOf(email).find((record) => record.table === 'photos')
    expect(stored?.payload.length).toBeLessThan(400_000)
    expect(stored?.payload).not.toContain('BwcHBwcH')

    const second = await secondDevice(server, first.recoveryCode)
    await second.layer.account.sync()
    const arrived = await second.layer.dogPhotos.get(dog.id)
    expect(arrived?.mimeType).toBe('image/jpeg')
    expect(arrived?.bytes.byteLength).toBe(150_000)

    second.time.advance(60_000)
    await second.layer.dogPhotos.remove(dog.id)
    await second.layer.account.sync()
    await first.layer.account.sync()
    expect(await first.layer.dogPhotos.get(dog.id)).toBeUndefined()
  })
})

describe('Live Abfragen', () => {
  it('melden auch, was erst nach dem ersten Lesen gelesen wird', async () => {
    const server = createFakeServer()
    const { layer } = await firstDevice(server)
    const states: (string | null)[] = []
    const pending: number[] = []
    const subscriptions = [
      layer.account.watchState().subscribe({ next: (state) => states.push(state.lastSyncAt) }),
      layer.account.watchPending().subscribe({ next: (count) => pending.push(count) }),
    ]
    await vi.waitFor(() => {
      expect(pending).toEqual([0])
    })

    await layer.settings.set('weekStart', 'monday')
    await vi.waitFor(() => {
      expect(pending.at(-1)).toBe(1)
    })
    await layer.account.sync()
    await vi.waitFor(() => {
      expect(states.at(-1)).toBe('2026-12-10T08:00:00.000Z')
      expect(pending.at(-1)).toBe(0)
    })
    for (const subscription of subscriptions) {
      subscription.unsubscribe()
    }
  })
})

describe('compareVersions', () => {
  it('ordnet nach Zeit und dann nach Gerät', () => {
    const base = { updatedAt: '2026-12-10T08:00:00.000Z', deviceId: 'b' }
    expect(compareVersions(base, base)).toBe(0)
    expect(compareVersions(base, { ...base, updatedAt: '2026-12-10T09:00:00.000Z' })).toBe(-1)
    expect(compareVersions({ ...base, updatedAt: '2026-12-10T09:00:00.000Z' }, base)).toBe(1)
    expect(compareVersions(base, { ...base, deviceId: 'c' })).toBe(-1)
    expect(compareVersions(base, { ...base, deviceId: 'a' })).toBe(1)
  })
})

describe('ApiClient', () => {
  it('meldet Antworten, die nicht passen', async () => {
    const client = new ApiClient(() => Promise.resolve(new Response('{"id":1}', { status: 200 })))
    await expect(client.account()).rejects.toBeInstanceOf(UnexpectedResponseError)
    await expect(client.push([])).rejects.toBeInstanceOf(UnexpectedResponseError)
    await expect(client.pull(0)).rejects.toBeInstanceOf(UnexpectedResponseError)
  })

  it('liest die Meldung aus dem Problem und kommt mit Unsinn zurecht', async () => {
    const broken = new ApiClient(() => Promise.resolve(new Response('<html>', { status: 502 })))
    await expect(broken.account()).rejects.toMatchObject({
      status: 502,
      detail: '',
      message: 'Der Server antwortet mit 502.',
    })
    const garbled = new ApiClient(() => Promise.resolve(new Response('<html>', { status: 200 })))
    await expect(garbled.account()).rejects.toBeInstanceOf(UnexpectedResponseError)
  })
})
