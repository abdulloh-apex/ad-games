# makes the game cars: assemble, mirror, clean normals, shade the gaps (AO), three sizes, glb
import sys; sys.path.insert(0,'/root/bl'); from look import *
import bmesh, mathutils, numpy as np, json
which=sys.argv[1]; R=mathutils.Matrix
bpy.ops.wm.open_mainfile(filepath=f'/root/bl/{which}b.blend')
D=bpy.data; obs=[o for o in D.objects if o.type=='MESH']
def bb(o):
    a=np.array([v.co[:] for v in o.data.vertices]); return a.min(0),a.max(0)
def rm(o): D.objects.remove(o)
def dup(o,M=None,flip=False):
    q=o.copy(); q.data=o.data.copy(); bpy.context.scene.collection.objects.link(q)
    if M is not None: q.data.transform(M)
    if flip: # mirrored part: turn the faces round and mirror the shading directions of the original one by one
        def lp(m):
            n=len(m.loops); v=np.empty(n,'i'); m.loops.foreach_get('vertex_index',v); st=np.empty(len(m.polygons),'i'); m.polygons.foreach_get('loop_start',st); tt=np.empty(len(m.polygons),'i'); m.polygons.foreach_get('loop_total',tt); return np.repeat(np.arange(len(st)),tt).astype('i8')*10000000+v
        m0=o.data; n0=np.empty(len(m0.loops)*3,'f'); m0.corner_normals.foreach_get('vector',n0); n0=n0.reshape(-1,3)*np.array([-1,1,1]); k0=lp(m0); m=q.data; m.flip_normals(); k1=lp(m); a=np.argsort(k0); b=np.argsort(k1); r=np.empty_like(n0); r[b]=n0[a]
        for p in m.polygons: p.use_smooth=True
        m.normals_split_custom_set(r.tolist())
    return q
wheel=[]
if which=='x5':
    for o in list(obs):
        n=o.name
        if any(k in n for k in ('Door_','SideMirrors','Hood_paint','Exterior_Chrome_Matte','Seats_')): obs.append(dup(o,R.Scale(-1,4,(1,0,0)),True))
        if n[4:].startswith(('Wheel','Brake')): wheel.append(o); obs.remove(o)
    A=1.4875; zc=.3746; wx=(.832,.842); wy=(A,-A); rad=.3746
    for o in obs: o.data.transform(R.Translation((0,A,zc)))
    em=[o for o in obs if o['k']=='emblem' or 'Emblem' in o.name]
    # the round badge of BMW's own model sits on the hood, on the tailgate and in the wheels
    for o in em:
        dup(o,R.Translation((0,A+.905,zc+.625))@R.Rotation(math.radians(-62),4,'X')@R.Translation((0,-A,-zc))); 
        q=dup(o,R.Translation((0,-3.905+A,zc+.80))@R.Rotation(math.radians(82),4,'X')@R.Translation((0,-A,-zc))); rm(o)
    obs=[o for o in D.objects if o.type=='MESH' and o not in wheel]
