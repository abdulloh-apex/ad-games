# Storm Fists, Grand Final 2: the sea serpent. SDFSO=<sdf.so> python serpent.py   (sdf.so: gcc -O3 -march=native -fopenmp -shared -fPIC ../models/sdf.c -lm)
# x right, y up, z back: the head looks to -z. colour: r = 0 skin, .5 rays and teeth, 1 fins, g = how much it glows, b = shadow. uv.x along the body, uv.y around it (fins: from the root to the edge)
import sys, os; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '..', 'models'), H]
from sculpt import *; from dragon_parts import tube, spline; from pack import pack
LEN, NB = 44.0, 44; OUTD = os.path.join(H, '..', '..', 'fists', 'models'); r_ = np.random.default_rng(4); reset()
def head():
    s = S(); s.k = .3
    s.ell((0, .3, .5), (.92, .72, 1.5)).cone((0, .08, 1.0), (0, 0, 3.3), .98, 1.05, k=.6)
    s.cone((0, .36, -.5), (0, .1, -3.9), .6, .26, k=.45); s.ell((0, .3, -2.0), (.34, .3, 1.7), (.08, 0, 0), k=.3)
    s.line([(.72, -.1, -.1, .32), (.6, -.12, -1.4, .26), (.43, -.07, -2.6, .21), (.27, -.03, -3.6, .19), (.1, -.05, -4.1, .17)], k=.2)
    s.cone((0, .16, -3.95), (0, -.42, -4.45), .2, .03, k=.16, m=0)                       # a hook at the end of the nose
    s.line([(.15, .36, -3.5, .04), (.27, .4, -3.2, .07), (.33, .36, -2.9, .04)], k=.1, op=1)   # nostrils
    s.line([(.26, .56, -2.3, .07), (.52, .84, -1.4, .16), (.84, 1.06, -.5, .22), (1.08, 1.3, .5, .18), (1.3, 1.62, 1.7, .11), (1.4, 1.95, 2.9, .02)], k=.13)  # brow and horn
    s.line([(.92, .5, .2, .2), (1.3, .78, 1.1, .14), (1.62, .95, 2.3, .02)], k=.15)
    s.line([(.95, .02, -.5, .2), (1.2, -.02, .3, .22), (1.5, -.12, 1.2, .13), (1.75, -.2, 2.1, .02)], k=.16)
    s.ell((.86, -.22, .4), (.44, .62, .95), k=.35)
    s.ell((.82, .54, -1.05), (.32, .2, .52), (0, .32, .26), k=.1, op=1)                  # eye
    s.line([(.5, .4, -1.75, .07), (.84, .28, -1.35, .1), (1.06, .34, -.8, .1), (1.12, .52, -.4, .07)], k=.09)
    for i in range(8): t = i/7; s.ell((0, 1.06-.5*t, -.3-2.7*t), (.1+.05*(1-t), .22-.05*t, .24), (.7, 0, 0), k=.08, m=0)
    for i in range(3): s.line([(.86, .5-.02*i, 1.75+.42*i, .05), (1.12, .05, 1.95+.42*i, .1), (.95, -.5, 1.8+.42*i, .05)], k=.1, op=1)  # gills
    s.box((0, -.82, -2.3), (1.2, .56, 2.5), rd=.1, k=.08, op=1); s.ell((0, -.3, -2.1), (.36, .2, 1.7), k=.12, op=1); s.box((0, -.9, -.1), (.62, .42, .95), (.25, 0, 0), rd=.2, k=.2, op=1); return s
def jaw():
    s = S(); s.k = .22
    s.line([(.86, -.42, .45, .3), (.74, -.62, -.6, .27), (.52, -.62, -1.9, .2), (.32, -.54, -3.1, .17)]).ell((0, -.56, -3.6), (.28, .2, .36), k=.3)
    s.ell((0, -.78, -1.5), (.56, .16, 2.0), k=.3); s.ell((0, -.44, -1.9), (.3, .2, 1.7), k=.15, op=1); s.box((0, -.12, -1.9), (1.2, .26, 2.8), rd=.05, k=.08, op=1)
    for i, (z, l) in enumerate(((-3.2, .55), (-2.5, .7), (-1.75, .8), (-.95, .85))): s.cone((.18+.13*i, -.82, z), (.24+.2*i, -.9-l*.6, z+l*1.1), .13, .015, k=.12)
    s.cone((0, -.72, -3.5), (0, -1.3, -3.0), .13, .015, k=.12, m=0); return s
