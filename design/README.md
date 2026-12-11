# SFX Dogs

Special Effects Dogs, kurz SFX Dogs, ist ein kostenloses Trainingstagebuch für Menschen mit reaktiven Hunden. Es macht kleine Fortschritte sichtbar, sammelt erste Male und ordnet Trainingsthemen. Dieses System gilt für die PWA (Vue, Vite) und für alle Entwürfe.

## Haltung und Sprache

Die App ist ein warmer Begleiter nach einem anstrengenden Gassi. Sie zählt das Gute zuerst.

- Kurze Sätze. Du statt Sie. Keine Bindestriche im Text, kein Ausrufezeichen, keine Emojis.
- Keine Schuld, kein Druck. „Ausweichen“ ist gutes Management, nie Scheitern. Ein Ausraster heißt „eskaliert“ und ist ruhig gestaltet, nie rot.
- Verhältnisse statt Fehler: „4 von 5 gut gelöst“, nicht „1 Fehler“.
- Vergleiche ersetzen die Außensicht: „Vor drei Wochen 40 m, heute 12 m.“
- Beispielinhalte sind in Entwürfen immer mit einer gestrichelten Marke „Beispiel“ (`sfx-tag-example`) gekennzeichnet.

| Statt | Besser |
| --- | --- |
| Fehlgeschlagen | Heute war viel los |
| Du hast 2 Aufgaben nicht erledigt | 1 von 3 geschafft. Das zählt. |
| Fehler beim Speichern | Das hat nicht geklappt. Deine Daten sind noch da. Versuch es gleich nochmal. |

## Farben

Sonnengelb `sun` ist der Grund jeder Seite, Karten liegen in `card` darauf. Text ist `leash`, Nebentext `muted`. Der Funke `spark` markiert gute Momente, große Zahlen und gefüllte Trittsteine. Für kleinen roten Text und Flächen mit weißer Schrift gilt `spark-strong`, weil `spark` dort unter 4.5:1 liegt. Abendblau `dusk` ist der zweite Akzent: Affirmation, Ausgewichen, Fokus. Eskaliert nutzt `calm`.

Begegnungen unterscheiden sich in Helligkeit, nicht nur im Farbton: Geschafft dunkelrot, Ausgewichen dunkelblau, Eskaliert hell und ruhig.

Die Tokens `fur-…`, `scene-…` und `sky-…` gehören nur der 3D Szene mit dem Hund Charakter: Fellfarben, Wiese, Baum und Himmel nach Tageszeit. Sie sind nie Textfarbe und nie Fläche hinter Text.

## Schrift

Baloo 2 (600, 800) für Überschriften und Zahlen, Nunito (400, 700, 800) für Text. Beide liegen als woff2 unter `fonts/` und werden selbst gehostet, nie über Google Fonts. Nur Latin Teilmenge, sie deckt ä ö ü ß ab. Lizenz SIL OFL 1.1.

## Raum und Form

Mobil zuerst, 390px Referenzbreite. Seitenrand `space-4`, Abstand zwischen Karten `space-3`, zwischen Abschnitten `space-6`. Ecken sind weich: Karten `radius-xl`, Knöpfe `radius-lg`, Chips `radius-pill`. Schatten nur für den schwebenden Knopf, Blätter und Zettel.

Jede Trefffläche ist mindestens `touch-min` (44px), Hauptknöpfe und Zähler `touch-main` (56px). Der Schnellcheck passt ohne Scrollen auf 390 × 700.

Ab 960px ersetzt die `Sidebar` die `BottomNav`, Inhalte stehen in zwei Spalten.

## Icons

Linien SVG, 24er Raster, Strich 2, runde Enden, `currentColor`. Die Dateien unter `icons/` sind mit `#1F242C` gezeichnet, damit sie als Bild sichtbar sind; im Code wird daraus `currentColor`. Aktive Icons in `spark-strong`.

## Logo

Gewählt ist Variante B, der Funkenhund: Hundekopf in `leash`, Ohren in `spark`, Funken in `dusk`. Wortmarke „SFX Dogs“ in Baloo 2 800, „Dogs“ in `spark`. Auf `leash` wird „Dogs“ `#ff8a6a` für genug Kontrast. Dafür gibt es das Token `spark-on-dark`.

## Komponenten

Die Vorschauen nutzen nur `components.css` mit Klassen `sfx-*` und die Tokens als CSS Variablen. Es gibt kein JavaScript Bundle; die App baut die Komponenten in Vue nach. Beschreibungen stehen in `komponenten.md`. Der Canvas „Special Effects Dogs Logo“ zeigt alle Screens mit diesem System.

## Konto und Datenschutz im Design

Zwei gleichwertige Wege: mit Konto (empfohlen, gesichert, auf allen Geräten, später mit Trainerin teilen) oder nur auf dem Gerät. Das Konto lädt ein, es drängt nie.

- Hinweise auf das Konto kommen ruhig in `dusk`: im Onboarding als Wahl, auf Heute nach 5 Einträgen höchstens einmal pro Woche, in Mehr als Karte oben, bei Sichern und Wiederherstellen.
- Anmeldung ohne Passwort: Link per Mail oder Passkey.
- Später angelegtes Konto übernimmt alle lokalen Daten. Auf dem Gerät bleibt eine Kopie für den Offline Betrieb. Der neueste Stand gewinnt.
- Einträge zur Gesundheit gehen mit dem Konto verschlüsselt mit wie alle Einträge. Sie werden nie geteilt, auch nicht anonym (ADR 0014).
- Der Sync Stand steht als kleine Pille neben dem Hundeumschalter (`SyncStatus`), nie als Alarm.
- Jede Funktion, die etwas sendet (Feedback, Mini Frage, Lernen aus Eingaben), zeigt vorher genau, was gesendet wird, und ist standardmäßig aus. Ausnahme: „Beim Lernen helfen“ ist beim Einrichten sichtbar vorausgewählt (ADR 0015). Keine externen Fonts, CDNs oder Tracker.
- Impressum: bastianswelt.de/impressum. Die App hat eine eigene Datenschutzseite.

## Dateien in diesem Ordner

| Datei | Inhalt |
| --- | --- |
| `tokens.json` | Quelle der Wahrheit für Farben, Schrift, Abstände, Radien, Schatten, Größen |
| `tokens.css` | Dieselben Tokens als CSS Variablen, aus `tokens.json` erzeugt |
| `fonts.css` | `@font-face` für Baloo 2 und Nunito |
| `fonts/` | Selbst gehostete woff2 Dateien, Latin, SIL OFL 1.1 |
| `components.css` | Referenz Klassen `sfx-*` aus den Vorschauen |
| `komponenten.md` | Regeln pro Komponente |
| `icons/` | 57 Linien Icons, `currentColor` |
| `logos/` | Funkenhund und App Icon |

## Online Quellen

- Designsystem: https://claude.ai/artifact/VzcoYqtGUQffHTpR8Gxiu6
- Canvas mit allen Screens: https://claude.ai/artifact/1uDPSCY2VtQWWRmPQXYHKJ

Ändert sich das Designsystem online, werden die Dateien hier im selben PR nachgezogen. `tokens.json` bleibt die Quelle. Das Frontend liest die Tokens aus diesem Ordner und kopiert sie nicht von Hand.
