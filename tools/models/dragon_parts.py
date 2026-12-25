from sculpt import *
# paint: p0 = 0 dark, .5 gold, 1 pale; p1 = how strong the scales are
def head():
    s=S(); s.k=.3; s.p=(.5,1)
    s.ell((0,.42,.35),(.92,.74,1.2)).cone((0,.1,.9),(0,-.05,2.5),1.0,1.04,k=.6)
    s.cone((0,.44,-.4),(0,.1,-3.35),.64,.36,k=.45)                                    # nose bridge
    s.box((0,-.06,-2.3),(.4,.22,1.3),rd=.18,k=.35)
    s.line([(.66,-.1,-.3,.32),(.6,-.14,-1.3,.27),(.42,-.1,-2.3,.21),(.34,-.06,-3.1,.22),(.12,-.08,-3.62,.2)],k=.2,p=(.42,.55))  # lips
    s.ell((.25,.3,-3.42),(.24,.24,.4),(.3,-.3,0),k=.18,p=(.58,.5)).ell((0,.02,-3.7),(.26,.22,.22),k=.2,p=(.5,.4))
    s.line([(.2,.3,-3.86,.05),(.36,.36,-3.62,.085),(.46,.3,-3.36,.05)],k=.12,op=1,p=(0,0))   # nostrils: slits
    s.line([(.16,.5,-3.66,.05),(.32,.56,-3.44,.09),(.42,.5,-3.12,.09),(.42,.4,-2.8,.05)],k=.1,p=(.74,.25))
    s.line([(.24,.72,-2.3,.08),(.42,.92,-1.75,.16),(.76,1.2,-1.05,.24),(1.06,1.4,-.35,.21),(1.3,1.66,.45,.07)],k=.13,p=(.68,.6)) # brow
    s.line([(.9,.12,-1.2,.15),(1.16,.12,-.55,.25),(1.34,.2,.2,.2),(1.56,.36,.95,.05)],k=.18,p=(.6,.7))  # cheek bone
    s.ell((.92,-.16,.4),(.42,.6,.78),k=.35)                                              # jaw muscle
    s.ell((.8,.62,-1.08),(.36,.3,.5),(0,.34,.18),k=.12,op=1,p=(.04,0))                   # eye socket
    s.line([(.5,.5,-1.72,.08),(.84,.34,-1.4,.1),(1.05,.38,-.9,.1),(1.1,.56,-.5,.08)],k=.09,p=(.62,.3))   # lower lid
    s.line([(.52,.7,-1.68,.07),(.84,.92,-1.3,.09),(1.06,.98,-.8,.09),(1.12,.8,-.45,.07)],k=.08,p=(.7,.3))
    for i in range(7): t=i/6; s.ell((0,1.1-.56*t,-.85-2.2*t),(.11+.05*(1-t),.2-.04*t,.2),(.6,0,0),k=.08,p=(.88,.1),m=0)     # ridge
    s.line([(.3,1.08,-.7,.1),(.34,1.2,.1,.15),(.36,1.12,1.0,.16),(.34,1.0,2.0,.12)],k=.25,p=(.6,.8))
    for a,b in (((1.26,-.1,.75),(1.95,-.16,1.75)),((1.1,-.45,.9),(1.6,-.8,1.8)),((1.2,.3,.9),(1.9,.5,1.7))): s.cone(a,b,.19,.02,k=.16,p=(.9,.05)) # spikes on the cheek
    s.box((0,-.84,-2.1),(1.2,.56,2.2),rd=.1,k=.08,op=1,p=(.12,0))                        # mouth: flat under the lips
    s.ell((0,-.32,-2.0),(.36,.2,1.5),k=.12,op=1,p=(.02,0)); s.box((0,-.9,-.1),(.62,.42,.9),(.25,0,0),rd=.2,k=.2,op=1,p=(.02,0)); return s
