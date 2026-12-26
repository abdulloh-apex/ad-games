# what our own special versions of the cars carry: wings, splitters, roof box, light bars. Own designs, modelled in Blender
import sys; sys.path.insert(0,'/root/bl'); sys.path.insert(0,'/root/work/ad-games/tools/models'); import bpy,bmesh,math,numpy as np,random
from mathutils import Vector as V, Matrix as M, noise
from pack import pack
OUT='/root/prop/'; WH=['kits']
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=24; sc.world=bpy.data.worlds.new('w'); PARTS={}
class B: # a part made of many simple bodies, each with its colour
    def __init__(s): s.bm=bmesh.new(); s.col=s.bm.verts.layers.float_color.new('c'); 
    def add(s,verts,c):
        for v in verts: v[s.col]=(*c,1)
    def box(s,x,y,z,w,d,h,c,bev=.0,rx=0,ry=0,rz=0,top=None,seg=2):
        b=bmesh.new(); bmesh.ops.create_cube(b,size=1); 
        for v in b.verts:
            v.co.x*=w; v.co.y*=d; v.co.z*=h
            if top and v.co.z>0: v.co.x*=top[0]; v.co.y*=top[1]
        if bev>0: bmesh.ops.bevel(b,geom=b.edges[:],offset=bev,segments=seg,affect='EDGES',profile=.5)
        s.join(b,M.Translation((x,y,z+h/2))@M.Rotation(rz,4,'Z')@M.Rotation(ry,4,'Y')@M.Rotation(rx,4,'X'),c); return s
    def cyl(s,a,b,r0,r1,c,n=12,cap=True):
        a=V(a);b_=V(b); d=b_-a; q=bmesh.new(); bmesh.ops.create_cone(q,cap_ends=cap,segments=n,radius1=r0,radius2=r1,depth=d.length); s.join(q,M.Translation((a+b_)/2)@d.to_track_quat('Z','Y').to_matrix().to_4x4(),c); return s
    def pipe(s,P,r,c,n=8):
        for a,b in zip(P[:-1],P[1:]): s.cyl(a,b,r,r,c,n)
        return s
    def prism(s,poly,y0,y1,c,bev=0): # outline in x,z pushed along y
        b=bmesh.new(); A=[b.verts.new((x,y0,z)) for x,z in poly]; C=[b.verts.new((x,y1,z)) for x,z in poly]; n=len(poly); b.faces.new(A); b.faces.new(C[::-1])
        for i in range(n): b.faces.new((A[i],C[i],C[(i+1)%n],A[(i+1)%n]))
        bmesh.ops.recalc_face_normals(b,faces=b.faces[:]); 
        if bev: bmesh.ops.bevel(b,geom=[e for e in b.edges if e.calc_face_angle(0)>.5],offset=bev,segments=2,affect='EDGES')
        s.join(b,M.Identity(4),c); return s
    def join(s,b,mx,c):
        mp={}
        for v in b.verts: n=s.bm.verts.new(mx@v.co); n[s.col]=(*c,1); mp[v]=n
        for f in b.faces:
            try: s.bm.faces.new([mp[v] for v in f.verts])
            except ValueError: pass
        b.free()
