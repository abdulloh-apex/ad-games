# the big ones of the Finals: stone giant, whale, ram, hammer and anvil, crown and lance, scrap, paper bird. python3 big.py <folder> [names]
from hard import *; from pack import pack; from PIL import Image; import warnings; warnings.filterwarnings('ignore')
DST=sys.argv[1]; WHO=sys.argv[2].split(',') if len(sys.argv)>2 else 'golem,forge,whale,ram,crown,junk'.split(','); T0=time.time(); say=lambda *a: print(round(time.time()-T0),*a,flush=True)
def stonecol(moss=.0,base=0x8f887c): # rock: light edges, dark cracks, moss on top
    def f(W,F,N,P,dome,tone,cav):
        n=noise(W,.55,4,3); g=mix(srgb(0x5f584e),srgb(0xaaa190),np.clip(.5+n*.55,0,1)); g=mix(g,srgb(0xd8cdb6),np.clip(cav/.05,0,1)*.7); lo=np.clip(-cav/.07,0,1); g=mix(g,srgb(0x201a16),lo*.85); g=mix(g,srgb(0xffa030),np.clip(1-P[:,0]/.05,0,1)*(P[:,0]<.05)); m=np.clip((N[:,1]-.35)*2.2+noise(W,1.1,3,9)*1.1-(1-moss)*1.6,0,1)*(P[:,0]>.05); g=mix(g,mix(srgb(0x3f5a24),srgb(0x86a548),np.clip(.5+noise(W,3.,2,4),0,1)),m)
        return g.astype(np.float32),np.stack([np.clip(1-lo*.7,0,1),np.clip(.95-.12*np.clip(cav/.05,0,1),0,1),np.zeros(len(W))],1).astype(np.float32)
    return f
def crack(V,scale,seed,w=.09): # long cracks: borders of big cells
    r=np.random.default_rng(seed); s=seeds(V,np.full(len(V),scale,np.float32),seed); d,_=cKDTree(V[s]).query(V+noise(V,1.2/scale*2,3,seed)[:,None]*scale*.22,k=2,workers=2); e=(d[:,1]-d[:,0])/scale; return np.clip(1-e/w,0,1)
def rockbody(s,lo,hi,h,col,sc=2.2,amp=.16,seed=1,sm=1):
    V,F=s.mesh(lo,hi,h); V=smooth(V,F,sm); N=normals(V,F); _,P=s.at(V); k=crack(V,sc,seed)*P[:,1]; k2=crack(V,sc*.42,seed+3,.07)*P[:,1]; chip=noise(V,1.5,4,seed); u=-(k**.7)*amp-(k2**.8)*amp*.35+chip*amp*.42; W=V+N*u[:,None].astype(np.float32); N2=normals(W,F); cav=cavity(W,F,N2,7); c,o=col(W,F,N2,P,0,0,cav); return V,W,F,c,o
