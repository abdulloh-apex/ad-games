# prepares a car model by somebody else for the game: right way round, right size, one mesh per look, one front and one rear wheel, soft shade
# python3 newcar.py <name>   ->  <name>_hi.glb + <name>.json
import sys; sys.path.insert(0,'/root/bl'); from look import *
import bmesh, mathutils, numpy as np, json
R=mathutils.Matrix; K=sys.argv[1]; turn=R.Rotation(math.pi,4,'Z'); SM='/root/m/'
def co(o):
    a=np.empty(len(o.data.vertices)*3,'f'); o.data.vertices.foreach_get('co',a); return a.reshape(-1,3)
def C_porsche(o,m):
    n=o.name
    if m in('Material',): return None
    if n.startswith('bumper_front.004_1') or n.startswith('bumper_front.001_2'): return 'drl'
    if n.startswith('boot.003'): return 'chrome'
    if n.startswith('Plane.001'): return 'red'
    return {'full_black':'black','coat':None,'plastic':'gloss','silver':'chrome','paint':'paint','license':'plate','logo':'chrome','rubber':'tire','Material.001':'caliper','window':'glass','tex_shiny':'chrome','glass':'clear','lights':'chrome'}.get(m,'black')
def C_g63(o,m):
    if o.name.split('.')[0] in('Object_73','Object_90','Object_91','Object_95','Object_96'): return None # the fine nets: the bars in front of them stay
    return {'jeep__paint':'paint','logo':'chrome','mirror':'glass','front':'black','grill':'gloss','handle_button':'black','door_handle':'gloss','Elastic_Rubber':'tire','silver_rim':'rim','rim_black':'black','red_emission':'tail','back_light_transparent':'red','blue_emission':'lamp0','white_emission':None,'Material.001':'red','Material.002':'red','Material.004':'e_white'}[m]
def C_f26(o,m): return {'Carbon':'gloss','Carbon.001':'gloss','Carbon.002':'black','Carbon.003':'black','Cover':'rim','Tyre':'tire','Metal':'chrome','Redlight':'red','Screen':'black','material_0':'gloss','AeroLivery':'gloss'}.get(m,'paint')
def C_gt(o,m):
    m=m.split('.')[0]
    return {'StopLightBK_Mat':'gloss','HeadLightBK_Mat':'black','StopLightRed_Mat':'red','Exhaust_Silver':'chrome','LightReflectInner':'chrome','MirrorMat':'chrome','CarbonBlack':'gloss','StopLightCover_Mat':None,'WindowGlassMat':'glass','LightReflecMat':'chrome','Chassis_Black':'black','HeadLight_LED':'drl','WheelHubColor':'rim','LightSilverMat':'satin','Winker_Mat':'satin','WinkerCover_Mat':None,'GoldMat':'satin','Wheel2Mat':'rim','GlassMat':'clear','BodyMat_BK':'gloss','BodyMat':'paint','HeadlightLens':'clear','GomBlack':'black','CamCover':'caliper','TireMat':'tire','BodyGlossBlackMat':'gloss','BrakeRotarSilver':'disc','MeshBlack':'black','initialShadingGroup':'black','Suspention_Red':'caliper','SeatColor':'ltgrey','EngineSilver2':'satin','BoltSilver':None,'SusArm_Silver2':None,'Suspention_Black':None,'suspension_silver':None,'PedalsSilver_mat':None}.get(m,'inner')
def C_con(o,m):
    n=o.name
    if n.startswith(('Engine','InteriorPedal','InteriorDoor','InteriorFloormats','BodyWindshieldWipersBase')): return None
    if m.startswith('Paint 1'): return 'paint'
    if m.startswith('Paint 2'): return 'gloss'
    if m.startswith('Interior 3'): return 'e_red'
    return {'Glass':'glass','Mirror':'chrome','Headlight':'drl','Brakelight':'tail','Signallight':'red','Mechanical':'black','License':'plate','Tireside':'tire','Tiretread':'tire','Disc':'disc','Brake':'caliper','Rim1':'rim','Rim2':'rim','Hardware':'satin'}.get(m,'inner' if n.startswith('Interior') else 'black')
