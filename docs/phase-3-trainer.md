# Phase 3: Trainer

Stand 10.12.2026. Das ist ein Plan, kein Code. Gebaut wird erst, wenn Basti die offenen Fragen am Ende beantwortet hat.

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

## Noch offen

- Texte und Vorschau der Freigabe. Das wird eine eigene Runde vor E17.