def jaw(): # turns around (0,-.38,.35)
    s=S(); s.k=.22; s.p=(.45,.7)
    s.line([(.86,-.42,.45,.3),(.74,-.62,-.5,.27),(.5,-.64,-1.7,.2),(.32,-.56,-2.8,.18)]).ell((0,-.58,-3.2),(.3,.2,.36),k=.3)
    s.ell((0,-.78,-1.4),(.58,.15,1.8),k=.3,p=(.75,.35)); s.ell((0,-.46,-1.7),(.28,.2,1.5),k=.15,op=1,p=(.03,0))
    s.box((0,-.14,-1.8),(1.2,.26,2.6),rd=.05,k=.08,op=1,p=(.1,0))
    for i,(z,l) in enumerate(((-3.0,.62),(-2.35,.5),(-1.7,.4))): s.cone((.16+.13*i,-.82,z),(.2+.2*i,-.92-l*.75,z+l*.7),.13,.02,k=.12,p=(.9,.05))
    s.cone((0,-.7,-3.3),(0,-1.45,-2.9),.15,.02,k=.12,p=(.9,.05),m=0); return s
def leg(): # hip at 0, foot at about (.35,-3.2,-.4)
    s=S(); s.k=.3; s.m=0; s.p=(.5,1)
    s.ell((.2,-.35,.05),(.62,1.0,.78),(.25,0,.2)).cone((.45,-.9,.3),(.5,-1.75,.75),.5,.34).cone((.5,-1.75,.75),(.42,-2.75,.0),.35,.25).ell((.5,-1.7,.92),(.26,.42,.26),k=.25)
    s.ell((.42,-2.95,-.12),(.42,.26,.5),k=.25)
    for x,z,q in ((-.05,-1.0,-.35),(.4,-1.2,0),(.85,-1.0,.35)): s.line([(.42+x*.35-.14,-2.92,-.3,.2),(x*.9+.05,-2.82,(z-.3)*.75,.19),(x,-3.05,z,.17)],k=.14,p=(.55,.7)); s.ell((x*.95+.02,-2.86,z*.86),(.15,.14,.18),k=.08,p=(.75,.3))
    s.line([(.45,-2.8,.25,.18),(.5,-3.05,.72,.15)],k=.14); return s
def tube(pts,rad,n=10,ridge=0,twist=0,flat=1.,ends=True): # smooth tube through points; rad(t); returns V,F,t
    P=np.array(pts,float); m=len(P); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9; u=np.array([0,1,0.]) if abs(T[0][1])<.9 else np.array([1,0,0.]); s=np.cross(T[0],u); s/=np.linalg.norm(s); V=[];C=[]
    for i in range(m):
        s=s-T[i]*(s@T[i]); s/=np.linalg.norm(s)+1e-9; b=np.cross(T[i],s); t=i/(m-1); r=rad(t)*(1+ridge*(math.sin(t*m*1.05)))
        for j in range(n): a=j/n*2*math.pi+twist*t; V.append(P[i]+(s*math.cos(a)+b*math.sin(a)*flat)*r); C.append(t)
    F=[]
    for i in range(m-1):
        for j in range(n): a=i*n+j; b2=i*n+(j+1)%n; F+=[[a,a+n,b2],[b2,a+n,b2+n]]
    if ends:
        for q,i in ((0,0),(1,m-1)): V.append(P[i]+T[i]*(rad(q)*.4*(1 if q else -1))); C.append(q); k=len(V)-1; F+=[[k,i*n+j,i*n+(j+1)%n] if q==0 else [k,i*n+(j+1)%n,i*n+j] for j in range(n)]
    return np.array(V,np.float32),np.array(F,np.int32)[:,::-1],np.array(C,np.float32)
