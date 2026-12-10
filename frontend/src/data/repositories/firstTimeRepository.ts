import { toLocalDate } from '../clock'
import type { LiveQuery } from './liveQuery'
import { Repository } from './repository'
import type { DefaultsOf, FirstTime } from '../schema/records'

export class FirstTimeRepository extends Repository<'firstTimes'> {
  protected defaults(): DefaultsOf<'firstTimes'> {
    return {
      happenedOn: toLocalDate(this.context.clock()),
      category: 'training',
      note: null,
      noteColor: 'yellow',
      momentId: null,
    }
  }

  listForDog(dogId: string): Promise<FirstTime[]> {
    return this.newestFirstInRange('[dogId+happenedOn]', dogId, {})
  }

  watchForDog(dogId: string): LiveQuery<FirstTime[]> {
    return this.observe(() => this.listForDog(dogId))
  }
}
