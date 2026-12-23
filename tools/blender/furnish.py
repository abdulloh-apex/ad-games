"""Things that fill rooms: shelves with goods, tables, sofas, beds, lockers, bookcases, kitchens, paintings, plants. Front of everything is +z."""
import math; from build import *
GOODS = [[0xc8403a, 0xe9e4d8, 0xb23430], [0x2f6db5, 0xeef1f4, 0x274f86], [0x4f9a4f, 0xf0e9c9, 0x3b7a43], [0xe0a030, 0x9a4a24, 0xf3e6bd], [0x7a4a8c, 0xe7dcec, 0x5a3570], [0xd8703a, 0xf4ede0, 0xa84f28], [0x3d8f96, 0xe6f0ee, 0x2b6a72], [0xe6b7c0, 0xb04a62, 0xf5e9ea], [0x8a6a44, 0xe8d9b8, 0x5f452c], [0x3a3f4a, 0xd0d4da, 0xb0382e]]
def goods(S, x0, x1, y, z, depth, hmax, q, k=None, lo=0.12, hi=0.3):
    """one shelf full of goods: 3 to 7 of the same thing side by side, like in a real shop"""
    x = x0
    while x < x1 - lo:
        w = q.uniform(lo, hi); n = int(q.integers(2, 6)); h = hmax * q.uniform(0.55, 0.95); g = GOODS[int(q.integers(len(GOODS)))] if k is None else GOODS[k]; kind = int(q.integers(4)); a, b = g[0], g[1]
        for _ in range(n):
            if x + w > x1: break
            c = x + w / 2
            if kind == 0 and w < 0.2: S.cyl(c, z + depth / 2 - w / 2, w * 0.44, h, y, 9, mat='paint', col=a, bev=0.012, bottom=False, dens=0.35); S.cyl(c, z + depth / 2 - w / 2, w * 0.455, h * 0.42, y + h * 0.26, 9, mat='paint', col=b, bev=0, bottom=False, top=False, dens=0.35)
            else:
                S.box(c, z, w * 0.93, depth * 0.92, h, y, 'paint', a, 0, bottom=False, sides='sew' if w > 0.2 else 's', dens=0.35)
                S.box(c, z + depth * 0.46 + 0.004, w * 0.7, 0.008, h * (0.4 if kind == 1 else 0.24), y + h * (0.3 if kind == 1 else 0.6), 'paint', b if kind != 3 else g[2], 0, sides='s', top=False, bottom=False, dens=0.3)
            x += w
        x += q.uniform(0.0, 0.07)
def gondola(S, x, z, L, rot=0, seed=0, h=1.95, rows=4, col=0xdfe2e4, k=None, two=True, y=0):
    q = np.random.default_rng(seed); D = 0.46; g = (h - 0.24) / rows
    with place(S, x, z, rot, y):
        S.box(0, 0, L, D * 2 + 0.06 if two else D + 0.06, 0.16, 0, 'metal', shade(col, -0.45), 0.02, bottom=False); S.box(0, 0 if two else -D / 2, L, 0.05, h, 0, 'panel', shade(col, -0.08), 0.01, bottom=False)
        for sd in ((1, -1) if two else (1,)):
            with place(S, 0, 0 if two else -D / 2, 0 if sd == 1 else 180):
                for r in range(rows): yy = 0.18 + r * g; S.box(0, D / 2 + 0.02, L - 0.04, D, 0.035, yy, 'metal', col, 0.008); S.box(0, D + 0.03, L - 0.04, 0.02, 0.07, yy - 0.015, 'paint', [0xb93a32, 0x2d5f9e, 0x3c8a55][seed % 3], 0, dens=0.4); goods(S, -L / 2 + 0.06, L / 2 - 0.06, yy + 0.035, D / 2 + 0.02, D * 0.9, g - 0.07, q, k)
        for e in (-1, 1): S.box(e * (L / 2 + 0.02), 0, 0.05, D * 2 + 0.1 if two else D + 0.1, h + 0.05, 0, 'metal', col, 0.012, bottom=False)
        S.block(0, 0, L + 0.08, D * 2 + 0.1 if two else D + 0.12, h)
