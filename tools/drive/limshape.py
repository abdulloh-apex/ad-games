# our own limousine as one smooth formula: f(x,y,z) < 0 is inside. front looks to +y, z is up, metres
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d
def curve(k,s=.02): # points of a line -> a soft line and its slope
    k=np.array(sorted(k)); p=PchipInterpolator(k[:,0],k[:,1],extrapolate=False); h=.002; u=np.arange(k[0,0]-.4,k[-1,0]+.4,h); v=p(np.clip(u,k[0,0],k[-1,0])); v=gaussian_filter1d(v,s/h,mode='nearest'); g=np.gradient(v,h)
    return (lambda q:np.interp(q,u,v)),(lambda q:np.interp(q,u,g))
def line(k,s=.006): # straight pieces with soft corners
    k=np.array(sorted(k)); h=.001; u=np.arange(k[0,0]-.3,k[-1,0]+.3,h); v=np.interp(u,k[:,0],k[:,1]); v=gaussian_filter1d(v,s/h,mode='nearest'); return lambda q:np.interp(q,u,v)
def smax(a,b,r): h=np.maximum(r-np.abs(a-b),0); return np.maximum(a,b)+h*h/(4*r)
def smin(a,b,r): return -smax(-a,-b,r)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
WY=1.75; WX=.835; R=.392; ZB=1.175
top,_=curve([(2.80,.985),(2.6,1.030),(2.0,1.085),(1.3,1.128),(.9,1.145),(0,1.150),(-1,1.156),(-1.9,1.168),(-2.3,1.150),(-2.7,1.100),(-3.0,1.040)],.04)
nose,_=curve([(.18,2.50),(.28,2.655),(.40,2.705),(.70,2.722),(.95,2.705),(1.06,2.67)],.012)
tail,_=curve([(.20,-2.72),(.33,-2.885),(.60,-2.955),(.86,-2.985),(1.02,-2.985),(1.10,-2.95)],.012)
P,_=curve([(2.75,.925),(2.2,.968),(1.75,.988),(1.0,.976),(0,.976),(-1.0,.982),(-1.75,.998),(-2.4,.978),(-3.0,.925)],.08)
S=line([(.10,-.10),(.22,-.045),(.31,-.020),(.415,-.016),(.44,-.004),(.72,.002),(.985,.006),(1.012,-.004),(1.12,-.040),(1.25,-.10)],.007)
roof,droof=curve([(1.10,1.02),(.98,1.095),(.90,1.150),(.5,1.392),(.16,1.565),(-.05,1.616),(-.50,1.650),(-1.0,1.640),(-1.45,1.590),(-1.76,1.470),(-2.10,1.262),(-2.27,1.150),(-2.45,1.03)],.055)
PG,_=curve([(1.1,.79),(.3,.842),(-.8,.850),(-1.7,.822),(-2.45,.755)],.08)
def yn(x,z): a=np.abs(x); return nose(z)-.075*(a/.9)**2-.235*np.clip((a-.68)/.29,0,1.3)**2.6
def yt(x,z): a=np.abs(x); return tail(z)+.050*(a/.9)**2+.19*np.clip((a-.70)/.28,0,1.3)**2.6
def low0(x,y,z): # the lower body before anything is cut
    a=np.abs(x); e=np.interp(y,[.95,2.66],[.665,.365]); b=.024*ss(.045,-.045,a-e)*ss(.70,1.15,y); t=top(y)+b-.050*(a/.95)**2-.0*a
    t=t+.012*ss(.06,-.06,a-.52)*ss(-2.15,-2.45,y)
    d=(z-t); w=P(y)+S(z); ra=np.hypot(np.abs(y)-WY,z-R); w=w+.012*np.exp(-((ra-.478)/.026)**2)*ss(.18,.30,z)
    d=smax(d,a-w,.085); d=smax(d,y-yn(x,z),.075); d=smax(d,yt(x,z)-y,.085); return smax(d,.195-z,.05)
def ye(x,y): a=np.abs(x); return y+np.where(y>-.5,1,-1)*0+ .115*(a/.75)**2*ss(-.5,.3,y)-.085*(a/.75)**2*ss(-.6,-1.4,y)
def green(x,y,z):
    a=np.abs(x); q=ye(x,y); dr=(z-roof(q)+.040*(a/.65)**2)/np.sqrt(1+droof(q)**2); t=np.maximum(z-1.13,-.2); w=PG(y)-.33*t-.14*t*t; sd=(a-w)/1.06; return smax(dr,sd,.150),dr,sd,q
def rbox(u,v,hu,hv,r): qx=np.abs(u)-hu+r; qy=np.abs(v)-hv+r; return np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-r
def dlo(x,y,z): # side windows
    g,dr,sd,q=green(x,y,z); e=smax(dr+.078,ZB+.004*0-z,.045); e=smax(e,(-1.72+(z-ZB)*.42)-y,.07); return np.maximum(e,-.055-sd)
