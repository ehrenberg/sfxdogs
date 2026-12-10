import type { LiveQuery } from './liveQuery'
import { Repository } from './repository'
import { dogColors } from '../schema/entities'
import type { CreateInput, DefaultsOf, Dog, DogColor } from '../schema/records'

export class DogRepository extends Repository<'dogs'> {
  protected async defaults(input: CreateInput<'dogs'>): Promise<DefaultsOf<'dogs'>> {
    return {
      color: input.color ?? (await this.nextColor()),
      sex: null,
      born: null,
      archivedAt: null,
    }
  }

  private async nextColor(): Promise<DogColor> {
    const used = new Set((await this.list()).map((dog) => dog.color))
    return dogColors.find((color) => !used.has(color)) ?? dogColors[0]
  }

  async listActive(): Promise<Dog[]> {
    const dogs = await this.list()
    return dogs
      .filter((dog) => dog.archivedAt === null)
      .sort((first, second) => first.createdAt.localeCompare(second.createdAt))
  }

  watchActive(): LiveQuery<Dog[]> {
    return this.observe(() => this.listActive())
  }

  archive(id: string): Promise<Dog> {
    return this.update(id, { archivedAt: this.now() })
  }

  unarchive(id: string): Promise<Dog> {
    return this.update(id, { archivedAt: null })
  }
}
