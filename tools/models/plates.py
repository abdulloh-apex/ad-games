# Armour workshop. Every plate is a sheet with its own pattern: P(u,v) gives the shape, H(u,v) the relief (ridges, engraving, mail), and both go straight into the texture.
# u,v run 0..1; u = across, v = along. Fronts look to -z, y is up, like in the game.
import numpy as np, math, os, sys
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
import cairocffi as cairo
TAU=2*math.pi; rng=np.random.default_rng(7)
srgb=lambda h: (lambda c: np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4))(np.array([(h>>16)&255,(h>>8)&255,h&255])/255.)
mix=lambda a,b,t: np.asarray(a)*(1-np.asarray(t)[...,None])+np.asarray(b)*np.asarray(t)[...,None]
clip=lambda x,a=0.,b=1.: np.clip(x,a,b); smooth=lambda a,b,x: (lambda t: t*t*(3-2*t))(clip((x-a)/(b-a)))
norm=lambda a: a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-9)
def noise(X,f=1.,o=3,seed=0): # soft noise from turned waves
    r=np.random.default_rng(seed); v=0; a=1; t=0
    for _ in range(o):
        for _ in range(5): d=r.normal(size=3); d/=np.linalg.norm(d); v=v+a*np.sin((X@d)*f*r.uniform(.7,1.4)*2.2+r.uniform(0,6.3)); t+=a*.6
        f*=2.13; a*=.5
    return v/t
class Curve: # smooth line through points; x may be 0..1 arrays. Works for numbers and for vectors
    def __init__(s,K,at=None): # at: where each point sits (0..1)
        K=np.array(K,float); K=K[:,None] if K.ndim==1 else K; s.one=np.array(K).shape[1]==1; m=len(K); at=np.linspace(0,1,m) if at is None else np.array(at,float); q=np.linspace(0,1,600); o=np.zeros((600,K.shape[1])); i=np.clip(np.searchsorted(at,q,side='right')-1,0,m-2); h=at[1:]-at[:-1]; d=(K[1:]-K[:-1])/h[:,None]; T=np.zeros_like(K); T[0]=d[0]; T[-1]=d[-1]
        for j in range(1,m-1): T[j]=(d[j-1]*h[j]+d[j]*h[j-1])/(h[j]+h[j-1])
        t=((q-at[i])/h[i])[:,None]; H=h[i][:,None]; s.o=(2*t**3-3*t**2+1)*K[i]+(t**3-2*t**2+t)*H*T[i]+(-2*t**3+3*t**2)*K[i+1]+(t**3-t**2)*H*T[i+1]
    def __call__(s,x):
        x=clip(np.asarray(x,float))*599; i=np.minimum(x.astype(int),598); f=(x-i)[...,None]; r=s.o[i]*(1-f)+s.o[i+1]*f; return r[...,0] if s.one else r
cv=lambda K,at=None: K if callable(K) else Curve(K,at)
# ---------------------------------------------------------------- patterns, drawn once
def _surf(w,h): s=cairo.ImageSurface(cairo.FORMAT_A8,w,h); return s,cairo.Context(s)
def _arr(s,w,h): return np.frombuffer(s.get_data(),np.uint8).reshape(h,s.get_stride())[:,:w].astype(np.float32)/255
def relief(a,r): d=distance_transform_edt(a>.5); return np.sqrt(clip(1-(1-clip(d/r))**2)).astype(np.float32)
def scroll(c,x,y,R,a0,turn,w,depth=2): # one curl of a vine: starts outside at angle a0, rolls in, throws leaves and a smaller curl
    n=70; P=[]
    for i in range(n):
        t=i/(n-1); r=R*(1-t)**.85+R*.1; a=a0+turn*t*TAU*1.25; P.append((x+r*math.cos(a),y+r*math.sin(a),t,a))
    for i in range(n-1): c.set_line_width(w*(1-.55*P[i][2])); c.move_to(*P[i][:2]); c.line_to(*P[i+1][:2]); c.stroke()
    c.arc(P[-1][0],P[-1][1],w*.95,0,TAU); c.fill()
    for t in (.08,.2,.33,.47,.62): # leaves on the outside
        i=int(t*n); px,py,_,a=P[i]; d=a+turn*.95; l=R*.72*(1-t*.55); c.save(); c.translate(px,py); c.rotate(d); c.move_to(0,-w*.3); c.curve_to(l*.3,-l*.46,l*.8,-l*.3,l,l*.12); c.curve_to(l*.62,l*.02,l*.35,l*.1,0,w*.4); c.close_path(); c.fill(); c.restore()
    if depth>0:
        i=int(.13*n); px,py,_,a=P[i]; q=R*.56; b=a-turn*.15; scroll(c,px+math.cos(b)*q*.98,py+math.sin(b)*q*.98,q,b+math.pi,-turn,w*.8,depth-1)
