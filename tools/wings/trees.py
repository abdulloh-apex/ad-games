# Storm Wings: trees. Branch pictures are drawn, the trees are put together from bent branches in Blender. python3 trees.py
import bpy, sys, math, numpy as np, cairocffi as cairo
from PIL import Image
from scipy.ndimage import gaussian_filter
sys.path.insert(0,'../models'); from pack import pack
OUT='/home/claude/rivals/wings/models/'; TAU=2*math.pi; R=np.random.default_rng(6); S=512
sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,S*2,S); c=cairo.Context(sf); c.set_line_cap(1)
def needles(x0,y0,x1,y1,l,w,dark): # one twig full of needles
    L=math.hypot(x1-x0,y1-y0); n=int(L/2.1); a=math.atan2(y1-y0,x1-x0)
    for i in range(n):
        f=i/n; x,y=x0+(x1-x0)*f,y0+(y1-y0)*f; ll=l*(1-.55*f**2)*R.uniform(.75,1.15)
        for sd in(-1,1): b=a+sd*R.uniform(.55,.95); k=R.uniform(.7,1.15)*dark; t=R.uniform(0,1); c.set_source_rgba((.105+.05*t)*k,(.205+.07*t)*k,(.095+.0*t)*k,1); c.set_line_width(w*R.uniform(.8,1.2)); c.move_to(x,y); c.line_to(x+math.cos(b)*ll,y+math.sin(b)*ll); c.stroke()
# a spruce branch seen from above: stem at the bottom middle, tip on top
for dark,off in((.55,5),(1.,0)):
    for i in range(24):
        f=.05+.9*i/24; y=S*(1-f)+off; 
        for sd in(-1,1): l=S*.47*(1-f)**.75*(.55+.45*min(1,f*6)); needles(S/2,y,S/2+sd*l*R.uniform(.88,1.05),y-l*.62,15,2.6,dark*R.uniform(.85,1.1))
    needles(S/2,S*.98,S/2,S*.02,17,2.8,dark)
c.set_source_rgba(.16,.11,.075,1); c.set_line_width(5); c.move_to(S/2,S); c.line_to(S/2,S*.25); c.stroke()
# a cloud of leaves
for lay in range(3):
    for _ in range(520):
        a,r=R.uniform(0,TAU),S*.44*math.sqrt(R.uniform(0,1)); x,y=S*1.5+math.cos(a)*r*(1+.12*math.sin(a*5)),S/2+math.sin(a)*r*(1+.12*math.sin(a*5)); l=R.uniform(11,19); b=R.uniform(0,TAU); k=(.5,.78,1.05)[lay]*R.uniform(.8,1.15); t=R.uniform(0,1); c.set_source_rgba((.125+.075*t)*k,(.27+.06*t)*k,.075*k,1); c.save(); c.translate(x,y); c.rotate(b); c.scale(l,l*.55); c.arc(0,0,1,0,TAU); c.fill(); c.restore()
a=np.frombuffer(sf.get_data(),np.uint8).reshape(S,S*2,4)[...,[2,1,0,3]].astype(np.float32); al=a[...,3:]/255; w=gaussian_filter(al,(6,6,0)); col=np.where(al>.05,a[...,:3]/np.maximum(al,.05),gaussian_filter(a[...,:3],(6,6,0))/np.maximum(w,1e-3)); col=np.where((al<=.05)&(w<1e-3),np.array([45,72,34.]),col); lin=np.clip(col/255,0,1)**(1/1.9)*255
Image.fromarray(np.concatenate([np.clip(lin,0,255),al*255],-1).astype(np.uint8),'RGBA').save(OUT+'leaf.webp',quality=88,method=6)
class M:
    def __init__(s): s.p=[]; s.n=[]; s.u=[]; s.c=[]; s.i=[]
    def strip(s,P,W,sideV,u0,nrm,ao): # a bent band: P points along, W half width
        o=len(s.p); m=len(P)
        for k in range(m):
            for sd in(-1,1): s.p.append(P[k]+sideV*W*sd); s.n.append(nrm(P[k]+sideV*W*sd)); s.u.append([u0+(.5+.5*sd)*.5,.995-.99*k/(m-1)]); s.c.append([ao(P[k]+sideV*W*sd),0,0])
        for k in range(m-1): a=o+k*2; s.i+=[[a,a+1,a+2],[a+1,a+3,a+2]]
    def trunk(s,h,r,n=6,y0=-1.5):
        o=len(s.p)
        for k in range(2):
            for q in range(n+1): a=q/n*TAU; d=np.array([math.cos(a),0,math.sin(a)]); s.p.append(d*(r if k==0 else r*.25)+np.array([0,y0 if k==0 else h,0])); s.n.append(d); s.u.append([0,0]); s.c.append([.5,1,0])
        for q in range(n): a=o+q; s.i+=[[a,a+n+1,a+1],[a+1,a+n+1,a+n+2]]
    def out(s): return dict(p=np.array(s.p),n=np.array([v/np.linalg.norm(v) for v in s.n]),uv=np.array(s.u),c=np.array(s.c),i=np.array(s.i))
