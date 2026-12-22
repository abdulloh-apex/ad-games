"""TIDAL PARK: a blown-up water park floating on a warm sea. A bouncy keep in the middle, two slide towers, curved walls and tube hurdles, inside a ring of floats."""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *; import art
Q = dict(a.split('=') for a in sys.argv[1:] if '=' in a); LM, SPP = int(Q.get('lm', 2048)), int(Q.get('spp', 64))
S = Stage('tidal', LM); S.dens = 1.0
S.image('ad', art.ad(384))
RED, BLUE, YEL, GRN, WHITE, DARK = 0xe2403a, 0x3f63e8, 0xffcb1f, 0x35bf3c, 0xf5f6fa, 0x24262e
RR = 27.5   # the float ring
two = lambda f: (f(1), f(-1))   # the same thing on both sides, turned half way round, so it is fair

# ---------------------------------------------------------------- the sea: turquoise inside the ring, deeper outside
SEA_IN, SEA_MID, SEA_OUT = 0x35c3ea, 0x2aa6e2, 0x1b7fcf
def sea():
    rs = [0, 4, 8, 12, 16, 20, 24, 27.5, 31, 38, 50, 70, 110, 190, 420]; n = 48
    for i in range(len(rs) - 1):
        r0, r1 = rs[i], rs[i + 1]; c = SEA_IN if r1 <= 27.5 else mixc(SEA_MID, SEA_OUT, min(1, (r0 - 27) / 60)); S.ring(0, 0, 0.12, max(r0, 0.001), r1, n, 'water', c, dens=0.8 if r1 <= 31 else 0.25 if r1 < 60 else 0.05)
sea()
n = 60
for i in range(n):   # floats: orange and white, with a rope through them
    a0, a1 = 2 * math.pi * (i + 0.06) / n, 2 * math.pi * (i + 0.94) / n; P = [(RR * math.cos(a0 + (a1 - a0) * t), 0.26 + 0.03 * math.sin(i * 2.1), RR * math.sin(a0 + (a1 - a0) * t)) for t in np.linspace(0, 1, 5)]; c = (0xff8a1f, WHITE)[i % 2]
    d0, d1 = unit(V(*P[0]) - V(*P[1])), unit(V(*P[-1]) - V(*P[-2])); S.tube([tuple(V(*P[0]) + d0 * 0.16)] + P + [tuple(V(*P[-1]) + d1 * 0.16)], 0.34, 12, 'vinyl', c, dens=0.7)
S.tube([(RR * math.cos(a), 0.3, RR * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 61)[:-1]], 0.07, 6, 'fabric', 0x3a4a68, closed=True, dens=0.2)

# ---------------------------------------------------------------- the bouncy keep
S.dens = 1.25
KH = 1.2
for x, z, w, d, c in ((0, -4.4, 8.5, 2.8, YEL), (0, 4.4, 8.5, 2.8, YEL), (-4.4, 0, 2.8, 6.0, GRN), (4.4, 0, 2.8, 6.0, GRN)): S.puff(x, z, w, d, KH, 0, c, 0.3, 0.1, ribs=(5 if w > d else 2, 2 if w > d else 3), solid=False)
S.block(0, 0, 8.6, 11.5, KH); S.block(0, 0, 11.5, 8.6, KH)
S.box(0, 0, 6.1, 6.1, 0.5, KH - 0.34, 'vinyl', BLUE, 0.16); S.box(0, 0, 5.3, 5.3, 0.06, KH + 0.16, 'rubber', 0x20222a, 0.02); S.boxes.append([0, 0, 5.0, 5.0, KH + 0.24, 0, 'b'])
for i in range(6): t = -2.2 + i * 0.88; S.box(t, 0, 0.05, 5.1, 0.012, KH + 0.22, 'fabric', 0x3d414d, 0, bottom=False); S.box(0, t, 5.1, 0.05, 0.012, KH + 0.22, 'fabric', 0x3d414d, 0, bottom=False)
def flag(x, y, z, c, a):
    S.tube([(x, y, z), (x, y + 1.7, z)], 0.045, 6, 'metal', 0xe9ecf3); u = V(math.cos(a), 0, math.sin(a)); P = [[V(x, y + 1.62 - 0.72 * k + 0.36 * t * (k - 0.5) * 2, z) + u * (0.05 + 1.15 * t) + V(-u[2], 0, u[0]) * 0.1 * math.sin(t * 5) for k in (0, 0.5, 1)] for t in np.linspace(0, 1, 6)]; S.grid(P, 'fabric', c, double=True)