def _vine(): # border: runs on and on from left to right
    w,h=768,256; s,c=_surf(w,h); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_source_rgba(1,1,1,1)
    for q in (-1,0,1):
        for i in range(2):
            x=(i+.5)*w/2+q*w; u=1 if i%2 else -1; scroll(c,x,h/2-u*6,h*.33,math.pi*(0 if u>0 else 1)+math.pi/2*u*.2,u,20,0); c.set_line_width(20); c.move_to(x-w/4,h/2-u*h*.05); c.curve_to(x-w/8,h/2+u*h*.52,x+w/10,h/2+u*h*.5,x+w/4,h/2+u*h*.05); c.stroke()
    return relief(_arr(s,w,h),9)
def _panel(): # a field of curls, left and right the same
    w=1024; s,c=_surf(w,w); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_source_rgba(1,1,1,1)
    for m in (1,-1):
        c.save(); c.translate(w/2,0); c.scale(m,1); 
        for x,y,R,a,t,d in ((165,820,130,2.6,-1,2),(330,610,140,1.9,-1,2),(150,520,112,2.4,1,1),(330,330,125,2.2,-1,2),(130,250,104,2.5,1,1),(400,850,92,1.2,1,1),(430,140,84,2.0,1,1),(210,90,70,2.6,-1,0)): scroll(c,x,y,R,a,t,17,d)
        c.set_line_width(20); c.move_to(4,1010); c.curve_to(30,700,60,420,8,20); c.stroke(); c.restore()
    return relief(_arr(s,w,w),8)
def _scr(): # fine scratches
    w=1024; s,c=_surf(w,w); c.set_source_rgba(1,1,1,1)
    for _ in range(900): x,y,a,l=rng.uniform(0,w),rng.uniform(0,w),rng.normal(.6,.7),rng.exponential(60)+8; c.set_line_width(rng.uniform(.5,1.5)); c.set_source_rgba(1,1,1,rng.uniform(.2,.9)); c.move_to(x,y); c.curve_to(x+l*.3*math.cos(a),y+l*.3*math.sin(a),x+l*.6*math.cos(a+.08),y+l*.6*math.sin(a+.08),x+l*math.cos(a+.12),y+l*math.sin(a+.12)); c.stroke()
    return _arr(s,w,w)
VINE,PANEL,SCR=_vine(),_panel(),_scr(); _B={}
def samp(I,x,y): h,w=I.shape; return map_coordinates(I,[np.mod(y,1)*h-.5,np.mod(x,1)*w-.5],order=1,mode='grid-wrap').astype(np.float32)
def mail(s,t,d=.34): # chain mail: rings that hang in each other
    R=d*.56; r=d*.135; o=np.zeros_like(s); y0=np.floor(t/(d*.62))
    for j in (-1,0,1,2):
        row=y0+j; cy=row*d*.62; ox=np.where(np.mod(row,2)>.5,d*.5,0.); cx=np.round((s-ox)/d)*d+ox
        for k in (-1,0,1): dx=s-cx-k*d; dy=(t-cy); q=np.abs(np.hypot(dx,dy*1.18)-R)/r; lean=np.where(np.mod(row,2)>.5,1,-1)*dx*.32; o=np.maximum(o,np.where(q<1,np.sqrt(np.maximum(1-q*q,0))*r+.10*d+lean*.5+dy*.12,0))
    return o
