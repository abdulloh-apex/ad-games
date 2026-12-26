# Storm Fists, Grand Final 3: Frozen Jaws. SDFSO=<sdf.so> python jaws.py
# x right, y up, z back like in the game. The beast looks to -z; in the game it stands upright in the lake. colour: r = 0 ice 1 teeth, g = how deep (dark blue inside), b = snow
import sys, os; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '..', 'models'), H]
from sculpt import *; import gkit as K; from gkit import bpy, bmesh, Vector, random; from pack import pack
OUTD = os.path.join(H, '..', '..', 'fists', 'models'); reset(); q = np.random.default_rng(5); R = random.Random(8)
fl = lambda o: [setattr(p, 'use_smooth', False) for p in o.data.polygons]
def upper():  # the top of the head: brow, nose, crown of crystals
    s = S(); s.k = .35
    s.ell((0, .75, .9), (1.5, 1.05, 1.9)).cone((0, .5, 1.6), (0, .1, 4.6), 1.5, 1.9, k=.7)
    s.box((0, .55, -1.9), (.82, .5, 2.3), (.07, 0, 0), rd=.3, k=.4); s.box((0, .42, -3.9), (.72, .5, .7), (.15, 0, 0), rd=.25, k=.3)
    s.line([(1.0, .12, .2, .45), (.92, .05, -1.6, .36), (.8, .05, -3.2, .32), (.5, .08, -4.4, .3)], k=.25)
    s.line([(.25, 1.0, -2.6, .12), (.62, 1.3, -1.4, .26), (1.15, 1.6, -.3, .32), (1.6, 1.95, .9, .2)], k=.2)      # brow
    s.ell((1.12, .95, -.75), (.42, .26, .62), (0, .34, .2), k=.12, op=1)                                              # eye
    s.line([(1.15, .4, -1.2, .16), (1.5, .45, -.2, .28), (1.75, .5, .9, .22)], k=.2)
    s.ell((.36, .72, -4.4), (.2, .16, .3), k=.1, op=1)
    for i, (x, y, z, a, b, l) in enumerate(((.55, 1.55, .4, .25, 1.5, 1.5), (1.2, 1.6, 1.1, .8, 1.3, 1.9), (1.7, 1.0, 1.7, 1.35, .7, 1.8), (.0, 1.75, 1.2, .0, 1.7, 1.7), (1.85, .3, 2.0, 1.5, .1, 1.5), (.6, 1.7, 2.3, .4, 1.4, 1.9), (1.6, 1.25, 3.0, 1.1, 1.0, 1.7))): s.cone((x, y, z), (x+a*l*.55, y+b*l*.6, z+l*1.25), .36, .03, k=.14, m=0 if x == 0 else 1)
    s.box((0, -.95, -2.4), (1.6, .85, 3.0), rd=.1, k=.1, op=1); s.ell((0, -.05, -2.2), (.5, .3, 1.9), k=.14, op=1); s.box((0, -1.3, .2), (.9, .7, 1.6), (.25, 0, 0), rd=.3, k=.25, op=1); return s
def lower():
    s = S(); s.k = .3
    s.line([(1.15, -.5, .9, .5), (1.0, -.7, -.6, .46), (.8, -.68, -2.2, .36), (.55, -.6, -3.7, .32)]).box((0, -.72, -4.0), (.5, .28, .5), rd=.2, k=.3); s.ell((0, -1.0, -1.6), (.8, .3, 2.6), k=.4)
    s.cone((0, -.7, 1.2), (0, -1.0, 4.4), 1.35, 1.7, k=.6); s.ell((0, -.5, -2.2), (.5, .3, 2.1), k=.2, op=1); s.box((0, .05, -1.9), (1.8, .42, 3.4), rd=.08, k=.1, op=1)
    for x, z, l in ((.35, -3.7, 1.1), (.75, -2.5, 1.3), (1.0, -1.2, 1.5), (1.2, .2, 1.6), (.0, -4.3, 1.2)): s.cone((x, -.9, z), (x*1.35, -1.0-l*.75, z+l*.8), .26, .03, k=.14, m=0 if x == 0 else 1)
    return s
