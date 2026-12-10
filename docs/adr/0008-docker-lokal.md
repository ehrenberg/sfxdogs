# 0008 Lokale Entwicklung mit Docker

Status: Entschieden
Datum: 2026-12-09

## Kontext

Das Hosting bei netcup kennt kein Docker. Auf dem Entwicklungsrechner fehlen aber PHP 8.5 und Composer, und die Versionen von Node und Datenbank sollen für alle gleich sein.

## Entscheidung

Lokal läuft alles in Docker Compose. `compose.yaml` im Wurzelordner bindet `backend/compose.yaml` und `frontend/compose.yaml` ein. Die Dienste heißen `php`, `db`, `node` und `e2e`. Alle Prüfungen und Tests starten über `docker compose run`. Lefthook ruft dieselben Befehle auf. Auf dem Rechner selbst braucht es nur `git`, `docker`, `lefthook` und `gitleaks`.

Die CI nutzt weiter die nativen Actions für PHP und Node mit der Datenbank als Service Container, seit dem 10.12.2026 MySQL 8.4. Der Server bleibt ohne Docker, ADR 0004 gilt unverändert.

## Folgen

Die Umgebung ist auf jedem Rechner gleich. Hooks sind etwas langsamer, weil sie Container starten. Die Versionen in Compose und in der CI müssen von Hand gleich gehalten werden.
