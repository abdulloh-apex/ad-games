"""Bigger building blocks shared by the maps: walls with holes, stairs, rails, trees, mirrored halves."""
import math, sys; from kit import *; import art; from props import *
def args(lm=2048, spp=48): q = dict(a.split('=') for a in sys.argv[1:] if '=' in a); return int(q.get('lm', lm)), int(q.get('spp', spp))
def rotd(dx, dz): return math.degrees(math.atan2(-dz, dx))
class twin:
    """with twin(S): everything built inside also appears turned half way round, so both teams get the same map. swap = {colour: other colour}"""
    def __init__(t, S, swap=None): t.S, t.swap = S, swap or {}
    def __enter__(t): S = t.S; t.n = [len(S.charts), len(S.boxes), len(S.ramps), len(S.hulls), len(S.lamps)]
    def __exit__(t, *e):
        if e[0]: return
        S, n, F = t.S, t.n, np.array([-1.0, 1.0, -1.0]); D = {'+x': '-x', '-x': '+x', '+z': '-z', '-z': '+z'}
        for c in S.charts[n[0]:len(S.charts)]: d = dict(c); d['polys'] = [(p[0] * F, p[1] * F, p[2], p[3]) for p in c['polys']]; d['col'] = t.swap.get(c['col'], c['col']); S.charts.append(d)
        S.boxes += [[-b[0], -b[1]] + b[2:] for b in S.boxes[n[1]:]]; S.ramps += [[-r[0], -r[1]] + r[2:6] + [D[r[6]]] for r in S.ramps[n[2]:]]
        S.hulls += [h[:2] + [-v for v in h[2:]] for h in S.hulls[n[3]:]]; S.lamps += [(l[0], (-l[1][0], l[1][1], -l[1][2]), *l[2:6], (-l[6][0], l[6][1], -l[6][2]), *l[7:]) for l in S.lamps[n[4]:]]
def wall(S, p, q, h, t=0.3, y=0.0, mat='plaster', col=0xdddddd, holes=(), bev=0.04, solid=True, frame=None, fmat='paint', sill=True, glass=None, dens=None, cap=None, fw=0.14):
    """straight wall from p to q (x,z). holes = [(a, b, y0, y1)] in metres along the wall and above y"""
    L = math.hypot(q[0] - p[0], q[1] - p[1]); u = ((q[0] - p[0]) / L, (q[1] - p[1]) / L); rot = rotd(*u); at = lambda s, o=0.0: (p[0] + u[0] * s - u[1] * o, p[1] + u[1] * s + u[0] * o)
    def piece(a, b, y0, y1):
        if b - a < 0.02 or y1 - y0 < 0.02: return
        c = at((a + b) / 2); S.box(*c, b - a, t, y1 - y0, y + y0, mat, col, bev if (a <= 0.01 or b >= L - 0.01 or holes) else 0, rot, bottom=y0 + y > 0.02, dens=dens)
        if solid: S.block(*c, b - a, t, y1 - y0, y + y0, rot)
    xs = 0.0
    for a, b, y0, y1 in sorted(holes):
        piece(xs, a, 0, h); piece(a, b, 0, y0); piece(a, b, y1, h); xs = b
        if frame is not None:
            for s in (a, b): S.box(*at(s), fw, t + 0.1, y1 - y0 + (fw if y0 > 0.05 else fw / 2), y + y0 - (fw / 2 if y0 > 0.05 else 0), fmat, frame, 0.02, rot, bottom=y0 > 0.05)
            S.box(*at((a + b) / 2), b - a + fw * 1.6, t + 0.14, fw, y + y1 - fw / 2, fmat, frame, 0.02, rot)
            if y0 > 0.05 and sill: S.box(*at((a + b) / 2), b - a + fw * 2.2, t + 0.24, fw * 0.8, y + y0 - fw * 0.5, fmat, frame, 0.02, rot)
        if glass is not None: S.box(*at((a + b) / 2), b - a, 0.05, y1 - y0, y + y0, 'metal', glass, 0, rot)
    piece(xs, L, 0, h)
    if cap is not None: S.box(*at(L / 2), L + 0.12, t + 0.14, 0.14, y + h, 'paint', cap, 0.03, rot)
    return at, rot