def spline(K,n): # Catmull-Rom through K
    K=np.array(K,float); m=len(K)-1; o=[]
    for t in np.linspace(0,m,n):
        i=min(int(t),m-1); f=t-i; p0,p1,p2,p3=K[max(0,i-1)],K[i],K[i+1],K[min(m,i+2)]; o.append(.5*((2*p1)+(-p0+p2)*f+(2*p0-5*p1+4*p2-p3)*f*f+(-p0+3*p1-3*p2+p3)*f**3))
    return np.array(o)
def paint(V,F,N,P,dome,tone,cav): # gold skin: colour + (occlusion, rough, metal)
    p=P[:,0]; g=mix(srgb(0x7a3a06),srgb(0xe89a14),np.clip(p/.5,0,1)); g=mix(g,srgb(0xffd980),np.clip((p-.5)/.5,0,1)); d=P[:,1]
    g=mix(g,srgb(0xb8620a),(tone-.5)*.75*d*(tone>.5)); g=mix(g,srgb(0xffcf5a),(.5-tone)*.7*d*(tone<.5)); groove=np.clip(1-dome*1.35,0,1)*np.clip(d*1.4,0,1); g=mix(g,srgb(0x3a1204),groove*.86); top=np.clip(cav/.012,0,1); g=mix(g,srgb(0xffe9a8),top*.55); low=np.clip(-cav/.03,0,1); g=mix(g,srgb(0x4a1c04),low*.7); g=mix(g,srgb(0x5a0f12),np.clip(1-p/.14,0,1)); under=np.clip(-N[:,1]-.2,0,1); g=mix(g,srgb(0xf7d79a),under*.25)
    ro=np.clip(.3+groove*.4-top*.1+low*.25+.25*np.clip(1-p/.14,0,1),.12,1); me=np.clip(.92-groove*.3-.7*np.clip(1-p/.14,0,1),0,1); return g.astype(np.float32),np.stack([np.clip(1-low*.5-groove*.35,0,1),ro,me],1).astype(np.float32)
def skin(s,lo,hi,h,size,amp=1.,back=(0,.25,1),seed=1,wr=1.): # sculpt -> skin with scales
    V,F=s.mesh(lo,hi,h); V=smooth(V,F,2); N=normals(V,F); _,P=s.at(V); R=size(V).astype(np.float32); b=np.array(back,float); b/=np.linalg.norm(b); u,dome,tone=scales(V,N,R,b,np.clip(P[:,1],0,1)*amp,seed=seed); wrk=np.abs(noise(V*[1,1.6,1],2.6,2,seed))*.03*wr*(1-P[:,1]*.6); W=V+N*(u-wrk)[:,None].astype(np.float32); N2=normals(W,F); cav=cavity(W,F,N2,5)
    c,o=paint(W,F,N2,P,dome,tone,cav); return V,W,F,c,o

# ---- hard and thin parts, made as clean light meshes
IV,IV2=srgb(0xfff2d2),srgb(0xb98a4a)
def join(L): # [(V,F,colour)] -> one
    o=0; V=[];F=[];C=[]
    for v,f,c in L: V.append(v); F.append(f+o); C.append(np.broadcast_to(c,(len(v),3))); o+=len(v)
    return np.concatenate(V).astype(np.float32),np.concatenate(F),np.concatenate(C).astype(np.float32)
def flip(m): v,f,c=m; v=v*[-1,1,1]; return v.astype(np.float32),f[:,::-1],c
def tooth(p,d,l,r,lean=.25): # a curved tooth from p along d
    p,d=np.array(p,float),np.array(d,float); d/=np.linalg.norm(d); K=[p-d*l*.15,p+d*l*.4+np.array([0,0,1])*l*lean*.2,p+d*l*.8+np.array([0,0,1])*l*lean*.7,p+d*l+np.array([0,0,1])*l*lean]; V,F,t=tube(spline(K,7),lambda q:r*(1-q)**.75+.004,8); return V,F,mix(IV2,IV,np.clip(t*2,0,1))
