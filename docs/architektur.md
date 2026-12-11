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
| Datenbank | MySQL 8.4 | Doctrine ORM, Doctrine Migrations |
| Hintergrundjobs | Cron, kein Supervisor | Messenger Worker startet jede Minute mit Zeitlimit |
| Zugang | SSH, kein rsync auf dem Server | Deploy per tar über SSH aus GitHub Actions |
| Mail | Postfach beim Hoster | Symfony Mailer über SMTP (offen, siehe Fragen) |

Die Document Root der Subdomain zeigt auf `backend/public/` im App Ordner. Der Deploy legt die gebaute PWA dort ab. Apache liefert sie direkt aus, `.htaccess` schickt nur `/api` an Symfony. Einrichtung und Ablauf: `docs/betrieb.md`.

## Lokale Umgebung

**Entschieden.** Lokal läuft alles in Docker Compose, siehe ADR 0008. Der Server bleibt ohne Docker.

| Dienst | Image | Aufgabe |
| --- | --- | --- |
| `php` | PHP 8.5 CLI mit Composer, aus `backend/docker/` | Symfony, Prüfungen und Tests des Backends |
| `db` | MySQL 8.4 | Datenbank für Entwicklung und Tests |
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
- Frontend und Backend haben eigene Abhängigkeiten und eigene CI Jobs. Sie laufen bei jedem PR und jedem Push auf `develop` und `main`, damit sie als Pflichtchecks taugen.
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
| `/mehr/konto`, `/willkommen/konto`, `/konto/bestaetigen` | Konto anlegen, anmelden, abgleichen, löschen |
| `/mehr/feedback` | Feedback mit Vorschau dessen, was gesendet wird, und der Schalter für Mini Fragen |
| `/admin` | Admin: Übersicht mit Zahlen, nur für Admins. Darunter `/admin/feedback`, `/admin/fragen`, `/admin/begriffe` |
| `/bausteine` | Galerie der Bausteine, nicht in der Navigation |

Die Datenschicht wird beim Start einmal geöffnet (`src/app/bootstrap.ts`) und über `dataLayer()` an die Stores gegeben. `useLive` verbindet Dexie liveQuery mit Vue. Live Abfragen laufen immer über `observe` aus `src/data/repositories/liveQuery.ts`, nur so verfolgt Dexie auch Lesezugriffe nach dem ersten `await`.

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
| Aid | `aids` | `name`, `rating` (`helps`, `okay`, `doesNotFit`), `note` | Dog |
| HealthEntry | `healthEntries` | `kind` (`vet`, `medication`, `weight`, `heat`, `pain`), `title`, `note`, `happenedOn`, `time`, `until`, `weightGrams` | Dog |
| DogLook | `dogLooks` | `size`, `coat`, `secondCoat`, `pattern`, `ears`, `tail`, `snout`, `fur`, `collar`, `extra` | Dog |

Das Foto je Hund ist seit Dexie Version 5 die Entität Photo in der Tabelle `photos` mit `dogId`, `mimeType` und `data` als Base64, höchstens 200 kB. Es geht wie alles andere verschlüsselt in den Abgleich und ist freiwilliger Teil des Exports. Die alte lokale Tabelle `dogPhotos` zieht beim Upgrade um und entfällt. Gibt es je Hund mehrere Fotos, gilt das mit dem neuesten `updatedAt`.

DogLook kam mit Dexie Version 6 dazu und hält das Aussehen des Hund Charakters, ein Datensatz je Hund. Die Version legt nur die Tabelle an. Im Export ist sie freiwillig. Gibt es je Hund mehrere, gilt der mit dem neuesten `updatedAt`. Ohne Datensatz rechnet die App ein festes Aussehen aus der Kennung des Hundes.

Dexie Version 4 legt die lokale Tabelle `deviceCache` an. Sie hält, was nur dieses Gerät betrifft und nicht in eine Einstellung passt: abgewählte Begriffe und geladene Vorschläge für „Lernen aus Eingaben“. Sie ist weder im Export noch im Abgleich.

