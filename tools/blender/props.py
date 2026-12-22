"""Props shared by several maps."""
import math; from kit import *; import art
WD, DK, ST = 0xb98e5c, 0x2d3037, 0x8f959f
def crate(S, x, z, s, y=0, rot=0, col=0xba8f5e, mark=None, solid=True, h=None):
    h = h or s; S.box(x, z, s, s, h, y, 'wood', col, 0.02, rot, bottom=False); f = s * 0.11; a = math.radians(rot); ca, sa = math.cos(a), math.sin(a); dk = shade(col, -0.2)
    P = lambda u, v: (x + ca * u + sa * v, z - sa * u + ca * v)
    for u, v in ((1, 1), (1, -1), (-1, 1), (-1, -1)): px, pz = P(u * (s / 2 - f / 2 + 0.025), v * (s / 2 - f / 2 + 0.025)); S.box(px, pz, f, f, h + 0.03, y, 'wood', dk, 0.018, rot, bottom=False)
    for yy in (y, y + h - f + 0.03):
        for v in (1, -1): px, pz = P(0, v * (s / 2 - f / 2 + 0.02)); S.box(px, pz, s - f * 1.6, f, f, yy, 'wood', dk, 0.018, rot, bottom=yy > y); px, pz = P(v * (s / 2 - f / 2 + 0.02), 0); S.box(px, pz, f, s - f * 1.6, f, yy, 'wood', dk, 0.018, rot, bottom=yy > y)
    if mark:
        for k in range(4): t = a + k * math.pi / 2; n = (math.sin(t), 0, math.cos(t)); S.decal(mark, (x + n[0] * s / 2, y + h * 0.5, z + n[2] * s / 2), s * 0.5, n=n, up=(0, 1, 0), dens=0.4)
    if solid: S.block(x, z, s, s, h, y, rot)
def barrel(S, x, z, col, y=0, r=0.42, h=1.15, band=0xf1f2f4, solid=True, mark=None):
    p = [(r * 0.86, y), (r, y + 0.03), (r, y + h * 0.31), (r * 1.06, y + h * 0.33), (r * 1.06, y + h * 0.36), (r, y + h * 0.38), (r, y + h * 0.62), (r * 1.06, y + h * 0.64), (r * 1.06, y + h * 0.67), (r, y + h * 0.69), (r, y + h * 0.97), (r * 0.95, y + h), (r * 0.9, y + h), (r * 0.9, y + h - 0.04), (0, y + h - 0.04)]
    S.lathe(x, z, p, 18, 'metal', col); 
    if band: S.lathe(x, z, [(r * 1.0, y + h * 0.42), (r * 1.025, y + h * 0.425), (r * 1.025, y + h * 0.575), (r * 1.0, y + h * 0.58)], 18, 'metal', band)
    S.cyl(x + r * 0.45, z, 0.07, 0.03, y + h - 0.04, 8, mat='metal', col=DK, bev=0)
    if solid: S.hull([(x + r * math.cos(math.pi * i / 4), z + r * math.sin(math.pi * i / 4)) for i in range(8)], y, y + h)
def cone(S, x, z, y=0, k=1.0):
    S.box(x, z, 0.5 * k, 0.5 * k, 0.05, y, 'rubber', 0x24262c, 0.015, bottom=False)
    for r0, r1, y0, y1, c in ((0.19, 0.15, 0.05, 0.2, 0xff6a1a), (0.15, 0.115, 0.2, 0.33, 0xf4f5f7), (0.115, 0.075, 0.33, 0.48, 0xff6a1a), (0.075, 0.05, 0.48, 0.57, 0xf4f5f7), (0.05, 0.03, 0.57, 0.68, 0xff6a1a)): S.lathe(x, z, [(r0 * k, y + y0 * k), (r1 * k, y + y1 * k)], 14, 'paint', c)
    S.lathe(x, z, [(0.03 * k, y + 0.68 * k), (0, y + 0.69 * k)], 14, 'paint', 0xff6a1a)
