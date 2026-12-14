#!/usr/bin/env bash
# Prepara i file dell'interfaccia di IronLog in una cartella: usata per GitHub Pages e per l'APK.
# Uso: strumenti/prepara_sito.sh <cartella destinazione> [etichetta versione, es. "v1.2 · abc1234"]
# Copia app/ e le schede JSON (con indice), mette la versione in APP_VERSION e una VERSION nuova nel service worker.
set -euo pipefail
DEST="$1"
SHA="${GITHUB_SHA:-$(git rev-parse HEAD)}"
LABEL="${2:-$(git describe --tags --abbrev=0 --match 'v*' 2>/dev/null || echo 'v0.0') · ${SHA:0:7}}"

mkdir -p "$DEST/schede"
cp -r app/. "$DEST/"
cp schede/*.json "$DEST/schede/" 2>/dev/null || true

python3 - "$DEST/schede" <<'EOF'
import json, pathlib, sys
d = pathlib.Path(sys.argv[1])
out = []
for p in sorted(d.glob('*.json')):
    if p.name == 'index.json':
        continue
    data = json.loads(p.read_text(encoding='utf-8-sig'))
    items = data if isinstance(data, list) else [data]
    names = ', '.join(w.get('name', '?') for w in items if isinstance(w, dict))
    out.append({'file': p.name, 'name': f'{p.stem} ({names})' if names else p.stem})
(d / 'index.json').write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
print('schede:', out)
EOF

# Nuova cache offline a ogni pubblicazione (solo sito): i telefoni scaricano l'aggiornamento da soli
sed -i "s/const VERSION = 'ironlog-[^']*'/const VERSION = 'ironlog-${SHA:0:8}'/" "$DEST/sw.js"
# Numero di versione mostrato in Impostazioni → Novità e versioni
sed -i "s/const APP_VERSION = '[^']*'/const APP_VERSION = '${LABEL}'/" "$DEST/js/app.js"
grep -h "const VERSION\|const APP_VERSION" "$DEST/sw.js" "$DEST/js/app.js"
