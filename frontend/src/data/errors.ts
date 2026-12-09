import type { TableName } from './schema/entities'
import type { ValidationIssue } from './schema/validate'

export type DataErrorCode = 'record_not_found' | 'validation' | 'rule_violation'

export type DataRule = 'max_active_tasks' | 'device_id_is_fixed'

export const maxActiveTasksPerDog = 3

const ruleMessages: Record<DataRule, string> = {
  max_active_tasks: 'Es sind schon drei Aufgaben aktiv. Pausiere erst eine davon.',
  device_id_is_fixed: 'Die Kennung des Geräts lässt sich nicht ändern.',
}

export class DataError extends Error {
  constructor(
    readonly code: DataErrorCode,
    message: string,
  ) {
    super(message)
    this.name = new.target.name
  }
}

export class RecordNotFoundError extends DataError {
  constructor(
    readonly table: TableName,
    readonly id: string,
  ) {
    super('record_not_found', `Der Datensatz ${id} in ${table} wurde nicht gefunden.`)
  }
}

export class ValidationError extends DataError {
  constructor(
    readonly table: TableName,
    readonly issues: readonly ValidationIssue[],
  ) {
    super('validation', `Der Datensatz für ${table} passt nicht zum Schema.`)
  }
}

export class RuleViolationError extends DataError {
  constructor(readonly rule: DataRule) {
    super('rule_violation', ruleMessages[rule])
  }
}
