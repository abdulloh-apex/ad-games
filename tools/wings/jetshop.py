# Jet workshop (Blender). Every skin panel is a sheet P(u,v) in metres. Panel lines, rivets and hatches are drawn on the sheet, paint zones come from the place on the jet. The nose looks to -z.
import numpy as np, math, sys, cairocffi as cairo
from scipy.ndimage import gaussian_filter, zoom, map_coordinates
sys.path.insert(0,'../models'); from plates import Curve
TAU=2*math.pi; clip=lambda x,a=0.,b=1.: np.clip(x,a,b); smooth=lambda a,b,x: (lambda t:t*t*(3-2*t))(clip((x-a)/(b-a)))
class Jet:
    def __init__(s,name,seed=1): s.name=name; s.S=[]; s.x={'noz':[],'hinge':{},'tip':[],'light':[],'pyl':[]}; s.r=np.random.default_rng(seed); s.plain={}
    # n: light mesh (u,v). wm,hm: real size. kind: how the lines are drawn. part: which moving piece. mir: also on the left side
    def add(s,P,n,wm,hm,kind='body',part='body',mir=True,flip=False,den=1.,tag=None,wrapu=False): s.S.append(dict(P=P,n=n,w=wm,h=hm,kind=kind,part=part,mir=mir,flip=flip,den=den,tag=tag or kind,wrapu=wrapu)); return s.S[-1]
    # ---- fuselage: rows of z, y, half width, up, down, squareness. can: canopy z0,z1,half width,height
    def body(s,K,can=None,n=(26,96),chine=None):
        K=np.array(K,float); z=K[:,0]; at=(z-z[0])/(z[-1]-z[0]); C=Curve(K[:,1:],at); L=z[-1]-z[0]; s.K=C; s.z0,s.L=z[0],L; s.can=can
        def P(u,v):
            v=clip(v); q=C(v); y0,w,hu,hd,e=[q[...,i] for i in range(5)]; a=np.pi*(.5-u); c,d=np.cos(a),np.sin(a); x=w*np.abs(c)**(2/e); y=y0+np.where(d>0,hu,hd)*np.sign(d)*np.abs(d)**(2/e); Z=z[0]+L*v
            if can: f=s.foot(Z)*.90; k=smooth(1.0,.86,x/np.maximum(f,1e-3))*(f>.04)*(d>0); y=y-k*np.minimum(.62,(y-(y0-.18)))
            return np.stack([x,y,np.broadcast_to(Z,x.shape)],-1)
        wm=float((np.pi/2*(C(np.linspace(0,1,40))[:,1]+C(np.linspace(0,1,40))[:,2])).mean()); return s.add(P,n,max(wm,1.2),L,'body')
    def foot(s,Z): z0,z1,w,h=s.can[:4]; t=clip((Z-z0)/(z1-z0)); return w*np.sin(np.pi*t**.72)**.62*(t>0)*(t<1)
    def canopy(s): # glass, frame, seat and dash
        z0,z1,w,h,yb,yb1=s.can; T=lambda v: z0+(z1-z0)*v
        def G(u,v): t=clip(v,.004,.996); Z=T(t); f=s.foot(Z); a=np.pi*(1-u); hh=h*np.sin(np.pi*t**.80)**.75; y=yb+(yb1-yb)*t; return np.stack([f*np.sign(np.cos(a))*np.abs(np.cos(a))**.92,y+hh*np.sin(a)**.9,Z],-1)
        s.glass=(G,(20,30)); fr=[]
        rim=lambda sd: (lambda t: np.stack([sd*s.foot(T(t))*1.0,yb+(yb1-yb)*t+.015,T(t)],-1)); t=np.linspace(.004,.996,40)
        for sd in(1,-1): fr.append((rim(sd)(t),.030))
        for q in(.30,.74): u=np.linspace(0,1,17); fr.append((G(u,np.full(17,q))*1.0+np.array([0,.004,0]),.024))
        s.frames=fr
    # ---- a wing: st = rows of span, z front, z back, height, thickness. O origin, S span direction, N up direction. cut=(a,b,c): flap between span a and b behind chord c
    def wing(s,st,O=(0,0,0),S=(1,0,0),N=(0,1,0),part='body',cut=None,flap=None,mir=True,n=(26,14),tag='wing',tip=True,ax=None):
        st=np.array(st,float); O,S,N=[np.array(q,float) for q in(O,S,N)]; sp=st[:,0]; V=lambda x,k: np.interp(x,sp,st[:,k])
        def mk(a,b,c0,c1,pt,nn,round0):
            def P(u,v):
                x=a+(b-a)*v; f,r,y,t=V(x,1),V(x,2),V(x,3),V(x,4); ch=r-f; k=np.abs(2*u-1); k=k**(1.6 if not round0 else 1.15); q=c0+(c1-c0)*k; sg=np.where(u>=.5,1.,-1.) # u: under side from the back to the front, then the top to the back
                th=t*5*(.2969*np.sqrt(np.maximum(q,1e-6))-.1260*q-.3516*q**2+.2843*q**3-.1036*q**4)/.5*.5
                if round0: th=th*np.sqrt(clip((q-c0)/(.10*(c1-c0)+1e-6)+.02))
                th=np.maximum(th,.004/np.maximum(ch,.1)); return O+x[...,None]*S+(y+sg*th*ch*np.where(sg>0,1.05,.85))[...,None]*N+np.stack([np.zeros_like(x),np.zeros_like(x),f+q*ch],-1)
            cm=float((V((a+b)/2,2)-V((a+b)/2,1))*(c1-c0)); return s.add(P,nn,max(2*cm,.3),(b-a)*1.,'wing',pt,mir,tag=tag)
        a0,b0=sp[0],sp[-1]; brk=[q for q in sp[1:-1]]
        def span(a,b,*r): # split where the front edge bends
            e=[a]+[q for q in brk if a+.02<q<b-.02]+[b]
            for i in range(len(e)-1): mk(e[i],e[i+1],r[0],r[1],r[2],(n[0],max(3,round(n[1]*(e[i+1]-e[i])/(b0-a0)))),r[3])
        if cut:
            a,b,c=cut; span(a0,a,0,1,part,False); span(a,b,0,c,part,False); span(b,b0,0,1,part,False) if b<b0-.05 else None; span(a+.03,b-.03,c+.012,1,flap,True)
            h=[O+S*x+N*V(x,3)+np.array([0,0,V(x,1)+(V(x,2)-V(x,1))*c]) for x in(a,b)]; s.x['hinge'][flap]=[h[0].tolist(),(h[1]-h[0]).tolist()]
        else: span(a0,b0,0,1,part,False)
        if tip: # the end of the wing is closed and round
            f,r,y,t=[V(b0,k) for k in(1,2,3,4)]; ch=r-f
            def E(u,v): k=u; th=t*5*(.2969*np.sqrt(np.maximum(k,1e-6))-.1260*k-.3516*k**2+.2843*k**3-.1036*k**4)*.5/.5*.5; a=np.pi*(v-.5); return O+(b0+np.cos(a)*np.maximum(th,.004/ch)*ch*.9)[...,None]*S+(y+np.sin(a)*np.maximum(th,.004/ch)*ch*np.where(a>0,1.05,.85))[...,None]*N+np.stack([np.zeros_like(k),np.zeros_like(k),f+k*ch],-1)
            s.add(E,(14,5),ch,.12,'edge',part,mir,flip=False,tag=tag)
        if ax: s.x['hinge'][part]=[[float(q) for q in ax[0]],[float(q) for q in ax[1]]]
        return O+S*b0+N*V(b0,3)+np.array([0,0,(V(b0,1)+V(b0,2))/2])
    # ---- air intake: rows of z, x, y, half width, half height, squareness. rake: the lip leans
    def intake(s,K,rake=.5,rakex=0.,deep=2.0,mir=True,n=(28,30)):
        K=np.array(K,float); z=K[:,0]; at=(z-z[0])/(z[-1]-z[0]); C=Curve(K[:,1:],at); L=z[-1]-z[0]
        def sec(q,u,sc=1.): x0,y0,w,h,e=[q[...,i] for i in range(5)]; a=u*TAU+.3; c,d=np.cos(a),np.sin(a); lx,ly=np.sign(c)*np.abs(c)**(2/e),np.sign(d)*np.abs(d)**(2/e); return x0+w*lx*sc,y0+h*ly*sc,lx,ly
        def P(u,v): x,y,lx,ly=sec(C(v),u); k=(1-smooth(0,.35,v)); return np.stack([x,y,z[0]+L*v+k*(-rake*ly*C(0.)[3]+rakex*lx*C(0.)[2])],-1)
        def I(u,v): q=C(0.); q=np.broadcast_to(q,u.shape+(5,)); sc=.955-.02*smooth(0,.05,v)-.25*v; x,y,lx,ly=sec(q,u,1.); x0,y0=q[...,0],q[...,1]; x=x0+(x-x0)*np.where(v<.001,1,sc)*1.; y=y0+(y-y0)*np.where(v<.001,1,sc); return np.stack([x*(1-.25*v)+0*v,y,z[0]+deep*v+(1-v)*(-rake*ly*q[...,3]+rakex*lx*q[...,2])],-1)
        s.add(P,n,float(4*(K[:,3]+K[:,4]).mean()),L,'body',mir=mir,tag='intake',wrapu=True); s.add(I,(n[0],10),2.,deep,'duct',mir=mir,flip=True,den=.5,tag='duct',wrapu=True)
        def D(u,v): e=I(u,np.ones_like(u)); c=e.mean(axis=tuple(range(e.ndim-1))); return c+(e-c)*v[...,None]
        s.add(D,(n[0],4),1.4,.7,'fan',mir=mir,flip=False,den=.8,tag='fan',wrapu=True)
    # ---- engine nozzle: 16 leaves, inside hot metal
    def nozzle(s,x,y,z,r,l=.85,mir=None,sq=1.,k=.80,leaves=16):
        mir=(x>0) if mir is None else mir
        def P(u,v): a=u*TAU; f=(u*leaves)%1; st=np.abs(f-.5)*2; R=r*(1.03-(1.03-k)*v**1.5)*(1+.016*(1-st**6)); e=v+.07*(v>.95)*(1-st)**1.; return np.stack([x+R*np.cos(a)*sq,y+R*np.sin(a),z+l*e],-1)
        def I(u,v): a=u*TAU; f=(u*leaves)%1; st=np.abs(f-.5)*2; R=r*(k-.02+(.90-k)*v)*(1+.012*(1-st**6)*(1-v)); return np.stack([x+R*np.cos(a)*sq,y+R*np.sin(a),z+l*(1+.07*(v<.05)*(1-st))-v*(l+.55)],-1)
        def D(u,v): a=u*TAU; R=r*.88*v; return np.stack([x+R*np.cos(a)*sq,y+R*np.sin(a),np.full_like(v,z-.54)-.10*np.cos(v*9)*(v<.9)],-1)
        s.add(P,(leaves*4,9),TAU*r,l,'noz',mir=mir,tag='noz',wrapu=True,den=1.2); s.add(I,(leaves*2,8),TAU*r*.8,l+.5,'nozin',mir=mir,flip=True,tag='nozin',wrapu=True,den=.7); s.add(D,(leaves*2,6),1.4,.7,'hot',mir=mir,flip=True,tag='hot',wrapu=True,den=.6)
        for sd in((1,-1) if mir else (1,)): s.x['noz'].append([x*sd,y,z+l,r*k,sq])
    # ---- small round things: a line with radii
    def rod(s,P0,P1,R,n=(12,8),mir=True,part='body',tag='metal',rows=None):
        P0,P1=np.array(P0,float),np.array(P1,float); d=P1-P0; L=np.linalg.norm(d); d/=L; e=np.cross(d,[0,1,0.01]); e/=np.linalg.norm(e); f=np.cross(d,e); q=Curve(R,rows)
        def P(u,v): a=u*TAU; r=q(v); return P0+d*(L*v)[...,None]+(r*np.cos(a))[...,None]*e+(r*np.sin(a))[...,None]*f
        s.add(P,n,.5,L,'rod',part,mir,flip=True,tag=tag,wrapu=True,den=.7)
    def light(s,p,c): s.x['light'].append([*[round(float(q),3) for q in p],c])
