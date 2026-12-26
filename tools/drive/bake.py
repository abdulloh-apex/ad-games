# soft shade in the gaps, then the file for the game. python3 bake.py name [look]
import sys; sys.path.insert(0,'/root/bl'); from look import *
import mathutils, numpy as np, json
R=mathutils.Matrix; K=sys.argv[1]; J=json.load(open(f'/root/bl/{K}.json')); clean(); bpy.ops.import_scene.gltf(filepath=f'/root/bl/{K}_pre.glb'); D=bpy.data; sc=bpy.context.scene
for o in list(D.objects):
    if o.type!='MESH': D.objects.remove(o); continue
    m=o.matrix_world.copy(); o.parent=None; o.matrix_world=R.Identity(4); o.data.transform(m); o.name=o.name.split('.')[0]
A=[o for o in D.objects if o.type=='MESH']; B=[o for o in A if o.name.startswith('b_')]; W=[o for o in A if o.name.startswith('w_')]; V=[o for o in A if o.name.startswith('v_')]
LOOK={'paint':((.02,.05,.16) if len(sys.argv)<4 else eval(sys.argv[3]),.5,.3,1),'gloss':((.008,.008,.009),0,.12,1),'black':((.012,.012,.013),0,.55,0),'chrome':((.75,.76,.78),1,.12,0),'satin':((.42,.43,.45),1,.34,0),'rim':((.30,.31,.33),1,.24,.6),'tire':((.012,.012,.012),0,.85,0),'disc':((.35,.34,.33),1,.38,0),'caliper':((.02,.09,.35),0,.3,1),'glass':((.01,.012,.014),0,.03,0),'clear':((.8,.85,.9),0,.03,0),'red':((.35,.006,.008),0,.12,1),'ltgrey':((.45,.45,.47),0,.2,0),'inner':((.022,.02,.019),0,.6,0),'drl':((.9,.95,1),0,.3,0),'beam':((.9,.95,1),0,.3,0),'tail':((.7,.02,.02),0,.3,0),'plate':((.8,.8,.8),0,.4,0),'e_red':((.4,.01,.01),0,.5,0),'e_white':((.8,.8,.8),0,.4,0)}
for o in A:
    k=o.name[2:]; b,m,r,c=LOOK.get(k,LOOK['black']); q=D.materials.new('c_'+k); q.use_nodes=True; p=q.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value=(*b,1); p.inputs['Metallic'].default_value=m; p.inputs['Roughness'].default_value=r; p.inputs['Coat Weight'].default_value=c; p.inputs['Alpha'].default_value=.72 if k=='glass' else .18 if k=='clear' else 1; o.data.materials.clear(); o.data.materials.append(q)
T=[]; r2=J.get('r2',J['r'])
for sx in(-1,1):
    for i in(0,1):
        for o in (V if i and V else W):
            q=o.copy(); sc.collection.objects.link(q); q.matrix_world=R.Translation((sx*J['wx'][i],J['wy'][i],r2 if i else J['r']))@(R.Rotation(math.pi,4,'Z') if sx>0 else R.Identity(4)); T.append(q)
if len(sys.argv)>2 and sys.argv[2]=='look':
    for o in W+V: o.hide_render=True
    L=J['len']; studio(f'/tmp/shots/{K}_1.png',(-4.4,L*.5+3.9,1.45),(0,.0,.75),34,800,450,14); studio(f'/tmp/shots/{K}_2.png',(4.4,-L*.5-3.9,1.7),(0,0,.75),34,800,450,14); sys.exit()
sc.render.engine='CYCLES'; sc.cycles.samples=40; sc.cycles.device='CPU'
if not sc.world: sc.world=D.worlds.new('w')
sc.world.light_settings.distance=.55
bpy.ops.mesh.primitive_plane_add(size=30); gp=bpy.context.object
for o in B:
    if o.name in('b_glass','b_clear','b_gap'): o.visible_diffuse=False; o.visible_shadow=False
for o in B+W+V:
    for x in bpy.context.selected_objects: x.select_set(False)
    a=o.data.color_attributes.new('Color','BYTE_COLOR','POINT'); o.data.color_attributes.active_color=a; o.select_set(True); bpy.context.view_layer.objects.active=o; wh=o in W or o in V
    for q in T: q.hide_render=wh
    gp.hide_render=wh
    try: bpy.ops.object.bake(type='AO',target='VERTEX_COLORS')
    except Exception as e: print('bake',o.name,e)
    f=.34 if o.name=='b_paint' else .30 if wh else 0
    if f: v=np.empty(len(a.data)*4,'f'); a.data.foreach_get('color',v); v=v.reshape(-1,4); v[:,:3]=f+(1-f)*v[:,:3]; a.data.foreach_set('color',v.ravel())
D.objects.remove(gp)
for q in T: D.objects.remove(q)
for x in bpy.context.selected_objects: x.select_set(False)
for o in B+W+V: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=f'/root/bl/{K}_hi.glb',use_selection=True,export_yup=True,export_apply=False,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_materials='EXPORT',export_texcoords=True,export_normals=True); print('BAKED',K)
