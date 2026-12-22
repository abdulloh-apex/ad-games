"""OBSIDIAN PEAK: six-sided basalt columns rising out of a lava lake. A stepped mesa with standing stones in the middle, two high shelves east and west, lava moats with stepping columns between them."""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *; import art
Q = dict(a.split('=') for a in sys.argv[1:] if '=' in a); LM, SPP = int(Q.get('lm', 2048)), int(Q.get('spp', 64))
S = Stage('obsidian', LM); S.dens = 1.0
S.image('ad', art.ad(320))
R = 1.6; DX, DZ = math.sqrt(3) * R, 1.5 * R
STONE = [0x646775, 0x737685, 0x555866, 0x80838f, 0x5e6170, 0x8d9099]
def hsh(i, j, k=0):   # the same number for a column and its twin on the other side, so both teams get the same map
    a, b = (i, j) if (j, i) >= (0, 0) and (j > 0 or i >= 0) else (-i, -j); n = (a * 73856093) ^ (b * 19349663) ^ (k * 83492791); n = (n ^ (n >> 13)) * 1274126177 & 0xffffffff; return ((n ^ (n >> 16)) & 0xffff) / 65535
def pos(i, j): return (i + (j % 2) * 0.5 - (0 if j % 2 == 0 else 0)) * DX, j * DZ
def canon(x, z): return (x, z) if (z > 0.01 or (abs(z) < 0.02 and x >= 0)) else (-x, -z)
def H(x, z):
    """height of the column at (x,z); 0 = lava. Written for one half, the other half is the same turned round"""
    x, z = canon(x, z); r = math.hypot(x, z); a = math.degrees(math.atan2(z, x)); j = hsh(round(x * 10), round(z * 10)); s = lambda v: round(v / 0.4) * 0.4
    if max(abs(x) - 26.5, abs(z) - 24.2) > 0: return -1   # the rim, built separately
    if r < 2.2: return 2.0
    if r < 5.0: return 1.6
    if r < 7.6: return s(1.2 - 0.4 * (j > 0.55))
    if r < 9.6: return 0.8 if j > 0.35 else 0.4
    # spawn shelf
    if abs(x) < 7.4 and z > 17.6: return 0.4
    # path from the spawn to the middle: three wide columns, zig-zag
    if abs(x - 1.2 * math.sin(z * 0.6)) < 2.9 and 9 < z < 18: return 0.4 if j < 0.7 else 0.8
    # east and west shelves: three steps up, a wall of columns toward the middle
    if x > 16.5 and abs(z) < 9.2: return s(2.4 if x > 20.2 and abs(z) < 6.6 else 1.6 if abs(z) < 7.6 else 0.8)
    if x < -16.5 and z < 9.2: return s(2.4 if x < -20.2 and z < 6.6 else 1.6 if z < 7.6 else 0.8)
    if abs(x) > 13.4 and z < 11.2: return 0.8 if j > 0.45 else 0.4
    # bridges to the shelves: single columns with lava between them
    if abs(z) < 2.6 and abs(x) >= 9.6: return 0.8 if j > 0.5 else 0.4
    # corner islands
    if math.hypot(x - 14.5, z - 16.5) < 5.2 or math.hypot(x + 14.5, z - 16.5) < 5.2: return 0.4 if j < 0.6 else 0.8
    if 10.2 < abs(x) < 23 and 9.8 < z < 13.4: return 0.4 if j < 0.72 else 0
    if 7.0 < abs(x) < 11.6 and 14.5 < z < 20.5: return 0.4 if j < 0.8 else 0
    if j > 0.86: return 0.4
    return 0
EXTRA = []   # cover: (x, z, height above the ground)
for x, z, h in ((4.3, 13.9, 1.6), (-5.6, 12.0, 1.6), (13.2, 16.6, 2.0), (16.0, 14.4, 1.2), (-13.6, 18.8, 2.0), (-16.4, 14.6, 1.2), (6.9, 6.2, 1.6), (-7.2, 5.2, 1.2), (17.6, 4.4, 1.6), (-17.6, 3.6, 1.6), (22.0, 9.6, 1.6), (-21.6, 10.4, 1.6), (9.4, 18.2, 1.6), (-9.2, 17.4, 1.2), (12.6, 1.2, 1.2)): EXTRA += [(x, z, h), (-x, -z, h)]
cells = []
for j in range(-11, 12):
    for i in range(-11, 12):
        x, z = pos(i, j)
        if j % 2: x = (i + 0.5) * DX
        cells.append((x, z))
