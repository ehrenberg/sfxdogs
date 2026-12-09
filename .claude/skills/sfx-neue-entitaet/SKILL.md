---
name: sfx-neue-entitaet
description: Eine neue Entität im lokalen Datenmodell von SFX Dogs anlegen, mit Sync Feldern, Dexie Schema, Repository, Export und Tests. Nutzen, wenn ein neuer Datentyp wie Walk, Moment, Topic oder HealthEntry dazukommt oder Felder einer Entität sich ändern.
---

# Neue Entität

Jede Entität ist ab Tag eins syncfähig. Kein Datensatz ohne Sync Felder.

## Schritte

1. Typ in `frontend/src/data/` anlegen. Pflichtfelder: `id` (UUID v7), `createdAt`, `updatedAt`, `deletedAt`, `deviceId`, `rev`, lokal `dirty`.
2. Dexie Schema: neue Version, Tabelle mit Indizes auf `id`, `updatedAt`, `dirty` und den Fremdschlüsseln. Upgrade Funktion für bestehende Daten.
3. Repository mit `create`, `update`, `softDelete`, `byId`, `list` als liveQuery. Jede Schreiboperation setzt `updatedAt`, `deviceId` und `dirty`. Löschen setzt nur `deletedAt`.
4. JSON Schema in `contracts/schema/` ergänzen. Export, Import und Sync nutzen es.
5. Sensible Inhalte prüfen: Gesundheit, Notizen, Tags der Gruppen Ich und Hund werden vor dem Upload verschlüsselt.
6. Tests mit `fake-indexeddb`: Anlegen, Ändern, weiches Löschen, Upgrade von der alten Schema Version, Export und Import.
7. `docs/architektur.md` Abschnitt Datenmodell aktualisieren.
8. Skill `sfx-pruefen` ausführen.

Das Backend braucht für neue Entitäten keine Migration, solange der Sync generisch speichert. Prüfe das in `docs/architektur.md`.
