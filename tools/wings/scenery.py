# Storm Wings: everything that stands in the world. python3 scenery.py. Buildings, trees, dam, tunnel, bridges, arches, cars, rockets.
# colour of a corner: open sky, material number / 10, extra. materials: 0 wall with windows, 1 glass front, 2 stone, 3 roof, 4 metal, 5 lamp, 6 shops, 7 dark, 8 leaves
import bpy, bmesh, sys, math, json, numpy as np
from mathutils import Vector, noise as mn
from mathutils.bvhtree import BVHTree
sys.path.insert(0,'../models'); from pack import pack
from path import spline
OUT='/home/claude/rivals/wings/models/'; TAU=2*math.pi; R=np.random.default_rng(4)
class G:
    def __init__(s): s.p=[]; s.n=[]; s.u=[]; s.c=[]; s.i=[]
    def quad(s,a,b,c,d,uv,m,ao=1.,x=0.): # counter-clockwise from outside
        a,b,c,d=[np.array(q,float) for q in(a,b,c,d)]; n=np.cross(b-a,d-a); l=np.linalg.norm(n); n=n/l if l>1e-9 else np.array([0,1,0.]); o=len(s.p); s.p+=[a,b,c,d]; s.n+=[n]*4; s.u+=uv; s.c+=[[ao if np.isscalar(ao) else ao[k],m/10,x] for k in range(4)]; s.i+=[[o,o+1,o+2],[o,o+2,o+3]]
    def poly(s,P,m,up=1,x=0.): # flat lid
        o=len(s.p); P=[np.array(q,float) for q in P]; s.p+=P; s.n+=[np.array([0,up,0.])]*len(P); s.u+=[[q[0],q[2]] for q in P]; s.c+=[[1,m/10,x]]*len(P)
        for k in range(1,len(P)-1): s.i+=[[o,o+k+1,o+k] if up>0 else [o,o+k,o+k+1]]
    def ring(s,P,y0,y1,m,top=3,bot=None,u0=0.,smooth=False,P1=None,x=0.,ao=(1,1)): # walls around a floor plan (seen from above, clockwise in x,z = outside to the left)
        n=len(P); u=u0; P1=P1 or P
        for k in range(n):
            a,b=P[k],P[(k+1)%n]; A,B=P1[k],P1[(k+1)%n]; l=math.hypot(b[0]-a[0],b[1]-a[1]); s.quad((a[0],y0,a[1]),(b[0],y0,b[1]),(B[0],y1,B[1]),(A[0],y1,A[1]),[[u,y0],[u+l,y0],[u+l,y1],[u,y1]],m,[ao[0],ao[0],ao[1],ao[1]],x); u+=l
            if smooth: # round towers: directions follow the circle
                c=np.mean(P,0)
                for q,w in((-4,a),(-3,b),(-2,b),(-1,a)): d=np.array([w[0]-c[0],0,w[1]-c[1]]); s.n[q]=d/np.linalg.norm(d)
        if top is not None: s.poly([(q[0],y1,q[1]) for q in P1],top,1)
        if bot is not None: s.poly([(q[0],y0,q[1]) for q in P],bot,-1)
    def box(s,x0,x1,y0,y1,z0,z1,m=2,top=None,bot=True,x=0.): s.ring(rect(x0,x1,z0,z1),y0,y1,m,m if top is None else top,(m if bot else None),x=x)
    def tube(s,p,q,r,m,n=8,r1=None,x=0.):
        p,q=np.array(p,float),np.array(q,float); d=q-p; L=np.linalg.norm(d); d/=L; e=np.cross(d,[0,1,.01] if abs(d[1])<.9 else [1,0,0]); e/=np.linalg.norm(e); f=np.cross(d,e); r1=r if r1 is None else r1
        for k in range(n):
            a,b=k/n*TAU,(k+1)/n*TAU; A,B=e*math.cos(a)+f*math.sin(a),e*math.cos(b)+f*math.sin(b); s.quad(p+B*r,p+A*r,q+A*r1,q+B*r1,[[b*r,0],[a*r,0],[a*r,L],[b*r,L]],m,1.,x); 
            if np.dot(s.n[-1],A+B)<0:
                for w in range(-4,0): s.n[w]=-s.n[w]
                s.i[-2]=s.i[-2][::-1]; s.i[-1]=s.i[-1][::-1]
            for w,v in((-4,B),(-3,A),(-2,A),(-1,B)): s.n[w]=v
    def out(s): return dict(p=np.array(s.p),n=np.array(s.n),uv=np.array(s.u),c=np.array(s.c),i=np.array(s.i))