def room(S, x, z, w, d, h, t=0.3, y=0.0, holes={}, **k):
    """four walls. holes = {'n','s','e','w': [(centre along the wall, width, y0, y1)]}"""
    a, b, c, e = x - w / 2, x + w / 2, z - d / 2, z + d / 2; m = t / 2; H = lambda key, L: [(L / 2 + o - wd / 2, L / 2 + o + wd / 2, y0, y1) for o, wd, y0, y1 in holes.get(key, [])]
    if holes.get('n') is not False: wall(S, (a, c + m), (b, c + m), h, t, y, holes=H('n', w), **k)
    if holes.get('s') is not False: wall(S, (a, e - m), (b, e - m), h, t, y, holes=H('s', w), **k)
    if holes.get('w') is not False: wall(S, (a + m, c + t), (a + m, e - t), h, t, y, holes=[(p - t, q - t, r, s) for p, q, r, s in H('w', d)], **k)
    if holes.get('e') is not False: wall(S, (b - m, c + t), (b - m, e - t), h, t, y, holes=[(p - t, q - t, r, s) for p, q, r, s in H('e', d)], **k)
def skirt(S, x, z, w, d, prof, rot=0, mat='plaster', col=0xdddddd, dens=None, sides='nsew'):
    """moulding around a block: prof = [(how far out, height)], nothing is hidden inside the wall, so no dark lines"""
    a = math.radians(rot); ca, sa = math.cos(a), math.sin(a); P = lambda u, v, y: (x + ca * u + sa * v, y, z - sa * u + ca * v); hw, hd = w / 2, d / 2
    for k, (a0, a1, n) in dict(s=((-1, 1), (1, 1), (0, 1)), e=((1, 1), (1, -1), (1, 0)), n=((1, -1), (-1, -1), (0, -1)), w=((-1, -1), (-1, 1), (-1, 0))).items():
        if k in sides: S.grid([[P(c[0] * (hw + o), c[1] * (hd + o), y) for c in (a0, a1)] for o, y in prof], mat, col, flat=True, out=(ca * n[0] + sa * n[1], 0.2, -sa * n[0] + ca * n[1]), dens=dens)
def rail(S, pts, y, h=1.0, col=0x3b3f49, r=0.035, posts=1.4, solid=True, bars=1, mat='metal'):
    """railing along points (x,z) or (x,z,y)"""
    P = [(p[0], p[2] if len(p) > 2 else y, p[1]) for p in pts]
    for k in range(bars + 1): S.tube([(a, b + h - k * h * 0.45, c) for a, b, c in P], r if k == 0 else r * 0.7, 6, mat, col, dens=0.4)
    for (a, b, c), (d, e, f) in zip(P, P[1:]):
        L = math.dist((a, c), (d, f)); n = max(1, round(L / posts))
        for i in range(n + 1): t = i / n; S.tube([(a + (d - a) * t, b + (e - b) * t, c + (f - c) * t), (a + (d - a) * t, b + (e - b) * t + h, c + (f - c) * t)], r, 6, mat, col, caps=False, dens=0.4)
        if solid and abs(e - b) < 0.05: S.block((a + d) / 2, (c + f) / 2, L, 0.1, h + 0.05, b, rotd((d - a) / L, (f - c) / L))
def stairs(S, x, z, w, d, h, dir, y=0.0, mat='concrete', col=0xb9bdc6, side=None, side_w=0.16, n=None):
    """steps you can walk up smoothly, with side boards"""
    n = n or max(3, round(h / 0.24)); S.ramp(x, z, w, d, h, dir, y, mat, col, steps=n)
    if side is not None:
        ax = dir[1] == 'x'; k = 1 if dir[0] == '+' else -1; L = w if ax else d; o = (d if ax else w) / 2 + side_w / 2 - 0.02
        for s in (-1, 1):
            f = lambda t, yy: (x + ((t - 0.5) * L * k if ax else s * o), yy, z + (s * o if ax else (t - 0.5) * L * k)); g = 0.34; q = side_w / 2
            for e in (-1, 1):
                P = [f(0, y), f(1, y + h - g * 0.4), f(1, y + h + g * 0.55), f(0, y + g * 0.8)]; P = [(a + (0 if ax else e * q), b, c + (e * q if ax else 0)) for a, b, c in P]; nn = np.cross(V(*P[1]) - V(*P[0]), V(*P[2]) - V(*P[0])); want = V(0, 0, e) if ax else V(e, 0, 0)
                S.face('paint', P if nn @ want > 0 else P[::-1], side)
            T_ = [f(0, y + g * 0.8), f(1, y + h + g * 0.55)]; A = [(a + (0 if ax else -q), b, c + (-q if ax else 0)) for a, b, c in T_] + [(a + (0 if ax else q), b, c + (q if ax else 0)) for a, b, c in T_[::-1]]; nn = np.cross(V(*A[1]) - V(*A[0]), V(*A[2]) - V(*A[0])); S.face('paint', A if nn[1] > 0 else A[::-1], shade(side, 0.08))
