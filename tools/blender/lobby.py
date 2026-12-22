"""RIFT PLAZA: a bright station hall. Two rows of match bays under a balcony, the Rift Core in the middle, a market by the spawn."""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *; import art
Q = dict(a.split('=') for a in sys.argv[1:] if '=' in a); LM, SPP = int(Q.get('lm', 2048)), int(Q.get('spp', 96))
S = Stage('lobby', LM)
# colours measured from the reference mood: cool greys, near-black lanes, navy glass, violet and gold light
WALL, WALL2, TRIM, DARK, STEEL, PALE = 0x8b909a, 0x767b86, 0x4a4f59, 0x2b2e35, 0x9ca2ad, 0xc3c7ce
LANE, FLOOR, PAD = 0x25282e, 0x7e838d, 0xaeb3bb
VIO, GOLD, ICE, WHITE = 0x8a5cff, 0xf7b52c, 0x9fd4ff, 0xf3f6ff
W, D, HX = 52, 80, 26; BZ = [18, 8.5, -1, -10.5, -20]; PZ = [22.75, 13.25, 3.75, -5.75, -15.25, -24.75]
MY = 5.2   # balcony height
def strip(x, z, w, d, y, col, g=3.0, h=0.05): S.box(x, z, w, d, h, y, 'light', col, 0.0, bottom=False, glow=g)
def glow(x, y, z, w, h, d, col, g=3.0): S.box(x, z, w, d, h, y, 'light', col, 0.0, bottom=True, glow=g)

# ================================================================ floor
def slab(x0, x1, z0, z1, y, mat, col, dens=1): S.face(mat, [(x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0)], col, dens=dens)
S.dens = 1.1
hexp = lambda r, rot=30, x=0, z=-1: [(x + r * math.sin(math.radians(60 * i + rot)), z + r * math.cos(math.radians(60 * i + rot))) for i in range(6)]
CZ = -1
for x0, x1 in ((-15, -5), (5, 15)): slab(x0, x1, -40, 40, 0, 'tile', FLOOR)
slab(-5, 5, -40, 40, 0, 'rubber', LANE, 1.0)
for sx in (-1, 1):
    slab(*(sorted((sx * 15, sx * 26))), -40, 40, 0, 'concrete', shade(FLOOR, -0.12), 0.7)
# the lane opens into a six-sided court around the Rift Core
S.prism(hexp(11.6), 0, 0.03, 'rubber', LANE, 0.0, bottom=False)
def hexline(r, w, col, y, g, mat='light', skip=()):
    a, b = hexp(r), hexp(r - w)
    for i in range(6):
        if i in skip: continue
        j = (i + 1) % 6; S.face(mat, [(a[i][0], y, a[i][1]), (a[j][0], y, a[j][1]), (b[j][0], y, b[j][1]), (b[i][0], y, b[i][1])], col, glow=g)
# inlaid light lines: violet on the left, gold on the right, all the way from the spawn to the gate
def seg(p, q, w, col, y=0.036, g=2.6):
    p, q = V(p[0], y, p[1]), V(q[0], y, q[1]); t = unit(q - p); r = np.cross(t, V(0, 1, 0)) * w / 2; S.face('light', [p - r, p + r, q + r, q - r][::1] if np.cross(2 * r, q - p)[1] > 0 else [p + r, p - r, q - r, q + r], col, glow=g)
H = hexp(11.6)
zN, zS = CZ - 11.6 * math.cos(math.radians(30)), CZ + 11.6 * math.cos(math.radians(30))
for sx, col in ((-1, VIO), (1, GOLD)):
    pts = [(sx * 5, 39), (sx * 5, zS), (sx * 5.8, zS), (sx * 11.6, CZ), (sx * 5.8, zN), (sx * 5, zN), (sx * 5, -36)]
    for a, b in zip(pts, pts[1:]):
        if abs(a[0] - b[0]) + abs(a[1] - b[1]) > 0.05: seg(a, b, 0.16, col)
    for z0, z1 in ((zS + 0.4, 40), (-38, zN - 0.4)): S.box(sx * 5.32, (z0 + z1) / 2, 0.42, z1 - z0, 0.05, 0, 'metal', TRIM, 0.02, bottom=False)
S.image('chev', art.chevron()); S.image('emblem', art.emblem()); S.image('haz', art.hazard()); S.image('vent', art.vents())
for z in (27.5, 23.6, 19.7, 15.8): S.decal('chev', (0, 0.0, z), 3.0, col=0xe9ecf4)
for z in (-16.5, -20.4, -24.3, -28.2): S.decal('chev', (0, 0.0, z), 3.0, col=0xe9ecf4)

# ================================================================ match bays
MODES = {-1: [('duel', '1v1 DUEL', 'One on one. First to five'), ('team2', '2v2 DUEL', 'Two on two'), ('team3', '3v3 DUEL', 'Three on three'), ('rank', 'RANKED', '1v1 for rating'), ('lock', 'PRIVATE', 'Your own server')],
          1: [('ffa', 'FREE FOR ALL', 'Everyone against everyone'), ('gun', 'GUN GAME', 'New weapon every hit'), ('sniper', 'SNIPER ONLY', 'Make the shot count'), ('snow', 'SNOW BRAWL', 'Holiday event'), ('gift', 'GIFTS', 'Send something to a friend')]}
