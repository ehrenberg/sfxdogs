# Stand und nächster Start

Stand 10.12.2026, Ende der dritten Sitzung. Diese Datei sagt, wo die Arbeit steht und womit die nächste Sitzung beginnt. Sie wird am Ende jeder Sitzung aktualisiert.

## Arbeitsweise in der Aufbauphase

Basti will derzeit nicht jeden Schritt freigeben und hat am 10.12.2026 gesagt: offene Fragen selbst beantworten und weiter entwickeln, bis alles fertig ist. Claude Code plant selbst, hält Entscheidungen als ADR mit dem Status „Vorgeschlagen“ fest, arbeitet lokal auf Zweigen und führt sie lokal nach `develop` zusammen, sobald alle Prüfungen grün sind. Gepusht wird, wenn Basti es sagt. Lokal läuft alles in Docker, siehe ADR 0008.

## Was fertig ist

Alles liegt lokal auf `develop`. Nichts davon ist gepusht.

| Epic | Stand |
| --- | --- |
| E1 bis E3, E5 bis E8 | Fertig, siehe Roadmap |
| E4 Deploy Kette | Vorbereitet: `release.yml`, `deploy.yml`, `.htaccess`, `docs/betrieb.md`. Nie gelaufen, braucht Zugänge |
| E9 Feedback und Mini Fragen | Fertig, mit Pflege unter `/admin` |
| E10 Konto und Login | Fertig mit Code und Link per Mail. Passkey fehlt |
| E11 Verschlüsselung und Sync | Fertig, alles Ende zu Ende verschlüsselt |
| E12 Start | Datenschutzseite und Sicherheits Header fertig. Lasttest und Version 0.1.0 brauchen den Server |
| E13 Gesundheit | Fertig unter `/mehr/gesundheit` |
| E14 Hilfsmittel und Snacks | Fertig unter `/snacks` |
| E15 Unsere Woche | Fertig unter `/fortschritt/woche` |
| E16 Lernen aus Eingaben | Fertig unter `/mehr/lernen` und in der Pflege. Vorschläge in der App fehlen |

Letzte Prüfung am 10.12.2026:

- Frontend `npm run check` grün: 539 Tests, 98,2 % Abdeckung, Build ohne Fehler.
- E2E grün: 440 Tests in fünf Projekten, axe ohne Verstöße auf jeder Seite.
- Backend `composer run check` grün: 54 Tests, 99,5 % Abdeckung, PHPStan max, Rector, CS Fixer.
- `npm audit --audit-level=high` sauber. Gitleaks ohne Fund.

Starten: `docker compose up php db node`, dann http://localhost:5173. Lokal werden Mails verworfen (`MAILER_DSN=null://null`). Ein Anmeldecode kommt also erst an, wenn ein echter SMTP Zugang eingetragen ist.

## Kritische Stellen, die Basti ansehen sollte

- Verschlüsselung: `frontend/src/data/sync/crypto.ts`. AES GCM, Schlüssel bleibt auf dem Gerät, Wiederherstellungscode umhüllt ihn mit PBKDF2.
- Login: `backend/src/Account/`. Code und Link per Mail, nur Hashes in der Datenbank, eigenes Sitzungscookie.
- Sync Konflikte: `backend/src/Sync/SyncStore.php` und `frontend/src/data/sync/engine.ts`. Neueres `updatedAt` gewinnt.
- Migrationen: fünf Doctrine Migrationen, Dexie Version 2 und 3 ohne Umbau bestehender Daten.
- Datenübernahme beim Anlegen eines Kontos: `adoptLocalData` in `engine.ts`. Es wird immer zusammengeführt.
- Alles, was sendet: Abgleich, Feedback, Mini Fragen, Gesundheit im Abgleich, Lernen aus Eingaben. Jedes ist aus, bis es eingeschaltet wird, und zeigt vorher, was gesendet wird.
- Der Datenschutztext ist nicht juristisch geprüft.

## Was nie echt gelaufen ist

- Frontend und Backend zusammen. Die Tests der App nutzen einen Testserver mit derselben Semantik.
- Mailversand über einen echten SMTP Server.
- Die Workflows für Release und Deploy.
- Die App auf echten Handys, vor allem Web Share und der Download der Wochenkarte auf iOS.

## Entscheidungen, die Basti bestätigen sollte

ADR 0009 bis 0012 haben den Status „Vorgeschlagen“. Die Liste steht in `docs/offene-fragen.md`.

## Was in dieser Sitzung auffiel

- Der Rechner stand unter Fremdlast (Load 16 durch eine RDP Sitzung). Dann laufen einzelne Firefox Tests beim Start in die Wartezeit, an wechselnden Stellen. Mit `--workers=3` lief der Gesamtlauf sauber durch. Kein Test wurde dafür abgeschwächt.
- axe prüft den Kontrast auch während des Einblendens einer Meldung. Tests, die direkt nach dem Speichern prüfen, stellen deshalb „weniger Bewegung“ ein.
- In `konto.spec.ts` gibt es eine Toleranz von 0,01 px für die Höhe der Trefffläche, weil Firefox 43,99997 px meldet.
- Ein geteilter Link geht verloren, wenn noch kein Hund angelegt ist.
- Wird ein Thema gelöscht, bleiben seine Aufgaben im Schnellcheck stehen.

## Offen im Code

- Passkeys.
- Fotos der Hunde werden nicht abgeglichen.
- „Nur Kontodaten nutzen“ beim ersten Abgleich gibt es nicht.
- Gesundheit lässt sich nach dem Widerruf nicht einzeln vom Server löschen.
- Freigegebene Begriffe aus dem Lernen erscheinen noch nicht als Vorschlag.
- Affirmationen selbst verwalten, Erinnerung nach dem Gassi.
- Phase 3 (Trainer) ist nicht begonnen.

## Auf GitHub

`origin/develop` steht noch auf dem ersten Commit. Basti kann den Stand mit `git push origin develop` hochladen. Alle lokalen Zweige `feat/...` sind in `develop` enthalten und können weg.

## Nächste Schritte

1. Basti sieht sich die App an und bestätigt oder ändert ADR 0009 bis 0012.
2. Basti liefert die Zugänge und Fakten aus `docs/offene-fragen.md`. Dann folgt der erste Deploy nach `docs/betrieb.md`.
3. Frontend und Backend einmal echt gegeneinander fahren, mit echtem Mailversand.
4. Datenschutztext prüfen lassen.

Die Entwürfe aller Screens liegen im Canvas: https://claude.ai/artifact/1uDPSCY2VtQWWRmPQXYHKJ.

## Bekannte Kleinigkeiten

- Hooks in Docker brauchen je nach Last 5 bis 45 Sekunden pro Commit.
- `npm audit` meldet 7 Funde der Stufe moderate in Dev Abhängigkeiten. Die Schwelle `high` ist sauber.
- vite-plugin-pwa 2.0.0 warnt unter Vite 8 vor `inlineDynamicImports`.
- GitHub Actions startete im Repo bisher keine Läufe. Ursache unbekannt.
