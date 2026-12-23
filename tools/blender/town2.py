# second half of MAPLE TOWN (run by town.py): museum, park, shops, houses, yard, streets, far city
def bones(x, z, rot, y=0.12, k=1.0, col=0xe3d6b8):
    """long-necked dinosaur skeleton"""
    with place(S, x, z, rot, y):
        sp = [(-4.6, 1.0, 0), (-3.4, 1.45, 0), (-2.0, 1.95, 0), (-0.6, 2.2, 0), (0.8, 2.15, 0), (1.9, 2.6, 0), (2.8, 3.4, 0), (3.5, 4.0, 0)]; sp = [(a * k, b * k, c) for a, b, c in sp]
        S.tube(sp, 0.1 * k, 8, 'plaster', col, r_end=0.07); [S.ball(*[(sp[i][j] * (1 - t) + sp[i + 1][j] * t) for j in range(3)], 0.16 * k * (1.0 if 1 < i < 5 else 0.75), 8, 5, 'plaster', shade(col, -0.05), dens=0.4) for i in range(7) for t in (0, 0.33, 0.66)]
        for i in range(9):
            u = (-1.6 + i * 0.32) * k; r = (0.85 - 0.06 * abs(i - 4)) * k; yy = 2.1 * k
            for e in (-1, 1): S.tube([(u, yy, 0.05 * e), (u, yy - r * 0.25, e * r * 0.75), (u, yy - r * 0.95, e * r * 0.72), (u + 0.05, yy - r * 1.45, e * r * 0.25)], 0.045 * k, 5, 'plaster', col, dens=0.4)
        for u, h in ((-1.9, 1.9), (1.2, 1.95)):
            for e in (-1, 1): S.tube([(u * k, h * k, e * 0.35 * k), ((u + 0.15) * k, h * 0.52 * k, e * 0.62 * k), (u * k, 0.1, e * 0.6 * k)], 0.1 * k, 7, 'plaster', col); S.box((u + 0.1) * k, e * 0.6 * k, 0.4 * k, 0.26 * k, 0.12 * k, 0, 'plaster', col, 0.04, bottom=False); S.block(u * k, e * 0.6 * k, 0.4, 0.3, 1.8 * k)
        S.box(3.95 * k, 0, 1.0 * k, 0.42 * k, 0.32 * k, 3.95 * k, 'plaster', col, 0.1); S.box(4.0 * k, 0, 0.9 * k, 0.36 * k, 0.12 * k, 3.72 * k, 'plaster', shade(col, -0.06), 0.05)
# ------------------------------------------------ museum (front looks north, to the road)
with place(S, -44, 21.5, 180):
    H = 5.2; w_, d_ = 34, 26; shell(S, w_, d_, H, 0xe5dccb, 0xefe9dc, 'slab', dict(s=[(0, 3.4, 0, 3.2)], w=[(-6, 1.8, 0, 2.4)], n=[(0, 2.2, 0, 2.5)]), 0x8d8a83, floor=('tile', 0xb7a78c), frame=0xcbbfa8, par=0.9)
    S.box(0, 14.2, 14, 3.0, 0.24, 0, 'stone', 0xcfc6b4, 0.03, solid=True, bottom=False); [S.lathe(u, 15.0, [(0.42, 0.24), (0.42, 0.4), (0.32, 0.5), (0.28, 4.4), (0.4, 4.6), (0.44, 4.8)], 18, 'stone', 0xe5dccb, solid=(0.36, 0.2, 4.8)) for u in (-6, -3.4, 3.4, 6)]; S.box(0, 14.4, 14, 2.9, 0.7, 4.8, 'slab', 0xe5dccb, 0.05, solid=True); S.decal('museum', (0, 5.15, 15.86), 8.4, n=(0, 0, 1), up=(0, 1, 0), off=0.02)
    # rooms: hall in the middle, coloured galleries left and right
    wall(S, (-6.2, -12.6), (-6.2, 12.6), H - 0.1, 0.24, 0.1, col=0xefe9dc, holes=[(3.2, 5.4, 0, 2.7), (19.4, 21.6, 0, 2.7)], frame=0xb59b6a, bev=0); wall(S, (6.2, -12.6), (6.2, 12.6), H - 0.1, 0.24, 0.1, col=0xefe9dc, holes=[(3.2, 5.4, 0, 2.7), (19.4, 21.6, 0, 2.7)], frame=0xb59b6a, bev=0)
    for e in (-1, 1): wall(S, (e * 16.6, 0), (e * 6.4, 0), H - 0.1, 0.24, 0.1, col=0xefe9dc, holes=[(4.0, 6.2, 0, 2.7)], frame=0xb59b6a, bev=0)
    def gal(x0, x1, z0, z1, col, fl, pics):   # painted gallery: colour on every wall
        t = 0.03; a = 0.112; hh = 3.7; cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        S.box(cx, cz, x1 - x0, z1 - z0, 0.012, a, *fl, 0, bottom=False)
        for (px, pz, n, L) in pics: pass
        return cx, cz
    def skin(x0, z0, x1, z1, col, holes, y1=3.9):   # colour sheet on a wall, leaving doors free
        L = math.dist((x0, z0), (x1, z1)); wall(S, (x0, z0), (x1, z1), y1, 0.03, 0.112, col=col, holes=holes, bev=0, solid=False)
        ux, uz = (x1 - x0) / L, (z1 - z0) / L; xs = 0; segs = []
        for h0, h1, *_ in sorted(holes): segs.append((xs, h0)); xs = h1
        segs.append((xs, L)); [S.box(x0 + ux * (s0 + s1) / 2, z0 + uz * (s0 + s1) / 2, s1 - s0, 0.08, 0.1, y1 + 0.112, 'wood', 0xb59b6a, 0.01, rotd(ux, uz)) for s0, s1 in segs if s1 > s0]
    K = 0.16; R = [(-16.65, -6.34, 0.14, 12.65, 0x9c3b38, ('wood', 0x8a5f3e)), (-16.65, -6.34, -12.65, -0.14, 0x3a5f7d, ('wood', 0xa9793f)), (6.34, 16.65, 0.14, 12.65, 0x55785a, ('wood', 0x7a4f30)), (6.34, 16.65, -12.65, -0.14, 0xd0a34e, ('tile', 0x4a4f58))]
    for i, (x0, x1, z0, z1, c, fl) in enumerate(R):
        S.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0.012, 0.112, *fl, 0, bottom=False); L = x1 - x0; DZ = z1 - z0; lft = x0 < 0
        dz = lambda a: [(p, r, 0, 2.77) for p, r in (((3.2 + -12.6 - z0, 5.4 - 12.6 - z0),) if z0 < 0 else ((19.4 - 12.6 - z0, 21.6 - 12.6 - z0),))]
        side = [(-6 + 0 - z0 - 0.9, -6 + 0.9 - z0, 0, 2.47)] if False else []
        skin(x0 + 0.02, z0, x0 + 0.02, z1, c, dz(0) if not lft else ([(12.6 - 6 - 0.97, 12.6 - 6 + 0.97, 0, 2.47)] if z0 < 0 else [])); skin(x1 - 0.02, z0, x1 - 0.02, z1, c, dz(0) if lft else [])
        dd = [(4.0 - 0.05, 6.2 - 0.05, 0, 2.77)] if lft else [(L - 6.2 + 0.05, L - 4.0 + 0.05, 0, 2.77)]; skin(x0, z0 + 0.02, x1, z0 + 0.02, c, dd if z0 > 0 else []); skin(x0, z1 - 0.02, x1, z1 - 0.02, c, dd if z0 < 0 else [])
        xo = x0 + 0.05 if lft else x1 - 0.05; nn = (1, 0, 0) if lft else (-1, 0, 0)   # pictures on the outer wall and the end wall
        for j in range(4 if not (lft and z0 < 0) else 2): frame(S, f'p{(i * 4 + j) % 12}', xo, 2.05, z0 + 1.7 + j * 3.0 if not (lft and z0 < 0) else z0 + 1.7 + j * 7.9, 1.9 if (i * 4 + j) % 3 else 2.2, nn, (0xb59b6a, 0x3a2c20)[i % 2])
        ze, ne = (z1 - 0.05, (0, 0, -1)) if z0 > 0 else (z0 + 0.05, (0, 0, 1))
        for j in range(3): frame(S, f'p{(i * 5 + j + 3) % 12}', x0 + 2.0 + j * 3.1, 2.05, ze, 1.8, ne, (0x3a2c20, 0xb59b6a)[i % 2])
        for j in (0, 1): lampc(S, (x0 + x1) / 2, z0 + DZ * (0.27 + 0.46 * j), H, 4.6, 0.25, 230, 0xfff0d8, 1.8)
        bench(S, (x0 + x1) / 2, (z0 + z1) / 2, 0, 2.2, 0x5f452c, 0.124)
    # white statues: a good crowd to stand in
    for i, (x, z, r, p) in enumerate(((-14.6, 3.0, 90, 0), (-14.6, 9.8, 90, 2), (-9.0, 3.4, 0, 1), (-8.6, 10.6, 180, 3), (8.4, 3.0, 0, 2), (14.6, 10.8, 200, 1), (-4.6, 10.6, 160, 0), (4.6, 10.6, 200, 3), (-4.8, -10.8, 30, 1), (4.8, -10.8, 330, 2))): figure(S, x, z, r, 1.0, y=0.112, pose=p, plinth=(0.5, 0.35)[i % 2])
    S.cyl(0, 0, 5.0, 0.25, 0.1, 40, mat='wood', col=0x7a4f30, bev=0.03, bottom=False, solid=True); S.cyl(0, 0, 4.8, 0.01, 0.35, 40, mat='sand', col=0xcdb27e, bev=0, bottom=False); bones(-0.2, 0, 90, 0.36, 1.0)
    for i in range(8): a = math.pi / 4 * i + 0.39; S.cyl(5.5 * math.cos(a), 5.5 * math.sin(a), 0.06, 0.9, 0.112, 8, mat='metal', col=0xb59b6a, bev=0.01, bottom=False)
    for x, z in ((11.5, -9.6), (11.5, -3.2), (8.0, -6.4), (15.0, -6.4)):   # glass cases with finds
        S.box(x, z, 1.3, 1.3, 0.8, 0.12, 'wood', 0x3a2c20, 0.02, bottom=False); S.box(x, z, 1.2, 1.2, 0.8, 0.92, 'glass', 0xbcd8e4, 0); S.block(x, z, 1.3, 1.3, 1.6, 0.12); S.lathe(x, z, [(0.12, 0.92), (0.24, 1.05), (0.28, 1.2), (0.16, 1.4), (0.2, 1.5)], 14, 'paint', (0xb5613f, 0x3a5f7d, 0xd0a34e, 0x55785a)[int(x + z) % 4])
    for z in (-9, 0, 9): lampc(S, 0, z, H, 3.2, 1.2, 300, 0xfff4e2, 1.6)
    S.box(3.6, 11.4, 2.6, 0.9, 1.05, 0.11, 'wood', 0x7a4f30, 0.03, solid=True, bottom=False); plant(S, -5.4, 11.8, 1.7, 21, y=0.112); plant(S, 5.4, 9.0, 1.7, 22, y=0.112)
