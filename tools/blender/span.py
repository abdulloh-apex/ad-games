"""SKYLINE SPAN: a red hanging bridge in the evening sun, broken in the middle. High road over the deck with stopped cars and a bus lying across the gap, low road over sandbanks, boats and pier stairs in the river below."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build import *
LM, SPP = args(); S = Stage('span', LM); S.dens = 0.9
RED, RDK, ASP, CON, STL, YEL, DK2, SND, WHT, TEAL, NAVY = 0xc8462f, 0x9d3524, 0x565a64, 0xa7a7a6, 0x8d949f, 0xf0b52e, 0x24272d, 0xdcbc86, 0xe9e8e3, 0x2c8c88, 0x24446e
W, D, Y = 40, 80, 5.2; q = np.random.default_rng(21)
S.image('ad', art.ad(384)); S.image('haz', art.hazard()); S.image('mark', crate_mark()); S.image('sign', art.sign(620, 140, 'SKYLINE SPAN', art.C(YEL), 0x1f3b52)); S.image('closed', art.sign(420, 130, 'ROAD CLOSED', art.C(0xff8a3a), 0x2a2420))
ln = art.Pic(48, 512); [ln.rect(14, y, 20, 90, (238, 240, 245, 215)) for y in range(10, 512, 128)]; S.image('dash', ln.out()); sl = art.Pic(48, 256); sl.rect(16, 0, 16, 256, (240, 190, 70, 230)); S.image('solid', sl.out())
def beam(p, q_, w=0.4, h=0.4, col=RED, mat='metal', dens=None): S.tube([p, q_], w * 0.7, 4, mat, col, dens=dens or 0.4)
# ------------------------------------------------ deck: two halves with a ragged edge
S.dens = 0.9
def half():
    e = [(-7.6, 3.2), (-5.4, 4.4), (-3.6, 3.0), (-1.4, 4.9), (0.8, 3.6), (3.0, 5.2), (5.2, 4.0), (7.6, 5.4)]
    P = [(a, b) for a, b in e] + [(7.6, 41), (-7.6, 41)]
    S.prism(P, Y - 0.55, Y, 'concrete', shade(ASP, 0.06), 0.0, bottom=True)
    for i in range(len(e) - 1): (x0, z0), (x1, z1) = e[i], e[i + 1]; m = max(z0, z1); S.hull([(x0, z0), (x1, z1), (x1, 41), (x0, 41)], Y - 0.55, Y)
    for s in (1, -1): S.box(s * 6.75, 22.9, 1.7, 36.2, 0.2, Y, 'concrete', CON, 0.04, solid=True); S.box(s * 7.62, 22.9, 0.34, 36.2, 0.95, Y - 0.72, 'metal', RED, 0.05); S.box(s * 7.62, 22.9, 0.5, 36.2, 0.12, Y + 0.2, 'metal', RDK, 0.03)
    for i in range(12):   # cross beams under the deck
        z = 6.4 + i * 3.0; S.box(0, z, 14.8, 0.34, 0.6, Y - 1.12, 'metal', RDK, 0.0, dens=0.4)
    for x in (-3.6, 3.6): S.box(x, 23, 0.4, 35, 0.7, Y - 1.2, 'metal', RDK, 0.0, dens=0.4)
    for s in (1, -1):
        rail(S, [(s * 7.55, 5.8), (s * 7.55, 40)], Y + 0.3, 0.95, RED, 0.05, posts=2.2, bars=2)
    for x, z in ((-4.6, 3.6), (-2.4, 3.9), (1.6, 4.0), (4.2, 4.2), (6.4, 4.4)): S.tube([(x, Y - 0.25, z + 0.4), (x + 0.1, Y - 0.35, z - 0.4), (x + 0.3, Y - 0.8, z - 1.0)], 0.035, 5, 'metal', 0x8a4a34)
    S.decal('dash', (-2.5, Y, 24), 0.55, 32); S.decal('dash', (2.5, Y, 24), 0.55, 32); S.decal('solid', (0.16, Y, 24), 0.4, 32); S.decal('solid', (-0.16, Y, 24), 0.4, 32); S.decal('haz', (0, Y, 7.0), 11.6, 0.4)
with twin(S): half()
# ------------------------------------------------ towers, big cables, hangers
S.dens = 0.55; TZ, TH = 17.0, 21.0
cab = lambda z: Y + 1.6 + (TH - Y - 2.2) * (abs(z) / TZ) ** 2 if abs(z) <= TZ else TH - 0.6 - (TH - Y - 1.0) * (abs(z) - TZ) / 25.0
with twin(S):
    for s in (1, -1):
        S.box(s * 8.7, TZ, 1.7, 2.6, TH, 0, 'metal', RED, 0.12, bottom=False, taper=0.18); S.block(s * 8.7, TZ, 1.7, 2.6, TH); S.box(s * 8.7, TZ, 2.4, 3.4, 1.3, -0.4, 'concrete', CON, 0.12, bottom=False); S.block(s * 8.7, TZ, 2.4, 3.4, 0.9); S.box(s * 8.7, TZ, 1.9, 2.8, 0.5, TH, 'metal', RDK, 0.1)
        for yy in (8.6, 12.4, 16.2): S.box(s * 8.7 - s * 0.75, TZ, 0.12, 1.3, 2.4, yy, 'metal', RDK, 0.04)
        S.tube([(s * 8.0, cab(z), z) for z in np.linspace(2.0 if True else 0, 41, 24)], 0.2, 8, 'metal', RED, dens=0.4)
        for i in range(15):
            z = 6.0 + i * 2.4
            if abs(z - TZ) < 1.6: continue
            if cab(z) > Y + 1.3: S.tube([(s * 8.0, cab(z), z), (s * 7.75, Y, z)], 0.045, 4, 'metal', RDK, caps=False, dens=0.25)
    for yy, h in ((10.8, 1.1), (18.6, 1.5)): S.box(0, TZ, 15.8, 1.3, h, yy, 'metal', RED, 0.1); S.box(0, TZ, 15.9, 1.45, 0.16, yy + h, 'metal', RDK, 0.03)
    S.block(0, TZ, 15.8, 1.3, 1.1, 10.8)
    for s in (1, -1): beam((s * 7.6, 11.9, TZ), (0, 18.6, TZ), 0.5); 
    S.box(0, TZ - 0.72, 7.4, 0.14, 1.6, 11.0 - 0.1, 'metal', 0x1f3b52, 0.04); S.decal('sign', (0, 11.7, TZ - 0.8), 7.0, n=(0, 0, -1), up=(0, 1, 0), glow=0.4); S.box(0, TZ + 0.72, 7.4, 0.14, 1.6, 10.9, 'metal', 0x1f3b52, 0.04); S.decal('sign', (0, 11.7, TZ + 0.8), 7.0, n=(0, 0, 1), up=(0, 1, 0), glow=0.4)
    for s in (1, -1): S.box(s * 8.7, TZ, 0.5, 0.5, 0.4, TH + 0.5, 'light', 0xff6a4a, 0.0, glow=2)
# ------------------------------------------------ bus lying across the gap: a bridge inside the bridge
S.dens = 1.0
with place(S, -0.6, 0, 82, Y - 0.62):   # long side along the road
    L, w, h = 12.4, 3.0, 3.0; hw = w / 2; T = 0.14; f = 0.62
    S.box(0, 0, L - 0.4, w - 0.05, 0.34, f - 0.34, 'metal', DK2, 0.04); S.block(0, 0, L, w, 0.6, f - 0.56)
    for u in (-4.0, 4.0):
        for v in (-1, 1): S.tube([(u, 0.16, v * 1.1), (u, 0.16, v * 1.46)], 0.52, 16, 'rubber', DK2); S.tube([(u, 0.16, v * 1.44), (u, 0.16, v * 1.49)], 0.26, 12, 'metal', STL)
    for v in (-1, 1):
        S.box(0, v * (hw - T / 2), L, T, 0.95, f, 'metal', YEL, 0.04); S.box(0, v * (hw + 0.003), L, 0.03, 0.12, f + 0.55, 'metal', DK2, 0); S.box(0, v * (hw - T / 2), L, T, 0.5, f + 1.95, 'metal', YEL, 0.04); S.block(0, v * (hw - T / 2), L, T, 0.95, f); S.block(0, v * (hw - T / 2), L, T, 0.5, f + 1.95)
        for i in range(8): S.box(-L / 2 + 0.08 + i * (L - 0.16) / 7, v * (hw - T / 2), 0.16, T, 1.05, f + 0.93, 'metal', YEL, 0.02)
    S.box(0, 0, L, w, 0.16, f + 2.42, 'metal', shade(YEL, 0.08), 0.06, solid=True); S.box(-2.4, 0, 2.2, 1.6, 0.26, f + 2.58, 'metal', WHT, 0.05, solid=True); S.box(2.6, 0, 1.0, 1.0, 0.2, f + 2.58, 'metal', DK2, 0.04, solid=True)
    for e in (1, -1):
        for v in (-1, 1): S.box(e * (L / 2 - 0.06), v * (hw - 0.32), 0.14, 0.62, 2.4, f, 'metal', YEL, 0.03); S.block(e * (L / 2 - 0.06), v * (hw - 0.32), 0.14, 0.62, 2.4, f)
        S.box(e * (L / 2 - 0.04), 0, 0.18, w, 0.34, f + 2.1, 'metal', YEL, 0.03)
    for i in range(4):
        for v in (-1, 1): S.box(-3.6 + i * 2.3, v * 0.98, 0.7, 0.7, 0.4, f, 'fabric', NAVY, 0.06, solid=True); S.box(-3.92 + i * 2.3, v * 0.98, 0.14, 0.7, 0.75, f + 0.4, 'fabric', NAVY, 0.05, solid=True)
    S.box(0, 0, 9, 0.2, 0.03, f + 2.4, 'light', 0xfff3d8, 0, bottom=True, glow=1.2)
S.box(4.2, 0.2, 0.7, 11.4, 0.3, Y - 0.34, 'metal', RDK, 0.03, solid=True); S.box(5.0, 0.2, 0.7, 11.4, 0.3, Y - 0.34, 'metal', RDK, 0.03, solid=True); [S.box(4.6, -4.6 + i * 1.2, 1.4, 0.4, 0.06, Y - 0.05, 'wood', 0xb98a55, 0.01, 4 * (-1) ** i) for i in range(9)]; S.block(4.6, 0.2, 1.5, 11.4, 0.35, Y - 0.34)
# ------------------------------------------------ river: water, banks, rocks, boats
S.dens = 0.12; S.ring(0, 0, 0.0, 0.001, 64, 40, 'water', 0x3f8fae, dens=0.12); S.ring(0, 0, 0.0, 64, 430, 40, 'water', 0x357f9f, dens=0.03); S.dens = 0.9
def bank(x, z, w, d, h, seed, c=SND, rot=0):
    r = np.random.default_rng(seed); n = 12; a = math.radians(rot); P = []
    for i in range(n): t = 2 * math.pi * i / n; k = r.uniform(0.95, 1.04); u, v = w / 2 * math.cos(t) * k, d / 2 * math.sin(t) * k; P.append((x + math.cos(a) * u + math.sin(a) * v, z - math.sin(a) * u + math.cos(a) * v))
    cx, cz = x, z; O = [(cx + (p - cx) * 1.12, cz + (v - cz) * 1.12) for p, v in P]; S.prism(O, -0.4, h * 0.45, 'sand', shade(c, -0.1), 0.05, bottom=False, scale1=0.93, c=(cx, cz)); S.prism(P, -0.3, h, 'sand', c, 0.08, bottom=False, scale1=0.9, c=(cx, cz)); S.hull([(cx + (p - cx) * 0.95, cz + (v - cz) * 0.95) for p, v in P], 0, h); S.hull([(cx + (p - cx) * 1.05, cz + (v - cz) * 1.05) for p, v in P], 0, h * 0.45)
def boat(x, z, rot=0, c=RED, L=6.2, cab_=True):
    with place(S, x, z, rot, -0.1):
        H = 1.15; hull = [(-L / 2, 1.05), (L * 0.18, 1.15), (L * 0.38, 0.72), (L / 2, 0), (L * 0.38, -0.72), (L * 0.18, -1.15), (-L / 2, -1.05)][::-1]
        S.prism([(a * 0.86, b * 0.72) for a, b in hull], -0.1, 0.45, 'paint', shade(c, -0.25), 0.0, bottom=False, scale1=1.1, c=(0, 0)); S.prism([(a * 0.95, b * 0.93) for a, b in hull], 0.45, H, 'paint', c, 0.05, bottom=False, scale1=1.06, c=(0, 0)); S.prism([(a * 1.02, b * 1.0) for a, b in hull], H, H + 0.12, 'wood', 0xc79a62, 0.04); S.hull([(a, b) for a, b in hull], 0, H + 0.12)
        if cab_:
            S.box(-L * 0.12, 0, 2.0, 1.5, 1.35, H + 0.1, 'paint', WHT, 0.06, solid=True, bottom=False); S.box(-L * 0.12, 0, 2.04, 1.1, 0.5, H + 0.72, 'metal', 0x24364a, 0.02); S.box(-L * 0.12, 0, 1.5, 1.54, 0.5, H + 0.72, 'metal', 0x24364a, 0.02); S.box(-L * 0.12, 0, 2.3, 1.8, 0.12, H + 1.45, 'paint', c, 0.03, solid=True); S.tube([(-L * 0.12, H + 1.5, 0), (-L * 0.12, H + 2.9, 0)], 0.04, 6, 'metal', DK2)
        else: S.box(-0.6, 0, 1.2, 1.1, 0.7, H + 0.1, 'wood', 0xba8f5e, 0.02, 6, solid=True)
        for a in (-1, 0, 1): S.lathe(a * 1.5, 1.28, [(0, 0.35), (0.2, 0.42), (0.25, 0.62), (0.2, 0.82), (0, 0.9)], 10, 'rubber', DK2)
with twin(S):
    # pier with switchback stairs up to the deck
    S.box(0, 11.0, 5.4, 4.4, 0.7, -0.1, 'concrete', CON, 0.08, solid=True, bottom=False); S.box(0, 11.0, 2.4, 2.4, Y - 1.8, 0.6, 'concrete', shade(CON, 0.05), 0.1, solid=True, bottom=False); S.box(0, 11.0, 8.4, 2.2, 0.8, Y - 1.95, 'concrete', shade(CON, 0.08), 0.08)
    S.box(12.6, 21.0, 6.4, 11.0, 0.7, -0.1, 'concrete', CON, 0.07, solid=True, bottom=False); S.box(12.6, 21.0, 6.5, 11.1, 0.1, 0.52, 'metal', RDK, 0.03) if False else None
    stairs(S, 11.4, 20.6, 2.2, 8.6, Y - 0.6 + 0.2, '+z', 0.6, 'metal', STL, side=RED, side_w=0.16, n=18); S.box(10.0, 26.2, 5.0, 2.8, 0.24, Y - 0.04, 'metal', STL, 0.03, solid=True); [S.box(x, z, 0.3, 0.3, Y - 0.7, 0.6, 'metal', RED, 0.0, solid=True, bottom=False) for x, z in ((12.2, 27.3), (12.2, 25.1))]; rail(S, [(12.4, 24.9), (12.4, 27.5), (8.2, 27.5)], Y + 0.2, 1.0, RED, 0.04)
    rail(S, [(15.6, 15.8), (15.6, 26.3)], 0.6, 1.0, RED, 0.04); crate(S, 14.4, 17.4, 1.3, 0.6, 8, mark='mark'); crate(S, 14.2, 24.8, 1.5, 0.6, -10, mark='mark'); crate(S, 14.3, 24.7, 1.0, 2.1, 16, mark='mark'); barrel(S, 14.8, 19.2, TEAL, 0.6); S.box(12.6, 15.1, 2.6, 1.0, 0.35, -0.05, 'concrete', shade(CON, -0.08), 0.03, solid=True, bottom=False)
    # west side: sand, broken slab as a ramp
    bank(-13.0, 24.0, 11.0, 15.0, 0.5, 3); bank(-14.6, 7.0, 8.6, 8.0, 0.45, 4); bank(5.6, 17.0, 5.4, 5.0, 0.35, 5); bank(9.6, 4.4, 7.4, 6.0, 0.45, 6); bank(-4.4, 29.0, 7.0, 8.0, 0.4, 9)
    S.box(-10.4, 31.6, 3.4, 0.01, 0.01, 0, 'concrete', CON, 0) if False else None
    S.ramp(-9.95, 32.2, 3.2, 11.0, Y + 0.1, '+z', 0.0, 'concrete', shade(ASP, 0.1), side_col=CON); S.box(-9.6, 38.9, 4.2, 2.6, 0.4, Y - 0.3, 'concrete', CON, 0.04, solid=True); [S.box(x, 38.9, 0.6, 0.6, Y - 0.3, 0, 'concrete', CON, 0.04, solid=True, bottom=False) for x in (-11.2,)]
    rail(S, [(-11.5, 37.7), (-11.5, 40.0)], Y + 0.1, 1.0, RED, 0.04)
    boat(-15.6, 14.4, 72, 0x2c6fae); boat(16.4, 7.6, -108, RED); boat(-7.6, 17.6, 20, TEAL, 5.0, False)
    for i, (x, z, r, h) in enumerate(((-10.6, 12.4, 1.2, 1.5), (-9.2, 13.0, 0.8, 0.9), (6.4, 9.6, 1.1, 1.3), (17.6, 13.0, 1.4, 1.7), (-17.6, 19.0, 1.5, 1.9), (-12.4, 3.0, 1.0, 1.2), (4.0, 24.6, 1.3, 1.5), (-5.6, 24.4, 1.0, 1.1), (14.0, 32.6, 1.7, 2.0), (17.4, 30.2, 1.2, 1.4), (12.4, 11.6, 0.9, 1.0), (-17.8, 31.0, 1.6, 2.0))): rock(S, x, z, r, h, i + 40, 0x8f8a86)
    crate(S, -12.0, 21.2, 1.5, 0.5, 12, mark='mark'); crate(S, -13.6, 27.4, 1.3, 0.5, -8, mark='mark'); crate(S, -11.0, 26.0, 1.1, 0.5, 24, mark='mark'); crate(S, 9.6, 3.6, 1.3, 0.45, 14, mark='mark'); barrel(S, -14.8, 8.0, RED, 0.45); barrel(S, -14.0, 8.8, 0x2c6fae, 0.45); S.tube([(-15.4, 0.62, 22.4), (-12.6, 0.62, 23.4)], 0.28, 10, 'wood', 0x8d6a48); S.block(-14.0, 22.9, 3.0, 0.6, 0.75, 0.2, -20)
    # chunks of the deck that fell down
    for x, z, r, w_, d_ in ((-2.4, 2.4, 24, 4.4, 3.0), (3.2, 6.6, -14, 3.4, 2.6)): S.box(x, z, w_, d_, 0.55, 0.25, 'concrete', shade(ASP, 0.1), 0.04, r, solid=True); S.box(x, z, w_ * 0.8, d_ * 0.8, 0.5, -0.2, 'concrete', CON, 0.04, r + 12, bottom=False); S.block(x, z, w_ * 0.8, d_ * 0.8, 0.45, 0, r)
    # cars and cover on the road
    car(S, 3.8, 11.4, 88, 0x3f7fc4, Y); car(S, -3.9, 14.6, -94, WHT, Y); car(S, 4.0, 21.6, 96, YEL, Y, roof=0xf4f1e8); car(S, -1.0, 27.4, 72, 0x4a8f6a, Y, kind='van'); car(S, -4.4, 24.4, -86, 0x7a5fc0, Y); car(S, 4.2, 30.8, 92, 0xc8473c, Y)
    for x, z, r in ((0.4, 9.2, 4), (-4.4, 8.4, -10), (-0.6, 19.4, 14), (1.8, 35.2, 0), (-2.2, 34.8, 6)): barrier(S, x, z, r, 2.2, 0xd8d6d0, Y)
    for x, z in ((2.2, 8.4), (-1.8, 8.6), (3.0, 15.8), (-3.0, 20.6), (0.6, 32.4)): cone(S, x, z, Y)
    crate(S, 5.6, 26.4, 1.3, Y, 8, mark='mark'); crate(S, -5.4, 30.4, 1.4, Y, -10, mark='mark'); crate(S, 5.4, 16.4, 1.2, Y, 20, mark='mark')
    for s in (1, -1): lamp_post(S, s * 7.1, 12.0, 5.0, -s * 1.0) if False else None
    # closed end of the road
    S.box(0, 40.3, 15.8, 0.6, 2.8, Y, 'concrete', CON, 0.06, bottom=False); S.decal('haz', (0, Y + 2.5, 39.99), 15.4, 0.4, n=(0, 0, -1), up=(0, 1, 0)); S.decal('closed', (3.6, Y + 1.4, 39.99), 3.4, n=(0, 0, -1), up=(0, 1, 0), glow=0.2); S.decal('ad', (-3.6, Y + 1.35, 39.99), 1.7, n=(0, 0, -1), up=(0, 1, 0), col=0x101216); S.block(0, 40.3, 15.8, 0.6, 2.8, Y)
    S.box(0, 40.6, 41, 1.2, 4.4, -0.4, 'concrete', shade(CON, -0.1), 0.1, bottom=False); [S.box(x, 40.0, 0.9, 0.5, 4.5, -0.4, 'concrete', CON, 0.06, bottom=False) for x in (-19, -12.9, 9.8, 14.4, 19)]
    # buoys mark the edge of the river
    for z in range(-38, 40, 4): S.ball(20.0, 0.12, z, 0.36, 10, 7, 'paint', (0xf07a2c, WHT)[(z // 4) % 2]); S.tube([(20.0, 0.1, z), (20.0, 0.02, z + 2), (20.0, 0.1, z + 4)], 0.03, 4, 'fabric', WHT, caps=False)
fence(S, W, D, 22)
# ------------------------------------------------ both shores: city, hills, sun
S.dens = 0.08
with twin(S): S.box(0, 62, 150, 42, 4.2, -0.6, 'concrete', shade(CON, -0.12), 0.0, bottom=False, dens=0.06); S.box(0, 60, 15.2, 38, 0.5, Y - 0.5, 'concrete', ASP, 0, dens=0.1)
S.layer = 'far'; r_ = np.random.default_rng(8)
for sgn in (1, -1):
    for i in range(26): x = -92 + i * 7.4 + r_.uniform(-2, 2); z = sgn * r_.uniform(56, 82); h = r_.uniform(12, 52) * (1 if abs(x) > 14 else 0.55); w, d = r_.uniform(6, 11), r_.uniform(6, 11); x += (12 if x >= 0 else -12) if abs(x) < 12 else 0; c = [0xb9a5a8, 0xcdb8ae, 0x9b93a8, 0xddc9b8][int(r_.integers(4))]; S.box(x, z, w, d, h, 0, 'light', c, 0, bottom=False); S.box(x, z, w * 0.5, d * 0.5, h * 0.12, h, 'light', shade(c, 0.05), 0, bottom=False)
for i in range(11): a = math.radians(-32 + i * 6.4); [hill(S, s * 230 * math.cos(a), 230 * math.sin(a), 44, 24 + 12 * math.sin(i * 1.7), 0xb3a3b8, i) for s in (1, -1)]
S.layer = 'main'
with twin(S): S.lamp('area', (0, Y - 1.4, 22), 900, 0xffe6c8, 12, 32); S.lamp('area', (0, 0.4, 22), 420, 0xbfe0ee, 14, 34, dir=(0, 1, 0))
S.lamp('area', (0, Y - 1.4, 0), 160, 0xffe6c8, 12, 9)
S.lamp('sun', (0, 30, 0), 3.4, 0xffd9a6, dir=(-0.9, -0.85, -0.35), angle=1.2)
if __name__ == '__main__': run(S, (0x7ea6dc, 0xffe2c0, 1.15), SPP)
