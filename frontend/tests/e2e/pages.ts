export interface PageUnderTest {
  path: string
  label: string
  heading: string
}

export const pages: readonly PageUnderTest[] = [
  { path: '/', label: 'Heute', heading: 'Hallo SFX Dogs' },
  { path: '/erste-male', label: 'Erste Male', heading: 'Erste Male' },
  { path: '/fortschritt', label: 'Fortschritt', heading: 'Fortschritt' },
  { path: '/snacks', label: 'Snacks', heading: 'Snacks' },
  { path: '/mehr', label: 'Mehr', heading: 'Mehr' },
]

export const navigationName = 'Hauptnavigation'
export const touchMin = 44
export const sidebarFrom = 960
