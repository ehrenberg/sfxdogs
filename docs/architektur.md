# Architektur

Stand 9.12.2026. Grundlage ist der technische Plan Phase 1: https://claude.ai/artifact/SYpDF38XYzgohwrpnhAdBJ

Jeder Abschnitt trägt einen Status. **Entschieden** heißt: Basti hat zugestimmt. **Vorschlag** heißt: so geplant, aber noch nicht freigegeben. Vor dem Bau eines Vorschlags fragst du bei Basti nach.

## Überblick

**Entschieden.** SFX Dogs ist eine installierbare PWA, die komplett offline funktioniert. Ein Konto ist empfohlen, aber freiwillig. Wer eines anlegt, nimmt alle lokalen Daten mit. Phase 1 liefert die lokale App plus eine kleine Symfony API.

Leitlinien:

- Das Gerät ist die Quelle der Wahrheit. Der Server ist Sicherung und Brücke zwischen Geräten.
- Jeder Datensatz ist ab Tag eins syncfähig. Ein Konto später ist nur ein Upload.
- Gesundheitsdaten verlassen das Gerät nur verschlüsselt.
- Kein Fremdcode zur Laufzeit: keine CDNs, keine Google Fonts, keine bezahlten APIs, keine KI.
- Jede Änderung läuft über einen PR mit grünen Pflichtchecks.

## Hosting

**Entschieden.** netcup Webhosting 8000.

| Thema | Gegeben | Folge |
| --- | --- | --- |
| Laufzeit | PHP 8.5, kein Docker | Symfony klassisch mit PHP FPM hinter Apache |
| Datenbank | MySQL oder MariaDB | Doctrine ORM, Doctrine Migrations |
| Hintergrundjobs | Cron, kein Supervisor | Messenger Worker startet jede Minute mit Zeitlimit |
| Zugang | SSH, rsync | Deploy per rsync aus GitHub Actions |
| Mail | Postfach beim Hoster | Symfony Mailer über SMTP (offen, siehe Fragen) |

Die Document Root der Subdomain zeigt auf `backend/public/` im App Ordner. Symfony liefert dort auch die gebaute PWA aus.

## Lokale Umgebung

**Entschieden.** Lokal läuft alles in Docker Compose, siehe ADR 0008. Der Server bleibt ohne Docker.

| Dienst | Image | Aufgabe |
| --- | --- | --- |
| `php` | PHP 8.5 CLI mit Composer, aus `backend/docker/` | Symfony, Prüfungen und Tests des Backends |
| `db` | MariaDB 11.8 | Datenbank für Entwicklung und Tests |
| `node` | Node 24 | Vite, Prüfungen und Unit Tests des Frontends |
| `e2e` | Playwright | E2E Tests mit axe in allen Browsern |

`compose.yaml` im Wurzelordner bindet `backend/compose.yaml` und `frontend/compose.yaml` ein. Befehle laufen über `docker compose run --rm <dienst> <befehl>`.

## Repo Struktur

**Entschieden.**

```
frontend/    Vue PWA
backend/     Symfony API
contracts/   OpenAPI aus API Platform, JSON Schema für Sync und Export
design/      Designsystem
docs/        Architektur, Roadmap, ADRs, offene Fragen
.claude/     Einstellungen und Skills für Claude Code
.github/     Workflows, Vorlagen, Dependabot
compose.yaml Lokale Umgebung mit Docker
```

- Ordner innen sind nach Fachlichkeit geschnitten, nicht nach Technik.
- Frontend und Backend haben eigene Abhängigkeiten und eigene CI Jobs, die nur bei Änderungen im jeweiligen Ordner laufen.
- Die Schemas der Datensätze stehen im Frontend Code und werden nach `contracts/schema/` geschrieben, siehe ADR 0009. Ein Test prüft den Gleichstand. Die Typen für die API entstehen später aus `contracts/openapi.json`.
- Kein `package.json` im Wurzelordner. Commitlint läuft über `frontend/`.

## Frontend

**Entschieden:** Vue 3 mit Composition API und `<script setup>`, Vite, TypeScript strikt, Pinia, Dexie.

| Schicht | Aufgabe | Werkzeug |
| --- | --- | --- |
| UI | Seiten und Komponenten aus dem Designsystem | Vue SFC, CSS Variablen aus `design/tokens.css` |
| Zustand | Aktiver Hund, Ansichten, Formulare | Pinia Store pro Feature |
| Domäne | Verhältnisse, aufbauende Sätze, Vergleiche, Muster | Reine TypeScript Funktionen, voll getestet |
| Daten | Lesen, Schreiben, Änderungsprotokoll | Dexie mit liveQuery, ein Repository pro Entität |
| Sync | Abgleich mit dem Konto | Eigener Sync Dienst im Hintergrund |

