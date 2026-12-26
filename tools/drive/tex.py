# tiling ground materials, made from numbers: every stone, crack and ripple. colour (srgb) + normal(rg) height(b)
import numpy as np, sys
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter as G, zoom
from PIL import Image
N=1024; OUT='/root/tex/'
def tile_noise(N,f,rng,o=5,p=.5,ax=(1,1)):
    s=np.zeros((N,N)); a=1; t=0
    for i in range(o):
        n=(int(f*ax[0]*2**i),int(f*ax[1]*2**i)); 
        if max(n)>N//2: break
        g=rng.random(n); g=np.pad(g,((0,4),(0,4)),'wrap'); y=np.arange(N)*n[0]/N; x=np.arange(N)*n[1]/N; yi=y.astype(int); xi=x.astype(int); fy=(y-yi)[:,None]; fx=(x-xi)[None]; fy=fy*fy*fy*(fy*(fy*6-15)+10); fx=fx*fx*fx*(fx*(fx*6-15)+10)
        A=g[np.ix_(yi,xi)]; B=g[np.ix_(yi,xi+1)]; C=g[np.ix_(yi+1,xi)]; D=g[np.ix_(yi+1,xi+1)]
        s+=a*((A*(1-fx)+B*fx)*(1-fy)+(C*(1-fx)+D*fx)*fy); t+=a; a*=p
    return s/t
def vor(n,rng,k=2,jit=None,asp=1,warp=None):
    P=rng.random((n,2)) if jit is None else jit; Q=np.concatenate([P+np.array([i,j]) for i in(-1,0,1) for j in(-1,0,1)]); idx=np.tile(np.arange(n),9); m=(Q>-.2).all(1)&(Q<1.2).all(1); Q=Q[m]; idx=idx[m]
    y,x=np.mgrid[0:N,0:N]/N; q=np.stack([y.ravel(),x.ravel()],1)
    if warp is not None: q=q+np.stack([warp[0].ravel(),warp[1].ravel()],1)
    d,i=cKDTree(Q).query(q,k=k,workers=-1); return d.reshape(N,N,k),idx[i].reshape(N,N,k),(q-Q[i[:,0]]).reshape(N,N,2)
def norm(h,s): # h in metres/tile-size units
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*N/2*s; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*N/2*s; l=np.sqrt(gx*gx+gy*gy+1); return -gx/l,gy/l
def lin(c): c=np.array(c)/255; return c**2.2
def save(n,c,h,s,ao=None,q=88):
    if ao is not None: c=c*ao[...,None]
    c=np.clip(c,0,1)**(1/2.2); Image.fromarray((c*255+.5).astype('u1')).save(OUT+n+'_c.webp',quality=q,method=6); nx,ny=norm(h,s); hh=(h-np.percentile(h,.5))/(np.percentile(h,99.5)-np.percentile(h,.5)); Image.fromarray(np.stack([np.clip(nx*.5+.5,0,1)*255,np.clip(ny*.5+.5,0,1)*255,np.clip(hh,0,1)*255],2).astype('u1')).save(OUT+n+'_n.webp',quality=90,method=6); print(n)
def cavity(h,r,k): return np.clip(1+(h-G(h,r,mode='wrap'))*k,.25,1.25)
W=sys.argv[1:]
def mix(a,b,t): return a*(1-t[...,None])+b*t[...,None]
if 'asphalt' in W: # 2.4 m
    r=np.random.default_rng(4); d,i,_=vor(52000,r); n=52000; sz=r.random(n)**2; F=d[...,1]-d[...,0]; dome=np.sqrt(np.clip(F*N/7,0,1)); keep=r.random(n)>.22; hh=(.35+.65*r.random(n))[i[...,0]]*keep[i[...,0]]; h=dome*hh; h=G(h,.6,mode='wrap'); macro=tile_noise(N,4,r,5); fine=tile_noise(N,128,r,2)
    pal=np.array([lin(c) for c in((112,110,107),(96,95,94),(126,122,116),(88,87,88),(134,131,127),(104,98,92),(146,143,138))]); c=pal[r.integers(0,7,n)][i[...,0]]*(.8+.4*r.random(n))[i[...,0],None]; tar=lin((58,58,60)); t=np.clip(h*1.7-.25,0,1); c=mix(np.ones((N,N,3))*tar,c,t*(.62+.3*macro)); c*=(.86+.28*macro)[...,None]*(.93+.14*fine)[...,None]; save('asphalt',c,h*.0016+fine*.0002,1,cavity(h,2,.35))
