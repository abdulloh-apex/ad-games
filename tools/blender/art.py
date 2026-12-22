"""Signs, icons and markings for the maps, drawn in code (all original)."""
import math, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
FD = os.environ.get('RIFT_FONTS', '/home/claude/work/npm/node_modules/@fontsource/')
def font(size, kind='lilita'): return ImageFont.truetype(FD + {'lilita': 'lilita-one/files/lilita-one-latin-400-normal.woff', 'black': 'rubik/files/rubik-latin-900-normal.woff', 'bold': 'rubik/files/rubik-latin-700-normal.woff'}[kind], size)
def C(h, a=255): return (h >> 16 & 255, h >> 8 & 255, h & 255, a)
SS = 3
class Pic:
    """draw at 3x, shrink once: smooth edges"""
    def __init__(s, w, h, bg=None): s.w, s.h = w, h; s.im = Image.new('RGBA', (w * SS, h * SS), bg or (0, 0, 0, 0)); s.d = ImageDraw.Draw(s.im)
    def poly(s, pts, col): s.d.polygon([(x * SS, y * SS) for x, y in pts], fill=col)
    def line(s, pts, col, w): s.d.line([(x * SS, y * SS) for x, y in pts], fill=col, width=round(w * SS), joint='curve')
    def circle(s, x, y, r, col=None, line=None, w=0): s.d.ellipse([(x - r) * SS, (y - r) * SS, (x + r) * SS, (y + r) * SS], fill=col, outline=line, width=round(w * SS))
    def rect(s, x, y, w, h, col=None, r=0, line=None, lw=0): s.d.rounded_rectangle([x * SS, y * SS, (x + w) * SS, (y + h) * SS], r * SS, fill=col, outline=line, width=round(lw * SS))
    def text(s, x, y, t, size, col, kind='lilita', anchor='mm', stroke=0, scol=None, fit=None):
        while fit and font(size, kind).getlength(t) > fit: size -= 1
        s.d.text((x * SS, y * SS), t, font=font(size * SS, kind), fill=col, anchor=anchor, stroke_width=round(stroke * SS), stroke_fill=scol)
    def grad(s, x, y, w, h, a, b, r=0):
        g = Image.new('RGBA', (1, 64)); [g.putpixel((0, i), tuple(round(p + (q - p) * i / 63) for p, q in zip(a, b))) for i in range(64)]; g = g.resize((w * SS, h * SS)); m = Image.new('L', g.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, w * SS - 1, h * SS - 1], r * SS, fill=255); s.im.paste(g, (x * SS, y * SS), m); s.d = ImageDraw.Draw(s.im)
    def out(s): return s.im.resize((s.w, s.h), Image.LANCZOS)
