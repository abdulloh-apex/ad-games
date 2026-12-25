# weapons and animals of the Attack Book. Grey tones only: the element gives the colour. python3 arms.py <folder>
from hard import *; from pack import pack; import warnings; warnings.filterwarnings('ignore')
DST=sys.argv[1]; T0=time.time(); reset(); P={}; ON=os.environ.get('ONLY','').split(',') if os.environ.get('ONLY') else None
def make(n):
    def d(f):
        if ON is None or n in ON: P[n]=f(); print(round(time.time()-T0),n,len(P[n]['p']),len(P[n]['i']),flush=True)
    return d
arcp=lambda R,a,b,n: [(math.cos(t)*R,math.sin(t)*R) for t in np.linspace(a,b,n)]
def guard(h,w,y,t=.1,tone=.7,c=.12): # a cross guard with curled ends
    pts=[(0,y),(w*.4,y+.01),(w*.75,y+c*.35),(w*.98,y+c)]; 
    for q in (-1,1): V,F,_=tube(spline([(q*x,Y,0) for x,Y in pts],14),lambda u:t*(1-.45*u)*(1+.5*(u>.9)),8,flat=1.1); h.mesh(V,F,tone); h.ball(t*.75,(q*w,y+c+.01,0),tone=tone)
@make('sword')
def _():
    h=H(); h.blade(2.55,.18,.055,.34,wide=lambda u:1.18-.55*u+.42*u*u,tone=1); h.poly([(-.12,.3),(-.17,.44),(-.07,.6),(0,.86),(.07,.6),(.17,.44),(.12,.3)],.13,tone=.72,bev=.02); guard(h,.46,.26,.085); h.box(.24,.17,.22,(0,.26,0),tone=.62,bev=.03); h.gemst(.075,.1,(0,.27,.12),(math.pi/2,0,0),8,tone=1.2).gemst(.075,.1,(0,.27,-.12),(-math.pi/2,0,0),8,tone=1.2); h.grip(.052,.4,-.01,tone=.38); h.lathe([(.05,-.24),(.1,-.28),(.12,-.34),(.09,-.42),(.03,-.46)],12,tone=.7,bev=.01); return h.done('sword')
@make('great')
def _():
    h=H(); h.blade(6.1,.56,.15,.95,tip=.16,ful=.3,n=22,wide=lambda u:.92+.2*math.sin(u*math.pi*.95),tone=1)
    for q in (-1,1): h.poly([(q*.5,1.3),(q*1.12,1.72),(q*.6,1.86),(q*.52,2.1)],.12,tone=.8,bev=.03)
    h.poly([(-.42,.75),(-.6,1.2),(-.3,1.6),(-.2,2.2),(0,2.9),(.2,2.2),(.3,1.6),(.6,1.2),(.42,.75)],.36,tone=.62,bev=.05); h.poly([(-.16,1.1),(0,2.4),(.16,1.1),(0,.95)],.44,tone=1.1,bev=.04); guard(h,1.35,.6,.23,.66,.34); h.box(.8,.46,.6,(0,.6,0),tone=.55,bev=.07); h.gemst(.22,.26,(0,.62,.33),(math.pi/2,0,0),8,tone=1.25).gemst(.22,.26,(0,.62,-.33),(-math.pi/2,0,0),8,tone=1.25); h.grip(.125,1.15,-.1,12,9,tone=.36); h.lathe([(.1,-.68),(.2,-.72),(.27,-.86),(.2,-1.02),(.08,-1.16),(.02,-1.3)],8,tone=.68,bev=.02,sm=20); return h.done('great')