def tree(S, x, z, h=4.6, seed=0, cols=(0x5fae4a, 0x72bf56, 0x4f9b41), trunk=0x7a5638, y=0.0, solid=True, dens=0.5):
    """round tree: tapering trunk with two branches and soft clumps of leaves"""
    q = np.random.default_rng(seed); t = h * 0.5; S.lathe(x, z, [(h * 0.07, y - 0.1), (h * 0.045, y + 0.25), (h * 0.034, y + t), (h * 0.02, y + h * 0.7)], 9, 'wood', trunk, dens=dens)
    for i in range(2): a = q.uniform(0, 6) + i * 2.6; S.tube([(x, y + t * 0.8, z), (x + math.cos(a) * h * 0.13, y + t * 1.12, z + math.sin(a) * h * 0.13)], h * 0.02, 6, 'wood', trunk, dens=dens)
    for i in range(6):
        a = i * 2.4 + q.uniform(-0.3, 0.3); r = h * (0.0 if i == 0 else q.uniform(0.13, 0.2)); s = h * (0.24 if i == 0 else q.uniform(0.15, 0.19)); S.ball(x + r * math.cos(a), y + h * (0.84 if i == 0 else q.uniform(0.62, 0.8)), z + r * math.sin(a), s, 11, 7, 'leaf', cols[i % len(cols)], 0.86, jitter=0.07, dens=dens)
    if solid: S.block(x, z, h * 0.1, h * 0.1, h * 0.62, y)
def bush(S, x, z, s=0.8, seed=0, cols=(0x5aa648, 0x6bb855), y=0.0, dens=0.6):
    q = np.random.default_rng(seed)
    for i in range(4): a = i * 1.7 + q.uniform(0, 1); r = 0 if i == 0 else s * 0.55; k = s * (0.62 if i == 0 else q.uniform(0.36, 0.48)); S.ball(x + r * math.cos(a), y + k * 0.55, z + r * math.sin(a), k, 10, 6, 'leaf', cols[i % len(cols)], 0.85, jitter=0.06, dens=dens)
def rock(S, x, z, r, h, seed=0, col=0x8b9099, mat='stone', y=-0.15, solid=True, dens=0.8):
    q = np.random.default_rng(seed); n = 8; P = [(x + r * q.uniform(0.82, 1.08) * math.cos(2 * math.pi * i / n), z + r * q.uniform(0.82, 1.08) * math.sin(2 * math.pi * i / n)) for i in range(n)]
    S.prism(P, y, y + h, mat, col, min(0.16, h * 0.2), bottom=False, scale1=q.uniform(0.62, 0.8), dens=dens)
    if solid: S.hull([(x + (a - x) * 0.92, z + (b - z) * 0.92) for a, b in P], y, y + h)
def ground(S, W, D, mat, col, step=8.0, var=0.04, y=0.0, dens=None, seed=1):
    nx, nz = max(1, round(W / step)), max(1, round(D / step)); q = np.random.default_rng(seed); a, b = W / nx, D / nz
    for i in range(nx):
        for j in range(nz): x0, z0 = -W / 2 + a * i, -D / 2 + b * j; S.face(mat, [(x0, y, z0 + b), (x0 + a, y, z0 + b), (x0 + a, y, z0), (x0, y, z0)], shade(col, q.uniform(-var, var)), dens=dens)
def fence(S, W, D, h=14, t=2.0):
    """invisible edge of the map"""
    for a, b, c, d in ((0, D / 2 + t / 2, W + 2 * t, t), (0, -D / 2 - t / 2, W + 2 * t, t), (W / 2 + t / 2, 0, t, D), (-W / 2 - t / 2, 0, t, D)): S.block(a, b, c, d, h)