def teeth():
    U=[];J=[]
    for z,x,l,r in ((-3.58,.13,.34,.055),(-3.3,.32,.62,.095),(-2.98,.36,.3,.06),(-2.7,.38,.36,.065),(-2.42,.41,.42,.07),(-2.12,.45,.3,.06),(-1.84,.49,.34,.06),(-1.56,.54,.28,.055),(-1.28,.58,.24,.05)):
        m=tooth((x,-.2,z),(.1,-1,0),l,r); U+=[m,flip(m)]
    for z,x,l,r in ((-3.38,.12,.3,.05),(-3.12,.27,.56,.085),(-2.84,.32,.28,.055),(-2.56,.36,.32,.055),(-2.27,.4,.36,.06),(-1.98,.44,.28,.055),(-1.7,.48,.28,.05),(-1.42,.54,.22,.05)):
        m=tooth((x,-.44,z),(.12,1,0),l,r); J+=[m,flip(m)]
    return join(U),join(J)
def horn(K,r,n=44,ring=.07,tw=2.2,q=12): V,F,t=tube(spline(K,n),lambda t:r*(1-t)**.72+.012,q,ridge=ring,twist=tw); return V,F,mix(mix(srgb(0x3a1f10),srgb(0xd8a85a),np.clip(t*2.4,0,1)),srgb(0xfff0c8),np.clip((t-.45)*2,0,1))
def horns():
    A=[(.56,1.0,.35),(.78,1.55,.95),(1.02,2.15,1.8),(1.05,2.7,2.8),(1.35,3.05,3.7),(1.8,3.15,4.3)]; L=[horn(A,.27)]
    L.append(horn([(.92,1.95,1.45),(1.25,2.5,1.5),(1.45,3.1,1.8),(1.5,3.5,2.3)],.15,26)); L.append(horn([(1.06,2.6,2.6),(1.5,2.75,2.7),(2.0,2.75,3.1),(2.4,2.6,3.6)],.13,24)); L.append(horn([(1.02,2.5,2.5),(.9,3.0,2.7),(.95,3.5,3.2)],.11,18))
    L.append(horn([(1.1,1.35,.2),(1.5,1.6,.9),(1.95,1.55,1.7),(2.35,1.35,2.3)],.15,24)); return join([x for m in L for x in (m,flip(m))])
def lock(p,d,up,l,w,curl=.35,seg=9): # a flame of hair: wide in the middle, sharp at the end
    p,d,up=[np.array(q,float) for q in (p,d,up)]; d/=np.linalg.norm(d); s=np.cross(d,up); s/=np.linalg.norm(s)+1e-9; up=np.cross(s,d); V=[];F=[];C=[]
    for i in range(seg+1):
        t=i/seg; c=p+d*l*t+up*l*(math.sin(t*2.6)*curl*.55-t*t*curl*.25)+s*math.sin(t*4+l*9)*l*.05; q=w*(math.sin(min(1,t*1.55+.18)*math.pi/2) if t<.5 else 1)*(1-t**1.7)**.9+.002; a=t*curl*1.2; n=up*math.cos(a)-d*math.sin(a)
        for e,g in ((-1,0),(0,.42),(1,0),(0,-.3)): V.append(c+s*e*q+n*g*q); C.append(t if g<=.1 else t*.8+.25)
        if i:
            for e in range(4): a0=(i-1)*4+e; a1=(i-1)*4+(e+1)%4; F+=[[a0,a1,a0+4],[a1,a1+4,a0+4]]
    C=np.array(C); return np.array(V,np.float32),np.array(F,np.int32),mix(mix(srgb(0x1c0636),srgb(0x5a18b4),np.clip(C*2,0,1)),srgb(0xe6a2ff),np.clip((C-.62)*1.9,0,1))
