# Stand und nächster Start

Stand 10.12.2026, Ende der zweiten Sitzung. Diese Datei sagt, wo die Arbeit steht und womit die nächste Sitzung beginnt. Sie wird am Ende jeder Sitzung aktualisiert.

## Arbeitsweise in der Aufbauphase

Basti will derzeit nicht jeden Schritt freigeben. Claude Code plant selbst, arbeitet lokal auf Zweigen und führt sie lokal nach `develop` zusammen, sobald alle Prüfungen grün sind. Pipelines sind vorerst egal. Gepusht wird, wenn Basti es sagt. Lokal läuft alles in Docker, siehe ADR 0008.

## Was fertig ist

Alles liegt lokal auf `develop`. Nichts davon ist gepusht.

| Epic | Stand | Beleg |
| --- | --- | --- |
| E1 Repo und Qualität | Lokal fertig | Offen sind nur die CI Jobs und CodeQL |
| E2 Backend Gerüst | Fertig | `composer run check` grün, `GET /api/health` antwortet |
| E3 Frontend Gerüst | Fertig | PWA, Navigation, Tokens und Schriften |
| E5 Datenschicht | Fertig | 14 Repositories, Export und Import, Verträge in `contracts/`, ADR 0009 |
| E6 Kernfunktionen | Fertig | Onboarding, Hunde, Heute, „Gut geklappt“, Schnellcheck, Details, Erste Male, Sicherung |
| E7 Themen und Methoden | Fertig | Themen, Methoden, Aufgaben mit höchstens drei aktiven, Eingang, Web Share Target |
| E8 Fortschritt und Muster | Fertig | Kennzahlen, Wochenbalken, Vergleich, „Weißt du noch“, Muster aus Tags |

Letzte Prüfung am 10.12.2026:

- `npm run check` grün: 421 Tests, 97,8 % Abdeckung, Build ohne Fehler.
- E2E grün: 310 Tests in fünf Projekten, axe ohne Verstöße auf jeder Seite, auch gefüllt.
- `npm audit --audit-level=high` sauber. Gitleaks ohne Fund.
- Das Backend wurde in dieser Sitzung nicht angefasst und nicht neu geprüft.

Die App ist damit lokal ohne Konto vollständig nutzbar: `docker compose up node`, dann http://localhost:5173.

## Was nicht gebaut ist und warum

| Epic | Grund |
| --- | --- |
| E4 Deploy Kette | Braucht Subdomain, SSH Key und Angaben zu netcup |
| E9 Feedback und Mini Fragen | Mailversand und Admin sind offene Fragen |
| E10 Konto und Login | Login ist eine offene Frage |
| E11 Verschlüsselung und Sync | Verschlüsselung und Sync sind offene Fragen |
| E12 Start | Folgt auf E4 und E9 bis E11 |

Alle Punkte stehen in `docs/offene-fragen.md`. Ohne Antworten von Basti geht es dort nicht weiter.

## Entscheidungen, die Basti bestätigen sollte

Beide ADRs haben den Status „Vorgeschlagen“.

- ADR 0009 Datenschicht: Schemas in TypeScript als Quelle, englische Aufzählungen, weiches Löschen ohne Kaskade, Fotos nur lokal.
- ADR 0010 Aufbau der App: Onboarding ohne Schritt „Konto“, Geburtsjahr statt Monat, Share Target per `GET`, Themen unter Mehr, Schwellen für Muster und Vergleiche.

Abweichungen von den Entwürfen:

- Flächen in `spark` mit weißer Schrift liegen bei 4,3:1 und sind durch `spark-strong` oder `card` ersetzt.
- `CounterButton` ist 80px hoch und hat keinen Minus Knopf. Korrigiert wird über „Rückgängig“.
- Chips sind immer 44px hoch. Der Hundeumschalter ist ein Menü am Knopf.
- Die Steine im Spazierweg sind nicht antippbar.
- Der Fortschritt nennt Muster als Verhältnis („4 von 5 Gassis“), nicht als „doppelt so viele“.
- Der Vergleich der Abstände heißt „am Anfang“ und „zuletzt“, ohne genaue Wochenzahl.
- „Diese Woche für den Gruppenchat“ fehlt, das ist E15.
- Die Sidebar am Desktop zeigt dieselben fünf Ziele wie die BottomNav. Der Entwurf hat dort mehr Einträge.

## Was in dieser Sitzung auffiel

- Firefox stürzte unter axe zufällig ab, sobald ein `section` per `aria-labelledby` benannt war. Die Suche hat lange gedauert. Jetzt tragen Abschnitte kein `aria-labelledby` mehr. Danach liefen 183 Firefox Läufe in Folge sauber.
- Unter hoher Last des Rechners (Load 14 durch eine RDP Sitzung) liefen in einem von drei Gesamtläufen die ersten vier Firefox Tests der Bausteine in die Wartezeit von fünf Sekunden. Einzeln liefen sie 32 von 32 Mal durch. Kein Test wurde dafür geändert. Bei Bedarf hilft `npm run e2e -- --workers=4`.
- Ein geteilter Link geht verloren, wenn noch kein Hund angelegt ist, weil dann das Onboarding kommt.
- Wird ein Thema gelöscht, bleiben seine Aufgaben im Schnellcheck stehen. Das folgt aus dem Löschen ohne Kaskade.

## Auf GitHub

`origin/develop` steht noch auf dem ersten Commit. Claude Code darf nicht auf `develop` pushen. Basti kann den Stand mit `git push origin develop` hochladen. Die lokalen Zweige `feat/e5-datenschicht`, `feat/e6-ui-bausteine`, `feat/e6-kernfunktionen`, `feat/e7-themen`, `feat/e8-fortschritt` und `docs/stand-nach-e8` sind alle in `develop` enthalten und können weg.

## Nächste Schritte

1. Basti sieht sich die App auf dem Handy an und bestätigt oder ändert ADR 0009 und 0010.
2. Basti beantwortet die Fragen zu Login, Verschlüsselung, Sync, Mail und Admin. Dann folgen E9 bis E11.
3. Basti liefert die Zugänge für E4. Dann folgt die Deploy Kette.
4. Ohne Basti möglich: Feinschliff an echten Geräten, „Neue Version bereit“ mit zwei echten Builds prüfen, Affirmationen selbst verwalten, Erinnerung nach dem Gassi.

Die Entwürfe aller Screens liegen im Canvas: https://claude.ai/artifact/1uDPSCY2VtQWWRmPQXYHKJ.

## Was nur Basti lösen kann

- GitHub Actions startet im Repo keine Läufe, obwohl der Workflow aktiv ist. Ursache unbekannt.
- Zugänge für E4: Subdomain `sfxdogs.bastianswelt.de`, SSH Key, PHP und Datenbank Version bei netcup.
- Die offenen Entscheidungen in `docs/offene-fragen.md`.
- Bestätigung der Lizenz MIT.

## Bekannte Kleinigkeiten

- Hooks in Docker brauchen je nach Last 5 bis 45 Sekunden pro Commit.
- `npm audit` meldet 7 Funde der Stufe moderate in Dev Abhängigkeiten. Die Schwelle `high` ist sauber.
- vite-plugin-pwa 2.0.0 warnt unter Vite 8 vor `inlineDynamicImports`. Das kommt aus dem Plugin.
- Der Ablauf „Neue Version bereit“ ist nur per Unit Test geprüft, nicht mit zwei echten Builds.
- Die Seite Snacks ist ein Platzhalter bis E14.
