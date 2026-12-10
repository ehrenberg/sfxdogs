# 0009 Datenschicht: Schemas im Code, Verträge erzeugt

Status: Vorgeschlagen
Datum: 2026-12-10

## Kontext

Export, Import und Sync brauchen ein Schema je Entität. Die Architektur sah vor, dass die JSON Dateien in `contracts/` die Quelle sind und daraus TypeScript Typen entstehen. Das hätte einen Generator für Typen und einen Validator gebraucht, der mit der strengen Content Security Policy ohne `eval` auskommt. Basti war bei der Umsetzung nicht erreichbar, deshalb ist dies ein Vorschlag.

## Entscheidung

- Die Schemas stehen als Konstanten in `frontend/src/data/schema/entities.ts`. Die Typen der Datensätze werden daraus abgeleitet. `npm run contracts` schreibt sie als JSON Schema nach `contracts/schema/`. Ein Test schlägt fehl, wenn Dateien und Code auseinanderlaufen.
- Geprüft wird zur Laufzeit mit einem eigenen kleinen Interpreter (`validate.ts`). Er kennt nur die Schlüsselwörter, die die Schemas nutzen. Ein Test vergleicht seine Urteile mit ajv. ajv ist nur Dev Abhängigkeit.
- Alle Aufzählungen im Datenmodell sind englisch, auch die Gruppen der Tags: `environment`, `self`, `dog`. Deutsch sind nur Texte, die Menschen lesen.
- Farben der Hunde sind Namen von Tokens: `spark`, `dusk`, `leash`, `calm`.
- Weiches Löschen ohne Kaskade. Kinder eines gelöschten Datensatzes bleiben liegen und werden nicht mehr erreicht. So ist „Rückgängig“ ein einziger Schritt.
- Fotos der Hunde liegen als Bytes in der lokalen Tabelle `dogPhotos`. Sie sind weder im Export noch im Sync.
- Einstellungen mit dem Präfix `device.` gelten nur für das Gerät. Sie sind nie dirty und fehlen im Export. Dazu gehört die Gerätekennung `device.id`.
- Sensibel sind `Note.text`, `FirstTime.note` und Tags der Gruppen `self` und `dog` samt ihrer Zuordnung. `Moment.text` gilt nicht als sensibel.
- Import läuft in einer Transaktion. Bei gleicher ID gewinnt das neuere `updatedAt`, bei Gleichstand der lokale Stand. Übernommene Datensätze sind dirty.
- Mitgelieferte Tags und Affirmationen haben feste IDs, damit sie auf allen Geräten dieselben sind.

## Folgen

Eine Quelle für Typen, Prüfung und Verträge. Das Backend kann die JSON Dateien später für den Sync nutzen. Neue Schlüsselwörter im Schema brauchen eine Erweiterung des Interpreters, der Test mit ajv fängt Abweichungen. Verwaiste Kinder bleiben in der Datenbank, das kostet etwas Platz. Fotos gehen bei einem Gerätewechsel verloren, bis der Sync sie kennt.
