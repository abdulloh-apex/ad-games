"""TOYBOX YARD: a giant play world. A yellow stair bridge over a cream plaza, green stepped hills with a tunnel, a toy castle with a wall walk, letter blocks and crayons as cover."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build import *
LM, SPP = args(); S = Stage('toybox', LM); S.dens = 0.95
G1, G2, G3, G4, CRM, YEL, ORG, BRN, LIL, GRY, RED, BLU, LIME = 0x4db05c, 0x3f9c55, 0x63bf68, 0x33884e, 0xded6c2, 0xf4c430, 0xe59a34, 0xa9643f, 0xa598bb, 0xc0c6d2, 0xe0503f, 0x3f7fe0, 0xb4d352
GR = [G1, G2, G3, G4]; W, D = 56, 56; q = np.random.default_rng(8)
S.image('ad', art.ad(384))
for t in 'ABCRFT357': S.image('L' + t, art.label(t, 170, 0xffffff, 'black', 6))
st = art.Pic(220, 220); st.poly([(110 + 100 * (1 if i % 2 == 0 else 0.45) * math.sin(math.pi * i / 5), 112 - 100 * (1 if i % 2 == 0 else 0.45) * math.cos(math.pi * i / 5)) for i in range(10)], (255, 255, 255, 255)); S.image('star', st.out())
def B(x, z, w, d, h, y=0, c=CRM, rot=0, bev=0.08, mat='paint', solid=True, **k): S.box(x, z, w, d, h, y, mat, c, bev, rot, solid=solid, **k)
def loly(x, z, h=4.4, r=1.25, y=0, c=LIME): S.box(x, z, 0.38, 0.38, h - r, y, 'paint', BRN, 0.05, bottom=False); S.ball(x, y + h, z, r, 20, 12, 'paint', c, dens=0.7); S.block(x, z, 0.42, 0.42, h - r, y); S.block(x, z, r * 1.3, r * 1.3, r * 1.4, y + h - r * 0.7)
def toy(x, z, s=1.5, c=RED, L='LA', rot=0, y=0):   # letter block with a frame
    a = math.radians(rot); S.box(x, z, s, s, s, y, 'paint', c, 0.1, rot, solid=True, bottom=y > 0.1)
    for k in range(4): t = a + k * math.pi / 2; n = (math.sin(t), 0, math.cos(t)); S.box(x + n[0] * s * 0.5, z + n[2] * s * 0.5, s * 0.78, 0.06, s * 0.78, y + s * 0.11, 'paint', shade(c, 0.22), 0.03, rot + k * 90); S.decal(L, (x + n[0] * (s * 0.5 + 0.03), y + s * 0.5, z + n[2] * (s * 0.5 + 0.03)), s * 0.42 if L != 'star' else s * 0.55, n=n, up=(0, 1, 0))
def crayon(x, z, L, r, c, rot=0, y=0):
    with place(S, x, z, rot, y):
        P = lambda a, b, R0, R1: S.tube([(a, r, 0), (b, r, 0)], R0, 14, 'paint', c, r_end=R1)
        P(-L / 2, L / 2 - 1.0, r, r); S.tube([(-L / 2 + 0.5, r, 0), (L / 2 - 1.5, r, 0)], r * 1.03, 14, 'paint', shade(c, 0.35)); [S.tube([(u, r, 0), (u + 0.16, r, 0)], r * 1.05, 14, 'paint', 0x2b2e38) for u in (-L / 2 + 0.75, L / 2 - 1.9)]; P(L / 2 - 1.0, L / 2 - 0.3, r * 0.82, r * 0.4); P(L / 2 - 0.32, L / 2, r * 0.4, r * 0.3); S.block(-0.3, 0, L - 0.8, r * 1.7, r * 1.95)
def grass(x, z, w, d, h, c, y=0, lip=True):   # hill block: soil under a grass lid that hangs over
    S.box(x, z, w, d, h - 0.42, y, 'paint', c, 0.0, bottom=False); S.box(x, z, w + 0.16, d + 0.16, 0.44, y + h - 0.44, 'paint', shade(c, 0.1), 0.09); S.block(x, z, w, d, h, y)
    n = int(w / 1.6)
    for s in (1, -1):
        for i in range(n): xx = x - w / 2 + (i + 0.5) * w / n; hh = q.uniform(0.25, 0.75); S.box(xx, z + s * (d / 2 + 0.02), w / n * 0.62, 0.14, hh, y + h - 0.44 - hh, 'paint', shade(c, 0.05), 0.04) if q.random() > 0.35 else None
def crenel(p, q_, y, c=GRY, w=0.5, h=0.62, s=0.72):
    L = math.dist(p, q_); n = max(1, round(L / (s * 2))); 
    for i in range(n): t = (i + 0.5) / n; B(p[0] + (q_[0] - p[0]) * t, p[1] + (q_[1] - p[1]) * t, s if abs(q_[0] - p[0]) > 0.1 else w, w if abs(q_[0] - p[0]) > 0.1 else s, h, y, c, bev=0.06)
# ------------------------------------------------ ground: grass, cream plaza, brick paths
S.dens = 0.8; ground(S, W, D, 'paint', 0x4fad5a, 14, 0.0)
for i in range(-4, 5):
    for j in range(-3, 4): S.box(i * 2.6, j * 2.6, 2.56, 2.56, 0.06, 0, 'paint', (CRM, shade(CRM, -0.09))[(i + j) % 2], 0.03, bottom=False, dens=0.7)
with twin(S):
    for j in range(8): S.box(0, 10.4 + j * 2.0, 4.4, 1.94, 0.06, 0, 'brick', shade(0xc67a4e, 0.05 * (j % 2)), 0.03, bottom=False, dens=0.7)
# ------------------------------------------------ the stair bridge
S.dens = 1.0; BH = 4.2; n = 14
B(0, 0, 6.4, 3.4, 0.5, BH - 0.5, YEL)
with twin(S):
    S.ramps.append([6.7, 0, 7.0, 3.4, BH, 0, '-x'])
    for i in range(n):
        t = i / n; x = 10.2 - 7.0 * (i + 0.5) / n; h = BH * (i + 1) / n; S.box(x, 0, 7.0 / n + 0.02, 3.2, min(h, 0.85), h - min(h, 0.85), 'paint', (ORG, shade(ORG, 0.12))[i % 2], 0.03)
        for s in (1, -1): S.box(x, s * 1.6, 7.0 / n + 0.02, 0.36, min(h, 0.6) + 0.42, h - min(h, 0.6), 'paint', (YEL, 0xf7ecc0)[i % 2], 0.04)
    for s in (1, -1): S.hull([(10.2, s * 1.78), (3.2, s * 1.78), (3.2, s * 1.42), (10.2, s * 1.42)], 0, 0.01) if False else None
    for i in range(6): S.box(-2.66 + i * 1.066, 1.6, 1.07, 0.36, 0.62 + 0.4 * (i % 2), BH - 0.1, 'paint', (YEL, 0xf7ecc0)[i % 2], 0.05)
    S.block(0, 1.6, 6.4, 0.36, 0.75, BH)
    B(3.0, 1.35, 0.7, 0.7, BH - 0.5, 0, YEL); B(3.0, -1.35, 0.7, 0.7, BH - 0.5, 0, YEL); S.box(3.0, 0, 0.5, 2.2, 0.5, BH - 1.0, 'paint', ORG, 0.05)
B(0, 0, 1.7, 1.7, 1.2, 0.06, LIL); S.cyl(0, 0, 0.6, 0.12, 1.26, 20, mat='paint', col=YEL)
# ------------------------------------------------ half of the yard
with twin(S):
    # green hills with a tunnel
    grass(24.0, 17.6, 8.0, 15.0, 3.7, G2); grass(17.2, 21.4, 6.0, 7.4, 2.5, G1); grass(17.4, 12.6, 5.6, 3.6, 2.5, G3); S.box(17.4, 16.0, 5.6, 3.4, 0.55, 1.98 + 0.42, 'paint', shade(G1, 0.1), 0.06, solid=True)
    S.box(20.02, 16.05, 0.1, 3.2, 2.5, 0, 'paint', BRN, 0.0); 
    for z in (14.42, 17.68): S.box(17.4, z, 5.4, 0.1, 2.4, 0, 'paint', BRN, 0.0)
    S.box(14.5, 14.35, 0.34, 0.4, 2.5, 0, 'wood', 0xc58a4e, 0.05); S.box(14.5, 17.75, 0.34, 0.4, 2.5, 0, 'wood', 0xc58a4e, 0.05); S.box(14.5, 16.05, 0.36, 3.9, 0.36, 2.3, 'wood', 0xc58a4e, 0.05)
    grass(12.6, 21.8, 3.2, 6.4, 1.25, G4); grass(21.4, 7.8, 8.2, 3.6, 1.25, G4); grass(25.6, 5.0, 4.2, 2.6, 1.25, G3) ; B(17.4, 9.6, 2.0, 1.9, 1.25, 0, G3)
    S.lamp('area', (17.4, 2.2, 16.0), 30, 0xfff0d0, 3, 1.5)
    loly(25.6, 21.6, 4.2, 1.3, 3.7); loly(22.0, 12.4, 3.6, 1.05, 3.7, 0x8fcf5a); loly(16.4, 23.4, 3.8, 1.1, 2.5); loly(24.6, 7.8, 3.6, 1.1, 1.25); B(22.6, 17.8, 1.5, 1.5, 1.3, 3.7, YEL)
    # toy castle
    CH = 3.3; S.box(-20.0, 16.4, 13.0, 13.4, 0.06, 0, 'brick', 0xcf9468, 0.02, bottom=False)
    k = dict(mat='paint', col=GRY, bev=0.05, frame=LIL, fw=0.2); wall(S, (-26.4, 9.9), (-13.6, 9.9), CH, 1.5, holes=[(5.0, 7.8, 0, 2.5)], **k); wall(S, (-13.6, 10.7), (-13.6, 23.0), CH, 1.5, holes=[(3.6, 6.0, 0, 2.4), (8.6, 10.4, 1.2, 2.3)], **k); wall(S, (-26.4, 22.9), (-13.6, 22.9), CH, 1.5, holes=[(2.0, 4.4, 0, 2.4)], **k)
    for a, b, c, d in ((-20, 9.9, 13.2, 1.9), (-13.6, 16.4, 1.9, 13.6), (-20, 22.9, 13.2, 1.9)): S.box(a, b, c, d, 0.26, CH - 0.04, 'paint', shade(GRY, 0.12), 0.05); S.block(a, b, c, d, 0.24, CH)
    crenel((-25.4, 9.05), (-15.2, 9.05), CH + 0.22); crenel((-12.75, 11.4), (-12.75, 21.4), CH + 0.22); crenel((-25.4, 23.75), (-15.2, 23.75), CH + 0.22)
    for x, z, h, c in ((-13.6, 9.9, 4.9, RED), (-13.6, 22.9, 4.0, BLU)):
        S.cyl(x, z, 1.75, h, 0, 20, mat='paint', col=shade(GRY, 0.06), bev=0.06, bottom=False); S.hull([(x + 1.7 * math.cos(math.pi * i / 6), z + 1.7 * math.sin(math.pi * i / 6)) for i in range(12)], 0, h) if h > 4.5 else S.hull([(x + 1.7 * math.cos(math.pi * i / 6), z + 1.7 * math.sin(math.pi * i / 6)) for i in range(12)], 0, CH + 0.2)
        if h > 4.5: S.lathe(x, z, [(0, h - 0.1), (2.15, h - 0.1), (2.1, h + 0.1), (1.0, h + 1.9), (0.0, h + 3.3)], 20, 'paint', c); S.tube([(x, h + 3.2, z), (x, h + 4.6, z)], 0.05, 6, 'paint', CRM); S.face('fabric', [(x, h + 4.5, z), (x, h + 3.9, z), (x + 1.1, h + 4.2, z)], YEL, double=True)
        else: [S.box(x + 1.55 * math.cos(2 * math.pi * i / 8), z + 1.55 * math.sin(2 * math.pi * i / 8), 0.6, 0.42, 0.65, h, 'paint', GRY, 0.05, -math.degrees(2 * math.pi * i / 8) + 90) for i in range(8)]; S.block(x + 0.2, z + 1.5, 2.6, 0.4, 0.9, CH + 0.2)
        S.ring(x, z, h * 0.62, 1.74, 1.86, 20, 'paint', c, h=0.3) if False else None
    stairs(S, -25.1, 16.6, 1.9, 7.6, CH + 0.2, '-z', 0, 'paint', LIL, side=GRY, side_w=0.25, n=12); B(-25.2, 11.7, 2.2, 2.2, CH + 0.2, 0, GRY)
    # sand pit and slide in the yard
    for a, b, c, d in ((-19.2, 14.1, 5.0, 0.4), (-19.2, 18.7, 5.0, 0.4), (-21.5, 16.4, 0.4, 4.2), (-16.9, 16.4, 0.4, 4.2)): B(a, b, c, d, 0.36, 0, YEL, bev=0.06)
    S.box(-19.2, 16.4, 4.4, 4.4, 0.2, 0, 'sand', 0xf0d79a, 0.0, bottom=False); S.cyl(-20.0, 17.0, 0.8, 0.75, 0.15, 14, 0.5, mat='sand', col=0xf0d79a, bev=0.05, bottom=False); S.lathe(-18.0, 15.4, [(0.3, 0.2), (0.4, 0.75), (0.44, 0.78), (0.36, 0.76), (0.3, 0.5), (0, 0.5)], 16, 'paint', RED); toy(-22.6, 21.0, 1.2, BLU, 'L3', 12); toy(-16.0, 20.6, 1.4, YEL, 'star', -10)
    # toys as cover
    toy(6.8, 10.4, 1.7, RED, 'LA', 12); toy(8.4, 11.3, 1.5, BLU, 'LB', -8); toy(7.5, 10.9, 1.2, YEL, 'LC', 30, 1.7) if False else toy(6.9, 10.4, 1.1, YEL, 'LC', 30, 1.7)
    toy(-6.6, 12.2, 1.6, 0x8a5ad0, 'LR', -14); toy(-8.4, 11.6, 1.3, 0x3fb8a8, 'LF', 8); toy(-5.2, 20.4, 1.5, YEL, 'L7', 6); toy(5.4, 19.6, 1.5, 0x3fb8a8, 'L5', -12); toy(6.9, 20.3, 1.2, RED, 'star', 20)
    toy(11.4, 3.4, 1.5, 0x8a5ad0, 'LT', 14); toy(-11.8, 6.4, 1.4, RED, 'L3', -6)
    crayon(-2.4, 14.6, 5.4, 0.62, BLU, 22); crayon(9.4, 16.2, 4.6, 0.58, RED, -70); crayon(-9.6, 17.4, 4.8, 0.6, 0x4fb84a, 80); crayon(15.6, 5.2, 4.6, 0.6, ORG, 12) ; crayon(-18.4, 5.0, 5.0, 0.62, 0x8a5ad0, -12)
    # ring tower toy
    for i, (r, c) in enumerate(((1.25, RED), (1.08, ORG), (0.92, YEL), (0.76, 0x4fb84a), (0.6, BLU))): S.lathe(-22.8, 2.6, [(r * 0.5, 0.2 + i * 0.44), (r * 0.94, 0.22 + i * 0.44), (r, 0.42 + i * 0.44), (r * 0.94, 0.62 + i * 0.44), (r * 0.5, 0.64 + i * 0.44)], 22, 'paint', c)
    S.cyl(-22.8, 2.6, 1.35, 0.2, 0, 22, mat='wood', col=0xd9a868, bev=0.05, bottom=False); S.ball(-22.8, 2.6 + 0.0, 2.6, 0.34, 14, 10, 'paint', CRM); S.hull([(-22.8 + 1.1 * math.cos(math.pi * i / 4), 2.6 + 1.1 * math.sin(math.pi * i / 4)) for i in range(8)], 0, 2.5)
    # swing near the start, fence and hedge
    for x in (-11.6, -7.4):
        for s in (1, -1): S.tube([(x, 0, 24.6 + s * 0.9), (x, 3.0, 24.6)], 0.09, 8, 'paint', RED)
        S.block(x, 24.6, 0.3, 1.2, 2.8)
    S.tube([(-11.6, 3.0, 24.6), (-7.4, 3.0, 24.6)], 0.09, 8, 'paint', RED)
    for x, c in ((-10.5, BLU), (-8.5, YEL)): S.box(x, 24.6, 0.8, 0.36, 0.08, 0.6, 'paint', c, 0.03); [S.tube([(x + e * 0.34, 0.66, 24.6), (x + e * 0.34, 2.95, 24.6)], 0.018, 4, 'metal', 0x8d939e, caps=False) for e in (1, -1)]
    B(-3.4, 23.6, 2.6, 0.8, 1.15, 0, CRM); B(3.6, 23.9, 2.6, 0.8, 1.15, 0, CRM); loly(9.4, 25.4, 4.6, 1.4); loly(-26.0, 26.0, 4.4, 1.3) ; loly(-14.8, 2.2, 4.0, 1.15); loly(11.6, 8.0, 3.8, 1.05, 0, 0x8fcf5a)
    for i in range(30):
        x = -27.1 + i * 1.87
        S.extrude([(-0.36, 0), (0.36, 0), (0.36, 1.25), (0, 1.62), (-0.36, 1.25)], 'z', 27.72, 27.86, 'paint', 0xf6f3ea, at=(x, 0), dens=0.5); S.extrude([(-0.36, 0), (0.36, 0), (0.36, 1.25), (0, 1.62), (-0.36, 1.25)], 'x', 27.72, 27.86, 'paint', 0xf6f3ea, at=(x, 0), dens=0.5)
    for yy in (0.4, 1.05): S.box(0, 27.9, 55.6, 0.08, 0.16, yy, 'paint', 0xe5e0d2, 0.02, dens=0.4); S.box(27.9, 0, 0.08, 55.6, 0.16, yy, 'paint', 0xe5e0d2, 0.02, dens=0.4)
    S.box(0, 28.75, 60, 1.3, 2.5, 0, 'paint', G4, 0.14, bottom=False, dens=0.35); S.box(28.75, 0, 1.3, 60, 2.5, 0, 'paint', G4, 0.14, bottom=False, dens=0.35)
    S.decal('ad', (14.62, 2.1, 21.2), 1.5, n=(-1, 0, 0), up=(0, 1, 0), col=0x101216) if False else S.decal('ad', (3.6, 0.62, 23.49), 1.1, n=(0, 0, -1), up=(0, 1, 0), col=0x101216)
fence(S, W, D, 14)
# ------------------------------------------------ hills all around
S.dens = 0.12
for i in range(64):
    a = 2 * math.pi * i / 64; r = q.uniform(38, 44); m = max(abs(math.cos(a)), abs(math.sin(a))); r = r / m * 0.94; w = q.uniform(6, 11); h = q.uniform(3.5, 9); c = GR[i % 4]; S.box(r * math.cos(a), r * math.sin(a), w, w, h, -0.5, 'paint', c, 0.25, bottom=False, dens=0.12); 
    if i % 3 == 0: loly(r * math.cos(a), r * math.sin(a), 6, 1.9, h - 0.5, [LIME, 0x8fcf5a][i % 2])
    r2 = r + q.uniform(9, 15); S.box(r2 * math.cos(a), r2 * math.sin(a), w * 1.5, w * 1.5, h * q.uniform(1.6, 2.6), -0.5, 'paint', GR[(i + 1) % 4], 0.3, bottom=False, dens=0.06)
S.ring(0, 0, -0.06, 28, 120, 32, 'paint', 0x4fa861, dens=0.05)
S.boxes = [b for b in S.boxes if abs(b[0]) < 32 and abs(b[1]) < 32]
S.lamp('sun', (0, 30, 0), 2.75, 0xfff2da, dir=(-0.5, -1, -0.6), angle=1.0)
if __name__ == '__main__': run(S, (0x7db4f2, 0xf0f6ff, 1.25), SPP)