def mane(seed=3): # behind the jaw and the cheeks, back over the neck
    r=np.random.default_rng(seed); L=[]
    for ring,(z,rad,l,w,n) in enumerate(((.95,1.02,1.7,.2,17),(1.5,1.04,2.3,.24,19),(2.1,1.05,2.7,.26,19))):
        for i in range(n):
            a=-2.35+4.7*(i+.5*(ring%2))/(n-1)+r.normal()*.05; e=np.array([math.sin(a),math.cos(a),0]); p=np.array([0,.02,z])+e*rad*[1,1.0,0]; o=1+.35*math.cos(a); L.append(lock(p,e*(.62-.1*ring)+np.array([0,.0,1]),e,l*o*r.uniform(.8,1.2),w*r.uniform(.85,1.2),.32))
    for s in (-1,1): # beard
        for i in range(5): L.append(lock((s*(.5+.1*i),-.95,-.5+i*.3),(s*.25,-.75,.8),(s*.4,-.6,-.3),1.0+.2*i,.13,.3))
    return join(L)

# ---- the scale pattern of the body: one square that repeats. Every scale lies on the next one.
def scaletile(n=1024,cols=6,rows=8,seed=4):
    from scipy.ndimage import gaussian_filter
    r=np.random.default_rng(seed); y,x=np.mgrid[0:n,0:n]/n; X=x*cols; Y=y*rows; H=np.full((n,n),-9.); T=np.zeros((n,n)); ID=np.zeros((n,n)); tone=r.random((rows,cols)); j0=np.floor(Y).astype(int)
    for dj in (2,1,0,-1,-2): # later rows first, the row in front lies on top
        j=j0+dj; off=(j%2)*.5; i=np.round(X-off).astype(int); lx=(X-off-i)/.56; ly=(Y-j+.35)/1.62 # 0 at the root .. 1 at the tip
        w=np.where(ly<.5,1,np.sqrt(np.clip(1-((ly-.5)/.5)**2.1,0,1))); inn=(ly>-.4)&(ly<1)&(np.abs(lx)<w); q=np.clip(1-np.abs(lx)/np.maximum(w,1e-3),0,1); e=np.minimum(q*w*1.5,np.clip((1-ly)*2.4,0,1)); dome=1-(1-np.clip(e/.34,0,1))**2; h=ly*.62+dome*.3+np.exp(-(lx/.1)**2)*.1*np.clip(ly*1.4,0,1)*np.clip((1-ly)*4,0,1)+.03*np.sin(lx*26)*(1-np.abs(lx))*np.clip((.7-ly),0,1)
        H=np.where(inn,h,H); T=np.where(inn,tone[j%rows,i%cols],T); ID=np.where(inn,dome,ID)
    H=np.maximum(H,0); g=gaussian_filter(H,1.1,mode='wrap'); k=n/rows*.30; gx=(np.roll(g,-1,1)-np.roll(g,1,1))*.5*k; gy=(np.roll(g,-1,0)-np.roll(g,1,0))*.5*k; nz=1/np.sqrt(gx*gx+gy*gy+1); N=np.stack([-gx*nz,gy*nz,nz],2); occ=np.clip(1-(gaussian_filter(H,n/90,mode='wrap')-H)*2.2,0,1); edge=np.clip((H-gaussian_filter(H,n/140,mode='wrap'))*7,0,1)
    c=mix(srgb(0xc27208),srgb(0xf6b52e),T); c=mix(c,srgb(0xffe08a),edge*.75); c=mix(c,srgb(0x3a1204),np.clip(1-occ,0,1)*.95); o=np.stack([occ*.75+.25,np.clip(.27+.12*T+(1-occ)*.45-edge*.08,.1,1),np.clip(.95-(1-occ)*.5,0,1)],2); return N,c,o
def webp(path,a,srgbc=False,q=88):
    from PIL import Image
    a=np.clip(a,0,1); a=np.where(a<=.0031308,a*12.92,1.055*np.maximum(a,1e-9)**(1/2.4)-.055) if srgbc else a; Image.fromarray((a*255+.5).astype(np.uint8)).save(path,quality=q,method=6)