ridge=lambda x,w: np.exp(-np.abs(x)/w)
# ---------------------------------------------------------------- shapes
def strip(C,N,W,A,at=None,cusp=0.,cuspin=0.,keel=0.,keelw=.22,twist=None): # a plate along a line. C: line, N: which way is out, W: half width (along the bend), A: how far it wraps around (radians)
    C=cv(C,at); N=cv(N,at); W=cv(W,at); A=cv(A,at)
    def P(u,v):
        e=1e-3; c=C(v); T=norm(C(clip(v+e))-C(clip(v-e))); n=N(v); n=norm(n-T*(n*T).sum(-1,keepdims=True)); S=np.cross(T,n); x=u*2-1; w=np.maximum(W(v),1e-3); a=np.maximum(A(v),.02); th=x*a/2; R=w/(a/2); L=np.linalg.norm(C(np.ones_like(v))-C(np.zeros_like(v)),axis=-1)
        p=c+S*(R*np.sin(th))[...,None]+n*(R*(np.cos(th)-1)+keel*np.maximum(1-np.abs(x)/keelw,0)**1.3*smooth(0,.12,v)*np.minimum(1,w*3))[...,None]
        if cusp: p=p+T*(cusp*(1-np.abs(x))**1.5*v**2.5)[...,None]
        if cuspin: p=p+T*(-cuspin*(1-np.abs(x))**1.5*(1-v)**2.5)[...,None]
        return p
    return P
def tube(C,R,sq=(1.,1.),up=(0,1,.13),at=None): # a closed pipe (u goes around)
    C=cv(C,at); R=cv(R,at); up=np.array(up,float)
    def P(u,v):
        e=1e-3; T=norm(C(clip(v+e))-C(clip(v-e))); s=norm(np.cross(T,np.broadcast_to(up,T.shape))); b=np.cross(s,T); a=u*TAU; r=R(v); return C(v)+s*(np.cos(a)*r*sq[0])[...,None]+b*(np.sin(a)*r*sq[1])[...,None]
    return P
def dome(c,r,axis=(0,1,0),front=(0,0,-1),phi=1.5): # a cap
    c=np.array(c,float); y=norm(np.array(axis,float)); z=norm(np.array(front,float)-y*np.dot(front,y)); x=np.cross(y,z)
    def P(u,v): a=u*TAU; f=v*phi; return c+x*(r[0]*np.sin(f)*np.cos(a))[...,None]+y*(r[1]*np.cos(f))[...,None]+z*(r[2]*np.sin(f)*np.sin(a))[...,None]
    return P
