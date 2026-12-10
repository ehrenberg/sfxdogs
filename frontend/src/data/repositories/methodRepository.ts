import type { LiveQuery } from './liveQuery'
import { Repository } from './repository'
import type { DefaultsOf, Method } from '../schema/records'

export class MethodRepository extends Repository<'methods'> {
  protected defaults(): DefaultsOf<'methods'> {
    return { source: null, url: null, status: 'wantToTry' }
  }

  async listForTopic(topicId: string): Promise<Method[]> {
    const methods = await this.whereEquals('topicId', topicId)
    return methods.sort((first, second) => first.createdAt.localeCompare(second.createdAt))
  }

  listForTopics(topicIds: readonly string[]): Promise<Method[]> {
    return this.whereAnyOf('topicId', topicIds)
  }

  watchForTopics(topicIds: readonly string[]): LiveQuery<Method[]> {
    return this.observe(() => this.listForTopics(topicIds))
  }

  watchForTopic(topicId: string): LiveQuery<Method[]> {
    return this.observe(() => this.listForTopic(topicId))
  }
}