rect=lambda x0,x1,z0,z1: [(x0,z1),(x1,z1),(x1,z0),(x0,z0)]
circ=lambda r,n,x=0,z=0,a0=0: [(x+r*math.cos(-k/n*TAU+a0),z+r*math.sin(-k/n*TAU+a0)*-1*-1) for k in range(n)]
def circ(r,n,x=0,z=0,a0=0.): return [(x+r*math.sin(k/n*TAU+a0),z+r*math.cos(k/n*TAU+a0)) for k in range(n)]
def grow(P,d): c=np.mean(P,0); return [tuple(np.array(q)+d*np.sign(np.array(q)-c)) for q in P]
def ledge(g,P,y,h,d,m=2): g.ring(grow(P,d),y,y+h,m,m,m)
def fins(g,P,y0,y1,step,w,d,m=2,skip=()): # upright ribs on every wall
    for k in range(len(P)):
        if k in skip: continue
        a,b=np.array(P[k]),np.array(P[(k+1)%len(P)]); L=np.linalg.norm(b-a); t=(b-a)/L; n=np.array([-t[1],t[0]]); c=np.mean(P,0); n=n if np.dot(n,(a+b)/2-c)>0 else -n; m_=max(1,round(L/step))
        for i in range(m_+1):
            q=a+t*(L*i/m_); A,B,C,D=q-t*w/2,q+t*w/2,q+t*w/2+n*d,q-t*w/2+n*d
            for e,f in((A,D),(D,C),(C,B)):
                s_=np.linalg.norm(f-e); u=[[0,y0],[s_,y0],[s_,y1],[0,y1]]; g.quad((e[0],y0,e[1]),(f[0],y0,f[1]),(f[0],y1,f[1]),(e[0],y1,e[1]),u,m)
                nn=g.n[-1]; mid=(e+f)/2-q
                if nn[0]*mid[0]+nn[2]*mid[1]<0:
                    for w_ in range(-4,0): g.n[w_]=-g.n[w_]
                    g.i[-2]=g.i[-2][::-1]; g.i[-1]=g.i[-1][::-1]
            g.poly([(q_[0],y1,q_[1]) for q_ in(A,D,C,B)],m,1)
def roofstuff(g,x0,x1,z0,z1,y,k=1.,ant=0): # machines, tanks, pipes, a small house, masts
    w,d=x1-x0,z1-z0; g.box(x0+w*.32,x0+w*.68,y,y+4.2*k,z0+d*.34,z0+d*.62,2,3); g.box(x0+w*.36,x0+w*.44,y+4.2*k,y+5.4*k,z0+d*.4,z0+d*.55,4)
    for _ in range(5):
        a,b=R.uniform(x0+2,x1-4.5),R.uniform(z0+2,z1-4.5); h=R.uniform(1.2,2.4); g.box(a,a+R.uniform(1.8,3),y,y+h,b,b+R.uniform(1.6,3),4)
    a,b=x0+w*R.uniform(.12,.25),z0+d*R.uniform(.15,.8); g.tube((a,y,b),(a,y+3.4,b),1.5,4,10); g.tube((a,y+3.4,b),(a,y+4.3,b),1.55,4,10,.1)
    if ant: g.tube((x0+w*.5,y+4*k,z0+d*.45),(x0+w*.5,y+4*k+ant,z0+d*.45),.35,4,6,.10); g.box(x0+w*.5-.35,x0+w*.5+.35,y+4*k+ant,y+4*k+ant+.7,z0+d*.45-.35,z0+d*.45+.35,5,x=1.)
def edge(g,P,y,h=1.1,t=.45): # low wall around the roof
    c=grow(P,0); i=grow(P,-t); n=len(P)
    for k in range(n):
        a,b,A,B=c[k],c[(k+1)%n],i[k],i[(k+1)%n]; g.quad((a[0],y+h,a[1]),(b[0],y+h,b[1]),(B[0],y+h,B[1]),(A[0],y+h,A[1]),[[0,0]]*4,2); g.quad((B[0],y,B[1]),(A[0],y,A[1]),(A[0],y+h,A[1]),(B[0],y+h,B[1]),[[0,0]]*4,2,.6)
BL={}
def deco(): # steps back three times, ribs to the top, spire
    H=[(0,16,24,22),(16,92,21,19),(92,142,16.5,15),(142,176,12,11),(176,196,7.5,7)]; g,l=G(),G()
    for i,(a,b,w,d) in enumerate(H):
        P=rect(-w,w,-d,d); 
        for q in(g,l): q.ring(P,a,b,6 if i==0 else 0,3)
        if i: fins(g,P,a,b+2.2,5.2,1.0,.75)
        ledge(g,P,b-1,1.4,.9); ledge(g,P,a+.2,1.,.5) if i else None
    for w,h0,h1 in((5,196,204),(3,204,213),(1.4,213,224)): g.ring(rect(-w,w,-w,w),h0,h1,4,4); 
    g.tube((0,224,0),(0,252,0),.7,4,6,.08); g.box(-.5,.5,252,253,-.5,.5,5,x=1.); l.ring(rect(-3,3,-3,3),196,216,4,4); l.tube((0,216,0),(0,252,0),.7,4,4,.1); return g,l,24,22,196
def slab(): # glass slab with fins and a cut top
    g,l=G(),G(); P=rect(-26,26,-10.5,10.5)
    for q in(g,l): q.ring(rect(-30,30,-14,14),0,11,6,3); q.ring(P,11,158,1,3)
    fins(g,P,11,161,3.6,.28,.9,4); ledge(g,rect(-30,30,-14,14),10,1.2,.6)
    for y in(48,85,122): ledge(g,P,y,1.6,.35,4)
    edge(g,P,158,2.4); roofstuff(g,-24,24,-9,9,158); return g,l,30,14,158
