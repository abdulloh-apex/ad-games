# Storm Fists: the headless king. python3 king.py <out folder> [size] [preview.jpg]
# Black gothic plates with dark blue rims, chain mail, a fur collar, a torn cape (real cloth, dropped in Blender), clawed gauntlets, a crown and a great sword.
from plates import *
OUT=sys.argv[1]; N=int(sys.argv[2]) if len(sys.argv)>2 else 2048; PREV=sys.argv[3] if len(sys.argv)>3 else None
A,B=Shop(),Shop()
# ---------------------------------------------------------------- the shape of the body
Y0,Y1=-1.6,10.2; yy=[-1.6,0,1.4,3,5,7,8.4,9.3,10.2]; at=[(q-Y0)/(Y1-Y0) for q in yy]
RX=Curve([3.2,2.95,2.95,3.4,4.4,5.05,4.75,3.3,1.9],at); RF=Curve([2.1,1.85,1.8,2.1,2.75,3.1,2.6,2.0,1.65],at); RB=Curve([2.0,1.7,1.6,1.85,2.25,2.45,2.3,2.0,1.8],at)
def torso(th,y,off=0.):
    k=(y-Y0)/(Y1-Y0); s,c=np.sin(th),np.cos(th); e=.86; fr=smooth(-.25,.25,c); rz=RF(k)*fr+RB(k)*(1-fr); a=np.abs(th); pec=.42*np.exp(-((a-.62)/.40)**2-((y-6.9)/1.25)**2); keel=.36*np.exp(-(a/.11)**1.15)*smooth(1.2,4,y)*(1-smooth(7.6,9,y)); blade=.3*np.exp(-((a-2.55)/.35)**2-((y-6.8)/1.6)**2); o=off+pec+keel+blade
    return np.stack([(RX(k)+o)*np.sign(s)*np.abs(s)**e,y,-(rz+o)*np.sign(c)*np.abs(c)**e+.1],-1)
def tplate(th,yb,yt,off): # sheet on the body: th(x,v), bottom and top line
    def P(u,v): x=u*2-1; t=th(x,v); b,q=yb(x),yt(x); y=b+(q-b)*v; return torso(t,y,off(x,v) if callable(off) else off)
    return P
def fan(n,x0=0.,v0=-.35,amp=.085,w=.13,asp=1.,lo=.0): # ridges that spread like a fan
    def f(g): a=np.arctan2((g['u']*2-1-x0)*asp,g['v']-v0); q=np.mod(a*n/1.2+.5,1)-.5; r=np.exp(-np.abs(q)/w); return (r-.25)*amp*smooth(lo,lo+.12,g['v'])
    return f
def lines(n,amp=.06,w=.14): return lambda g: (np.exp(-np.abs(np.mod(g['u']*n+.5,1)-.5)/w)-.25)*amp
def field(x0,y0,sx,sy,m=lambda g:1.): # a piece of the big pattern
    return lambda g: (m(g),samp(PANEL,x0+(g['u']-.5)*sx+.5,y0+(1-g['v'])*sy))