**Vorschlag:** PWA mit `vite-plugin-pwa` im Modus injectManifest. App Shell vorab gecacht. Neue Version zeigt „Neue Version bereit“, Neuladen erst auf Klick. `navigator.storage.persist()` beim ersten echten Eintrag.

**Umgesetzt, siehe ADR 0010:** Web Share Target im Manifest mit `GET` auf `/teilen`. Die Seite legt den Link als Methode an oder in den Eingang. iOS kann das nicht, dort gibt es „Link einfügen“.

Seiten der App:

| Adresse | Inhalt |
| --- | --- |
| `/willkommen`, `/willkommen/hund`, `/willkommen/sicherung` | Onboarding, ohne Hund führt jede Adresse hierher |
| `/` | Heute mit Spazierweg, Affirmation, Einträgen und Gassi |
| `/eintrag`, `/eintrag/:id` | „Gut geklappt“ anlegen und ändern |
| `/schnellcheck`, `/gassi/:id` | Schnellcheck und Details mit Tags und Notiz |
| `/erste-male`, `/erste-male/neu`, `/erste-male/:id` | Zettelwand |
| `/themen`, `/themen/:id`, `/themen/eingang`, `/teilen` | Themen, Methoden, Aufgaben, geteilte Links |
| `/fortschritt` | Kennzahlen, Wochen, Vergleich, Muster |
| `/mehr`, `/mehr/hunde`, `/mehr/sichern`, `/mehr/datenschutz` | Hunde, Sicherung, Rechtliches |
| `/bausteine` | Galerie der Bausteine, nicht in der Navigation |

Die Datenschicht wird beim Start einmal geöffnet (`src/app/bootstrap.ts`) und über `dataLayer()` an die Stores gegeben. `useLive` verbindet Dexie liveQuery mit Vue.

Barrierefreiheit: semantisches HTML, sichtbarer Fokus, Treffflächen ab 44px, Zähler mit `aria-live`, `prefers-reduced-motion` schaltet Animationen ab.

## Datenmodell

**Entschieden:** local first mit UUID, `updatedAt` und `deletedAt`.

Gemeinsame Felder jedes Datensatzes:

| Feld | Typ | Zweck |
| --- | --- | --- |
| `id` | UUID v7 | Eindeutig auf allen Geräten, zeitlich sortierbar |
| `createdAt` | ISO Zeitpunkt | Anzeige und Vergleiche |
| `updatedAt` | ISO Zeitpunkt | Neuester Stand gewinnt |
| `deletedAt` | ISO Zeitpunkt oder leer | Weiches Löschen, wird synchronisiert |
| `deviceId` | UUID | Woher die letzte Änderung kam |
| `rev` | Zahl | Serverversion, lokal leer bis zum ersten Sync |
| `dirty` | Boolean, nur lokal | Wartet auf Upload |

Entitäten Phase 1 (**Vorschlag**, ADR 0009). Die Felder stehen in `frontend/src/data/schema/entities.ts` und als JSON Schema in `contracts/schema/`:

| Entität | Tabelle | Felder neben den Sync Feldern | Bezug |
| --- | --- | --- | --- |
| Dog | `dogs` | `name`, `color`, `sex`, `born`, `archivedAt` | Wurzel |
| Walk | `walks` | `walkedAt`, `managed`, `avoided`, `escalated` | Dog |
| TaskCheck | `taskChecks` | `done` | Walk, Task |
| Moment | `moments` | `text`, `distanceMeters`, `snack`, `happenedAt` | Dog, Topic |
| FirstTime | `firstTimes` | `title`, `happenedOn`, `category`, `note`, `noteColor` | Dog, Moment |
| Topic | `topics` | `title`, `place`, `status`, `statusChangedAt` | Dog |
| Method | `methods` | `title`, `source`, `url`, `status` | Topic |
| Task | `tasks` | `title`, `active`, `position`, höchstens 3 aktiv je Hund | Dog, Topic, Method |
| Tag | `tags` | `name`, `group` (`environment`, `self`, `dog`), `builtIn` | global |
| WalkTag | `walkTags` | nur die Zuordnung | Walk, Tag |
| Note | `notes` | `text`, eine Notiz je Gassi | Walk |
| Affirmation | `affirmations` | `text`, `builtIn` | global |
| InboxItem | `inboxItems` | `url`, `title`, `receivedAt` | global |
| Setting | `settings` | `key`, `value` | global |

