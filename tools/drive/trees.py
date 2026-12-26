# our own trees: grown branch by branch, every leaf is real geometry; pictures for far away, light models for close by
import sys; sys.path.insert(0,'/root/bl'); import bpy,math,numpy as np,json
from PIL import Image
np.seterr(all='ignore')
OUT='/root/tree/'; import os; os.makedirs(OUT,exist_ok=True)
def nz(v): return v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-9)
UP=np.array([0,0,1.])
class Br: pass
def curve(rng,p,d,L,n,wob,grav,r0,r1):
    P=[p]; d=nz(d); s=L/n
    for i in range(n): d=nz(d+rng.normal(size=3)*wob+UP*grav/n); p=p+d*s; P.append(p)
    b=Br(); b.P=np.array(P); b.R=np.linspace(r0,r1,n+1); b.L=L; return b
def at(b,t):
    f=t*(len(b.P)-1); i=min(int(f),len(b.P)-2); k=f-i; return b.P[i]*(1-k)+b.P[i+1]*k, nz(b.P[i+1]-b.P[i]), b.R[i]*(1-k)+b.R[i+1]*k
def side(d,a): # a direction across d, turned by a
    x=nz(np.cross(d,UP if abs(d[2])<.95 else np.array([1.,0,0]))); y=np.cross(d,x); return x*math.cos(a)+y*math.sin(a)
def spruce(rng,H,W,t0=.06,droop=-.35,dens=1.):
    T=curve(rng,np.zeros(3),UP,H,14,.012,.1,H*.0125,.012); L1=[]; L2=[]; ph=0; t=t0
    while t<.985:
        n=7 if t<.75 else 5
        for k in range(n):
            ph+=2*math.pi/n+rng.normal()*.22; tt=min(t+rng.random()*.012,.99); p,d,r=at(T,tt); l=W*.5*(1-tt)**.82*(1-.35*max(0,(.16-tt)/.16))*rng.uniform(.72,1.12)+.18; el=.12+.75*tt**2; q=np.array([math.cos(ph)*math.cos(el),math.sin(ph)*math.cos(el),math.sin(el)]); b=curve(rng,p,q,l,7,.035,droop*(1-tt*.7),r*.32*(1-.4*tt)+.006,.004); b.t=tt; b.sag=1; L1.append(b)
            m=int(l*10*dens)+4
            for j in range(m):
                u=.12+.88*(j+rng.random())/m; pp,dd,rr=at(b,u); s=1 if j%2 else -1; sd=nz(np.cross(dd,UP)); q=nz(dd*.75+sd*s*.8+UP*rng.normal()*.08-UP*.12); c=curve(rng,pp,q,min(.95,l*.50*(1-u*.62)+.14)*rng.uniform(.7,1.25),3,.06,-.55,.006,.002); c.u=u; c.pa=len(L1)-1; L2.append(c)
        t+=(.017+.012*(1-t))*rng.uniform(.8,1.2)*14/H
    return T,L1,L2
def fit(T,Ls,H,W):
    A=np.concatenate([b.P for L in Ls for b in L]); k=H/A[:,2].max(); kx=W/2/np.percentile(np.hypot(A[:,0],A[:,1]),98); kx=min(kx,k*1.5)
    for b in [T]+[b for L in Ls for b in L]: b.P=b.P*np.array([kx,kx,k])
    for L in Ls:
        for b in L: b.L=float(np.linalg.norm(np.diff(b.P,axis=0),axis=1).sum())
def broad(rng,H,W,t0=.22,n1=13,round_=.62,lev=3,low=1.):
    T=curve(rng,np.zeros(3),UP,H*.80,12,.045,.25,H*.0165,.04); L1=[]; L2=[]; ph=rng.random()*6
    for k in range(n1):
        t=t0+(1-t0)*((k+rng.random()*.7)/n1)**.85; ph+=2.4+rng.normal()*.3; p,d,r=at(T,min(t,.99)); h=p[2]/H; prof=max(.25,math.sin(math.pi*min(1,max(.12,(h-.08)/.95)))**.6); l=W*.55*prof*rng.uniform(.75,1.15); el=.12+1.05*t**1.5; q=np.array([math.cos(ph)*math.cos(el),math.sin(ph)*math.cos(el),math.sin(el)]); b=curve(rng,p,q,l,8,.10,.42*low,r*.5+.012,.012); L1.append(b)
        m=int(l*2.6)+5
        for j in range(m):
            u=.22+.78*(j+rng.random())/m; pp,dd,rr=at(b,u); a=j*2.4+rng.normal()*.5; q=nz(dd*.65+side(dd,a)*.8+UP*.18); c=curve(rng,pp,q,l*.40*(1-u*.5)*rng.uniform(.6,1.2)+.25,5,.12,.15*low,rr*.5+.004,.004); L2.append(c)
    L3=[]
    for c in L2:
        m=int(c.L*6.5)+4
        for j in range(m):
            u=.2+.8*(j+rng.random())/m; pp,dd,rr=at(c,u); q=nz(dd*.6+side(dd,j*2.4+rng.random())*.8+UP*.1); L3.append(curve(rng,pp,q,rng.uniform(.18,.5)*min(1.3,.5+c.L*.6),2,.15,0.,.004,.0015))
    fit(T,[L1,L2,L3],H,W); return T,L1,L2,L3
