import type { LiveQuery } from './liveQuery'
import { Repository } from './repository'
import type { TimeRange } from './repository'
import type { DefaultsOf, Walk } from '../schema/records'

export class WalkRepository extends Repository<'walks'> {
  protected defaults(): DefaultsOf<'walks'> {
    return { walkedAt: this.now(), managed: 0, avoided: 0, escalated: 0 }
  }

  listForDog(dogId: string, range: TimeRange = {}): Promise<Walk[]> {
    return this.newestFirstInRange('[dogId+walkedAt]', dogId, range)
  }

  watchForDog(dogId: string, range: TimeRange = {}): LiveQuery<Walk[]> {
    return this.observe(() => this.listForDog(dogId, range))
  }
}
