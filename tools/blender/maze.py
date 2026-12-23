"""MAZE VAULT: endless yellow office halls. Striped wallpaper, thick skirting, humming ceiling panels, a tall light well in the middle and small office rooms to hide in."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build import *
LM, SPP = args(); S = Stage('maze', LM); S.dens = 1.0
PAP, PLN, CAR, CEI, DKF, CREAM = 0xcbad50, 0xd9c17c, 0x8a7842, 0xcdbd86, 0x2a2416, 0xe9dcae
W, D, H = 46, 46, 4.4
S.image('ad', art.ad(384)); S.image('exit', art.sign(300, 120, 'EXIT', (90, 230, 130, 255), 0x12301d))
arw = art.Pic(200, 200); arw.poly([(100, 20), (170, 100), (125, 100), (125, 180), (75, 180), (75, 100), (30, 100)], (70, 58, 28, 220)); S.image('arr', arw.out())
for n, t in (('r3', 'ROOM 3'), ('r7', 'ROOM 7'), ('r9', 'ROOM 9')): S.image(n, art.label(t, 90, 0x4a3c1a, 'black', 10))
def plinth(x, z, w, d, rot=0, y=0): skirt(S, x, z, w, d, [(0.1, y), (0.1, y + 0.27), (0.075, y + 0.32), (0.055, y + 0.33), (0.055, y + 0.41), (0.03, y + 0.45), (0, y + 0.455)], rot, 'plaster', PLN)
def crown(x, z, w, d, rot=0): skirt(S, x, z, w, d, [(0, H - 0.17), (0.03, H - 0.165), (0.045, H - 0.1), (0.09, H - 0.03), (0.09, H)], rot, 'plaster', PLN)
def W_(p, q, holes=(), t=0.5, h=H):
    at, r = wall(S, p, q, h, t, 0, 'paper', PAP, holes, 0.0, frame=CREAM, fw=0.13); L = math.dist(p, q); x = 0
    for a, b, y0, y1 in list(sorted(holes)) + [(L, L, 0, 0)]:
        e = a if y0 < 0.05 else None
        if e is None: continue
        if e - x > 0.2: plinth(*at((x + e) / 2), e - x - 0.16 * (x > 0) - 0.16 * (e < L), t, r)
        x = b
    if h == H: crown(*at(L / 2), L, t, r)
def pil(x, z, s=2.2, rot=0): S.box(x, z, s, s, H, 0, 'paper', PAP, 0.03, rot, bottom=False, solid=True); plinth(x, z, s, s, rot); crown(x, z, s, s, rot)
def cab(x, z, rot=0, h=1.32, c=0x8f8c7c):   # filing cabinet
    S.box(x, z, 0.62, 0.7, h, 0, 'metal', c, 0.03, rot, bottom=False, solid=True); a = math.radians(rot)
    for i in range(3): yy = 0.08 + i * (h - 0.1) / 3; S.box(x + math.sin(a) * 0.36, z + math.cos(a) * 0.36, 0.54, 0.03, (h - 0.2) / 3, yy, 'metal', shade(c, 0.1), 0.012, rot); S.box(x + math.sin(a) * 0.385, z + math.cos(a) * 0.385, 0.2, 0.03, 0.035, yy + (h - 0.2) / 3 * 0.62, 'metal', 0x2e2c26, 0.01, rot)
def desk(x, z, rot=0):
    a = math.radians(rot); P = lambda u, v: (x + math.cos(a) * u + math.sin(a) * v, z - math.sin(a) * u + math.cos(a) * v)
    S.box(x, z, 2.1, 0.95, 0.08, 0.86, 'wood', 0x9a7443, 0.03, rot); S.block(x, z, 2.1, 0.95, 0.94, 0, rot)
    for u in (-0.8, 0.8): S.box(*P(u, 0), 0.42, 0.85, 0.86, 0, 'wood', 0x7f5f37, 0.02, rot, bottom=False)
    S.box(*P(0, -0.4), 1.3, 0.05, 0.6, 0.24, 'wood', 0x7f5f37, 0.01, rot); S.box(*P(0.35, -0.1), 0.62, 0.07, 0.42, 1.03, 'metal', 0x2b2b2c, 0.03, rot - 12); S.box(*P(0.35, -0.12), 0.2, 0.2, 0.09, 0.94, 'metal', 0x2b2b2c, 0.02, rot); S.box(*P(0.33, 0.26), 0.5, 0.17, 0.03, 0.94, 'paint', 0xd8d2bd, 0.01, rot); S.box(*P(-0.55, 0.1), 0.3, 0.42, 0.05, 0.94, 'paint', 0xf1ecda, 0.0, rot + 14)
def box_(x, z, s, h, rot=0, y=0, c=0xb98f56): S.box(x, z, s, s * 0.82, h, y, 'plaster', c, 0.015, rot, bottom=False, solid=True); S.box(x, z, s + 0.012, 0.09, h + 0.012, y, 'plaster', shade(c, 0.35), 0.0, rot, bottom=False); 
def cooler(x, z, rot=0): S.box(x, z, 0.42, 0.42, 1.05, 0, 'paint', 0xe9e4d2, 0.04, rot, bottom=False, solid=True); S.lathe(x, z, [(0.1, 1.05), (0.17, 1.12), (0.19, 1.2), (0.19, 1.5), (0.14, 1.56), (0, 1.57)], 16, 'gem', 0x7fb8d8)
def vend(x, z, rot=0, c=0xa8342c):
    a = math.radians(rot); f = lambda u, o: (x + math.cos(a) * u + math.sin(a) * o, z - math.sin(a) * u + math.cos(a) * o); S.box(x, z, 1.15, 0.85, 2.05, 0, 'metal', c, 0.05, rot, bottom=False, solid=True); S.box(*f(-0.14, 0.43), 0.72, 0.04, 1.3, 0.55, 'light', 0xffe9b8, 0, rot, glow=0.6)
    for i in range(4):
        S.box(*f(-0.14, 0.47), 0.7, 0.07, 0.03, 0.62 + i * 0.3, 'metal', 0x2b2b2c, 0, rot)
        for j in range(5): S.cyl(*f(-0.42 + j * 0.14, 0.475), 0.045, 0.17, 0.65 + i * 0.3, 8, mat='paint', col=[0xd84a3a, 0x3f7ed0, 0x4fa85a, 0xe2a52c, 0xe8e4d8][(i + j) % 5], bev=0)
    S.box(*f(0.4, 0.44), 0.16, 0.04, 0.3, 1.2, 'metal', 0x2b2b2c, 0.01, rot); S.box(*f(-0.14, 0.44), 0.6, 0.04, 0.2, 0.2, 'metal', 0x2b2b2c, 0.01, rot)
# ------------------------------------------------ floor, ceiling, outer walls
S.dens = 0.9; ground(S, W, D, 'fabric', CAR, 5.75, 0.0)
q = 4.6   # light well
S.dens = 0.7
for x0, x1, z0, z1 in ((-23, 23, q, 23), (-23, 23, -23, -q), (-23, -q, -q, q), (q, 23, -q, q)):
    nx, nz = max(1, round((x1 - x0) / 9)), max(1, round((z1 - z0) / 9))
    for i in range(nx):
        for j in range(nz): a, b, c, d = x0 + (x1 - x0) * i / nx, x0 + (x1 - x0) * (i + 1) / nx, z0 + (z1 - z0) * j / nz, z0 + (z1 - z0) * (j + 1) / nz; S.face('ceil', [(a, H, c), (b, H, c), (b, H, d), (a, H, d)], CEI)
    S.block((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0.4, H)
for s in (1, -1):
    S.face('paper', [(s * q, H, s * q), (s * q, H, -s * q), (s * q, 9.4, -s * q), (s * q, 9.4, s * q)][::-1] if True else [], PAP); S.face('paper', [(-s * q, H, s * q), (s * q, H, s * q), (s * q, 9.4, s * q), (-s * q, 9.4, s * q)][::-1], PAP); S.block(s * (q + 0.2), 0, 0.4, 2 * q, 5, H); S.block(0, s * (q + 0.2), 2 * q, 0.4, 5, H)
    S.box(s * q, 0, 0.3, 2 * q + 0.3, 0.3, H - 0.16, 'plaster', PLN, 0.06); S.box(0, s * q, 2 * q + 0.3, 0.3, 0.3, H - 0.16, 'plaster', PLN, 0.06)
S.block(0, 0, 10, 10, 0.4, 9.4); S.face('light', [(-q, 9.4, -q), (q, 9.4, -q), (q, 9.4, q), (-q, 9.4, q)], 0xfff0c2, glow=2.0)
for i in (-1.5, 0, 1.5): S.box(i * 1.53, 0, 0.14, 2 * q, 0.16, 9.24, 'metal', DKF, 0.0); S.box(0, i * 1.53, 2 * q, 0.14, 0.16, 9.24, 'metal', DKF, 0.0)
S.lamp('area', (0, 9.2, 0), 1500, 0xfff0c8, 8.4, 8.4)
S.dens = 0.9
for s in (1, -1):
    S.box(s * (W / 2 + 0.25), 0, 0.5, D + 1, H, 0, 'paper', PAP, 0.0, bottom=False); S.box(0, s * (D / 2 + 0.25), W, 0.5, H, 0, 'paper', PAP, 0.0, bottom=False)
    plinth(s * (W / 2 + 0.25), 0, 0.5, D); plinth(0, s * (D / 2 + 0.25), W, 0.5); crown(s * (W / 2 + 0.25), 0, 0.5, D); crown(0, s * (D / 2 + 0.25), W, 0.5)
fence(S, W, D, 6)
# ------------------------------------------------ the light well: planter and four thick pillars
S.lathe(0, 0, [(1.55, 0), (1.62, 0.08), (1.5, 0.2), (1.5, 0.78), (1.64, 0.86), (1.64, 1.0), (1.4, 1.0), (1.38, 0.88), (0, 0.9)], 28, 'plaster', PLN); S.hull([(1.6 * math.cos(math.pi * i / 6), 1.6 * math.sin(math.pi * i / 6)) for i in range(12)], 0, 1.0)
for i in range(9):
    a = i * 0.7; r = 0.25 + 0.1 * (i % 3); S.tube([(0, 0.85, 0), (r * 1.2 * math.cos(a), 1.6 + 0.12 * (i % 3), r * 1.2 * math.sin(a)), (r * 3.1 * math.cos(a), 1.75 - 0.1 * (i % 2), r * 3.1 * math.sin(a))], 0.03, 5, 'leaf', 0x4e7a3a); S.ball(r * 2.8 * math.cos(a), 1.72, r * 2.8 * math.sin(a), 0.42, 9, 6, 'leaf', [0x5c8c42, 0x6b9c4a, 0x4e7a3a][i % 3], 0.32, jitter=0.05)
# ------------------------------------------------ half of the halls
with twin(S):
    pil(5.6, 5.6, 2.0); pil(-5.6, 5.6, 2.0)
    # start room
    W_((-7.2, 16.4), (7.2, 16.4), [(2.0, 4.0, 0, 2.9), (10.6, 12.6, 0, 2.9), (5.6, 8.8, 1.15, 2.35)]); W_((-7.2, 16.65), (-7.2, 23), [(2.4, 4.6, 0, 2.9)]); W_((7.2, 16.65), (7.2, 23), [(2.4, 4.6, 0, 2.9)])
    # halls
    W_((-12.6, 20.2), (-12.6, 12.4)); W_((-12.35, 12.4), (-8.0, 12.4)); pil(-17.6, 16.2, 2.2, 20); W_((-23, 9.6), (-16.4, 9.6), [(2.4, 4.6, 0, 2.9)]); W_((-16.4, 9.35), (-16.4, 4.2), [(1.4, 3.8, 1.15, 2.35)])
    pil(-11.4, 7.4, 2.4); W_((0, 13.6), (0, 9.2)); pil(0, 8.4, 1.6)
    W_((11.6, 23), (11.6, 18.2)); pil(12.2, 12.6, 2.4, 45); W_((16.0, 16.6), (23, 16.6), [(3.8, 6.0, 0, 2.9)]); W_((16.0, 16.35), (16.0, 10.8), [(1.6, 4.0, 1.15, 2.35)])
    W_((7.8, 9.6), (7.8, 14.0)); W_((12.4, 6.2), (19.6, 6.2), [(4.2, 6.4, 0, 2.9)]); pil(20.6, 10.4, 1.8)
    # side room at half way
    W_((11.6, 2.6), (11.6, -2.6), [(1.5, 3.7, 0, 2.9)]); W_((11.85, 2.6), (18.0, 2.6), [(2.2, 5.0, 1.15, 2.35)])
    # raised corner
    S.box(-19.6, 20.0, 6.4, 5.6, 1.2, 0, 'wood', 0x94733f, 0.04, solid=True, bottom=False); S.box(-19.6, 17.14, 6.5, 0.1, 0.16, 1.06, 'plaster', PLN, 0.03); S.box(-16.34, 20.0, 0.1, 5.7, 0.16, 1.06, 'plaster', PLN, 0.03); stairs(S, -15.3, 21.6, 2.1, 1.8, 1.2, '-x', 0, 'wood', 0xa8854c, n=5); rail(S, [(-16.45, 20.4), (-16.45, 17.3), (-22.8, 17.3)], 1.2, 0.95, 0x5a4a26)
    desk(-20.6, 19.6, 90); cab(-22.6, 21.6, 90); cab(-22.6, 22.3, 90)
    # office things
    desk(-3.2, 20.4, 0); cab(-6.6, 22.5, 180); cab(-5.95, 22.5, 180); cooler(6.6, 22.4); box_(4.2, 21.6, 1.1, 1.0, 12); box_(4.1, 21.6, 0.7, 0.6, -8, 1.0); vend(-22.4, 12.6, 90); desk(19.6, 20.6, 15); cab(22.6, 22.4, -90); box_(16.9, 18.2, 1.2, 1.1, 5)
    box_(-9.6, 14.4, 1.2, 1.1, 22); box_(-9.9, 17.0, 1.1, 1.0, -12); box_(9.6, 7.6, 1.2, 1.1, 30); box_(19.0, 13.6, 1.3, 1.2, -10); box_(19.0, 13.6, 0.8, 0.65, 12, 1.2); cooler(17.4, 15.9); desk(15.0, -0.2, 90); cab(17.5, 2.0, 180); box_(-19.8, 6.2, 1.2, 1.05, 8); box_(-1.6, 11.6, 1.1, 1.0, -14); vend(21.9, 7.0, 180, 0x2f5f9c); box_(5.6, 11.4, 1.1, 1.0, 18)
    S.decal('exit', (-4.2, 3.35, 16.65), 1.0, n=(0, 0, 1), up=(0, 1, 0), glow=1.0); S.decal('exit', (4.4, 3.35, 16.65), 1.0, n=(0, 0, 1), up=(0, 1, 0), glow=1.0)
    S.decal('r3', (-19.5, 3.3, 9.85), 1.3, n=(0, 0, 1), up=(0, 1, 0)); S.decal('r7', (20.9, 3.3, 16.35), 1.3, n=(0, 0, -1), up=(0, 1, 0)); S.decal('r9', (11.35, 3.3, 0), 1.3, n=(-1, 0, 0), up=(0, 1, 0)); S.decal('arr', (0.27, 2.1, 11.4), 0.8, n=(1, 0, 0), up=(0, 0, -1)); S.decal('ad', (0, 2.2, 22.99), 1.7, n=(0, 0, -1), up=(0, 1, 0), col=0x14110a)
    # ceiling panels: some are dead
    k = 0
    for z in (2.4, 7.9, 13.6, 19.7):
        for x in (-20, -14.4, -9.4, -3.6, 3.6, 9.6, 14.2, 19.8):
            k += 1
            if abs(x) < 6 and z < 6: continue
            if z == 2.4 and abs(x) < 10: z_ = 0.0
            else: z_ = z
            dead = k % 9 == 4; S.box(x, z_, 2.7, 1.5, 0.07, H - 0.07, 'metal', DKF, 0.02); S.box(x, z_, 2.42, 1.22, 0.03, H - 0.09, 'plaster' if dead else 'light', 0x9d9470 if dead else 0xffefb9, 0.0, bottom=True, glow=0 if dead else 2.4)
            if not dead: S.lamp('area', (x, H - 0.12, z_), 98, 0xffecb8, 2.4, 1.2)
if __name__ == '__main__': run(S, (0x050402, 0x050402, 0.4), SPP, 5)