def octo(): # eight sides, two heights
    g,l=G(),G(); o=lambda w,c: [(-w+c,w),(w-c,w),(w,w-c),(w,-w+c),(w-c,-w),(-w+c,-w),(-w,-w+c),(-w,w-c)]
    for q in(g,l): q.ring(rect(-22,22,-22,22),0,14,6,3); q.ring(o(18,6),14,150,1,3); q.ring(o(13,4.5),150,188,1,3)
    ledge(g,rect(-22,22,-22,22),13,1.2,.7)
    for k in(18,6),: fins(g,o(*k),14,153,99,1.4,.8,2)
    for y in np.arange(32,150,17): ledge(g,o(18,6),y,.8,.5,4)
    fins(g,o(13,4.5),150,192,99,1.2,.7,2); g.ring(o(10,3.4),188,196,5,3,x=.6); l.ring(o(10,3.4),188,196,5,3,x=.6); roofstuff(g,-7,7,-7,7,196,.8,22); return g,l,22,22,188
def office(w,d,h,m=0): # square windows in stone
    def f():
        g,l=G(),G(); P=rect(-w,w,-d,d)
        for q in(g,l): q.ring(P,0,7.2,6,None); q.ring(P,7.2,h,m,3)
        ledge(g,P,6.6,1.,.6); ledge(g,P,h-1.2,1.5,.8); edge(g,P,h+.3); fins(g,P,7.6,h-1,7.2,1.1,.45)
        for y in np.arange(7.2+14.4,h-8,14.4): ledge(g,P,y-.3,.6,.35)
        roofstuff(g,-w+2,w-2,-d+2,d-2,h); return g,l,w,d,h
    return f
def flats(): # homes with balconies, L shape
    g,l=G(),G(); h=57.6; P=[(-18,16),(-2,16),(-2,-2),(18,-2),(18,-16),(-18,-16)]
    for q in(g,l): q.ring([(-18,16),(-2,16),(-2,-16),(-18,-16)],0,h,0,3); q.ring([(-2,-2),(18,-2),(18,-16),(-2,-16)],0,h-10.8,0,3)
    for y in np.arange(7.2,h-4,3.6):
        for x in(-14.5,-7): g.box(x-2.2,x+2.2,y-.25,y,16,17.7,2); g.box(x-2.2,x+2.2,y,y+1.05,17.6,17.7,4,bot=False)
        if y<h-13:
            for x in(3,9.5,15): g.box(x-2.1,x+2.1,y-.25,y,-2,-.3,2); g.box(x-2.1,x+2.1,y,y+1.05,-.4,-.3,4,bot=False)
    ledge(g,[(-18,16),(-2,16),(-2,-16),(-18,-16)],h-1,1.3,.5); edge(g,[(-18,16),(-2,16),(-2,-16),(-18,-16)],h+.3); roofstuff(g,-16,-4,-14,14,h); return g,l,18,16,h
def terrace(): # steps with gardens
    g,l=G(),G()
    for i in range(6):
        a,b=i*13,(i+1)*13; w,d=27-i*3.6,20-i*1.4; P=rect(-27,-27+2*w,-d,d)
        for q in(g,l): q.ring(P,a,b,6 if i==0 else 1,3)
        edge(g,P,b,1.2); ledge(g,P,b-.9,.9,.4)
        if i<5:
            x0,x1=-27+2*(w-3.4),-27+2*w-.8; g.box(x0,x1,b,b+.8,-d+1,d-1,2,8)
            for z in np.arange(-d+3,d-2,4.2): r=R.uniform(1.,1.7); q=circ(r,7,(x0+x1)/2,z); g.ring(circ(r*.5,7,(x0+x1)/2,z),b+.8,b+1.6+r*.6,8,None,P1=q,smooth=True); g.ring(q,b+1.6+r*.6,b+2.2+r*1.5,8,8,P1=circ(r*.35,7,(x0+x1)/2,z),smooth=True)
    roofstuff(g,-26,-12,-10,10,78); return g,l,27,20,78
def roundt(r=24,h=214,special=False): # round glass tower with floors that stand out
    g,l=G(),G(); g.ring(circ(r+3,28),0,12,6,3,smooth=True); l.ring(circ(r+3,12),0,12,6,3,smooth=True); g.ring(circ(r,40),12,h,1,3,smooth=True); l.ring(circ(r,16),12,h,1,3,smooth=True)
    for y in np.arange(12,h+1,10.8): g.ring(circ(r+.9,40),y,y+.9,2,2,2,smooth=True)
    for k in range(20): a=k/20*TAU; g.box(math.sin(a)*(r+.5)-.3,math.sin(a)*(r+.5)+.3,12,h+3,math.cos(a)*(r+.5)-.3,math.cos(a)*(r+.5)+.3,4,bot=False)
    g.ring(circ(r*.72,28),h,h+11,5 if special else 1,3,smooth=True,x=.6); l.ring(circ(r*.72,12),h,h+11,5 if special else 1,3,smooth=True,x=.6); g.ring(circ(r*.45,20),h+11,h+17,2,3,smooth=True); g.tube((0,h+17,0),(0,h+52,0),.8,4,8,.1); g.box(-.5,.5,h+52,h+53,-.5,.5,5,x=1.); l.tube((0,h+11,0),(0,h+52,0),.8,4,4,.1); return g,l,r,r,h