@make('hammer')
def _():
    h=H(); h.lathe([(.085,-.42),(.1,-.3),(.085,-.15),(.075,.6),(.085,1.6),(.1,2.1)],12,tone=.42,bev=0,sm=70); h.grip(.1,.8,-.02,12,8,tone=.32); h.lathe([(.04,-.62),(.13,-.56),(.16,-.46),(.11,-.38)],10,tone=.7)
    for y in (.75,1.35,1.95): h.tor(.1,.03,(0,y,0),(math.pi/2,0,0),16,6,tone=.75)
    h.box(1.25,.86,.92,(0,2.72,0),tone=.62,bev=.09,seg=3)
    for q in (-1,1): h.box(.3,1.24,1.24,(q*.78,2.72,0),tone=.95,bev=.09,seg=3); h.box(.14,1.0,1.0,(q*.99,2.72,0),tone=.72,bev=.06,seg=2); h.poly([(-.3,-.3),(0,-.42),(.3,-.3),(.42,0),(.3,.3),(0,.42),(-.3,.3),(-.42,0)],.1,(0,2.72,q*.47),tone=1.05,bev=.03); h.gemst(.2,.2,(0,2.72,q*.54),(q*math.pi/2,0,0),6,tone=1.25); 
    for x in (-.5,.5): h.tor(.02,.02,(x,3.2,0),n=6,m=4)
    h.lathe([(.26,3.08),(.3,3.16),(.2,3.26),(.12,3.5),(.03,3.66)],6,tone=.8,bev=.02,sm=20); h.lathe([(.12,2.0),(.24,2.12),(.28,2.3)],10,tone=.7); return h.done('hammer')
@make('spear')
def _():
    h=H(); h.lathe([(.03,-1.5),(.045,-1.3),(.045,0),(.05,1.15)],9,tone=.45,bev=0,sm=70); h.blade(1.02,.19,.06,1.34,tip=.7,ful=.2,n=16,wide=lambda u:.8+.6*math.sin(min(1,u*2.4)*math.pi*.5),tone=1.05)
    for q in (-1,1): V,F,_=tube(spline([(0,1.28,0),(q*.2,1.3,0),(q*.3,1.46,0),(q*.24,1.7,0)],10),lambda u:.05*(1-u)**.6+.006,7); h.mesh(V,F,.85)
    h.lathe([(.05,1.05),(.095,1.1),(.095,1.2),(.06,1.3),(.075,1.38)],10,tone=.72,bev=.01).grip(.055,.6,-.05,9,7,tone=.32).lathe([(.01,-1.78),(.07,-1.56),(.05,-1.44)],6,tone=.85,bev=0,sm=10); 
    for i in range(3): v,f,c=grey(lock((math.cos(i*2.1)*.05,1.12,math.sin(i*2.1)*.05),(math.cos(i*2.1)*.3,-1,math.sin(i*2.1)*.3),(math.cos(i*2.1),0,math.sin(i*2.1)),.5,.05,.2,5)); h.mesh(v,f,.75)
    return h.done('spear')
@make('arrow')
def _():
    h=H(); h.cyl(.026,.026,1.3,(0,-.02,0),n=8,tone=.55,bev=0); h.blade(.44,.12,.045,.58,tip=.95,ful=0,n=9,tone=1.1); h.poly([(-.12,.62),(-.17,.48),(0,.56),(.17,.48),(.12,.62)],.05,tone=1,bev=.01)
    for i in range(3): h.poly([(.02,-.3),(.13,-.44),(.15,-.72),(.02,-.62)],.014,r=(0,i*2.094,0),tone=.85,bev=0)
    return h.done('arrow')
@make('scythe')
def _():
    h=H(); V,F,_=tube(spline([(0,-1.2,0),(.05,-.4,0),(-.04,.8,0),(.03,1.9,0),(0,2.6,0)],26),lambda u:.07+.012*math.sin(u*40)*(u<.3),10); h.mesh(V,F,.42); h.lathe([(.02,-1.5),(.1,-1.28),(.075,-1.16)],8,tone=.8); a=[];b=[]
    for i in range(24): # the big crescent
        u=i/23; x=-.18+2.95*u; y=2.62+.62*math.sin(u*2.5)-1.85*u**2.2; w=.36*(1-u)**.75*(1+.25*math.sin(u*3))+.004; a.append((x+.02,y+w*.42)); b.append((x-.05,y-w))
    V=[];F=[]
    for i,((x0,y0),(x1,y1)) in enumerate(zip(a,b)): t=.075*(1-i/23)**.7+.004; V+=[(x0,y0,0),(x0*.75+x1*.25,y0*.75+y1*.25,t),(x0*.45+x1*.55,y0*.45+y1*.55,t*.75),(x1,y1,0),(x0*.45+x1*.55,y0*.45+y1*.55,-t*.75),(x0*.75+x1*.25,y0*.75+y1*.25,-t)]
    for i in range(23): F+=[(i*6+j,i*6+(j+1)%6,(i+1)*6+(j+1)%6,(i+1)*6+j) for j in range(6)]
    h.add(V,F+[(0,1,2,3,4,5)],bev=0,sm=14,tone=1.05); h.poly([(-.42,2.36),(-.62,2.72),(-.3,2.92),(.2,2.98),(.36,2.7),(.22,2.4)],.24,tone=.62,bev=.05)
    for q in (-1,1): h.gemst(.13,.16,(-.05,2.68,q*.14),(q*math.pi/2,0,0),8,tone=1.25)
    V,F,_=tube(spline([(-.4,2.7,0),(-.85,2.75,0),(-1.15,3.05,0)],10),lambda u:.13*(1-u)**.8+.006,8); h.mesh(V,F,.85); h.tor(.095,.03,(0,2.2,0),(math.pi/2,0,0),14,6,tone=.75).tor(.095,.03,(0,-.6,0),(math.pi/2,0,0),14,6,tone=.75); V,F,_=tube(spline([(.03,.1,0),(.3,.12,0),(.42,.02,0)],8),lambda u:.045,8); h.mesh(V,F,.5); return h.done('scythe')
