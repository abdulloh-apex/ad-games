from trees import *
sp=sys.argv[1]; Q=float(sys.argv[2]) if len(sys.argv)>2 else 1
CFG={'spruce':dict(n=4,cell=(512,1024),wh=(9,18)),'snowspruce':dict(n=4,cell=(512,1024),wh=(9,18)),'beech':dict(n=2,cell=(1024,1024),wh=(15,15)),'blossom':dict(n=2,cell=(1024,1024),wh=(11.8,11.8)),'autumn':dict(n=2,cell=(1024,1024),wh=(15,15)),'city':dict(n=2,cell=(1024,1024),wh=(10,10)),'bush':dict(n=4,cell=(512,512),wh=(3,3))}[sp]
COL={'spruce':[(0,(.018,.036,.014)),(.6,(.034,.062,.022)),(1,(.062,.098,.030))],'snowspruce':[(0,(.018,.032,.018)),(.6,(.028,.048,.026)),(1,(.045,.066,.034))],'beech':[(0,(.040,.090,.012)),(.55,(.082,.165,.020)),(1,(.170,.260,.036))],'blossom':[(0,(.62,.22,.38)),(.45,(.82,.46,.61)),(1,(.97,.80,.86))],'autumn':[(0,(.36,.10,.012)),(.5,(.55,.20,.020)),(1,(.68,.38,.045))],'city':[(0,(.036,.085,.014)),(.55,(.070,.140,.022)),(1,(.140,.220,.040))],'bush':[(0,(.030,.068,.012)),(.55,(.062,.125,.018)),(1,(.125,.200,.032))]}[sp]
snow=1 if sp.startswith('snow') else 0; con=sp in('spruce','snowspruce'); W,H=CFG['cell']; w,h=CFG['wh']; A=[];B=[];info={'n':CFG['n'],'w':w,'h':h,'near':{}}; near={}
SEED={'spruce':3,'snowspruce':3,'beech':17,'blossom':29,'autumn':17,'city':41,'bush':53}[sp]
for v in range(CFG['n']):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=setup(int(40*Q)); rng=np.random.default_rng(SEED+v*7); lm=leafmat('leaf',COL,.42 if not con else .22,snow); bm=barkmat((.028,.020,.015),(.115,.090,.070)) if sp!='blossom' else barkmat((.022,.016,.015),(.085,.062,.055)); em=emit(0)
    if con:
        HH=[17,14.5,16,11.5][v]; T,L1,L2=spruce(rng,HH,[7.2,6.2,5.4,5.6][v],[.05,.04,.10,.02][v],[-.4,-.3,-.55,-.2][v]); T.root=1; vt,ft,_,_=tubes([T],12); mesh('t',vt,ft,bm,smooth=True); vt,ft,_,_=tubes(L1,5,2); mesh('b',vt,ft,bm)
        P=[];D=[];S=[];C=[]
        for c in L2:
            l=c.L; k=max(1,int(round(l/.20)))
            for j in range(k): p,d,_=at(c,j/k); P.append(p);D.append(d);S.append(.30 if j<k-1 else .27);C.append(c.u*.55+.3*L1[c.pa].t+rng.normal()*.10)
        for b in L1:
            k=int(b.L/.2)+1
            for j in range(k):
                p,d,_=at(b,.15+.85*j/k); P.append(p);D.append(d);S.append(.33);C.append(.3+.5*j/k+rng.normal()*.1)
        p,d,_=at(T,.93)
        for j in range(12): p,d,_=at(T,.9+.1*j/12); a=j*2.4; P.append(p);D.append(nz(d*1.1+side(d,a)*.7));S.append(.26);C.append(.8)
        P,D,S,C=map(np.array,(P,D,S,C)); X,Y,Z=frame(D,rng,.35); sv,sf=needles(rng); vv,ff=place(sv,sf,P,X,Y,Z,S*1.12); mesh('n',vv,ff,lm,col=np.repeat(C,len(sv))); cz=HH*.42
    else:
        if sp=='bush': HH=[2.2,1.7,2.4,1.5][v]; T,L1,L2,L3=broad(rng,HH,[2.7,2.8,2.2,2.6][v],.06,13,lev=3)
        elif sp=='blossom': HH=[8.6,7.8][v]; T,L1,L2,L3=broad(rng,HH,[9.6,9.4][v],.18,19,low=.4)
        elif sp=='city': HH=[8.6,7.6][v]; T,L1,L2,L3=broad(rng,HH,[6.4,6.0][v],.28,19)
        else: HH=[14.2,12.6][v]; T,L1,L2,L3=broad(rng,HH,[11.6,11.2][v],.16,25)
        T.root=1; vt,ft,_,_=tubes([T],12); mesh('t',vt,ft,bm,smooth=True); vt,ft,_,_=tubes(L1,7); mesh('b',vt,ft,bm); vt,ft,_,_=tubes(L2,4,2); mesh('b2',vt,ft,bm)
        P=[];D=[];S=[];C=[]; n={'blossom':22,'bush':9}.get(sp,12)
        for c in L3:
            tn=rng.random()
            for j in range(n): p,d,_=at(c,min(.999,(j+rng.random())/n)); P.append(p+rng.normal(size=3)*(.035 if sp=='blossom' else .02)); D.append(nz(d*.5+side(d,rng.random()*6.3)*1.0-UP*.15)); S.append(rng.uniform(.75,1.25)*{'blossom':.075,'bush':.075,'city':.12}.get(sp,.135)); C.append(tn*.5+rng.random()*.5)
        P,D,S,C=map(np.array,(P,D,S,C)); X,Y,Z=frame(D,rng,.8 if sp!='blossom' else 3.); sv,sf=LEAF
        if sp=='blossom': sv=sv*np.array([1.5,1,1.6])
        vv,ff=place(sv,sf,P,X,Y,Z,S); mesh('n',vv,ff,lm,col=np.repeat(C,len(sv))); cz=HH*.55
    print(sp,v,'leaves',len(P),'tris',len(ff),flush=True)
    a=pic(f'/tmp/{sp}{v}c.png',w,h,W,H,(0,-60,h/2-.02*h),(math.pi/2,0,0)); q=pic(f'/tmp/{sp}{v}n.png',w,h,W,H,(0,-60,h/2-.02*h),(math.pi/2,0,0),6,em)
    al=np.clip(a[...,3],0,1); c=a[...,:3]; nn=q[...,:3]*2-1; nn=np.stack([nn[...,0],nn[...,2],-nn[...,1]],2); yy,xx=np.mgrid[0:H,0:W]; px=(xx/W-.5)*w; pz=(1-yy/H)*h-.02*h; rx=px/(w*.40); ry=(pz-cz)/(h*.44)
    if con: puff=nz(np.dstack([rx*1.15/np.maximum(.25,1-pz/HH*.8),.28+0*rx,np.sqrt(np.clip(1-rx*rx,.05,1))]))
    else: puff=nz(np.dstack([rx,ry*.9+.12,np.sqrt(np.clip(1.1-rx*rx-ry*ry,.04,1))]))
    nn=nz(nz(nn)*.45+puff*.75); A.append(np.dstack([c,al])); B.append(nn*.5+.5)
    # the light model for close by: trunk, big branches, and cards with a real picture of a branch on them
    if v<2:
        if con: tv=tubes([T],9); bv=tubes([b for b in L1 if b.L>1.2],3,3); cards=[(b.P,b.L) for b in L1]
        else: tv=tubes([T],10); bv=tubes(L1,5,2); cards=[(c.P,c.L) for c in L2]
        near[v]=(tv,bv,cards,cz,HH)
A=np.concatenate(A,1); B=np.concatenate(B,1); g={'blossom':1.0}.get(sp,1.15); save(sp,A[...,:3],A[...,3],B,g)
# the branch pictures
import pickle; pickle.dump({k:(x[0],x[1],[(np.asarray(p),l) for p,l in x[2]],x[3],x[4]) for k,x in near.items()},open(OUT+sp+'.pkl','wb')); json.dump(info,open(OUT+sp+'.json','w'))
