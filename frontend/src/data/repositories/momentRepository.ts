import type { LiveQuery } from './liveQuery'
import { Repository } from './repository'
import type { TimeRange } from './repository'
import type { DefaultsOf, Moment } from '../schema/records'

export class MomentRepository extends Repository<'moments'> {
  protected defaults(): DefaultsOf<'moments'> {
    return { topicId: null, distanceMeters: null, snack: null, happenedAt: this.now() }
  }

  listForDog(dogId: string, range: TimeRange = {}): Promise<Moment[]> {
    return this.newestFirstInRange('[dogId+happenedAt]', dogId, range)
  }

  watchForDog(dogId: string, range: TimeRange = {}): LiveQuery<Moment[]> {
    return this.observe(() => this.listForDog(dogId, range))
  }

  async listForTopic(topicId: string): Promise<Moment[]> {
    const moments = await this.whereEquals('topicId', topicId)
    return moments.sort((first, second) => second.happenedAt.localeCompare(first.happenedAt))
  }
}