def tower(x, z, a):
    S.lathe(x, z, [(0.7, 0.0), (0.98, 0.1), (1.04, 0.5), (1.0, 1.2), (1.02, 2.4), (0.98, 3.6), (1.04, 4.4), (0.94, 4.62), (0.7, 4.7)], 22, 'vinyl', BLUE, solid=(0.98, 0, 4.8)); 
    for y in (1.25, 3.65): S.tube([(x + 1.0 * math.cos(t), y, z + 1.0 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 19)[:-1]], 0.07, 6, 'vinyl', shade(BLUE, -0.2), closed=True)
    S.lathe(x, z, [(0.95, 4.6), (1.32, 4.66), (1.36, 4.82), (1.16, 5.1), (0.76, 5.75), (0.36, 6.45), (0.1, 6.85), (0.0, 6.92)], 22, 'vinyl', RED); flag(x, 6.8, z, YEL if x * z > 0 else GRN, a)
for x, z, a in ((-5.25, -5.25, 0.6), (5.25, -5.25, -0.4), (5.25, 5.25, -0.8), (-5.25, 5.25, 0.3)): tower(x, z, a)
def arch(p, q, y0, rise, r, col, seg=15):
    p, q = V(*p), V(*q); P = [tuple(V(*(p + (q - p) * t), 0)[[0, 2, 1]] + V(0, y0 + rise * math.sin(math.pi * t), 0)) for t in np.linspace(0, 1, seg)]; S.tube(P, r, 14, 'vinyl', col, dens=0.9)
    for i in range(1, seg - 1, 2): c = V(*P[i]); t = unit(V(*P[i + 1]) - V(*P[i - 1])); u = unit(np.cross(t, V(0, 1, 0))); v = np.cross(t, u); S.tube([tuple(c + (r + 0.03) * (math.cos(a) * u + math.sin(a) * v)) for a in np.linspace(0, 2 * math.pi, 17)[:-1]], 0.05, 6, 'vinyl', shade(col, -0.16), closed=True, dens=0.9)
