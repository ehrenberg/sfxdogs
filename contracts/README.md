# Verträge

Gemeinsame Verträge zwischen Frontend und Backend.

- `schema/`: JSON Schema (Draft 2020-12) je Entität und `export.schema.json` als Umschlag. Export, Import und Sync nutzen dasselbe Schema.
- `openapi.json`: entsteht später aus API Platform und ist dann die Quelle für die TypeScript Typen der API.

## Schemas ändern

Die Dateien in `schema/` werden erzeugt. Quelle ist `frontend/src/data/schema/entities.ts`, siehe ADR 0009.

1. Schema im Code ändern.
2. `docker compose run --rm node npm run contracts` ausführen.
3. Beide Änderungen zusammen committen.

Der Test `frontend/tests/unit/data/contracts.test.ts` schlägt fehl, wenn Code und Dateien auseinanderlaufen.
