# 0011 Antworten auf die offenen Fragen

Status: Vorgeschlagen
Datum: 2026-12-10

## Kontext

Basti hat am 10.12.2026 gesagt: offene Fragen vorerst selbst beantworten und weiter entwickeln. Die Antworten folgen den Empfehlungen aus `docs/architektur.md`. Jede lässt sich später kippen. Fragen nach Fakten, die nur Basti kennt, bleiben in `docs/offene-fragen.md`.

## Entscheidung

- Konto und Sync gehören zu Phase 1. Gesundheit bleibt in Phase 2.
- Alle Nutzlasten werden Ende zu Ende verschlüsselt, nicht nur Gesundheit und Notizen. Der Server sieht nur Tabelle, ID, Zeitstempel, Gerät und einen verschlüsselten Block.
- Wer Wiederherstellungscode und alle Geräte verliert, verliert die Daten auf dem Server. Die App sagt das vor dem Anlegen des Kontos deutlich.
- Der Wiederherstellungscode wird erzeugt und hat 160 Bit. Der Schlüssel dazu entsteht mit PBKDF2 über Web Crypto. Argon2id als WASM entfällt, weil ein Code mit so viel Zufall keine teure Ableitung braucht und so keine weitere Abhängigkeit nötig ist.
- Login mit Magic Link und sechsstelligem Code. Der Link trägt das Token hinter der Raute, damit es nie in Server Logs landet. Passkeys folgen nach dem Start, sie brauchen eine weitere Bibliothek und eine eigene Prüfung.
- Sitzung als Cookie HttpOnly, SameSite Strict, 90 Tage, auf dem Server nur als Hash. Ohne `symfony/security-bundle`, die Prüfung ist ein kleiner eigener Dienst.
- Sync über die generische Tabelle `sync_record`. Neueres `updatedAt` gewinnt, bei Gleichstand die höhere `deviceId`. Der Server kappt Zeitstempel aus der Zukunft. Weil alles verschlüsselt ist, prüft der Server nur die Hülle, nicht das Schema der Nutzlast.
- Admin schlank im Vue Frontend unter `/admin`. Admin ist, wessen Mailadresse in `ADMIN_EMAILS` steht. Kein EasyAdmin.
- Mail über das Postfach bei netcup per SMTP. Die Zugangsdaten stehen nur in `.env.local` auf dem Server.
- Releases mit release-please.
- MIT bleibt die Lizenz.
- Design: `spark` nur für große Zahlen und Flächen, Eskaliert in `calm`, nur helles Theme.

Basti hat am 10.12.2026 bestätigt: Verschlüsselung, Regel bei Konflikten, Login ohne Passkeys zum Start. Siehe ADR 0013. Der Rest bleibt vorgeschlagen.

## Folgen

Die App kann bis zum Start fertig gebaut werden. Offen bleiben nur Zugänge und Fakten: Subdomain, SSH Key, Versionen bei netcup, SMTP Zugang, Namensprüfung, Testnutzer. Passkeys fehlen zum Start. Der Server kann Nutzlasten nicht gegen `contracts/` prüfen, das tut jedes Gerät beim Entschlüsseln.
