# Stand und nächster Start

Stand 10.12.2026, Ende der vierten Sitzung. Diese Datei sagt, wo die Arbeit steht und womit die nächste Sitzung beginnt. Sie wird am Ende jeder Sitzung aktualisiert.

## Arbeitsweise in der Aufbauphase

Basti will derzeit nicht jeden Schritt freigeben und hat am 10.12.2026 gesagt: offene Fragen selbst beantworten und weiter entwickeln, bis alles fertig ist. Claude Code plant selbst, hält Entscheidungen als ADR mit dem Status „Vorgeschlagen“ fest, arbeitet lokal auf Zweigen und führt sie lokal nach `develop` zusammen, sobald alle Prüfungen grün sind. Gepusht wird, wenn Basti es sagt. Lokal läuft alles in Docker, siehe ADR 0008.

## Was fertig ist

Alles liegt lokal auf `develop`. Nichts davon ist gepusht.

| Epic | Stand |
| --- | --- |
| E1 bis E3, E5 bis E8 | Fertig, siehe Roadmap |
| E4 Deploy Kette | Vorbereitet: `release.yml`, `deploy.yml`, `.htaccess`, `docs/betrieb.md`. Nie gelaufen, braucht Zugänge |
| E9 Feedback und Mini Fragen | Fertig, mit Pflege unter `/admin` |
| E10 Konto und Login | Fertig mit Code und Link per Mail. Passkeys kommen nach dem Start (ADR 0013) |
| E11 Verschlüsselung und Sync | Fertig, alles Ende zu Ende verschlüsselt, auch die Fotos der Hunde |
| E12 Start | Datenschutzseite und Sicherheits Header fertig. Lasttest und Version 0.1.0 brauchen den Server |
| E13 Gesundheit | Fertig unter `/mehr/gesundheit`. Der Widerruf fragt, ob die Einträge im Konto bleiben |
| E14 Hilfsmittel und Snacks | Fertig unter `/snacks` |
| E15 Unsere Woche | Fertig unter `/fortschritt/woche` |
| E16 Lernen aus Eingaben | Fertig unter `/mehr/lernen` und in der Pflege. Begriffe sind abwählbar, freigegebene erscheinen als Vorschlag beim Anlegen |
| Phase 3 | Geplant in `docs/phase-3-trainer.md`, nichts gebaut |

Letzte Prüfung am 10.12.2026:

- Frontend `npm run check` grün: 557 Tests, 98,2 % Abdeckung, Build ohne Fehler.
- E2E grün: 440 Tests in fünf Projekten, axe ohne Verstöße auf jeder Seite.
- E2E gegen das echte Backend grün: `./scripts/e2e-full.sh`, drei Browser, zwei Geräte, eigene Datenbank.
- Backend `composer run check` grün: 55 Tests, 99,5 % Abdeckung, PHPStan max, Rector, CS Fixer.
- `npm audit --audit-level=high` sauber. Gitleaks ohne Fund.

Starten: `docker compose up php db node`, dann http://localhost:5173. Lokal werden Mails verworfen (`MAILER_DSN=null://null`). Ein Anmeldecode kommt also erst an, wenn ein echter SMTP Zugang eingetragen ist. Der Lauf gegen das echte Backend hat dafür einen eigenen Mail Auffang.

## Kritische Stellen, die Basti ansehen sollte

- Verschlüsselung: `frontend/src/data/sync/crypto.ts`. AES GCM, Schlüssel bleibt auf dem Gerät, Wiederherstellungscode umhüllt ihn mit PBKDF2.
- Login: `backend/src/Account/`. Code und Link per Mail, nur Hashes in der Datenbank, eigenes Sitzungscookie.
- Sync Konflikte: `backend/src/Sync/SyncStore.php` und `frontend/src/data/sync/engine.ts`. Neueres `updatedAt` gewinnt.
- Migrationen: sechs Doctrine Migrationen. Dexie Version 2 bis 4 legen nur Tabellen an. Version 5 zieht die Fotos aus `dogPhotos` in die neue Tabelle `photos` um und löscht die alte. Das ist der erste Umbau bestehender Daten.
- Endgültiges Löschen: `DELETE /api/sync/tables/<Tabelle>` löscht im eigenen Konto eine ganze Tabelle. Die App nutzt es nur beim Widerruf für Gesundheit.
- Datenübernahme beim Anlegen eines Kontos: `adoptLocalData` in `engine.ts`. Es wird immer zusammengeführt.
- Alles, was sendet: Abgleich samt Fotos, Feedback, Mini Fragen, Gesundheit im Abgleich, Lernen aus Eingaben. Mit Lernen holt die App auch die Liste freigegebener Begriffe. Jedes ist aus, bis es eingeschaltet wird, und zeigt vorher, was gesendet wird.
- Der Datenschutztext ist nicht juristisch geprüft.

