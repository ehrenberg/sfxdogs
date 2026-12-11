import { Repository } from './repository'
import type { DogLook, DogLookTraits } from '../schema/records'

export class DogLookRepository extends Repository<'dogLooks'> {
  protected defaults() {
    return {}
  }

  async listForDog(dogId: string): Promise<DogLook[]> {
    const looks = await this.whereEquals('dogId', dogId)
    return looks.sort((first, second) => second.updatedAt.localeCompare(first.updatedAt))
  }

  async forDog(dogId: string): Promise<DogLook | undefined> {
    const [newest] = await this.listForDog(dogId)
    return newest
  }

  async setForDog(dogId: string, traits: DogLookTraits): Promise<DogLook> {
    const [current, ...older] = await this.listForDog(dogId)
    for (const extra of older) {
      await this.softDelete(extra.id)
    }
    return current ? this.update(current.id, traits) : this.create({ dogId, ...traits })
  }
}
