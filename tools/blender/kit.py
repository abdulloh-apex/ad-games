"""Rift Rush stage kit. Builds a map in Blender from bevelled pieces, bakes its light with Cycles and writes
   assets/maps/<name>/stage.glb  the model (colours per corner, one part per material)
   assets/maps/<name>/light.webp the baked light (sun, sky, lamps, bounce, soft shadows)
   assets/maps/<name>/decal.webp signs, arrows and markings (only if the map has any)
and returns the walk/shoot shapes, so what you see and what you bump into always match.
Game space: x right, y up, z toward the first spawn. Blender space = (x, -z, y)."""
import math, json, os, struct, subprocess, sys, time
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
def rgb(h): return ((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255)
def lin(c): return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
def mixc(a, b, t):
    a, b = rgb(a), rgb(b); return sum(int(round((x + (y - x) * t) * 255)) << s for x, y, s in zip(a, b, (16, 8, 0)))
def shade(h, k): return mixc(h, 0 if k < 0 else 0xffffff, abs(k))
V = lambda *a: np.array(a, dtype=float)
def unit(v): n = np.linalg.norm(v); return v / n if n > 1e-12 else v

class Stage:
    def __init__(s, name, lm=2048, seed=1):
        s.name, s.lm = name, lm
        s.charts = []        # {mat, polys:[(pts Nx3, nrm Nx3, st Nx2, uv Nx2)], col, dens, glow, layer}
        s.boxes, s.ramps, s.hulls, s.lamps = [], [], [], []
        s.imgs = {}; s.dens = 1.0; s.layer = 'main'; s.rng = np.random.default_rng(seed)
    # ------------------------------------------------------------ low level
    def chart(s, mat, polys, col, dens=None, glow=0.0):
        s.charts.append(dict(mat=mat, polys=polys, col=col, dens=s.dens if dens is None else dens, glow=glow, layer=s.layer))
    def face(s, mat, pts, col, nrm=None, dens=None, glow=0.0, double=False, uv=None):
        """one flat polygon, counter-clockwise from the front"""
        P = np.array(pts, float); n = unit(np.cross(P[1] - P[0], P[2] - P[0]))
        if double: P0 = P; P = P + n * 0.006; pts = [tuple(p) for p in P0 - n * 0.006]
        if not n.any(): n = unit(np.cross(P[2] - P[0], P[-1] - P[0]))
        a = np.abs(n)
        if a[1] >= a[0] and a[1] >= a[2]: st = np.stack([P[:, 0], -P[:, 2] * np.sign(n[1])], 1); ref = V(1, 0, 0)
        elif a[0] >= a[2]: st = np.stack([-P[:, 2] * np.sign(n[0]), P[:, 1]], 1)
        else: st = np.stack([P[:, 0] * np.sign(n[2]), P[:, 1]], 1)
        t = unit(P[1] - P[0]); b = np.cross(n, t); lm = np.stack([(P - P[0]) @ t, (P - P[0]) @ b], 1)
        N = np.repeat(n[None], len(P), 0) if nrm is None else np.array(nrm, float)
        s.chart(mat, [(P, N, lm, st if uv is None else np.array(uv, float))], col, dens, glow)
        if double: s.face(mat, pts[::-1], col, None if nrm is None else [-V(*x) for x in nrm][::-1], dens, glow, False, None if uv is None else uv[::-1])
    # ------------------------------------------------------------ pieces
    def box(s, x, z, w, d, h, y=0.0, mat='paint', col=0x888888, bev=0.05, rot=0.0, solid=False, bottom=None, top=True, dens=None, glow=0.0, sides='nsew', taper=0.0):
        """bevelled block. (x,z) centre, y bottom. rot in degrees around y. sides = which walls are drawn"""
        if bottom is None: bottom = y > 0.02
        b = min(bev, 0.45 * min(w, d, h)); hx, hz = w / 2, d / 2; ca, sa = math.cos(math.radians(rot)), math.sin(math.radians(rot)); R = np.array([[ca, 0, sa], [0, 1, 0], [-sa, 0, ca]])
        T = lambda p: R @ V(*p) + V(x, 0, z)
        tp = taper; y1 = y + h; hx1, hz1 = hx - tp, hz - tp
        off = V(x, 0, z) if rot == 0 else V(0, 0, 0)
        def P(face, sx, sz, up):   # corner vertex that belongs to one main face
            X, Z = (hx1, hz1) if up else (hx, hz); Y = y1 if up else y; bb = b if (up or bottom) else 0.0
            if face == 't': return (sx * (X - b), y1, sz * (Z - b))
            if face == 'b': return (sx * (X - b), y, sz * (Z - b))
            if face == 'x': return (sx * X, Y - bb if up else Y + bb, sz * (Z - b))
            return (sx * (X - b), Y - bb if up else Y + bb, sz * Z)
        nr = {'t': V(0, 1, 0), 'b': V(0, -1, 0)}
        def poly(vs, st):
            pts = np.array([T(v[0]) for v in vs]); n = np.array([R @ v[1] for v in vs]); st = np.array(st, float); return (pts, n, st, st)
        nt, nb = nr['t'], nr['b']; c = b * 1.2
        if top:
            q = [(-1, 1), (1, 1), (1, -1), (-1, -1)]; ps = []
            S = lambda p: (p[0] + off[0], -(p[2] + off[2]))
            Tq = [P('t', a, e, 1) for a, e in q]; ps.append(poly([(p, nt) for p in Tq], [S(p) for p in Tq]))
            if b > 0.001:
                for i in range(4):
                    (a0, e0), (a1, e1) = q[i], q[(i + 1) % 4]; p0, p1 = Tq[i], Tq[(i + 1) % 4]
                    if e0 == e1: f, n = 'z', V(0, 0, e0); o = (0, -e0 * c)
                    else: f, n = 'x', V(a0, 0, 0); o = (a0 * c, 0)
                    v0, v1 = P(f, a0, e0, 1), P(f, a1, e1, 1); s0, s1 = S(p0), S(p1)
                    ps.append(poly([(v0, n), (v1, n), (p1, nt), (p0, nt)], [(s0[0] + o[0], s0[1] + o[1]), (s1[0] + o[0], s1[1] + o[1]), s1, s0]))
                for a, e in q:
                    p0 = P('t', a, e, 1); vx, vz = P('x', a, e, 1), P('z', a, e, 1); s0 = S(p0); sx = (s0[0] + a * c, s0[1]); sz = (s0[0], s0[1] - e * c)
                    tri = [(vz, V(0, 0, e), sz), (vx, V(a, 0, 0), sx), (p0, nt, s0)]
                    if a * e < 0: tri = tri[::-1]
                    ps.append(poly([t[:2] for t in tri], [t[2] for t in tri]))
            s.chart(mat, ps, col, dens, glow)
        for f, a, e, key in (('z', 0, 1, 's'), ('z', 0, -1, 'n'), ('x', 1, 0, 'e'), ('x', -1, 0, 'w')):
            if key not in sides: continue
            n = V(a, 0, e)
            if f == 'z': c4 = [(-e, e, 0), (e, e, 0), (e, e, 1), (-e, e, 1)]; S = lambda p, e=e: (e * (p[0] + off[0]), p[1])
            else: c4 = [(a, a, 0), (a, -a, 0), (a, -a, 1), (a, a, 1)]; S = lambda p, a=a: (-a * (p[2] + off[2]), p[1])
            q = [P(f, u, v, w_) for u, v, w_ in c4]; sq = [S(p) for p in q]; ps = [poly([(p, n) for p in q], sq)]
            if b > 0.001:
                # the upright edge on the right of this wall
                u, v, _ = c4[1]; f2 = 'x' if f == 'z' else 'z'; n2 = V(u, 0, 0) if f == 'z' else V(0, 0, v)
                r0, r1 = P(f2, u, v, 0), P(f2, u, v, 1)
                ps.append(poly([(q[1], n), (r0, n2), (r1, n2), (q[2], n)], [sq[1], (sq[1][0] + c, sq[1][1]), (sq[2][0] + c, sq[2][1]), sq[2]]))
                if bottom:
                    b0, b1 = P('b', c4[0][0], c4[0][1], 0), P('b', c4[1][0], c4[1][1], 0)
                    ps.append(poly([(b0, nb), (b1, nb), (q[1], n), (q[0], n)], [(sq[0][0], sq[0][1] - c), (sq[1][0], sq[1][1] - c), sq[1], sq[0]]))
            s.chart(mat, ps, col, dens, glow)
        if bottom:
            q = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; B = [P('b', a, e, 0) for a, e in q]
            s.chart(mat, [poly([(p, nb) for p in B], [(p[0] + off[0], p[2] + off[2]) for p in B])], col, (s.dens if dens is None else dens) * 0.6, glow)
        if solid: s.block(x, z, w, d, h, y, rot)
        return s
    def block(s, x, z, w, d, h, y=0.0, rot=0.0):
        """something you bump into, stand on and shoot against (not drawn)"""
        if abs(rot) % 90 < 1e-6:
            if round(abs(rot) / 90) % 2: w, d = d, w
            s.boxes.append([round(v, 3) for v in (x, z, w, d, h, y)])
        else:
            a = math.radians(rot); ca, sa = math.cos(a), math.sin(a)
            s.hull([(x + ca * u + sa * v, z - sa * u + ca * v) for u, v in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2))], y, y + h)
    def hull(s, pts, y0, y1):
        A = sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))
        if A < 0: pts = pts[::-1]
        s.hulls.append([round(y0, 3), round(y1, 3)] + [round(c, 3) for p in pts for c in p])
    def prism(s, pts, y0, y1, mat='paint', col=0x888888, bev=0.05, smooth=False, solid=False, top=True, bottom=None, dens=None, glow=0.0, scale1=1.0, c=None, side=True):
        """upright column over any convex outline [(x,z)...] with a bevelled top edge"""
        A = sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))
        P = np.array(pts if A < 0 else pts[::-1], float); n = len(P)   # so that the outside faces outward
        if bottom is None: bottom = y0 > 0.02
        cen = P.mean(0) if c is None else np.array(c, float); P1 = cen + (P - cen) * scale1
        e = np.roll(P, -1, 0) - P; L = np.linalg.norm(e, axis=1); en = np.stack([-e[:, 1], e[:, 0]], 1) / L[:, None]
        if ((P.mean(0) - P[0]) @ en[0]) > 0: en = -en
        vn = unit_rows(en + np.roll(en, 1, 0)); b = min(bev, (y1 - y0) * 0.45)
        k = 1 / np.maximum(0.3, (vn * en).sum(1)); In = P1 - vn * (b * k)[:, None]
        d3 = lambda p, y: (p[0], y, p[1]); up = V(0, 1, 0)
        if side:
            run = 0; strip = []
            for i in range(n):
                j = (i + 1) % n; w = L[i]; na, nb_ = (vn[i], vn[j]) if smooth else (en[i], en[i]); na, nb_ = V(na[0], 0, na[1]), V(nb_[0], 0, nb_[1])
                q = np.array([d3(P[j], y0), d3(P[i], y0), d3(P1[i], y1 - b), d3(P1[j], y1 - b)]); 
                f = np.cross(q[1] - q[0], q[2] - q[0]); flip = f @ na < 0
                st = np.array([(run + w, y0), (run, y0), (run, y1 - b), (run + w, y1 - b)]) * V(-1, 1)
                N = np.array([nb_, na, na, nb_])
                if flip: q, st, N = q[::-1], st[::-1], N[::-1]
                (strip if smooth else (one := [])).append((q, N, st, st))
                if not smooth: s.chart(mat, one, col, dens, glow)
                run += w
            if smooth: s.chart(mat, strip, col, dens, glow)
        for on, y, ny, src, ring in ((top, y1, up, In, True), (bottom, y0, -up, P, False)):
            if not on: continue
            ps = []; q = np.array([d3(p, y) for p in src]); st = np.stack([q[:, 0], -q[:, 2] * ny[1]], 1)
            if sum(np.cross(q[i] - q[0], q[(i + 1) % n] - q[0]) @ ny for i in range(1, n - 1)) < 0: q, st = q[::-1], st[::-1]
            ps.append((q, np.repeat(ny[None], n, 0), st, st))
            if ring and b > 0.001:
                for i in range(n):
                    j = (i + 1) % n; na, nb_ = (vn[i], vn[j]) if smooth else (en[i], en[i])
                    r = np.array([d3(P1[j], y1 - b), d3(P1[i], y1 - b), d3(In[i], y1), d3(In[j], y1)]); N = np.array([V(nb_[0], 0, nb_[1]), V(na[0], 0, na[1]), up, up])
                    o = vn * b * 0.3; rs = np.array([P1[j] + o[j], P1[i] + o[i], In[i], In[j]]) * V(1, -1)
                    if np.cross(r[1] - r[0], r[2] - r[0]) @ (V(en[i][0], 1, en[i][1])) < 0: r, N, rs = r[::-1], N[::-1], rs[::-1]
                    ps.append((r, N, rs, rs))
            s.chart(mat, ps, col, dens, glow)
        if solid: s.hull([tuple(p) for p in P], y0, y1)
        return s
    def cyl(s, x, z, r, h, y=0.0, seg=20, r1=None, rot=0.0, smooth=True, **k):
        return s.prism([(x + r * math.cos(2 * math.pi * i / seg + rot), z + r * math.sin(2 * math.pi * i / seg + rot)) for i in range(seg)], y, y + h, smooth=smooth, scale1=1 if r1 is None else r1 / r, c=(x, z), **k)
    def ramp(s, x, z, w, d, h, dir, y=0.0, mat='paint', col=0x888888, solid=True, bev=0.0, dens=None, side_col=None, steps=0):
        """wedge that rises toward dir (+x -x +z -z)"""
        x0, x1, z0, z1 = x - w / 2, x + w / 2, z - d / 2, z + d / 2
        H = {'+x': lambda X, Z: (X - x0) / w, '-x': lambda X, Z: (x1 - X) / w, '+z': lambda X, Z: (Z - z0) / d, '-z': lambda X, Z: (z1 - Z) / d}[dir]
        t = lambda X, Z: y + h * H(X, Z); c = [(x0, z1), (x1, z1), (x1, z0), (x0, z0)]; sc = side_col or col
        if steps:
            for i in range(steps):
                a, e = i / steps, (i + 1) / steps
                if dir[1] == 'x': lo, hi = (x0 + w * a, x0 + w * e) if dir[0] == '+' else (x1 - w * e, x1 - w * a); s.box((lo + hi) / 2, z, hi - lo + 0.01, d, h * e, y, mat, col, 0.03, bottom=False, dens=dens)
                else: lo, hi = (z0 + d * a, z0 + d * e) if dir[0] == '+' else (z1 - d * e, z1 - d * a); s.box(x, (lo + hi) / 2, w, hi - lo + 0.01, h * e, y, mat, col, 0.03, bottom=False, dens=dens)
        else:
            s.face(mat, [(X, t(X, Z), Z) for X, Z in c], col, dens=dens)
            for i in range(4):
                (ax, az), (bx, bz) = c[i], c[(i + 1) % 4]; ta, tb = t(ax, az), t(bx, bz)
                p = [(ax, y, az), (bx, y, bz)] + ([(bx, tb, bz)] if tb > y + 1e-6 else []) + ([(ax, ta, az)] if ta > y + 1e-6 else [])
                if len(p) > 2: s.face(mat, p, sc, dens=dens)
        if solid: s.ramps.append([round(v, 3) for v in (x, z, w, d, h, y)] + [dir])
        return s
    def extrude(s, prof, axis, a, b, mat='paint', col=0x888888, caps=True, closed=True, smooth=False, at=(0, 0), dens=None, glow=0.0):
        """a 2D outline [(u,v up)...] pulled along x or z. closed=False makes an open strip (seen from the left side of the path)"""
        n = len(prof); f3 = (lambda u, v, t: (t, v + at[1], u + at[0])) if axis == 'x' else (lambda u, v, t: (u + at[0], v + at[1], t))
        P = np.array(prof, float); m = n if closed else n - 1; e = np.array([P[(i + 1) % n] - P[i] for i in range(m)]); L = np.linalg.norm(e, axis=1)
        area = sum(P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1] for i in range(n)) if closed else 1
        sg = 1 if area > 0 else -1; en = np.stack([e[:, 1], -e[:, 0]], 1) / np.maximum(L, 1e-9)[:, None] * sg
        vn = np.array([unit((en[i % m] if (closed or i < m) else 0) + (en[i - 1] if (closed or i > 0) else 0)) for i in range(n)]) if smooth else None
        N3 = (lambda q: V(0, q[1], q[0])) if axis == 'x' else (lambda q: V(q[0], q[1], 0)); run = 0; strip = []
        for i in range(m):
            j = (i + 1) % n; na, nb_ = (N3(vn[i]), N3(vn[j])) if smooth else (N3(en[i]),) * 2
            q = np.array([f3(*P[i], a), f3(*P[i], b), f3(*P[j], b), f3(*P[j], a)]); st = np.array([(a, run), (b, run), (b, run + L[i]), (a, run + L[i])]); N = np.array([na, na, nb_, nb_])
            if np.cross(q[1] - q[0], q[2] - q[0]) @ N3(en[i]) < 0: q, st, N = q[::-1], st[::-1], N[::-1]
            if smooth: strip.append((q, N, st, st))
            else: s.chart(mat, [(q, N, st, st)], col, dens, glow)
            run += L[i]
        if smooth: s.chart(mat, strip, col, dens, glow)
        if caps and closed:
            for t, sgn in ((a, -1), (b, 1)):
                nn = V(sgn, 0, 0) if axis == 'x' else V(0, 0, sgn); s.concave(mat, P, lambda p: f3(p[0], p[1], t), nn, col, dens, glow)
    def concave(s, mat, P, to3, nn, col, dens=None, glow=0.0):
        """flat face of any outline, cut into triangles, sharing one light chart"""
        ps = []
        for tri in earclip(P):
            q = np.array([to3(P[i]) for i in tri]); st = np.array([P[i] for i in tri], float)
            if np.cross(q[1] - q[0], q[2] - q[0]) @ nn < 0: q, st = q[::-1], st[::-1]
            ps.append((q, np.repeat(nn[None], 3, 0), st, st))
        s.chart(mat, ps, col, dens, glow)
    def tube(s, path, r, seg=8, mat='metal', col=0x888888, caps=True, dens=0.5, glow=0.0, closed=False, r_end=None):
        P = np.array(path, float); n = len(P); rings = []; prev = None; run = 0; R0 = r
        for i in range(n):
            t = unit((P[(i + 1) % n] - P[i - 1]) if closed or 0 < i < n - 1 else (P[1] - P[0] if i == 0 else P[-1] - P[-2]))
            if prev is None: ref = V(0, 1, 0) if abs(t[1]) < 0.9 else V(1, 0, 0); u = unit(np.cross(t, ref))
            else: u = unit(prev - t * (prev @ t))
            prev = u; v = np.cross(t, u); rr = R0 if r_end is None else R0 + (r_end - R0) * i / (n - 1)
            rings.append([(P[i] + rr * (math.cos(a) * u + math.sin(a) * v), math.cos(a) * u + math.sin(a) * v) for a in [2 * math.pi * k / seg for k in range(seg)]])
        ps = []; m = n if closed else n - 1; ln = 2 * math.pi * r / seg
        for i in range(m):
            A, B = rings[i], rings[(i + 1) % n]; w = np.linalg.norm(P[(i + 1) % n] - P[i])
            for k in range(seg):
                l = (k + 1) % seg; q = [A[k], A[l], B[l], B[k]]; pts = np.array([x[0] for x in q]); N = np.array([x[1] for x in q]); st = np.array([(run, k * ln), (run, (k + 1) * ln), (run + w, (k + 1) * ln), (run + w, k * ln)])
                if np.cross(pts[1] - pts[0], pts[2] - pts[0]) @ N.sum(0) < 0: pts, N, st = pts[::-1], N[::-1], st[::-1]
                ps.append((pts, N, st, st))
            run += w
        s.chart(mat, ps, col, dens, glow)
        if caps and not closed:
            for ring, d in ((rings[0], P[0] - P[1]), (rings[-1], P[-1] - P[-2])):
                pts = [x[0] for x in ring]
                if np.cross(pts[1] - pts[0], pts[2] - pts[1]) @ d < 0: pts = pts[::-1]
                s.face(mat, pts, col, dens=dens, glow=glow)
    def ring(s, x, z, y, r0, r1, seg=48, mat='paint', col=0x888888, a0=0.0, a1=360.0, dens=None, glow=0.0, h=0.0, poly_rot=0.0):
        """flat ring (or slice of one) facing up, with an edge of height h"""
        full = abs(a1 - a0) >= 359.9; n = seg; A = [math.radians(a0 + (a1 - a0) * i / n + poly_rot) for i in range(n + 1)]; ps = []; up = np.repeat(V(0, 1, 0)[None], 4, 0)
        for i in range(n):
            q = np.array([(x + r * math.cos(a), y, z + r * math.sin(a)) for r, a in ((r0, A[i]), (r0, A[i + 1]), (r1, A[i + 1]), (r1, A[i]))]); st = np.stack([q[:, 0], -q[:, 2]], 1); ps.append((q, up, st, st))
        s.chart(mat, ps, col, dens, glow)
        if h > 0:
            for r, sg in ((r1, 1), (r0, -1)):
                ps = []; w = r * abs(A[1] - A[0])
                for i in range(n):
                    q = np.array([(x + r * math.cos(a), yy, z + r * math.sin(a)) for a, yy in ((A[i + 1], y - h), (A[i], y - h), (A[i], y), (A[i + 1], y))]); N = np.array([(sg * math.cos(a), 0, sg * math.sin(a)) for a in (A[i + 1], A[i], A[i], A[i + 1])]); st = np.array([((i + 1) * w, 0), (i * w, 0), (i * w, h), ((i + 1) * w, h)])
                    if sg < 0: q, N, st = q[::-1], N[::-1], st[::-1]
                    ps.append((q, N, st, st))
                s.chart(mat, ps, col, dens, glow)
    def ball(s, x, y, z, r, seg=14, rows=8, mat='paint', col=0x888888, sy=1.0, sx=1.0, sz=1.0, y_min=-1.0, jitter=0.0, dens=0.6, glow=0.0, flat=False):
        th = [math.pi * i / rows for i in range(rows + 1)]; J = 1 + jitter * (s.rng.random((rows + 1, seg)) - 0.5) * 2; J[0], J[-1] = 1, 1
        def pt(i, k):
            k %= seg; a = 2 * math.pi * k / seg; n = V(math.sin(th[i]) * math.cos(a), max(y_min, math.cos(th[i])), math.sin(th[i]) * math.sin(a)); return V(x, y, z) + n * V(sx, sy, sz) * r * J[i, k], unit(n / V(sx, sy, sz))
        ps = []; ln = math.pi * r / rows
        for i in range(rows):
            for k in range(seg):
                q = [pt(i, k), pt(i, k + 1), pt(i + 1, k + 1), pt(i + 1, k)]; st = [(k * ln * 2 * rows / seg, -i * ln), ((k + 1) * ln * 2 * rows / seg, -i * ln), ((k + 1) * ln * 2 * rows / seg, -(i + 1) * ln), (k * ln * 2 * rows / seg, -(i + 1) * ln)]
                if i == 0: q, st = q[1:], st[1:]
                elif i == rows - 1: q, st = q[:3], st[:3]
                P = np.array([a[0] for a in q]); N = np.array([a[1] for a in q]); st = np.array(st)
                nn = np.cross(P[1] - P[0], P[2] - P[0])
                if np.linalg.norm(nn) < 1e-9: continue
                if nn @ N.sum(0) < 0: P, N, st, nn = P[::-1], N[::-1], st[::-1], -nn
                if flat: N = np.repeat(unit(nn)[None], len(P), 0)
                ps.append((P, N, st, st))
        s.chart(mat, ps, col, dens, glow)
    def grid(s, P, mat, col, double=False, dens=0.6, flat=False, glow=0.0, out=None):
        """smooth sheet from a grid of points [rows][cols]"""
        P = np.array(P, float); r, c = P.shape[:2]
        if out is not None:   # turn it so its front looks toward 'out'
            i, k = r // 2, c // 2; i, k = min(i, r - 2), min(k, c - 2); n0 = sum(np.cross(P[a, b + 1] - P[a, b], P[a + 1, b] - P[a, b]) for a in range(r - 1) for b in range(c - 1))
            if n0 @ V(*out) < 0: P = P[::-1]
        du = np.gradient(P, axis=1); dv = np.gradient(P, axis=0); N = np.cross(du, dv); N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9)
        U = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[r // 2], axis=0), axis=1))]); W = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[:, c // 2], axis=0), axis=1))])
        for sg in ((1, -1) if double else (1,)):
            ps = []
            for i in range(r - 1):
                for k in range(c - 1):
                    id_ = [(i, k), (i, k + 1), (i + 1, k + 1), (i + 1, k)]; q = np.array([P[a] + (N[a] * sg * 0.006 if double else 0) for a in id_]); n = np.array([N[a] * sg for a in id_]); st = np.array([(U[a[1]], W[a[0]]) for a in id_])
                    nn = np.cross(q[1] - q[0], q[2] - q[0]) + np.cross(q[2] - q[0], q[3] - q[0])
                    if nn @ n.sum(0) < 0: q, n, st = q[::-1], n[::-1], st[::-1]
                    if flat: n = np.repeat(unit(nn * (1 if nn @ (N[id_[0]] * sg) > 0 else -1))[None], 4, 0)
                    ps.append((q, n, st, st))
            s.chart(mat, ps, col, dens, glow)
    def puff(s, x, z, w, d, h, y=0.0, col=0x888888, r=0.35, bulge=0.12, ribs=(0, 0), rot=0.0, solid=False, mat='vinyl', n=9, dens=None, rib=0.09, bottom=False, tilt=None, lite=False):
        """blown-up shape: soft corners, a round belly and, with ribs=(along x, along z), welded air tubes"""
        hx, hy, hz = w / 2, h / 2, d / 2; r = min(r, hx * 0.98, hy * 0.98, hz * 0.98); ca, sa = math.cos(math.radians(rot)), math.sin(math.radians(rot)); R = np.array([[ca, 0, sa], [0, 1, 0], [-sa, 0, ca]])
        if tilt is not None: t_ = math.radians(tilt); R = R @ np.array([[1, 0, 0], [0, math.cos(t_), -math.sin(t_)], [0, math.sin(t_), math.cos(t_)]])
        H = V(hx, hy, hz)
        def line(L, k, m):   # points across a face: dense at the round corners and at the welds
            if lite: return np.array([-L, -L + r * 0.75, L - r * 0.75, L])
            e = [-L, -L + r * 0.3, -L + r]; q = np.linspace(-L + r, L - r, max(2, (k * 4 + 1) if k else m)); return np.unique(np.round(np.concatenate([e, q, [L - r, L - r * 0.3, L]]), 5))
        def surf(ax, sg):
            u, v = [a for a in (0, 1, 2) if a != ax]; kr = {0: ribs[0], 2: ribs[1], 1: 0}; U, W = line(H[u], kr[u], 4), line(H[v], kr[v], 4); P = np.zeros((len(W), len(U), 3))
            for j, b in enumerate(W):
                for i, a in enumerate(U):
                    p = np.zeros(3); p[ax] = sg * H[ax]; p[u] = a; p[v] = b; c = np.clip(p, -(H - r), H - r); nn = p - c; q = c + unit(nn) * r; ku, kv = a / H[u], b / H[v]; bl = bulge * max(0, 1 - ku ** 4) * max(0, 1 - kv ** 4)
                    for t, k in ((a / (H[u] - r * 0.5), kr[u]), (b / (H[v] - r * 0.5), kr[v])):
                        if k and abs(t) < 1: bl += rib * (abs(math.sin(math.pi * (t + 1) / 2 * k)) ** 0.6 - 1) * (1 if ax != 1 else 0.7)
                    q[ax] += sg * bl; P[j, i] = R @ q + V(x, y + hy, z)
            du = np.cross(P[0, 1] - P[0, 0] if len(U) > 1 else 0, P[1, 0] - P[0, 0]); m = np.cross(P[len(W) // 2, len(U) // 2 + 1] - P[len(W) // 2, len(U) // 2], P[len(W) // 2 + 1, len(U) // 2] - P[len(W) // 2, len(U) // 2]); o = np.zeros(3); o[ax] = sg
            if m @ (R @ o) < 0: P = P[:, ::-1]
            s.grid(P, mat, col, dens=dens if dens is not None else s.dens)
        for ax, sg in ((0, 1), (0, -1), (2, 1), (2, -1), (1, 1)) + (((1, -1),) if bottom or y > 0.3 else ()): surf(ax, sg)
        if solid: s.block(x, z, w - r * 0.3, d - r * 0.3, h, y, rot)
        return s
    def lathe(s, x, z, prof, seg=24, mat='paint', col=0x888888, dens=None, glow=0.0, solid=None):
        """round shape from an outline [(radius, y)...] going up"""
        A = np.linspace(0, 2 * math.pi, seg + 1); P = [[(x + r * math.cos(a), y, z - r * math.sin(a)) for a in A] for r, y in prof]; s.grid(P, mat, col, dens=dens if dens is not None else s.dens, glow=glow)
        if solid: s.hull([(x + solid[0] * math.cos(2 * math.pi * i / 10), z + solid[0] * math.sin(2 * math.pi * i / 10)) for i in range(10)], solid[1], solid[2])
    # ------------------------------------------------------------ pictures: signs, arrows, markings
    def image(s, name, im): s.imgs[name] = im.convert('RGBA')
    def decal(s, name, c, w, h=None, n=(0, 1, 0), up=(0, 0, -1), off=0.012, col=0xffffff, glow=0.0, dens=0.5):
        im = s.imgs[name]; h = h or w * im.height / im.width; n = unit(V(*n)); up = unit(V(*up)); r = np.cross(up, n); c = V(*c) + n * off
        P = np.array([c - r * w / 2 - up * h / 2, c + r * w / 2 - up * h / 2, c + r * w / 2 + up * h / 2, c - r * w / 2 + up * h / 2])
        s.charts.append(dict(mat='decal', polys=[(P, np.repeat(n[None], 4, 0), np.array([(0, 0), (w, 0), (w, h), (0, h)], float), np.array([(0, 0), (1, 0), (1, 1), (0, 1)], float))], col=col, dens=dens, glow=glow, layer=s.layer, img=name))
    # ------------------------------------------------------------ lamps only for the bake
    def lamp(s, kind, pos, power, col=0xffffff, size=1.0, size_y=None, dir=(0, -1, 0), angle=3.0, spot=60): s.lamps.append((kind, pos, power, col, size, size_y, dir, angle, spot))

def unit_rows(a): return a / np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9)
def earclip(P):
    P = [tuple(p) for p in P]; idx = list(range(len(P))); area = sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P)))
    if area < 0: idx = idx[::-1]
    cr = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); out = []; guard = 0
    while len(idx) > 3 and guard < 10000:
        guard += 1; ok = False
        for k in range(len(idx)):
            i, j, l = idx[k - 1], idx[k], idx[(k + 1) % len(idx)]; a, b, c = P[i], P[j], P[l]
            if cr(a, b, c) <= 1e-12: continue
            if any(cr(a, b, P[m]) > -1e-12 and cr(b, c, P[m]) > -1e-12 and cr(c, a, P[m]) > -1e-12 for m in idx if m not in (i, j, l) and P[m] not in (a, b, c)): continue
            out.append((i, j, l)); idx.pop(k); ok = True; break
        if not ok: idx.pop(0)
    if len(idx) == 3: out.append(tuple(idx))
    return out

