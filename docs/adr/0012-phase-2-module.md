# 0012 Module der Phase 2

Status: Entschieden
Datum: 2026-12-10

## Kontext

Basti war nicht erreichbar und hat gesagt: offene Fragen selbst beantworten und weiter entwickeln. Für Gesundheit, Snacks und Hilfsmittel, „Unsere Woche“ und „Lernen aus Eingaben“ gab es Entwürfe im Canvas, aber keine festgelegten Regeln.

## Entscheidung

Gesundheit:

- Eine Entität `HealthEntry` mit der Art `vet`, `medication`, `weight`, `heat` oder `pain`. Läufigkeit wird Rüden nicht angeboten.
- Die nächste Läufigkeit wird erst ab zwei Einträgen geschätzt, aus dem mittleren Abstand.
- Gesundheit bleibt auf dem Gerät. In den Abgleich geht sie nur nach ausdrücklicher Einwilligung auf der Seite, je Gerät, in der lokalen Einstellung `device.healthSync`. Vor dem Einschalten zeigt ein Dialog, was gesendet wird.
- Nach dem Ausschalten bleiben schon gesendete Einträge verschlüsselt im Konto. Einzeln löschen kann die App sie auf dem Server noch nicht.
- Die Sicherung als Datei enthält Gesundheit unverschlüsselt. Die Seite sagt das.

Snacks und Hilfsmittel:

- Snacks sind keine eigene Entität. Die Rangliste zählt das Feld `snack` der guten Momente der letzten 28 Tage, ohne Rücksicht auf Groß und Klein.
- Hilfsmittel sind die Entität `Aid` je Hund mit der Bewertung „Hilft“, „Geht so“ oder „Passt gerade nicht“.
- Die Überschrift der Seite bleibt „Snacks“, weil jede Seite der Navigation so heißt wie ihr Eintrag.

Unsere Woche:

- Die Karte wird auf dem Gerät auf ein Canvas gezeichnet und als PNG gespeichert oder über Web Share geteilt. Der Knopf „Teilen“ erscheint nur, wenn das Gerät Dateien teilen kann.
- Die Woche läuft von Montag bis Sonntag. Vier Schalter bestimmen, was drauf ist.

Lernen aus Eingaben:

- Aus, bis es eingeschaltet wird. Die Seite zeigt vorher genau die Zeilen des Pakets.
- Im Paket: eigene Tags der Gruppe Umgebung, Namen von Themen, Methoden und Hilfsmitteln, drei Zähler, App Version, eine zufällige Kennung. Tags der Gruppen Ich und Hund sind nie dabei.
- Die Kennung ist neu erzeugt und hat nichts mit Konto oder Gerätekennung zu tun. Der Server speichert sie nur als HMAC.
- Ein neues Paket ersetzt das alte desselben Geräts. Ein Begriff wird in der Pflege erst ab zehn Geräten sichtbar und dort freigegeben.
- Ausschalten löscht alles zu dieser Kennung auf dem Server. Ohne Netz holt die App das nach. Danach gibt es eine neue Kennung.

ADR 0013 bringt abwählbare Begriffe und Vorschläge in der App. ADR 0014 ersetzt die Einwilligung bei Gesundheit: Sie geht mit dem Konto mit wie alle Einträge.

## Folgen

Freigegebene Begriffe werden in der App noch nirgends als Vorschlag angezeigt. Dafür fehlt ein öffentlicher Endpunkt und die Stelle in der Oberfläche. Themen und Methoden sind freie Texte, sie können also etwas Persönliches enthalten. Die Schwelle von zehn Geräten und die Freigabe von Hand fangen das ab, die Vorschau zeigt es vorher. Basti sollte prüfen, ob ihm das reicht.
