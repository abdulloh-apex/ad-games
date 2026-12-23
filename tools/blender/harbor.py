"""HARBOR NINE: a working quay. Two gabled warehouses you can walk through (with a loft each), a container yard you can climb, and a yellow gantry crane over the middle."""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *; import art; from props import *
Q = dict(a.split('=') for a in sys.argv[1:] if '=' in a); LM, SPP = int(Q.get('lm', 2048)), int(Q.get('spp', 48))
S = Stage('harbor', LM)
RED, YEL, PUR, BLU, GRN, ORG = 0xc23a36, 0xf0b429, 0x8440d6, 0x2f62c4, 0x3c9a62, 0xe07a2c
WHITE, GREY, ROOF, ASPH = 0xe9ebef, 0x8a909c, 0x5c626e, 0x7b808b
W, D = 60, 54
def logo(t, k, w=560, h=150):
    p = art.Pic(w, h); c = (255, 255, 255, 228)
    if k == 'nine': p.circle(66, 75, 50, None, c, 13); p.poly(art.hexa(66, 75, 25), c)
    elif k == 'fin': p.poly([(14, 122), (70, 18), (92, 74), (124, 122)], c); p.rect(14, 128, 112, 9, c, 4)
    else: art.bolt(p, 66, 75, 60, c)
    p.text(148, 78, t, 84, c, 'black', 'lm', fit=w - 160); return p.out()
S.image('l_nine', logo('NINE LINE', 'nine')); S.image('l_fin', logo('MARLIN', 'fin')); S.image('mark', crate_mark()); S.image('haz', art.hazard())
S.image('ad', art.ad(384)); S.image('l_ad', art.ad(384, (12, 13, 16, 255))); S.image('l_volt', logo('VOLT', 'bolt'))
S.image('sign', art.sign(700, 130, 'HARBOR NINE', art.C(YEL), 0x23303f))
S.image('n9', art.label('9', 300, 0xf4f5f8, 'black', 10)); S.image('arrow', art.chevron(200, 120, (240, 241, 245, 220)))
line = art.Pic(64, 512); line.rect(20, 0, 24, 512, (238, 239, 243, 215)); S.image('line', line.out()); dash = art.Pic(64, 512); [dash.rect(20, y, 24, 70, (247, 190, 60, 225)) for y in range(20, 512, 124)]; S.image('dash', dash.out())
# ------------------------------------------------ quay
S.dens = 1.1
for i in range(5):
    for j in range(5): x0, z0 = -30 + 12 * i, -27 + 10.8 * j; S.face('concrete', [(x0, 0, z0 + 10.8), (x0 + 12, 0, z0 + 10.8), (x0 + 12, 0, z0), (x0, 0, z0)], shade(ASPH, 0.05 * ((i * 7 + j * 3) % 3 - 1)))
for i in range(1, 5): S.box(-30 + 12 * i, 0, 0.09, 54, 0.012, 0, 'rubber', 0x4b4f59, 0, bottom=False, dens=0.4)
for j in range(1, 5): S.box(0, -27 + 10.8 * j, 60, 0.09, 0.012, 0, 'rubber', 0x4b4f59, 0, bottom=False, dens=0.4)
for k in (1, -1):
    S.decal('haz', (0, 0.012, 10.6 * k), 9, 0.5); S.decal('dash', (6.6 * k, 0.012, 0), 0.9, 18, up=(0, 0, -1)); 
    for i in range(3): S.decal('arrow', (0, 0.012, (18.6 - i * 2.0) * k), 1.9, up=(0, 0, -k), col=0xf0f1f5)
    S.decal('n9', (13.5 * k, 0.012, 19.5 * k), 2.6, up=(0, 0, -k), col=0xf3c04a)