C0=(0,5,0)
P=A; P.part='body'
P.add(tplate(lambda x,v:x*math.pi,lambda x:-1.5+0*x,lambda x:9.7+0*x,0.),(30,16),'mail',H=lambda g:mail(g['s'],g['t'],.36),trim=0,out=C0,wrap=1,den=.9)
P.add(tube([(0,8.8,.1),(0,9.95,.25)],[2.2,1.95]),(16,2),'dark',trim=0,out=(0,9.5,.2),den=.3,wrap=1)
ARM=Curve([1.5,1.5,1.28,1.02,.8],[0,.3,.55,.8,1])
P.add(tplate(lambda x,v:x*ARM(v),lambda x:3.6+.5*np.abs(x)**1.5,lambda x:9.35-.85*(1-np.abs(x))**1.4,.17),(30,16),trim=.085,band=.36,flute=lambda g:fan(11,v0=-.25,amp=.07)(g)*(1-smooth(.62,.78,g['v'])),panel=lambda g:(smooth(.58,.66,g['v'])*(g['d']>.95),samp(PANEL,(g['u']-.5)*1.02+.5,.14+(.93-g['v'])*.95)),out=C0)
P.add(tplate(lambda x,v:x*(1.52-.1*v),lambda x:1.0+0*x,lambda x:3.35+3.5*np.exp(-(np.abs(x)/.24)**1.05)+.3*np.abs(x),lambda x,v:.36+.05*v),(34,14),trim=.08,band=.3,flute=fan(9,v0=-.55,amp=.10,w=.12),out=C0)
P.add(tplate(lambda x,v:math.pi+x*1.62,lambda x:1.0+0*x,lambda x:9.2+0*x,.17),(22,12),trim=.085,band=.3,flute=fan(9,v0=-.4,amp=.07),out=C0,den=.6)
for i in range(3): # skirts of the waist
    y=1.25-.62*i; P.add(tplate(lambda x,v:x*math.pi,lambda x,y=y:y-.98-.42*np.abs(np.cos(x*math.pi*3))**.7,lambda x,y=y:y+.2+0*x,lambda x,v,i=i:.64-.13*i+(.24+.06*i)*(1-v)),(42,3),trim=.065,open_=(0,0,1,0),wrap=1,out=C0,flute=lines(30,.03),den=.95)
P.add(tplate(lambda x,v:x*math.pi,lambda x:1.02+0*x,lambda x:1.66+0*x,.74),(36,2),'blue',trim=.06,band=.0,open_=(0,0,1,1),wrap=1,out=C0,H=lambda g:samp(VINE,g['s']/1.5,clip(g['v']*1.6-.3))*.05*((g['v']>.2)&(g['v']<.8)))
def bodyp(th,y,off=.3): return torso(np.array(th,float),np.array(y,float),off)
# plates that hang from the waist, three on top of each other
for th,l,w in ((.60,5.0,1.42),(1.30,4.6,1.40),(1.98,4.3,1.35),(2.68,4.4,1.30)):
    for s in (1,-1):
        o=bodyp(th*s,-.45,.42); d=norm(o*np.array([1,0,1.])-np.array([0,0,.1])); 
        for j in range(3):
            a=o+d*(.10+.12*j)+np.array([0,.3-l*.27*j,0])+d*l*.05*j; e=a+np.array([0,-l*.44,0])+d*l*(.09+.02*j); m=(a+e)/2+d*.12; ww=w*(1-.13*j)
            P.add(strip([a,m,e],[d+[0,.1,0],d,d],[ww*.86,ww,ww*.80,.02] if j==2 else [ww*.9,ww,ww*.96,ww*.80],[1.15,1.05,.9],cusp=.75 if j<2 else .0,keel=.16),(8,7),trim=.062,band=.24 if j!=1 else 0,flute=lines(7,.045) if j==1 else None,panel=None if j else field(.0,.1,.7,.45),out=o-d*3,den=.72 if th<1.5 else .5)
# cloth in front, with folds
def tab(u,v): x=u*2-1; w=1.05+.35*v; o=torso(x*.30,-.35-0*v,.42); return np.stack([x*w+.10*np.sin(v*7+x)*v,-.35-v*8.6,o[...,2]-.15-v*1.5-.16*np.sin(x*7.5+v*1.7)*(.25+v)-.10*np.sin(x*3.1-v*4)*v],-1)
# the collar of blades around the neck
for i,(al,h,w) in enumerate(((.62,1.5,.62),(1.02,2.1,.72),(1.46,2.75,.80),(1.92,3.4,.84),(2.38,4.0,.86),(2.82,4.5,.84),(math.pi,4.9,.80))):
    for s in ((1,-1) if al<3.1 else (1,)):
        d=np.array([math.sin(al*s),0,-math.cos(al)]); b=np.array([0,9.15,.25])+d*np.array([2.25,0,2.0]); q=.07 if i%2 else 0
        P.add(strip([b,b+d*(.35+q)+[0,h*.33,0],b+d*(.75+q)+[0,h*.68,0],b+d*(1.65+q)+[0,h,0]],[d,d+[0,-.1,0],d+[0,-.35,0],d+[0,-.7,0]],[w*.98,w,w*.72,.015],[1.0,.95,.7,.5],keel=.17),(6,9),trim=.055,band=.17,panel=field(.0,.25,.55,.8,lambda g:(g['d']>.55)*1.),out=(0,9.5,.2),den=1.0)