def hexa(x, y, r, rot=0): return [(x + r * math.sin(math.radians(60 * i + rot)), y - r * math.cos(math.radians(60 * i + rot))) for i in range(6)]
BOLT = [(0.14, -1.0), (-0.52, 0.12), (-0.06, 0.12), (-0.24, 1.0), (0.54, -0.22), (0.06, -0.22), (0.32, -1.0)]
def bolt(p, x, y, r, col): p.poly([(x + u * r, y + v * r) for u, v in BOLT], col)
# ---------------------------------------------------------------- mode icons (centre x,y, half size r)
def icon(p, k, x, y, r, c, d=(14, 22, 38, 255)):
    R = lambda pts, a: [(x + (u * math.cos(a) - v * math.sin(a)) * r, y + (u * math.sin(a) + v * math.cos(a)) * r) for u, v in pts]
    blade = [(-0.09, 0.42), (-0.09, -0.78), (0, -1.0), (0.09, -0.78), (0.09, 0.42)]; guard = [(-0.3, 0.42), (0.3, 0.42), (0.3, 0.54), (-0.3, 0.54)]; grip = [(-0.07, 0.54), (0.07, 0.54), (0.07, 0.95), (-0.07, 0.95)]
    if k == 'duel':
        for a in (0.72, -0.72): p.poly(R(blade, a), c); p.poly(R(guard, a), c); p.poly(R(grip, a), c)
    elif k in ('team2', 'team3'):
        n = 2 if k == 'team2' else 3
        for i, u in enumerate([-0.5, 0.5] if n == 2 else [-0.72, 0.72, 0]):
            s = 0.8 if n == 2 or i == 2 else 0.62; o = (x + u * r, y + (0.05 if i < 2 and n == 3 else 0) * r)
            if i == 2: p.rect(o[0] - 0.36 * r, o[1] - 0.78 * r, 0.72 * r, 1.72 * r, d, 0.1 * r)
            p.rect(o[0] - 0.24 * r * s / 0.8, o[1] - 0.68 * r * s / 0.8, 0.48 * r * s / 0.8, 0.46 * r * s / 0.8, c, 0.1 * r); p.rect(o[0] - 0.4 * r * s / 0.8 * 0.8, o[1] - 0.12 * r, 0.8 * r * s / 0.8 * 0.8, 0.82 * r * s / 0.8, c, 0.08 * r)
    elif k == 'rank':
        p.poly([(x + u * r, y + v * r) for u, v in [(-0.85, 0.5), (-0.95, -0.5), (-0.42, -0.02), (0, -0.85), (0.42, -0.02), (0.95, -0.5), (0.85, 0.5)]], c); p.rect(x - 0.85 * r, y + 0.6 * r, 1.7 * r, 0.24 * r, c, 0.06 * r)
        for u in (-0.95, 0, 0.95): p.circle(x + u * r, y - (0.95 if u == 0 else 0.6) * r, 0.12 * r, c)
    elif k == 'lock': p.circle(x, y - 0.3 * r, 0.48 * r, None, c, 0.17 * r); p.rect(x - 0.7 * r, y - 0.22 * r, 1.4 * r, 1.12 * r, c, 0.14 * r); p.circle(x, y + 0.22 * r, 0.15 * r, d); p.rect(x - 0.06 * r, y + 0.25 * r, 0.12 * r, 0.36 * r, d)
    elif k == 'ffa':
        for i in range(5): a = 2 * math.pi * i / 5; p.poly([(x + q * math.sin(a + e), y - q * math.cos(a + e)) if q else (x, y) for q, e in ((r, 0), (0.42 * r, 0.42), (0.16 * r, 0), (0.42 * r, -0.42))], c)
        p.circle(x, y, 0.14 * r, c)
    elif k == 'gun':
        for i in range(3): yy = y + (0.5 - i * 0.55) * r; w = (0.95 - i * 0.18) * r; p.poly([(x - w, yy + 0.36 * r), (x, yy - 0.1 * r), (x + w, yy + 0.36 * r), (x + w, yy + 0.08 * r), (x, yy - 0.4 * r), (x - w, yy + 0.08 * r)], c)
    elif k == 'sniper':
        p.circle(x, y, 0.72 * r, None, c, 0.13 * r); p.circle(x, y, 0.13 * r, c)
        for a in range(4): t = a * math.pi / 2; p.line([(x + 0.4 * r * math.cos(t), y + 0.4 * r * math.sin(t)), (x + r * math.cos(t), y + r * math.sin(t))], c, 0.14 * r)
    elif k == 'snow':
        for i in range(6):
            a = math.pi / 3 * i; ux, uy = math.sin(a), -math.cos(a); p.line([(x, y), (x + ux * r, y + uy * r)], c, 0.13 * r)
            for e in (0.7, -0.7): vx, vy = math.sin(a + e), -math.cos(a + e); p.line([(x + ux * 0.55 * r, y + uy * 0.55 * r), (x + ux * 0.55 * r + vx * 0.34 * r, y + uy * 0.55 * r + vy * 0.34 * r)], c, 0.11 * r)
    elif k == 'gift': p.rect(x - 0.8 * r, y - 0.36 * r, 1.6 * r, 0.36 * r, c, 0.06 * r); p.rect(x - 0.68 * r, y + 0.08 * r, 1.36 * r, 0.86 * r, c, 0.06 * r); p.rect(x - 0.1 * r, y - 0.4 * r, 0.2 * r, 1.4 * r, d); [p.circle(x + e * 0.3 * r, y - 0.6 * r, 0.25 * r, None, c, 0.13 * r) for e in (-1, 1)]
    elif k == 'target': [p.circle(x, y, q * r, None, c, 0.17 * r) for q in (0.95, 0.55)]; p.circle(x, y, 0.2 * r, c)
def screen(w, h, k, title, sub, col, foot='STEP ON THE PAD'):
    """wall screen: dark blue glass, icon, name"""
    p = Pic(w, h); p.grad(0, 0, w, h, C(0x16263f), C(0x0a1322), 10); W = (244, 247, 255, 255)
    for i in range(-2, 12): p.poly([(i * w / 9, h), (i * w / 9 + w / 22, h), (i * w / 9 + w / 22 + h * 0.6, 0), (i * w / 9 + h * 0.6, 0)], (255, 255, 255, 7) if False else C(0x12203a, 255) if i % 2 else C(0x101c33, 255))
    p.rect(8, 8, w - 16, h - 16, None, 8, C(0x2b456e), 2.5); p.rect(8, 8, w - 16, h * 0.115, C(0x1c3154), 8); p.rect(20, 8 + h * 0.035, h * 0.05, h * 0.05, col, 3); p.text(20 + h * 0.075, 8 + h * 0.06, 'RIFT RUSH', round(h * 0.062), C(0xb9cbea), 'black', 'lm')
    icon(p, k, h * 0.42, h * 0.5, h * 0.2, col, C(0x101c33)); p.text(h * 0.74, h * 0.42, title, round(h * 0.24), W, 'lilita', 'lm', fit=w - h * 0.74 - 24); p.text(h * 0.745, h * 0.6, sub, round(h * 0.085), C(0x9fb4d8), 'bold', 'lm', fit=w - h * 0.74 - 24)
    p.rect(24, h * 0.79, w - 48, h * 0.13, C(0x1c3154), 6); p.text(w / 2, h * 0.857, foot, round(h * 0.075), col, 'black'); return p.out()
