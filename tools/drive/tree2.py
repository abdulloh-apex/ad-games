from trees import *
import pickle
sp=sys.argv[1]; src=open('/root/bl/tree1.py').read(); ns={}
i=src.index("COL={"); j=src.index("snow=1 if"); exec("sp='%s'\n"%sp+src[i:j].replace("}[sp]","}[sp]"),ns); COL=ns['COL']; snow=1 if sp.startswith('snow') else 0; con=sp in('spruce','snowspruce')
bpy.ops.wm.read_factory_settings(use_empty=True); sc=setup(40); lm=leafmat('leaf',COL,.3,snow*.9); bm=barkmat((.028,.020,.015),(.115,.090,.070)); em=emit(0); N=512; LC=2.7 if con else 2.0; IM=[];NM=[]
for v in range(2):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    rng=np.random.default_rng(100+v); P=[];D=[];S=[];C=[]; X0=np.array([0,1.,0])
    B=curve(rng,np.zeros(3),X0,LC*(.93 if con else .80),8,.03,0,.02 if con else .016,.004); ts=[B]
    if con:
        for j in range(34):
            u=.03+.97*(j+rng.random())/34; p,d,_=at(B,u); s=1 if j%2 else -1; q=nz(d*.72+np.array([s*.85,0,rng.normal()*.12])); c=curve(rng,p,q,(1.06*(1-u*.78)+.12)*rng.uniform(.75,1.15),4,.06,-.05,.006,.002); ts.append(c); k=int(c.L/.13)+1
            for m in range(k): p,d,_=at(c,m/k); P.append(p);D.append(d);S.append(.30);C.append(u*.5+m/k*.4+rng.normal()*.1)
        k=14
        for m in range(k): p,d,_=at(B,.2+.8*m/k); P.append(p);D.append(d);S.append(.32);C.append(.6)
        P,D,S,C=map(np.array,(P,D,S,C)); X,Y,Z=frame(D,rng,.35); sv,sf=needles(rng)
    else:
        for j in range(20):
            u=.10+.90*(j+rng.random())/20; p,d,_=at(B,u); s=1 if j%2 else -1; q=nz(d*.6+np.array([s*.8,0,rng.normal()*.35])); c=curve(rng,p,q,(.70*(1-u*.62)+.10)*rng.uniform(.7,1.15),4,.12,0,.006,.002); ts.append(c); tn=rng.random()
            n={'blossom':84,'bush':22}.get(sp,30)
            for m in range(n): p,d,_=at(c,min(.999,(.1+.9*rng.random()))); P.append(p+rng.normal(size=3)*(.055 if sp=='blossom' else .03)); D.append(nz(d*.5+side(d,rng.random()*6.3))); S.append(rng.uniform(.75,1.25)*{'blossom':.075,'bush':.085,'city':.12}.get(sp,.135)); C.append(tn*.5+rng.random()*.5)
        P,D,S,C=map(np.array,(P,D,S,C)); X,Y,Z=frame(D,rng,1.2 if sp!='blossom' else 3.); sv,sf=LEAF
        if sp=='blossom': sv=sv*np.array([1.5,1,1.6])
    vv,ff=place(sv,sf,P,X,Y,Z,S); mesh('n',vv,ff,lm,col=np.repeat(C,len(sv))); vt,ft,_,_=tubes(ts,5); mesh('b',vt,ft,bm)
    a=pic(f'/tmp/{sp}k{v}.png',LC,LC,N,N,(0,LC/2,20),(0,0,0)); al=np.clip(a[...,3],0,1); IM.append(np.dstack([a[...,:3],al]))
