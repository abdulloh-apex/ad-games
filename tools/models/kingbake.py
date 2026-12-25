# puts the king together: pictures, shadows (Cycles), fur, cape (cloth), files. Used by king.py
from plates import *
from sculpt import reset,obj,only
import bpy, time
from PIL import Image
from pack import pack
T0=time.time(); say=lambda *a: print('%4ds'%(time.time()-T0),*a,flush=True)
WHERE={'body':[((0,0,0),1,1)],'pauldron':[((5.3,8.0,.2),1,1),((-5.3,8.0,.2),-1,1)],'uarm':[((5.9,7.3,.2),1,1),((-5.9,7.3,.2),-1,1)],'farm':[((6.6,1.25,-.1),1,1),((-6.6,1.25,-.1),-1,1)],'crown':[((0,14.0,.4),1,1)],'sword':[((13.5,-3,0),1,1)],'fist':[((-7.0,-5.6,-1.2),1,1.95)],'hand':[((7.0,-5.6,-1.2),1,1.95)],'fur':[((0,0,0),1,1)],'cape':[((0,0,0),1,1)],'tab':[((0,0,0),1,1)]}
def lock(p,d,up,l,w,curl,seg=4): # one tuft of fur
    p,d,up=[np.array(q,float) for q in (p,d,up)]; d=norm(d); s=norm(np.cross(d,up)); up=np.cross(s,d); V=[];N=[];F=[];K=[]
    for i in range(seg+1):
        t=i/seg; c=p+d*l*t+up*l*(math.sin(t*2.6)*curl*.5-t*t*curl*.55)+s*math.sin(t*3.5+l*9)*l*.07; q=w*math.sin(min(1,t*1.4+.3)*math.pi/2)*(1-t**1.8)**.9+.002
        for e,g in ((-1,0),(0,.5),(1,0),(0,-.35)): V.append(c+s*e*q+up*g*q); N.append(norm(s*e*.8+up*(g*1.6+.35))); K.append(clip(t*.8+(.12 if g>0 else 0)))
        if i:
            for e in range(4): a=(i-1)*4+e; b=(i-1)*4+(e+1)%4; F+=[[a,b,a+4],[b,b+4,a+4]]
    return np.array(V),np.array(N),np.array(F),np.array(K)
def fur():
    from __main__ import torso
    r=np.random.default_rng(5); V=[];N=[];F=[];C=[];k=0
    def put(p,d,u,l,w,c):
        nonlocal k
        v,n,f,t=lock(p,d,u,l,w,c); g=r.uniform(.75,1.2); q=mix(mix(np.broadcast_to(srgb(0x06070b),v.shape),np.broadcast_to(srgb(0x1b2136),v.shape),smooth(.15,.75,t)),np.broadcast_to(srgb(0x5f7fd0),v.shape),smooth(.72,1.,t)*.8)*g; V.append(v);N.append(n);F.append(f+k);C.append(q);k+=len(v)
    for ring,(off,y0,l,w,n) in enumerate(((.62,8.0,1.9,.30,52),(.62,8.45,2.1,.30,54),(.58,8.9,2.2,.30,54),(.42,9.3,2.1,.28,50),(.30,9.6,1.6,.25,42))):
        for i in range(n):
            a=(i+.5*(ring%2))/(n-1)*2-1; th=math.pi+a*2.52; ab=abs(a); y=y0+.25*(1-ab)-(.3*max(0,ab-.72)/.28); p=torso(np.array(th),np.array(y),off); o=norm(p*np.array([1,0,1])); d=o*(.95+.1*ring)+np.array([0,-.62+.26*ring,0])+r.normal(size=3)*.15; put(p-o*.1,d,np.array([0,1.,0])+o*.35,l*r.uniform(.8,1.25)*(1-.3*ab),w*r.uniform(.85,1.2),.42)
    return dict(p=np.concatenate(V).astype(np.float32),n=norm(np.concatenate(N)).astype(np.float32),i=np.concatenate(F).astype(np.int32),c=np.concatenate(C).astype(np.float32))