def pallet(S, x, z, rot=0, y=0, n=1):
    a = math.radians(rot); ca, sa = math.cos(a), math.sin(a)
    for j in range(n):
        yy = y + j * 0.17
        for v in (-0.5, 0, 0.5): S.box(x + sa * v, z + ca * v, 1.25, 0.12, 0.1, yy, 'wood', shade(WD, -0.18), 0.012, rot, bottom=False)
        for i in range(5): u = -0.52 + i * 0.26; S.box(x + ca * u, z - sa * u, 0.19, 1.15, 0.035, yy + 0.1, 'wood', shade(WD, 0.06 * (i % 2)), 0.008, rot, bottom=False)
    S.block(x, z, 1.25, 1.15, 0.17 * n, y, rot)
def corrugated(S, p, q, y0, y1, col, n, depth=0.07, mat='metal', out=None, dens=None):
    """pressed steel wall from p to q (x,z)"""
    p, q = V(p[0], 0, p[1]), V(q[0], 0, q[1]); L = np.linalg.norm(q - p); u = (q - p) / L; o = unit(V(*out)) if out is not None else unit(np.cross(u, V(0, 1, 0))); xs = []
    for i in range(n): b = i / n; w = 1 / n; xs += [(b, 0), (b + w * 0.34, 0), (b + w * 0.5, 1), (b + w * 0.84, 1)]
    xs.append((1, 0)); P = [[tuple(p + u * L * t + V(0, y, 0) - o * depth * k) for t, k in xs] for y in (y0, y1)]; S.grid(P, mat, col, flat=True, out=tuple(o), dens=dens if dens is not None else S.dens)
def container(S, x, z, col, rot=0, y=0, L=6.1, W=2.5, H=2.6, logo=None, solid=True, doors=True):
    a = math.radians(rot); ca, sa = math.cos(a), math.sin(a); T = lambda u, v: (x + ca * u + sa * v, z - sa * u + ca * v); hx, hz = L / 2, W / 2; dk, lt = shade(col, -0.18), shade(col, 0.08); N = lambda u, v: (ca * u + sa * v, 0, -sa * u + ca * v)
    for v in (1, -1): corrugated(S, T(-hx + 0.1, v * (hz - 0.03)), T(hx - 0.1, v * (hz - 0.03)), y + 0.14, y + H - 0.12, col, 13, 0.075, out=N(0, v))
    corrugated(S, T(-hx + 0.03, -hz + 0.1), T(-hx + 0.03, hz - 0.1), y + 0.14, y + H - 0.12, col, 5, 0.075, out=N(-1, 0))
    P = [[(T(-hx + 0.1 + (L - 0.2) * i / 26, v)[0], y + H - 0.03 - 0.03 * (i % 2), T(-hx + 0.1 + (L - 0.2) * i / 26, v)[1]) for i in range(27)] for v in (hz - 0.1, -hz + 0.1)]; S.grid(P, 'metal', lt, flat=True, out=(0, 1, 0))
    for u in (hx - 0.06, -hx + 0.06):
        for v in (hz - 0.06, -hz + 0.06):
            px, pz = T(u, v); S.box(px, pz, 0.13, 0.13, H, y, 'metal', dk, 0.02, rot, bottom=y > 0.1)
            for yy in (y, y + H - 0.14): S.box(px, pz, 0.19, 0.19, 0.15, yy, 'metal', shade(dk, -0.2), 0.025, rot, bottom=yy > 0.1)
    for yy, hh in ((y, 0.15), (y + H - 0.13, 0.13)):
        for v in (hz - 0.05, -hz + 0.05): px, pz = T(0, v); S.box(px, pz, L - 0.2, 0.11, hh, yy, 'metal', dk, 0.02, rot, bottom=yy > 0.1)
        for u in (hx - 0.05, -hx + 0.05): px, pz = T(u, 0); S.box(px, pz, 0.11, W - 0.2, hh, yy, 'metal', dk, 0.02, rot, bottom=yy > 0.1)
    if y > 0.3: P = [[(T(-hx + 0.05 + (L - 0.1) * i / 13, v)[0], y + 0.07 + 0.05 * (i % 2), T(-hx + 0.05 + (L - 0.1) * i / 13, v)[1]) for i in range(14)] for v in (hz - 0.05, -hz + 0.05)]; S.grid(P, 'metal', dk, flat=True, out=(0, -1, 0))
    # doors: two panels, lock bars, handles, hinges
    px, pz = T(hx - 0.07, 0); S.box(px, pz, 0.08, W - 0.26, H - 0.28, y + 0.14, 'metal', col, 0.01, rot)
    for v in (-0.56, 0.56): 
        px, pz = T(hx - 0.02, v); S.box(px, pz, 0.06, 0.98, H - 0.42, y + 0.21, 'metal', lt, 0.03, rot)
        for w in (-0.24, 0.24):
            px, pz = T(hx + 0.035, v + w); S.box(px, pz, 0.045, 0.045, H - 0.2, y + 0.1, 'metal', 0xc5cad3, 0.012, rot); px, pz = T(hx + 0.05, v + w + 0.09); S.box(px, pz, 0.03, 0.2, 0.045, y + 1.05, 'metal', 0xc5cad3, 0.01, rot)
        for yy in (0.4, 1.2, 2.0): px, pz = T(hx + 0.01, v * 1.9); S.box(px, pz, 0.06, 0.12, 0.14, y + yy, 'metal', dk, 0.015, rot)
    if logo:
        for v in (1, -1): px, pz = T(0.0, v * (hz + 0.004)); S.decal(logo, (px, y + H * (0.5 if logo == 'l_ad' else 0.56), pz), 1.7 if logo == 'l_ad' else 3.5, n=N(0, v), up=(0, 1, 0), off=0.004, dens=0.35)
    if solid: S.block(x, z, L, W, H, y, rot)