P.add(tplate(lambda x,v:x*math.pi,lambda x:8.75-.35*np.exp(-(x/.12)**2),lambda x:9.75+0*x,lambda x,v:.32-.05*v),(30,3),trim=.07,band=.26,open_=(0,0,1,1),wrap=1,out=C0)
# clasps, a stone, chains for the cape
for s in (1,-1):
    c=torso(np.array(.86*s),np.array(8.35),.42); n=norm(np.array([.55*s,.35,-1.])); P.add(dome(c,(.62,.30,.62),n,(0,1,0),1.62),(14,5),'blue',trim=.06,open_=(0,0,0,1),wrap=1,out=c-n,H=lambda g:np.abs(np.cos(g['u']*TAU*4))*.05*np.sin(g['v']*3.1)); P.add(dome(c+n*.2,(.27,.24,.27),n,(0,1,0),1.5),(10,4),'gem',trim=0,wrap=1,out=c)
for k,(sag,z) in enumerate(((1.15,0),(2.0,.05))):
    a=torso(np.array(-.80),np.array(8.25),.6); e=a*[-1,1,1]; n=17+5*k
    for i in range(n):
        t=(i+.5)/n; f=lambda t:(lambda q: torso(np.array(-.80+1.6*t),np.array(q),.52+z))(8.25-sag*4*t*(1-t)); c=f(t); d=norm(f(t+.02)-f(t-.02)); o=norm(c-np.array([0,c[1],0])); sd=np.cross(d,o); m=(o if i%2 else sd); l=.235
        P.add((lambda c=c,d=d,m=m,l=l:(lambda u,v: c+ (d*(np.cos(v*TAU)*l)[...,None]+m*(np.sin(v*TAU)*l*.62)[...,None])+((norm(d*(np.cos(v*TAU))[...,None]+m*(np.sin(v*TAU))[...,None])*(np.cos(u*TAU))[...,None]+np.cross(d,m)*(np.sin(u*TAU))[...,None])*.062)))(),(4,8),'silver',trim=0,out=None,wrap=1,wall=0,den=.35)
        P.L[-1]['ring']=c
g0=torso(np.array(0.),np.array(7.15),.5); P.add(dome(g0+[0,0,.05],(.42,.30,.66),(0,.12,-1),(0,1,0),1.6),(14,5),'blue',trim=.07,open_=(0,0,0,1),wrap=1,out=(0,7,0)); P.add(dome(g0+[0,0,-.12],(.23,.24,.43),(0,.12,-1),(0,1,0),1.5),(10,5),'gem',trim=0,wrap=1,out=(0,7,0))
# ---------------------------------------------------------------- shoulder (right side, joint at 0)
P.part='pauldron'
P.add(strip([(-1.75,1.55,.0),(-.4,2.35,0),(1.3,2.25,0),(2.75,.95,0),(3.35,-.5,0)],[(-.35,1,0),(-.1,1,0),(.45,1,0),(1,.45,0),(1,.1,0)],[1.7,2.75,3.35,2.9,2.3],[1.5,2.0,2.35,2.45,2.5],cusp=.95,keel=.34,keelw=.13),(20,14),trim=.09,band=.42,flute=lambda g:fan(13,v0=-.5,amp=.085,w=.12)(g)*.8,panel=lambda g:(clip((np.abs(g['u']-.5)<.20)*(g['v']>.18)*(g['v']<.86)*1.),samp(PANEL,(g['u']-.5)*2.4+.5,g['v']*1.05)),out=(.3,-1,0),wall=.13)
for i in range(4):
    a=np.array([1.55+.28*i,1.2-.98*i,0]); e=np.array([3.55-.10*i,-1.25-1.02*i,0]); m=(a+e)/2+np.array([.55,.35,0]); w=2.45-.24*i
    P.add(strip([a,m,e],[(.55,1,0),(1,.55,0),(1,.12,0)],[w*.95,w*1.04,w*.88],[2.35,2.4,2.45],cusp=.85,keel=.2,keelw=.12),(16,6),trim=.075,band=.26,flute=lines(13,.05,.13),out=(0,-1.5-i,0),den=.92)
