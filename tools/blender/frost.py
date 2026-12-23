"""FROSTBITE: a research post on the sea ice. A frozen pond under an ice arch in the middle, orange cabins on legs, an igloo, blue ice shards, a snow ridge with a tunnel, and penguins that do not care about the fight."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build import *
LM, SPP = args(); S = Stage('frost', LM); S.dens = 0.85
SNW, SN2, ICE, IC2, IC3, ORG, WHT, DK2, NAVY, STL, YEL = 0xe6eef6, 0xd3e0ee, 0x8fcfee, 0x6bb6e2, 0xb8e3f6, 0xee7a2e, 0xdfe5ec, 0x24272d, 0x24446e, 0x8d949f, 0xf3bd2b
W, D = 56, 56; q = np.random.default_rng(44)
S.image('ad', art.ad(384)); S.image('mark', crate_mark()); S.image('sign', art.sign(520, 130, 'POST FROSTBITE', art.C(ORG), 0x1f3b52)); S.image('haz', art.hazard())
def shard(x, z, r, h, seed=0, col=ICE, n=6, top=0.16, solid=True, y=-0.3, lean=0.0):
    k = np.random.default_rng(seed); P = [(x + r * k.uniform(0.92, 1.05) * math.cos(2 * math.pi * i / n + seed), z + r * k.uniform(0.92, 1.05) * math.sin(2 * math.pi * i / n + seed)) for i in range(n)]; c = (x + lean * r, z + lean * r * 0.6); S.prism(P, y, y + h, 'ice', col, 0.05, bottom=False, scale1=top, c=c)
    if solid: S.hull([((a - x) * 0.92 + x, (b - z) * 0.92 + z) for a, b in P], y, y + h * 0.4); S.hull([((a - c[0]) * (0.5 + top * 0.4) + c[0], (b - c[1]) * (0.5 + top * 0.4) + c[1]) for a, b in P], y, y + h * 0.85)
def mound(x, z, r, h, c=SNW, sz=1.0, solid=True):
    n = 18; pr = [(1.0, -0.06), (0.86, h * 0.34), (0.62, h * 0.72), (0.34, h * 0.94), (0.0, h)]; P = [[(x + r * k * math.cos(2 * math.pi * i / n), y, z + r * sz * k * math.sin(2 * math.pi * i / n)) for i in range(n, -1, -1)] for k, y in pr]; S.grid(P, 'snow', c, out=(0, 1, 0))
    if solid: [S.hull([(x + r * k * math.cos(math.pi * i / 6), z + r * sz * k * math.sin(math.pi * i / 6)) for i in range(12)], 0, h * hh) for k, hh in ((0.88, 0.3), (0.7, 0.62), (0.48, 0.85), (0.24, 0.98))]
def ledge(x, z, w, d, h, y=0):   # snow shelf on a blue ice wall
    S.box(x, z, w, d, h - 0.3, y, 'ice', IC2, 0.0, bottom=False); S.box(x, z, w + 0.24, d + 0.24, 0.42, y + h - 0.42, 'snow', SNW, 0.16); S.block(x, z, w, d, h, y)
    for s in (1, -1):
        for i in range(int(w / 1.1)): xx = x - w / 2 + 0.5 + i * 1.1 + q.uniform(-0.2, 0.2); l = q.uniform(0.2, 0.6); S.lathe(xx, z + s * (d / 2 + 0.08), [(0.07, y + h - 0.4), (0, y + h - 0.4 - l)][::-1], 6, 'ice', IC3, dens=0.4)
def penguin(x, z, rot=0, k=1.0, y=0):
    with place(S, x, z, rot, y):
        S.ball(0, 0.42 * k, 0, 0.3 * k, 14, 10, 'paint', 0x2b3140, 1.45); S.ball(0.09 * k, 0.4 * k, 0, 0.245 * k, 12, 9, 'paint', 0xf4f4ef, 1.42); S.ball(0.02 * k, 0.9 * k, 0, 0.2 * k, 12, 9, 'paint', 0x2b3140); S.tube([(0.18 * k, 0.88 * k, 0), (0.36 * k, 0.85 * k, 0)], 0.055 * k, 6, 'paint', 0xf2a02c, r_end=0.012)
        for v in (-1, 1): S.ball(0.17 * k, 0.95 * k, v * 0.09 * k, 0.035 * k, 7, 5, 'paint', 0xffffff); S.ball(0.0, 0.46 * k, v * 0.3 * k, 0.1 * k, 8, 6, 'paint', 0x2b3140, 2.4, 0.9, 0.5); S.box(0.1 * k, v * 0.13 * k, 0.24 * k, 0.15 * k, 0.05 * k, 0, 'paint', 0xf2a02c, 0.02, bottom=False)
def sled(x, z, rot=0, c=ORG):   # snowmobile
    with place(S, x, z, rot):
        S.box(-0.5, 0, 1.9, 0.62, 0.34, 0.04, 'rubber', DK2, 0.1); S.extrude([(-1.4, 0.4), (1.0, 0.36), (1.45, 0.52), (1.1, 0.86), (0.5, 1.02), (0.1, 0.72), (-1.4, 0.68)], 'z', -0.44, 0.44, 'metal', c); S.box(-0.7, 0, 1.4, 0.5, 0.16, 0.68, 'fabric', DK2, 0.05); S.extrude([(0.62, 1.0), (0.4, 1.42), (0.46, 1.42), (0.74, 1.0)], 'z', -0.36, 0.36, 'metal', 0x9fc8de); S.tube([(0.32, 1.12, -0.42), (0.3, 1.16, 0), (0.32, 1.12, 0.42)], 0.03, 6, 'metal', DK2)
        for v in (-0.5, 0.5): S.tube([(0.1, 0.05, v), (1.3, 0.05, v), (1.62, 0.26, v)], 0.06, 6, 'metal', STL); S.tube([(0.95, 0.1, v), (0.85, 0.55, v * 0.7)], 0.04, 6, 'metal', STL)
        S.box(1.35, 0, 0.1, 0.4, 0.14, 0.6, 'light', 0xfff3d4, 0, glow=1); S.block(-0.2, 0, 3.0, 1.0, 0.95)
# ------------------------------------------------ ground: snow and a frozen pond
S.dens = 0.7; ground(S, W, D, 'snow', SNW, 14, 0.0)
S.dens = 0.9; P = [(8.6 * (1 + 0.06 * math.sin(3 * a + 1) + 0.04 * math.sin(5 * a)) * math.cos(a), 7.6 * (1 + 0.06 * math.sin(3 * a + 1) + 0.04 * math.sin(5 * a)) * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 37)[:-1]]; P = [((a - P[(i + 18) % 36][0]) / 2, (b - P[(i + 18) % 36][1]) / 2) for i, (a, b) in enumerate(P)]
S.prism(P[::-1], 0, 0.02, 'ice', ICE, 0.0, bottom=False)
for i in range(9):   # white cracks
    a = i * 0.7 + 0.2; pts = [(1.0 * math.cos(a), 1.0 * math.sin(a))]
    for k in range(4): a += q.uniform(-0.35, 0.35); pts.append((pts[-1][0] + 1.35 * math.cos(a), pts[-1][1] + 1.35 * math.sin(a)))
    S.tube([(u, 0.022, v) for u, v in pts], 0.022, 4, 'snow', 0xffffff, caps=False, r_end=0.006)
# ------------------------------------------------ ice arch in the middle: run under it or over it
for k in (1, -1):
    X = 4.7 * k; S.prism([(X + a, b) for a, b in ((-1.7, -2.0), (0.6, -2.3), (1.9, -0.9), (1.8, 1.1), (0.4, 2.2), (-1.6, 1.9))][::-1], -0.2, 2.9, 'ice', IC2, 0.12, bottom=False, scale1=0.84, c=(X, 0)); S.hull([(X + a * 0.95, b * 0.95) for a, b in ((-1.7, -2.0), (0.6, -2.3), (1.9, -0.9), (1.8, 1.1), (0.4, 2.2), (-1.6, 1.9))], 0, 2.95)
    S.prism([(X + a, b) for a, b in ((-1.5, -1.8), (0.5, -2.0), (1.7, -0.8), (1.6, 1.0), (0.4, 2.0), (-1.4, 1.7))][::-1], 2.8, 3.15, 'snow', SNW, 0.13, bottom=True); S.hull([(X + a, b) for a, b in ((-1.5, -1.8), (0.5, -2.0), (1.7, -0.8), (1.6, 1.0), (0.4, 2.0), (-1.4, 1.7))], 2.8, 3.15)
S.extrude([(-3.6, 2.75), (-2.6, 2.95), (0, 3.3), (2.6, 2.95), (3.6, 2.75), (3.6, 3.15), (2.6, 3.62), (0, 3.9), (-2.6, 3.62), (-3.6, 3.15)], 'z', -1.25, 1.25, 'ice', ICE); S.extrude([(-3.7, 3.08), (-2.6, 3.58), (0, 3.86), (2.6, 3.58), (3.7, 3.08), (3.6, 3.28), (2.6, 3.76), (0, 4.04), (-2.6, 3.76), (-3.6, 3.28)], 'z', -1.35, 1.35, 'snow', SNW)
S.block(0, 0, 3.4, 2.5, 0.7, 3.3); S.block(-2.5, 0, 1.8, 2.5, 0.72, 2.95); S.block(2.5, 0, 1.8, 2.5, 0.72, 2.95)
# ------------------------------------------------ half of the camp
with twin(S):
    # snow ramp to the arch
    S.ramp(4.9, 5.8, 2.6, 7.4, 3.12, '-z', 0, 'snow', SNW, side_col=IC2)
    mound(2.8, 4.2, 1.2, 0.8)
    # research post: two cabins on legs, a deck between them
    for cx, cz, L, c, t in ((20.2, 18.8, 8.4, ORG, WHT), (20.2, 9.4, 7.0, WHT, ORG)):
        cabin(S, cx, cz, 0.9, L, 3.4, 2.9, c=c, tr=t, rot=-90, door=0.3); [S.box(cx + a * 1.3, cz + b * (L / 2 - 0.7), 0.3, 0.3, 0.92, 0, 'metal', DK2, 0.02, bottom=False) for a in (1, -1) for b in (1, -1)]; S.block(cx, cz, 3.3, L, 0.9); S.box(cx, cz, 2.9, L - 0.4, 0.8, 0, 'snow', SN2, 0.1, bottom=False); S.box(cx, cz, 3.2, L - 0.2, 0.16, 3.78, 'snow', SNW, 0.07)
    S.box(17.4, 14.4, 2.2, 17.0, 0.14, 0.78, 'metal', shade(STL, 0.1), 0.02, solid=True); [S.box(16.5, z, 0.2, 0.2, 0.8, 0, 'metal', DK2, 0, bottom=False) for z in (6.6, 11.0, 15.4, 22.0)]; stairs(S, 15.4, 14.0, 2.0, 2.4, 0.92, '+x', 0, 'metal', STL, side=ORG, side_w=0.1, n=4); stairs(S, 17.4, 4.6, 2.0, 2.4, 0.92, '+z', 0, 'metal', STL, side=ORG, side_w=0.1, n=4); rail(S, [(16.35, 6.0), (16.35, 12.7)], 0.92, 0.95, ORG, 0.035); rail(S, [(16.35, 15.3), (16.35, 22.8), (18.4, 22.8)], 0.92, 0.95, ORG, 0.035)
    crate(S, 17.8, 21.6, 1.1, 0.92, 8, mark='mark'); S.box(20.2, 9.4, 1.6, 1.6, 0.9, 3.9, 'metal', STL, 0.06, solid=True); S.lathe(20.6, 19.8, [(0.0, 4.5), (0.4, 4.55), (1.15, 5.1), (1.2, 5.14), (0.42, 4.66), (0, 4.6)], 20, 'metal', WHT); S.tube([(20.6, 3.8, 19.8), (20.6, 4.6, 19.8)], 0.12, 8, 'metal', DK2); S.tube([(20.6, 4.6, 19.8), (20.6, 5.5, 19.8)], 0.03, 5, 'metal', ORG)
    # mast
    for i in range(4): a = math.pi / 2 * i + 0.78; S.tube([(24.6 + 0.9 * math.cos(a), 0, 14.2 + 0.9 * math.sin(a)), (24.6 + 0.12 * math.cos(a), 12.5, 14.2 + 0.12 * math.sin(a))], 0.05, 4, 'metal', (ORG, WHT)[i % 2]); 
    [S.tube([(24.6 + (0.9 - 0.062 * y) * math.cos(a) * 1.0, y, 14.2 + (0.9 - 0.062 * y) * math.sin(a)) for a in np.linspace(0.78, 0.78 + 2 * math.pi, 5)], 0.03, 4, 'metal', ORG) for y in (2, 4, 6, 8, 10)]; S.box(24.6, 14.2, 0.24, 0.24, 0.24, 12.5, 'light', 0xff5a4a, 0, glow=2); S.block(24.6, 14.2, 1.5, 1.5, 3.0)
    # igloo with a way in and a way out
    ix, iz, R = -17.8, 15.6, 3.7; rows = 7
    for j in range(rows):
        t0, t1 = 0.5 * math.pi * j / rows, 0.5 * math.pi * (j + 1) / rows; n = max(6, int(22 * math.cos(t0)))
        for i in range(n):
            a0, a1 = 2 * math.pi * (i + 0.5 * (j % 2)) / n, 2 * math.pi * (i + 1 + 0.5 * (j % 2)) / n; am = (a0 + a1) / 2; dl = min(abs(math.atan2(math.sin(am - b), math.cos(am - b))) for b in (0.5, 0.5 + math.pi))
            if j < 4 and dl < 0.34: continue
            g = 0.008; f = lambda a, t, r_: (ix + r_ * math.cos(t) * math.cos(a), r_ * math.sin(t) * 0.94, iz + r_ * math.cos(t) * math.sin(a)); c = shade(SN2, q.uniform(-0.05, 0.08))
            O = [f(a1 - g, t0 + g * 0.6, R), f(a0 + g, t0 + g * 0.6, R), f(a0 + g, t1 - g * 0.6, R), f(a1 - g, t1 - g * 0.6, R)]; I = [f(a, t, R - 0.36) for a, t in ((a1 - g, t0 + g * 0.6), (a0 + g, t0 + g * 0.6), (a0 + g, t1 - g * 0.6), (a1 - g, t1 - g * 0.6))]
            S.face('snow', O, c); S.face('snow', I[::-1], shade(c, -0.05)); [S.face('ice', [O[u], I[u], I[v], O[v]], IC3, dens=0.4) for u, v in ((0, 1), (1, 2), (2, 3), (3, 0))]
    for i in range(16):
        a = 2 * math.pi * (i + 0.5) / 16; dl = min(abs(math.atan2(math.sin(a - b), math.cos(a - b))) for b in (0.5, 0.5 + math.pi)); w = 2 * math.pi / 16 / 2 * 1.02; ring = lambda r0, r1: [(ix + r * math.cos(b), iz + r * math.sin(b)) for r, b in ((r1, a - w), (r1, a + w), (r0, a + w), (r0, a - w))]
        if dl > 0.36: S.hull(ring(R - 0.36, R), 0, 1.4); S.hull(ring(R * 0.72, R * 0.94), 1.4, 2.3)
        else: S.hull(ring(R * 0.72, R), 2.25, 2.7)
        S.hull(ring(0.02, R * 0.76), 2.75, 3.1) if True else None
    S.hull([(ix + 1.6 * math.cos(math.pi * i / 4), iz + 1.6 * math.sin(math.pi * i / 4)) for i in range(8)], 3.0, 3.4)
    S.cyl(ix, iz, 0.7, 0.18, 0, 12, mat='stone', col=0x6d727c, bev=0.03, bottom=False); S.ball(ix, 0.3, iz, 0.24, 8, 6, 'light', 0xffa040, 1.3, glow=2.5); S.lamp('point', (ix, 0.9, iz), 240, 0xffa860, 0.2); [S.tube([(ix + 0.4 * math.cos(a), 0.2, iz + 0.4 * math.sin(a)), (ix - 0.1 * math.cos(a), 0.5, iz - 0.1 * math.sin(a))], 0.07, 6, 'wood', 0x6a4a34) for a in (0.3, 2.4, 4.4)]
    # snow ridge with a tunnel
    ledge(-23.6, 7.0, 6.4, 5.0, 2.7); ledge(-15.2, 7.0, 5.0, 5.0, 2.7); S.box(-19.05, 7.0, 3.1, 5.0, 0.55, 2.28, 'ice', IC2, 0.0, solid=True); S.box(-19.05, 7.0, 3.4, 5.2, 0.24, 2.6, 'snow', SNW, 0.08); S.block(-19.05, 7.0, 3.0, 5.0, 0.2, 2.6)
    S.ramp(-11.0, 7.2, 3.6, 3.4, 2.7, '-x', 0, 'snow', SNW, side_col=IC2); S.box(-15.2, 5.0, 3.0, 0.7, 0.85, 2.7, 'snow', SN2, 0.14, solid=True); S.box(-23.0, 5.0, 3.0, 0.7, 0.85, 2.7, 'snow', SN2, 0.14, solid=True)
    # shards, mounds, walls of snow blocks
    for i, (x, z, r, h, t) in enumerate(((10.2, 9.4, 1.25, 4.2, 0.12), (11.3, 10.4, 0.8, 2.6, 0.14), (9.3, 10.3, 0.6, 1.8, 0.2), (-9.6, 13.0, 1.1, 3.6, 0.14), (-8.7, 14.0, 0.7, 2.2, 0.16), (12.4, 1.8, 1.1, 3.4, 0.14), (13.4, 2.8, 0.7, 2.0, 0.16), (-24.8, 13.0, 1.3, 4.6, 0.12), (-23.6, 14.4, 0.8, 2.6, 0.16), (8.6, 24.6, 1.0, 3.0, 0.14), (-11.6, 24.4, 1.2, 3.8, 0.14), (-10.4, 25.4, 0.7, 2.2, 0.16), (25.0, 3.6, 1.2, 4.0, 0.12))): shard(x, z, r, h, i + 1, [ICE, IC2, IC3][i % 3], 6, t, lean=0.12)
    for x, z, r, h, sz in ((-4.6, 11.0, 1.9, 1.15, 0.8), (6.2, 16.6, 2.2, 1.3, 0.8), (-6.2, 19.8, 2.0, 1.2, 0.9), (1.2, 13.4, 1.6, 1.0, 0.8), (12.4, 20.4, 2.0, 1.25, 0.8), (24.8, 24.8, 2.4, 1.5, 1.0), (-22.6, 22.8, 2.8, 1.7, 1.0)): mound(x, z, r, h, SNW, sz)
    for x, z, rr in ((-1.8, 22.6, 4), (4.2, 21.8, -8), (-10.8, 17.4, 80), (9.0, 13.6, 24)):
        with place(S, x, z, rr):
            for j in range(3):
                for i in range(3 - (j == 2)): S.box(-0.96 + i * 0.96 + (0.48 if j == 1 else 0) * 0 + (0.4 if j == 2 else 0), 0, 0.92, 0.6, 0.4, j * 0.42, 'snow', shade(SN2, 0.06 * ((i + j) % 2)), 0.05, bottom=False)
            S.block(0, 0, 2.9, 0.62, 1.24)
    crate(S, 13.8, 17.2, 1.4, 0, 12, mark='mark'); crate(S, 14.0, 18.6, 1.1, 0, -10, mark='mark'); crate(S, -5.8, 7.6 + 1.0, 1.2, 0, 20, mark='mark'); crate(S, -13.4, 20.8, 1.3, 0, 6, mark='mark'); crate(S, 7.4, 6.6, 1.2, 0, -14, mark='mark'); barrel(S, 14.6, 8.2, ORG); barrel(S, 14.0, 9.0, 0x2f6fc0); barrel(S, -20.4, 20.0, ORG); sled(1.8, 18.2, 28); sled(-13.0, 11.8, 130, 0x2f6fc0)
    for x, z, r, k in ((-6.4, 5.0, 40, 1.0), (-7.2, 5.5, 60, 0.8), (-6.9, 4.2, 10, 0.7), (11.6, 14.6, 160, 1.0), (-15.0, 3.6, 60, 0.95), (6.6, 25.8, 220, 0.9)): penguin(x, z, r, k)
    S.box(0, 24.9 + 2.2, 4.4, 0.16, 1.2, 1.5, 'metal', 0x1f3b52, 0.03); S.decal('sign', (0, 2.1, 27.0), 4.2, n=(0, 0, -1), up=(0, 1, 0), glow=0.3); [S.tube([(x, 0, 27.1), (x, 2.8, 27.1)], 0.07, 7, 'metal', ORG) for x in (-2.0, 2.0)]
    for i, (x, z) in enumerate(((-3.0, 26.0), (-3.2, 19.8), (3.2, 15.2), (-2.6, 9.6))): S.tube([(x, 0, z), (x, 1.9, z)], 0.035, 6, 'wood', 0x5b3d2b); S.face('fabric', [(x, 1.85, z), (x, 1.4, z), (x + 0.62, 1.62, z)], (ORG, YEL)[i % 2], double=True)
    S.decal('ad', (-26.94 + 0.0, 1.6, 7.0), 1.4, n=(1, 0, 0), up=(0, 1, 0), col=0x101216) if False else S.decal('ad', (20.2, 2.55, 14.59 + 8.47), 0.01) if False else None
    S.decal('ad', (-15.2, 1.35, 9.52), 1.5, n=(0, 0, 1), up=(0, 1, 0), col=0x14202c)
    # ice cliffs around the edge
    S.dens = 0.6
    for i in range(12):
        x = -26 + i * 4.75; h = q.uniform(3.6, 6.4); S.prism([(x + a * q.uniform(0.95, 1.05), 29.6 + b) for a, b in ((-2.6, 2.4), (2.5, 2.6), (2.7, -1.0), (1.0, -1.9), (-1.5, -1.8), (-2.7, -0.8))], -0.4, h, 'ice', [IC2, ICE][i % 2], 0.12, bottom=False, scale1=0.86, c=(x, 30.4)); S.prism([(x + a * 0.9, 29.9 + b * 0.86) for a, b in ((-2.6, 2.4), (2.5, 2.6), (2.7, -1.0), (1.0, -1.9), (-1.5, -1.8), (-2.7, -0.8))], h - 0.12, h + 0.42, 'snow', SNW, 0.16, bottom=True)
        z = -26 + i * 4.75; h = q.uniform(3.6, 6.4); S.prism([(29.6 + b, z + a) for a, b in ((-2.6, 2.4), (2.5, 2.6), (2.7, -1.0), (1.0, -1.9), (-1.5, -1.8), (-2.7, -0.8))][::-1], -0.4, h, 'ice', [ICE, IC2][i % 2], 0.12, bottom=False, scale1=0.86, c=(30.4, z)); S.prism([(29.9 + b * 0.86, z + a * 0.9) for a, b in ((-2.6, 2.4), (2.5, 2.6), (2.7, -1.0), (1.0, -1.9), (-1.5, -1.8), (-2.7, -0.8))][::-1], h - 0.12, h + 0.42, 'snow', SNW, 0.16, bottom=True)
fence(S, W, D, 14)
# ------------------------------------------------ sea, floes, ice mountains
S.dens = 0.06; S.ring(0, 0, -0.5, 26, 430, 44, 'water', 0x3f8fc4, dens=0.03)
for i in range(40): a, k = q.uniform(0, 6.28), q.uniform(46, 120); r = q.uniform(2, 7); S.prism([(k * math.cos(a) + r * math.cos(b), k * math.sin(a) + r * 0.8 * math.sin(b)) for b in np.linspace(2 * math.pi, 0, 8)[:-1]], -0.7, 0.1, 'snow', SN2, 0.08, bottom=False, dens=0.1)
S.layer = 'far'
for i in range(22):
    a = 2 * math.pi * i / 22 + q.uniform(-0.08, 0.08); k = q.uniform(130, 210); r, h = q.uniform(16, 30), q.uniform(22, 58); x, z = k * math.cos(a), k * math.sin(a); m = 7; P = [(x + r * math.cos(2 * math.pi * j / m + i), z + r * math.sin(2 * math.pi * j / m + i)) for j in range(m)][::-1]; S.prism(P, -2, h * 0.6, 'light', 0x9fc3e2, 0, bottom=False, scale1=0.5, c=(x, z)); S.prism([(x + (u - x) * 0.5, z + (v - z) * 0.5) for u, v in P], h * 0.6, h, 'light', 0xe8f1fa, 0, bottom=False, scale1=0.06, c=(x, z))
S.layer = 'main'
S.lamp('sun', (0, 30, 0), 2.15, 0xfff0dc, dir=(-0.7, -0.9, 0.5), angle=1.0)
if __name__ == '__main__': run(S, (0x6fa8ea, 0xdcecfb, 1.05), SPP)