walk(-44, 7.4, 30, 1.6, 0xcfc6b4)
# ------------------------------------------------ park, hedge maze, pond
def path(pts, w=2.2, c=0xcdb98f):
    for (a, b), (e, f) in zip(pts, pts[1:]): L = math.dist((a, b), (e, f)); S.box((a + e) / 2, (b + f) / 2, L + w * 0.6, w, 0.02, 0, 'sand', c, 0, rotd((e - a) / L, (f - b) / L), bottom=False)
path([(-18, 8), (-18, 26), (-10, 26)]); path([(-18, 26), (-24, 38), (-40, 41), (-56, 41)]); path([(-18, 26), (-14, 44)])
S.cyl(-14.5, 17.0, 3.6, 0.03, 0.002, 30, mat='paint', col=0x5f9db0, bev=0, bottom=False)
for i in range(18): a = i * 2 * math.pi / 18; rock(S, -14.5 + 3.8 * math.cos(a), 17.0 + 3.8 * math.sin(a), 0.5 + 0.16 * (i % 3), 0.35 + 0.1 * (i % 2), i + 300, 0x9a9c98)
S.lathe(-18, 32.0, [(3.0, 0), (3.0, 0.3), (2.95, 0.36), (0, 0.36)], 8, 'wood', 0xcfc3a6); S.hull([(-18 + 3 * math.cos(a), 32 + 3 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 9)[:-1]], 0, 0.36)   # bandstand
for i in range(8): a = 2 * math.pi * i / 8; S.box(-18 + 2.75 * math.cos(a), 32 + 2.75 * math.sin(a), 0.16, 0.16, 2.6, 0.36, 'wood', 0xf0ece0, 0.02, math.degrees(-a), solid=True, bottom=False)
S.lathe(-18, 32.0, [(3.4, 2.9), (3.4, 3.0), (1.7, 3.9), (0.3, 4.4), (0.2, 4.8), (0, 4.9)], 8, 'shingle', 0x8c3f38); S.lathe(-18, 32, [(0.02, 2.95), (3.35, 2.88)], 8, 'wood', 0xf0ece0)
# hedge maze (rows of cells 2.2 m)
MZ = ["###########", "#..#......#", "#.##.####.#", "#....#..#.#", "####.##.#.#", "#.......#.#", "#.######..#", "#......##.#", "######....#", "........###", "###########"]
for j, r in enumerate(MZ):
    i = 0
    while i < len(r):
        if r[i] != '#': i += 1; continue
        k = i
        while k < len(r) and r[k] == '#': k += 1
        if k - i > 1: hedge(S, -44 + ((i + k) / 2 - 5.5) * 2.0, 43.2 + (j - 5) * 1.55, (k - i) * 2.0 - 1.1, 0.75, 1.75, seed=j * 20 + i)
        i = k