def needle(): # slim hotel, chamfered, lit crown
    g,l=G(),G(); o=lambda w,c: [(-w+c,w),(w-c,w),(w,w-c),(w,-w+c),(w-c,-w),(-w+c,-w),(-w,-w+c),(-w,w-c)]
    for q in(g,l): q.ring(rect(-19,19,-17,17),0,18,6,3); q.ring(o(13,3),18,200,0,3); q.ring(o(13,3),200,214,5,3,P1=o(9,2),x=.5)
    ledge(g,rect(-19,19,-17,17),17,1.2,.7); fins(g,o(13,3),18,206,99,1.3,.9,2)
    for y in np.arange(36,200,36): ledge(g,o(13,3),y,1.4,.7)
    for a in range(8): t=a/8*TAU; g.tube((math.sin(t)*9,214,math.cos(t)*9),(math.sin(t)*2,238,math.cos(t)*2),.5,4,5,.2)
    g.tube((0,214,0),(0,262,0),.8,4,6,.1); l.tube((0,214,0),(0,262,0),1.6,4,4,.1); g.box(-.5,.5,262,263,-.5,.5,5,x=1.); return g,l,19,17,214
def hall(): # low hall with saw-tooth roof
    g,l=G(),G(); P=rect(-30,30,-20,20)
    for q in(g,l): q.ring(P,0,11,6,3)
    for k in range(6): x=-30+k*10; g.quad((x,11,20),(x+10,11,20),(x+10,11.01,20),(x,16,20),[[0,0],[9,0],[9,0],[0,5]],2); g.quad((x+10,11,-20),(x,11,-20),(x,16,-20),(x+10,11.01,-20),[[0,0],[9,0],[9,5],[0,0]],2); g.quad((x,16,20),(x+10,11,20),(x+10,11,-20),(x,16,-20),[[0,0],[11,0],[11,40],[0,40]],3); g.quad((x,11,-20),(x,11,20),(x,16,20),(x,16,-20),[[0,11],[40,11],[40,16],[0,16]],1)
    ledge(g,P,10,1.2,.5); return g,l,30,20,14
for n,f in dict(deco=deco,slab=slab,octo=octo,off1=office(20,16,86.4),off2=office(15,15,57.6),off3=office(24,14,36),off4=office(17,20,115.2,1),flats=flats,terr=terrace,round=roundt,needle=needle,hall=hall,twin=lambda: roundt(26,232,True)).items():
    g,l,w,d,h=f(); BL[n]=(g.out(),l.out(),w,d,h)
parts={}; info={}
for n,(g,l,w,d,h) in BL.items(): parts['b_'+n]=g; parts['l_'+n]=l; info[n]=[w,d,h]; print(n,len(g['i']),len(l['i']))
# ------------------------------------------------------------ the city: blocks of 128 m, the big avenue along x=3200
B=128; city=[]; X0,X1,Z0,Z1=2240,4160,-1664,2176; tall=['deco','slab','octo','needle','round','off4']; mid=['off1','off4','off2','flats','terr','slab']; low=['off2','off3','flats','hall','off3']; parks=[]
for bx in range(15):
    for bz in range(30):
        cx,cz=X0+B*bx+B/2,Z0+B*bz+B/2
        if bx==7: continue # the avenue
        d=abs(bx-7); c=math.hypot(d*1.25,(bz-15.5)/2.6); park=(R.random()<.07 and c>1.2) or (bx in(3,4) and bz in(13,14)) or (bx==11 and bz in(20,21))
        if bz>=28 and d<=2: park=True
        if park: parks.append([cx,cz]); continue
        L=tall if (c<3.1 and R.random()<.80) or (d==1 and R.random()<.62) else mid if c<5.4 else low; k=2 if L is tall else (3 if R.random()<.6 else 4); q=B-26
        slots=[(-q/4,0,0),(q/4,0,0)] if k==2 else [(-q/4,-q/4,0),(q/4,-q/4,0),(-q/4,q/4,0),(q/4,q/4,0)]
        if k==2 and R.random()<.5: slots=[(0,-q/4,0),(0,q/4,0)]
        for sx,sz,_ in slots[:4 if k!=3 else 4]:
            n=str(R.choice(L)); 
            if n=='round' and R.random()<.5: n='octo'
            if k!=2 and n in('slab','terr','hall') : n='off2' if n!='hall' else 'off3'
            w,dd,h=info[n]; rot=int(R.integers(0,4)); ww,dw=(w,dd) if rot%2==0 else (dd,w); mx,mz=(q/4 if len(slots)==4 or abs(sx)>0 else q/2),(q/4 if len(slots)==4 or abs(sz)>0 else q/2)
            if ww>mx+1 and dw<=mx+1 and ww<=mz+1: rot+=1; ww,dw=dw,ww
            if ww>mx+4 or dw>mz+4: n='off2'; w,dd,h=info[n]; ww=dw=15
            s=1. if n in('round','octo','deco','needle') else float(R.choice([.8,1.,1.,1.2])) if h<130 else 1.; city.append([n,round(cx+sx+R.uniform(-1,1)*max(0,mx-ww)*.5,1),round(cz+sz+R.uniform(-1,1)*max(0,mz-dw)*.5,1),rot%4,round(float(R.random()),3),s])
