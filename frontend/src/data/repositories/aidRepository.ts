import type { LiveQuery } from './liveQuery'
import { Repository } from './repository'
import type { Aid, DefaultsOf } from '../schema/records'

export class AidRepository extends Repository<'aids'> {
  protected defaults(): DefaultsOf<'aids'> {
    return { rating: null, note: null }
  }

  async listForDog(dogId: string): Promise<Aid[]> {
    const aids = await this.whereEquals('dogId', dogId)
    return aids.sort((first, second) => first.name.localeCompare(second.name, 'de'))
  }

  watchForDog(dogId: string): LiveQuery<Aid[]> {
    return this.observe(() => this.listForDog(dogId))
  }
}