SHORT = {'duel': '1v1', 'team2': '2v2', 'team3': '3v3', 'rank': 'RANK', 'lock': 'PRIVATE', 'ffa': 'FFA', 'gun': 'GUN|GAME', 'sniper': 'SNIPER', 'snow': 'SNOW', 'gift': 'GIFTS'}
for sx, col in ((-1, VIO), (1, GOLD)):
    cc = art.C(shade(col, 0.15))
    for z, (k, t, sub) in zip(BZ, MODES[sx]):
        S.image('scr_' + k, art.screen(560, 280, k, t, sub, cc, 'STEP ON THE PAD')); S.image('ban_' + k, art.banner(180, 372, SHORT[k], k, art.C(col)))
        n = (-sx, 0, 0); up = (0, 1, 0)
        # raised pad with a light frame, dark recess and our mark
        S.dens = 1.5
        S.box(sx * 20.2, z, 8.6, 7.4, 0.14, 0, 'concrete', PAD, 0.05, solid=True, bottom=False)
        S.box(sx * 20.0, z, 6.0, 6.0, 0.05, 0.14, 'metal', TRIM, 0.02, bottom=False); S.box(sx * 20.0, z, 5.5, 5.5, 0.02, 0.19, 'rubber', 0x33373f, 0.0, bottom=False)
        for a, b, w_, d_ in ((0, 2.87, 5.9, 0.15), (0, -2.87, 5.9, 0.15), (2.87, 0, 0.15, 5.6), (-2.87, 0, 0.15, 5.6)): strip(sx * 20 + a, z + b, w_, d_, 0.17, col, 3.2)
        S.decal('emblem', (sx * 20, 0.21, z), 3.7, n=(0, 1, 0), up=(sx, 0, 0), col=0xdfe3ec, off=0.006)
        S.decal('haz', (sx * 15.75, 0.14, z), 7.2, 0.34, up=(sx, 0, 0))
        # back wall: framed screen with speakers and trim
        S.dens = 1.0
        S.box(sx * 25.55, z, 0.5, 8.5, 4.7, 0, 'panel', WALL2, 0.0, bottom=False, sides='ew')
        S.box(sx * 25.2, z, 0.34, 6.3, 3.3, 0.95, 'metal', DARK, 0.09); S.box(sx * 25.02, z, 0.1, 5.95, 2.98, 1.11, 'metal', 0x16181d, 0.03)
        S.decal('scr_' + k, (sx * 24.965, 2.6, z), 5.5, 2.75, n=n, up=up, glow=1.0, off=0.012)
        S.box(sx * 25.1, z, 0.5, 5.2, 0.28, 0.5, 'metal', TRIM, 0.05)
        for e in (-1, 1):
            S.box(sx * 25.15, z + e * 3.75, 0.5, 0.62, 4.3, 0.14, 'metal', STEEL, 0.08); glow(sx * 24.9, 0.9, z + e * 3.75, 0.06, 2.6, 0.13, WHITE, 5.5)
        # lamp boxes under the balcony, light the pad
        S.box(sx * 20.4, z, 3.0, 5.6, 0.16, 4.62, 'metal', TRIM, 0.04); glow(sx * 20.4, 4.59, z, 2.5, 0.05, 0.42, WHITE, 9); 
        for e in (-1.9, 1.9): glow(sx * 20.4, 4.59, z + e, 2.5, 0.05, 0.42, WHITE, 9)
    # walls between the bays and the balcony on top
    for z in PZ:
        S.box(sx * 21.2, z, 9.0, 0.9, 4.78, 0, 'panel', WALL, 0.07, bottom=False, top=False, solid=True); S.box(sx * 21.2, z, 9.1, 1.06, 0.5, 0, 'metal', TRIM, 0.05, bottom=False)
        for e in (-1, 1):   # inset plates
            for u in (18.6, 21.6, 24.2 - 0.3): S.box(sx * u, z + e * 0.46, 2.4 if u < 23 else 1.6, 0.1, 3.1, 0.95, 'panel', shade(WALL, 0.10), 0.05)
        # the pillar at the front, up to the roof
        S.box(sx * 15.6, z, 1.7, 1.7, 0.75, 0, 'metal', DARK, 0.09, bottom=False); S.box(sx * 15.6, z, 1.3, 1.3, 8.6, 0.7, 'panel', PALE, 0.12, bottom=False); S.block(sx * 15.6, z, 1.5, 1.5, 9.3)
        for e in (-1, 1): glow(sx * 15.6, 1.3, z + e * 0.655, 0.11, 2.7, 0.05, WHITE, 4)
        glow(sx * 14.935, 1.3, z, 0.05, 2.7, 0.11, WHITE, 4)
        S.box(sx * 15.6, z, 1.56, 1.56, 0.36, 4.75, 'metal', TRIM, 0.07)
    # banners hang from the pillars and face the lane, so you can read every mode from the spawn
    for z, (k, t, sub) in zip(BZ, MODES[sx]):
        bz = z + 3.72; bx = sx * 13.7
        S.box(sx * 14.1, bz, 1.7, 0.12, 0.12, 4.62, 'metal', DARK, 0.03); 
        S.layer = 'main'; S.decal('ban_' + k, (bx, 3.12, bz + 0.0), 1.42, 2.94, n=(0, 0, 1), up=(0, 1, 0), off=0.02, dens=1.2); S.decal('ban_' + k, (bx, 3.12, bz), 1.42, 2.94, n=(0, 0, -1), up=(0, 1, 0), off=0.02, dens=1.2)
    # balcony slab with a lit edge and glass rail
    zl, zh = -26.6, 24; L = zh - zl; zc = (zl + zh) / 2; S.dens = 0.9
    S.box(sx * 20.9, zc, 10.2, L, 0.42, 4.78, 'concrete', shade(PALE, -0.06), 0.06, solid=True)
    S.box(sx * 15.72, zc, 0.34, L + 0.1, 0.62, 4.68, 'metal', STEEL, 0.06); glow(sx * 15.53, 4.86, zc, 0.05, 0.12, L - 0.4, col, 2.8)
    S.box(sx * 16.0, zc, 0.12, L, 0.1, MY + 0.98, 'metal', DARK, 0.03); S.block(sx * 16.0, zc, 0.16, L, 1.08, MY)
    n_ = 18
    for i in range(n_ + 1): S.box(sx * 16.0, zl + 0.1 + (L - 0.2) * i / n_, 0.1, 0.1, 1.0, MY, 'metal', DARK, 0.02, bottom=False)
    for i in range(n_): z0 = zl + 0.1 + (L - 0.2) * i / n_; S.face('glass', [(sx * 16, MY + 0.12, z0 + 0.1), (sx * 16, MY + 0.12, z0 + L / n_ - 0.1), (sx * 16, MY + 0.92, z0 + L / n_ - 0.1), (sx * 16, MY + 0.92, z0 + 0.1)][::sx], ICE, dens=0.3)
    S.box(sx * 20.9, zh - 0.05, 9.4, 0.12, 0.1, MY + 0.98, 'metal', DARK, 0.03); S.block(sx * 22.2, zh - 0.05, 7.4, 0.16, 1.08, MY)
    for i in range(6): S.box(sx * (18.6 + i * 1.4), zh - 0.05, 0.1, 0.1, 1.0, MY, 'metal', DARK, 0.02, bottom=False)
    # stairs up to the balcony at the far end
    S.ramp(sx * 21.4, -32.6, 4.2, 12, MY, '+z', 0, 'concrete', PALE, steps=20); 
    for e in (-2.2, 2.2):
        S.extrude([(-38.7, 0.05), (-38.7, 0.55), (-26.6, MY + 0.5), (-26.6, 0.05)], 'x', sx * 21.4 + e - 0.12, sx * 21.4 + e + 0.12, 'panel', WALL); S.block(sx * 21.4 + e, -32.65, 0.24, 12.1, MY + 0.2) if e * sx > 0 else None
        S.tube([(sx * 21.4 + e, 1.5, -38.5), (sx * 21.4 + e, MY + 1.35, -27.0)], 0.06, 8, 'metal', DARK)
        for i in range(6): z = -38.3 + i * 2.2; S.tube([(sx * 21.4 + e, 0.5 + (z + 38.7) / 12.1 * MY * 0.98, z), (sx * 21.4 + e, 1.45 + (z + 38.5) / 11.5 * (MY - 0.15), z)], 0.04, 6, 'metal', DARK, caps=False)