# ---------------------------------------------------------------- light chart packing (rows of rectangles, sorted by height)
def pack(rects, size, pad):
    """rects = [(w,h)...] in pixels; returns [(x,y,rot)] or None if they do not fit. Skyline packing"""
    if len(rects) > 20000:   # very big maps: simple rows, tallest first (almost as tight, and fast)
        R = np.array(rects, int); W = R.max(1) + pad; H = R.min(1) + pad; rot = R[:, 1] > R[:, 0]; o = np.lexsort((-W, -H)); out = [None] * len(rects); x = y = h = 0
        gaps = []
        for i in o:
            w, k = int(W[i]), int(H[i])
            if x + w > size: gaps.append([x, y, h]); x, y = 0, y + h; h = 0
            if h == 0: h = k
            if y + k > size: return None
            out[i] = (x, y, bool(rot[i])); x += w
        return out
    order = sorted(range(len(rects)), key=lambda i: (-min(rects[i]), -max(rects[i]))); sky = [(0, 0, size)]; out = [None] * len(rects)
    order = sorted(range(len(rects)), key=lambda i: -max(rects[i]) * 4 - min(rects[i]))
    for i in order:
        w0, h0 = rects[i][0] + pad, rects[i][1] + pad; best = None
        for rot, (w, h) in enumerate(((w0, h0), (h0, w0))):
            for k in range(len(sky)):
                x = sky[k][0]
                if x + w > size: break
                y = 0; j = k; rem = w
                while rem > 0: y = max(y, sky[j][1]); rem -= sky[j][2]; j += 1
                if y + h <= size and (best is None or (y + h, x) < best[:2]): best = (y + h, x, y, rot, w, h)
        if best is None: return None
        _, x, y, rot, w, h = best; out[i] = (x, y, rot); ns = []
        for sx, sy, sw in sky:
            if sx + sw <= x or sx >= x + w: ns.append((sx, sy, sw)); continue
            if sx < x: ns.append((sx, sy, x - sx))
            if sx + sw > x + w: ns.append((x + w, sy, sx + sw - x - w))
        ns.append((x, y + h, w)); ns.sort(); mg = [ns[0]]
        for t in ns[1:]:
            if t[1] == mg[-1][1]: mg[-1] = (mg[-1][0], t[1], mg[-1][2] + t[2])
            else: mg.append(t)
        sky = mg
    return out
