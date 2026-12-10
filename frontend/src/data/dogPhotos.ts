import { observe } from './repositories/liveQuery'
import type { LiveQuery } from './repositories/liveQuery'
import type { PhotoRepository } from './repositories/photoRepository'
import { maxPhotoBytes, photoMimeTypes } from './schema/entities'
import type { Photo } from './schema/records'
import { fromBase64, toBase64 } from './sync/encoding'

export interface DogPhoto {
  dogId: string
  mimeType: string
  bytes: ArrayBuffer
}

export const dogPhotoMimeTypes = photoMimeTypes
export const maxDogPhotoBytes = maxPhotoBytes

function toDogPhoto(photo: Photo): DogPhoto {
  return { dogId: photo.dogId, mimeType: photo.mimeType, bytes: fromBase64(photo.data).buffer }
}

export class DogPhotoStore {
  constructor(private readonly photos: PhotoRepository) {}

  async get(dogId: string): Promise<DogPhoto | undefined> {
    const [newest] = await this.photos.listForDog(dogId)
    return newest ? toDogPhoto(newest) : undefined
  }

  async list(): Promise<DogPhoto[]> {
    const newest = new Map<string, Photo>()
    for (const photo of await this.photos.list()) {
      const known = newest.get(photo.dogId)
      if (!known || known.updatedAt < photo.updatedAt) {
        newest.set(photo.dogId, photo)
      }
    }
    return [...newest.values()].map(toDogPhoto)
  }

  watchAll(): LiveQuery<DogPhoto[]> {
    return observe(() => this.list())
  }

  async set(photo: DogPhoto): Promise<boolean> {
    const mimeType = dogPhotoMimeTypes.find((allowed) => allowed === photo.mimeType)
    const size = photo.bytes.byteLength
    if (mimeType === undefined || size === 0 || size > maxDogPhotoBytes) {
      return false
    }
    const data = toBase64(new Uint8Array(photo.bytes))
    const [current, ...older] = await this.photos.listForDog(photo.dogId)
    if (current) {
      await this.photos.update(current.id, { mimeType, data })
    } else {
      await this.photos.create({ dogId: photo.dogId, mimeType, data })
    }
    for (const extra of older) {
      await this.photos.softDelete(extra.id)
    }
    return true
  }

  async remove(dogId: string): Promise<void> {
    for (const photo of await this.photos.listForDog(dogId)) {
      await this.photos.softDelete(photo.id)
    }
  }
}
