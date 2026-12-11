# Phase 3: Teilen mit Trainern und Bezugspersonen

Stand 11.12.2026. Das ist ein Plan, kein Code. Gebaut wird erst, wenn Basti die offenen Fragen am Ende beantwortet hat.

## Ziel

Wer mag, gibt einen Hund für eine Trainerin oder einen Trainer frei. Die Trainerin liest mit, kommentiert und schlägt Aufgaben vor. Die Freigabe lässt sich jederzeit beenden. Ohne Freigabe ändert sich an der App nichts.

## Die harte Stelle: der Schlüssel

Heute verschlüsselt ein Schlüssel je Konto alle Datensätze. Der Server kann nichts lesen. Eine Freigabe darf das nicht aufweichen. Die Trainerin darf also nie den Schlüssel des Kontos bekommen, sonst liest sie alle Hunde und alles andere mit.

Drei Wege:

| Weg | Idee | Urteil |
| --- | --- | --- |
| A | Der Server entschlüsselt für die Trainerin | Scheidet aus. Bricht die Verschlüsselung |
| B | Jeder Hund bekommt einen eigenen Schlüssel, alle Datensätze werden neu verschlüsselt | Sauber, aber ein Umbau des ganzen Abgleichs und eine Migration aller Konten |
| C | Freigaberaum: Das Gerät der Halterin legt eine eigene verschlüsselte Kopie des Hundes mit einem Freigabeschlüssel ab | Empfohlen |

Weg C im Einzelnen:

- Eine Freigabe hat eine Kennung und einen zufälligen Freigabeschlüssel. Der Schlüssel entsteht auf dem Gerät und steht im Einladungslink hinter der Raute. Der Server sieht ihn nie.
- Das Gerät der Halterin verschlüsselt die freigegebenen Datensätze des Hundes ein zweites Mal mit dem Freigabeschlüssel und legt sie in einen eigenen Raum auf dem Server. Jeder Abgleich hält den Raum aktuell.
- Die Trainerin öffnet den Link, ihr Gerät merkt sich den Schlüssel und liest den Raum. Was sie schreibt, geht mit demselben Schlüssel in den Raum zurück. Das Gerät der Halterin holt es beim Abgleich ab.
- Widerruf: Die Halterin löscht den Raum. Der Server verwirft alles darin. Eine neue Freigabe bekommt einen neuen Schlüssel.
- Der Abgleich des Kontos bleibt, wie er ist. Wer nichts freigibt, merkt nichts.

Grenze: Was die Trainerin schon gelesen hat, kann niemand zurückholen. Die App sagt das vor der Freigabe.

## Epics

### E17 Freigabe pro Hund

- Backend: Modul `Share` mit Raum, Mitgliedern und generischen verschlüsselten Datensätzen. Schnittstellen zum Anlegen, Beitreten, Push, Pull, Verlassen und Löschen. Begrenzung je Konto.
- Frontend: Seite „Freigeben“ beim Hund. Vorschau, was die Trainerin sieht. Einladungslink zum Kopieren oder Teilen. Liste der Freigaben mit „Beenden“.
- Rollen: Halterin und Trainerin. Mehr braucht es zum Start nicht.
- Kritisch: Schlüssel im Link, Widerruf, Trennung der Räume, Datenschutztext.

### E18 Arbeitsbereich für Trainer

- Eigener Bereich „Meine Hunde im Training“ mit den freigegebenen Hunden, getrennt vom eigenen Tagebuch.
- Lesen: Verlauf, Verhältnisse, erste Male, Themen mit Methoden und Aufgaben.
- Schreiben: Kommentare zu einem Tag oder Thema. Aufgaben als Vorschlag, den die Halterin annimmt.
- Neue Entitäten im Raum: Kommentar und Vorschlag. Sie leben nur im Freigaberaum.

### E19 Kurse

- Eine Trainerin legt einen Kurs an, lädt Teilnehmende ein und stellt Inhalte bereit: Themen, Methoden, Aufgaben als Vorlage.
- Teilnehmende übernehmen Vorlagen in das eigene Tagebuch. Ihre Daten bleiben bei ihnen, außer sie geben den Hund zusätzlich frei.
- Empfehlung: erst bauen, wenn E17 und E18 genutzt werden.

## Reihenfolge und Aufwand

1. E17, 5 bis 8 Tage mit Claude Code. Davor eine eigene Runde zu Texten und Vorschau.
2. E18, 4 bis 7 Tage.
3. E19, 4 bis 8 Tage, später.

Vor E17 sollte Version 0.1.0 auf echten Geräten laufen. Die Freigabe baut auf Konto und Abgleich auf, die bisher nur lokal geprüft sind.

## Entschieden am 10.12.2026

