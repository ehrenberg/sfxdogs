---
name: sfx-aufgabe
description: Eine Aufgabe oder ein Epic von SFX Dogs planen und umsetzen. Nutzen, wenn Basti ein Issue nennt, „weiter“, „nächste Aufgabe“, „Epic umsetzen“ oder „Phase umsetzen“ sagt, oder wenn eine Funktion offene Gestaltungsfragen hat.
---

# Aufgabe umsetzen

## 1. Verstehen

- Issue lesen. Epic in `docs/roadmap.md` finden.
- `docs/architektur.md`, passende ADRs und `docs/offene-fragen.md` lesen.
- Bei UI: `design/README.md`, `design/komponenten.md` und den Canvas mit den Screens beachten: https://claude.ai/artifact/1uDPSCY2VtQWWRmPQXYHKJ

## 2. Planen und abstimmen

- Im Plan Modus einen kurzen Plan schreiben: Ziel, betroffene Dateien, Tests, Risiken.
- Offene Fragen als Fragerunde stellen: pro Frage zwei bis drei Optionen und eine Empfehlung.
- Berührt die Aufgabe eine offene Frage aus `docs/offene-fragen.md`, zuerst diese klären.
- Erst nach Freigabe durch Basti bauen.

## 3. Bauen

- Zweig von aktuellem `develop`: `feat/<epic>-<kurz>` oder `fix/<kurz>`.
- Tests zuerst, dann Code. Kleine Commits nach Conventional Commits.
- Regeln aus `CLAUDE.md` und der `CLAUDE.md` im jeweiligen Ordner einhalten.
- Doku im selben Zweig aktualisieren.

## 4. Prüfen

Skill `sfx-pruefen` vollständig ausführen.

## 5. Abschließen

- Roadmap abhaken, beantwortete Fragen aus `docs/offene-fragen.md` entfernen und in ein ADR überführen.
- PR nach `develop` mit der Vorlage. Kritische Stellen ausdrücklich nennen.
- Push und PR nur nach Rückfrage bei Basti.
- Bericht: was gebaut wurde, wie Basti es auf dem Handy testet, was offen ist.
