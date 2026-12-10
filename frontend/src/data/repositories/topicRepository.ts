import type { LiveQuery } from './liveQuery'
import { Repository } from './repository'
import type { DefaultsOf, Topic, TopicStatus } from '../schema/records'

export class TopicRepository extends Repository<'topics'> {
  protected defaults(): DefaultsOf<'topics'> {
    return { place: null, status: 'open', statusChangedAt: this.now() }
  }

  async listForDog(dogId: string): Promise<Topic[]> {
    const topics = await this.whereEquals('dogId', dogId)
    return topics.sort((first, second) => first.createdAt.localeCompare(second.createdAt))
  }

  watchForDog(dogId: string): LiveQuery<Topic[]> {
    return this.observe(() => this.listForDog(dogId))
  }

  setStatus(id: string, status: TopicStatus): Promise<Topic> {
    return this.update(id, { status, statusChangedAt: this.now() })
  }
}
