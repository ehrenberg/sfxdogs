# Betrieb

Was auf dem Server einmal eingerichtet wird und wie ein Release dorthin kommt. `deploy.yml` lief am 10.12.2026 zum ersten Mal von Hand. `release.yml` ist noch nie gelaufen.

## Einmal einrichten

1. Subdomain `sfxdogs.bastianswelt.de` bei netcup anlegen, HTTPS einschalten. Die Document Root zeigt auf `<App Ordner>/backend/public`.
2. Datenbank und Nutzer anlegen.
3. `<App Ordner>/backend/.env.local` von Hand anlegen. Diese Datei kommt nie ins Repo und wird beim Deploy nicht überschrieben.

| Variable | Inhalt |
| --- | --- |
| `APP_ENV` | `prod` |
| `APP_SECRET` | Lange Zufallsfolge, zum Beispiel aus `openssl rand -hex 32` |
| `DATABASE_URL` | Zugang zur Datenbank mit der echten `serverVersion` |
| `MAILER_DSN` | SMTP Zugang zum Postfach bei netcup |
| `MAILER_FROM` | Absender, zum Beispiel `SFX Dogs <noreply@sfxdogs.bastianswelt.de>` |
| `APP_URI` | `https://sfxdogs.bastianswelt.de` |
| `ADMIN_EMAILS` | Adressen mit Zugang zur Pflege, durch Komma getrennt |
| `FEEDBACK_TO` | Adresse, an die Feedback geht. Leer heißt: keine Mail |

4. SPF und DKIM für die Absenderdomain setzen, sonst landen Anmeldecodes im Spam.
5. Cron einrichten:

| Takt | Befehl |
| --- | --- |
| Jede Minute | `cd /sfxdogs.bastianswelt.de/backend && mkdir -p var/log && /usr/local/php85/bin/php bin/console messenger:consume async --time-limit=55 --memory-limit=128M > /dev/null 2>> var/log/cron.log` |
| Täglich | `cd /sfxdogs.bastianswelt.de/backend && mkdir -p var/log && /usr/local/php85/bin/php bin/console app:cleanup >> var/log/cron.log 2>&1` |

Ohne den ersten Befehl geht keine Mail raus, auch kein Anmeldecode. Fehler stehen in `backend/var/log/cron.log`.

## Was bei netcup anders ist

- Es gibt weder `rsync` noch `flock`. Der Deploy lädt deshalb als tar über SSH hoch.
- PHP 8.5 für die Kommandozeile liegt unter `/usr/local/php85/bin/php`. Ein nacktes `php` reicht nicht.
- Per SSH liegt der App Ordner im Startordner. `DEPLOY_PATH` ist deshalb nur `sfxdogs.bastianswelt.de`. Cron sieht ihn als `/sfxdogs.bastianswelt.de`.
- Die Datenbank ist MySQL 8.4, nicht MariaDB. `serverVersion` in `DATABASE_URL` ist die reine Zahl, zum Beispiel `8.4.13`.
- `DATABASE_URL` und `MAILER_DSN` vertragen keine Sonderzeichen in Nutzer und Passwort. Am besten nur Buchstaben und Ziffern. Wo es nicht anders geht, kodieren und das Prozentzeichen doppelt schreiben: `@` wird `%%40`, `?` wird `%%3F`.
- `DEPLOY_KNOWN_HOSTS` entsteht aus `ssh-keyscan sfxdogs.bastianswelt.de`. Der Name muss derselbe sein wie in `DEPLOY_HOST`.

6. In GitHub unter Settings das Environment `production` anlegen.

| Name | Art | Inhalt |
| --- | --- | --- |
| `DEPLOY_SSH_KEY` | Secret | Privater Schlüssel nur für den Deploy |
| `DEPLOY_KNOWN_HOSTS` | Secret | Ausgabe von `ssh-keyscan <Host>` |
| `DEPLOY_HOST` | Secret | Hostname für SSH |
| `DEPLOY_USER` | Secret | SSH Nutzer |
| `DEPLOY_PATH` | Secret | App Ordner auf dem Server |
| `DEPLOY_PHP` | Variable | Pfad zu PHP 8.5 auf der Kommandozeile: `/usr/local/php85/bin/php` |

## Release

1. `develop` geht per PR nach `main`.
2. `release.yml` öffnet oder aktualisiert einen Release PR mit Changelog. Die Version entsteht aus den Commits. Aus `0.0.0` wird mit dem ersten `feat` die `0.1.0`.
3. Wird der Release PR gemerged, entstehen Tag und Release. Das startet `deploy.yml`.
4. `deploy.yml` baut das Frontend, packt das Backend ohne Entwicklungswerkzeuge, legt die gebaute App nach `backend/public`, lädt das Paket als tar über SSH hoch und tauscht den Ordner `backend` aus, fährt die Migrationen und prüft `/api/health` und die Startseite.

Zurück zu einem alten Stand: `deploy.yml` von Hand starten und den alten Tag angeben. Migrationen laufen dabei nicht rückwärts, sie müssen abwärtskompatibel bleiben.

## Was der Server ausliefert

`backend/public/.htaccess` schickt `/api` an Symfony und alles andere an die App. Sie setzt die Sicherheits Header und sperrt versteckte Dateien. Dieselbe Content Security Policy läuft in den E2E Tests, die Werte stehen in `frontend/build/securityHeaders.ts`.

## Vor dem ersten Start prüfen

- Kommt ein Anmeldecode an, auch bei Gmail und GMX?
- Setzt der Server das Cookie `sfx_session` mit `Secure`?
- Antwortet `/api/health` mit der richtigen Version?
- Lädt die App nach „Zum Startbildschirm“ auch ohne Netz?
- Gibt `curl -I https://sfxdogs.bastianswelt.de/.env.local` den Status 403?
