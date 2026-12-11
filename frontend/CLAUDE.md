# Frontend

Ergänzt die `CLAUDE.md` im Wurzelordner. Das Gerüst entsteht in Epic E3. Vor dem Anlegen den Plan mit Basti abstimmen.

## Stack

Vue 3 mit Composition API und `<script setup lang="ts">`, Vite, TypeScript mit `strict` und `noUncheckedIndexedAccess`, Pinia, Vue Router, Dexie, `vite-plugin-pwa`. Tests mit Vitest, `fake-indexeddb`, Playwright und `@axe-core/playwright`. Node 24 LTS.

## Geplante Ordnerstruktur

```
src/
  app/          Einstieg, Router, Layout, Navigation
  features/     ein Ordner pro Fachbereich: heute, erste-male, fortschritt, themen, konto, charakter und weitere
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

## Bausteine

Alle Bausteine liegen in `src/ui/` und sind auf `/bausteine` zu sehen. Die Seite steht nicht in der Navigation. Vor einer neuen Komponente dort nachsehen.

| Gruppe               | Bausteine                                                                                                                                                                                                      |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Grundlagen           | `SfxButton`, `SfxCard`, `SectionHeading`, `PageTitle`, `ExampleTag`, `SfxBadge`, `IconCircle`, `WordMark`, `AppHeader`, `BackBar`, `StatusPill`, `SfxIcon`                                                     |
| Hunde                | `DogAvatar`, `DogSwitcher`                                                                                                                                                                                     |
| Eingabe              | `TextField`, `TextArea`, `DateField`, `NumberStepper`, `TagChip`, `ChipGroup`, `SfxToggle`, `CheckRow`, `ChoiceGroup`, `ChoiceCard`, `NoteColorPicker`                                                         |
| Blätter und Hinweise | `SfxSheet`, `ConfirmDialog`, `UndoToast`, `InfoBanner`                                                                                                                                                         |
| Schnellcheck         | `CounterButton`, `RatioResult`, `TaskCheckRow`                                                                                                                                                                 |
| Inhalte              | `EntryCard`, `MilestoneNote`, `MilestoneWall`, `AffirmationCard`, `WalkPath`, `HighlightCard`, `ListGroup`, `ListRow`, `InviteCard`, `MediaRow`, `ProgressDots`, `ProgressBar`, `FloatingAction`, `EmptyState` |
| Navigation           | `BottomNav`, `Sidebar`                                                                                                                                                                                         |

## Befehle

Alles läuft in Docker, gestartet im Wurzelordner des Repos. Nie das Node des Rechners nutzen.

| Zweck                         | Befehl                                                      |
| ----------------------------- | ----------------------------------------------------------- |
| Abhängigkeiten installieren   | `docker compose run --rm node npm ci`                       |
| App starten                   | `docker compose up node`                                    |
| Alles prüfen außer E2E        | `docker compose run --rm node npm run check`                |
| Stil prüfen                   | `docker compose run --rm node npm run format:check`         |
| Stil schreiben                | `docker compose run --rm node npm run format`               |
| Linter                        | `docker compose run --rm node npm run lint`                 |
| Typen                         | `docker compose run --rm node npm run typecheck`            |
| Unit Tests mit Abdeckung      | `docker compose run --rm node npm run test`                 |
| Bauen                         | `docker compose run --rm node npm run build`                |
| E2E mit axe in allen Browsern | `docker compose run --rm e2e npm run e2e`                   |
| E2E gegen das echte Backend   | `./scripts/e2e-full.sh`                                     |
| Abhängigkeiten prüfen         | `docker compose run --rm node npm audit --audit-level=high` |
| App Icons neu erzeugen        | `docker compose run --rm node npm run icons`                |
| Verträge neu erzeugen         | `docker compose run --rm node npm run contracts`            |

- `check` fährt `format:check`, `lint`, `typecheck`, `test` und `build` in Folge.
- Die Version von `@playwright/test` und das Image des Dienstes `e2e` in `compose.yaml` müssen gleich sein.
- Ein neues Icon aus `design/icons/` bekommt einen Eintrag in `src/ui/icons.ts`.
- Nach jeder Änderung an `src/data/schema/entities.ts` die Verträge neu erzeugen.
- Stores öffnen die Daten nur über `openDataLayer` aus `src/data`.
- Eine neue Seite bekommt einen Eintrag in `tests/e2e/pages.ts`, damit axe sie prüft.
- three.js wird nur in `src/features/charakter/scene/` importiert und nur über `DogScene.vue` nachgeladen. Tests, die die App aufbauen, bekommen über `useSceneRenderer` aus `tests/unit/harness.ts` einen Ersatz für den Renderer.
- `tests/fullstack/` läuft gegen das echte Backend mit eigener Datenbank `sfxdogs_e2e`. Das Skript startet API und Mail Auffang frisch und räumt danach auf. Mails landen in `tests/fullstack/mailSink.mjs`, nichts verlässt den Rechner.