# file, turn, scale, looks, which parts are wheels (name or look, z below), middle of the wheels is measured from the tyres
CF={
 'p911':dict(f=SM+'porsche.glb',M=turn,s=1.03,c=C_porsche,w=lambda o,k:o.name.startswith('Cylinder.0'),rearonly=1,plate=((2.305,.42,-1,.42),(-2.165,.50,1,.42))),
 'g63':dict(f=SM+'j_g63_p.glb',M=turn,s=.972,c=C_g63,w=lambda o,k:k in('tire','rim') or o.name in('Object_18','Object_20','Object_22','Object_55','Object_57','Object_59','Object_61'),rearonly=1,plate=((2.43,.66,-1,.50),(-2.32,.62,1,.50))),
 'f26':dict(f=SM+'f226_p.glb',M=R.Rotation(-math.pi/2,4,'Z'),s=1,c=C_f26,w=None),
 'gt':dict(f='/root/bl/gta.blend',M=None,s=1.0,c=C_gt,w=None,plate=((-2.30,.44,1,.44),)),
 'con':dict(f=SM+'cc.glb',M=turn,s=1.03,c=C_con,w=lambda o,k:o.name.startswith(('Wheel','Mesh_')),rearonly=1,plate=((2.51,.40,-1,.44),(-2.0,.33,1,.44))),
}
cf=CF[K]; clean()
if cf['f'].endswith('.blend'): bpy.ops.wm.open_mainfile(filepath=cf['f'])
else: bpy.ops.import_scene.gltf(filepath=cf['f'])
D=bpy.data
for o in list(D.objects):
    if o.type!='MESH': D.objects.remove(o)
obs=[]
for o in list(D.objects):
    # a mesh with several materials: one object for each
    ms=[m.name if m else '-' for m in o.data.materials] or ['-']; mw=o.matrix_world.copy(); o.parent=None; o.matrix_world=R.Identity(4)
    if o.data.users>1: o.data=o.data.copy()
    if K=='gt': X=(turn if o.name!='GlassMat.001' else turn)@(R.Rotation(math.pi/2,4,'X') if o.name!='GlassMat.001' else R.Identity(4))
    else: X=cf['M']@mw
    X=R.Scale(cf['s'],4)@X; neg=X.determinant()<0; o.data.transform(X)
    if neg: o.data.flip_normals()
    k=cf['c'](o,ms[0]); 
    if len(set(ms))>1: print('MULTI',o.name,ms)
    if k is None: D.objects.remove(o); continue
    if K=='gt' and ms[0].startswith('MeshBlack') and co(o)[:,1].mean()>1.2: D.objects.remove(o); continue
    o['k']=k; obs.append(o)
def split(o,f,name): # keep the faces whose middle passes f
    q=o.copy(); q.data=o.data.copy(); bpy.context.scene.collection.objects.link(q); q.name=name; q['k']=o['k']
    m=q.data; c=np.empty(len(m.polygons)*3,'f'); m.polygons.foreach_get('center',c); c=c.reshape(-1,3); keep=f(c)
    if keep.all(): return q
    if not keep.any(): D.objects.remove(q); return None
    # corner normals are kept by hand
    n=np.empty(len(m.loops)*3,'f'); m.corner_normals.foreach_get('vector',n); n=n.reshape(-1,3); lt=np.empty(len(m.polygons),'i'); m.polygons.foreach_get('loop_total',lt); lk=np.repeat(keep,lt)
    b=bmesh.new(); b.from_mesh(m); b.faces.ensure_lookup_table(); bmesh.ops.delete(b,geom=[b.faces[i] for i in np.nonzero(~keep)[0]],context='FACES'); b.to_mesh(m); b.free()
    if len(m.loops)==lk.sum():
        for p in m.polygons: p.use_smooth=True
        m.normals_split_custom_set(n[lk].tolist())
    return q
