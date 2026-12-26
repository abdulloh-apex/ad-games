# everything that stands beside or over the road, modelled in Blender: bridges, portals, lamps, stands, rocks, roofs
import sys; sys.path.insert(0,'/root/bl'); sys.path.insert(0,'/root/work/ad-games/tools/models'); import bpy,bmesh,math,numpy as np,random
from mathutils import Vector as V, Matrix as M, noise
from pack import pack
OUT='/root/prop/'; WH=sys.argv[1:]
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
ST=lin(150,154,158); DK=lin(52,55,59); CO=lin(176,172,165); CO2=lin(150,147,141); WH_=lin(225,225,222); RD=lin(172,28,24); BK=lin(22,23,25); YE=lin(214,160,20); RU_=lin(110,80,60)
R=random.Random(4)
if 'road' in WH:
    b=B(); b.box(0,0,-.9,.11,.16,1.62,ST,.008); b.box(0,.13,.42,.09,.16,.22,lin(120,124,128),.006); done('post',b)
    b=B(); b.cyl((0,0,0),(0,0,1.9),.045,.035,lin(205,60,24),8); 
    for z in (.5,1.1,1.62): b.cyl((0,0,z),(0,0,z+.22),.047,.044,WH_,8)
    b.box(0,0,1.86,.07,.05,.16,lin(230,190,60),.01); done('pole',b)
    b=B(); b.cyl((0,0,-.3),(0,0,.5),.16,.15,DK,12).cyl((0,0,.5),(0,0,9),.095,.06,DK,10); P=[(0,0,9)]+[(-2.6*(k/8),0,9+.75*math.sin(k/8*1.45)) for k in range(1,9)]; b.pipe(P,.045,DK); b.box(-2.95,0,9.60,.95,.30,.12,DK,.03); b.box(0,0,0,.42,.42,.12,DK,.02); b.box(-.0,0,3.2,.5,.06,.7,lin(40,60,110),.02); done('lamp',b)
    b=B(); b.box(-2.95,0,9.585,.72,.22,.02,(1,1,1)); done('lampL',b,ground=False)
    b=B(); b.cyl((-.9,0,0),(-.9,0,1.8),.04,.04,ST,8).cyl((.9,0,0),(.9,0,1.8),.04,.04,ST,8); b.box(0,-.05,.9,2.3,.03,.95,lin(200,24,20),.01)
    for k in range(3):
        x=-.72+k*.72; q=.16
        b.prism([(x-.22,1.0),(x-.02,1.0),(x+.2,1.375),(x-.02,1.75),(x-.22,1.75),(x+.0,1.375)],-.075,-.068,WH_)
    done('chev',b)
    b=B(); b.cyl((0,0,0),(0,0,2.9),.04,.04,ST,8); b.cyl((0,-.05,2.55),(0,-.08,2.55),.42,.42,WH_,28); b.cyl((0,-.07,2.55),(0,-.085,2.55),.42,.42,RD,28); b.cyl((0,-.08,2.55),(0,-.092,2.55),.33,.33,WH_,28); done('sign',b)
    # gantry over the road
    b=B(); 
    for s in(-1,1):
        for dx in(0,.8):
            for dy in(-.4,.4): b.box(s*(10.2+dx),dy,0,.14,.14,7.6,ST,.01)
        for k in range(7): b.cyl((s*10.2,-.4,k*1.05+.2),(s*11.0,-.4,k*1.05+1.2),.03,.03,ST,6).cyl((s*10.2,.4,k*1.05+1.2),(s*11.0,.4,k*1.05+.2),.03,.03,ST,6)
        b.box(s*10.6,0,-.2,1.6,1.4,.5,CO,.05)
    for z in(6.6,7.5):
        for dy in(-.4,.4): b.box(0,dy,z,22.1,.12,.12,ST,.01)
    for k in range(21): x=-10.5+k*1.05; b.cyl((x,-.4,6.65),(x+1.05,-.4,7.55),.03,.03,ST,6).cyl((x,.4,7.55),(x+1.05,.4,6.65),.03,.03,ST,6).cyl((x,-.4,7.55),(x,.4,7.55),.025,.025,ST,6)
    done('gantry',b)
