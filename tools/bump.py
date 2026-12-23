"""New version number on every file of Rift Rush, so nobody gets an old copy from their browser. Run before every push."""
import re, os, time, json
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); p = os.path.join(R, 'index.html'); h = open(p).read(); v = str(int(time.time()))
m = re.search(r'<script type="importmap">(.*?)</script>', h, re.S); d = json.loads(m.group(1)); I = {k: x for k, x in d['imports'].items() if not k.startswith('./js/')}
for f in sorted(os.listdir(os.path.join(R, 'js'))):
    if f.endswith('.js'): I['./js/' + f] = f'./js/{f}?v={v}'
h = h.replace(m.group(0), '<script type="importmap">' + json.dumps({'imports': I}, separators=(',', ':')) + '</script>')
h = re.sub(r'((?:style|sim|tiles)\.css\?v=)\d+', r'\g<1>' + v, h); h = re.sub(r'((?:\./)?js/[a-z0-9]+\.js\?v=|xmas\.js\?v=)\d{6,}', r'\g<1>' + v, h); open(p, 'w').write(h); print('version', v)
# Crown Chameleon lives in its own folder and also uses files of js/
q = os.path.join(R, 'chameleon', 'index.html')
if os.path.exists(q):
    c = open(q, encoding='utf8').read(); m = re.search(r'<script type="importmap">(.*?)</script>', c, re.S); d = json.loads(m.group(1))['imports']; d = {k: x for k, x in d.items() if not k.endswith('.js')}
    d['./hubkit.js'] = f'./hubkit.js?v={v}'
    for f in sorted(os.listdir(os.path.join(R, 'js'))):
        if f.endswith('.js'): d['./js/' + f] = f'./js/{f}?v={v}'
    for f in ('figure', 'maps', 'shapes', 'audio', 'net'): d[f'./chameleon/{f}.js'] = f'./chameleon/{f}.js?v={v}'
    c = c.replace(m.group(0), '<script type="importmap">' + json.dumps({'imports': d}, separators=(',', ':')) + '</script>'); c = re.sub(r'(chameleon/(?:style\.css|main\.js)\?v=)\d+', r'\g<1>' + v, c); open(q, 'w', encoding='utf8').write(c)
