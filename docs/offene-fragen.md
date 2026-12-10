# Offene Fragen

Am 10.12.2026 hat Basti gesagt, dass Claude Code die Entscheidungsfragen vorerst selbst beantwortet. Die Antworten stehen in ADR 0011 mit dem Status „Vorgeschlagen“. Hier bleibt, was nur Basti wissen oder tun kann.

## Zu bestätigen

- [ ] ADR 0009 Datenschicht
- [ ] ADR 0010 Aufbau der App
- [ ] ADR 0012 Module der Phase 2, vor allem die Einwilligung bei Gesundheit und der Inhalt des Pakets bei „Lernen aus Eingaben“
- [ ] ADR 0011 Antworten auf die offenen Fragen, vor allem Verschlüsselung, Login ohne Passkey zum Start und Admin im Frontend

## Fakten und Zugänge

- [ ] Wie viele Tage pro Woche fließen in SFX Dogs? Daraus wird ein Zeitplan.
- [ ] Gibt es Testnutzer für Version 0.1.0?
- [ ] Unterstützt das netcup Paket PHP 8.5 schon, und läuft MariaDB oder MySQL in welcher Version? Bis dahin laufen lokal und in CI PHP 8.5 und MariaDB 11.8.
- [ ] SMTP Zugang zum Postfach bei netcup und die Absenderadresse. Magic Links dürfen nicht im Spam landen, dafür braucht die Domain SPF und DKIM.
- [ ] Subdomain `sfxdogs.bastianswelt.de` und SSH Key für den Deploy anlegen.
- [ ] Welche Mailadressen sind Admin (`ADMIN_EMAILS`)?
- [ ] Name „SFX Dogs“: Namensprüfung (Marke, Domain, App Stores).
- [ ] Review der Mockups und der gebauten App durch Basti.
- [ ] Datenschutzseite rechtlich prüfen. Der Text unter `/mehr/datenschutz` ist von Claude Code geschrieben, nicht von einer Juristin oder einem Juristen. Vor allem die Rechtsgrundlagen und der Satz zu netcup.
- [ ] Gibt es den Vertrag zur Auftragsverarbeitung mit netcup, und stehen die Server in Deutschland? Die Datenschutzseite sagt beides.
- [ ] Erster Deploy nach `docs/betrieb.md`. Die Workflows `release.yml` und `deploy.yml` sind noch nie gelaufen.
- [ ] Lasttest auf dem echten Server.
- [ ] Gesundheit: Hundedaten sind streng genommen keine Gesundheitsdaten nach Art. 9, weil es nicht um Menschen geht. Die App behandelt sie trotzdem so. Soll nach dem Widerruf der Einwilligung alles zur Gesundheit vom Server gelöscht werden? Dafür fehlt eine eigene Schnittstelle.
- [ ] Lernen aus Eingaben: Wo sollen freigegebene Begriffe in der App als Vorschlag erscheinen? Bisher sieht sie nur die Pflege.
