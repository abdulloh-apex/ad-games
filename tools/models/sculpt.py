# AD Games model workshop: soft shapes (sdf.c) -> a fine mesh with scales -> Blender (bpy) makes the light mesh, the UVs and bakes the detail into textures.
# All models here are original, made for AD Games. Axes: x right, y up, z back (a head looks to -z), the same as in the game.
import ctypes, os, sys, math, time, numpy as np
from scipy.spatial import cKDTree
from skimage import measure
import bpy
SO=os.environ.get('SDFSO','/home/claude/work/m/sdf.so'); L=ctypes.CDLL(SO); NF=18; fp=np.ctypeslib.ndpointer(dtype=np.float32,flags='C')
L.grid.argtypes=[fp,ctypes.c_int,fp,ctypes.c_float,ctypes.c_int,ctypes.c_int,ctypes.c_int,fp]; L.points.argtypes=[fp,ctypes.c_int,fp,ctypes.c_int,fp,fp]
OUT=os.environ.get('MOUT','/home/claude/work/m/')
def quat(rx=0,ry=0,rz=0): # Euler XYZ like three.js
    c1,c2,c3=math.cos(rx/2),math.cos(ry/2),math.cos(rz/2); s1,s2,s3=math.sin(rx/2),math.sin(ry/2),math.sin(rz/2)
    return (s1*c2*c3+c1*s2*s3, c1*s2*c3-s1*c2*s3, c1*c2*s3+s1*s2*c3, c1*c2*c3-s1*s2*s3)
class S:
    def __init__(s): s.r=[]; s.p=(0.5,1.0); s.k=.15; s.m=1
    def _(s,t,a,b,ra,rb,q,k,op,p,m): p=p if p is not None else s.p; s.r.append([t,*a,*b,ra,rb,*q,s.k if k is None else k,op,p[0],p[1],s.m if m is None else m]); return s
    def cone(s,a,b,ra,rb,k=None,op=0,p=None,m=None): return s._(1,a,b,ra,rb,(0,0,0,1),k,op,p,m)
    def ell(s,c,r,rot=(0,0,0),k=None,op=0,p=None,m=None): return s._(2,c,r,0,0,quat(*rot),k,op,p,m)
    def box(s,c,r,rot=(0,0,0),rd=.05,k=None,op=0,p=None,m=None): return s._(3,c,r,rd,0,quat(*rot),k,op,p,m)
    def tor(s,c,R,r,rot=(0,0,0),k=None,op=0,p=None,m=None): return s._(4,c,(0,0,0),R,r,quat(*rot),k,op,p,m)
    def line(s,pts,k=None,op=0,p=None,m=None): # pts: (x,y,z,r)
        for a,b in zip(pts,pts[1:]): s.cone(a[:3],b[:3],a[3],b[3],k,op,p,m)
        return s
    def arr(s): return np.array(s.r,np.float32)
    def at(s,X): X=np.ascontiguousarray(X,np.float32); P=s.arr(); d=np.zeros(len(X),np.float32); c=np.zeros((len(X),3),np.float32); L.points(P,len(P),X,len(X),d,c); return d,c
    def mesh(s,lo,hi,h):
        lo=np.array(lo,np.float32); n=(np.ceil((np.array(hi)-lo)/h/8)*8).astype(int); f=np.zeros(tuple(n),np.float32); P=s.arr(); L.grid(P,len(P),lo,h,*map(int,n),f); V,F,_,_=measure.marching_cubes(f,0,spacing=(h,h,h)); V=V.astype(np.float32)+lo; F=F[:,::-1].astype(np.int32)
        lab=biggest(len(V),F); keep=lab[F[:,0]]; F=F[keep]; u,inv=np.unique(F,return_inverse=True); V=V[u]; F=inv.reshape(-1,3).astype(np.int32)
        N=normals(V,F); 
        if (N*(grad(s,V[:2000]))).sum()<0 if len(V)<2000 else (N[:2000]*grad(s,V[:2000])).sum()<0: F=F[:,::-1]; N=-N
        return V,F