# edge of the quay: stone kerb, bollards, rubber bumpers and the sea
S.dens = 0.7
for a, b, c, d in ((0, 27.6, 62.4, 1.2), (0, -27.6, 62.4, 1.2), (30.6, 0, 1.2, 54), (-30.6, 0, 1.2, 54)): S.box(a, b, c, d, 1.6, -1.2, 'concrete', 0xb6bac2, 0.08)
for x in range(-28, 29, 7):
    for z in (27.6, -27.6): S.lathe(x, z, [(0.34, 0.4), (0.3, 0.5), (0.26, 0.85), (0.4, 0.95), (0.42, 1.08), (0.3, 1.16), (0, 1.18)], 12, 'metal', 0x3a3e48); S.lathe(x + 3.5, z + (0.75 if z > 0 else -0.75), [(0.5, -1.3), (0.52, -1.2), (0.52, 0.1), (0.4, 0.2), (0, 0.2)], 10, 'rubber', 0x26282e)
for z in range(-23, 24, 6):
    for x in (30.6, -30.6): S.tube([(x, 0.4, z), (x, 1.55, z)], 0.05, 6, 'metal', 0xd5a02c); S.tube([(x, 1.5, z), (x, 1.22, z + 3), (x, 1.5, z + 6)], 0.035, 5, 'metal', 0x8d939e, caps=False) if z < 19 else None
for a, b in ((-1.6, None),): S.ring(0, 0, a, 0.001, 60, 40, 'water', 0x2b8fc6, dens=0.12); S.ring(0, 0, a, 60, 430, 40, 'water', 0x2277b5, dens=0.03)
for a, b, c, d in ((0, 28.2, 62, 2), (0, -28.2, 62, 2), (31.2, 0, 2, 58), (-31.2, 0, 2, 58)): S.block(a, b, c, d, 12)

