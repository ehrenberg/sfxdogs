# Stand und nächster Start

Stand 9.12.2026, Ende der ersten Sitzung. Diese Datei sagt, wo die Arbeit steht und womit die nächste Sitzung beginnt. Sie wird am Ende jeder Sitzung aktualisiert.

## Arbeitsweise in der Aufbauphase

Basti will derzeit nicht jeden Schritt freigeben. Claude Code plant selbst, arbeitet lokal auf Zweigen und führt sie lokal nach `develop` zusammen, sobald alle Prüfungen grün sind. Pipelines sind vorerst egal. Gepusht wird, wenn Basti es sagt. Lokal läuft alles in Docker, siehe ADR 0008.

Für größere Pakete startet Claude Code Agenten in eigenen Worktrees. Bewährt hat sich: ein Agent pro Paket, klare Grenzen bei den Dateien, feste Namen für Skripte, eigener Compose Projektname pro Agent. Danach prüft die Hauptsitzung selbst nach, bevor etwas nach `develop` kommt.

## Was fertig ist

| Epic | Stand | Beleg |
| --- | --- | --- |
| E1 Repo und Qualität | Lokal fertig | Lizenz MIT, ADR 0007 und 0008, Lefthook in Docker, Gitleaks, Commitlint. Offen sind nur die CI Jobs und CodeQL |
| E2 Backend Gerüst | Fertig auf `develop` | `composer run check` grün: 15 Tests, 100 % Abdeckung, PHPStan max ohne Fehler. `GET /api/health` antwortet mit `{"status":"ok","version":"0.0.0"}` |
| E3 Frontend Gerüst | Fertig auf `develop` | `npm run check` grün: 114 Tests, 100 % Abdeckung. E2E: 107 Tests in fünf Projekten, axe ohne Verstöße. App startet offline |

## Was angefangen ist

### E5 Datenschicht, Zweig `feat/e5-datenschicht`

Nicht fertig und nicht auf `develop`. Ein Commit mit Zwischenstand. `npm run check` ist dort rot, weil alle Tests fehlen und die Abdeckung bei 29 % liegt.

Geschrieben, typgeprüft und gelintet, aber ungetestet, alles unter `frontend/src/data/`:

- `clock.ts`, `uuid.ts` (UUID v7, monoton), `storagePersistence.ts`, `errors.ts`
- `schema/entities.ts`: Schemas aller 14 Entitäten als Quelle der Wahrheit in TypeScript, dazu das Export Schema
- `schema/validate.ts`: eigener kleiner Schema Interpreter ohne `eval`, passend zur strengen Content Security Policy
- `schema/records.ts`, `schema/sensitive.ts`: abgeleitete Typen und die Markierung sensibler Felder
- `db/database.ts`, `db/schemaVersions.ts`: Dexie Version 1 mit Indizes, Versionsliste für Upgrade Tests injizierbar
- `repositories/repository.ts`: abstrakte Basis mit `create`, `update`, `softDelete`, `restore`, `byId`, `list`, `watchById`, `watchList`

Es fehlt:

1. Alle Tests unter `frontend/tests/unit/data/`. Der Code entstand vor den Tests, das ist nachzuholen.
2. Die 14 Repositories je Entität, darunter die Regel „höchstens 3 aktive Aufgaben pro Hund“.
3. `src/data/index.ts` als öffentliche API und `openDataLayer`.
4. `deviceId` erzeugen und in `Setting` ablegen.
5. Seeds mit festen IDs: 13 Tags aus dem Screen „Details“, 12 Affirmationen.
6. Export, Import in einer Transaktion, Konfliktregel, Round Trip Test.
7. `contracts/schema/*.json` aus den TypeScript Schemas erzeugen, Test auf Gleichstand, `contracts/README.md`.
8. Test für das Upgrade Muster, Differenztest des Interpreters gegen ajv (nur als Dev Abhängigkeit).
9. Abschnitt „Datenmodell“ in `docs/architektur.md`.
10. `npm audit --audit-level=high` nach dem Hinzufügen von ajv.

