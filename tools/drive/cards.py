# grass, dry grass, flowers and ferns: real blades, pictured from the side; and the forest floor and meadow from above
from trees import *
from scipy.ndimage import gaussian_filter as G
W=sys.argv[1]; rng=np.random.default_rng(8)
def blades(n,x0,x1,y0,y1,h0,h1,w,bend,seg=4,wrap=0,lean=None):
    b=np.stack([rng.uniform(x0,x1,n),rng.uniform(y0,y1,n)],1); a=rng.random(n)*6.283; h=rng.uniform(h0,h1,n)*rng.uniform(.6,1,n); bd=rng.uniform(.15,1,n)*bend*h; V=[];F=[]; t=np.linspace(0,1,seg+1); dx=np.cos(a);dy=np.sin(a); tw=a+1.57+rng.normal(size=n)*.5
    if lean is not None: dx=dx+lean[0];dy=dy+lean[1]
    for i,k in enumerate(t):
        px=b[:,0]+dx*bd*k**2;py=b[:,1]+dy*bd*k**2;pz=h*(k-.32*(bd/h)*k**2.2); ww=w*(1-k**1.6)*.5+.0002; V.append(np.stack([np.stack([px-np.cos(tw)*ww,py-np.sin(tw)*ww,pz],1),np.stack([px+np.cos(tw)*ww,py+np.sin(tw)*ww,pz],1)],1))
    V=np.stack(V,1).reshape(n,-1,3); f=[]
    for i in range(seg): q=i*2; f+=[(q,q+1,q+3),(q,q+3,q+2)]
    f=np.array(f); m=V.shape[1]; C=np.repeat(rng.random(n),m)*.75+np.tile(np.repeat(t,2),n)*.25
    return V.reshape(-1,3),(f[None]+np.arange(n)[:,None,None]*m).reshape(-1,3),C
GR=[(0,(.040,.075,.012)),(.5,(.085,.140,.022)),(1,(.190,.230,.055))]; DRY=[(0,(.16,.11,.05)),(.5,(.30,.22,.11)),(1,(.48,.38,.22))]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=setup(48)
if W in('grass','dry','fern','flower'):
    ims=[]
    for v in range(2):
        for o in list(bpy.data.objects): bpy.data.objects.remove(o)
        if W=='fern':
            P=[];D=[];S=[];C=[];ts=[]
            for k in range(15):
                a=k*2.4; b=curve(rng,np.array([0,0,.0]),np.array([math.cos(a)*.6,math.sin(a)*.6,1.0]),rng.uniform(.55,.85),9,.03,-1.3,.004,.001); ts.append(b)
                for j in range(34): u=.12+.88*j/34; p,d,_=at(b,u); s=1 if j%2 else -1; P.append(p);D.append(nz(np.cross(d,UP)*s+d*.45));S.append(.20*math.sin(math.pi*min(1,u*1.0+.12))**.8+.015);C.append(rng.random()*.6+u*.3)
            P,D,S,C=map(np.array,(P,D,S,C)); X,Y,Z=frame(D,rng,.2); sv,sf=LEAF; vv,ff=place(sv*np.array([.62,1,1]),sf,P,X,Y,Z,S); mesh('n',vv,ff,leafmat('l',[(0,(.035,.075,.012)),(.5,(.070,.135,.020)),(1,(.13,.21,.035))],.4),col=np.repeat(C,7))
        else:
            v1,f1,c1=blades(520 if W!='dry' else 300,-.62,.62,-.12,.12,.14 if W!='dry' else .2,.46 if W!='dry' else .62,.007 if W!='dry' else .0045,.75); mesh('g',v1,f1,leafmat('l',GR if W!='dry' else DRY,.4),col=c1)
            if W!='dry': v1,f1,c1=blades(90,-.6,.6,-.1,.1,.2,.55,.003,.5); mesh('g2',v1,f1,leafmat('l2',DRY,.4),col=c1)
            if W=='flower':
                for q,(cc,n) in enumerate((((.80,.80,.78),24),((.72,.42,.03),16),((.42,.20,.60),12))):
                    ps=np.stack([rng.uniform(-.55,.55,n),rng.uniform(-.1,.1,n),rng.uniform(.28,.52,n)],1); P=[];D=[]
                    for p in ps:
                        for j in range(9): a=j*.698; P.append(p);D.append((math.cos(a),math.sin(a)*.8,.35+math.sin(a)*.4))
                    P=np.array(P);D=nz(np.array(D)); X,Y,Z=frame(D,rng,.1); vv,ff=place(LEAF[0],LEAF[1],P,X,Y,Z,np.full(len(P),.030)); mesh('f',vv,ff,leafmat('f',[(0,cc),(1,cc)],.3),col=np.zeros(len(vv))); st=[curve(rng,p*np.array([1,1,0]),UP,p[2],3,.03,0,.0015,.001) for p in ps]; vt,ft,_,_=tubes(st,3); mesh('s',vt,ft,leafmat('s',GR,.3),col=np.zeros(len(vt)))
        w=1.5; a=pic(f'/tmp/{W}{v}.png',w,w/2,512,256,(0,-8,w/4-.01),(math.pi/2,0,0)); al=np.clip(a[...,3],0,1); ims.append(np.dstack([a[...,:3],al]))
    A=np.concatenate(ims,0); c=bleed(A[...,:3],A[...,3]); Image.fromarray((np.dstack([np.clip(c*1.15,0,1)**(1/2.2),A[...,3]])*255+.5).astype('u1')).save(OUT+W+'_k.webp',quality=88,method=6,exact=True)