def towers(S, seed, n, r0, r1, cols, hmin=14, hmax=60, dens=0.05, y=-2, win=None):
    """far city: plain blocks with a lighter roof"""
    q = np.random.default_rng(seed)
    for i in range(n):
        a = 2 * math.pi * (i + q.uniform(-0.3, 0.3)) / n; r = q.uniform(r0, r1); w, d, h = q.uniform(9, 18), q.uniform(9, 18), q.uniform(hmin, hmax); c = cols[int(q.integers(len(cols)))]; x, z = r * math.cos(a), r * math.sin(a)
        S.box(x, z, w, d, h, y, 'light', c, 0.0, math.degrees(-a) + 90, bottom=False, dens=dens); S.box(x, z, w * 0.55, d * 0.55, h * 0.12, y + h, 'light', shade(c, 0.05), 0.0, math.degrees(-a) + 90, bottom=False, dens=dens)
def run(S, world, spp, bounces=4, scale=None):
    layout(S); light, sc = bake(S, world, spp, bounces); np.save(f'/tmp/{S.name}_light.npy', light); save_def(S, finish(S, denoise(light), scale))
class place:
    """with place(S, x, z, rot, y): build at the middle, it lands turned and moved"""
    def __init__(t, S, x, z, rot=0, y=0): t.S, t.x, t.z, t.r, t.y = S, x, z, rot, y
    def __enter__(t): S = t.S; t.n = [len(S.charts), len(S.boxes), len(S.ramps), len(S.hulls), len(S.lamps)]
    def __exit__(t, *e):
        if e[0]: return
        S, n = t.S, t.n; a = math.radians(t.r); ca, sa = math.cos(a), math.sin(a); R = np.array([[ca, 0, sa], [0, 1, 0], [-sa, 0, ca]]); T = V(t.x, t.y, t.z); X = lambda u, v: (t.x + ca * u + sa * v, t.z - sa * u + ca * v)
        for c in S.charts[n[0]:]: c['polys'] = [(np.asarray(p[0]) @ R.T + T, np.asarray(p[1]) @ R.T, p[2], p[3]) for p in c['polys']]
        bx, S.boxes = S.boxes[n[1]:], S.boxes[:n[1]]; hu, S.hulls = S.hulls[n[3]:], S.hulls[:n[3]]; q = round(t.r / 90) % 4; sq = abs(t.r - round(t.r / 90) * 90) < 1e-6
        for b in bx: S.block(*X(b[0], b[1]), b[2], b[3], b[4], b[5] + t.y, t.r)
        for h in hu: S.hull([X(h[i], h[i + 1]) for i in range(2, len(h), 2)], h[0] + t.y, h[1] + t.y)
        for r in S.ramps[n[2]:]:
            assert sq, 'ramps only turn in steps of 90'
            x, z = X(r[0], r[1]); d = '+x -z -x +z'.split(); r[6] = d[(d.index(r[6]) + q) % 4]; r[0], r[1] = round(x, 3), round(z, 3); r[5] = round(r[5] + t.y, 3); r[2], r[3] = (r[3], r[2]) if q % 2 else (r[2], r[3])
        S.lamps[n[4]:] = [(l[0], tuple(R @ V(*l[1]) + T), *l[2:4], *((l[5] or l[4], l[4]) if q % 2 and l[0] == 'area' else l[4:6]), tuple(R @ V(*l[6])), *l[7:]) for l in S.lamps[n[4]:]]
