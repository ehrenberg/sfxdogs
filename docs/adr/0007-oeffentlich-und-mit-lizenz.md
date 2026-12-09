# 0007 Öffentliches Repo unter MIT Lizenz

Status: Entschieden
Datum: 2026-12-09

## Kontext

Branch Protection und CodeQL gibt es bei GitHub im kostenlosen Tarif nur für öffentliche Repos. Basti will, dass der Code Open Source ist. Wer den Code nutzt, muss Basti nennen.

## Entscheidung

Das Repo liegt öffentlich unter https://github.com/ehrenberg/sfxdogs. Der Code steht unter der MIT Lizenz. Sie erlaubt jede Nutzung, solange der Hinweis auf das Urheberrecht und der Lizenztext erhalten bleiben. Die Wahl der MIT Lizenz ist ein Vorschlag von Claude Code auf Basis dieser beiden Wünsche. Die Schriften unter `design/fonts/` bleiben unter SIL OFL 1.1.

## Folgen

Pflichtchecks und CodeQL sind kostenlos nutzbar. Jeder kann den Code lesen, also dürfen nie Geheimnisse oder echte Nutzerdaten ins Repo. Abgeleitete Projekte dürfen geschlossen sein, müssen Basti aber nennen. Soll auch das verhindert werden, braucht es später eine andere Lizenz wie die AGPL.