- Die Halterin wählt vor der Freigabe die Bereiche: Verlauf, erste Male, Themen, Notizen, Gesundheit. Notizen und Gesundheit sind zu Beginn aus.
- Die Trainerin braucht ein eigenes Konto. Der Link allein öffnet nichts.
- Die Trainerin schreibt Kommentare und schlägt Aufgaben vor. Die Halterin nimmt Vorschläge an oder nicht.
- Kurse werden von Anfang an mitgeplant, aber nach E17 und E18 gebaut.

Was das für den Plan heißt:

- Der Freigaberaum kennt Mitglieder mit Konto. Der Server gibt den Raum nur an Mitglieder heraus. Der Schlüssel aus dem Link bleibt trotzdem nötig, um etwas zu lesen.
- Die gewählten Bereiche stehen verschlüsselt im Raum. Das Gerät der Halterin legt nur Datensätze dieser Bereiche hinein. Wird ein Bereich abgewählt, löscht es dessen Datensätze aus dem Raum.
- Der Raum ist nicht fest an einen Hund gebunden. Er hat eine Art: `dog` für eine Freigabe, später `course` für einen Kurs. Mitglieder haben eine Rolle: `owner`, `trainer`, später `participant`. So braucht ein Kurs kein zweites Modul und keine zweite Verschlüsselung.
- Vorlagen eines Kurses sind dieselben Datensätze wie Vorschläge einer Trainerin: Thema, Methode, Aufgabe als Vorschlag, den jemand in das eigene Tagebuch übernimmt.

## Entschieden in der zweiten Runde

- Gesundheit ist ein Bereich wie jeder andere, ohne eigenen Dialog. Sie ist zu Beginn aus, wie Notizen.
- Endet die Freigabe, bleiben Kommentare und Vorschläge bei der Halterin. Ihr Gerät übernimmt sie vorher in das eigene Tagebuch. Die Trainerin sieht den Hund und ihre Kommentare nicht mehr.
- Höchstens 3 Freigaben je Hund. Ein Konto öffnet höchstens 50 fremde Hunde. Der Server prüft beides.

## Ergänzt am 11.12.2026: nicht nur Trainer

Basti am 11.12.2026: Um einen Hund kümmern sich oft mehrere Menschen. Partner, Betreuer, Familie, Hundesitter. Sie sollen teilhaben können, nicht nur Trainer. Siehe ADR 0015. Der Vorschlag dazu:

- Die Freigabe heißt in der App „Mit anderen teilen“, nicht mehr „Für Trainer freigeben“. Beim Einladen wählt die Halterin, wer kommt: „Gehört zu uns“ oder „Trainerin oder Trainer“.
- Neue Rolle `companion` neben `owner` und `trainer`. Der Freigaberaum und der Schlüssel im Link bleiben, wie oben beschrieben. Es braucht kein zweites Modul.
- Eine Bezugsperson trägt selbst ein: gute Momente, Schnellcheck, erste Male, abgehakte Aufgaben. Ihre Einträge gehen in den Raum, das Gerät der Halterin übernimmt sie in das Tagebuch. Jeder Eintrag zeigt, von wem er kommt.
- Eine Trainerin liest, kommentiert und schlägt vor, wie bisher geplant. Sie trägt nichts in das Tagebuch ein.
- Die Bereiche wählt die Halterin je Person. Für Bezugspersonen sind Verlauf, erste Male und Themen zu Beginn an, Notizen und Gesundheit aus.
- Widerruf wie bisher. Einträge einer Bezugsperson bleiben im Tagebuch der Halterin.
- Die Grenze von 3 Freigaben je Hund ist für eine Familie mit Trainerin und Sitter knapp. Vorschlag: 5 Personen je Hund.

Was das für die Technik heißt:

- Einträge im Raum brauchen ein Feld für die Urheberin, als Kennung des Mitglieds im Raum, nicht als Mailadresse.
- Das Tagebuch der Halterin bekommt an Momenten, Gassi und ersten Malen ein freies Feld `authorName`. Das ist eine Schemaänderung mit neuer Dexie Version.
- Zwei Geräte schreiben dann für denselben Hund. Die Regel „neueres `updatedAt` gewinnt“ reicht, weil jede Person nur eigene Einträge ändert. Löschen darf nur die Halterin.
- E17 wächst dadurch um etwa 2 bis 3 Tage, E18 bleibt.

## Noch offen

- Darf eine Bezugsperson fremde Einträge ändern oder nur eigene? Vorschlag: nur eigene.
- Sieht eine Bezugsperson Kommentare der Trainerin? Vorschlag: ja, wenn die Halterin den Bereich „Themen“ für sie freigibt.
- 3 oder 5 Personen je Hund?

- Texte und Vorschau der Freigabe. Das wird eine eigene Runde vor E17.