# ================================================================ shell: walls, tall windows, roof ribs, skylight
S.dens = 0.6
def wallrun(x0, z0, x1, z1, y0, y1, col, mat='panel', dens=0.6): S.face(mat, [(x0, y0, z0), (x1, y0, z1), (x1, y1, z1), (x0, y1, z0)], col, dens=dens)
RY = 9.3
for sx in (-1, 1):
    a, b = ((40, -40) if sx < 0 else (-40, 40)); X = sx * 25.9
    wallrun(X, a, X, b, 0, MY + 1.1, WALL2) if sx < 0 else wallrun(X, b, X, a, 0, MY + 1.1, WALL2)
    # big windows along the balcony
    wz = [-34 + i * 7.5 for i in range(10)]
    z0, z1 = (40, -40) if sx < 0 else (40, -40)
    pts = lambda za, zb, ya, yb: [(X, ya, za), (X, ya, zb), (X, yb, zb), (X, yb, za)]
    cur = 40.0
    for i in range(10):
        zc = 34 - i * 7.6; za, zb = zc + 2.9, zc - 2.9
        for A, B, ya, yb in ((cur, za, MY + 1.1, RY), (za, zb, RY - 0.55, RY)): S.face('panel', pts(A, B, ya, yb)[::(1 if sx < 0 else -1)], WALL)
        S.box(sx * 25.8, zc, 0.5, 6.1, 0.26, MY + 0.98, 'metal', STEEL, 0.05); S.box(sx * 25.8, zc, 0.4, 6.1, 0.2, RY - 0.65, 'metal', STEEL, 0.05)
        for e in (-3.0, -1.0, 1.0, 3.0): S.box(sx * 25.8, zc + e, 0.34, 0.16 if abs(e) < 2 else 0.24, RY - MY - 1.6, MY + 1.2, 'metal', STEEL, 0.04, dens=0.4)
        S.box(sx * 25.8, zc, 0.2, 6.0, 0.1, 7.9, 'metal', STEEL, 0.02, dens=0.4)
        S.face('glass', pts(za, zb, MY + 1.2, RY - 0.6)[::(1 if sx < 0 else -1)], ICE, dens=0.15); cur = zb
    S.face('panel', pts(cur, -40, MY + 1.1, RY)[::(1 if sx < 0 else -1)], WALL)
    S.box(sx * 25.7, 0, 0.5, 80, 0.35, MY, 'metal', TRIM, 0.05, dens=0.4)
# roof: glass from the walls up to a raised ridge, held by light steel
SK = 5.6; RT = 13.2
for sx in (-1, 1):
    p = [(sx * 26, RY, 40), (sx * 26, RY, -40), (sx * SK, RT, -40), (sx * SK, RT, 40)]; S.face('glass', p if sx > 0 else p[::-1], ICE, dens=0.1); S.face('glass', p[::-1] if sx > 0 else p, ICE, dens=0.1)
    S.box(sx * SK, 0, 0.3, 80, 0.95, RT - 0.05, 'metal', PALE, 0.05, dens=0.3); S.box(sx * 25.75, 0, 0.7, 80, 0.4, RY - 0.1, 'metal', PALE, 0.06, dens=0.3)
    for t_ in (0.25, 0.5, 0.75): u, y = 26 + (SK - 26) * t_, RY + (RT - RY) * t_; S.box(sx * u, 0, 0.18, 80, 0.22, y - 0.12, 'metal', PALE, 0.03, dens=0.3)
    for u, y, r, c_ in ((18.5, 10.35, 0.15, STEEL), (12.2, 11.55, 0.12, PALE)): S.tube([(sx * u, y - 0.45, 40), (sx * u, y - 0.45, -40)], r, 8, 'metal', c_, caps=False, dens=0.3)
for z in PZ + [30.5, 38.6, -32.5, -39]:
    # one big rib from pillar to pillar
    out = [(-25.9, 5.6), (-25.9, RY - 0.05), (-SK, RT + 0.0), (-SK, RT + 0.85), (SK, RT + 0.85), (SK, RT + 0.0), (25.9, RY - 0.05), (25.9, 5.6)]; inn = [(24.9, 6.3), (24.6, RY - 0.75), (SK - 0.3, RT - 0.95), (-SK + 0.3, RT - 0.95), (-24.6, RY - 0.75), (-24.9, 6.3)]
    S.extrude(out + inn, 'z', z - 0.32, z + 0.32, 'metal', shade(STEEL, 0.12), dens=0.35)
    if z in PZ:
        for sx in (-1, 1): S.box(sx * 15.6, z, 1.0, 0.9, 2.3, 9.2, 'metal', STEEL, 0.08, dens=0.5); S.extrude([(sx * 16.0, 7.9), (sx * 18.6, 10.45), (sx * 19.4, 10.45), (sx * 16.0, 7.1)], 'z', z - 0.16, z + 0.16, 'metal', TRIM, dens=0.4)
    for sx in (-1, 1): glow(sx * 9.6, 11.12, z, 2.2, 0.07, 0.3, WHITE, 6)
for i in range(21):   # skylight bars
    z = -40 + i * 4; S.box(0, z, SK * 2, 0.16, 0.24, RT + 0.62, 'metal', PALE, 0.03, dens=0.4)
for x in (-2.8, 0, 2.8): S.box(x, 0, 0.14, 80, 0.2, RT + 0.6, 'metal', PALE, 0.03, dens=0.4)
S.face('glass', [(-SK, RT + 0.86, -40), (SK, RT + 0.86, -40), (SK, RT + 0.86, 40), (-SK, RT + 0.86, 40)], ICE, dens=0.1)