P.add(strip([(-1.35,1.35,-.35),(-1.55,2.5,-.3),(-1.35,3.9,.05),(-.75,5.3,.75)],[(-1,.1,-.25),(-1,.1,-.25),(-1,.0,-.2),(-1,-.2,0)],[1.5,1.95,1.45,.02],[1.3,1.25,1.0,.6],keel=.14),(10,10),trim=.08,band=.3,panel=field(.0,.05,.8,.9,lambda g:(g['d']>.75)*1.),out=(3,2.5,0)) # the guard that stands up beside the neck
def horn(C,r,n=(9,14),rib=22,part=None): return dict(P=tube(C,Curve([r,r*.92,r*.66,r*.34,.012])),n=n,look='horn',trim=0,wrap=1,H=lambda g:(np.abs(np.sin(g['v']*rib*3.1))**.6*.06*r/.5+np.maximum(np.cos(g['u']*TAU*4),0)**3*.03)*(1-smooth(.45,.9,g['v'])))
for C,r in (([(1.0,2.0,.2),(1.7,3.5,.35),(2.0,5.1,.9),(1.55,6.6,1.9)],.55),([(2.35,1.45,.3),(3.6,2.5,.6),(4.35,3.9,1.2),(4.4,5.2,2.1)],.46),([(3.0,.35,.4),(4.4,.9,.8),(5.4,1.9,1.5),(5.8,3.0,2.4)],.36)):
    P.add(out=None,**horn(C,r)); P.L[-1]['axis']=Curve(C); d=norm(np.array(C[1],float)-C[0]); P.add(dome(np.array(C[0])+d*.22,(r*1.5,r*.8,r*1.5),d,(0,0,1),1.55),(12,4),'blue',trim=.05,open_=(0,0,0,1),wrap=1,out=np.array(C[0])-d,H=lambda g:np.abs(np.cos(g['u']*TAU*3))*.05)