for i in range(11):
    j = 0
    while j < 11:
        if MZ[j][i] != '#': j += 1; continue
        k = j
        while k < 11 and MZ[k][i] == '#': k += 1
        if k - j > 1: hedge(S, -44 + (i - 5) * 2.0, 43.2 + ((j + k) / 2 - 5.5) * 1.55, 0.75, (k - j) * 1.55 - 0.75, 1.75, seed=j * 20 + i + 500)
        j = k
for i, (x, z) in enumerate(((-24.6, 12), (-11, 11), (-24, 20.5), (-10.6, 22.4), (-26, 30.6), (-12.4, 34.2), (-22.4, 44.6), (-10.8, 48.6), (-28.4, 48.4), (-60.6, 9.6), (-59.6, 36.6))): tree(S, x, z, 5.4 + (i % 3) * 0.7, i, ((0x5fae4a, 0x72bf56, 0x4f9b41), (0xc9782f, 0xdb9440, 0xb8622a), (0x8fae3f, 0xa7c050, 0x7a9a35))[i % 3])
for x, z, s, k in ((-12, 12.6, 0.9, 1), (-22.6, 14.6, 0.8, 2), (-25.4, 24.6, 1.0, 3), (-11, 30.0, 0.9, 4), (-27, 42.6, 0.9, 5), (-16.8, 48.0, 1.0, 6)): bush(S, x, z, s, k)
for x, z, r in ((-20, 12.0, 90), (-20, 20.4, 90), (-12.6, 28.0, 0), (-28.0, 35.6, 200)): bench(S, x, z, r)
flowers(S, -15.6, 9.8, 2.6, 1.0, 1); flowers(S, -20.6, 9.8, 2.6, 1.0, 2, (0xe7e2d8, 0x6f8fd0, 0xf0c04a)); flowers(S, -22.0, 33.0, 1.0, 3.0, 3)
# ------------------------------------------------ shops on the south side of the road (fronts look north)
def shop(x, z, w, d, H, out, inn, sign_, aw, floor, mat='brick', door=0.0):
    shell(S, w, d, H, out, inn, mat, dict(s=[(door, 1.5, 0, 2.3), (door + w * 0.29, w * 0.3, 0.6, 2.4), (door - w * 0.29, w * 0.3, 0.6, 2.4)] , n=[(0, 1.3, 0, 2.2)]), 0x5f646c, floor=floor)
    [pane(S, door + e * w * 0.29, d / 2 - 0.14, w * 0.3, 1.8, 0.7, 0, 1) for e in (-1, 1)]; awning(S, 0, d / 2 + 0.05, w * 0.94, 3.2, 0, aw); S.box(0, d / 2 + 0.06, w * 0.8, 0.12, 0.75, 3.45, 'wood', shade(out, -0.45), 0.03); im = S.imgs[sign_]; S.decal(sign_, (0, 3.83, d / 2 + 0.12), min(w * 0.6, 0.62 * im.width / im.height), n=(0, 0, 1), up=(0, 1, 0), off=0.02)
with place(S, 16.5, 14.2, 180):   # cafe
    shop(0, 0, 14, 12, 3.9, 0xb0694a, 0xe9d8b6, 'cafe', (0x3f7a5a, 0xf1ece0), ('wood', 0xa9793f)); y0 = 0.112
    S.box(0, -5.62, 13.3, 0.04, 1.2, y0, 'wood', 0x5f3f2a, 0, sides='s', bottom=False); cabinet(S, 2.6, -3.0, 5.6, 0, 0x5f3f2a, 0xd9cdb4, 1.1, 0.7, y0); cabinet(S, 2.4, -5.25, 7.0, 0, 0x5f3f2a, 0x3a3f47, 0.95, 0.6, y0); S.decal('menu', (2.4, 2.75, -5.6), 3.2, n=(0, 0, 1), up=(0, 1, 0), off=0.02)
    S.box(1.0, -5.2, 0.9, 0.45, 0.5, y0 + 0.95, 'metal', 0xb9bec6, 0.04); [S.cyl(3.0 + i * 0.3, -5.2, 0.09, 0.22, y0 + 0.95, 10, mat='paint', col=(0xc8553d, 0xf0ece0, 0x3f7a5a, 0xd9a13c)[i % 4]) for i in range(8)]; [S.box(4.2 - i * 0.42, -3.0, 0.34, 0.4, 0.14, y0 + 1.1, 'paint', (0xc98f50, 0x8a4f2f, 0xe0b46a)[i % 3], 0.05) for i in range(4)]
    for i in range(5): S.cyl(0.4 + i * 1.1, -2.2, 0.19, 0.06, y0 + 0.66, 14, mat='fabric', col=0x9c3b38, solid=True); S.tube([(0.4 + i * 1.1, y0, -2.2), (0.4 + i * 1.1, y0 + 0.66, -2.2)], 0.03, 6, 'metal', 0x2d3138)
    for i, (x, z) in enumerate(((-4.6, 3.2), (-4.6, 0.2), (-1.6, 2.6), (1.6, 2.6), (4.8, 3.2))): S.cyl(x, z, 0.5, 0.05, y0 + 0.7, 20, mat='wood', col=0x8a5f3e, solid=True); S.tube([(x, y0, z), (x, y0 + 0.7, z)], 0.05, 8, 'metal', 0x2d3138); S.cyl(x, z, 0.26, 0.03, y0, 14, mat='metal', col=0x2d3138, bottom=False); chair(S, x - 0.75, z, 90, 0x3f7a5a, y=y0); chair(S, x + 0.75, z, 270, 0x3f7a5a, y=y0); pend(S, x, z, 2.5, 0x3f7a5a, 26, 0.2, cord=1.2)
    sofa(S, -5.9, -2.8, 2.6, 90, 0x9c3b38, y0); bookcase(S, -6.4, -5.0, 90, 1.0, 2.1, 80, 0x5f3f2a, y0); [frame(S, f'p{i + 1}', -6.62, 2.3, -2.9 + i * 2.2, 1.2, (1, 0, 0)) for i in range(3)]; plant(S, 6.1, 5.0, 1.4, 31, y=y0); lampc(S, -4, -3, 3.9, 1.6, 0.4, 110, 0xffe6c0, 1.6); lampc(S, 1, -3.4, 3.9, 2.2, 0.4, 210, 0xffe6c0, 1.6); lampc(S, 3, 3, 3.9, 2.2, 0.4, 190, 0xffe6c0, 1.6)