## Was nie echt gelaufen ist

- Mailversand über einen echten SMTP Server. Der Lauf gegen das Backend spricht SMTP nur mit dem Auffang im Projekt.
- Die Workflows für Release und Deploy.
- Die App auf echten Handys, vor allem Web Share und der Download der Wochenkarte auf iOS.
- Das Backend auf dem Server von netcup. Lokal läuft der eingebaute Server von PHP.

## Entscheidungen, die Basti bestätigen sollte

ADR 0013 hält fest, was Basti am 10.12.2026 entschieden hat. ADR 0009 und 0010 und die übrigen Punkte aus 0011 und 0012 sind weiter „Vorgeschlagen“. Die Liste steht in `docs/offene-fragen.md`.

## Was in dieser Sitzung auffiel

- Der Rechner stand unter Fremdlast (Load 16 durch eine RDP Sitzung). Dann laufen einzelne Firefox Tests beim Start in die Wartezeit, an wechselnden Stellen. Mit `--workers=3` lief der Gesamtlauf sauber durch. Kein Test wurde dafür abgeschwächt.
- axe prüft den Kontrast auch während des Einblendens einer Meldung. Tests, die direkt nach dem Speichern prüfen, stellen deshalb „weniger Bewegung“ ein.
- In `konto.spec.ts` gibt es eine Toleranz von 0,01 px für die Höhe der Trefffläche, weil Firefox 43,99997 px meldet.
- Der Lauf gegen das echte Backend fand zwei Wettläufe auf der Seite Gesundheit: Der Schalter für den Abgleich war kurz sichtbar, bevor die Einwilligung geladen war. Er erscheint jetzt erst danach.
- Die Begrenzung der Anfragen liegt in `var/share` und überlebt einen Neustart des Backends. Der Lauf gegen das Backend nutzt deshalb einen eigenen Ordner.
- Beim Erzeugen einer Migration wurde die lokale Entwicklungsdatenbank `sfxdogs` einmal neu angelegt. Lokale Testkonten darin sind weg.
- Ein geteilter Link geht verloren, wenn noch kein Hund angelegt ist.
- Wird ein Thema gelöscht, bleiben seine Aufgaben im Schnellcheck stehen.

## Offen im Code

- Passkeys, nach dem Start.
- Affirmationen selbst verwalten, Erinnerung nach dem Gassi.
- Fotos über 200 kB nimmt die App nicht an. Verkleinerte Fotos liegen weit darunter.
- Die Pflege kann die Schreibweise eines Begriffs nicht ändern, nur freigeben oder nicht.
- Phase 3 (Trainer) ist geplant, nicht begonnen.

## Auf GitHub

`origin/develop` steht noch auf dem ersten Commit. Basti kann den Stand mit `git push origin develop` hochladen. Alle lokalen Zweige `feat/...` sind in `develop` enthalten und können weg.

## Nächste Schritte

1. Basti sieht sich die App an und bestätigt oder ändert die restlichen Vorschläge.
2. Basti liefert die Zugänge und Fakten aus `docs/offene-fragen.md`. Dann folgt der erste Deploy nach `docs/betrieb.md`.
3. Datenschutztext prüfen lassen.
4. Danach E17 aus `docs/phase-3-trainer.md`, beginnend mit den drei Punkten unter „Noch offen“.

Die Entwürfe aller Screens liegen im Canvas: https://claude.ai/artifact/1uDPSCY2VtQWWRmPQXYHKJ.

## Bekannte Kleinigkeiten

- Hooks in Docker brauchen je nach Last 5 bis 45 Sekunden pro Commit.
- `npm audit` meldet 7 Funde der Stufe moderate in Dev Abhängigkeiten. Die Schwelle `high` ist sauber.
- vite-plugin-pwa 2.0.0 warnt unter Vite 8 vor `inlineDynamicImports`.
- GitHub Actions startete im Repo bisher keine Läufe. Ursache unbekannt.
