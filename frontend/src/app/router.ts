import { createRouter, createWebHistory } from 'vue-router'
import type { Component } from 'vue'
import type { Router, RouterHistory, RouteRecordRaw } from 'vue-router'
import ErsteMalePage from '@/features/erste-male/pages/ErsteMalePage.vue'
import FortschrittPage from '@/features/fortschritt/pages/FortschrittPage.vue'
import HeutePage from '@/features/heute/pages/HeutePage.vue'
import MehrPage from '@/features/mehr/pages/MehrPage.vue'
import SnacksPage from '@/features/snacks/pages/SnacksPage.vue'
import { navigationEntries, pageTitle } from './navigation'
import type { RouteName } from './navigation'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
  }
}

const pages: Record<RouteName, Component> = {
  heute: HeutePage,
  'erste-male': ErsteMalePage,
  fortschritt: FortschrittPage,
  snacks: SnacksPage,
  mehr: MehrPage,
}

export const routes: RouteRecordRaw[] = [
  ...navigationEntries.map((entry) => ({
    name: entry.name,
    path: entry.path,
    component: pages[entry.name],
    meta: { title: entry.label },
  })),
  {
    name: 'bausteine',
    path: '/bausteine',
    component: () => import('@/features/bausteine/pages/BausteinePage.vue'),
    meta: { title: 'Bausteine' },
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