with place(S, 32.5, 14.2, 180):   # toy shop
    shop(0, 0, 15, 12, 4.2, 0x4f7f9c, 0xf3e4bd, 'toys', (0xd9a13c, 0xf4efe2), ('rubber', 0xd8c39a), 'plaster'); y0 = 0.112; TC = [0xc8443c, 0x2f6fb0, 0xe5b93c, 0x4f9a5a, 0xe58a3c, 0x8a5fa8]
    stripes(S, -7.1, 7.1, y0, 4.0, -5.64, (0xe7c9a0, 0xc8553d, 0xf3ead2, 0x4f8fa8), 0.74); [S.box(x, 5.64, 3.4, 0.02, 0.9, 3.1, 'paint', c, 0, sides='n') for x, c in ((-5, 0x4f9a5a), (0, 0xe5b93c), (5, 0xc8443c))]
    for i in range(12): S.box(-7.12, -5.2 + i * 0.9, 0.02, 0.9, 3.9, y0, 'paint', (0xf3e4bd, 0x9fc4c0)[i % 2], 0, sides='e', top=False, bottom=False); S.box(7.12, -5.2 + i * 0.9, 0.02, 0.9, 3.9, y0, 'paint', (0xf3e4bd, 0xe2a99a)[i % 2], 0, sides='w', top=False, bottom=False)
    for i in range(16): u, v = q.uniform(-6.4, -3.2), q.uniform(-5.0, -2.8); s_ = q.uniform(0.45, 0.85); S.box(u, v, s_, s_, s_, y0, 'vinyl', TC[i % 6], 0.05, q.uniform(0, 90), solid=True, bottom=False)
    [S.box(-5.4 + a * 0.75, -3.9 + 0.1 * a, 0.7, 0.7, 0.7, y0 + 0.86, 'vinyl', TC[a + 2], 0.05, 10 * a, solid=True) for a in range(3)]
    S.cyl(4.4, -3.2, 2.0, 0.6, y0, 28, mat='vinyl', col=0x2f6fb0, bev=0.08, bottom=False); S.hull([(4.4 + 2.0 * math.cos(a), -3.2 + 2 * math.sin(a)) for a in np.linspace(0, 6.283, 13)[:-1]], 0.1, 0.42); [S.ball(4.4 + r_ * math.cos(a), y0 + 0.62 + 0.05 * (i % 3), -3.2 + r_ * math.sin(a), 0.17, 8, 6, 'vinyl', TC[i % 6], y_min=-0.4, dens=0.3) for i, (r_, a) in enumerate([(1.7 * math.sqrt((j + 0.5) / 60), j * 2.4) for j in range(60)])]
    for x, z, k in ((0.2, -4.6, 1.25), (6.1, 1.0, 0.95), (-6.2, 4.4, 0.8)):   # big bears
        c = (0xa97848, 0xd8b98a, 0x8a5f3e)[int(k * 4) % 3]; S.ball(x, y0 + 0.5 * k, z, 0.5 * k, 14, 9, 'fabric', c, 1.0); S.ball(x, y0 + 1.22 * k, z, 0.37 * k, 14, 9, 'fabric', c); S.ball(x, y0 + 1.14 * k, z + 0.3 * k, 0.16 * k, 10, 6, 'fabric', shade(c, 0.4), 0.8); S.ball(x, y0 + 0.5 * k, z + 0.24 * k, 0.33 * k, 12, 7, 'fabric', shade(c, 0.35)); [S.ball(x + e * 0.28 * k, y0 + 1.5 * k, z, 0.13 * k, 9, 6, 'fabric', c) for e in (-1, 1)]; [S.ball(x + e * 0.48 * k, y0 + 0.68 * k, z + 0.15 * k, 0.17 * k, 9, 6, 'fabric', c, 1.4) for e in (-1, 1)]; [S.ball(x + e * 0.28 * k, y0 + 0.16 * k, z + 0.5 * k, 0.19 * k, 9, 6, 'fabric', shade(c, -0.06)) for e in (-1, 1)]; [S.ball(x + e * 0.12 * k, y0 + 1.3 * k, z + 0.34 * k, 0.035 * k, 6, 4, 'rubber', 0x1c1f24) for e in (-1, 1)]; S.block(x, z, 0.9 * k, 0.9 * k, 1.5 * k, y0)
    for i, x in enumerate((-2.6, 1.4)):
        gondola(S, x, 0.6, 4.2, 90, 60 + i, 1.7, 3, 0xf0e9d8, None, y=y0)
    with place(S, 4.4, 3.0, 25, y0):   # toy train
        for i, c in enumerate((0xc8443c, 0x4f9a5a, 0xe5b93c)): S.box(-i * 1.05, 0, 0.9, 0.55, 0.4, 0.16, 'vinyl', c, 0.05, bottom=False); [S.tube([(-i * 1.05 + u, 0.13, -0.32), (-i * 1.05 + u, 0.13, 0.32)], 0.13, 10, 'rubber', 0x2d3138) for u in (-0.28, 0.28)]; S.block(-i * 1.05, 0, 0.9, 0.6, 0.56)
        S.cyl(0.2, 0, 0.16, 0.45, 0.5, 12, mat='vinyl', col=0x2d3138); S.box(-0.2, 0, 0.4, 0.5, 0.5, 0.52, 'vinyl', 0x2f6fb0, 0.04)
    for x in (-4, 4): [lampc(S, x, z, 4.2, 2.4, 0.4, 180, 0xfff4e0, 1.9) for z in (-2.6, 2.8)]