Entscheidungen des Agenten, die noch zu bestätigen sind:

- Die Schemas in TypeScript sind die Quelle, die JSON Dateien in `contracts/` werden daraus erzeugt. Die Architektur beschreibt es umgekehrt.
- Die Gruppen der Tags heißen deutsch (`umgebung`, `ich`, `hund`), alle anderen Aufzählungen englisch. Das sollte einheitlich werden.
- Hundefarben als Token Namen (`spark`, `dusk`, `leash`, `calm`). `Moment.text` gilt nicht als sensibel. Weiches Löschen ohne Kaskade.
- Fotos liegen in einer eigenen lokalen Tabelle `dogPhotos` und sind nicht im Export.

Felder je Entität stehen in `frontend/src/data/schema/entities.ts` auf dem Zweig.

### UI Bausteine für E6, Zweig `feat/e6-ui-bausteine`

Nicht fertig und nicht auf `develop`. Zwei Commits: das Token `spark-on-dark` für die Wortmarke auf `leash` (fertig) und ein Zwischenstand aller Bausteine. `npm run check` ist dort rot, weil die neuen Komponenten keine Tests haben und die Abdeckung bei 24 % liegt. Prettier, ESLint, vue-tsc und Build sind grün. Keine Komponente wurde bisher im Browser angesehen.

Geschrieben unter `frontend/src/ui/`:

- Grundlagen: `ActionElement`, `SfxButton` (neue Varianten `sun`, `dashed`, `text`), `SfxCard`, `SectionHeading`, `ExampleTag`, `PageTitle`, `SfxBadge`, `IconCircle`, `WordMark`, `AppHeader`, `BackBar`, `StatusPill`
- Hunde: `DogAvatar`, `DogSwitcher`
- Eingabe: `TextField`, `TextArea`, `DateField`, `NumberStepper`, `TagChip`, `ChipGroup`, `SfxToggle`, `CheckRow`, `ChoiceGroup`, `ChoiceCard`, `NoteColorPicker`
- Blätter und Hinweise: `useModal`, `SfxSheet`, `ConfirmDialog`, `UndoToast`, `InfoBanner`
- Schnellcheck: `CounterButton`, `RatioResult`, `TaskCheckRow`
- Inhalte: `EntryCard`, `MilestoneNote`, `MilestoneWall`, `AffirmationCard`, `WalkPath`, `HighlightCard`, `ListGroup`, `ListRow`, `InviteCard`, `MediaRow`, `ProgressDots`, `ProgressBar`, `FloatingAction`, `EmptyState` (erweitert), `Sidebar` (Slot `footer`)

Props, Events und Slots stehen in den Dateien selbst.

Es fehlt:

1. Unit Tests für jede neue Komponente.
2. Die Galerie Seite unter `frontend/src/features/bausteine/` mit der Route `/bausteine`, nicht in der Navigation.
3. E2E auf der Galerie: axe, Treffflächen 44 und 56px, Blatt mit Fokusfalle, Escape und Fokus zurück, Tastatur für Chips, Schalter und Hundeumschalter, `prefers-reduced-motion`.
4. Messen, ob der Schnellcheck auf 390 × 700 ohne Scrollen passt. Bisher nur überschlagen, ohne Reserve.
5. Screenshots bei 390 × 844 und 1280 × 800 und der Abgleich mit den Entwürfen.
6. Liste der Bausteine in `frontend/CLAUDE.md`. `AppLayout` nutzt den Slot `footer` der Sidebar noch nicht.

Bewusste Abweichungen von den Entwürfen, alle noch ungeprüft im Browser und von Basti zu bestätigen:

