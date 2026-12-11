# SFX Dogs

Special Effects Dogs, kurz SFX Dogs, ist ein kostenloses Trainingstagebuch für Menschen mit reaktiven Hunden. Die App macht kleine Fortschritte sichtbar, sammelt erste Male und ordnet Trainingsthemen. Sie ist ein warmer Begleiter nach einem anstrengenden Gassi.

Basti steuert, prüft und entscheidet. Claude Code schreibt den Code. Diese Datei gilt für das ganze Repo. `frontend/CLAUDE.md` und `backend/CLAUDE.md` ergänzen sie.

## Zusammenarbeit mit Basti

- Sprache ist Deutsch. Kurze Sätze.
- Keine Bindestriche in Texten. Also „Code Kommentare“, nicht mit Bindestrich gekoppelt. Kein Gedankenstrich. Das gilt für Doku, UI Texte, Commit Texte und PR Texte.
- Erst planen, dann abstimmen, dann bauen. Offene Gestaltungsfragen sammelst du und stellst sie als kurze Fragerunde mit Empfehlung.
- Keine Annahmen über offene Punkte aus `docs/offene-fragen.md`. Frag nach.
- Am Ende jeder Aufgabe: kurzer Bericht, was gebaut wurde, was geprüft wurde, was offen ist.

## Feste Regeln

- Keine Code Kommentare. Weder in PHP noch in TypeScript, Vue, CSS, YAML oder Shell. Code erklärt sich über Namen. Ausnahme nur, wo ein Werkzeug eine Annotation braucht.
- Keine KI und kein LLM in der App. Keine bezahlten APIs.
- Keine externen CDNs, keine Google Fonts, keine Tracker, keine Analyse Tools. Alles wird selbst ausgeliefert.
- DSGVO streng. Jede Funktion, die etwas sendet, ist standardmäßig aus und zeigt vorher, was gesendet wird. Einzige Ausnahme ist „Beim Lernen helfen“: Es ist beim Einrichten sichtbar vorausgewählt, siehe ADR 0015. Einträge zur Gesundheit eines Hundes sind keine Gesundheitsdaten nach Art. 9. Sie gehen mit dem Konto verschlüsselt mit wie alle Einträge und werden nie geteilt, siehe ADR 0014.
- Konto ist empfohlen, aber freiwillig. Die App funktioniert ohne Konto vollständig. Ein später angelegtes Konto übernimmt alle lokalen Daten.
- Impressum verweist auf https://bastianswelt.de/impressum. Die App hat nur eine eigene Datenschutzseite.
- Mobil zuerst, 390px Referenzbreite. Trefffläche mindestens 44px.
- Line SVG Icons aus `design/icons/`, keine Emojis.
- Barrierefreiheit WCAG 2.2 AA. axe meldet null Verstöße.

## Ton der App

- Warm, ohne Schuld, ohne Druck. Du statt Sie. Kein Ausrufezeichen.
- Ausweichen ist gutes Management, nie Scheitern. Ein Ausraster heißt „eskaliert“ und ist ruhig gestaltet, nie rot.
- Verhältnisse statt Fehler: „4 von 5 gut gelöst“.
- Fehlermeldungen sagen, was jetzt hilft: „Das hat nicht geklappt. Deine Daten sind noch da. Versuch es gleich nochmal.“
- Details und Beispiele: `design/README.md`.

## Tech Stack

| Bereich | Festgelegt |
| --- | --- |
| Repo | Monorepo mit `frontend/`, `backend/`, `contracts/`, `design/`, `docs/` |
| Frontend | Vue 3, Vite, PWA, TypeScript strikt, Pinia, Vue Router, Dexie (IndexedDB) |
| Backend | PHP 8.5, Symfony 7.4 LTS, API Platform, Doctrine, MySQL 8.4 |
| Jobs | Symfony Messenger, gestartet per Cron |
| Stil | Prettier, PHP CS Fixer mit PSR 12 |
| Linter | ESLint mit `typescript-eslint` strict, PHPStan Level max ohne Baseline, Rector |
| Tests | Vitest, Playwright (Chromium, Firefox, WebKit, mobil), PHPUnit mit echter Datenbank |
| Abdeckung | Mindestens 80 % auf beiden Seiten |
| Sicherheit | Gitleaks lokal und in CI, composer audit, npm audit, CodeQL |
| Barrierefreiheit | axe mit Playwright, Pflicht in CI |
| Git | Lefthook, Conventional Commits, Commitlint |
| Releases | Semver aus Conventional Commits, automatische Releases |
| Lokal | Docker Compose mit den Diensten `php`, `db`, `mail`, `node`, `e2e`. Kein PHP, Composer oder Node direkt auf dem Rechner |
| Hosting | netcup Webhosting 8000, Shared, SSH, PHP 8.5, kein Docker |
| Deploy | Nur aus `main` per Release, Upload als tar über SSH, kein atomares Deploy, kein Staging |

Domain: `sfxdogs.bastianswelt.de`. App und API liegen unter derselben Subdomain, die API unter `/api`.

## Architektur in Kürze