E_=np.minimum(np.arange(N),N-1-np.arange(N)); E_=np.clip(E_/10,0,1); IM=[np.dstack([q[...,:3],q[...,3]*E_[None]*np.where(np.arange(N)[:,None]<N/2,E_[:,None],1)]) for q in IM]; A=np.concatenate(IM,1); c=bleed(A[...,:3],A[...,3]); g=1.15 if sp!='blossom' else 1; Image.fromarray((np.dstack([np.clip(c*g,0,1)**(1/2.2),A[...,3]])*255+.5).astype('u1')).save(OUT+sp+'_k.webp',quality=88,method=6,exact=True)
# near models
near=pickle.load(open(OUT+sp+'.pkl','rb')); out={}
for v,(tv,bv,cards,cz,HH) in near.items():
    rng=np.random.default_rng(v); V=[];U=[];NN=[];F=[];A=[];o=0
    sz={'bush':.55,'city':.8,'blossom':.95}.get(sp,1.0)
    if not con: # every picture of a branch keeps its true size: long branches get several
        nc=[]
        for p,l in cards:
            k=max(1,int(round(l/(LC*sz*.52)))); b=Br(); b.P=p; b.R=np.zeros(len(p)); b.L=l
            for j in range(k):
                a,d,_=at(b,min(.98,j/k*.95)); e,_,_=at(b,min(.999,(j+1)/k)); d=nz(e-a+rng.normal(size=3)*.35*np.linalg.norm(e-a)*(k>1)); q=min(LC*sz*.95,l/k*1.5+.35); nc.append((np.array([a-d*.12*q,a+d*q*.5,a+d*q*.88]),q))
        cards=nc
    allp=np.concatenate([p for p,_ in cards]); R=np.percentile(np.hypot(allp[:,0],allp[:,1]),95)
    for ci,(P,L) in enumerate(cards):
        if con and L<.5 and ci%2: continue
        n=len(P); idx=np.linspace(0,n-1,4 if con else 2).round().astype(int); Q=P[idx].copy(); m=len(Q); T=nz(np.gradient(Q,axis=0)); wd=(L*.46+.10) if con else min(L*.5+.25,LC*.5*sz); ext=1.06 if con else max(1.15,(L+.25)/L); Q=Q[0]+(Q-Q[0])*ext; cell=rng.integers(0,2)*.5
        if con: planes=[(nz(np.cross(T,UP)),-.30),(None,0)]
        else: a=rng.random()*3.14; s=nz(np.cross(T,UP+.01)); t=np.cross(T,s); planes=[(s*math.cos(a)+t*math.sin(a),0),(-s*math.sin(a)+t*math.cos(a),0)]
        tone=rng.uniform(.72,1.); pn=nz(np.cross(T[0],planes[0][0][0]))
        for pi,(s,sag) in enumerate(planes):
            cols=(-1,0,1) if (con and pi==0) else (-1,1)
            if s is None: s=np.broadcast_to(UP,T.shape); 
            for i in range(m):
                k=.25+.75*min(1,i/(m-1)*2)
                for x in cols:
                    off=s[i]*x*wd*(1 if not(con and pi==1) else .55); q=Q[i]+off+UP*(sag*abs(x)*wd if con and pi==0 else 0)-(UP*wd*.18 if con and pi==1 else 0); V.append(q); U.append((cell+.25+x*.25*(1 if not(con and pi==1) else .8),i/(m-1))); r=np.hypot(q[0],q[1]); 
                    nn=nz(np.array([q[0],q[1],(.45*r+.25) if con else (q[2]-cz)*1.0+.35])) if r>.01 else UP; NN.append(nz(nn+pn*(.55 if pn@nn>0 else -.55))); Rh=R*(max(.12,1-q[2]/HH) if con else 1); A.append(np.clip(.30+.75*(r/max(Rh,.2))**1.2,0,1)*tone)
            w=len(cols)
            for i in range(m-1):
                for x in range(w-1): a0=o+i*w+x; F+= [(a0,a0+1,a0+w+1),(a0,a0+w+1,a0+w)]
            o+=m*w
    out[f'v{v}l']=dict(p=np.array(V),n=np.array(NN),uv=np.array(U),i=np.array(F),c=np.repeat(np.array(A)[:,None],3,1)); a,b=tv,bv; tb=dict(p=np.concatenate([a[0],b[0]]),n=np.concatenate([a[2],b[2]]),uv=np.concatenate([a[3],b[3]]),i=np.concatenate([a[1],b[1]+len(a[0])])); tb['c']=np.repeat(np.clip(.35+.65*np.hypot(tb['p'][:,0],tb['p'][:,1])/R+.4*np.exp(-tb['p'][:,2]),0,1)[:,None],3,1); out[f'v{v}t']=tb; print(sp,v,'leaf tris',len(F),'wood tris',len(tb['i']))
sys.path.insert(0,'/root/work/ad-games/tools/models'); from pack import pack; print(pack(OUT+sp+'.adm',{k:{**d,'p':d['p'][:,[0,2,1]]*[1,1,-1],'n':d['n'][:,[0,2,1]]*[1,1,-1]} for k,d in out.items()}))