def car(S, x, z, rot=0, col=0xd84a3a, y=0, kind='car', roof=None):
    """small blocky car, nose toward +x"""
    dk, gl = 0x1f2227, 0x24364a; van = kind == 'van'
    with place(S, x, z, rot, y):
        S.box(0, 0, 4.3, 1.86, 0.5, 0.3, 'metal', col, 0.13); S.box(0.05, 0, 4.1, 1.9, 0.1, 0.42, 'rubber', dk, 0.03)
        if van: S.box(-0.35, 0, 3.4, 1.8, 1.15, 0.78, 'metal', col, 0.13); S.prism([(1.3, 0.86), (2.0, 0.84), (2.0, -0.84), (1.3, -0.86)], 0.78, 1.7, 'metal', gl, 0.06, scale1=0.8, c=(1.0, 0)); S.box(-0.35, 0, 3.2, 1.83, 0.42, 1.24, 'metal', roof or shade(col, 0.5), 0.02)
        else:
            S.prism([(-1.45, 0.82), (0.95, 0.82), (0.95, -0.82), (-1.45, -0.82)], 0.78, 1.32, 'metal', gl, 0.05, scale1=0.78, c=(-0.35, 0)); S.box(-0.33, 0, 1.72, 1.24, 0.09, 1.29, 'metal', roof or col, 0.04)
            for u in (-1.02, -0.3, 0.42):
                for v in (-1, 1): S.tube([(u * 1.12 + (0.1 if u > 0 else 0), 0.8, v * 0.815), (u * 0.9 - 0.02, 1.31, v * 0.63)], 0.045, 4, 'metal', roof or col, caps=False, dens=0.4)
        for u in (-1.35, 1.35):
            for v in (-1, 1): S.tube([(u, 0.34, v * 0.68), (u, 0.34, v * 0.95)], 0.34, 14, 'rubber', dk, dens=0.6); S.tube([(u, 0.34, v * 0.93), (u, 0.34, v * 0.965)], 0.18, 10, 'metal', 0xc6cad2, dens=0.5)
        for v in (-0.62, 0.62): S.box(2.13, v, 0.08, 0.34, 0.16, 0.58, 'light', 0xfff3d4, 0.0, glow=0.8); S.box(-2.13, v, 0.08, 0.34, 0.14, 0.6, 'light', 0xd8342c, 0.0, glow=0.3)
        S.box(2.12, 0, 0.12, 1.76, 0.16, 0.32, 'metal', 0xb9bdc6, 0.04); S.box(-2.12, 0, 0.12, 1.76, 0.16, 0.32, 'metal', 0xb9bdc6, 0.04); S.box(2.14, 0, 0.05, 0.8, 0.12, 0.6, 'metal', dk, 0.01)
        S.block(0, 0, 4.3, 1.9, 0.84, 0); S.block(-0.35, 0, 3.6 if van else 2.1, 1.6, 1.12 if van else 0.56, 0.84)
def barrier(S, x, z, rot=0, L=2.2, col=0xc6cad1, y=0): S.box(x, z, L, 0.62, 0.35, y, 'concrete', col, 0.05, rot, bottom=False); S.box(x, z, L, 0.34, 0.65, y + 0.33, 'concrete', col, 0.06, rot, bottom=False); S.block(x, z, L, 0.6, 0.98, y, rot)
def window_art(n=128, h=176, glass=(0x35506e, 0x6f97b8), frame=0xe9e6de, bars=1):
    p = art.Pic(n, h); p.rect(0, 0, n, h, art.C(frame), 4); p.grad(10, 10, n - 20, h - 24, art.C(glass[1]), art.C(glass[0]), 2); p.poly([(14, h - 60), (n * 0.62, 12), (n * 0.86, 12), (14, h - 24)], (255, 255, 255, 34)); 
    for i in range(1, bars + 1): p.rect(n * i / (bars + 1) - 3, 10, 6, h - 24, art.C(frame))
    p.rect(8, h * 0.42, n - 16, 6, art.C(frame)); p.rect(0, h - 13, n, 13, art.C(shade(frame, 0.2)), 2); return p.out()
def facade(S, p, q, h, col, win, y0=4.4, dx=2.6, dy=3.3, ww=1.45, wh=2.0, mat='brick', out=None, base=None, trim=0xd9d4c8, y=0):
    """tall house front from p to q that nobody can enter: windows in rows, ledges, roof edge"""
    L = math.dist(p, q); u = ((q[0] - p[0]) / L, (q[1] - p[1]) / L); r = rotd(*u); n = (-u[1], 0, u[0]); A = lambda s, o=0: (p[0] + u[0] * s + n[0] * o, p[1] + u[1] * s + n[2] * o); c = A(L / 2, -0.5)
    S.box(*c, L, 1.0, h, y, mat, col, 0.0, r, bottom=False, sides='nsew'); S.box(*A(L / 2, -0.4), L + 0.3, 1.3, 0.45, y + h, 'plaster', trim, 0.06, r); 
    if base is not None: S.box(*A(L / 2, -0.42), L, 1.0, y0 - 0.7, y, 'plaster', base, 0.0, r, bottom=False); S.box(*A(L / 2, -0.38), L + 0.1, 1.1, 0.3, y + y0 - 0.8, 'plaster', trim, 0.05, r)
    k = max(1, int((L - 0.8) / dx)); m = (L - (k - 1) * dx) / 2; j = 0
    while y0 + j * dy + wh + 0.5 < h:
        for i in range(k): e = A(m + i * dx, 0); S.decal(win, (e[0], y + y0 + j * dy + wh / 2, e[1]), ww, wh, n=n, up=(0, 1, 0), dens=0.3)
        j += 1