# ------------------------------------------------ warehouses
def warehouse(k):
    """k=1 east, k=-1 west (turned half way round). Big door to the yard, back door, side windows, loft with a hatch"""
    X = lambda u: 20.4 * k + u * k; Z = lambda v: v * k; w2, d2, H, R_ = 7.2, 8.4, 4.6, 7.6; S.dens = 1.05
    nx = lambda u: (u * k, 0, 0); nz = lambda v: (0, 0, v * k); col = WHITE if k > 0 else 0xc9544c; tr = GREY if k > 0 else 0x5a4a4c; inn = shade(WHITE, -0.06) if k > 0 else 0xe8dac6
    def wall_x(u, segs, yb=None):   # wall across x = u, segs = [(v0, v1, y0, y1)]
        for v0, v1, y0, y1 in segs:
            corrugated(S, (X(u), Z(v0)), (X(u), Z(v1)), y0, y1, col, max(2, round(abs(v1 - v0) / 0.42)), 0.045, 'paint', out=nx(1 if u > 0 else -1)); corrugated(S, (X(u) - 0.24 * k * (1 if u > 0 else -1), Z(v0)), (X(u) - 0.24 * k * (1 if u > 0 else -1), Z(v1)), y0, y1, inn, max(2, round(abs(v1 - v0) / 0.8)), 0.03, 'paint', out=nx(-1 if u > 0 else 1), dens=0.6); S.block(X(u) - 0.12 * k * (1 if u > 0 else -1), Z((v0 + v1) / 2), 0.3, abs(v1 - v0), y1 - y0, y0)
    def wall_z(v, segs):
        for u0, u1, y0, y1 in segs:
            s_ = 1 if v > 0 else -1; corrugated(S, (X(u0), Z(v)), (X(u1), Z(v)), y0, y1, col, max(2, round(abs(u1 - u0) / 0.42)), 0.045, 'paint', out=nz(s_)); corrugated(S, (X(u0), Z(v) - 0.24 * k * s_), (X(u1), Z(v) - 0.24 * k * s_), y0, y1, inn, max(2, round(abs(u1 - u0) / 0.8)), 0.03, 'paint', out=nz(-s_), dens=0.6); S.block(X((u0 + u1) / 2), Z(v) - 0.12 * k * s_, abs(u1 - u0), 0.3, y1 - y0, y0)
    wall_x(-w2, [(-d2, -3.0, 0, H), (3.0, d2, 0, H), (-3.0, 3.0, 3.5, H)]); wall_x(w2, [(-d2, d2, 0, H)])
    wall_z(d2, [(-w2, -0.6, 0, H), (2.2, w2, 0, H), (-0.6, 2.2, 2.7, H)]); wall_z(-d2, [(-w2, -4.4, 0, H), (-4.4, 4.4, 0, 1.2), (-4.4, 4.4, 2.7, H), (4.4, w2, 0, H)])
    fl = lambda u0, u1, v0, v1, y, m, c: S.box(X((u0 + u1) / 2), Z((v0 + v1) / 2), abs(u1 - u0), abs(v1 - v0), 0.05, y, m, c, 0.0, bottom=False)
    fl(-w2 + .2, w2 - .2, -d2 + .2, d2 - .2, 0, 'concrete', 0xa2a7b0)
    # frame: corner posts, sill, eaves, door frame
    for u in (-w2, w2):
        for v in (-d2, d2): S.box(X(u), Z(v), 0.42, 0.42, H + 0.1, 0, 'paint', tr, 0.05, bottom=False)
    for v in (-3.15, 3.15): S.box(X(-w2 - 0.03), Z(v), 0.46, 0.34, 3.6, 0, 'paint', tr, 0.05, bottom=False)
    S.box(X(-w2 - 0.03), Z(0), 0.46, 6.7, 0.36, 3.5, 'paint', tr, 0.05)
    for v in (-d2, d2): S.box(X(0), Z(v), w2 * 2, 0.36, 0.3, H - 0.12, 'paint', tr, 0.05)
    for u in (-w2, w2): S.box(X(u), Z(0), 0.36, d2 * 2, 0.3, H - 0.12, 'paint', tr, 0.05)
    for a_, b_, v in ((-0.75, 2.35, d2),): 
        for u in (a_, b_): S.box(X(u), Z(v + 0.02), 0.26, 0.42, 2.8, 0, 'paint', tr, 0.04, bottom=False)
        S.box(X((a_ + b_) / 2), Z(v + 0.02), b_ - a_ + 0.26, 0.42, 0.26, 2.7, 'paint', tr, 0.04)
    for u in (-4.4, -1.5, 1.5, 4.4): S.box(X(u), Z(-d2 - 0.02), 0.16, 0.34, 1.6, 1.15, 'paint', tr, 0.03)
    for yy in (1.12, 2.66): S.box(X(0), Z(-d2 - 0.03), 9.1, 0.42, 0.15, yy, 'paint', tr, 0.03)
    # gable ends: siding, round vent, X-braced window
    for u, s_ in ((-w2, -1), (w2, 1)):
        n = 40; P = [[], []]; 
        for i in range(n * 1 + 1): v = -d2 + 2 * d2 * i / n; yy = H + 0.12 + (R_ - H - 0.12) * (1 - abs(v) / d2); off = 0.045 * (i % 2); P[0].append((X(u - s_ * off), H + 0.1, Z(v))); P[1].append((X(u - s_ * off), max(yy + 0.17, H + 0.105), Z(v)))
        S.grid(P, 'paint', col, flat=True, out=nx(s_)); S.grid([[(X(u - s_ * 0.2), p[1], p[2]) for p in r] for r in P], 'paint', inn, flat=True, out=nx(-s_), dens=0.4)
        S.box(X(u + s_ * 0.03), Z(0), 0.2, 3.4, 1.3, H + 0.62, 'paint', tr, 0.05); S.box(X(u + s_ * 0.06), Z(0), 0.2, 3.0, 0.95, H + 0.8, 'metal', 0x33465c, 0.02)
        for a, b in ((-1.45, 0), (0, 1.45)): 
            for e in (0, 1): S.tube([(X(u + s_ * 0.17), H + 0.82 + 0.9 * e, Z(a)), (X(u + s_ * 0.17), H + 0.82 + 0.9 * (1 - e), Z(b))], 0.045, 4, 'paint', tr, caps=False)
    # roof: two ribbed slopes with an overhang, ridge cap
    for s_ in (1, -1):
        n = 36; ov = 0.75; y_e = H + 0.18 - (R_ - H) * ov / d2; P = [[], []]
        for i in range(n + 1): u = -w2 - 0.7 + (2 * w2 + 1.4) * i / n; b = 0.07 if i % 3 == 0 else 0; P[0].append((X(u), y_e + 0.14 + b, Z(s_ * (d2 + ov)))); P[1].append((X(u), R_ + 0.32 + b, Z(0)))
        S.grid(P, 'metal', ROOF, flat=True, out=(0, 1, s_ * k * 0.3), dens=0.8); S.grid([[(p[0], p[1] - 0.16, p[2]) for p in r] for r in P], 'wood', 0xb8a68e, flat=True, out=(0, -1, 0), dens=0.45)
        S.box(X(0), Z(s_ * (d2 + ov)), 2 * w2 + 1.5, 0.14, 0.28, y_e - 0.08, 'paint', tr, 0.03)
        for u in (-w2 - 0.7, w2 + 0.7): S.tube([(X(u), y_e + 0.1, Z(s_ * (d2 + ov))), (X(u), R_ + 0.24, Z(0))], 0.13, 4, 'paint', tr)
    S.box(X(0), Z(0), 2 * w2 + 1.5, 0.5, 0.16, R_ + 0.3, 'metal', shade(ROOF, -0.1), 0.05); S.block(X(0), Z(0), 2 * w2, 2 * d2, 0.5, H + 1.4)
    for v in (-4.2, 0, 4.2): S.box(X(0), Z(v), 2 * w2 - 0.4, 0.22, 0.3, H - 0.2, 'wood', 0x9a7a55, 0.03, dens=0.6)
    # canopy over the yard door
    S.grid([[(X(-w2 - 0.1), 4.25, Z(v)) for v in (-3.9, 3.9)], [(X(-w2 - 2.0), 3.75, Z(v)) for v in (-3.9, 3.9)]], 'metal', ROOF, flat=True, out=(0, 1, 0)); S.grid([[(X(-w2 - 0.1), 4.17, Z(v)) for v in (-3.9, 3.9)], [(X(-w2 - 2.0), 3.67, Z(v)) for v in (-3.9, 3.9)]], 'metal', shade(ROOF, -0.1), flat=True, out=(0, -1, 0)); S.box(X(-w2 - 2.0), Z(0), 0.12, 7.9, 0.2, 3.62, 'paint', tr, 0.03)
    for v in (-3.7, 3.7): S.tube([(X(-w2 - 1.9), 3.68, Z(v)), (X(-w2 - 0.1), 2.7, Z(v))], 0.06, 6, 'metal', DK)
    # rolled-up door
    S.tube([(X(-w2 + 0.45), 3.55, Z(-2.9)), (X(-w2 + 0.45), 3.55, Z(2.9))], 0.32, 12, 'metal', 0x9aa1ad); S.box(X(-w2 + 0.3), Z(0), 0.08, 5.8, 0.5, 2.98, 'metal', 0x9aa1ad, 0.02)
    # loft along the back wall, wooden ramp up to it
    S.box(X(4.6), Z(-1.2), 5.0, 14.2, 0.24, 2.5, 'wood', 0xa9845a, 0.03, solid=True)
    for v in (-7.9, -3.4, 1.2, 5.6): S.box(X(2.25), Z(v), 0.24, 0.24, 2.5, 0, 'wood', 0x7b5a3a, 0.03, solid=True, bottom=False)
    S.box(X(2.14), Z(-1.2), 0.1, 14.2, 0.1, 3.7, 'wood', 0x7b5a3a, 0.02); S.block(X(2.14), Z(-1.2 - 0.9), 0.14, 12.4, 1.1, 2.74)
    for i in range(9): S.box(X(2.14), Z(-8.1 + i * 1.55), 0.1, 0.1, 1.0, 2.74, 'wood', 0x7b5a3a, 0.02)
    S.ramp(X(-0.55), Z(3.05), 1.9, 5.8, 2.74, '+z' if k > 0 else '-z', 0, 'wood', 0xb08a5e, steps=12); S.box(X(1.0), Z(6.0 - 0.05), 2.6, 1.5, 0.24, 2.5, 'wood', 0xa9845a, 0.03, solid=True); S.box(X(-0.8), Z(6.6), 2.0, 1.4, 0.24, 2.5, 'wood', 0xa9845a, 0.03, solid=True)
    for i in range(3): crate(S, X(5.9), Z(-6.8 + i * 1.35), 1.1, 2.74, 4 * i, mark='mark')
    crate(S, X(5.9), Z(-6.1), 0.9, 3.84, 12, mark='mark'); crate(S, X(3.4), Z(4.6), 1.0, 2.74, -8, mark='mark')
    # goods on the ground floor
    for v in (-6.6, -3.2): crate(S, X(5.8), Z(v), 1.5, 0, 0, mark='mark')
    crate(S, X(5.9), Z(-4.9), 1.2, 0, 8, mark='mark'); pallet(S, X(-4.6), Z(-6.4), 6, 0, 3); crate(S, X(-4.6), Z(-6.4), 1.05, 0.51, 12, mark='mark'); crate(S, X(-5.2), Z(5.9), 1.6, 0, 0, mark='mark'); crate(S, X(-3.8), Z(6.3), 1.1, 0, 15, mark='mark')
    for a, b, c in ((5.9, 1.2, RED), (5.0, 1.6, BLU), (5.8, 2.3, GRN)): barrel(S, X(a), Z(b), c)
    for v in (-4.2, 4.2): S.box(X(-1.5), Z(v), 1.6, 0.34, 0.1, H - 0.34, 'metal', DK, 0.02); S.box(X(-1.5), Z(v), 1.4, 0.2, 0.03, H - 0.37, 'light', 0xfff2d8, 0, bottom=True, glow=5)
    for v in (-5.6, 0.2): S.box(X(4.6), Z(v), 1.6, 0.3, 0.1, H - 0.3, 'metal', DK, 0.02); S.box(X(4.6), Z(v), 1.4, 0.18, 0.03, H - 0.33, 'light', 0xfff2d8, 0, bottom=True, glow=5)
    S.lamp('area', (X(4.5), H - 0.36, Z(-1.2)), 420, 0xffeed6, 3.8, 12.5); S.lamp('area', (X(0), H + 0.5, Z(0)), 150, 0xffeed6, 9, 12, dir=(0, 1, 0))
    S.lamp('area', (X(-1.5), H - 0.5, Z(0)), 620, 0xffeed6, 6, 9); S.lamp('area', (X(4.4), 2.35, Z(-1)), 190, 0xffe8c8, 3, 10)
    S.decal('sign', (X(-w2 - 0.06), 5.95 - 1.05, Z(0)), 4.2, n=nx(-1), up=(0, 1, 0), glow=0.15, off=0.24) if False else None
    S.decal('n9', (X(-w2 - 0.012), 2.1, Z(-5.7)), 1.7, n=nx(-1), up=(0, 1, 0), col=tr)
    if k > 0: S.decal('ad', (X(-w2 - 0.05), 2.3, Z(5.75)), 1.9, n=nx(-1), up=(0, 1, 0), col=0x0c0d10)   # a small black AD on the white wall