gap=18.; zt=1790; city=[c for c in city if not (abs(c[1]-3200)<150 and abs(c[2]-zt)<92)]; city+=[['twin',3200-26-1-gap/2,zt,0,.3,1.],['twin',3200+26+1+gap/2,zt,0,.3,1.]]
br=[[ -980,44,0],[-60,118,1],[420,52,0],[1000,92,1],[1390,60,0]] # sky bridges: z, height, kind
print('buildings',len(city),'parks',len(parks))
# ------------------------------------------------------------ bridge over the avenue, cars, lamp
g=G(); W=66
for sd in(-1,1): g.quad((-W*sd,0,5*sd),(W*sd,0,5*sd),(W*sd,7.2,5*sd),(-W*sd,7.2,5*sd),[[0,0],[2*W,0],[2*W,7.2],[0,7.2]],1); g.box(-W,W,-.8,0,5*sd-.35 if sd>0 else -5.35,5*sd+.35 if sd>0 else -4.65,4)
g.poly([(-W,7.2,5),(W,7.2,5),(W,7.2,-5),(-W,7.2,-5)],3); g.poly([(-W,0,5),(W,0,5),(W,0,-5),(-W,0,-5)],2,-1)
for x in np.arange(-W+6,W,12): # frames under and over
    for sd in(-1,1): g.tube((x-6,0,5.2*sd),(x,7.2,5.2*sd),.25,4,5); g.tube((x,7.2,5.2*sd),(x+6,0,5.2*sd),.25,4,5)
    g.box(x-.3,x+.3,7.2,7.9,-5.2,5.2,4)
for x in(-W+4,-20,20,W-4): g.box(x-1.2,x+1.2,-.95,-.8,-4,4,5,x=.5)
parts['bridge']=g.out()
g=G(); g.ring(rect(-.92,.92,-2.2,2.2),.35,.95,2,None,7); g.ring(rect(-.92,.92,-2.2,2.2),.95,1.0,2,2,P1=rect(-.86,.86,-2.1,2.1)); g.ring(rect(-.80,.80,-1.0,1.55),1.0,1.5,7,2,P1=rect(-.62,.62,-.55,1.2))
for x in(-.93,.93):
    for z in(-1.35,1.35): g.tube((x-.12,.34,z),(x+.12,.34,z),.34,7,8)
for x in(-.62,.62): g.box(x-.2,x+.2,.62,.78,-2.24,-2.18,5,x=0.); g.box(x-.22,x+.22,.66,.80,2.18,2.24,5,x=1.)
parts['car']=g.out()
g=G(); g.tube((0,0,0),(0,8.4,0),.14,4,6,.09); g.tube((0,8.3,0),(1.9,8.9,0),.08,4,5); g.box(1.4,2.4,8.8,8.98,-.18,.18,5,x=.5); parts['lamp']=g.out()
# ------------------------------------------------------------ dam with the round gate, tunnel piece, end of the tunnel
def shell(f,nu,nv,m,uvs=(1,1),flip=False,x=0.,ao=None,smooth=True,wrap=False):
    u,v=np.meshgrid(np.linspace(0,1,nu+1),np.linspace(0,1,nv+1)); X=f(u,v); du=np.gradient(X,axis=1); dv=np.gradient(X,axis=0); n=np.cross(du,dv); n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9; a=np.arange((nu+1)*(nv+1)).reshape(nv+1,nu+1); T=np.concatenate([np.stack([a[:-1,:-1].ravel(),a[:-1,1:].ravel(),a[1:,1:].ravel()],1),np.stack([a[:-1,:-1].ravel(),a[1:,1:].ravel(),a[1:,:-1].ravel()],1)])
    if flip: n=-n; T=T[:,::-1]
    c=np.zeros(X.shape); c[...,0]=1 if ao is None else ao(u,v); c[...,1]=m/10; c[...,2]=x; return dict(p=X.reshape(-1,3),n=n.reshape(-1,3),uv=np.stack([u*uvs[0],v*uvs[1]],-1).reshape(-1,2),c=c.reshape(-1,3),i=T)
def join(L):
    o=0; I=[]
    for m in L: I.append(np.asarray(m['i'])+o); o+=len(m['p'])
    return dict(p=np.concatenate([m['p'] for m in L]),n=np.concatenate([m['n'] for m in L]),uv=np.concatenate([m['uv'] for m in L]),c=np.concatenate([m['c'] for m in L]),i=np.concatenate(I))