Dazu kommt die lokale Tabelle `dogPhotos` mit dem Foto je Hund. Sie hat keine Sync Felder und ist nicht im Export.

Phase 2 ergänzt Aid (Hilfsmittel, Snacks) und HealthEntry (verschlüsselt).

Aufbau unter `frontend/src/data/`:

| Teil | Aufgabe |
| --- | --- |
| `schema/` | Schemas, abgeleitete Typen, Prüfung ohne `eval`, Markierung sensibler Felder |
| `db/` | Dexie Datenbank und die Liste der Schema Versionen |
| `repositories/` | Ein Repository je Entität. Die Basis setzt `updatedAt`, `deviceId` und `dirty`, prüft gegen das Schema und löscht nur weich |
| `seeds/` | 13 Tags und 12 Affirmationen mit festen IDs |
| `exportImport.ts` | Export aller Tabellen und Import in einer Transaktion |
| `index.ts` | `openDataLayer` als einziger Einstieg für Stores |

- Dexie Schema hat eine Versionsnummer. Jede Änderung bekommt eine Upgrade Funktion und einen Test.
- Export und Import als JSON nutzen dasselbe Schema wie der Sync. Es liegt in `contracts/`.
- Der Export enthält auch weich Gelöschtes, aber weder `dirty` noch Einstellungen mit dem Präfix `device.`.
- Import: bei gleicher ID gewinnt das neuere `updatedAt`, bei Gleichstand der lokale Stand. Eine Datei, die nicht zum Schema passt, ändert nichts.
- Gelöscht wird ohne Kaskade. Abfragen gehen immer vom Elternteil aus.

## Konto und Sync

**Entschieden:** Konto freiwillig, lokale Daten werden beim Anlegen übernommen.

**Vorschlag** für den Ablauf:

- Empfehlung nach dem 5. Eintrag, höchstens einmal pro Woche. „Später“ blendet aus, ohne Druck.
- Beim Anlegen werden alle lokalen Datensätze als dirty markiert und in Paketen zu 200 hochgeladen. Idempotent über die UUID, Abbruch wird fortgesetzt. Erst danach „Alles gesichert“.
- Anmeldung auf einem Gerät mit Daten: „Daten zusammenführen“ (Standard) oder „Nur Kontodaten nutzen“.
- Push: `POST /api/sync/push`. Pull: `GET /api/sync/pull?since=<rev>`. Der Server vergibt pro Konto eine fortlaufende Revision.
- Konflikt: neueres `updatedAt` gewinnt, bei Gleichstand die höhere `deviceId`. Zeitstempel aus der Zukunft kappt der Server.
- Der Server speichert generisch in `sync_record` mit JSON Nutzlast. Neue Entitäten brauchen keine Backend Migration.
- Fotos bleiben in Phase 1 lokal.
- Konto löschen entfernt alle Serverdaten sofort. Lokale Daten bleiben auf Wunsch.

## Login

**Vorschlag.** Kein Passwort.

- Magic Link per Mail plus 6 stelliger Code, wichtig für installierte PWAs auf iOS. 15 Minuten gültig, einmal nutzbar, nur als Hash gespeichert. Höchstens 5 Anfragen pro Stunde und Adresse.
- Danach optional Passkey über `web-auth/webauthn-symfony-bundle`.
- Sitzung als Cookie HttpOnly, Secure, SameSite=Strict, 90 Tage. Kein Token im JavaScript.

## Verschlüsselung

**Entschieden:** Gesundheitsdaten verlassen das Gerät nur verschlüsselt.

**Vorschlag:** alle Nutzlasten Ende zu Ende verschlüsseln. AES GCM 256 über Web Crypto, eigener IV pro Datensatz. Datenschlüssel umhüllt mit Wiederherstellungscode (Argon2id als selbst gehostetes WASM), optional an den Passkey gebunden (PRF). Verlorener Code ohne Gerät heißt: Daten weg. Umfang ist eine offene Frage.

## Backend

**Entschieden:** PHP 8.5, Symfony 7.4 LTS, API Platform, Doctrine, MariaDB oder MySQL, Messenger per Cron.

| Modul | Inhalt |
| --- | --- |
| Account | Konto, Magic Link, Passkeys, Sitzungen |
| Sync | Push und Pull, Revisionen |
| Feedback | Idee, Fehler, Lob, Mail an Basti über Messenger |
| Survey | Mini Fragen und Antworten |
| Admin | Feedback lesen, Fragen pflegen (Werkzeug offen) |
| Health | `GET /api/health` für den Deploy |

