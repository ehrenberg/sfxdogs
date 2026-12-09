# Frontend

Ergänzt die `CLAUDE.md` im Wurzelordner. Das Gerüst entsteht in Epic E3. Vor dem Anlegen den Plan mit Basti abstimmen.

## Stack

Vue 3 mit Composition API und `<script setup lang="ts">`, Vite, TypeScript mit `strict` und `noUncheckedIndexedAccess`, Pinia, Vue Router, Dexie, `vite-plugin-pwa`. Tests mit Vitest, `fake-indexeddb`, Playwright und `@axe-core/playwright`. Node 24 LTS.

## Geplante Ordnerstruktur

```
src/
  app/          Einstieg, Router, Layout, Navigation
  features/     ein Ordner pro Fachbereich: heute, erste-male, fortschritt, themen, konto, einstellungen
    <feature>/
      pages/
      components/
      store.ts
      domain/   reine Funktionen
  data/         Dexie Datenbank, Schema, Repositories, Sync
  ui/           Komponenten aus dem Designsystem, Icons
  styles/       Import der Tokens und Schriften aus ../design
tests/
  unit/
  e2e/
```

## Regeln

- Komponenten greifen nie direkt auf Dexie oder `fetch` zu. Immer Store, dann Repository.
- Jede Entität hat ein Repository mit denselben Sync Feldern. Neue Entitäten mit dem Skill `sfx-neue-entitaet`.
- IDs sind UUID v7 und entstehen auf dem Gerät. Gelöscht wird nur über `deletedAt`.
- Jede Änderung am Dexie Schema bekommt eine neue Version, eine Upgrade Funktion und einen Test.
- Fachlogik wie Verhältnisse, aufbauende Sätze und Muster liegt als reine Funktion in `domain/` und ist voll getestet.
- Farben, Abstände, Radien und Schriften nur über CSS Variablen aus `design/tokens.css`. Keine fest eingetragenen Farbwerte.
- Schriften aus `design/fonts/`, Icons aus `design/icons/` als Vue Komponenten. Nichts aus dem Netz laden.
- Texte auf Deutsch im Ton aus `design/README.md`. Keine Bindestriche, kein Ausrufezeichen, keine Emojis.
- Barrierefreiheit: semantisches HTML, sichtbarer Fokus, Treffflächen ab 44px, `aria-live` für Zähler, `prefers-reduced-motion` beachten. Jede Seite hat einen Playwright Test mit axe.
- Mobil zuerst ab 390px. Ab 960px Sidebar statt BottomNav.
- Kein `any`, kein `@ts-ignore`, keine ESLint Ausnahmen ohne Rücksprache.