def layout(S, pad=2):
    lit = [c for c in S.charts if c['mat'] not in ('light', 'lava') and c['layer'] == 'main']; dims = []
    for c in lit:
        a = np.concatenate([p[2] for p in c['polys']]); c['lo'] = a.min(0); c['dens'] *= MATD.get(c['mat'], 1); dims.append((a.max(0) - a.min(0)) * c['dens'])
    dims = np.array(dims); area = (dims[:, 0] * dims[:, 1]).sum(); hi = math.sqrt(S.lm ** 2 / area) * 1.02; lo = hi * 0.3; best = None
    for _ in range(9):
        k = (lo + hi) / 2 if best else lo; R = [(max(2, math.ceil(w * k) + 1), max(2, math.ceil(h * k) + 1)) for w, h in dims]
        r = pack(R, S.lm - pad, pad) if max(max(x) for x in R) < S.lm - pad * 2 else None
        if r: best = (k, R, r); lo = k
        elif best is None: lo *= 0.7; hi = lo * 1.6; continue
        else: hi = k
        if hi - lo < 0.02 * hi: break
    k, R, r = best
    for c, (w, h), (x, y, rot) in zip(lit, R, r):
        c['lm'] = []
        for p in c['polys']:
            t = (p[2] - c['lo']) * c['dens'] * k + 0.5   # texel centres, so neighbours never bleed in
            if rot: t = np.stack([h - t[:, 1], t[:, 0]], 1)
            c['lm'].append((t + (x + pad, y + pad)) / S.lm)
    print(f'[{S.name}] light map {S.lm}px, {k:.1f} texels per metre, {len(lit)} charts, {sum((a+pad)*(b+pad) for a,b in R)/S.lm**2:.0%} used'); return k
