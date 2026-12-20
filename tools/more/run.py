# 1) Remaining Met open-access paintings: download, resize, save into masterpiece/.
# 2) Art Institute of Chicago public-domain paintings: metadata only (images load from their IIIF server).
import json, os, sys, time, io, urllib.request, urllib.parse
from PIL import Image
H = {'User-Agent': 'atelier-zen-masterpiece/1.0 (public-domain painting viewer)', 'AIC-User-Agent': 'atelier-zen-masterpiece/1.0'}
def get(url, data=None, tries=4):
    for k in range(tries):
        try:
            req = urllib.request.Request(url, data=data, headers=dict(H, **({'Content-Type': 'application/json'} if data else {})))
            with urllib.request.urlopen(req, timeout=40) as r:
                return r.read()
        except Exception as e:
            err = e; time.sleep(3 * (k + 1))
    raise err
part = os.environ.get('PART', 'aic')
if part in ('all', 'aic'):
    fields = 'id,title,artist_title,artist_display,date_display,medium_display,dimensions,place_of_origin,style_title,image_id,thumbnail,is_public_domain,artwork_type_title,department_title'
    q = {"query": {"bool": {"must": [{"term": {"is_public_domain": True}}, {"term": {"artwork_type_id": 1}}, {"exists": {"field": "image_id"}}]}},
         "fields": fields.split(','), "limit": 100}
    prev = json.load(open('tools/more/aic.json')) if os.path.exists('tools/more/aic.json') else {'data': []}
    out, iiif = list(prev['data']), prev.get('iiif_url')
    have = {d['id'] for d in out}
    for sort in (None, [{'id': 'asc'}], [{'id': 'desc'}]):
      if sort: q['sort'] = sort
      page = 1
      while True:
            q['page'] = page
            try:
                r = json.loads(get('https://api.artic.edu/api/v1/artworks/search', json.dumps(q).encode()))
            except Exception as e:
                print('aic stop', sort, page, e); break
            iiif = iiif or r.get('config', {}).get('iiif_url')
            data = r.get('data', [])
            new = [d for d in data if d.get('image_id') and d.get('is_public_domain') and d['id'] not in have]
            have |= {d['id'] for d in new}; out += new
            tot = r.get('pagination', {}).get('total', 0)
            print('aic page', page, len(out), 'of', tot, flush=True)
            if not data or page * 100 >= min(tot, 1000): break
            page += 1; time.sleep(1.2)
    json.dump({'iiif_url': iiif, 'data': out}, open('tools/more/aic.json', 'w'), ensure_ascii=False)
if part in ('all', 'met'):
    ids = json.load(open('tools/more/met_ids.json'))
    meta, fails = [], []
    for n, oid in enumerate(ids):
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
            im.save(f'masterpiece/{oid}.jpg', quality=78, optimize=True, progressive=True)
            meta.append({k: o.get(k) for k in ['objectID', 'title', 'artistDisplayName', 'artistDisplayBio', 'objectDate', 'medium',
                'dimensions', 'culture', 'period', 'department', 'objectURL', 'isPublicDomain']} | {'w': im.size[0], 'h': im.size[1]})
        except Exception as e:
            fails.append([oid, str(e)[:120]])
        time.sleep(0.12)
        if n % 200 == 0: print('met', n, len(meta), len(fails), flush=True)
    json.dump(meta, open('tools/more/met2.json', 'w'), ensure_ascii=False, indent=0)
    json.dump(fails, open('tools/more/met2_skipped.json', 'w'), ensure_ascii=False)
    print('met total', len(meta), 'skipped', len(fails))