# ---------------------------------------------------------------- arm
P=B; P.part='uarm'
P.add(tube([(0,.6,0),(0,-2,0),(0,-4.2,0),(0,-6.0,0)],[1.25,1.32,1.12,.95],(1.06,1.)),(16,8),'mail',H=lambda g:mail(g['s'],g['t'],.33),trim=0,wrap=1,out=None); P.L[-1]['axis']=Curve([(0,.6,0),(0,-6,0)])
P.add(strip([(.95,-1.3,0),(1.45,-2.7,0),(1.22,-4.5,0)],[(1,.1,0)]*3,[1.75,2.0,1.6],[2.5,2.6,2.5],cusp=.55,cuspin=.5,keel=.16),(14,8),trim=.075,band=.28,flute=fan(9,v0=-.4,amp=.06),out=(0,-3,0))
for y in (-2.0,-3.9): P.add(tube([(0,y+.2,0),(0,y-.2,0)],[1.36 if y>-3 else 1.19]*2,(1.06,1.)),(16,1),'leather',trim=0,wrap=1,out=(0,y,0),den=.7)
E_=-6.2
P.add(dome((.12,E_,-.10),(1.32,1.25,1.42),(.55,0,.85),(0,1,0),1.75),(18,8),trim=.07,band=.24,open_=(0,0,0,1),wrap=1,out=(0,E_,0),flute=lambda g:(np.exp(-np.abs(np.mod(g['u']*10+.5,1)-.5)/.12)-.25)*.06*smooth(.1,.3,g['v']))
P.add(strip([(1.05,E_+1.75,.35),(1.62,E_+.75,.25),(1.70,E_-.55,.25),(1.15,E_-1.75,.35)],[(1,.35,.1),(1,.1,.1),(1,-.1,.1),(1,-.35,.1)],[.02,1.35,1.35,.02],[1.0,1.5,1.5,1.0],keel=.3,keelw=.2),(12,10),trim=.07,band=.24,flute=lambda g:lines(9,.05)(g),out=(0,E_,.2)) # wing of the elbow
C=[(.55,E_,.95),(.75,E_+.15,1.9),(.8,E_+.6,2.7)]; P.add(out=None,**horn(C,.38,(8,8),14)); P.L[-1]['axis']=Curve(C)
P.part='farm'
P.add(tube([(0,.3,0),(0,-3,0),(0,-5.9,0)],[1.0,1.06,.78]),(12,5),'leather',trim=0,wrap=1,out=None,den=.6); P.L[-1]['axis']=Curve([(0,.3,0),(0,-5.9,0)])
P.add(strip([(0,-.75,-1.12),(0,-2.2,-1.34),(0,-4.1,-1.12),(0,-5.6,-.92)],[(0,.1,-1)]*4,[2.75,3.55,2.95,2.35],[5.0,5.3,5.3,5.2],cusp=.0,cuspin=.8,keel=.2,keelw=.09),(22,10),trim=.075,band=.3,flute=fan(17,v0=-1.1,amp=.055,w=.12),out=(0,-3,0))
P.add(strip([(.15,-.1,-1.38),(.12,-1.5,-1.68),(.05,-3.2,-1.52),(0,-4.7,-1.2)],[(0,.1,-1)]*4,[.02,1.15,1.05,.02],[.9,1.35,1.3,.9],keel=.24),(10,12),trim=.07,band=.24,panel=field(0,.05,.75,1.0,lambda g:(g['d']>.6)*1.),out=(0,-2.5,0))
P.add(strip([(0,-4.75,-1.0),(0,-5.35,-1.28),(0,-6.05,-1.72)],[(0,.35,-1),(0,.4,-1),(0,.55,-1)],[2.75,3.35,4.3],[5.5,5.5,5.5],cusp=.5),(24,5),trim=.075,band=.26,flute=lines(17,.05),out=(0,-5.4,0),open_=(1,1,1,1)) # the bell of the glove
for i in range(3): # three blades on the outside
    y=-1.2-i*1.25; l=2.3-.35*i; P.add(strip([(1.05,y-.5,.35),(1.95,y+.1,.6),(2.75-.1*i,y+l*.62,1.05),(3.05-.15*i,y+l,1.7)],[(.1,.2,-1)]*4,[.62,.62,.4,.012],[.5,.5,.4,.3],keel=.12),(6,8),'silver' if 0 else 'steel',trim=.05,band=0,flute=None,out=None,wall=.09,den=1.0); P.L[-1]['ref']=np.array([.1,.2,-1])
# ---------------------------------------------------------------- hands: wrist at +z, fingers to -z, back of the hand up, thumb at +x
def bones(b,p0,curl,spr,L): # joints of a finger
    J=[np.array(b,float)]; D=[]; p=p0
    for c,l in zip(curl,L): p+=c; d=norm(np.array([math.sin(spr)*math.cos(p),-math.sin(p),-math.cos(p)])); D.append(d); J.append(J[-1]+d*l)
    return J,D