hexa = lambda x, z, r: [(x + r * math.sin(math.radians(60 * k)), z + r * math.cos(math.radians(60 * k))) for k in range(6)]
def column(x, z, h, y0=-0.5, k=0, solid=True, dens=None):
    v = hsh(round(canon(x, z)[0] * 10), round(canon(x, z)[1] * 10), 5 + k); c = STONE[int(v * 5.99)]; t = 0.02 * (hsh(round(x * 7), round(z * 9), 3) - 0.5)
    S.prism(hexa(x, z, R * 0.985), y0, h, 'stone', c, 0.1, bottom=False, dens=dens)
    if solid: S.hull(hexa(x, z, R), y0, h)
done = {}
for x, z in cells:
    h = H(x, z)
    if h <= 0: continue
    ex = max([e[2] for e in EXTRA if math.hypot(e[0] - x, e[1] - z) < R * 0.87] or [0]); h += ex; done[(round(x, 2), round(z, 2))] = h; column(x, z, h)
for k in (1, -1): S.decal('ad', (0, done.get((0.0, 19.2 * k), 0.4), 19.2 * k), 1.35, up=(0, 0, -k), off=0.012, col=0x0a0a0c)   # a small black AD on the stone in front of you
# the rim: columns that climb outward, a natural wall
S.dens = 0.55
for j in range(-15, 16):
    for i in range(-15, 16):
        x = (i + (0.5 if j % 2 else 0)) * DX; z = j * DZ; d = max(abs(x) - 26.5, abs(z) - 24.2)
        if d <= 0 or d > 9.5: continue
        v = hsh(round(canon(x, z)[0] * 10), round(canon(x, z)[1] * 10), 2)
        if d > 6 and v > 0.7: continue
        h = 3.4 + d * 0.75 + v * 3.0; column(x, z, h, solid=False, dens=0.75 if d < 3 else 0.35)
for a, b, c, d in ((0, 25.4, 60, 2), (0, -25.4, 60, 2), (27.6, 0, 2, 60), (-27.6, 0, 2, 60)): S.block(a, b, c, d, 12)
# standing stones: four-sided, narrowing to the top
S.dens = 1.0
def obelisk(x, z, w, h, y, rot, c=0x4e5160):
    S.box(x, z, w * 1.35, w * 1.35, 0.4, y, 'stone', shade(c, 0.12), 0.06, rot, bottom=False); S.box(x, z, w, w, h, y + 0.35, 'stone', c, 0.07, rot, bottom=False, taper=w * 0.1); S.block(x, z, w * 1.05, w * 1.05, h + 0.35, y, rot)
    a = math.radians(rot); 
    for k in range(4):   # a glowing rune cut into every side
        t = a + k * math.pi / 2; n = V(math.sin(t), 0, math.cos(t)); u = V(math.cos(t), 0, -math.sin(t)); C0 = V(x, y + 0.35 + min(2.4, h * 0.45), z) + n * (w / 2 - w * 0.1 * min(2.4, h * 0.45) / h + 0.02); s_ = w * 0.2
        for p in ([(0, 1.6), (0.7, 0.5), (0, -0.6), (-0.7, 0.5)],): q = [tuple(C0 + u * px * s_ + V(0, py * s_, 0)) for px, py in p]; i_ = [tuple(C0 + n * 0.004 + u * px * s_ * 0.55 + V(0, (py - 0.5) * s_ * 0.55 + 0.5 * s_, 0)) for px, py in p]; S.face('light', q[::-1], 0xff7a1e, glow=2.6); S.face('stone', i_[::-1], c)