- Local first. Das Gerät ist die Quelle der Wahrheit. Der Server ist Sicherung und Brücke zwischen Geräten.
- Jeder Datensatz hat ab Tag eins die Sync Felder `id` (UUID v7), `createdAt`, `updatedAt`, `deletedAt`, `deviceId`, `rev` und lokal `dirty`. Gelöscht wird nur weich.
- Die Oberfläche spricht nie direkt mit IndexedDB oder dem Server. Immer über Stores und Repositories.
- Abgeleitete Werte wie Kennzahlen und Muster werden nicht gespeichert, sondern berechnet.
- Das Backend kennt keine Fachlogik der App. Es macht Konto, Sync, Feedback, Mini Fragen und Admin.
- Ausführlich: `docs/architektur.md`. Entscheidungen: `docs/adr/`.

## Arbeitsablauf

1. Basti legt eine Aufgabe als GitHub Issue an. Eine Aufgabe ist höchstens einen halben Tag groß.
2. Du planst im Plan Modus und stellst offene Fragen. Basti gibt den Plan frei.
3. Du arbeitest auf einem eigenen Zweig von `develop`: `feat/...`, `fix/...`, `chore/...`, `docs/...`.
4. Tests zuerst. Dann Code. Dann alle Prüfungen lokal, siehe Skill `sfx-pruefen`.
5. Commits nach Conventional Commits, Beschreibung auf Deutsch: `feat(heute): Spazierweg zeigt die letzten 14 Tage`.
6. PR nach `develop` mit der Vorlage aus `.github/`. Basti prüft und merged.
7. `develop` geht per PR nach `main`, wenn ein Stand ausgeliefert wird.

Aufbauphase, Stand 9.12.2026: Basti will derzeit nicht jeden Schritt freigeben, und Pipelines sind vorerst egal. Claude Code plant selbst, hält Entscheidungen als ADR fest, arbeitet lokal auf Zweigen und führt sie lokal nach `develop` zusammen, sobald alle Prüfungen lokal grün sind. Gepusht wird erst, wenn Basti es sagt. Blocker, die nur Basti lösen kann, stehen in `docs/offene-fragen.md`. Sobald Basti das ändert, gilt wieder der Ablauf oben.

Verboten: Push auf `main` oder `develop`, Force Push auf fremde Zweige, `--no-verify`, Tests überspringen oder abschwächen, um grün zu werden, PHPStan Baseline anlegen.

## Doku pflegen

- Jede Architekturänderung aktualisiert `docs/architektur.md` im selben PR.
- Jede neue Grundsatzentscheidung bekommt ein ADR in `docs/adr/`, siehe Skill `sfx-adr`.
- Erledigte Epics und Aufgaben werden in `docs/roadmap.md` abgehakt.
- Beantwortete Fragen wandern aus `docs/offene-fragen.md` in ein ADR oder in die Architektur.

## Kritische Stellen

Hier besonders sorgfältig arbeiten und Basti im PR ausdrücklich darauf hinweisen: Verschlüsselung, Login, Sync Konflikte, Datenbank Migrationen, Datenübernahme beim Anlegen eines Kontos, alles was Daten sendet.

## Wichtige Orte

| Pfad | Inhalt |
| --- | --- |
| `docs/stand.md` | Wo die Arbeit steht und womit die nächste Sitzung beginnt. Zuerst lesen |
| `docs/architektur.md` | Technischer Plan, laufend aktuell |
| `docs/roadmap.md` | Phasen und Epics mit Aufwand |
| `docs/offene-fragen.md` | Was Basti noch entscheiden muss |
| `docs/adr/` | Entscheidungen, eine Datei pro Entscheidung |
| `design/` | Designsystem: Tokens, Schriften, Icons, Logo, Komponentenregeln |
| `contracts/` | OpenAPI und JSON Schema, geteilt zwischen Frontend und Backend |
| `.claude/skills/` | Wiederkehrende Abläufe für Claude Code |

## Befehle

Alles läuft in Docker aus dem Wurzelordner. Auf dem Rechner selbst gibt es kein Node, PHP oder Composer für dieses Projekt.

| Zweck | Befehl |
| --- | --- |
| Hooks installieren | `lefthook install` |
| Geheimnisse prüfen | `gitleaks git --staged` |
| Frontend: Abhängigkeiten | `docker compose run --rm node npm ci` |
| Frontend: starten | `docker compose up node`, dann http://localhost:5173 |
| Frontend: alles prüfen | `docker compose run --rm node npm run check` |
| Frontend: E2E mit axe | `docker compose run --rm e2e npm run e2e` |
| Frontend gegen echtes Backend | `./scripts/e2e-full.sh` |
| Frontend: Audit | `docker compose run --rm node npm audit --audit-level=high` |
| Backend: Abhängigkeiten | `docker compose run --rm php composer install` |
| Backend: starten | `docker compose up php db`, dann http://localhost:8000/api/health |
| Mails lokal lesen | http://localhost:8025, startet mit `php` |
| Backend: alles prüfen | `docker compose run --rm php composer run check` |

Einzelne Skripte im Frontend: `format`, `format:check`, `lint`, `typecheck`, `test`, `test:watch`, `build`, `preview`, `e2e`. Im Backend: `cs:check`, `cs:fix`, `stan`, `rector:check`, `rector:fix`, `test`, `test:unit`.