LAMP=None
if K=='g63': # soft edges and clean shade for the flat sheets of this model
    for o in obs:
        if o['k'] not in('paint','gloss','black') or len(o.data.polygons)>9000: continue
        m=o.data
        if m.has_custom_normals:
            for x in bpy.context.selected_objects: x.select_set(False)
            o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.mesh.customdata_custom_splitnormals_clear()
        b=bmesh.new(); b.from_mesh(m); bmesh.ops.remove_doubles(b,verts=b.verts,dist=2e-4); bmesh.ops.dissolve_degenerate(b,edges=b.edges,dist=1e-4); bmesh.ops.dissolve_limit(b,angle_limit=.012,verts=b.verts,edges=b.edges); b.to_mesh(m); b.free()
        q=o.modifiers.new('b','BEVEL'); q.width=.009 if o['k']=='paint' else .004; q.segments=2; q.limit_method='ANGLE'; q.angle_limit=math.radians(24); q.use_clamp_overlap=True; q.harden_normals=False
        bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='b')
        for p in m.polygons: p.use_smooth=True
        for x in bpy.context.selected_objects: x.select_set(False)
        o.select_set(True)
        try: bpy.ops.object.shade_auto_smooth(angle=math.radians(38)); [bpy.ops.object.modifier_apply(modifier=x.name) for x in list(o.modifiers)]
        except Exception as e: print(e)
        w=o.modifiers.new('w','WEIGHTED_NORMAL'); w.keep_sharp=True; w.weight=60; bpy.ops.object.modifier_apply(modifier='w')
tw=[o for o in obs if o['k']=='tire']; P=np.concatenate([co(o) for o in tw]); P=P[np.abs(P[:,0]-(P[:,0].min()+P[:,0].max())/2)>.5]; gz=P[:,2].min(); 
for o in obs: o.data.transform(R.Translation((0,0,-gz)))
P[:,2]-=gz; xm=(P[:,0].min()+P[:,0].max())/2
def ax(sel): q=P[sel]; a,b=q.min(0),q.max(0); return (a+b)/2,(b-a)/2
F=(P[:,0]<xm)&(P[:,1]>0); B_=(P[:,0]<xm)&(P[:,1]<0); fm,fh=ax(F); rm_,rh=ax(B_); yc=(fm[1]+rm_[1])/2
print('WHEELS front',fm,fh,'rear',rm_,rh,'xm',xm)
for o in obs: o.data.transform(R.Translation((-xm,-yc,0)))
fm=fm-[xm,yc,0]; rm_=rm_-[xm,yc,0]; Wf=[]; Wr=[]; body=[]
isw=cf.get('w')
def inw(c,m,h,g=1.0): # faces inside the round of one wheel
    return (np.hypot(c[:,1]-m[1],c[:,2]-m[2])<max(h[1],h[2])*g)&(c[:,0]<m[0]+h[0]*1.25)&(c[:,0]>m[0]-h[0]*1.6)
for o in obs:
    k=o['k']; wh=isw(o,k) if isw else k in('tire','rim','disc','caliper') or (K=='f26' and False)
    if K=='f26': a=co(o); c=a.mean(0); mn,mx=a.min(0),a.max(0); wh=(abs(c[0])>.5 and mn[2]>-.01 and mx[2]<.76 and mx[1]-mn[1]<.76 and (abs(c[1]-fm[1])<.2 or abs(c[1]-rm_[1])<.2) and mx[0]-mn[0]<.5 and k in('gloss','rim','tire','chrome'))
    if K=='gt' and k=='black' and 'initial' in o.name: wh=True
    if not wh: body.append(o); continue
    for m,h,L,nm in((fm,fh,Wf,'f'),(rm_,rh,Wr,'r')):
        q=split(o,lambda c:inw(c,m,h,1.02),o.name+nm)
        if q: L.append(q)
    if K=='gt' and k in('black','caliper','disc','rim') : 
        q=split(o,lambda c:~(inw(c*[-1,1,1],fm,fh,1.02)|inw(c*[-1,1,1],rm_,rh,1.02)|inw(c,fm,fh,1.02)|inw(c,rm_,rh,1.02)),o.name+'b')
        if q and k=='black': body.append(q)
        elif q: D.objects.remove(q)
    D.objects.remove(o)
if cf.get('rearonly'):
    for q in Wf: D.objects.remove(q)
    Wf=[]
