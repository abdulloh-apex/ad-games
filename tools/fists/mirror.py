# Storm Fists, Grand Final 1: the world that breaks like a mirror. python mirror.py
# sky: the whole sky in pieces, cracked like a web around one point (+x). plates: the ground in pieces. m0..m3 mirrors, s0..s4 splinters, bar: a long crystal, web: the first cracks, blade/hilt/sheath: the glass sword
from gkit import *
fresh(); R = random.Random(11)
def ring_seeds(rings, f):  # points in rings around the middle, so that the pieces look like a broken pane
    S = []
    for r, n, j in rings:
        o = R.random()*6.28
        for i in range(n): a = o+(i+R.uniform(-.3, .3)*j)/n*math.tau; S.append(f(r*(1+R.uniform(-.16, .16)*j), a))
    return S
def clip(poly, n, d=0.0):  # keep the side where dot(p, n) >= d
    out = []
    for i, a in enumerate(poly):
        b = poly[(i+1) % len(poly)]; x, y = a.dot(n)-d, b.dot(n)-d
        if x >= 0: out.append(a)
        if x*y < 0: out.append(a+(b-a)*(x/(x-y)))
    return out
def piece(poly, inner, thick, lift, bev, seg, K=None):  # a slab with soft edges. inner(p) puts a point on the surface, lift(p, t) goes t deep
    c = sum(poly, Vector())/len(poly); P = []
    for i, a in enumerate(poly):  # points along the outline, a little uneven like broken glass
        b = poly[(i+1) % len(poly)]; n = max(1, int((b-a).length/seg)); P += [a+(b-a)*(k/n) for k in range(n)]
    bm = bmesh.new(); rows = []; K = K or [0, .5, .86, 1]
    mid = bm.verts.new(inner(c)); 
    for k in K[1:]: rows.append([bm.verts.new(inner(c+(p-c)*k)) for p in P])
    N = len(P)
    for i in range(N): bm.faces.new((mid, rows[0][i], rows[0][(i+1) % N]))
    for a, b in zip(rows, rows[1:]):
        for i in range(N): bm.faces.new((a[i], b[i], b[(i+1) % N], a[(i+1) % N]))
    q = random.Random(int(abs(c.x*999)+abs(c.y*777))); low = [bm.verts.new(lift(c+(p-c)*(1-bev*2*q.uniform(.6, 1.5)), thick*q.uniform(.8, 1.15))) for p in P]
    for i in range(N): bm.faces.new((rows[-1][i], low[i], low[(i+1) % N], rows[-1][(i+1) % N]))
    lm = bm.verts.new(lift(c, thick)); lr = [bm.verts.new(lift(c+(p-c)*.5, thick)) for p in P]  # the back is round too, so it never comes through the front
    for i in range(N): j = (i+1) % N; bm.faces.new((lm, lr[j], lr[i])); bm.faces.new((lr[i], lr[j], low[j], low[i]))
    low += [lm]+lr; bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    lo = set(low); D_ = (sum((v.co for v in rows[-1]), Vector())-sum((v.co for v in low), Vector())).normalized(); bm.normal_update()
    for f in bm.faces:  # every face looks away from the middle of the piece
        k = sum(v in lo for v in f.verts); w = D_ if k == 0 else -D_ if k == len(f.verts) else (f.calc_center_median()-mid.co)
        if f.normal.dot(w) < 0: f.normal_flip()
    return bm, c
# ---- the sky: cut the ball with one plane between every two seeds
sph = lambda r, a: Vector((math.cos(r), math.sin(r)*math.cos(a), math.sin(r)*math.sin(a)))
S = [s for s in ring_seeds([(.12, 4, 1), (.34, 7, 1), (.66, 9, 1), (1.04, 11, 1), (1.46, 12, 1), (1.9, 11, 1), (2.36, 9, 1), (2.85, 5, 1)], sph) if s.z > -.42]
L, cen = [], []
for k, s in enumerate(S):
    u = s.cross(Vector((.3, .5, .8))).normalized(); v = s.cross(u); poly = [(s+(u*math.cos(i/28*math.tau)+v*math.sin(i/28*math.tau))*1.5) for i in range(28)]; ns = []
    for q in S:
        if q is s: continue
        n = (s-q).normalized(); 
        if (s-q).length < 1.6: poly = clip(poly, n); ns.append(n)
    if len(poly) < 3: continue
    poly = [p.normalized() for p in poly]; poly = [p for i, p in enumerate(poly) if (p-poly[i-1]).length > .004]
    bm, c = piece(poly, lambda p: p.normalized(), .02, lambda p, t: p.normalized()*(1+t), .012, .07); o = from_bm(bm); mods(o, ('TRIANGULATE', {})); i = len(cen); cen.append(c.normalized()); smooth(o, .5)
    ed = lambda p, n, ns=ns: min(.3, max(0, min(math.asin(max(-1, min(1, p.normalized().dot(m)))) for m in ns)))
    L.append(arrays(o, lambda p, n: (1 if p.length < 1.002 and n.dot(p) < -.5 else 0, 0, 0), lambda p, n: (ed(p, n), i))); 
