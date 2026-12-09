---
name: sfx-pruefen
description: SFX Dogs vollständig prüfen. Nutzen vor jedem Commit, vor jedem PR, vor jedem Bericht an Basti und wenn nach Tests, prüfen oder „läuft alles“ gefragt wird.
---

# SFX Dogs prüfen

Prüfe alles, was die CI auch prüft. Erst wenn alles grün ist, gilt eine Aufgabe als fertig.

## Ablauf

1. `git status` und `git diff --stat`: Welche Seiten sind betroffen?
2. Immer: `gitleaks git --staged --redact --no-banner` und `gitleaks dir . --redact --no-banner`.
3. Backend, wenn `backend/` betroffen ist, im Ordner `backend/`:
   - `vendor/bin/php-cs-fixer check --diff`
   - `vendor/bin/phpstan analyse --no-progress`
   - `vendor/bin/rector process --dry-run`
   - `vendor/bin/phpunit` mit Abdeckung, mindestens 80 %
   - `composer audit`
4. Frontend, wenn `frontend/` betroffen ist, aus dem Wurzelordner in Docker:
   - `docker compose run --rm -T --no-deps node npm run check` (Prettier, ESLint, vue-tsc, Vitest mit Abdeckung mindestens 80 %, Build)
   - `docker compose run --rm -T e2e npm run e2e` (Playwright in fünf Projekten, axe auf jeder Seite)
   - `docker compose run --rm -T --no-deps node npm audit --audit-level=high`
5. Doku: Passt `docs/architektur.md` noch? Braucht es ein ADR? Ist die Roadmap aktuell?
6. Regeln aus `CLAUDE.md` gegenprüfen:
   - keine Code Kommentare im Diff
   - keine Bindestriche oder Gedankenstriche in UI Texten und Doku
   - keine externen URLs zur Laufzeit, keine CDNs
   - keine fest eingetragenen Farbwerte außerhalb von `design/`

Sobald das Backend Gerüst steht, ersetze die Befehle für das Backend durch die `composer run` Skripte in Docker.

## Fehler

- Fehler beheben, nicht umgehen. Kein `--no-verify`, keine Baseline, kein `skip` in Tests, kein `@ts-ignore`.
- Nach einem Fehler nur den betroffenen Schritt wiederholen, am Ende einmal alles.

## Bericht

Kurz auf Deutsch: was geprüft wurde, Ergebnis je Schritt, Abdeckung beider Seiten, was offen ist.
