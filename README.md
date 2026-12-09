# SFX Dogs

Special Effects Dogs ist ein kostenloses Trainingstagebuch für Menschen mit reaktiven Hunden. Eine PWA, die offline funktioniert. Ein Konto ist freiwillig.

## Ordner

| Ordner | Inhalt |
| --- | --- |
| `frontend/` | Vue PWA, entsteht in Epic E3 |
| `backend/` | Symfony API, entsteht in Epic E2 |
| `contracts/` | OpenAPI und JSON Schema |
| `design/` | Designsystem mit Tokens, Schriften, Icons und Logo |
| `docs/` | Architektur, Roadmap, Entscheidungen, offene Fragen |

## Einstieg

1. `CLAUDE.md` lesen. Dort stehen Regeln, Stack und Ablauf.
2. Werkzeuge installieren: `git`, `docker` mit Compose, `lefthook`, `gitleaks`. PHP, Composer, Node und MariaDB laufen in Docker.
3. Hooks aktivieren: `lefthook install`.
4. Nächste Schritte stehen in `docs/roadmap.md` unter „E1 im Detail“.

## Zweige

- `main`: ausgelieferter Stand. Jedes Release deployt.
- `develop`: Integration. Deployt nicht.
- Arbeit läuft in `feat/...`, `fix/...`, `chore/...` oder `docs/...` und geht per PR nach `develop`.

## Lizenz

MIT, siehe `LICENSE`. Wer den Code nutzt, nennt Bastian Ehrenberg. Die Schriften unter `design/fonts/` stehen unter SIL OFL 1.1.

## Impressum

https://bastianswelt.de/impressum
