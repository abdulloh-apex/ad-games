"""SHADE HOLLOW: an old graveyard under a big moon. A mausoleum on a stone terrace in the middle, a roofless chapel with a choir loft, a hill with crooked graves, warm lanterns against the blue night."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build import *
LM, SPP = args(); S = Stage('graveyard', LM); S.dens = 0.95
GRS, PTH, STN, STD, IRON, MOSS, WD_, DRT = 0x4a7a50, 0x7c808c, 0x9aa0b0, 0x757b8a, 0x23262e, 0x4f7f55, 0x6e4d38, 0x5b4a3c
W, D = 54, 56; rq = np.random.default_rng(31)
S.image('ad', art.ad(384)); S.image('sign', art.sign(520, 120, 'SHADE HOLLOW', (255, 196, 96, 255), 0x1c2029))
def rip(t, sub):
    p = art.Pic(200, 200); c = (40, 44, 54, 235); p.text(100, 74, t, 62, c, 'black', fit=180); p.rect(34, 112, 132, 7, c); p.text(100, 146, sub, 30, c, 'bold', fit=170); return p.out()
for i, (a, b) in enumerate((('RIP', 'no respawn'), ('GG', 'well played'), ('AFK', 'since 1902'), ('LAG', 'took me'))): S.image(f'r{i}', rip(a, b))
def cobble(x0, x1, z0, z1, seed=0):   # path of loose flat stones
    q = np.random.default_rng(seed); z = z0
    while z < z1 - 0.3:
        x = x0 + q.uniform(-0.3, 0.1); d = q.uniform(0.7, 1.0)
        while x < x1 - 0.3: w = q.uniform(0.7, 1.25); S.box(x + w / 2, z + d / 2, w - 0.1, d - 0.1, 0.05, 0, 'stone', shade(PTH, q.uniform(-0.13, 0.1)), 0.03, q.uniform(-5, 5), bottom=False, dens=0.7); x += w
        z += d
def stone(x, z, rot=0, kind=0, y=0.0, lean=0.0, k=1.0):
    c = shade(STN, rq.uniform(-0.16, 0.06)); w, t = 0.95 * k, 0.24
    with place(S, x, z, rot, y):
        S.box(0, 0, w + 0.3, 0.62, 0.2, 0, 'stone', shade(c, -0.1), 0.04, bottom=False)
        if kind == 0: h = 1.0 * k; S.extrude([(-w / 2, 0.15), (w / 2, 0.15)] + [(w / 2 * math.cos(a), h + w / 2 * math.sin(a)) for a in np.linspace(0, math.pi, 11)], 'z', -t / 2, t / 2, 'stone', c); S.decal(f'r{int(rq.integers(4))}', (0, h * 0.86, t / 2), w * 0.8, n=(0, 0, 1), up=(0, 1, 0)); S.block(0, 0, w, 0.4, h + w * 0.42)
        elif kind == 1: S.box(0, 0, 0.26, 0.24, 1.75 * k, 0.12, 'stone', c, 0.05, bottom=False); S.box(0, 0, 0.98 * k, 0.24, 0.26, 1.05 * k, 'stone', c, 0.05); S.block(0, 0, 0.5, 0.4, 1.8 * k); S.block(0, 0, 0.95 * k, 0.3, 0.4, 1.0 * k)
        elif kind == 2: S.box(0, 0, 0.8, 0.8, 0.5, 0.15, 'stone', shade(c, 0.05), 0.05, bottom=False); S.box(0, 0, 0.52, 0.52, 1.7 * k, 0.6, 'stone', c, 0.05, bottom=False, taper=0.09); S.prism([(-0.17, 0.17), (0.17, 0.17), (0.17, -0.17), (-0.17, -0.17)], 0.6 + 1.7 * k, 0.9 + 1.7 * k, 'stone', c, 0.0, scale1=0.05, c=(0, 0)); S.block(0, 0, 0.8, 0.8, 2.1 * k)
        else: S.extrude([(-w / 2, 0.15), (w / 2, 0.15), (w / 2, 0.62 * k), (w * 0.2, 0.95 * k), (-w * 0.08, 0.72 * k), (-w / 2, 1.12 * k)], 'z', -t / 2, t / 2, 'stone', c); S.block(0, 0, w, 0.4, 0.9 * k); S.box(0.5, 0.55, 0.55, 0.4, 0.14, 0, 'stone', c, 0.03, 24, bottom=False)
        if kind != 2: S.box(0, 1.15, 0.95, 1.7, 0.09, 0, 'dirt', DRT, 0.03, bottom=False)
def lantern(x, z, h=2.5, y=0, power=760):
    S.lathe(x, z, [(0.2, y), (0.2, y + 0.12), (0.07, y + 0.22), (0.055, y + h)], 10, 'metal', IRON); S.box(x, z, 0.42, 0.42, 0.06, y + h, 'metal', IRON, 0.02); S.box(x, z, 0.26, 0.26, 0.4, y + h + 0.06, 'light', 0xffb04a, 0.02, bottom=False, glow=3.2)
    for a, b in ((1, 1), (1, -1), (-1, 1), (-1, -1)): S.box(x + a * 0.16, z + b * 0.16, 0.05, 0.05, 0.42, y + h + 0.05, 'metal', IRON, 0)
    S.prism([(x - 0.26, z + 0.26), (x + 0.26, z + 0.26), (x + 0.26, z - 0.26), (x - 0.26, z - 0.26)], y + h + 0.46, y + h + 0.72, 'metal', IRON, 0.02, scale1=0.15, c=(x, z)); S.block(x, z, 0.24, 0.24, h + 0.6, y); S.lamp('point', (x, y + h + 0.26, z), power, 0xffa64a, 0.16)
def iron(p, q, h=1.75, y=0.0, solid=True):   # fence with spikes
    L = math.dist(p, q); u = ((q[0] - p[0]) / L, (q[1] - p[1]) / L); r = rotd(*u); c = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); n = round(L / 0.3)
    for yy in (0.22, h - 0.32): S.box(*c, L, 0.05, 0.05, y + yy, 'metal', IRON, 0, r, dens=0.3)
    for i in range(n + 1): x, z = p[0] + u[0] * L * i / n, p[1] + u[1] * L * i / n; S.prism([(x + 0.022, z + 0.022), (x + 0.022, z - 0.022), (x - 0.022, z - 0.022), (x - 0.022, z + 0.022)], y, y + h - 0.1, 'metal', IRON, 0, bottom=False, top=False, dens=0.25); S.prism([(x + 0.05, z), (x, z - 0.05), (x - 0.05, z), (x, z + 0.05)], y + h - 0.12, y + h + 0.1, 'metal', IRON, 0, scale1=0.05, c=(x, z), bottom=False, top=False, dens=0.25)
    if solid: S.block(*c, L, 0.14, h, y, r)
def pillar(x, z, h=2.3, s=0.75, y=0, urn=True):
    S.box(x, z, s + 0.2, s + 0.2, 0.3, y, 'stone', STD, 0.05, bottom=False); S.box(x, z, s, s, h - 0.3, y + 0.3, 'stone', STN, 0.05, bottom=False); S.box(x, z, s + 0.22, s + 0.22, 0.2, y + h, 'stone', STD, 0.05); S.block(x, z, s + 0.1, s + 0.1, h + 0.2, y)
    if urn: S.lathe(x, z, [(0.1, y + h + 0.2), (0.1, y + h + 0.3), (0.26, y + h + 0.5), (0.2, y + h + 0.66), (0.12, y + h + 0.74), (0, y + h + 0.8)], 12, 'stone', STN)
def dead(x, z, h=5.2, seed=0, y=0.0):
    q = np.random.default_rng(seed); c = 0x5a4a42; top = (x + q.uniform(-0.4, 0.4), y + h * 0.62, z + q.uniform(-0.4, 0.4)); S.tube([(x, y - 0.2, z), (x + 0.1, y + h * 0.25, z), top], 0.34, 8, 'wood', c, r_end=0.17)
    for i in range(6):
        a = i * 1.1 + q.uniform(-0.3, 0.3); b = q.uniform(0.62, 1.0); s = V(x, y, z) + (V(*top) - V(x, y, z)) * b; r = h * q.uniform(0.2, 0.34); m = s + V(math.cos(a) * r * 0.6, h * 0.1, math.sin(a) * r * 0.6); e = s + V(math.cos(a + 0.4) * r, h * q.uniform(0.18, 0.34), math.sin(a + 0.4) * r); S.tube([tuple(s), tuple(m), tuple(e)], 0.13, 6, 'wood', c, r_end=0.03); f = m + V(math.cos(a - 0.8) * r * 0.5, h * 0.12, math.sin(a - 0.8) * r * 0.5); S.tube([tuple(m), tuple(f)], 0.07, 5, 'wood', c, r_end=0.02)
    for i in range(5): a = i * 1.26; S.tube([(x, y + 0.35, z), (x + 0.45 * math.cos(a), y + 0.08, z + 0.45 * math.sin(a)), (x + 0.8 * math.cos(a), y - 0.1, z + 0.8 * math.sin(a))], 0.13, 6, 'wood', c, r_end=0.05)
    S.block(x, z, 0.6, 0.6, h * 0.62, y)
def pumpkin(x, z, r=0.36, rot=0, y=0):
    for i in range(7): a = 2 * math.pi * i / 7; S.ball(x + r * 0.42 * math.cos(a), y + r * 0.78, z + r * 0.42 * math.sin(a), r * 0.72, 8, 6, 'paint', 0xe8792a, 1.05, dens=0.5)
    S.tube([(x, y + r * 1.4, z), (x + 0.03, y + r * 1.9, z + 0.05)], 0.05, 5, 'wood', 0x5a6a34); a = math.radians(rot); n = (math.sin(a), math.cos(a)); t = (math.cos(a), -math.sin(a)); o = r * 1.13
    for e in (-1, 1): c = (x + n[0] * o + t[0] * 0.13 * e, y + r * 0.95, z + n[1] * o + t[1] * 0.13 * e); S.face('light', [(c[0] - t[0] * 0.07, c[1] - 0.05, c[2] - t[1] * 0.07), (c[0] + t[0] * 0.07, c[1] - 0.05, c[2] + t[1] * 0.07), (c[0], c[1] + 0.09, c[2])], 0xffd257, glow=3)
    c = (x + n[0] * (o + 0.01), y + r * 0.55, z + n[1] * (o + 0.01)); S.face('light', [(c[0] - t[0] * 0.17, c[1] + 0.06, c[2] - t[1] * 0.17), (c[0] - t[0] * 0.08, c[1] - 0.05, c[2] - t[1] * 0.08), (c[0] + t[0] * 0.08, c[1] - 0.05, c[2] + t[1] * 0.08), (c[0] + t[0] * 0.17, c[1] + 0.06, c[2] + t[1] * 0.17)], 0xffd257, glow=3); S.lamp('point', (x + n[0] * 0.8, y + 0.4, z + n[1] * 0.8), 34, 0xffa040, 0.1)
# ------------------------------------------------ ground
S.dens = 0.8; ground(S, W, D, 'grass', GRS, 9, 0.0)
with twin(S): S.dens = 0.7; cobble(-1.6, 1.6, 8.4, 27.6, 1); cobble(6.8, 15.0, 0.4, 2.4, 2); cobble(-15.6, -6.8, 0.2, 2.2, 4) if False else None
# ------------------------------------------------ terrace and mausoleum
S.dens = 1.0; TY = 1.15
S.box(0, 0, 14.4, 12.4, TY, 0, 'stone', STD, 0.08, bottom=False); S.block(0, 0, 14.4, 12.4, TY); S.box(0, 0, 13.6, 11.6, 0.06, TY - 0.02, 'slab', shade(PTH, 0.08), 0.0, bottom=False)
for sx in (1, -1): S.box(sx * 7.0, 0, 0.7, 12.7, 0.2, TY, 'stone', STN, 0.05); S.box(0, sx * 6.0, 14.7, 0.7, 0.2, TY, 'stone', STN, 0.05)
with twin(S):
    stairs(S, 0, 7.55, 3.4, 2.7, TY + 0.2, '-z', 0, 'stone', STN, side=STD, side_w=0.4, n=5); stairs(S, 8.6, 1.4, 2.7, 2.6, TY + 0.2, '-x', 0, 'stone', STN, side=STD, side_w=0.4, n=5)
    for x in (2.6, 7.0): pillar(x, 6.0, 0.95, 0.6, TY + 0.2, True)
    pillar(-2.6, 6.0, 0.95, 0.6, TY + 0.2, True); iron((3.0, 6.0), (6.6, 6.0), 1.0, TY + 0.2); iron((-6.6, 6.0), (-3.0, 6.0), 1.0, TY + 0.2); iron((7.0, 5.6), (7.0, 3.2), 1.0, TY + 0.2); iron((7.0, -0.4), (7.0, -5.6), 1.0, TY + 0.2)
MH = 3.4; mk = dict(mat='stone', col=STN, bev=0.04, frame=STD, fmat='stone', fw=0.18)
wall(S, (-3.8, -2.9), (3.8, -2.9), MH, 0.5, TY, holes=[(2.8, 4.8, 0, 2.6)], **mk); wall(S, (-3.8, 2.9), (3.8, 2.9), MH, 0.5, TY, holes=[(2.8, 4.8, 0, 2.6)], **mk); wall(S, (-3.55, -2.65), (-3.55, 2.65), MH, 0.5, TY, holes=[(1.7, 3.6, 1.0, 2.3)], **mk); wall(S, (3.55, -2.65), (3.55, 2.65), MH, 0.5, TY, holes=[(1.7, 3.6, 1.0, 2.3)], **mk)
S.box(0, 0, 8.6, 7.4, 0.42, TY + MH, 'stone', STD, 0.1, solid=True); S.box(0, 0, 7.6, 6.4, 0.3, TY + MH + 0.42, 'stone', STN, 0.08, solid=True)
RY = TY + MH + 0.72
for s in (1, -1): S.box(0, s * 2.95, 7.4, 0.32, 0.62, RY, 'stone', STN, 0.06, solid=True) if False else [S.box(e * 2.7, s * 2.95, 2.0, 0.32, 0.8, RY, 'stone', STN, 0.06, solid=True) for e in (1, -1)]; S.box(s * 3.55, 0, 0.32, 2.6, 0.8, RY, 'stone', STN, 0.06, solid=True)
S.box(0, 0, 1.7, 1.7, 0.7, RY, 'stone', STD, 0.06, solid=True); S.lathe(0, 0, [(0.6, RY + 0.7), (0.62, RY + 0.85), (0.3, RY + 1.0), (0.2, RY + 1.5), (0.42, RY + 1.9), (0.48, RY + 2.2), (0.3, RY + 2.45), (0, RY + 2.5)], 16, 'stone', STN); S.block(0, 0, 0.9, 0.9, 1.9, RY + 0.7)
for s in (1, -1):
    for x in (-2.4, 2.4): S.lathe(x, s * 3.38, [(0.3, TY), (0.3, TY + 0.2), (0.21, TY + 0.3), (0.19, TY + MH - 0.35), (0.3, TY + MH - 0.15), (0.32, TY + MH)], 14, 'stone', shade(STN, 0.08)); S.block(x, s * 3.38, 0.42, 0.42, MH, TY)
    S.box(s * 2.5, 0, 0.8, 1.9, 0.75, TY, 'stone', STD, 0.06, solid=True, bottom=False); S.box(s * 2.5, 0, 1.0, 2.1, 0.16, TY + 0.75, 'stone', STN, 0.05); lantern(s * 2.5, 0, 0.12, TY + 0.91, 300)
    S.decal('sign', (0, TY + 3.0, s * 3.15), 2.6, n=(0, 0, s), up=(0, 1, 0), glow=0.5)
# ------------------------------------------------ half of the yard
def chapel():
    H = 4.4; k = dict(mat='brick', col=0x8d92a2, bev=0.0, frame=STN, fmat='stone', fw=0.24); S.dens = 0.95
    S.box(0, 0, 10.2, 14.2, 0.2, 0, 'slab', shade(PTH, 0.04), 0.0, bottom=False, solid=True)
    wall(S, (-5, -7), (5, -7), H, 0.45, holes=[(3.9, 6.1, 0, 2.9)], **k); wall(S, (-5, 7), (5, 7), H, 0.45, holes=[(1.4, 3.2, 1.2, 3.2), (6.6, 8.6, 0, 2.7)], **k)
    wall(S, (-4.8, -6.8), (-4.8, 6.8), H, 0.45, holes=[(1.4, 3.2, 1.2, 3.3), (5.6, 8.2, 0, 2.9), (10.4, 12.2, 1.2, 3.3)], **k); wall(S, (4.8, -6.8), (4.8, -1.2), H - 1.2, 0.45, holes=[(1.6, 3.4, 1.2, 2.8)], **k); wall(S, (4.8, 1.0), (4.8, 6.8), H, 0.45, holes=[(2.2, 4.0, 1.2, 3.3)], **k)
    # broken tops and gable
    for x, w, h in ((-4.0, 2.2, 1.5), (-2.2, 1.8, 2.6), (0, 2.8, 3.6), (2.0, 1.4, 2.2), (3.4, 1.4, 1.0)): S.box(x, -7, w, 0.45, h, H, 'brick', 0x8d92a2, 0.0); S.block(x, -7, w, 0.45, h, H)
    S.cyl(0, -7.0, 0.9, 0.0001, 0, 6) if False else None
    for z, l, h in ((-5.6, 2.6, 0.8), (-3.4, 1.4, 0.4), (2.2, 1.6, 0.5), (5.8, 2.2, 0.9)): S.box(-4.8, z, 0.45, l, h, H, 'brick', 0x8d92a2, 0.0); S.block(-4.8, z, 0.45, l, h, H)
    for x, z in ((-5, -7), (5, -7), (-5, 7), (5, 7)): S.box(x, z, 0.9, 0.9, H + 0.5, 0, 'stone', STN, 0.06, solid=True, bottom=False); S.prism([(x - 0.4, z + 0.4), (x + 0.4, z + 0.4), (x + 0.4, z - 0.4), (x - 0.4, z - 0.4)], H + 0.5, H + 1.5, 'stone', STD, 0.0, scale1=0.05, c=(x, z))
    for z in (-3.6, 0.8): S.tube([(-4.7, H - 0.1, z), (-1.4, H + 1.9, z)], 0.15, 4, 'wood', WD_); S.tube([(4.7, H - 0.1, z), (1.2, H + 2.0, z)], 0.15, 4, 'wood', WD_) if z > 0 else None
    # choir loft and stairs
    S.box(0, 4.75, 9.1, 4.0, 0.24, 2.5, 'wood', 0x86624a, 0.03, solid=True); [S.box(x, 2.95, 0.3, 0.3, 2.5, 0.2, 'wood', WD_, 0.03, solid=True, bottom=False) for x in (-3.0, 2.0)]; S.box(0.9, 2.82, 7.2, 0.14, 0.12, 3.62, 'wood', WD_, 0.02); [S.box(-2.6 + i * 0.75, 2.82, 0.1, 0.1, 0.9, 2.74, 'wood', WD_, 0.0) for i in range(10)]; S.block(0.9, 2.82, 7.2, 0.16, 1.0, 2.74)
    stairs(S, -3.65, -0.45, 1.6, 6.5, 2.54, '+z', 0.2, 'wood', 0x86624a, n=11)
    # benches, altar
    for z in (-3.6, -1.8, 0.0): S.box(1.7, z, 3.4, 0.5, 0.1, 0.62, 'wood', 0x86624a, 0.03); S.box(1.7, z + 0.26, 3.4, 0.1, 0.6, 0.72, 'wood', 0x86624a, 0.03); [S.box(1.7 + e * 1.5, z, 0.14, 0.5, 0.45, 0.2, 'wood', WD_, 0.02, bottom=False) for e in (1, -1)]; S.block(1.7, z + 0.1, 3.4, 0.6, 1.1, 0.2)
    crate(S, 3.6, 5.6, 1.1, 2.74, 12); crate(S, -3.6, 5.8, 1.2, 0.2, -8); lantern(3.6, -5.6, 1.4, 0.2, 420); lantern(-3.9, 3.2, 0.9, 2.74, 260)
with twin(S):
    with place(S, 18.6, 13.6, 0, 0): chapel()
    # hill: two steps of grass held by stone
    for (x, z, w, d, h) in ((-18.4, 13.4, 14.6, 15.0, 1.1), (-20.4, 14.8, 10.4, 10.6, 2.2)):
        S.box(x, z, w, d, h - 0.18, 0, 'brick', shade(STD, -0.04), 0.0, bottom=False); S.box(x, z, w + 0.12, d + 0.12, 0.2, h - 0.2, 'stone', STN, 0.05); S.box(x, z, w - 0.5, d - 0.5, 0.05, h - 0.02, 'grass', GRS, 0.0, bottom=False); S.block(x, z, w, d, h)
    stairs(S, -10.1, 13.0, 2.2, 2.6, 1.1, '-x', 0, 'stone', STN, side=STD, side_w=0.35, n=4); stairs(S, -14.3, 16.4, 1.9, 2.2, 1.1, '-x', 1.1, 'stone', STN, side=STD, side_w=0.3, n=4); stairs(S, -21.0, 4.7, 2.2, 2.6, 1.1, '+z', 0, 'stone', STN, side=STD, side_w=0.35, n=4)
    dead(-21.6, 16.8, 6.4, 3, 2.2); iron((-15.2, 9.6), (-15.2, 14.9), 1.1, 2.2) if False else None
    for x, z, r, k, y in ((-17.2, 11.6, 90, 1, 2.2), (-19.4, 11.4, 96, 0, 2.2), (-23.4, 12.4, 80, 2, 2.2), (-18.0, 18.0, 100, 0, 2.2), (-13.2, 8.2, 90, 0, 1.1), (-16.6, 7.6, 84, 3, 1.1), (-12.9, 19.4, 95, 1, 1.1)): stone(x, z, r, k, y)
    lantern(-16.0, 19.2, 2.2, 1.1); lantern(-24.6, 19.0, 2.2, 2.2, 330)
    # crypt door in the hill
    S.box(-11.0, 8.6, 0.6, 2.6, 2.5, 0, 'stone', STN, 0.07, solid=True, bottom=False) if False else None
    # rows of graves
    for i, (x, z, r, k) in enumerate(((4.4, 11.6, 2, 0), (6.9, 11.8, -5, 1), (9.4, 11.4, 6, 0), (4.8, 15.4, -4, 3), (7.4, 15.2, 3, 2), (10.0, 15.6, -7, 0), (4.4, 19.2, 5, 0), (7.0, 19.4, 0, 1), (9.8, 19.0, 8, 0), (-4.6, 11.4, 4, 2), (-7.2, 11.9, -6, 0), (-4.8, 15.6, -3, 0), (-7.4, 15.3, 7, 1), (-4.5, 19.4, 2, 3), (-7.1, 19.0, -4, 0), (11.4, 4.6, 88, 0), (14.6, 4.2, 95, 1), (22.6, 3.4, 90, 0), (18.4, 3.6, 84, 2), (-11.2, 3.0, 92, 0), (-25.0, 3.0, 90, 1))): stone(x, z, r, k, k=1.12 if i % 4 == 0 else 1.0)
    # bigger cover: two family tombs
    for x, z, r in ((3.9, 23.2, 90), (-9.6, 23.0, 0), (12.6, 7.6, 0)):
        with place(S, x, z, r): S.box(0, 0, 2.6, 1.4, 0.3, 0, 'stone', STD, 0.06, bottom=False); S.box(0, 0, 2.2, 1.0, 0.8, 0.3, 'stone', STN, 0.05, bottom=False); S.box(0, 0, 2.5, 1.3, 0.22, 1.1, 'stone', STD, 0.07); S.block(0, 0, 2.5, 1.3, 1.32)
    # gate in front of the start
    pillar(-2.4, 22.0, 2.6, 0.9); pillar(2.4, 22.0, 2.6, 0.9); iron((-6.8, 22.0), (-2.9, 22.0)); iron((2.9, 22.0), (8.4, 22.0)); lantern(-2.4, 22.0, 0.1, 3.5, 70) if False else None
    S.tube([(-2.4, 2.8, 22.0), (-1.6, 3.7, 22.0), (0, 4.05, 22.0), (1.6, 3.7, 22.0), (2.4, 2.8, 22.0)], 0.07, 6, 'metal', IRON); S.box(0, 22.0, 3.0, 0.1, 0.62, 3.05, 'metal', IRON, 0.02); S.decal('sign', (0, 3.36, 22.06), 2.7, n=(0, 0, 1), up=(0, 1, 0), glow=0.7); S.decal('sign', (0, 3.36, 21.94), 2.7, n=(0, 0, -1), up=(0, 1, 0), glow=0.7)
    for x, z in ((2.5, 9.6), (-2.5, 13.4), (2.5, 17.4), (-2.5, 25.4), (12.4, 1.0), (-9.6, 6.6), (13.0, 21.6)): lantern(x, z)
    for x, z, r, a in ((-1.9, 21.0, 0.36, 180), (1.9, 21.2, 0.3, 190), (13.3, 5.9, 0.38, 240), (-9.4, 10.7, 0.34, 120), (3.6, 9.2, 0.32, 200), (17.4, 5.8, 0.36, 180)): pumpkin(x, z, r, a)
    dead(9.2, 25.0, 5.4, 7); dead(24.6, 5.4, 5.0, 9)
    for i, (x, z, s) in enumerate(((-12.2, 24.8, 1.0), (12.2, 24.6, 1.1), (24.6, 22.6, 0.9), (6.4, 25.8, 0.8), (-24.4, 24.4, 1.1), (11.6, 9.8, 0.7))): bush(S, x, z, s, i, (0x3d6a48, 0x4a7a52))
    rock(S, -14.4, 4.4, 0.9, 1.0, 5, STD); rock(S, 24.4, 1.4, 1.0, 1.1, 6, STD)
    # outer wall
    S.box(0, 28.3, 56, 0.7, 2.2, 0, 'brick', STD, 0.0, bottom=False); S.box(0, 28.3, 56.2, 0.95, 0.22, 2.2, 'stone', STN, 0.05); S.box(27.3, 0, 0.7, 56, 2.2, 0, 'brick', STD, 0.0, bottom=False); S.box(27.3, 0, 0.95, 56.2, 0.22, 2.2, 'stone', STN, 0.05)
    iron((-27, 28.3), (27, 28.3), 1.2, 2.4, False); iron((27.3, -28), (27.3, 28), 1.2, 2.4, False)
    for x in (-18, -9, 0, 9, 18): pillar(x, 28.2, 3.6, 0.9)
    for z in (-18, -9, 0, 9, 18, 27.8): pillar(27.2, z, 3.6, 0.9)
    S.decal('ad', (4.6, 1.25, 27.95), 1.7, n=(0, 0, -1), up=(0, 1, 0), col=0x0c0e13)
fence(S, W, D, 14)
S.layer = 'main'; S.dens = 0.25; q = np.random.default_rng(4)
for i in range(54): a = 2 * math.pi * i / 54 + q.uniform(-0.05, 0.05); r = q.uniform(43, 62); pine(S, r * math.cos(a), r * math.sin(a), q.uniform(8, 14), i, -0.5, 0.18, (0x23523f, 0x2b5f49, 0x1f4838))
S.ring(0, 0, -0.05, 27.0, 90, 36, 'grass', shade(GRS, -0.2), dens=0.08)
S.layer = 'far'
for i in range(18): a = 2 * math.pi * i / 18; hill(S, 120 * math.cos(a), 120 * math.sin(a), q.uniform(26, 40), q.uniform(16, 34), mixc(0x26406a, 0x1b3055, q.random()), i)
S.layer = 'main'
S.lamp('sun', (0, 30, 0), 2.7, 0xb4cbff, dir=(-0.62, -1, 0.55), angle=1.6)
if __name__ == '__main__': run(S, (0x3f5c98, 0x7f9bcb, 1.5), SPP, 4, 2.6)