def tubes(L,seg,step=1):
    V=[];F=[];U=[];N=[];o=0
    for b in L:
        P=b.P[::step] if step>1 and len(b.P)>step+1 else b.P; R=b.R[::step] if P is not b.P else b.R
        if step>1 and P is not b.P and not np.allclose(P[-1],b.P[-1]): P=np.concatenate([P,b.P[-1:]]); R=np.append(R,b.R[-1])
        n=len(P); T=nz(np.gradient(P,axis=0)); x=nz(np.cross(T,np.array([.31,.73,.17]))); y=np.cross(T,x); a=np.linspace(0,2*np.pi,seg+1); ca,sa=np.cos(a)[None,:,None],np.sin(a)[None,:,None]; nn=x[:,None]*ca+y[:,None]*sa; vv=P[:,None]+nn*R[:,None,None]
        if hasattr(b,'root'): vv[0]=P[0]+nn[0]*R[0]*1.45
        l=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]); V.append(vv.reshape(-1,3)); N.append(nn.reshape(-1,3)); U.append(np.stack([np.broadcast_to(np.linspace(0,max(1,round(R[0]*6)),seg+1),(n,seg+1)),np.broadcast_to(l[:,None]*.5,(n,seg+1))],2).reshape(-1,2))
        i=np.arange(n-1)[:,None]*(seg+1)+np.arange(seg)[None]; i=i.ravel()+o; F.append(np.concatenate([np.stack([i,i+1,i+seg+2],1),np.stack([i,i+seg+2,i+seg+1],1)])); o+=n*(seg+1)
    return np.concatenate(V),np.concatenate(F),np.concatenate(N),np.concatenate(U)
def place(sv,sf,P,X,Y,Z,S): # copy a small shape to many places
    n=len(P); v=(sv[None,:,0,None]*X[:,None]+sv[None,:,1,None]*Y[:,None]+sv[None,:,2,None]*Z[:,None])*S[:,None,None]+P[:,None]; return v.reshape(-1,3),(sf[None]+np.arange(n)[:,None,None]*len(sv)).reshape(-1,3)
LEAF=(np.array([[0,0,0],[-.30,.38,.07],[.30,.38,.07],[0,.45,0],[-.20,.75,.05],[.20,.75,.05],[0,1,-.03]]),np.array([[0,3,1],[0,2,3],[1,3,4],[3,2,5],[4,3,6],[3,5,6]]))
def needles(rng,n=46): # one twig of a spruce, 1 long along y
    v=[];f=[]
    for i in range(n):
        u=(i+.5)/n; a=rng.uniform(-1.1,1.1) if i%4 else 0; s=1 if i%2 else -1; l=.17*(1-.45*u); w=.020; b=np.array([0,u*.93,0]); d=nz(np.array([s*math.cos(a)*.85,.62,math.sin(a)*.5+.12])); e=nz(np.cross(d,UP))*w; k=len(v); v+=[b-e,b+e,b+d*l]; f.append([k,k+1,k+2])
    k=len(v); v+=[np.array([-.012,0,0]),np.array([.012,0,0]),np.array([0,1.06,0])]; f.append([k,k+1,k+2]); return np.array(v),np.array(f)
def frame(D,rng,tw=.0,up=None):
    Y=nz(D); u=np.broadcast_to(UP,Y.shape) if up is None else up; X=nz(np.cross(Y,u+rng.normal(size=Y.shape)*tw)); Z=np.cross(X,Y); return X,Y,Z
def mesh(name,v,f,mat,uv=None,smooth=False,col=None):
    m=bpy.data.meshes.new(name); m.from_pydata(v.tolist() if len(v)<2000 else [],[],f.tolist() if len(v)<2000 else [])
    if len(v)>=2000:
        m.vertices.add(len(v)); m.vertices.foreach_set('co',v.astype('f').ravel()); m.loops.add(len(f)*3); m.loops.foreach_set('vertex_index',f.astype('i').ravel()); m.polygons.add(len(f)); m.polygons.foreach_set('loop_start',np.arange(0,len(f)*3,3,'i')); m.update(calc_edges=True); m.validate()
    if uv is not None: l=m.uv_layers.new(name='u'); l.data.foreach_set('uv',uv[f.ravel()].astype('f').ravel())
    if col is not None: a=m.attributes.new('tone','FLOAT','POINT'); a.data.foreach_set('value',col.astype('f'))
    if smooth: m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    o=bpy.data.objects.new(name,m); o.data.materials.append(mat); bpy.context.scene.collection.objects.link(o); return o
def ramp(nt,cols):
    r=nt.nodes.new('ShaderNodeValToRGB'); e=r.color_ramp.elements
    for i,(p,c) in enumerate(cols): x=e[i] if i<2 else e.new(p); x.position=p; x.color=(*c,1)
    return r