warehouse(1); warehouse(-1)

# ------------------------------------------------ container yard
S.dens = 1.15
def pair(f): f(1); f(-1)
def yard(k):
    a = 0 if k > 0 else 180; T = lambda x, z: (x * k, z * k)
    container(S, *T(-3.9, 5.2), RED, 0 + a, 0, logo='l_nine'); container(S, *T(-3.4, 5.2), RED if k > 0 else BLU, 0 + a, 2.6, logo='l_volt')            # double stack beside the middle
    container(S, *T(4.7, 6.1), YEL, 90 + a, 0, logo='l_ad'); container(S, *T(8.9, 11.6), PUR, 14 + a, 0, logo='l_volt')
    container(S, *T(-9.7, 11.0), BLU, 90 + a, 0, logo='l_nine'); container(S, *T(-1.2, 14.6), GRN if k > 0 else ORG, -10 + a, 0, logo='l_fin')
    container(S, *T(-22.4, 17.6), PUR, 0 + a, 0, logo='l_nine'); container(S, *T(-22.4, 20.2), YEL, 0 + a, 0, logo='l_volt'); container(S, *T(-22.0, 18.9), RED, 0 + a, 2.6, logo='l_fin')
    container(S, *T(17.6, 14.6), ORG if k > 0 else GRN, 90 + a, 0, logo='l_nine')
    # ways up: crates as steps
    crate(S, *T(-7.9, 6.0), 1.25, 0, 5, mark='mark'); crate(S, *T(-7.9, 4.6), 1.25, 0, -4, mark='mark'); crate(S, *T(-7.7, 4.9), 0.62 + 0.55, 1.25, 10, mark='mark')
    crate(S, *T(6.8, 3.6), 1.3, 0, 12, mark='mark'); crate(S, *T(-12.1, 14.2), 1.3, 0, -8, mark='mark'); crate(S, *T(12.6, 9.0), 1.2, 0, 20, mark='mark'); crate(S, *T(12.9, 7.5), 1.45, 0, 0, mark='mark'); crate(S, *T(13.0, 8.3), 0.95, 1.45, 30, mark='mark')
    crate(S, *T(-17.4, 13.6), 1.5, 0, 3, mark='mark'); crate(S, *T(-15.9, 13.8), 1.1, 0, -14, mark='mark'); crate(S, *T(4.6, 18.8), 1.4, 0, 10, mark='mark'); crate(S, *T(-6.4, 19.0), 1.4, 0, -6, mark='mark')
    for x, z, c in ((7.9, 4.8, RED), (8.6, 5.5, BLU), (-12.6, 8.6, GRN), (-13.4, 9.0, RED), (13.4, 17.4, BLU), (1.2, 8.9, RED), (-18.6, 11.5, ORG)): barrel(S, *T(x, z), c)
    for x, z in ((2.6, 11.2), (3.4, 11.9), (-14.4, 20.6), (10.9, 20.4), (-6.0, 8.6)): cone(S, *T(x, z))
    pallet(S, *T(10.6, 16.0), 12, 0, 4); pallet(S, *T(-12.8, 17.6), -9, 0, 2)
    # concrete road blocks near the spawn
    for x, z, r in ((-2.6, 20.0, 4), (1.4, 21.0, -5), (24.0, 14.0, 90)):
        X_, Z_ = T(x, z); S.box(X_, Z_, 2.2, 0.62, 0.35, 0, 'concrete', 0xc6cad1, 0.05, r, bottom=False); S.box(X_, Z_, 2.2, 0.34, 0.65, 0.33, 'concrete', 0xc6cad1, 0.06, r, bottom=False); S.block(X_, Z_, 2.2, 0.6, 0.98, 0, r)
    lamp_post(S, *T(-15.2, 22.6), 5.4, 1.0 * k); lamp_post(S, *T(25.6, 22.8), 5.4, -1.0 * k)
