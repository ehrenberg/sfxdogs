# Backend

Symfony API von SFX Dogs. Regeln für Claude Code stehen in `CLAUDE.md`.

Stack: PHP 8.5, Symfony 7.4 LTS, API Platform 5, Doctrine ORM 3 mit Migrations, MariaDB 11.8, Messenger mit Doctrine Transport, Mailer, RateLimiter, Monolog.

## Voraussetzung

Nur Docker. Alle Befehle laufen aus dem Wurzelordner des Repos über Docker Compose. PHP und Composer auf dem Rechner braucht es nicht.

## Starten

```
docker compose build php
docker compose run --rm php composer install
docker compose up php db
docker compose run --rm php bin/console doctrine:migrations:migrate --no-interaction
```

Die API läuft dann unter `http://localhost:8000/api`. Die Datenbank ist vom Rechner aus über Port 3307 erreichbar.

Prüfen, ob alles läuft:

```
curl http://localhost:8000/api/health
```

Die Antwort ist `{"status":"ok","version":"0.0.0"}`. Ist die Datenbank nicht erreichbar, kommt Status 503 im Format RFC 7807.

## Prüfen und testen

| Zweck | Befehl |
| --- | --- |
| Alles in Folge | `docker compose run --rm php composer run check` |
| Stil prüfen | `docker compose run --rm php composer run cs:check` |
| Stil korrigieren | `docker compose run --rm php composer run cs:fix` |
| PHPStan Level max | `docker compose run --rm php composer run stan` |
| Rector als Probelauf | `docker compose run --rm php composer run rector:check` |
| Rector anwenden | `docker compose run --rm php composer run rector:fix` |
| Alle Tests mit Abdeckung | `docker compose run --rm php composer run test` |
| Unit Tests ohne Datenbank | `docker compose run --rm php composer run test:unit` |

`composer run test` legt die Test Datenbank `sfxdogs_test` bei Bedarf an und spielt die Migrationen ein. Der Lauf schlägt fehl, wenn die Abdeckung unter 80 % liegt.

## Aufbau

| Pfad | Inhalt |
| --- | --- |
| `src/Health/` | `GET /api/health` für den Deploy |
| `src/Shared/` | Geteilte Technik, zum Beispiel Fehler im Format RFC 7807 |
| `migrations/` | Doctrine Migrationen |
| `tests/Unit/` | Tests ohne Datenbank |
| `tests/Integration/` | Tests gegen die echte MariaDB |
| `tools/` | Hilfen für PHPStan und die Schwelle der Abdeckung |
| `docker/` | Image für PHP und Startskript der Datenbank |

Jedes Modul liegt in einem eigenen Ordner unter `src/`. Entitäten eines Moduls liegen in `src/<Modul>/Entity/`. Alle eigenen Routen bekommen das Präfix `/api`.

## Umgebung

- `.env` enthält nur ungefährliche Werte für Docker lokal.
- `.env.test` zeigt auf die Datenbank `sfxdogs_test`.
- Geheimnisse stehen nur in `.env.local` auf dem Server. Die Datei wird nie committet.
- `docker/db/init.sql` legt die Test Datenbank an. Das Skript läuft nur bei einem neuen Volume. Wer schon ein altes Volume hat, startet einmal mit `docker compose down -v` neu.