def dam(): # local: x across, y up (0 = water), +z = lake side; the gate is at (0,46), radius 48
    Lr=[]; HW=330; TOP=128; RG=48.; YG=46.
    curve=lambda x: -.00055*x*x*1.0 # the wall bends towards the lake
    def face(z0,slope,sd,nx=64,ny=22): # wall with a round hole: rays from the hole to the edge
        def f(u,v):
            a=u*TAU; dx,dy=np.sin(a),np.cos(a); xe=np.where(np.abs(dx)>1e-6,HW/np.maximum(np.abs(dx),1e-6),1e9); ye=np.where(dy>0,(TOP-YG)/np.maximum(dy,1e-6),(YG+60)/np.maximum(-dy,1e-6)); r=RG+(np.minimum(xe,ye)-RG)*v**1.6; x,y=dx*r,YG+dy*r; return np.stack([x,y,z0+slope*(TOP-y)+curve(x)*sd*0+(-curve(x))],-1)
        q=shell(f,nx*2,ny,2,flip=sd<0); q['uv']=q['p'][:,:2].copy(); return q
    Lr.append(face(13,.10,1)); Lr.append(face(-13,-.30,-1)) # lake side, air side
    g=G()
    for x in np.arange(-HW,HW-1,20): # walkway on the top, railings, small towers, buttresses
        za,zb=-curve(x),-curve(x+20)
        for z,dz in((15.5,.4),(-15.5,.4)): g.quad((x,TOP+3,za+z),(x+20,TOP+3,zb+z),(x+20,TOP+4.4,zb+z),(x,TOP+4.4,za+z),[[0,0],[20,0],[20,1.4],[0,1.4]],4); g.quad((x+20,TOP+3,zb+z),(x,TOP+3,za+z),(x,TOP+4.4,za+z),(x+20,TOP+4.4,zb+z),[[0,0],[20,0],[20,1.4],[0,1.4]],4)
        g.quad((x,TOP+3,za+16),(x+20,TOP+3,zb+16),(x+20,TOP+3,zb-16),(x,TOP+3,za-16),[[0,0],[20,0],[20,32],[0,32]],3)
        for z,s_ in((16,1),(-16,-1)):
            q=[(x,TOP-1,za+z),(x+20,TOP-1,zb+z),(x+20,TOP+3,zb+z),(x,TOP+3,za+z)]; q=q if s_>0 else [q[1],q[0],q[3],q[2]]; g.quad(*q,[[0,0],[20,0],[20,4],[0,4]],2)
            q=[(x,TOP-1,za+z*.75),(x+20,TOP-1,zb+z*.75),(x+20,TOP-1,zb+z),(x,TOP-1,za+z)]; q=q if s_>0 else [q[1],q[0],q[3],q[2]]; g.quad(*q,[[0,0]]*4,2,.5)
        g.box(x-.6,x+.6,TOP+3,TOP+6.4,za-15.6,za-14.6,2); g.box(x-.35,x+.35,TOP+6.4,TOP+7.1,za-15.4,za-14.8,5,x=.5)
        if abs(x+0)>66: 
            for y0,y1,d in((-6,TOP-6,3.2),): g.box(x-1.6,x+1.6,y0,y1,za+13+.10*(TOP-y1)-1,za+13+.10*(TOP-y0)*.55+d,2)
    for sd in(-1,1):
        x=sd*92; z=-curve(x); g.ring(rect(x-13,x+13,z-20,z+20),TOP-34,TOP+20,0,3,2); ledge(g,rect(x-13,x+13,z-20,z+20),TOP+19,1.6,1.2); ledge(g,rect(x-13,x+13,z-20,z+20),TOP-34,1.6,1.); g.tube((x,TOP+20,z),(x,TOP+44,z),.5,4,6,.1); g.box(x-.6,x+.6,TOP+44,TOP+45.2,z-.6,z+.6,5,x=1.)
        g.box(x-9,x+9,TOP-22,TOP-14,z+20,z+21.2,5,x=.5)
    Lr.append(g.out())
    # the ring around the gate with lamps
    def ringf(u,v): a=-u*TAU; k=v*4; r=np.interp(k,[0,1,2,3,4],[RG+9,RG+8.4,RG+2,RG+.2,RG+.2]); z=np.interp(k,[0,1,2,3,4],[12,22,25,22,-40]); return np.stack([np.sin(a)*r,YG+np.cos(a)*r,z],-1)
    Lr.append(shell(ringf,72,8,2,(300,30),flip=False)); g=G()
    for k in range(36): a=k/36*TAU; s_,c_=math.sin(a),math.cos(a); p=np.array([s_*(RG+5),YG+c_*(RG+5),24.2]); g.tube(p,p+[0,0,.9],1.25,5,8,1.1,x=.5); g.poly([(0,0,0)]*3,5); 
    for k in range(36): a=k/36*TAU; s_,c_=math.sin(a),math.cos(a); p=[s_*(RG+5),YG+c_*(RG+5),25.1]; o=len(g.p); g.p.append(np.array(p)); g.n.append(np.array([0,0,1.])); g.u.append([0,0]); g.c.append([1,.5,.5]); [ (g.p.append(np.array([p[0]+1.1*math.cos(t/8*TAU),p[1]+1.1*math.sin(t/8*TAU),p[2]])),g.n.append(np.array([0,0,1.])),g.u.append([0,0]),g.c.append([1,.5,.5])) for t in range(8)]; g.i+=[[o,o+1+t,o+1+(t+1)%8] for t in range(8)]
    Lr.append(g.out())
    for q in Lr: # the shade of the walls: check directions
        pass
    return join(Lr)