# ---------------------------------------------------------------- the workshop
class Shop:
    def __init__(s): s.L=[]; s.part=None
    def add(s,P,n,look='steel',H=None,trim=.09,band=0.,flute=None,panel=None,out=None,wrap=0,wall=.1,den=1.,open_=(1,1,1,1),mat=None,bev=1): # n=(across,along): light mesh. trim: rolled rim. band: engraved border. open_: which edges have a rim (u0,u1,v0,v1). out: a point inside
        s.L.append(dict(part=s.part,P=P,n=n,look=look,H=H,trim=trim,band=band,flute=flute,panel=panel,out=out,wrap=wrap,wall=wall,den=den,open=open_,mat=mat)); return s
    def size(s,q): # real size of the sheet
        u,v=np.meshgrid(np.linspace(0,1,25),np.linspace(0,1,25)); X=q['P'](u,v); a=np.linalg.norm(np.diff(X,axis=1),axis=-1).sum(1); b=np.linalg.norm(np.diff(X,axis=0),axis=-1).sum(0); return max(np.percentile(a,80),.05),max(np.percentile(b,60),.05)
    def pack(s,N,scale): # put all sheets on one picture; scale: part -> how big it is in the world
        for q in s.L: q['wh']=s.size(q)
        def fit(D):
            R=[]
            for i,q in enumerate(s.L): k=D*q['den']*scale.get(q['part'],1); w=int(clip(q['wh'][0]*k,10,N-4)); h=int(clip(q['wh'][1]*k,10,N-4)); rot=h>w*1.0; R.append((i,(h if rot else w),(w if rot else h),rot))
            R.sort(key=lambda r:(-r[2],-r[1])); x=y=2; row=0; out={}
            shelves=[] # (y,height,x)
            for i,w,h,rot in R:
                best=None
                for j,(sy,sh,sx) in enumerate(shelves):
                    if h<=sh and sx+w+4<=N and (best is None or sh<shelves[best][1]): best=j
                if best is None:
                    if y+h+4>N: return None
                    shelves.append([y,h,2]); best=len(shelves)-1; y+=h+4
                sy,sh,sx=shelves[best]; out[i]=(sx,sy,w,h,rot); shelves[best][2]+=w+4
            return out
        a,b=4,400
        for _ in range(22):
            m=(a+b)/2
            if fit(m): a=m
            else: b=m
        s.rect=fit(a); s.D=a; print('pattern size: %.0f dots for one unit'%a,flush=True)
    def bake(s,N): # -> normal, colour, orm pictures and the light meshes
        nm=np.zeros((N,N,3),np.float32); nm[...,2]=1; col=np.zeros((N,N,3),np.float32); orm=np.ones((N,N,3),np.float32); mask=np.zeros((N,N),bool); M={}
        for i,q in enumerate(s.L):
            x,y,w,h,rot=s.rect[i]; W,Hh=(h,w) if rot else (w,h); u,v=np.meshgrid((np.arange(W)+.5)/W,(np.arange(Hh)+.5)/Hh); X=q['P'](u,v); du=np.gradient(X,axis=1); dv=np.gradient(X,axis=0); N0=np.cross(du,dv); ln=np.linalg.norm(N0,axis=-1,keepdims=True); N0=N0/(ln+1e-12); sg=1
            o=np.array(q['out'],float) if q['out'] is not None else None
            sg=q.get('sg',1)
            if o is not None: sg=1 if ((X-o)*N0).sum(-1).mean()>0 else -1
            N0=N0*sg; lu=np.linalg.norm(du,axis=-1); lv=np.linalg.norm(dv,axis=-1); st=math.sqrt(max(np.median(lu)*np.median(lv),1e-9)) # world size of a dot
            # distances to the edges in world units
            cu=np.cumsum(lu,1); cl=cu[:,-1:]; du0=cu if q['open'][0] else 9e9; du1=cl-cu if q['open'][1] else 9e9; cw=np.cumsum(lv,0); ch=cw[-1:]; dv0=cw if q['open'][2] else 9e9; dv1=ch-cw if q['open'][3] else 9e9
            if q['wrap']: du0=du1=9e9
            de=np.minimum(du0,du1); dd=np.minimum(dv0,dv1); d=np.minimum(de,dd)+np.zeros_like(u); along=np.where(de<dd,cw,cu-cl/2); t=q['trim']; g=dict(u=u,v=v,X=X,s=cu-cl/2,t=cw,L=cl,T=ch,d=d,N=N0)
            hh=np.zeros_like(u); zone=np.zeros_like(u); orn=np.zeros_like(u); look=q['look']
            if q['flute'] is not None: f=q['flute'](g)*smooth(t*3.2,t*5.5,d); hh+=f
            if t and look in ('steel','blue','silver'):
                bead=np.sqrt(clip(1-((d-t)/t)**2))*t*.95*(d<2*t); hh=np.where(d<2*t,np.maximum(bead,0),hh); zone=np.where(d<2.15*t,1.,0.); gr=np.exp(-((d-2.75*t)/(t*.35))**2)*t*.35; hh-=gr
                if q['band']: b=q['band']; k=clip((d-3.4*t)/b); inb=(d>3.4*t)&(d<3.4*t+b); r=samp(VINE,along/(b*3.),k); orn=np.where(inb,r,orn); hh+=np.where(inb,r*b*.10-b*.05,0); hh-=np.exp(-((d-3.4*t-b*1.12)/(t*.3))**2)*t*.3
            if q['panel'] is not None: m,r=q['panel'](g); orn=np.maximum(orn,r*m); hh+=r*m*.05
            if q['H'] is not None: hh+=q['H'](g)
            big=noise(X,1.3,3,3); fine=noise(X,9.,3,5); sc=samp(SCR,g['s']*.23+i*.37,g['t']*.23+i*.71)
            if look in ('steel','blue','silver'): hh+=big*.018+fine*.0025-sc*.004 # hammered by hand, scratched
            if look=='leather': hh+=np.abs(noise(X,7.,3,9))*.03+fine*.006
            Xd=X+N0*hh[...,None]; a=np.gradient(Xd,axis=1); b=np.gradient(Xd,axis=0); N1=norm(np.cross(a,b)*sg); N1=np.where(ln>1e-10,N1,N0); T=norm(du); B=norm(dv-T*(dv*T).sum(-1,keepdims=True)); n3=np.stack([(N1*T).sum(-1),(N1*B).sum(-1),np.maximum((N1*N0).sum(-1),.15)],-1); bad=(ln[...,0]<1e-9)|(lu<st*.02); n3[bad]=(0,0,1); n3=norm(n3)
            sig=max(1.2,.07/st); cav=(hh-gaussian_filter(hh,sig))/.03; cav2=(hh-gaussian_filter(hh,sig*3))/.05; hi=clip(cav*.9+clip(cav2)*.35)*clip(.62+big*.7+fine*.25); lo=clip(-cav*.8)+clip(-cav2)*.5; edge=np.exp(-d/(t*.9 if t else .05))*.0
            c,o3=paint(look,g,big,fine,sc,zone,orn,hi,clip(lo),q); 
            if q['mat'] is not None: c,o3=q['mat'](g,c,o3)
            for tgt,src in ((nm,n3),(col,c),(orm,o3)):
                z=src
                if rot: z=np.swapaxes(z,0,1); z=z[...,[1,0,2]] if tgt is nm else z
                tgt[y:y+h,x:x+w]=z
                for k in (1,2): tgt[y-k if y-k>=0 else 0,x:x+w]=z[0]; tgt[min(N-1,y+h-1+k),x:x+w]=z[-1]; tgt[y:y+h,max(0,x-k)]=z[:,0]; tgt[y:y+h,min(N-1,x+w-1+k)]=z[:,-1]
            mask[y:y+h,x:x+w]=1
            # light mesh
            nu,nv=q['n']; U,V=np.meshgrid(np.linspace(0,1,nu+1),np.linspace(0,1,nv+1)); p=q['P'](U,V); e=1.5e-3; c0=lambda x:clip(x,e,1-e); n0=norm(np.cross(q['P'](c0(U)+e,c0(V))-q['P'](c0(U)-e,c0(V)),q['P'](c0(U),c0(V)+e)-q['P'](c0(U),c0(V)-e)))*sg
            if q['wrap']: n0[:,-1]=n0[:,0]=norm(n0[:,0]+n0[:,-1])
            fx=(U*(W-1)+.5); fy=(V*(Hh-1)+.5); 
            if rot: fx,fy=fy,fx
            uv=np.stack([(x+fx)/N,(y+fy)/N],-1); I=np.arange((nu+1)*(nv+1)).reshape(nv+1,nu+1); A,Bq,Cc,Dd=I[:-1,:-1].ravel(),I[:-1,1:].ravel(),I[1:,1:].ravel(),I[1:,:-1].ravel(); F=np.r_[np.c_[A,Bq,Cc],np.c_[A,Cc,Dd]]; F=F if sg>0 else F[:,::-1]; pp=p.reshape(-1,3); nn=n0.reshape(-1,3); uu=uv.reshape(-1,2)
            if q['wall'] and look!='mail': # the thickness of the plate
                rows=[]; op=q['open']
                if op[2]: rows.append(I[0]); 
                if op[3]: rows.append(I[-1][::-1])
                if op[0] and not q['wrap']: rows.append(I[::-1,0])
                if op[1] and not q['wrap']: rows.append(I[:,-1])
                for r in rows:
                    k=len(pp); m=len(r); q2=pp[r]-nn[r]*q['wall']; side=norm(np.cross(np.gradient(pp[r],axis=0),nn[r])); 
                    ins=pp.mean(0); 
                    if ((pp[r]-ins)*side).sum()<0: side=-side
                    s2=norm(side*.9+nn[r]*.25); pp=np.r_[pp,pp[r],q2]; nn=np.r_[nn,s2,side]; uu=np.r_[uu,uu[r],uu[r]]; j=np.arange(m-1); f=np.r_[np.c_[k+j,k+j+m,k+j+1],np.c_[k+j+1,k+j+m,k+j+m+1]]
                    a0=pp[f[0,0]]; g0=np.cross(pp[f[:,1]]-pp[f[:,0]],pp[f[:,2]]-pp[f[:,0]]); 
                    if (g0*side[np.minimum(np.r_[j,j],m-1)]).sum()<0: f=f[:,::-1]
                    F=np.r_[F,f]
            ar=np.linalg.norm(np.cross(pp[F[:,1]]-pp[F[:,0]],pp[F[:,2]]-pp[F[:,0]]),axis=1); F=F[ar>1e-7]; m=M.setdefault(q['part'],dict(p=[],n=[],uv=[],i=[],k=0)); m['p'].append(pp); m['n'].append(nn); m['uv'].append(uu); m['i'].append(F+m['k']); m['k']+=len(pp)
        return nm,col,orm,mask,{k:dict(p=np.concatenate(m['p']).astype(np.float32),n=np.concatenate(m['n']).astype(np.float32),uv=np.concatenate(m['uv']).astype(np.float32),i=np.concatenate(m['i']).astype(np.int32)) for k,m in M.items()}