else:
    for o in list(obs):
        lo,hi=bb(o); n=o.name
        if n.startswith(('tire','WheelRim','brake')) :
            if lo[0]<-.6 and lo[1]>.9 : wheel.append(o); obs.remove(o)
            else: obs.remove(o); rm(o)
            continue
        if n.startswith('LogoB') or n.startswith('LogoS') or n.startswith('LogoW'):
            if abs(lo[0])>.8 and hi[0]-lo[0]<.02: # wheel centre caps: keep one set with the wheel
                obs.remove(o)
                if lo[0]<0 and lo[1]>1: wheel.append(o)
                else: rm(o)
                continue
        if n.startswith('LightGlass'): o['k']='clear'
        if n.startswith('HeadLightGlass_00095'): o['k']='red'
        if n.startswith('HeadLightGlass_00079'): o['k']='clear'
        if n.startswith('Logo'):
            o['k']={'LogoAz':'e_azure','LogoBla':'black','LogoBlu':'e_blue','LogoRed':'e_red','LogoSil':'chrome','LogoWhi':'e_white'}[[k for k in ('LogoAz','LogoBla','LogoBlu','LogoRed','LogoSil','LogoWhi') if n.startswith(k)][0]]
    zc=.6976; c=.0709
    ws=np.concatenate([np.array([v.co[:] for v in o.data.vertices]) for o in wheel if o.name.startswith('tire')]); mid=(ws.min(0)+ws.max(0))/2; print('wheel mid',mid,ws.min(0),ws.max(0)); rad=(ws.max(0)[2]-ws.min(0)[2])/2
    rear=-1.322; yc=(mid[1]+rear)/2
    for o in obs: o.data.transform(R.Translation((0,-yc,zc)))
    for o in wheel: o.data.transform(R.Translation((-mid[0],-mid[1],-mid[2])))
    wx=(abs(mid[0]),abs(mid[0])); wy=(mid[1]-yc,rear-yc)
    # number plates: our own
    for y,z,rx in ((2.428-yc,zc-.275,90),(-2.462-yc,zc-.10,90)):
        bpy.ops.mesh.primitive_plane_add(size=1); q=bpy.context.object; q.data.transform(R.Translation((0,y,z))@R.Rotation(math.radians(rx),4,'X')@R.Rotation(0 if y<0 else math.pi,4,'Y' if y<0 else 'Y')@R.Diagonal((.5,.108,1,1))); q['k']='plate'; obs.append(q)
# under the car, and a dark wall behind the grille
if which=='x5': bpy.ops.mesh.primitive_cube_add(size=1); q=bpy.context.object; q.data.transform(R.Translation((0,2.03,.50))@R.Diagonal((1.62,.05,.60,1))); q['k']='black'; obs.append(q)
bpy.ops.mesh.primitive_plane_add(size=1); q=bpy.context.object; q.data.transform(R.Translation((0,0,.20))@R.Diagonal((1.5,4.1,1,1))); q['k']='black'; obs.append(q)
LV=sys.argv[2]; BUD={'hi':1,'mid':.17,'low':.035}[LV]
SKIP={'hi':(),'mid':(),'low':('inner','disc','caliper','smoke','ltgrey','clear')}[LV]
def big(o): return len(o.data.polygons)
RAT={'paint':.62,'inner':.12,'black':.28,'gloss':.42,'satin':.42,'chrome':.5,'glass':1,'red':.7,'tire':.12 if which=='m6' else 1,'rim':.34 if which=='m6' else .9,'disc':.03 if which=='m6' else 1}
RAT={k:1 for k in RAT} if which=='x5' else {**{k:1 for k in RAT},'black':.45,'chrome':.6,'inner':.4,'tire':.12,'rim':.34,'disc':.03,'caliper':1}
def finish(L,name):
    out=[]
    for o in L:
        k=o['k']; 
        if k in SKIP: rm(o); continue
        n=big(o); r=RAT.get(k,1)*(1 if LV=='hi' else BUD*1.4 if k in('paint','rim') else BUD)
        if LV!='hi' and k in ('glass','plate'): r=.5 if LV=='low' else 1
        if n<60: r=1
        bpy.context.view_layer.objects.active=o
        for x in bpy.context.selected_objects: x.select_set(False)
        o.select_set(True)
        if r>=1 and which=='x5': # the full model keeps its own shading
            m=o.modifiers.new('t','TRIANGULATE'); m.keep_custom_normals=True; bpy.ops.object.modifier_apply(modifier='t'); out.append(o); continue
        src=dup(o)
        m=o.modifiers.new('w','WELD'); m.merge_threshold=.0004
        if r<.98: m=o.modifiers.new('d','DECIMATE'); m.ratio=max(r,24/n)
        m=o.modifiers.new('t','TRIANGULATE')
        for p in o.data.polygons: p.use_smooth=True
        for x in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=x.name)
        if o.data.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
        for p in o.data.polygons: p.use_smooth=True
        try: bpy.ops.object.shade_auto_smooth(angle=math.radians(38 if k!='paint' else 32))
        except Exception: pass
        for x in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=x.name)
        # normals of the full model onto the smaller one: reflections stay smooth
        if LV!='low' and k in ('paint','glass','gloss','red','clear','chrome','rim'):
            m=o.modifiers.new('n','DATA_TRANSFER'); m.object=src; m.use_loop_data=True; m.data_types_loops={'CUSTOM_NORMAL'}; m.loop_mapping='POLYINTERP_NEAREST'; m.max_distance=.02; m.use_max_distance=True; bpy.ops.object.modifier_apply(modifier='n')
        rm(src); out.append(o)
    # one mesh per look
    by={}
    for o in out: by.setdefault(o['k'],[]).append(o)
    res=[]
    for k,L in by.items():
        for x in bpy.context.selected_objects: x.select_set(False)
        for o in L: o.select_set(True)
        bpy.context.view_layer.objects.active=L[0]; 
        if len(L)>1: bpy.ops.object.join()
        q=bpy.context.object; q.name=name+k; q.data.name=q.name; mt=D.materials.get('c_'+k) or D.materials.new('c_'+k); q.data.materials.clear(); q.data.materials.append(mt)
        for p in q.data.polygons: p.material_index=0
        res.append(q)
    return res