# ================================================================ end walls
for z, s in ((-40, 1), (40, -1)):
    O = [(-26, 0), (26, 0), (26, RY), (SK, RT + 0.9), (-SK, RT + 0.9), (-26, RY)]
    S.concave('panel', O, lambda p, z=z: (p[0], p[1], z), V(0, 0, s), WALL, dens=0.6)
    for x in (-23, -17.5, -12, 12, 17.5, 23):
        S.box(x, z + s * 0.2, 4.6, 0.4, 5.2 if abs(x) < 20 else 3.6, 3.4 if abs(x) < 20 else 4.4, 'panel', shade(WALL, 0.12), 0.1, dens=0.6)
    S.box(0, z + s * 0.25, 52, 0.5, 0.9, 0, 'metal', DARK, 0.06, bottom=False, dens=0.6); S.box(0, z + s * 0.2, 52, 0.4, 0.4, 9.0, 'metal', TRIM, 0.05, dens=0.5)
# north: the gate to the training range
GZ = -38.6
gate = [(-6.6, 0), (-6.6, 5.9), (-4.6, 7.9), (4.6, 7.9), (6.6, 5.9), (6.6, 0)]; hole = [(4.6, 0), (4.6, 4.9), (3.6, 5.9), (-3.6, 5.9), (-4.6, 4.9), (-4.6, 0)]
S.dens = 1.0
S.extrude(gate + hole, 'z', -40, GZ + 0.7, 'panel', PALE); g2 = [(-7.0, 0), (-7.0, 6.1), (-4.8, 8.3), (4.8, 8.3), (7.0, 6.1), (7.0, 0), (6.5, 0), (6.5, 5.85), (4.55, 7.8), (-4.55, 7.8), (-6.5, 5.85), (-6.5, 0)]
S.extrude(g2, 'z', -40, GZ + 1.0, 'metal', TRIM)
g3 = [(4.75, 0), (4.75, 4.96), (3.66, 6.05), (-3.66, 6.05), (-4.75, 4.96), (-4.75, 0), (-4.6, 0), (-4.6, 4.9), (-3.6, 5.9), (3.6, 5.9), (4.6, 4.9), (4.6, 0)]; S.extrude(g3, 'z', GZ + 0.66, GZ + 0.76, 'light', ICE, glow=3.2)
S.concave('metal', [(-4.6, 0), (4.6, 0), (4.6, 4.9), (3.6, 5.9), (-3.6, 5.9), (-4.6, 4.9)], lambda p: (p[0], p[1], -39.5), V(0, 0, 1), 0x20242c)
for i in range(7): S.box(0, -39.42, 9.0 - (0.0 if i < 6 else 1.6), 0.18, 0.66, 0.1 + i * 0.8, 'metal', 0x3a3f49, 0.05)
S.image('sg_range', art.sign(640, 108, 'TRAINING RANGE', art.C(ICE), k='target')); S.box(0, GZ + 0.8, 6.9, 0.36, 1.2, 6.3, 'metal', DARK, 0.08); S.decal('sg_range', (0, 6.9, GZ + 0.98), 6.5, n=(0, 0, 1), up=(0, 1, 0), glow=0.9)
S.block(-5.7, -39.2, 2.4, 1.8, 8); S.block(5.7, -39.2, 2.4, 1.8, 8); S.block(0, -39.7, 12, 0.6, 8)
S.box(0, -34.2, 6.4, 5.4, 0.12, 0, 'metal', TRIM, 0.05, solid=True, bottom=False); S.box(0, -34.2, 5.7, 4.7, 0.02, 0.12, 'rubber', 0x33373f, 0.0, bottom=False)
for a, b, w_, d_ in ((0, 2.46, 6.0, 0.14), (0, -2.46, 6.0, 0.14), (2.95, 0, 0.14, 4.8), (-2.95, 0, 0.14, 4.8)): strip(a, -34.2 + b, w_, d_, 0.09, ICE, 3.0)
S.decal('emblem', (0, 0.14, -34.2), 3.4, col=0xdfe3ec, off=0.006); S.decal('haz', (0, 0.0, -31.1), 6.4, 0.3)
# south: big sign behind the spawn
S.image('logo', art.label('RIFT RUSH', 120, 0xf7f8fc, 'lilita', 16, None, 5, 0x20242c)); S.box(0, 39.55, 13, 0.6, 3.4, 4.2, 'metal', DARK, 0.12); S.box(0, 39.3, 12.4, 0.2, 2.8, 4.5, 'panel', 0x323846, 0.06); S.decal('logo', (0, 5.9, 39.2), 9.6, n=(0, 0, -1), up=(0, 1, 0), glow=0.9); S.image('ad', art.ad(384)); [S.decal('ad', (x_, 0.0, 13.6), 1.9, col=0x0c0d10) for x_ in (-7.6, 7.6)]   # our mark, small and black, on the light floor on both sides
glow(0, 4.32, 39.2, 12.2, 0.09, 0.05, VIO, 3); glow(0, 7.42, 39.2, 12.2, 0.09, 0.05, GOLD, 3)
for x in (-21.5, -17, 17, 21.5): S.image('po%d' % x, art.poster(230, 322, *{-21.5: ('duel', 'FIND A MATCH', 0x5a3bd0, 0x2a1b70), -17: ('rank', 'CLIMB THE RANKS', 0xe0982a, 0x8a4b10), 17: ('gun', 'GUN GAME', 0x2f7fe0, 0x123a7a), 21.5: ('snow', 'SNOW BRAWL', 0x37a7c9, 0x14506e)}[x])); S.box(x, 39.7, 3.1, 0.3, 4.2, 0.95, 'metal', DARK, 0.06); S.decal('po%d' % x, (x, 3.05, 39.54), 2.8, n=(0, 0, -1), up=(0, 1, 0), dens=0.7)

