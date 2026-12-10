import type { Transaction } from 'dexie'
import { toTimestamp } from '../clock'
import { deviceIdKey } from '../repositories/settingRepository'
import { maxPhotoBytes, photoMimeTypes } from '../schema/entities'
import type { StoredRecord } from '../schema/records'
import { toBase64 } from '../sync/encoding'
import { createUuidV7Generator } from '../uuid'

export const legacyPhotoTable = 'dogPhotos'

interface LegacyPhoto {
  dogId: string
  mimeType: string
  bytes: ArrayBuffer
}

export async function movePhotosIntoRecords(transaction: Transaction): Promise<void> {
  const legacy = await transaction.table<LegacyPhoto, string>(legacyPhotoTable).toArray()
  const device = await transaction
    .table<StoredRecord<'settings'>, string>('settings')
    .where('key')
    .equals(deviceIdKey)
    .first()
  const deviceId = device?.value
  if (typeof deviceId !== 'string') {
    return
  }
  const newId = createUuidV7Generator()
  const now = toTimestamp(new Date())
  const photos = transaction.table<StoredRecord<'photos'>, string>('photos')
  for (const photo of legacy) {
    const mimeType = photoMimeTypes.find((allowed) => allowed === photo.mimeType)
    const size = photo.bytes.byteLength
    if (mimeType === undefined || size === 0 || size > maxPhotoBytes) {
      continue
    }
    await photos.put({
      id: newId(),
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      deviceId,
      rev: null,
      dirty: 1,
      dogId: photo.dogId,
      mimeType,
      data: toBase64(new Uint8Array(photo.bytes)),
    })
  }
}
