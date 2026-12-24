"""Every game must have owner powers, and every power must really be used by the game. push.sh runs this before each push, so no future game goes out without them."""
import os, re, sys, glob
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
rd = lambda f: open(os.path.join(R, f), encoding='utf8').read()
ids = [i for i in re.findall(r"\{ id: '([a-z]+)', name:", rd('gamesinfo.js')) if i not in ('rift', 'chess')]  # these two have their own owner tools
P = {m[0]: re.findall(r"\['([a-z0-9]+)', '", m[1]) for m in re.findall(r"^  ([a-z]+): \[(.*)\],$", rd('ownerpowers.js'), re.M)}
SHARED = {'soccer': 'sports', 'volley': 'sports', 'hoops': 'sports', 'penalty': 'sports/penalty.js', 'pong': 'sports/pong.js'}
bad = []
for g in ids:
    if not P.get(g): bad.append(f'{g}: no powers in ownerpowers.js'); continue
    if 'owner.js?g=' + g not in rd(g + '/index.html'): bad.append(f'{g}: its page does not load owner.js')
    s = SHARED.get(g, g); fs = [os.path.join(R, s)] if s.endswith('.js') else glob.glob(os.path.join(R, s, '*.js')); src = ''.join(open(f, encoding='utf8').read() for f in fs) + rd(g + '/index.html') + (rd('owner.js') if g == 'dash' else '')
    for k in P[g]:
        if not re.search(r"['\"`]" + k + r"['\"`]", src): bad.append(f'{g}: the power "{k}" does nothing yet')
print('owner powers:', len(ids), 'games checked') if not bad else sys.exit('OWNER POWERS MISSING\n' + '\n'.join(bad))