def finger(q,J,D,r,side,claw=.42):
    pts=[J[0]-D[0]*.12]+J[1:-1]+[J[-1]]; q.add(tube(pts,[r*.92]*len(pts),(1,1),up=side),(7,3*len(pts)),'leather',trim=0,wrap=1,out=None,den=.55); q.L[-1]['axis']=Curve(pts)
    for i,d in enumerate(D):
        a,b=J[i],J[i+1]; up=norm(np.cross(side,d)); up=up if (np.dot(up,[0,1,0])>-.2 or i) else -up
        if i and np.dot(up,U0)<-.95: up=-up
        U0=up; k=r*(1.32-.07*i); l=np.linalg.norm(b-a); tip=i==len(D)-1
        q.add(strip([a-d*l*.10+up*(k*.98),(a+b)/2+up*k*1.02,b+d*l*(.10 if not tip else .16)+up*k*(.92 if not tip else .6)],[up]*3,[k*1.42,k*1.55,k*(1.3 if not tip else .75)],[2.7,2.8,2.6],cusp=.12,keel=.05,keelw=.3),(7,4),trim=.026,band=0,flute=lines(3,.02,.2),out=(a+b)/2,wall=.04)
        if i<len(D): q.add(dome(a+up*k*.62,(k*.92,k*.75,k*.80),up,d,1.5),(9,3),'blue',trim=.02,open_=(0,0,0,1),wrap=1,out=a,wall=0,H=lambda g:np.maximum(1-g['v']*2.2,0)*.05)
    b,d=J[-1],D[-1]; up=U0; C=[b-d*.10+up*r*.25,b+d*claw*.45+up*r*.28,b+d*claw-up*r*.55]; q.add(out=None,**horn(C,r*.88,(7,6),3)); q.L[-1]['axis']=Curve(C)
def hand(q,curls,spread,thumb,pitch):
    F0=[(-.50,.02,-.60),(-.17,.05,-.68),(.17,.05,-.69),(.50,.02,-.62)]; Ls=[(.46,.33,.27),(.56,.41,.30),(.60,.44,.31),(.54,.40,.30)]
    q.add(tube([(0,-.03,1.05),(0,-.03,.55),(0,-.02,0),(0,.0,-.5),(0,.02,-.74)],[.36,.38,.44,.46,.40],(1.55,.62),up=(0,1,0)),(14,8),'leather',trim=0,wrap=1,out=(0,0,0),den=.7)
    q.add(strip([(0,.33,.72),(0,.39,.25),(0,.38,-.25),(0,.30,-.70)],[(0,1,.05),(0,1,0),(0,1,-.05),(0,1,-.25)],[.62,.76,.86,.84],[1.1,1.15,1.15,1.1],cusp=.10,keel=.05),(12,7),trim=.034,band=.12,flute=fan(7,v0=-.8,amp=.032,w=.13),out=(0,0,0),wall=.05)
    q.add(strip([(0,.36,.98),(0,.42,.66),(0,.40,.42)],[(0,1,.1),(0,1,0),(0,1,-.1)],[.68,.72,.64],[1.5,1.5,1.4],cusp=.10),(10,3),trim=.034,band=.0,flute=lines(7,.02),out=(0,0,.6),wall=.05)
    for i in range(4): J,D=bones(F0[i],pitch,curls[i],spread*(i-1.5),Ls[i]); finger(q,J,D,.148 if i else .135,np.array([math.cos(spread*(i-1.5)),0,math.sin(spread*(i-1.5))]))
    J=[np.array(v,float) for v in thumb]; D=[norm(J[i+1]-J[i]) for i in range(len(J)-1)]; sd=norm(np.cross(D[-1],D[0]) if np.linalg.norm(np.cross(D[-1],D[0]))>.15 else np.array([.3,1,.2])); finger(q,J,D,.17,sd,.36)