def bookcase(S, x, z, rot=0, w=1.6, h=2.1, seed=0, col=0x8a5f3e, y=0, d=0.36):
    q = np.random.default_rng(seed + 900); n = max(3, round(h / 0.42)); g = (h - 0.12) / n; pal = [0x8c3230, 0x2f4d78, 0x3f6b4a, 0xb98a3c, 0x5b3a5e, 0xd9cfb8, 0x2b2f38, 0x9c5a34, 0x3d7a80]
    with place(S, x, z, rot, y):
        S.box(0, -d / 2 + 0.02, w, 0.04, h, 0, 'wood', shade(col, -0.2), 0, bottom=False)
        for e in (-1, 1): S.box(e * (w / 2 - 0.025), 0, 0.05, d, h, 0, 'wood', col, 0.01, bottom=False)
        for i in range(n + 1): S.box(0, 0, w - 0.04, d, 0.04, 0.04 + i * g if i < n else h - 0.04, 'wood', col, 0.008)
        for i in range(n):
            u = -w / 2 + 0.07
            while u < w / 2 - 0.1:
                b = q.uniform(0.03, 0.065); 
                if q.random() < 0.05: u += q.uniform(0.06, 0.2); continue
                hh = g * q.uniform(0.6, 0.86); S.box(u + b / 2, 0.02, b * 0.94, d * 0.66, hh, 0.08 + i * g, 'paint', pal[int(q.integers(9))], 0, bottom=False, sides='s', dens=0.4); u += b
        S.block(0, 0, w, d, h)
def table(S, x, z, w=1.4, d=0.8, h=0.74, rot=0, col=0xb98a5c, leg=0x4a4f58, y=0, mat='wood', solid=True):
    with place(S, x, z, rot, y):
        S.box(0, 0, w, d, 0.05, h - 0.05, mat, col, 0.015)
        for a in (-1, 1):
            for b in (-1, 1): S.box(a * (w / 2 - 0.07), b * (d / 2 - 0.07), 0.06, 0.06, h - 0.05, 0, 'metal' if leg != col else mat, leg, 0.008, bottom=False)
        if solid: S.block(0, 0, w, d, 0.09, h - 0.09); [S.block(a * (w / 2 - 0.07), b * (d / 2 - 0.07), 0.08, 0.08, h - 0.09) for a in (-1, 1) for b in (-1, 1)]
def chair(S, x, z, rot=0, col=0x3f7f9a, leg=0x5a606a, y=0, h=0.45, mat='paint'):
    with place(S, x, z, rot, y):
        S.box(0, 0, 0.44, 0.44, 0.05, h - 0.05, mat, col, 0.02); S.box(0, -0.2, 0.42, 0.05, 0.42, h + 0.06, mat, col, 0.02)
        for a in (-1, 1):
            for b in (-1, 1): S.box(a * 0.18, b * 0.18, 0.035, 0.035, h - 0.04 if b > 0 else h + 0.1, 0, 'metal', leg, 0, bottom=False, dens=0.4)
        S.block(0, 0, 0.44, 0.44, h); S.block(0, -0.2, 0.42, 0.06, 0.48, h)
