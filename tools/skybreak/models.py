# Skybreak: every model of the game, made with Blender (pip install bpy). Run: python models.py [names]
# Writes skybreak/models/*.adm (the same small file as Storm Fists: tools/models/pack.py)
import bpy, bmesh, math, random, sys, os
import numpy as np
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..', 'models'))
from pack import pack
OUT = os.path.join(H, '..', '..', 'skybreak', 'models'); os.makedirs(OUT, exist_ok=True)
R = random.Random(7)
def new(name='o'):
    m = bpy.data.meshes.new(name); o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o); return o
def from_bm(bm, name='o'):
    o = new(name); bm.to_mesh(o.data); bm.free(); return o
def mods(o, *L):
    for t, kw in L:
        k = o.modifiers.new(t, t)
        for a, v in kw.items(): setattr(k, a, v)
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg); m = bpy.data.meshes.new_from_object(e); o.modifiers.clear(); o.data = m; return o
def smooth(o, ang=0.6):
    for p in o.data.polygons: p.use_smooth = True
    o.data.set_sharp_from_angle(angle=ang); return o
# mesh -> arrays. col(p, n, i) gives the point colour; ao: how strong the baked shade is. Blender is z up, the game is y up
def arrays(o, col=None, ao=0.0, dist=1.0, rays=28, uv=None, ground=False):
    m = o.data; m.calc_loop_triangles(); nl = len(m.loops); co = np.empty(len(m.vertices)*3); m.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    nn = np.array([v[:] for v in (c.vector for c in m.corner_normals)]); vi = np.empty(nl, int); m.loops.foreach_get('vertex_index', vi); sh = np.ones(len(co))
    if ao > 0:
        bvh = BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get()); g = random.Random(3); D = []
        for i in range(rays):
            z = (i+.5)/rays; a = i*2.39996; r = math.sqrt(1-z*z); D.append(Vector((r*math.cos(a), r*math.sin(a), z)))
        for v in m.vertices:
            n = v.normal if v.normal.length > .1 else Vector((0, 0, 1)); q = Vector((0, 0, 1)).rotation_difference(n); h = 0
            for d in D:
                w = q @ d; p = v.co + n*.004*max(1, dist)
                if ground and w.z < 0 and -p.z/w.z < dist: h += 1-(-p.z/w.z)/dist; continue
                t = bvh.ray_cast(p, w, dist)
                if t[0]: h += 1-t[3]/dist
            sh[v.index] = 1-ao*h/rays
    P = co[vi]; C = np.ones((nl, 3)); 
    if col:
        base = [col(Vector(co[i]), m.vertices[i].normal, i) for i in range(len(co))]; C = np.array(base)[vi]
    C = C*sh[vi][:, None]; U = None
    if uv is not None: U = np.array(uv)[vi]
    key = np.round(np.concatenate([P*4000, nn*60, C*250]+([U*3000] if U is not None else []), 1)).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
    tr = np.array([t.loops[:] for t in m.loop_triangles]); I = inv[tr]; P, N, C = P[first], nn[first], C[first]
    d = {'p': np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1), 'n': np.stack([N[:, 0], N[:, 2], -N[:, 1]], 1), 'c': np.clip(C, 0, 1), 'i': I}
    if U is not None: d['uv'] = U[first]
    return d