@make('disc')
def _():
    h=H(); n=6; h.lathe([(.5,-.05),(.78,-.075),(.84,0),(.78,.075),(.5,.05)],36,tone=.8,bev=.015); h.tor(.5,.05,(0,0,0),(math.pi/2,0,0),32,8,tone=.95); h.lathe([(.05,-.12),(.17,-.1),(.22,0),(.17,.1),(.05,.12)],16,tone=.7,bev=.01).gemst(.1,.1,(0,.13,0),n=8,tone=1.25)
    for i in range(n):
        a=i/n*2*math.pi; h.box(.36,.05,.1,(math.cos(a)*.35,0,-math.sin(a)*.35),(0,a,0),tone=.6,bev=.015); V=[(math.cos(a+.1)*.78,0,-math.sin(a+.1)*.78),(math.cos(a+.38)*1.02,0,-math.sin(a+.38)*1.02),(math.cos(a+.82)*1.28,0,-math.sin(a+.82)*1.28),(math.cos(a+.72)*.8,0,-math.sin(a+.72)*.8),(math.cos(a+.42)*.86,.06,-math.sin(a+.42)*.86),(math.cos(a+.42)*.86,-.06,-math.sin(a+.42)*.86)]; h.add(V,[(0,1,4),(1,2,4),(2,3,4),(3,0,4),(1,0,5),(2,1,5),(3,2,5),(0,3,5)],bev=0,sm=8,tone=1.1)
    return h.done('disc')
@make('wheel')
def _():
    h=H(); h.lathe([(.86,-.17),(1.0,-.2),(1.1,-.12),(1.1,.12),(1.0,.2),(.86,.17)],44,r=(math.pi/2,0,0),tone=.72,bev=.02); h.tor(.86,.07,n=44,tone=.95); h.lathe([(.08,-.36),(.2,-.33),(.3,-.2),(.3,.2),(.2,.33),(.08,.36)],14,r=(math.pi/2,0,0),tone=.7)
    for i in range(8):
        a=i/8*2*math.pi; h.box(.6,.15,.15,(math.cos(a)*.56,math.sin(a)*.56,0),(0,0,a),tone=.55,bev=.03); V=[(1.06,-.2,.13),(1.06,-.2,-.13),(1.06,.24,.13),(1.06,.24,-.13),(1.5,.32,0)]; R=eul(0,0,a); h.add(np.array(V)@R.T,[(0,2,3,1),(0,1,4),(2,4,3),(0,4,2),(1,3,4)],bev=.012,sm=20,tone=1.05); b=a+math.pi/8
        for q in (-1,1): h.ball(.05,(math.cos(b)*.98,math.sin(b)*.98,q*.19),n=6,tone=.95)
    for q in (-1,1): h.gemst(.17,.18,(0,0,q*.37),(q*math.pi/2,0,0),8,tone=1.25)
    return h.done('wheel')
