# Backend

Ergänzt die `CLAUDE.md` im Wurzelordner. Das Gerüst steht seit Epic E2.

## Stack

PHP 8.5, Symfony 7.4 LTS, API Platform, Doctrine ORM und Migrations, MySQL 8.4, Symfony Messenger mit Doctrine Transport, Symfony Mailer. Prüfung mit PHP CS Fixer (PSR 12), PHPStan Level max mit Symfony und Doctrine Erweiterung, Rector, PHPUnit.

## Geplante Module

Ordner unter `src/` nach Fachlichkeit: `Account`, `Sync`, `Feedback`, `Survey`, `Learning`, `Admin`, `Health`, `Shared`. Ein Modul greift nicht in die Interna eines anderen.

## Regeln

- `declare(strict_types=1);` in jeder Datei. Klassen sind `final`, wo nichts dagegen spricht. Typen überall.
- PHPStan Level max ohne Baseline und ohne `@phpstan-ignore`.
- Das Backend kennt keine Fachlogik der App. Sync speichert Nutzlasten generisch und prüft nur das Schema aus `contracts/`.
- API Platform für einfache Ressourcen, eigene Controller für Sync und Login.
- Jede Schemaänderung als Doctrine Migration. Migrationen sind abwärtskompatibel, weil der Deploy nicht atomar ist.
- Fehler im Format RFC 7807, ohne Stacktrace nach außen.
- RateLimiter für alles, was von außen kommt. Strenger für Login und Feedback.
- Geheimnisse nur in `.env.local` auf dem Server oder in GitHub Secrets. Nie committen, nie lesen.
- Logs ohne volle IP und ohne Inhalte von Nutzerdaten.
- Hintergrundarbeit als Messenger Nachricht. Der Worker läuft per Cron jede Minute mit `--time-limit=55`. `flock` gibt es bei netcup nicht.
- Tests: Unit Tests für Logik, Integrationstests gegen eine echte Datenbank. Mindestens 80 % Abdeckung.

## Befehle

Alle Befehle laufen aus dem Wurzelordner über Docker Compose. Davor steht immer `docker compose run --rm php`.

| Zweck | Befehl |
| --- | --- |
| Abhängigkeiten installieren | `composer install` |
| Alles prüfen wie die CI | `composer run check` |
| Stil prüfen | `composer run cs:check` |
| Stil korrigieren | `composer run cs:fix` |
| PHPStan | `composer run stan` |
| Rector als Probelauf | `composer run rector:check` |
| Rector anwenden | `composer run rector:fix` |
| Alle Tests mit Abdeckung ab 80 % | `composer run test` |
| Unit Tests ohne Datenbank | `composer run test:unit` |
| Migration erzeugen | `bin/console doctrine:migrations:diff` |
| Migrationen einspielen | `bin/console doctrine:migrations:migrate --no-interaction` |

Starten: `docker compose up php db`, danach antwortet `http://localhost:8000/api/health`.

Lokal fängt der Dienst `mail` (Mailpit) alle Mails ab und zeigt sie unter http://localhost:8025. Nichts verlässt den Rechner. `.env.dev` schickt Mails dafür sofort (`MESSENGER_TRANSPORT_DSN=sync://`), auf dem Server laufen sie weiter über die Warteschlange und Cron.

## Aufbau

- Module liegen unter `src/<Modul>/`. Jetzt gibt es `Health` und `Shared`. Die anderen entstehen mit ihren Epics.
- Entitäten liegen in `src/<Modul>/Entity/`. Doctrine und API Platform lesen ganz `src/`.
- Eigene Controller bekommen das Präfix `/api` aus `config/routes.yaml`. Die Route nennt nur den Rest, zum Beispiel `/health`.
- Fehler unter `/api` wandelt `src/Shared/Problem/ProblemResponseListener.php` in RFC 7807. Ressourcen von API Platform behandelt API Platform selbst.
- Ein `detail` bekommt nur, wer `App\Shared\Problem\ProblemException` wirft. Meldungen aus dem Framework gehen nie nach außen.
- `tests/Integration/Shared/Logging/LogPrivacyTest.php` prüft, dass Logs weder IP noch Inhalte der Anfrage enthalten. Neue Logzeilen müssen diesen Test bestehen.
- PHPStan und Rector lesen den Container der Umgebung `test`.
- Tests liegen in `tests/Unit/` und `tests/Integration/` und spiegeln die Module. Jede Testklasse nennt mit `#[CoversClass]`, was sie abdeckt.
- Rezepte von Symfony Flex bringen Kommentare mit. Die löschst du nach jedem `composer require`.
