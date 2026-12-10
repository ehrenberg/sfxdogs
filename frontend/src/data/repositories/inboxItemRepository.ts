import type { LiveQuery } from './liveQuery'
import { Repository } from './repository'
import type { DefaultsOf, InboxItem } from '../schema/records'

export class InboxItemRepository extends Repository<'inboxItems'> {
  protected defaults(): DefaultsOf<'inboxItems'> {
    return { title: null, receivedAt: this.now() }
  }

  async listNewestFirst(): Promise<InboxItem[]> {
    const items = await this.list()
    return items.sort((first, second) => second.receivedAt.localeCompare(first.receivedAt))
  }

  watchNewestFirst(): LiveQuery<InboxItem[]> {
    return this.observe(() => this.listNewestFirst())
  }
}
