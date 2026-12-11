# Offene Fragen

Am 10.12.2026 hat Basti gesagt, dass Claude Code die Entscheidungsfragen vorerst selbst beantwortet. Die Antworten stehen in ADR 0011 und 0012 mit dem Status „Vorgeschlagen“. Basti hat sie am selben Tag in zwei Runden entschieden, siehe ADR 0013 und 0014. Hier bleibt, was nur Basti wissen oder tun kann.

## Fakten und Zugänge

- [ ] SMTP Zugang zum Postfach bei netcup und die Absenderadresse. Magic Links dürfen nicht im Spam landen, dafür braucht die Domain SPF und DKIM.
- [ ] Welche Mailadressen sind Admin (`ADMIN_EMAILS`)?
- [ ] Name „SFX Dogs“: Namensprüfung (Marke, Domain, App Stores).
- [ ] Review der Mockups und der gebauten App durch Basti.
- [ ] Datenschutzseite rechtlich prüfen. Der Text unter `/mehr/datenschutz` ist von Claude Code geschrieben, nicht von einer Juristin oder einem Juristen. Vor allem die Rechtsgrundlagen und der Satz zu netcup.
- [ ] „Beim Lernen helfen“ ist seit ADR 0015 vorausgewählt und stützt sich im Text auf Art. 6 Abs. 1 lit. f DSGVO. Trägt das, auch mit Blick auf § 25 TDDDG? Bitte mit prüfen lassen.
- [ ] Steht deine Mailadresse auf dem Server in `ADMIN_EMAILS` in `backend/.env.local`? Ohne sie zeigt `/admin` nur einen Hinweis.
- [ ] Springt die untere Leiste auf deinem Handy noch? Der Umbau ist nur in den Browsern der Tests geprüft.
- [ ] Hund Charakter: Läuft die Szene auf deinem Handy flüssig, und trifft das überarbeitete Modell den Stil? Einschalten unter Mehr, „Hund Charakter“. Offene Wünsche stehen in ADR 0016 unter „Nicht entschieden“.
- [ ] Gibt es den Vertrag zur Auftragsverarbeitung mit netcup, und stehen die Server in Deutschland? Die Datenschutzseite sagt beides.
- [ ] Erstes Release über `main`. Der Deploy lief am 10.12.2026 von Hand aus `develop`, `release.yml` ist noch nie gelaufen. Dafür braucht GitHub unter Settings, Actions, General den Haken „Allow GitHub Actions to create and approve pull requests“.
- [ ] Kommt ein Anmeldecode vom echten Server an, auch bei Gmail und GMX?
- [ ] Lasttest auf dem echten Server.
- [ ] Phase 3: Texte und Vorschau der Freigabe, als eigene Runde vor E17.