P.part='fist'; hand(P,[(1.42,1.62,1.05)]*4,.02,[(.50,-.08,.25),(.78,-.30,-.18),(.62,-.52,-.62),(.22,-.60,-.78)],-.02)
P.part='hand'; hand(P,[(.30,.42,.40),(.10,.34,.36),(.02,.32,.34),(.12,.40,.42)],.17,[(.50,-.05,.30),(.92,-.12,-.12),(1.14,-.24,-.58),(1.16,-.42,-.92)],.0)
# ---------------------------------------------------------------- crown (floats, so it is closed at no side)
P.part='crown'; R0=1.62
cyl=lambda r0,r1,y0,y1:(lambda u,v:np.stack([np.sin(u*TAU)*(r0+(r1-r0)*v),y0+(y1-y0)*v,-np.cos(u*TAU)*(r0+(r1-r0)*v)],-1))
P.add(cyl(R0,R0*1.05,-.5,.5),(32,2),trim=.075,band=0,open_=(0,0,1,1),wrap=1,out=(0,0,0),wall=.16,H=lambda g:samp(VINE,g['s']/1.45,clip(g['v']*1.5-.25))*.06*((g['v']>.17)&(g['v']<.83)),mat=lambda g,c,o:(mix(c,np.broadcast_to(S_(0x8fa8e0),c.shape),samp(VINE,g['s']/1.45,clip(g['v']*1.5-.25))*((g['v']>.17)&(g['v']<.83))*.8),o))
for i in range(12):
    a=i/12*TAU; d=np.array([math.sin(a),0,-math.cos(a)]); h=(4.1 if i==0 else 2.9 if i%4==0 else 1.35 if i%2 else 2.2)*(1 if i not in (4,7) else .62); w=.40 if i%2==0 else .24; b=d*R0*1.03+[0,.42,0]; brk=i in (4,7)
    P.add(strip([b,b+d*.10+[0,h*.3,0],b+d*.26+[0,h*.62,0],b+d*.62+[0,h,0]],[d,d+[0,-.1,0],d+[0,-.2,0],d+[0,-.35,0]],[w*1.0,w*.72,w*1.12,.012 if not brk else w*.6],[.8,.8,.9,.6],keel=.16),(6,9),trim=.045,band=0,flute=lines(2,.03),out=(0,.5,0),wall=.10)
    e=a+TAU/24; f=np.array([math.sin(e),0,-math.cos(e)]); a2=a+TAU/12; d2=np.array([math.sin(a2),0,-math.cos(a2)]); C=[d*R0*1.04+[0,.45,0],f*R0*1.14+[0,1.0,0],d2*R0*1.04+[0,.45,0]]; P.add(tube(C,[.06,.045,.06]),(5,6),'silver',trim=0,wrap=1,out=None,den=.6); P.L[-1]['axis']=Curve(C)
    c=d*(R0*1.03+.03); P.add(dome(c,(.17,.16,.25),d,(0,1,0),1.5),(8,3),'gem' if i%2==0 else 'silver',trim=0,wrap=1,out=(0,0,0),den=.7)
# ---------------------------------------------------------------- great sword: grip at 0, point at +26
P.part='sword'; bw=Curve([.92,.88,.80,.84,.74,.66,.02],[0,.12,.3,.45,.7,.9,1]); y0,y1=3.2,26.4
def nick(v): return -sum(.10*np.exp(-((v-a)/.004)**2) for a in (.23,.41,.47,.66,.79))
RUN=None
def runes(): # signs made up for this sword
    w,h=2048,96; s,c=__import__('plates')._surf(w,h); c.set_source_rgba(1,1,1,1); c.set_line_cap(cairo.LINE_CAP_BUTT); c.set_line_width(9); r=np.random.default_rng(12)
    for i in range(26):
        x=22+i*78; c.move_to(x+20,8); c.line_to(x+20,88); c.stroke()
        for _ in range(r.integers(1,4)): y=r.uniform(14,60); q=r.choice([-1,1]); c.move_to(x+20,y); c.line_to(x+20+q*20,y+r.choice([-16,16,0])); c.stroke()
        if r.random()<.35: c.arc(x+20,r.uniform(24,70),13,0,TAU); c.stroke()
    return gaussian_filter(_arr(s,w,h),1.2)