pair(yard)

# ------------------------------------------------ gantry crane over the middle
CY = 0xf0b429; S.dens = 0.8; CH = 10.6
for sx in (-1, 1):
    for sz in (-1, 1):
        x, z = sx * 9.6, sz * 2.1; S.box(x, z, 1.0, 1.0, 0.7, 0, 'metal', DK, 0.08, solid=True, bottom=False); S.box(x, z, 0.62, 0.62, CH, 0.6, 'metal', CY, 0.07, bottom=False); S.block(x, z, 0.7, 0.7, CH)
        for i in range(6): S.box(x, z, 0.65, 0.65, 0.34, 1.0 + i * 0.68, 'metal', (DK, CY)[i % 2], 0.06) if i % 2 == 0 and i < 3 else None
    for y0 in (0.9, 4.0, 7.1):
        S.tube([(sx * 9.6, y0, -2.1), (sx * 9.6, y0 + 3.0, 2.1)], 0.1, 6, 'metal', CY, caps=False); S.tube([(sx * 9.6, y0, 2.1), (sx * 9.6, y0 + 3.0, -2.1)], 0.1, 6, 'metal', CY, caps=False); S.box(sx * 9.6, 0, 0.3, 4.2, 0.3, y0 + 2.9, 'metal', CY, 0.04)