print('sky', len(L)); P = {'sky': join(L)}; X = {'sky': [[round(c.x, 4), round(c.z, 4), round(-c.y, 4)] for c in cen]}
# ---- the ground. Blender x is the game's x, y goes to the back
S = [Vector((.4, 0, 0))]+ring_seeds([(8.4, 9, 1), (13.6, 12, 1), (20, 15, 1), (28, 17, 1), (38, 18, 1)], lambda r, a: Vector((r*math.cos(a), r*math.sin(a), 0))); L, cen = [], []
for k, s in enumerate(S):
    poly = [s+Vector((math.cos(i/20*math.tau), math.sin(i/20*math.tau), 0))*(12 if s.length < 30 else 8) for i in range(20)]; ns = []
    for q in S:
        if q is s: continue
        n = (s-q).normalized(); m = (s+q)/2
        if (s-q).length < 26: poly = clip(poly, n, m.dot(n)); ns.append((n, m.dot(n)))
    poly = [p for i, p in enumerate(poly) if (p-poly[i-1]).length > .12]
    if len(poly) < 3: continue
    def jag(p, seed=k): return p
    bm, c = piece(poly, lambda p: Vector((p.x, p.y, 0)), .85, lambda p, t: Vector((p.x, p.y, -t)), .035, 2.0, [0, .88, 1]); o = from_bm(bm); mods(o, ('BEVEL', dict(width=.07, segments=1, limit_method='ANGLE', angle_limit=.6)), ('TRIANGULATE', {})); 
    for v in o.data.vertices:
        if v.co.z < -.1: v.co += Vector((fb(v.co*.9+Vector((k, 0, 0))), fb(v.co*.9+Vector((0, k, 0))), fb(v.co*1.3)))*.16
    smooth(o, .3); i = len(cen); cen.append(c); ed = lambda p, n, ns=ns: min(2.4, max(0, min(p.dot(m)-d for m, d in ns)))
    L.append(arrays(o, lambda p, n: (1 if n.z > .8 else 0, 0, 0), lambda p, n: (ed(p, n), i)))
print('plates', len(L)); P['plates'] = join(L); X['plates'] = [[round(c.x, 3), 0, round(-c.y, 3)] for c in cen]
# ---- mirrors: tall uneven glass with a cut edge. uv is the picture, red says: this is the mirror, green: the cut
for k in range(4):
    q = random.Random(40+k); n = [6, 7, 6, 5][k]; A = [(i+q.uniform(-.24, .24))/n*math.tau+.4 for i in range(n)]; V = [Vector((math.cos(a)*q.uniform(.6, .74), math.sin(a)*q.uniform(1.12, 1.34), 0)) for a in A]; bm = bmesh.new()
    f = bm.faces.new([bm.verts.new(v) for v in V]); r = bmesh.ops.extrude_face_region(bm, geom=[f]); 
    for v in [e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)]: v.co.z += .11
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = from_bm(bm); mods(o, ('BEVEL', dict(width=.05, segments=1, limit_method='ANGLE', angle_limit=.6)), ('TRIANGULATE', {}))
    for v in o.data.vertices: v.co.z -= .055
    for p in o.data.polygons: p.use_smooth = False
    o.data.transform(Matrix.Rotation(math.pi/2, 4, 'X'))  # it stands and looks to -y (the game's +z)
    P[f'm{k}'] = arrays(o, lambda p, n: (1 if abs(n.y) > .97 else 0, 1 if .3 < abs(n.y) < .97 else 0, 0), lambda p, n: (p.x/1.5+.5, p.z/2.7+.5))
