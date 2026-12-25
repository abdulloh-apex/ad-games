# hard things: weapons, armour, machines. Clean shapes with real bevels (Blender), light in the corners is baked into the points
from dragon_parts import *; import mathutils
def eul(rx=0,ry=0,rz=0): return np.array(mathutils.Euler((rx,ry,rz),'XYZ').to_matrix())
class H:
    def __init__(s): s.o=[]; s.tone=1.; s.bev=.02; s.sm=40; s.seg=2
    def add(s,V,F,c=(0,0,0),r=(0,0,0),k=1,tone=None,bev=None,sm=None,mir=0,seg=None):
        V=np.asarray(V,float)*k; V=V@eul(*r).T+np.array(c,float); tone=s.tone if tone is None else tone; tone=np.broadcast_to(np.atleast_1d(tone),(3,)) if np.ndim(tone)<2 else tone
        for q in ((1,-1) if mir else (1,)): me=bpy.data.meshes.new('h'); me.from_pydata([tuple(p) for p in toB(V*[q,1,1])],[],[tuple(f) for f in F]); o=bpy.data.objects.new('h',me); bpy.context.collection.objects.link(o); s.o.append((o,tone,s.bev if bev is None else bev,s.sm if sm is None else sm,s.seg if seg is None else seg))
        return s
    def box(s,w,h,d,c=(0,0,0),r=(0,0,0),tp=1.,**k): # tp: the top is smaller
        x,y,z=w/2,h/2,d/2; V=[(a*x*(tp if b>0 else 1),b*y,e*z*(tp if b>0 else 1)) for a in (-1,1) for b in (-1,1) for e in (-1,1)]; return s.add(V,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],c,r,**k)
    def lathe(s,P,n=16,c=(0,0,0),r=(0,0,0),**k): # P: (radius, y) from the bottom to the top
        V=[];F=[]
        for q,y in P: V+=[(math.cos(j/n*2*math.pi)*max(q,1e-4),y,math.sin(j/n*2*math.pi)*max(q,1e-4)) for j in range(n)]
        for i in range(len(P)-1): F+=[(i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n) for j in range(n)]
        F+=[tuple(range(n)),tuple(range((len(P)-1)*n,len(P)*n))[::-1]]; return s.add(V,F,c,r,**k)
    def cyl(s,a,b,h,c=(0,0,0),r=(0,0,0),n=16,**k): return s.lathe([(a,-h/2),(b,h/2)],n,c,r,**k)
    def poly(s,P,d,c=(0,0,0),r=(0,0,0),**k): # a flat shape with thickness d
        n=len(P); V=[(x,y,-d/2) for x,y in P]+[(x,y,d/2) for x,y in P]; F=[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]; return s.add(V,F,c,r,**k)
    def tor(s,R,q,c=(0,0,0),r=(0,0,0),n=28,m=8,arc=2*math.pi,**k):
        V=[((R+q*math.cos(b))*math.cos(a),(R+q*math.cos(b))*math.sin(a),q*math.sin(b)) for a in (np.arange(n)/n*arc) for b in (np.arange(m)/m*2*math.pi)]; F=[(i*m+j,((i+1)%n)*m+j,((i+1)%n)*m+(j+1)%m,i*m+(j+1)%m) for i in range(n) for j in range(m)]; return s.add(V,F,c,r,bev=0,sm=80,**k)
    def ball(s,q,c=(0,0,0),k3=(1,1,1),n=14,**k): P=[(math.sin(i/n*math.pi)*q,-math.cos(i/n*math.pi)*q) for i in range(n+1)]; V0=len(s.o); s.lathe(P,n+4,(0,0,0),bev=0,sm=90,**k); [setattr(o[0],'scale',(k3[0],k3[2],k3[1])) or setattr(o[0],'location',(c[0],-c[2],c[1])) for o in s.o[V0:]]; return s
    def gemst(s,q,h,c=(0,0,0),r=(0,0,0),n=6,**k): return s.lathe([(0,-h*.5),(q,-h*.08),(q*.82,h*.18),(q*.4,h*.26)],n,c,r,bev=0,sm=5,**k)
    def mesh(s,V,F,tone=None,sm=60,**k): return s.add(V,[tuple(f) for f in F],tone=tone,bev=0,sm=sm,**k)
    def blade(s,l,w,t,y0=0,curve=0,tip=.22,ful=.28,c=(0,0,0),r=(0,0,0),n=16,wide=lambda u:1,**k): # a real blade: sharp edges, ridge, a groove in the middle
        V=[];F=[]; m=8
        for i in range(n):
            u=i/(n-1); y=y0+l*u; q=w*wide(u)*(1 if u<1-tip else math.sqrt(max(0,1-((u-(1-tip))/tip)**1.9)))+.0015; x=curve*u*u; g=ful*(1 if u<.62 else max(0,1-(u-.62)/.16)); th=t*(1-.45*u)*(q/(w*wide(u)))**.6
            V+=[(x-q,y,0),(x-q*.52,y,th*.8),(x-q*.16*(1+g),y,th),(x,y,th*(1-g*1.6)),(x+q*.16*(1+g),y,th),(x+q*.52,y,th*.8),(x+q,y,0)]+[(x+q*.52,y,-th*.8),(x+q*.16*(1+g),y,-th),(x,y,-th*(1-g*1.6)),(x-q*.16*(1+g),y,-th),(x-q*.52,y,-th*.8)]
        m=12
        for i in range(n-1): F+=[(i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j) for j in range(m)]
        F+=[tuple(range(m))[::-1],tuple(range((n-1)*m,n*m))]; return s.add(V,F,c,r,bev=0,sm=16,**k)
    def grip(s,q,l,y=0,n=10,turns=7,**k): # leather wound around a handle
        P=[]
        for i in range(turns*4+1): u=i/(turns*4); P.append((q*(1+.13*abs(math.sin(u*turns*math.pi))),y-l/2+l*u))
        return s.lathe(P,n,bev=0,sm=70,**k)
    def done(s,name,ao=40,dist=.0,soft=True):
        obs=[]
        for o,tone,b,sm,seg in s.o:
            only(o); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-4); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
            if b>0: m=o.modifiers.new('b','BEVEL'); m.width=b; m.segments=seg; m.limit_method='ANGLE'; m.angle_limit=math.radians(32); m.harden_normals=False; bpy.ops.object.modifier_apply(modifier='b')
            o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=math.radians(sm)); a=o.data.color_attributes.new('t','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.tile(np.r_[np.asarray(tone,float),1.],(len(o.data.vertices),1)).astype(np.float32).ravel()); obs.append(o)
        only(*obs); bpy.ops.object.join(); o=bpy.context.object; o.name=name; return finish(o,ao)
def finish(o,ao=40,k=1.): # corner light -> point colours, then arrays
    sc=bpy.context.scene; me=o.data; a=me.color_attributes.new('ao','FLOAT_COLOR','POINT'); me.color_attributes.active_color=a
    if not me.materials: me.materials.append(bpy.data.materials.new('m'))
    for q in bpy.data.objects: q.hide_render=q is not o
    sc.cycles.samples=ao; sc.render.bake.use_selected_to_active=False; w=sc.world or bpy.data.worlds.new('w'); sc.world=w; w.light_settings.distance=max(o.dimensions)*.35; only(o); bpy.ops.object.bake(type='AO',target='VERTEX_COLORS'); sc.cycles.samples=1
    n=len(me.vertices); get=lambda nm: (lambda z: (me.color_attributes[nm].data.foreach_get('color',z),z.reshape(-1,4)[:,:3])[1])(np.zeros(n*4,np.float32)); A=np.clip(get('ao')[:,:1],0,1)**(.8*k); C=(get('t') if me.color_attributes.get('t') else np.ones((n,3)))*(.22+.78*A)
    me.calc_loop_triangles(); L=len(me.loops); vi=np.zeros(L,np.int32); me.loops.foreach_get('vertex_index',vi); co=np.zeros(n*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); nn=np.zeros(L*3,np.float32); me.corner_normals.foreach_get('vector',nn); nn=nn.reshape(-1,3); t=np.zeros(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('loops',t); fr=lambda a: np.stack([a[:,0],a[:,2],-a[:,1]],1); X=np.c_[fr(co[vi]),fr(nn),C[vi]]; _,ix,inv=np.unique(np.round(X,4),axis=0,return_index=True,return_inverse=True); X=X[ix]; r=dict(p=X[:,:3],n=X[:,3:6],c=X[:,6:9],i=inv.ravel()[t].reshape(-1,3)); bpy.data.objects.remove(o); return r
def flesh(s,lo,hi,h,tris,size=None,amp=0,back=(0,0,1),wr=.6,tone=None,extra=(),ao=40,seed=1): # a sculpted body as a light mesh; the fine skin goes into its normals and tones
    V,F=s.mesh(lo,hi,h); V=smooth(V,F,2); N=normals(V,F); _,P=s.at(V); u=np.zeros(len(V))
    if size is not None: R=size(V).astype(np.float32); b=np.array(back,float); b/=np.linalg.norm(b); u,dome,_=scales(V,N,R,b,np.clip(P[:,1],0,1)*amp,seed=seed)
    W=V+N*(u-np.abs(noise(V*[1,1.5,1],3.,2,seed))*.03*wr*(max(hi)-min(lo))/6)[:,None].astype(np.float32); NW=normals(W,F); cav=cavity(W,F,NW,5); tn=np.clip(.78+P[:,0]*.44-.22+np.clip(cav/.012,-1,1)*.22,.15,1.2); o=low('f',W,F,tris); n=len(o.data.vertices); co=np.zeros(n*3,np.float32); o.data.vertices.foreach_get('co',co); co=co.reshape(-1,3); q=np.stack([co[:,0],co[:,2],-co[:,1]],1); d,i=cKDTree(W).query(q,k=4,workers=2); t=tn[i].mean(1); a=o.data.color_attributes.new('t','FLOAT_COLOR','POINT'); c=np.c_[t,t,t] if tone is None else tone(q,t,P[i[:,0]]); a.data.foreach_set('color',np.c_[c,np.ones(n)].astype(np.float32).ravel()); obs=[o]
    for v,f,c in extra: e=obj('x',v,f); c=np.asarray(c); c=c if c.ndim==2 else np.tile(c,(len(v),1)); a=e.data.color_attributes.new('t','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[c,np.ones(len(v))].astype(np.float32).ravel()); obs.append(e)
    only(*obs[::-1]); bpy.ops.object.join() if len(obs)>1 else None; o=bpy.context.object; r=finish(o,ao); return r
def grey(m,a=.5,b=1.): v,f,c=m; l=np.asarray(c).mean(1); l=(l-l.min())/(np.ptp(l)+1e-6); return v,f,np.repeat((a+(b-a)*l)[:,None],3,1)