def wsh(x,y,z):
    g,dr,sd,q=green(x,y,z); e=smax(sd+.072,(.135-q)*.62,.05); return np.maximum(smax(e,1.150-z,.03),-.05-dr)*1.0+np.where(y<-.3,9,0)
def rwin(x,y,z):
    g,dr,sd,q=green(x,y,z); e=smax(sd+.085,(q+1.57)*.62,.05); return np.maximum(smax(e,1.215-z,.05),-.05-dr)+np.where(y>-1.0,9,0)
def gril(x,z): a=np.abs(x); t=(z-.40)/.58; return smax(smax(a-(.262+.052*t),z-(.975-.030*(a/.3)**2),.05),.415-z,.05)
def hlam(x,z): a=np.abs(x); u=a-.690; return rbox(u,z-(.852+.030*u),.188,.050,.018)
def low_in(x,z): a=np.abs(x); return smax(rbox(a*0+np.maximum(a-.40,0),z-.315,.40,.048,.02),a-.80,.03)
def tlam(x,z): a=np.abs(x); return rbox(a-(.780-.05*(z-.84)),z-.840,.060,.150,.020)
def plr(x,z): return rbox(x,z-.735,.285,.085,.02)
def exh(x,z): a=np.abs(x); return rbox(a-.62,z-.318,.105,.036,.014)
def body(x,y,z,parts=False):
    a=np.abs(x); L=low0(x,y,z); d=L
    c=np.minimum(.452-np.hypot(np.abs(y)-WY,z-R),a-.56); d=smax(d,c,.016)
    tub=np.minimum.reduce([.735-a,.78-y,y+1.24,z-.50]); d=smax(d,tub,.02)
    f=np.where(y>1.5,1,-9); b=np.where(y<-1.5,1,-9)
    def cut(d,m,dp,r=.010): return smax(d,-np.maximum(m,-(L+dp)),r)
    d=np.where(y>1.5,cut(cut(cut(d,gril(x,z),.085),hlam(x,z),.055),low_in(x,z),.09),d)
    d=np.where(y<-1.5,cut(cut(cut(d,tlam(x,z),.028),plr(x,z),.022),exh(x,z),.10),d)
    g,dr,sd,q=green(x,y,z); s=np.maximum(g,-(g+.030)); s=np.maximum(s,1.05-z)
    o=np.minimum(np.minimum(dlo(x,y,z),wsh(x,y,z)),rwin(x,y,z)); s=smax(s,-o,.014)
    return smin(d,s,.022)
def grad(f,p,h=.0008):
    g=np.stack([(f(p[:,0]+(i==0)*h,p[:,1]+(i==1)*h,p[:,2]+(i==2)*h)-f(p[:,0]-(i==0)*h,p[:,1]-(i==1)*h,p[:,2]-(i==2)*h))/(2*h) for i in range(3)],1); return g
def surf(f,h=.009,lo=(0,-3.05,.15),hi=(1.08,2.80,1.70),steps=4): # marching cubes on one half, mirrored, then every point is moved onto the true surface
    from skimage.measure import marching_cubes
    X=np.arange(lo[0],hi[0]+h,h); Y=np.arange(lo[1],hi[1]+h,h); Z=np.arange(lo[2],hi[2]+h,h); V=np.empty((len(X),len(Y),len(Z)),'f')
    for j in range(0,len(Y),40): x,y,z=np.meshgrid(X,Y[j:j+40],Z,indexing='ij'); V[:,j:j+40]=f(x,y,z)
    V=np.concatenate([V[:0:-1],V],0); v,F,_,_=marching_cubes(V,0,spacing=(h,h,h)); v+= [-X[-1],lo[1],lo[2]]; v=v.astype('d')
    for _ in range(steps): d=f(v[:,0],v[:,1],v[:,2]); g=grad(f,v); n2=(g*g).sum(1); s=np.clip(d/np.maximum(n2,.25),-h*.6,h*.6); v-=g*s[:,None]
    g=grad(f,v); n=g/np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-6)
    a=v[F[:,1]]-v[F[:,0]]; b=v[F[:,2]]-v[F[:,0]]; c=np.cross(a,b); 
    if ((c*n[F[:,0]]).sum(1)>0).mean()<.5: F=F[:,::-1]
    return v,F,n
def ray(f,p,d,far=1.2,n=240): # first touch from outside along a line, many points at once. p (n,3), d (3,)
    p=np.array(p,'d'); d=np.array(d,'d'); t=np.zeros(len(p)); done=np.zeros(len(p),bool); st=far/n
    for i in range(n+1):
        q=p+d*t[:,None]; v=f(q[:,0],q[:,1],q[:,2]); done|=v<=0; t=np.where(done,t,t+st)
    a=t-st; b=t.copy()
    for _ in range(22): m=(a+b)/2; q=p+d*m[:,None]; v=f(q[:,0],q[:,1],q[:,2]); b=np.where(v<=0,m,b); a=np.where(v<=0,a,m)
    return p+d*b[:,None]