with place(S, 47.2, 14.2, 180):   # old bookshop
    shop(0, 0, 12.4, 12, 4.0, 0x5f7a5c, 0xc9b088, 'books', (0x7a3a34, 0xe8dcc0), ('wood', 0x7a4f30), 'plaster'); y0 = 0.112
    for j in range(4): bookcase(S, -5.7, -4.4 + j * 2.2, 90, 2.1, 3.0, 100 + j, 0x6b452a, y0); bookcase(S, 5.7, -4.4 + j * 2.2, 270, 2.1, 3.0, 110 + j, 0x6b452a, y0)
    for i in range(3): [bookcase(S, -2.6 + i * 2.6, -1.6 + 0.19 * 0, 90 if e > 0 else 270, 3.0, 2.0, 120 + i * 2 + (e > 0), 0x8a5f3e, y0) for e in (1,)]; [bookcase(S, -2.95 + i * 2.6, -1.6, 270, 3.0, 2.0, 130 + i, 0x8a5f3e, y0)]
    for j in range(4): bookcase(S, -3.9 + j * 1.2 + (2.6 if j > 1 else 0), -5.45, 0, 1.15, 3.0, 140 + j, 0x6b452a, y0)
    rug(S, 0, 3.0, 4.2, 2.6, (0x7a3a34, 0xc9a35a, 0x2f4a5c, 0xc9a35a), 0, y0); sofa(S, -2.2, 3.0, 1.7, 90, 0x3f5f52, y0); sofa(S, 2.2, 3.0, 1.7, 270, 0x7a3a34, y0); table(S, 0, 3.0, 1.0, 0.6, 0.45, 0, 0x5f3f2a, y=y0)
    for i in range(14): S.box(-0.9 + (i % 7) * 0.33 + q.uniform(-0.04, 0.04), 0.9 + (i // 7) * 0.4, 0.24, 0.32, 0.05 * (1 + i % 4), y0, 'paint', GOODS[i % 10][0], 0.008, q.uniform(-20, 20), bottom=False)
    for x, z in ((-3, 2.6), (3, 2.6), (0, -3.2)): pend(S, x, z, 2.9, 0x8c3a34, 130, 0.26, cord=0.8)
    lampc(S, 0, 1.0, 4.0, 2.0, 0.4, 190, 0xffe2b4, 1.5); lampc(S, -3.4, -3.2, 4.0, 1.4, 0.4, 130, 0xffe2b4, 1.5); lampc(S, 3.4, -3.2, 4.0, 1.4, 0.4, 130, 0xffe2b4, 1.5)
# ------------------------------------------------ houses
def house(roofc, out, inn, seed, mat='plaster'):
    """family house 13 x 10 with an upper floor; front is +z"""
    H = 2.9; y0 = 0.112; r = np.random.default_rng(seed); w_, d_ = 13, 10
    shell(S, w_, d_, H, out, inn[0], mat, dict(s=[(0, 1.3, 0, 2.2), (-4, 2.0, 0.8, 2.2), (4, 2.0, 0.8, 2.2)], n=[(4.4, 1.2, 0, 2.2), (-3.4, 2.0, 0.8, 2.2)], e=[(-1.5, 1.6, 0.8, 2.2)], w=[(1.6, 1.8, 0.8, 2.2)]), top=False, floor=('wood', 0xb98a5c), frame=0xf2eee2)
    for x in (-4, 4): pane(S, x, 4.86, 2.0, 1.4, 0.9, 0, 1, 0xf2eee2)
    # floor between the storeys with a hole for the stairs
    F = H + 0.1; SX, SW = 5.0, 1.1
    for a, b, c, e in ((-0.62, 0, 11.16, 9.4), (5.52, -3.6, 1.36, 2.2), (5.52, 3.6, 1.36, 2.2)): S.box(a, b, c, e, 0.2, F - 0.0, 'plaster', 0xf0ece2, 0, top=False, sides='', bottom=True); S.box(a, b, c, e, 0.02, F + 0.2, 'wood', 0xa9793f, 0, bottom=False); S.block(a, b, c, e, 0.22, F)
    S.box(4.96, 0, 0.04, 5.0, 0.24, F, 'wood', 0x8a5f3e, 0); stairs(S, 5.55, 0.0, 1.3, 4.9, F + 0.12, '-z', 0.1, 'wood', 0xa9793f); rail(S, [(4.94, 2.5), (4.94, -2.5)], F + 0.22, 0.9, 0x5f452c, 0.03, 0.6, mat='wood'); rail(S, [(4.94, 2.5), (6.2, 2.5)], F + 0.22, 0.9, 0x5f452c, 0.03, 0.6, mat='wood')
    # downstairs: living room (left), kitchen (back right), hall
    wall(S, (-6.2, -0.6), (-1.2, -0.6), H, 0.14, 0.1, col=inn[1], holes=[(3.4, 4.5, 0, 2.15)], frame=0xf2eee2, bev=0); wall(S, (-1.2, -4.7), (-1.2, -0.6), H, 0.14, 0.1, col=inn[1], holes=[(2.6, 3.7, 0, 2.15)], frame=0xf2eee2, bev=0)
    rug(S, -3.6, 2.2, 3.2, 2.6, (inn[2], 0xe9dfc6, inn[3]), 0, y0, 3); sofa(S, -5.55, 2.2, 2.4, 90, inn[2], y0); table(S, -3.6, 2.2, 1.1, 0.6, 0.42, 90, 0x8a5f3e, y=y0); S.box(-1.55, 2.2, 0.42, 1.8, 0.5, y0, 'wood', 0x5f452c, 0.02, solid=True, bottom=False); S.box(-1.5, 2.2, 0.06, 1.5, 0.86, y0 + 0.6, 'rubber', 0x1c1f24, 0.02, solid=True); bookcase(S, -5.2, -0.32, 0, 1.6, 2.1, seed + 5, 0x8a5f3e, y0); plant(S, -5.9, 4.3, 1.4, seed, y=y0); [curtain(S, x, 4.62, 0.5, 1.9, 0.5, 0, inn[3]) for x in (-5.2, -2.8, 2.8, 5.2)]
    S.box(-3.7, -2.7, 4.8, 3.9, 0.012, y0, 'tile', inn[4], 0, bottom=False); cabinet(S, -4.6, -4.35, 3.0, 0, inn[5], 0x4c5058, 0.92, 0.6, y0); fridge(S, -2.0, -4.3, 0, y=y0); cabinet(S, -5.85, -2.2, 2.2, 90, inn[5], 0x4c5058, 0.92, 0.6, y0); S.box(-4.6, -4.5, 3.0, 0.34, 0.7, 1.75, 'paint', inn[5], 0.01, solid=True); table(S, -3.5, -2.3, 1.2, 0.8, 0.74, 0, 0xd8b98a, y=y0); [chair(S, -3.5, -2.3 + e * 0.72, 90 + 90 * e, inn[2], y=y0) for e in (-1, 1)]
    S.box(1.8, -2.7, 5.8, 3.9, 0.012, y0, 'fabric', inn[3], 0, bottom=False); table(S, 1.6, -2.6, 2.0, 1.0, 0.74, 0, 0x8a5f3e, y=y0); [chair(S, 1.0 + (i % 2) * 1.2, -2.6 + (0.85 if i < 2 else -0.85), 180 if i < 2 else 0, 0x8a5f3e, 0x8a5f3e, y0, mat='wood') for i in range(4)]; pend(S, 1.6, -2.6, 2.1, inn[2], 60, 0.26, cord=0.55); [frame(S, f'p{(seed + i) % 12}', 0.6 + i * 1.6, 1.75, -4.62, 1.0, (0, 0, 1)) for i in range(2)]
    for x, z in ((-3.6, 2.2), (-3.7, -2.7), (1.8, 2.4), (1.8, -1.0)): lampc(S, x, z, F, 0.8, 0.8, 150, 0xffeccc, 1.5)
    # upstairs
    Y = F + 0.22; shell_h = 2.6; k = dict(mat=mat, col=out, frame=0xf2eee2, bev=0.0); wins = dict(s=[(-4, 2.0, 0.8, 2.1), (1.4, 2.0, 0.8, 2.1)], n=[(-4, 1.6, 0.8, 2.1), (1.4, 1.6, 0.8, 2.1)])
    room(S, 0, 0, w_, d_, shell_h, 0.3, F + 0.1, holes=wins, **k); room(S, 0, 0, w_ - 0.57, d_ - 0.57, shell_h, 0.03, F + 0.1, holes=wins, mat='paper', col=inn[6], bev=0, solid=False); [pane(S, x, 4.86, 2.0, 1.3, F + 0.9, 0, 1, 0xf2eee2) for x in (-4, 1.4)]; [pane(S, x, -4.86, 1.6, 1.3, F + 0.9, 0, 1, 0xf2eee2) for x in (-4, 1.4)]
    wall(S, (-1.2, -4.7), (-1.2, 4.7), shell_h, 0.14, F + 0.12, col=inn[1], holes=[(4.1, 5.2, 0, 2.1)], frame=0xf2eee2, bev=0); wall(S, (-1.1, 0.4), (4.0, 0.4), shell_h, 0.14, F + 0.12, col=inn[1], holes=[(3.4, 4.5, 0, 2.1)], frame=0xf2eee2, bev=0)
    bed(S, -4.6, -3.4, 0, 1.7, inn[2], y=Y); cabinet(S, -6.0, 2.0, 2.6, 90, 0xe7e2d6, 0x8a5f3e, 2.0, 0.6, Y, 3, 'wood'); rug(S, -3.4, 0.6, 2.4, 1.8, (inn[3], 0xe9dfc6), 0, Y, 2); table(S, -2.0, 3.9, 1.3, 0.6, 0.74, 0, 0x8a5f3e, y=Y); chair(S, -2.0, 3.2, 0, inn[2], y=Y)
    bed(S, 0.0, -3.4, 0, 1.0, inn[3], 0xf0ece0, Y); bookcase(S, 3.0, -4.45, 0, 1.4, 1.4, seed + 9, 0xe7e2d6, Y); [S.box(1.4 + q.uniform(-0.8, 1.4), -1.8 + q.uniform(-1.0, 1.0), 0.3, 0.3, 0.3, Y, 'vinyl', (0xc8443c, 0x2f6fb0, 0xe5b93c, 0x4f9a5a)[i % 4], 0.03, i * 20, bottom=False) for i in range(8)]
    S.box(1.6, 2.6, 5.2, 4.0, 0.012, Y, 'tile', 0xe9eef0, 0, bottom=False); S.box(-0.4, 3.0, 0.9, 1.9, 0.55, Y, 'paint', 0xf4f4f0, 0.08, solid=True, bottom=False); cabinet(S, 2.0, 4.3, 1.4, 180, inn[5], 0xe9eef0, 0.85, 0.5, Y); S.box(3.6, 1.0, 0.45, 0.6, 0.42, Y, 'paint', 0xf4f4f0, 0.06, solid=True, bottom=False)
    for x, z in ((-3.6, 0), (1.4, -2.4), (1.4, 2.6)): lampc(S, x, z, F + 0.1 + shell_h, 0.8, 0.8, 140, 0xffeccc, 1.5)
    C = F + 0.1 + shell_h; S.box(0, 0, w_ - 0.6, d_ - 0.6, 0.06, C - 0.02, 'plaster', 0xf2efe6, 0, top=False, sides='', bottom=True); S.block(0, 0, w_, d_, 0.2, C)
    for a, b, c, e in ((0, d_ / 2 + 0.02, w_ + 0.16, 0.12), (0, -d_ / 2 - 0.02, w_ + 0.16, 0.12), (w_ / 2 + 0.02, 0, 0.12, d_ + 0.08), (-w_ / 2 - 0.02, 0, 0.12, d_ + 0.08)): S.box(a, b, c, e, 0.3, F - 0.1, 'wood', 0xf2eee2, 0.02, bottom=True)
    S.box(0, d_ / 2 - 0.16, w_ - 0.7, 0.04, 0.34, F - 0.24, 'plaster', 0xf0ece2, 0, bottom=True); S.box(0, -d_ / 2 + 0.16, w_ - 0.7, 0.04, 0.34, F - 0.24, 'plaster', 0xf0ece2, 0, bottom=True)
    # roof
    ov, rz = 0.7, 2.6; Lx = w_ / 2 + ov
    for e in (-1, 1): S.grid([[(-Lx + 2 * Lx * i / 10, C + 0.15 - 0.3 * (1 - t) + rz * t, e * (d_ / 2 + ov) * (1 - t)) for i in range(11)] for t in (0, 0.5, 1)], 'shingle', roofc, out=(0, 1, 0)); S.grid([[(-Lx + 2 * Lx * i / 4, C + 0.0 - 0.3 * (1 - t) + rz * t, e * (d_ / 2 + ov) * (1 - t)) for i in range(5)] for t in (0, 1)], 'wood', 0xf0ece0, out=(0, -1, 0), dens=0.3); T = [(e * w_ / 2, C, -d_ / 2), (e * w_ / 2, C, d_ / 2), (e * w_ / 2, C + rz - 0.1, 0)]; S.face(mat, T[::-1] if e > 0 else T, out)
    S.box(-3.5, -1.8, 0.9, 0.9, 2.6, C + 0.8, 'brick', BRK, 0.02, bottom=False); S.block(0, 0, w_, d_ * 0.5, 1.6, C + 0.2); S.block(0, 0, w_ + 1, 1.6, rz, C)
    S.box(0, 5.9, 3.2, 1.8, 0.12, 0, 'wood', 0x9a6a42, 0.02, solid=True, bottom=False); S.box(0, 5.9, 3.4, 2.0, 0.14, 2.5, 'shingle', roofc, 0.03, solid=True); [S.box(e * 1.45, 6.6, 0.14, 0.14, 2.4, 0.12, 'wood', 0xf0ece0, 0.02, solid=True, bottom=False) for e in (-1, 1)]
def fnc(p, q_, col=0xf0ece0, h=1.0):
    L = math.dist(p, q_); u = ((q_[0] - p[0]) / L, (q_[1] - p[1]) / L); r = rotd(*u); n = round(L / 0.32); S.block((p[0] + q_[0]) / 2, (p[1] + q_[1]) / 2, L, 0.12, h, 0, r)
    for y in (0.28, h - 0.25): S.box((p[0] + q_[0]) / 2, (p[1] + q_[1]) / 2, L, 0.05, 0.08, y, 'wood', shade(col, -0.05), 0.008, r)
    for i in range(n): t = (i + 0.5) / n * L; S.box(p[0] + u[0] * t, p[1] + u[1] * t, 0.17, 0.035, h - (0.06 if i % 2 else 0), 0, 'wood', col, 0.01, r, bottom=False, dens=0.4)
with place(S, 19, 36.6, 180): house(0x8c4a3a, 0xe8d9b4, (0xf1e6cc, 0xd9c49a, 0x4f7f8c, 0xc98a4a, 0xd9e0dc, 0x6f9a8a, 0xe6d0b0), 11)
with place(S, 38, 36.6, 180): house(0x4a5666, 0x8fa9b5, (0xe6ebea, 0xb9c7c4, 0xa8553d, 0x5f7a8c, 0xe4dccb, 0xc9b088, 0xbfd0d6), 23)
fnc((9.4, 27.4), (17, 27.4)); fnc((21, 27.4), (36, 27.4)); fnc((40, 27.4), (47.4, 27.4)); fnc((28.5, 27.6), (28.5, 49.6)); fnc((9.2, 27.6), (9.2, 49.6)); fnc((47.6, 27.6), (47.6, 49.6))
for x, z, k in ((17.4, 46.8, 1), (26.2, 47.2, 4), (31.0, 46.8, 7), (45.2, 47.4, 10), (11.4, 30.6, 2)): tree(S, x, z, 5.6, k + 20, ((0x5fae4a, 0x72bf56, 0x4f9b41), (0xc9782f, 0xdb9440, 0xb8622a))[k % 2])
flowers(S, 14.0, 29.4, 4.0, 0.9, 11); flowers(S, 24.0, 29.4, 4.0, 0.9, 12, (0xe7e2d8, 0xd87fa0, 0xb06ac0)); flowers(S, 33.4, 29.4, 4.0, 0.9, 13); flowers(S, 43.4, 29.4, 4.0, 0.9, 14, (0xf0c04a, 0xe58a3c))
hedge(S, 19, 50.2, 18, 1.0, 1.9, seed=71); hedge(S, 38, 50.2, 18, 1.0, 1.9, seed=72); bench(S, 25.6, 41, 270); table(S, 42.8, 46.0, 1.8, 0.9, 0.74, 0, 0x9a6a42, 0x9a6a42); [bench(S, 42.8, 46.0 + e * 0.9, 90 + 90 * e, 1.8) for e in (-1, 1)]
with place(S, 11.6, 45.4, 90): S.box(0, 0, 3.0, 2.6, 2.1, 0, 'wood', 0x9c3b38, 0.03, bottom=False); S.box(0, 1.32, 1.1, 0.05, 1.8, 0.05, 'wood', 0xf0ece0, 0.01); S.block(0, 0, 3.0, 2.6, 2.1); [S.face('shingle', p_, 0x4a4038) for p_ in ([(-1.7, 1.95, 1.6), (1.7, 1.95, 1.6), (1.7, 3.0, 0), (-1.7, 3.0, 0)], [(1.7, 1.95, -1.6), (-1.7, 1.95, -1.6), (-1.7, 3.0, 0), (1.7, 3.0, 0)])]; [S.face('wood', p_, 0x9c3b38) for p_ in ([(1.5, 2.05, 1.3), (1.5, 2.05, -1.3), (1.5, 2.95, 0)], [(-1.5, 2.05, -1.3), (-1.5, 2.05, 1.3), (-1.5, 2.95, 0)])]   # garden shed
# ------------------------------------------------ container yard
road(56, 30, 13, 41)
for x, z, c, r_, y in ((52.6, 13.0, 0xa84f3a, 90, 0), (52.6, 19.4, 0x3f6f8c, 90, 0), (52.6, 13.2, 0xd9a13c, 90, 2.6), (59.8, 14.0, 0x4a7a56, 90, 0), (59.8, 20.6, 0xc9c4b6, 90, 0), (59.8, 20.4, 0xa84f3a, 90, 2.6), (59.8, 34.0, 0x3f6f8c, 90, 0), (52.6, 33.0, 0xd9a13c, 90, 0), (52.6, 39.6, 0x5f646c, 90, 0), (56.4, 47.4, 0x4a7a56, 0, 0), (56.2, 47.2, 0xc9c4b6, 0, 2.6)): container(S, x, z, c, r_, y)
for i in range(9): crate(S, 58.6 + (i % 3) * 1.25, 26.2 + (i // 3) * 1.25, 1.15, 0, q.uniform(-8, 8), [0xba8f5e, 0xa87a4c][i % 2]); 
crate(S, 59.2, 26.8, 1.1, 1.18, 14); crate(S, 60.6, 27.8, 1.1, 1.18, -9)
for i in range(7): barrel(S, 51.6 + (i % 3) * 0.98, 26.4 + (i // 3) * 0.95, (0x3a6a92, 0xb0452f, 0x4d7f52, 0xd9a13c)[i % 4])
[pallet(S, 58.8, 40.4 + i * 1.6, 0, 0, 3 + i * 2) for i in range(2)]; [cone(S, 55 + 0.8 * i, 10.2) for i in range(4)]; lamp_post(S, 56, 24, 6, -1, 0)
# ------------------------------------------------ street market on the west road and street things
for i, (x, c, k) in enumerate(((-27, (0xb23a34, 0xf1ece0), 0), (-31.4, (0x2f6f9c, 0xf1ece0), 2), (-35.8, (0x4f8a4f, 0xf1ece0), 5), (-52, (0xd9a13c, 0xf1ece0), 1))):
    with place(S, x, 6.9, 180, 0.12):
        S.box(0, 0, 3.4, 1.1, 0.8, 0, 'wood', 0x8a5f3e, 0.02, solid=True, bottom=False); awning(S, 0, -0.7, 3.6, 2.5, 0, c, 1.6, 9); [S.box(u, v, 0.08, 0.08, 2.4, 0, 'wood', 0x6b452a, 0.01, bottom=False) for u in (-1.7, 1.7) for v in (-0.7, 0.62)]
        for b in range(4): cc = fr[(k + b) % 6] if i != 1 else 0xc9ced6; [S.ball(-1.25 + b * 0.84 + (u - 1) * 0.22, 0.88, -0.3 + v * 0.24, 0.115, 7, 5, 'paint', shade(cc, q.uniform(-0.1, 0.1)), y_min=-0.3, dens=0.25) for u in range(3) for v in range(4)]
for x, z, r, c, k in ((22, -2.9, 0, 0x3d6f9c, 'car'), (31, 2.9, 180, 0xd9d6cc, 'van'), (44, -2.9, 0, 0xb63a34, 'car'), (-20, 2.9, 180, 0x4a7a56, 'car'), (-46, -2.9, 0, 0x8a4f9c, 'car'), (-58, 2.9, 180, 0xd9a13c, 'van'), (2.9, 20, 90, 0xc8c3b6, 'car'), (-2.9, 34, 270, 0x3a4048, 'car'), (2.9, -24, 90, 0xb0694a, 'van'), (-2.9, -40, 270, 0x6f9a8a, 'car')): car(S, x, z, r, c, 0.02, k)
def bus(x, z, rot, col, tr):
    with place(S, x, z, rot, 0.02):
        S.box(0, 0, 10, 2.5, 2.5, 0.42, 'metal', col, 0.16); S.box(0, 0, 9.7, 2.54, 0.35, 0.95, 'metal', tr, 0.02); S.box(0, 0, 9.4, 2.53, 0.85, 1.65, 'metal', 0x2c3b48, 0.04); [S.box(-4.0 + i * 1.6, 0, 0.12, 2.56, 0.9, 1.62, 'metal', col, 0.01) for i in range(6)]; S.box(5.0, 0, 0.06, 2.2, 1.2, 1.3, 'metal', 0x2c3b48, 0.03); S.box(0, 0, 9.2, 2.1, 0.12, 2.92, 'metal', shade(col, 0.3), 0.04)
        [S.tube([(u, 0.45, v * 0.9), (u, 0.45, v * 1.28)], 0.45, 16, 'rubber', 0x1f2227) for u in (-3.2, 3.2) for v in (-1, 1)]; [S.box(5.0, v, 0.08, 0.36, 0.2, 0.75, 'light', 0xfff3d4, 0, glow=0.8) for v in (-0.85, 0.85)]; S.block(0, 0, 10, 2.5, 3.0)
bus(-57.4, -1.6, 180, 0xb63a34, 0xf1ece0); bus(56.6, 1.6, 0, 0x3d6f9c, 0xf1ece0); bus(1.6, 47, 90, 0xd9a13c, 0x2d3138); bus(-1.6, -47, 270, 0x4a7a56, 0xf1ece0)
for x, z in ((-16, 8.6), (-40, 8.8), (16, -7.4), (40, -7.4), (-16, -7.4), (-50, -7.4), (24.6, 7.2), (54, 7.4)): lamp_post(S, x, z, 5.4, 0, -1 if z > 0 else 1)
for x, z, r in ((14, -7.4, 0), (28, -7.4, 0), (-22, -7.4, 0), (-8.0, 26, 90), (8.0, 22, 270), (7.6, -28, 270), (-7.6, -24, 90)): bench(S, x, z, r, y=0.12)
for i, (x, z) in enumerate(((11.6, -7.2), (33, -7.0), (56, -7.0), (-10.4, -7.0), (-28, -7.0), (-60.6, -7.0), (-7.4, 12), (7.4, 26.4), (-7.4, 42), (7.4, 44), (-7.4, -34), (7.4, -14), (7.4, -42)))  : S.box(x, z, 1.3, 1.3, 0.05, 0.12, 'dirt', 0x5f4632, 0, bottom=False); tree(S, x, z, 4.8 + 0.4 * (i % 3), i + 60, ((0xc9782f, 0xdb9440, 0xb8622a), (0x5fae4a, 0x72bf56, 0x4f9b41), (0xb8452f, 0xcc5f3c, 0xa03a28))[i % 3], y=0.12)
def bin_(x, z, c=0x3f6f4a): S.lathe(x, z, [(0.26, 0.12), (0.3, 0.9), (0.33, 0.92), (0.3, 1.0), (0.1, 1.06)], 14, 'metal', c, solid=(0.3, 0.1, 1.05))
def post_(x, z): S.lathe(x, z, [(0.26, 0.12), (0.24, 0.2), (0.24, 1.3), (0.3, 1.36), (0.28, 1.46), (0, 1.54)], 16, 'metal', 0xb63a34, solid=(0.26, 0.1, 1.5))
def hyd(x, z): S.lathe(x, z, [(0.17, 0.12), (0.17, 0.18), (0.11, 0.2), (0.11, 0.6), (0.14, 0.62), (0.12, 0.74), (0, 0.8)], 12, 'metal', 0xc8443c, solid=(0.14, 0.1, 0.8)); S.tube([(x - 0.2, 0.5, z), (x + 0.2, 0.5, z)], 0.055, 8, 'metal', 0xc8443c)
[bin_(*p) for p in ((12.4, 7.0), (27, 7.0), (-24, 7.2), (-12, -7.2), (36, -7.4), (-7.2, 20), (7.2, -20))]; [post_(*p) for p in ((25.6, 7.0), (-13, 7.0), (18, -7.4))]; [hyd(*p) for p in ((10.0, 5.8), (-9.6, -5.8), (47, -5.8), (-33, 5.8))]
with place(S, 34, -7.2, 0, 0.12):   # bus stop
    S.box(0, -0.7, 3.6, 0.05, 2.2, 0.1, 'glass', 0xbcd8e4, 0); S.block(0, -0.7, 3.6, 0.1, 2.3); S.box(0, -0.1, 4.0, 1.6, 0.1, 2.35, 'metal', 0x3a4049, 0.03, solid=True); [S.box(u, v, 0.08, 0.08, 2.35, 0, 'metal', 0x3a4049, 0.01, bottom=False) for u in (-1.8, 1.8) for v in (-0.7, 0.5)]; bench(S, 0, -0.35, 0, 2.2, 0xb98a5c)
# ------------------------------------------------ house rows all around, so the town never just ends
CW = [0xb0694a, 0xd9c9a4, 0x8fa9b5, 0xa8553d, 0xc9b088, 0x7f8f84, 0xcf9a7a, 0xe3dccb]
def rowof(p, q_, seed):
    r = np.random.default_rng(seed); L = math.dist(p, q_); u = ((q_[0] - p[0]) / L, (q_[1] - p[1]) / L); s0 = 0; i = 0
    while s0 < L - 0.1:
        w = min(r.uniform(9, 14), L - s0); w = L - s0 if L - s0 - w < 6 else w; h = r.uniform(8.5, 14.5); c = CW[(seed * 3 + i * 5) % 8]; facade(S, (p[0] + u[0] * s0, p[1] + u[1] * s0), (p[0] + u[0] * (s0 + w), p[1] + u[1] * (s0 + w)), h, c, ('win', 'win2')[i % 2], 3.6, 2.5, 3.0, 1.25, 1.7, ('brick', 'plaster')[i % 2], base=shade(c, -0.25)); s0 += w; i += 1
S.dens = 0.45; rowof((-64, -51.9), (64, -51.9), 1); rowof((64, 51.9), (-64, 51.9), 2); rowof((-63.9, 52), (-63.9, -52), 3); rowof((63.9, -52), (63.9, 52), 4)
S.dens = 0.1; S.ring(0, 0, -0.08, 60, 260, 40, 'grass', shade(GRS, -0.08), dens=0.04); S.layer = 'far'; towers(S, 5, 34, 100, 160, (0xb9c4cf, 0xa9b6c4, 0xc7cdd2, 0x9fb0bf), 18, 52); [hill(S, 230 * math.cos(a), 230 * math.sin(a), q.uniform(50, 80), q.uniform(24, 46), mixc(0x86b08a, 0xa9c4d6, q.random()), i) for i, a in enumerate(np.linspace(0, 6.1, 16))]; S.layer = 'main'
S.lamp('sun', (0, 40, 0), 3.0, 0xffedd2, dir=(-0.55, -1, -0.62), angle=1.0)
if __name__ == '__main__':
    import time; print('charts', len(S.charts), 'boxes', len(S.boxes), 'hulls', len(S.hulls), 'tris', sum(len(p[0]) - 2 for c in S.charts for p in c['polys']), flush=True)
    if 'dry' not in sys.argv: run(S, (0x6fa8e6, 0xf3ece0, 1.15), SPP, 4)