def soft(name, s, a, b, tris):
    V, F = s.mesh(a, b, .045); V = smooth(V, F, 2); o = low(name, V, F, tris); d = data(o); p, n = d['p'], d['n']; k = 1/(1+np.exp(-(p[:, 2]+.0)*0)) # noqa
    ao = np.clip(.55+.45*n[:, 1]*.6+.25, .35, 1); d['c'] = np.stack([np.zeros(len(p)), np.clip((p[:, 2]+3.6)/4.5, 0, 1), ao], 1); d['uv'] = np.stack([p[:, 2], np.arctan2(p[:, 0], p[:, 1])/np.pi], 1); print(name, len(p), len(d['i'])); return d
def tooth(p, d, l, r, back):
    p, d = np.array(p, float), np.array(d, float); d /= np.linalg.norm(d); b = np.array([0, 0, 1.]); K = [p-d*l*.15, p+d*l*.4+b*l*back*.15, p+d*l*.8+b*l*back*.6, p+d*l+b*l*back]; V, F, t = tube(spline(K, 7), lambda q: r*(1-q)**.8+.003, 7); return V, F, t
def teeth():
    U, J = [], []; Z = np.linspace(-3.85, -.75, 15); wx = lambda z: np.interp(z, [-4, -3.6, -2.6, -1.4, -.2], [.1, .25, .4, .55, .66])
    for i, z in enumerate(Z):
        l = [.8, .42, .62, .36][i % 4]*(1.05-.35*i/14)*r_.uniform(.9, 1.1)
        for s in (1, -1): V, F, t = tooth((wx(z)*.93, -.2, z), (.12, -1, -.05), l, .055+l*.055, .3); U.append((V*[s, 1, 1], F if s > 0 else F[:, ::-1], t))
        l = [.42, .72, .34, .55][i % 4]*(1.05-.35*i/14)*r_.uniform(.9, 1.1); z += .11
        for s in (1, -1): V, F, t = tooth((wx(z)*.84, -.46, z), (.1, 1, -.02), l, .05+l*.055, .28); J.append((V*[s, 1, 1], F if s > 0 else F[:, ::-1], t))
    return U, J
def pile(L, kind=1.0):  # tubes in one part. every one brings (V, F, t)
    o = 0; P, N, I, C, U = [], [], [], [], []
    for V, F, t in L: P.append(V); N.append(normals(V.astype(np.float32), F)); I.append(F+o); C.append(np.stack([np.full(len(V), kind), t, np.ones(len(V))], 1)); U.append(np.stack([V[:, 2], t], 1)); o += len(V)
    return dict(p=np.concatenate(P), n=np.concatenate(N), i=np.concatenate(I), c=np.concatenate(C), uv=np.concatenate(U))
# ---- the body. radius along z, a little taller than wide, a keel under it
rad = lambda z: np.interp(z/LEN, [0, .06, .2, .4, .6, .8, .93, 1], [1.05, 1.0, 1.3, 1.28, 1.02, .62, .3, .16])
def body(n=30, m=150):
    P, U, I = [], [], []
    for i in range(m+1):
        z = i/m*LEN; r = rad(z)
        for j in range(n+1): a = j/n*2*np.pi; k = 1+.05*np.cos(a*2)+(.12*max(0, -np.cos(a))**8); P.append((np.sin(a)*r*.94, np.cos(a)*r*k*1.05, z)); U.append((z, (a/np.pi) if a <= np.pi else a/np.pi-2))
    for i in range(m):
        for j in range(n): a = i*(n+1)+j; b = a+n+1; I += [[a, a+1, b], [a+1, b+1, b]]
    P = np.array(P, np.float32); I = np.array(I, np.int32); o = obj('body', P, I); d = data(o)
    # the same points in the same order, so that uv stays ours
    N = normals(P, I); N[::n+1] = N[n::n+1] = (N[::n+1]+N[n::n+1])/2
    if (N*P*[1, 1, 0]).sum() < 0: N = -N; I = I[:, ::-1]
    return dict(p=P, n=N, i=I, uv=np.array(U), c=np.stack([np.zeros(len(P)), np.ones(len(P)), .55+.45*np.clip(N[:, 1]*.5+.6, 0, 1)], 1))
