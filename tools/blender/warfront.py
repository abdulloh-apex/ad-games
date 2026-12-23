"""WARFRONT: a toy-soldier battlefield. Zig-zag trenches behind earth banks and sandbags, a bombed brick house in the middle, a concrete bunker, a wooden watch tower, a wrecked tank and hedgehogs."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build import *
LM, SPP = args(); S = Stage('warfront', LM); S.dens = 0.85
GRS, DRT, DR2, WOD, WDK, SBG, CON, BRK, STL, OLV, OL2, TAN = 0x86ab55, 0xb58d62, 0x99734d, 0xa87f52, 0x6c4c33, 0xdcc491, 0xb0b0ac, 0xb8634a, 0x4a505a, 0x6f8a4a, 0x56703a, 0xd2b783
W, D = 60, 60; q = np.random.default_rng(77)
S.image('ad', art.ad(384)); S.image('mark', crate_mark()); S.image('sign', art.sign(480, 130, 'WARFRONT', (240, 214, 150, 255), 0x3f4a2c))
def star(c): p = art.Pic(200, 200); p.poly([(100 + 90 * (1 if i % 2 == 0 else 0.42) * math.sin(math.pi * i / 5), 104 - 90 * (1 if i % 2 == 0 else 0.42) * math.cos(math.pi * i / 5)) for i in range(10)], c); return p.out()
S.image('star', star((244, 240, 224, 235)))
def bank(x0, x1, z0, z1, h=1.45, wood='ns'):   # earth bank with a grass lid and a plank wall on the trench side
    x, z, w, d = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0; S.box(x, z, w, d, h - 0.2, 0, 'dirt', DR2, 0.0, bottom=False); S.box(x, z, w + 0.14, d + 0.14, 0.26, h - 0.24, 'grass', GRS, 0.1); S.block(x, z, w, d, h)
    for k, zz in (('s', z1), ('n', z0)):
        if k not in wood: continue
        sg = 1 if k == 's' else -1; n = int(w / 0.34)
        for i in range(n): S.box(x0 + (i + 0.5) * w / n, zz + sg * 0.05, w / n * 0.93, 0.08, h - 0.22 - 0.09 * ((i * 7) % 3), 0, 'wood', shade(WOD, 0.07 * ((i * 5) % 3) - 0.07), 0.0, bottom=False, dens=0.5)
        S.box(x, zz + sg * 0.11, w, 0.07, 0.14, h * 0.55, 'wood', WDK, 0.0)
def bags(p, q_, rows=2, y=0.0, solid=True):   # sandbag wall
    L = math.dist(p, q_); u = ((q_[0] - p[0]) / L, (q_[1] - p[1]) / L); r = rotd(*u); n = max(1, round(L / 0.78)); c = ((p[0] + q_[0]) / 2, (p[1] + q_[1]) / 2)
    for j in range(rows):
        m = n - (j % 2)
        for i in range(m): t = (i + 0.5 + 0.5 * (j % 2)) * L / n; S.puff(p[0] + u[0] * t, p[1] + u[1] * t, 0.8, 0.46, 0.3, y + j * 0.27, shade(SBG, 0.06 * ((i * 3 + j) % 3) - 0.06), 0.13, 0.03, rot=r, mat='fabric', lite=True, dens=0.55)
    if solid: S.block(*c, L, 0.46, rows * 0.27 + 0.04, y, r)
def hedgehog(x, z, k=1.0, rot=0):
    with place(S, x, z, rot):
        for a, b in (((-0.8, 0.0, -0.45), (0.8, 1.35, 0.45)), ((0.8, 0.0, -0.45), (-0.8, 1.35, 0.45)), ((0, 0.0, 0.95), (0, 1.35, -0.95))): S.tube([tuple(v * k for v in a), tuple(v * k for v in b)], 0.12 * k, 4, 'metal', STL)
        S.block(0, 0, 1.3 * k, 1.1 * k, 1.1 * k)
def crater(x, z, r): n = 16; pr = [(1.35, 0.0), (1.12, 0.2), (0.95, 0.26), (0.78, 0.1), (0.55, 0.03), (0.0, 0.02)]; S.grid([[(x + r * k * math.cos(2 * math.pi * i / n) * (1 + 0.05 * math.sin(3 * i)), y, z + r * k * math.sin(2 * math.pi * i / n)) for i in range(n, -1, -1)] for k, y in pr], 'dirt', shade(DR2, -0.08), out=(0, 1, 0))
def stump(x, z, h=2.6, s=0): S.lathe(x, z, [(0.42, -0.1), (0.27, 0.35), (0.22, h * 0.8)], 9, 'wood', 0x6a5444); S.lathe(x, z, [(0.22, h * 0.8), (0.12, h), (0, h * 0.86)], 7, 'wood', 0x8a6f56); S.tube([(x, h * 0.55, z), (x + 0.6 * math.cos(s), h * 0.85, z + 0.6 * math.sin(s))], 0.09, 6, 'wood', 0x6a5444, r_end=0.03); S.block(x, z, 0.45, 0.45, h * 0.9)
def tank(x, z, rot=0, c=OLV, burn=True):
    with place(S, x, z, rot):
        for v in (-1, 1):
            S.extrude([(-2.7, 0.5), (-2.2, 0.06), (2.1, 0.06), (2.75, 0.62), (2.5, 1.06), (-2.5, 1.06)], 'z', v * 1.32 - 0.34, v * 1.32 + 0.34, 'rubber', 0x2f3238)
            for i in range(6): S.tube([(-1.95 + i * 0.76, 0.5, v * 1.67), (-1.95 + i * 0.76, 0.5, v * 1.72)], 0.34, 14, 'metal', shade(c, -0.1)); S.tube([(-1.95 + i * 0.76, 0.5, v * 1.7), (-1.95 + i * 0.76, 0.5, v * 1.76)], 0.13, 8, 'metal', STL)
            S.box(0, v * 1.38, 5.2, 0.86, 0.08, 1.08, 'metal', shade(c, 0.05), 0.02)
        S.extrude([(-2.5, 0.55), (2.3, 0.55), (2.75, 0.95), (1.7, 1.5), (-2.3, 1.5), (-2.6, 1.1)], 'z', -1.02, 1.02, 'metal', c); S.box(-0.4, 0, 3.6, 2.5, 0.42, 1.12, 'metal', c, 0.08)
        S.prism([(-1.75, 0.7), (-1.1, 1.05), (0.6, 1.0), (1.25, 0.45), (1.25, -0.45), (0.6, -1.0), (-1.1, -1.05), (-1.75, -0.7)], 1.52, 2.28, 'metal', shade(c, 0.06), 0.06, scale1=0.84, c=(-0.2, 0)); S.tube([(1.0, 1.95, 0), (1.5, 1.98, 0)], 0.26, 12, 'metal', shade(c, -0.12)); S.tube([(1.3, 1.97, 0), (3.6, 2.12, 0)], 0.1, 10, 'metal', shade(c, -0.05)); S.tube([(3.5, 2.11, 0), (3.95, 2.14, 0)], 0.15, 10, 'metal', shade(c, -0.2))
        S.cyl(-0.7, 0.35, 0.4, 0.2, 2.26, 14, mat='metal', col=shade(c, -0.1), bev=0.03); S.box(-0.7, -0.45, 0.8, 0.5, 0.12, 2.26, 'metal', shade(c, -0.1), 0.02); S.box(-2.45, 0.55, 0.4, 0.8, 0.4, 1.5, 'wood', WOD, 0.02); S.tube([(-2.4, 1.72, -0.9), (-2.4, 1.72, -0.1)], 0.2, 10, 'fabric', TAN)
        for v in (-1, 1): S.decal('star', (-0.45, 1.88, v * 0.985), 0.62, n=(0, 0.16, v), up=(0, 1, 0)); S.box(2.3, v * 0.7, 0.12, 0.22, 0.16, 1.14, 'light', 0xfff0c8, 0, glow=0.4)
        S.block(0, 0, 5.2, 3.3, 1.14); S.block(-0.4, 0, 3.8, 2.5, 0.42, 1.12); S.block(-0.25, 0, 2.6, 1.9, 0.78, 1.52); S.block(2.6, 0, 2.4, 0.26, 0.28, 1.9)
def tent(x, z, rot=0, c=OLV):
    with place(S, x, z, rot):
        for s in (1, -1): S.grid([[(u, 0.02, s * 2.1) for u in (-2.6, 0, 2.6)], [(u, 1.15, s * 1.45) for u in (-2.6, 0, 2.6)], [(u, 2.6 - 0.08 * (u == 0), 0) for u in (-2.6, 0, 2.6)]], 'fabric', c, out=(0, 0.4, s), double=True); S.hull([(-2.6, s * 2.1), (2.6, s * 2.1), (2.6, s * 1.75), (-2.6, s * 1.75)], 0, 0.7); S.hull([(-2.6, s * 1.75), (2.6, s * 1.75), (2.6, s * 1.15), (-2.6, s * 1.15)], 0, 1.55) if False else S.block(0, s * 1.55, 5.2, 0.3, 1.25)
        S.block(0, 0, 5.2, 1.6, 0.3, 2.2); [S.tube([(u, 0, 0), (u, 2.62, 0)], 0.05, 6, 'wood', WDK) for u in (-2.55, 2.55)]; S.box(-0.9, 0.9, 1.8, 0.7, 0.36, 0, 'fabric', TAN, 0.06, bottom=False); S.box(1.3, -0.9, 0.9, 0.7, 0.5, 0, 'wood', WOD, 0.02, bottom=False, solid=True)
# ------------------------------------------------ ground
S.dens = 0.75; ground(S, W, D, 'dirt', DRT, 10, 0.035)
r = np.random.default_rng(6)
for i in range(46):
    x, z, a = r.uniform(-29, 29), r.uniform(-10, 10), r.uniform(1.2, 3.4)
    if math.hypot(x, z * 1.2) < 8.5: continue
    P = [(x + a * (1 + 0.12 * math.sin(3 * t + i)) * math.cos(t), z + a * 0.7 * (1 + 0.1 * math.cos(2 * t + i)) * math.sin(t)) for t in np.linspace(2 * math.pi, 0, 13)[:-1]]; S.prism(P, 0, 0.018 + 0.002 * (i % 9), 'grass', shade(GRS, r.uniform(-0.08, 0.04)), 0.0, bottom=False, dens=0.7)
for x, z, a in ((-9.5, 6.4, 1.5), (9.8, -6.0, 1.6), (-17.6, -5.2, 1.9), (17.0, 5.6, 1.8), (-22.6, 2.4, 1.4), (23.0, -2.0, 1.4), (7.4, 8.0, 1.2), (-7.0, -8.2, 1.2), (-13.4, 1.0, 1.2), (13.6, -0.6, 1.3)): crater(x, z, a)
# ------------------------------------------------ bombed house in the middle
S.dens = 1.0; bk = dict(mat='brick', col=BRK, bev=0.0, frame=0xd8cdb4, fw=0.16); T = 0.42; H1 = 3.1
S.box(0, 0, 13.2, 10.2, 0.14, 0, 'concrete', shade(CON, -0.05), 0.02, solid=True, bottom=False)
def ragged(p, q_, hs, y):   # broken top of a wall: columns of different height
    L = math.dist(p, q_); u = ((q_[0] - p[0]) / L, (q_[1] - p[1]) / L); n = len(hs); r_ = rotd(*u)
    for i, h in enumerate(hs):
        if h > 0.05: c = (p[0] + u[0] * L * (i + 0.5) / n, p[1] + u[1] * L * (i + 0.5) / n); S.box(*c, L / n, T, h, y, 'brick', shade(BRK, 0.0), 0.0, r_); S.block(*c, L / n, T, h, y, r_)
with twin(S):
    wall(S, (-6.3, 4.8), (1.4, 4.8), H1, T, 0.14, holes=[(1.2, 2.9, 0.95, 2.35), (4.4, 6.0, 0, 2.4)], **bk); ragged((1.4, 4.8), (6.3, 4.8), [2.4, 1.7, 1.1, 0.75, 0.95, 1.3, 0.6], 0.14)
    wall(S, (6.3, 0.2), (6.3, 4.6), 1.35, T, 0.14, **bk); ragged((6.3, 0.2), (6.3, 4.6), [1.6, 0.9, 0.35, 0.0, 0.0, 0.2], 1.49)
    # upper floor and its walls
    S.box(-3.6, 2.35, 5.3, 4.9, 0.24, H1 - 0.02, 'wood', WOD, 0.02, solid=True); [S.box(-6.0 + i * 1.2, 2.35, 0.2, 4.9, 0.18, H1 - 0.2, 'wood', WDK, 0.0) for i in range(5)]
    wall(S, (-6.3, 4.8), (-3.0, 4.8), 2.3, T, H1 + 0.14, holes=[(1.0, 2.4, 0.8, 1.9)], **bk); ragged((-3.0, 4.8), (1.4, 4.8), [1.9, 1.3, 1.45, 0.8, 0.35, 0.15], H1 + 0.14); wall(S, (-6.3, 0.2), (-6.3, 4.6), H1 * 2 + 2.2 - H1, T, 0.14, holes=[(1.4, 3.0, 0.95, 2.3)], **bk) if False else ragged((-6.3, 0.2), (-6.3, 4.6), [0.4, 0.9, 1.3, 1.9, 2.2, 2.3], H1 + 0.14)
    # rubble slope up to the floor
    for i, (x, z, a, h) in enumerate(((2.2, 2.6, 1.3, 0.75), (1.0, 2.9, 1.1, 1.35), (0.2, 2.1, 1.2, 2.0), (3.4, 3.4, 0.9, 0.5), (3.0, 1.2, 0.8, 0.45), (7.6, 3.2, 1.0, 0.7), (4.4, 6.2, 0.9, 0.5), (8.0, 1.2, 0.6, 0.4))): rock(S, x, z, a, h + 0.15, i + 10, shade(BRK, -0.12 + 0.05 * (i % 3)), 'brick', y=0)
    for i in range(12): S.box(r.uniform(0, 9), r.uniform(1.2, 7), 0.46, 0.22, 0.18, 0.14 if i % 2 else 0, 'brick', shade(BRK, 0.05), 0.02, r.uniform(0, 180), bottom=False)
    S.tube([(-1.0, H1 - 0.1, 0.9), (1.6, 1.6, 0.4), (3.0, 0.5, 0.2)], 0.12, 4, 'wood', WDK); crate(S, -5.0, 3.4, 1.2, 0.14, 6, mark='mark'); crate(S, -5.2, 3.2, 1.1, H1 + 0.22, -10, mark='mark')
S.box(-6.3, 0, T, 0.8, H1, 0.14, 'brick', BRK, 0, solid=True); S.box(6.3, 0, T, 0.8, H1, 0.14, 'brick', BRK, 0, solid=True); S.box(0, 0, 1.7, 1.0, 5.8, 0.14, 'brick', shade(BRK, -0.08), 0.0, solid=True, bottom=False); S.box(0, 0, 1.9, 1.2, 0.2, 5.9, 'concrete', CON, 0.03)
# ------------------------------------------------ half of the front
with twin(S):
    S.dens = 0.85
    # first line
    bank(-28.4, -15.0, 11.2, 13.4); bank(-11.6, -2.8, 12.0, 14.2); bank(2.6, 11.6, 11.2, 13.4); bank(21.4, 28.4, 11.2, 13.4)
    bags((-27.0, 11.7), (-21.4, 11.7), 2, 1.45); bags((-19.6, 11.7), (-15.8, 11.7), 2, 1.45); bags((-10.8, 12.5), (-6.2, 12.5), 2, 1.45); bags((3.4, 11.7), (8.2, 11.7), 2, 1.45); bags((22.6, 11.7), (27.2, 11.7), 2, 1.45)
    # second line
    bank(-26.0, -16.6, 17.4, 20.2, 1.45, 'n'); bank(-12.8, -4.0, 18.0, 20.6, 1.45, 'n'); bank(4.2, 13.4, 17.2, 19.8, 1.45, 'n')
    S.ramp(-3.0 + 0.0, 19.3, 2.0, 2.6, 1.45, '-x', 0, 'grass', GRS, side_col=DR2); S.ramp(14.6, 18.5, 2.4, 2.6, 1.45, '-x', 0, 'grass', GRS, side_col=DR2); S.ramp(-13.2, 12.3, 3.4, 2.2, 1.45, '-x', 0, 'grass', GRS, side_col=DR2) ; S.ramp(12.9, 12.3, 2.6, 2.2, 1.45, '-x', 0, 'grass', GRS, side_col=DR2)
    bags((-11.6, 18.5), (-7.6, 18.5), 2, 1.45); bags((5.4, 17.7), (9.4, 17.7), 2, 1.45)
    for x0, x1, zc in ((-28, -3, 15.4), (3, 20, 15.4)): [S.box(x, zc + 0.12 * math.sin(x), 0.34, 2.0, 0.05, 0, 'wood', shade(WOD, 0.06 * (int(x * 3) % 3) - 0.06), 0.01, 3 * math.sin(x * 5), bottom=False, dens=0.5) for x in np.arange(x0, x1, 0.46)]
    for x in (-18.0, 7.0): [S.box(x + e * 0.45, 15.5, 0.36, 5.2, 0.09, 1.48, 'wood', WOD, 0.01, 0.8 * e) for e in (1, 0, -1)]; S.block(x, 15.5, 1.3, 5.2, 0.12, 1.46)
    # bunker
    with place(S, 17.4, 12.4, 0):
        k = dict(mat='concrete', col=CON, bev=0.04, frame=shade(CON, -0.18), fmat='concrete', fw=0.14); wall(S, (-3.6, -2.8), (3.6, -2.8), 2.7, 0.7, holes=[(0.9, 6.3, 1.15, 1.85)], **k); wall(S, (-3.6, 2.8), (3.6, 2.8), 2.7, 0.7, holes=[(3.9, 5.6, 0, 2.3)], **k); wall(S, (-3.25, -2.45), (-3.25, 2.45), 2.7, 0.7, holes=[(1.6, 3.3, 1.15, 1.85)], **k); wall(S, (3.25, -2.45), (3.25, 2.45), 2.7, 0.7, holes=[(1.6, 3.3, 0, 2.3)], **k)
        S.prism([(-4.1, 3.4), (4.1, 3.4), (4.1, -3.4), (-4.1, -3.4)], 2.7, 3.25, 'concrete', shade(CON, 0.06), 0.1, bottom=True, scale1=0.93, c=(0, 0)); S.block(0, 0, 8.0, 6.6, 0.55, 2.7); bags((-3.2, -2.7), (3.2, -2.7), 2, 3.25); crate(S, 2.6, 2.0, 1.1, 3.25, 10, mark='mark'); crate(S, -2.0, 1.4, 1.1, 0, 8, mark='mark'); S.box(0, 0, 1.6, 0.24, 0.05, 2.62, 'light', 0xffe6b8, 0, bottom=True, glow=2); S.lamp('area', (0, 2.55, 0), 90, 0xffe2b0, 3, 0.6); S.decal('star', (-3.61, 2.2, -1.5), 0.01) if False else None
    S.box(21.9, 17.0, 1.0, 1.0, 0.01, 0, 'dirt', DR2, 0) if False else None; crate(S, 20.0, 16.8, 1.3, 0, 4, mark='mark'); crate(S, 21.2, 16.9, 1.3, 0, -6, mark='mark'); crate(S, 20.4, 16.9, 1.2, 1.3, 12, mark='mark')   # crates up to the bunker roof
    # watch tower
    TX, TZ = -20.6, 24.0
    for a in (-1, 1):
        for b in (-1, 1): S.tube([(TX + a * 1.9, 0, TZ + b * 1.9), (TX + a * 1.6, 4.2, TZ + b * 1.6)], 0.16, 6, 'wood', WDK); S.block(TX + a * 1.75, TZ + b * 1.75, 0.34, 0.34, 4.2); S.tube([(TX + a * 1.6, 4.2, TZ + b * 1.6), (TX + a * 1.6, 6.9, TZ + b * 1.6)], 0.11, 6, 'wood', WDK); S.block(TX + a * 1.6, TZ + b * 1.6, 0.24, 0.24, 2.5, 4.4)
    for a, b, c_, d_ in ((-1.9, -1.9, 1.7, 1.9), (1.9, -1.9, -1.7, 1.9)): S.tube([(TX + a * 0.98, 0.5, TZ - 1.86), (TX - a * 0.88, 3.6, TZ - 1.66)], 0.08, 5, 'wood', WDK); S.tube([(TX - 1.86, 0.5, TZ + a * 0.98), (TX - 1.66, 3.6, TZ - a * 0.88)], 0.08, 5, 'wood', WDK)
    S.box(TX, TZ, 4.4, 4.4, 0.2, 4.2, 'wood', WOD, 0.02, solid=True); bags((TX - 2.0, TZ - 1.95), (TX + 2.0, TZ - 1.95), 3, 4.4); bags((TX - 1.95, TZ - 1.6), (TX - 1.95, TZ + 1.9), 3, 4.4); bags((TX - 1.6, TZ + 1.95), (TX + 2.0, TZ + 1.95), 3, 4.4); S.prism([(TX - 2.7, TZ + 2.7), (TX + 2.7, TZ + 2.7), (TX + 2.7, TZ - 2.7), (TX - 2.7, TZ - 2.7)], 6.8, 7.9, 'wood', shade(OL2, -0.05), 0.0, scale1=0.05, c=(TX, TZ), bottom=True); S.block(TX, TZ, 5.0, 5.0, 0.4, 6.8)
    stairs(S, TX + 5.6, TZ, 6.8, 1.6, 4.4, '-x', 0, 'wood', WOD, side=WDK, side_w=0.1, n=17)
    # camp
    tent(-9.6, 25.4, 6); tent(12.8, 25.6, -8, TAN); crate(S, -4.6, 23.6, 1.4, 0, 14, mark='mark'); crate(S, 4.8, 23.0, 1.4, 0, -8, mark='mark'); crate(S, 5.1, 23.1, 1.0, 1.4, 20, mark='mark'); barrel(S, -14.2, 23.4, OLV); barrel(S, -14.6, 22.4, 0xb8432f); barrel(S, 17.4, 22.6, OLV); bags((-2.2, 24.2), (1.9, 24.2), 4, 0); bags((-14.6, 26.8), (-12.6, 28.2), 3, 0) if False else None; bags((7.4, 21.4), (10.6, 22.0), 4, 0); car(S, 22.6, 23.4, -78, OL2, kind='van', roof=TAN)
    lx = 0.0; S.lathe(-1.6, 21.4, [(0.34, 0), (0.34, 0.08), (0.05, 0.1), (0.04, 5.4)], 8, 'metal', STL); S.face('fabric', [(-1.6, 5.3, 21.4), (-1.6, 4.2, 21.4), (0.2, 4.3, 21.55), (0.2, 5.35, 21.55)], 0x3f6fc4, double=True); S.block(-1.6, 21.4, 0.2, 0.2, 5)
    # no man's land
    for x, z, a in ((-3.6, 9.4, 10), (11.4, 8.4, 40), (-15.4, 8.6, 70), (19.6, 8.2, 20), (-24.4, 7.6, 50), (14.8, 3.4, 80), (25.6, 4.4, 10)): hedgehog(x, z, 1.05, a)
    bags((-12.6, 5.0), (-10.0, 3.4), 4, 0); bags((9.8, 3.2), (11.6, 5.6), 4, 0); bags((21.0, 1.8), (23.4, 0.8), 4, 0); bags((2.6, 8.4), (5.6, 9.2), 3, 0)
    stump(-8.4, 9.8, 2.8, 1); stump(24.6, 8.6, 3.2, 3); stump(-19.8, 4.6, 2.4, 5); stump(6.6, 15.6, 0.01) if False else None
    for x0, x1, z in ((-27, -17, 9.6), (3.6, 9.4, 10.4)):   # wire
        n = int((x1 - x0) / 0.16); S.tube([(x0 + i * 0.16, 0.42 + 0.34 * math.sin(i * 0.9), z + 0.34 * math.cos(i * 0.9)) for i in range(n)], 0.016, 3, 'metal', 0x7d838e, caps=False, dens=0.2); [S.tube([(x, 0, z), (x, 1.0, z)], 0.05, 5, 'wood', WDK) for x in np.arange(x0, x1 + 0.1, (x1 - x0) / 4)]
    S.box(0, 28.6, 5.0, 0.14, 1.35, 1.9, 'wood', OL2, 0.03); S.decal('sign', (0, 2.57, 28.52), 4.8, n=(0, 0, -1), up=(0, 1, 0)); [S.box(x, 28.7, 0.16, 0.16, 3.2, 0, 'wood', WDK, 0, bottom=False) for x in (-2.3, 2.3)]; S.decal('ad', (17.4 - 2.6, 2.32, 9.24), 0.9, n=(0, 0, -1), up=(0, 1, 0), col=0x14160f)
    # log wall at the back and sides
    S.dens = 0.45
    for i in range(76): S.lathe(-30 + i * 0.8, 30.4, [(0.4, 0), (0.4, 2.7 + 0.14 * ((i * 7) % 3)), (0, 3.1 + 0.14 * ((i * 7) % 3))], 7, 'wood', shade(WDK, 0.05 * ((i * 5) % 4)), dens=0.35); S.lathe(30.4, -30 + i * 0.8, [(0.4, 0), (0.4, 2.7 + 0.14 * ((i * 7) % 3)), (0, 3.1 + 0.14 * ((i * 7) % 3))], 7, 'wood', shade(WDK, 0.05 * ((i * 5) % 4)), dens=0.35)
    S.box(0, 29.9, 60, 0.14, 0.22, 1.9, 'wood', WOD, 0.02); S.box(29.9, 0, 0.14, 60, 0.22, 1.9, 'wood', WOD, 0.02); S.dens = 0.85
tank(-15.6, -1.4, 24); tank(15.6, 1.4, 204, 0x7a7f63)
fence(S, W, D, 14)
# ------------------------------------------------ hills and pines, ruined town far off
S.dens = 0.1; S.ring(0, 0, -0.06, 30, 150, 36, 'grass', shade(GRS, -0.08), dens=0.06); r = np.random.default_rng(9)
for i in range(50): a = 2 * math.pi * i / 50 + r.uniform(-0.05, 0.05); k = r.uniform(47, 74); pine(S, k * math.cos(a), k * math.sin(a), r.uniform(7, 12), i, -0.4, 0.14, (0x4c7a45, 0x5a8a50, 0x43703e))
S.layer = 'far'
for i in range(22): a = 2 * math.pi * i / 22; d_ = r.uniform(110, 175); hill(S, d_ * math.cos(a), d_ * math.sin(a), r.uniform(30, 50), r.uniform(14, 32), mixc(0x9db27e, 0xc2c9b0, (d_ - 110) / 65), i)
S.layer = 'main'
S.lamp('sun', (0, 30, 0), 3.1, 0xffe8c4, dir=(-0.6, -0.95, 0.55), angle=1.0)
if __name__ == '__main__': run(S, (0x8cb6e6, 0xf6ecd8, 1.1), SPP)
