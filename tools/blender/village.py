"""LANTERN VILLAGE: a mountain village in spring. Wooden houses with curved tile roofs, paper lanterns, a pond with a red bridge under blossom trees, a tea house you can walk through and a drum tower to hold."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build import *
LM, SPP = args(); S = Stage('village', LM); S.dens = 0.9
WOD, WDK, PLS, ROF, RED, STN, GRS, PTH, PNK, GLD, PAPER, BMB = 0x8a5f40, 0x5b3d2b, 0xefe6d3, 0x3f4d63, 0xc4402f, 0x9aa0a6, 0x6fa757, 0xcbb58e, 0xf5b3c6, 0xe8b04a, 0xfff0d0, 0x7fae55
W, D = 56, 58; q = np.random.default_rng(14)
S.image('ad', art.ad(384)); S.image('mark', crate_mark())
sh = art.Pic(200, 260); sh.rect(0, 0, 200, 260, art.C(0xfaf1dc)); [sh.rect(x, 0, 9, 260, art.C(WDK)) for x in (0, 62, 128, 191)]; [sh.rect(0, y, 200, 9, art.C(WDK)) for y in (0, 82, 166, 251)]; S.image('shoji', sh.out())
def crest(col, bg, k):   # our own round marks for the banners
    p = art.Pic(220, 420); p.rect(0, 0, 220, 420, art.C(bg)); p.rect(12, 12, 196, 396, None, 0, art.C(col), 6); p.circle(110, 150, 66, None, art.C(col), 9)
    if k == 0: art.bolt(p, 110, 150, 44, art.C(col))
    elif k == 1:
        for i in range(5): a = 2 * math.pi * i / 5 - math.pi / 2; p.circle(110 + 28 * math.cos(a), 150 + 28 * math.sin(a), 19, art.C(col))
    else: [p.line([(70, 130 + j * 20), (90, 120 + j * 20), (110, 130 + j * 20), (130, 120 + j * 20), (150, 130 + j * 20)], art.C(col), 7) for j in range(3)]
    for i in range(3): p.rect(80, 262 + i * 40, 60, 22, art.C(col), 5)
    return p.out()
for i, (c, b) in enumerate(((0xfff3dc, RED), (0xfff3dc, 0x2f4f7f), (0x2a2420, GLD))): S.image(f'b{i}', crest(c, b, i))
def roof(x0, x1, z0, z1, y, rise=2.3, ov=1.0, col=ROF, axis='x', solid=True):
    """tiled roof with a soft curve and lifted corners; ridge along axis"""
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; L, B = ((x1 - x0) / 2 + ov, (z1 - z0) / 2 + ov) if axis == 'x' else ((z1 - z0) / 2 + ov, (x1 - x0) / 2 + ov)
    M = lambda u, v, h: (cx + u, y + h, cz + v) if axis == 'x' else (cx + v, y + h, cz + u); n, m = 16, 7
    def hgt(u, t): lift = 0.42 * (abs(u) / L) ** 4 * (1 - t) ** 1.5; return rise * (t ** 1.35) + lift - 0.32 * (1 - t) ** 2 * 0 - 0.18 * (1 - t)
    for s in (1, -1):
        P = [[M(-L + 2 * L * i / n, s * B * (1 - j / m), hgt(-L + 2 * L * i / n, j / m)) for i in range(n + 1)] for j in range(m + 1)]; S.grid(P, 'shingle', col, out=(0, 1, 0)); S.grid([[(a, b - 0.2, c) for a, b, c in r] for r in P], 'wood', shade(WOD, 0.1), out=(0, -1, 0), dens=0.5)
        S.tube([(a, b - 0.08, c) for a, b, c in P[0]], 0.14, 6, 'wood', WDK, dens=0.5)
        for k in range(int(L * 2 / 0.9)): u = -L + 0.45 + k * 0.9; S.tube([M(u, s * B * (1 - j / m), hgt(u, j / m) + 0.05) for j in range(m + 1)], 0.055, 4, 'shingle', shade(col, 0.08), caps=False, dens=0.3)
    for e in (1, -1):   # gable ends
        g = [M(e * (L - ov), v * (B - ov), 0.0) for v in (-1, 1)]; top = M(e * (L - ov), 0, rise * 0.93); tri = [g[0], g[1], top]; nn = np.cross(V(*tri[1]) - V(*tri[0]), V(*tri[2]) - V(*tri[0])); want = V(e, 0, 0) if axis == 'x' else V(0, 0, e); S.face('plaster', tri if nn @ want > 0 else tri[::-1], PLS); S.face('plaster', tri[::-1] if nn @ want > 0 else tri, PLS)
        for s in (1, -1): S.tube([M(e * L, s * B * (1 - j / m), hgt(e * L, j / m) - 0.05) for j in range(m + 1)], 0.13, 5, 'wood', WDK, dens=0.4)
    S.tube([M(-L - 0.1, 0, rise + 0.22), M(-L * 0.5, 0, rise + 0.08), M(L * 0.5, 0, rise + 0.08), M(L + 0.1, 0, rise + 0.22)], 0.2, 8, 'shingle', shade(col, -0.12)); [S.ball(*M(e * (L + 0.05), 0, rise + 0.28), 0.27, 10, 7, 'shingle', shade(col, -0.12)) for e in (1, -1)]
    if solid:
        for lo, hi, k in ((0.0, 0.3, 1.0), (0.3, 0.62, 0.72), (0.62, 0.95, 0.42)):
            a, b = L * 0.98, B * k; S.block(cx, cz, *( (2 * a, 2 * b) if axis == 'x' else (2 * b, 2 * a)), rise * (hi - lo) * 0.9 + 0.12, y - 0.2 + rise * lo * 0.8)
def lantern(x, y, z, r=0.27, c=RED, cord=0.5, power=26):
    S.lathe(x, z, [(0.1, y - r * 1.25), (r * 0.72, y - r * 1.05), (r, y - r * 0.4), (r, y + r * 0.4), (r * 0.72, y + r * 1.05), (0.1, y + r * 1.25)], 14, 'light', c, glow=1.6); [S.lathe(x, z, [(r * 0.5, y + e * r * 1.1 - 0.03), (r * 0.52, y + e * r * 1.1 + 0.05)], 12, 'wood', 0x2a2420) for e in (1, -1)]; S.tube([(x, y + r, z), (x, y + r + cord, z)], 0.015, 4, 'wood', 0x2a2420, caps=False); S.tube([(x, y - r * 1.2, z), (x, y - r * 2.1, z)], 0.03, 5, 'fabric', GLD)
    if power: S.lamp('point', (x, y - r * 1.6, z), power, 0xffb070, 0.12)
def cherry(x, z, h=5.2, seed=0, y=0.0):
    r = np.random.default_rng(seed); top = (x + r.uniform(-0.5, 0.5), y + h * 0.5, z + r.uniform(-0.5, 0.5)); S.tube([(x, y - 0.2, z), (x + 0.12, y + h * 0.22, z - 0.08), top], 0.3, 8, 'wood', 0x6a4a3a, r_end=0.18)
    for i in range(5):
        a = i * 1.26 + r.uniform(-0.2, 0.2); k = h * r.uniform(0.24, 0.34); e = (top[0] + k * math.cos(a), top[1] + h * r.uniform(0.14, 0.3), top[2] + k * math.sin(a)); S.tube([top, ((top[0] + e[0]) / 2, (top[1] + e[1]) / 2 + 0.1, (top[2] + e[2]) / 2), e], 0.13, 6, 'wood', 0x6a4a3a, r_end=0.04); S.ball(*e, h * r.uniform(0.17, 0.22), 11, 7, 'leaf', [PNK, 0xf9c8d6, 0xeb9cb5][i % 3], 0.78, jitter=0.08, dens=0.55)
    S.ball(top[0], top[1] + h * 0.3, top[2], h * 0.25, 12, 8, 'leaf', 0xf9c8d6, 0.8, jitter=0.07, dens=0.55); S.block(x, z, 0.5, 0.5, h * 0.5, y)
    for i in range(16): a, k = r.uniform(0, 6.28), r.uniform(0.4, h * 0.55); S.box(x + k * math.cos(a), z + k * math.sin(a), 0.13, 0.1, 0.012, y + 0.005, 'paint', 0xf6bccd, 0, r.uniform(0, 90), bottom=False, dens=0.3)
def bamboo(x, z, n=7, seed=0, r_=0.9, y=0):
    r = np.random.default_rng(seed)
    for i in range(n):
        a, k = r.uniform(0, 6.28), r.uniform(0, r_); X, Z = x + k * math.cos(a), z + k * math.sin(a); h = r.uniform(4.2, 6.4); S.tube([(X, y, Z), (X + r.uniform(-0.1, 0.1), y + h * 0.5, Z), (X + r.uniform(-0.4, 0.4), y + h, Z + r.uniform(-0.4, 0.4))], 0.065, 6, 'paint', BMB, dens=0.35, r_end=0.03); [S.ball(X + r.uniform(-0.3, 0.3), y + h * (0.62 + 0.13 * j), Z + r.uniform(-0.3, 0.3), 0.46, 7, 5, 'leaf', [0x86b85a, 0x6fa34c][j % 2], 0.5, jitter=0.12, dens=0.3) for j in range(3)]
def slantern(x, z, y=0, k=1.0):   # stone lantern
    S.lathe(x, z, [(0.42 * k, y), (0.4 * k, y + 0.14 * k), (0.18 * k, y + 0.24 * k), (0.16 * k, y + 0.85 * k), (0.36 * k, y + 0.98 * k), (0.36 * k, y + 1.06 * k)], 6, 'stone', STN); S.box(x, z, 0.34 * k, 0.34 * k, 0.34 * k, y + 1.06 * k, 'light', 0xffcf86, 0, bottom=False, glow=1.6); [S.box(x + a * 0.2 * k, z + b * 0.2 * k, 0.1 * k, 0.1 * k, 0.36 * k, y + 1.05 * k, 'stone', STN, 0) for a in (1, -1) for b in (1, -1)]; S.lathe(x, z, [(0.56 * k, y + 1.4 * k), (0.52 * k, y + 1.48 * k), (0.16 * k, y + 1.72 * k), (0.1 * k, y + 1.86 * k), (0, y + 1.9 * k)], 6, 'stone', shade(STN, -0.08)); S.block(x, z, 0.6 * k, 0.6 * k, 1.8 * k, y); S.lamp('point', (x, y + 1.2 * k, z), 30, 0xffb870, 0.3)
def house(w, d, H=3.0, ax='x', stairs_=True, base=0.45):
    """raised wooden house: porch, paper doors, thick beams. Front is -z"""
    S.box(0, 0, w + 2.0, d + 2.0, base, 0, 'wood', shade(WOD, 0.12), 0.03, solid=True, bottom=False); S.box(0, 0, w - 0.2, d - 0.2, 0.03, base, 'fabric', 0xcdbf86, 0, bottom=False)
    k = dict(mat='plaster', col=PLS, bev=0.0, frame=WDK, fmat='wood', fw=0.17); hw, hd = w / 2, d / 2
    wall(S, (-hw, -hd), (hw, -hd), H, 0.24, base, holes=[(w * 0.36, w * 0.64, 0, 2.4), (0.8, w * 0.36 - 0.8, 0.9, 2.2), (w * 0.64 + 0.8, w - 0.8, 0.9, 2.2)], **k); wall(S, (-hw, hd), (hw, hd), H, 0.24, base, holes=[(w * 0.62, w * 0.62 + 1.7, 0, 2.4)], **k)
    wall(S, (-hw, -hd + 0.12), (-hw, hd - 0.12), H, 0.24, base, holes=[(d * 0.4, d * 0.4 + 1.8, 0, 2.4)], **k); wall(S, (hw, -hd + 0.12), (hw, hd - 0.12), H, 0.24, base, holes=[(d * 0.3, d * 0.3 + 2.2, 0.9, 2.2)], **k)
    for a in (-1, 1):
        for b in (-1, 1): S.box(a * hw, b * hd, 0.34, 0.34, H, base, 'wood', WDK, 0.03, bottom=False); S.box(a * (hw + 0.78), b * (hd + 0.78), 0.24, 0.24, H, base, 'wood', RED, 0.03, solid=True, bottom=False)
    S.box(0, 0, w + 0.4, d + 0.4, 0.24, base + H - 0.1, 'wood', WDK, 0.04, solid=True); S.box(0, -hd - 0.78, w + 1.8, 0.2, 0.26, base + H - 0.26, 'wood', RED, 0.03); S.box(0, hd + 0.78, w + 1.8, 0.2, 0.26, base + H - 0.26, 'wood', RED, 0.03); S.box(-hw - 0.78, 0, 0.2, d + 1.8, 0.26, base + H - 0.26, 'wood', RED, 0.03); S.box(hw + 0.78, 0, 0.2, d + 1.8, 0.26, base + H - 0.26, 'wood', RED, 0.03)
    for x_ in (-w * 0.24, w * 0.24): lantern(x_, base + H - 0.75, -hd - 0.78, 0.25, RED, 0.24, 24)
    lantern(0, base + H - 0.7, 0, 0.32, 0xffe2ae, 0.4, 300); S.box(0, -hd - 1.45, 2.6, 0.9, base * 0.5, 0, 'stone', STN, 0.04, solid=True, bottom=False)
def step_(x, z, i): S.prism([(x + 0.66 * (1 + 0.06 * math.sin(2 * a + i)) * math.cos(a), z + 0.46 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 9)[:-1]], 0, 0.08, 'stone', shade(STN, 0.06 * (i % 3) - 0.04), 0.025, bottom=False)
# ------------------------------------------------ ground, paths, pond
S.dens = 0.8; ground(S, W, D, 'grass', GRS, 14, 0.0)
with twin(S):
    r = np.random.default_rng(5)
    for i in range(34):
        t = i / 33; z = 8.6 + t * 20.2; x = 1.5 * math.sin(z * 0.24); S.prism([(x + 1.9 * (1 + 0.05 * math.sin(3 * a + i)) * math.cos(a), z + 0.6 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 11)[:-1]], 0, 0.02 + 0.004 * (i % 3), 'sand', shade(PTH, r.uniform(-0.05, 0.04)), 0.0, bottom=False) if i % 2 == 0 else step_(x + 0.7 * math.sin(i * 2.3), z, i)
S.ring(0, 0, 0.03, 0.001, 7.4, 36, 'water', 0x4f9fb4, dens=0.7)
for i in range(30):
    a = 2 * math.pi * i / 30 + q.uniform(-0.05, 0.05)
    if abs(math.cos(a)) > 0.965: continue
    k = 7.5 + q.uniform(-0.15, 0.25); rock(S, k * math.cos(a), k * math.sin(a), q.uniform(0.42, 0.7), q.uniform(0.4, 0.75), i, shade(STN, q.uniform(-0.1, 0.08)), solid=i % 3 == 0)
for x, z, r_ in ((3.6, 3.9, 0.5), (4.4, 3.2, 0.4), (-4.0, -3.4, 0.5), (-2.9, -4.6, 0.38), (2.4, -4.9, 0.45), (-3.0, 4.6, 0.4)): S.cyl(x, z, r_, 0.02, 0.045, 14, mat='leaf', col=0x5f9f52, bev=0, bottom=False); S.ball(x + 0.1, 0.12, z, 0.12, 8, 5, 'paint', PNK) if r_ > 0.42 else None
# red bridge over the pond, along x
S.dens = 1.0; BH = 1.55; n = 18; xs = np.linspace(-8.6, 8.6, n + 1); hh = lambda x: BH * (1 - (x / 8.8) ** 2) + 0.04
for i in range(n): a, b = xs[i], xs[i + 1]; S.box((a + b) / 2, 0, (b - a) - 0.02, 2.9, 0.16, (hh(a) + hh(b)) / 2 - 0.16, 'wood', shade(WOD, 0.1 * (i % 2)), 0.02)
for k in range(6): a, b = -8.6 + k * 2.8667, -8.6 + (k + 1) * 2.8667
with twin(S): S.ramps.append([7.0, 0, 3.4, 2.9, 0.95, 0, '-x']); S.ramps.append([3.65, 0, 3.3, 2.9, 0.58, 0.95, '-x']); S.block(4.0, 0, 2.6, 2.9, 0.5, 0.45) if False else None; S.block(1.0, 0, 2.0, 2.9, 0.3, 1.24)
for s in (1, -1):
    S.tube([(x, hh(x) - 0.12, s * 1.5) for x in xs], 0.17, 6, 'wood', RED); S.tube([(x, hh(x) + 0.95, s * 1.5) for x in xs], 0.09, 8, 'wood', RED); S.tube([(x, hh(x) + 0.5, s * 1.5) for x in xs], 0.05, 6, 'wood', RED)
    for i, x in enumerate(np.linspace(-8.2, 8.2, 9)): S.box(x, s * 1.5, 0.2, 0.2, 1.15, hh(x) - 0.1, 'wood', RED, 0.02); S.ball(x, hh(x) + 1.16, s * 1.5, 0.15, 10, 7, 'metal', GLD) if i % 2 == 0 else None
    for a, b in ((-5.4, 3.6), (0, 7.2), (5.4, 3.6)): S.block(a, s * 1.5, b, 0.16, 0.95, hh(a) - 0.1)
for x in (-4.0, 4.0):
    for s in (1, -1): S.box(x, s * 1.1, 0.24, 0.24, hh(x), 0, 'wood', WDK, 0.0, bottom=False)
rock(S, 0, 4.6, 0.9, 0.8, 71, STN) ; rock(S, 0, -4.6, 0.9, 0.8, 72, STN)
# ------------------------------------------------ half of the village
with twin(S):
    # tea house on the east side
    with place(S, 19.6, 15.4, 90):
        house(9.6, 7.4); roof(-4.8, 4.8, -3.7, 3.7, 3.55, 2.5, 1.5)
        S.box(-2.6, 1.6, 2.4, 1.3, 0.42, 0.45, 'wood', WOD, 0.04, solid=True, bottom=False); [S.box(-2.6 + a, 1.6 + b, 0.7, 0.6, 0.12, 0.47, 'fabric', c, 0.04, bottom=False) for a, b, c in ((0, 1.1, RED), (0, -1.1, 0x2f4f7f), (-1.7, 0, GLD))]; S.lathe(-2.6, 1.6, [(0.12, 0.87), (0.16, 0.95), (0.1, 1.08), (0, 1.1)], 10, 'paint', 0x3f7f74)
        S.box(3.4, 2.6, 1.6, 0.9, 1.3, 0.45, 'wood', WDK, 0.03, solid=True, bottom=False); S.box(0.9, 0.2, 0.12, 3.0, 2.1, 0.45, 'wood', WDK, 0.02, solid=True, bottom=False); S.decal('shoji', (0.97, 1.5, 0.2), 2.7, 1.95, n=(1, 0, 0), up=(0, 1, 0)); S.decal('shoji', (0.83, 1.5, 0.2), 2.7, 1.95, n=(-1, 0, 0), up=(0, 1, 0)); crate(S, 3.6, -2.4, 1.1, 0.45, 8, mark='mark')
    crate(S, 13.4, 18.6, 1.3, 0, 10, mark='mark'); barrel(S, 13.3, 12.0, WOD, band=WDK); barrel(S, 13.9, 11.2, shade(WOD, 0.1), band=WDK); crate(S, 24.6, 9.6, 1.4, 0, -8, mark='mark'); crate(S, 24.4, 8.2, 1.1, 0, 14, mark='mark')
    # drum tower on the west side: stone foot, open hall, stairs
    TX, TZ = -19.4, 15.6; S.prism([(TX + a * 5.6, TZ + b * 5.6) for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))], 0, 2.4, 'brick', shade(STN, 0.04), 0.0, scale1=0.88, c=(TX, TZ), bottom=False); S.block(TX, TZ, 10.6, 10.6, 2.4); S.box(TX, TZ, 10.2, 10.2, 0.22, 2.3, 'stone', STN, 0.05); S.box(TX, TZ, 9.6, 9.6, 0.04, 2.5, 'wood', shade(WOD, 0.14), 0, bottom=False); S.block(TX, TZ, 10.2, 10.2, 0.14, 2.4)
    stairs(S, TX + 7.6, TZ + 1.0, 4.6, 2.6, 2.54, '-x', 0, 'stone', shade(STN, 0.06), side=shade(STN, -0.1), side_w=0.4, n=10); stairs(S, TX - 1.6, TZ - 7.4, 2.4, 4.4, 2.54, '+z', 0, 'stone', shade(STN, 0.06), side=shade(STN, -0.1), side_w=0.4, n=10)
    for a in (-1, 1):
        for b in (-1, 1): S.box(TX + a * 3.7, TZ + b * 3.7, 0.42, 0.42, 3.2, 2.54, 'wood', RED, 0.04, solid=True, bottom=False); S.box(TX + a * 3.7, TZ + b * 3.7, 0.6, 0.6, 0.16, 2.54, 'stone', STN, 0.03, bottom=False)
    for b in (-1, 1): S.box(TX, TZ + b * 3.7, 8.2, 0.26, 0.32, 5.4, 'wood', WDK, 0.03); S.box(TX + b * 3.7, TZ, 0.26, 8.2, 0.32, 5.4, 'wood', WDK, 0.03)
    roof(TX - 3.7, TX + 3.7, TZ - 3.7, TZ + 3.7, 5.75, 2.6, 1.5, 0x3d5a55)
    rail(S, [(TX + 4.9, TZ - 4.9), (TX + 4.9, TZ - 0.7)], 2.54, 0.9, RED, 0.06, mat='wood'); rail(S, [(TX + 4.9, TZ + 2.7), (TX + 4.9, TZ + 4.9), (TX - 4.9, TZ + 4.9), (TX - 4.9, TZ - 4.9), (TX - 3.1, TZ - 4.9)], 2.54, 0.9, RED, 0.06, mat='wood'); rail(S, [(TX - 0.1, TZ - 4.9), (TX + 4.9, TZ - 4.9)], 2.54, 0.9, RED, 0.06, mat='wood')
    S.tube([(TX - 1.1, 3.9, TZ), (TX - 0.75, 3.9, TZ), (TX + 0.75, 3.9, TZ), (TX + 1.1, 3.9, TZ)], 0.95, 20, 'wood', 0x9a3a2a); [S.tube([(TX + e * 1.1, 3.9, TZ), (TX + e * 1.13, 3.9, TZ)], 0.9, 20, 'fabric', 0xf2e6cc) for e in (1, -1)]; [S.box(TX + e * 0.6, TZ, 0.2, 2.2, 0.55, 2.54, 'wood', WDK, 0.03, bottom=False) for e in (1, -1)]; S.block(TX, TZ, 2.2, 1.9, 2.3, 2.54); lantern(TX + 2.4, 4.7, TZ - 2.4, 0.28, RED, 0.5, 40); lantern(TX - 2.4, 4.7, TZ + 2.4, 0.28, RED, 0.5, 40); crate(S, TX - 3.4, TZ + 2.0, 1.1, 2.54, 12, mark='mark')
    # gate at the start of the path
    for x in (-3.0, 3.0): S.lathe(x, 21.6, [(0.44, 0), (0.44, 0.3), (0.3, 0.34), (0.26, 4.4)], 14, 'wood', RED); S.block(x, 21.6, 0.6, 0.6, 4.4)
    S.box(0, 21.6, 7.2, 0.34, 0.36, 3.5, 'wood', RED, 0.04, solid=True); S.tube([(-4.5, 4.75, 21.6), (-2.2, 4.52, 21.6), (2.2, 4.52, 21.6), (4.5, 4.75, 21.6)], 0.32, 4, 'wood', RED); S.tube([(-4.7, 5.04, 21.6), (-2.2, 4.8, 21.6), (2.2, 4.8, 21.6), (4.7, 5.04, 21.6)], 0.24, 4, 'wood', 0x2f2a2c); S.box(0, 21.6, 0.9, 0.22, 0.66, 3.86, 'wood', 0x2f2a2c, 0.03); [lantern(x, 2.95, 21.6, 0.24, 0xffe2ae, 0.2, 22) for x in (-1.7, 1.7)]
    # market stalls: cover in the lanes
    for x, z, rr, c in ((7.4, 14.6, 4, RED), (-7.6, 12.0, -86, 0x2f4f7f)):
        with place(S, x, z, rr):
            S.box(0, 0, 3.4, 1.3, 1.0, 0, 'wood', WOD, 0.04, solid=True, bottom=False); S.box(0, 0, 3.6, 1.5, 0.08, 1.0, 'wood', shade(WOD, 0.2), 0.02); [S.box(a * 1.65, b * 0.62, 0.13, 0.13, 2.7, 0, 'wood', WDK, 0.0, bottom=False) for a in (1, -1) for b in (1, -1)]
            for i in range(6): a0 = -2.0 + i * 0.6667; cc = (c, 0xf6ecd6)[i % 2]; S.face('fabric', [(a0, 2.45, 1.25), (a0 + 0.6667, 2.45, 1.25), (a0 + 0.6667, 2.95, 0), (a0, 2.95, 0)], cc, double=True); S.face('fabric', [(a0 + 0.6667, 2.45, -1.25), (a0, 2.45, -1.25), (a0, 2.95, 0), (a0 + 0.6667, 2.95, 0)], cc, double=True)
            S.block(0, 0, 4.0, 2.3, 0.2, 2.6); [S.ball(-1.2 + i * 0.3, 1.18, 0.2 * (-1) ** i, 0.13, 8, 6, 'paint', [0xe8792a, 0xd8432f, 0xf0c03a][i % 3]) for i in range(9)]; lantern(1.65, 2.15, 1.0, 0.2, RED, 0.2, 16)
    for x, z, i in ((4.4, 18.4, 0), (-4.6, 16.8, 1), (11.6, 5.6, 2)):   # banners
        S.box(x, z, 0.4, 0.4, 0.3, 0, 'stone', STN, 0.04, bottom=False); S.tube([(x, 0, z), (x, 4.2, z)], 0.05, 7, 'wood', WDK); S.tube([(x, 4.0, z), (x + 0.95, 4.0, z)], 0.035, 6, 'wood', WDK); S.decal(f'b{i}', (x + 0.52, 3.05, z + 0.02), 0.88, n=(0, 0, 1), up=(0, 1, 0), off=0.004, dens=0.9); S.decal(f'b{i}', (x + 0.52, 3.05, z - 0.02), 0.88, n=(0, 0, -1), up=(0, 1, 0), off=0.004, dens=0.9)
    # low walls with tiled caps
    for a, b in (((9.6, 21.4), (13.6, 21.4)), ((-12.6, 5.0), (-9.4, 7.2)), ((14.8, 6.0), (20.4, 6.0)), ((-8.8, 21.0), (-12.8, 23.4))):
        L = math.dist(a, b); rr = rotd((b[0] - a[0]) / L, (b[1] - a[1]) / L); c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); S.box(*c, L, 0.4, 1.25, 0, 'plaster', PLS, 0.02, rr, bottom=False); S.box(*c, L, 0.46, 0.3, 0, 'stone', STN, 0.03, rr, bottom=False); S.box(*c, L + 0.2, 0.8, 0.12, 1.25, 'shingle', ROF, 0.03, rr); S.box(*c, L + 0.2, 0.3, 0.12, 1.36, 'shingle', shade(ROF, 0.05), 0.03, rr); S.block(*c, L, 0.5, 1.45, 0, rr)
    for x, z, r_, h, sd in ((5.6, 10.8, 0.9, 1.3, 1), (-3.4, 10.2, 0.8, 1.1, 2), (-14.6, 3.2, 1.1, 1.5, 3), (24.6, 4.0, 1.3, 1.6, 4), (-24.6, 5.0, 1.4, 1.8, 5), (8.8, 24.8, 1.0, 1.2, 6)): rock(S, x, z, r_, h, sd + 60, shade(STN, -0.06))
    crate(S, -4.8, 23.0, 1.3, 0, -12, mark='mark'); crate(S, 5.0, 23.4, 1.3, 0, 10, mark='mark'); crate(S, 2.7, 13.4, 1.2, 0, 24, mark='mark'); barrel(S, -9.8, 14.6, WOD, band=WDK)
    for x, z in ((2.6, 9.4), (-2.6, 18.4), (9.8, 2.8), (-12.0, 9.2)): slantern(x, z)
    cherry(11.0, 9.4, 5.4, 1); cherry(-10.4, 18.6, 5.6, 2); cherry(-15.6, 25.0, 5.0, 3); cherry(25.4, 25.2, 5.6, 4); cherry(6.4, 26.4, 5.0, 5); bamboo(-25.4, 25.0, 9, 1, 1.4); bamboo(-26.0, 9.6, 7, 2, 1.0); bamboo(26.0, 1.4, 6, 3, 0.9); bush(S, 13.0, 24.6, 0.9, 2); bush(S, 15.2, 9.0, 0.7, 4); bush(S, -7.0, 25.8, 0.8, 5)
    # string of lanterns over the path
    P = [(-4.6 + 9.2 * t, 4.2 - 1.1 * math.sin(math.pi * t), 16.9 + 1.4 * t) for t in np.linspace(0, 1, 9)]; S.tube(P, 0.02, 4, 'wood', 0x2a2420, dens=0.3); [lantern(p[0], p[1] - 0.42, p[2], 0.2, (RED, 0xffe2ae)[i % 2], 0.14, 14) for i, p in enumerate(P) if i % 2 == 1]
    # outer wall
    for c, wd, dp in (((0, 29.4), 57.6, 0.6), ((28.4, 0), 0.6, 59)): S.box(*c, wd, dp, 2.3, 0, 'plaster', PLS, 0, bottom=False, dens=0.5); S.box(*c, wd + 0.06, dp + 0.08, 0.6, 0, 'stone', STN, 0.03, bottom=False, dens=0.5); S.box(*c, wd + 0.6, dp + 0.7, 0.16, 2.3, 'shingle', ROF, 0.04, dens=0.5); S.box(*c, wd + 0.2, dp + 0.1, 0.18, 2.45, 'shingle', shade(ROF, 0.05), 0.04, dens=0.5)
    for i in range(15): S.box(-26 + i * 3.7, 29.05, 0.2, 0.12, 2.3, 0, 'wood', WDK, 0, bottom=False, dens=0.4); S.box(28.05, -26 + i * 3.7, 0.12, 0.2, 2.3, 0, 'wood', WDK, 0, bottom=False, dens=0.4)
    S.decal('ad', (-3.6, 1.45, 29.1), 1.6, n=(0, 0, -1), up=(0, 1, 0), col=0x14110e)
fence(S, W, D, 14)
# ------------------------------------------------ hills with pines and blossoms, big mountain
S.dens = 0.12; S.ring(0, 0, -0.06, 28, 150, 36, 'grass', shade(GRS, -0.05), dens=0.06); r = np.random.default_rng(3)
for i in range(58):
    a = 2 * math.pi * i / 58 + r.uniform(-0.05, 0.05); k = r.uniform(42, 66)
    if i % 4 == 1: S.ball(k * math.cos(a), 3.6, k * math.sin(a), 3.0, 9, 6, 'leaf', PNK, 0.85, jitter=0.1, dens=0.12); S.tube([(k * math.cos(a), -0.4, k * math.sin(a)), (k * math.cos(a), 2.6, k * math.sin(a))], 0.4, 6, 'wood', 0x6a4a3a, dens=0.1)
    else: pine(S, k * math.cos(a), k * math.sin(a), r.uniform(7, 13), i, -0.4, 0.14, (0x3f7f52, 0x4c8f5d, 0x387349))
S.layer = 'far'
for i in range(20): a = 2 * math.pi * i / 20; d_ = r.uniform(110, 170); hill(S, d_ * math.cos(a), d_ * math.sin(a), r.uniform(30, 48), r.uniform(18, 40), mixc(0x86b48e, 0xa9c4d6, (d_ - 110) / 60), i)
for x, z, s in ((60, -250, 1), (-70, 250, 0.9)): S.lathe(x, z, [(130 * s, -4), (74 * s, 30 * s), (36 * s, 62 * s)], 22, 'light', 0x8fa9cf); S.lathe(x, z, [(36.2 * s, 61.6 * s), (20 * s, 82 * s), (12 * s, 88 * s), (0, 87 * s)], 22, 'light', 0xf4f7fb)
S.layer = 'main'
S.lamp('sun', (0, 30, 0), 3.0, 0xffeccc, dir=(-0.65, -1, -0.5), angle=1.1)
if __name__ == '__main__': run(S, (0x7fb0ea, 0xfbeef0, 1.15), SPP)