# ---- a fin: rays from a root line and thin skin between them. root(t) -> point, tip(t) -> point, bow: how the skin hangs in between
def fin(roots, tips, bow=.22, seg=7, sub=6, bend=None, w=.05):
    P, C, U, I, T = [], [], [], [], []; n = len(roots); roots, tips = np.array(roots, float), np.array(tips, float); L = lambda i, q: roots[i]*(1-q)+tips[i]*q+(bend(i/(n-1), q) if bend else 0)
    for i in range(n-1):
        for a in range(sub+1):
            f = a/sub; cut = 1-bow*np.sin(f*np.pi)
            for b in range(seg+1): q = b/seg*cut; P.append(L(i, q)*(1-f)+L(i+1, q)*f); C.append((1, max(0, 1-min(f, 1-f)*5), 1)); U.append((i+f, b/seg))
        k = i*(sub+1)*(seg+1)
        for a in range(sub):
            for b in range(seg): e = k+a*(seg+1)+b; I += [[e, e+1, e+seg+1], [e+1, e+seg+2, e+seg+1]]
    for i in range(n): V, F, t = tube([L(i, q)*1.0 for q in np.linspace(0, 1.07, 8)], lambda q: w*(1-q)**.7+.006, 6); T.append((V, F, t))
    P = np.array(P); I = np.array(I); N = normals(P.astype(np.float32), I); A = dict(p=P, n=N, i=I, c=np.array(C, float), uv=np.array(U, float)); B = pile(T, .68); return A, B
def cat(L): 
    o = 0; I = []; 
    for d in L: I.append(d['i']+o); o += len(d['p'])
    return {**{k: np.concatenate([d[k] for d in L]) for k in ('p', 'n', 'c', 'uv')}, 'i': np.concatenate(I)}
def mirror(d): return {**d, 'p': d['p']*[-1, 1, 1], 'n': d['n']*[-1, 1, 1], 'i': d['i'][:, ::-1]}
W = []
zs = np.concatenate([np.arange(1.3, 40.5, .86)]); hh = lambda z: np.interp(z, [1, 3, 8, 14, 22, 30, 36, 41], [.5, 1.5, 2.3, 1.7, 1.3, 1.35, 1.5, .5])*(1+.1*np.sin(z*5.3))
W += fin([(0, rad(z)*1.0, z) for z in zs], [(0, rad(z)*1.08+hh(z)*.82, z+hh(z)*.85) for z in zs], .2, 6, 4, w=.055)
for z0, l, n in ((5.2, 4.2, 9), (23.5, 2.6, 7)):   # the pairs at the side
    t = np.linspace(0, 1, n); a = .25+t*1.05; ln = l*(1-.42*t**1.4); R = [(rad(z0)*.86, -.25, z0+q*l*.36) for q in t]; Q = [(rad(z0)*.86+np.cos(b)*k, -.35-.1*k, z0+q*l*.36+np.sin(b)*k) for q, b, k in zip(t, a, ln)]
    f = fin(R, Q, .17, 7, 5, bend=lambda u, q, l=l: np.array([0, .16*l*np.sin(q*np.pi)*.6-.06*l*q*q, 0]), w=.06); W += f; W += [mirror(d) for d in f]
n = 13; t = np.linspace(-1, 1, n); ln = 5.0*(.62+.38*np.abs(t)**1.3); R = [(q*.14, 0, 41.8+.3*(1-abs(q))) for q in t]; Q = [(np.sin(q*1.12)*k, 0, 42+np.cos(q*1.12)*k*.92) for q, k in zip(t, ln)]; W += fin(R, Q, .14, 8, 5, w=.07)          # the fan at the end
n = 7; t = np.linspace(0, 1, n); W += fin([(0, .2, 40.5+q*1.3) for q in t], [(0, .2+3.1*np.cos(q*1.0), 40.8+q*1.3+3.0*np.sin(.35+q*1.1)) for q in t], .16, 7, 5, w=.06)
# the fans behind the jaw, on the head
n = 8; t = np.linspace(0, 1, n); f = [*fin([(.95, .45-q*1.05, 1.0+.1*q) for q in t], [(1.35+1.25*np.cos((q-.45)*1.5), .75+1.15*np.sin((.42-q)*2.5), 2.6+.5*np.sin(q*np.pi)) for q in t], .2, 6, 5, bend=lambda u, q: np.array([.35*np.sin(q*np.pi), 0, 0]), w=.055)]; E = cat(f+[mirror(d) for d in f])
# ---- water that shoots up out of the sea, frozen in one moment: many tongues that melt together, drops at the ends
def splash():
    s = S(); s.k = .34; s.m = 0; q = np.random.default_rng(9); s.cone((0, -.4, 0), (0, 1.6, 0), 1.9, .9, k=.6)
    for i in range(54):
        a = i*2.39996+q.uniform(-.2, .2); ring = i/54; r0 = .15+1.25*ring; h = (9.2-6.0*ring**.8)*q.uniform(.75, 1.15); out = (.35+2.6*ring**1.3)*q.uniform(.7, 1.3); R = q.uniform(.2, .36)*(1.15-.4*ring); e = np.array([np.cos(a), 0, np.sin(a)]); side = np.array([-e[2], 0, e[0]])*q.uniform(-.35, .35); L_ = []
        for j in range(7): t = j/6; p = e*(r0+out*t**1.8)+side*t*t+np.array([0, h*(t-.22*t**3)/.78, 0]); L_.append((*p, R*(1-t)**.62*(1+.25*np.sin(t*9+i))+.035))
        s.line(L_, k=.22)
        for d in range(3): p = np.array(L_[-1][:3])+e*q.uniform(0, .5)+np.array([0, q.uniform(.1, 1.1), 0])+q.normal(size=3)*.18; w = q.uniform(.05, .15); s.ell(tuple(p), (w, w*q.uniform(1.1, 2.2), w), k=.05)
    return s