@make('shield')
def _():
    h=H(); O=[(-.62,.62),(-.3,.7),(0,.84),(.3,.7),(.62,.62),(.66,.1),(.5,-.42),(0,-.98),(-.5,-.42),(-.66,.1)]; k=lambda q:[(x*q,y*q) for x,y in O]; h.poly(k(1),.1,tone=.95,bev=.03).poly(k(.84),.17,tone=.55,bev=.03).poly([(-.09,.6),(.09,.6),(.09,-.72),(0,-.82),(-.09,-.72)],.23,tone=.9,bev=.025).poly([(-.48,.1),(.48,.1),(.44,-.06),(-.44,-.06)],.225,tone=.9,bev=.025); h.lathe([(.29,0),(.26,.07),(.12,.14)],18,(0,.02,-.09),(-math.pi/2,0,0),tone=.8,bev=.01).gemst(.17,.2,(0,.02,-.22),(-math.pi/2,0,0),8,tone=1.25)
    for x,y in ((-.5,.5),(.5,.5),(-.55,.08),(.55,.08),(-.38,-.42),(.38,-.42)): h.ball(.045,(x,y,-.07),n=6,tone=1)
    return h.done('shield')
@make('trap')
def _():
    h=H(); h.lathe([(.6,0),(.7,.05),(.66,.12),(.5,.16),(.42,.15)],24,tone=.6,bev=.015).tor(.52,.045,(0,.15,0),(math.pi/2,0,0),28,8,tone=.9).ball(.27,(0,.12,0),(1,.8,1),tone=1.2)
    for i in range(8): a=i/8*2*math.pi; V,F,_=tube(spline([(math.cos(a)*.6,.08,math.sin(a)*.6),(math.cos(a)*.68,.3,math.sin(a)*.68),(math.cos(a)*.5,.56,math.sin(a)*.5)],8),lambda u:.085*(1-u)**.8+.005,7); h.mesh(V,F,1)
    return h.done('trap')
@make('link')
def _():
    h=H(); V,F,_=tube([(.16*math.cos(a),.235*math.sin(a),0) for a in np.linspace(0,2*math.pi,25)],lambda u:.05,8,ends=False); h.mesh(V,F,.9); return h.done('link')
@make('spike')
def _():
    h=H(); r=np.random.default_rng(3)
    for x,z,q,l,a,b in ((0,0,.3,1.0,0,0),(.2,.1,.17,.62,.12,-.34),(-.2,.05,.16,.55,-.06,.36),(.02,-.22,.17,.6,-.36,.03),(.05,.24,.13,.42,.42,-.05)): h.lathe([(q*.82,-.08),(q,.1*l),(q*.86,.66*l),(q*.42,.88*l),(0,l)],6,(x,0,z),(a,r.random()*6,b),tone=.8+.3*(q>.2),bev=0,sm=5)
    return h.done('spike')
@make('gem')
def _():
    h=H(); r=np.random.default_rng(5)
    for i in range(11): d=r.normal(size=3); d/=np.linalg.norm(d); q=r.uniform(.2,.34); l=r.uniform(.85,1.3); a=math.acos(np.clip(d[1],-1,1)); y=math.atan2(d[0],d[2]); e=mathutils.Vector((0,1,0)).rotation_difference(mathutils.Vector(d)).to_euler('XYZ'); h.lathe([(q*.5,-.2),(q,.25*l),(q*.84,.7*l),(0,l)],6,(0,0,0),tuple(e),tone=r.uniform(.8,1.15),bev=0,sm=5)
    return h.done('gem')
@make('rock')
def _():
    from scipy.spatial import ConvexHull
    h=H(); r=np.random.default_rng(12); V=r.normal(size=(24,3)); V/=np.linalg.norm(V,axis=1,keepdims=True); V*=r.uniform(.86,1.08,(24,1)); q=ConvexHull(V); F=[]
    for t in q.simplices: a,b,c=V[t]; F.append(tuple(t) if np.cross(b-a,c-a)@(a+b+c)>0 else tuple(t[::-1]))
    h.add(V,F,bev=.045,sm=24,seg=2,tone=.95)
    for k in range(5): d=r.normal(size=3); d/=np.linalg.norm(d); W=r.normal(size=(11,3)); W=W/np.linalg.norm(W,axis=1,keepdims=True)*r.uniform(.24,.36); q=ConvexHull(W); F=[tuple(t) if np.cross(W[t[1]]-W[t[0]],W[t[2]]-W[t[0]])@(W[t].sum(0))>0 else tuple(t[::-1]) for t in q.simplices]; h.add(W,F,tuple(d*.86),bev=.02,sm=24,tone=.8)
    return h.done('rock')
