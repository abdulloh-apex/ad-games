"""SCAFFOLD ZONE: a building site. A dark steel frame with blue floors and yellow stairs in the middle, stacked site cabins, giant pipes to run through, diggers, brick stacks and a tower crane."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build import *
LM, SPP = args(); S = Stage('scaffold', LM); S.dens = 0.95
STL, FLO, YEL, CON, DRT, WHT, BLU, ORG, PLY, BRK, DK2 = 0x2e3d52, 0x9ccfe6, 0xf3bd2b, 0xa9aeb8, 0xb08a5e, 0xdfe3ea, 0x2f6fc0, 0xe8792a, 0xcda56c, 0xb5573f, 0x24272d
W, D = 52, 56; q = np.random.default_rng(12)
S.image('ad', art.ad(384)); S.image('haz', art.hazard()); S.image('mark', crate_mark())
S.image('site', art.sign(560, 130, 'SCAFFOLD ZONE', art.C(YEL), 0x1d2b3d)); S.image('hat', art.sign(330, 130, 'HARD HATS ON', art.C(0xffffff), 0x2358a8)); S.image('lvl1', art.label('1', 200, 0xf3bd2b, 'black', 10)); S.image('lvl2', art.label('2', 200, 0xf3bd2b, 'black', 10))
S.image('win', window_art(180, 110, (0x2b4763, 0x6f9dc4), 0xe9ecf1, 1)); S.image('win2', window_art(glass=(0x3c5570, 0x86a9c8), frame=0xd8dce4))
def ibeam(p, q_, h=0.34, w=0.26, col=STL):   # steel beam between two points (x,y,z), level
    L = math.hypot(q_[0] - p[0], q_[2] - p[2]); r = rotd((q_[0] - p[0]) / L, (q_[2] - p[2]) / L); c = ((p[0] + q_[0]) / 2, (p[2] + q_[2]) / 2); y = p[1]
    S.box(*c, L, w, 0.06, y, 'metal', col, 0.0, r); S.box(*c, L, w * 0.3, h - 0.12, y + 0.06, 'metal', shade(col, -0.1), 0.0, r); S.box(*c, L, w, 0.06, y + h - 0.06, 'metal', col, 0.0, r)
def column(x, z, h, y=0, s=0.5): S.box(x, z, s, s, h, y, 'metal', STL, 0.04, solid=True, bottom=False); S.box(x, z, s + 0.3, s + 0.3, 0.12, y, 'metal', shade(STL, 0.12), 0.02, bottom=False)
def deck(x0, x1, z0, z1, y, t=0.2, c=FLO): S.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, t, y - t, 'panel', c, 0.03, solid=True)
def bricks(x, z, rot=0, h=1.1, y=0): pallet(S, x, z, rot, y); S.box(x, z, 1.15, 1.05, h, y + 0.14, 'brick', BRK, 0.02, rot, bottom=False); S.box(x, z, 1.17, 0.12, h + 0.02, y + 0.14, 'paint', 0xe8e3d6, 0.0, rot, bottom=False); S.block(x, z, 1.2, 1.1, h + 0.14, y, rot)
def bags(x, z, rot=0, n=3, y=0):
    pallet(S, x, z, rot, y)
    for j in range(n):
        for i in (-1, 1): a = math.radians(rot + (90 if j % 2 else 0)); S.puff(x + math.cos(a) * 0.29 * i, z - math.sin(a) * 0.29 * i, 0.54, 1.05, 0.26, y + 0.15 + j * 0.24, 0xc9ccd2 if (i + j) % 2 else 0xb9bdc6, 0.11, 0.03, rot=rot + (90 if j % 2 else 0), mat='fabric', lite=True)
    S.block(x, z, 1.15, 1.1, 0.15 + n * 0.25, y, rot)
def pipe(x, z, L=4.4, R=1.45, r=1.2, rot=0, y=-0.28, c=CON):
    with place(S, x, z, rot, 0):
        n = 20; A = [2 * math.pi * i / n for i in range(n + 1)]; pt = lambda a, k: (k * math.cos(a), y + R + k * math.sin(a))
        for k, sg in ((R, 1), (r, -1)):
            P = [[(pt(a, k)[0], pt(a, k)[1], e) for a in A] for e in (-L / 2, L / 2)]; ps = []
            for i in range(n):
                quad = [P[0][i], P[0][i + 1], P[1][i + 1], P[1][i]]; N = [V(math.cos(a), math.sin(a), 0) * sg for a in (A[i], A[i + 1], A[i + 1], A[i])]; st = [(k * A[i], 0), (k * A[i + 1], 0), (k * A[i + 1], L), (k * A[i], L)]
                if np.cross(V(*quad[1]) - V(*quad[0]), V(*quad[2]) - V(*quad[0])) @ (N[0] + N[1]) < 0: quad, N, st = quad[::-1], N[::-1], st[::-1]
                ps.append((np.array(quad), np.array(N), np.array(st, float), np.array(st, float)))
            S.chart('concrete', ps, c if sg > 0 else shade(c, -0.08))
        for e in (-1, 1):
            ps = []
            for i in range(n):
                quad = [(*pt(A[i], R), e * L / 2), (*pt(A[i + 1], R), e * L / 2), (*pt(A[i + 1], r), e * L / 2), (*pt(A[i], r), e * L / 2)]; 
                if e < 0: quad = quad[::-1]
                qq = np.array(quad); ps.append((qq, np.repeat(V(0, 0, e)[None], 4, 0), qq[:, :2], qq[:, :2]))
            S.chart('concrete', ps, shade(c, 0.1)); S.box(0, e * (L / 2 - 0.2), 0.01, 0.01, 0.01, 0, 'concrete', c, 0) if False else None
        for s in (1, -1): S.block(s * (r + 0.05), 0, 0.3, L, 1.75, 0); S.hull([(s * (r + 0.1), L / 2), (s * 0.7, L / 2), (s * 0.7, -L / 2), (s * (r + 0.1), -L / 2)], y + R + 0.86, y + R + 1.1)
        S.block(0, 0, 1.7, L, 0.3, y + 2 * R - 0.32)
        S.tube([(-0.5, 0.06, L / 2 - 0.6), (0.5, 0.06, L / 2 - 0.6)], 0.01, 3) if False else None
def digger(x, z, rot=0, c=YEL, reach=1.0):
    with place(S, x, z, rot):
        for v in (-1, 1):
            S.extrude([(-1.75, 0.12), (-1.45, 0), (1.45, 0), (1.75, 0.12), (1.85, 0.42), (1.6, 0.78), (-1.6, 0.78), (-1.85, 0.42)], 'x' if False else 'z', v * 1.05 - 0.28, v * 1.05 + 0.28, 'rubber', DK2)
            for i in range(5): S.tube([(-1.3 + i * 0.65, 0.36, v * 1.34), (-1.3 + i * 0.65, 0.36, v * 1.38)], 0.24, 12, 'metal', 0x6d727c)
        S.box(0, 0, 1.6, 1.7, 0.4, 0.4, 'metal', DK2, 0.05); S.cyl(0, 0, 0.75, 0.2, 0.78, 18, mat='metal', col=DK2)
        S.box(-0.35, 0, 3.2, 2.2, 0.55, 0.96, 'metal', c, 0.1); S.box(-1.2, 0, 1.5, 2.16, 0.75, 1.5, 'metal', c, 0.14); S.box(-1.97, 0, 0.12, 1.7, 0.7, 1.05, 'metal', DK2, 0.03); [S.box(-1.2 + i * 0.22, 1.09, 0.1, 0.03, 0.4, 1.68, 'metal', DK2, 0) for i in range(4)]
        S.box(0.45, 0.62, 1.5, 0.92, 1.55, 1.5, 'metal', c, 0.08); S.box(0.5, 0.62, 1.56, 0.76, 0.86, 2.02, 'metal', 0x24364a, 0.03); S.box(0.47, 0.62, 1.2, 0.98, 0.86, 2.02, 'metal', 0x24364a, 0.03); S.box(0.45, 0.62, 1.62, 1.02, 0.12, 3.02, 'metal', shade(c, -0.1), 0.04)
        for u in (-0.2, 1.1): S.box(u, 0.62, 0.1, 1.0, 1.5, 1.54, 'metal', c, 0.02)
        k = reach; arm = [(1.0, 1.35), (1.25, 1.2), (3.3 * k, 3.5), (4.5 * k, 3.35), (4.55 * k, 3.75), (3.2 * k, 4.0), (0.95, 1.9)]; S.extrude(arm, 'z', -0.62, -0.28, 'metal', c); st_ = [(4.3 * k, 3.65), (4.7 * k, 3.6), (4.95 * k, 1.15), (4.7 * k, 1.1)]; S.extrude(st_, 'z', -0.58, -0.32, 'metal', c); S.tube([(1.9, 1.95, -0.45), (3.15 * k, 3.3, -0.45)], 0.07, 8, 'metal', 0xc6cad2); S.tube([(3.4 * k, 4.02, -0.45), (4.55 * k, 3.75, -0.45)], 0.07, 8, 'metal', 0xc6cad2)
        S.extrude([(4.6 * k, 1.25), (5.1 * k, 1.2), (5.25 * k, 0.55), (4.75 * k, 0.08), (4.1 * k, 0.2), (4.35 * k, 0.55)], 'z', -1.0, 0.1, 'metal', DK2); [S.box(4.1 * k, -0.9 + i * 0.3, 0.24, 0.1, 0.08, 0.13, 'metal', 0xc6cad2, 0) for i in range(4)]
        S.block(0, 0, 3.7, 2.7, 0.98); S.block(-0.35, 0, 3.2, 2.2, 0.55, 0.96); S.block(-1.2, 0, 1.5, 2.16, 0.78, 1.5); S.block(0.45, 0.62, 1.6, 1.0, 1.65, 1.5); S.block(4.7 * k, -0.45, 1.1, 1.1, 1.25); S.block(4.65 * k, -0.45, 0.6, 0.4, 2.4, 1.2)
def cabin(x, z, y, L=7.0, w=2.9, h=2.75, c=WHT, tr=BLU, front=1, door=0.0, rot=0, inside=True):   # site office you can walk into, long side along x, door on +z
    with place(S, x, z, rot, y):
        S.box(0, 0, L, w, 0.16, 0, 'metal', DK2, 0.02, bottom=y > 0.1); S.block(0, 0, L, w, 0.16); S.box(0, 0, L - 0.3, w - 0.3, 0.03, 0.16, 'rubber', 0x59606c, 0, bottom=False)
        k = dict(mat='panel', col=c, frame=tr, fw=0.1, bev=0.02); dx = L / 2 + door
        wall(S, (-L / 2, w / 2 - 0.09), (L / 2, w / 2 - 0.09), h - 0.34, 0.16, 0.16, holes=[(dx - 0.65, dx + 0.65, 0, 2.15), (0.6, 2.2, 0.95, 1.95), (L - 2.2, L - 0.6, 0.95, 1.95)], **k); wall(S, (-L / 2, -w / 2 + 0.09), (L / 2, -w / 2 + 0.09), h - 0.34, 0.16, 0.16, holes=[(L / 2 - 1.1, L / 2 + 1.1, 0.95, 1.95)], **k)
        wall(S, (-L / 2 + 0.09, -w / 2 + 0.17), (-L / 2 + 0.09, w / 2 - 0.17), h - 0.34, 0.16, 0.16, **k); wall(S, (L / 2 - 0.09, -w / 2 + 0.17), (L / 2 - 0.09, w / 2 - 0.17), h - 0.34, 0.16, 0.16, holes=[(0.7, 1.9, 0, 2.15)] if front == 2 else (), **k)
        S.box(0, 0, L + 0.06, w + 0.06, 0.2, h - 0.2, 'metal', tr, 0.03, solid=True)
        for u in (-1, 1):
            for v in (-1, 1): S.box(u * (L / 2 - 0.06), v * (w / 2 - 0.06), 0.18, 0.18, h, 0, 'metal', tr, 0.02, bottom=False)
        S.box(-L / 2 + 1.5, -w / 2 + 0.6, 1.7, 0.7, 0.07, 0.95, 'wood', PLY, 0.02); [S.box(-L / 2 + 1.5 + e * 0.75, -w / 2 + 0.6, 0.07, 0.6, 0.8, 0.16, 'metal', DK2, 0, bottom=False) for e in (1, -1)]; S.block(-L / 2 + 1.5, -w / 2 + 0.6, 1.7, 0.7, 0.86, 0.16)
        S.box(0, 0, 1.4, 0.2, 0.04, h - 0.24, 'light', 0xf6f8ff, 0, bottom=True, glow=1.8); S.lamp('area', (0, h - 0.3, 0), 46, 0xf0f4ff, 3.0, 0.4)
# ------------------------------------------------ ground: packed sand with a concrete pad
S.dens = 0.8; ground(S, W, D, 'sand', DRT, 13, 0.02); S.box(0, 0, 18, 17, 0.05, 0, 'concrete', CON, 0.02, bottom=False)
with twin(S):
    for x, z, w, d, r in ((8, 17, 7, 3.2, 14), (-14, 20, 6, 4, -20), (18, 4, 6, 3, 8)): S.prism([(x + w / 2 * math.cos(t) * q.uniform(0.8, 1.1), z + d / 2 * math.sin(t) * q.uniform(0.8, 1.1)) for t in np.linspace(0, 2 * math.pi, 13)[:-1]], 0, 0.012, 'dirt', shade(DRT, -0.2), 0.0, bottom=False)
    S.decal('haz', (0, 0.05, 8.3), 17.6, 0.36)
# ------------------------------------------------ steel frame: three storeys, blue floors, yellow stairs
S.dens = 1.0; F1, F2, F3 = 3.4, 6.8, 10.2; X = [-7.4, -2.6, 2.6, 7.4]; Z = [-6.8, 0, 6.8]
for x in X:
    for z in Z: column(x, z, F3 if not (abs(x) > 5 and abs(z) > 5 and x * z < 0) else F2 + 1.6)
for y in (F1, F2):
    for z in Z: ibeam((X[0], y - 0.54, z), (X[3], y - 0.54, z))
    for x in X: ibeam((x, y - 0.54, Z[0]), (x, y - 0.54, Z[2]))
for z in Z: ibeam((X[1], F3 - 0.3, z), (X[2], F3 - 0.3, z))
ibeam((X[0], F3 - 0.3, -6.8), (X[3], F3 - 0.3, -6.8)) if False else None
# floor 1: an open ring around the well; floor 2: two halves joined by planks
deck(-7.8, 7.8, 2.9, 7.2, F1) if False else None
with twin(S):
    deck(-7.8, 3.9, 2.6, 7.2, F1); deck(5.7, 7.8, 2.6, 7.2, F1); deck(3.9, 5.7, 6.4, 7.2, F1); deck(2.8, 7.8, -2.6, 2.6, F1) if False else deck(2.8, 7.8, -0.2, 2.6, F1)
    deck(2.8, 7.8, -2.6, -0.2, F1)
    # stairs up to floor 1 (outside) and to floor 2
    stairs(S, 4.8, 2.6 + 0.35, 1.6, 6.9, F1, '+z', 0, 'metal', YEL, side=shade(YEL, -0.18), side_w=0.1, n=14)
    deck(-7.8, -0.4, 0.6, 7.2, F2); stairs(S, 3.2, 5.6, 7.2, 1.5, F2 - F1, '-x', F1, 'metal', YEL, side=shade(YEL, -0.18), side_w=0.1, n=14)
    rail(S, [(3.6, 7.05), (-7.65, 7.05), (-7.65, 3.0)], F1, 1.0, YEL, 0.03, bars=1); rail(S, [(7.65, 7.05), (7.65, 0.2)], F1, 1.0, YEL, 0.03); rail(S, [(-3.0, 2.72), (2.7, 2.72)], F1, 1.0, YEL, 0.03) ; rail(S, [(-7.65, 0.8), (-7.65, 7.05), (-1.2, 7.05)], F2, 1.0, YEL, 0.03)
    S.decal('lvl1', (7.13, 1.9, 6.8), 0.9, n=(-1, 0, 0), up=(0, 1, 0)) if False else None; S.decal('lvl1', (-7.4, F1 + 1.5, 6.54), 0.42, n=(0, 0, -1), up=(0, 1, 0)); S.decal('lvl2', (-2.6, F2 + 1.5, 6.54), 0.42, n=(0, 0, -1), up=(0, 1, 0))
    crate(S, -6.4, 4.4, 1.2, F1, 8, mark='mark'); bricks(-1.0, 5.6, 6, 0.9, F1); barrel(S, 6.8, 5.8, ORG, F1); crate(S, -5.6, 5.4, 1.3, F2, -12, mark='mark'); bags(-2.0, 2.0, 4, 3, F2)
    for i in range(6): S.tube([(-0.2 + i * 0.16, F2 + 0.06, 0.8), (-0.2 + i * 0.16, F2 + 0.06, 6.8)], 0.035, 5, 'metal', 0x8a4a34, dens=0.3) if False else None
    # ground floor cover
    S.box(-4.9, 3.4, 3.4, 0.4, 2.0, 0.05, 'brick', BRK, 0.0, solid=True, bottom=False); S.box(-6.0, 3.4, 1.2, 0.4, 0.7, 2.05, 'brick', BRK, 0.0, solid=True); bricks(-3.6, 1.7, -8, 1.1, 0.05); bags(6.4, 4.8, 10, 4, 0.05); S.box(1.2, 5.4, 2.4, 0.18, 1.35, 0.05, 'wood', PLY, 0.01, 4, solid=True, bottom=False)
    for x, z in ((-5, 4.8), (5, 4.8)): S.box(x, z, 1.6, 0.2, 0.08, F1 - 0.42, 'metal', DK2, 0.02); S.box(x, z, 1.5, 0.12, 0.03, F1 - 0.45, 'light', 0xfff3d8, 0, bottom=True, glow=2)
deck(-0.4, 0.4, -0.6, 0.6, F2) if False else S.box(0, 0, 1.4, 1.5, 0.1, F2 - 0.1, 'wood', PLY, 0.01, solid=True)
S.box(0, 0, 1.9, 1.9, 1.15, 0.05, 'concrete', CON, 0.06, solid=True, bottom=False); S.decal('haz', (0, 0.9, 0.952), 1.8, 0.24, n=(0, 0, 1), up=(0, 1, 0)); S.decal('haz', (0, 0.9, -0.952), 1.8, 0.24, n=(0, 0, -1), up=(0, 1, 0)); [S.tube([(a, 1.1, b), (a, 1.9 + 0.15 * (i % 2), b)], 0.035, 5, 'metal', 0x8a4a34) for i, (a, b) in enumerate(((-0.6, -0.6), (-0.6, 0.6), (0.6, -0.6), (0.6, 0.6), (0, 0.6), (0, -0.6)))]
# ------------------------------------------------ half of the site
with twin(S):
    # cabins: one on the ground, one on top, yellow stairs
    cabin(19.4, 18.8, 0, 7.6, 3.1, front=1, door=0.4, rot=-90); cabin(21.4, 11.2, 0, 7.0, 3.0, c=0xd6dae2, tr=ORG, rot=-90) ; cabin(19.8, 18.8, 2.76, 7.6, 3.1, c=0xe6e2d8, tr=0x3a8f6a, door=-0.6, rot=-90)
    S.box(17.2, 17.6, 1.5, 6.0, 0.16, 2.76 - 0.02, 'metal', shade(STL, 0.3), 0.02, solid=True); [S.box(16.6, z, 0.16, 0.16, 2.74, 0, 'metal', STL, 0.0, solid=True, bottom=False) for z in (14.8, 20.4)]; stairs(S, 17.2, 11.6, 1.4, 6.0, 2.9, '+z', 0, 'metal', YEL, side=shade(YEL, -0.18), side_w=0.1, n=12); rail(S, [(16.5, 14.7), (16.5, 20.5), (17.8, 20.5)], 2.9, 1.0, YEL, 0.03)
    S.box(21.4, 11.2, 0.01, 0.01, 0.01, 0, 'metal', STL, 0) ; bags(21.6, 10.0, 3, 3, 2.76); crate(S, 21.2, 12.8, 1.1, 2.76, 12, mark='mark')
    # pipes
    pipe(-19.4, 12.4, 5.2, rot=8); pipe(-16.2, 13.2, 4.6, rot=8); pipe(-17.8, 12.9, 4.6, rot=8, y=2.05); pipe(-10.6, 6.6 + 3.6, 4.2, rot=72)
    digger(-12.8, 18.6, 28, YEL); digger(12.2, 5.4, 197, ORG, 0.92)
    # sand heaps
    for x, z, r, h in ((-21.4, 19.6, 3.2, 1.9), (-23.4, 5.2, 2.4, 1.5), (-22.8, 22.8, 2.4, 1.3)): S.lathe(x, z, [(r, -0.05), (r * 0.82, h * 0.3), (r * 0.52, h * 0.72), (r * 0.2, h * 0.97), (0, h)], 16, 'sand', shade(DRT, 0.12)); [S.hull([(x + r * k * math.cos(math.pi * i / 6), z + r * k * math.sin(math.pi * i / 6)) for i in range(12)], 0, h * hh) for k, hh in ((0.9, 0.22), (0.7, 0.5), (0.48, 0.74), (0.24, 0.95))]
    # stacks and barriers in the lanes
    bricks(4.6, 11.0, 12); bricks(5.9, 11.6, -4, 1.1); bricks(5.2, 11.3, 20, 0.8, 1.24); bags(-4.4, 12.4, 14, 4); bags(-5.9, 12.0, -6, 3); crate(S, 9.8, 13.6, 1.5, 0, 10, mark='mark'); crate(S, 10.9, 14.7, 1.15, 0, -14, mark='mark'); crate(S, -7.6, 16.4, 1.4, 0, 18, mark='mark')
    for x, z, r in ((1.6, 15.2, 4), (-1.2, 18.6, -8), (7.8, 20.4, 60), (-6.2, 22.2, -14), (13.2, 10.6, 86)): barrier(S, x, z, r, 2.4, 0xd8dbe2 if r != 60 else 0xe88a3c)
    for x, z in ((3.4, 14.6), (-3.2, 17.8), (0.4, 21.4), (9.0, 18.6), (-9.6, 13.0), (14.4, 8.0)): cone(S, x, z)
    # plywood walls near the start
    for x, z, r, w in ((-4.6, 24.0, 5, 3.6), (4.4, 23.4, -6, 3.6)): S.box(x, z, w, 0.14, 2.1, 0, 'wood', PLY, 0.01, r, solid=True, bottom=False); [S.box(x + e * w * 0.36 * math.cos(math.radians(r)), z + 0.13 - e * w * 0.36 * math.sin(math.radians(r)), 0.12, 0.12, 2.25, 0, 'wood', shade(PLY, -0.25), 0.01, r, bottom=False) for e in (1, -1)]
    # skip
    with place(S, 13.0, 23.0, 12):
        S.extrude([(-2.0, 0.12), (2.0, 0.12), (2.5, 1.35), (-2.5, 1.35)], 'z', -0.95, 0.95, 'metal', 0x2f8f6a); S.box(0, 0, 4.7, 1.7, 0.05, 1.32, 'dirt', 0x7a5f45, 0); S.block(0, 0, 4.6, 1.9, 1.35); [S.box(-1.6 + i * 1.6, 0.98, 0.14, 0.08, 1.1, 0.2, 'metal', shade(0x2f8f6a, -0.15), 0) for i in range(3)]; S.box(-0.8, 0.2, 1.5, 0.2, 0.2, 1.36, 'wood', PLY, 0.01, 20); S.box(0.7, -0.3, 1.2, 0.8, 0.3, 1.34, 'concrete', CON, 0.03, -14)
    for i in range(5): S.tube([(-13.0 + i * 0.0, 0.12 + (i // 3) * 0.2, 23.6 + (i % 3) * 0.24 + (i // 3) * 0.12), (-8.4, 0.12 + (i // 3) * 0.2, 23.6 + (i % 3) * 0.24 + (i // 3) * 0.12)], 0.11, 8, 'metal', 0x9aa1ad)
    S.block(-10.7, 23.9, 4.6, 0.8, 0.46)
    # hoarding all around
    for i in range(20): x = -24.7 + i * 2.6; c = (BLU, WHT)[(i // 2) % 2]; S.box(x, 28.2, 2.56, 0.12, 2.7, 0, 'panel', c, 0.02, bottom=False, dens=0.5); 
    for i in range(22): z = -27.3 + i * 2.6; c = (BLU, WHT)[(i // 2) % 2]; S.box(26.2, z, 0.12, 2.56, 2.7, 0, 'panel', c, 0.02, bottom=False, dens=0.5)
    S.box(0, 28.2, 52.6, 0.2, 0.14, 2.7, 'metal', STL, 0.03, dens=0.4); S.box(26.2, 0, 0.2, 56.6, 0.14, 2.7, 'metal', STL, 0.03, dens=0.4)
    S.box(0, 28.0, 6.4, 0.2, 1.5, 2.9, 'metal', 0x1d2b3d, 0.04); S.decal('site', (0, 3.65, 27.89), 6.0, n=(0, 0, -1), up=(0, 1, 0), glow=0.3); S.decal('hat', (11.0, 1.7, 28.12), 2.2, n=(0, 0, -1), up=(0, 1, 0)); S.decal('ad', (-7.6, 1.5, 28.13), 1.6, n=(0, 0, -1), up=(0, 1, 0), col=0x0c0d10)
    lamp_post(S, -24.6, 26.4, 5.8, 1.0); lamp_post(S, 24.8, 26.6, 5.8, -1.0)
fence(S, W, D, 20)
# ------------------------------------------------ tower crane beside the frame
S.dens = 0.3; cx, cz, CH = 28.8, -6.0, 26.0
for a, b in ((1, 1), (1, -1), (-1, 1), (-1, -1)): S.tube([(cx + a * 0.8, 0, cz + b * 0.8), (cx + a * 0.8, CH, cz + b * 0.8)], 0.11, 4, 'metal', YEL, caps=False)
for i in range(13):
    y = i * 2.0
    for (a, b), (c, d) in (((1, 1), (1, -1)), ((1, -1), (-1, -1)), ((-1, -1), (-1, 1)), ((-1, 1), (1, 1))): S.tube([(cx + a * 0.8, y, cz + b * 0.8), (cx + c * 0.8, y + 2.0, cz + d * 0.8)], 0.05, 3, 'metal', YEL, caps=False)
S.box(cx, cz, 2.4, 2.4, 0.6, CH, 'metal', DK2, 0.05); S.box(cx - 1.6, cz + 1.4, 1.6, 1.5, 1.8, CH + 0.4, 'metal', WHT, 0.08)
ja = math.radians(168); ju, jv = math.cos(ja), math.sin(ja)
for off, yy in ((-0.6, 0), (0.6, 0), (0, 1.2)): S.tube([(cx - ju * 10 - jv * off, CH + 1.2 + yy, cz - jv * 10 + ju * off), (cx + ju * 34 - jv * off, CH + 1.2 + yy, cz + jv * 34 + ju * off)], 0.09, 4, 'metal', YEL)
for i in range(29): t = -10 + i * 1.5; [S.tube([(cx + ju * t - jv * o, CH + 1.2, cz + jv * t + ju * o), (cx + ju * (t + 0.75), CH + 2.4, cz + jv * (t + 0.75)), (cx + ju * (t + 1.5) - jv * o, CH + 1.2, cz + jv * (t + 1.5) + ju * o)], 0.045, 3, 'metal', YEL, caps=False) for o in (0.6, -0.6)]
S.box(cx - ju * 9, cz - jv * 9, 2.4, 1.8, 2.4, CH - 0.8, 'concrete', CON, 0.08, 12); S.tube([(cx, CH + 0.6, cz), (cx, CH + 6.0, cz)], 0.16, 4, 'metal', YEL); [S.tube([(cx, CH + 6.0, cz), (cx + ju * t, CH + 2.4, cz + jv * t)], 0.035, 3, 'metal', DK2, caps=False) for t in (-9, 14, 28)]
lx, lz = cx + ju * 27, cz + jv * 27; S.tube([(lx, CH + 1.1, lz), (lx, 15.6, lz)], 0.03, 3, 'metal', DK2, caps=False); [S.tube([(lx, 15.6, lz), (lx + e * 2.2, 13.9, lz)], 0.025, 3, 'metal', DK2, caps=False) for e in (1, -1)]; ibeam((lx - 3.2, 13.5, lz), (lx + 3.2, 13.5, lz), 0.44, 0.36, 0xc2503a)
# ------------------------------------------------ city outside, two frames under construction
S.dens = 0.1
for x, z, n in ((-44, -24, 6), (40, 40, 7)):
    for f in range(n):
        S.box(x, z, 15, 13, 0.4, f * 3.6 + 3.2, 'concrete', 0xb4bac4, 0, dens=0.08)
        for a in (-6.8, 0, 6.8):
            for b in (-5.8, 5.8): S.box(x + a, z + b, 0.8, 0.8, 3.4, f * 3.6 - 0.2, 'concrete', 0x9aa2ae, 0, dens=0.06, bottom=False)
S.ring(0, 0, -0.04, 27, 120, 30, 'concrete', 0x9aa0a8, dens=0.05)
S.layer = 'far'; towers(S, 17, 30, 66, 140, [0xa9c2dd, 0xc0d2e6, 0x96b2d0, 0xd2deeb], 14, 58, y=-1); S.layer = 'main'
S.lamp('sun', (0, 30, 0), 3.1, 0xffedd0, dir=(-0.6, -1, 0.45), angle=0.9)
if __name__ == '__main__': run(S, (0x78b0ee, 0xf0f2f6, 1.15), SPP)