„Lernen aus Eingaben“ unter `/mehr/lernen` ist beim Einrichten sichtbar vorausgewählt (ADR 0015). Die Einstellung `device.learningEnabled` kennt drei Zustände: `true`, `false` und noch nicht entschieden. Unentschiedene Geräte fragt die Startseite einmal, bis dahin wird nichts gesendet. Der Dienst `LearningService` baut das Wochenpaket aus eigenen Tags der Gruppe Umgebung und den Namen von Themen, Methoden und Hilfsmitteln, ohne abgewählte Begriffe. Nach dem Senden holt er die freigegebenen Begriffe. Die Komponente `TermSuggestions` zeigt sie beim Anlegen von Thema, Methode, Hilfsmittel und Tag. Ist es aus, wird nichts geladen und nichts gezeigt.

Aid und HealthEntry kamen in Phase 2 mit Dexie Version 3 dazu. Die Version legt nur die beiden Tabellen an, bestehende Daten bleiben unverändert. Im Export sind beide Tabellen freiwillig, damit ältere Sicherungen weiter gelesen werden.

Der Hund Charakter wird unter `/mehr/aussehen` gestaltet. Wer es dort einschaltet, sieht ihn in einer 3D Szene auf der Startseite. Standard ist aus. `features/charakter/domain/` rechnet Aussehen, Verhalten, Posen und Regie als reine Funktionen. `features/charakter/scene/` baut daraus mit three.js Modell und Welt aus einfachen Körpern, ohne Modelldateien. three.js ist gebündelt und wird erst mit der Szene geladen. Farben kommen aus den Tokens. Die Szene sendet nichts. Einzelheiten in ADR 0016.

Die Karte „Unsere Woche“ unter `/fortschritt/woche` wird auf dem Gerät auf ein Canvas gezeichnet. `features/woche/domain/weekCard.ts` rechnet Inhalt und Zeichenschritte als reine Funktionen aus, `paintCard.ts` setzt sie um. Die Farben kommen zur Laufzeit aus den Tokens. Gespeichert wird als PNG, geteilt über Web Share, wenn das Gerät Dateien teilen kann. Die App selbst sendet dabei nichts.

Snacks sind keine eigene Entität. Die Rangliste wird aus dem Feld `snack` der guten Momente der letzten 28 Tage berechnet.

Gesundheit geht mit dem Konto verschlüsselt in den Abgleich wie jede andere Tabelle, ohne eigenen Schalter (ADR 0014). Ohne Konto bleibt sie auf dem Gerät. Im Paket für „Lernen aus Eingaben“ ist sie nie.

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

**Umgesetzt, siehe ADR 0011:**

- Empfehlung auf Heute nach dem 5. Eintrag, höchstens einmal pro Woche. „Später“ blendet aus, ohne Druck.
- Vor dem Anmelden zeigt die Seite Konto, was gesendet wird. Ohne Konto sendet die App nichts.
- Beim ersten Abgleich mit einem Konto werden alle lokalen Datensätze als dirty markiert und in Paketen zu 100 hochgeladen. Idempotent über die UUID, ein Abbruch wird beim nächsten Abgleich fortgesetzt. Mitgelieferte Tags und Sätze sowie Einstellungen mit dem Präfix `device.` bleiben auf dem Gerät.
- Anmeldung auf einem Gerät mit Daten führt immer zusammen. „Nur Kontodaten nutzen“ gibt es nicht.
- Push: `POST /api/sync/push`. Pull: `GET /api/sync/pull?since=<rev>` in Seiten zu 200. Der Server vergibt pro Konto eine fortlaufende Revision und sperrt dafür die Zeile des Kontos.
- Nach einem bestätigten Push merkt sich das Gerät die Revision im Feld `rev`.
- Konflikt: neueres `updatedAt` gewinnt, bei Gleichstand die höhere `deviceId`. Dieselbe Regel gilt auf dem Server und auf dem Gerät. Zeitstempel aus der Zukunft kappt der Server.
- Der Server speichert generisch in `sync_record`. Er sieht Tabelle, ID, `updatedAt`, `deviceId`, ein Löschkennzeichen und die verschlüsselte Nutzlast. Neue Entitäten brauchen keine Backend Migration.
- Dieselbe Einstellung von zwei Geräten wird beim Abgleich zu einem Datensatz, der neuere gewinnt.
- Der Abgleich läuft beim Start, wenn das Gerät wieder online ist, wenn die App sichtbar wird und drei Sekunden nach einer Änderung. Der Zustand liegt in der Tabelle `syncState` (Dexie Version 2), sie wird weder gesichert noch abgeglichen.
- Was das Gerät nicht entschlüsseln oder nicht prüfen kann, überspringt es.
- Fotos der Hunde gehen als Entität Photo mit, verkleinert auf 512 px und höchstens 200 kB.
- Konto löschen entfernt alle Serverdaten sofort. Lokale Daten bleiben.
- Abmelden lässt den Schlüssel auf dem Gerät, damit dieselbe Person sich ohne Code wieder anmelden kann.