@make('totem')
def _():
    s=S(); s.k=.06; s.m=1; s.box((0,.42,0),(.62,.42,.6),rd=.14,m=0).box((0,1.3,0),(.5,.46,.5),rd=.14,m=0).box((0,2.2,0),(.56,.42,.56),rd=.14,m=0).box((0,.86,0),(.56,.07,.56),rd=.05,m=0,p=(.9,1)).box((0,1.76,0),(.56,.07,.56),rd=.05,m=0,p=(.9,1))
    s.box((.95,2.35,.05),(.55,.12,.1),(0,0,.35),.05,p=(.8,1)).box((1.25,2.35,.05),(.34,.09,.08),(0,0,.75),.04,p=(.8,1)).box((1.05,2.12,.05),(.4,.08,.08),(0,0,.12),.04,p=(.7,1)) # wings
    s.box((.26,2.34,-.54),(.17,.1,.1),(0,0,-.28),.04,op=1,k=.04,p=(.02,1)).box((.28,2.5,-.52),(.24,.07,.14),(0,0,-.32),.04,p=(.95,1)); s.cone((0,2.28,-.5),(0,2.0,-.86),.16,.05,m=0,p=(.95,1))
    s.box((.24,1.4,-.48),(.13,.09,.1),rd=.04,op=1,k=.03,p=(.02,1)).box((0,1.1,-.5),(.3,.09,.1),rd=.04,op=1,k=.03,m=0,p=(.02,1)).box((0,1.36,-.52),(.06,.2,.1),rd=.03,m=0)
    for x in (.09,.22): s.box((x,1.13,-.47),(.04,.05,.05),rd=.01,k=.01,p=(1,1))
    s.box((.26,.52,-.58),(.13,.12,.1),(0,0,.4),.04,op=1,k=.03,p=(.02,1)).box((0,.22,-.58),(.34,.05,.1),rd=.02,op=1,k=.02,m=0,p=(.02,1)); s.cone((.34,2.6,.05),(.5,3.15,.1),.13,.02,p=(.95,1)).cone((0,2.6,.05),(0,3.4,.1),.2,.02,m=0,p=(.95,1)); return flesh(s,(-2,-.1,-1.1),(2,3.6,.9),.02,3200,wr=.5)
def fistS(s,k=1.): # a closed hand, the fingers look to -z
    s.k=.12; s.m=0; s.box((0,.02,.1),(.66,.56,.52),(0,0,0),.24)
    for i in range(4):
        x=-.5+i*.335; z=[.0,-.06,-.03,.05][i]; w=.185-.012*(i==3); s.line([(x,.44,-.34+z,w),(x,.4,-.8+z,w*.98)],k=.07,p=(.62,1)).line([(x,.4,-.8+z,w*.98),(x,-.12,-.88+z,w*.95)],k=.05,p=(.55,1)).line([(x,-.12,-.88+z,w*.95),(x,-.24,-.5+z,w*.9)],k=.05); s.ell((x,.55,-.36+z),(.16,.12,.2),k=.08,p=(.85,1)); s.box((x,.02,-1.06+z),(.1,.13,.03),(.1,0,0),.02,k=.03,p=(.9,1))
    s.line([(.62,-.22,.25,.26),(.66,-.38,-.4,.23),(.3,-.44,-.92,.2),(-.02,-.36,-1.08,.17)],k=.1,p=(.6,1)); s.box((-.02,-.4,-1.22),(.1,.09,.03),(.4,.3,0),.02,k=.03,p=(.9,1)); return s
@make('fist')
def _():
    s=fistS(S()); s.line([(0,0,.5,.56),(0,0,1.0,.5),(0,0,2.1,.62)],k=.2); s.tor((0,0,1.02),.56,.16,(math.pi/2,0,0),k=.05,p=(.95,1)).tor((0,0,1.36),.58,.1,(math.pi/2,0,0),k=.05,p=(.8,1)).tor((0,0,2.05),.62,.17,(math.pi/2,0,0),k=.05,p=(.95,1)); s.box((0,0,2.6),(1.2,1.2,.45),rd=.02,k=.03,op=1,p=(.3,1)); return flesh(s,(-1.1,-1,-1.5),(1.2,1,2.6),.02,3400,wr=.7)