if 'bridge' in WH:
    # one span of the arch bridge, 48 m, middle at 0: deck, rails, two ribs, columns, tall feet
    b=B(); L=48.; W_=9.7; b.box(0,0,-1.25,W_*2,L,1.05,CO,.08); b.box(0,0,-1.75,W_*2-3,L,.6,CO2,.05)
    for s in(-1,1):
        b.box(s*(W_-.35),0,-.2,.5,L,.42,CO,.04)
        for k in range(24): b.box(s*(W_-.35),-L/2+1+k*2,.2,.22,.24,.78,CO,.02)
        b.box(s*(W_-.35),0,.92,.36,L,.17,CO,.03); b.box(s*(W_-.35),0,.52,.12,L,.10,CO2,.02)
        b.box(s*(W_+.15),0,-1.0,.5,L,.28,CO2,.05)
    sp=L/2-1.4; rise=15.; f=lambda y:-2.4-rise*(y/sp)**2
    for s in(-1,1):
        x=s*5.8; N=28; ys=[-sp+2*sp*i/N for i in range(N+1)]
        for y0,y1 in zip(ys[:-1],ys[1:]):
            a=V((x,y0,f(y0))); c=V((x,y1,f(y1))); d=c-a; b.box(x,(y0+y1)/2,(a.z+c.z)/2-.75,1.35,d.length+.10,1.5-.35*(1-abs((y0+y1)/2)/sp),CO,.0,rx=math.atan2(d.z,d.y))
        for k in range(-3,4):
            y=k*6.; z=f(y)
            if abs(k)>0: b.box(x,y,z,.62,.62,-1.8-z,CO,.04)
        for k in range(-3,3): b.box(x,k*6+3,-2.15,.55,6,.45,CO2,.03)
    for k in(-2,-1,0,1,2): y=k*8.; b.box(0,y,f(y)-.45,11.6,.7,.7,CO2,.04)
    for e in(-1,1):
        b.box(0,e*(L/2-.9),-46,14.2,1.75,44.2,CO,.1,top=(.92,.8)); b.box(0,e*(L/2-.9),-48,16.5,3.4,29,CO2,.12,top=(.93,.86))
    done('arch',b,ao=4,ground=False)
    # deck of the cable bridge, 24 m
    b=B(); L=24.; b.box(0,0,-.62,19.6,L,.42,CO2,.05)
    for s in(-1,1): b.box(s*9.4,0,-1.9,.45,L,1.75,DK,.03); b.box(s*9.4,0,-.18,.9,L,.26,CO,.03)
    for k in range(6): b.box(0,-L/2+2+k*4,-1.6,18.4,.35,1.0,DK,.02)
    for s in(-1,1):
        for k in range(12): b.box(s*9.35,-L/2+1+k*2,.05,.10,.10,1.15,DK,.01)
        for z in(.45,.8,1.15): b.box(s*9.35,0,z,.07,L,.07,DK,.01)
    done('cdeck',b,ao=2,ground=False)
    b=B(); H=46
    for s in(-1,1):
        P=[(s*11.6,0,-60),(s*11.6,0,-2),(s*10.6,0,14),(s*5.2,0,34),(s*3.6,0,H)]
        for a,c in zip(P[:-1],P[1:]): a=V(a);c=V(c);d=c-a; b.box((a.x+c.x)/2,0,(a.z+c.z)/2-d.length/2,2.1,3.0,d.length+.25,CO,.25,ry=math.atan2(d.x,d.z))
    b.box(0,0,-4.6,24,2.6,2.4,CO,.2); b.box(0,0,33,11.5,2.2,1.8,CO,.2); b.box(0,0,H-1.2,8.2,2.6,2.6,CO,.25); b.cyl((0,0,H+1),(0,0,H+4),.05,.03,ST,6); done('pylon',b,ao=5,ground=False)