S_=srgb; BLK0,BLK1,BLU0,BLU1,SIL0,SIL1,PALE=S_(0x0c0e14),S_(0x2b303d),S_(0x0a1546),S_(0x1d3a94),S_(0x3a4358),S_(0xa9b9dc),S_(0xd9e4ff)
GLOW=np.array([.015,.16,1.])
def paint(look,g,big,fine,sc,zone,orn,hi,lo,q): # colour and (shadow, rough, metal). Black steel, blue rims, silver where hands and swords have rubbed it
    z=lambda a: np.broadcast_to(np.asarray(a,float),g['u'].shape+(3,)); one=np.ones_like(big); b=clip(.5+big*.5+fine*.2)
    if look=='steel': c=mix(z(BLK0),z(BLK1),b); r=.36+.14*big+.08*fine; m=one*.95
    elif look=='blue': c=mix(z(BLU0),z(BLU1),b*.7); r=.3+.12*big; m=one*.95
    elif look=='silver': c=mix(z(SIL0),z(SIL1),b*.55); r=.24+.1*big+.05*fine; m=one
    elif look=='mail': c=mix(z(S_(0x05060a)),z(S_(0x3b4256)),clip(hi*1.3+.12)); r=.42+.1*fine; m=one*.9
    elif look=='leather': c=mix(z(S_(0x07080c)),z(S_(0x1a1c25)),clip(.4+fine*.5+hi*.5)); r=.62+.1*fine; m=one*0
    elif look=='horn': k=g['v']; c=mix(mix(z(S_(0x07080c)),z(S_(0x10204e)),smooth(.35,.85,k)),z(S_(0x9fb6e8)),smooth(.86,1,k)); r=.34+.12*fine+.1*big; m=one*.25
    elif look=='gem': c=mix(z(S_(0x020617)),z(GLOW),smooth(.1,.9,clip(.55+big*.3-g['v']*.25))); r=one*.12; m=one*0
    elif look=='glow': c=z(GLOW)*1.; r=one*.5; m=one*0
    else: c=z(S_(0x030408)); r=one*.9; m=one*0
    if look in ('steel','blue','silver'):
        rim=zone; c=mix(c,mix(z(BLU0),z(BLU1),clip(.55+big*.5)),rim*.92); r=r-rim*.06; c=mix(c,mix(z(S_(0x16307c)),z(S_(0x6f8fd6)),clip(.4+big*.5+hi*.5)),clip(orn*1.3)*.85); r=np.where(orn>.3,.27,r); dirt=clip(lo); c=mix(c,z(S_(0x020308)),clip(dirt*.9+(clip(orn*4)*(1-clip(orn*1.6)))*.7)); r=r+dirt*.3
        c=mix(c,z(SIL1) if look!='silver' else z(PALE),clip(hi*.5)); r=r-hi*.1; c=mix(c,z(S_(0x5f6d90)),sc*.32*clip(.5+big)); r=r+sc*.12; m=m-dirt*.35
        ru=smooth(.35,.95,noise(g['X'],2.6,4,21)+fine*.15); r=r+ru*.18; c=c*(1-ru*.25)[...,None]
    if look=='horn': c=mix(c,z(S_(0x020308)),clip(lo)*.6); c=mix(c,z(S_(0x6d86c4)),hi*.35)
    return np.maximum(c,0),np.stack([1-clip(lo)*.55,clip(r,.1,1),clip(m)],-1)
