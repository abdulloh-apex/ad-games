# the tower with the spiral railway and the castle in pieces. Colour number of a corner = place in the palette
import re, math, numpy as np
src=open('scenery.py').read(); exec(src[:src.index('BL={}')])
import json
def helix(t,H=176.,T=5.2): # t 0..1 -> place on the track
    a=t*T*TAU; r=47-33*t**.85; return np.array([math.cos(a)*r,3+H*t,math.sin(a)*r])
def make():
    P={}; g=G(); H=196.; w=lambda y: 33*(1-y/H)**1.75+2.2; lv=[0,14,29,45,62,80,99,119,140,160,178,192]
    for a,b in zip(lv[:-1],lv[1:]): # four legs of lattice
        A,B=w(a),w(b); r=.9*(1-a/H)+.28
        for sx in(-1,1):
            for sz in(-1,1): g.tube((A*sx,a,A*sz),(B*sx,b,B*sz),r,1,6,r*.93)
        for sx,sz in((1,0),(-1,0),(0,1),(0,-1)):
            c=lambda s,q,y: (q*sx+s*q*abs(sz),y,q*sz+s*q*abs(sx)); g.tube(c(-1,A,a),c(1,B,b),r*.42,1,5); g.tube(c(1,A,a),c(-1,B,b),r*.42,1,5); g.tube(c(-1,B,b),c(1,B,b),r*.6,1,5)
            if a<30: g.tube(c(-1,A,a),c(-.34,(A+B)/2,(a+b)/2),r*.4,1,5); g.tube(c(1,A,a),c(.34,(A+B)/2,(a+b)/2),r*.4,1,5)
    for y,e in((62,2.6),(119,2.2),(178,2.4)): q=w(y)+e; g.box(-q,q,y-.7,y,-q,q,2,2); g.box(-q,q,y,y+1.3,-q,-q+.2,1); g.box(-q,q,y,y+1.3,q-.2,q,1); g.box(-q,-q+.2,y,y+1.3,-q,q,1); g.box(q-.2,q,y,y+1.3,-q,q,1)
    g.ring(circ(3.4,16),178,186,3,2,smooth=True); g.ring(circ(4.2,16),186,187,2,2,2); g.ring(circ(3.6,16),187,192,1,None,P1=circ(.5,16),smooth=True); g.tube((0,191,0),(0,214,0),.35,2,6,.06); g.box(-.5,.5,214,215,-.5,.5,5)
    n=460; F=[]
    for k in range(n+1): t=k/n; p=helix(t); d=helix(min(1,t+.002))-helix(max(0,t-.002)); d/=np.linalg.norm(d); s=np.cross(d,[0,1,0]); s/=np.linalg.norm(s); u=np.cross(s,d); F.append((p,d,s,u))
    for k in range(n): # deck, rails, posts
        (p,d,s,u),(p2,_,s2,u2)=F[k],F[k+1]
        def slab(x0,x1,y0,y1,m):
            a=[p+s*x0+u*y1,p+s*x1+u*y1,p2+s2*x1+u2*y1,p2+s2*x0+u2*y1]; b=[p+s*x0+u*y0,p+s*x1+u*y0,p2+s2*x1+u2*y0,p2+s2*x0+u2*y0]; z=[[0,0]]*4
            for q in((a[0],a[1],a[2],a[3]),(b[3],b[2],b[1],b[0]),(b[1],b[2],a[2],a[1]),(b[3],b[0],a[0],a[3])): g.quad(*q,z,m)
        slab(-2.1,2.1,-.55,-.15,2); slab(-.95,-.75,-.15,.12,4); slab(.75,.95,-.15,.12,4); slab(1.95,2.1,-.15,.75,1)
        if k%6==0: y=p[1]; q=min(w(y),abs(p[0])+abs(p[2])); a=math.atan2(p[2],p[0]); i=np.array([math.cos(a),0,math.sin(a)]); rr_=w(min(y+3,H))/max(abs(i[0]),abs(i[2])); g.tube(p-u*.5,i*min(rr_,np.hypot(p[0],p[2])-1)+np.array([0,min(y+5,H-6),0]),.26,1,5)
        if k%6==3 and p[1]<20: g.tube(p-u*.5,(p[0],-2,p[2]),.4,1,5)
    P['tower']=g.out()
    def wag(front): # wagon, 8.4 m, nose to -z
        g=G(); L=4.1; g.box(-1.35,1.35,.55,1.35,-L,L,6,6); g.ring(rect(-1.35,1.35,-L,L),1.35,3.0,7,6,P1=rect(-1.22,1.22,-L+(1.6 if front else .05),L-.05)); g.box(-1.1,1.1,3.0,3.25,-L+(1.9 if front else .2),L-.2,6)
        for sd in(-1,1):
            for k in range(4): z=-L+1.9+k*1.75 if front else -L+1.0+k*2.05; e=.0; x=1.37*sd; y0,y1=1.65,2.55; q=[(x*.985,y0,z+.6),(x*.985,y0,z-.6),(x*.945,y1,z-.6),(x*.945,y1,z+.6)]; q=q if sd>0 else q[::-1]; g.quad(*q,[[0,0]]*4,8)
            for z in(-2.6,2.6): g.box(sd*.85-.12,sd*.85+.12,.1,.75,z-.9,z+.9,4)
        if front: g.box(-.9,-.45,.8,1.15,-L-.08,-L,5); g.box(.45,.9,.8,1.15,-L-.08,-L,5)
        return g.out()
    P['loco']=wag(True); P['wagon']=wag(False)
    # ---- castle: every piece knows its middle, its turn, and where it hides at the start
    K=[]; 
    def piece(f,o): h=G(); f(h); q=h.out(); c=(q['p'].min(0)+q['p'].max(0))/2; q['uv']=np.tile([o,0.],(len(q['p']),1)); q['pv']=np.tile(c,(len(q['p']),1)); K.append(q)
    def tower(x,z,r,h,o,roof=True):
        for i in range(3): a,b=h*i/3,h*(i+1)/3; piece(lambda g: (g.ring(circ(r,18,x,z),a,b,0,0,0,smooth=True),g.ring(circ(r+.25,18,x,z),b-.8,b,3,3,3,smooth=True)),o+.05*i)
        piece(lambda g: (g.ring(circ(r,18,x,z),h,h+2.4,0,None,None,P1=circ(r+1.3,18,x,z),smooth=True),g.ring(circ(r+1.3,18,x,z),h+2.4,h+5.,0,0,smooth=True),[g.box(x+math.sin(k/9*TAU)*(r+.8)-.6,x+math.sin(k/9*TAU)*(r+.8)+.6,h+5,h+6.5,z+math.cos(k/9*TAU)*(r+.8)-.6,z+math.cos(k/9*TAU)*(r+.8)+.6,0) for k in range(9)]),o+.17)
        if roof: piece(lambda g: (g.ring(circ(r+.6,18,x,z),h+5.,h+5.+r*2.9,1,None,1,P1=circ(.12,18,x,z),smooth=True),g.tube((x,h+4.6+r*2.9,z),(x,h+10+r*2.9,z),.14,4,5),g.quad((x,h+7.4+r*2.9,z),(x+3.6,h+8.2+r*2.9,z+.6),(x+3.6,h+9.4+r*2.9,z+.6),(x,h+9.8+r*2.9,z),[[0,0]]*4,2),g.quad((x,h+9.8+r*2.9,z),(x+3.6,h+9.4+r*2.9,z+.6),(x+3.6,h+8.2+r*2.9,z+.6),(x,h+7.4+r*2.9,z),[[0,0]]*4,2)),o+.24)
        for k in range(4): a=k/4*TAU+.6; piece(lambda g: g.box(x+math.sin(a)*r-.45,x+math.sin(a)*r+.45,h*.62,h*.62+2.4,z+math.cos(a)*r-.45,z+math.cos(a)*r+.45,5),o+.22)
    for i in range(4):
        for k in range(4): a=-34+17*i,-34+17*k; piece(lambda g: g.box(a[0],a[0]+17,-3,1.4,a[1],a[1]+17,3,6),.02+.02*((i+k)%4))
    for sd,ax in((-1,0),(1,0),(-1,1),(1,1)):
        for k in range(5):
            u0=-28+k*11.2; gate=sd==1 and ax==1 and k==2
            def wal(g):
                y0=11 if gate else 1.4
                for (a,b,c,d,y,y2,m) in((u0,u0+11.2,29,32,y0,15,0),(u0,u0+11.2,28.4,32.6,14.2,15.2,3)): X=(sd*c,sd*d) if sd>0 else (sd*d,sd*c); (g.box(X[0],X[1],y,y2,a,b,m) if ax==0 else g.box(a,b,y,y2,X[0],X[1],m))
                for q in range(4): e=u0+.6+q*2.8; X=(31.2,32.4) if sd>0 else (-32.4,-31.2); (g.box(X[0],X[1],15.2,17,e,e+1.5,0) if ax==0 else g.box(e,e+1.5,15.2,17,X[0],X[1],0))
            piece(wal,.16+.02*k+.03*ax)
    piece(lambda g: (g.box(-7.6,-4.6,1.4,20,27.5,34,0),g.box(4.6,7.6,1.4,20,27.5,34,0),g.box(-8,8,18.5,20.5,27,34.5,3)),.34); piece(lambda g: [g.box(-4.4+k*1.25,-4.1+k*1.25,1.4,11.4,30.2,30.6,4) for k in range(8)],.40); piece(lambda g: g.box(-4.4,4.4,1.0,1.4,34,46,7),.44)
    for x in(-31,31):
        for z in(-31,31): tower(x,z,5.6,24,.24+.03*(x>0)+.04*(z>0))
    for i in range(3): y=1.4+i*9; piece(lambda g: (g.box(-14,14,y,y+9,-16,8,0,0),g.box(-14.5,14.5,y+8.2,y+9,-16.5,8.5,3)),.40+.04*i)
    for x in(-9,-3,3,9): piece(lambda g: (g.box(x-1,x+1,16,21,7.9,8.4,5),g.box(x-1,x+1,6,10,7.9,8.4,5)),.54)
    piece(lambda g: (g.quad((-15,28.4,9),(15,28.4,9),(15,40,-4),(-15,40,-4),[[0,0]]*4,1),g.quad((15,28.4,-17),(-15,28.4,-17),(-15,40,-4),(15,40,-4),[[0,0]]*4,1),g.quad((15,28.4,9),(15,28.4,-17),(15,40,-4),(15,40,-4),[[0,0]]*4,0),g.quad((-15,28.4,-17),(-15,28.4,9),(-15,40,-4),(-15,40,-4),[[0,0]]*4,0)),.58); tower(0,-14,6.4,46,.56); tower(-14,8,3.6,34,.50); tower(14,8,3.6,34,.52)
    q=join_(K); P['castle']=q; pc=np.concatenate([k['pv'] for k in K]); lo,hi=pc.min(0),pc.max(0); q['c'][:,0]=1; P['castle_pv']=dict(p=pc,n=np.zeros_like(pc),i=np.zeros((1,3),int))
    print('castle pieces',len(K)); print('wonders',pack(OUT+'wonders.adm',P,{'helix':[176.,5.2]})//1024,'KB')
def join_(L):
    o=0; I=[]
    for m in L: I.append(np.asarray(m['i'])+o); o+=len(m['p'])
    return dict(p=np.concatenate([m['p'] for m in L]),n=np.concatenate([m['n'] for m in L]),uv=np.concatenate([m['uv'] for m in L]),c=np.concatenate([m['c'] for m in L]),i=np.concatenate(I))
