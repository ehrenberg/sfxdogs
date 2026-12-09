import type { IconName } from '@/ui/icons'

export const routeNames = ['heute', 'erste-male', 'fortschritt', 'snacks', 'mehr'] as const

export type RouteName = (typeof routeNames)[number]

export interface NavigationEntry {
  name: RouteName
  path: string
  label: string
  icon: IconName
}

export const navigationEntries: readonly NavigationEntry[] = [
  { name: 'heute', path: '/', label: 'Heute', icon: 'heute' },
  { name: 'erste-male', path: '/erste-male', label: 'Erste Male', icon: 'erste-male' },
  { name: 'fortschritt', path: '/fortschritt', label: 'Fortschritt', icon: 'fortschritt' },
  { name: 'snacks', path: '/snacks', label: 'Snacks', icon: 'snacks' },
  { name: 'mehr', path: '/mehr', label: 'Mehr', icon: 'mehr' },
]

export const appName = 'SFX Dogs'

export function pageTitle(label: string | undefined): string {
  return label === undefined || label === '' ? appName : `${label} | ${appName}`
}