def decal_atlas(S, out):
    from PIL import Image
    if not S.imgs: return {}
    names = list(S.imgs); size = 512
    while True:
        r = pack([S.imgs[n].size for n in names], size, 4)
        if r and size <= 4096: break
        size *= 2
    A = Image.new('RGBA', (size, size), (0, 0, 0, 0)); uv = {}
    for n, (x, y, rot) in zip(names, r):
        im = S.imgs[n]; im2 = im.rotate(90, expand=True) if rot else im; A.paste(im2, (x + 2, y + 2)); uv[n] = (x + 2, y + 2, im.width, im.height, rot)
    # keep the colour under the see-through parts close to the drawing, so edges stay clean when far away
    a = np.array(A); solid = a[..., 3] > 8; import cv2
    rgbp = a[..., :3].astype(np.float32) * solid[..., None]; w = solid.astype(np.float32)
    for sig in (2, 6, 16, 40): bl, bw = cv2.GaussianBlur(rgbp, (0, 0), sig), cv2.GaussianBlur(w, (0, 0), sig); fill = (w < 0.5) & (bw > 1e-3); rgbp[fill] = bl[fill] / bw[fill][:, None]; w[fill] = 1
    a[..., :3] = np.clip(rgbp, 0, 255); Image.fromarray(a).save(out, quality=90, method=6, exact=True)
    f = {}
    for n, (x, y, w_, h_, rot) in uv.items(): f[n] = (x / size, y / size, w_ / size, h_ / size, rot)
    print(f'[{S.name}] decal sheet {size}px'); return f