def beast(): # a wolf: long legs, a big chest, hair like flames
    s=S(); s.k=.2; s.m=0; s.ell((0,1.08,-.38),(.36,.42,.52)).ell((0,1.1,.2),(.29,.33,.6)).ell((0,1.1,.66),(.29,.32,.36)).cone((0,1.2,-.62),(0,1.5,-.98),.3,.24).ell((0,1.56,-1.12),(.27,.23,.29)).line([(0,1.52,-1.3,.17),(0,1.46,-1.62,.115),(0,1.45,-1.76,.1)],k=.1).ell((0,1.51,-1.82),(.07,.06,.06),k=.03,p=(.1,1)); s.m=1; s.ell((.25,1.0,-.42),(.2,.36,.28)).ell((.22,1.02,.62),(.2,.34,.32)); s.line([(.08,1.62,-1.3,.05),(.17,1.68,-1.1,.05)],k=.05,p=(.9,1)).ell((.13,1.57,-1.3),(.05,.035,.06),(0,.5,.3),k=.03,op=1,p=(0,1)); s.cone((.15,1.7,-1.0),(.2,2.08,-.94),.115,.02,k=.05,p=(.8,1)).cone((.14,1.74,-1.07),(.165,1.92,-1.0),.045,.01,k=.03,op=1,p=(.2,1)); s.cone((0,1.36,-1.32),(0,1.33,-1.62),.1,.06,k=.05,m=0); s.box((0,1.4,-1.62),(.1,.012,.2),(-.05,0,0),.01,k=.02,op=1,m=0,p=(0,1)); return s
@make('hound')
def _():
    r=np.random.default_rng(4); X=[]
    for ring in range(5):
        for i in range(15): a=-2.7+5.4*(i+.5*(ring%2))/14; u=ring/4; q=np.array([math.sin(a)*(.2+.13*u),1.5-.36*u+math.cos(a)*(.2+.1*u),-1.0+.62*u]); X.append(grey(lock(q,(math.sin(a)*.55,.1+.42*math.cos(a),1),(math.sin(a),math.cos(a),0),r.uniform(.34,.5)*(1+.25*math.cos(a)),r.uniform(.1,.14),.3,5),.7,1.15))
    for i in range(16): u=i/15; X.append(grey(lock((r.normal()*.04,1.44-.05*u,-.3+1.15*u),(r.normal()*.15,.7,1),(0,1,0),.36+.2*math.sin(u*3),.07,.3,5),.7,1.15))
    for i in range(12): a=i/12*6.28; X.append(grey(lock((math.cos(a)*.07,1.22+math.sin(a)*.07,.92),(math.cos(a)*.28,.42+math.sin(a)*.28,1),(math.cos(a),math.sin(a),0),r.uniform(.8,1.25),.12,.35,8),.7,1.2))
    for q in (-1,1):
        for z,l in ((-1.7,.09),(-1.6,.06),(-1.5,.05)): X.append(grey(tooth((q*.06,1.41,z),(0,-1,0),l,.016),1,1.2))
    return flesh(beast(),(-.7,.5,-2),(.7,2.2,1.3),.013,3200,extra=X,wr=.5)
@make('paw')
def _():
    s=S(); s.k=.07; s.m=0; s.line([(0,.05,0,.17),(.0,-.2,.06,.13),(0,-.42,.12,.085),(0,-.74,.02,.065),(0,-.84,-.03,.075)]).ell((0,-.88,-.08),(.095,.05,.13),k=.04)
    for x in (-.06,0,.06): s.ell((x,-.89,-.18),(.032,.035,.05),k=.02).cone((x,-.9,-.21),(x,-.925,-.27),.016,.004,k=.01,p=(1,1))
    return flesh(s,(-.3,-1,-.4),(.3,.3,.3),.009,620,wr=.2,extra=[grey(lock((0,-.32,.16),(0,-.2,1),(0,1,0),.24,.05,.3,4),.7,1.1)])
def feather(p,d,up,l,w,bend=.18,seg=7): # one feather with a shaft
    p,d,up=[np.array(q,float) for q in (p,d,up)]; d/=np.linalg.norm(d); s=np.cross(d,up); s/=np.linalg.norm(s)+1e-9; up=np.cross(s,d); V=[];F=[];C=[]
    for i in range(seg+1):
        t=i/seg; c=p+d*l*t-up*l*bend*t*t; q=w*(.45+.75*min(1,t*2.2))*math.sqrt(max(0,1-max(0,(t-.72)/.28)**2))+.004
        for e,g in ((-1,-.0),(0,.16),(.8,0),(0,-.1)): V.append(c+s*e*q+up*g*w*(1-t*.8)); C.append(.72+.5*(g>.1)-.2*t+.1*(e==0))
        if i:
            for e in range(4): a0=(i-1)*4+e; a1=(i-1)*4+(e+1)%4; F+=[[a0,a1,a0+4],[a1,a1+4,a0+4]]
    return np.array(V,np.float32),np.array(F,np.int32),np.repeat(np.array(C)[:,None],3,1)