def spruce(h,r,rows,per,seed,droop=.35,start=.10,top=1.):
    m=M(); q=np.random.default_rng(seed); m.trunk(h*.93,h*.017)
    for i in range(rows):
        f=start+(1-start)*(i/rows)**.92; y=h*f; l=r*(1-f)**.82*top+h*.022; k=max(3,round(per*(1-.55*f)))
        for j in range(k):
            a=(j+q.uniform(-.25,.25))/k*TAU+i*1.9; d=np.array([math.cos(a),0,math.sin(a)]); sd=np.array([-d[2],0,d[0]]); L=l*q.uniform(.82,1.12); dr=droop*q.uniform(.75,1.25); P=[np.array([0,y,0])+d*L*t+np.array([0,L*(.10*t-dr*t*t),0]) for t in(0,.5,1.)]
            ax=lambda p,y=y: np.array([p[0],.42*math.hypot(p[0],p[2])+.35*L,p[2]])+np.array([0,1e-3,0]); m.strip(P,L*.40,sd+np.array([0,q.uniform(-.2,.2),0]),0,ax,lambda p: .28+.72*min(1,(math.hypot(p[0],p[2])/(r*(1-min(p[1]/h,.98))**.82+.3))**1.2))
    for a in(0,1.57): d=np.array([math.cos(a),0,math.sin(a)]); m.strip([np.array([0,h*.86,0]),np.array([0,h*.94,0]),np.array([0,h*1.0,0])],h*.030,d,0,lambda p: np.array([p[0],.4,p[2]+1e-3]),lambda p: 1.)
    return m.out()
def leafy(h,r,n,seed,y0=.52,sq=.82):
    m=M(); q=np.random.default_rng(seed); m.trunk(h*.62,h*.022); C=np.array([0,h*(y0+.12),0])
    for i in range(n):
        d=q.normal(size=3); d/=np.linalg.norm(d); d[1]=d[1]*.9+.1; p=C+d*np.array([r,r*sq,r])*q.uniform(.55,.92)*(1+.15*math.sin(d[0]*5+seed)); a=q.normal(size=3); a-=d*np.dot(a,d); a/=np.linalg.norm(a); b=np.cross(d,a); s=r*q.uniform(.42,.62); mix=q.uniform(-.5,.5); b=b+d*mix; b/=np.linalg.norm(b); m.strip([p-b*s,p,p+b*s],s,a,.5,lambda p_,d=d: (p_-C)/np.linalg.norm(p_-C)+d*.3,lambda p_: .30+.70*np.clip((p_[1]-C[1])/(r*sq)*.5+.55,0,1))
    return m.out()
P={'t0':spruce(22,4.3,26,11,1),'t1':spruce(17,4.8,19,10,2,.22,.16),'t2':spruce(27,4.0,30,10,3,.42,.18),'t3':leafy(12,4.6,86,4),'t4':leafy(9,3.5,62,5,.5,.95)}
for k,m in P.items(): print(k,len(m['i']),m['p'].max(0).round(1))
print(pack(OUT+'trees.adm',P,{'h':{k:[float(np.abs(m['p'][:,[0,2]]).max()),float(m['p'][:,1].max())] for k,m in P.items()}})//1024,'KB')