def lin(*c): return tuple((x/255)**2.2 for x in c)
def done(name,b,ang=35,ao=1.2,ground=True):
    m=bpy.data.meshes.new(name); bmesh.ops.triangulate(b.bm,faces=b.bm.faces[:]); b.bm.normal_update(); b.bm.to_mesh(m); o=bpy.data.objects.new(name,m); sc.collection.objects.link(o); mt=bpy.data.materials.get('w') or bpy.data.materials.new('w'); mt.use_nodes=True; o.data.materials.append(mt)
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active=o
    for p in m.polygons: p.use_smooth=True
    bpy.ops.object.shade_auto_smooth(angle=math.radians(ang))
    for x in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=x.name)
    m=o.data; sc.world.light_settings.distance=ao; a=m.color_attributes.new('ao','FLOAT_COLOR','POINT'); m.color_attributes.active_color=a; gp=None
    if ground: bpy.ops.mesh.primitive_plane_add(size=200); gp=bpy.context.object; gp.select_set(False); o.select_set(True); bpy.context.view_layer.objects.active=o
    bpy.ops.object.bake(type='AO',target='VERTEX_COLORS'); 
    if gp: bpy.data.objects.remove(gp)
    n=len(m.loops); nv=len(m.vertices); vi=np.empty(n,'i'); m.loops.foreach_get('vertex_index',vi); nr=np.empty(n*3,'f'); m.corner_normals.foreach_get('vector',nr); nr=nr.reshape(-1,3); co=np.empty(nv*3,'f'); m.vertices.foreach_get('co',co); co=co.reshape(-1,3); A=np.empty(nv*4,'f'); m.color_attributes['ao'].data.foreach_get('color',A); A=A.reshape(-1,4)[:,0]; C=np.empty(nv*4,'f'); m.color_attributes['c'].data.foreach_get('color',C); C=C.reshape(-1,4)[:,:3]
    k=np.concatenate([co[vi].round(4),nr.round(2),C[vi].round(3)],1); u,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); p=co[vi][ix]; q=nr[ix]; c=C[vi][ix]*(.35+.65*A[vi][ix])[:,None]
    PARTS[name]={'p':p[:,[0,2,1]]*[1,1,-1],'n':q[:,[0,2,1]]*[1,1,-1],'c':c,'i':inv.reshape(-1,3)}; print(name,len(p),n//3); bpy.data.objects.remove(o)

W1=(1.,1.,1.); HF=(.45,.45,.45)
def loft(b,secs,c,cap=True,close=True):
    q=bmesh.new(); R=[[q.verts.new(p) for p in s] for s in secs]; n=len(secs[0])
    for a,e in zip(R[:-1],R[1:]):
        for i in range(n if close else n-1): j=(i+1)%n; q.faces.new((a[i],a[j],e[j],e[i]))
    if cap and close: q.faces.new(R[0][::-1]); q.faces.new(R[-1])
    bmesh.ops.recalc_face_normals(q,faces=q.faces[:]); b.join(q,M.Identity(4),c); return b
def foil(ch,th,cam,n=12): # outline of a wing upside down, chord along -y
    U=[];L=[]
    for i in range(n+1):
        t=.5-.5*math.cos(math.pi*i/n); y=5*th*(.2969*math.sqrt(t)-.126*t-.3516*t*t+.2843*t**3-.1036*t**4); z=-cam*4*t*(1-t); U.append((t*ch,z+y*ch)); L.append((t*ch,z-y*ch))
    return U+L[-2:0:-1]
def wing(b,half,y,z,ch,th,cam,ang,dz=0,seg=16,c=W1): # y: front edge
    S=[]; F=foil(ch,th,cam); ca,sa=math.cos(ang),math.sin(ang)
    for k in range(seg+1):
        x=-half+2*half*k/seg; u=abs(x)/half; lift=dz*(1-u*u); S.append([(x,y-(p*ca-q*sa),z+lift+q*ca+p*sa) for p,q in F])
    return loft(b,S,c)
def plate(b,poly,x0,x1,c=W1,bev=.004): # outline in y,z pushed along x
    q=bmesh.new(); A=[q.verts.new((x0,y,z)) for y,z in poly]; C=[q.verts.new((x1,y,z)) for y,z in poly]; n=len(poly); q.faces.new(A); q.faces.new(C[::-1])
    for i in range(n): q.faces.new((A[i],C[i],C[(i+1)%n],A[(i+1)%n]))
    bmesh.ops.recalc_face_normals(q,faces=q.faces[:]); bmesh.ops.bevel(q,geom=[e for e in q.edges if e.calc_face_angle(0)>.6],offset=bev,segments=2,affect='EDGES'); b.join(q,M.Identity(4),c); return b
def curve(P,n=24): # smooth line through points
    R=[]
    for k in range(n+1):
        t=k/n*(len(P)-1); i=min(int(t),len(P)-2); f=t-i; p0=P[max(0,i-1)];p1=P[i];p2=P[i+1];p3=P[min(len(P)-1,i+2)]
        R.append(tuple(.5*((2*b)+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3) for a,b,c,d in zip(p0,p1,p2,p3)))
    return R
def splitter(b,edge,out,back,z,th,c=W1): # follows the bumper
    E=curve(edge,20); E=[(-x,y) for x,y in E[::-1]][:-1]+E; n=len(E); S=[]
    for i,(x,y) in enumerate(E):
        a=E[max(0,i-1)];d=E[min(n-1,i+1)]; tx,ty=d[0]-a[0],d[1]-a[1]; l=math.hypot(tx,ty); nx,ny=-ty/l,tx/l; ox,oy=x+nx*out,y+ny*out; ix,iy=x-nx*back,y-ny*back
        S.append([(ix,iy,z),(ix,iy,z+th),(ox*.97+x*.03,oy*.97+y*.03,z+th),(ox,oy,z+th*.55),(ox,oy,z+th*.25),(ox*.97+x*.03,oy*.97+y*.03,z)])
    return loft(b,S,c)
M6F=[(0,2.36),(.25,2.35),(.45,2.27),(.62,2.20),(.80,2.08),(.90,1.90)]; X5F=[(0,2.43),(.25,2.42),(.5,2.40),(.70,2.36),(.85,2.27),(.95,2.10)]
kw=dict(ground=False,ao=.35,ang=32)
# ---- the race car
b=B(); wing(b,.80,-2.03,1.455,.30,.10,.05,.10,.02); wing(b,.80,-2.29,1.525,.115,.10,.05,.50,.02)
for s in(-1,1):
    plate(b,[(-1.98,1.40),(-2.02,1.52),(-2.12,1.585),(-2.44,1.625),(-2.47,1.60),(-2.47,1.36),(-2.40,1.31),(-2.10,1.31)],s*.80,s*.813)
    # curved arms that hold the wing from above
    O=curve([(-2.02,1.03),(-1.96,1.16),(-1.90,1.34),(-1.93,1.50),(-2.06,1.555),(-2.20,1.545)],18); I=curve([(-2.20,1.505),(-2.08,1.50),(-1.985,1.455),(-1.965,1.33),(-2.03,1.17),(-2.14,1.03)],18); plate(b,O+I,s*.40-.007,s*.40+.007,bev=.003)
    b.box(s*.40,-2.08,1.005,.05,.17,.035,HF,.008)
    plate(b,[(1.62,.115),(-1.02,.115),(-1.05,.135),(-.98,.145),(1.60,.145)],s*.86,s*.955,bev=.005)   # side skirt
    for k,(yy,zz,ll) in enumerate([(2.02,.36,.24),(1.97,.49,.20)]): # small wings on the bumper corners
        q=[(s*.80,yy,zz),(s*(.90+.05),yy-.02,zz+.012),(s*(.915+.05),yy-ll*.7,zz+.075),(s*.86,yy-ll,zz+.085)]; loft(b,[q,[(x,y,z+.007) for x,y,z in q]],W1)
splitter(b,M6F,.065,.20,.135,.020)
for s in(-1,1): b.cyl((s*.42,2.18,.30),(s*.44,2.33,.150),.007,.007,(1,1,1),8)
plate(b,[(-1.88,.150),(-2.46,.238),(-2.465,.252),(-1.88,.166)],-.58,.58,bev=.003) # the panel under the tail and its fins
for k in range(7): plate(b,[(-1.95,.155),(-2.45,.240),(-2.468,.175),(-2.40,.150),(-1.95,.128)],-.54+k*.18-.004,-.54+k*.18+.004,bev=.002)
done('race_gloss',b,**kw)
# ---- the dark M6
b=B(); S=[]
for k in range(25):
    x=-.70+1.40*k/24; u=abs(x)/.70; y=-2.335+.115*u*u; z=1.000-.035*u**3; h=.052*(1-u**6); S.append([(x,y+.10,z+.004),(x,y+.05,z+.012+h*.35),(x,y-.02,z+.018+h),(x,y-.034,z+.012+h),(x,y-.022,z-.012)])
loft(b,S,W1); splitter(b,M6F,.030,.18,.150,.018)
for s in(-1,1): plate(b,[(1.55,.135),(-1.0,.135),(-1.03,.15),(-.98,.165),(1.52,.165)],s*.86,s*.935,bev=.005)
for k in range(4): plate(b,[(-1.98,.19),(-2.42,.22),(-2.44,.14),(-1.98,.14)],-.30+k*.2-.004,-.30+k*.2+.004,bev=.002)
done('night_gloss',b,**kw)
# ---- the X5 for the mountains: rack, box, skis, lamps
b=B()
for s in(-1,1):
    P=curve([(s*.60,.62,1.665),(s*.60,.50,1.735),(s*.60,.10,1.765),(s*.60,-.75,1.765),(s*.60,-1.35,1.75),(s*.60,-1.52,1.69)],22); b.pipe(P,.018,(1,1,1),10)
for y in(.28,-.62,-1.12): b.box(0,y,1.765,1.30,.055,.026,(1,1,1),.011); [b.box(s*.60,y,1.735,.07,.09,.05,HF,.012) for s in(-1,1)]
b.box(0,.60,1.745,1.12,.085,.085,(1,1,1),.018); [b.box(s*.52,.575,1.70,.03,.05,.09,HF,.006) for s in(-1,1)]
for s in(-1,1):
    for y in(-1.83,): b.box(s*.86,y,.16,.24,.014,.24,(1,1,1),.004)
    plate(b,[(1.02,.285),(-.98,.285),(-1.02,.31),(-.98,.33),(1.0,.33)],s*.90,s*1.05,bev=.008)
done('trail_black',b,**kw)
b=B()
for k in range(8): x=-.49+k*.14; b.cyl((x,.640,1.7875),(x,.648,1.7875),.050,.050,(1,1,1),18)
for s in(-1,1): b.cyl((s*.36,2.435,.52),(s*.36,2.45,.52),.055,.055,(1,1,1),18)
done('trail_lamp',b,**kw)
b=B(); S=[]
for y,w,h,z in [(.20,.06,.03,1.92),(.17,.22,.12,1.90),(.05,.33,.24,1.875),(-.20,.385,.31,1.86),(-.70,.40,.34,1.86),(-1.20,.40,.34,1.86),(-1.48,.385,.33,1.865),(-1.60,.34,.28,1.875),(-1.64,.26,.20,1.89)]:
    S.append([(-.24+w*(abs(math.cos(t))**.42)*(1 if math.cos(t)>0 else -1),y,z+.10+(h*.5)*(abs(math.sin(t))**.42)*(1 if math.sin(t)>0 else -1)) for t in [2*math.pi*k/28 for k in range(28)]])
loft(b,S,W1); done('trail_gloss',b,**kw)
b=B()
for j,x in enumerate((.26,.37,.47,.57)):
    P=[]; 
    for k in range(29): y=.55-2.15*k/28; tip=max(0,(y-.32)/.23); P.append((y,1.815+.10*tip**2,.043+.012*abs((y+.6)/1.1)**2*(1-tip)-.02*tip**3))
    loft(b,[[(x-w,y,z),(x+w,y,z),(x+w,y,z+.013),(x-w,y,z+.013)] for y,z,w in P],[(.75,.05,.03),(.75,.05,.03),(.9,.9,.9),(.9,.9,.9)][j]); b.box(x,-.55,1.828,.055,.26,.03,(.03,.03,.03),.006)
for y in(.28,-.62,-1.12): b.box(.415,y,1.845,.46,.04,.022,(.05,.05,.05),.008)
done('trail_color',b,**kw)
# ---- the X5 of the race control
b=B(); b.box(0,.12,1.735,1.02,.30,.035,(1,1,1),.012); [b.box(s*.44,.12,1.70,.06,.20,.05,HF,.01) for s in(-1,1)]; b.box(0,.12,1.770,.13,.28,.085,(1,1,1),.02)
for s in(-1,1): b.cyl((s*.30,-1.30,1.72),(s*.30,-1.42,2.28),.006,.003,(1,1,1),6); b.cyl((s*.30,-1.30,1.70),(s*.30,-1.31,1.75),.02,.012,(1,1,1),10)
for s in(-1,1): plate(b,[(1.02,.285),(-.98,.285),(-1.02,.31),(-.98,.33),(1.0,.33)],s*.90,s*1.03,bev=.008)
done('safe_black',b,**kw)
b=B(); [b.box(s*.285,.12,1.770,.43,.26,.085,(1,1,1),.028,seg=4) for s in(-1,1)]; done('safe_amber',b,**kw)
# ---- the dark X5
b=B(); S=[]
for k in range(25):
    x=-.60+1.20*k/24; u=abs(x)/.60; y=-1.90+.05*u*u; z=1.655-.03*u**2.5; S.append([(x,y+.10,z+.01),(x,y-.02,z+.018),(x,y-.16,z+.012+.02*(1-u**4)),(x,y-.175,z+.002),(x,y-.02,z-.02)])
loft(b,S,W1); splitter(b,X5F,.035,.20,.262,.022)
for s in(-1,1): plate(b,[(1.05,.265),(-1.0,.265),(-1.03,.285),(-.98,.305),(1.03,.305)],s*.92,s*1.03,bev=.008)
done('dark_gloss',b,**kw)
import gzip; pack(OUT+'kits.adm',PARTS); open('/root/work/ad-games/drive/models/p_kits.admz','wb').write(gzip.compress(open(OUT+'kits.adm','rb').read(),9))