- Flächen in `spark` mit weißer Schrift liegen bei 4,3:1 und sind deshalb durch `spark-strong` oder `card` ersetzt: `RatioResult`, `HighlightCard`, Wortmarke auf hellem Grund.
- `CounterButton` ist 80px statt 96px hoch und hat keinen Minus Knopf. Korrigiert wird über „Rückgängig“.
- Zähler und Aufgabenzeilen nutzen die Farben des Designsystems, nicht die aus dem Entwurf des Schnellchecks.
- Chips sind immer 44px hoch. Der Hundeumschalter ist ein Menü am Knopf, kein Blatt mit Kacheln.
- Die Steine im Spazierweg sind nicht antippbar, weil 14 Steine auf 358px keine 44px Ziele ergeben.
- Radien und Abstände sind auf die nächsten Tokens gerundet.

## Auf GitHub

| Zweig | Inhalt |
| --- | --- |
| `chore/aufbau-stand` | Der lokale Stand von `develop` am Ende der ersten Sitzung: E1, E2, E3 und die Doku |
| `feat/e5-datenschicht` | Zwischenstand der Datenschicht |
| `feat/e6-ui-bausteine` | Zwischenstand der UI Bausteine |

`origin/develop` steht noch auf dem ersten Commit. Claude Code darf nicht direkt auf `develop` pushen, das sperrt `.claude/settings.json`. Basti kann den Stand mit `git push origin develop` hochladen. Dafür gilt die Branch Protection auf `develop` nicht mehr für Admins. Auf `main` gilt sie weiter für alle. PR 4 ist geschlossen, sein Inhalt steckt in `chore/aufbau-stand`.

Vor der nächsten Sitzung: `git fetch`, dann prüfen, ob lokales `develop` und `origin/develop` gleich sind.

## Nächste Schritte

1. E5 auf `feat/e5-datenschicht` abschließen, mit Tests zuerst für das, was schon geschrieben ist. Dann nach `develop`.
2. UI Bausteine abschließen und nach `develop`.
3. E6 Kernfunktionen in parallelen Paketen, sobald Datenschicht und Bausteine auf `develop` liegen:
   - Hunde, Onboarding und Hundeumschalter
   - Heute mit Spazierweg, Affirmation und „Gut geklappt“
   - Schnellcheck und „Details später“
   - Erste Male mit Zettelwand
4. Danach E7 und E8. E4 (Deploy) braucht Zugänge von Basti.

Die Entwürfe aller Screens liegen im Canvas: https://claude.ai/artifact/1uDPSCY2VtQWWRmPQXYHKJ. Die einzelnen Dateien lassen sich über die Artefakt Werkzeuge als HTML laden, die Screens heißen dort zum Beispiel `Mobile` (Heute), `QuickCheck`, `Eintrag`, `Details`, `ErsteMale`, `Hunde`, `Onboarding1` bis `Onboarding3`.

## Was nur Basti lösen kann

- GitHub Actions startet im Repo keine Läufe, obwohl der Workflow aktiv ist. Ursache unbekannt. Bis das läuft, kann kein Pflichtcheck grün werden.
- Zugänge für E4: Subdomain `sfxdogs.bastianswelt.de`, SSH Key, PHP und Datenbank Version bei netcup.
- Die offenen Entscheidungen in `docs/offene-fragen.md`, vor allem Login, Verschlüsselung und Sync vor E10 und E11.
- Bestätigung der Lizenz MIT.

## Bekannte Kleinigkeiten

- Hooks in Docker brauchen je nach Last 5 bis 45 Sekunden pro Commit.
- `npm audit` meldet 7 Funde der Stufe moderate in Dev Abhängigkeiten (über `workbox-build` und `@vue/test-utils`). Die Schwelle `high` ist sauber.
- vite-plugin-pwa 2.0.0 warnt unter Vite 8 vor `inlineDynamicImports`. Das kommt aus dem Plugin.
- Symfony loggt bei Fehlern die volle URI samt Query. Beim Login dürfen Token deshalb nie in der URL stehen.
- Der Ablauf „Neue Version bereit“ ist nur per Unit Test geprüft, nicht mit zwei echten Builds.
- Port 5173 war auf Bastis Rechner durch ein anderes Projekt belegt.
