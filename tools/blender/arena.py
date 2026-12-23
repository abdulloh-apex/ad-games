"""GRID ARENA: a clean white practice court under a blue sky. A gatehouse in the middle, slanted bunkers, a ledge along one side and a small tower on the other. Every shape is easy to read at a glance."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build import *
LM, SPP = args(); S = Stage('arena', LM); S.dens = 1.0
WH, WS, FL, BL, DB, PL = 0xe6e9f1, 0xd3d9e7, 0xd6dce9, 0x2f66dc, 0x1f3f86, 0xc9d1e2
W, D, H = 42, 58, 9
S.image('ad', art.ad(384)); S.image('chev', art.chevron(220, 130, (47, 102, 220, 235)))
bar = art.Pic(512, 32); bar.rect(0, 6, 512, 20, art.C(BL), 6); S.image('bar', bar.out())
def B(x, z, w, d, h, y=0, c=WH, rot=0, bev=0.06, **k): S.box(x, z, w, d, h, y, 'grid', c, bev, rot, solid=True, **k)
def edge(x, z, w, d, y, rot=0, c=BL):   # thin blue lip around the top of a block
    S.box(x, z, w + 0.05, d + 0.05, 0.1, y - 0.24, 'paint', c, 0.015, rot, top=True)
# ------------------------------------------------ floor and outer walls
ground(S, W, D, 'grid', FL, 7, 0.012)
for a, b, c, d, r in ((0, D / 2 + 0.5, W + 2, 1, 0), (0, -D / 2 - 0.5, W + 2, 1, 0), (W / 2 + 0.5, 0, 1, D, 0), (-W / 2 - 0.5, 0, 1, D, 0)): S.box(a, b, c, d, H, 0, 'grid', WS, 0.05, bottom=False); S.box(a, b, c + 0.1, d + 0.1, 0.3, H, 'paint', WH, 0.06)
fence(S, W, D, 16)
S.dens = 0.7
for s in (1, -1):
    for z in range(-24, 25, 8): S.box(s * (W / 2 - 0.12), z, 0.26, 1.5, H, 0, 'panel', WH, 0.05, bottom=False)
    for x in range(-16, 17, 8): S.box(x, s * (D / 2 - 0.12), 1.5, 0.26, H, 0, 'panel', WH, 0.05, bottom=False)
    S.box(s * (W / 2 - 0.04), 0, 0.12, D, 0.42, 0, 'panel', PL, 0.03, bottom=False); S.box(0, s * (D / 2 - 0.04), W, 0.12, 0.42, 0, 'panel', PL, 0.03, bottom=False)
    S.box(s * (W / 2 - 0.05), 0, 0.14, D, 0.5, 7.1, 'paint', BL, 0.02); S.box(0, s * (D / 2 - 0.05), W, 0.14, 0.5, 7.1, 'paint', BL, 0.02)
    for z in range(-20, 21, 8): S.box(s * (W / 2 - 0.05), z, 0.12, 4.6, 0.16, 6.3, 'light', 0xf4f8ff, 0.0, glow=1.2)
    for x in (-12, -4, 4, 12): S.box(x, s * (D / 2 - 0.05), 4.6, 0.12, 0.16, 6.3, 'light', 0xf4f8ff, 0.0, glow=1.2)
S.dens = 1.1
# ------------------------------------------------ gatehouse in the middle
for sx in (1, -1):
    for sz in (1, -1): B(sx * 3.1, sz * 3.1, 1.7, 1.7, 3.0); S.box(sx * 3.1, sz * 3.1, 1.86, 1.86, 0.28, 0, 'panel', PL, 0.04, bottom=False)
B(0, 0, 8.2, 8.2, 0.5, 3.0); edge(0, 0, 8.2, 8.2, 3.44)
B(0, 0, 2.0, 2.0, 1.15); S.box(0, 0, 2.06, 2.06, 0.1, 0.92, 'paint', BL, 0.02)
for sx in (1, -1): S.box(sx * 2.2, 0, 0.16, 3.2, 0.05, 2.96, 'light', 0xf4f8ff, 0, bottom=True, glow=2.2); S.lamp('area', (sx * 2.2, 2.9, 0), 60, 0xeaf1ff, 0.4, 3.4)
with twin(S):
    B(1.9, 3.8, 3.6, 0.36, 0.95, 3.5); B(3.85, 1.9, 0.36, 3.4, 0.95, 3.5) if False else None
    S.ramp(7.3, 1.4, 6.4, 2.6, 3.5, '-x', 0, 'grid', WH, side_col=WS); S.box(7.3, 1.4, 6.4, 0.12, 0.02, 0, 'paint', BL, 0) if False else None
    # ---------------------------------------- the half in front of you
    B(0, 9.4, 5.2, 1.2, 1.2); edge(0, 9.4, 5.2, 1.2, 1.2)
    B(14.6, 3.2, 3.0, 3.0, 2.4); edge(14.6, 3.2, 3.0, 3.0, 2.4); B(14.6, 0.9, 1.7, 1.6, 1.2)
    # slanted hollow bunker
    bx, bz, r = 9.2, 12.4, -30; a = math.radians(r); P = lambda u, v: (bx + math.cos(a) * u + math.sin(a) * v, bz - math.sin(a) * u + math.cos(a) * v); wk = dict(mat='grid', col=WH, bev=0.05, frame=BL, fw=0.1)
    wall(S, P(-4, -2.1), P(4, -2.1), 2.9, 0.42, holes=[(1.5, 6.5, 1.1, 2.05)], **wk); wall(S, P(-4, 2.1), P(4, 2.1), 2.9, 0.42, holes=[(4.6, 6.6, 0, 2.35)], **wk)
    wall(S, P(-3.8, -1.9), P(-3.8, 1.9), 2.9, 0.42, holes=[(0.9, 2.9, 0, 2.35)], **wk); wall(S, P(3.8, -1.9), P(3.8, 1.9), 2.9, 0.42, **wk)
    B(*P(0, 0), 8.6, 5.0, 0.4, 2.9, rot=r); edge(*P(0, 0), 8.6, 5.0, 3.24, r); B(*P(5.4, 1.2), 1.9, 1.9, 1.3, rot=r); B(*P(5.4, -0.75), 1.9, 1.9, 2.2, rot=r) ; B(*P(1.2, 0.2), 1.5, 0.9, 1.0, rot=r)
    S.box(*P(0, 0), 4.6, 0.16, 0.05, 2.86, 'light', 0xf4f8ff, 0, r, bottom=True, glow=2.2); S.lamp('area', (P(0, 0)[0], 2.8, P(0, 0)[1]), 50, 0xeaf1ff, 3.4, 0.6)
    # slanted long wall with a high end
    r2 = 34; b2 = math.radians(r2); Q = lambda u, v: (-8.6 + math.cos(b2) * u + math.sin(b2) * v, 11.0 - math.sin(b2) * u + math.cos(b2) * v)
    B(*Q(0.9, 0), 7.2, 1.3, 1.35, rot=r2); edge(*Q(0.9, 0), 7.2, 1.3, 1.35, r2); B(*Q(-3.8, 0), 2.4, 1.7, 2.9, rot=r2); edge(*Q(-3.8, 0), 2.4, 1.7, 2.9, r2)
    # thick wall with a passage, in front of the spawn
    wall(S, (-4.4, 17.4), (4.4, 17.4), 3.1, 2.2, holes=[(5.6, 7.7, 0, 2.4)], **wk); edge(0, 17.4, 8.8, 2.2, 3.1); B(-5.4, 17.7, 1.9, 1.6, 1.55)
    S.box(2.25, 17.4, 0.14, 1.6, 0.04, 2.37, 'light', 0xf4f8ff, 0, bottom=True, glow=2)
    # ledge along the west wall with a ramp
    B(-18.6, 11.5, 4.8, 12.4, 2.5); edge(-18.6, 11.5, 4.8, 12.4, 2.5)
    for z in (7.6, 11.5, 15.4): S.box(-16.16, z, 0.12, 2.6, 1.5, 0.42, 'panel', PL, 0.04); S.box(-16.09, z, 0.05, 2.2, 0.12, 1.6, 'paint', BL, 0.0)
    S.ramp(-18.6, 21.2, 4.8, 7.0, 2.5, '-z', 0, 'grid', WH, side_col=WS)
    for z, l in ((7.4, 3.2), (14.6, 3.6)): B(-16.45, z, 0.42, l, 1.0, 2.5); S.box(-16.45, z, 0.48, l + 0.06, 0.1, 3.5, 'paint', BL, 0.02)
    # little tower on the east side
    room(S, 17.6, 17.4, 5.6, 5.6, 3.3, 0.42, holes={'w': [(0.6, 2.0, 0, 2.4)], 'n': [(0, 3.2, 1.1, 2.1)], 's': [(-1.2, 1.8, 0, 2.4)]}, **wk); B(17.6, 17.4, 6.0, 6.0, 0.4, 3.3); edge(17.6, 17.4, 6.0, 6.0, 3.64)
    S.box(17.6, 17.4, 3.4, 0.16, 0.05, 3.26, 'light', 0xf4f8ff, 0, bottom=True, glow=2.2); S.lamp('area', (17.6, 3.2, 17.4), 55, 0xeaf1ff, 3, 0.6)
    B(17.6, 14.75, 3.0, 0.4, 0.9, 3.7); B(14.8, 16.6, 0.4, 2.6, 0.9, 3.7); B(19.6, 23.0, 2.4, 2.2, 1.25); B(19.6, 21.0, 2.4, 1.6, 2.5) ; B(16.2, 18.6, 1.1, 1.1, 1.1)
    # cover by the spawn
    for x, r in ((-8.4, 8), (8.6, -10)): B(x, 22.6, 3.2, 0.9, 1.2, rot=r); edge(x, 22.6, 3.2, 0.9, 1.2, r)
    B(12.6, 25.2, 1.6, 1.6, 1.6); B(-11.8, 18.8, 1.5, 1.5, 1.5)
    for i in range(3): S.decal('chev', (0, 0.0, 23.4 - i * 1.35), 1.5, up=(0, 0, -1))
    S.decal('ad', (0, 2.6, D / 2 - 0.0), 2.0, n=(0, 0, -1), up=(0, 1, 0), col=0x101216); S.decal('bar', (0, 0, 13.4), 12, 0.22); S.decal('bar', (-10.6, 0, 3.4), 7, 0.22, up=(1, 0, 0))
# ------------------------------------------------ a white city far away
S.layer = 'far'; towers(S, 4, 34, 62, 135, [0xa9c6ff, 0xbcd3ff, 0x97b8fb], 16, 62, y=-10); S.layer = 'main'
S.lamp("sun", (0, 30, 0), 3.0, 0xfff6e8, dir=(-0.62, -1, -0.42), angle=0.8)
if __name__ == '__main__': run(S, (0x3f78e6, 0xcfdefa, 1.05), SPP)
