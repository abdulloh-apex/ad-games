"""MAPLE TOWN: a whole small town to hide in, 128 x 104 metres. Supermarket, school, museum, cafe, toy shop, bookshop, two family houses, park with a hedge maze, street market and a container yard. Every building can be entered."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from furnish import *
LM, SPP = args(4096, 24); S = Stage('town', LM); S.defs = os.path.join(ROOT, 'chameleon', 'shapes.js'); S.dens = 0.8; W, D = 128, 104; q = np.random.default_rng(7)
ASP, WLK, KRB, GRS, BRK, CRM = 0x565a61, 0xb9b6ae, 0xd3d1ca, 0x6fa352, 0xa8553d, 0xefe5d0
# ------------------------------------------------ pictures
def paint(k, w=300, h=220):
    r = np.random.default_rng(100 + k); p = art.Pic(w, h); pal = [[0xe8d9b8, 0xc8553d, 0x2d4f6b, 0xe0a83a, 0x3a3a3c], [0x20364f, 0xe9c46a, 0xd86f45, 0x8ab0b8, 0xf2ead8], [0xf0e6d6, 0x4f7a5a, 0xb24a3a, 0xd9a441, 0x2c3c4a], [0x7c3a48, 0xe6b5a0, 0xf1dfc4, 0x3f5d73, 0xd7893f]][k % 4]; p.rect(0, 0, w, h, art.C(pal[0]))
    if k % 5 == 0: [p.rect(r.uniform(0, w * 0.7), r.uniform(0, h * 0.7), r.uniform(30, 130), r.uniform(30, 110), art.C(pal[1 + i % 4])) for i in range(9)]
    elif k % 5 == 1: [p.circle(r.uniform(20, w - 20), r.uniform(20, h - 20), r.uniform(14, 60), art.C(pal[1 + i % 4])) for i in range(11)]
    elif k % 5 == 2:   # hills and a sun
        p.circle(w * 0.7, h * 0.32, 30, art.C(pal[3])); [p.poly([(0, h)] + [(x, h * (0.5 + 0.15 * i) + 18 * math.sin(x * 0.02 + i * 2 + k)) for x in range(0, w + 11, 10)] + [(w, h)], art.C(pal[1 + i % 4])) for i in range(3)]
    elif k % 5 == 3: [p.line([(x, h * 0.5 + 70 * math.sin(x * 0.03 + i) * math.cos(i)) for x in range(0, w + 6, 6)], art.C(pal[1 + i % 4]), 11) for i in range(7)]
    else: [p.poly([(i * w / 6, 0), ((i + 1) * w / 6, 0), (i * w / 6 + 60, h), (i * w / 6 - 20, h)], art.C(pal[i % 5])) for i in range(8)]
    return p.out()
for i in range(12): S.image(f'p{i}', paint(i, *((300, 220), (220, 300), (260, 260))[i % 3]))
for k, t, c, b in (('market', 'MAPLE MARKET', 0xfff4dc, None), ('school', 'MAPLE SCHOOL', 0x2d3138, None), ('museum', 'TOWN MUSEUM', 0x3a332c, None), ('cafe', 'CORNER CAFE', 0xfaf0dc, None), ('toys', 'TOY BOX', 0xfff6e0, None), ('books', 'OLD BOOKS', 0xf0ddb0, None), ('fresh', 'FRESH', 0xfaf6ea, 0x3f7f4a), ('bakery', 'BAKERY', 0xfaf6ea, 0x9a5a30), ('frozen', 'FROZEN', 0xfaf6ea, 0x2f6d9c)): S.image(k, art.label(t, 90, c, bg=b, pad=20))
cb = art.Pic(520, 220); cb.rect(0, 0, 520, 220, art.C(0x2f4a3e)); cb.text(130, 60, '7 x 8 = 56', 40, (240, 244, 240, 235), 'bold'); cb.text(150, 130, 'a + b = c', 40, (240, 244, 240, 235), 'bold'); cb.circle(400, 110, 62, None, (240, 244, 240, 235), 5); cb.line([(340, 160), (460, 60)], (240, 220, 140, 235), 5); S.image('board', cb.out())
wm = art.Pic(420, 240); wm.rect(0, 0, 420, 240, art.C(0x8fb8c8)); [wm.poly([(x + r_ * math.cos(a) * (1 + 0.3 * math.sin(3 * a + x)), y + r_ * 0.8 * math.sin(a)) for a in np.linspace(0, 6.2, 18)], art.C(c)) for x, y, r_, c in ((90, 80, 46, 0xc9a55c), (130, 170, 34, 0x7da05a), (230, 70, 40, 0xb8794a), (245, 150, 38, 0xd1b26a), (330, 80, 58, 0x86a565), (365, 185, 24, 0xc48a55))]; S.image('map', wm.out())
mn = art.Pic(420, 200); mn.rect(0, 0, 420, 200, art.C(0x24272c), 8); [mn.text(20, 26 + i * 34, t, 24, (240, 232, 214, 255), 'bold', 'lm') for i, t in enumerate(('COFFEE  3', 'HOT CHOCOLATE  4', 'APPLE PIE  5', 'SANDWICH  6', 'LEMONADE  3'))]; S.image('menu', mn.out())
S.image('ad', art.ad(384)); S.image('win', window_art()); S.image('win2', window_art(glass=(0x2f4356, 0x86a9b8), frame=0x5a4032, bars=1)); S.image('haz', art.hazard(512, 48))
ar = art.Pic(120, 300); ar.poly([(60, 0), (120, 110), (82, 110), (82, 300), (38, 300), (38, 110), (0, 110)], (236, 236, 228, 235)); S.image('arrow', ar.out())
# ------------------------------------------------ ground, roads
ground(S, W, D, 'grass', GRS, 8, 0.045)
def road(x, z, w, d): S.box(x, z, w, d, 0.02, 0, 'concrete', ASP, 0, bottom=False, dens=0.6)
def walk(x, z, w, d, c=WLK): S.box(x, z, w, d, 0.12, 0, 'slab', c, 0.03, bottom=False, solid=True)
road(0, 0, 128, 10); road(0, 30, 10, 44); road(0, -30, 10, 44); S.cyl(0, 0, 14, 0.026, 0, 48, mat='concrete', col=ASP, bev=0, bottom=False, dens=0.6)
for sx in (-1, 1):
    for sz in (-1, 1): walk(sx * 35.5, sz * 6.5, 57, 3); walk(sx * 6.5, sz * 30, 3, 44)
    for i in range(12): S.box(sx * (17 + i * 4), 0, 2.0, 0.16, 0.006, 0.022, 'paint', 0xe9e7dd, 0, bottom=False, dens=0.4)
    for i in range(8): S.box(0, sx * (17 + i * 4), 0.16, 2.0, 0.006, 0.022, 'paint', 0xe9e7dd, 0, bottom=False, dens=0.4)
    for i in range(7): S.box(sx * 15.5, -4.2 + i * 1.4, 2.6, 0.7, 0.006, 0.026, 'paint', 0xeeece4, 0, bottom=False, dens=0.4); S.box(-4.2 + i * 1.4, sx * 15.5, 0.7, 2.6, 0.006, 0.026, 'paint', 0xeeece4, 0, bottom=False, dens=0.4)
# fountain square in the middle
S.cyl(0, 0, 6.2, 0.14, 0, 40, mat='slab', col=0xc9bfae, bev=0.03, bottom=False, solid=True); S.lathe(0, 0, [(4.0, 0.14), (4.0, 0.62), (3.9, 0.68), (3.45, 0.68), (3.4, 0.62), (3.4, 0.4)], 40, 'stone', 0xb7ad9c); S.cyl(0, 0, 3.42, 0.02, 0.44, 40, mat='paint', col=0x6fa9b8, bev=0, bottom=False)
S.hull([(4.0 * math.cos(a), 4.0 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 17)[:-1]], 0.1, 0.62); S.lathe(0, 0, [(0.7, 0.4), (0.5, 0.8), (0.3, 1.2), (1.5, 1.7), (1.6, 1.82), (1.4, 1.8), (0.25, 1.75), (0.2, 2.4), (0.8, 2.7), (0.85, 2.8), (0.1, 2.76), (0, 3.2)], 24, 'stone', 0xc9bfae, solid=(0.9, 0.6, 2.8))
for a in (45, 135, 225, 315): c, s_ = math.cos(math.radians(a)), math.sin(math.radians(a)); bench(S, 5.2 * c, 5.2 * s_, 270 - a + 0, 1.8); 
# ------------------------------------------------ supermarket
with place(S, -36, -30, 0):
    H = 4.6; shell(S, 40, 24, H, 0xe6e2d8, 0xf3f0e6, 'panel', dict(s=[(-6, 3.4, 0, 2.6), (6, 3.4, 0, 2.6), (-14, 8, 0.7, 3.0), (14, 8, 0.7, 3.0)], n=[(-14, 2.6, 0, 2.6)], e=[(6, 1.4, 0, 2.2)]), 0x767c84, floor=('tile', 0xdedad0), frame=0x3c7a4c)
    pane(S, -14, 11.86, 8, 2.3, 0.8, 0, 3); pane(S, 14, 11.86, 8, 2.3, 0.8, 0, 3); S.box(0, 12.25, 40.2, 0.35, 1.2, 3.75, 'metal', 0x3c7a4c, 0.04); S.decal('market', (0, 4.36, 12.43), 11, n=(0, 0, 1), up=(0, 1, 0), off=0.02); S.box(0, 13.2, 18, 2.2, 0.16, 3.0, 'metal', 0x2f6440, 0.03, solid=True)
    for u in (-8.6, 8.6): S.box(u, 14.0, 0.2, 0.2, 2.9, 0.1, 'metal', 0xd6dade, 0.03, solid=True)
    S.decal('fresh', (-2.6, 1.9, 12.02), 2.4, n=(0, 0, 1), up=(0, 1, 0), off=0.02); S.decal('bakery', (1.4, 1.9, 12.02), 2.6, n=(0, 0, 1), up=(0, 1, 0), off=0.02); [S.box(u, 12.5, 1.5, 0.7, 0.62, 0.1, 'wood', 0x9c7046, 0.02, solid=True, bottom=False) or [S.ball(u - 0.5 + a * 0.25, 0.76, 12.3 + b * 0.24, 0.12, 7, 5, 'paint', (0xe58a2e, 0x7fae3c)[u > 0], y_min=-0.3, dens=0.25) for a in range(5) for b in range(3)] for u in (-2.6, 1.6)]
    wall(S, (-19.7, -6.4), (19.7, -6.4), H - 0.1, 0.2, 0.1, col=0xe9e4d6, holes=[(4.4, 6.6, 0, 2.5), (31.0, 33.0, 0, 2.5)], frame=0x8a8f98, bev=0)
    S.box(-3, -6.28, 24, 0.05, 1.0, 2.9, 'paint', 0x3f7f4a, 0, bottom=True); S.decal('bakery', (12.4, 3.4, -6.28), 3.0, n=(0, 0, 1), up=(0, 1, 0), off=0.02); S.decal('fresh', (-3, 3.4, -6.25), 3.2, n=(0, 0, 1), up=(0, 1, 0), off=0.02)
    for i, x in enumerate((-12.6, -9.2, -5.8, -2.4, 1.0, 4.4)): gondola(S, x, 0.4, 9.0, 90, i + 1, 2.0, 4, 0xdfe2e4, None, y=0.112)
    for i in range(3): cooler(S, -19.1, -3.6 + i * 3.3, 3.2, 90, i, 0.112)
    S.decal('frozen', (-19.6, 3.3, -0.3), 3.0, n=(1, 0, 0), up=(0, 1, 0), off=0.02)
    fr = [0xc8372e, 0xe58a2e, 0x7fae3c, 0xe5c53a, 0x8a3f5a, 0xd9642f]   # fruit stands
    for i in range(3):
        for j in range(2):
            x, z = 9.6 + j * 4.4, -2.6 + i * 3.0
            with place(S, x, z, 0, 0.112):
                S.box(0, 0, 3.2, 1.5, 0.75, 0, 'wood', 0x9c7046, 0.02, solid=True, bottom=False); [S.box(u, 0, 0.05, 1.5, 0.2, 0.75, 'wood', 0x7f5834, 0.008) for u in (-1.6, -0.53, 0.53, 1.6)]; [S.box(0, v, 3.2, 0.05, 0.2, 0.75, 'wood', 0x7f5834, 0.008) for v in (-0.74, 0.74)]
                for b in range(3): c = fr[(i * 2 + j * 3 + b) % 6]; [S.ball(-1.06 + b * 1.07 + (u - 1.5) * 0.24 + q.uniform(-0.02, 0.02), 0.84 + 0.05 * ((u + v) % 2), -0.5 + v * 0.245, 0.125, 7, 5, 'paint', shade(c, q.uniform(-0.1, 0.08)), y_min=-0.3, dens=0.25) for u in range(4) for v in range(5)]
    for i in range(4):   # tills
        x = -7.5 + i * 4.6
        with place(S, x, 7.6, 0, 0.112): S.box(0, 0, 0.9, 2.8, 0.85, 0, 'panel', 0x3c7a4c, 0.03, solid=True, bottom=False); S.box(0, 0.2, 0.7, 2.2, 0.03, 0.86, 'rubber', 0x2c2f35, 0); S.box(0.1, -1.1, 0.4, 0.35, 0.36, 0.88, 'metal', 0x34383f, 0.03); S.box(0.62, 1.1, 0.05, 0.05, 2.0, 0, 'metal', 0xb9bec6, 0); S.box(0.62, 1.1, 0.42, 0.16, 0.42, 1.9, 'light', [0x4fae5e, 0xc4473c][i == 3], 0, glow=0.5)
    for i in range(5): S.box(15.5, 6.2 + i * 0.42, 0.62, 0.9, 0.5, 0.55, 'metal', 0xb9bec6, 0.03); S.box(15.5, 6.2 + i * 0.42, 0.5, 0.8, 0.06, 0.2, 'metal', 0x8b929c, 0)   # trolleys
    S.block(15.5, 7.1, 0.7, 2.7, 1.1, 0.1); vend(S, -17.8, 9.4, 90, 0xa8342c, 0.112); vend(S, -17.8, 7.9, 90, 0x2f5f9c, 0.112); plant(S, -4, 10.6, 1.5, 1, y=0.112); plant(S, 4, 10.6, 1.5, 2, y=0.112)
    gondola(S, 16.7, -5.7, 4.6, 0, 21, 2.0, 4, 0xb98a5c, 8, False, 0.112)
    for x in (-15, -7.5, 0, 7.5, 15):
        for z in (-3, 2.6, 8.2): lampc(S, x, z, H, 3.4, 0.35, 330, 0xfff6e8, 2.0)
    for i, (x, z) in enumerate(((-18.4, -10.6), (-18.6, -8.4), (-9.6, -10.8), (-7.9, -10.8), (-4, -10.6), (0.5, -10.7), (7.6, -10.8), (13.4, -10.8), (18.4, -10.6), (18.6, -8.4))):
        if i % 3 == 0: pallet(S, x, z, 0, 0.112, 5)
        else: pallet(S, x, z, 0, 0.112); [crate(S, x + a * 0.33, z + b * 0.3, 0.58, 0.28 + c * 0.6, 0, [0xb98a5c, 0xc79a66, 0xa87a4c][(a + b + c) % 3]) for a in (-1, 1) for b in (-1, 1) for c in range(1 + (i + a + b) % 2)]
    for x in (-12.4, 4.4, 10.4): gondola(S, x, -10.3, 2.9, 90, int(x) + 40, 2.6, 4, 0x8a6a48, 8, True, 0.112)
    for x in (-13, -3, 7, 16): lampc(S, x, -9.2, H, 2.4, 0.3, 200, 0xf2f6ff, 1.6)
road(-36, -13.2, 48, 9.2)
for i in range(13): S.box(-59 + i * 3.7, -14.6, 0.12, 5.4, 0.006, 0.022, 'paint', 0xe9e7dd, 0, bottom=False, dens=0.4)
for i, (k, c) in enumerate(((0, 0xb63a34), (1, 0x3d6f9c), (3, 0xe4e4e0), (4, 0x4a7a56), (6, 0xd9a13c), (8, 0x3a4048), (9, 0x8fa7b5), (11, 0xc8c3b6))): car(S, -57.1 + k * 3.7, -14.4, 90 if i % 2 else 270, c, 0.02, 'van' if i in (2, 6) else 'car')
container(S, -58.6, -46.6, 0x3f6f8c, 0); container(S, -51.6, -46.8, 0xa84f3a, 0); crate(S, -46, -45, 1.4, 0, 12); crate(S, -44.2, -45.6, 1.1, 0, -8); crate(S, -45.2, -47.2, 1.2); [barrel(S, -40 + i * 1.0, -46 - (i % 2) * 0.8, (0x3a6a92, 0xb0452f, 0x4d7f52)[i % 3]) for i in range(5)]; road(-36, -46.5, 48, 8)
# ------------------------------------------------ school
with place(S, 36, -32, 0):
    H = 3.5; WD_, DP = 44, 22; shell(S, WD_, DP, H, BRK, 0xf0ebdd, 'brick', dict(s=[(0, 3.0, 0, 2.5)] + [(x, 2.6, 0.9, 2.5) for x in (-19, -15, -11, 11, 15, 19)], n=[(x, 2.6, 0.9, 2.5) for x in (-19, -15, -11, -3, 3, 11, 15, 19)], w=[(0, 1.6, 0, 2.3)], e=[(0, 1.6, 0, 2.3)]), 0x6a5a52, floor=('tile', 0xcfc6b2), frame=0xe8e2d2)
    for x in (-19, -15, -11, 11, 15, 19): pane(S, x, 10.85, 2.6, 1.6, 1.0, 0, 1)
    for x in (-19, -15, -11, -3, 3, 11, 15, 19): pane(S, x, -10.85, 2.6, 1.6, 1.0, 0, 1)
    S.box(0, 11.6, 6.4, 1.6, 0.3, 2.9, 'plaster', 0xe8e2d2, 0.04, solid=True); [S.cyl(u, 12.1, 0.16, 2.9, 0, 14, mat='plaster', col=0xe8e2d2, solid=True) for u in (-2.8, 2.8)]; S.box(0, 11.1, 9, 0.2, 1.1, 3.55, 'plaster', 0xe8e2d2, 0.04); S.decal('school', (0, 4.1, 11.2), 7, n=(0, 0, 1), up=(0, 1, 0), off=0.02)
    hall = [(5.4, 6.9, 0, 2.3), (17.0, 18.6, 0, 2.3), (25.0, 26.6, 0, 2.3), (36.6, 38.1, 0, 2.3)]
    wall(S, (-21.7, -2.1), (21.7, -2.1), H - 0.1, 0.18, 0.1, col=0xe5d9b8, holes=hall, frame=0x8c5a38, bev=0); wall(S, (-21.7, 2.1), (-3.2, 2.1), H - 0.1, 0.18, 0.1, col=0xe5d9b8, holes=[(5.4, 6.9, 0, 2.3), (13.4, 14.9, 0, 2.3)], frame=0x8c5a38, bev=0); wall(S, (3.2, 2.1), (21.7, 2.1), H - 0.1, 0.18, 0.1, col=0xe5d9b8, holes=[(3.6, 5.1, 0, 2.3), (12, 13.5, 0, 2.3)], frame=0x8c5a38, bev=0)
    for x, c in ((-7.2, 0x9fb9c4), (7.2, 0xd9b48a)): wall(S, (x, -10.7), (x, -2.2), H - 0.1, 0.18, 0.1, col=c, bev=0)
    for x in (-3.2, 3.2): wall(S, (x, 2.2), (x, 10.7), H - 0.1, 0.18, 0.1, col=0xc7d0b8, bev=0)
    S.box(0, -1.98, 43, 0.03, 0.9, 0.112, 'paint', 0x4a7d8c, 0, sides='s', bottom=False)
    for x, n, c in ((-19.4, 9, (0x2f6f9c, 0x3a86b8)), (-9.75, 20, (0xc0483a, 0xd1604a)), (0.1, 11, (0xd9a13c, 0xe4b455)), (9.9, 20, (0x4a8a58, 0x5fa06a)), (19.3, 9, (0x2f6f9c, 0x3a86b8))): lockers(S, x, -1.72, n, 0, c, 1.9, 0.112)
    for x, n, c in ((-11.5, 11, (0x6a4f8c, 0x7d62a0)), (11.75, 12, (0xc0483a, 0xd1604a))): lockers(S, x, 1.72, n, 180, c, 1.9, 0.112)
    for x in (-18, -10, -2, 6, 14, 20): lampc(S, x, 0, H, 2.4, 0.4, 150, 0xfff4e0, 1.8)
    def classroom(x0, x1, z0, z1, tint, seats, face, seed):   # face = +1 board on the north wall
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; r = np.random.default_rng(seed); zb = z0 + 0.12 if face > 0 else z1 - 0.12; n = (0, 0, face)
        S.box(cx, zb, 3.9, 0.06, 1.7, 1.0, 'wood', 0x8c5a38, 0.02); S.decal('board', (cx, 1.85, zb + face * 0.03), 3.6, n=n, up=(0, 1, 0), off=0.01); table(S, cx + 1.6, zb + face * 1.4, 1.5, 0.7, 0.76, 0, 0x9c6b40, y=0.112)
        for i in range(3):
            for j in range(3): x, z = cx - 2.8 + j * 2.6, cz + face * (-0.4 + i * 1.5); table(S, x, z, 1.1, 0.55, 0.72, 0, 0xd8b98a, y=0.112); chair(S, x, z + face * 0.62, 0 if face < 0 else 180, seats[(i + j) % len(seats)], y=0.112)
        for u in (x0 + 2.6, x1 - 2.6): lampc(S, u, cz, H, 2.2, 0.4, 170, 0xfff6e8, 1.8)
    classroom(-21.6, -7.3, -10.7, -2.2, 0x9fb9c4, (0x3a76a8, 0xc85a40), 1, 1); bookcase(S, -8.0, -6.0, 270, 2.4, 1.5, 3, 0xb98a5c, 0.112); S.decal('map', (-21.62, 1.9, -7.0), 2.6, n=(1, 0, 0), up=(0, 1, 0)); plant(S, -21.0, -9.9, 1.2, 4, y=0.112)
    # art room: paint everywhere
    S.box(0, -10.6, 14.1, 0.03, 1.3, 0.112, 'paint', 0xd87f4a, 0, sides='s', bottom=False)
    for i in range(90): a, b = q.uniform(-6.8, 6.8), q.uniform(-10.2, -2.6); S.cyl(a, b, q.uniform(0.06, 0.3), 0.006, 0.113, 9, mat='paint', col=[0xc8443c, 0x2f6fb0, 0xe5b93c, 0x4f9a5a, 0x8a4f9c, 0xe58a3c][i % 6], bev=0, bottom=False, dens=0.3, side=False)
    for i in range(4): table(S, -4.2 + (i % 2) * 8.0, -8.2 + (i // 2) * 2.6, 2.2, 1.0, 0.76, 0, 0xe2ddd0, y=0.112); [S.cyl(-4.2 + (i % 2) * 8.0 - 0.7 + j * 0.35, -8.2 + (i // 2) * 2.6, 0.07, 0.14, 0.872, 9, mat='paint', col=[0xc8443c, 0x2f6fb0, 0xe5b93c, 0x4f9a5a, 0x8a4f9c][j], bev=0.01) for j in range(5)]
    for i in range(5):   # easels
        x, z = -1.8 + (i % 3) * 1.9 - (0.9 if i > 2 else 0), -9.4 if i < 3 else -4.2; S.tube([(x - 0.35, 0.112, z), (x, 1.9, z - 0.15)], 0.025, 5, 'wood', 0xa9793f); S.tube([(x + 0.35, 0.112, z), (x, 1.9, z - 0.15)], 0.025, 5, 'wood', 0xa9793f); S.tube([(x, 0.112, z - 0.6), (x, 1.8, z - 0.15)], 0.025, 5, 'wood', 0xa9793f); S.box(x, z - 0.02, 0.9, 0.04, 0.9, 0.85, 'paint', 0xf3f0e8, 0.01); S.decal(f'p{(i * 3) % 12}', (x, 1.3, z + 0.01), 0.75, n=(0, 0, 1), up=(0, 1, 0), dens=0.4); S.block(x, z - 0.2, 0.7, 0.5, 1.8, 0.1)
    for u in (-4, 4): lampc(S, u, -6.4, H, 2.2, 0.4, 170, 0xfff6e8, 1.8)
    # library
    for i, z in enumerate((-9.4, -7.2, -5.0)): [bookcase(S, 11.6 + j * 2.5, z + 0.19 * s_, 0 if s_ > 0 else 180, 2.4, 2.0, i * 9 + j + s_, 0x8a5f3e, 0.112) for j in range(3) for s_ in (1, -1)]
    for z in (-9.4, -6.9, -4.4): bookcase(S, 21.45, z, 270, 2.3, 2.4, int(z * 3) + 70, 0x7a4f30, 0.112)
    table(S, 9.0, -8.0, 1.0, 2.0, 0.74, 0, 0x9c6b40, y=0.112); chair(S, 8.0, -8.0, 90, 0x7a3a34, y=0.112); rug(S, 9.2, -4.2, 2.8, 2.2, (0x8c3a34, 0xd9b77a, 0x2f4a5c), 0, 0.112); [S.ball(8.6 + i * 0.9, 0.38, -4.2 + 0.3 * (i % 2), 0.42, 12, 8, 'fabric', (0x3f7f8c, 0xd98a3c)[i], 0.7) for i in range(2)]
    for u in (10.4, 17.6): lampc(S, u, -6.4, H, 2.4, 0.4, 170, 0xffeeda, 1.8)
    classroom(-21.6, -3.4, 2.2, 10.7, 0xc7d0b8, (0x4a8a58, 0xd9a13c), -1, 5); S.decal('map', (-21.62, 1.9, 6.0), 2.6, n=(1, 0, 0), up=(0, 1, 0)); bookcase(S, -3.6, 5.0, 270, 2.4, 1.5, 33, 0xb98a5c, 0.112)
    # canteen
    for i in range(3):
        for j in range(2): x, z = 7.4 + i * 4.6, 5.0 + j * 2.6; table(S, x, z, 3.0, 0.8, 0.74, 0, (0xd9a13c, 0x4f8fa8)[(i + j) % 2], y=0.112, mat='paint'); [bench(S, x, z + e * 0.75, 90 + 90 * e, 2.6, (0xd9a13c, 0x4f8fa8)[(i + j) % 2], 0.112) for e in (-1, 1)]
    cabinet(S, 12.4, 10.2, 8.0, 180, 0xdfe3e6, 0xb9bec6, 0.95, 0.7, 0.112, 8, 'metal'); vend(S, 20.8, 4.4, 270, 0x3c7a4c, 0.112)
    for u in (8, 16): lampc(S, u, 6.3, H, 2.4, 0.4, 190, 0xfff6e8, 1.8)
    # lobby
    rug(S, 0, 6.4, 3.4, 5.0, (0x7a3a34, 0xb98a4a, 0x7a3a34), 0, 0.112, 3); lampc(S, 0, 6.4, H, 1.6, 1.6, 190, 0xfff2de, 1.6); [plant(S, e * 2.6, 9.9, 1.6, 5 + e, y=0.112) for e in (-1, 1)]; [frame(S, f'p{i}', -3.09, 1.8, 3.6 + i * 2.4, 1.5, (1, 0, 0)) for i in range(3)]; [frame(S, f'p{i + 3}', 3.09, 1.8, 3.6 + i * 2.4, 1.5, (-1, 0, 0)) for i in range(3)]
# school yard: court and climbing frame
S.box(24, -14.0, 24, 10.6, 0.03, 0, 'rubber', 0xb5613f, 0, bottom=False, solid=False); S.box(24, -14.0, 14, 8.6, 0.006, 0.031, 'rubber', 0x3f7a66, 0, bottom=False)
for a, b, c, d in ((24, -18.2, 14, 0.12), (24, -9.8, 14, 0.12), (17, -14, 0.12, 8.6), (31, -14, 0.12, 8.6), (24, -14, 0.12, 8.6)): S.box(a, b, c, d, 0.006, 0.038, 'paint', 0xefece2, 0, bottom=False)
S.ring(24, -14, 0.046, 1.4, 1.52, 30, 'paint', 0xefece2)
for e in (-1, 1): x = 24 + e * 7.6; S.tube([(x, 0, -14), (x, 3.0, -14), (x - e * 0.8, 3.4, -14)], 0.08, 8, 'metal', 0x3a4049); S.box(x - e * 0.85, -14, 0.06, 1.8, 1.1, 2.9, 'paint', 0xf0ede4, 0.02); S.ring(x - e * 1.15, -14, 3.05, 0.2, 0.24, 18, 'metal', 0xd8622c, h=0.03); S.block(x, -14, 0.2, 0.2, 3.0)
with place(S, 45, -14):   # climbing tower with slide
    S.cyl(0, 0, 6.2, 0.05, 0, 24, mat='sand', col=0xdcc08c, bev=0, bottom=False)
    for k, (x, z, h, c) in enumerate(((-1.6, 0, 1.6, 0xc0483a), (1.6, 0, 2.2, 0x3a76a8))):
        for a in (-1, 1):
            for b in (-1, 1): S.box(x + a * 0.85, z + b * 0.85, 0.14, 0.14, h + 1.9, 0, 'wood', 0x9a6a42, 0.02, bottom=False, solid=True)
        S.box(x, z, 1.9, 1.9, 0.12, h - 0.12, 'wood', 0xb98a5c, 0.02, solid=True); S.prism([(x - 1.15, z - 1.15), (x + 1.15, z - 1.15), (x + 1.15, z + 1.15), (x - 1.15, z + 1.15)], h + 1.8, h + 2.9, 'paint', c, 0.02, scale1=0.1)
    S.ramp(-1.6, 2.25, 1.4, 2.6, 1.6, '-z', 0, 'wood', 0x9a6a42, steps=6); S.grid([[(1.6 + v * 0.5, 2.15 - 2.1 * t if 1 else 0, 0.95 + 3.0 * t) for v in (-1, -0.9, 0.9, 1)] if False else [(1.6 + v * 0.5, 2.15 * (1 - t) ** 1.3 + 0.12 + (0.25 if abs(v) == 1 else 0), 0.95 + 3.0 * t) for v in (-1, -0.92, 0.92, 1)] for t in np.linspace(0, 1, 8)], 'metal', 0xd9a13c, double=True); S.ramp(1.6, 2.4, 1.0, 3.0, 2.1, '-z', 0.1, 'paint', 0xd9a13c) if False else S.ramps.append([1.6, 2.45, 1.0, 3.0, 2.05, 0.12, '-z'])
    S.box(0, 0, 1.3, 0.9, 0.1, 1.5, 'wood', 0xb98a5c, 0.02, solid=True)
    for i in range(2): x = -3.6 + 0 * i; S.tube([(-4.6, 0, -2.4 + i * 3.2), (-4.0, 2.4, -2.4 + i * 3.2)], 0.06, 6, 'metal', 0xc0483a); S.tube([(-3.4, 0, -2.4 + i * 3.2), (-4.0, 2.4, -2.4 + i * 3.2)], 0.06, 6, 'metal', 0xc0483a)
    S.tube([(-4.0, 2.4, -2.4), (-4.0, 2.4, 0.8)], 0.06, 6, 'metal', 0xc0483a); [S.box(-4.0, -1.5 + i * 1.5, 0.3, 0.55, 0.05, 0.5, 'rubber', 0x2d3138, 0.01) for i in range(2)]; [S.tube([(-4.0, 2.4, -1.5 + i * 1.5 + e * 0.24), (-4.0, 0.52, -1.5 + i * 1.5 + e * 0.24)], 0.015, 4, 'metal', 0x9aa1ab, caps=False) for i in range(2) for e in (-1, 1)]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'town2.py')).read())
