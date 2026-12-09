# Verträge

Gemeinsame Verträge zwischen Frontend und Backend.

- `openapi.json`: aus API Platform erzeugt, Quelle für die TypeScript Typen im Frontend.
- `schema/`: JSON Schema für Sync Datensätze und Export. Export, Import und Sync nutzen dasselbe Schema.

CI prüft, dass Backend und Frontend zu diesen Dateien passen. Die Dateien entstehen mit E2, E3 und E5.