def sofa(S, x, z, w=2.1, rot=0, col=0x5b7a8c, y=0, pil=(0xd9a05a, 0xe8e0d0)):
    with place(S, x, z, rot, y):
        S.box(0, 0, w, 0.92, 0.3, 0.08, 'fabric', shade(col, -0.1), 0.05); n = max(1, round((w - 0.4) / 0.8)); cw = (w - 0.4) / n
        for i in range(n): u = -w / 2 + 0.2 + cw * (i + 0.5); S.box(u, 0.08, cw - 0.03, 0.7, 0.16, 0.36, 'fabric', col, 0.06); S.box(u, -0.3, cw - 0.03, 0.22, 0.46, 0.46, 'fabric', shade(col, 0.05), 0.07)
        for e in (-1, 1): S.box(e * (w / 2 - 0.1), 0, 0.2, 0.92, 0.6, 0.08, 'fabric', col, 0.06); S.box(e * (w / 2 - 0.42), -0.1, 0.4, 0.14, 0.36, 0.52, 'fabric', pil[e > 0], 0.06, 12 * e)
        S.box(0, -0.42, w, 0.12, 0.84, 0.08, 'fabric', shade(col, -0.05), 0.04); S.block(0, 0, w, 0.92, 0.52); S.block(0, -0.36, w, 0.2, 0.92); [S.block(e * (w / 2 - 0.1), 0, 0.2, 0.92, 0.68) for e in (-1, 1)]
def bed(S, x, z, rot=0, w=1.6, col=0x4f6f9c, wood=0x9a6d45, y=0, sheet=0xf1ede4):   # head at -z
    with place(S, x, z, rot, y):
        S.box(0, 0, w, 2.05, 0.28, 0.06, 'wood', wood, 0.03); S.box(0, 0.02, w - 0.1, 1.95, 0.2, 0.32, 'fabric', sheet, 0.06); S.box(0, 0.36, w - 0.04, 1.3, 0.16, 0.42, 'fabric', col, 0.06); S.box(0, -0.25, w - 0.02, 0.3, 0.05, 0.56, 'fabric', shade(col, 0.45), 0.02)
        S.box(0, -1.0, w + 0.06, 0.08, 1.05, 0, 'wood', wood, 0.03, bottom=False); [S.box(e * w * 0.24, -0.72, w * 0.4, 0.36, 0.13, 0.5, 'fabric', sheet, 0.05) for e in (-1, 1)]; S.block(0, 0, w, 2.05, 0.58); S.block(0, -1.0, w, 0.1, 1.05)
def plant(S, x, z, h=1.3, seed=0, pot=0xb8623c, y=0, col=(0x3f7f45, 0x55944f)):
    q = np.random.default_rng(seed); S.lathe(x, z, [(0.15, y), (0.21, y + 0.3), (0.22, y + 0.34), (0.18, y + 0.33), (0, y + 0.31)], 12, 'paint', pot)
    for i in range(9):
        a, k = i * 2.4, q.uniform(0.12, 0.3); t = y + h * q.uniform(0.6, 1.0); m = (x + math.cos(a) * k * 0.4, y + 0.3 + (t - y - 0.3) * 0.7, z + math.sin(a) * k * 0.4); e = (x + math.cos(a) * k * 1.4, t, z + math.sin(a) * k * 1.4); n = (-math.sin(a), 0, math.cos(a)); wd = 0.06
        P = [[tuple(np.array(p) + np.array(n) * w * s) for s in (-1, 0, 1)] for p, w in (((x, y + 0.3, z), 0.01), (m, wd), (((m[0] + e[0]) / 2, (m[1] + e[1]) / 2 + 0.04, (m[2] + e[2]) / 2), wd * 1.2), (e, 0.006))]; S.grid(P, 'leaf', col[i % 2], double=True, dens=0.4)
    S.block(x, z, 0.36, 0.36, 0.6, y)
def lockers(S, x, z, n=6, rot=0, cols=(0x2f6f9c, 0x3a86b8), h=1.9, y=0):
    w = 0.42
    with place(S, x, z, rot, y):
        S.box(0, 0, n * w, 0.42, h, 0, 'metal', shade(cols[0], -0.3), 0.01, bottom=False)
        for i in range(n):
            u = (i - (n - 1) / 2) * w; S.box(u, 0.22, w - 0.03, 0.03, h - 0.12, 0.08, 'metal', cols[i % len(cols)], 0.008); S.box(u + 0.12, 0.24, 0.03, 0.03, 0.12, h * 0.52, 'metal', 0xc9ced6, 0)
            for k in range(3): S.box(u, 0.237, 0.2, 0.006, 0.018, h - 0.3 - k * 0.05, 'metal', shade(cols[0], -0.45), 0, dens=0.3, bottom=False, top=False, sides='s')
        S.block(0, 0, n * w, 0.44, h)