for sz in (-1, 1):
    S.box(0, sz * 2.1, 25.5, 0.6, 0.9, CH + 0.5, 'metal', CY, 0.08)
    for i in range(16): S.tube([(-12 + i * 1.6, CH + 1.4, sz * 2.1), (-11.2 + i * 1.6, CH + 2.3, sz * 2.1), (-10.4 + i * 1.6, CH + 1.4, sz * 2.1)], 0.07, 4, 'metal', CY, caps=False, dens=0.3)
    S.box(0, sz * 2.1, 25.5, 0.24, 0.2, CH + 2.24, 'metal', CY, 0.04)
S.box(1.6, 0, 3.0, 5.0, 0.8, CH + 1.45, 'metal', 0xdfe3ea, 0.12); S.box(-6.8, 0, 2.2, 2.4, 2.0, CH - 1.6, 'metal', 0xdfe3ea, 0.14); S.box(-6.8, 0, 2.24, 2.0, 1.0, CH - 0.9, 'metal', 0x2f4a66, 0.05)
for x in (0.2, 3.0):
    for z in (-0.9, 0.9): S.tube([(x, CH + 1.5, z), (x, 8.35, z)], 0.03, 4, 'metal', DK, caps=False)
S.box(1.6, 0, 5.8, 2.2, 0.35, 8.05, 'metal', DK, 0.06); container(S, 1.6, 0, 0x2f9f9a, 0, 5.4, logo='l_fin', solid=True); S.decal('sign', (0, CH + 0.95, 2.4), 5.4, n=(0, 0, 1), up=(0, 1, 0), glow=0.4); S.decal('sign', (0, CH + 0.95, -2.4), 5.4, n=(0, 0, -1), up=(0, 1, 0), glow=0.4)
# you can climb the crane: folding steel stairs on two legs, a walkway along the top, the hanging box is solid too
S.dens = 0.7; import build as BLD
with BLD.twin(S):
    F = 2.75
    for i in range(4):
        x = 11.0 + 1.45 * (i % 2); up = i % 2 == 0; BLD.stairs(S, x, 0, 1.35, 4.6, F, '-z' if up else '+z', i * F, 'metal', 0x8d949f, side=CY, side_w=0.08, n=11)
        z = -2.95 if up else 2.95; S.box(11.72, z, 2.95, 1.35, 0.14, (i + 1) * F - 0.14, 'metal', 0x9aa1ad, 0.02, solid=True); BLD.rail(S, [(10.3, z - 0.62 if up else z + 0.62), (13.15, z - 0.62 if up else z + 0.62), (13.15, z + 0.62 if up else z - 0.62)], (i + 1) * F, 1.0, CY, 0.04)
        for xx in (10.32, 13.15): S.box(xx, z, 0.14, 0.14, (i + 1) * F, 0, 'metal', CY, 0.0, bottom=False, dens=0.3) if i > 1 else None
    S.box(10.6, 2.3, 1.6, 1.3, 0.14, 4 * F - 0.14, 'metal', 0x9aa1ad, 0.02, solid=True)