for L,m in((Wf,fm),(Wr,rm_)):
    for o in L: o.data.transform(R.Translation(tuple(-m)))
if cf.get('rearonly'): Wf=Wr; Wr=[]
if K=='g63': # our own wheels instead of the closed ones
    from wheel import wheel
    for q in Wf: D.objects.remove(q)
    Wf=wheel(float(rh[2]),float(rh[0])*2,.300,7,True,depth=.035); Wr=[]
def touch(p,d):
    b=1e9
    for o in obs if False else body:
        if o['k'] in('paint','gloss','black','chrome'):
            r=o.ray_cast(Vector(p),Vector(d))
            if r[0]: b=min(b,(r[1]-Vector(p)).length)
    return b
bpy.context.view_layer.update()
if K=='f26': # the red ring on the side of a soft tyre
    from wheel import mesh
    bpy.context.view_layer.update()
    for L in(Wf,Wr):
        t=[o for o in L if o['k']=='tire']; V=[];F_=[];N=72
        for i in range(N):
            a=2*math.pi*i/N
            for r in(.276,.284,.292,.300):
                b=9
                for o in t:
                    h=o.ray_cast(Vector((-1,r*math.cos(a),r*math.sin(a))),Vector((1,0,0)))
                    if h[0]: b=min(b,h[1].x+1)
                V.append((-1+b-.0025,r*math.cos(a),r*math.sin(a)))
        for i in range(N):
            for j in range(3): q=i*4+j; w_=((i+1)%N)*4+j; F_.append((q,w_,w_+1,q+1))
        L.append(mesh('ring',V,F_,'e_red'))
for y,z,s,w in cf.get('plate',()):
    f=1 if y>0 else -1; ds=[touch((x*w*.46,f*5,z+dz*w*.09),(0,-f,0)) for x in(-1,0,1) for dz in(-1,1)]; dd=min(ds); y=f*(5-dd+.010) if dd<9 else y; y=2.425 if K=='g63' and f>0 else y; print('PLATE',y,z,ds)
    bpy.ops.mesh.primitive_plane_add(size=1); q=bpy.context.object; q.data.transform(R.Translation((0,y,z))@R.Rotation(math.pi/2,4,'X')@(R.Rotation(math.pi,4,'Y') if s<0 else R.Identity(4))@R.Diagonal((w,w*.216,1,1))); q['k']='plate2'; body.append(q)
