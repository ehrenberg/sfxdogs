# 0004 Kein Staging, einfaches rsync Deploy

Status: Entschieden
Datum: 2026-12-09

## Kontext

Shared Hosting, eine Person, anfangs wenige Nutzer. Atomares Deploy mit Release Ordnern und Symlinks wäre mehr Aufwand.

## Entscheidung

Es gibt vorerst kein Staging. `develop` deployt nicht. Nur ein Release aus `main` deployt. Der Deploy lädt per rsync direkt in den App Ordner, danach laufen Migrationen, `cache:clear` und ein Health Check. Rollback heißt: alten Tag über denselben Workflow neu deployen.

## Folgen

Für wenige Sekunden kann ein gemischter Stand entstehen. Migrationen müssen abwärtskompatibel sein.

## Nachtrag vom 10.12.2026

Auf dem Webhosting von netcup gibt es kein rsync. Der erste Lauf scheiterte daran. Der Deploy lädt das Paket deshalb als tar über SSH hoch und tauscht den Ordner `backend` aus. `.env.local` und `var/` bleiben erhalten. Alles andere an der Entscheidung gilt weiter.