## Login

**Umgesetzt, siehe ADR 0011.** Kein Passwort.

- Mail mit 6 stelligem Code und Link. 15 Minuten gültig, einmal nutzbar, nur als Hash gespeichert, höchstens 5 Fehlversuche. Höchstens 5 Anfragen pro Stunde und Adresse, 20 pro Stunde und IP.
- Der Link trägt das Token hinter der Raute (`/konto/bestaetigen#token=`), damit es in keinem Server Log steht.
- Sitzung als Cookie `sfx_session`: HttpOnly, SameSite=Strict, Pfad `/api`, 90 Tage, Secure sobald die Anfrage über HTTPS kommt. Der Server kennt nur den Hash. Kein Token im JavaScript.
- Kein `symfony/security-bundle`. `SessionManager` prüft die Sitzung, Controller rufen `requireAccount` auf.
- Passkeys folgen nach dem Start.

## Verschlüsselung

**Entschieden:** Gesundheitsdaten verlassen das Gerät nur verschlüsselt.

**Umgesetzt, siehe ADR 0011:** alle Nutzlasten Ende zu Ende.

- AES GCM 256 über Web Crypto, eigener IV pro Datensatz. Tabelle und ID sind als zusätzliche Daten gebunden, eine Nutzlast lässt sich nicht unter einen anderen Datensatz schieben.
- Der Datenschlüssel entsteht auf dem Gerät und liegt dort nicht auslesbar in IndexedDB.
- Der Wiederherstellungscode hat 160 Bit, gezeigt in acht Gruppen zu vier Zeichen. Daraus entsteht mit PBKDF2 (SHA 256, 210 000 Runden) der Schlüssel, der den Datenschlüssel umhüllt. Der Server speichert nur diese Hülle.
- Ein zweites Gerät braucht den Code einmal. Ein falscher Code scheitert an der Hülle, nicht am Server.
- Verlorener Code ohne Gerät heißt: Daten auf dem Server sind weg. Die App sagt das beim Anlegen.

## Backend

**Entschieden:** PHP 8.5, Symfony 7.4 LTS, API Platform, Doctrine, MySQL 8.4 wie bei netcup, Messenger per Cron.

| Modul | Inhalt |
| --- | --- |
| Account | Konto, Magic Link, Passkeys, Sitzungen |
| Sync | Push und Pull, Revisionen |
| Feedback | `POST /api/feedback`: Idee, Fehler, Lob. Gespeichert werden nur Art, Text, Version und auf Wunsch eine Adresse. Mail an `FEEDBACK_TO` über Messenger |
| Survey | `GET /api/survey/current`, `POST /api/survey/answers`. Antworten ohne jede Kennung |
| Learning | `POST /api/learning/packages`, `DELETE /api/learning/packages/{Kennung}`, `GET /api/learning/terms` für freigegebene Begriffe in der Schreibweise des ersten Geräts. Tabellen `learning_term`, `learning_sighting`, `learning_contributor`. Die Kennung liegt nur als HMAC vor. Pflege: `GET /api/admin/learning` zeigt Begriffe ab dem ersten Gerät und alle übernommenen, `PUT /api/admin/learning/{id}/approved` übernimmt in die Auswahl für alle. Übernommene bleiben, auch ohne Gerät |
| Admin | `/api/admin/…`: `GET /api/admin/overview` mit Zahlen zu Konten, Geräten, Datensätzen, Feedback, Fragen und Begriffen. Feedback lesen und löschen, Fragen anlegen, freischalten, auswerten. Nur für Adressen aus `ADMIN_EMAILS`. Oberfläche in der App unter `/admin` |
| Health | `GET /api/health` für den Deploy |