else: # tiles seen from straight above, 2.4 m; things near the edge are there twice so that the tile repeats
    Z0=2.4; M=.35
    def tilexy(n): return rng.uniform(0,Z0,(n,2))
    def wrap(v,f,c,k): # copies for the eight neighbours
        c0=v.reshape(-1,k,3).mean(1); V=[];F=[];C=[];o=0; ff=f.reshape(-1,f.shape[0]//(len(v)//k),3)-np.arange(len(v)//k)[:,None,None]*k; fc=ff[0]
        for i in(-1,0,1):
            for j in(-1,0,1):
                p=c0+np.array([i*Z0,j*Z0,0]); m=(p[:,0]>-M)&(p[:,0]<Z0+M)&(p[:,1]>-M)&(p[:,1]<Z0+M); q=np.nonzero(m)[0]; 
                if len(q)==0: continue
                V.append((v.reshape(-1,k,3)[q]+np.array([i*Z0,j*Z0,0])).reshape(-1,3)); F.append((fc[None]+(np.arange(len(q))*k)[:,None,None]+o).reshape(-1,3)); C.append(c.reshape(-1,k)[q].ravel()); o+=len(q)*k
        return np.concatenate(V),np.concatenate(F),np.concatenate(C)
    sys.path.insert(0,'/root/gen'); av=sys.argv; sys.argv=['x']; from tex import tile_noise; sys.argv=av
    hf=tile_noise(256,4,rng,5); 
    def ground(col1,col2,amp):
        n=256; y,x=np.mgrid[0:n+1,0:n+1]; h=np.pad(hf,((0,1),(0,1)),'wrap'); v=np.stack([x/n*Z0,y/n*Z0,h*amp],2).reshape(-1,3); i=(np.arange(n)[:,None]*(n+1)+np.arange(n)).ravel(); f=np.concatenate([np.stack([i,i+1,i+n+2],1),np.stack([i,i+n+2,i+n+1],1)]); mesh('g',v,f,leafmat('soil',[(0,col1),(1,col2)],0),col=np.clip(np.pad(tile_noise(256,16,rng,4),((0,1),(0,1)),'wrap')*2-.5,0,1).ravel())
    if W=='meadow':
        ground((.030,.022,.014),(.075,.058,.036),.02); dn=hf
        v,f,c=blades(52000,0,Z0,0,Z0,.035,.11,.0052,1.1,3); k=8; cx=v.reshape(-1,k,3)[:,0,:2]; d=hf[(cx[:,1]/Z0*255).astype(int).clip(0,255),(cx[:,0]/Z0*255).astype(int).clip(0,255)]; kp=rng.random(len(cx))<np.clip((d-.30)*4,.12,1); v=v.reshape(-1,k,3)[kp].reshape(-1,3); c=c.reshape(-1,k)[kp].ravel(); f=(f.reshape(-1,6,3)[:1]+np.arange(kp.sum())[:,None,None]*k).reshape(-1,3); v,f,c=wrap(v,f,c,k); mesh('a',v,f,leafmat('l',[(0,(.045,.080,.014)),(.5,(.080,.125,.022)),(1,(.165,.195,.050))],.35),col=c)
        v,f,c=blades(5200,0,Z0,0,Z0,.05,.12,.004,1.4,3); v,f,c=wrap(v,f,c,k); mesh('b',v,f,leafmat('d',DRY,.3),col=c)
        P=np.concatenate([tilexy(2600)*1.,np.full((2600,1),.03)],1); cl=tilexy(60); P[:,:2]=(cl[rng.integers(0,60,2600)]+rng.normal(size=(2600,2))*.09)%Z0; a=rng.random(2600)*6.28; D=nz(np.stack([np.cos(a),np.sin(a),np.full(2600,.2)],1)); X,Y,Z=frame(D,rng,.3); vv,ff=place(LEAF[0],LEAF[1],P,X,Y,Z,rng.uniform(.018,.04,2600)); v,f,c=wrap(vv,ff,np.repeat(rng.random(2600),7),7); mesh('c',v,f,leafmat('cl',GR,.3),col=c)
    else: # forest floor
        ground((.020,.014,.009),(.060,.042,.026),.03)
        for n,z,cols,s in ((5200,.012,[(0,(.055,.030,.014)),(.5,(.125,.070,.030)),(1,(.225,.135,.060))],(.05,.11)),(3600,.03,[(0,(.10,.055,.022)),(.5,(.20,.115,.045)),(1,(.32,.205,.085))],(.05,.11)),(700,.045,[(0,(.30,.12,.025)),(1,(.42,.25,.06))],(.05,.10)),(900,.03,GR,(.03,.07))):
            P=np.concatenate([tilexy(n),rng.uniform(0,z,(n,1))+hf[rng.integers(0,255,n),rng.integers(0,255,n)][:,None]*.03],1); a=rng.random(n)*6.28; D=nz(np.stack([np.cos(a),np.sin(a),rng.normal(size=n)*.35],1)); X,Y,Z=frame(D,rng,.45); q=LEAF[0]*np.array([1.15,1,2.2]); vv,ff=place(q,LEAF[1],P,X,Y,Z,rng.uniform(*s,n)); v,f,c=wrap(vv,ff,np.repeat(rng.random(n),7),7); mesh('l',v,f,leafmat('l',cols,.2),col=c)
        n=420; P=np.concatenate([tilexy(n),np.full((n,1),.035)],1); a=rng.random(n)*6.28; D=nz(np.stack([np.cos(a),np.sin(a),rng.normal(size=n)*.08],1)); X,Y,Z=frame(D,rng,.1); bx=np.array([[-1,0,0],[1,0,0],[0,0,1],[-.6,1,0],[.6,1,0],[0,1,.6]],float)*np.array([.0035,1,.005]); bf=np.array([[0,1,2],[0,2,5],[0,5,3],[1,4,5],[1,5,2]]); L=rng.uniform(.05,.34,n); vv=np.concatenate([(bx[:,0,None]*X[i]+bx[:,2,None]*Z[i]+bx[:,1,None]*Y[i]*L[i]+P[i]) for i in range(n)]); ff=(bf[None]+np.arange(n)[:,None,None]*6).reshape(-1,3); v,f,c=wrap(vv,ff,np.repeat(rng.random(n),6),6); mesh('tw',v,f,leafmat('tw',[(0,(.035,.024,.016)),(1,(.12,.088,.060))],0),col=c)
        v,f,c=blades(9000,0,Z0,0,Z0,.02,.05,.004,1.,3); k=8; b=v.reshape(-1,k,3); d=hf[(b[:,0,1]/Z0*255).astype(int).clip(0,255),(b[:,0,0]/Z0*255).astype(int).clip(0,255)]; kp=d>.56; v=b[kp].reshape(-1,3); c=c.reshape(-1,k)[kp].ravel(); f=(f.reshape(-1,6,3)[:1]+np.arange(kp.sum())[:,None,None]*k).reshape(-1,3); v,f,c=wrap(v,f,c,k); mesh('ms',v,f,leafmat('ms',[(0,(.045,.075,.012)),(1,(.11,.15,.03))],.3),col=c)
    sc.render.film_transparent=False; sc.cycles.samples=56; N=1024; a=pic(f'/tmp/{W}.png',Z0,Z0,N,N,(Z0/2,Z0/2,10),(0,0,0)); 
    zm=emit(0); nt=zm.node_tree; g=nt.nodes['Geometry'] if 'Geometry' in nt.nodes else [n for n in nt.nodes if n.type=='NEW_GEOMETRY'][0]; n_=pic(f'/tmp/{W}n.png',Z0,Z0,N,N,(Z0/2,Z0/2,10),(0,0,0),12,zm); nn=n_[...,:3]*2-1; nn[nn[...,2]<0]*=-1; nn[...,2]+=.55; nn=nz(nn); L=a[...,:3].mean(2); T='/root/tex/'; Image.fromarray((np.clip(a[...,:3]*1.1,0,1)**(1/2.2)*255).astype('u1')).save(T+W+'_c.webp',quality=86,method=6); Image.fromarray((np.dstack([nn[...,0]*.5+.5,nn[...,1]*.5+.5,np.clip(L/np.percentile(L,99),0,1)])*255).astype('u1')).save(T+W+'_n.webp',quality=86,method=6)
print(W,'ok')