# ------------------------------------------------------------ drawing on the sheets
def surf(w,h): a=cairo.ImageSurface(cairo.FORMAT_A8,w,h); return a,cairo.Context(a)
def arr(a,w,h): a.flush(); return np.frombuffer(a.get_data(),np.uint8).reshape(h,a.get_stride())[:,:w].astype(np.float32)/255
def rr(c,x,y,w,h,r): c.new_sub_path(); c.arc(x+w-r,y+r,r,-1.571,0); c.arc(x+w-r,y+h-r,r,0,1.571); c.arc(x+r,y+h-r,r,1.571,3.142); c.arc(x+r,y+r,r,3.142,4.712); c.close_path()
def zig(c,x,y,w,h,t): # hatch with teeth in front and behind
    m=max(1,round(w/t)); c.move_to(x,y)
    for i in range(m): c.line_to(x+w*(i+.5)/m,y-t*.45); c.line_to(x+w*(i+1)/m,y)
    c.line_to(x+w,y+h)
    for i in range(m,0,-1): c.line_to(x+w*(i-.5)/m,y+h+t*.45); c.line_to(x+w*(i-1)/m,y+h)
    c.close_path()
def lines(q,W,H,D,r): # -> grooves, rivets, tint. x goes across (u), y along (v)
    g,G=surf(W,H); v,V=surf(W,H); t=np.zeros((H,W),np.float32); w,h=W/D,H/D; k=q['kind']
    for c in(G,V): c.scale(D,D); c.set_source_rgba(1,1,1,1)
    G.set_line_width(max(.011,1.5/D)); G.set_line_join(1)
    def riv(x0,y0,x1,y1,s=.055):
        L=math.hypot(x1-x0,y1-y0); m=int(L/s)
        for i in range(m): f=(i+.5)/m; V.arc(x0+(x1-x0)*f,y0+(y1-y0)*f,max(.0062,.75/D),0,TAU); V.fill()
    def line(x0,y0,x1,y1,rv=True):
        G.move_to(x0,y0); G.line_to(x1,y1); G.stroke()
        if rv:
            n=(y1-y0,x0-x1); L=math.hypot(*n) or 1; o=.035; riv(x0+n[0]/L*o,y0+n[1]/L*o,x1+n[0]/L*o,y1+n[1]/L*o); riv(x0-n[0]/L*o,y0-n[1]/L*o,x1-n[0]/L*o,y1-n[1]/L*o)
    def fill(x0,y0,x1,y1,a): t[int(y0*D):int(y1*D)+1,int(x0*D):int(x1*D)+1]+=a
    if k=='body':
        ys=[.35]; 
        while ys[-1]<h-.5: ys.append(ys[-1]+r.uniform(.75,1.35))
        ys=ys[:-1]; xs=[0]+[f*w for f in(.17,.36,.56,.76)]+[w]
        for y in ys: line(0,y,w,y)
        for i in range(len(ys)+1):
            a=ys[i-1] if i else 0; b=ys[i] if i<len(ys) else h
            for j in range(1,5):
                if r.random()<.72: x=xs[j]+r.uniform(-.02,.02)*w; line(x,a,x,b,r.random()<.5)
            for j in range(5):
                fill(xs[j],a,xs[j+1],b,r.uniform(-1,1)); cw,ch=xs[j+1]-xs[j],b-a
                if r.random()<.55 and cw>.2 and ch>.3:
                    ww,hh=cw*r.uniform(.4,.7),ch*r.uniform(.3,.6); x,y=xs[j]+(cw-ww)*r.uniform(.2,.8),a+(ch-hh)*r.uniform(.25,.75)
                    if r.random()<.35: zig(G,x,y,ww,hh,.09); G.stroke()
                    else: rr(G,x,y,ww,hh,.03); G.stroke()
                    for(sx,sy) in((.1,.12),(.9,.12),(.1,.88),(.9,.88),(.5,.12),(.5,.88)): V.arc(x+ww*sx,y+hh*sy,.011,0,TAU); V.fill()
                    fill(x,y,x+ww,y+hh,r.uniform(-.9,.9))
        for _ in range(3): # gills
            x,y=r.uniform(.2,.75)*w,r.uniform(.3,.85)*h
            for i in range(6): G.move_to(x,y+i*.045); G.line_to(x+.22,y+i*.045); G.set_line_width(.018); G.stroke()
            G.set_line_width(max(.011,1.5/D))
    elif k=='wing':
        for f in(.06,.16,.30,.40,.60,.70,.84,.94): line(w*f,0,w*f,h,f not in(.40,.60))
        y=.25
        while y<h-.12:
            for a,b in((.06,.30),(.30,.40),(.60,.70),(.70,.94)):
                if r.random()<.85: line(w*a,y,w*b,y)
            for a,b in((0,.16),(.16,.30),(.30,.5),(.5,.70),(.70,.84),(.84,1)): fill(w*a,y,w*b,y+.8,r.uniform(-1,1))
            for sd in(.18,.72):
                if r.random()<.6 and w>1.2: ww=w*.10; rr(G,w*sd,y+.12,ww,.28,.05); G.stroke(); [ (V.arc(w*sd+ww*a,y+.12+.28*b,.010,0,TAU),V.fill()) for a in(.12,.88) for b in(.15,.85)]
            y+=r.uniform(.55,.95)
    elif k=='scales': # rows of round scales, each one lies on the next
        st=.62; r_=int(h/st)+2; m=max(4,round(w/(st*1.05))); yy,xx=np.mgrid[0:H,0:W].astype(np.float32)/D; best=np.zeros((H,W),np.float32); 
        for off in(0,1,2): # nearest scale in three rows
            row=np.floor(yy/st)+off; cx=(np.floor(xx/(w/m)+.5*(row%2))+.5-.5*(row%2))*(w/m); cy=row*st; d=np.hypot((xx-cx)/(w/m*.62),(yy-cy)/(st*1.45)); z=np.where(d<1,(1-d*d)*.55+.45-off*.18+.25*(yy-cy)/st*.5,0); best=np.maximum(best,z)
        return arr(g,W,H),np.clip(best,0,1),t
    elif k=='rays':
        yy,xx=np.mgrid[0:H,0:W].astype(np.float32); a=.5+.5*np.cos(xx/W*TAU*22+np.sin(yy/H*3)*.8); return arr(g,W,H)*0,(a**2*.5).astype(np.float32),t
    elif k=='edge': pass
    elif k in('noz','nozin'):
        for i in range(16): x=w*i/16; G.move_to(x,0); G.line_to(x,h); G.stroke()
        for y in(.12,.2): G.move_to(0,h*y); G.line_to(w,h*y); G.stroke()
    elif k=='rod':
        for y in(.3,.7): G.move_to(0,h*y); G.line_to(w,h*y); G.stroke()
    return arr(g,W,H),arr(v,W,H),t