K = 5.25; arch((-K, -K), (K, -K), 3.7, 1.9, 0.44, GRN); arch((-K, K), (K, K), 3.7, 1.9, 0.44, GRN); arch((-K, -K), (-K, K), 3.4, 1.0, 0.44, YEL); arch((K, -K), (K, K), 3.4, 1.0, 0.44, YEL)
# side walls of the keep: cover for whoever holds the middle
for sx in (-1, 1): S.puff(sx * 5.0, 0, 1.1, 7.6, 1.5, KH - 0.05, (GRN, YEL)[sx > 0], 0.42, 0.06, ribs=(0, 6), solid=True)
def step(x, z, w, d, dir, h, c, y=0, lanes=4):
    """blown-up ramp: soft lanes with round side tubes"""
    ax = 'x' in dir; n = 9; k = -1 if dir[0] == '-' else 1; L = w if ax else d; Wd = d if ax else w; P = []
    for i in range(n):
        t = i / (n - 1); row = []
        for j in range(lanes * 4 + 1): q = j / (lanes * 4); v = (q - 0.5) * (Wd - 0.5); yy = y + h * t + 0.09 * (abs(math.sin(math.pi * q * lanes)) ** 0.6) - 0.05; a = (t - 0.5) * L * k; row.append((x + (a if ax else v), yy, z + (v if ax else a)))
        P.append(row)
    if np.cross(V(*P[0][-1]) - V(*P[0][0]), V(*P[-1][0]) - V(*P[0][0]))[1] < 0: P = P[::-1]   # the soft top always looks up
    S.grid(P, 'vinyl', c)
    for s_ in (-1, 1): v = s_ * (Wd / 2 - 0.12); f = lambda t, yy: (x + ((t - 0.5) * L * k if ax else v), yy, z + (v if ax else (t - 0.5) * L * k)); S.tube([f(0, y + 0.2), f(0.5, y + h / 2 + 0.24), f(1, y + h + 0.24)], 0.24, 10, 'vinyl', YEL if c != YEL else BLUE); S.face('vinyl', [f(0, y), f(1, y), f(1, y + h)][::1 if (s_ * k > 0) != ax else -1], shade(c, -0.12), double=True)
    a = (0.5) * L * k; e = Wd / 2; S.face('vinyl', [(x + (a if ax else u), yy, z + (u if ax else a)) for u, yy in ((-e, y), (e, y), (e, y + h), (-e, y + h))], shade(c, -0.12), double=True); S.ramps.append([round(q, 3) for q in (x, z, w, d, h, y)] + [dir])
step(0, 7.35, 4.6, 3.3, '-z', KH, RED); step(0, -7.35, 4.6, 3.3, '+z', KH, RED)

# ---------------------------------------------------------------- slide towers east and west: high ground, two ways up
S.dens = 1.1
for k in (1, -1):
    X = 19.0 * k; TH = 2.5
    for dz, c in ((-2.6, BLUE), (0, YEL), (2.6, BLUE)): S.puff(X, dz, 6.4, 2.6, TH, 0, c, 0.34, 0.08, ribs=(3, 0))
    S.block(X, 0, 6.3, 7.8, TH)
    step(X, 6.75 * k, 4.8, 5.7, '-z' if k > 0 else '+z', TH, RED, lanes=4)          # wide ramp
    for i, (h, c) in enumerate(((0.85, GRN), (1.7, YEL))): S.puff(X, -(6.1 - i * 1.55) * k - 0.0, 4.4, 1.55, h, 0, c, 0.26, 0.05, ribs=(3, 0), solid=True)   # stepping blocks
    S.puff(X - 2.75 * k, 0, 0.95, 5.6, 1.25, TH - 0.06, GRN, 0.4, 0.05, ribs=(0, 5), solid=True)   # wall that looks at the middle
    for dz in (-3.55, 3.55): S.lathe(X + 2.6 * k, dz, [(0.3, TH - 0.1), (0.44, TH), (0.44, TH + 2.6), (0.3, TH + 2.75), (0, TH + 2.8)], 14, 'vinyl', RED, solid=(0.42, TH, TH + 2.8))
    P = [(X + 2.6 * k, TH + 2.7 + 1.0 * math.sin(math.pi * t), -3.55 + 7.1 * t) for t in np.linspace(0, 1, 13)]; S.tube(P, 0.36, 12, 'vinyl', YEL); flag(X + 2.6 * k, TH + 3.95, 0, RED if k > 0 else BLUE, math.pi if k > 0 else 0)

