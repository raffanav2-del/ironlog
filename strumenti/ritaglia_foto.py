"""Ritaglia le illustrazioni degli esercizi dagli screenshot della palestra e crea il pacchetto foto per IronLog.
Uso: python crop_photos.py <cartella Foto scheda> <schede-palestra.json> <out.json> <cartella anteprime>
"""
import base64, io, json, re, sys, unicodedata
from pathlib import Path
from PIL import Image, ImageChops, ImageOps

root, schede_path, out_path, prev_dir = map(Path, sys.argv[1:5])
prev_dir.mkdir(parents=True, exist_ok=True)

def norm(s):
    s = unicodedata.normalize('NFD', str(s).lower())
    s = ''.join(c for c in s if not unicodedata.combining(c))
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()

REGIONS = {  # (larghezza screenshot) -> riquadro dell'illustrazione dentro la card
    1220: (62, 680, 1158, 1610),
    1080: (55, 625, 1010, 1445),
}

def ui_blue(p):  # blu dei pulsanti/icone dell'app della palestra
    r, g, b = p
    return r < 40 and 115 < g < 160 and b > 190

def crop(path):
    im = Image.open(path).convert('RGB')
    box = REGIONS[im.width]
    im = im.crop(box)
    px = im.load()
    W, H = im.size
    # in alto a sinistra: icona "i" (titolo su due righe la sposta in basso) -> parti sotto
    top = 0
    for y in range(min(130, H)):
        if sum(ui_blue(px[x, y]) for x in range(0, 110, 2)) > 3:
            top = y + 8
    # in basso: riga dei pulsanti blu (serie x ripetizioni) -> taglia sopra
    bottom = H
    for y in range(int(H * 0.55), H):
        if sum(ui_blue(px[x, y]) for x in range(30, 150, 2)) > 48:
            bottom = y - 10
            break
    im = im.crop((0, top, W, bottom))
    # bordo: tutto ciò che non è quasi bianco (soglia 238) è illustrazione/ombra
    gray = ImageOps.grayscale(im)
    mask = gray.point(lambda v: 255 if v < 238 else 0)
    # ignora righe/linee sottili isolate sui bordi (bordo della card o della figura)
    def span(profile):
        runs, start = [], None
        for i, v in enumerate(profile + [0]):
            if v and start is None: start = i
            if not v and start is not None: runs.append((start, i)); start = None
        runs = [r for r in runs if r[1] - r[0] >= 8] or runs
        return (runs[0][0], runs[-1][1]) if runs else None
    mw, mh = mask.size
    mp = mask.load()
    cols = [sum(1 for y in range(0, mh, 3) if mp[x, y]) for x in range(mw)]
    rows = [sum(1 for x in range(0, mw, 3) if mp[x, y]) for y in range(mh)]
    sx, sy = span(cols), span(rows)
    bb = (sx[0], sy[0], sx[1], sy[1]) if sx and sy else None
    if bb:
        pad = 24
        bb = (max(0, bb[0] - pad), max(0, bb[1] - pad), min(im.width, bb[2] + pad), min(im.height, bb[3] + pad))
        im = im.crop(bb)
    im.thumbnail((720, 720), Image.LANCZOS)
    return im

schede = json.loads(schede_path.read_text(encoding='utf-8'))
photos, seen = {}, []
for w in schede:  # la prima scheda (Seconda) ha la precedenza per gli esercizi in comune
    folder = root / w['name']
    for di, day in enumerate(w['days']):
        files = sorted((folder / f'{di + 1} Giorno').glob('*.jpg'))
        assert len(files) == len(day['exercises']), (w['name'], di, len(files))
        for f, ex in zip(files, day['exercises']):
            key = norm(ex['name'])
            if key in photos:
                continue
            im = crop(f)
            buf = io.BytesIO()
            im.save(buf, 'JPEG', quality=82, optimize=True)
            photos[key] = {'name': ex['name'], 'src': 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode()}
            im.save(prev_dir / f'{len(seen):02d}_{key.replace(" ", "_")}.jpg', quality=82)
            seen.append((key, im.size, len(buf.getvalue())))

pack = {'app': 'IronLog', 'type': 'ironlog.photos', 'version': 1, 'photos': photos}
out_path.write_text(json.dumps(pack, ensure_ascii=False), encoding='utf-8')
for k, size, n in seen:
    print(f'{k:55s} {size[0]}x{size[1]} {n // 1024} KB')
print(len(photos), 'foto,', out_path.stat().st_size // 1024, 'KB totali')