# ---- splinters
for k in range(5):
    q = random.Random(70+k); n = [3, 4, 3, 4, 5][k]; A = [(i+q.uniform(-.3, .3))/n*math.tau for i in range(n)]; bm = bmesh.new(); f = bm.faces.new([bm.verts.new((math.cos(a)*q.uniform(.45, 1.15), math.sin(a)*q.uniform(.45, 1.15), 0)) for a in A]); r = bmesh.ops.extrude_face_region(bm, geom=[f]); s = q.uniform(.7, .95)
    for v in [e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)]: v.co = Vector((v.co.x*s, v.co.y*s, .13))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = from_bm(bm); mods(o, ('BEVEL', dict(width=.035, segments=1, limit_method='ANGLE', angle_limit=.4)), ('TRIANGULATE', {}))
    for p in o.data.polygons: p.use_smooth = False
    P[f's{k}'] = arrays(o, lambda p, n: (1 if abs(n.z) > .9 else 0, 0, 0))
# ---- a long crystal with a point at both ends
bm = bmesh.new(); rows = []
for x, r in ((-1, .0), (-.93, .55), (-.86, .95), (-.3, 1.05), (.25, .92), (.82, 1), (.92, .5), (1, 0)):
    if r == 0: rows.append([bm.verts.new((x*6, 0, 0))]); continue
    rows.append([bm.verts.new((x*6+R.uniform(-.12, .12), math.cos(i/6*math.tau)*r*.34*R.uniform(.9, 1.1), math.sin(i/6*math.tau)*r*.3*R.uniform(.9, 1.1))) for i in range(6)])
for a, b in zip(rows, rows[1:]):
    for i in range(6):
        j = (i+1) % 6
        if len(a) == 1: bm.faces.new((a[0], b[j], b[i]))
        elif len(b) == 1: bm.faces.new((a[i], a[j], b[0]))
        else: bm.faces.new((a[i], a[j], b[j], b[i]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = from_bm(bm); mods(o, ('BEVEL', dict(width=.03, segments=1, limit_method='ANGLE', angle_limit=.3)), ('TRIANGULATE', {}))
for p in o.data.polygons: p.use_smooth = False
P['bar'] = arrays(o, lambda p, n: (1, 0, 0))
# ---- the first cracks: a web that stands in the air. uv.x = how far from the middle, uv.y = across the line, colour = a number for every line
V, F, U, C = [], [], [], []
def line(pts, w, tag):
    for i in range(len(pts)-1):
        a, b = pts[i], pts[i+1]; d = (b-a).normalized(); s = Vector((-d.y, d.x, 0)); k = len(V); wa, wb = w(a.length), w(b.length)
        for p, q, u in ((a, wa, -1), (a, wa, 1), (b, wb, 1), (b, wb, -1)): V.append(p+s*q*u-d*(.012 if p is a else -.012)); U.append((p.length, u)); C.append((tag, tag, tag))
        F.append((k, k+1, k+2, k+3))
n = 17; sp = []
for i in range(n):
    a = (i+R.uniform(-.32, .32))/n*math.tau; L_ = R.uniform(3.4, 6.6); p = Vector((0, 0, 0)); pts = [p]; r = 0; h = a
    while r < L_: r += R.uniform(.35, .8); h = a+R.uniform(-.07, .07); pts.append(Vector((math.cos(h)*r, math.sin(h)*r, 0)))
    sp.append((a, pts)); line(pts, lambda r: .034*(1-r/8)+.004, R.random())
def on(i, r):
    pts = sp[i % n][1]
    for a, b in zip(pts, pts[1:]):
        if b.length >= r: t = (r-a.length)/max(1e-4, b.length-a.length); return a+(b-a)*t
    return None
for q in (.42, .95, 1.6, 2.35, 3.2, 4.2, 5.2):
    off = [q*R.uniform(.86, 1.14) for _ in range(n)]
    for i in range(n):
        a, b = on(i, off[i]), on(i+1, off[(i+1) % n])
        if a and b and R.random() < .82-q*.05: m = (a+b)/2*R.uniform(.93, 1.03); line([a, m, b], lambda r: .022*(1-r/9)+.004, R.random())
V = np.array([v[:] for v in V]); P['web'] = {'p': np.stack([V[:, 0], V[:, 1], V[:, 2]*0], 1), 'n': np.tile([0, 0, 1.], (len(V), 1)), 'uv': np.array(U), 'c': np.array(C), 'i': np.array([t for f in F for t in ((f[0], f[1], f[2]), (f[0], f[2], f[3]))])}
# ---- the glass sword. It points up (game y), the edge looks to -z. red: glass, green: the bright edge, blue: metal
cur = lambda t: -.11*math.sin(t*1.45)  # how much it bends
bm = bmesh.new(); rows = []; NN = 26; LEN = 1.62
for i in range(NN+1):
    t = i/NN; w = .062*(1-.18*t); th = .017*(1-.35*t); y0 = cur(t)
    if t > .9: k = (t-.9)/.1; w *= 1-k*.94; th *= 1-k*.8; y0 += .05*k*k
    z = t*LEN; rows.append([bm.verts.new(v) for v in ((0, y0+w, z), (th, y0+w*.45, z), (th*.92, y0-w*.25, z), (0, y0-w*1.05, z), (-th*.92, y0-w*.25, z), (-th, y0+w*.45, z))])
for a, b in zip(rows, rows[1:]):
    for i in range(6): bm.faces.new((a[i], a[(i+1) % 6], b[(i+1) % 6], b[i]))
bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = from_bm(bm); mods(o, ('TRIANGULATE', {}))
for p in o.data.polygons: p.use_smooth = False
P['blade'] = arrays(o, lambda p, n: (1, 1 if p.y < cur(p.z/LEN)-.03 else 0, 0), lambda p, n: (p.z/LEN, .5))
H_ = []
def lathe(prof, n=24, sq=1.0, col=(0, 0, 1), z=0.0):
    bm = bmesh.new(); rows = [[bm.verts.new((math.cos(i/n*math.tau)*r*sq, math.sin(i/n*math.tau)*r, h+z)) for i in range(n)] for r, h in prof]
    for a, b in zip(rows, rows[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i+1) % n], b[(i+1) % n], b[i]))
    bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = from_bm(bm); smooth(o, .5); return arrays(o, lambda p, n: col)