def write_glb(path, prims):
    """prims = {name: dict(pos,nrm,uv,lm,col(uint8 n x 4),idx)}"""
    bin_ = b''; views, acc, meshes, nodes, mats = [], [], [], [], []
    def add(a, typ, ct, target, norm=False, mm=False):
        nonlocal bin_
        bin_ += b'\0' * (-len(bin_) % 4); views.append(dict(buffer=0, byteOffset=len(bin_), byteLength=a.nbytes, target=target)); bin_ += a.tobytes()
        d = dict(bufferView=len(views) - 1, componentType=ct, count=len(a), type=typ)
        if norm: d['normalized'] = True
        if mm: d['min'], d['max'] = a.min(0).tolist(), a.max(0).tolist()
        acc.append(d); return len(acc) - 1
    for n, p in prims.items():
        at = dict(POSITION=add(p['pos'].astype('<f4'), 'VEC3', 5126, 34962, mm=True), NORMAL=add(p['nrm'].astype('<f4'), 'VEC3', 5126, 34962), TEXCOORD_0=add(p['uv'].astype('<f4'), 'VEC2', 5126, 34962), TEXCOORD_1=add(p['lm'].astype('<f4'), 'VEC2', 5126, 34962), COLOR_0=add(p['col'].astype('u1'), 'VEC4', 5121, 34962, norm=True))
        mats.append(dict(name=n, pbrMetallicRoughness=dict(baseColorFactor=[1, 1, 1, 1]))); meshes.append(dict(name=n, primitives=[dict(attributes=at, indices=add(p['idx'].astype('<u4').reshape(-1), 'SCALAR', 5125, 34963), material=len(mats) - 1)])); nodes.append(dict(name=n, mesh=len(meshes) - 1))
    js = json.dumps(dict(asset=dict(version='2.0', generator='Rift Rush kit'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, materials=mats, accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(bin_))]), separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4); bin_ += b'\0' * (-len(bin_) % 4)
    with open(path, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(bin_)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bin_), 0x004E4942) + bin_)