LEN,NB=66.,44
def brad(z): t=np.clip(z/LEN,0,1); return np.where(t<.3,1.0+.2*np.sin(t/.3*math.pi/2),1.2*(1-np.clip((t-.3)/.7,0,1)**1.55)+.07)
def bskin(z): q=np.clip(np.asarray(z)/LEN*(NB-1),0,NB-1.0001); i=np.floor(q).astype(int); f=q-i; f=f*f*(3-2*f)*.5+f*.5; return np.stack([i,i+1],1),np.stack([1-f,f],1)
def body(seg=30,rows=230):
    z=np.linspace(0,1,rows)**1.04*LEN; r=brad(z); v=np.r_[0,np.cumsum(np.diff(z)/((r[1:]+r[:-1])/2))]/2.55; P=[];U=[];C=[];Z=[]
    for i in range(rows):
        for j in range(seg+1):
            a=-math.pi+2*math.pi*j/seg; x=math.sin(a)*1.0; y=math.cos(a)*1.02; y=y if y>0 else y*.93; P.append((x*r[i],y*r[i],z[i])); U.append((j/seg*3,v[i])); up=max(0,math.cos(a)); C.append(mix(np.array([1.,.93,.86]),np.array([.92,.62,.42]),up**2*.75)); Z.append(z[i])
    F=[]; w=seg+1
    for i in range(rows-1):
        for j in range(seg): a=i*w+j; F+=[[a,a+1,a+w],[a+1,a+w+1,a+w]]
    P=np.array(P,np.float32); F=np.array(F,np.int32); N=normals(P,F); 
    if (N[:,:2]*P[:,:2]).sum()<0: F=F[:,::-1]; N=-N
    for i in range(rows): N[i*w]=N[i*w+seg]=(lambda q:q/np.linalg.norm(q))(N[i*w]+N[i*w+seg])
    b,k=bskin(Z); return dict(p=P,n=N,uv=np.array(U,np.float32),c=np.array(C,np.float32),i=F,b=b,w=k)
def plates():
    P=[];F=[];C=[];Z=[]; z=.3
    while z<LEN*.955:
        r=float(brad(z)); L=.62*r+.05; na,nz=9,5; o=len(P)
        for k in range(nz):
            t=[-.12,.2,.62,.96,1.02][k]; h=[.0,.055,.085,.1,.02][k]
            for j in range(na): e=j/(na-1)*2-1; a=math.pi+e*1.06*(1-.05*t); q=(1+(h+.03)*(1-abs(e)**5)-.03*(abs(e)>.99))*r; x,y=math.sin(a)*q,math.cos(a)*q*.94; P.append((x,y,z+t*L*(1.12-.16*e*e))); C.append(mix(srgb(0xa85f10),srgb(0xffe9b4),[.1,.55,.95,1.,.25][k]*(1-.35*abs(e)**3))); Z.append(z+t*L)
        for k in range(nz-1):
            for j in range(na-1): a=o+k*na+j; F+=[[a,a+1,a+na],[a+1,a+na+1,a+na]]
        z+=L
    P=np.array(P,np.float32);F=np.array(F,np.int32);N=normals(P,F)
    if (N[:,1]).sum()>0: F=F[:,::-1];N=-N
    b,k=bskin(np.clip(Z,0,LEN)); return dict(p=P,n=N,c=np.array(C,np.float32),i=F,b=b,w=k)
