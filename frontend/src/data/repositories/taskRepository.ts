import { maxActiveTasksPerDog, RuleViolationError } from '../errors'
import type { LiveQuery } from './liveQuery'
import { Repository } from './repository'
import type { ContractRecord, CreateInput, DefaultsOf, Task } from '../schema/records'

export class TaskRepository extends Repository<'tasks'> {
  protected async defaults(input: CreateInput<'tasks'>): Promise<DefaultsOf<'tasks'>> {
    const siblings = await this.listForDog(input.dogId)
    const lastPosition = siblings.reduce((highest, task) => Math.max(highest, task.position), -1)
    return { topicId: null, methodId: null, active: true, position: lastPosition + 1 }
  }

  protected override async checkRules(next: ContractRecord<'tasks'>): Promise<void> {
    if (!next.active || next.deletedAt !== null) {
      return
    }
    const others = (await this.listActiveForDog(next.dogId)).filter((task) => task.id !== next.id)
    if (others.length >= maxActiveTasksPerDog) {
      throw new RuleViolationError('max_active_tasks')
    }
  }

  async listForDog(dogId: string): Promise<Task[]> {
    const tasks = await this.whereEquals('dogId', dogId)
    return tasks.sort((first, second) => first.position - second.position)
  }

  async listActiveForDog(dogId: string): Promise<Task[]> {
    return (await this.listForDog(dogId)).filter((task) => task.active)
  }

  watchForDog(dogId: string): LiveQuery<Task[]> {
    return this.observe(() => this.listForDog(dogId))
  }

  async canActivateAnother(dogId: string): Promise<boolean> {
    return (await this.listActiveForDog(dogId)).length < maxActiveTasksPerDog
  }
}
