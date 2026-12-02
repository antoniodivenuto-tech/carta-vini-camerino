#!/usr/bin/env python3
"""Genera il sito statico della carta vini Camerino dalla pagina dell'app (index.html dell'artifact).

Uso: python3 tools/build_site.py <pagina_app.html> <cartella_sito>
Legge la carta pubblicata (<script id="pub">), le grafiche (<script id="assets">) e gli stili
della vista clienti, e scrive index.html + font + immagini come file separati.
Niente costi, fornitori o note per la sala: solo quello che vedono i clienti.
"""
import sys, os, re, json, base64, hashlib, html

app, out = sys.argv[1], sys.argv[2]
src = open(app, encoding='utf-8').read()
if 'id="pub"' not in src[:2000000] or not src.lstrip().startswith('<'):
    # risultato salvato di un tool (JSON): cerca la stringa con la pagina
    def find(o):
        if isinstance(o, str):
            if 'id="pub"' in o: return o
            if o.lstrip()[:1] in '[{':
                try: return find(json.loads(o))
                except Exception: return None
        elif isinstance(o, dict): o = list(o.values())
        if isinstance(o, list):
            for x in o:
                r = find(x)
                if r: return r
    try: src = find(json.loads(src)) or src
    except Exception: pass
    i = src.find('<!DOCTYPE'); src = src[i:] if i > 0 else src
part = lambda i: re.search(r'<(?:script|style) id="%s"[^>]*>(.*?)</(?:script|style)>' % i, src, re.S).group(1)
pub = json.loads(part('pub')) or {}
assets = json.loads(part('assets'))
css = re.sub(r'/\*.*?\*/', '', part('css'), flags=re.S)
os.makedirs(os.path.join(out, 'img'), exist_ok=True)
os.makedirs(os.path.join(out, 'fonts'), exist_ok=True)
EXT = {'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'font/woff2': 'woff2'}

def dataurl_to_file(u, folder):
    m = re.match(r'data:([^;]+);base64,(.*)', u, re.S)
    if not m: return u
    b = base64.b64decode(m.group(2)); h = hashlib.sha1(b).hexdigest()[:12]
    name = f'{folder}/{h}.{EXT.get(m.group(1), "bin")}'
    p = os.path.join(out, name)
    if not os.path.exists(p): open(p, 'wb').write(b)
    return name

# ---- stili: solo font, variabili e vista clienti ----
def blocks(s):
    out_, i, depth, start = [], 0, 0, 0
    while i < len(s):
        ch = s[i]
        if ch == '{': depth += 1
        elif ch == '}':
            depth -= 1
            if depth == 0: out_.append(s[start:i + 1].strip()); start = i + 1
        i += 1
    return out_
keep = []
for b in blocks(css):
    head = b.split('{', 1)[0]
    if head.startswith('@font-face'):
        b = re.sub(r'url\((data:[^)]+)\)', lambda m: 'url(' + dataurl_to_file(m.group(1), 'fonts') + ')', b)
        keep.append(b)
    elif head.startswith(':root') or re.search(r'pv-|#pubv|\.cvd|\.cvm', head) or (head.startswith('@media') and re.search(r'\.cvm|\.pv-', b)):
        if head.startswith('@media'):  # dentro le media query tiene solo le regole della vista clienti
            inner = b[b.index('{') + 1:-1]
            rules = [r for r in blocks(inner) if re.search(r'pv-|\.cvd|\.cvm', r.split('{', 1)[0])]
            if not rules: continue
            b = head + '{' + '\n'.join(rules) + '}'
        keep.append(b)
base = """*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;text-size-adjust:100%}body{margin:0;background:#fff}
button{font:inherit;color:inherit}:root{--wine:#7b1e2b;--wine-d:#5a1520}"""
style = base + '\n' + '\n'.join(keep)

# ---- grafiche e foto come file ----
A = {k: dataurl_to_file(v, 'img') for k, v in assets.items() if k in ('wmd', 'title', 'back', 'logo')}
items = []
for c in pub.get('items', []):
    c = dict(c)
    if c.get('img', '').startswith('data:'): c['img'] = dataurl_to_file(c['img'], 'img')
    elif not c.get('img', '').startswith(('img/', 'https://')): c['img'] = ''
    if c.get('s'): c['s'] = {k: v for k, v in c['s'].items() if k != 'sala'}   # nota per il personale: fuori
    items.append(c)
data = {'at': pub.get('at'), 'items': items, 'assets': A}
js = open(os.path.join(os.path.dirname(__file__), 'site.js'), encoding='utf-8').read()
quando = ''
if pub.get('at'):
    import datetime
    quando = datetime.datetime.fromtimestamp(pub['at'] / 1000, __import__('zoneinfo').ZoneInfo('Europe/Rome')).strftime('%d/%m/%Y')
desc = f"Carta dei vini di Camerino – Ristorante · Cinema · Opera, Barletta. {len(items)} etichette, schede di degustazione per ogni vino."
page = f"""<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Carta vini – Camerino</title>
<meta name="description" content="{html.escape(desc)}">
<meta property="og:title" content="Carta vini – Camerino">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:image" content="{A.get('title', '')}">
<meta name="theme-color" content="#7f1d34">
<link rel="icon" href="{A.get('logo', '')}">
<style>
{style}
</style>
</head>
<body>
<div id="pubv"></div>
<noscript><p style="padding:24px;font-family:sans-serif">Per vedere la carta dei vini attiva JavaScript nel browser.</p></noscript>
<script id="carta" type="application/json">{json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')}</script>
<script>
{js}
</script>
</body>
</html>
"""
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(page)
open(os.path.join(out, '.nojekyll'), 'w').write('')
# pulizia: file non più usati
used = set(re.findall(r'(?:img|fonts)/[0-9a-f]{12}\.\w+', page))
for folder in ('img', 'fonts'):
    for f in os.listdir(os.path.join(out, folder)):
        if f'{folder}/{f}' not in used: os.remove(os.path.join(out, folder, f))
print(f'ok: {len(items)} vini, carta del {quando}, {len(used)} file')