if 'tunnel' in WH:
    # the mouth of a tunnel: a wall with an arch in it, roof lip and side walls
    b=B(); arch=[(9.3*math.cos(t),max(0,6.9*math.sin(t))) for t in np.linspace(0,math.pi,29)]; arch=[(x,z) for x,z in arch]
    out=[(24,-3),(24,9.0),(15,11.4),(-15,11.4),(-24,9.0),(-24,-3)]
    for i in range(len(arch)-1):
        (x0,z0),(x1,z1)=arch[i],arch[i+1]; t0,t1=11.4,11.4; q=lambda x:11.4 if abs(x)<15 else 11.4-(abs(x)-15)*.267
        b.prism([(x0,z0),(x1,z1),(x1,q(x1)),(x0,q(x0))],-.6,.6,CO)
    for s in(-1,1): b.prism([(s*9.3,-3),(s*24,-3),(s*24,9.0),(s*15,11.4),(s*9.3,11.4)][::s],-.6,.6,CO)
    for i in range(len(arch)-1): # raised ring
        (x0,z0),(x1,z1)=arch[i],arch[i+1]; k=1.085; b.prism([(x0,z0),(x1,z1),(x1*k,z1*k+.05),(x0*k,z0*k+.05)],-1.05,-.55,lin(196,192,184))
    b.box(0,-.2,11.3,31,1.9,.55,lin(196,192,184),.06)
    for s in(-1,1): b.box(s*19.6,-.2,9.75,9.4,1.9,.5,lin(196,192,184),.06,ry=s*.262); b.box(s*9.95,-1.1,-3,1.1,1.4,6.4,CO2,.06)
    done('portal',b,ao=2.5,ground=False)
if 'city' in WH:
    b=B(); b.box(0,0,5.7,60,14,1.5,CO,.08); b.box(0,0,5.2,60,8,.6,CO2,.06)
    for e in(-1,1): b.box(0,e*6.8,7.2,60,.35,1.0,CO,.05); 
    for s in(-1,1):
        for y in(-4,4): b.cyl((s*13.2,y,-.2),(s*13.2,y,4.6),.75,.75,CO,20)
        b.box(s*13.2,0,4.4,2.0,12.6,1.0,CO2,.1)
    done('over',b,ao=3)
    b=B(); b.cyl((0,0,0),(0,0,6.2),.10,.07,DK,10); b.pipe([(0,0,6.1),(-5.4,0,6.35)],.06,DK); 
    for x in(-5.2,-2.2): b.box(x,-.12,5.35,.36,.24,1.05,BK,.03); 
    b.box(-.0,-.14,3.0,.30,.22,.9,BK,.03); done('tlight',b)
    b=B()
    for x,z,c in((-5.2,5.52,(.02,.9,.35)),(-2.2,5.52,(.02,.9,.35)),(0,3.12,(.02,.9,.35))): b.cyl((x,-.25,z),(x,-.27,z),.10,.10,c,14)
    done('tlightL',b,ground=False)
    b=B(); b.box(0,0,0,.6,.6,.16,DK,.02).box(0,0,.12,.52,.52,.85,DK,.05).box(0,0,.95,.62,.62,.08,BK,.03); b.box(3,0,.42,1.8,.5,.06,lin(120,82,50),.01).box(3,.22,.62,1.8,.05,.32,lin(120,82,50),.01).box(2.25,0,0,.08,.45,.44,DK,.01).box(3.75,0,0,.08,.45,.44,DK,.01); b.cyl((-3,0,0),(-3,0,.62),.13,.12,lin(180,34,24),12).cyl((-3,0,.62),(-3,0,.76),.12,.05,lin(180,34,24),12).cyl((-3.2,0,.42),(-2.8,0,.42),.06,.06,lin(180,34,24),8); done('street',b)
    b=B(); # bus stop
    b.box(0,.9,0,4.2,.06,2.4,lin(70,84,92),.01); b.box(0,0,2.42,4.6,2.1,.12,DK,.03)
    for x in(-2.1,2.1): b.box(x,.85,0,.10,.10,2.45,DK,.01).box(x,-.7,0,.10,.10,2.45,DK,.01)
    b.box(-.6,.55,.42,2.4,.45,.06,lin(130,134,138),.01); done('stop',b)
    b=B() # things on roofs
    for x,y,w,d,h in((-3,2,2.6,1.8,1.5),(1.2,-1.5,1.8,1.8,1.2),(3.4,2.4,1.4,2.6,1.7)): b.box(x,y,0,w,d,h,lin(150,152,152),.05); b.cyl((x,y,h),(x,y,h+.12),min(w,d)*.36,min(w,d)*.36,BK,18)
    b.box(-.5,3.6,0,3.0,2.2,2.6,CO2,.05); b.pipe([(-4,-3,.3),(2,-3,.3),(2,-3,0)],.12,ST); b.cyl((4.2,-3,0),(4.2,-3,5.5),.05,.02,ST,6); 
    b.cyl((-1.8,-3.4,1.9),(-1.8,-3.4,4.5),1.25,1.25,lin(92,66,48),18).cyl((-1.8,-3.4,4.5),(-1.8,-3.4,5.3),1.3,.1,DK,18)
    for a in range(4): b.cyl((-1.8+.9*math.cos(a*1.57+.78),-3.4+.9*math.sin(a*1.57+.78),0),(-1.8+.9*math.cos(a*1.57+.78),-3.4+.9*math.sin(a*1.57+.78),1.95),.06,.06,DK,6)
    done('roof',b)
