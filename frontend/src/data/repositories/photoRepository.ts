import { Repository } from './repository'
import type { Photo } from '../schema/records'

export class PhotoRepository extends Repository<'photos'> {
  protected defaults() {
    return {}
  }

  async listForDog(dogId: string): Promise<Photo[]> {
    const photos = await this.whereEquals('dogId', dogId)
    return photos.sort((first, second) => second.updatedAt.localeCompare(first.updatedAt))
  }
}