parts['dam']=dam()
def tunnel(): # one piece, 40 m along -z, radius 44: ribs, lamps on both sides, pipes, a walkway, a flat floor with a channel
    L=40.; RT=44.; Lr=[]
    def f(u,v): a=u*TAU; r=RT+0*u; x,y=np.sin(a)*r,np.cos(a)*r; y=np.maximum(y,-RT*.72); return np.stack([x,y,-v*L],-1)
    q=shell(f,60,4,2,(TAU*RT,L),flip=True); Lr.append(q); g=G()
    def arc(r0,r1,z0,z1,m,n=48,a0=-2.36,a1=2.36,x=0.): # a rib
        for k in range(n):
            a,b=a0+(a1-a0)*k/n,a0+(a1-a0)*(k+1)/n; A,Bp=(math.sin(a),math.cos(a)),(math.sin(b),math.cos(b)); P=lambda s_,r,z: (s_[0]*r,s_[1]*r,z); g.quad(P(Bp,r1,z0),P(A,r1,z0),P(A,r1,z1),P(Bp,r1,z1),[[0,0],[2,0],[2,2],[0,2]],m,1.,x); g.quad(P(A,r0,z0),P(A,r1,z0),P(Bp,r1,z0),P(Bp,r0,z0),[[0,0],[1,0],[1,1],[0,1]],m,1.,x); g.quad(P(Bp,r0,z1),P(Bp,r1,z1),P(A,r1,z1),P(A,r0,z1),[[0,0],[1,0],[1,1],[0,1]],m,1.,x)
            for w in range(3):
                q_=np.array([-A[0],-A[1],0]) if w==0 else np.array([0,0,1.]) if w==1 else np.array([0,0,-1.]); n0=g.n[-12+w*4]
                if np.dot(n0,q_)<0:
                    for e in range(4): g.n[-12+w*4+e]=-g.n[-12+w*4+e]
                    g.i[-6+w*2]=g.i[-6+w*2][::-1]; g.i[-5+w*2]=g.i[-5+w*2][::-1]
    arc(RT+.1,RT-2.2,-1.0,-3.6,2); arc(RT+.1,RT-1.0,-20,-21.2,4,36)
    for a in(-1.32,1.32,-.62,.62): # long lamps
        s_,c_=math.sin(a),math.cos(a); p=np.array([s_*(RT-.9),c_*(RT-.9),0]); g.tube(p+[0,0,-7],p+[0,0,-17],.62,5,6,x=.5); g.tube(p+[0,0,-24],p+[0,0,-36],.62,5,6,x=.5)
    for a,r in((-1.05,.9),(-.98,.5),(1.02,.7),(1.09,.45),(.98,.4)): s_,c_=math.sin(a),math.cos(a); p=np.array([s_*(RT-1.1-r*.2),c_*(RT-1.1-r*.2),0]); g.tube(p,p+[0,0,-L],r,4,7)
    y=-RT*.72
    for sd in(-1,1): g.box(sd*24-3 if sd>0 else -27,27 if sd>0 else -21,y,y+1.6,-L,0,2); g.box(sd*21.2-.08,sd*21.2+.08,y+1.6,y+2.7,-L,0,4)
    g.box(-1.1,1.1,y,y+.12,-9,-1,5,x=.5); g.box(-1.1,1.1,y,y+.12,-29,-21,5,x=.5); Lr.append(g.out()); return join(Lr)
parts['tunnel']=tunnel()
def portal(): # the end of the tunnel in the city: a big stone front
    Lr=[]; HW,TOP,RG,YG=150,96,45.,0.
    def f(u,v): a=u*TAU; dx,dy=np.sin(a),np.cos(a); xe=HW/np.maximum(np.abs(dx),1e-6); ye=np.where(dy>0,TOP/np.maximum(dy,1e-6),60/np.maximum(-dy,1e-6)); r=RG+(np.minimum(xe,ye)-RG)*v; return np.stack([dx*r,dy*r,0*r],-1)
    q=shell(f,96,8,2); q['uv']=q['p'][:,:2].copy(); Lr.append(q); g=G()
    def rf(u,v): a=-u*TAU; k=v*3; r=np.interp(k,[0,1,2,3],[RG+7,RG+6.4,RG+.4,RG-.4]); z=np.interp(k,[0,1,2,3],[-.5,5,7,-6]); return np.stack([np.sin(a)*r,np.cos(a)*r,z],-1)
    Lr.append(shell(rf,64,6,2,(280,20))); 
    for sd in(-1,1):
        for x in(62,92,122): g.box(sd*x-4,sd*x+4,-60,TOP+6,-1,6,2); g.box(sd*x-1,sd*x+1,-20,TOP-14,6,6.5,5,x=.5)
    g.box(-HW-4,HW+4,TOP,TOP+7,-6,9,2,3); g.box(-HW-4,HW+4,TOP+12,TOP+15,-6,5,2,3); g.box(-120,120,TOP+7,TOP+12,-4,2,7); Lr.append(g.out()); return join(Lr)
