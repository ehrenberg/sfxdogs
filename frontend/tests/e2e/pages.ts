export interface PageUnderTest {
  path: string
  label: string
  heading: string
}

export const pages: readonly PageUnderTest[] = [
  { path: '/', label: 'Home', heading: 'Heute mit Bruno' },
  { path: '/erste-male', label: 'Erste Male', heading: 'Erste Male' },
  { path: '/fortschritt', label: 'Fortschritt', heading: 'Fortschritt' },
  { path: '/tasche', label: 'Tasche', heading: 'Tasche' },
  { path: '/mehr', label: 'Mehr', heading: 'Mehr' },
]

export const innerPages: readonly PageUnderTest[] = [
  { path: '/eintrag', label: 'Gut geklappt', heading: 'Gut geklappt' },
  { path: '/schnellcheck', label: 'Schnellcheck', heading: 'Wie war’s?' },
  { path: '/erste-male/neu', label: 'Neues erstes Mal', heading: 'Neues erstes Mal' },
  { path: '/themen', label: 'Themen', heading: 'Themen' },
  { path: '/themen/eingang', label: 'Eingang', heading: 'Geteilte Links' },
  { path: '/teilen', label: 'Link merken', heading: 'Link merken' },
  { path: '/mehr/hunde', label: 'Hunde', heading: 'Eure Hunde' },
  { path: '/mehr/aussehen', label: 'Aussehen', heading: 'So sieht Bruno aus' },
  { path: '/fortschritt/woche', label: 'Unsere Woche', heading: 'Unsere Woche' },
  { path: '/mehr/gesundheit', label: 'Gesundheit', heading: 'Gesundheit' },
  { path: '/mehr/lernen', label: 'Lernen', heading: 'Beim Lernen helfen' },
  { path: '/mehr/sichern', label: 'Sichern', heading: 'Sichern und Wiederherstellen' },
  { path: '/mehr/konto', label: 'Konto', heading: 'Konto' },
  { path: '/konto/bestaetigen', label: 'Anmeldung', heading: 'Anmeldung' },
  { path: '/mehr/feedback', label: 'Feedback', heading: 'Feedback' },
  { path: '/admin', label: 'Admin', heading: 'Admin' },
  { path: '/admin/feedback', label: 'Admin Feedback', heading: 'Feedback' },
  { path: '/admin/fragen', label: 'Admin Mini Fragen', heading: 'Mini Fragen' },
  { path: '/admin/begriffe', label: 'Admin Begriffe', heading: 'Begriffe' },
  { path: '/mehr/datenschutz', label: 'Datenschutz', heading: 'Datenschutz' },
]

export const welcomePages: readonly PageUnderTest[] = [
  { path: '/willkommen', label: 'Willkommen', heading: 'Schön, dass ihr da seid' },
  { path: '/willkommen/hund', label: 'Erster Hund', heading: 'Wer läuft mit dir?' },
  {
    path: '/willkommen/sicherung',
    label: 'Sicherung einspielen',
    heading: 'Sichern und Wiederherstellen',
  },
  { path: '/willkommen/konto', label: 'Konto beim Start', heading: 'Konto' },
]

export const navigationName = 'Hauptnavigation'
export const touchMin = 44
export const sidebarFrom = 960
export const wcagTags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
