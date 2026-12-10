import type Dexie from 'dexie'
import type { Table } from 'dexie'
import { dogPhotoTable } from './db/schemaVersions'
import { observe } from './repositories/liveQuery'
import type { LiveQuery } from './repositories/liveQuery'

export interface DogPhoto {
  dogId: string
  mimeType: string
  bytes: ArrayBuffer
}

export const dogPhotoMimeTypes = ['image/jpeg', 'image/png', 'image/webp'] as const
export const maxDogPhotoBytes = 2_000_000

export class DogPhotoStore {
  constructor(private readonly database: Dexie) {}

  private get table(): Table<DogPhoto, string> {
    return this.database.table(dogPhotoTable)
  }

  get(dogId: string): Promise<DogPhoto | undefined> {
    return this.table.get(dogId)
  }

  list(): Promise<DogPhoto[]> {
    return this.table.toArray()
  }

  watchAll(): LiveQuery<DogPhoto[]> {
    return observe(() => this.list())
  }

  async set(photo: DogPhoto): Promise<boolean> {
    const allowed = dogPhotoMimeTypes.some((mimeType) => mimeType === photo.mimeType)
    if (!allowed || photo.bytes.byteLength === 0 || photo.bytes.byteLength > maxDogPhotoBytes) {
      return false
    }
    await this.table.put(photo)
    return true
  }

  async remove(dogId: string): Promise<void> {
    await this.table.delete(dogId)
  }
}