# ================================================================ the Rift Core: stepped plinth, ring of light, floating shards (they turn in the game)
S.dens = 1.4; H0 = hexp
S.prism(hexp(5.2), 0, 0.3, 'concrete', PALE, 0.06, solid=True, bottom=False); S.prism(hexp(4.3), 0.3, 0.62, 'panel', WALL, 0.06, solid=True, bottom=False); S.prism(hexp(3.4), 0.62, 0.7, 'metal', DARK, 0.03, bottom=False)
hexline(4.02, 0.14, VIO, 0.628, 3.0); hexline(4.95, 0.1, GOLD, 0.306, 2.4); S.prism(hexp(2.3), 0.7, 1.05, 'metal', TRIM, 0.08, bottom=False, solid=True); S.prism(hexp(1.75), 1.05, 1.1, 'light', 0xb79bff, 0.0, bottom=False, glow=3.4)
for i in range(6):   # claws that hold the light
    a = math.radians(60 * i); x, z = 2.75 * math.sin(a), CZ + 2.75 * math.cos(a); u = V(math.sin(a), math.cos(a)); path = [(x + u[0] * d_, y, z + u[1] * d_) for d_, y in ((0, 0.6), (0.35, 1.3), (0.2, 2.1), (-0.45, 2.75))]; S.tube(path, 0.24, 6, 'metal', STEEL, r_end=0.08, dens=0.8)
S.hull(hexp(3.1), 0, 2.6)
S.layer = 'spin'
shard = lambda x, y, z, r, h, c: (S.prism([(x + r * math.cos(math.radians(72 * i)), z + r * math.sin(math.radians(72 * i))) for i in range(5)], y, y + h * 0.6, 'gem', c, 0.0, top=False, bottom=False, scale1=0.02, c=(x, z)), S.prism([(x + r * math.cos(math.radians(72 * i)), z + r * math.sin(math.radians(72 * i))) for i in range(5)], y - h * 0.4, y, 'gem', c, 0.0, top=False, bottom=False, c=(x, z)) if False else None)
def crystal(x, y, z, r, up, dn, c, n=6, rot=0):
    R = [(x + r * math.cos(2 * math.pi * i / n + rot), y, z + r * math.sin(2 * math.pi * i / n + rot)) for i in range(n)]
    for i in range(n):
        a, b = R[i], R[(i + 1) % n]; S.face('gem', [b, a, (x, y + up, z)], shade(c, 0.12 * (i % 2)), glow=0.55); S.face('gem', [a, b, (x, y - dn, z)], shade(c, -0.14 + 0.1 * (i % 2)), glow=0.45)
crystal(0, 0.15, 0, 0.72, 1.55, 1.25, 0x9a78ff)
for i in range(6): a = 2 * math.pi * i / 6; r = 1.55 + 0.15 * (i % 2); crystal(r * math.cos(a), 0.1 + 0.42 * math.sin(i * 2.1), r * math.sin(a), 0.17 + 0.05 * (i % 3), 0.42, 0.34, (0xb9a2ff, 0xffd070)[i % 2], 5, i)
S.layer = 'main'
# the scoreboard cube above it
S.dens = 1.0; JY = 6.9
S.box(0, CZ, 8.2, 4.2, 0.4, JY - 0.42, 'metal', DARK, 0.1); S.box(0, CZ, 8.2, 4.2, 0.4, JY + 3.5, 'metal', DARK, 0.1); S.box(0, CZ, 7.7, 3.7, 3.52, JY - 0.02, 'metal', 0x1a1d24, 0.02, top=False, bottom=False)
for x in (-3.95, 3.95):
    for z in (-1.95, 1.95): S.box(x, CZ + z, 0.32, 0.32, 3.6, JY - 0.05, 'metal', STEEL, 0.06)
for s_, u0 in ((1, 0.0), (-1, 0.5)): S.face('board', [(-3.75 * s_, JY + 0.02, CZ + s_ * 1.88), (3.75 * s_, JY + 0.02, CZ + s_ * 1.88), (3.75 * s_, JY + 3.48, CZ + s_ * 1.88), (-3.75 * s_, JY + 3.48, CZ + s_ * 1.88)], WHITE, uv=[(u0, 1), (u0 + 0.5, 1), (u0 + 0.5, 0), (u0, 0)], dens=0.3, glow=1.0)
side = art.Pic(360, 340); side.grad(0, 0, 360, 340, art.C(0x2a2150), art.C(0x10142a)); [side.poly(art.hexa(180, 170, r), c_) for r, c_ in ((130, art.C(VIO)), (114, art.C(0x15182c)))]; art.bolt(side, 180, 170, 84, art.C(GOLD)); S.image('side', side.out())
for s_ in (1, -1): S.decal('side', (s_ * 3.86, JY + 1.75, CZ), 3.3, 3.2, n=(s_, 0, 0), up=(0, 1, 0), glow=0.9)
glow(0, JY - 0.28, CZ + 2.11, 7.6, 0.08, 0.04, VIO, 3); glow(0, JY - 0.28, CZ - 2.11, 7.6, 0.08, 0.04, VIO, 3); glow(0, JY + 3.66, CZ + 2.11, 7.6, 0.08, 0.04, GOLD, 3); glow(0, JY + 3.66, CZ - 2.11, 7.6, 0.08, 0.04, GOLD, 3)
glow(0, JY - 0.45, CZ, 5.6, 0.04, 2.2, WHITE, 5)
for x in (-3.2, 3.2):
    for z in (-1.4, 1.4): S.tube([(x, JY + 3.8, CZ + z), (x * 1.3, RT - 0.3, CZ + z * 2.8)], 0.05, 6, 'metal', DARK, caps=False)

# ================================================================ market by the spawn
def awning(x, z, w, d, y, c1, c2, sx):
    n = 8
    for i in range(n):
        z0, z1 = z - w / 2 + w * i / n, z - w / 2 + w * (i + 1) / n; c = c1 if i % 2 else c2; P = [(x + sx * d * u, y - 0.55 * u * u - 0.12 * u, None) for u in (0, 0.33, 0.66, 1.0)]
        S.grid([[(p[0], p[1], zz) for zz in (z0, z1)] for p in P], 'fabric', c, double=True, dens=0.9)
        e = P[-1]; m = (z0 + z1) / 2; r = (z1 - z0) / 2; pts = [(e[0], e[1], z0), (e[0], e[1], z1)] + [(e[0], e[1] - 0.12 - r * 0.7 * math.sin(math.pi * t / 6), m + r * math.cos(math.pi * t / 6)) for t in range(0, 7)]
        S.face('fabric', pts if sx < 0 else pts[::-1], c, double=True)