if K=='g63': # what the model does not have: seats, wheel, lights on the wings, pipes, steps, wipers
    from extra import *
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
    def hit(p,d): # nearest painted face along a line
        b=1e9
        for o in body:
            if o['k'] in('paint','gloss','black'):
                r=o.ray_cast(Vector(p),Vector(d))
                if r[0]: b=min(b,(r[1]-Vector(p)).length)
        return Vector(p)+Vector(d)*b
    L=[]
    lm=[o for o in body if o['k']=='lamp0'][0]; a=co(lm); a=a[a[:,0]>0]; lc=(a.min(0)+a.max(0))/2; print('LAMP',lc,a.min(0),a.max(0)); body.remove(lm); D.objects.remove(lm)
    for sx in(-1,1): # round lamps: a mirror bowl, a ring of light, a lens and a clear cover
        T_=R.Translation((sx*lc[0],float(lc[1])+.018,lc[2]))@R.Rotation(math.radians(-90),4,'Z'); r=.098
        def put(nm,prof,k,n=48):
            o=lathe(nm,[(x,q) for x,q in prof],k,n,30); o.data.transform(T_); L.append(o)
        put('bez',[(.03,r+.020),(-.020,r+.017),(-.026,r+.008),(-.020,r),(.03,r)],'gloss')
        put('ring',[(-.012,r),(-.018,r-.004),(-.018,r-.012),(-.012,r-.016)],'drl')
        put('bowl',[(-.006,r-.012),(.004,r-.022),(.024,r-.045),(.034,.036),(.034,0)],'chrome')
        put('lensr',[(.020,.043),(-.012,.043),(-.016,.038),(-.012,.033)],'gloss'); put('lens',[(-.010,.034),(-.020,.024),(-.026,.012),(-.028,0)],'beam',32)
        put('cover',[(-.018,r+.004),(-.030,r*.72),(-.038,r*.36),(-.040,0)],'clear')
        # mirrors on the doors
        L.append(box('paint',(sx*1.055,.800,1.50),(.215,.115,.165),.045,RZ(sx*-6))); L.append(box('gloss',(sx*1.050,.795,1.425),(.20,.105,.05),.02,RZ(sx*-6))); L.append(box('gloss',(sx*.93,.80,1.43),(.16,.05,.035),.014)); L.append(box('chrome',(sx*1.055,.742,1.505),(.18,.012,.13),.005,RZ(sx*-6)))
    seats(L,.40,.18,.98,'ltgrey',.52,h=.66); seats(L,.40,-.72,1.00,'ltgrey',.52,h=.62); dash(L,.92,1.17,1.50)
    for sx in(-1,1):
        q=hit((sx*.76,1.62,2.5),(0,0,-1)); L.append(box('clear',(q.x,q.y,q.z+.016),(.052,.135,.034),.014,RX(-3))); L.append(box('satin',(q.x,q.y,q.z+.010),(.036,.11,.026),.010,RX(-3))); L.append(box('gloss',(q.x,q.y,q.z+.001),(.066,.155,.014),.005,RX(-3)))
        L.append(tube('chrome',(sx*.90,-.62,.50),.043,.036,.20,RY(0) if sx<0 else RZ(180))); L.append(tube('chrome',(sx*.90,-.50,.50),.043,.036,.20,RY(0) if sx<0 else RZ(180)))
        L.append(box('black',(sx*.93,.12,.545),(.16,1.55,.035),.012)); L.append(box('black',(sx*.80,-2.02,.44),(.30,.02,.34),.006)); 
        q=hit((sx*.62,-.6,2.5),(0,0,-1)); L.append(box('gloss',(sx*.74,-.62,q.z+.012),(.022,2.35,.024),.006))
        fy=[hit((sx*x,4,z),(0,-1,0)).y for x in(.50,.58,.66,.74) for z in(.44,.50,.56)]; print('IN',np.round(fy,3)); fy=min(fy)
        L.append(box('black',(sx*.630,2.232,.50),(.34,.02,.20),.004,RZ(sx*-31)))
        for i in range(5): L.append(box('gloss',(sx*.637,2.247,.428+i*.036),(.33,.030,.008),.002,RZ(sx*-31)))
    body+=L; q=hit((0,-4,.60),(0,1,0)); PB=q.y-.012; q=hit((0,4,.66),(0,-1,0)); PF=q.y+.012; print('PLATES',PF,PB)
if K=='gt': # a clean front: a closed grille of slats behind the openings and one splitter below
    from extra import *
    from wheel import mesh
    bpy.context.view_layer.update(); XS=np.linspace(-.93,.93,49); Y=[]
    for x in XS:
        b=-9
        for o in body:
            if o['k'] in('paint','gloss'):
                for z in(.13,.16,.19,.22,.44,.48):
                    h=o.ray_cast(Vector((x,5,z)),Vector((0,-1,0)))
                    if h[0]: b=max(b,h[1].y)
        Y.append(b)
    Y=np.array(Y); Y=(Y+Y[::-1])/2; k_=np.ones(5)/5; Y=np.convolve(np.pad(Y,2,'edge'),k_,'valid'); print('FRONT',np.round(Y[::6],2)); L=[]
    def band(z0,z1,o0,o1,k,nm): # a closed blade along the nose: heights z0..z1, from o0 to o1 behind its edge
        V=[];F_=[];n=len(XS)
        for x,y in zip(XS,Y): V+=[(x,y-o0,z0),(x,y-o0,z1),(x,y-o1,z1),(x,y-o1,z0)]
        for i in range(n-1):
            for j in range(4): a=i*4+j; b_=i*4+(j+1)%4; F_.append((a,b_,b_+4,a+4))
        F_+=[(0,1,2,3),tuple((n-1)*4+j for j in(3,2,1,0))]; L.append(mesh(nm,V,F_,k,True,30))
    band(.10,.50,.215,.235,'black','back')
    for i in range(9): z=.135+i*.034; band(z,z+.007,.150,.205,'gloss','slat%d'%i)
    band(.082,.098,-.035,.42,'gloss','splitter'); body+=L
