import type { LiveQuery } from './liveQuery'
import { Repository } from './repository'
import type { DefaultsOf, HealthEntry } from '../schema/records'

export class HealthEntryRepository extends Repository<'healthEntries'> {
  protected defaults(): DefaultsOf<'healthEntries'> {
    return { title: null, note: null, time: null, until: null, weightGrams: null }
  }

  listForDog(dogId: string): Promise<HealthEntry[]> {
    return this.newestFirstInRange('[dogId+happenedOn]', dogId, {})
  }

  watchForDog(dogId: string): LiveQuery<HealthEntry[]> {
    return this.observe(() => this.listForDog(dogId))
  }
}
