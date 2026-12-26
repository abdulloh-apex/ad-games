# Storm Fists, Grand Final: Sky Rush. The wind around a fist, as bands. python wind.py
# uv.x along a band, uv.y across it, colour r = a number for every band
from gkit import *
fresh(); R = random.Random(3)
def band(path, width, n=60, tag=0.0, twist=0.0):  # a thin band along path(t) -> point, width(t)
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('u'); rows = []; pts = [Vector(path(i/n)) for i in range(n+1)]
    for i, p in enumerate(pts):
        d = (pts[min(n, i+1)]-pts[max(0, i-1)]).normalized(); out = Vector((p.x, p.y, 0)).normalized() if Vector((p.x, p.y, 0)).length > 1e-4 else Vector((1, 0, 0)); s = d.cross(out).normalized(); s = Matrix.Rotation(twist*i/n, 3, d) @ s; w = width(i/n); rows.append([bm.verts.new(p+s*w*k) for k in (-1, -.33, .33, 1)])
    for i in range(n):
        for j in range(3):
            f = bm.faces.new((rows[i][j], rows[i+1][j], rows[i+1][j+1], rows[i][j+1])); f.smooth = True
            for l, (a, b) in zip(f.loops, ((i, j), (i+1, j), (i+1, j+1), (i, j+1))): l[uvl].uv = (a/n, b/3)
    me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(o); me.calc_loop_triangles(); P = []; N = []; U = []; I = []; u = me.uv_layers[0].data; cn = me.corner_normals
    idx = {}
    for t in me.loop_triangles:
        for l in t.loops:
            v = me.loops[l].vertex_index
            if v not in idx: idx[v] = len(P); p = me.vertices[v].co; P.append((p.x, p.z, -p.y)); q = cn[l].vector; N.append((q.x, q.z, -q.y)); U.append(tuple(u[l].uv))
            I.append(idx[v])
    return {'p': np.array(P), 'n': np.array(N), 'uv': np.array(U), 'c': np.tile([tag, 0, 0], (len(P), 1)).astype(float), 'i': np.array(I).reshape(-1, 3)}
sw = lambda t, a=1, b=.9: max(.004, math.sin(min(1, t*3)*math.pi/2)**a*math.sin(min(1, (1-t)*2.2)*math.pi/2)**b)
rise = []
for k in range(7):
    a0 = k*2.4+R.uniform(-.3, .3); turns = R.uniform(.9, 1.7); r0, r1 = R.uniform(.7, 1.1), R.uniform(1.0, 2.1); y0, y1 = R.uniform(-.2, 1.0), R.uniform(3.4, 6.2); w = R.uniform(.05, .26)
    rise.append(band(lambda t, a0=a0, turns=turns, r0=r0, r1=r1, y0=y0, y1=y1: (math.cos(a0+turns*t*math.tau)*(r0+(r1-r0)*t), math.sin(a0+turns*t*math.tau)*(r0+(r1-r0)*t), y0+(y1-y0)*t**1.25), lambda t, w=w: w*sw(t), 70, k/7))
ring = []
for k in range(8):
    a0 = k*1.9; turns = R.uniform(.35, .8); r = R.uniform(.92, 1.25); y = R.uniform(-.16, .2); w = R.uniform(.03, .11); ti = R.uniform(-.12, .12)
    ring.append(band(lambda t, a0=a0, turns=turns, r=r, y=y, ti=ti: (math.cos(a0+turns*t*math.tau)*r, math.sin(a0+turns*t*math.tau)*r, y+math.sin(a0+t*3)*ti), lambda t, w=w: w*sw(t), 44, k/8, .5))
fall = []
for k in range(6):
    a0 = k*1.05*math.tau/6*1.9; r = R.uniform(.25, .75); w = R.uniform(.05, .16); L = R.uniform(5, 9)
    fall.append(band(lambda t, a0=a0, r=r, L=L: (math.cos(a0+t*2.2)*r*(1-.55*t), math.sin(a0+t*2.2)*r*(1-.55*t), t*L), lambda t, w=w: w*sw(t, .6, 1.2), 40, k/6))
write('wind', {'rise': join(rise), 'ring': join(ring), 'fall': join(fall)})