# ---------------------------------------------------------------- curved walls, hurdles, donuts, mats
def curve(cx, cz, R_, a0, a1, h, c, th=1.15, n=7):
    A = np.radians(np.linspace(a0, a1, n + 1)); 
    prof = [(-0.5, 0.0), (-0.53, 0.15), (-0.54, 0.4), (-0.53, 0.66), (-0.49, 0.83), (-0.4, 0.94), (-0.24, 1.01), (0, 1.03), (0.24, 1.01), (0.4, 0.94), (0.49, 0.83), (0.53, 0.66), (0.54, 0.4), (0.53, 0.15), (0.5, 0.0)]; T = np.linspace(0, 1, n * 6 + 1); P = []
    for t in T:
        a = A[0] + (A[-1] - A[0]) * t; q = abs(math.sin(math.pi * t * n)) ** 0.55; row = [(cx + (R_ + u * th * (0.88 + 0.12 * q)) * math.cos(a), v * h * (0.965 + 0.035 * q), cz + (R_ + u * th * (0.88 + 0.12 * q)) * math.sin(a)) for u, v in prof]; P.append(row)
    S.grid(P[::-1], 'vinyl', c); 
    for a, sg in ((A[0], -1), (A[-1], 1)):
        tn = V(-math.sin(a), 0, math.cos(a)) * sg; rd = V(math.cos(a), 0, math.sin(a)); o = V(cx + R_ * math.cos(a), 0, cz + R_ * math.sin(a)); m = len(prof) // 2; G_ = []
        for i in range(m + 1):   # the round end of the tube wall: from the left edge to the right edge, with a belly
            (u0, v0), (u1, v1) = prof[i], prof[-1 - i]; G_.append([tuple(o + rd * ((u0 + (u1 - u0) * t) * th * 0.88) + V(0, (v0 + (v1 - v0) * t) * h * 0.965, 0) + tn * 0.3 * (1 - (2 * t - 1) ** 4) * (1 - (i / m) ** 5)) for t in np.linspace(0, 1, 8)])
        S.grid(G_, 'vinyl', shade(c, -0.05), out=tn)
    for i in range(n): a, b = A[i], A[i + 1]; S.hull([(cx + r * math.cos(t), cz + r * math.sin(t)) for r, t in ((R_ - th / 2, a), (R_ - th / 2, b), (R_ + th / 2, b), (R_ + th / 2, a))], 0, h)
