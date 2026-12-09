# Backend

Ergänzt die `CLAUDE.md` im Wurzelordner. Das Gerüst entsteht in Epic E2. Vor dem Anlegen den Plan mit Basti abstimmen.

## Stack

PHP 8.5, Symfony 7.4 LTS, API Platform, Doctrine ORM und Migrations, MariaDB oder MySQL, Symfony Messenger mit Doctrine Transport, Symfony Mailer. Prüfung mit PHP CS Fixer (PSR 12), PHPStan Level max mit Symfony und Doctrine Erweiterung, Rector, PHPUnit.

## Geplante Module

Ordner unter `src/` nach Fachlichkeit: `Account`, `Sync`, `Feedback`, `Survey`, `Admin`, `Health`, `Shared`. Ein Modul greift nicht in die Interna eines anderen.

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
- Hintergrundarbeit als Messenger Nachricht. Der Worker läuft per Cron jede Minute mit `--time-limit=55` und `flock`.
- Tests: Unit Tests für Logik, Integrationstests gegen eine echte Datenbank. Mindestens 80 % Abdeckung.
