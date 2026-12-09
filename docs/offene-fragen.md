# Offene Fragen

Diese Punkte entscheidet Basti. Bis dahin nichts dazu bauen, was sich schwer zurückdrehen lässt. Beantwortete Fragen wandern in ein ADR oder in `docs/architektur.md` und werden hier gelöscht.

## Umfang

- [ ] Konto und Sync schon in Phase 1 (so geplant) oder als Phase 1b nach den ersten Testnutzern?
- [ ] Gesundheit in Phase 2 (so geplant) oder schon in Phase 1?
- [ ] Wie viele Tage pro Woche fließen in SFX Dogs? Daraus wird ein Zeitplan.
- [ ] Gibt es Testnutzer für Version 0.1.0?

## Technik

- [ ] Alle Nutzlasten Ende zu Ende verschlüsseln (Empfehlung) oder nur Gesundheit, Notizen und sensible Tags?
- [ ] Ist es okay, dass Daten bei verlorenem Wiederherstellungscode und ohne Gerät nicht zu retten sind?
- [ ] Login wie vorgeschlagen: Magic Link mit Code, danach Passkey?
- [ ] Sync wie vorgeschlagen: generische Tabelle `sync_record`, neuestes `updatedAt` gewinnt?
- [ ] Admin Dashboard mit EasyAdmin oder schlank im Vue Frontend?
- [ ] Releases mit release-please?
- [ ] Unterstützt das netcup Paket PHP 8.5 schon, und läuft MariaDB oder MySQL in welcher Version? Davon hängt die Version in CI ab. Bis dahin laufen lokal und in CI PHP 8.5 und MariaDB 11.8.
- [ ] Mailversand über das Postfach bei netcup oder einen eigenen SMTP Dienst? Magic Links dürfen nicht im Spam landen.

## Organisation

- [ ] Bestätigen: MIT als Lizenz (ADR 0007). Sie verlangt die Nennung, erlaubt aber geschlossene Ableger. Die AGPL würde das verhindern.
- [ ] Name „SFX Dogs“: Namensprüfung (Marke, Domain, App Stores) noch offen.
- [ ] Subdomain `sfxdogs.bastianswelt.de` und SSH Key für den Deploy anlegen.

## Design

- [ ] Review der Mockups und des Designsystems durch Basti.
- [ ] Bestätigen: `spark` nur für große Zahlen und Flächen, kleiner Text in `spark-strong`.
- [ ] Bestätigen: Eskaliert in `calm`, bewusst kein Rot.
- [ ] Bestätigen: nur helles Theme.
