# 0006 Keine KI, keine Fremdquellen zur Laufzeit

Status: Entschieden
Datum: 2026-12-09

## Kontext

Die App ist kostenlos und verarbeitet persönliche Daten, teils Gesundheitsdaten. DSGVO gilt streng.

## Entscheidung

Keine KI oder LLM in der App. Keine bezahlten APIs. Keine externen CDNs, keine Google Fonts, keine Tracker. Schriften, Icons und Skripte werden selbst ausgeliefert.

## Folgen

Kein Cookie Banner nötig. Alle Abhängigkeiten werden gebündelt. Die Content Security Policy erlaubt nur eigene Quellen.