WIND=(210,150,30)
def cape(nu=44,nv=56): # a sheet pinned to the shoulders falls down with wind behind it
    from __main__ import torso
    U,Vv=np.meshgrid(np.linspace(-1,1,nu*2+1),np.linspace(0,1,nv*2+1)); a=np.abs(U); top=9.0-.9*a**2.2; w=4.9+8.5*Vv**.9; x=U*w; z=2.9+.30*np.cos(U*25)*(1-Vv*.4)*(1-a**6)-(a**2.6)*2.7*(1-Vv*.55)+Vv*3.0; y=top-Vv*15.5; X=np.stack([x,y,z],-1).reshape(-1,3); I=np.arange(X.shape[0]).reshape(U.shape); F=np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4)
    o=obj('cape',X,F); g=o.vertex_groups.new(name='pin'); 
    for i in I[0]: g.add([int(i)],1.,'ADD')
    for i in I[1]: g.add([int(i)],.6,'ADD')
    # what it falls on
    u,v=np.meshgrid(np.linspace(-1,1,25),np.linspace(-1.5,9.6,18)); b=torso(u*math.pi,v,.55).reshape(-1,3); J=np.arange(b.shape[0]).reshape(u.shape); bo=obj('bod',b,np.stack([J[:-1,:-1],J[:-1,1:],J[1:,1:],J[1:,:-1]],-1).reshape(-1,4)); bo.hide_render=True
    m=o.modifiers.new('cl','CLOTH'); s=m.settings; s.quality=6; s.mass=.45; s.tension_stiffness=18; s.compression_stiffness=18; s.shear_stiffness=8; s.bending_stiffness=1.6; s.vertex_group_mass='pin'; s.air_damping=1.4; m.collision_settings.use_self_collision=False; m.collision_settings.distance_min=.08
    bpy.ops.object.effector_add(type='WIND',location=(0,16,2)); w_=bpy.context.object; w_.rotation_euler=(math.radians(82),0,0); w_.field.strength=WIND[0]; w_.field.noise=1; w_.field.flow=.3
    bpy.ops.object.effector_add(type='TURBULENCE',location=(0,-4,2)); t_=bpy.context.object; t_.field.strength=WIND[1]; t_.field.size=2.4; t_.field.noise=2
    sc=bpy.context.scene; sc.gravity=(0,0,-WIND[2]); m.point_cache.frame_end=70
    for f in range(1,56): sc.frame_set(f)
    dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg).to_mesh(); co=np.zeros(len(e.vertices)*3,np.float32); e.vertices.foreach_get('co',co); co=co.reshape(-1,3); X=np.stack([co[:,0],co[:,2],-co[:,1]],1).reshape(*U.shape,3)
    for q in (o,bo,w_,t_): bpy.data.objects.remove(q)
    X=np.stack([gaussian_filter(X[...,i],.7,mode='nearest') for i in range(3)],-1); du=np.gradient(X,axis=1); dv=np.gradient(X,axis=0); n=norm(np.cross(dv,du)); n=n if n[...,2].mean()>0 else -n
    p,n=X[::2,::2],n[::2,::2]; h,w=p.shape[:2]; I=np.arange(h*w).reshape(h,w); A_,B_,C_,D_=I[:-1,:-1].ravel(),I[:-1,1:].ravel(),I[1:,1:].ravel(),I[1:,:-1].ravel(); f=np.r_[np.c_[A_,B_,C_],np.c_[A_,C_,D_]]; q=p.reshape(-1,3); 
    if (np.cross(q[f[:,1]]-q[f[:,0]],q[f[:,2]]-q[f[:,0]])*n.reshape(-1,3)[f[:,0]]).sum()<0: f=f[:,::-1]
    return dict(p=q.astype(np.float32),n=n.reshape(-1,3).astype(np.float32),uv=np.stack([U[::2,::2]*.5+.5,Vv[::2,::2]],-1).reshape(-1,2).astype(np.float32),i=f.astype(np.int32))
def tabard(nu=12,nv=22): # the cloth in front uses the middle of the cape picture
    from __main__ import tab
    U,V=np.meshgrid(np.linspace(0,1,nu+1),np.linspace(0,1,nv+1)); p=tab(U,V); e=1e-3; n=norm(np.cross(tab(U+e,V)-tab(U-e,V),tab(U,V+e)-tab(U,V-e))); n=n if n[...,2].mean()<0 else -n; I=np.arange(U.size).reshape(U.shape); a,b,c,d=I[:-1,:-1].ravel(),I[:-1,1:].ravel(),I[1:,1:].ravel(),I[1:,:-1].ravel(); f=np.r_[np.c_[a,b,c],np.c_[a,c,d]]; q=p.reshape(-1,3); f=f if (np.cross(q[f[:,1]]-q[f[:,0]],q[f[:,2]]-q[f[:,0]])*n.reshape(-1,3)[f[:,0]]).sum()>0 else f[:,::-1]; return dict(p=q.astype(np.float32),n=n.reshape(-1,3).astype(np.float32),uv=np.stack([.36+U*.28,.28+V*.72],-1).reshape(-1,2).astype(np.float32),i=f.astype(np.int32))
