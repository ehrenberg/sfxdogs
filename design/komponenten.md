# Komponenten

Kurzbeschreibung jeder Komponente aus dem Designsystem. Klassen stehen in `components.css`. Die App baut sie als Vue Komponenten nach.

## Affirmation

Ein warmer Satz in `dusk`, der wechselt, sobald man den Pfeil antippt oder die App öffnet.

Mitgelieferte Sätze sind kurz, sprechen in Du oder Wir und versprechen nichts. Eigene Sätze legt man in den Einstellungen an.

## MilestoneNote

Ein erstes Mal als Zettel an der Wand, leicht schräg mit Klebestreifen, wie früher in der Küche.

- Farben reihum: `note-yellow`, `note-rose`, `note-blue`, `note-green`.
- Drehung zwischen −3° und 3°, fest pro Eintrag, damit die Wand ruhig bleibt.
- Text höchstens drei Zeilen, Datum klein in `muted`.

## Button

Knöpfe sagen in einem Verb, was passiert, und sind immer mindestens 44px hoch.

- **primary** (`leash` mit `on-dark`): die eine Hauptaktion einer Ansicht, zum Beispiel „Gut geklappt“. Mit `sfx-btn--main` 56px hoch.
- **spark** (`spark-strong` mit Weiß): Speichern am Ende eines Blatts.
- **soft** (`card`): Nebenaktionen auf sun.
- **ghost**: Abbrechen, Zurück.
- **icon**: quadratisch 44px, immer mit `aria-label`.

Kein Knopf ist rot, um zu warnen. Löschen fragt in Ruhe nach und bietet Rückgängig an.

## EntryCard

Ein Eintrag „Was hat gut geklappt?“ in der Liste: Text oben, darunter Thema, Abstand und Snack in `muted`, getrennt durch Mittelpunkte.

Ein erstes Mal bekommt zusätzlich einen kleinen Stern in `spark`.

## EmptyState

Leere Bereiche laden ein, statt zu fehlen: ein Icon im Kreis, ein Satz, ein Knopf.

Fehler folgen demselben Muster mit `dusk-soft` Fläche und sagen, was die Person jetzt tun kann.

## BottomNav

Die untere Leiste auf Mobil mit fünf Zielen: Home, Erste Male, Fortschritt, Tasche, Mehr. Sie steht unter dem scrollenden Inhalt im Fluss, nicht fest über der Seite. Aktiv in `spark-strong` mit `aria-current`.

Unter „Mehr“ liegen Themen, Gesundheit, Teilen, Feedback und Einstellungen.

## RatioResult

Sofort nach dem Zählen: Verhältnis groß in `spark` und ein aufbauender Satz, der zum Ergebnis passt.

Regeln für den Satz: 5 von 5 feiert, mittlere Werte heben das Gute hervor, 0 von 3 tröstet („Heute war viel los. Morgen ist ein neuer Spaziergang.“). Nie Schuld, nie „leider“.

## Toggle

Schalter für Einstellungen und Opt in. Aus ist der Standard für alles, was Daten sendet.

Die Trefffläche umfasst die ganze Zeile, mindestens 44px hoch.

## TagChip

Umschaltbare Chips für Tags, Themen, Orte und Filter. Gewählt heißt `leash` Fläche mit `on-dark` Text, damit der Zustand nicht nur über Farbe erkennbar ist (Kontrast plus `aria-pressed`).

Gruppen: Umgebung, Ich, Hund. Gesundheitstags werden nie geteilt.

## Sidebar

Die Seitenleiste ersetzt ab 960px die untere Leiste. `leash` Fläche, aktiver Punkt als `sun` Pille.

Oben das Logo, unten der Hundeumschalter und „Feedback geben“.

## Icons

Alle Icons sind Linien SVG im 24er Raster, Strich 2, runde Enden, Farbe `currentColor`. Keine Emojis als Icons.

Die Dateien liegen unter `design/icons/`. In der App werden sie als Vue Komponenten inline eingesetzt.

## TextField

Eingabefelder auf `card` mit `line-strong` Rahmen und sichtbarem Label darüber. Kein Platzhalter als Ersatz für das Label.

Zahlen öffnen die Zifferntastatur. Fehler stehen in `leash` mit Info Icon unter dem Feld und sagen, was hilft.

## MiniQuestion

Eine einzelne Frage auf der Startseite, höchstens einmal pro Woche. Antworten mit einem Tipp, Wegklicken jederzeit.

Gesendet wird nur die gewählte Antwort und die App Version.

## StepPath

Der Spazierweg zeigt die letzten 14 Tage als Trittsteine auf einer geschwungenen Spur, ein Stein pro Tag.

- Tag ohne Eintrag: kleiner leerer Stein in `card` mit `sun-line` Rand. Kein Grau, kein Kreuz.
- Tag mit guten Momenten: gefüllt in `spark`, Radius wächst mit der Zahl (1 Moment 12, 2 bis 3 Momente 15, ab 4 Momente 18).
- Heute ist der rechte Stein. Ein Tipp auf einen Stein zeigt die Einträge des Tages.
- Spur in `sun-deep`, 26 breit, runde Enden.

## EncounterCounter

Drei Zähler für Begegnungen im Schnellcheck: Geschafft (`spark-strong`), Ausgewichen (`dusk`) und Eskaliert (`calm`).

- Plus ist groß und hell, Minus ist leiser. Beide 44px.
- Eskaliert ist bewusst ruhig und neutral, nie rot.
- Ausweichen zählt im Verhältnis als gut gelöst.
- Nach jedem Tipp erscheint unten kurz „Rückgängig“.

## TaskCheck

Eine aktive Trainingsaufgabe mit Haken und Kreuz. Höchstens drei gleichzeitig.

Gewählter Haken: `spark-strong`. Gewähltes Kreuz: `calm` mit `leash` Rand, also ruhig und ohne Wertung.

## DogSwitcher

Der Hundeumschalter sitzt oben rechts auf jeder Seite und zeigt den aktiven Hund; alle Daten darunter gelten nur für ihn.

Ein Tipp öffnet ein Blatt mit allen Hunden und „Hund hinzufügen“. Ab drei Hunden zeigt das Blatt eine Liste statt Kacheln.

## SyncStatus

Kleine Pille neben dem Hundeumschalter, die den Stand des Kontos zeigt: Gesichert, wartende Einträge ohne Netz, Abgleich läuft oder Nur hier ohne Konto.

Ein Tipp öffnet Konto und Sync. Ohne Konto führt Nur hier zu Konto anlegen. Fehler erscheinen nie rot, sondern als Hinweis in `dusk-soft`.