H_.append(lathe([(.03, -.012), (.125, -.012), (.135, -.004), (.135, .008), (.125, .016), (.03, .016)], 8, .82, (0, 0, 1)))  # the guard: eight sides
H_.append(lathe([(.04, .014), (.05, .02), (.046, .06), (.04, .07)], 16, .6, (0, 0, 1)))
H_.append(lathe([(.034, -.4), (.038, -.36), (.035, -.2), (.037, -.03), (.036, -.01)], 16, .72, (.25, 0, .12)))
H_.append(lathe([(.02, -.44), (.04, -.435), (.045, -.41), (.04, -.385), (.03, -.38)], 14, .74, (0, 0, 1)))
for k in range(9):  # the band around the grip: crossed ribbons
    for s in (1, -1):
        z = -.365+k*.038; bm = bmesh.new(); pts = []
        for i in range(9): a = i/8*math.pi*(1)+(0 if s > 0 else math.pi); pts.append((Vector((math.cos(a)*.0295*1.0, math.sin(a)*.041, z+i/8*.038)), Vector((math.cos(a), math.sin(a), 0))))
        rr = [[bm.verts.new(p+Vector((0, 0, h))*1+n*e) for h, e in ((-.009, 0), (-.007, .006), (.007, .006), (.009, 0))] for p, n in pts]
        for a, b in zip(rr, rr[1:]):
            for i in range(3): bm.faces.new((a[i], b[i], b[i+1], a[i+1]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); H_.append(arrays(from_bm(bm), lambda p, n: (.55, .1, 0)))
P['hilt'] = join(H_)
bm = bmesh.new(); rows = []
for i in range(25):
    t = i/24; k = 1 if t < .97 else .8; y0 = cur(t*1.0); rows.append([bm.verts.new((math.cos(a/12*math.tau)*.036*k, y0+math.sin(a/12*math.tau)*.076*(1-.15*t)*k, t*1.68)) for a in range(12)])
for a, b in zip(rows, rows[1:]):
    for i in range(12): bm.faces.new((a[i], a[(i+1) % 12], b[(i+1) % 12], b[i]))
bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = from_bm(bm); smooth(o, .5); P['sheath'] = arrays(o, lambda p, n: (0, 0, 1) if (p.z < .06 or p.z > 1.6 or abs(p.z-.42) < .03 or abs(p.z-.62) < .03) else (.1, 0, 0))
write('mirror', P, X)