def crest(): # hair along the back and at the tail
    r=np.random.default_rng(8); L=[];Z=[]; z=1.2
    while z<LEN*.97:
        R=float(brad(z)); big=.75+.45*math.sin(z*1.9)**2; l=(2.5*R+.35)*big*(1.15 if z<16 else 1)
        for sx in ((0,) if z>LEN*.8 else (-.2,.2)): m=lock((sx*R,R*.9,z),(sx*.9,1.0+.25*r.random(),1.05),(0,1,0),l*r.uniform(.85,1.12),.2*R+.07,.42,7); L.append(m); Z+=[z]*len(m[0])
        z+=.62*R+.1
    for i in range(26): a=r.uniform(0,6.28); q=LEN-2.6*r.random(); m=lock((math.cos(a)*.06,math.sin(a)*.06,q),(math.cos(a)*r.uniform(.15,.7),math.sin(a)*r.uniform(.15,.7)+.1,1),(math.cos(a),math.sin(a),0),r.uniform(2.6,5.2),.3,.35,9); L.append(m); Z+=[q]*len(m[0])
    V,F,C=join(L); N=normals(V,F); b,k=bskin(Z); return dict(p=V,n=N,c=C,i=F,b=b,w=k)
# ---- the wings: an arm, four long fingers, and skin between them
WJ=dict(S=(0,0,0),E=(3.5,2.0,1.1),W=(7.0,3.5,-1.1)); TIP=[(14.6,3.7,.9),(14.2,1.9,5.1),(11.4,.6,8.7),(7.6,-.1,10.2)]; TR=(3.4,.2,8.2); RT=(0,-.4,6.2)
def rib(a,b,bow,n=12): a,b=np.array(a,float),np.array(b,float); t=np.linspace(0,1,n)[:,None]; return a+(b-a)*t+np.array([0,1,0])*np.sin(t*math.pi)*bow+np.array([0,0,-1])*np.sin(t*math.pi)*bow*.6
def wing():
    S0,E,Wr=WJ['S'],WJ['E'],WJ['W']; R=[rib(Wr,TIP[0],.7),rib(Wr,TIP[1],.95),rib(Wr,TIP[2],.95),rib(Wr,TIP[3],.8),rib(E,TR,.6),rib(S0,RT,.25)]; B=[3,4,5,6,7,0]; P=[];U=[];F=[];b=[];w=[] # bones: 0 root 1 arm 2 fore 3-6 fingers 7 elbow strut
    nt,ns=9,12
    for q in range(5):
        A,Z=R[q],R[q+1]; o=len(P); dp=np.linalg.norm(A[-1]-Z[-1])
        for i in range(ns):
            for j in range(nt):
                t=j/(nt-1); s=i/(ns-1); s2=s*(1-.2*math.sin(t*math.pi)**.8*s); f=s2*(ns-1); k=min(int(f),ns-2); u=f-k; pa=A[k]*(1-u)+A[k+1]*u; pb=Z[k]*(1-u)+Z[k+1]*u; pt=pa*(1-t)+pb*t; pt=pt+np.array([0,-1,.12])*math.sin(t*math.pi)*(.12+.13*dp*s2**1.1)*.62; P.append(pt); U.append(((q+t)/5,s2)); b.append((B[q],B[q+1])); w.append((1-t,t))
        for i in range(ns-1):
            for j in range(nt-1): a=o+i*nt+j; F+=[[a,a+1,a+nt],[a+1,a+nt+1,a+nt]]
    b=np.array(b); w=np.array(w,float) # near the arm the skin belongs to the arm
    P=np.array(P,np.float32);F=np.array(F,np.int32);U=np.array(U,np.float32);N=normals(P,F); M=dict(p=P,n=N,uv=U,i=F,b=b,w=w)
    T=[]; add=lambda K,rad,bo,n=16,q=9,c0=0xc9821c,c1=0xffe7a8: T.append((*tube(spline(K,n),rad,q),bo,c0,c1))
    kn=lambda r0,r1,j=3: (lambda t: r0+(r1-r0)*t+r0*.22*abs(math.cos(t*math.pi*j))**14)
    add([(-.5,-.35,.1),S0,(1.8,1.25,.75),E],lambda t:.62-.24*t+.12*math.sin(t*math.pi)+.1*(t>.92),1,22,12); add([E,(5.3,3.05,.15),Wr],lambda t:.42-.12*t+.1*math.sin(t*math.pi)**2+.08*(t<.08),2,18,11)
    for i in range(4): add(R[i],kn(.25,.05),3+i,18,8)
    add(R[4],kn(.2,.04,2),7,14,8); add([Wr,(7.1,4.3,-1.6),(7.7,4.9,-2.6),(8.5,4.7,-3.3)],lambda t:.23*(1-t)**.7+.01,2,12,8,0x6a3a10,0xfff2d0); add([E,(3.4,2.7,.6),(3.8,3.2,-.1)],lambda t:.2*(1-t)**.7+.01,2,9,7,0x6a3a10,0xfff2d0)
    V=[];G=[];C=[];bb=[];UV=[];o=0
    for v,f,t,bo,c0,c1 in T: V.append(v);G.append(f+o);C.append(mix(srgb(c0),srgb(c1),t));bb+=[bo]*len(v);o+=len(v)
    V=np.concatenate(V);G=np.concatenate(G); N=normals(V,G); K=dict(p=V,n=N,c=np.concatenate(C).astype(np.float32),i=G,b=np.stack([bb,bb],1),w=np.tile([1.,0.],(len(V),1))); return M,K