def crate(x, z, s_, y=0, rot=0, col=0xb58a58, solid=False):
    S.box(x, z, s_, s_, s_, y, 'wood', col, 0.03, rot, bottom=False); f = s_ * 0.13
    a = math.radians(rot); ca, sa = math.cos(a), math.sin(a)
    for u, v in ((1, 1), (1, -1), (-1, 1), (-1, -1)): px, pz = u * (s_ / 2 - f / 2 + 0.02), v * (s_ / 2 - f / 2 + 0.02); S.box(x + ca * px + sa * pz, z - sa * px + ca * pz, f, f, s_ + 0.03, y, 'wood', shade(col, -0.22), 0.02, rot, bottom=False)
    for yy in (y + 0.0, y + s_ - f + 0.03): S.box(x, z, s_ + 0.05, s_ + 0.05, f, yy, 'wood', shade(col, -0.15), 0.02, rot, bottom=yy > 0)
    if solid: S.block(x, z, s_, s_, s_, y, 0)
def stall(sx, z, c1, c2, title, k, col):
    S.dens = 1.2; x = sx * 11.2
    S.box(x, z, 3.0, 7.4, 0.16, 0, 'wood', 0x9c7348, 0.04, bottom=False); S.box(sx * 9.95, z, 0.9, 6.4, 1.05, 0.1, 'wood', 0xb28452, 0.05, bottom=False); S.box(sx * 9.95, z, 1.2, 6.7, 0.12, 1.13, 'wood', 0xd0a56e, 0.04); S.block(sx * 9.95, z, 1.2, 6.7, 1.25)
    for i in range(6): S.box(sx * 9.48, z - 2.75 + i * 1.1, 0.06, 0.86, 0.72, 0.26, 'wood', 0xc4955f, 0.02)
    for e in (-3.55, 3.55):
        for u in (9.75, 12.6): S.box(sx * u, z + e, 0.2, 0.2, 3.5, 0, 'wood', 0x7a5532, 0.03, bottom=False)
    S.box(sx * 12.75, z, 0.2, 7.3, 3.3, 0.1, 'wood', 0x8d6640, 0.02, bottom=False); S.block(sx * 12.7, z, 0.4, 7.4, 3.6)
    awning(sx * 13.0, z, 7.6, 4.1, 4.15, c1, c2, -sx); S.box(sx * 13.0, z, 0.24, 7.6, 0.2, 4.0, 'wood', 0x7a5532, 0.03)
    S.image('st_' + k, art.sign(460, 98, title, art.C(col), 0x1d222c, k)); S.box(sx * 9.62, z, 0.18, 5.0, 1.12, 4.25, 'metal', DARK, 0.05); S.decal('st_' + k, (sx * 9.52, 4.81, z), 4.7, n=(-sx, 0, 0), up=(0, 1, 0), glow=0.9); S.decal('st_' + k, (sx * 9.72, 4.81, z), 4.7, n=(sx, 0, 0), up=(0, 1, 0), glow=0.9)
    for e in (-2.2, 2.2): S.box(sx * 9.7, z + e, 0.12, 0.12, 0.6, 3.75, 'metal', DARK, 0.02)
    for yy in (1.35, 2.35): S.box(sx * 12.4, z, 0.6, 6.9, 0.09, yy, 'wood', 0xd0a56e, 0.02)
    S.box(sx * 8.35 - sx * 1.6, z, 3.4, 3.4, 0.1, 0, 'metal', TRIM, 0.04, solid=True, bottom=False); S.box(sx * 6.75, z, 2.9, 2.9, 0.02, 0.1, 'rubber', 0x33373f, 0.0, bottom=False)
    for a, b, w_, d_ in ((0, 1.53, 3.16, 0.1), (0, -1.53, 3.16, 0.1), (1.53, 0, 0.1, 3.0), (-1.53, 0, 0.1, 3.0)): strip(sx * 6.75 + a, z + b, w_, d_, 0.08, col, 3.0)
    S.decal('emblem', (sx * 6.75, 0.12, z), 2.1, up=(sx, 0, 0), col=0xdfe3ec, off=0.006)
    glow(sx * 11.4, 3.62, z, 0.3, 0.06, 5.4, 0xffe2b0, 7)
stall(-1, 28, 0x7a5fe0, 0xf1f2f6, 'WEAPONS', 'duel', 0x9a78ff); stall(1, 28, 0xe9a226, 0xf6f3ea, 'SHOP', 'gift', GOLD)
r_ = np.random.default_rng(5)
for sx in (-1, 1):   # goods on the shelves
    for yy in (1.44, 2.44):
        z = 25.0
        while z < 31.0:
            w_ = r_.uniform(0.35, 0.7); h_ = r_.uniform(0.3, 0.62); c = [0x4a4f59, 0x7a5fe0, 0xe9a226, 0x3b7dd8, 0xc9473f, 0xdfe3ec, 0x3f9b57][r_.integers(7)]
            if r_.random() < 0.25: S.cyl(sx * 12.4, z + w_ / 2, w_ * 0.33, h_, yy, 12, mat='paint', col=c, bev=0.03, bottom=False)
            else: S.box(sx * 12.4, z + w_ / 2, 0.42, w_ * 0.86, h_, yy, 'paint', c, 0.03, bottom=False); S.box(sx * 12.4, z + w_ / 2, 0.44, w_ * 0.2, h_ + 0.012, yy, 'paint', shade(c, 0.45), 0.02, bottom=False)
            z += w_ + r_.uniform(0.02, 0.2)
for x, z, s_, y, rot, so in ((-13.6, 34.6, 1.3, 0, 8, 1), (-13.2, 36.2, 1.1, 0, -12, 1), (-13.5, 34.8, 0.85, 1.32, 20, 0), (13.5, 34.4, 1.2, 0, -6, 1), (13.7, 36.0, 1.35, 0, 14, 1), (13.6, 35.9, 0.8, 1.37, -20, 0), (-13.4, 21.6, 0.0, 0, 0, 0)):
    if s_: crate(x, z, s_, y, rot, solid=bool(so))

# ================================================================ planters, palms, benches
def frond(x, y, z, a, L, drop, col, w=0.62):
    n = 7; T = np.linspace(0, 1, n); u = V(math.cos(a), 0, math.sin(a)); v = V(-math.sin(a), 0, math.cos(a)); C0 = [V(x, y, z) + u * L * (t * 0.98) + V(0, 1, 0) * (0.62 * L * t * (1 - t) * 1.1 - drop * t * t) for t in T]; wd = [w * math.sin(math.pi * min(1, 0.12 + t * 0.88)) ** 0.8 * (1 - 0.35 * t) + 0.03 for t in T]
    S.grid([[c - v * q - V(0, 0.32 * q, 0), c, c + v * q - V(0, 0.32 * q, 0)] for c, q in zip(C0, wd)], 'leaf', col, double=True, dens=0.7)