def tidy(o): # corners of one point that look the same way share one normal: half the points
    m=o.data; n=np.empty(len(m.loops)*3,'f'); m.corner_normals.foreach_get('vector',n); n=n.reshape(-1,3); v=np.empty(len(m.loops),'i'); m.loops.foreach_get('vertex_index',v); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12; r=n.copy(); left=np.linalg.norm(n,axis=1)>.5; K=len(m.vertices)
    while left.any():
        ix=np.nonzero(left)[0]; lead=np.zeros((K,3),'f'); lead[v[ix][::-1]]=n[ix][::-1]; g=ix[(n[ix]*lead[v[ix]]).sum(1)>.93]; a=np.zeros((K,3)); np.add.at(a,v[g],n[g]); a/=np.linalg.norm(a,axis=1,keepdims=True)+1e-9; r[g]=a[v[g]]; left[g]=False
    m.normals_split_custom_set(r.tolist())
B=finish(obs,'b_'); W=finish(wheel,'w_')
for o in B+W: print('PART',o.name,len(o.data.polygons))
print('TOTAL',LV,sum(len(o.data.polygons) for o in B),sum(len(o.data.polygons) for o in W))
# soft shade in gaps and wheel arches
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=48 if LV=='hi' else 32; sc.cycles.device='CPU'
if not sc.world: sc.world=D.worlds.new('w')
sc.world.light_settings.distance=.55
T=[]
for i,(sx,wi) in enumerate(((-1,0),(1,0),(-1,1),(1,1))):
    for o in W:
        q=o.copy(); sc.collection.objects.link(q); q.matrix_world=R.Translation((sx*wx[wi],wy[wi],rad))@(R.Rotation(math.pi,4,'Z') if (sx>0)==(which=='m6') else R.Identity(4)); T.append(q)
for q in T: q.hide_render=False
bpy.ops.mesh.primitive_plane_add(size=30); gp=bpy.context.object
for o in B:
    if o.name in('b_glass','b_clear'): o.visible_diffuse=False; o.visible_shadow=False; o.hide_render=False
for o in B+W:
    for x in bpy.context.selected_objects: x.select_set(False)
    tidy(o); a=o.data.color_attributes.new('Color','BYTE_COLOR','POINT'); o.data.color_attributes.active_color=a; o.select_set(True); bpy.context.view_layer.objects.active=o
    m=o.data.materials[0]; 
    if not m.use_nodes: m.use_nodes=True
    if o in W: 
        for q in T: q.hide_render=True
    try: bpy.ops.object.bake(type='AO',target='VERTEX_COLORS')
    except Exception as e: print('bake',o.name,e)
    if o in W:
        for q in T: q.hide_render=False
rm(gp)
for q in T: rm(q)
json.dump({'wx':wx,'wy':wy,'r':rad},open(f'/root/bl/{which}.json','w'))
for x in bpy.context.selected_objects: x.select_set(False)
for o in B+W:
    keep=o.name in('b_plate',) or (which=='x5' and o.name=='b_emblem')
    if not keep:
        while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    o.select_set(True)
bpy.ops.wm.save_as_mainfile(filepath=f'/root/bl/{which}_{LV}.blend')
bpy.ops.export_scene.gltf(filepath=f'/root/bl/{which}_{LV}.glb',use_selection=True,export_yup=True,export_apply=False,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_materials='EXPORT',export_texcoords=True,export_normals=True)