@make('bird')
def _():
    s=S(); s.k=.2; s.m=0; s.ell((0,0,.1),(.32,.3,.85)).ell((0,.02,-.4),(.33,.33,.5)).cone((0,.08,-.7),(0,.17,-1.0),.27,.22).ell((0,.2,-1.05),(.2,.2,.25)); s.line([(0,.17,-1.22,.1),(0,.13,-1.38,.065),(0,.0,-1.46,.012)],k=.05,p=(1,1)); s.m=1; s.line([(.07,.3,-1.2,.035),(.17,.28,-.98,.04)],k=.04,p=(1,1)).ell((.16,.21,-1.12),(.04,.04,.05),k=.02,op=1,p=(0,1)); X=[]; r=np.random.default_rng(2)
    for i in range(9): a=(i-4)/4; X.append(feather((a*.1,.02,.75),(a*.42,-.02,1),(0,1,0),1.5-.35*abs(a),.15,.05))
    for i in range(5): X.append(grey(lock((0,.36,-1.05+i*.09),(0,.55,1),(0,1,0),.34,.045,.3,5),.8,1.2))
    for q in (-1,1): X.append(grey(horn([(q*.12,-.24,.3),(q*.13,-.38,.42),(q*.13,-.4,.6),(q*.13,-.5,.7)],.05,8,0,0,6),.7,1))
    return flesh(s,(-.6,-.6,-1.7),(.6,.7,1.2),.011,2600,extra=X,wr=.1,size=lambda V: np.clip(.05+.05*(V[:,2]+1.3),.045,.12),amp=1.2)
@make('wing')
def _(): # one side, x = 0 .. 2.8
    X=[]; A=spline([(0,0,0),(.55,.12,-.28),(1.05,.16,-.5),(1.6,.1,-.5),(2.0,.04,-.36)],30); at=lambda u:A[min(29,int(u*29))]
    V,F,t=tube(A,lambda u:.12*(1-u)**.6+.02,8,flat=.8); X.append((V,F,np.full((len(V),3),.8)))
    for i in range(11): u=i/10; X.append(feather(at(.5+.5*u)-[0,.02,0],(.22+1.15*u**1.3,-.03,1-.85*u**1.6),(0,1,0),1.12+.42*math.sin(u*2.6),.105,.1))     # long feathers of the hand
    for i in range(10): u=i/9; X.append(feather(at(.04+.5*u)-[0,.01,0],(.02+.2*u,-.03,1),(0,1,0),.86+.2*u,.115,.1))
    for i in range(17): u=i/16; X.append(feather(at(.03+.93*u)+[0,.035,0],(.08+.75*u*u,.0,1-.5*u*u),(0,1,0),.6-.16*u,.085,.12,5))
    for i in range(18): u=i/17; X.append(feather(at(.02+.94*u)+[0,.075,0],(.08+.8*u*u,.02,1-.55*u*u),(0,1,0),.32-.1*u,.065,.14,4))
    h=H(); [h.mesh(v,f,c.mean(),sm=50) for v,f,c in X]; return h.done('wing',24)
@make('serpent')
def _(): # the dragon head, small and light
    k=.4; U,D=teeth(); X=[]
    for m in (U,D,horns(),mane()): v,f,c=grey(m,.75,1.2); X.append((v,f,c))
    s=head(); s.r+=jaw().r; q=flesh(s,(-2.2,-1.8,-4.2),(2.2,2.0,2.7),.03,3400,size=lambda V: np.clip(.1+.06*(V[:,2]+3.4)/2.2,.1,.24),amp=1.,extra=X,wr=.4); q['p']=q['p']*k; q['p'][:,2]+=.25; return q
if ON is None: n=pack(DST+'/arms.adm',P); print('file',n)
else:
    import pickle; pickle.dump(P,open(OUT+'some.pkl','wb'))
