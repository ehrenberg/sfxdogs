export function hintId(fieldId: string): string {
  return `${fieldId}-hinweis`
}

export function errorId(fieldId: string): string {
  return `${fieldId}-fehler`
}

export function describedBy(fieldId: string, hint: string, error: string): string | undefined {
  const ids = [
    ...(hint === '' ? [] : [hintId(fieldId)]),
    ...(error === '' ? [] : [errorId(fieldId)]),
  ]
  return ids.length === 0 ? undefined : ids.join(' ')
}