for k in (1, -1):
    curve(0, 0, 12.2, 38 if k > 0 else 218, 76 if k > 0 else 256, 2.9, GRN); curve(0, 0, 12.2, 118 if k > 0 else 298, 142 if k > 0 else 322, 2.9, GRN)
    curve(9.5 * k, 19.2 * k, 3.2, 200 if k > 0 else 20, 330 if k > 0 else 150, 1.3, YEL, 1.0, 6); 
    for x, z, c, rot in ((-9.6 * k, 16.4 * k, RED, 24), (11.4 * k, -11.6 * k, RED, -40)):   # log rollers
        a = math.radians(rot); u = V(math.cos(a), 0, -math.sin(a)); L = 2.3; S.tube([tuple(V(x, 0.72, z) + u * t) for t in np.linspace(-L, L, 9)], 0.72, 16, 'vinyl', c)
        for e in (-1, 1): 
            o = V(x, 0.72, z) + u * L * e; v = V(-u[2], 0, u[0]); G_ = [[tuple(o + u * e * 0.3 * (1 - r ** 3) + (v * math.cos(q) + V(0, 1, 0) * math.sin(q)) * 0.72 * r) for q in np.linspace(0, 2 * math.pi, 17)] for r in (1, 0.8, 0.45, 0)]; S.grid(G_, 'vinyl', WHITE, out=u * e)
        for t in (-1.5, -0.5, 0.5, 1.5): S.tube([tuple(V(x, 0.72, z) + u * t + (v * math.cos(q) + V(0, 1, 0) * math.sin(q)) * 0.75) for q in np.linspace(0, 2 * math.pi, 17)[:-1]], 0.05, 6, 'vinyl', WHITE, closed=True, dens=0.8)
        S.block(x, z, 4.8, 1.25, 1.44, 0, rot)
    for x, z, c in ((-15.2 * k, 11.8 * k, YEL), (3.6 * k, 12.6 * k, BLUE), (-6.6 * k, -21.0 * k, RED)):   # swim rings to jump on
        for y, c2 in ((0.42, c), (1.04, WHITE)): S.tube([(x + 1.0 * math.cos(a), y, z + 1.0 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 21)[:-1]], 0.4, 12, 'vinyl', c2, closed=True)
        S.hull([(x + 1.32 * math.cos(math.pi * i / 5), z + 1.32 * math.sin(math.pi * i / 5)) for i in range(10)], 0, 1.4)
    S.puff(11.6 * k, 2.4 * k, 1.2, 4.6, 2.5, 0, BLUE, 0.42, 0.06, ribs=(0, 4), solid=True)
    for i, (h, c) in enumerate(((1.0, YEL), (2.0, RED))): S.puff(11.6 * k, (-1.4 - i * 1.7) * k, 1.6, 1.6, h, 0, c, 0.36, 0.08, solid=True)
    for x, z, w, d, h, c, rot in ((-20.8 * k, 8.4 * k, 3.6, 1.2, 1.35, GRN, 40), (-11.8 * k, 21.0 * k, 1.8, 1.8, 1.5, YEL, 20), (17.2 * k, 12.6 * k, 1.3, 3.2, 1.35, BLUE, -36), (7.8 * k, 12.9 * k, 1.5, 1.5, 1.2, GRN, 12), (-4.2 * k, 10.9 * k, 2.8, 1.1, 1.3, RED, -8)): S.puff(x, z, w, d, h, 0, c, 0.36, 0.07, ribs=(3 if w > d else 0, 3 if d > w else 0), rot=rot, solid=True)
    # spawn deck with stripes and a beach umbrella
    Z = 21.6 * k; S.puff(0, Z, 11, 4.6, 0.42, 0, BLUE if k > 0 else RED, 0.2, 0.05, ribs=(8, 0), solid=False); S.block(0, Z, 11, 4.6, 0.42); 
    for sx in (-1, 1): S.puff(sx * 4.9, Z - 0.2 * k, 1.1, 3.6, 1.35, 0.36, YEL, 0.4, 0.05, ribs=(0, 4), solid=True)
    S.box(0, Z - 2.15 * k, 8.4, 0.18, 0.03, 0.44, 'vinyl', WHITE, 0.0, bottom=False)
    # floating mats
    for x, z, c, r in ((-16.5 * k, -13.4 * k, YEL, 32), (13.2 * k, 17.2 * k, GRN, -28)): S.puff(x, z, 3.4, 2.2, 0.34, 0, c, 0.15, 0.03, ribs=(5, 0), rot=r, solid=True)
    a_ = math.radians(-28); S.decal('ad', (13.2 * k, 0.34, 17.2 * k), 1.7, up=(-math.sin(a_) * k, 0, -math.cos(a_) * k), off=0.055, col=0x0c0d10)   # a small black AD on the green mat
    # a monkey-bar frame
    for i in range(4): zz = (-15.6 - i * 1.3) * k; arch((-3.4, zz), (3.4, zz), 0.2, 3.3, 0.3, (RED, YEL)[i % 2], 13)
    for x in (-3.4, 3.4): S.tube([(x, 0.34, -14.9 * k), (x, 0.34, -20.2 * k)], 0.36, 10, 'vinyl', BLUE); S.block(x, -17.55 * k, 0.8, 5.4, 0.7)

