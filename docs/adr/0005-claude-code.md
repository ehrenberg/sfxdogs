# 0005 Umsetzung mit Claude Code

Status: Entschieden
Datum: 2026-12-09

## Kontext

Basti baut die App neben anderer Arbeit. Claude Code schreibt den Code, Basti steuert und prüft.

## Entscheidung

Das Repo trägt `CLAUDE.md` in Wurzel, Frontend und Backend, Doku unter `docs/`, Einstellungen und Skills unter `.claude/`. Ablauf pro Aufgabe: Issue, Plan Modus, eigener Zweig, Tests zuerst, PR nach `develop`, Review durch Basti.

## Folgen

Harte automatische Prüfungen sind die wichtigste Leitplanke. Doku muss im selben PR wie der Code aktuell gehalten werden.