def baked(name,L,size,dist): # [(part, sculpt result, tris)]
    hi=[];lo=[]
    for n,(V,W,F,c,o),tr in L: hi.append(obj(n+'H',W,F,{'c':c,'o':o})); lo.append(low(n,smooth(W,F,5),F,tr)); say(n,len(F),'->',len(lo[-1].data.polygons))
    unwrap(lo,ang=55); bake(list(zip(hi,lo)),size,name,dist=dist); Image.open(OUT+name+'_n.png').convert('RGB').save(f'{DST}/{name}_n.webp',quality=88,method=6); Image.open(OUT+name+'_c.png').convert('RGB').save(f'{DST}/{name}_c.webp',quality=84,method=6); Image.open(OUT+name+'_o.png').convert('RGB').resize((size//2,size//2)).save(f'{DST}/{name}_o.webp',quality=82,method=6); P={l.name:data(l) for l in lo}; say(name,'file',pack(f'{DST}/{name}.adm',P)); return P
def fistR(s,k=1.):
    s.k=.1; s.m=0; s.box((0,.02,.1),(.7,.58,.56),(0,0,0),.16)
    for i in range(4):
        x=-.54+i*.36; z=[.0,-.07,-.03,.06][i]; s.box((x,.26,-.62+z),(.17,.27,.36),(.12,0,0),.07,k=.03).box((x,-.02,-.92+z),(.165,.3,.14),(-.1,0,0),.06,k=.03).box((x,.5,-.36+z),(.18,.16,.22),(.3,0,0),.06,k=.04)
    s.box((.72,-.28,-.1),(.2,.25,.42),(0,.25,0),.09,k=.04).box((.42,-.42,-.72),(.42,.2,.2),(0,.35,0),.08,k=.04); return s
if 'golem' in WHO:
    reset(); s=S(); s.k=.5; s.p=(.5,1); r=np.random.default_rng(5)
    s.box((0,2.4,1.2),(5.2,3.6,3.0),(0,0,0),.9).box((0,5.2,.6),(5.8,1.7,3.1),(.05,0,0),.6,k=.25).box((3.4,8.6,.7),(3.9,2.4,3.2),(-.12,.12,-.1),.7,k=.3).box((0,8.9,1.4),(3.4,2.1,2.8),(0,0,0),.7,k=.3).box((0,10.9,.4),(2.5,1.4,2.2),(0,0,0),.6,k=.3)
    s.box((2.9,5.4,-2.5),(2.0,1.1,.7),(.1,.1,.06),.35,k=.12).box((2.5,3.4,-2.3),(1.8,.8,.7),(.05,.1,.04),.3,k=.12).box((2.3,1.7,-2.2),(1.7,.7,.7),(0,.1,0),.3,k=.12) # belly plates
    s.box((8.4,9.7,.6),(2.9,2.5,2.9),(.1,.1,-.32),.8,k=.3).box((8.9,11.5,.7),(2.1,1.1,2.2),(0,.2,-.4),.45,k=.2).box((9.9,8.0,.5),(1.8,1.3,2.0),(0,0,-.2),.5,k=.25)
    for a,b,q in (((8.2,12.0,1.2),(8.9,14.2,1.6),.75),((9.8,11.4,1.6),(11.4,13.0,2.2),.6),((7.0,11.8,2.2),(7.2,13.4,3.0),.55)): s.cone(a,b,q,.12,k=.15)
    s.box((0,14.4,-.5),(2.9,3.0,2.8),(0,0,0),.8,m=0,k=.3).box((0,16.6,-.3),(2.6,1.1,2.4),(0,0,0),.6,m=0,k=.3).box((1.5,15.95,-3.0),(1.75,.62,.95),(.15,-.12,.2),.25,k=.12).box((1.95,13.6,-2.8),(.95,.8,.7),(0,-.25,.1),.3,k=.15) # brow, cheeks
    s.box((0,14.3,-3.6),(.62,1.25,.75),(-.18,0,0),.28,m=0,k=.15).box((0,13.2,-3.7),(.85,.42,.6),(0,0,0),.2,m=0,k=.12) # nose
    s.box((1.55,14.75,-3.35),(.92,.46,1.05),(0,0,-.1),.12,op=1,k=.08,p=(.18,1)); s.box((0,12.35,-3.4),(1.75,.2,.8),(0,0,0),.08,op=1,m=0,k=.08,p=(.18,1)); s.box((0,11.75,-2.5),(2.35,.75,1.3),(-.05,0,0),.3,m=0,k=.12)
    for x,l,z in ((0,2.6,-3.3),(.85,2.1,-3.2),(1.7,1.6,-2.8),(2.4,1.1,-2.0)): s.box((x,11.5-l*.55,z),(.42,l*.62,.4),(-.1,0,x*.06),.14,k=.08,m=1 if x else 0) # stone beard
    s.box((3.05,14.6,-.2),(.6,1.3,1.1),(0,0,.1),.25,k=.12); 
    for i in range(16): a=r.uniform(-1,1); s.box((r.uniform(.5,7.6),r.uniform(1,10.5),3.2+r.uniform(-.4,.5)),tuple(r.uniform(.6,1.5,3)),tuple(r.uniform(-.5,.5,3)),.25,k=.2)
    s.tor((0,7.2,-2.75),1.95,.42,(math.pi/2,0,0),k=.1,m=0).tor((0,7.2,-3.05),1.7,.17,(math.pi/2,0,0),k=.06,op=1,m=0,p=(0,0)); B=rockbody(s,(-13,-1.5,-5.2),(13,18.4,5.4),.062,stonecol(.62),2.6,.3,1); say('body')
    q=S(); fistR(q); q.box((0,0,1.0),(.62,.62,.42),(0,0,.2),.2,k=.12).box((0,0,1.75),(.7,.7,.46),(0,0,-.12),.22,k=.08).box((0,.02,2.6),(.78,.78,.5),(0,0,.1),.24,k=.08).box((.1,.0,3.35),(.7,.72,.42),(0,0,-.1),.22,k=.08); q.r=[v[:17]+[0] for v in q.r]; HD=rockbody(q,(-1.2,-1.1,-1.5),(1.3,1.1,3.9),.016,stonecol(.25),.62,.075,2); say('hand')
    a=S(); a.k=.3; r=np.random.default_rng(7)
    for i in range(8): a.box((r.uniform(-.12,.12),r.uniform(-.12,.12),.6+i*1.25),tuple(r.uniform(1.15,1.45,2))+(.75,),(r.uniform(-.1,.1),r.uniform(-.1,.1),r.uniform(-.4,.4)),.35,k=.14,m=0)
    A=rockbody(a,(-1.9,-1.9,-.4),(1.9,1.9,10.4),.034,stonecol(.4),1.5,.16,3); P=baked('golem',[('body',B,12000),('hand',HD,3600),('arm',A,2400)],2048,.35)
def ironcol(W,F,N,P,dome,tone,cav): # p0: 0 glow, .2 iron, .5 gold, .8 wood
    p=P[:,0]; n=noise(W,.9,4,2); ir=mix(srgb(0x1c1f27),srgb(0x4a505e),np.clip(.45+n*.4,0,1)); go=mix(srgb(0xa8640c),srgb(0xf2b840),np.clip(.55+n*.4,0,1)); st=np.stack([W[:,0]*3.2,W[:,1]*.22,W[:,2]*3.2],1); wn=noise(st,1.2,3,5); wo=mix(srgb(0x2c150b),srgb(0x8a4c26),np.clip(.5+wn*.6,0,1)); a=np.clip((p-.32)/.06,0,1); b=np.clip((p-.62)/.06,0,1); g=mix(mix(ir,go,a),wo,b); hi=np.clip(cav/.035,0,1); lo=np.clip(-cav/.05,0,1); g=mix(g,mix(srgb(0xb8c2d4),srgb(0xfff0c0),a),hi*.6*(1-b)); g=mix(g,srgb(0x0c0806),lo*.8); gl=np.clip(1-p/.06,0,1); g=mix(g,srgb(0xff7a1e),gl)
    return g.astype(np.float32),np.stack([np.clip(1-lo*.7,0,1),np.clip(.42+.25*np.clip(n,-1,1)-.12*a+.35*b-hi*.1,.15,1),np.clip(.85+.1*a-b*.85-gl,0,1)],1).astype(np.float32)
def metalbody(s,lo,hi,h,dent=.05,f=1.1,seed=3):
    V,F=s.mesh(lo,hi,h); V=smooth(V,F,1); N=normals(V,F); _,P=s.at(V); R=np.full(len(V),.62,np.float32); q=seeds(V,R,seed); d,_=cKDTree(V[q]).query(V,k=1,workers=2); u=-np.clip(1-(d/.42)**2,0,1)*dent*(P[:,0]<.62)-np.abs(noise(V*[3,.25,3],1.3,3,4))*.05*(P[:,0]>=.62)+noise(V,2.5,3,8)*dent*.25; W=V+N*u[:,None].astype(np.float32); N2=normals(W,F); cav=cavity(W,F,N2,6); c,o=ironcol(W,F,N2,P,0,0,cav); return V,W,F,c,o
if 'forge' in WHO:
    reset(); s=S(); s.k=.08; s.m=0; I,G,WD=(.2,1),(.5,1),(.85,1); s.p=I
    s.box((0,0,0),(2.35,2.35,2.35),rd=.35)
    s.m=1; s.box((2.75,0,0),(.75,2.95,2.95),rd=.35,p=G).box((3.5,0,0),(.42,2.45,2.45),rd=.3,p=I).tor((3.72,0,0),1.35,.16,(0,0,math.pi/2),op=1,k=.05,p=(0,0)).box((1.95,0,0),(.12,2.6,2.6),rd=.1,p=G)
    for y in (-2.3,2.3):
        for z in (-2.3,2.3): s.ell((2.75,y*1.13,z),(.34,.34,.34),k=.05,p=I).ell((2.75,y,z*1.13),(.34,.34,.34),k=.05,p=I)
    s.m=0
    for z in (-1,1):
        s.tor((0,0,z*2.4),1.5,.2,(math.pi/2,0,0),p=G)
        for i in range(8): a=i/8*2*math.pi; s.box((math.cos(a)*1.95,math.sin(a)*1.95,z*2.42),(.2,.07,.16),(0,0,a),.03,op=1,k=.03,p=(0,0))
    s.box((0,2.75,0),(1.5,.5,1.5),rd=.2,p=G).box((0,-2.6,0),(1.6,.35,1.6),rd=.2,p=G)
    s.cone((0,3,0),(0,19.4,0),.74,.62,k=.06,p=WD); 
    for y in (4.2,8.6,18.4): s.tor((0,y,0),.76,.2,(0,0,0),p=G)
    for i in range(16): y=12.6+i*.34; s.tor((0,y,0),.7,.17,(.12,0,0),k=.05,p=(.95,1))
    s.box((0,20,0),(1.0,.62,1.0),(0,.78,0),.3,p=G).cone((0,20.4,0),(0,21.4,0),.6,.08,p=I); HM=metalbody(s,(-4.2,-3.3,-3.3),(4.2,21.8,3.3),.06); say('hammer')
    a=S(); a.k=.35; a.m=0; a.p=I; a.box((.2,2.45,0),(2.9,.62,1.45),rd=.16,k=.1).box((.2,1.75,0),(2.3,.4,1.15),rd=.2).box((.2,1.1,0),(1.2,.7,.9),rd=.25).box((.2,.3,0),(2.3,.34,1.6),rd=.18).cone((-2.4,2.42,0),(-5.3,2.72,0),.78,.12,k=.3).box((2.55,2.42,0),(.7,.62,1.0),rd=.1,k=.1); a.box((1.9,3.05,.6),(.17,.4,.17),rd=.02,op=1,k=.03,p=(.1,1)).box((.2,2.45,-1.5),(2.2,.12,.12),rd=.03,op=1,k=.03,p=(0,0)).box((.2,2.45,1.5),(2.2,.12,.12),rd=.03,op=1,k=.03,p=(0,0)); a.m=0
    for x in (-1.6,2.0):
        for z in (-1.1,1.1): a.ell((x,.66,z),(.22,.16,.22),k=.05,p=G)
    a.box((.2,.72,0),(1.55,.12,1.15),rd=.08,k=.06,p=G); AN=metalbody(a,(-5.7,-.3,-2),(3.8,3.5,2),.026,.03,seed=5); P=baked('forge',[('hammer',HM,8000),('anvil',AN,4200)],2048,.16)
if 'whale' in WHO:
    reset(); s=S(); s.k=.5; s.m=0; s.p=(.45,1)
    s.line([(0,.05,.75,.8),(0,.12,1.9,1.22),(0,.1,3.4,1.4),(0,.05,5.2,1.18),(0,.1,7.2,.74),(0,.16,9.0,.36),(0,.2,10.1,.2)]); s.ell((0,-.16,.9),(.86,.62,.95)).ell((0,.32,.8),(.72,.5,.95)); s.ell((0,-.45,2.4),(1.05,.95,1.9),p=(.95,1))
    s.box((0,-.06,.2),(1.4,.035,1.5),(.05,0,0),.02,op=1,k=.08,p=(.1,1)).ell((0,1.42,5.6),(.1,.42,.5),(-.5,0,0),k=.3)
    for i in range(9): x=-.72+i*.18; s.line([(x,-.42-.3*math.cos(x*1.1),.35,.03),(x*1.15,-1.02-.12*math.cos(x),1.6,.045),(x*1.1,-1.12*math.cos(x*.55),3.4,.03)],op=1,k=.09,p=(.6,1))
    s.m=1; s.ell((.78,.1,1.42),(.13,.1,.15),k=.1,p=(.3,1)); s.line([(.95,-.35,2.4,.34),(1.9,-.75,2.9,.3),(3.0,-1.05,3.9,.2),(3.6,-1.1,4.7,.06)],k=.3)
    for t in (.15,.35,.55,.75): s.ell((1.1+2.4*t,-.45-.62*t,2.25+1.9*t),(.14,.1,.14),k=.1)
    s.line([(.1,.2,10.0,.2),(.95,.24,10.2,.2),(1.7,.26,10.75,.14),(2.1,.26,11.25,.03)],k=.25).line([(.15,.2,10.25,.2),(.95,.24,10.75,.15),(1.7,.26,11.0,.07)],k=.3)
    for i,(z,x,y) in enumerate(((.25,.3,.5),(.5,.42,.62),(.8,.4,.74),(1.1,.5,.78),(.2,.12,.46),(.55,.16,.74),(.95,.2,.86))): s.ell((x,y,z),(.07,.06,.07),k=.06)
    f=flesh(s,(-4,-1.8,-.9),(4,2.2,11.6),.03,9000,wr=.12); f['p']=f['p']*4.0; z=f['p'][:,2]; f['uv']=np.stack([np.arctan2(f['p'][:,0],f['p'][:,1])/6.283+.5,z/46],1); say('whale',len(f['p']),pack(DST+'/whale.adm',{'body':f},{'len':44.}))
if 'ram' in WHO:
    reset(); s=S(); s.k=.22; s.m=0; s.ell((0,.42,-.2),(.42,.46,.5)).cone((0,.3,-.4),(0,-.42,-1.12),.4,.22).ell((0,-.5,-1.2),(.23,.17,.2),k=.12).cone((0,.0,.3),(0,-1.0,1.4),.55,.9); s.m=1; s.line([(.12,.62,-.62,.08),(.36,.56,-.42,.13),(.5,.4,-.1,.1)],k=.1,p=(.9,1)).ell((.33,.32,-.56),(.1,.08,.13),(0,.5,0),k=.05,op=1,p=(0,1)).ell((.13,-.46,-1.36),(.05,.035,.08),(.4,-.4,0),k=.04,op=1,p=(0,1)).ell((.3,.02,-.55),(.16,.26,.3),(.4,.2,0),k=.15); s.box((0,-.6,-1.15),(.3,.018,.3),(-.25,0,0),.01,op=1,k=.03,m=0,p=(0,1)); s.cone((.46,.3,.05),(.98,.16,.2),.12,.03,k=.08); X=[]; r=np.random.default_rng(3)
    K=[]; 
    for i in range(17): a=-.7+i*.44; q=.92-.034*i; K.append((.3+.052*i+.0035*i*i,.62+math.sin(a)*q*.78+.18,.62-math.cos(a)*q*.78+.12))
    V,F,t=tube(spline(K,84),lambda u:.33*(1-u)**.62+.015,12,ridge=.09,twist=0); X+=[(V,F,np.repeat((.75+.4*t)[:,None],3,1))]; X.append(flip(X[0]))
    for i in range(190): u=(i//19)/9.; a=-3.0+6.0*((i%19)+.5*((i//19)%2))/18+r.normal()*.05; X.append(grey(lock((math.sin(a)*(.4+.5*u),.15-1.05*u+math.cos(a)*(.42+.45*u),.25+1.1*u),(math.sin(a)*.8,math.cos(a)*.7-.1,.75),(math.sin(a),math.cos(a),0),r.uniform(.5,.8),r.uniform(.13,.19),.4,5),.6,1.2))
    for i in range(9): X.append(grey(lock((r.normal()*.12,.86,-.3+i*.05),(r.normal()*.5,.7,.6),(0,1,0),.4,.08,.4,5),.7,1.2))
    for i in range(6): X.append(grey(lock((r.normal()*.08,-.62,-1.0+i*.06),(r.normal()*.2,-1,.3),(0,0,-1),.5,.06,.2,5),.7,1.2))
    f=flesh(s,(-1.4,-2.1,-1.6),(1.4,1.2,2.4),.02,4200,extra=X,wr=.5); say('ram',len(f['p']),pack(DST+'/ram.adm',{'head':f}))
GD,GL,VI,DK=srgb(0xe2a21c),srgb(0xffdf8a),srgb(0x5a18b0),srgb(0x1a1226)
def fleur(h,k,c,a,y,t=GD): # a point of the crown
    R=(0,-a+math.pi/2,0); p=lambda P:[(x*k,q*k) for x,q in P]; h.poly(p([(-.2,0),(-.13,.3),(-.05,.42),(-.09,.62),(0,1.0),(.09,.62),(.05,.42),(.13,.3),(.2,0)]),.11,(math.cos(a)*c,y,math.sin(a)*c),R,tone=t,bev=.022)
    M=eul(*R)
    for q in (-1,1): V,F,_=tube(spline([(q*.06*k,.2*k,0),(q*.24*k,.34*k,0),(q*.33*k,.58*k,0),(q*.22*k,.76*k,0),(q*.12*k,.7*k,0)],14),lambda u:.062*k*(1-u*.55),8); h.mesh(V@M.T+np.array([math.cos(a)*c,y,math.sin(a)*c]),F,t)
if 'crown' in WHO:
    reset(); h=H(); h.lathe([(.9,-.24),(1.0,-.26),(1.03,-.2),(1.0,-.14),(.985,.1),(1.03,.16),(1.05,.22),(1.0,.27),(.93,.26),(.9,.18),(.88,-.18)],56,tone=GD,bev=0,sm=50); h.lathe([(.05,.62),(.5,.6),(.78,.42),(.9,.16)][::-1],28,tone=VI,bev=0,sm=80)
    for i in range(8):
        a=i/8*2*math.pi; b=a+math.pi/8; fleur(h,.95 if i%2 else 1.18,1.0,a,.2); h.gemst(.13,.2,(math.cos(a)*1.03,0,math.sin(a)*1.03),(math.pi/2,0,0) if 0 else (0,-a,-math.pi/2),8,tone=srgb(0x9a3cff) if i%2 else srgb(0xd42a2a)); h.tor(.15,.028,(math.cos(a)*1.0,0,math.sin(a)*1.0),(0,-a+math.pi/2,0),14,6,tone=GL); h.ball(.062,(math.cos(b)*1.03,.36,math.sin(b)*1.03),n=8,tone=srgb(0xfff4e0)); h.lathe([(.03,0),(.05,.06),(.02,.12)],8,(math.cos(b)*1.0,.24,math.sin(b)*1.0),tone=GL); h.gemst(.055,.09,(math.cos(b)*1.03,0,math.sin(b)*1.03),(0,-b,-math.pi/2),6,tone=srgb(0xfff0d0)); k=1.18 if i%2==0 else .95; h.ball(.07,(math.cos(a)*1.0,.2+1.04*k,math.sin(a)*1.0),n=8,tone=srgb(0xfff4e0)); h.gemst(.07,.1,(math.cos(a)*1.07,.2+.3*k,math.sin(a)*1.07),(0,-a,-math.pi/2),6,tone=srgb(0xb060ff))
    C=h.done('crown',48); h=H(); R=(-math.pi/2,0,0) # the lance looks to -z
    h.lathe([(.02,-1.05),(.06,-.98),(.035,-.85),(.034,.6),(.05,.74)],10,r=R,tone=GD,bev=0,sm=60); h.blade(1.25,.2,.075,.85,tip=.75,ful=.25,wide=lambda u:.85+.6*math.sin(min(1,u*2.2)*math.pi*.5),r=R,tone=GL)
    for q in (-1,1):
        V,F,_=tube(spline([(0,.78,0),(q*.2,.74,0),(q*.34,.9,0),(q*.3,1.2,0)],12),lambda u:.05*(1-u)**.6+.007,8); h.mesh(V@eul(*R).T,F,GD); V,F,_=tube(spline([(0,.7,0),(q*.14,.58,0),(q*.26,.62,0)],8),lambda u:.035*(1-u)**.6+.006,7); h.mesh(V@eul(*R).T,F,GD)
        h.gemst(.075,.1,(0,q*.07,-.8),(0 if q>0 else math.pi,0,0),8,tone=srgb(0xa050ff))
    h.tor(.07,.022,(0,0,-.7),(0,0,0),16,6,tone=GL).tor(.06,.018,(0,0,-.4),(0,0,0),16,6,tone=GL).tor(.055,.018,(0,0,.5),(0,0,0),16,6,tone=GL); LN=h.done('lance',40)
    h=H(); G2=srgb(0xc98a14); h.bev=.05; h.box(3.5,.26,3.1,(0,.13,0),tone=DK).box(3.1,.24,2.7,(0,.37,.05),tone=G2).box(2.7,.24,2.35,(0,.6,.1),tone=DK).box(1.78,.34,1.4,(0,.86,.18),tone=G2,bev=.07).box(1.6,.2,1.3,(0,1.08,.16),tone=VI,bev=.09,seg=3)
    h.poly([(-.95,.8),(-1.0,2.6),(-.86,3.6),(-.5,4.1),(0,4.35),(.5,4.1),(.86,3.6),(1.0,2.6),(.95,.8)],.3,(0,0,.98),tone=GD,bev=.06).poly([(-.72,1.05),(-.76,2.6),(-.64,3.35),(-.36,3.72),(0,3.88),(.36,3.72),(.64,3.35),(.76,2.6),(.72,1.05)],.2,(0,0,.86),tone=VI,bev=.07)
    for y in (1.55,2.15,2.75):
        for x in (-.4,0,.4): h.ball(.045,(x,y,.75),n=6,tone=GL)
    h.gemst(.22,.26,(0,4.02,.8),(-math.pi/2,0,0),8,tone=srgb(0xb060ff)); fleur(h,.95,0,math.pi/2,4.3,GL)
    for q in (-1,1):
        h.lathe([(.16,.72),(.2,.8),(.12,.95),(.11,1.75),(.18,1.9)],12,(q*.98,0,-.42),tone=GD); h.box(.34,.2,1.5,(q*.98,1.95,.2),tone=GD,bev=.07,seg=3).ball(.22,(q*.98,2.12,-.52),n=10,tone=GL); h.box(.28,.7,1.2,(q*.98,1.35,.3),tone=DK,bev=.04); h.lathe([(.2,.72),(.24,.85),(.14,1.1),(.13,3.6),(.22,3.8),(.24,3.95),(.12,4.1),(.16,4.3),(.02,5.0)],12,(q*1.12,0,1.0),tone=GD,bev=0,sm=45)
        for i,(x,y) in enumerate(((.62,4.0),(.32,4.22))): h.lathe([(.07,0),(.1,.12),(.02,.62-.1*i)],6,(q*x,y,.98),tone=GL,bev=0,sm=20)
    TH=h.done('throne',40); say('crown',[len(q['p']) for q in (C,LN,TH)],pack(DST+'/crown.adm',{'crown':C,'lance':LN,'throne':TH}))
if 'junk' in WHO:
    reset(); J={}; ST,RU,RB,BL=srgb(0xb8c0cc),srgb(0x8a4a26),srgb(0x191b20),srgb(0x2c5c9a)
    h=H(); h.lathe([(.3,-.16),(.46,-.19),(.52,-.12),(.53,0),(.52,.12),(.46,.19),(.3,.16)],28,r=(math.pi/2,0,0),tone=RB,bev=0,sm=50); [h.box(.08,.05,.34,(math.cos(i/14*6.283)*.525,math.sin(i/14*6.283)*.525,0),(0,0,i/14*6.283+1.57),tone=RB*1.4,bev=.01) for i in range(14)]; h.lathe([(.31,-.12),(.27,-.06),(.12,.02),(.05,.04)],20,r=(math.pi/2,0,0),tone=ST,bev=.01); [h.box(.24,.07,.08,(math.cos(i/5*6.283)*.17,math.sin(i/5*6.283)*.17,-.05),(0,0,i/5*6.283),tone=ST*.8,bev=.015) for i in range(5)]; J['tire']=h.done('tire',24)
    h=H(); h.lathe([(.3,-.52),(.36,-.52),(.36,-.46),(.335,-.42),(.335,-.2),(.365,-.17),(.335,-.14),(.33,.14),(.365,.17),(.335,.2),(.335,.42),(.36,.46),(.36,.52),(.3,.52),(.3,.47)],22,tone=BL,bev=0,sm=40).cyl(.06,.06,.05,(.15,.49,.1),n=8,tone=ST).box(.36,.26,.02,(0,0,-.335),tone=srgb(0xe8d8a0),bev=.005); J['barrel']=h.done('barrel',24)
    h=H(); n=12; h.lathe([(.12,-.1),(.36,-.1),(.38,-.07),(.38,.07),(.36,.1),(.12,.1)],28,tone=ST*.7,bev=.01); [h.box(.17,.17,.13,(math.cos(i/n*6.283)*.44,0,-math.sin(i/n*6.283)*.44),(0,i/n*6.283,0),tone=ST*.8,bev=.02) for i in range(n)]; h.lathe([(.05,-.17),(.15,-.15),(.15,.15),(.05,.17)],14,tone=RU,bev=.01); J['gear']=h.done('gear',24)
    h=H(); h.box(.8,.95,.7,tone=srgb(0xe2e4e8),bev=.04).box(.74,.13,.04,(0,.38,-.35),tone=srgb(0x9aa4b4),bev=.01).tor(.24,.045,(0,-.06,-.36),(0,0,0),24,8,tone=ST).cyl(.22,.22,.05,(0,-.06,-.35),(math.pi/2,0,0),n=20,tone=srgb(0x24405c)); [h.cyl(.04,.04,.05,(x,.38,-.385),(math.pi/2,0,0),n=10,tone=ST) for x in (.1,.24)]; J['washer']=h.done('washer',24)
    h=H(); h.poly([(-.55,-.3),(-.55,.05),(-.3,.42),(.42,.42),(.55,.3),(.55,-.3),(.4,-.36),(-.4,-.36)],.1,tone=srgb(0xb52f26),bev=.03).poly([(-.42,.08),(-.24,.34),(.36,.34),(.42,.08)],.12,tone=srgb(0x26384e),bev=.02).box(.16,.04,.05,(.38,-.02,-.07),tone=ST,bev=.012); J['door']=h.done('door',24)
    h=H(); V,F,_=tube(spline([(-.5,-.3,0),(-.1,-.3,0),(.2,-.22,0),(.3,.05,0),(.3,.5,0)],22),lambda u:.13,12); h.mesh(V,F,RU); [h.lathe([(.13,-.05),(.21,-.05),(.21,.05),(.13,.05)],14,c,r,tone=RU*.7,bev=.012) for c,r in (((-.48,-.3,0),(0,0,math.pi/2)),((.3,.47,0),(0,0,0)))]; J['pipe']=h.done('pipe',24)
    h=H(); h.box(.09,.44,1.3,tone=RU*1.1,bev=.01).box(.42,.07,1.3,(0,.22,0),tone=RU,bev=.012).box(.42,.07,1.3,(0,-.22,0),tone=RU,bev=.012); J['beam']=h.done('beam',24)
    s=S(); s.k=.12; s.m=0; s.box((0,.0,0),(.95,.3,2.1),rd=.2).box((0,.42,.2),(.8,.36,1.05),rd=.24,k=.18); s.m=1; s.box((.92,-.2,1.32),(.3,.42,.44),rd=.2,op=1,k=.04,p=(0,1)).box((.92,-.2,-1.32),(.3,.42,.44),rd=.2,op=1,k=.04,p=(0,1)).box((.62,.06,-2.08),(.2,.08,.1),rd=.05,op=1,k=.03,p=(.3,1)).box((0,.03,-1.2),(.62,.36,.0),rd=0); s.r.pop(); s.box((0,-.12,-2.12),(.5,.1,.06),rd=.03,op=1,k=.03,m=0,p=(0,1)); s.box((.96,.05,.12),(.03,.26,.012),rd=.005,op=1,k=.02).box((.96,.05,-.72),(.03,.26,.012),rd=.005,op=1,k=.02); J['car']=flesh(s,(-1.2,-.6,-2.4),(1.2,1.1,2.4),.022,3000,wr=0)
    h=H(); GLS=srgb(0x20344a); h.bev=.04; h.poly([(-.76,.2),(-.55,.7),(.72,.7),(1.12,.2)],1.5,(0,0,.2),(0,math.pi/2,0),tone=GLS); h.box(1.3,.06,1.5,(0,.8,.2),tone=srgb(0x101318),bev=.02) if 0 else None
    for x in (-.9,.9):
        for z in (-1.32,1.32): h.lathe([(.2,-.12),(.34,-.14),(.38,-.08),(.38,.08),(.34,.14),(.2,.12)],20,(x,-.3,z),(0,0,math.pi/2),tone=RB,bev=.015).lathe([(.05,-.13),(.22,-.1),(.22,.1),(.05,.13)],10,(x,-.3,z),(0,0,math.pi/2),tone=ST,bev=.01)
    for x in (-.62,.62): h.box(.36,.14,.1,(x,.06,-2.05),tone=srgb(0xfff2c8),bev=.03).box(.4,.12,.08,(x,.08,2.08),tone=srgb(0xd02020),bev=.03)
    h.box(1.9,.16,.16,(0,-.24,-2.08),tone=ST*.8,bev=.04).box(1.9,.16,.16,(0,-.24,2.08),tone=ST*.8,bev=.04).box(1.7,.12,3.9,(0,-.32,0),tone=RB,bev=.03); J['carx']=h.done('carx',24)
    h=H(); # the paper bird: folded sheets
    def sheet(p,d,up,l,w,bend=.1,tone=1.): # a long folded paper with a crease
        p,d,up=[np.array(q,float) for q in (p,d,up)]; d/=np.linalg.norm(d); s=np.cross(d,up); s/=np.linalg.norm(s); up=np.cross(s,d); V=[p-s*w*.35,p+up*w*.3,p+s*w*.35,p+d*l*.62-s*w-up*l*bend*.4,p+d*l*.62+up*w*.42-up*l*bend*.4,p+d*l*.62+s*w-up*l*bend*.4,p+d*l-up*l*bend]; V+=[q-up*.02 for q in V]; F=[(0,1,4,3),(1,2,5,4),(3,4,6),(4,5,6),(7,10,11,8),(8,11,12,9),(10,13,11),(11,13,12)]; h.add(V,F,bev=0,sm=4,tone=tone)
    r=np.random.default_rng(3); b=[(0,.5,-2.2),(0,.62,-.2),(0,.3,2.2)]; V=[(0,.9,-1.6),(.95,.1,-.9),(0,-.9,-.9),(-.95,.1,-.9),(0,.95,.6),(1.05,.15,.7),(0,-.95,.9),(-1.05,.15,.7),(0,.35,2.9)]; h.add(V,[(0,1,5,4),(0,4,7,3),(1,2,6,5),(3,7,6,2),(0,3,2,1),(4,5,8),(5,6,8),(6,7,8),(7,4,8)],bev=.02,sm=5)
    N0=[(0,.5,-1.2),(.42,.75,-1.5),(0,1.2,-1.6),(-.42,.75,-1.5),(0,2.0,-2.6),(.26,2.15,-2.9),(0,2.6,-2.8),(-.26,2.15,-2.9),(0,3.0,-3.1),(.2,3.0,-3.4),(0,3.4,-3.2),(-.2,3.0,-3.4),(0,2.75,-4.7)]; h.add(N0,[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,9,8),(5,6,10,9),(6,7,11,10),(7,4,8,11),(8,9,12),(9,10,12),(10,11,12),(11,8,12)],bev=.012,sm=5)
    for i in range(5): sheet((0,3.25,-3.2+i*.06),((i-2)*.12,1,.7-.1*abs(i-2)),(0,0,-1),1.5-.2*abs(i-2),.12,.05)
    for row in range(3):
        for i in range(9-row*2): a=(i-(8-row*2)/2)/4; sheet((a*.4,.35-row*.12,2.2-row*.3),(a*.62,.12+.16*(1-abs(a))-row*.05,1),(0,1,0),(5.6-row*1.5)*(1-.22*abs(a)),.36,.12,1-.05*row)
    J['phx']=h.done('phx',32); h=H(); A=spline([(0,0,0),(2.4,.5,-1.2),(4.8,.75,-2.0),(7.4,.55,-2.0),(9.6,.2,-1.3)],40); at=lambda u:A[min(39,int(u*39))]
    for i in range(12): u=i/11; sheet(at(.48+.52*u),(.1+1.3*u**1.4,-.03,1-.9*u**1.8),(0,1,0),4.4+1.5*math.sin(u*2.6),.42,.1)
    for i in range(10): u=i/9; sheet(at(.03+.5*u),(.02+.16*u,-.04,1),(0,1,0),3.7+.8*u,.46,.1,.96)
    for i in range(17): u=i/16; sheet(at(.02+.95*u)+[0,.14,0],(.06+.8*u*u,0,1-.5*u*u),(0,1,0),2.5-.5*u,.36,.12,.98)
    for i in range(18): u=i/17; sheet(at(.01+.97*u)+[0,.28,0],(.06+.85*u*u,.02,1-.55*u*u),(0,1,0),1.4-.35*u,.3,.14,1.02)
    for i in range(8): u=i/7; q=at(.02+.92*u); sheet(q+[0,.3,-.1],(1,0,-.35+.5*u),(0,1,0),1.7,.3,.02,1.05)
    J['phxw']=h.done('phxw',32); h=H(); V=[(0,.12,-.35),(.14,0,0),(0,-.2,.1),(-.14,0,0),(0,.1,.38),(0,.44,-.92),(.05,.36,-.86),(-.05,.36,-.86),(0,.12,-1.32),(0,.55,1.25),(.06,.1,.3),(-.06,.1,.3)]; h.add(V,[(0,1,2,3),(0,4,1),(0,3,4),(1,4,2),(3,2,4),(0,6,5),(0,5,7),(5,6,8),(5,8,7),(1,6,0),(3,0,7),(10,9,4),(11,4,9)],bev=0,sm=4)
    for q in (-1,1): W=[(q*.1,.06,-.34),(q*.72,.36,-.16),(q*1.38,.5,.14),(q*.74,.3,.34),(q*.1,.04,.38),(q*.42,.24,.06)]; F=[(0,1,5),(1,2,5),(2,3,5),(3,4,5),(4,0,5)]; h.add(W+[(x,y-.012,z) for x,y,z in W],F+[(c+6,b+6,a+6) for a,b,c in F],bev=0,sm=4)
    J['crane']=h.done('crane',24); say('junk',{k:len(v['i']) for k,v in J.items()},pack(DST+'/junk.adm',J))
# ---------------------------------------------------------------- the headless king: black armour, dark blue edges, blue fire where the head should be
def kingcol(W,F,N,P,dome,tone,cav): # p0: 0 fire, .2 black iron, .5 blue trim, .8 steel
    p=P[:,0]; n=noise(W,1.1,4,2); a=np.clip((p-.32)/.06,0,1); b=np.clip((p-.62)/.06,0,1); gl=np.clip(1-p/.07,0,1); hi=np.clip(cav/.05-.1,0,1); lo=np.clip(-cav/.045,0,1)
    ir=mix(mix(srgb(0x0c0d13),srgb(0x23262f),np.clip(.45+n*.5,0,1)),srgb(0x34509a),hi*.42); tr=mix(mix(srgb(0x0f1f66),srgb(0x2446c4),np.clip(.5+n*.4,0,1)),srgb(0x5f8af0),hi*.5); st=mix(mix(srgb(0x20242e),srgb(0x4b5468),np.clip(.5+n*.5,0,1)),srgb(0xb4c8f4),hi*.8); g=mix(mix(ir,tr,a),st,b); g=mix(g,srgb(0x040509),lo*.75*(1-gl)); g=mix(g,srgb(0x58a8ff),gl)
    return g.astype(np.float32),np.stack([np.clip(1-lo*.75*(1-gl),0,1),np.clip(.4+.22*np.clip(n,-1,1)-.1*a-.14*b-hi*.12,.14,1),np.clip(.92-gl*.9,0,1)],1).astype(np.float32)
KH=float(os.environ.get('KH','1')) # KH=2.5 PREV=picture.jpg: a rough look before baking
def kingbody(s,lo,hi,h,dent=.02):
    h*=KH
    V,F=s.mesh(lo,hi,h); V=smooth(V,F,1); N=normals(V,F); _,P=s.at(V); u=noise(V,2.2,3,8)*dent*.5; q=seeds(V,np.full(len(V),.9,np.float32),4); d,_=cKDTree(V[q]).query(V,k=1,workers=2); W=V+N*u[:,None].astype(np.float32); N2=normals(W,F); cav=cavity(W,F,N2,6); c,o=kingcol(W,F,N2,P,0,0,cav); return V,W,F,c,o
def on(s,pts,out=0.): # lay a line onto the skin
    X=np.array([p[:3] for p in pts],np.float32)
    for _ in range(14): d,_c=s.at(X); g=grad(s,X); g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-6; X=(X-g*(d-out)[:,None]).astype(np.float32)
    return [(*map(float,x),p[3]) for x,p in zip(X,pts)]
def curve(K,n=14): K=np.array(K,float); return [tuple(v) for v in spline(K[:,:3],n)] if len(K)>1 else K
if 'king' in WHO:
    from dragon_parts import spline
    I,T,FI,ST=(.2,1),(.5,1),(0,0),(.8,1); reset()
    def deco(s,K,r,p=T,op=0,m=None,n=16,out=0.,k=.03): pts=[(*map(float,v),r*(1.45 if op else 1)*(1-.55*abs(2*i/(n-1)-1)**3)) for i,v in enumerate(spline(np.array(K,float),n))]; s.line(on(s,pts,out),k=k,op=op,p=p,m=m)
    s=S(); s.k=.12; s.p=I
    s.box((0,3.4,.2),(2.3,3.8,1.5),rd=.9,m=0).box((1.95,6.75,-.75),(2.75,2.15,1.75),(.14,.34,-.1),.95,k=.35).ell((1.9,6.4,1.5),(3.1,3.2,1.6),k=.5).box((3.4,8.35,.2),(2.3,.9,2.0),(0,0,-.24),.7,k=.4)
    s.box((1.85,7.7,-1.35),(2.35,1.15,1.35),(.1,.36,-.2),.45,k=.05).box((1.5,5.0,-1.25),(1.75,.85,1.25),(-.2,.42,.42),.35,k=.06) # upper plate, ribs
    for i in range(4): # belly: plates with a point in the middle, each one under the last
        y=3.5-i*1.02; w=2.55+.18*i; s.box((1.15,y,-.55+.02*i),(w*.62,.62,1.75),(-.1,.36,.2),.3,k=.04).cone((.05,y-.86,-2.55),(w*.98,y-.22,-1.25),.13,.1,k=.03,p=T).ell((0,y,.3),(w,.66,2.05),k=.05,m=0)
    s.ell((0,-.75,0),(3.75,.55,2.75),k=.05,p=I,m=0).ell((0,-.75,0),(3.85,.2,2.84),k=.03,p=T,m=0).box((0,-.75,-2.75),(.72,.72,.28),(0,0,math.pi/4),.08,m=0,k=.03,p=ST).box((0,-.75,-3.02),(.4,.4,.2),(0,0,math.pi/4),.05,m=0,k=.02,p=FI)
    for x,z,w,l,ry in ((0,-2.75,1.0,3.3,0),(2.05,-2.35,.95,2.7,-.35),(3.6,-.9,.95,2.9,-1.15),(3.6,1.2,.95,2.7,-1.95),(1.7,2.5,1.1,2.9,-2.75)): # hanging plates with a point
        q=0 if x==0 else 1; tl=.12; c=(x+math.sin(-ry)*l*tl*.9,-1.0-l*.5,z-math.cos(ry)*l*tl*.9); s.box((c[0],c[1],c[2]),(w,l*.5,.16),(tl,ry,0),.1,k=.03,m=q,p=T); s.box((c[0]+math.sin(-ry)*.1,c[1]+.02,c[2]-math.cos(ry)*.1),(w*.82,l*.44,.16),(tl,ry,0),.08,k=.02,m=q,p=I); s.box((c[0]+math.sin(-ry)*l*tl*.6,c[1]-l*.5,c[2]-math.cos(ry)*l*tl*.6),(w*.68,w*.68,.14),(tl,ry,0),.06,k=.05,m=q,p=I) if 0 else None
        s.cone((c[0]+math.sin(-ry)*l*tl*.55,c[1]-l*.46,c[2]-math.cos(ry)*l*tl*.55),(c[0]+math.sin(-ry)*l*tl*.95,c[1]-l*.5-w*1.0,c[2]-math.cos(ry)*l*tl*.95),w*.42,.05,k=.25,m=q,p=T)
    s.cone((0,8.5,.1),(0,10.2,.4),2.1,2.45,k=.14,m=0).tor((0,10.3,.42),2.28,.2,(.1,0,0),k=.04,p=T,m=0)
    for a,l in ((.55,1.5),(1.0,2.4),(1.55,3.1),(2.1,3.7)): x,z=math.sin(a)*2.1,-math.cos(a)*2.1+.35; s.cone((x*1.06,9.9,z*1.06),(x*1.6,10.1+l,z*1.6+.3),.52,.04,k=.2)
    s.cone((0,9.9,2.6),(0,14.4,4.0),.58,.04,k=.2,m=0); s.cone((0,9.3,.15),(0,12.5,.5),1.7,2.25,op=1,k=.05,p=FI,m=0)
    s.tor((0,6.85,-2.95),.98,.2,(math.pi/2,0,0),k=.04,p=T,m=0).ell((0,6.85,-2.9),(.74,.74,.42),k=.03,p=I,m=0).tor((0,6.85,-3.28),.5,.12,(math.pi/2,0,0),op=1,k=.03,p=FI,m=0).ell((0,6.85,-3.2),(.24,.24,.24),k=.02,p=FI,m=0)
    deco(s,[(.5,8.9,-2.2),(2.2,8.6,-2.8),(4.0,7.9,-2.2),(4.8,6.4,-1.4)],.13); deco(s,[(.7,5.1,-2.8),(2.3,4.7,-2.7),(4.1,5.2,-1.9),(4.9,6.4,-1.0)],.13); deco(s,[(1.3,7.0,-3.2),(2.4,7.5,-3.1),(3.6,7.0,-2.5),(4.2,6.2,-1.9)],.085,FI,1); deco(s,[(1.4,6.5,-3.2),(2.3,6.0,-3.0),(3.2,6.1,-2.7),(3.9,5.6,-2.0)],.07,FI,1); deco(s,[(0,5.9,-3),(0,5.1,-3),(0,4.4,-2.6)],.09,FI,1,0)
    deco(s,[(.9,8.8,2.6),(2.4,8.0,2.9),(3.0,6.2,2.9),(1.6,4.2,2.7)],.13); s.box((2.3,8.9,2.2),(.6,.6,.3),(0,0,math.pi/4),.1,k=.04,p=T).ell((2.3,8.9,2.5),(.3,.3,.2),k=.02,p=FI)
    B=kingbody(s,(-6.4,-6.8,-4.6),(6.4,15.4,4.9),.052); say('body')
    q=S(); q.m=0; q.k=.08; q.p=I
    q.ell((1.0,.7,0),(3.0,2.35,2.8)).box((1.0,-2.4,0),(4.2,1.75,4),rd=.1,op=1,k=.05)
    for i,(x,y,a,b,c) in enumerate(((1.35,-.55,2.95,1.35,2.65),(1.6,-1.6,2.6,1.2,2.35),(1.75,-2.6,2.2,1.05,2.0))): q.ell((x,y,0),(a,b,c),(0,0,-.1),k=.04).ell((x,y-b*.52,0),(a*.955,.13,c*.955),(0,0,-.1),k=.03,p=T)
    q.ell((1.0,-.55,0),(2.8,.16,2.62),k=.03,p=T).box((1.15,1.5,0),(.5,1.75,2.55),(0,0,-.32),.4,k=.06).box((2.6,.9,0),(.45,1.5,2.35),(0,0,-.75),.4,k=.06)
    for a,b,r in (((.9,2.6,.0),(1.6,5.9,.6),.62),((2.4,2.1,.2),(4.2,4.7,.9),.55),((3.3,1.0,.2),(5.6,2.4,.9),.45)): q.cone(a,b,r,.04,k=.16)
    deco(q,[(.6,2.9,-1.2),(1.2,1.9,-2.6),(1.3,.6,-2.9),(1.2,-.2,-2.8)],.1); deco(q,[(3.0,2.1,-1.2),(2.8,1.4,-2.0),(2.4,.5,-2.6),(2.0,-.2,-2.7)],.1); deco(q,[(1.9,2.6,-1.0),(2.0,1.7,-2.2),(1.8,.6,-2.8),(1.6,-.1,-2.8)],.08,FI,1); deco(q,[(1.9,2.6,1.0),(2.0,1.7,2.2),(1.8,.6,2.8),(1.6,-.1,2.8)],.08,FI,1)
    PA=kingbody(q,(-2.4,-4.2,-3.2),(6,6.4,3.2),.036); say('pauldron')
    q=S(); q.m=0; q.k=.08; q.p=I; q.cone((0,-.2,0),(0,-5.0,0),1.25,1.0)
    for i in range(4): y=-1.3-i*.95; r=1.62-.09*i; q.ell((0,y,0),(r,.8,r),k=.04).ell((0,y-.4,0),(r*.95,.11,r*.95),k=.03,p=T)
    q.ell((0,-5.35,0),(1.45,1.35,1.45),k=.08).tor((1.25,-5.35,0),.72,.17,(0,0,math.pi/2),k=.04,p=T).ell((1.35,-5.35,0),(.3,.42,.42),k=.03,p=FI).cone((0,-5.3,1.0),(0,-4.9,3.0),.55,.05,k=.14); UA=kingbody(q,(-2,-7,-1.9),(2,.9,3.3),.024); say('upper arm')
    q=S(); q.m=0; q.k=.08; q.p=I; q.cone((0,-.2,0),(0,-5.6,0),1.05,.95).cone((0,-1.0,0),(0,-3.2,0),1.75,1.35,k=.08).tor((0,-1.0,0),1.62,.16,k=.03,p=T).cone((0,-3.0,0),(0,-4.7,0),1.42,1.2,k=.05).tor((0,-3.15,0),1.4,.13,k=.03,p=T).cone((0,-4.9,0),(0,-5.9,0),1.15,1.4,k=.06).tor((0,-5.95,0),1.32,.15,k=.03,p=T)
    for i in range(3): q.cone((1.35-.1*i,-1.6-i*1.2,.15),(2.9-.25*i,-.3-i*1.15,.7),.42,.03,k=.12)
    deco(q,[(0,-1.4,-1.8),(.3,-2.2,-1.7),(-.2,-3.6,-1.4),(0,-4.7,-1.2)],.1,FI,1); FA=kingbody(q,(-2.2,-6.5,-2.2),(3.2,.8,2.2),.026); say('forearm')
    q=S(); fistR(q); q.r=[v[:15]+[.2,1]+v[17:] if len(v)>17 else v for v in q.r]; q.p=I
    for i in range(4): x=-.54+i*.36; z=[.0,-.07,-.03,.06][i]; q.box((x,.62,-.3+z),(.15,.1,.2),(.3,0,0),.05,k=.02,p=T).cone((x,.62,-.5+z),(x,.95,-.75+z),.09,.015,k=.03,p=ST).box((x,.3,-1.0+z),(.14,.2,.07),(.1,0,0),.04,k=.02,p=T)
    q.box((0,.5,.25),(.6,.14,.4),(-.05,0,0),.1,k=.03,p=I).box((0,.62,.25),(.3,.08,.22),(0,math.pi/4,0),.04,k=.02,p=FI).cone((0,0,.5),(0,0,1.0),.5,.56,k=.08); FS=kingbody(q,(-1.2,-1.0,-1.4),(1.2,1.2,1.3),.0125,.008); say('fist')
    q=S(); q.m=0; q.k=.06; q.p=I; q.box((0,0,-.1),(.66,.2,.62),(0,0,0),.16).cone((0,0,.4),(0,0,1.0),.42,.56,k=.12).box((0,.22,-.05),(.55,.1,.45),(0,0,0),.08,k=.03).box((0,.34,-.05),(.26,.06,.2),(0,math.pi/4,0),.04,k=.02,p=FI)
    for i in range(4):
        x=-.51+i*.34; l=[.8,1.0,1.05,.9][i]; b=np.array([x,.02,-.72]); a=.05+(i-1.5)*-.09; pt=.0
        for j,(ln,r) in enumerate(((.52*l,.15),(.42*l,.135),(.36*l,.12))): pt+=[.12,.3,.3][j]; d=np.array([-math.sin(a)*-1*0+ (i-1.5)*.1,-math.sin(pt),-math.cos(pt)]); d/=np.linalg.norm(d); e=b+d*ln; q.cone(tuple(b),tuple(e),r,r*.93,k=.03).ell(tuple(b+[0,.05,0]),(r*1.12,r*1.05,r*1.05),k=.03,p=T); b=e
        q.cone(tuple(b),tuple(b+d*.34),.11,.012,k=.03,p=ST)
    b=np.array([.6,-.05,.1])
    for ln,d,r in ((.5,(.72,-.12,-.55),.17),(.42,(.45,-.25,-.8),.15)): d=np.array(d)/np.linalg.norm(d); e=b+d*ln; q.cone(tuple(b),tuple(e),r,r*.92,k=.05); q.ell(tuple(b+[0,.04,0]),(r*1.1,)*3,k=.03,p=T); b=e
    q.cone(tuple(b),tuple(b+d*.32),.13,.012,k=.03,p=ST); HO=kingbody(q,(-1.2,-1.6,-2.9),(1.8,.8,1.2),.0145,.008); say('hand')
    q=S(); q.m=0; q.k=.06; q.p=I; q.cone((0,-.55,0),(0,.55,0),2.0,2.12).cone((0,-1.2,0),(0,1.4,0),1.74,1.86,op=1,k=.03,p=FI).tor((0,-.55,0),1.92,.17,k=.03,p=T).tor((0,.5,0),2.03,.15,k=.03,p=T)
    for i in range(9): a=i/9*2*math.pi+math.pi/2*-1; l=[3.4,1.5,2.5,1.4,2.3,2.3,1.4,2.5,1.5][i]; c,z=math.cos(a),math.sin(a); q.cone((c*1.96,.5,z*1.96),(c*2.25,.6+l,z*2.25),.42 if l>2 else .3,.03,k=.1,p=I); q.ell((c*2.1,.0,z*2.1),(.2,.3,.2),k=.02,p=FI if i%2==0 else ST)
    CR=kingbody(q,(-2.6,-1,-2.6),(2.6,4.4,2.6),.024,.01); say('crown')
    q=S(); q.m=1; q.k=.03; q.p=ST # greatsword: handle at 0, tip at the top
    q.box((0,13.2,0),(1.25,10.6,.12),rd=.1,m=0,p=ST).box((0,13.0,0),(.62,10.6,.3),rd=.12,m=0,k=.12,p=I)
    q.cone((0,23.4,0),(0,26.6,0),1.05,.03,m=0,k=.4,p=ST); q.box((0,27,2.0),(3,8,1.85),rd=.02,m=0,op=1,k=.05,p=ST).box((0,27,-2.0),(3,8,1.85),rd=.02,m=0,op=1,k=.05,p=ST)
    for y,l in ((5.2,1.5),(8.6,.7),(12.4,.9),(16.6,.6)): q.cone((1.1,y,0),(1.3+l,y+1.0+l*.7,0),.3,.02,k=.2,p=ST) # teeth of the edge
    q.box((0,12.6,0),(.13,8.8,.6),rd=.04,m=0,op=1,k=.02,p=FI); 
    for y in (7,10.4,13.8,17.2): q.box((0,y,0),(.3,.3,.6),(0,0,math.pi/4),.04,m=0,op=1,k=.02,p=FI)
    q.box((0,2.35,0),(1.2,.5,.5),rd=.15,m=0,p=I).cone((1.0,2.3,0),(3.6,3.3,0),.42,.2,p=I).cone((3.5,3.2,0),(4.0,4.8,0),.24,.03,k=.1,p=T).cone((2.2,2.7,0),(2.4,1.3,0),.22,.03,k=.1,p=T).ell((0,2.4,0),(.62,.62,.72),k=.03,m=0,p=T).ell((0,2.4,0),(.36,.36,.84),k=.02,m=0,p=FI)
    q.cone((0,2.0,0),(0,-3.0,0),.34,.3,m=0,p=I,k=.04)
    for i in range(12): q.tor((0,1.5-i*.36,0),.31,.09,(.18,0,0),m=0,k=.03,p=I)
    q.ell((0,-3.4,0),(.62,.62,.5),m=0,p=T,k=.05).cone((0,-3.6,0),(0,-4.8,0),.34,.03,m=0,p=ST); SW=kingbody(q,(-4.6,-5.1,-1),(4.6,27,1),.036,.006); say('sword')
    if os.environ.get('PREV'):
        from shot import shot
        PL=[(B,(0,0,0),(0,0,0),1),(CR,(0,14.2,.5),(.1,0,0),1)]+[(PA,(5.6*q,8.3,.2),(0,0,0),q) for q in (1,-1)]+[(UA,(6.6*q,7.6,.2),(0,0,.25*q),q) for q in (1,-1)]+[(FA,(7.95*q,2.3,.2),(.5,0,.12*q),q) for q in (1,-1)]+[(FS,(8.7,-3.6,-3.0),(-1.0,0,0),1.9),(HO,(-8.7,-3.6,-3.0),(-1.0,0,0),-1.9),(SW,(16,-6,0),(0,0,0),1)]; O=[]
        for i,((V,W,F,c,o),p,r,q) in enumerate(PL): k=abs(q); X=W*[1 if q>0 else -1,1,1]*k@eul(*r).T+p; O.append(obj(f'p{i}',(X*.1).astype(np.float32),F if q>0 else F[:,::-1],{'c':c}))
        for i,(a,b) in enumerate((((4,7,-36),(4,5,0)),((-14,10,-17),(-1,6,0)))): shot(os.environ['PREV']%i,a,b,50 if i==0 else 38,(760,680),12,metal=.55,rough=.42,objs=O,scale=.1,LK=2.6)
        sys.exit()
    baked('king',[('body',B,15000),('pauldron',PA,4200),('uarm',UA,2600),('farm',FA,2800),('fist',FS,3400),('hand',HO,3800),('crown',CR,2800),('sword',SW,3600)],2048,.22)