def capetex(N=1024): # cloth with a woven border, torn at the bottom. The hole mask is in the alpha
    u,v=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N); X=np.stack([u*12,v*13,0*u],-1); big=noise(X,.5,4,31); w=(np.sin(u*N*1.05)*np.sin(v*N*1.05))*.5+.5; c=mix(np.broadcast_to(srgb(0x07080d),(N,N,3)),np.broadcast_to(srgb(0x161a28),(N,N,3)),clip(.4+big*.5+w*.12)); c=mix(c,np.broadcast_to(srgb(0x0d1e5e),(N,N,3)),smooth(.55,1.,v)*.55)
    d=np.minimum(np.minimum(u,1-u)*14,(1-v)*13); s=np.where(np.minimum(u,1-u)*14<(1-v)*13,v*13,u*14); k=clip((d-.35)/1.1); b=samp(VINE,s/3.4,k)*((d>.35)&(d<1.45)); c=mix(c,np.broadcast_to(srgb(0x3b62d6),(N,N,3)),b*.85); ln=np.exp(-((d-.22)/.07)**2)+np.exp(-((d-1.6)/.06)**2); c=mix(c,np.broadcast_to(srgb(0x2a4fc4),(N,N,3)),clip(ln)*.8)
    q=samp(PANEL,(u-.5)*1.15+.5,v*1.05-.05)*smooth(1.9,2.4,d)*smooth(.12,.2,v)*(1-smooth(.62,.8,v)); c=mix(c,np.broadcast_to(srgb(0x1d2f7a),(N,N,3)),q*.55)
    r=np.random.default_rng(3); x=np.linspace(0,1,N); t=np.zeros(N)
    for _ in range(46): a=r.uniform(0,1); t=np.maximum(t,r.uniform(.02,.17)*np.clip(1-np.abs(x-a)/r.uniform(.008,.03),0,1)**.7)
    t+=.012*(1+np.sin(x*260)*.5+noise(np.stack([x*30,x*0,x*0],-1),2,3,8)); al=(v<1-t[None])*1.; hol=noise(X,1.6,3,44); al*=~((hol>.62)&(v>.55)); al=gaussian_filter(al,1.); return c,al