# ---------------------------------------------------------------- Blender: put the pieces in a scene and bake
def to_b(p): return np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)
def blender_scene(S, world):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    im = bpy.data.images.new('light', S.lm, S.lm, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'; objs = {}
    def mat(name, glow):
        m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'col'
        if name == 'lava':
            e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (1.0, 0.22, 0.03, 1); e.inputs[1].default_value = 1.5; nt.links.new(e.outputs[0], o.inputs[0])
        elif name == 'light':
            e = nt.nodes.new('ShaderNodeEmission'); at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'glow'; nt.links.new(vc.outputs[0], e.inputs[0]); nt.links.new(at.outputs['Fac'], e.inputs[1]); nt.links.new(e.outputs[0], o.inputs[0])
        elif name == 'glass':
            t = nt.nodes.new('ShaderNodeBsdfTransparent'); d = nt.nodes.new('ShaderNodeBsdfDiffuse'); mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = 0.25; nt.links.new(vc.outputs[0], d.inputs[0]); nt.links.new(t.outputs[0], mx.inputs[1]); nt.links.new(d.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o.inputs[0])
        else: d = nt.nodes.new('ShaderNodeBsdfDiffuse'); nt.links.new(vc.outputs[0], d.inputs[0]); nt.links.new(d.outputs[0], o.inputs[0])
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'lm'; nt.links.new(uv.outputs[0], t.inputs[0]); nt.nodes.active = t; t.select = True; return m
    mats = {}
    for grp in ('main', 'decal', 'light'):
        cs = [c for c in S.charts if c['layer'] == 'main' and (c['mat'] if c['mat'] in ('decal', 'light') else 'light' if c['mat'] == 'lava' else 'main') == grp]
        if not cs: continue
        vs, fs, ns, uv, cl, gl, mi, names = [], [], [], [], [], [], [], []; n = 0
        for c in cs:
            if c['mat'] not in names: names.append(c['mat'])
            k = names.index(c['mat']); lc = lin(rgb(c['col']))
            for i, p in enumerate(c['polys']):
                m = len(p[0]); vs.append(to_b(p[0])); ns.append(to_b(p[1])); uv.append(c['lm'][i] if 'lm' in c else np.zeros((m, 2))); cl.append(np.tile((*lc, 1), (m, 1))); gl += [c['glow']] * m; fs.append(list(range(n, n + m))); mi.append(k); n += m
        me = bpy.data.meshes.new(grp); me.from_pydata(np.concatenate(vs).tolist(), [], fs); me.polygons.foreach_set('material_index', mi); u = me.uv_layers.new(name='lm'); f = np.concatenate(uv); f = np.stack([f[:, 0], 1 - f[:, 1]], 1); u.data.foreach_set('uv', f.ravel())
        a = me.color_attributes.new('col', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.concatenate(cl).ravel().astype('f4')); g = me.attributes.new('glow', 'FLOAT', 'POINT'); g.data.foreach_set('value', np.array(gl, 'f4'))
        for nme in names: mats.setdefault(nme, None) or mats.__setitem__(nme, mat(nme, 0)); me.materials.append(mats[nme])
        me.normals_split_custom_set(unit_rows(np.concatenate(ns)).tolist()); me.update(); ob = bpy.data.objects.new(grp, me); sc.collection.objects.link(ob); objs[grp] = ob
    if 'decal' in objs:
        d = objs['decal']; d.visible_shadow = d.visible_diffuse = d.visible_glossy = d.visible_transmission = False
    for kind, pos, power, col, size, sy, dr, angle, spot in S.lamps:
        l = bpy.data.lights.new('l', {'sun': 'SUN', 'area': 'AREA', 'point': 'POINT', 'spot': 'SPOT'}[kind]); l.energy = power; l.color = lin(rgb(col))
        if kind == 'sun': l.angle = math.radians(angle)
        elif kind == 'area':
            l.shape = 'RECTANGLE'; l.size = size; l.size_y = sy or size
        else: l.shadow_soft_size = size
        if kind == 'spot': l.spot_size = math.radians(spot); l.spot_blend = 0.6
        o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = to_b(V(*pos)); from mathutils import Vector; o.rotation_euler = Vector(to_b(V(*dr))).to_track_quat('-Z', 'Y').to_euler()
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputWorld'); bg = nt.nodes.new('ShaderNodeBackground')
    top, hor, k = world; tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -0.1; mr.inputs[2].default_value = 0.6; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
    mx.inputs[6].default_value = (*lin(rgb(hor)), 1); mx.inputs[7].default_value = (*lin(rgb(top)), 1); nt.links.new(tc.outputs['Generated'], sep.inputs[0]); nt.links.new(sep.outputs[2], mr.inputs[0]); nt.links.new(mr.outputs[0], mx.inputs[0]); nt.links.new(mx.outputs[2], bg.inputs[0]); bg.inputs[1].default_value = k; nt.links.new(bg.outputs[0], o.inputs[0])
    return sc, im, objs
def bake(S, world, samples=64, bounces=4):
    import bpy
    sc, im, objs = blender_scene(S, world); sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = samples; cy.use_adaptive_sampling = False; cy.max_bounces = bounces; cy.diffuse_bounces = bounces; cy.sample_clamp_indirect = 6; cy.use_denoising = False; sc.render.threads_mode = 'AUTO'
    t = time.time()
    for g in ('main', 'decal'):
        if g not in objs: continue
        for o in sc.objects: o.select_set(False)
        objs[g].select_set(True); bpy.context.view_layer.objects.active = objs[g]
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=2, margin_type='EXTEND', use_clear=(g == 'main'), uv_layer='lm')
    a = np.empty(S.lm * S.lm * 4, 'f4'); im.pixels.foreach_get(a); a = a.reshape(S.lm, S.lm, 4)[::-1, :, :3].copy(); print(f'[{S.name}] baked {samples} samples in {time.time() - t:.0f}s'); return a, sc
