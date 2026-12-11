import { nextTick } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import type { Component } from 'vue'
import type { Router, RouterHistory, RouteRecordRaw } from 'vue-router'
import AdminBegriffePage from '@/features/admin/pages/AdminBegriffePage.vue'
import AdminFeedbackPage from '@/features/admin/pages/AdminFeedbackPage.vue'
import AdminFragenPage from '@/features/admin/pages/AdminFragenPage.vue'
import AdminPage from '@/features/admin/pages/AdminPage.vue'
import ErsteMalePage from '@/features/erste-male/pages/ErsteMalePage.vue'
import ErstesMalPage from '@/features/erste-male/pages/ErstesMalPage.vue'
import FortschrittPage from '@/features/fortschritt/pages/FortschrittPage.vue'
import FeedbackPage from '@/features/feedback/pages/FeedbackPage.vue'
import EintragPage from '@/features/heute/pages/EintragPage.vue'
import HeutePage from '@/features/heute/pages/HeutePage.vue'
import BestaetigenPage from '@/features/konto/pages/BestaetigenPage.vue'
import KontoPage from '@/features/konto/pages/KontoPage.vue'
import AussehenPage from '@/features/charakter/pages/AussehenPage.vue'
import HundePage from '@/features/hunde/pages/HundePage.vue'
import MehrPage from '@/features/mehr/pages/MehrPage.vue'
import ErsterHundPage from '@/features/onboarding/pages/ErsterHundPage.vue'
import WillkommenPage from '@/features/onboarding/pages/WillkommenPage.vue'
import DatenschutzPage from '@/features/rechtliches/pages/DatenschutzPage.vue'
import EingangPage from '@/features/themen/pages/EingangPage.vue'
import TeilenPage from '@/features/themen/pages/TeilenPage.vue'
import ThemaDetailPage from '@/features/themen/pages/ThemaDetailPage.vue'
import ThemenPage from '@/features/themen/pages/ThemenPage.vue'
import GassiDetailsPage from '@/features/schnellcheck/pages/GassiDetailsPage.vue'
import SchnellcheckPage from '@/features/schnellcheck/pages/SchnellcheckPage.vue'
import SichernPage from '@/features/sichern/pages/SichernPage.vue'
import LernenPage from '@/features/lernen/pages/LernenPage.vue'
import WochePage from '@/features/woche/pages/WochePage.vue'
import GesundheitPage from '@/features/gesundheit/pages/GesundheitPage.vue'
import SnacksPage from '@/features/snacks/pages/SnacksPage.vue'
import { rememberContentScroll, restoreContentScroll } from './contentScroll'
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
  tasche: SnacksPage,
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
  {
    name: 'konto-willkommen',
    path: '/willkommen/konto',
    component: KontoPage,
    meta: { title: 'Konto', ...welcome },
  },
  {
    name: 'konto-bestaetigen',
    path: '/konto/bestaetigen',
    component: BestaetigenPage,
    meta: { title: 'Anmeldung', bare: true, public: true },
  },
  { name: 'konto', path: '/mehr/konto', component: KontoPage, meta: { title: 'Konto' } },
  {
    name: 'feedback',
    path: '/mehr/feedback',
    component: FeedbackPage,
    meta: { title: 'Feedback' },
  },
  { name: 'admin', path: '/admin', component: AdminPage, meta: { title: 'Admin' } },
  {
    name: 'admin-feedback',
    path: '/admin/feedback',
    component: AdminFeedbackPage,
    meta: { title: 'Feedback für Admin' },
  },
  {
    name: 'admin-fragen',
    path: '/admin/fragen',
    component: AdminFragenPage,
    meta: { title: 'Mini Fragen für Admin' },
  },
  {
    name: 'admin-begriffe',
    path: '/admin/begriffe',
    component: AdminBegriffePage,
    meta: { title: 'Begriffe für Admin' },
  },
  {
    name: 'eintrag',
    path: '/eintrag/:id?',
    component: EintragPage,
    meta: { title: 'Gut geklappt', bare: true },
  },
  {
    name: 'schnellcheck',
    path: '/schnellcheck',
    component: SchnellcheckPage,
    meta: { title: 'Schnellcheck', bare: true },
  },
  {
    name: 'gassi-details',
    path: '/gassi/:id',
    component: GassiDetailsPage,
    meta: { title: 'Details zum Gassi', bare: true },
  },
  {
    name: 'erstes-mal-neu',
    path: '/erste-male/neu',
    component: ErstesMalPage,
    meta: { title: 'Neues erstes Mal', bare: true },
  },
  {
    name: 'erstes-mal',
    path: '/erste-male/:id',
    component: ErstesMalPage,
    meta: { title: 'Erstes Mal', bare: true },
  },
  { name: 'themen', path: '/themen', component: ThemenPage, meta: { title: 'Themen' } },
  {
    name: 'eingang',
    path: '/themen/eingang',
    component: EingangPage,
    meta: { title: 'Geteilte Links', bare: true },
  },
  {
    name: 'thema',
    path: '/themen/:id',
    component: ThemaDetailPage,
    meta: { title: 'Thema', bare: true },
  },
  {
    name: 'teilen',
    path: '/teilen',
    component: TeilenPage,
    meta: { title: 'Link merken', bare: true },
  },
  {
    name: 'woche',
    path: '/fortschritt/woche',
    component: WochePage,
    meta: { title: 'Unsere Woche', bare: true },
  },
  { name: 'hunde', path: '/mehr/hunde', component: HundePage, meta: { title: 'Hunde' } },
  {
    name: 'aussehen',
    path: '/mehr/aussehen/:id?',
    component: AussehenPage,
    meta: { title: 'Aussehen' },
  },
  {
    name: 'lernen',
    path: '/mehr/lernen',
    component: LernenPage,
    meta: { title: 'Beim Lernen helfen' },
  },
  {
    name: 'gesundheit',
    path: '/mehr/gesundheit',
    component: GesundheitPage,
    meta: { title: 'Gesundheit' },
  },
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
  { path: '/snacks', redirect: '/tasche' },
  { path: '/:rest(.*)*', redirect: '/' },
]

export function createAppRouter(history: RouterHistory = createWebHistory()): Router {
  const router = createRouter({
    history,
    routes,
  })
  let wentBack = false
  history.listen(() => {
    wentBack = true
  })
  router.beforeEach((_to, from) => {
    rememberContentScroll(from.fullPath)
  })
  router.afterEach((to) => {
    const back = wentBack
    wentBack = false
    void nextTick(() => {
      restoreContentScroll(to.fullPath, back)
    })
  })
  router.afterEach((to) => {
    document.title = pageTitle(to.meta.title)
  })
  return router
}
