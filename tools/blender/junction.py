"""RIFT JUNCTION: a downtown crossing. A yellow tram has come off its raised track and lies across the middle; the broken track is a ramp up to the line. A corner diner on one side, a cracked parking deck on the other."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build import *
LM, SPP = args(); S = Stage('junction', LM); S.dens = 0.95
ASP, WALK, KERB, BRK, CRM, TEAL, YEL, NAVY, CON, TR = 0x565b66, 0x9da3ae, 0x868c98, 0xa9604c, 0xd9cdb6, 0x2c8c88, 0xf2b52f, 0x24446e, 0x9fa4af, 0xcfc9bc
W, D = 56, 60
S.image('ad', art.ad(384)); S.image('win', window_art()); S.image('win2', window_art(glass=(0x2c3f58, 0x587a9a), frame=0x3c434e, bars=2)); S.image('haz', art.hazard())
S.image('diner', art.sign(640, 150, 'CORNER BITE', art.C(YEL), 0x1f3d3c)); S.image('park', art.sign(360, 150, 'PARK DECK', art.C(0x8fc4ff), 0x1d3050)); S.image('closed', art.sign(420, 130, 'ROAD CLOSED', art.C(0xff8a3a), 0x2a2420)); S.image('line', art.sign(420, 110, 'LINE 7  RIFT CITY', art.C(YEL), 0x17191e))
zb = art.Pic(512, 256); [zb.rect(14 + i * 64, 0, 36, 256, (236, 238, 243, 225)) for i in range(8)]; S.image('zebra', zb.out())
ln = art.Pic(48, 512); [ln.rect(14, y, 20, 90, (238, 240, 245, 215)) for y in range(10, 512, 128)]; S.image('dash', ln.out()); sl = art.Pic(48, 256); sl.rect(16, 0, 16, 256, (246, 246, 248, 210)); S.image('solid', sl.out())
bb = art.Pic(720, 380); bb.grad(0, 0, 720, 380, art.C(0x2b5fb8), art.C(0x7a4fd0)); [bb.circle(610, 90, 150 - i * 34, art.C(shade(0x7a4fd0, 0.12 * i))) for i in range(4)]; art.bolt(bb, 610, 90, 62, art.C(0xffd54a)); bb.text(48, 150, 'RUN THE', 78, (255, 255, 255, 255), 'lilita', 'lm'); bb.text(48, 238, 'RIFT', 128, art.C(0xffd54a), 'lilita', 'lm'); bb.text(50, 326, 'every night, all night', 30, (225, 232, 255, 255), 'bold', 'lm'); S.image('bill', bb.out())
# ------------------------------------------------ streets
S.dens = 0.85; ground(S, W, D, 'concrete', ASP, 7.5, 0.02)
for sx in (1, -1):
    for sz in (1, -1): S.box(sx * 19.6, sz * 19.2, 16.8, 21.6, 0.16, 0, 'slab', WALK, 0.0, bottom=False, solid=True); S.box(sx * 11.15, sz * 19.2, 0.26, 21.8, 0.18, 0, 'concrete', KERB, 0.04, bottom=False); S.box(sx * 19.6, sz * 8.35, 17, 0.26, 0.18, 0, 'concrete', KERB, 0.04, bottom=False)
with twin(S):
    S.decal('zebra', (0, 0, 9.9), 20, 2.3); S.decal('zebra', (12.8, 0, 0), 15, 2.3, up=(1, 0, 0)); S.decal('dash', (5.4, 0, 20.4), 0.55, 18); S.decal('dash', (-5.4, 0, 20.4), 0.55, 18); S.decal('dash', (21.5, 0, 0), 0.55, 12, up=(1, 0, 0))
    for x, z in ((8.6, 14.8), (-3.4, 25.0)): S.cyl(x, z, 0.5, 0.02, 0, 18, mat='metal', col=0x3c4048, bev=0.0, bottom=False)
# ------------------------------------------------ the derailed tram: walk through it or over it
def tram():
    L, w, h, y0 = 15.6, 3.3, 2.75, 0.42; hw = w / 2; doors = [(-3.4, 1.7), (3.4, 1.7)]; T = 0.16
    S.box(0, 0, L - 0.6, w - 0.25, 0.3, 0.14, 'metal', 0x2b2e35, 0.05); S.box(0, 0, L - 0.2, w, 0.16, y0 - 0.12, 'metal', 0x6d727c, 0.03, solid=False); S.block(0, 0, L - 0.2, w, y0 + 0.04, 0)
    for u in (-5.4, -1.0, 1.0, 5.4):
        for v in (-1, 1): S.tube([(u, 0.3, v * 1.2), (u, 0.3, v * 1.42)], 0.32, 14, 'metal', 0x3a3e46)
    for v in (-1, 1):
        x = -L / 2 + 1.5
        segs = [(-6.3, -4.25), (-2.55, 2.55), (4.25, 6.3)]
        for a, b in segs:
            c = (a + b) / 2; S.box(c, v * (hw - T / 2), b - a, T, 0.95, y0 + 0.04, 'metal', YEL, 0.03); S.box(c, v * (hw - T / 2), b - a, T, 0.62, y0 + h - 0.62, 'metal', YEL, 0.03); S.box(c, v * (hw + 0.004), b - a, 0.03, 0.12, y0 + 0.52, 'metal', NAVY, 0.0)
            n = max(1, round((b - a) / 1.7)); S.block(c, v * (hw - T / 2), b - a, T, 0.98, y0); S.block(c, v * (hw - T / 2), b - a, T, 0.62, y0 + h - 0.62)
            for i in range(n + 1): S.box(a + (b - a) * i / n, v * (hw - T / 2), 0.16, T, 1.22, y0 + 0.96, 'metal', 0x2b2e35, 0.02)
            for i in range(n): S.box(a + (b - a) * (i + 0.5) / n, v * (hw - T / 2), (b - a) / n - 0.16, 0.03, 0.09, y0 + 0.98, 'metal', 0xc6cad2, 0.0)
        for d, dw in doors: S.box(d, v * (hw - T / 2), dw + 0.06, T + 0.04, 0.26, y0 + h - 0.62, 'metal', 0x2b2e35, 0.02); S.box(d, v * (hw - T / 2), dw, T, 0.4, y0 + h - 0.36, 'metal', YEL, 0.02); S.block(d, v * (hw - T / 2), dw, T, 0.4, y0 + h - 0.4); S.box(d, v * (hw + 0.1), dw, 0.36, 0.08, 0.26, 'metal', 0x2b2e35, 0.02)
        for d, dw in doors:
            for e in (-1, 1): S.box(d + e * (dw / 2 + 0.02), v * (hw - T / 2 - 0.02), 0.1, T + 0.08, h - 0.6, y0, 'metal', 0xf4f1e6, 0.02)
    for e in (-1, 1):   # blue glass noses
        S.prism([(e * 6.3, hw), (e * 7.35, hw - 0.12), (e * 7.8, hw - 0.7), (e * 7.8, -hw + 0.7), (e * 7.35, -hw + 0.12), (e * 6.3, -hw)][::1 if e < 0 else -1], y0, y0 + 0.98, 'metal', YEL, 0.05); S.prism([(e * 6.3, hw - 0.04), (e * 7.3, hw - 0.16), (e * 7.72, hw - 0.72), (e * 7.72, -hw + 0.72), (e * 7.3, -hw + 0.16), (e * 6.3, -hw + 0.04)][::1 if e < 0 else -1], y0 + 0.98, y0 + 2.2, 'metal', 0x3f78b8, 0.03, scale1=0.97, c=(e * 6.3, 0))
        S.prism([(e * 6.3, hw), (e * 7.2, hw - 0.12), (e * 7.6, hw - 0.7), (e * 7.6, -hw + 0.7), (e * 7.2, -hw + 0.12), (e * 6.3, -hw)][::1 if e < 0 else -1], y0 + 2.18, y0 + h, 'metal', YEL, 0.08); S.block(e * 7.05, 0, 1.5, w - 0.2, h, y0)
        for v in (-0.95, 0.95): S.box(e * 7.8, v, 0.06, 0.4, 0.2, y0 + 0.5, 'light', 0xfff3d4, 0.0, glow=1.2)
        S.decal('line', (e * 7.62, y0 + 2.47, 0), 1.5, n=(e, 0, 0), up=(0, 1, 0), glow=0.6)
    S.box(0, 0, 12.7, w, 0.16, y0 + h - 0.1, 'metal', 0xe9b02c, 0.05); S.block(0, 0, L - 0.9, w, 0.2, y0 + h - 0.12)
    S.box(0, 0, 4.4, 1.7, 0.34, y0 + h + 0.05, 'metal', 0x2b2e35, 0.06, solid=True); [S.box(-1.8 + i * 0.4, 0, 0.12, 1.4, 0.05, y0 + h + 0.38, 'metal', 0x4a4f59, 0) for i in range(10)]
    for u in (-4.4, 4.4): S.box(u, 0, 1.0, 1.0, 0.3, y0 + h + 0.05, 'metal', 0x3a3e46, 0.05, solid=True); S.cyl(u, 0, 0.32, 0.03, y0 + h + 0.35, 14, mat='metal', col=0x6d727c, bev=0)
    for u in (-5.6, 5.6):
        for v in (-1.05, 1.05): S.box(u, v, 1.0, 0.7, 0.42, y0 + 0.04, 'fabric', 0x3566a8, 0.06, solid=True); S.box(u + (0.44 if u > 0 else -0.44), v, 0.14, 0.7, 0.75, y0 + 0.44, 'fabric', 0x3566a8, 0.05)
    for v in (-1.1, 1.1): S.box(0, v, 3.6, 0.62, 0.42, y0 + 0.04, 'fabric', 0x3566a8, 0.06, solid=True); S.box(0, v * 1.22, 3.6, 0.1, 0.5, y0 + 0.44, 'fabric', 0x3566a8, 0.04)
    for u in (-4.2, -2.5, 2.5, 4.2): S.tube([(u, y0, 0), (u, y0 + h - 0.1, 0)], 0.03, 6, 'metal', YEL)
    for u in (-3.4, 0, 3.4): S.box(u, 0, 1.6, 0.2, 0.04, y0 + h - 0.14, 'light', 0xf6f8ff, 0, glow=1.6)
    S.lamp('area', (0, y0 + h - 0.2, 0), 55, 0xf0f4ff, 10, 0.5)
S.dens = 1.1
with place(S, 0, 0, 21): tram()
# ------------------------------------------------ the raised line, broken in the middle
S.dens = 0.9; TH = 4.6
with twin(S):
    S.box(0, 22.6, 2.9, 16.8, 0.7, TH - 0.7, 'concrete', CON, 0.06, solid=True)
    for v in (-1, 1): S.box(v * 1.32, 22.6, 0.26, 16.8, 0.42, TH, 'concrete', shade(CON, 0.08), 0.05); S.block(v * 1.32, 22.6, 0.26, 16.8, 0.42, TH); S.box(v * 0.62, 22.6, 0.14, 16.8, 0.1, TH, 'metal', 0x6d727c, 0.02); S.box(v * 1.47, 22.6, 0.04, 16.8, 0.16, TH - 0.4, 'metal', YEL, 0.0)
    for z in (17.2, 29.2): S.box(0, z, 1.5, 1.7, TH - 1.2, 0, 'concrete', CON, 0.1, solid=True, bottom=False); S.box(0, z, 2.7, 1.9, 0.55, TH - 1.22, 'concrete', shade(CON, 0.05), 0.08); S.decal('haz', (0, 0.7, z - 0.862), 1.4, 0.26, n=(0, 0, -1), up=(0, 1, 0)); S.decal('haz', (0, 0.7, z + 0.862), 1.4, 0.26, n=(0, 0, 1), up=(0, 1, 0))
    # fallen piece: the way up
    S.ramp(0, 10.1, 2.9, 8.2, TH, '+z', 0, 'concrete', CON, side_col=shade(CON, -0.06))
    for v in (-1, 1):
        f = lambda t, h: (v * 1.32, t * TH + h, 6.0 + t * 8.2)
        for (t0, t1) in ((0.12, 1.0),): S.tube([f(t0, 0.2), f(t1, 0.2)], 0.17, 4, 'concrete', shade(CON, 0.08)); S.tube([(v * 0.62, t0 * TH + 0.05, 6 + t0 * 8.2), (v * 0.62, TH + 0.05, 14.2)], 0.06, 4, 'metal', 0x6d727c)
    for i, (x, z, r, h) in enumerate(((1.9, 6.4, 0.75, 0.6), (-2.1, 7.4, 0.95, 0.75), (2.5, 8.7, 0.6, 0.5), (-2.7, 5.4, 0.5, 0.4))): rock(S, x, z, r, h, i + 3, shade(CON, -0.05), 'concrete')
    for x, a in ((-0.9, 0.4), (0.2, -0.3), (0.95, 0.2)): S.tube([(x, TH - 0.35, 14.25), (x + a * 0.3, TH - 0.45, 13.7), (x + a, TH - 0.9, 13.3)], 0.03, 5, 'metal', 0x8a4a34)
# ------------------------------------------------ corner diner
def slab_with_hole(x0, x1, z0, z1, hx0, hx1, hz0, hz1, y, t, mat, col):
    for a, b, c, d in ((x0, x1, z0, hz0), (x0, x1, hz1, z1), (x0, hx0, hz0, hz1), (hx1, x1, hz0, hz1)):
        if b - a > 0.05 and d - c > 0.05: S.box((a + b) / 2, (c + d) / 2, b - a, d - c, t, y, mat, col, 0.0, solid=True)
def diner():
    H = 3.7; k = dict(mat='brick', col=BRK, frame=CRM, fw=0.16, bev=0.0); S.dens = 1.0
    wall(S, (-6.8, -6.8), (6.8, -6.8), H, 0.36, holes=[(1.2, 4.6, 0.85, 2.75), (5.8, 7.8, 0, 2.75), (9.0, 12.4, 0.85, 2.75)], **k); wall(S, (-6.8, 6.8), (6.8, 6.8), H, 0.36, holes=[(8.2, 10.0, 0, 2.6), (2.0, 4.6, 1.1, 2.5)], **k)
    wall(S, (-6.8, -6.6), (-6.8, 6.6), H, 0.36, holes=[(1.2, 4.2, 0.85, 2.75), (5.6, 7.6, 0, 2.75), (9.0, 12.0, 0.85, 2.75)], **k); wall(S, (6.8, -6.6), (6.8, 6.6), H, 0.36, **k)
    n = 12; P = 13.2 / n
    for i in range(n):   # check floor
        for j in range(n): x, z = -6.6 + P * i, -6.6 + P * j; S.face('tile', [(x, 0.02, z + P), (x + P, 0.02, z + P), (x + P, 0.02, z), (x, 0.02, z)], (0xf0ece2, 0x2f3b40)[(i + j) % 2], dens=0.5)
    slab_with_hole(-7, 7, -7, 7, 4.7, 6.6, -1.4, 4.4, H, 0.35, 'concrete', 0xc3c7cf); S.box(5.65, 1.5, 0.02, 0.02, 0.02, 0, 'paint', CRM, 0)
    stairs(S, 5.65, 2.2, 1.7, 7.2, H + 0.35, '-z', 0, 'wood', 0xa87a4c); rail(S, [(4.62, -1.4), (4.62, 4.4), (6.62, 4.4)], H + 0.35, 0.95, 0x2b2e35)
    # roof edge and things on the roof
    for a, b, c, d in ((0, -6.85, 14, 0.3), (-6.85, 0, 0.3, 13.4), (6.85, 0, 0.3, 13.4), (0, 6.85, 14, 0.3)): S.box(a, b, c, d, 0.75, H + 0.35, 'brick', BRK, 0.0, solid=True); S.box(a, b, c + 0.14, d + 0.14, 0.12, H + 1.1, 'plaster', TR, 0.04)
    S.box(-1.6, 2.6, 2.4, 1.7, 1.15, H + 0.35, 'metal', 0xc9cdd5, 0.06, solid=True, bottom=False); S.cyl(-2.1, 2.6, 0.55, 0.06, H + 1.5, 18, mat='metal', col=0x3a3e46, bev=0); S.box(-0.9, 2.6, 0.7, 1.3, 0.05, H + 1.5, 'metal', 0x8f959f, 0.0); S.box(2.0, -3.4, 1.7, 1.7, 1.6, H + 0.35, 'brick', shade(BRK, 0.06), 0.0, solid=True, bottom=False); S.box(2.0, -3.4, 1.9, 1.9, 0.12, H + 1.95, 'plaster', TR, 0.04); crate(S, -4.6, -3.0, 1.2, H + 0.35, 14)
    # awnings and sign
    for ax, c0 in (('z', 1), ('x', 1)):
        for m, L in ((-3.9, 3.7), (3.7, 3.6)):
            n = 8
            for i in range(n):
                a, b = m - L / 2 + L * i / n, m - L / 2 + L * (i + 1) / n; c = (TEAL, 0xf4f1e8)[i % 2]; q = [(a, 3.35, -7.0), (b, 3.35, -7.0), (b, 2.82, -8.0), (a, 2.82, -8.0)]; r = [(a, 2.82, -8.0), (b, 2.82, -8.0), (b, 2.6, -8.02), (a, 2.6, -8.02)]
                if ax == 'x': q, r = [(z, y, x) for x, y, z in q][::-1], [(z, y, x) for x, y, z in r][::-1]
                S.face('fabric', q, c, double=True); S.face('fabric', r, c, double=True)
    S.box(0, -7.12, 5.2, 0.16, 1.2, 3.1, 'metal', 0x24272d, 0.03); S.decal('diner', (0, 3.7, -7.2), 5.0, n=(0, 0, -1), up=(0, 1, 0), glow=0.8); S.box(-7.12, 0.0, 0.16, 4.4, 1.05, 3.15, 'metal', 0x24272d, 0.03); S.decal('diner', (-7.2, 3.68, 0.0), 4.2, n=(-1, 0, 0), up=(0, 1, 0), glow=0.8)
    # counter, stools, booths, shelves
    S.box(1.9, 2.6, 0.9, 5.2, 1.02, 0, 'wood', 0x8a4f36, 0.03, solid=True, bottom=False); S.box(1.9, 2.6, 1.1, 5.4, 0.08, 1.02, 'tile', 0xf0ece2, 0.02)
    for z in (0.7, 1.9, 3.1, 4.3): S.cyl(0.85, z, 0.2, 0.05, 0, 12, mat='metal', col=0x6d727c); S.tube([(0.85, 0, z), (0.85, 0.7, z)], 0.045, 6, 'metal', 0xc6cad2); S.cyl(0.85, z, 0.25, 0.12, 0.7, 14, mat='fabric', col=0xc23a36, bev=0.04)
    for z in (-4.9, 5.0): S.box(-5.4, z, 0.9, 1.5, 0.06, 0.82, 'tile', 0xf0ece2, 0.02); S.tube([(-5.4, 0, z), (-5.4, 0.82, z)], 0.06, 6, 'metal', 0x6d727c); [S.box(-5.4 + e * 0.95, z, 0.6, 1.6, 0.48, 0, 'fabric', TEAL, 0.06, solid=True, bottom=False) or S.box(-5.4 + e * 1.2, z, 0.16, 1.6, 0.75, 0.46, 'fabric', TEAL, 0.05, solid=True) for e in (1, -1)]; S.block(-5.4, z, 0.9, 1.5, 0.88)
    S.box(3.6, -5.9, 3.0, 0.6, 1.9, 0, 'metal', 0xc9cdd5, 0.04, solid=True, bottom=False); [S.box(2.7 + i * 0.95, -5.58, 0.8, 0.04, 1.6, 0.15, 'metal', 0xaeb4be, 0.02) for i in range(3)]
    for x, z in ((-2.2, -2.4), (-2.2, 3.0), (3.4, 0.4)): S.box(x, z, 1.7, 0.34, 0.08, H - 0.1, 'metal', 0x2b2e35, 0.02); S.box(x, z, 1.5, 0.2, 0.03, H - 0.13, 'light', 0xfff0cf, 0, bottom=True, glow=2.2); S.lamp('area', (x, H - 0.2, z), 95, 0xffecc8, 1.5, 0.4)
# ------------------------------------------------ cracked parking deck
def deck():
    H = 3.3; S.dens = 0.95; y1 = H + 0.4
    # deck slab: one corner has fallen away
    P = [(-7, -7), (2.2, -7), (3.0, -5.2), (4.4, -4.6), (4.9, -3.0), (7, -2.4), (7, 7), (-7, 7)]
    hole = (-6.6, -3.2, -5.4, 4.2)   # where the car ramp comes up
    S.prism([(a, b) for a, b in [(-3.2, -7), (2.2, -7), (3.0, -5.2), (4.4, -4.6), (4.9, -3.0), (7, -2.4), (7, 7), (-3.2, 7)]], H, y1, 'concrete', CON, 0.0, bottom=True); S.hull([(-3.2, -7), (2.2, -7), (3.0, -5.2), (4.4, -4.6), (4.9, -3.0), (7, -2.4), (7, 7), (-3.2, 7)], H, y1)
    S.box(-5.1, 5.6, 3.8, 2.8, 0.4, H, 'concrete', CON, 0.0, solid=True); S.box(-6.8, -0.6, 0.4, 9.6, 0.4, H, 'concrete', CON, 0.0, solid=True); S.box(-5.1, -6.2, 3.8, 1.6, 0.4, H, 'concrete', CON, 0.0, solid=True)
    S.ramp(-4.9, -0.6, 3.4, 9.6, y1, '+z', 0, 'concrete', shade(CON, -0.06), side_col=shade(CON, -0.12)); S.decal('haz', (-4.9, 0.06, -5.3), 3.2, 0.3) if False else None
    for x, z in ((-2.6, -6.3), (-2.6, 0), (-2.6, 6.3), (6.3, 6.3), (6.3, 0.4), (1.9, 6.3), (1.6, -0.6), (-6.4, 6.3)): S.box(x, z, 0.7, 0.7, H, 0, 'concrete', shade(CON, 0.04), 0.05, solid=True, bottom=False); [S.box(x, z, 0.74, 0.74, 0.22, 0.5 + i * 0.44, 'paint', (YEL, 0x2b2e35)[i % 2], 0.02) for i in range(2)]
    # parapets
    for a, b, c, d in ((0, 6.86, 14, 0.28), (6.86, 2.4, 0.28, 8.8), (-6.86, 0, 0.28, 13.6), (-2.2, -6.86, 8.4, 0.28)): S.box(a, b, c, d, 0.95, y1, 'concrete', shade(CON, 0.06), 0.04, solid=True); S.box(a, b, c + 0.1, d + 0.1, 0.1, y1 + 0.95, 'metal', NAVY, 0.03)
    S.box(-3.12, -0.9, 0.2, 9.0, 0.9, y1, 'concrete', shade(CON, 0.06), 0.04, solid=True)
    # ground floor low walls
    for a, b, c, d in ((0.4, 6.8, 13.0, 0.3), (6.8, 4.3, 0.3, 4.8)): S.box(a, b, c, d, 1.15, 0, 'concrete', shade(CON, 0.04), 0.04, solid=True, bottom=False)
    # rubble under the hole, steps up to the deck for a good jump
    for i, (x, z, r, h) in enumerate(((5.6, -5.6, 1.5, 1.25), (3.9, -6.2, 1.0, 0.8), (6.4, -3.6, 1.1, 2.3), (4.4, -4.2, 0.8, 1.0), (7.6, -6.6, 0.8, 0.5), (2.6, -7.6, 0.6, 0.4))): rock(S, x, z, r, h, i + 20, shade(CON, -0.04 * (i % 3)), 'concrete')
    for x, z, a, b in ((2.4, -6.6, 0.8, -0.3), (3.3, -5.1, 0.7, -0.6), (4.7, -3.9, 0.9, -0.3), (5.6, -2.8, 0.4, -0.9)): S.tube([(x, H + 0.2, z), (x + a * 0.5, H + 0.12, z + b * 0.5), (x + a, H - 0.3, z + b)], 0.03, 5, 'metal', 0x8a4a34)
    for i in range(4): S.decal('solid', (-1.4 + i * 2.5, 0.012, 3.4), 0.3, 4.2); S.decal('solid', (-1.4 + i * 2.5, y1, 3.6), 0.3, 4.4)
    car(S, 0.0, 3.6, 90, 0x3f7fc4); car(S, 5.0, 3.4, -90, 0xe6e3da); car(S, 2.4, 3.8, 88, 0xc8473c, y1); crate(S, 5.6, 5.4, 1.2, y1, 10); crate(S, -1.6, -4.8, 1.3, y1, -12)
    S.box(6.98, 5.0, 0.12, 3.2, 1.3, 2.3, 'metal', 0x1d3050, 0.03); S.decal('park', (7.05, 2.95, 5.0), 3.0, n=(1, 0, 0), up=(0, 1, 0), glow=0.5)
    for x, z in ((0.2, 2.4), (4.4, 2.4), (-0.8, -3.6)): S.box(x, z, 1.7, 0.26, 0.08, H - 0.1, 'metal', 0x2b2e35, 0.02); S.box(x, z, 1.5, 0.16, 0.03, H - 0.13, 'light', 0xf2f6ff, 0, bottom=True, glow=2.0); S.lamp('area', (x, H - 0.2, z), 80, 0xeaf1ff, 1.5, 0.4)
with twin(S):
    with place(S, 19.2, 16.0, 0, 0.16): diner()
    with place(S, -19.2, 16.0, 0, 0.16): deck()
    # street things
    car(S, 7.6, 21.0, 92, YEL, roof=0xf4f1e8); car(S, -7.4, 13.0, -84, 0x4a8f6a); car(S, 20.6, 4.6, 6, 0x7a5fc0, kind='van'); car(S, -14.6, 4.4, 174, 0xe6e3da)
    barrier(S, 4.0, 16.4, 78); barrier(S, -4.6, 20.0, 12); barrier(S, -9.6, 8.0, 38); barrier(S, 9.8, 6.4, -28); barrier(S, 4.2, 25.0, 0); barrier(S, -5.2, 24.4, 6)
    for x, z in ((3.2, 14.0), (-3.0, 18.4), (9.8, 12.6), (12.6, 6.0)): cone(S, x, z)
    lamp_post(S, 11.9, 25.4, 5.6, -1.0); lamp_post(S, -11.9, 8.9 + 1.0, 5.6, 1.0); lamp_post(S, 25.8, 9.0, 5.6, -0.0, -1.0)
    for x, z, r in ((11.9, 9.2, 0), (-11.9, 26.8, 90)):   # traffic lights
        S.cyl(x, z, 0.2, 0.25, 0.16, 12, mat='metal', col=0x2b2e35); S.tube([(x, 0.2, z), (x, 4.4, z)], 0.075, 8, 'metal', 0x2b2e35); S.block(x, z, 0.24, 0.24, 4.4); S.box(x - 0.05, z, 0.34, 0.34, 1.0, 3.3, 'metal', 0x24272d, 0.04)
        for i, c in enumerate((0x3fd07a, 0xf2b52f, 0xe0463c)):
            S.box(x - 0.235, z, 0.03, 0.2, 0.2, 3.4 + i * 0.29, 'light', c, 0, glow=1.0 if i == 0 else 0.1)
    # hydrant, bins, planters
    S.lathe(12.4, 14.6, [(0.2, 0.16), (0.2, 0.24), (0.14, 0.28), (0.14, 0.66), (0.18, 0.7), (0.15, 0.82), (0, 0.9)], 12, 'metal', 0xd8432f); S.tube([(12.2, 0.52, 14.6), (12.6, 0.52, 14.6)], 0.07, 8, 'metal', 0xd8432f)
    for x, z in ((-12.3, 22.4), (22.4, 24.6)): S.box(x, z, 2.4, 1.1, 0.7, 0.16, 'concrete', shade(CON, 0.05), 0.05, solid=True, bottom=False); S.box(x, z, 2.1, 0.8, 0.05, 0.84, 'dirt', 0x6a5240, 0, bottom=False); tree(S, x, z, 4.2, int(x * 7) & 63, y=0.8, solid=False); S.block(x, z, 0.4, 0.4, 2.6, 0.8); bush(S, x + 0.75, z, 0.55, 3, y=0.86); bush(S, x - 0.75, z, 0.5, 5, y=0.86)
    S.lathe(-12.2, 14.0, [(0.34, 0.16), (0.38, 0.9), (0.42, 0.92), (0.42, 1.0), (0.3, 1.08), (0, 1.1)], 14, 'metal', 0x2f6f5a, solid=None); S.block(-12.2, 14.0, 0.7, 0.7, 0.95, 0.16)
    crate(S, 24.8, 27.2, 1.5, 0.16, 6); crate(S, 23.2, 27.6, 1.1, 0.16, -10); crate(S, -24.6, 26.6, 1.4, 0.16, 12)
    # closed roads
    S.box(28.4, 0, 0.6, 16.4, 2.6, 0, 'concrete', shade(CON, -0.02), 0.06, bottom=False); [S.box(28.08, -6 + i * 4, 0.16, 0.4, 2.6, 0, 'concrete', shade(CON, 0.08), 0.03, bottom=False) for i in range(4)]; S.decal('haz', (28.08, 2.35, 0), 16, 0.36, n=(-1, 0, 0), up=(0, 1, 0)); S.decal('closed', (28.08, 1.4, 0), 3.4, n=(-1, 0, 0), up=(0, 1, 0), glow=0.2)
    S.box(0, 30.4, 22.4, 0.6, 2.6, 0, 'concrete', shade(CON, -0.02), 0.06, bottom=False); [S.box(-9 + i * 4.5, 30.08, 0.4, 0.16, 2.6, 0, 'concrete', shade(CON, 0.08), 0.03, bottom=False) for i in range(5)]; S.decal('haz', (0, 2.35, 30.08), 22, 0.36, n=(0, 0, -1), up=(0, 1, 0)); S.decal('ad', (-6.8, 1.35, 30.09), 1.7, n=(0, 0, -1), up=(0, 1, 0), col=0x101216)
    # house fronts around the block
    S.dens = 0.45
    facade(S, (28, 8.4), (28, 19.4), 19, 0xb7bcc7, 'win2', mat='plaster', base=0x6d727c); facade(S, (28, 19.4), (28, 30), 25, 0x9b5a48, 'win', base=0xd9cbb2); facade(S, (28, 30), (11.4, 30), 22, 0xd8c8a8, 'win', mat='plaster', base=0x7a4f42)
    facade(S, (-11.4, 30), (-28, 30), 20, 0x8a4c40, 'win', base=0xcfc4b0); facade(S, (-28, 30), (-28, 17.6), 24, 0xc2ccd6, 'win2', mat='plaster', base=0x59606c); facade(S, (-28, 17.6), (-28, 8.4), 17, 0xb8714f, 'win', base=0xd9cbb2)
    S.box(25.6, 29.7, 0.3, 0.3, 11.5, 0, 'metal', 0x3a3e46, 0) if False else None
    S.box(27.6, 24.6, 0.3, 7.6, 4.2, 9.4, 'metal', 0x2b2e35, 0.06); S.decal('bill', (27.43, 11.5, 24.6), 7.3, n=(-1, 0, 0), up=(0, 1, 0), glow=0.55, dens=0.6)
fence(S, W, D, 20)
S.layer = 'far'; towers(S, 11, 30, 52, 120, [0x9fb0c8, 0xb7c3d6, 0x8b9cb8, 0xc7cedb], 22, 74, y=-1); S.box(0, 0, 300, 300, 0.1, -0.6, 'light', 0x7e8796, 0, dens=0.02); S.layer = 'main'
S.lamp('sun', (0, 30, 0), 3.5, 0xffeccc, dir=(-0.55, -1, 0.5), angle=0.9)
if __name__ == '__main__': run(S, (0x86b2ea, 0xf0ecea, 1.15), SPP)
