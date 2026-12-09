# Frontend

Vue PWA von SFX Dogs. Regeln für Claude Code stehen in `CLAUDE.md`.

Alles läuft in Docker. Die Befehle startest du im Wurzelordner des Repos. Auf dem Rechner selbst braucht es kein Node.

## Starten

```
docker compose run --rm node npm ci
docker compose up node
```

Danach läuft die App unter http://127.0.0.1:5173. Änderungen am Code erscheinen sofort.

Der Service Worker ist nur im gebauten Stand aktiv. So siehst du ihn lokal:

```
docker compose run --rm --service-ports node sh -c "npm run build && npm run preview -- --host 0.0.0.0 --port 5173"
```

## Prüfen

```
docker compose run --rm node npm run check
docker compose run --rm node npm audit --audit-level=high
```

`check` fährt nacheinander `format:check`, `lint`, `typecheck`, `test` und `build`. Jeder Schritt läuft auch einzeln, zum Beispiel `docker compose run --rm node npm run lint`.

| Skript         | Aufgabe                                            |
| -------------- | -------------------------------------------------- |
| `dev`          | Vite mit schnellem Neuladen                        |
| `build`        | Typen prüfen und nach `dist/` bauen                |
| `preview`      | Gebauten Stand auf Port 4173 ausliefern            |
| `format`       | Prettier schreibt                                  |
| `format:check` | Prettier prüft nur                                 |
| `lint`         | ESLint mit `typescript-eslint` strict              |
| `typecheck`    | `vue-tsc --noEmit`                                 |
| `test`         | Vitest mit Abdeckung, unter 80 % schlägt es fehl   |
| `test:watch`   | Vitest im Beobachtermodus                          |
| `e2e`          | Playwright in allen Browsern, mit axe              |
| `icons`        | App Icons aus `design/logos/app-icon.svg` erzeugen |
| `check`        | Alle Prüfungen außer `e2e` in Folge                |

## Testen im Browser

```
docker compose run --rm e2e npm run e2e
```

Playwright baut die App, startet die Vorschau selbst und prüft Chromium, Firefox, WebKit, Pixel 7 und iPhone 14. Jede Seite hat einen Test mit axe nach WCAG 2.2 AA. Der Start ohne Netz wird in Chromium und auf dem Pixel 7 geprüft.

Ein einzelner Browser: `docker compose run --rm e2e npx playwright test --project=firefox`.

Das Image des Dienstes `e2e` in `compose.yaml` trägt dieselbe Version wie `@playwright/test` in `package.json`. Beide werden zusammen angehoben. Die Dienste `node` und `e2e` teilen sich `node_modules`, deshalb bauen beide auf Debian auf.

## Aufbau

```
build/        Bausteine für Vite: Icons säubern, Farben aus tokens.json lesen
public/       Erzeugte App Icons
scripts/      Erzeugt die App Icons
src/app/      Einstieg, Router, Layout, Navigation, Hinweis auf neue Version
src/features/ Ein Ordner pro Fachbereich mit pages, components, store.ts, domain
src/ui/       Komponenten aus dem Designsystem
src/styles/   Bindet Tokens und Schriften aus ../design ein
src/sw.ts     Service Worker
tests/unit/   Vitest
tests/e2e/    Playwright
```

## Designsystem

Tokens, Schriften, Icons und Logo kommen aus `../design` und werden nicht kopiert. Der Alias `@design` zeigt dorthin.

- `SfxIcon` setzt die Dateien aus `design/icons/` inline ein. Beim Bauen fallen die Metadaten weg, übrig bleibt nur die Zeichnung in `currentColor`.
- Kommt ein Icon dazu, ergänzt du den Namen in `src/ui/icons.ts`. Ein Test vergleicht die Liste mit dem Ordner.
- Ändert sich das App Icon, erzeugst du die PNG Dateien neu: `docker compose run --rm node npm run icons`.

## PWA

Der Service Worker legt die ganze App Shell samt Schriften vorab ab. Nach dem ersten Laden startet die App ohne Netz. Liegt eine neue Version bereit, erscheint der Hinweis „Neue Version bereit“. Neu geladen wird erst auf Klick.

Die Version aus `package.json` steht zur Bauzeit als `appVersion` in `src/app/version.ts` bereit.

## Commits

Commitlint liegt hier, weil das Repo im Wurzelordner kein `package.json` hat:

```
docker compose run --rm -T --no-deps node npx --no -- commitlint < .git/COMMIT_EDITMSG
```
