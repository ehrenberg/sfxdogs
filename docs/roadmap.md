# Roadmap

Stand 10.12.2026. Die Zeit für das Projekt ist unregelmäßig, deshalb gibt es keine Termine. Aufwand in Personentagen (PT, 8 Stunden) von Basti mit Claude Code. Zum Vergleich steht der Aufwand ohne Claude Code dabei.

Phase 1 mit Claude Code: 26 bis 45 PT. Alle drei Phasen: 45 bis 80 PT.

Nach E6 ist die App lokal nutzbar und kann mit ersten Haltern getestet werden.

## Phase 1: lokale App, Konto und Sync

| Epic | Inhalt | Mit Claude Code | Manuell | Stand |
| --- | --- | --- | --- | --- |
| E1 Repo und Qualität | Monorepo, Branch Protection, Lefthook, Gitleaks, Commitlint, CI Gerüst, Dependabot, CodeQL, CLAUDE.md, Skills | 1 bis 2 | 3 bis 5 | fertig bis auf CodeQL |
| E2 Backend Gerüst | Symfony 7.4, API Platform, Doctrine, MariaDB lokal, PHPStan max, Rector, PHPUnit mit Test DB, Health Endpunkt | 1 bis 2 | 2 bis 3 | fertig |
| E3 Frontend Gerüst | Vite, Vue, TS strikt, Pinia, Router, Vitest, Playwright mit axe, PWA Grundlage, Schriften und Tokens | 2 bis 4 | 5 bis 8 | fertig |
| E4 Deploy Kette | Subdomain, SSH Key, release-please, Deploy per tar über SSH, „Hallo SFX Dogs“ live | 1 bis 2 | 2 bis 3 | vorbereitet: Workflows, `.htaccess`, `docs/betrieb.md`. Zugänge und erster Lauf offen |
| E5 Datenschicht | Dexie Schema, Sync Felder, Repositories, Export und Import JSON | 2 bis 3 | 4 bis 6 | fertig |
| E6 Kernfunktionen | Hunde und Umschalter, Heute mit Spazierweg und Affirmation, „Gut geklappt“, Schnellcheck, Details später, Erste Male | 4 bis 7 | 10 bis 15 | fertig |
| E7 Themen und Methoden | Themen, Methoden, Aufgaben (höchstens 3), Eingang, Web Share Target | 2 bis 4 | 5 bis 8 | fertig |
| E8 Fortschritt und Muster | Kennzahlen, Wochenbalken, Weißt du noch, Vergleiche, Muster aus Tags | 2 bis 3 | 5 bis 8 | fertig |
| E9 Feedback und Mini Fragen | API, Mail per Messenger, Honeypot, Rate Limit, Admin | 2 bis 3 | 4 bis 6 | fertig |
| E10 Konto und Login | Magic Link mit Code, Passkey, Sitzungen, Konto löschen | 2 bis 4 | 5 bis 8 | fertig, Passkey folgt nach dem Start (ADR 0013) |
| E11 Verschlüsselung und Sync | Schlüssel, Wiederherstellungscode, Push und Pull, Übernahme, Zusammenführen | 5 bis 8 | 10 bis 15 | fertig |
| E12 Start | Datenschutzerklärung, Sicherheits Header, Lasttest, Version 0.1.0 für Testnutzer | 2 bis 3 | 3 bis 5 | Datenschutz und Sicherheits Header fertig. Lasttest und Version 0.1.0 brauchen den Server |

## Phase 2: weitere Module

| Epic | Inhalt | Mit Claude Code | Manuell |
| --- | --- | --- | --- |
| E13 Gesundheit | Tierarzt, Medikamente, Gewicht, Läufigkeit, Schmerzen, verschlüsselt. Fertig | 2 bis 4 | 5 bis 8 |
| E14 Hilfsmittel und Snacks | Zähler, Bewertung, Top Snacks. Fertig | 1 bis 2 | 3 bis 5 |
| E15 Unsere Woche | Karte als Bild für den Gruppenchat, Web Share. Fertig | 1 bis 2 | 3 bis 5 |
| E22 Hund Charakter | Gestalter für das Aussehen, einschaltbare 3D Szene auf der Startseite mit 17 Verhalten, Streicheln, Ball, Leckerli, Pause. Fertig, siehe ADR 0016 | 2 bis 4 | 10 bis 20 |
| E16 Lernen aus Eingaben | Opt in, wöchentlicher Upload, Zählung, Freigabe im Admin. Fertig, mit abwählbaren Begriffen und Vorschlägen beim Anlegen | 2 bis 4 | 5 bis 8 |

## Phase 3: Trainer

Geplant in `docs/phase-3-trainer.md`, noch nicht begonnen. Kurse werden im Datenmodell mitgedacht und zuletzt gebaut.

| Epic | Inhalt | Mit Claude Code | Manuell |
| --- | --- | --- | --- |
| E17 Freigabe pro Hund | Einladungslink, Rollen für Trainer und Bezugspersonen, Widerruf, Schlüsselteilung | 7 bis 11 | 14 bis 20 |
| E18 Trainer Arbeitsbereich | Lesen, Kommentare, Pläne und Aufgaben | 4 bis 7 | 10 bis 15 |
| E19 Kurse | Kursstruktur, Teilnehmer, Inhalte | 4 bis 8 | 10 bis 20 |

## Danach

| Epic | Inhalt | Mit Claude Code | Manuell |
| --- | --- | --- | --- |
| E20 Dunkles Theme | Zweiter Satz Tokens, Umschalter, jede Seite mit axe geprüft | 2 bis 4 | 5 bis 8 |
| E21 Passkeys | Anmeldung mit Passkey neben dem Code per Mail | 2 bis 3 | 4 bis 6 |

Version 0.1.0 testen zuerst ein paar Bekannte von Basti.

Größte Unsicherheiten: E6 (Feinschliff auf echten Geräten) und E11 (Sync und Schlüssel auf iOS).

## E1 im Detail

Schon erledigt mit dem Grundgerüst:

- [x] Monorepo Ordner, README, CLAUDE.md für Wurzel, Frontend und Backend
- [x] Doku: Architektur, Roadmap, offene Fragen, erste ADRs
- [x] Designsystem im Repo unter `design/`
- [x] `.claude/settings.json` und Skills
- [x] `.editorconfig`, `.gitignore`, `.gitattributes`, `lefthook.yml`, `.gitleaks.toml`
- [x] PR Vorlage, Issue Vorlagen, Dependabot, CI mit Gitleaks
- [x] Lokales git mit `main` und `develop`

Noch offen:

- [x] GitHub Repo anlegen und als Remote eintragen: https://github.com/ehrenberg/sfxdogs
- [x] Lizenz MIT und lokale Umgebung mit Docker Compose
- [x] Erster Push von `main` und `develop` durch Basti
- [x] Branch Protection für `main` und `develop`: PR Pflicht, Check `gitleaks` grün, lineare Historie, gilt auf `main` auch für Admins. Merge nur als Squash oder Rebase. `develop` ist der Standardzweig
- [ ] Weitere Pflichtchecks eintragen, sobald die Jobs für Backend, Frontend und E2E laufen
- [x] Commitlint in `frontend/`, läuft im Hook `commit-msg`
- [ ] Commitlint als Job in CI
- [ ] CodeQL Workflow, sobald es TypeScript Code gibt
- [x] Lefthook Befehle für das Frontend laufen in Docker
- [x] Lefthook Befehle für das Backend laufen in Docker
- [x] CI Jobs für Frontend, Backend und E2E. Geschrieben am 10.12.2026, der erste Lauf auf GitHub steht aus