for x, z, w, h, rot in ((3.3, 2.6, 1.2, 6.8, 20), (-3.3, -2.6, 1.2, 6.8, 20), (3.4, -2.8, 1.1, 5.2, -24), (-3.4, 2.8, 1.1, 5.2, -24)): obelisk(x, z, w, h, 1.6, rot)
for k in (1, -1): obelisk(23.6 * k, 2.8 * k, 1.5, 9.0, 2.4, 12); obelisk(22.4 * k, -5.0 * k, 1.1, 5.6, 2.4, -18); obelisk(-15.4 * k, 20.6 * k, 1.2, 6.4, 0.4, 30); obelisk(5.6 * k, 22.0 * k, 1.0, 4.4, 0.4, -10); obelisk(-5.8 * k, 22.2 * k, 1.0, 4.4, 0.4, 14)
# an ember bowl on the very top
S.cyl(0, 0, 0.95, 0.55, 2.0, 6, r1=1.15, mat='stone', col=0x6a6772, bev=0.05, smooth=False, bottom=False); S.cyl(0, 0, 0.86, 0.02, 2.55, 6, mat='light', col=0xff9a2e, bev=0, glow=4.5, smooth=False); S.hull(hexa(0, 0, 1.1), 2.0, 2.6)
r_ = np.random.default_rng(4)
for i in range(7): a = r_.uniform(0, 6.28); d = r_.uniform(0, 0.55); S.ball(d * math.cos(a), 2.6, d * math.sin(a), r_.uniform(.14, .24), 6, 4, 'stone', 0x2c2a33, .7, jitter=.2, flat=True)
# loose rocks and glowing cracks
for (x, z), h in list(done.items()):
    v = hsh(round(canon(x, z)[0] * 10), round(canon(x, z)[1] * 10), 9)
    if v > 0.86 and h < 1.3:
        a = v * 97; S.ball(x + .6 * math.cos(a), h + 0.12, z + .6 * math.sin(a), 0.2 + 0.25 * (v - .86) / .14, 7, 5, 'stone', 0x6a6772, .7, jitter=.2, flat=True)
# lava lake
S.ring(0, 0, 0.0, 0.001, 46, 40, 'lava', 0xff7a1e); S.ring(0, 0, 0.0, 46, 420, 40, 'lava', 0xff7a1e)
# far away: a smoking volcano and black ridges
S.layer = 'far'; q = np.random.default_rng(3)
P = [[(0 + r * math.cos(t) * (1 + .05 * math.sin(5 * t)), y, -250 + r * math.sin(t) * (1 + .04 * math.cos(4 * t))) for t in np.linspace(0, 2 * math.pi, 33)] for r, y in ((120, -4), (84, 26), (54, 58), (34, 88), (22, 108), (15, 104))]; S.grid(P, 'light', 0x7a3a24, flat=True, out=(0, 1, 0))
for a0 in (1.1, 1.6, 2.2):   # lava running down its side
    G_ = []
    for r, y in ((119, -3), (84, 27), (54, 59), (34, 89), (22, 109)): w = 0.035 + 0.02 * math.sin(r); aa = a0 + 0.05 * math.sin(r * 0.1); G_.append([((r + 0.8) * math.cos(t), y + 0.8, -250 + (r + 0.8) * math.sin(t)) for t in (aa - w, aa + w)])
    S.grid(G_, 'light', 0xffa030, glow=2.0, out=(0, 1, 1))
for i in range(26):
    a = 2 * math.pi * i / 26 + q.uniform(-.1, .1); d = q.uniform(120, 210)
    if abs(math.degrees(a) % 360 - 270) < 26: continue
    c = mixc(0x5a2c22, 0x8a4a2c, min(1, (d - 120) / 90)); S.ball(d * math.cos(a), -3, d * math.sin(a), q.uniform(16, 34), 8, 5, 'light', c, q.uniform(.6, 1.5), jitter=.22, flat=True)
S.layer = 'main'
S.lamp('sun', (0, 30, 0), 3.6, 0xffe2c0, dir=(-0.62, -1, 0.5), angle=1.6)
if __name__ == '__main__':
    layout(S); light, sc = bake(S, (0xb9b4d4, 0xffc48a, 1.0), SPP, 4); np.save('/tmp/obsidian_light.npy', light); save_def(S, finish(S, denoise(light)))