# ---------------------------------------------------------------- small sand islands with palms, outside the ring
def palm(x, z, h, lean, seed, y=0.0, k=1.0):
    r = np.random.default_rng(seed); a = r.uniform(0, 6.28); P = [(x + lean * math.cos(a) * t ** 1.7, y + h * t, z + lean * math.sin(a) * t ** 1.7) for t in np.linspace(0, 1, 9)]
    for i in range(8): S.tube([P[i], P[i + 1]], 0.34 * k * (1.1 - 0.06 * i), 9, 'wood', (0xa4703f, 0x8d5d33)[i % 2], caps=True, r_end=0.27 * k * (1.1 - 0.06 * i), dens=0.4)
    tx, ty, tz = P[-1]
    for i in range(8):
        b = 2 * math.pi * i / 8 + r.uniform(-.2, .2); L = 3.3 * k * r.uniform(.9, 1.1); dr = r.uniform(1.1, 2.0) * k; u, v = V(math.cos(b), 0, math.sin(b)), V(-math.sin(b), 0, math.cos(b)); T = np.linspace(0, 1, 8)
        C0 = [V(tx, ty, tz) + u * L * t + V(0, 1.25 * k * t * (1 - t) * 1.5 - dr * t * t, 0) for t in T]; wd = [0.72 * k * math.sin(math.pi * min(1, .14 + t * .86)) ** .7 * (1 - .25 * t) + .03 for t in T]; S.grid([[c - v * q - V(0, .42 * q, 0), c, c + v * q - V(0, .42 * q, 0)] for c, q in zip(C0, wd)], 'leaf', (0x37b048, 0x49c455, 0x2f9e42)[i % 3], double=True, dens=0.4)
    for i in range(3): b = 2.1 * i; S.ball(tx + .28 * math.cos(b), ty - .28, tz + .28 * math.sin(b), .24 * k, 9, 6, 'wood', 0x7a4d2a, dens=0.4)
S.dens = 0.45
for i, (a, d, r) in enumerate(((22, 37, 4.4), (64, 41, 5.2), (108, 36, 3.8), (150, 40, 5.0), (201, 37, 4.4), (246, 42, 5.4), (292, 36, 4.0), (333, 41, 5.0))):
    x, z = d * math.cos(math.radians(a)), d * math.sin(math.radians(a)); sq = 0.8 + 0.1 * (i % 3); P = [[(x + r * rr * math.cos(t) * (1 + .08 * math.sin(3 * t + i)), y, z - r * rr * math.sin(t) * sq * (1 + .06 * math.cos(2 * t + i))) for t in np.linspace(0, 2 * math.pi, 25)] for rr, y in ((1.25, -0.2), (1.02, 0.16), (0.8, 0.5), (0.5, 0.78), (0.2, 0.9), (0.0, 0.92))]; S.grid(P, 'sand', 0xf0d79a)
    palm(x + 0.6, z - 0.4, 6.2 + (i % 3) * 0.8, 1.4, i, 0.6); 
    if i % 2: palm(x - 1.4, z + 0.9, 4.9, 1.7, i + 20, 0.5, 0.85)
    q = np.random.default_rng(i)
    for j in range(3): t = q.uniform(0, 6.28); S.ball(x + r * .75 * math.cos(t), 0.42, z + r * .7 * math.sin(t), q.uniform(.35, .7), 9, 6, 'stone', 0xa9adb5, .65, jitter=.16, flat=True)
# soft far islands on the horizon
S.layer = 'far'; q = np.random.default_rng(8)
for i in range(9):
    a = 2 * math.pi * i / 9 + q.uniform(-.2, .2); R_ = q.uniform(230, 330); w = q.uniform(28, 60); hh = q.uniform(9, 24); c = mixc(0x7fb9d6, 0xa5d3ea, q.random()); x, z = R_ * math.cos(a), R_ * math.sin(a); S.ball(x, -2, z, w, 12, 7, 'light', c, hh / w, jitter=.1, flat=False); S.ball(x + w * .6, -2, z + w * .3, w * .6, 10, 6, 'light', shade(c, .1), hh / w, jitter=.1)
S.layer = 'main'
S.lamp('sun', (0, 30, 0), 3.1, 0xfff0d6, dir=(-0.52, -1, 0.42), angle=1.0)
if __name__ == '__main__':
    layout(S); light, sc = bake(S, (0x86c2f8, 0xeef7ff, 1.25), SPP, 4); np.save('/tmp/tidal_light.npy', light); save_def(S, finish(S, denoise(light)))
