"""New version number on every file of Rift Rush, so nobody gets an old copy from their browser. Run before every push."""
import re, os, time, json
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); p = os.path.join(R, 'index.html'); h = open(p).read(); v = str(int(time.time()))
m = re.search(r'<script type="importmap">(.*?)</script>', h, re.S); d = json.loads(m.group(1)); I = {k: x for k, x in d['imports'].items() if not k.startswith('./js/')}
for f in sorted(os.listdir(os.path.join(R, 'js'))):
    if f.endswith('.js'): I['./js/' + f] = f'./js/{f}?v={v}'
h = h.replace(m.group(0), '<script type="importmap">' + json.dumps({'imports': I}, separators=(',', ':')) + '</script>')
h = re.sub(r'((?:style|sim|tiles|hub|chat)\.css\?v=)\d+', r'\g<1>' + v, h); h = re.sub(r'((?:\./)?js/[a-z0-9]+\.js\?v=|xmas\.js\?v=|gamesinfo\.js\?v=|loader\.js\?v=)\d{6,}', r'\g<1>' + v, h); open(p, 'w').write(h); print('version', v)
# games in their own folder that also use files of js/: Crown Chameleon and the sports games
def page(name, own, files, assets):
    q = os.path.join(R, name, 'index.html')
    if not os.path.exists(q): return
    c = open(q, encoding='utf8').read(); m = re.search(r'<script type="importmap">(.*?)</script>', c, re.S); d = json.loads(m.group(1))['imports']; d = {k: x for k, x in d.items() if not k.endswith('.js')}
    d['./hubkit.js'] = f'./hubkit.js?v={v}'
    for f in sorted(os.listdir(os.path.join(R, 'js'))):
        if f.endswith('.js'): d['./js/' + f] = f'./js/{f}?v={v}'
    for f in files: d[f'./{f}.js'] = f'./{f}.js?v={v}'
    c = c.replace(m.group(0), '<script type="importmap">' + json.dumps({'imports': d}, separators=(',', ':')) + '</script>'); c = re.sub(r'(' + own + r'/(?:' + assets + r')\?v=)\d+', r'\g<1>' + v, c); open(q, 'w', encoding='utf8').write(c)
page('chameleon', 'chameleon', ['chameleon/' + f for f in ('figure', 'maps', 'shapes', 'audio', 'net')], r'style\.css|main\.js')
SP = ['sports/' + f[:-3] for f in sorted(os.listdir(os.path.join(R, 'sports'))) if f.endswith('.js')] + ['chameleon/net']
for g in ('soccer', 'volley', 'hoops', 'penalty', 'pong', 'hockey'): page(g, 'sports', SP, r'[a-z]+\.css|[a-z]+\.js')
# the smaller 3D games built on kit/: they share the kit, the avatars and the weapons
MORE = {'skybreak': ['fists/rig', 'fists/fx', 'fists/models', 'fists/sound'], 'fists': ['skybreak/base', 'skybreak/realm', 'skybreak/cine', 'skybreak/w_ink', 'skybreak/w_tree', 'skybreak/w_chess', 'skybreak/w_cube']} # games that borrow files of another game
KIT = ['kit/kit', 'hubkit', 'sports/scenes', 'sports/sound', 'chameleon/net']
for g in sorted(os.listdir(R)):
    q = os.path.join(R, g, 'index.html')
    if os.path.isdir(os.path.join(R, g)) and os.path.exists(q) and 'kit/kit.css' in open(q, encoding='utf8').read():
        page(g, '(?:kit|' + g + ')', KIT + MORE.get(g, []) + [g + '/' + f[:-3] for f in sorted(os.listdir(os.path.join(R, g))) if f.endswith('.js')], r'[a-z]+\.css|[a-z0-9]+\.js')
# the files every game loads (start screen, loader, store, party, owner tools, back button) and the cover pictures
for g in sorted(os.listdir(R)):
    q = os.path.join(R, g, 'index.html')
    if os.path.exists(q):
        c = open(q, encoding='utf8').read(); n = re.sub(r'((?:splash|loader|backbtn)\.js\?v=|(?:party|gamestore|owner)\.js\?g=[a-z]+&(?:amp;)?v=)\d+', r'\g<1>' + v, c)
        if n != c: open(q, 'w', encoding='utf8').write(n)
for f in ('js/hub.js', 'js/hubadmin.js', 'splash.js', 'gamestore.js', 'guard.js', 'owner.js', 'ownerpowers.js'):
    q = os.path.join(R, f); c = open(q, encoding='utf8').read(); open(q, 'w', encoding='utf8').write(re.sub(r'(\.jpg\?v=|store/[a-z]+\.js\?v=|ownerpowers\.js\?v=)\d+', r'\g<1>' + v, c))
