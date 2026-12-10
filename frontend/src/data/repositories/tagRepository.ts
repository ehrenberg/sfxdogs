import type { LiveQuery } from './liveQuery'
import { Repository } from './repository'
import type { DefaultsOf, Tag } from '../schema/records'

export class TagRepository extends Repository<'tags'> {
  protected defaults(): DefaultsOf<'tags'> {
    return { builtIn: false }
  }

  async listOrdered(): Promise<Tag[]> {
    const tags = await this.list()
    return tags.sort((first, second) => first.id.localeCompare(second.id))
  }

  watchOrdered(): LiveQuery<Tag[]> {
    return this.observe(() => this.listOrdered())
  }
}