def denoise(a):
    """Intel Open Image Denoise (ships inside Blender)"""
    import ctypes as C, glob
    lib = C.CDLL([f for p in sys.path for f in glob.glob(os.path.join(p, 'bpy', 'lib', 'libOpenImageDenoise.so*'))][0]); h, w = a.shape[:2]; src = np.ascontiguousarray(a, 'f4'); dst = np.zeros_like(src)
    for f in ('oidnNewDevice', 'oidnNewFilter'): getattr(lib, f).restype = C.c_void_p
    lib.oidnNewDevice.argtypes = [C.c_int]; lib.oidnCommitDevice.argtypes = [C.c_void_p]; lib.oidnNewFilter.argtypes = [C.c_void_p, C.c_char_p]; lib.oidnCommitFilter.argtypes = [C.c_void_p]; lib.oidnExecuteFilter.argtypes = [C.c_void_p]
    lib.oidnSetSharedFilterImage.argtypes = [C.c_void_p, C.c_char_p, C.c_void_p, C.c_int] + [C.c_size_t] * 5; lib.oidnGetDeviceError.argtypes = [C.c_void_p, C.POINTER(C.c_char_p)]; lib.oidnGetDeviceError.restype = C.c_int
    d = lib.oidnNewDevice(0); lib.oidnCommitDevice(d); f = lib.oidnNewFilter(d, b'RT'); lib.oidnSetFilterBool.argtypes = [C.c_void_p, C.c_char_p, C.c_bool]; lib.oidnSetFilterBool(f, b'hdr', True)
    for n, p in ((b'color', src), (b'output', dst)): lib.oidnSetSharedFilterImage(f, n, p.ctypes.data, 3, w, h, 0, 0, 0)
    lib.oidnCommitFilter(f); lib.oidnExecuteFilter(f); e = C.c_char_p(); k = lib.oidnGetDeviceError(d, C.byref(e))
    if k: print('denoise failed:', e.value); return a
    return dst