Messenger: Transport Doctrine. Cron jede Minute mit `flock -n var/consume.lock php bin/console messenger:consume async --time-limit=55 --memory-limit=128M`.

Schutz: RateLimiter pro IP und Konto, Honeypot statt Captcha, CORS nur eigene Domain, Fehler im Format RFC 7807 ohne Stacktrace.

## Datenschutz und Sicherheit

**Entschieden:** DSGVO streng.

- Ohne Konto verlässt nichts das Gerät außer Feedback und Mini Fragen, die die Person selbst abschickt.
- Keine Cookies außer der Sitzung. Kein Tracking, also kein Cookie Banner.
- Server Logs mit gekürzter IP, 7 Tage.
- Strenge Content Security Policy, keine Inline Skripte. HSTS, `Referrer-Policy: no-referrer`, `Permissions-Policy`.
- Datenschutzerklärung in der App. Impressum: https://bastianswelt.de/impressum.
- Auftragsverarbeitung mit netcup. Datenbank Backups verschlüsselt, 14 Tage.

## Tooling und Qualität

**Entschieden.** Jede Prüfung läuft lokal über Lefthook und noch einmal in CI. CI ist verbindlich.

| Bereich | Backend | Frontend |
| --- | --- | --- |
| Stil | PHP CS Fixer, PSR 12 | Prettier |
| Linter | PHPStan max mit Symfony und Doctrine Erweiterung | ESLint, `typescript-eslint` strict, `eslint-plugin-vue` |
| Typen | `declare(strict_types=1)` in jeder Datei | `vue-tsc --noEmit`, `strict`, `noUncheckedIndexedAccess` |
| Refactoring | Rector, in CI mit `--dry-run` | |
| Unit Tests | PHPUnit, mindestens 80 % | Vitest mit `fake-indexeddb`, mindestens 80 % |
| Integration | PHPUnit gegen MariaDB im CI Service Container | |
| E2E | | Playwright: Chromium, Firefox, WebKit, Pixel 7, iPhone 14 |
| Barrierefreiheit | | `@axe-core/playwright`, null Verstöße WCAG 2.2 AA |
| Abhängigkeiten | `composer audit` | `npm audit --audit-level=high` |
| Geheimnisse | Gitleaks | Gitleaks |
| Analyse | PHPStan streng (CodeQL kann kein PHP) | CodeQL |
| Commits | Commitlint, Conventional Commits | |

Lefthook:

- pre-commit: Gitleaks auf gestagten Dateien, PHP CS Fixer, Prettier, ESLint auf geänderten Dateien.
- commit-msg: Commitlint.
- pre-push: PHPStan, vue-tsc, Unit Tests beider Seiten, Audits.

Dependabot hält Composer, npm und Actions aktuell, wöchentlich gruppiert.

## CI/CD und Releases

**Entschieden:** `main` und `develop` nur per PR mit Pflichtchecks. Kein Staging, `develop` deployt nicht. Einfaches rsync, kein atomares Deploy. Semver mit automatischen Releases.

| Workflow | Auslöser | Jobs |
| --- | --- | --- |
| `ci.yml` | PR und Push auf `develop`, `main` | Gitleaks, Commitlint, Backend, Frontend, E2E mit axe, Audits |
| `codeql.yml` | PR, Push, wöchentlich | CodeQL |
| `release.yml` | Push auf `main` | release-please: Release PR mit Changelog, danach Tag und Release (**Vorschlag**) |
| `deploy.yml` | Release veröffentlicht | Build, Paket, rsync, Migrationen, Prüfung |

Deploy:

1. CI baut das Paket: Frontend `dist`, Backend mit `composer install --no-dev --optimize-autoloader`.
2. rsync per SSH direkt in den App Ordner, `--delete-after`. Ausgenommen sind `.env.local` und `var/`.
3. Per SSH: Doctrine Migrationen und `cache:clear`. Migrationen bleiben abwärtskompatibel.
4. Prüfung: `GET /api/health` und Startseite. Schlägt sie fehl, wird der Workflow rot.
5. Zurück: derselbe Workflow per Hand mit Auswahl eines alten Tags.

Während des Uploads kann für Sekunden ein gemischter Stand entstehen. Das ist vertretbar, die PWA läuft aus dem Cache weiter.

Versionen: `feat` hebt Minor, `fix` hebt Patch. Bis zum öffentlichen Start bleibt die Version unter 1.0.0. Die Version steht in den Einstellungen und geht mit dem Feedback mit.
