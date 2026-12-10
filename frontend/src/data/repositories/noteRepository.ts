import { Repository } from './repository'
import type { Note } from '../schema/records'

export class NoteRepository extends Repository<'notes'> {
  protected defaults() {
    return {}
  }

  async forWalk(walkId: string): Promise<Note | undefined> {
    const notes = await this.whereEquals('walkId', walkId)
    return notes[0]
  }

  listForWalks(walkIds: readonly string[]): Promise<Note[]> {
    return this.whereAnyOf('walkId', walkIds)
  }

  setForWalk(walkId: string, text: string): Promise<Note | undefined> {
    return this.transaction(async () => {
      const trimmed = text.trim()
      const existing = await this.forWalk(walkId)
      if (trimmed === '') {
        if (existing) {
          await this.softDelete(existing.id)
        }
        return undefined
      }
      if (!existing) {
        return this.create({ walkId, text: trimmed })
      }
      return existing.text === trimmed ? existing : this.update(existing.id, { text: trimmed })
    })
  }
}
