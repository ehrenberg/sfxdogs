# 0004 Kein Staging, einfaches rsync Deploy

Status: Entschieden
Datum: 2026-12-09

## Kontext

Shared Hosting, eine Person, anfangs wenige Nutzer. Atomares Deploy mit Release Ordnern und Symlinks wäre mehr Aufwand.

## Entscheidung

Es gibt vorerst kein Staging. `develop` deployt nicht. Nur ein Release aus `main` deployt. Der Deploy lädt per rsync direkt in den App Ordner, danach laufen Migrationen, `cache:clear` und ein Health Check. Rollback heißt: alten Tag über denselben Workflow neu deployen.

## Folgen

Für wenige Sekunden kann ein gemischter Stand entstehen. Migrationen müssen abwärtskompatibel sein.