def palm(x, z, y, h=3.6, k=1.0, lean=0.0, seed=0):
    r = np.random.default_rng(abs(seed)); P = [(x + lean * (t ** 2), y + h * t, z + lean * 0.4 * t ** 2) for t in np.linspace(0, 1, 7)]
    for i in range(6): S.tube([P[i], P[i + 1]], 0.17 * k * (1.12 - 0.07 * i), 8, 'wood', (0x9a6f45, 0x86603a)[i % 2], caps=True, r_end=0.13 * k * (1.12 - 0.07 * i), dens=0.8)
    tx, ty, tz = P[-1]
    for i in range(9): frond(tx, ty - 0.05, tz, 2 * math.pi * i / 9 + r.uniform(-0.15, 0.15), 2.1 * k * r.uniform(0.9, 1.1), r.uniform(0.7, 1.5) * k, (0x3f9a49, 0x4fb054, 0x358a41)[i % 3], 0.4 * k)
    for i in range(3): a = 2.1 * i; S.ball(tx + 0.2 * math.cos(a), ty - 0.2, tz + 0.2 * math.sin(a), 0.13, 8, 6, 'paint', 0x7a5230)
def bush(x, z, y, r, seed=0):
    q = np.random.default_rng(abs(seed))
    for i in range(5): a = 2 * math.pi * i / 5 + q.uniform(0, 1); d_ = r * (0.0 if i == 0 else 0.55); S.ball(x + d_ * math.cos(a), y + r * 0.35, z + d_ * math.sin(a), r * q.uniform(0.5, 0.7), 9, 6, 'leaf', (0x3f9a49, 0x4fb054, 0x5fbd5f)[i % 3], 0.85, jitter=0.12)
def planter(x, z, w, d, h=0.75, tree=None, seed=0):
    S.dens = 1.2; S.box(x, z, w, d, h, 0, 'concrete', PALE, 0.07, bottom=False); S.box(x, z, w + 0.1, d + 0.1, 0.14, 0, 'metal', DARK, 0.03, bottom=False); S.box(x, z, w - 0.34, d - 0.34, 0.02, h - 0.01, 'leaf', 0x4a3626, 0, bottom=False); S.block(x, z, w, d, h)
    if tree: palm(x, z, h - 0.05, tree, 1.0, 0.35 if x < 0 else -0.35, seed)
    q = np.random.default_rng(abs(seed) + 9); n = max(2, int(max(w, d) / 0.8))
    for i in range(n): t = (i + 0.5) / n - 0.5; bush(x + (t * (w - 0.8) if w > d else q.uniform(-.2, .2)), z + (t * (d - 0.8) if d >= w else q.uniform(-.2, .2)), h, 0.42, seed + i)
for sx in (-1, 1):
    planter(sx * 12.9, 13.25, 1.5, 3.6, tree=4.2, seed=1 + sx); planter(sx * 12.9, -15.25, 1.5, 3.6, tree=4.0, seed=4 + sx); planter(sx * 11.4, -37.6, 5.0, 1.8, tree=4.6, seed=7 + sx)
    planter(sx * 24.4, 12, 1.4, 3.0); planter(sx * 24.4, -12, 1.4, 3.0)
def bench(x, z, rot, y=0):
    S.dens = 1.1; L, Dp = (2.6, 0.7) if rot % 180 == 0 else (0.7, 2.6)
    for i in range(3): o = -0.23 + 0.23 * i; S.box(x + (0 if rot % 180 == 0 else o), z + (o if rot % 180 == 0 else 0), L if rot % 180 == 0 else 0.2, 0.2 if rot % 180 == 0 else L if False else (2.6 if rot % 180 else 0.2), 0.08, y + 0.46, 'wood', 0xb98a58, 0.02)
    for e in (-0.95, 0.95): S.box(x + (e if rot % 180 == 0 else 0), z + (0 if rot % 180 == 0 else e), 0.14 if rot % 180 == 0 else 0.62, 0.62 if rot % 180 == 0 else 0.14, 0.46, y, 'metal', DARK, 0.03, bottom=False)
    S.block(x, z, L, Dp, 0.54, y)
for sx in (-1, 1): bench(sx * 12.9, 16.6, 90); bench(sx * 12.9, 9.9, 90); bench(sx * 12.9, -11.9, 90); bench(sx * 12.9, -18.6, 90)
# balcony lounge
for sx in (-1, 1):
    for z in (14, 2, -10, -21):
        S.dens = 0.9; S.box(sx * 24.6, z, 1.5, 3.4, 0.46, MY, 'fabric', 0x7a5fe0 if sx < 0 else 0xe0a030, 0.12, bottom=False); S.box(sx * 25.2, z, 0.42, 3.4, 0.62, MY + 0.4, 'fabric', shade(0x7a5fe0 if sx < 0 else 0xe0a030, -0.12), 0.12, bottom=False); S.block(sx * 24.7, z, 1.6, 3.4, 0.6, MY)
        S.cyl(sx * 22.4, z, 0.55, 0.06, MY + 0.52, 18, mat='wood', col=0xc79a66, bev=0.02); S.cyl(sx * 22.4, z, 0.07, 0.52, MY, 8, mat='metal', col=DARK, bev=0); S.cyl(sx * 22.4, z, 0.35, 0.05, MY, 16, mat='metal', col=DARK, bev=0.02); S.block(sx * 22.4, z, 1.0, 1.0, 0.58, MY)
    for z in (20, 8, -4, -16): S.box(sx * 24.9, z, 1.1, 1.1, 0.7, MY, 'concrete', shade(PALE, -0.1), 0.06, bottom=False); bush(sx * 24.9, z, MY + 0.66, 0.6, int(z)); S.block(sx * 24.9, z, 1.1, 1.1, 0.7, MY)
# flags in our colours over the market
for z0, col0 in ((33.6, 0), (21.6, 1)):
    P = [(x, 8.7 - 1.5 * (1 - (x / 14.9) ** 2), z0) for x in np.linspace(-14.9, 14.9, 25)]; S.tube(P, 0.03, 5, 'paint', 0xe8eaf0, caps=False)
    for i in range(24): a, b = V(*P[i]), V(*P[i + 1]); S.face('fabric', [a * 0.95 + b * 0.05, (a + b) / 2 - V(0, 0.75, 0), a * 0.05 + b * 0.95], (0x7450ee, 0xf7b52c, 0xf3f4f8)[i % 3], double=True)
