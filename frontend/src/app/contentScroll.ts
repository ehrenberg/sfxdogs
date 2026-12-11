export const contentId = 'inhalt'

const maxAttempts = 12
const positions = new Map<string, number>()

function content(): HTMLElement | null {
  return document.getElementById(contentId)
}

export function rememberContentScroll(path: string): void {
  const element = content()
  if (element !== null) {
    positions.set(path, element.scrollTop)
  }
}

export function restoreContentScroll(path: string, back: boolean): void {
  const target = back ? (positions.get(path) ?? 0) : 0
  let attempts = 0
  function apply(): void {
    const element = content()
    if (element === null) {
      return
    }
    element.scrollTop = target
    attempts += 1
    if (element.scrollTop !== target && attempts < maxAttempts) {
      requestAnimationFrame(apply)
    }
  }
  apply()
}
