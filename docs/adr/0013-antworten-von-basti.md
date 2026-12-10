# 0013 Antworten von Basti vom 10.12.2026

Status: Entschieden
Datum: 2026-12-10

## Kontext

Claude Code hatte offene Fragen in ADR 0011 und 0012 vorläufig selbst beantwortet. Basti hat am 10.12.2026 acht davon in einer Fragerunde entschieden, dazu vier Fragen zu Phase 3.

## Entscheidung

Bestätigt wie vorgeschlagen:

- Alle Nutzlasten im Abgleich sind Ende zu Ende verschlüsselt. Wer Wiederherstellungscode und alle Geräte verliert, verliert die Daten auf dem Server.
- Bei Konflikten gewinnt das neuere `updatedAt`, bei Gleichstand die höhere `deviceId`.
- Beim Anmelden werden lokale Daten immer mit dem Konto zusammengeführt. Eine Wahl gibt es nicht.
- Version 0.1.0 startet mit Code und Link per Mail. Passkeys kommen danach als eigenes Epic.

Geändert gegenüber ADR 0012:

- Gesundheit: Beim Widerruf der Einwilligung fragt die App, ob die Einträge im Konto bleiben oder dort gelöscht werden. Das Löschen läuft über `DELETE /api/sync/tables/healthEntries`. Auf dem Gerät bleibt alles. Die Einträge gelten danach wieder als ungesendet. Andere Geräte behalten ihre Kopie.
- Lernen: Einzelne Begriffe lassen sich in der Vorschau dauerhaft abwählen. Die Auswahl bleibt auf dem Gerät. Ist Lernen an, ersetzt die App das Paket sofort.
- Lernen: Freigegebene Begriffe erscheinen als Vorschlag beim Anlegen von Thema, Methode, Hilfsmittel und Tag der Gruppe Umgebung. Die App lädt die Liste nur, wenn Lernen eingeschaltet ist, zusammen mit dem Wochenpaket. Beim Ausschalten verwirft sie die Liste.

Neu beauftragt:

- Fotos der Hunde gehen in den Abgleich. Dafür ist das Foto die Entität Photo mit Sync Feldern, höchstens 200 kB, Base64 im verschlüsselten Datensatz. Sie ist auch Teil der Sicherung als Datei.
- Ein E2E Lauf prüft Frontend und Backend zusammen, mit eigener Datenbank und einem Mail Auffang im Projekt.
- Phase 3 wird geplant, aber noch nicht gebaut. Der Plan steht in `docs/phase-3-trainer.md`.

Für Phase 3 entschieden:

- Die Halterin wählt, welche Bereiche eines Hundes eine Trainerin sieht. Notizen und Gesundheit sind zu Beginn aus.
- Die Trainerin braucht ein eigenes Konto.
- Die Trainerin schreibt Kommentare und Vorschläge für Aufgaben. Die Halterin nimmt Vorschläge an.
- Kurse werden im Datenmodell von Anfang an mitgedacht und nach Freigabe und Arbeitsbereich gebaut.

## Folgen

Der Server speichert zu jedem Begriff die Schreibweise des ersten Geräts, damit Vorschläge lesbar sind. Die Pflege sieht sie vor der Freigabe. Das Löschen einer Tabelle ist endgültig und nicht auf Gesundheit beschränkt, die App nutzt es aber nur dort. Ein Gerät mit Einwilligung, das einen Eintrag später ändert, schickt ihn wieder ins Konto. Fotos machen Abgleich und Sicherung größer, ein Foto braucht verschlüsselt bis zu 360 kB. Die alte Tabelle `dogPhotos` entfällt mit Dexie Version 5, Fotos über 200 kB zieht das Upgrade nicht um. Die Punkte aus ADR 0011, nach denen nicht gefragt wurde, bleiben vorgeschlagen: Admin im Frontend, Mail über netcup, release-please, Sitzung ohne Security Bundle, Design.