def cabinet(S, x, z, w, rot=0, col=0xe7e2d6, top=0x4c5058, h=0.9, d=0.6, y=0, doors=None, topm='stone'):
    with place(S, x, z, rot, y):
        S.box(0, 0, w, d, h - 0.05, 0, 'paint', col, 0.01, bottom=False); S.box(0, 0.01, w + 0.03, d + 0.05, 0.05, h - 0.05, topm, top, 0.012); n = doors or max(1, round(w / 0.55)); g = w / n
        for i in range(n): u = -w / 2 + g * (i + 0.5); S.box(u, d / 2 + 0.01, g - 0.04, 0.025, h - 0.22, 0.12, 'paint', shade(col, 0.06), 0.008); S.box(u + g * 0.32, d / 2 + 0.03, 0.02, 0.02, 0.14, h * 0.6, 'metal', 0xb9a072, 0)
        S.block(0, 0, w, d, h)
def fridge(S, x, z, rot=0, col=0xe4e7ea, y=0):
    with place(S, x, z, rot, y): S.box(0, 0, 0.8, 0.72, 1.9, 0.03, 'metal', col, 0.04, solid=True); S.box(0, 0.37, 0.76, 0.03, 1.15, 0.72, 'metal', shade(col, 0.1), 0.02); S.box(0, 0.37, 0.76, 0.03, 0.58, 0.09, 'metal', shade(col, 0.1), 0.02); S.box(-0.3, 0.4, 0.03, 0.04, 0.6, 0.95, 'metal', 0x9aa1ab, 0.01); S.box(-0.3, 0.4, 0.03, 0.04, 0.3, 0.3, 'metal', 0x9aa1ab, 0.01)
def cooler(S, x, z, L=3.0, rot=0, seed=0, y=0, col=0xeef1f4):
    """tall glass-front cooler"""
    q = np.random.default_rng(seed + 50)
    with place(S, x, z, rot, y):
        S.box(0, -0.36, L, 0.08, 2.2, 0, 'metal', col, 0.01, bottom=False); S.box(0, 0, L, 0.8, 0.2, 0, 'metal', shade(col, -0.5), 0.02, bottom=False); S.box(0, 0, L, 0.8, 0.22, 2.0, 'metal', col, 0.03); n = round(L / 0.75); g = L / n
        for r in range(4): S.box(0, -0.02, L - 0.06, 0.6, 0.03, 0.24 + r * 0.43, 'metal', 0xd5dade, 0); goods(S, -L / 2 + 0.08, L / 2 - 0.08, 0.27 + r * 0.43, 0.0, 0.5, 0.34, q, None, 0.07, 0.16)
        for i in range(n + 1): S.box(-L / 2 + i * g, 0.36, 0.05, 0.06, 1.8, 0.2, 'metal', 0x3a3f47, 0.008)
        for i in range(n): S.box(-L / 2 + (i + 0.5) * g, 0.36, g - 0.05, 0.02, 1.78, 0.21, 'glass', 0xbfe0ec, 0)
        S.box(0, 0.24, L - 0.1, 0.06, 0.03, 1.96, 'light', 0xf4faff, 0, glow=1.4); S.block(0, 0, L, 0.8, 2.2)
def frame(S, img, x, y, z, w, n=(0, 0, 1), col=0x6b4a2c, d=0.05):
    """picture with a frame on a wall; n = which way it looks"""
    im = S.imgs[img]; h = w * im.height / im.width; r = rotd(n[2], -n[0]); S.box(x + n[0] * d / 2, z + n[2] * d / 2, w + 0.12, d, h + 0.12, y - h / 2 - 0.06, 'wood', col, 0.015, r); S.decal(img, (x + n[0] * d, y, z + n[2] * d), w, n=n, up=(0, 1, 0), off=0.006, dens=0.5)