def info(n, d): print(f'  {n}: {len(d["p"])} points, {len(d["i"])} triangles')
def write(name, parts, x=None):
    for k, d in parts.items(): info(name+'.'+k, d)
    print(name, pack(os.path.join(OUT, name+'.adm'), parts, x)//1024, 'KB')
fb = lambda p, s=1.0, o=4: noise.fractal(p*s, 1.0, 2.0, o)

# ---- the columns: six-sided stone, broken into pieces one on top of the other
def prism(r=1.0, h=1.0, seed=0, top=0.0, cuts=3):
    g = random.Random(seed); bm = bmesh.new(); ang = [i*math.pi/3 + g.uniform(-.09, .09) for i in range(6)]; rad = [r*g.uniform(.93, 1.05) for _ in range(6)]
    b = [bm.verts.new((rad[i]*math.cos(ang[i]), rad[i]*math.sin(ang[i]), 0)) for i in range(6)]; f = bm.faces.new(b[::-1]); 
    t = [bm.verts.new((rad[i]*math.cos(ang[i])*g.uniform(.98, 1.02), rad[i]*math.sin(ang[i])*g.uniform(.98, 1.02), h + top*math.cos(ang[i]-g.random()*.3))) for i in range(6)]; bm.faces.new(t)
    for i in range(6): bm.faces.new((b[i], b[(i+1) % 6], t[(i+1) % 6], t[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def stone(bm, seed, bev=.055, rough=.02, chips=3, cuts=2, size=1.0):
    g = random.Random(seed+99)
    for c in range(chips):  # corners that broke off
        v = g.choice([v for v in bm.verts]); n = (v.co - Vector((0, 0, .5*size))).normalized() + Vector((g.uniform(-.4, .4), g.uniform(-.4, .4), g.uniform(-.3, .3))); n.normalize()
        geo = bm.verts[:]+bm.edges[:]+bm.faces[:]; r = bmesh.ops.bisect_plane(bm, geom=geo, plane_co=v.co - n*g.uniform(.06, .22)*size, plane_no=n, clear_outer=True); e = [q for q in r['geom_cut'] if isinstance(q, bmesh.types.BMEdge)]
        if e: bmesh.ops.holes_fill(bm, edges=e)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.01); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = from_bm(bm); mods(o, ('BEVEL', dict(width=bev, segments=2, limit_method='ANGLE', angle_limit=.35, profile=.6)), ('TRIANGULATE', {}))
    if cuts: mods(o, ('SUBSURF', dict(subdivision_type='SIMPLE', levels=1, render_levels=1)))
    for v in o.data.vertices: q = fb(v.co + Vector((seed*7.3, 0, 0)), 2.1); v.co += v.normal*q*rough
    return smooth(o, .55)
def rockcol(p, n, i):
    k = .5 + .5*fb(p, 1.7); up = max(0, n.z); v = .78 + .2*k + .1*up; return (v, v*.985, v*.97)
def columns():
    P = {}
    for i in range(4):
        o = stone(prism(1, 1, 10+i), i, chips=2 if i else 1, cuts=0); P[f'seg{i}'] = arrays(o, rockcol, .35, .5, 16)
    for i in range(3):
        o = stone(prism(1, 1, 30+i, top=.16+.12*i), 40+i, chips=3, cuts=0); P[f'top{i}'] = arrays(o, rockcol, .35, .5, 16)
    g = random.Random(5)
    for i in range(8):  # splinters of a broken column
        bm = prism(1, 1.1, 50+i)
        for c in range(5):
            n = Vector((g.gauss(0, 1), g.gauss(0, 1), g.gauss(0, .9))).normalized(); r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=Vector((0, 0, .55))+n*g.uniform(.12, .38), plane_no=n, clear_outer=True); e = [q for q in r['geom_cut'] if isinstance(q, bmesh.types.BMEdge)]
            if e: bmesh.ops.holes_fill(bm, edges=e)
        o = stone(bm, 60+i, bev=.03, rough=.03, chips=0, cuts=0); c = sum((v.co for v in o.data.vertices), Vector())/len(o.data.vertices); m = max((v.co-c).length for v in o.data.vertices)
        for v in o.data.vertices: v.co = (v.co-c)/m
        P[f'sh{i}'] = arrays(o, rockcol)
    for i in range(4):  # plates of the ground
        q = random.Random(80+i); n = q.choice([5, 6, 6, 7]); bm = bmesh.new(); a = [(k+q.uniform(-.25, .25))/n*math.tau for k in range(n)]; rr = [q.uniform(.75, 1.05) for _ in range(n)]
        lo = [bm.verts.new((rr[k]*.93*math.cos(a[k]), rr[k]*.93*math.sin(a[k]), -.34)) for k in range(n)]; hi = [bm.verts.new((rr[k]*math.cos(a[k]), rr[k]*math.sin(a[k]), 0)) for k in range(n)]; bm.faces.new(lo[::-1]); bm.faces.new(hi)
        for k in range(n): bm.faces.new((lo[k], lo[(k+1) % n], hi[(k+1) % n], hi[k]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = stone(bm, 90+i, bev=.04, rough=.02, chips=2, size=.5, cuts=0)
        P[f'slab{i}'] = arrays(o, lambda p, n, i: (1, 1, 1) if n.z > .8 else (.52, .49, .5))
    # a clump of dry grass
    g = random.Random(4); V, F, C = [], [], []
    for b in range(46):
        a = g.random()*math.tau; r = abs(g.gauss(0, .3)); x, y = r*math.cos(a), r*math.sin(a); h = g.uniform(.35, .85)*(1.1-r*.5); l = g.uniform(.12, .5); w = g.uniform(.016, .03); d = Vector((math.cos(a+g.uniform(-.8, .8)), math.sin(a+g.uniform(-.8, .8)), 0)); s = Vector((-d.y, d.x, 0)); k = len(V); tn = g.uniform(.8, 1.1)
        for q in range(4):
            t = q/3; p = Vector((x, y, 0)) + d*l*t*t + Vector((0, 0, h*(t-.18*t*t))); ww = w*(1-t)**.7; V += [p-s*ww, p+s*ww] if q < 3 else [p]; C += [((.35+.65*t)*tn,)*3]*(2 if q < 3 else 1)
        F += [(k, k+1, k+3, k+2), (k+2, k+3, k+5, k+4), (k+4, k+5, k+6)]
    o = new(); o.data.from_pydata(V, [], F); o.data.update(); d = arrays(o, lambda p, n, i: C[i]); d['n'] = np.tile([0, 1, 0], (len(d['p']), 1)).astype(float); P['grass'] = d
    write('rock', P)

# ---- the board: six pieces turned on a lathe, the knight is carved
def lathe(prof, n=44):
    V, F = [], []; m = len(prof)
    for i in range(n):
        a = i/n*math.tau
        for r, z in prof: V.append((r*math.cos(a), r*math.sin(a), z))
    for i in range(n):
        for j in range(m-1): a, b = i*m+j, ((i+1) % n)*m+j; F.append((a, b, b+1, a+1))
    F.append([i*m for i in range(n)][::-1]); F.append([i*m+m-1 for i in range(n)]); o = new(); o.data.from_pydata(V, [], F); o.data.update(); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0005); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def curve(pts, k=4):  # soft line through the points (r, z); a pair of equal points makes a corner
    o = []; n = len(pts)
    for i in range(n-1):
        a, b, c, d = pts[max(0, i-1)], pts[i], pts[i+1], pts[min(n-1, i+2)]
        if b == c: o.append(b); continue
        if a == b: a = (2*b[0]-c[0], 2*b[1]-c[1])
        if c == d: d = (2*c[0]-b[0], 2*c[1]-b[1])
        for q in range(k):
            t = q/k; f = lambda i: .5*((2*b[i])+(-a[i]+c[i])*t+(2*a[i]-5*b[i]+4*c[i]-d[i])*t*t+(-a[i]+3*b[i]-3*c[i]+d[i])*t**3); o.append((max(0.0004, f(0)), f(1)))
    o.append(pts[-1]); return o
BASE = [(0, 0), (1, 0), (1, 0), (1.02, .06), (1.02, .16), (.98, .22), (.98, .22), (.9, .25), (.9, .25), (.93, .31), (.93, .4), (.86, .47), (.86, .47), (.76, .5), (.7, .6), (.72, .66), (.72, .66)]
def body(z1, r1, r0=.62): return [(r0, .7), (r0*.82, .86), (r0*.62, 1.15), (r0*.54, 1.5), (r1, z1)]
COL = lambda r, z: [(r, z), (r*1.55, z+.05), (r*1.62, z+.11), (r*1.5, z+.17), (r*1.5, z+.17), (r*1.2, z+.19), (r*1.24, z+.25), (r*1.18, z+.31), (r*1.18, z+.31)]
def gold(z0s):  # the rings that shine: vertex colour blue channel below .2 says gold
    def f(p, n, i):
        for a, b in z0s:
            if a <= p.z <= b: return (1, .72, .05)
        return (1, 1, 1)
    return f
def piece(name):
    g = [(.24, .41)]
    if name == 'pawn': pr = BASE+body(1.75, .3)+COL(.3, 1.78)+[(.26, 2.14), (.4, 2.24), (.5, 2.42), (.53, 2.6), (.47, 2.82), (.3, 2.98), (0, 3.04)]; g += [(1.8, 1.96)]; o = lathe(curve(pr))
    elif name == 'rook':
        pr = BASE+body(2.0, .42, .68)+COL(.42, 2.02)+[(.5, 2.4), (.6, 2.52), (.66, 2.6), (.66, 2.6), (.68, 3.1), (.68, 3.1), (.5, 3.1), (.5, 3.1), (.48, 2.78), (.48, 2.78), (0, 2.76)]; g += [(2.04, 2.2)]; o = lathe(curve(pr)); c = bmesh.new()
        for i in range(6): a = i*math.pi/3; bmesh.ops.create_cube(c, size=1, matrix=Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((.6, 0, 3.08)) @ Matrix.Diagonal((.5, .2, .42, 1)))
        k = from_bm(c); mods(o, ('BOOLEAN', dict(object=k, operation='DIFFERENCE', solver='EXACT'))); bpy.data.objects.remove(k)
    elif name == 'bishop':
        pr = BASE+body(2.25, .32)+COL(.32, 2.28)+[(.28, 2.64), (.42, 2.78), (.52, 3.0), (.5, 3.25), (.36, 3.56), (.16, 3.76), (.1, 3.8), (.14, 3.88), (.1, 3.98), (0, 4.02)]; g += [(2.3, 2.46)]; o = lathe(curve(pr)); c = bmesh.new(); bmesh.ops.create_cube(c, size=1, matrix=Matrix.Translation((.34, 0, 3.42)) @ Matrix.Rotation(-.62, 4, 'Y') @ Matrix.Diagonal((.9, 1.4, .09, 1))); k = from_bm(c); mods(o, ('BOOLEAN', dict(object=k, operation='DIFFERENCE', solver='EXACT'))); bpy.data.objects.remove(k)
    elif name == 'queen':
        pr = BASE+body(2.75, .34, .7)+COL(.34, 2.78)+[(.3, 3.14), (.36, 3.3), (.5, 3.62), (.62, 3.9), (.62, 3.9), (.5, 3.88), (.44, 3.78), (.34, 3.86), (.16, 3.98), (.12, 4.04), (.17, 4.14), (.12, 4.26), (0, 4.3)]; g += [(2.8, 2.97)]; o = lathe(curve(pr)); c = bmesh.new()
        for i in range(9): a = i*math.tau/9; bmesh.ops.create_uvsphere(c, u_segments=14, v_segments=10, radius=.1, matrix=Matrix.Translation((.6*math.cos(a), .6*math.sin(a), 3.94)))
        k = from_bm(c); j = [o, k]; o = join(j)
        g += [(3.965, 4.05), (4.02, 4.4)]
    elif name == 'king':
        pr = BASE+body(3.0, .38, .74)+COL(.38, 3.03)+[(.34, 3.38), (.38, 3.5), (.5, 3.84), (.58, 4.16), (.58, 4.16), (.52, 4.22), (.4, 4.3), (.2, 4.38), (0, 4.4)]; g += [(3.05, 3.22), (4.36, 9)]; o = lathe(curve(pr)); c = bmesh.new()
        for s in ((.13, .13, .62, 4.62), (.46, .13, .15, 4.68)): bmesh.ops.create_cube(c, size=1, matrix=Matrix.Translation((0, 0, s[3])) @ Matrix.Diagonal((s[0], s[1], s[2], 1)))
        k = from_bm(c); mods(k, ('BEVEL', dict(width=.02, segments=2))); o = join([o, k])
    else:
        pr = BASE+[(.62, .72), (.52, .84), (.52, .84), (.62, .9), (.64, .98), (.58, 1.05), (.58, 1.05), (0, 1.06)]; o = lathe(curve(pr)); g += [(.88, 1.0)]; k = knight(); o = join([o, k])
    smooth(o, .7); return arrays(o, gold(g), .6, .7, 24, ground=False)
def join(L):
    bm = bmesh.new()
    for o in L: q = bmesh.new(); q.from_mesh(o.data); t = bpy.data.meshes.new('t'); q.to_mesh(t); bm.from_mesh(t); q.free()
    o = from_bm(bm); return o
def knight():
    # the outline of the horse head from the side (x forward, z up), then swollen and softened
    S = [(-.5, 1.02), (.48, 1.02), (.5, 1.2), (.36, 1.42), (.3, 1.66), (.4, 1.86), (.52, 1.96), (.72, 1.9), (.92, 1.84), (1.0, 1.96), (.98, 2.12), (.86, 2.26), (.66, 2.42), (.5, 2.66), (.34, 2.82), (.26, 3.06), (.12, 2.88), (-.08, 2.84), (-.3, 2.7), (-.5, 2.42), (-.62, 2.06), (-.64, 1.66), (-.56, 1.3)]
    bm = bmesh.new(); L = [bm.verts.new((x, -.2, z)) for x, z in S]; f = bm.faces.new(L); e = bmesh.ops.extrude_face_region(bm, geom=[f]); 
    for v in [q for q in e['geom'] if isinstance(q, bmesh.types.BMVert)]: v.co.y = .2
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = from_bm(bm); mods(o, ('REMESH', dict(mode='VOXEL', voxel_size=.045)))
    for v in o.data.vertices:
        x, y, z = v.co; neck = max(0, min(1, (2.3-z)/1.1)); head = max(0, min(1, (x-.15)/.7)); w = 1+.9*neck-.25*head; 
        if z > 2.8: w *= .55+.5*abs(y)*2; 
        v.co.y = y*w
        if z > 2.76: v.co.y += (.13 if y > 0 else -.13)*min(1, (z-2.76)/.2)
        mane = max(0, min(1, (-x-.05-.25*(z-1.9))/.3)); v.co += v.normal*mane*.035*math.sin(z*26+x*9)
        ex, ez = x-.5, z-2.33; d = math.hypot(ex, ez); v.co.y += (1 if y > 0 else -1)*(.05*math.exp(-(d/.1)**2)-.05*math.exp(-((d-.17)/.05)**2))
        nx, nz = x-.9, z-2.05; v.co.y -= (1 if y > 0 else -1)*.05*math.exp(-(math.hypot(nx, nz)/.05)**2)
        if x > .55: v.co.z += .03*math.exp(-((z-1.93)/.02)**2)
        ch = math.exp(-(((x-.35)/.26)**2+((z-2.05)/.24)**2)); v.co.y += (1 if y > 0 else -1)*.06*ch
    mods(o, ('SMOOTH', dict(factor=.5, iterations=3)), ('DECIMATE', dict(ratio=.42))); return o
def chess(): write('chess', {n: piece(n) for n in ('pawn', 'rook', 'knight', 'bishop', 'queen', 'king')})

# ---- the tree. uv.x says when a point grows (0 root .. 1 last twig), uv.y runs around
def tree():
    g = random.Random(11); T = []; tips = []
    def limb(p, d, L, r0, r1, t0, t1, wob, up, n, lvl, kids):
        pts = []; q = p.copy(); v = d.normalized(); s = L/n; ph = g.random()*9
        for i in range(n+1):
            t = i/n; pts.append((q.copy(), r0*(1-t)**.8+r1*t if lvl else r0*(1-t)+r1*t, t0+(t1-t0)*t)); w = Vector((noise.noise(Vector((q*1.0)*.16)+Vector((ph, 0, 0))), noise.noise(Vector(q*.16)+Vector((0, ph, 3))), noise.noise(Vector(q*.16)+Vector((5, 0, ph))))); v = (v+w*wob+Vector((0, 0, up*(t if up > 0 else 1)))).normalized(); q = q+v*s
        T.append((pts, lvl))
        for k in range(kids[0] if kids else 0):
            t = g.uniform(*kids[1]); i = min(n-1, int(t*n)); a, ra, ta = pts[i]; dr = (pts[i+1][0]-a).normalized(); side = dr.cross(Vector((g.gauss(0, 1), g.gauss(0, 1), g.gauss(0, .6)))).normalized(); nd = (dr*.55+side*1.0+Vector((0, 0, .12))).normalized(); limb(a, nd, L*g.uniform(.42, .7), ra*.62, .03, ta, min(1, ta+.3), .3, .02, 9, lvl+1, kids[2])
        if lvl >= 1: tips.extend([(x, tt) for x, rr, tt in pts[-4 if lvl == 1 else -6:]])
    trunk = [Vector((0, 0, -.6)), Vector((.25, .1, 1.6)), Vector((-.15, .2, 3.6)), Vector((.15, -.1, 5.6))]; cp = []
    for i in range(17):
        t = i/16*3; k = min(2, int(t)); f = t-k; a, b, c, d = trunk[max(0, k-1)], trunk[k], trunk[k+1], trunk[min(3, k+2)]; cp.append(.5*((2*b)+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3))
    T.append(([(q, 1.62*(1-i/16)**1.6*.55+.98, .28*i/16) for i, q in enumerate(cp)], 0)); top = cp[-1]
    for i in range(7): a = i/7*math.tau+g.uniform(-.2, .2); limb(top+Vector((math.cos(a)*.3, math.sin(a)*.3, -.8+g.uniform(-.8, .5))), Vector((math.cos(a), math.sin(a), g.uniform(.12, .5))), g.uniform(9, 13), .56, .1, .26, .72, .26, .035, 16, 1, (4, (.3, .92), (3, (.3, .9), None)))
    limb(top-Vector((0, 0, .3)), Vector((.1, .1, 1)), 5.0, .6, .1, .27, .74, .2, 0, 14, 1, (5, (.25, .92), (3, (.3, .9), None)))
    for i in range(9): a = i/9*math.tau+g.uniform(-.2, .2); L = g.uniform(6, 11); pts = []; q = Vector((math.cos(a)*.7, math.sin(a)*.7, 1.25)); h = a; 
    roots = []
    for i in range(9):
        a = i/9*math.tau+g.uniform(-.2, .2); L = g.uniform(6, 11); pts = []; q = Vector((math.cos(a)*.6, math.sin(a)*.6, 1.5)); ph = g.random()*6
        for k in range(17): t = k/16; pts.append((q.copy(), .62*(1-t)**.75+.04, .1+.5*t)); h = a+math.sin(t*5+ph)*.6*t; z = 1.5*(1-t)**3+(math.sin(t*7+ph)*.42*(1-t)-.12*t); q = Vector((q.x+math.cos(h)*L/16, q.y+math.sin(h)*L/16, z))
        T.append((pts, 3))
    V, F, UV, RR = [], [], [], []
    for pts, lvl in T:
        n = {0: 26, 1: 13, 2: 8, 3: 11}.get(lvl, 6); base = len(V); up = Vector((.3, .2, 1)); N = len(pts)
        for i, (p, r, t) in enumerate(pts):
            d = (pts[min(N-1, i+1)][0]-pts[max(0, i-1)][0]).normalized(); s = d.cross(up); s = s.normalized() if s.length > .05 else Vector((1, 0, 0)); u = s.cross(d).normalized(); up = u
            for j in range(n):
                a = j/n*math.tau; tw = a+i*(.12 if lvl == 0 else .16); k = 1+(.16*math.sin(tw*5)+.09*math.sin(tw*9+1.3) if lvl == 0 else .1*math.sin(tw*3)) ; 
                if lvl == 0: k *= 1+.35*max(0, 1-i/5)*(.5+.5*math.sin(a*9))
                V.append(p+(s*math.cos(a)+u*math.sin(a))*r*k); UV.append((t, j/n)); RR.append(r*k)
        for i in range(N-1):
            for j in range(n): a, b = base+i*n+j, base+i*n+(j+1) % n; F.append((a, b, b+n, a+n))
        F.append([base+(N-1)*n+j for j in range(n)])
    o = new(); o.data.from_pydata(V, [], F); o.data.update()
    for p in o.data.polygons: p.use_smooth = True
    def bark(p, n, i): k = .5+.5*math.sin(UV[i][1]*math.tau*7+p.z*1.4+fb(p, .8)*3); q = .5+.5*fb(p, 1.3); return (.62+.38*k*q, q, min(1, RR[i]/2.6)**.5)
    P = {'wood': arrays(o, bark, .55, 1.6, 14, uv=UV)}
    # a cloud of blossoms: five petals each, all looking out
    V, F, C, NN = [], [], [], []
    for b in range(150):
        z = 1-2*(b+.5)/150; a = b*2.39996; r = math.sqrt(1-z*z); n = Vector((r*math.cos(a), r*math.sin(a), z)); R0 = g.uniform(.72, 1.06); c = n*R0; q = n+Vector((g.gauss(0, .5), g.gauss(0, .5), g.gauss(0, .5))); q.normalize(); s = q.cross(Vector((g.random(), g.random(), g.random()))).normalized(); u = q.cross(s); sz = g.uniform(.17, .27); shade = .5+.5*n.z; tone = g.uniform(.9, 1.08)*(1-.3*(1.06-R0)/.34)
        for k in range(5):
            a = k*math.tau/5; d = s*math.cos(a)+u*math.sin(a); e = s*math.cos(a+1.57)+u*math.sin(a+1.57); i = len(V); V += [c, c+d*sz*.6-e*sz*.42+q*sz*.12, c+d*sz*1.05+q*sz*.3, c+d*sz*.6+e*sz*.42+q*sz*.12]; F.append((i, i+1, i+2, i+3)); C += [(.55*tone, shade, 0)]+[(tone*.95, shade, 1)]*3; NN += [n]*4
    o = new(); o.data.from_pydata(V, [], F); o.data.update(); m = o.data; nl = len(m.loops); vi = np.empty(nl, int); m.loops.foreach_get('vertex_index', vi); m.calc_loop_triangles(); VV = np.array(V); NV = np.array(NN)
    P['puff'] = {'p': np.stack([VV[:, 0], VV[:, 2], -VV[:, 1]], 1), 'n': np.stack([NV[:, 0], NV[:, 2], -NV[:, 1]], 1), 'c': np.clip(np.array(C), 0, 1), 'i': np.array([[vi[l] for l in t.loops] for t in m.loop_triangles])}
    pick = []; 
    for p, t in tips:
        if p.z > 4.5 and all((p-Vector(q[:3])).length > 1.35 for q in pick): pick.append((*p, t))
    write('tree', P, {'tips': [[round(p[0], 2), round(p[2], 2), round(-p[1], 2), round(p[3], 3)] for p in pick]}); print('puffs', len(pick))

# ---- the black cube: steps cut into every side
def cube():
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2); fs = bm.faces[:]
    for f in fs:
        for th, dp in ((.13, 0), (.045, -.055), (.2, 0), (.04, .055), (.16, 0), (.04, -.06), (.1, 0), (.03, .05)): r = bmesh.ops.inset_region(bm, faces=[f], thickness=th, depth=dp, use_even_offset=True)
    o = from_bm(bm); mods(o, ('BEVEL', dict(width=.012, segments=1, limit_method='ANGLE', angle_limit=.5)), ('TRIANGULATE', {})); smooth(o, .5)
    def c(p, n, i):
        a = sorted((abs(p.x), abs(p.y), abs(p.z))); k = a[1]; e = 1 if k > .955 else 0; g = 1 if (a[2] < .985 and a[1] < .9) else 0; return (e, g, 1)
    write('cube', {'cube': arrays(o, c, .5, .4, 20)})
ALL = {'rock': columns, 'chess': chess, 'tree': tree, 'cube': cube}
for n in (sys.argv[1:] or ALL): bpy.ops.wm.read_factory_settings(use_empty=True); ALL[n]()
