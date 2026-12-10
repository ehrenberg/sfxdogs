# 0003 Tech Stack

Status: Entschieden
Datum: 2026-12-09

## Kontext

Hosting ist netcup Webhosting 8000: Shared Hosting mit PHP, MySQL, Cron und SSH, ohne Docker. Basti kennt PHP und Symfony.

## Entscheidung

- Frontend: Vue 3, Vite, PWA, TypeScript strikt, Pinia, Dexie, ESLint, Prettier, Vitest, Playwright mit axe.
- Backend: PHP 8.5, Symfony 7.4 LTS, API Platform, Doctrine, MariaDB oder MySQL, Messenger per Cron, PHP CS Fixer mit PSR 12, PHPStan max, Rector, PHPUnit mit mindestens 80 % Abdeckung.
- Qualität: Lefthook, Conventional Commits, Commitlint, Gitleaks, composer audit, npm audit, CodeQL.

## Folgen

Kein Node auf dem Server nötig, das Frontend wird in CI gebaut. Hintergrundjobs laufen nur minütlich.

## Nachtrag vom 10.12.2026

Bei netcup läuft MySQL 8.4. Lokal, in den Tests und in der CI läuft seitdem dieselbe Version statt MariaDB 11.8. Die bestehenden Migrationen liefen auf MySQL ohne Änderung.