def wingtex(n=512): # skin of the wings: five panels side by side
    from scipy.ndimage import gaussian_filter
    W=n*2; y,x=np.mgrid[0:n,0:W]; s=y/n; t=(x/W*5)%1; pn=np.floor(x/W*5); r=np.random.default_rng(6); H=np.zeros((n,W)); base=np.stack([x/W*9,s*4,pn*0],2).reshape(-1,3)
    for q in range(5): # veins that leave the bones and split
        for k in range(16):
            for side in (0,1):
                y0=.06+k/16*.92; X=side*1.; Y=y0; a=(.55 if side==0 else math.pi-.55)+r.normal()*.15; wd=2.3
                for st in range(70):
                    X+=math.cos(a)*.0085; Y+=math.sin(a)*.0062; a+=r.normal()*.09; wd*=.977
                    if not(0<=X<1 and 0<=Y<1): break
                    cx,cy=(q+X)/5*W,Y*n; x0,x1,yy0,yy1=int(cx-4),int(cx+5),int(cy-4),int(cy+5)
                    if x0<0 or yy0<0 or x1>W or yy1>n: continue
                    g=np.exp(-(((x[yy0:yy1,x0:x1]-cx)**2+(y[yy0:yy1,x0:x1]-cy)**2)/(wd*wd*.6))); H[yy0:yy1,x0:x1]=np.maximum(H[yy0:yy1,x0:x1],g*min(1,wd/1.6))
    wr=noise(np.stack([t*22,s*2.4,pn*3.1],2).reshape(-1,3),1.,3,2).reshape(n,W); fine=noise(np.stack([x/W*70,s*40,pn],2).reshape(-1,3),1.,2,3).reshape(n,W); h=gaussian_filter(H,.8)*1.0+wr*.75+fine*.14; gx=np.gradient(h,axis=1)*2.6; gy=np.gradient(h,axis=0)*2.6; nz=1/np.sqrt(gx*gx+gy*gy+1); N=np.stack([-gx*nz,gy*nz,nz],2)
    edge=np.clip((s-.72)/.28,0,1)**1.6; rb=np.clip(1-np.minimum(t,1-t)/.12,0,1)**2; c=mix(srgb(0x2c0a5e),srgb(0x8a34dc),np.clip(.35+s*.55+wr*.35,0,1)); c=mix(c,srgb(0xe07ae8),H*.55); c=mix(c,srgb(0xf0a030),np.clip(edge*.85+rb*.35,0,1)); c=c*(.8+.25*fine[...,None]); return N,np.clip(c,0,1)