def water():
    V, F = splash().mesh((-5.6, -.3, -5.6), (5.6, 12, 5.6), .075); V = smooth(V, F, 2); o = low('splash', V, F, 15000); d = data(o); p, n = d['p'], d['n']; r = np.hypot(p[:, 0], p[:, 2])
    d['c'] = np.stack([np.clip(p[:, 1]/11, 0, 1), np.clip(r/5, 0, 1), np.clip(.55+.45*(n[:, 0]*p[:, 0]+n[:, 2]*p[:, 2])/np.maximum(r, .2), 0, 1)], 1); d['uv'] = np.stack([np.arctan2(p[:, 0], p[:, 2])/np.pi, p[:, 1]/10], 1); print('splash', len(p), len(d['i'])); return d
hd, jw = soft('head', head(), (-2.2, -1.6, -4.8), (2.2, 2.4, 3.3), 5200), soft('jaw', jaw(), (-1.5, -2.0, -4.2), (1.5, .3, 1.2), 2000); U, J = teeth()
P = dict(body=body(), fins=cat(W), head=hd, jaw=jw, ear=E, teeth=pile(U, .5), teethJ=pile(J, .5), splash=water()); print({k: (len(v['p']), len(v['i'])) for k, v in P.items()}); print(pack(os.path.join(OUTD, 'serpent.adm'), P, dict(len=LEN, nb=NB))//1024, 'KB')
# a quick look: H=1 python serpent.py saves a picture
if os.environ.get('LOOK'):
    import bpy, mathutils; reset()
    for k, v in P.items():
        if k == 'splash': continue
        o = obj(k, v['p'].astype(np.float32), v['i'].astype(np.int32)); m = bpy.data.materials.new(k); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = {'fins': (.05, .5, .8, 1), 'ear': (.05, .5, .8, 1), 'teeth': (.9, .9, .8, 1), 'teethJ': (.9, .9, .8, 1)}.get(k, (.05, .16, .3, 1)); b.inputs['Roughness'].default_value = .35; o.data.materials.append(m)
        if k in ('jaw', 'teethJ'): c = mathutils.Vector((0, -.35, -.38)); o.matrix_world = mathutils.Matrix.Translation(c) @ mathutils.Matrix.Rotation(-.5, 4, 'X') @ mathutils.Matrix.Translation(-c)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 12; s.render.resolution_x, s.render.resolution_y = 900, 420; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.3, .4, .5, 1); L_ = bpy.data.lights.new('s', 'SUN'); L_.energy = 3; q = bpy.data.objects.new('s', L_); q.rotation_euler = (.7, .3, .4); s.collection.objects.link(q)
    for i, (p, l, f) in enumerate((((9, -30, 9), (0, -20, 0), 24), ((-6.5, 9.5, 2.0), (0, .8, .2), 40), ((5.5, -4, 3.5), (0, -2.2, 0.3), 40))):
        c = bpy.data.cameras.new('c'); c.lens = f if i else 16; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); o.location = p; o.rotation_euler = (mathutils.Vector(l)-mathutils.Vector(p)).to_track_quat('-Z', 'Y').to_euler(); s.camera = o; s.render.filepath = f'/tmp/shots/serp{i}.png'; bpy.ops.render.render(write_still=True)