def curtain(S, x, z, w, h, y=0, rot=0, col=0xa8443c, amp=0.05):
    with place(S, x, z, rot, y):
        n = max(8, int(w / 0.09)); S.grid([[(-w / 2 + w * i / n, yy, amp * math.sin(i * 1.7) * k) for i in range(n + 1)] for yy, k in ((h, 0.7), (h * 0.5, 1.0), (0, 1.25))], 'fabric', col, double=True, dens=0.5)
def lampc(S, x, z, y, w=1.2, d=0.3, power=60, col=0xfff1dc, glow=1.6, rot=0):
    """flat ceiling lamp with real light"""
    S.box(x, z, w + 0.08, d + 0.08, 0.05, y - 0.05, 'metal', 0xc9ced6, 0.01, rot); S.box(x, z, w, d, 0.02, y - 0.066, 'light', col, 0, rot, glow=glow); S.lamp('area', (x, y - 0.1, z), power, col, max(w, 0.5), max(d, 0.5))
def pend(S, x, z, y, col=0x2f3540, power=70, r=0.22, lc=0xffdfae, cord=0.7):
    S.lathe(x, z, [(0.03, y + 0.26), (r * 0.5, y + 0.2), (r, y), (r * 0.94, y)], 14, 'metal', col); S.ball(x, y + 0.04, z, 0.075, 8, 5, 'light', lc, glow=2.0); S.tube([(x, y + 0.25, z), (x, y + cord + 0.25, z)], 0.012, 4, 'rubber', 0x22252b, caps=False); S.lamp('point', (x, y - 0.12, z), power, lc, 0.12)
def rug(S, x, z, w, d, cols, rot=0, y=0, n=4):
    for i in range(n): k = 1 - i / n * 0.86; S.box(x, z, w * k, d * k, 0.012 + i * 0.004, y, 'fabric', cols[i % len(cols)], 0, rot, bottom=False, dens=0.7)
def stripes(S, x0, x1, y0, y1, z, cols, w=0.5, n=(0, 0, 1), mat='paint'):
    """painted stripes on a wall that looks toward n (only +z, -z)"""
    k = max(1, round((x1 - x0) / w)); g = (x1 - x0) / k
    for i in range(k): S.box(x0 + g * (i + 0.5), z, g, 0.02, y1 - y0, y0, mat, cols[i % len(cols)], 0, sides='s' if n[2] > 0 else 'n', top=False, bottom=False)
def bench(S, x, z, rot=0, L=1.8, col=0x9a6a42, y=0):
    with place(S, x, z, rot, y):
        for i in range(3): S.box(0, -0.12 + i * 0.16, L, 0.13, 0.05, 0.42, 'wood', col, 0.012); 
        for i in range(2): S.box(0, -0.26, L, 0.04, 0.13, 0.6 + i * 0.18, 'wood', col, 0.012)
        for e in (-1, 1): S.box(e * (L / 2 - 0.2), 0.02, 0.07, 0.46, 0.42, 0, 'metal', 0x2d3138, 0.01, bottom=False); S.box(e * (L / 2 - 0.2), -0.24, 0.07, 0.05, 0.95, 0, 'metal', 0x2d3138, 0.01, bottom=False)
        S.block(0, 0.03, L, 0.5, 0.47); S.block(0, -0.26, L, 0.08, 0.95)