def lamp_post(S, x, z, h=5.2, dx=1.0, dz=0.0, col=0x3b3f49):
    S.cyl(x, z, 0.24, 0.3, 0, 12, mat='concrete', col=0xb4b8bf, bev=0.03, bottom=False); S.lathe(x, z, [(0.1, 0.3), (0.07, h * 0.5), (0.055, h)], 10, 'metal', col); S.tube([(x, h - 0.05, z), (x + dx * 0.4, h + 0.22, z + dz * 0.4), (x + dx, h + 0.26, z + dz)], 0.05, 8, 'metal', col)
    S.box(x + dx * 1.15, z + dz * 1.15, 0.3 + 0.4 * abs(dx), 0.3 + 0.4 * abs(dz), 0.12, h + 0.2, 'metal', col, 0.03); S.box(x + dx * 1.15, z + dz * 1.15, 0.2 + 0.36 * abs(dx), 0.2 + 0.36 * abs(dz), 0.03, h + 0.18, 'light', 0xfff0d0, 0, bottom=True, glow=2.5); S.block(x, z, 0.4, 0.4, h)
def pine(S, x, z, h, seed=0, y=0, dens=0.35, cols=(0x2c6b45, 0x347a4e, 0x276040)):
    q = np.random.default_rng(seed); S.lathe(x, z, [(0.05 * h, y - 0.3), (0.032 * h, y + h * 0.3)], 7, 'wood', 0x6b4a30, dens=dens); n = 4
    for i in range(n):
        r = h * 0.27 * (1 - i / n * 0.72); y0 = y + h * (0.16 + 0.2 * i); hh = h * (0.36 - 0.02 * i); k = 9; a0 = q.uniform(0, 6); S.prism([(x + r * (1 if j % 2 else 0.82) * math.cos(2 * math.pi * j / (2 * k) + a0), z + r * (1 if j % 2 else 0.82) * math.sin(2 * math.pi * j / (2 * k) + a0)) for j in range(2 * k)], y0, y0 + hh, 'leaf', cols[(i + seed) % 3], 0, top=False, bottom=True, scale1=0.03, dens=dens)
def hill(S, x, z, r, h, col, seed=0, y=-2, flat=True, mat='light'):
    S.ball(x, y, z, r, 11, 6, mat, col, h / r, jitter=0.16, flat=flat, dens=0.05)
def crate_mark():
    p = art.Pic(160, 160); c = (52, 40, 30, 215)   # our own "this way up" stamp: two arrows on a line
    for x in (52, 108): p.poly([(x - 9, 100), (x - 9, 62), (x - 22, 62), (x, 32), (x + 22, 62), (x + 9, 62), (x + 9, 100)], c)
    p.rect(24, 112, 112, 9, c, 2); return p.out()
