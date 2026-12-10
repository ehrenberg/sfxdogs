import { Repository } from './repository'
import type { WalkTag } from '../schema/records'

export class WalkTagRepository extends Repository<'walkTags'> {
  protected defaults() {
    return {}
  }

  listForWalk(walkId: string): Promise<WalkTag[]> {
    return this.whereEquals('walkId', walkId)
  }

  listForWalks(walkIds: readonly string[]): Promise<WalkTag[]> {
    return this.whereAnyOf('walkId', walkIds)
  }

  setForWalk(walkId: string, tagIds: readonly string[]): Promise<WalkTag[]> {
    return this.transaction(async () => {
      const wanted = new Set(tagIds)
      const kept = new Set<string>()
      for (const current of await this.listForWalk(walkId)) {
        if (wanted.has(current.tagId) && !kept.has(current.tagId)) {
          kept.add(current.tagId)
        } else {
          await this.softDelete(current.id)
        }
      }
      for (const tagId of wanted) {
        if (!kept.has(tagId)) {
          await this.create({ walkId, tagId })
        }
      }
      return this.listForWalk(walkId)
    })
  }
}