# small life: floor vents, trash bins, screens on the pillars
for sx in (-1, 1):
    for z in (20.5, -8.0): S.box(sx * 9.8, z, 1.8, 1.8, 0.03, 0, 'metal', TRIM, 0.01, bottom=False); S.decal('vent', (sx * 9.8, 0.03, z), 1.6)
    for z in (22.75, -24.75): S.cyl(sx * 13.9, z, 0.38, 1.0, 0, 14, mat='metal', col=TRIM, bev=0.05, bottom=False); S.cyl(sx * 13.9, z, 0.42, 0.1, 0.98, 14, mat='metal', col=0xe0a030 if sx > 0 else 0x7450ee, bev=0.03); S.block(sx * 13.9, z, 0.76, 0.76, 1.08)
# outer walls block you (the shell itself comes from the map size)
# ================================================================ the city outside the windows (soft and far, no baked light)
S.layer = 'far'; q = np.random.default_rng(11)
for ring, (r0, r1, n_, c0, c1) in enumerate(((120, 160, 46, 0x8fb0d8, 0x7c9fcb), (190, 250, 60, 0xb4cdea, 0xa3c0e2))):
    for i in range(n_):
        a = 2 * math.pi * (i + q.uniform(-.3, .3)) / n_; r = q.uniform(r0, r1); w_ = q.uniform(10, 22); h_ = q.uniform(18, 62) * (1 + 0.35 * ring); c = mixc(c0, c1, q.random()); x, z = r * math.cos(a), r * math.sin(a)
        S.box(x, z, w_, w_ * q.uniform(.7, 1.2), h_ + 40, -40, 'light', c, 0, q.uniform(0, 90), bottom=False)
        if q.random() < 0.5: S.box(x, z, w_ * .55, w_ * .55, h_ * 0.25, h_, 'light', shade(c, 0.08), 0, q.uniform(0, 90), bottom=False)
S.face('light', [(-300, -26, 300), (300, -26, 300), (300, -26, -300), (-300, -26, -300)], 0xc4d8ee)
S.layer = 'main'
# ================================================================ holiday layer (switched off when the season is over)
S.layer = 'xmas'
def tree(x, z, h):
    S.cyl(x, z, 0.28, 1.0, 0, 10, mat='wood', col=0x7a5532, bev=0); S.box(x, z, 1.3, 1.3, 0.5, 0, 'paint', 0xb23a34, 0.06, bottom=False)
    n = 5
    for i in range(n):
        r = 2.05 * (1 - i / n * 0.8); y = 0.8 + (h - 1.4) * i / n * 0.92; hh = (h - 0.6) / n * 1.75; S.prism([(x + r * (1 if k % 2 else 0.84) * math.cos(math.pi * k / 9 + i * .2), z + r * (1 if k % 2 else 0.84) * math.sin(math.pi * k / 9 + i * .2)) for k in range(18)], y, y + hh, 'leaf', (0x2f7d43, 0x37894b)[i % 2], 0, top=False, bottom=True, scale1=0.03)
        for k in range(8): a = 2 * math.pi * k / 8 + i * 0.5; S.ball(x + r * 0.83 * math.cos(a), y + 0.14, z + r * 0.83 * math.sin(a), 0.13, 8, 6, 'paint', (0xd83f3a, 0xf7b52c, 0xe9ecf4, 0x7450ee)[(k + i) % 4], glow=0.2)
    for i in range(5): a = 2 * math.pi * i / 5; b = a + math.pi / 5; p = lambda r, t: (x + r * math.sin(t), h + 0.35 + r * math.cos(t), z); [S.face('light', [(x, h + 0.35, z + s_ * 0.12), p(0.2, a - math.pi / 5), p(0.5, a), p(0.2, b)][::s_ * -1], 0xffd45e, glow=2.2) for s_ in (1, -1)]
tree(-10.6, 17.5, 5.6)
for x, z, s_, c, c2, r0 in ((-12.4, 18.6, 0.8, 0xd83f3a, 0xf3f4f8, 10), (-9.0, 19.0, 0.65, 0x3b7dd8, 0xf7b52c, -15), (-8.7, 16.6, 0.9, 0x3f9b57, 0xf3f4f8, 25), (-12.5, 16.0, 0.6, 0xf7b52c, 0xd83f3a, 5)): S.box(x, z, s_, s_, s_ * 0.8, 0, 'paint', c, 0.03, r0, bottom=False); S.box(x, z, s_ + .03, s_ * 0.2, s_ * 0.8 + .02, 0, 'paint', c2, 0.01, r0, bottom=False); S.box(x, z, s_ * 0.2, s_ + .03, s_ * 0.8 + .02, 0, 'paint', c2, 0.01, r0, bottom=False)
for sx in (-1, 1):
    for i in range(len(PZ) - 1):
        z0, z1 = PZ[i], PZ[i + 1]; P = [(sx * 15.45, 6.25 - 0.5 * math.sin(math.pi * t), z0 + (z1 - z0) * t) for t in np.linspace(0, 1, 13)]; S.tube(P, 0.11, 6, 'leaf', 0x2f7d43, caps=False)
        for k in range(1, 12): p = P[k]; S.ball(p[0] - sx * 0.1, p[1] - 0.1, p[2], 0.065, 6, 4, 'light', (0xff5a4a, 0xffcf5a, 0xfff2dc)[k % 3], glow=2.2)
S.layer = 'main'

# ================================================================ light for the bake
S.lamp('sun', (0, 30, 0), 3.4, 0xffeccc, dir=(0.36, -1, -0.24), angle=1.2)
for sx in (-1, 1):
    for z in BZ: S.lamp('area', (sx * 20.4, 4.5, z), 46, 0xfff6ea, 2.4, 4.4)
if __name__ == '__main__':
    layout(S)
    if Q.get('nobake'): light = None
    else: light, sc = bake(S, (0xa9cdfb, 0xf4f6fb, 1.15), SPP); np.save('/tmp/lobby_light.npy', light); light = denoise(light)
    d = finish(S, light); save_def(S, d)
    if Q.get('blend'): import bpy; bpy.ops.wm.save_as_mainfile(filepath=Q['blend'])