def figure(S, x, z, rot=0, k=1.0, col=0xefede8, y=0, pose=0, plinth=0.5):
    """a white statue about as tall as a player: good company for somebody who forgot to paint"""
    if plinth: S.box(x, z, 0.8, 0.8, plinth, y, 'stone', 0xd8d3c8, 0.04, rot, solid=True, bottom=False); S.box(x, z, 0.9, 0.9, 0.08, y, 'stone', 0xc4beb2, 0.02, rot, bottom=False)
    with place(S, x, z, rot, y + plinth):
        T = lambda *p, r=0.075, e=None: S.tube(p, r * k, 9, 'plaster', col, dens=0.5, r_end=(e or r) * k); f = lambda a, b, c: (a * k, b * k, c * k)
        S.ball(0, 1.45 * k, 0, 0.17 * k, 14, 9, 'plaster', col, 1.08); S.lathe(0, 0, [(0.0, 0.68 * k), (0.14 * k, 0.7 * k), (0.15 * k, 0.85 * k), (0.19 * k, 1.1 * k), (0.15 * k, 1.23 * k), (0.06 * k, 1.29 * k), (0.05 * k, 1.34 * k)], 14, 'plaster', col)
        if pose == 0: A = ((f(0.19, 1.17, 0), f(0.27, 0.92, 0.02), f(0.24, 0.68, 0.1)), (f(-0.19, 1.17, 0), f(-0.27, 0.92, 0.02), f(-0.24, 0.68, 0.1)))
        elif pose == 1: A = ((f(0.19, 1.17, 0), f(0.4, 1.4, 0.03), f(0.36, 1.68, 0.05)), (f(-0.19, 1.17, 0), f(-0.4, 1.0, 0.03), f(-0.24, 0.84, 0.12)))
        elif pose == 2: A = ((f(0.19, 1.17, 0), f(0.26, 1.02, 0.2), f(0.08, 1.24, 0.3)), (f(-0.19, 1.17, 0), f(-0.26, 0.95, 0.12), f(-0.04, 0.95, 0.24)))
        else: A = ((f(0.19, 1.17, 0), f(0.46, 1.19, 0), f(0.72, 1.2, 0)), (f(-0.19, 1.17, 0), f(-0.46, 1.19, 0), f(-0.72, 1.2, 0)))
        for a in A: T(*a, r=0.06, e=0.05); S.ball(*a[-1], 0.062 * k, 8, 6, 'plaster', col)
        for e in (-1, 1): T(f(e * 0.09, 0.72, 0), f(e * 0.11, 0.38, 0.02 if pose != 2 else 0.08 * e), f(e * 0.12, 0.06, 0 if pose != 2 else 0.12 * e), r=0.085, e=0.06); S.box(e * 0.12 * k, (0.05 if pose != 2 else 0.05 + 0.12 * e) * k, 0.12 * k, 0.24 * k, 0.09 * k, 0, 'plaster', col, 0.03, bottom=False)
        S.block(0, 0, 0.5, 0.4, 1.6 * k)
def shell(S, w, d, H, col, inn=None, mat='plaster', holes={}, roofc=0x7a8089, ceil=0xf0efea, t=0.3, floor=('tile', 0xd9d5cb), base=0.1, frame=0xe9e6de, par=0.6, ceilm='ceil', top=True):
    """a building: walls with holes, floor, ceiling, flat roof with an edge. inn = colour of the inside of the walls"""
    S.box(0, 0, w + 0.3, d + 0.3, base, 0, 'concrete', 0xb6b8ba, 0.02, solid=True, bottom=False); S.box(0, 0, w - t, d - t, 0.012, base, *floor, 0, bottom=False)
    room(S, 0, 0, w, d, H, t, base, holes=holes, mat=mat, col=col, frame=frame, bev=0.0)
    if inn is not None:   # thin inner skin in another colour
        room(S, 0, 0, w - t * 2 + 0.03, d - t * 2 + 0.03, H, 0.03, base, holes=holes, mat='plaster', col=inn, bev=0.0, solid=False)
    if top:
        S.box(0, 0, w - t * 2 + 0.02, d - t * 2 + 0.02, 0.1, base + H - 0.1, ceilm, ceil, 0, top=False, sides='', bottom=True); S.box(0, 0, w, d, 0.2, base + H, 'concrete', roofc, 0, bottom=False); S.block(0, 0, w, d, 0.3, base + H - 0.1)
        for a, b, c, e in ((0, d / 2 - t / 2, w, t), (0, -d / 2 + t / 2, w, t), (w / 2 - t / 2, 0, t, d - 2 * t), (-w / 2 + t / 2, 0, t, d - 2 * t)): S.box(a, b, c, e, par, base + H + 0.0, mat, col, 0.0, bottom=False); S.box(a, b, c + 0.1, e + 0.1, 0.1, base + H + par, 'plaster', shade(col, 0.35), 0.02)
