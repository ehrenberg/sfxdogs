# 0002 Local first mit freiwilligem Konto

Status: Entschieden
Datum: 2026-12-09

## Kontext

Die App wird oft draußen und mit schlechtem Netz genutzt. Datenschutz ist zentral. Ein Konto soll einladen, aber nicht Pflicht sein.

## Entscheidung

Alle Daten liegen zuerst in IndexedDB auf dem Gerät. Jeder Datensatz hat UUID, `updatedAt` und `deletedAt` und ist damit ab Tag eins syncfähig. Ein Konto ist empfohlen und freiwillig. Wer später ein Konto anlegt, übernimmt alle lokalen Daten.

## Folgen

Die App funktioniert ohne Server. Sync und Konfliktlösung werden nötig, sobald es Konten gibt. Weiches Löschen ist Pflicht.
