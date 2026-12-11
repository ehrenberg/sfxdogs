# 0015 Rückmeldung von Basti vom 11.12.2026

Status: Entschieden in der Sache, Ausgestaltung vorgeschlagen
Datum: 2026-12-11

## Kontext

Basti hat die gebaute App angesehen und am 11.12.2026 acht Punkte genannt. Was er wörtlich entschieden hat, steht unter „Entschieden“. Wie Claude Code es ausgestaltet hat, steht unter „Vorgeschlagen“ und kann gekippt werden.

## Entschieden

- Ein Tipp auf „SFX Dogs“ oben links führt zur Startseite. Der Punkt „Heute“ in der Navigation heißt „Home“.
- Der Punkt „Snacks“ bekommt einen Namen, der auch Hilfsmittel meint.
- Die untere Leiste darf beim Scrollen nicht springen.
- „Beim Lernen helfen“ ist standardmäßig an.
- Die Pflege sieht Begriffe schon bei wenigen Eingaben und kann sie in die Auswahl für alle übernehmen.
- Der Admin Bereich wird ausgebaut und steht für Admins im Menü „Mehr“.
- Ein Hund kann auch für Partner, Betreuer und andere freigegeben werden, nicht nur für Trainer.
- Jeder Hund bekommt einen gestaltbaren Charakter, der auf der Startseite in einer 3D Umgebung lebt. Siehe ADR 0016.

## Vorgeschlagen

Navigation:

- Der Punkt heißt „Tasche“, die Adresse `/tasche`. `/snacks` leitet weiter. Die Seite selbst bleibt, wie sie ist. Andere Kandidaten waren „Helfer“ und „Ausrüstung“.
- Die Überschrift der Startseite bleibt „Heute mit Bruno“. Nur der Punkt in der Navigation und der Titel im Browser heißen „Home“.
- Das Dokument scrollt nicht mehr. Es scrollt nur der Inhaltsbereich `main`, die Leiste steht darunter im Fluss. So kann keine einfahrende Adressleiste und kein Gummiband die Leiste verschieben. Die App merkt sich die Scrollstelle je Adresse und stellt sie bei „Zurück“ wieder her. Auf echten Handys ist das noch nicht geprüft.

Lernen:

- Beim Einrichten ist der Schalter an und steht sichtbar auf der Seite „Wer läuft mit dir?“, mit einem Satz, was rausgeht. Wer ihn dort ausschaltet, sendet nie etwas. Das erste Paket geht erst beim nächsten Start der App raus.
- Geräte, die schon eingerichtet waren oder über Sicherung oder Konto gestartet sind, haben noch keine Entscheidung. Sie werden auf der Startseite einmal gefragt. Bis zur Antwort wird nichts gesendet.
- Das ersetzt für diese eine Funktion die feste Regel „standardmäßig aus“. Für Feedback, Mini Fragen und den Abgleich gilt sie weiter.
- Rechtsgrundlage im Datenschutztext ist jetzt Art. 6 Abs. 1 lit. f DSGVO mit Widerspruch unter Mehr. Ein vorausgewählter Schalter ist keine Einwilligung. Ob lit. f hier trägt und was § 25 TDDDG dazu sagt, muss eine Juristin oder ein Jurist prüfen. Das steht in `docs/offene-fragen.md`.
- Die Pflege sieht einen Begriff ab dem ersten Gerät, mit der Zahl der Geräte, ohne Bezug zu einem Gerät. Die Schwelle von zehn Geräten entfällt. Der Datenschutztext sagt das und bittet, keine Namen von Menschen einzutragen.
- Ein übernommener Begriff bleibt in der Auswahl für alle, auch wenn ihn kein Gerät mehr nennt.

Admin:

- `/admin` ist eine Übersicht mit Zahlen und führt zu `/admin/feedback`, `/admin/fragen` und `/admin/begriffe`. Neu ist `GET /api/admin/overview`. Es liefert nur Zahlen.
- Admins sehen „Admin“ als erste Zeile unter „Mehr“, mit der Zahl neuer Begriffe und Nachrichten.
- Admin ist, wessen Mailadresse auf dem Server in `ADMIN_EMAILS` steht und wer mit ihr angemeldet ist. Alle anderen sehen unter `/admin` nur einen Hinweis.

Freigabe:

- Die Freigabe aus Phase 3 kennt neben `trainer` die Rolle `companion` für Partner, Betreuer, Familie. Einzelheiten in `docs/phase-3-trainer.md`. Gebaut ist davon nichts.

## Folgen

- Weil Lernen jetzt für die meisten an ist, teilen sich mehr Geräte dieselbe IP, etwa im Mobilfunk. Die Begrenzung für Lernanfragen steigt deshalb von 10 auf 60 je Stunde und IP. Aufgefallen im Lauf gegen das echte Backend.
- `CLAUDE.md` und `design/README.md` nennen die Ausnahme für das Lernen.
- Wer die App vor dem 11.12.2026 hatte, sieht die Frage auf der Startseite.
- Ohne Schwelle kann ein Begriff eines einzelnen Geräts in der Pflege stehen. Das ist gewollt und im Datenschutztext gesagt.
