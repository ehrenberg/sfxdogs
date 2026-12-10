import { Repository } from './repository'
import type { TaskCheck } from '../schema/records'

export class TaskCheckRepository extends Repository<'taskChecks'> {
  protected defaults() {
    return {}
  }

  listForWalk(walkId: string): Promise<TaskCheck[]> {
    return this.whereEquals('walkId', walkId)
  }

  listForWalks(walkIds: readonly string[]): Promise<TaskCheck[]> {
    return this.whereAnyOf('walkId', walkIds)
  }

  listForTask(taskId: string): Promise<TaskCheck[]> {
    return this.whereEquals('taskId', taskId)
  }

  setForWalk(walkId: string, taskId: string, done: boolean): Promise<TaskCheck> {
    return this.transaction(async () => {
      const existing = (await this.listForWalk(walkId)).find((check) => check.taskId === taskId)
      if (!existing) {
        return this.create({ walkId, taskId, done })
      }
      return existing.done === done ? existing : this.update(existing.id, { done })
    })
  }

  clearForWalk(walkId: string, taskId: string): Promise<void> {
    return this.transaction(async () => {
      const checks = await this.listForWalk(walkId)
      for (const check of checks.filter((candidate) => candidate.taskId === taskId)) {
        await this.softDelete(check.id)
      }
    })
  }
}
