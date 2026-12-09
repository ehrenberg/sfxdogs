import type { JsonSchema, JsonTypeName } from './jsonSchema'

export interface ValidationIssue {
  readonly path: string
  readonly keyword: string
  readonly message: string
}

export type SchemaResolver = (ref: string) => JsonSchema | undefined

export const maxValidationIssues = 25

const patternCache = new Map<string, RegExp>()

function compiledPattern(pattern: string): RegExp {
  const cached = patternCache.get(pattern)
  if (cached) {
    return cached
  }
  const compiled = new RegExp(pattern, 'u')
  patternCache.set(pattern, compiled)
  return compiled
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function matchesType(value: unknown, name: JsonTypeName): boolean {
  switch (name) {
    case 'string':
      return typeof value === 'string'
    case 'number':
      return typeof value === 'number' && Number.isFinite(value)
    case 'integer':
      return Number.isInteger(value)
    case 'boolean':
      return typeof value === 'boolean'
    case 'null':
      return value === null
    case 'array':
      return Array.isArray(value)
    case 'object':
      return isPlainObject(value)
  }
}

function typeNames(type: JsonTypeName | readonly JsonTypeName[]): readonly JsonTypeName[] {
  return typeof type === 'string' ? [type] : type
}

class Collector {
  readonly issues: ValidationIssue[] = []

  constructor(private readonly resolve: SchemaResolver) {}

  private report(path: string, keyword: string, message: string): void {
    if (this.issues.length < maxValidationIssues) {
      this.issues.push({ path, keyword, message })
    }
  }

  check(schema: JsonSchema, value: unknown, path: string): void {
    if (schema.$ref !== undefined) {
      const target = this.resolve(schema.$ref)
      if (target) {
        this.check(target, value, path)
      } else {
        this.report(path, '$ref', `Das Schema ${schema.$ref} ist unbekannt.`)
      }
    }
    if (schema.type !== undefined) {
      const names = typeNames(schema.type)
      if (!names.some((name) => matchesType(value, name))) {
        this.report(path, 'type', `Erwartet wird ${names.join(' oder ')}.`)
        return
      }
    }
    if (schema.enum !== undefined && !schema.enum.some((member) => member === value)) {
      this.report(path, 'enum', 'Der Wert ist hier nicht erlaubt.')
    }
    if (schema.const !== undefined && schema.const !== value) {
      this.report(path, 'const', `Erwartet wird genau ${String(schema.const)}.`)
    }
    if (typeof value === 'string') {
      this.checkString(schema, value, path)
    }
    if (typeof value === 'number') {
      this.checkNumber(schema, value, path)
    }
    if (Array.isArray(value)) {
      this.checkArray(schema, value, path)
    }
    if (isPlainObject(value)) {
      this.checkObject(schema, value, path)
    }
  }

  private checkString(schema: JsonSchema, value: string, path: string): void {
    const length = Array.from(value).length
    if (schema.minLength !== undefined && length < schema.minLength) {
      this.report(
        path,
        'minLength',
        `Der Text braucht mindestens ${String(schema.minLength)} Zeichen.`,
      )
    }
    if (schema.maxLength !== undefined && length > schema.maxLength) {
      this.report(
        path,
        'maxLength',
        `Der Text darf höchstens ${String(schema.maxLength)} Zeichen haben.`,
      )
    }
    if (schema.pattern !== undefined && !compiledPattern(schema.pattern).test(value)) {
      this.report(path, 'pattern', 'Der Text hat nicht die erwartete Form.')
    }
  }

  private checkNumber(schema: JsonSchema, value: number, path: string): void {
    if (schema.minimum !== undefined && value < schema.minimum) {
      this.report(path, 'minimum', `Die Zahl muss mindestens ${String(schema.minimum)} sein.`)
    }
    if (schema.maximum !== undefined && value > schema.maximum) {
      this.report(path, 'maximum', `Die Zahl darf höchstens ${String(schema.maximum)} sein.`)
    }
  }

  private checkArray(schema: JsonSchema, value: readonly unknown[], path: string): void {
    const items = schema.items
    if (items === undefined) {
      return
    }
    value.forEach((item, index) => {
      this.check(items, item, `${path}/${String(index)}`)
    })
  }

  private checkObject(schema: JsonSchema, value: Record<string, unknown>, path: string): void {
    const properties = schema.properties ?? {}
    for (const key of schema.required ?? []) {
      if (!Object.hasOwn(value, key)) {
        this.report(`${path}/${key}`, 'required', 'Das Feld fehlt.')
      }
    }
    for (const key of Object.keys(value)) {
      const property = Object.hasOwn(properties, key) ? properties[key] : undefined
      if (property) {
        this.check(property, value[key], `${path}/${key}`)
      } else if (schema.additionalProperties === false) {
        this.report(`${path}/${key}`, 'additionalProperties', 'Das Feld ist unbekannt.')
      }
    }
  }
}

export function validate(
  schema: JsonSchema,
  value: unknown,
  resolve: SchemaResolver = () => undefined,
): ValidationIssue[] {
  const collector = new Collector(resolve)
  collector.check(schema, value, '')
  return collector.issues
}