if 'macro' in W: # 16 m of road seen from far: r = cracks and seams, g = patches, b = stains and wear
    r=np.random.default_rng(9); w=[(tile_noise(N,6,r,6)-.5)*.10,(tile_noise(N,6,r,6)-.5)*.10]; d,i,_=vor(26,r,warp=w); F=d[...,1]-d[...,0]; m=tile_noise(N,5,r,3); cr=np.clip(1-F*N/1.5,0,1)*np.clip((m-.46)*9,0,1); w2=[(tile_noise(N,20,r,5)-.5)*.03]*2; d,i,_=vor(700,r,warp=w2); F2=d[...,1]-d[...,0]; al=np.clip((tile_noise(N,3,r,4)-.60)*10,0,1); cr=np.maximum(cr,np.clip(1-F2*N/1.2,0,1)*al*.8); cr=G(cr,.5,mode='wrap')
    p=tile_noise(N,3,r,6); s=tile_noise(N,10,r,6)**1.5; st=np.zeros((N,N)); 
    for k in range(26): y,x=r.integers(0,N,2); R=r.uniform(4,26); yy,xx=np.mgrid[0:N,0:N]; dy=np.minimum(abs(yy-y),N-abs(yy-y)); dx=np.minimum(abs(xx-x),N-abs(xx-x)); st=np.maximum(st,np.clip(1.2-np.hypot(dy*.7,dx)/R,0,1)*r.uniform(.3,1))
    Image.fromarray((np.stack([np.clip(cr*1.3,0,1),np.clip((p-.25)*2,0,1),np.clip(s*.9+st*.7,0,1)],2)*255).astype('u1')).save(OUT+'macro.webp',quality=88,method=6); print('macro')
if 'snow' in W: # 5 m
    r=np.random.default_rng(5); a=tile_noise(N,5,r,7,.48); b=tile_noise(N,8,r,6,.55,(.5,3)); f=tile_noise(N,170,r,2,.6); d,i,_=vor(2600,r); lump=np.sqrt(np.clip((d[...,1]-d[...,0])*N/16,0,1))*(r.random(2600)[i[...,0]]>.82)*np.clip((a-.45)*5,0,1); h=a*.09+np.abs(b-.5)*.05+f*.006+G(lump,1.2,mode='wrap')*.02; c=np.ones((N,N,3))*np.array([.80,.835,.88]); sh=np.clip(.93+(h-G(h,14,mode='wrap'))*7,.72,1.1); c=c*sh[...,None]**np.array([1.25,1.1,.9]); save('snow',c,h/5,1)
if 'rock' in W: # 7 m
    r=np.random.default_rng(12); H=np.zeros((N,N))
    for n,a in((26,1),(120,.42),(700,.17),(4200,.06)):
        w=[(tile_noise(N,7,r,5)-.5)*.6/np.sqrt(n)]*2 if 0 else [(tile_noise(N,7,r,5)-.5)*.7/np.sqrt(n),(tile_noise(N,7,r,5)-.5)*.7/np.sqrt(n)]; d,i,q=vor(n,r,warp=w); g=r.normal(size=(n,2))*1.5; e=r.random(n); pl=(q*g[i[...,0]]).sum(2)*np.sqrt(n)*.55+e[i[...,0]]; F=np.clip((d[...,1]-d[...,0])*np.sqrt(n)*5,0,1); H+=a*(pl*.7+.35*F**.5)
    f=tile_noise(N,40,r,5,.6); H=H*.55+f*.12; m=tile_noise(N,3,r,6); m2=tile_noise(N,9,r,6); s=G(H,1,mode='wrap'); st=tile_noise(N,3,r,6,.55,(5,1)); c=mix(np.ones((N,N,3))*lin((104,101,98)),np.ones((N,N,3))*lin((139,132,122)),np.clip((m-.3)*2.2,0,1)); c=mix(c,np.ones((N,N,3))*lin((78,74,72)),np.clip((st-.5)*3,0,.7)); c=mix(c,np.ones((N,N,3))*lin((118,112,84)),np.clip((m2-.62)*5,0,.55)); c*=(.8+.4*f)[...,None]; ao=np.clip(1+(H-G(H,9,mode='wrap'))*1.1,.35,1.25)*np.clip(1+(H-G(H,2.5,mode='wrap'))*1.4,.5,1.2); save('rock',c,H*.42/7,1,ao)
