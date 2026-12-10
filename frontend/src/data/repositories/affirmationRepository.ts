import { Repository } from './repository'
import type { Affirmation, DefaultsOf } from '../schema/records'

export class AffirmationRepository extends Repository<'affirmations'> {
  protected defaults(): DefaultsOf<'affirmations'> {
    return { builtIn: false }
  }

  async listOrdered(): Promise<Affirmation[]> {
    const affirmations = await this.list()
    return affirmations.sort((first, second) => first.id.localeCompare(second.id))
  }
}