def vend(S, x, z, rot=0, c=0xa8342c, y=0):
    """drinks machine"""
    with place(S, x, z, rot, y): vend_(S, 0, 0, 0, c)
def vend_(S, x, z, rot, c):
    a = math.radians(rot); f = lambda u, o: (x + math.cos(a) * u + math.sin(a) * o, z - math.sin(a) * u + math.cos(a) * o); S.box(x, z, 1.15, 0.85, 2.05, 0, 'metal', c, 0.05, rot, bottom=False, solid=True); S.box(*f(-0.14, 0.43), 0.72, 0.04, 1.3, 0.55, 'light', 0xffe9b8, 0, rot, glow=0.6)
    for i in range(4):
        S.box(*f(-0.14, 0.47), 0.7, 0.07, 0.03, 0.62 + i * 0.3, 'metal', 0x2b2b2c, 0, rot)
        for j in range(5): S.cyl(*f(-0.42 + j * 0.14, 0.475), 0.045, 0.17, 0.65 + i * 0.3, 8, mat='paint', col=[0xd84a3a, 0x3f7ed0, 0x4fa85a, 0xe2a52c, 0xe8e4d8][(i + j) % 5], bev=0)
    S.box(*f(0.4, 0.44), 0.16, 0.04, 0.3, 1.2, 'metal', 0x2b2b2c, 0.01, rot); S.box(*f(-0.14, 0.44), 0.6, 0.04, 0.2, 0.2, 'metal', 0x2b2b2c, 0.01, rot)
def cabin(S, x, z, y, L=7.0, w=2.9, h=2.75, c=0xdfe3ea, tr=0x2f6fc0, front=1, door=0.0, rot=0, inside=True):   # site office you can walk into, long side along x, door on +z
    with place(S, x, z, rot, y):
        S.box(0, 0, L, w, 0.16, 0, 'metal', 0x24272d, 0.02, bottom=y > 0.1); S.block(0, 0, L, w, 0.16); S.box(0, 0, L - 0.3, w - 0.3, 0.03, 0.16, 'rubber', 0x59606c, 0, bottom=False)
        k = dict(mat='panel', col=c, frame=tr, fw=0.1, bev=0.02); dx = L / 2 + door
        wall(S, (-L / 2, w / 2 - 0.09), (L / 2, w / 2 - 0.09), h - 0.34, 0.16, 0.16, holes=[(dx - 0.65, dx + 0.65, 0, 2.15), (0.6, 2.2, 0.95, 1.95), (L - 2.2, L - 0.6, 0.95, 1.95)], **k); wall(S, (-L / 2, -w / 2 + 0.09), (L / 2, -w / 2 + 0.09), h - 0.34, 0.16, 0.16, holes=[(L / 2 - 1.1, L / 2 + 1.1, 0.95, 1.95)], **k)
        wall(S, (-L / 2 + 0.09, -w / 2 + 0.17), (-L / 2 + 0.09, w / 2 - 0.17), h - 0.34, 0.16, 0.16, **k); wall(S, (L / 2 - 0.09, -w / 2 + 0.17), (L / 2 - 0.09, w / 2 - 0.17), h - 0.34, 0.16, 0.16, holes=[(0.7, 1.9, 0, 2.15)] if front == 2 else (), **k)
        S.box(0, 0, L + 0.06, w + 0.06, 0.2, h - 0.2, 'metal', tr, 0.03, solid=True)
        for u in (-1, 1):
            for v in (-1, 1): S.box(u * (L / 2 - 0.06), v * (w / 2 - 0.06), 0.18, 0.18, h, 0, 'metal', tr, 0.02, bottom=False)
        S.box(-L / 2 + 1.5, -w / 2 + 0.6, 1.7, 0.7, 0.07, 0.95, 'wood', 0xcda56c, 0.02); [S.box(-L / 2 + 1.5 + e * 0.75, -w / 2 + 0.6, 0.07, 0.6, 0.8, 0.16, 'metal', 0x24272d, 0, bottom=False) for e in (1, -1)]; S.block(-L / 2 + 1.5, -w / 2 + 0.6, 1.7, 0.7, 0.86, 0.16)
        S.box(0, 0, 1.4, 0.2, 0.04, h - 0.24, 'light', 0xf6f8ff, 0, bottom=True, glow=1.8); S.lamp('area', (0, h - 0.3, 0), 46, 0xf0f4ff, 3.0, 0.4)
