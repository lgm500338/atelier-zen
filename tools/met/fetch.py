# Downloads public-domain paintings from The Met Open Access API, resized for the app.
import json, os, sys, time, io, urllib.request
from PIL import Image
TARGET = int(os.environ.get('TARGET', '1000'))
ids = json.load(open('tools/met/cand_ids.json'))
os.makedirs('masterpiece/img', exist_ok=True)
H = {'User-Agent': 'atelier-zen-masterpiece/1.0 (open access images for a painting viewer)'}
def get(url, tries=4):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=H), timeout=40) as r:
                return r.read()
        except Exception as e:
            err = e; time.sleep(2 * (k + 1))
    raise err
meta, fails = [], []
for oid in ids:
    if len(meta) >= TARGET: break
    try:
        o = json.loads(get(f'https://collectionapi.metmuseum.org/public/collection/v1/objects/{oid}'))
        src = o.get('primaryImageSmall') or o.get('primaryImage')
        if not o.get('isPublicDomain') or not src:
            fails.append([oid, 'no image']); continue
        im = Image.open(io.BytesIO(get(src))).convert('RGB')
        w, h = im.size; r = w / h
        if r > 3.0 or r < 0.28:
            fails.append([oid, f'ratio {r:.2f}']); continue
        s = min(1, 960 / max(w, h))
        if s < 1: im = im.resize((round(w * s), round(h * s)), Image.LANCZOS)
        im.save(f'masterpiece/img/{oid}.jpg', quality=78, optimize=True, progressive=True)
        meta.append({k: o.get(k) for k in ['objectID', 'title', 'artistDisplayName', 'artistDisplayBio', 'objectDate', 'medium',
            'dimensions', 'culture', 'period', 'department', 'creditLine', 'objectURL', 'isPublicDomain']} | {'w': im.size[0], 'h': im.size[1]})
    except Exception as e:
        fails.append([oid, str(e)[:120]])
    time.sleep(0.15)
    if len(meta) % 100 == 0 and meta: print(len(meta), 'done', len(fails), 'skipped', flush=True)
json.dump(meta, open('masterpiece/met.json', 'w'), ensure_ascii=False, indent=0)
json.dump(fails, open('masterpiece/skipped.json', 'w'), ensure_ascii=False)
print('total', len(meta), 'skipped', len(fails))
if len(meta) < 50: sys.exit(1)