def grad(s,X,e=.004): return np.stack([s.at(X+np.eye(3,dtype=np.float32)[i]*e)[0]-s.at(X-np.eye(3,dtype=np.float32)[i]*e)[0] for i in range(3)],1)
def biggest(n,F):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    a=coo_matrix((np.ones(len(F)*2),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),shape=(n,n)); _,l=connected_components(a,False); c=np.bincount(l); return c[l]>=max(400,c.max()*.02)
def normals(V,F):
    a,b,c=V[F[:,0]],V[F[:,1]],V[F[:,2]]; n=np.cross(b-a,c-a); N=np.zeros_like(V)
    for i in range(3): 
        for j in range(3): N[:,j]+=np.bincount(F[:,i],n[:,j],len(V)).astype(V.dtype)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
def seeds(V,R,seed=1): # dots all over the skin, R = how far apart at every point
    r=np.random.default_rng(seed); o=r.permutation(len(V)); cell=float(R.max()); H={}; out=[]
    if len(o)>160000: o=o[:160000]
    K=np.floor(V/cell).astype(int)
    for i in o:
        k=K[i]; p=V[i]; q=R[i]; ok=True
        for a in (-1,0,1):
            for b in (-1,0,1):
                for c in (-1,0,1):
                    for j in H.get((k[0]+a,k[1]+b,k[2]+c),()):
                        d=V[j]-p
                        if d[0]*d[0]+d[1]*d[1]+d[2]*d[2]<q*q: ok=False; break
                    if not ok: break
                if not ok: break
            if not ok: break
        if ok: H.setdefault((k[0],k[1],k[2]),[]).append(i); out.append(i)
    return np.array(out)
def scales(V,N,R,back,amt,h=.32,tilt=.55,seed=1): # overlapping scales: returns how far to push out (in units of R) and the cell tone
    s=seeds(V,R,seed); t=cKDTree(V[s]); d,i=t.query(V,k=3,workers=2); r=R[s][i[:,0]]; edge=(d[:,1]-d[:,0])/r; dome=np.clip(edge/.55,0,1); dome=1-(1-dome)**2.2; rel=((V-V[s][i[:,0]])*back).sum(1)/r; tone=np.random.default_rng(seed+5).random(len(s))[i[:,0]]
    return (dome*(.62+tilt*np.clip(rel,-.8,.8))*h*r*amt).astype(np.float32), dome, tone
def noise(X,f=1.,o=3,seed=0): # smooth noise from a few turned waves
    r=np.random.default_rng(seed); v=np.zeros(len(X)); a=1; t=0
    for _ in range(o):
        for _ in range(4): d=r.normal(size=3); d/=np.linalg.norm(d); v+=a*np.sin((X@d)*f*r.uniform(.7,1.4)*2.2+r.uniform(0,6.3)); t+=a*.7
        f*=2.1; a*=.5
    return v/t
def mix(a,b,t): t=np.clip(t,0,1)[...,None] if np.ndim(t) else t; return np.asarray(a)*(1-t)+np.asarray(b)*t
def srgb(h): c=np.array([(h>>16)&255,(h>>8)&255,h&255])/255.; return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def cavity(V,F,N,it=6): # + on edges, - in grooves
    e=np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]; n=len(V); L0=V.copy(); c=np.bincount(e[:,0],minlength=n)[:,None]+1e-9; A=V
    for _ in range(it): A=np.stack([np.bincount(e[:,0],A[e[:,1],j],n) for j in range(3)],1)/c
    return ((V-A)*N).sum(1)
def smooth(V,F,it=2):
    e=np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]; n=len(V); c=np.bincount(e[:,0],minlength=n)[:,None]+1e-9
    for _ in range(it): V=np.stack([np.bincount(e[:,0],V[e[:,1],j],n) for j in range(3)],1)/c*.6+V*.4
    return V.astype(np.float32)