def ice(name, s, a, b, tris):
    V, F = s.mesh(a, b, .07); V = smooth(V, F, 1); V = V+noise(V, 1.3, 3)[:, None]*normals(V, F)*.09 if np.ndim(noise(V[:4], 1.3, 3)) == 1 else V; o = low(name, V.astype(np.float32), F, tris); fl(o)
    return K.arrays(o, lambda p, n: (0, min(1, max(0, .5-.35*n.z+.12*p.z*0)), max(0, n.z)*1.0), None, ao=.75, dist=1.4, rays=20)
def fang(p, d, l, r, sides=5):
    p, d = Vector(p), Vector(d).normalized(); u = d.cross(Vector((.3, .2, .9))).normalized(); v = d.cross(u); bm = bmesh.new(); rows = []
    for t, k in ((-.15, 1.0), (.25, .9), (.65, .55)): rows.append([bm.verts.new(p+d*l*t+(u*math.cos(i/sides*math.tau+t)+v*math.sin(i/sides*math.tau+t))*r*k*R.uniform(.85, 1.15)) for i in range(sides)])
    tip = bm.verts.new(p+d*l+u*l*R.uniform(-.06, .06))
    for A, B in zip(rows, rows[1:]):
        for i in range(sides): bm.faces.new((A[i], A[(i+1) % sides], B[(i+1) % sides], B[i]))
    for i in range(sides): bm.faces.new((rows[-1][i], rows[-1][(i+1) % sides], tip))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = K.from_bm(bm); fl(o); L_ = l; return K.arrays(o, lambda c, n: (1, 1-min(1, max(0, (c-p).dot(d)/L_)), .5), None)
B = lambda x, y, z: (x, -z, y)   # game -> Blender
def fangs(up):
    L = []; Z = np.linspace(-4.3, -.2, 9); w = lambda z: np.interp(z, [-4.4, -3.6, -2.0, -.2], [.3, .68, .86, 1.02])
    for i, z in enumerate(Z):
        l = ([1.35, .8, 1.15, .7] if up else [.75, 1.25, .7, 1.05])[i % 4]*R.uniform(.9, 1.12)
        for s in (1, -1): L.append(fang(B(s*w(z)*(1 if up else .93), -.02 if up else -.52, z+(0 if up else .24)), B(s*.1, -1 if up else 1, .06), l, .12+.09*l))
    return K.join(L)
# ---- spikes: long crystals with a broken side, alone and in groups
def crystal(h, r, lean, n=6, at=(0, 0)):
    bm = bmesh.new(); rows = []; e = Vector((math.cos(lean[0]), math.sin(lean[0]), 0))*lean[1]; tip = R.uniform(.18, .34)
    for t, k in ((0, 1.12), (.12, 1.0), (.55, .82), (1-tip, .6)): rows.append([bm.verts.new(Vector((at[0], at[1], 0))+e*t*t*h+Vector((math.cos(i/n*math.tau)*r*k*(1+.12*math.sin(i*2.4+t*3)), math.sin(i/n*math.tau)*r*k*(1+.12*math.cos(i*1.7)), t*h+(R.uniform(-.08, .08)*h if t > .5 else 0)))) for i in range(n)])
    top = bm.verts.new(Vector((at[0], at[1], h))+e*h+Vector((r*.2, 0, 0)))
    for A, C in zip(rows, rows[1:]):
        for i in range(n): bm.faces.new((A[i], A[(i+1) % n], C[(i+1) % n], C[i]))
    for i in range(n): bm.faces.new((rows[-1][i], rows[-1][(i+1) % n], top))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = K.from_bm(bm); K.mods(o, ('BEVEL', dict(width=r*.05, segments=1, limit_method='ANGLE', angle_limit=.35)), ('TRIANGULATE', {})); fl(o); return K.arrays(o, lambda p, n: (0, 1-min(1, max(0, p.z/h)), max(0, n.z)), None)
