import { createRouter, createWebHistory } from 'vue-router'
import type { Component } from 'vue'
import type { Router, RouterHistory, RouteRecordRaw } from 'vue-router'
import ErsteMalePage from '@/features/erste-male/pages/ErsteMalePage.vue'
import FortschrittPage from '@/features/fortschritt/pages/FortschrittPage.vue'
import HeutePage from '@/features/heute/pages/HeutePage.vue'
import HundePage from '@/features/hunde/pages/HundePage.vue'
import MehrPage from '@/features/mehr/pages/MehrPage.vue'
import ErsterHundPage from '@/features/onboarding/pages/ErsterHundPage.vue'
import WillkommenPage from '@/features/onboarding/pages/WillkommenPage.vue'
import DatenschutzPage from '@/features/rechtliches/pages/DatenschutzPage.vue'
import SichernPage from '@/features/sichern/pages/SichernPage.vue'
import SnacksPage from '@/features/snacks/pages/SnacksPage.vue'
import { navigationEntries, pageTitle } from './navigation'
import type { RouteName } from './navigation'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    bare?: boolean
    public?: boolean
    onboarding?: boolean
  }
}

const pages: Record<RouteName, Component> = {
  heute: HeutePage,
  'erste-male': ErsteMalePage,
  fortschritt: FortschrittPage,
  snacks: SnacksPage,
  mehr: MehrPage,
}

const welcome = { bare: true, public: true, onboarding: true }

const flowRoutes: RouteRecordRaw[] = [
  {
    name: 'willkommen',
    path: '/willkommen',
    component: WillkommenPage,
    meta: { title: 'Willkommen', ...welcome },
  },
  {
    name: 'erster-hund',
    path: '/willkommen/hund',
    component: ErsterHundPage,
    meta: { title: 'Dein Hund', ...welcome },
  },
  {
    name: 'sicherung-einspielen',
    path: '/willkommen/sicherung',
    component: SichernPage,
    meta: { title: 'Sicherung einspielen', ...welcome },
  },
  { name: 'hunde', path: '/mehr/hunde', component: HundePage, meta: { title: 'Hunde' } },
  {
    name: 'sichern',
    path: '/mehr/sichern',
    component: SichernPage,
    meta: { title: 'Sichern und Wiederherstellen' },
  },
  {
    name: 'datenschutz',
    path: '/mehr/datenschutz',
    component: DatenschutzPage,
    meta: { title: 'Datenschutz', public: true },
  },
]

export const routes: RouteRecordRaw[] = [
  ...navigationEntries.map((entry) => ({
    name: entry.name,
    path: entry.path,
    component: pages[entry.name],
    meta: { title: entry.label },
  })),
  ...flowRoutes,
  {
    name: 'bausteine',
    path: '/bausteine',
    component: () => import('@/features/bausteine/pages/BausteinePage.vue'),
    meta: { title: 'Bausteine', public: true },
  },
  { path: '/:rest(.*)*', redirect: '/' },
]

export function createAppRouter(history: RouterHistory = createWebHistory()): Router {
  const router = createRouter({
    history,
    routes,
  })
  router.afterEach((to) => {
    document.title = pageTitle(to.meta.title)
  })
  return router
}