def leafmat(name,cols,trans=.45,snow=0,rough=.5):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); L=nt.links.new; a=nt.nodes.new('ShaderNodeAttribute'); a.attribute_name='tone'; r=ramp(nt,cols); L(a.outputs['Fac'],r.inputs[0]); c=r.outputs[0]
    if snow: g=nt.nodes.new('ShaderNodeNewGeometry'); s=nt.nodes.new('ShaderNodeSeparateXYZ'); L(g.outputs['True Normal'],s.inputs[0]); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.7; ab=nt.nodes.new('ShaderNodeMath'); ab.operation='ABSOLUTE'; L(s.outputs[2],ab.inputs[0]); ad=nt.nodes.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; L(n.outputs[0],ad.inputs[0]); ad.inputs[1].default_value=.9; L(ab.outputs[0],ad.inputs[2]); mr=nt.nodes.new('ShaderNodeMapRange'); L(ad.outputs[0],mr.inputs[0]); mr.inputs[1].default_value=1.32-snow*.62; mr.inputs[2].default_value=1.45-snow*.55; mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; L(mr.outputs[0],mx.inputs[0]); L(c,mx.inputs[6]); mx.inputs[7].default_value=(.82,.86,.92,1); c=mx.outputs[2]
    d=nt.nodes.new('ShaderNodeBsdfDiffuse'); t=nt.nodes.new('ShaderNodeBsdfTranslucent'); x=nt.nodes.new('ShaderNodeMixShader'); x.inputs[0].default_value=trans; o=nt.nodes.new('ShaderNodeOutputMaterial'); L(c,d.inputs[0]); L(c,t.inputs[0]); L(d.outputs[0],x.inputs[1]); L(t.outputs[0],x.inputs[2]); L(x.outputs[0],o.inputs[0]); return m
def barkmat(a,b,snow=0):
    m=bpy.data.materials.new('bark'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); L=nt.links.new; g=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(9,9,1.6); L(g.outputs['Object'],mp.inputs[0]); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.2; n.inputs['Detail'].default_value=6; L(mp.outputs[0],n.inputs[0]); r=ramp(nt,[(.3,a),(.7,b)]); L(n.outputs[0],r.inputs[0]); d=nt.nodes.new('ShaderNodeBsdfDiffuse'); L(r.outputs[0],d.inputs[0]); o=nt.nodes.new('ShaderNodeOutputMaterial'); L(d.outputs[0],o.inputs[0]); return m
def emit(expr): # shows a direction as a colour
    m=bpy.data.materials.new('e'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); L=nt.links.new; g=nt.nodes.new('ShaderNodeNewGeometry'); v=nt.nodes.new('ShaderNodeVectorMath'); v.operation='MULTIPLY_ADD'; L(g.outputs['Normal'],v.inputs[0]); v.inputs[1].default_value=(.5,.5,.5); v.inputs[2].default_value=(.5,.5,.5); e=nt.nodes.new('ShaderNodeEmission'); L(v.outputs[0],e.inputs[0]); o=nt.nodes.new('ShaderNodeOutputMaterial'); L(e.outputs[0],o.inputs[0]); return m
def setup(s):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=s; sc.cycles.use_denoising=False; sc.cycles.pixel_filter_type='BLACKMAN_HARRIS'; sc.render.film_transparent=True; sc.view_settings.view_transform='Raw'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.image_settings.color_depth='16'; sc.cycles.max_bounces=6; sc.cycles.transparent_max_bounces=8
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=1.; return sc
def pic(path,w,h,W,H,loc,rot,s=None,over=None):
    sc=bpy.context.scene; sc.render.resolution_x=W; sc.render.resolution_y=H; c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=max(w,h); o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; c.clip_end=500; sc.camera=o; bpy.context.view_layer.material_override=over
    if s: sc.cycles.samples=s
    sc.render.filepath=path; bpy.ops.render.render(write_still=True); bpy.context.view_layer.material_override=None
    im=bpy.data.images.load(path+('' if path.endswith('.png') else '.png')); im.colorspace_settings.name='Non-Color'; a=np.empty(W*H*4,'f'); im.pixels.foreach_get(a); return a.reshape(H,W,4)[::-1]
def bleed(c,a,n=24): # colour runs out under the see-through edge, so no dark rims
    from scipy.ndimage import gaussian_filter as G
    o=c*a[...,None]; w=a.copy(); R=c.copy(); done=a>.5; acc=o.copy(); aw=a.copy()
    for s in (1.5,4,10,30): k=np.stack([G(o[...,i],s) for i in range(3)],2); q=G(w,s)[...,None]; k=k/np.maximum(q,1e-5); m=(~done)&(q[...,0]>.004); R[m]=k[m]; done|=m
    if (~done).any(): R[~done]=(o.sum((0,1))/w.sum())
    return R
def save(n,c,a,nm,gain=1.):
    c=bleed(c,a); nm=bleed(nm,a); s=np.clip(c*gain,0,1)**(1/2.2); Image.fromarray((np.dstack([s,a])*255+.5).astype('u1')).save(OUT+n+'_c.webp',quality=90,method=6,exact=True); Image.fromarray((np.clip(nm,0,1)*255+.5).astype('u1')).save(OUT+n+'_n.webp',quality=88,method=6)