SP = [K.join([crystal(1, .17, (0, .12))]+[crystal(R.uniform(.25, .62), R.uniform(.07, .13), (a, R.uniform(.3, .6)), 5, (math.cos(a)*.17, math.sin(a)*.17)) for a in [R.uniform(0, 6.28) for _ in range(k)]]) for k in (0, 3, 5, 6)]
# ---- mountains far away: a ring of ridges
def ridge(n=168, m=9):
    P, I, C = [], [], []
    for i in range(n+1):
        a = (i % n)/n*math.tau; e = Vector((math.cos(a), math.sin(a), 0)); h = 14+30*abs(K.noise.fractal(e*3.1+Vector((5, 1, 2)), 1, 2, 4))**.8+12*max(0, K.noise.noise(e*1.3))
        for j in range(m): t = j/(m-1); w = K.noise.noise(e*17+Vector((0, 0, t*4)))*5*math.sin(t*math.pi); P.append(e*(150+t*70+w*2)+Vector((0, 0, h*t**.82*(1+.1*K.noise.noise(e*29+Vector((t*5, 0, 0)))*(t > .1))-2)))
    for i in range(n):
        for j in range(m-1): k = i*m+j; I += [(k, k+1, k+m), (k+1, k+m+1, k+m)]
    bm = bmesh.new(); v = [bm.verts.new(p) for p in P]; [bm.faces.new([v[k] for k in f]) for f in I]; bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.001); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = K.from_bm(bm); fl(o); top = max(p.z for p in P)
    d = K.arrays(o, lambda p, n: (0, min(1, max(0, p.z/top)), 1 if abs(n.z)*2.1+K.noise.noise(p*.06)*.9+p.z/top > .95 else 0), None); f = (d['n']*d['p']).sum(1).mean(); 
    if f > 0: d['n'] = -d['n']; d['i'] = np.asarray(d['i'])[:, ::-1]
    return d
P = dict(up=ice('up', upper(), (-4.2, -1.8, -5.4), (4.2, 4.4, 5.6), 4200), low=ice('low', lower(), (-3.2, -3.0, -5.2), (3.2, .6, 5.6), 2600), fu=fangs(1), fl=fangs(0), s0=SP[0], s1=SP[1], s2=SP[2], s3=SP[3], hill=ridge())
for k, d in P.items(): print(k, len(d['p']), len(d['i']))
print(pack(os.path.join(OUTD, 'jaws.adm'), P, {})//1024, 'KB')
if os.environ.get('LOOK'):
    import mathutils; reset()
    def put(k, M, c):
        d = P[k]; o = obj(k, d['p'].astype(np.float32), np.asarray(d['i']).astype(np.int32), None, False); m = bpy.data.materials.new(k); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = .2; o.data.materials.append(m); o.matrix_world = M
    T, Ro = mathutils.Matrix.Translation, mathutils.Matrix.Rotation; I4 = mathutils.Matrix(); J = T((0, -1.2, -.4)) @ Ro(-.6, 4, 'X') @ T((0, 1.2, .4)); W_ = (.75, .9, 1)
    put('up', I4, (.3, .6, .85)); put('fu', I4, W_); put('low', J, (.3, .6, .85)); put('fl', J, W_)
    for i in range(4): put(f's{i}', T((7+i*2.2, 4, -3)) @ mathutils.Matrix.Scale(5, 4), (.4, .7, .9))
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 12; s.render.resolution_x, s.render.resolution_y = 1100, 560; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.3, .35, .5, 1); L_ = bpy.data.lights.new('s', 'SUN'); L_.energy = 3; g = bpy.data.objects.new('s', L_); g.rotation_euler = (.7, .3, -.6); s.collection.objects.link(g)
    c = bpy.data.cameras.new('c'); c.lens = 30; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); o.location = (-9, 13, 4); o.rotation_euler = (mathutils.Vector((4, 0, 0))-o.location).to_track_quat('-Z', 'Y').to_euler(); s.camera = o; s.render.filepath = '/tmp/shots/jaws.png'; bpy.ops.render.render(write_still=True)
