# Storm Fists: small helpers for the models of the Grand Finals (Blender as a Python module: pip install bpy)
import bpy, bmesh, math, random, sys, os
import numpy as np
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..', 'models'))
from pack import pack
OUT = os.path.join(H, '..', '..', 'fists', 'models')
def new(name='o'):
    m = bpy.data.meshes.new(name); o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o); return o
def from_bm(bm, name='o'):
    o = new(name); bm.to_mesh(o.data); bm.free(); return o
def mods(o, *L):
    for t, kw in L:
        k = o.modifiers.new(t, t)
        for a, v in kw.items(): setattr(k, a, v)
    dg = bpy.context.evaluated_depsgraph_get(); m = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = m; return o
def smooth(o, ang=0.6):
    for p in o.data.polygons: p.use_smooth = True
    o.data.set_sharp_from_angle(angle=ang); return o
def corner(o): return np.array([c.vector[:] for c in o.data.corner_normals])
# mesh -> arrays for the game. col(p, n) and uv(p, n) look at every point. Blender is z up, the game is y up
def arrays(o, col=None, uv=None, ao=0.0, dist=1.0, rays=24):
    m = o.data; m.calc_loop_triangles(); nl = len(m.loops); co = np.empty(len(m.vertices)*3); m.vertices.foreach_get('co', co); co = co.reshape(-1, 3); nn = corner(o); vi = np.empty(nl, int); m.loops.foreach_get('vertex_index', vi); sh = np.ones(len(co))
    if ao > 0:
        bvh = BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get()); D = []
        for i in range(rays): z = (i+.5)/rays; a = i*2.39996; r = math.sqrt(1-z*z); D.append(Vector((r*math.cos(a), r*math.sin(a), z)))
        for v in m.vertices:
            n = v.normal if v.normal.length > .1 else Vector((0, 0, 1)); q = Vector((0, 0, 1)).rotation_difference(n); h = 0
            for d in D:
                t = bvh.ray_cast(v.co+n*.004*max(1, dist), q @ d, dist)
                if t[0]: h += 1-t[3]/dist
            sh[v.index] = 1-ao*h/rays
    P = co[vi]; C = np.ones((nl, 3)); U = None
    if col: C = np.array([col(Vector(P[i]), Vector(nn[i])) for i in range(nl)])
    C = C*sh[vi][:, None]
    if uv: U = np.array([uv(Vector(P[i]), Vector(nn[i])) for i in range(nl)])
    key = np.round(np.concatenate([P*6000, nn*60, C*250]+([U*4000] if U is not None else []), 1)).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
    I = inv[np.array([t.loops[:] for t in m.loop_triangles])]; P, N, C = P[first], nn[first], C[first]
    d = {'p': np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1), 'n': np.stack([N[:, 0], N[:, 2], -N[:, 1]], 1), 'c': np.clip(C, 0, 1), 'i': I}
    if U is not None: d['uv'] = U[first]
    return d
def join(L):  # several arrays in one part
    n = 0; I = []; 
    for d in L: I.append(d['i']+n); n += len(d['p'])
    return {**{k: np.concatenate([d[k] for d in L]) for k in L[0] if k != 'i'}, 'i': np.concatenate(I)}
def write(name, parts, x=None):
    for k, d in parts.items(): print(f'  {name}.{k}: {len(d["p"])} points, {len(d["i"])} triangles')
    print(name, pack(os.path.join(OUT, name+'.adm'), parts, x)//1024, 'KB')
fb = lambda p, s=1.0, o=4: noise.fractal(p*s, 1.0, 2.0, o)
def fresh(): bpy.ops.wm.read_factory_settings(use_empty=True)