def pane(S, x, z, w, h, y, rot=0, bars=0, fr=0x3a4049):
    """window glass with thin bars; stops you, but you can see through"""
    with place(S, x, z, rot, y):
        S.box(0, 0, w, 0.03, h, 0, 'glass', 0xbcd8e4, 0); S.block(0, 0, w, 0.08, h)
        for i in range(bars + 2): S.box(-w / 2 + w * i / (bars + 1), 0, 0.06, 0.08, h, 0, 'metal', fr, 0.01)
        for yy in (0, h - 0.06): S.box(0, 0, w, 0.08, 0.06, yy, 'metal', fr, 0.01)
def awning(S, x, z, w, y, rot=0, cols=(0xb23a34, 0xf1ece0), d=1.3, n=None):
    n = n or round(w / 0.4); g = w / n
    with place(S, x, z, rot, y):
        for i in range(n): u = -w / 2 + g * i; c = cols[i % 2]; S.face('fabric', [(u, -0.45, d), (u + g, -0.45, d), (u + g, 0.05, 0), (u, 0.05, 0)], c, double=True); S.face('fabric', [(u, -0.68, d), (u + g, -0.68, d), (u + g, -0.45, d), (u, -0.45, d)], c, double=True)
def flowers(S, x, z, w, d, seed=0, cols=(0xd8504a, 0xf0c04a, 0xe7e2d8, 0xb06ac0), y=0, n=None, edge=0x9a7a58):
    q = np.random.default_rng(seed); S.box(x, z, w, d, 0.26, y, 'wood', edge, 0.02, solid=True, bottom=False); S.box(x, z, w - 0.1, d - 0.1, 0.03, y + 0.25, 'dirt', 0x5f4632, 0, bottom=False)
    for i in range(n or int(w * d * 14)): a, b = x + q.uniform(-w / 2 + 0.1, w / 2 - 0.1), z + q.uniform(-d / 2 + 0.1, d / 2 - 0.1); h = q.uniform(0.12, 0.3); S.ball(a, y + 0.27 + h * 0.3, b, 0.1, 6, 4, 'leaf', 0x4a8a45, 0.9, dens=0.25); S.ball(a, y + 0.27 + h, b, 0.065, 6, 4, 'paint', cols[int(q.integers(len(cols)))], 0.7, dens=0.3)
def hedge(S, x, z, w, d, h=1.7, y=0, col=0x4b8a43, seed=0):
    q = np.random.default_rng(seed); r = 0.12; nx, nz, ny = max(2, round(w / 0.5)), max(2, round(d / 0.5)), 4; J = lambda: q.uniform(-0.05, 0.05)
    for ax in 'snew':
        if ax in 'sn': e = 1 if ax == 's' else -1; P = [[(x - w / 2 + w * i / nx, y + h * j / ny, z + e * (d / 2 + J() - (0.06 if j == ny else 0))) for i in range(nx + 1)] for j in range(ny + 1)]; o = (0, 0, e)
        else: e = 1 if ax == 'e' else -1; P = [[(x + e * (w / 2 + J() - (0.06 if j == ny else 0)), y + h * j / ny, z - d / 2 + d * i / nz) for i in range(nz + 1)] for j in range(ny + 1)]; o = (e, 0, 0)
        S.grid(P, 'leaf', shade(col, q.uniform(-0.05, 0.03)), out=o, dens=0.5)
    S.box(x, z, w - 0.08, d - 0.08, 0.02, y + h - 0.03, 'leaf', shade(col, 0.1), 0, bottom=False, dens=0.5); S.block(x, z, w, d, h, y)
