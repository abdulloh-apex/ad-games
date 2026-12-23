"""METRO CORE: a big underground station. Three platforms, two trains you can run through, open tracks as a low way round, and a ticket bridge across the middle with stairs and moving-stair shapes."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build import *
LM, SPP = args(); S = Stage('metro', LM); S.dens = 0.85
TIL, TEAL, ORG, FLR, CON, DK2, STL, YEL, NAVY, CRM = 0xe3e6ea, 0x1f8583, 0xee8b2c, 0xb3b1ac, 0x9a9fa9, 0x24272d, 0xc3c9d2, 0xf3bd2b, 0x23395c, 0xefe9da
W, D, PY = 41, 62, 1.1
S.image('ad', art.ad(384)); S.image('haz', art.hazard())
nm = art.Pic(760, 150); nm.rect(0, 0, 760, 150, art.C(NAVY), 12); nm.rect(0, 118, 760, 14, art.C(ORG)); nm.circle(76, 62, 40, art.C(ORG)); nm.text(76, 64, 'M', 58, (255, 255, 255, 255), 'black'); nm.text(142, 62, 'METRO CORE', 78, (255, 255, 255, 255), 'lilita', 'lm'); S.image('name', nm.out())
mp = art.Pic(420, 300, (246, 246, 242, 255)); mp.rect(0, 0, 420, 46, art.C(NAVY)); mp.text(210, 24, 'LINES', 30, (255, 255, 255, 255), 'black')
for pts, c in (([(30, 90), (150, 90), (210, 150), (390, 150)], ORG), ([(60, 270), (60, 180), (130, 150), (210, 150), (300, 230), (390, 230)], TEAL), ([(210, 60), (210, 285)], 0x8a5ad0)): mp.line(pts, art.C(c), 9); [mp.circle(x, y, 8, (255, 255, 255, 255), art.C(0x23262c), 3) for x, y in pts]
S.image('map', mp.out()); S.image('p1', art.sign(250, 110, '1', art.C(ORG), 0x17202e)); S.image('p2', art.sign(250, 110, '2', art.C(TEAL), 0x17202e)); S.image('dest', art.sign(420, 90, 'RIFT CITY  2 MIN', art.C(ORG), 0x0e1116)); S.image('exit', art.sign(300, 110, 'EXIT', (90, 230, 130, 255), 0x12301d)); S.image('tick', art.sign(360, 110, 'TICKETS', art.C(YEL), NAVY))
for i, (k, t, a, b) in enumerate((('sniper', 'STAY SHARP', 0x2b5fb8, 0x16243f), ('duel', 'DUEL NIGHT', 0xb23a3a, 0x3a1420), ('gift', 'NEW DROPS', 0x2f8f6a, 0x12352a))): S.image(f'ps{i}', art.poster(240, 340, k, t, a, b))
# ------------------------------------------------ platforms, tracks
PX = [(-6.28, 6.28), (9.92, 20.5), (-20.5, -9.92)]
for a, b in PX:
    c = (a + b) / 2; w = b - a; S.box(c, 0, w, D, PY - 0.02, 0, 'concrete', shade(CON, -0.1), 0.0, bottom=False, top=False); S.block(c, 0, w, D, PY)
    for j in range(8): z0 = -D / 2 + D / 8 * j; S.face('slab', [(a, PY, z0 + D / 8), (b, PY, z0 + D / 8), (b, PY, z0), (a, PY, z0)], FLR)
for x, s in ((-6.28, -1), (6.28, 1), (9.92, -1), (-9.92, 1)):
    S.box(x - s * 0.16, 0, 0.42, D, 0.12, PY - 0.1, 'concrete', shade(CON, 0.25), 0.03); S.box(x - s * 0.62, 0, 0.4, D, 0.03, PY, 'rubber', YEL, 0.0, bottom=False)
for sx in (1, -1):
    X = sx * 8.1; S.face('dirt', [(X - 1.9, 0.0, D / 2), (X + 1.9, 0.0, D / 2), (X + 1.9, 0.0, -D / 2), (X - 1.9, 0.0, -D / 2)], 0x5c564f); [S.box(X, -D / 2 + 0.6 + i * 0.95, 3.0, 0.3, 0.08, 0, 'wood', 0x5a4534, 0.0, bottom=False, dens=0.5) for i in range(int(D / 0.95))]
    for r in (-0.8, 0.8): S.box(X + r, 0, 0.1, D, 0.14, 0.06, 'metal', 0xaab0ba, 0.02, bottom=False)
# ------------------------------------------------ hall: tiled walls, rounded ceiling with ribs
S.dens = 0.7; H0, H1 = 5.6, 8.8; arc = [(20.5 * math.cos(t), H0 + (H1 - H0) * math.sin(t)) for t in np.linspace(0, math.pi, 25)]
for j in range(8): z0 = -D / 2 + D / 8 * j; S.extrude(arc[::-1], 'z', z0, z0 + D / 8, 'plaster', 0xd6d9de, caps=False, closed=False, smooth=True) if False else S.grid([[(x, y, z) for x, y in arc] for z in (z0, z0 + D / 8)], 'plaster', 0xccd0d7, out=(0, -1, 0))
for i in range(11): z = -30 + i * 6.0; S.tube([(x * 0.992, y - 0.1, z) for x, y in arc], 0.26, 4, 'concrete', TEAL, dens=0.6, caps=False)
for s in (1, -1):
    for y0, y1, m, c in ((PY, PY + 0.5, 'brick', TEAL), (PY + 0.5, 3.3, 'brick', TIL), (3.3, 3.75, 'brick', ORG), (3.75, H0, 'brick', TIL)): S.face(m, [(s * 20.5, y0, -s * D / 2), (s * 20.5, y0, s * D / 2), (s * 20.5, y1, s * D / 2), (s * 20.5, y1, -s * D / 2)], c)
fence(S, W, D, 10)
def coach(L=23.0, w=3.56, h=3.0, c=STL, st=TEAL):   # long side along x, floor level with the platform
    hw, T, y0 = w / 2, 0.14, PY; S.block(0, 0, L, w, y0 + 0.03); S.box(0, 0, L, w - 0.06, 0.24, y0 - 0.22, 'metal', DK2, 0.02); S.box(0, 0, L - 0.4, w - 0.3, 0.03, y0 + 0.0, 'rubber', 0x4a505c, 0, bottom=False); S.box(0, 0, L - 1, 2.4, 0.5, 0.32, 'metal', DK2, 0.04)
    for u in (-9.4, -7.4, 7.4, 9.4): S.tube([(u, 0.42, -0.95), (u, 0.42, 0.95)], 0.4, 14, 'metal', 0x3a3e46)
    ds = [-8.2, -2.75, 2.75, 8.2]; dw = 1.9; edges = [-L / 2 + 1.1] + [e for d in ds for e in (d - dw / 2, d + dw / 2)] + [L / 2 - 1.1]
    for v in (-1, 1):
        for i in range(0, len(edges), 2):
            a, b = edges[i], edges[i + 1]; m = (a + b) / 2; S.box(m, v * (hw - T / 2), b - a, T, 0.98, y0, 'metal', c, 0.02); S.box(m, v * (hw - T / 2), b - a, T, 0.82, y0 + h - 0.82, 'metal', c, 0.02); S.box(m, v * (hw + 0.003), b - a, 0.02, 0.26, y0 + 0.62, 'paint', st, 0); S.block(m, v * (hw - T / 2), b - a, T, 0.98, y0); S.block(m, v * (hw - T / 2), b - a, T, 0.82, y0 + h - 0.82)
            n = max(1, round((b - a) / 1.8)); [S.box(a + (b - a) * k / n, v * (hw - T / 2), 0.16, T, 1.24, y0 + 0.96, 'metal', DK2, 0.01) for k in range(n + 1)]
        for d in ds:
            S.box(d, v * (hw - T / 2), dw, T, 0.62, y0 + h - 0.62, 'metal', c, 0.02); S.block(d, v * (hw - T / 2), dw, T, 0.6, y0 + h - 0.62)
            for e in (-1, 1): S.box(d + e * (dw / 2 - 0.02), v * (hw - T / 2), 0.1, T + 0.06, h - 0.6, y0, 'metal', ORG, 0.01)
    for e in (-1, 1):
        S.prism([(e * (L / 2 - 1.1), hw), (e * (L / 2 - 0.2), hw - 0.12), (e * L / 2, hw - 0.6), (e * L / 2, -hw + 0.6), (e * (L / 2 - 0.2), -hw + 0.12), (e * (L / 2 - 1.1), -hw)][::1 if e < 0 else -1], y0 - 0.2, y0 + h, 'metal', c, 0.06); S.block(e * (L / 2 - 0.55), 0, 1.1, w, h, y0)
        S.box(e * (L / 2 + 0.01), 0, 0.05, w - 1.4, 1.05, y0 + 1.2, 'metal', 0x24364a, 0.02); S.box(e * (L / 2 + 0.01), 0, 0.05, w - 1.3, 0.24, y0 + 0.66, 'paint', st, 0.0); S.decal('dest', (e * (L / 2 + 0.04), y0 + 2.55, 0), 1.7, n=(e, 0, 0), up=(0, 1, 0), glow=0.9)
        for v in (-1.05, 1.05): S.box(e * (L / 2 + 0.01), v, 0.06, 0.36, 0.2, y0 + 0.3, 'light', 0xfff3d4, 0, glow=1.5)
        S.box(e * (L / 2 - 1.14), 0, 0.06, w - 0.3, h - 0.3, y0, 'panel', CRM, 0)
    S.box(0, 0, L - 2.0, w, 0.2, y0 + h - 0.14, 'metal', shade(c, -0.12), 0.05, solid=True)
    for u in (-6.2, 0.4, 6.4): S.box(u, 0, 2.6, 1.8, 0.32, y0 + h + 0.06, 'metal', DK2, 0.05, solid=True)
    for i in range(0, len(edges), 2):
        a, b = edges[i], edges[i + 1]
        for v in (-1, 1): S.box((a + b) / 2, v * (hw - 0.45), b - a - 0.2, 0.55, 0.42, y0 + 0.04, 'fabric', ORG, 0.05, solid=True); S.box((a + b) / 2, v * (hw - 0.2), b - a - 0.2, 0.08, 0.5, y0 + 0.46, 'fabric', ORG, 0.03)
    for d in ds: S.tube([(d, y0, 0), (d, y0 + h - 0.14, 0)], 0.028, 6, 'metal', YEL)
    for v in (-0.7, 0.7): S.tube([(-L / 2 + 1.5, y0 + 2.25, v), (L / 2 - 1.5, y0 + 2.25, v)], 0.022, 5, 'metal', YEL)
    for u in (-8, -2.7, 2.7, 8): S.box(u, 0, 3.2, 0.24, 0.04, y0 + h - 0.18, 'light', 0xf4f8ff, 0, glow=1.5)
    S.lamp('area', (0, y0 + h - 0.24, 0), 200, 0xf0f4ff, 19, 0.5)
def pillar(x, z, y=PY, top=None):
    top = top or H0 + (H1 - H0) * math.sqrt(max(0, 1 - (x / 20.5) ** 2)); S.cyl(x, z, 0.52, top - y - 0.1, y, 18, mat='brick', col=TEAL, bev=0, bottom=False); S.cyl(x, z, 0.62, 0.34, y, 18, mat='concrete', col=CON, bev=0.04, bottom=False); S.cyl(x, z, 0.6, 0.12, y + 2.5, 18, mat='paint', col=ORG, bev=0.02); S.cyl(x, z, 0.52, 0.3, top - 0.45, 18, 0.95, mat='concrete', col=CON, bev=0.0); S.hull([(x + 0.55 * math.cos(math.pi * i / 4), z + 0.55 * math.sin(math.pi * i / 4)) for i in range(8)], y, top)
def bench(x, z, rot=0, y=PY):
    with place(S, x, z, rot, y): S.box(0, 0, 2.2, 0.5, 0.08, 0.44, 'wood', 0xb98552, 0.02); S.box(0, -0.24, 2.2, 0.07, 0.42, 0.6, 'wood', 0xb98552, 0.02); [S.box(e * 0.85, -0.02, 0.1, 0.5, 0.46, 0, 'metal', DK2, 0.01, bottom=False) for e in (1, -1)]; S.block(0, -0.05, 2.2, 0.55, 0.95)
def kiosk(x, z, rot=0, c=TEAL, y=PY):
    with place(S, x, z, rot, y):
        S.box(0, 0, 3.4, 2.0, 1.05, 0, 'panel', c, 0.05, bottom=False); S.box(0, 0.05, 3.6, 2.3, 0.1, 1.05, 'wood', 0xb98552, 0.03); [S.box(a * 1.6, b * 0.9, 0.14, 0.14, 1.6, 1.1, 'metal', DK2, 0.0) for a in (1, -1) for b in (1, -1)]; S.box(0, 0, 3.8, 2.5, 0.42, 2.6, 'panel', c, 0.06); S.box(0, -0.86, 3.2, 0.12, 1.45, 1.12, 'panel', CRM, 0); S.block(0, 0, 3.5, 2.1, 1.15); S.block(0, 0, 3.8, 2.5, 0.42, 2.6); S.block(0, -0.86, 3.2, 0.14, 1.5, 1.12)
        for i in range(5):
            for j in range(3): S.box(-1.2 + i * 0.6, -0.72, 0.4, 0.18, 0.26, 1.3 + j * 0.42, 'paint', [0xe05a48, 0x4a8fd8, 0xf0b93a, 0x57b06a, 0xe8e4d8][(i * 2 + j) % 5], 0.01)
        S.decal('tick', (0, 2.81, 1.256), 2.0, n=(0, 0, 1), up=(0, 1, 0), glow=0.6); S.box(0, 0, 2.4, 0.2, 0.03, 2.57, 'light', 0xfff3d8, 0, bottom=True, glow=1.8)
# ------------------------------------------------ bridge over the tracks
S.dens = 0.9; BY = 4.75
S.box(0, 0, 40.6, 6.4, 0.45, BY - 0.45, 'concrete', shade(CON, 0.12), 0.04, solid=True); S.box(0, 0, 40.4, 6.0, 0.02, BY, 'slab', shade(FLR, 0.05), 0.0, bottom=False); S.box(0, 0, 40.7, 6.5, 0.12, BY - 0.3, 'paint', ORG, 0.02)
for x in (-15.4, 15.4, -4.8, 4.8): S.box(x, 0, 0.7, 3.6, BY - PY - 0.4, PY, 'brick', TEAL, 0.0, solid=True, bottom=False); S.box(x, 0, 0.8, 3.7, 0.3, PY, 'concrete', CON, 0.03, bottom=False)
def panel_rail(p, q, y):   # glass panel railing
    L = math.dist(p, q); r = rotd((q[0] - p[0]) / L, (q[1] - p[1]) / L); c = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); S.box(*c, L, 0.05, 0.75, y + 0.12, 'glass', 0xbfe4ea, 0, r); S.box(*c, L, 0.12, 0.07, y + 0.95, 'metal', STL, 0.02, r); S.box(*c, L, 0.12, 0.12, y, 'metal', STL, 0.02, r); n = max(1, round(L / 1.6)); u = ((q[0] - p[0]) / L, (q[1] - p[1]) / L); [S.box(p[0] + u[0] * L * i / n, p[1] + u[1] * L * i / n, 0.07, 0.07, 1.0, y, 'metal', STL, 0.0, r) for i in range(n + 1)]; S.block(*c, L, 0.12, 1.02, y, r)
with twin(S):
    stairs(S, 2.9, 7.2, 2.8, 8.2, BY - PY, '-z', PY, 'concrete', 0xb9bdc6, side=NAVY, side_w=0.2, n=15); stairs(S, 14.6, -7.0, 2.4, 7.8, BY - PY, '+z', PY, 'metal', 0x8d949f, side=DK2, side_w=0.34, n=15)
    panel_rail((-6.4, 3.05), (1.3, 3.05), BY); panel_rail((4.5, 3.05), (20.2, 3.05), BY); panel_rail((-13.2, 3.05), (-6.4, 3.05), BY); panel_rail((-20.2, 3.05), (-16.0, 3.05), BY)
    # ticket gates on the bridge
    for x in (6.6, 6.6): pass
    for z in (-2.2, -0.75, 0.75, 2.2): S.box(9.6, z, 1.5, 0.3, 1.02, BY, 'metal', STL, 0.05, solid=True, bottom=False); S.box(9.6, z, 1.3, 0.2, 0.03, BY + 1.02, 'light', 0x6fe39a, 0, glow=0.7)
    S.box(17.6, 0.0, 2.0, 3.6, 1.2, BY, 'panel', NAVY, 0.05, solid=True, bottom=False); S.box(17.6, 0, 2.2, 3.8, 0.1, BY + 1.2, 'wood', 0xb98552, 0.02)
    with place(S, 8.1, 15.4, 90, 0): coach()
    # middle platform
    for z in (13.6, 20.6): pillar(0, z)
    kiosk(-3.4, 16.6, -90); bench(3.2, 16.0, 90); bench(3.2, 22.0, 90); vend(S, 0.98, 18.2, 90, 0x2f5f9c, PY); vend(S, -0.98, 18.2, -90, 0xb8402f, PY); S.box(0, 24.4, 2.6, 0.5, 1.15, PY, 'panel', NAVY, 0.05, solid=True, bottom=False); S.box(0, 24.4, 2.8, 0.7, 0.1, PY + 1.15, 'wood', 0xb98552, 0.02); S.box(-3.6, 23.4, 2.4, 1.0, 1.1, PY, 'concrete', shade(CON, 0.15), 0.06, solid=True, bottom=False); bush(S, -4.1, 23.4, 0.55, 2, y=PY + 1.05); bush(S, -3.1, 23.4, 0.6, 3, y=PY + 1.05); crate(S, 4.6, 11.8, 1.2, PY, 12); S.box(-4.4, 8.6, 1.4, 1.4, 1.2, PY, 'metal', DK2, 0.05, solid=True, bottom=False); S.decal('haz', (-4.4, PY + 1.0, 9.302), 1.36, 0.18, n=(0, 0, 1), up=(0, 1, 0))
    # side platforms
    for z in (8.6, 16.6, 24.6, -13.4, -20.4, -27.4): pillar(12.4, z)
    kiosk(18.6, 12.0, -90, ORG); kiosk(18.6, -20.6, -90, NAVY); bench(19.6, 18.6, -90); bench(19.6, -13.4, -90); bench(14.8, 26.0, 180); vend(S, 19.8, 22.6, -90, 0x2f8f6a, PY); vend(S, 19.8, -26.0, -90, 0xb8402f, PY); crate(S, 15.6, 20.4, 1.3, PY, -10); crate(S, 16.8, 20.0, 1.0, PY, 14); crate(S, 15.4, -16.6, 1.4, PY, 8); S.box(15.6, -24.0, 2.6, 1.0, 1.1, PY, 'concrete', shade(CON, 0.15), 0.06, solid=True, bottom=False); bush(S, 15.0, -24.0, 0.6, 7, y=PY + 1.05); bush(S, 16.2, -24.0, 0.55, 8, y=PY + 1.05); S.box(16.0, 5.6, 2.4, 1.2, 1.15, PY, 'metal', DK2, 0.05, solid=True, bottom=False)
    # steps out of the open track
    for z in (-7.6, -24.0): S.box(8.1, z, 3.6, 1.2, 0.55, 0, 'concrete', CON, 0.04, solid=True, bottom=False); 
    barrier(S, 8.1, -12.4, 14, 2.4, 0xe88a3c); crate(S, 7.4, -18.4, 1.3, 0.1, 6); crate(S, 8.8, -19.4, 1.0, 0.1, -12); cone(S, 9.2, -9.8); cone(S, 7.0, -15.0); cone(S, 9.4, -27.4)
    # signs, maps, posters
    for z in (-24, -8.5, 13, 27.4): S.decal('name', (20.46, 3.05 - 0.2, z), 4.6, n=(-1, 0, 0), up=(0, 1, 0), glow=0.15)
    S.decal('map', (20.46, 2.65, 5.0), 2.1, n=(-1, 0, 0), up=(0, 1, 0)); [S.decal(f'ps{i % 3}', (20.46, 2.62, z), 1.1, n=(-1, 0, 0), up=(0, 1, 0)) for i, z in enumerate((-17.6, -15.8, -4.0, 8.2, 20.6, 22.0))]; S.decal('ad', (20.45, 2.6, -11.8), 1.5, n=(-1, 0, 0), up=(0, 1, 0), col=0x0c0d10)
    for z in (11.0, 24.0):
        for x, k in ((-3.2, 'p1'), (3.2, 'p2')): S.box(x, z, 1.5, 0.12, 0.66, 4.0, 'metal', 0x17202e, 0.02); S.decal(k, (x, 4.33, z + 0.064), 1.4, n=(0, 0, 1), up=(0, 1, 0), glow=0.7); S.decal(k, (x, 4.33, z - 0.064), 1.4, n=(0, 0, -1), up=(0, 1, 0), glow=0.7); [S.tube([(x + e * 0.6, 4.66, z), (x + e * 0.6, 8.6, z)], 0.02, 4, 'metal', DK2, caps=False) for e in (1, -1)]
    S.decal('exit', (0, BY - 0.98, 3.27), 1.6, n=(0, 0, 1), up=(0, 1, 0), glow=0.9) if False else None
    # end walls with tunnel mouths
    ze = D / 2
    for a, b in ((-20.5, -10.0), (-6.2, 6.2), (10.0, 20.5)):
        for y0, y1, c in ((PY, PY + 0.5, TEAL), (PY + 0.5, 3.3, TIL), (3.3, 3.75, ORG), (3.75, 4.7, TIL)): S.face('brick', [(b, y0, ze), (a, y0, ze), (a, y1, ze), (b, y1, ze)], c)
    top = [(x, y) for x, y in arc]; S.concave('brick', np.array([(20.5, 4.7)] + top + [(-20.5, 4.7)]), lambda p: (p[0], p[1], ze), V(0, 0, -1), TIL)
    for sx in (1, -1):
        X = sx * 8.1; S.box(X, ze + 3.0, 3.8, 6.0, 4.7, 0, 'concrete', 0x16181d, 0.0, bottom=False, sides='') if False else None; S.face('concrete', [(X + 1.9, 0, ze + 5), (X - 1.9, 0, ze + 5), (X - 1.9, 4.7, ze + 5), (X + 1.9, 4.7, ze + 5)], 0x0c0d11)
        for e in (1, -1): q_ = [(X + e * 1.9, 0, ze), (X + e * 1.9, 0, ze + 5), (X + e * 1.9, 4.7, ze + 5), (X + e * 1.9, 4.7, ze)]; S.face('concrete', q_ if e > 0 else q_[::-1], 0x4a4e57); S.box(X + e * 2.05, ze - 0.06, 0.34, 0.3, 4.5, 0.0, 'concrete', CON, 0.04, bottom=False)
        S.face('concrete', [(X - 1.9, 4.7, ze), (X + 1.9, 4.7, ze), (X + 1.9, 4.7, ze + 5), (X - 1.9, 4.7, ze + 5)], 0x3c4048); S.box(X, ze - 0.06, 4.44, 0.3, 0.4, 4.4, 'concrete', CON, 0.05); S.box(X, ze + 1.6, 3.7, 0.1, 0.12, 1.0, 'paint', ORG, 0.0); S.box(X, ze + 1.6, 3.7, 0.1, 0.12, 0.5, 'paint', ORG, 0.0); S.box(X - 1.2, ze + 0.12, 0.2, 0.1, 0.34, 3.6, 'light', 0xe84a3c, 0, glow=1.5)
    S.decal('name', (0, 3.0, ze - 0.02), 6.0, n=(0, 0, -1), up=(0, 1, 0), glow=0.15)
# long light lines on the ceiling
for x in (-15.4, -5.2, 5.2, 15.4):
    y = H0 + (H1 - H0) * math.sqrt(1 - (x / 20.5) ** 2) - 0.75
    for i in range(10): z = -27 + i * 6.0; S.box(x, z, 0.34, 4.4, 0.12, y, 'metal', DK2, 0.03); S.box(x, z, 0.24, 4.2, 0.03, y - 0.02, 'light', 0xfdf6e6, 0, bottom=True, glow=2.6); [S.tube([(x, y + 0.1, z + e * 1.6), (x, y + 0.9, z + e * 1.6)], 0.02, 4, 'metal', DK2, caps=False) for e in (1, -1)]
    S.lamp('area', (x, y - 0.1, 0), 1950, 0xfff3de, 0.4, 58)
S.lamp('area', (0, 6.4, 0), 500, 0xe8eeff, 30, 50, dir=(0, 1, 0))
if __name__ == '__main__': run(S, (0x101216, 0x101216, 0.6), SPP, 5)
