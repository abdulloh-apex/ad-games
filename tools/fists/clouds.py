# Storm Fists: three big heap clouds for the sea of clouds (the comet of Checkmate). python clouds.py
# colour r = how open a place is to the sky (the hollows are dark), g = how high in its own cloud
from gkit import *
def cloud(seed, L, tris):  # L: the big round heaps (x, y, z, r)
    fresh(); R = random.Random(seed); B = [Vector((x, y, z)) for x, y, z, r in L]; S = [r for *_, r in L]
    for gen, (n, a, b) in enumerate(((13, .34, .52), (9, .34, .5))):  # smaller heads grow on the bigger ones, mostly on top
        for p, r in list(zip(B, S))[:]:
            if gen == 1 and r < .3: continue
            for _ in range(n if gen == 0 else 5):
                d = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(.35, .8))).normalized(); q = p+d*r*R.uniform(.72, .95); s = r*R.uniform(a, b)
                if q.z > -.25: B.append(q); S.append(s)
    bm = bmesh.new()
    for p, r in zip(B, S): bmesh.ops.create_icosphere(bm, subdivisions=3 if r > .5 else 2, radius=r, matrix=Matrix.Translation(p) @ Matrix.Diagonal((1, 1, .92, 1)))
    o = from_bm(bm); tx = bpy.data.textures.new('t', 'CLOUDS'); tx.noise_scale = .5; tx.noise_depth = 3
    def m(t, **k):
        x = o.modifiers.new('m', t); [setattr(x, a, b) for a, b in k.items()]; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=x.name)
    m('REMESH', mode='VOXEL', voxel_size=.05); m('SMOOTH', factor=.5, iterations=3); m('DISPLACE', texture=tx, strength=.16, mid_level=.5); m('REMESH', mode='VOXEL', voxel_size=.05); m('SMOOTH', factor=.5, iterations=2)
    m('DECIMATE', ratio=min(1, tris/len(o.data.polygons)/2)); [setattr(p, 'use_smooth', True) for p in o.data.polygons]
    V = [v.co.z for v in o.data.vertices]; lo, hi = min(V), max(V); D = arrays(o, col=lambda *a: (1, 1, 1), ao=1.0, dist=1.6, rays=28)
    y = (D['p'][:, 1]-lo)/(hi-lo); D['c'] = np.stack([D['c'][:, 0], y, y*0], 1); return D
P = {'bank': cloud(5, [(-2.6, 0, 0, .85), (-1.5, .3, .15, 1.15), (0, 0, .3, 1.45), (1.5, -.2, .1, 1.2), (2.7, .1, 0, .8), (.2, 1.1, 0, 1.0), (-.5, -1.1, 0, .95)], 5200),
     'tower': cloud(9, [(0, 0, 0, 1.5), (-.4, .2, 1.4, 1.2), (.5, -.1, 2.3, .95), (-1.5, .1, .1, 1.0), (1.5, 0, .2, 1.05), (.1, .2, 3.1, .6)], 5200),
     'puff': cloud(14, [(0, 0, 0, 1.0), (1.0, .1, -.05, .7), (-.95, 0, -.05, .65)], 2600)}
write('clouds', P)
