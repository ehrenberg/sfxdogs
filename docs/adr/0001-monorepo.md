# 0001 Monorepo

Status: Entschieden
Datum: 2026-12-09

## Kontext

Frontend und Backend entstehen gleichzeitig und teilen Verträge für API und Sync. Eine Person entwickelt, unterstützt von Claude Code.

## Entscheidung

Ein Repository mit `frontend/`, `backend/`, `contracts/`, `design/` und `docs/`. Jede Seite hat eigene Abhängigkeiten und eigene CI Jobs. `main` und `develop` sind geschützt und nur per PR mit Pflichtchecks erreichbar.

## Folgen

Änderungen an API und Client landen in einem PR. Claude Code sieht beide Seiten. CI muss Jobs nach geänderten Pfaden filtern.