Messenger: Transport Doctrine. Cron jede Minute mit `php bin/console messenger:consume async --time-limit=55 --memory-limit=128M`. `flock` gibt es bei netcup nicht, die Warteschlange gibt jede Nachricht nur an einen Lauf.

Schutz: RateLimiter pro IP und Konto (Feedback 5, Antworten 20, Anmelden 20 pro Stunde und IP, Abgleich 600 pro Stunde und Konto), Honeypot statt Captcha, CORS nur eigene Domain, Fehler im Format RFC 7807 ohne Stacktrace.

## Datenschutz und Sicherheit

**Entschieden:** DSGVO streng.

- Ohne Konto verlässt nichts das Gerät außer Feedback und Mini Fragen, die die Person selbst abschickt. Mini Fragen sind aus, bis man sie einschaltet. Erst dann fragt die App höchstens alle zwölf Stunden nach einer Frage.
- Keine Cookies außer der Sitzung. Kein Tracking, also kein Cookie Banner.
- Server Logs mit gekürzter IP, 7 Tage.
- Strenge Content Security Policy, nur eigene Quellen, keine Inline Skripte und keine Inline Stile. HSTS, `Referrer-Policy: no-referrer`, `Permissions-Policy`. Die Werte stehen in `frontend/build/securityHeaders.ts` und in `backend/public/.htaccess`, ein Test hält beide gleich. Die E2E Tests laufen unter derselben Policy.
- Antworten der API tragen `Cache-Control: no-store`.
- `app:cleanup` entfernt täglich abgelaufene Anmeldecodes und Sitzungen.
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
| Integration | PHPUnit gegen MySQL 8.4 im CI Service Container | |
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

**Entschieden:** `main` und `develop` nur per PR mit Pflichtchecks. Kein Staging, `develop` deployt nicht. Einfacher Upload per tar über SSH, kein atomares Deploy. Semver mit automatischen Releases.

| Workflow | Auslöser | Jobs |
| --- | --- | --- |
| `ci.yml` | PR und Push auf `develop`, `main` | Gitleaks, Backend mit MySQL 8.4, Frontend, E2E mit axe, Audits |
| `codeql.yml` | PR, Push, wöchentlich | CodeQL |
| `release.yml` | Push auf `main` | release-please: Release PR mit Changelog, danach Tag und Release. Geschrieben, noch nie gelaufen |
| `deploy.yml` | Release veröffentlicht oder von Hand mit Tag | Build, Paket, Upload, Migrationen, Prüfung |

Deploy:

1. CI baut das Paket: Frontend `dist`, Backend mit `composer install --no-dev --optimize-autoloader`.
2. Das Paket geht als tar über SSH nach `backend.new`. `.env.local` wird kopiert, `var/` verschoben, dann tauscht der Server `backend.new` gegen `backend`. So bleiben keine alten Dateien liegen.
3. Per SSH: Doctrine Migrationen und `cache:clear`. Migrationen bleiben abwärtskompatibel.
4. Prüfung: `GET /api/health` und Startseite. Schlägt sie fehl, wird der Workflow rot.
5. Zurück: derselbe Workflow per Hand mit Auswahl eines alten Tags.

Während des Uploads kann für Sekunden ein gemischter Stand entstehen. Das ist vertretbar, die PWA läuft aus dem Cache weiter.

Versionen: `feat` hebt Minor, `fix` hebt Patch. Bis zum öffentlichen Start bleibt die Version unter 1.0.0. Die Version steht in den Einstellungen und geht mit dem Feedback mit.