if 'gravel' in W: # 2 m
    r=np.random.default_rng(21); H=np.zeros((N,N)); C=np.ones((N,N,3))*lin((92,82,70)); pal=np.array([lin(c) for c in((150,143,132),(122,115,106),(168,160,148),(104,98,92),(140,126,108),(90,86,84))]); lvl=tile_noise(N,70,r,3)*.1; H=lvl.copy()
    for n,k,a in((22000,.75,.18),(6500,.6,.42),(1500,.32,.85)):
        w=[(tile_noise(N,60,r,2)-.5)*.006]*2; d,i,_=vor(n,r,warp=w); F=(d[...,1]-d[...,0])*np.sqrt(n)*2.4; z=np.sqrt(np.clip(F-.12,0,1))*a*(.6+.4*r.random(n))[i[...,0]]; on=(r.random(n)<k)[i[...,0]]&(z>0); hh=np.where(on,z+.04,0); up=hh>H; c=pal[r.integers(0,6,n)][i[...,0]]*(.75+.5*r.random(n))[i[...,0],None]; C=np.where(up[...,None],c,C); H=np.maximum(H,hh)
    H=G(H,.7,mode='wrap'); f=tile_noise(N,90,r,3); C*=(.85+.3*f)[...,None]; ao=np.clip(1+(H-G(H,7,mode='wrap'))*1.5,.35,1.2); save('gravel',C,H*.034/2,1,ao)
if 'bark' in W:
    r=np.random.default_rng(31); w=(tile_noise(N,6,r,5)-.5); a=tile_noise(N,4,r,6,.6,(1,7)); d,i,_=vor(420,r,warp=[w*.05,w*.02]); y=np.abs(a-.5)*2; F=np.clip((d[...,1]-d[...,0])*26,0,1); H=y**.6*.7+F*.35+tile_noise(N,50,r,3)*.15; m=tile_noise(N,5,r,5); C=mix(np.ones((N,N,3))*lin((66,54,46)),np.ones((N,N,3))*lin((122,106,92)),np.clip(H*1.1-.3,0,1)); C=mix(C,np.ones((N,N,3))*lin((92,100,62)),np.clip((m-.6)*5,0,.5)); save('bark',C,G(H,.8,mode='wrap')*.03,1,np.clip(1+(H-G(H,6,mode='wrap'))*1.2,.35,1.2))
if 'concrete' in W: # 4 m
    r=np.random.default_rng(41); a=tile_noise(N,4,r,7,.55); f=tile_noise(N,120,r,3); d,i,_=vor(3000,r); pit=np.clip(1-d[...,0]*N/(1+3*r.random(3000))[i[...,0]],0,1)*(r.random(3000)<.5)[i[...,0]]; str_=tile_noise(N,3,r,6,.6,(.7,18)); H=a*.2+f*.08-pit*.5; C=mix(np.ones((N,N,3))*lin((132,130,126)),np.ones((N,N,3))*lin((166,163,157)),np.clip((a-.3)*2.4,0,1)); C*=(1-.38*np.clip((str_-.5)*3,0,1))[...,None]; C*=(1-.4*pit)[...,None]*(.92+.16*f)[...,None]; save('concrete',C,H*.006,1)
if 'stone' in W: # 4 m wall of cut blocks, for the arch bridge
    r=np.random.default_rng(51); C=np.zeros((N,N,3)); H=np.zeros((N,N)); rows=10; f=tile_noise(N,24,r,6,.6); m=tile_noise(N,4,r,6); wy=(tile_noise(N,10,r,4)-.5)*7; wx=(tile_noise(N,10,r,4)-.5)*7; yy,xx=np.mgrid[0:N,0:N].astype(float); yy=(yy+wy)%N; xx=(xx+wx)%N; rh=N/rows; ro=(yy//rh).astype(int); C[:]=lin((96,92,86))
    for k in range(rows):
        e=np.sort(r.random(6)*.6+np.arange(6))/6*N; e=(e+r.random()*N)%N; e.sort(); x=xx; j=np.searchsorted(e,x)%6; l=np.where(j==0,e[-1]-N,e[j-1]); l=np.where((j==0)&(x>e[-1]),e[-1],l); h2=np.where((j==0)&(x>e[-1]),e[0]+N,e[j]); dx=np.minimum(x-l,h2-x); y0=yy-ro*rh; dy=np.minimum(y0,rh-y0); ed=np.minimum(dx,dy); q=ro==k; z=np.clip((ed-3)/7,0,1)**.5; col=np.array([lin(c) for c in((150,144,134),(134,129,121),(162,154,141),(121,117,112),(144,133,118),(155,151,145))])[r.integers(0,6,6)]*(.85+.3*r.random((6,1))); H=np.where(q,z*(.75+.25*r.random(6)[j]),H); C=np.where((q&(ed>4))[...,None],col[j],C)
    H=H+f*.35*np.clip(H*3,0,1); C*=(.72+.56*f)[...,None]*(.8+.4*m)[...,None]; st=tile_noise(N,3,r,6,.6,(.7,14)); C*=(1-.35*np.clip((st-.52)*3,0,1))[...,None]; save('stone',C,G(H,.8,mode='wrap')*.012,1,np.clip(1+(H-G(H,8,mode='wrap'))*.9,.4,1.15))