def finish(A,B,OUT,N,PREV):
    os.makedirs(OUT,exist_ok=True); sc={'fist':1.95,'hand':1.95,'crown':.95,'sword':.8}; R=[]
    for nm,S in (('king',A),('kingb',B)): S.pack(N,sc); R.append((nm,S,*S.bake(N))); say(nm,{k:len(m['i']) for k,m in R[-1][6].items()})
    reset(); parts={}; 
    for nm,S,n,c,o,mask,M in R:
        for k,m in M.items(): parts[k]=(nm,m)
    F=fur(); say('fur',len(F['i'])); CP=cape(); say('cape',len(CP['i'])); parts['fur']=('fur',F); parts['cape']=('cape',CP); TB=tabard(); parts['tab']=('cape',TB)
    # soft shadows between the plates
    sc_=bpy.context.scene; AO={}; sc_.cycles.samples=64 if N>1024 else 12; sc_.world=bpy.data.worlds.new('w'); sc_.world.light_settings.distance=2.2
    def mesh(k,name,uv=True,off=(0,0,0),sx=1,sc=1.):
        nm,m=parts[k]; X=m['p']*np.array([sx*sc,sc,sc])+np.array(off); f=m['i'] if sx>0 else m['i'][:,::-1]; o=obj(name,X.astype(np.float32),f,{'c':m['c']} if 'c' in m else None)
        if uv and 'uv' in m: l=o.data.uv_layers.new(name='UV'); t=np.stack([m['uv'][:,0],1-m['uv'][:,1]],1)[f.ravel()]; l.data.foreach_set('uv',t.astype(np.float32).ravel())
        return o
    for nm,S,n,c,o,mask,M in R:
        im=bpy.data.images.new('ao_'+nm,N//2,N//2,float_buffer=False); im.colorspace_settings.name='Non-Color'; mt=bpy.data.materials.new('ao'); mt.use_nodes=True; tx=mt.node_tree.nodes.new('ShaderNodeTexImage'); tx.image=im; mt.node_tree.nodes.active=tx; first=1
        for k in M:
            obs=[mesh(k,k)]; 
            if k=='body': obs+=[mesh('pauldron','x',0,*WHERE['pauldron'][i][:2]) for i in (0,1)]+[mesh('fur','f',0),mesh('cape','cc',0)]
            for q in obs: q.data.materials.clear(); q.data.materials.append(mt if q is obs[0] else bpy.data.materials.new('z'))
            only(obs[0]); b=sc_.render.bake; b.use_selected_to_active=False; b.use_clear=bool(first); b.margin=4; bpy.ops.object.bake(type='AO'); first=0
            for q in obs: bpy.data.objects.remove(q)
        px=np.zeros(im.size[0]*im.size[1]*4,np.float32); im.pixels.foreach_get(px); a=px.reshape(im.size[1],im.size[0],4)[::-1,:,0]; a=gaussian_filter(a,.8); a=np.asarray(Image.fromarray(a.astype(np.float32)).resize((N,N),Image.BILINEAR)); AO[nm]=clip(a*1.12); say('shadows',nm,round(float(a[mask].mean()),2))
    enc=lambda c: np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055); to8=lambda a: (clip(a)*255+.5).astype(np.uint8); PIC={}
    for nm,S,n,c,o,mask,M in R:
        ao=AO[nm]; o=o.copy(); o[...,0]*=ao; c=c*(.45+.55*ao)[...,None]; g=np.stack([n[...,0],-n[...,1],n[...,2]],-1)*.5+.5; bg=~mask; g[bg]=(.5,.5,1)
        PIC[nm]=(to8(enc(c)),to8(g),to8(o)); Image.fromarray(PIC[nm][0]).save(f'{OUT}/{nm}_c.webp',quality=86,method=6); Image.fromarray(PIC[nm][1]).save(f'{OUT}/{nm}_n.webp',quality=88,method=6); Image.fromarray(PIC[nm][2]).resize((N//2,N//2),Image.LANCZOS).save(f'{OUT}/{nm}_o.webp',quality=84,method=6)
        ex=dict(M); say(nm,'file',pack(f'{OUT}/{nm}.adm',{**ex,**({'fur':F,'cape':CP,'tab':TB} if nm=='king' else {})}))
    c,al=capetex(); Image.fromarray(np.dstack([to8(enc(c)),to8(al)])).save(f'{OUT}/king_cape.webp',quality=82,method=6,exact=True); say('files done')
    if PREV: preview(parts,mesh,PIC,(c,al),PREV)
def preview(parts,mesh,PIC,CT,PREV):
    import shot; from bpy import data as D
    def img(n,a,srgb_=True): a=a if a.dtype==np.uint8 else (clip(a)*255).astype(np.uint8); h,w=a.shape[:2]; a=a if a.shape[2]==4 else np.dstack([a,np.full((h,w),255,np.uint8)]); i=D.images.new(n,w,h,alpha=True); i.colorspace_settings.name='sRGB' if srgb_ else 'Non-Color'; i.pixels.foreach_set((a[::-1].astype(np.float32)/255).ravel()); return i
    def mat(nm):
        m=D.materials.new(nm); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; L=t.links.new
        def T(i): q=t.nodes.new('ShaderNodeTexImage'); q.image=i; return q
        if nm=='fur': a=t.nodes.new('ShaderNodeVertexColor'); a.layer_name='c'; L(a.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.6; return m
        if nm=='cape': enc=lambda c: np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055); q=T(img('cp',np.dstack([enc(CT[0]),CT[1]]))); L(q.outputs[0],b.inputs['Base Color']); L(q.outputs[1],b.inputs['Alpha']); b.inputs['Roughness'].default_value=.85; return m
        c,n,o=PIC[nm]; q=T(img(nm+'c',c)); L(q.outputs[0],b.inputs['Base Color']); s=t.nodes.new('ShaderNodeSeparateColor'); L(T(img(nm+'o',o,False)).outputs[0],s.inputs[0]); L(s.outputs[1],b.inputs['Roughness']); L(s.outputs[2],b.inputs['Metallic']); k=t.nodes.new('ShaderNodeNormalMap'); L(T(img(nm+'n',n,False)).outputs[0],k.inputs[1]); L(k.outputs[0],b.inputs['Normal']); return m
    MT={k:mat(k) for k in ('king','kingb','fur','cape')}
    for k,W in WHERE.items():
        for off,sx,sc in W: o=mesh(k,k,True,off,sx,sc); o.data.materials.clear(); o.data.materials.append(MT[parts[k][0]]); o.scale=(.1,.1,.1); 
        if k in('fist','hand'): o.rotation_euler=(0,0,0)
    say('scene')
    V=[((5,6,-37),(2,4.0,0),46,(900,900)),((-20,12,24),(0,4.0,1),42,(900,900))] if 'close' not in PREV else [((2.5,8.5,-11),(1.5,7.6,0),42,(1000,900)),((11.5,-2.5,-9.5),(7,-4,-1.5),40,(1000,900))]
    for i,(a,b,l,sz) in enumerate(V): shot.shot(PREV.replace('.jpg',f'{i}.jpg'),a,b,l,sz,10,vcol=None,objs=[],scale=.1,LK=3.2); say('picture',i)