for sz in (-1, 1): S.block(0, sz * 2.1, 25.5, 0.7, 0.9, CH + 0.5)
S.box(0, 0, 24.6, 1.5, 0.12, CH + 1.28, 'metal', 0x9aa1ad, 0.02, solid=True); [S.box(-11.4 + i * 3.8, 0, 0.2, 4.2, 0.16, CH + 1.14, 'metal', CY, 0.0) for i in range(7)]; S.block(1.6, 0, 3.0, 5.0, 0.85, CH + 1.45); S.block(-6.8, 0, 2.2, 2.4, 2.0, CH - 1.6)
# middle ground: a low platform to hold, crates on both sides
S.dens = 1.2; S.box(0, 0, 6.4, 3.4, 0.4, 0, 'concrete', 0xb6bac2, 0.06, solid=True, bottom=False); S.decal('haz', (0, 0.4, 1.5), 6.0, 0.28); S.decal('haz', (0, 0.4, -1.5), 6.0, 0.28)
for k in (1, -1): crate(S, 2.0 * k, 0.5 * k, 1.25, 0.4, 8, mark='mark'); barrel(S, 0.9 * k, 0.95 * k, RED if k > 0 else BLU, 0.4)

# ------------------------------------------------ outside: a cargo ship, breakwater hills
S.dens = 0.35
for k, c in ((1, 0x2b4d7a),):
    hull = [(-26, 0), (-22, 5.2), (22, 5.6), (30, 0), (22, -5.6), (-22, -5.2)]; S.prism([(x, -41 + z) for x, z in hull], -1.8, 2.6, 'metal', c, 0.1, bottom=False); S.prism([(x * 0.985, -41 + z * 0.96) for x, z in hull], 2.6, 3.1, 'metal', 0xc23a36, 0.08, bottom=False)
    S.box(-19, -41, 6, 7.5, 5.5, 3.1, 'metal', 0xe9ebef, 0.15); S.box(-19, -41, 7, 8.5, 1.6, 8.6, 'metal', 0xe9ebef, 0.15); S.box(-15.4, -41, 0.2, 7.6, 0.9, 9.0, 'metal', 0x2f4a66, 0.02); S.cyl(-20.5, -41, 0.9, 3.2, 10.2, 14, mat='metal', col=0xc23a36)
    q = np.random.default_rng(5)
    for i in range(5):
        for j in range(2):
            for l in range(1 + (i * 3 + j) % 3): container(S, -11 + i * 6.6, -42.8 + j * 3.4, [RED, YEL, PUR, BLU, GRN, ORG][q.integers(6)], 0, 3.1 + 2.6 * l, solid=False)
S.layer = 'far'; q = np.random.default_rng(9)
for i in range(20):
    a = math.radians(20 + i * 7.4 + q.uniform(-2, 2)); d = q.uniform(130, 220); hill(S, d * math.cos(a), d * math.sin(a), q.uniform(24, 46), q.uniform(16, 44), mixc(0x7fa08a, 0xa8c4c2, (d - 130) / 90), i)
S.layer = 'main'
S.lamp('sun', (0, 30, 0), 3.2, 0xffefd8, dir=(-0.5, -1, -0.62), angle=1.0)
if __name__ == '__main__':
    layout(S); light, sc = bake(S, (0x9cc8f6, 0xf4f7fc, 1.4), SPP, 4); np.save('/tmp/harbor_light.npy', light); save_def(S, finish(S, denoise(light)))