from plates import _arr
RUN=runes()
for z in (1,-1):
    def bl(u,v,z=z): x=u*2-1; w=bw(v)+nick(v); a=np.abs(x); t=.19*(1-a)**.75*(1-.45*v)*np.minimum(1,w*2.5)-.085*np.exp(-(a/.20)**4)*(1-smooth(.62,.70,v)); return np.stack([x*w,y0+(y1-y0)*v,-z*(t+.004)],-1)
    rune=lambda g:samp(RUN,g['v']*1.62,clip((g['u']*2-1)/.30+.5))*(np.abs(g['u']*2-1)<.15)*(g['v']>.02)*(g['v']<.60)
    def bm(g,c,o,rune=rune):
        a=np.abs(g['u']*2-1); ed=smooth(.60,.72,a); c=mix(c*.55,np.broadcast_to(S_(0x9fb2dc),c.shape)*(1+.25*noise(g['X'],3,3,2))[...,None],ed*.85); o[...,1]=np.where(ed>.5,.2,o[...,1]); r=clip(rune(g)*1.6); c=mix(c,np.broadcast_to(GLOW,c.shape),r); return c,o
    P.add(bl,(10,30),'steel',trim=0,H=lambda g,rune=rune:-rune(g)*.05+(np.abs(np.abs(g['u']*2-1)-.62)<.012)*-.02,out=(0,12,z*1.),mat=bm,wall=0,den=.8)
    P.add(strip([(0,2.0,-.42*z),(0,3.4,-.40*z),(0,5.2,-.26*z)],[(0,0,-z)]*3,[.95,.85,.02],[.9,.9,.7],keel=.1),(8,7),trim=.06,band=.2,panel=field(0,.1,.6,.7,lambda g:(g['d']>.45)*1.),out=(0,3,0))
    P.add(dome((0,2.45,-.30*z),(.36,.42,.5),(0,0,-z),(0,1,0),1.5),(10,4),'gem',trim=0,wrap=1,out=(0,2.4,0))
for s in (1,-1):
    C=[(0,2.35,0),(1.5*s,2.45,0),(2.9*s,3.0,0),(3.7*s,4.3,0),(3.3*s,5.4,0)]; P.add(tube(C,[.46,.36,.30,.20,.012],(1,.8),up=(0,0,1)),(9,16),'steel',trim=0,wrap=1,out=None,H=lambda g:(np.sin(g['v']*40+g['u']*TAU)*.5+.5)**2*.05*(1-smooth(.5,.8,g['v']))); P.L[-1]['axis']=Curve(C)
    C=[(2.7*s,2.9,0),(3.4*s,2.3,0),(3.5*s,1.4,0),(3.0*s,.9,0)]; P.add(out=None,**horn(C,.24,(7,8),8)); P.L[-1]['axis']=Curve(C)
P.add(tube([(0,2.3,0),(0,-3.2,0)],[.33,.30]),(10,10),'leather',trim=0,wrap=1,out=None,H=lambda g:np.abs(np.sin((g['v']*17+g['u'])*math.pi))**.5*.07); P.L[-1]['axis']=Curve([(0,2.3,0),(0,-3.2,0)])
P.add(dome((0,-3.55,0),(.62,.62,.62),(0,-1,0),(0,0,-1),2.6),(12,7),'steel',trim=0,wrap=1,out=(0,-3.5,0),flute=None,H=lambda g:np.maximum(np.cos(g['u']*TAU*3),0)*.08); C=[(0,-4.0,0),(0,-4.6,0),(0,-5.2,0)]; P.add(out=None,**horn(C,.26,(7,5),4)); P.L[-1]['axis']=Curve(C)
# closed pipes: which way is out is measured from their own line
for S in (A,B):
    for q in S.L:
        if q['out'] is None:
            u,v=np.meshgrid(np.linspace(.02,.98,9),np.linspace(.1,.9,9)); X=q['P'](u,v); e=1e-3; n=np.cross(q['P'](u+e,v)-q['P'](u-e,v),q['P'](u,v+e)-q['P'](u,v-e))
            if 'axis' in q: c=q['axis'](np.linspace(0,1,80)); j=((X[...,None,:]-c)**2).sum(-1).argmin(-1); s=((X-c[j])*n).sum(-1).mean()
            elif 'ring' in q: a=np.stack([X[:,:-1].mean(1)]*9,1); s=((X-a)*n).sum(-1).mean()
            else: s=(n*q['ref']).sum(-1).mean()
            q['sg']=1 if s>0 else -1
if __name__=='__main__':
    from kingbake import finish; finish(A,B,OUT,N,PREV)
