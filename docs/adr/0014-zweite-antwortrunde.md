# 0014 Zweite Antwortrunde vom 10.12.2026

Status: Entschieden
Datum: 2026-12-10

## Kontext

Nach ADR 0013 waren noch Vorschläge aus ADR 0009 bis 0012 und drei Punkte zu Phase 3 offen. Basti hat sie am 10.12.2026 in einer zweiten Fragerunde entschieden.

## Entscheidung

Gesundheit:

- Einträge zur Gesundheit eines Hundes sind keine Gesundheitsdaten nach Art. 9 DSGVO, weil es nicht um Menschen geht. Die App behandelt sie wie normale Einträge.
- Der Schalter „Mit dem Konto abgleichen“ auf der Seite Gesundheit entfällt. Mit Konto geht Gesundheit verschlüsselt mit, ohne Konto bleibt sie auf dem Gerät. Die Kontoseite sagt das vor dem Anlegen.
- Damit entfallen die Einstellung `device.healthSync`, die Nachfrage beim Widerruf aus ADR 0013 und die Schnittstelle `DELETE /api/sync/tables/<Tabelle>`.
- Es bleibt dabei: Gesundheit ist nie im Paket für „Lernen aus Eingaben“ und wird nie geteilt.

Bestätigt wie vorgeschlagen:

- ADR 0009 Datenschicht und ADR 0010 Aufbau der App.
- Aus ADR 0011: Pflege im Vue Frontend unter `/admin` mit `ADMIN_EMAILS`, Mail über das Postfach bei netcup, release-please, Sitzung als Cookie für 90 Tage.
- Aus ADR 0012: Snacks, Hilfsmittel und „Unsere Woche“.

Geändert:

- Die Pflege kann die Schreibweise eines Begriffs ändern, bevor sie ihn freigibt: `PUT /api/admin/learning/{id}/label`.
- Ein dunkles Theme kommt auf die Roadmap, nach Phase 3. Version 0.1.0 erscheint hell.

Phase 3:

- Gesundheit ist in einer Freigabe ein Bereich wie jeder andere, ohne eigenen Dialog. Sie ist zu Beginn aus.
- Endet eine Freigabe, bleiben Kommentare und Vorschläge bei der Halterin. Die Trainerin sieht den Hund und ihre Kommentare nicht mehr.
- Ein Hund kann für höchstens 3 Personen freigegeben sein. Ein Konto kann höchstens 50 fremde Hunde öffnen.

Fakten:

- Die Zeit für das Projekt ist unregelmäßig. Die Roadmap bleibt ohne Termine.
- Version 0.1.0 testen zuerst ein paar Bekannte.

## Folgen

Die Regel in `CLAUDE.md` und `design/README.md` zur eigenen Einwilligung für Gesundheit ist ersetzt. Wer ein Konto anlegt, sendet Gesundheit ohne weitere Nachfrage, immer verschlüsselt. Wer das nicht will, nutzt die App ohne Konto. Einzeln vom Server löschen lässt sich Gesundheit nicht mehr, nur mit dem Konto. ADR 0009 bis 0012 gelten als entschieden, soweit ADR 0013 und 0014 sie nicht ändern.
