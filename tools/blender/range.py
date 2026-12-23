"""TRAINING RANGE: a clean white hall under the open sky, same family as the Grid Arena. Shooting lanes with distance lines on the right, a movement course on the left."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build import *
LM, SPP = args(); S = Stage('range', LM); S.dens = 0.8
WH, WS, FL, BL, PL, DK2 = 0xe6e9f1, 0xd3d9e7, 0xd6dce9, 0x2f66dc, 0xc9d1e2, 0x24272d
YEL, ORG, RED, GRN, PUR = 0xf2b52f, 0xee8b2c, 0xd8432f, 0x3fae5a, 0x8a5ad0
W, D, H = 44, 100, 9
S.image('ad', art.ad(384)); S.image('sign', art.sign(620, 130, 'TRAINING RANGE', art.C(0x8fc4ff), 0x1d3050)); S.image('course', art.sign(420, 120, 'MOVE COURSE', art.C(YEL), 0x1d3050))
tg = art.Pic(360, 360); [tg.circle(180, 180, r, art.C(c)) for r, c in ((172, 0xf6f7fa), (140, RED), (104, 0xf6f7fa), (68, RED), (30, 0xf6f7fa))]; S.image('target', tg.out()); S.image('chev', art.chevron(220, 130, (47, 102, 220, 235)))
for t, c in (('10', GRN), ('20', YEL), ('40', ORG), ('60', RED), ('80', PUR)): S.image('d' + t, art.label(t + ' M', 130, c, 'black', 8))
def B(x, z, w, d, h, y=0, c=WH, mat='grid', solid=True, bev=0.06): S.box(x, z, w, d, h, y, mat, c, bev, 0, solid=solid)
def edge(x, z, w, d, y, c=BL): S.box(x, z, w + 0.05, d + 0.05, 0.1, y - 0.24, 'paint', c, 0.015)
ground(S, W, D, 'grid', FL, 8, 0.01)
for a, b, c, d in ((0, 50.5, 46, 1), (0, -50.5, 46, 1), (22.5, 0, 1, 100), (-22.5, 0, 1, 100)): S.box(a, b, c, d, H, 0, 'grid', WS, 0.05, bottom=False); S.box(a, b, c + 0.1, d + 0.1, 0.3, H, 'paint', WH, 0.06)
fence(S, W, D, 16)
for s in (1, -1):
    for z in range(-44, 45, 8): S.box(s * 21.88, z, 0.26, 1.5, H, 0, 'panel', WH, 0.05, bottom=False)
    S.box(s * 21.96, 0, 0.12, D, 0.42, 0, 'panel', PL, 0.03, bottom=False); S.box(s * 21.95, 0, 0.14, D, 0.5, 7.1, 'paint', BL, 0.02); S.box(0, s * 49.95, W, 0.14, 0.5, 7.1, 'paint', BL, 0.02); S.box(0, s * 49.96, W, 0.12, 0.42, 0, 'panel', PL, 0.03, bottom=False)
    for z in range(-40, 41, 8): S.box(s * 21.95, z, 0.12, 4.6, 0.16, 6.3, 'light', 0xf4f8ff, 0.0, glow=1.2)
# start: dark mat, counter
S.dens = 1.0; S.box(0, 43.5, 43.2, 11, 0.02, 0, 'rubber', 0x3d4a66, 0.0, bottom=False)
B(4, 38, 14, 0.6, 1.1, 0, WH); S.box(4, 38, 14.2, 0.9, 0.1, 1.1, 'paint', BL, 0.03); [S.box(-2.6 + i * 2.2, 37.66, 1.6, 0.06, 0.7, 0.2, 'panel', PL, 0.02) for i in range(7)]
for i in range(3): S.decal('chev', (-12, 0, 36.6 - i * 1.4), 1.5, up=(0, 0, -1))
# lanes
for z, t, c in ((32, '10', GRN), (22, '20', YEL), (2, '40', ORG), (-18, '60', RED), (-38, '80', PUR)):
    S.box(8.5, z, 20, 0.5, 0.03, 0, 'paint', c, 0.0, bottom=False); S.decal('d' + t, (-0.4, 0.0, z + 1.2), 2.4, up=(0, 0, -1)); S.decal('d' + t, (18.0, 0.0, z + 1.2), 2.4, up=(0, 0, -1))
    B(4, z - 1.45, 3.0, 0.3, 3.2, 0, WH); edge(4, z - 1.45, 3.0, 0.3, 3.2, c); S.decal('target', (4, 1.75, z - 1.295), 2.2, n=(0, 0, 1), up=(0, 1, 0)); [S.box(4 + e * 1.3, z - 1.45, 0.3, 0.9, 0.12, 0, 'metal', DK2, 0.02, bottom=False) for e in (1, -1)]
for z in (22, 2):
    S.box(14, z, 12, 0.34, 0.1, 0, 'metal', DK2, 0.02, bottom=False); S.box(14, z, 11.8, 0.1, 0.05, 0.1, 'metal', 0x8d949f, 0); [S.box(14 + e * 6.1, z, 0.3, 0.7, 0.5, 0, 'metal', YEL, 0.05, bottom=False) for e in (1, -1)]
for x, z in ((9.6, 12), (17.6, -8), (10.0, -28)): B(x, z, 2.6, 0.7, 1.2); edge(x, z, 2.6, 0.7, 1.2)
S.box(-3.4, 0.0, 0.3, 72, 0.5, 0, 'panel', PL, 0.05, bottom=False, solid=True); S.box(-3.4, 0.0, 0.36, 72, 0.1, 0.5, 'paint', BL, 0.02)
# movement course: steps, tunnel, hurdles, hill
for z, h in ((30, 1.0), (26, 2.0), (22, 3.0)): B(-12, z, 3, 3, h, 0, WH); edge(-12, z, 3, 3, h, YEL)
for x in (-15.5, -8.5): B(x, 12, 0.6, 6, 1.4, 0, WS)
B(-12, 12, 7.6, 6, 0.4, 1.4, WH); edge(-12, 12, 7.6, 6, 1.74, BL)
for z in (0, -6): B(-12, z, 6, 1, 1.1, 0, WH); edge(-12, z, 6, 1, 1.1, RED)
B(-12, -20, 8, 8, 3.0); edge(-12, -20, 8, 8, 3.0, GRN); S.ramp(-12, -12.5, 6, 7, 3.0, '-z', 0, 'grid', WH, side_col=WS)
B(-20.0, -34, 3.2, 14, 4.2); edge(-20.0, -34, 3.2, 14, 4.2, PUR); B(-9.0, -34, 1.6, 14, 4.2); edge(-9.0, -34, 1.6, 14, 4.2, PUR); S.ramp(-16.4, -46.0, 3.6, 5.0, 4.2, '+z', 0, 'grid', WH, side_col=WS) if False else None
S.box(0, 49.9, 9.4, 0.14, 2.1, 3.6, 'metal', 0x1d3050, 0.04); S.decal('sign', (0, 4.65, 49.82), 9.0, n=(0, 0, -1), up=(0, 1, 0), glow=0.4); S.decal('course', (-21.86, 4.4, 28), 6.0, n=(1, 0, 0), up=(0, 1, 0), glow=0.4); S.decal('ad', (9.0, 4.4, 49.98), 1.9, n=(0, 0, -1), up=(0, 1, 0), col=0x101216)
S.layer = 'far'; towers(S, 5, 34, 82, 150, [0xa9c6ff, 0xbcd3ff, 0x97b8fb], 18, 64, y=-10); S.layer = 'main'
S.lamp('sun', (0, 30, 0), 3.0, 0xfff6e8, dir=(0.62, -1, -0.42), angle=0.8)
if __name__ == '__main__': run(S, (0x3f78e6, 0xcfdefa, 1.05), SPP)
