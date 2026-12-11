# 0016 Hund Charakter in einer 3D Szene

Status: Vorgeschlagen
Datum: 2026-12-11

## Kontext

Basti am 11.12.2026: Jeder soll seinen Hund als Charakter gestalten können. Der Charakter lebt auf der Startseite in einer 3D Umgebung und tut lustige Dinge. Das soll besonders ausgebaut werden. Nach dem ersten Stand am selben Tag: Die Szene soll nicht von selbst erscheinen, sondern einschaltbar sein, und das Modell soll detaillierter aussehen. Die festen Regeln bleiben: nichts aus dem Netz, WCAG 2.2 AA, weniger Bewegung beachten, Tests und Abdeckung.

## Entscheidung

Sichtbarkeit:

- Die Szene auf der Startseite ist aus, bis man sie einschaltet. Der Schalter „Auf der Startseite zeigen“ steht im Gestalter, die Wahl bleibt als Einstellung `device.sceneEnabled` auf dem Gerät. Der Gestalter selbst ist unter Mehr, „Hund Charakter“, und in der Hundeliste erreichbar und zeigt die Vorschau immer.

Technik:

- Die Szene nutzt three.js als Abhängigkeit aus npm, MIT Lizenz. Sie wird mit der App gebaut und ausgeliefert, nichts kommt von einem CDN. three.js liegt in eigenen Paketen von zusammen rund 135 kB (gzip) und wird erst geladen, wenn eine Szene auf dem Schirm ist.
- Es gibt keine Modelldateien. Hund und Welt entstehen im Code aus einfachen Körpern. So ist jedes Merkmal frei kombinierbar, und es gibt keine fremden Assets mit eigener Lizenz.
- Der Hund hat Brust, Rumpf und Hüfte, Hals, Beine mit Knie und Pfoten mit Zehen, Augen mit Glanzpunkt, Brauen, Innenohr, Unterkiefer mit Zunge und eine gegliederte Rute, die nachschwingt. Die Wiese hat Baum, Büsche, Zaun, Steine, Gras, Blumen, Pilze, Napf und Ball. Eine Lichtquelle wirft weiche Schatten.
- Farben kommen aus `design/tokens.css` (`--fur-…`, `--scene-…`, `--sky-…`) und werden zur Laufzeit gelesen.

Aufbau unter `frontend/src/features/charakter/`:

- `domain/` ist rein und voll getestet: Aussehen (`look.ts`), Verhalten und Wege (`behaviour.ts`), Posen (`pose.ts`), Regie (`director.ts`), Farben (`palette.ts`), Zufall mit Samen (`random.ts`).
- `scene/` baut aus Aussehen und Pose die three.js Objekte: `dogModel.ts`, `world.ts`, `stage.ts`. Nur `webgl.ts` fasst den echten Renderer an. Tests geben der Bühne einen Ersatz.
- `components/DogScene.vue` zeigt die Szene. `pages/AussehenPage.vue` ist der Gestalter unter `/mehr/aussehen/:id?`, ohne Kennung für den aktiven Hund.

Daten:

- Neue Entität DogLook in der Tabelle `dogLooks`, ein Datensatz je Hund, mit den Sync Feldern. Dexie Version 6 legt nur die Tabelle an. Sie geht mit Export, Import und Abgleich mit, verschlüsselt wie alles andere. Der Hund selbst bleibt unverändert, so wie beim Foto.
- Merkmale: Größe, Fellfarbe, zweite Farbe, Zeichnung, Ohren, Rute, Schnauze, Fell, Halsband, Dazu (Halstuch, Geschirr, Schleife).
- Ohne gespeichertes Aussehen bekommt ein Hund ein festes Aussehen aus seiner Kennung. Jeder Hund hat also sofort einen Charakter. „Würfeln“ schlägt ein neues vor.
- Legen zwei Geräte ein Aussehen an, gilt das mit dem neuesten `updatedAt`. Das ältere wird beim nächsten Speichern weich gelöscht.

Verhalten:

- Der Hund schlendert, schnüffelt, sitzt, döst, jagt die Rute, apportiert, buddelt, wälzt sich, macht eine Spielverbeugung, hat die wilden fünf Minuten, staunt über einen Schmetterling, schüttelt sich, trinkt und singt.
- Der Himmel folgt der Uhrzeit des Geräts: Morgen, Tag, Abend, Nacht mit Sternen. Nachts ist der Hund ruhig. Gab es heute einen guten Moment, begrüßt er mit einem Freudensprung.
- Drei Knöpfe: Streicheln, Ball werfen, Leckerli. Ein Tipp auf die Szene streichelt.

Barrierefreiheit:

- Das Canvas ist dekorativ. Darunter steht als Text, was der Hund gerade tut. Nach einer Aktion wird der Satz einmal angesagt, sonst nicht.
- „Pause“ hält die Szene an (WCAG 2.2.2). Die Wahl bleibt als Einstellung `device.scenePaused` auf dem Gerät.
- Mit „weniger Bewegung“ läuft keine Animation. Die Szene zeigt ein Standbild, die Knöpfe wechseln das Bild.
- Ohne WebGL steht dort ein Satz mit dem Aussehen des Hundes. Der Weg zum Gestalter bleibt.
- Im Gestalter läuft die Vorschau beim Scrollen mit. Knöpfe bekommen Abstand, damit der Fokus nie darunter liegt.

Schonend:

- Höchstens 30 Bilder je Sekunde. Die Schleife ruht, wenn der Tab im Hintergrund ist. Pixeldichte höchstens 2. Eine einzige Schattenkarte mit 1024 Punkten.

## Folgen

- Das Paket wird größer. three.js kommt in den Offline Speicher.
- Ist die Szene eingeschaltet, beginnt die Startseite mit ihr. Der Spazierweg rutscht dann auf kleinen Handys unter den ersten Schirm.
- Auf Geräten ohne WebGL gibt es nur den Text.
- Ein Foto des Hundes und der Charakter stehen nebeneinander. Das Foto bleibt im Umschalter und in der Liste.
- Der Firefox der Tests hat im Container kein WebGL. Dort laufen der Ersatztext und der Gestalter, die bewegte Szene prüfen Chromium, WebKit und beide Handy Profile.

## Nicht entschieden

- Ob der Charakter auch im Umschalter und auf der Wochenkarte erscheint.
- Ob es mehr Welten gibt, etwa Strand oder Schnee, und mehr Zubehör.
- Ob Töne dazukommen. Bisher ist die Szene stumm.
- Ob der Stil so trifft oder später gezeichnete Modelle aus einem 3D Programm dazukommen. Das wäre ein eigener Schritt mit Modelldateien.
