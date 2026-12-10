# 0010 Aufbau der App im Frontend

Status: Vorgeschlagen
Datum: 2026-12-10

## Kontext

Mit E6 bis E8 entstanden alle Seiten der lokalen App. Dabei fielen Entscheidungen zum Aufbau, zum Onboarding, zum Teilen von Links und zu den Mustern. Basti war nicht erreichbar, deshalb ist dies ein Vorschlag.

## Entscheidung

- Die Datenschicht wird beim Start einmal geöffnet und über `dataLayer()` aus `src/app/dataLayer.ts` an die Stores gegeben. Seiten sprechen nur mit Stores. Tests setzen mit `setDataLayer` eine eigene Schicht.
- Ein Pinia Store pro Feature. Listen kommen über `useLive` aus Dexie liveQuery. Der Fortschritt lädt einmal je Hund und rechnet alles aus reinen Funktionen.
- Ohne Hund führt jede Adresse zu `/willkommen`. Ausgenommen sind Seiten mit `public` im Router, etwa Datenschutz. Der Wächter fragt das Repository direkt, nicht den Store.
- Das Onboarding hat zwei Schritte: Willkommen und erster Hund. Der Schritt „Konto“ aus dem Entwurf fehlt, bis Login und Sync entschieden sind.
- Beim Hund wird das Geburtsjahr erfasst, nicht der Monat.
- Der aktive Hund und der Zeitpunkt der letzten Sicherung sind Einstellungen mit dem Präfix `device.`.
- Rückgängig läuft über einen einzigen Hinweis am unteren Rand. Er bleibt sechs Sekunden.
- Web Share Target nutzt `GET` auf `/teilen`. Die App liest Titel, Text und Link aus der Adresse. Der Service Worker ist nicht beteiligt. Für iOS gibt es „Link einfügen“ auf der Seite Themen.
- Geteilte Links werden nie aus dem Netz nachgeladen. Die Quelle wird nur aus dem Namen des Hosts geraten.
- Eine vierte Aufgabe wird angelegt, aber pausiert. Die App erklärt das, statt einen Fehler zu zeigen.
- Themen und Methoden liegen unter `/themen` und sind über Mehr erreichbar. Die fünf Ziele der Navigation bleiben.
- Muster erscheinen ab zehn Tagen mit Tags. Ein Tag gilt als Muster, wenn es mindestens drei Gassis mit und drei ohne gibt und der Anteil der Gassis mit Ausraster um mindestens 25 Prozentpunkte abweicht. Dieselbe Regel gilt für morgens gegen abends. Genannt wird immer das Verhältnis, nie ein Urteil.
- Der Vergleich „So viel hat sich getan“ stellt die erste Woche mit gezählten Begegnungen neben die letzte. Dazwischen liegen mindestens zwei Wochen.
- „Weißt du noch“ zeigt die älteste Notiz, die mindestens drei Wochen alt ist.
- Abschnitte tragen kein `aria-labelledby`. Die Überschriften gliedern die Seite. Benannte Regionen ließen Firefox unter axe abstürzen.

## Folgen

Die App ist ohne Konto vollständig nutzbar. Die Schwellen der Muster sind Schätzwerte und sollten mit echten Daten geprüft werden. Der Fortschritt aktualisiert sich nicht live, sondern beim Öffnen der Seite und beim Wechsel des Hundes. Android reicht geteilte Links nur an die installierte App.