MATD = dict(metal=0.72, leaf=0.7, wood=0.9, fabric=0.8, glass=0.2)   # small busy parts need fewer light pixels than floors
def finish(S, light, scale=None):
    import cv2
    from PIL import Image
    d = os.path.join(ROOT, 'assets', 'maps', S.name); os.makedirs(d, exist_ok=True); du = decal_atlas(S, os.path.join(d, 'decal.webp'))
    if light is not None:
        m = scale or float(np.percentile(light.max(2), 99.7)); x = np.clip(light / m, 0, 1); x = np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055); x = x * 255 + (np.random.default_rng(0).random(x.shape) - 0.5) * 0.9; Image.fromarray(np.clip(np.round(x), 0, 255).astype('u1')).save(os.path.join(d, 'light.webp'), quality=88, method=6); S.scale = round(m, 4)
    prims = {}
    for c in S.charts:
        key = c['mat'] if c['layer'] == 'main' else c['layer'] + '_' + c['mat']; g = prims.setdefault(key, dict(pos=[], nrm=[], uv=[], lm=[], col=[], idx=[], n=0)); col = [round(v * 255) for v in rgb(c['col'])] + [min(255, round(c['glow'] * 16))]
        for i, p in enumerate(c['polys']):
            m = len(p[0]); g['pos'].append(p[0]); g['nrm'].append(unit_rows(p[1])); u = p[3]
            if 'img' in c:
                x, y, w, h, r = du[c['img']]; u = np.stack([x + u[:, 0] * w, y + (1 - u[:, 1]) * h], 1) if not r else np.stack([x + (1 - u[:, 1]) * h * 1, y + (1 - u[:, 0]) * w], 1)
            g['uv'].append(u); g['lm'].append(c['lm'][i] if 'lm' in c else np.zeros((m, 2))); g['col'].append(np.tile(col, (m, 1))); g['idx'] += [(g['n'], g['n'] + k, g['n'] + k + 1) for k in range(1, m - 1)]; g['n'] += m
    tris = 0
    for g in prims.values():
        for k in ('pos', 'nrm', 'uv', 'lm', 'col'): g[k] = np.concatenate(g[k])
        g['idx'] = np.array(g['idx']); tris += len(g['idx'])
    raw = os.path.join('/tmp', S.name + '_raw.glb'); write_glb(raw, prims); out = os.path.join(d, 'stage.glb'); gp = os.environ.get('GLTFPACK', '/home/claude/work/npm/node_modules/.bin/gltfpack')
    r = subprocess.run([gp, '-i', raw, '-o', out, '-cc', '-kn', '-km', '-kv', '-vtf', '-vp', '16', '-vn', '10'], capture_output=True, text=True)
    if r.returncode: print(r.stdout, r.stderr); raise SystemExit('gltfpack failed')
    print(f'[{S.name}] {tris} triangles, {len(prims)} parts, model {os.path.getsize(out) // 1024} KB, light {os.path.getsize(os.path.join(d, "light.webp")) // 1024 if light is not None else 0} KB')
    import hashlib; h = hashlib.md5()
    for f in ('stage.glb', 'light.webp', 'decal.webp'):
        if os.path.exists(os.path.join(d, f)): h.update(open(os.path.join(d, f), 'rb').read())
    return dict(boxes=S.boxes, ramps=S.ramps, hulls=S.hulls, light=getattr(S, 'scale', 1), decal=bool(S.imgs), v=h.hexdigest()[:8])
def save_def(S, extra):
    """adds this map's walk/shoot shapes to js/stages.js"""
    f = getattr(S, 'defs', None) or os.path.join(ROOT, 'js', 'stages.js'); cur = {}
    if os.path.exists(f):
        for ln in open(f):
            if ln.startswith('S.'): k, v = ln[2:].split(' = ', 1); cur[k] = v.rstrip().rstrip(';')
    cur[S.name] = json.dumps(extra, separators=(',', ':'))
    with open(f, 'w') as o: o.write('// Made by tools/blender (do not edit by hand): shapes you walk on and shoot against, one line per map.\n// boxes: x z w d h y   ramps: x z w d h y dir   hulls: y0 y1 x z x z ...\nexport const S = {};\n' + ''.join(f'S.{k} = {v};\n' for k, v in sorted(cur.items())))