if 'track' in WH:
    b=B(); L=48.; n=13 # stand: steps, roof, columns
    for k in range(n): b.box(1.0+k*.85+.45,0,0,.9,L,.75+k*.46,CO,.02)
    b.box(-.2,0,0,.25,L,1.15,WH_,.03)
    for k in range(5):
        y=-L/2+.4+k*(L-.8)/4; b.cyl((12.6,y,0),(12.6,y,12.2),.24,.2,DK,10); b.pipe([(12.6,y,11.8),(-1.2,y,10.6)],.17,DK); b.pipe([(12.6,y,8.4),(5.4,y,11.1)],.11,DK)
    b.box(6.1,0,11.3,15.6,L+.5,.20,lin(222,224,226),.05,ry=.087); b.box(-1.65,0,10.35,.20,L+.5,.8,lin(24,58,150),.04); b.box(13.1,0,0,.2,L,7.2,lin(200,202,204),.03); done('stand',b,ao=3)
    b=B() # seats
    for k in range(n):
        for j in range(94): b.box(1.0+k*.85+.30,-L/2+.7+j*.5,.75+k*.46,.38,.40,.34,(lin(28,66,160) if (j//12+k//4)%3 else lin(222,224,226)),0)
    done('seats',b,ground=False)
    b=B() # wall of tyres, 4 m
    for k in range(6):
        for h in range(3):
            q=bmesh.new(); c=WH_ if (k//3)%2==0 and h==2 else (RD if h==2 else BK); 
            import itertools
            N=16; m_=7; g=[[q.verts.new((math.cos(a*2*math.pi/N)*(.24+.085*math.cos(t*2*math.pi/m_)),math.sin(a*2*math.pi/N)*(.24+.085*math.cos(t*2*math.pi/m_)),.10*math.sin(t*2*math.pi/m_)*1.15)) for t in range(m_)] for a in range(N)]
            for a in range(N):
                for t in range(m_): q.faces.new((g[a][t],g[(a+1)%N][t],g[(a+1)%N][(t+1)%m_],g[a][(t+1)%m_]))
            b.join(q,M.Translation((0,-1.65+k*.66,.12+h*.235)),c)
    done('tyres',b,ang=60)
    b=B() # start lights
    b.box(0,-.62,6.3,6.4,.30,1.5,BK,.06); done('slights',b,ground=False)
    b=B(); b.box(0,0,0,2.2,2.2,2.6,lin(226,228,230),.05).box(0,0,2.6,2.6,2.6,.18,lin(190,30,26),.04).box(-.9,-1.12,1.1,.9,.06,1.0,BK,.02); done('hut',b)
if 'rock' in WH:
    for k in range(5):
        r=np.random.default_rng(40+k); bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=5,radius=1); sx,sy,sz=r.uniform(.8,1.4),r.uniform(.8,1.3),r.uniform(.6,1.0); pl=[(V(r.normal(size=3)).normalized(),r.uniform(.52,.86)) for _ in range(26)]
        for v in bm.verts:
            d=v.co.normalized(); t=1.
            for n,q in pl:
                a=d.dot(n)
                if a>.05: t=min(t,q/a)
            p=d*t; p=V((p.x*sx,p.y*sy,p.z*sz)); w=p*1.0+V((k*7,0,0)); p+=d*(.10*(noise.fractal(w*1.8,1,2,5))+.035*noise.fractal(w*7,1,2,3)); v.co=p
        m=bpy.data.meshes.new('r'); bm.to_mesh(m); o=bpy.data.objects.new('r',m); sc.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True); d=o.modifiers.new('d','DECIMATE'); d.ratio=.075; bpy.ops.object.modifier_apply(modifier='d'); b=B(); q=bmesh.new(); q.from_mesh(o.data); b.join(q,M.Identity(4),(1,1,1)); bpy.data.objects.remove(o); done(f'rock{k}',b,ang=50,ao=.8,ground=False)
import gzip; n='_'.join(WH); pack(OUT+n+'.adm',PARTS); open('/root/work/ad-games/drive/models/p_'+n+'.admz','wb').write(gzip.compress(open(OUT+n+'.adm','rb').read(),9))