def banner(w, h, t, k, col, bg=0xf1f2f5):
    p = Pic(w, h); p.poly([(0, 0), (w, 0), (w, h - w * 0.28), (w / 2, h), (0, h - w * 0.28)], C(bg)); p.rect(0, 0, w, h * 0.035, col); m = w * 0.07; p.line([(m, h * 0.06), (m, h - w * 0.31), (w / 2, h - w * 0.1), (w - m, h - w * 0.31), (w - m, h * 0.06)], C(0xd3d6de), 3)
    icon(p, k, w / 2, h * 0.27, w * 0.27, C(0x20242c), C(bg)); 
    ls = t.split('|'); y = h * 0.52
    for q in ls: p.text(w / 2, y, q, round(w * (0.42 if len(q) < 4 else 0.3)), C(0x20242c), 'lilita', fit=w * 0.82); y += w * 0.34
    p.rect(w * 0.3, h * 0.44, w * 0.4, 5, col); return p.out()
def ad(w=512, col=(255, 255, 255, 255)):   # the AD mark (assets/brand/ad.svg): only the shape, no background
    import cairosvg, io; f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'brand', 'ad.svg'); m = Image.open(io.BytesIO(cairosvg.svg2png(url=f, output_width=w * 2))).convert('RGBA').split()[3]
    m = m.resize((w, round(m.height * w / m.width)), Image.LANCZOS); im = Image.new('RGBA', m.size, col[:3] + (0,)); im.putalpha(m.point(lambda v: v * col[3] // 255)); return im
def emblem(n=384, col=(245, 246, 250, 235)):
    p = Pic(n, n); c = n / 2; r = n * 0.47
    for i in range(6):   # a broken hexagon around our bolt
        a, b = hexa(c, c, r)[i], hexa(c, c, r)[(i + 1) % 6]; a2, b2 = hexa(c, c, r * 0.8)[i], hexa(c, c, r * 0.8)[(i + 1) % 6]; L = lambda u, v, t: (u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t); g = 0.09
        p.poly([L(a, b, g), L(a, b, 1 - g), L(a2, b2, 1 - g), L(a2, b2, g)], col)
    bolt(p, c, c, n * 0.27, col); return p.out()
def chevron(w=256, h=150, col=(240, 242, 247, 240)):
    p = Pic(w, h); t = h * 0.42; p.poly([(0, h - t), (w / 2, 0), (w, h - t), (w, h), (w / 2, t), (0, h)], col); return p.out()
def hazard(w=512, h=48, a=0xf2b92c, b=0x23262c):
    p = Pic(w, h, C(b)); s = h * 1.0; x = -h
    while x < w + h: p.poly([(x, h), (x + s, h), (x + s + h, 0), (x + h, 0)], C(a)); x += 2 * s
    return p.out()
def label(t, size=64, col=0xf4f6fb, kind='lilita', pad=8, bg=None, stroke=0, scol=None):
    w = int(font(size, kind).getlength(t)) + pad * 2 + 4; h = int(size * 1.16) + pad * 2; p = Pic(w, h)
    if bg is not None: p.rect(0, 0, w, h, C(bg), h * 0.16)
    p.text(w / 2, h / 2, t, size, C(col), kind, stroke=stroke, scol=None if scol is None else C(scol)); return p.out()
def vents(w=256, h=256, n=6, col=(26, 28, 33, 235)):
    p = Pic(w, h); g = h / n
    for i in range(n): p.rect(6, i * g + g * 0.25, w - 12, g * 0.5, col, g * 0.2)
    return p.out()
def sign(w, h, t, col, bg=0x1b1f27, k=None):
    p = Pic(w, h); p.grad(0, 0, w, h, C(shade_(bg, 0.12)), C(bg), 14); p.rect(5, 5, w - 10, h - 10, None, 11, col, 4); x = w / 2
    if k: icon(p, k, h * 0.55, h / 2, h * 0.27, col, C(bg)); x = (w + h * 0.75) / 2
    p.text(x, h * 0.52, t, round(h * 0.52), (247, 249, 255, 255), 'lilita', fit=w - (h * 1.15 if k else 40)); return p.out()
def shade_(h, k): return sum(min(255, int((h >> s & 255) + (255 - (h >> s & 255)) * k)) << s for s in (16, 8, 0))
def poster(w, h, k, t, c1, c2):
    p = Pic(w, h); p.grad(0, 0, w, h, C(c1), C(c2), 0); 
    for i in range(7): a = math.pi * (i / 7) * 2; p.poly([(w / 2, h * 0.42), (w / 2 + w * math.cos(a), h * 0.42 + w * math.sin(a)), (w / 2 + w * math.cos(a + 0.3), h * 0.42 + w * math.sin(a + 0.3))], C(shade_(c1, 0.12)))
    p.rect(6, 6, w - 12, h - 12, None, 0, (255, 255, 255, 220), 4); icon(p, k, w / 2, h * 0.4, w * 0.3, (255, 255, 255, 255), C(c1)); p.text(w / 2, h * 0.82, t, round(w * 0.17), (255, 255, 255, 255), 'lilita', fit=w * 0.84, stroke=3, scol=(20, 22, 30, 255)); return p.out()