parts['portal']=portal()
# ------------------------------------------------------------ rock arches (melted together in Blender, then wind and rain)
def arch(seed,w,h,t):
    bpy.ops.wm.read_factory_settings(use_empty=True); m=bpy.data.metaballs.new('m'); m.resolution=5.; m.threshold=.35; ob=bpy.data.objects.new('a',m); bpy.context.collection.objects.link(ob); r=np.random.default_rng(seed)
    for k in range(27):
        a=math.pi*k/26; x=-math.cos(a)*w; y=max(0.,math.sin(a))**.8*h; th=t*(1.25-.45*math.sin(a))*r.uniform(.85,1.2); e=m.elements.new(); e.co=[float(q) for q in(x+r.uniform(-3,3),y+r.uniform(-3,3),r.uniform(-5,5))]; e.radius=float(th*1.9)
    for sd in(-1,1):
        for k in range(7): e=m.elements.new(); e.co=[float(q) for q in(sd*(w+r.uniform(-4,14)),-k*13+4,r.uniform(-9,9))]; e.radius=float(t*(2.3+.14*k))
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); o2=bpy.data.objects.new('b',me); bpy.context.collection.objects.link(o2); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm,faces=bm.faces)
    bmesh.ops.subdivide_edges(bm,edges=bm.edges,cuts=1,use_grid_fill=True); bm.normal_update()
    for v in bm.verts:
        c=v.co; b=mn.noise(Vector((c.x*.03,c.y*.2,c.z*.03)))*2.4; s=((c.y*.16)%1); st=(1.6 if s<.62 else -1.); f=mn.fractal(Vector((c.x*.06,c.y*.09,c.z*.06)),1.,2.,5)*4.2; v.co+=v.normal*(b+st*.8+f)
    bm.to_mesh(me); bm.free(); d=o2.modifiers.new('d','DECIMATE'); d.ratio=min(1,4200/max(1,len(me.polygons))); dg=bpy.context.evaluated_depsgraph_get(); me=o2.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); p=np.array([v.co for v in me.vertices]); n=np.array([v.normal for v in me.vertices]); i=np.array([t_.vertices for t_ in me.loop_triangles]); print('arch',len(i)); return dict(p=p,n=n,uv=p[:,:2].copy(),c=np.tile([1,.2,0],(len(p),1)).astype(float),i=i)
for k,a in enumerate([(3,58,84,13),(8,44,112,11),(15,66,88,15)]): parts[f'arch{k}']=arch(*a)
# ------------------------------------------------------------ rocket, ring to fly through
g=G(); g.tube((0,0,.9),(0,0,-1.1),.10,2,10); g.tube((0,0,-1.1),(0,0,-1.75),.10,5,10,.01,x=.8)
for k in range(4):
    a=k/4*TAU+.785; c,s_=math.cos(a),math.sin(a)
    for z0,z1,w in((.35,.9,.30),(-.75,-.45,.17)): P=[np.array([c*.09,s_*.09,z0]),np.array([c*.09,s_*.09,z1]),np.array([c*(.09+w),s_*(.09+w),z1]),np.array([c*(.09+w),s_*(.09+w),z0+(z1-z0)*.6])]; g.quad(*P,[[0,0]]*4,4); g.quad(*P[::-1],[[0,0]]*4,4)
parts['rocket']=g.out()
def ringg(u,v): a=u*TAU; b=v*TAU; r=1+.030*np.cos(b); return np.stack([np.sin(a)*r,np.cos(a)*r,.055*np.sin(b)],-1)
q=shell(ringg,96,8,5,(12,1),flip=False,x=.5); c=q['p']/np.linalg.norm(q['p'][:,:2],axis=1)[:,None]; c[:,2]=0; o=((q['p']-c)*q['n']).sum(); q['n']*=np.sign(o); q['i']=q['i'] if o>0 else q['i'][:,::-1]; parts['ring']=q
# where things stand
Y,ui,L=spline(); s_=lambda x,z: int(np.argmin((Y[:,0]-x)**2+(Y[:,2]-z)**2)); a,b=s_(1402,-3300),s_(3200,-1950); tun=[]; n=(b-a)
idx=np.linspace(a,b,28).round().astype(int); json.dump(dict(info=info,city=city,parks=parks,bridges=br,tun=np.round(Y[idx,:3],2).tolist(),tp=np.round(Y[a:b+1:4,:3],2).tolist(),dam=[*np.round(Y[a,:3],2).tolist(),round(float(math.atan2(Y[a+3,0]-Y[a-3,0],-(Y[a+3,2]-Y[a-3,2]))),4)],arch=[]),open('/home/claude/rivals/wings/data/city.json','w'),separators=(',',':'))
print('tunnel',round(float(np.linalg.norm(np.diff(Y[a:b+1,:3],axis=0),axis=1).sum())),'m; size',pack(OUT+'scene.adm',parts,{'info':info})//1024,'KB')