if K=='f26': # somebody has to drive it
    from extra import *
    L=[]; bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24,radius=1); o=bpy.context.object; o.data.transform(R.Translation((0,.12,.80))@R.Diagonal((.128,.152,.140,1))); o['k']='e_white'; L.append(o)
    V=[];F_=[]
    for i in range(17):
        a=math.radians(-78+156*i/16)
        for z,rr in((-.030,1.015),(.000,1.03),(.030,1.03),(.055,1.0)): c=math.sqrt(max(0,1-(z/.140)**2)); V.append((.128*rr*c*math.sin(a),.12+.152*rr*c*math.cos(a),.80+z))
    for i in range(16):
        for j in range(3): a=i*4+j; F_.append((a,a+4,a+5,a+1))
    L.append(mesh('visor',V,F_,'gloss')); L.append(box('e_red',(0,.12,.80),(.05,.312,.286),.02)); L[-1].data.transform(R.Identity(4))
    L.append(box('inner',(0,.10,.55),(.40,.30,.30),.10)); L.append(box('inner',(-.13,.36,.60),(.09,.42,.09),.035,RX(8)@RZ(-14))); L.append(box('inner',(.13,.36,.60),(.09,.42,.09),.035,RX(8)@RZ(14)))
    for sx in(-1,1): L.append(box('e_red',(sx*.10,.60,.645),(.07,.09,.07),.028))
    body+=L
al=np.concatenate([co(o) for o in body]); print('BODY',al.min(0),al.max(0))
bpy.ops.mesh.primitive_plane_add(size=1); q=bpy.context.object; q.data.transform(R.Translation((0,0,.16 if K!='g63' else .34))@R.Diagonal(((1.3 if K!='f26' else .4),(al[:,1].max()-al[:,1].min())*.82,1,1))); q['k']='black'; body.append(q)
def join(L,pre):
    by={}; res=[]
    for o in L: by.setdefault(o['k'],[]).append(o)
    for k,G in by.items():
        for x in bpy.context.selected_objects: x.select_set(False)
        for o in G: 
            o.select_set(True); m=o.modifiers.new('t','TRIANGULATE'); m.keep_custom_normals=True; bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='t')
            while o.data.uv_layers and k!='plate2': o.data.uv_layers.remove(o.data.uv_layers[0])
            while o.data.color_attributes: o.data.color_attributes.remove(o.data.color_attributes[0])
        bpy.context.view_layer.objects.active=G[0]
        if len(G)>1: bpy.ops.object.join()
        q=bpy.context.object; k2='plate' if k=='plate2' else k; q.name=pre+k2; q.data.name=q.name; mt=D.materials.new('c_'+k2); q.data.materials.clear(); q.data.materials.append(mt); q.data.polygons.foreach_set('material_index',np.zeros(len(q.data.polygons),'i')); q['k']=k2; res.append(q); print('PART',q.name,len(q.data.polygons))
    return res
for o in list(body):
    if o['k']=='plate': body.remove(o); D.objects.remove(o)
B=join(body,'b_'); W=join(Wf,'w_'); V=join(Wr,'v_') if Wr else []
json.dump({'wx':[abs(float(fm[0])),abs(float(rm_[0]))],'wy':[float(fm[1]),float(rm_[1])],'r':float(fh[2]),'r2':float(rh[2]),'len':float(al[:,1].max()-al[:,1].min()),'y':[float(al[:,1].min()),float(al[:,1].max())],'wid':float(al[:,0].max()-al[:,0].min()),'h':float(al[:,2].max()),'w2':bool(V)},open(f'/root/bl/{K}.json','w')); print(open(f'/root/bl/{K}.json').read())
for x in bpy.context.selected_objects: x.select_set(False)
for o in B+W+V: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=f'/root/bl/{K}_raw.glb',use_selection=True,export_yup=True,export_apply=False,export_materials='EXPORT',export_texcoords=True,export_normals=True)