# ------------------------------------------------------------ Blender
toB=lambda V: np.stack([V[:,0],-V[:,2],V[:,1]],1)
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=1; s.render.bake.margin=6; return s
def obj(name,V,F,cols=None,sm=True):
    me=bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co',toB(np.asarray(V)).astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.astype(np.int32).ravel()); k=F.shape[1]; me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,k,dtype=np.int32)); me.update(calc_edges=True)
    if sm: me.shade_smooth()
    for n,c in (cols or {}).items(): a=me.color_attributes.new(n,'FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[c,np.ones(len(c))].astype(np.float32).ravel())
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); return o
def only(*o):
    bpy.ops.object.select_all(action='DESELECT')
    for x in o: x.select_set(True)
    bpy.context.view_layer.objects.active=o[-1]
def low(name,V,F,tris): # the light mesh
    o=obj(name,V,F); m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,tris/len(F)); m.use_symmetry=False; only(o); bpy.ops.object.modifier_apply(modifier='d'); o.data.shade_smooth(); return o
def unwrap(objs,ang=62,margin=.004):
    only(*objs); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(ang),island_margin=margin,area_weight=.2); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=margin); bpy.ops.object.mode_set(mode='OBJECT')
def emit(o,attr):
    m=bpy.data.materials.new('e'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); a=t.nodes.new('ShaderNodeVertexColor'); a.layer_name=attr; e=t.nodes.new('ShaderNodeEmission'); u=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(a.outputs[0],e.inputs[0]); t.links.new(e.outputs[0],u.inputs[0]); o.data.materials.clear(); o.data.materials.append(m)
def bake(pairs,size,name,maps=('n','c','o'),dist=.06,ao=24): # pairs: (high, low). n normal, c colour (attribute c), o = occlusion/rough/metal (attribute o)
    sc=bpy.context.scene; im={}
    for k in maps: im[k]=bpy.data.images.new(name+'_'+k,size,size,float_buffer=False); im[k].colorspace_settings.name='sRGB' if k=='c' else 'Non-Color'
    if 'n' in maps: im['n'].generated_color=(.5,.5,1,1)
    M=bpy.data.materials.new('b'); M.use_nodes=True; T=M.node_tree.nodes.new('ShaderNodeTexImage'); M.node_tree.nodes.active=T
    for h,l in pairs: l.data.materials.clear(); l.data.materials.append(M)
    B=sc.render.bake; B.use_selected_to_active=True; B.cage_extrusion=dist; B.max_ray_distance=dist*2.2; first={}
    for k in maps:
        T.image=im[k]
        for h,l in pairs:
            if k!='n': emit(h,k)
            for q,w in pairs: q.hide_render=q is not h; w.hide_render=w is not l
            only(h,l); B.use_clear=k not in first and k!='n'; first[k]=1; bpy.ops.object.bake(type='NORMAL' if k=='n' else 'EMIT')
    for k in maps: im[k].filepath_raw=OUT+f'{name}_{k}.png'; im[k].file_format='PNG'; im[k].save()
    return im
def data(o): # the light mesh back as arrays: split where the UVs split
    me=o.data; me.calc_loop_triangles(); n=len(me.loops); vi=np.zeros(n,np.int32); me.loops.foreach_get('vertex_index',vi); co=np.zeros(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); nn=np.zeros(n*3,np.float32); me.corner_normals.foreach_get('vector',nn); nn=nn.reshape(-1,3); uv=np.zeros(n*2,np.float32)
    if me.uv_layers: me.uv_layers.active.data.foreach_get('uv',uv)
    uv=uv.reshape(-1,2); t=np.zeros(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('loops',t); fr=lambda a: np.stack([a[:,0],a[:,2],-a[:,1]],1); A=np.c_[fr(co[vi]),fr(nn),uv[:,0],1-uv[:,1]]; u,ix,inv=np.unique(np.round(A,5),axis=0,return_index=True,return_inverse=True); A=A[ix]; return dict(p=A[:,:3],n=A[:,3:6],uv=A[:,6:8],i=inv.ravel()[t].reshape(-1,3))
