# Skybreak: the ground (cracked stone plates that repeat) and the stone grain. Run: python textures.py
import numpy as np, os
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__)); O=os.path.join(H,'..','..','skybreak','models'); r=np.random.default_rng(4); N=1024
def fbm(n,o0,oc,a=.5,sx=1,sy=1):
    out=np.zeros((n,n)); amp=1; y,x=np.mgrid[0:n,0:n]/n
    for k in range(oc):
        o=o0*2**k; gx,gy=o*sx,o*sy; g=r.random((gy,gx)); u,v=x*gx,y*gy; i,j=u.astype(int),v.astype(int); f=u-i; g_=v-j; f=f*f*(3-2*f); g_=g_*g_*(3-2*g_); A=lambda a_,b_: g[a_%gy,b_%gx]
        out+=amp*((A(j,i)*(1-f)+A(j,i+1)*f)*(1-g_)+(A(j+1,i)*(1-f)+A(j+1,i+1)*f)*g_); amp*=a
    return (out-out.min())/(out.max()-out.min())
# plates: jittered six-corner grid
nx,ny=7,8; P=[]
for j in range(ny):
    for i in range(nx): P.append(((i+.5*(j%2)+.25+r.uniform(-.27,.27))/nx,(j+.5+r.uniform(-.27,.27))/ny))
P=np.array(P); y,x=(np.mgrid[0:N,0:N]+.5)/N; wx,wy=(fbm(N,8,4)-.5)*.035,(fbm(N,8,4)-.5)*.035; X,Y=x+wx,y+wy
D=np.full((3,N,N),9.); I=np.zeros((N,N),int); pts=[(p+np.array([a,b]),k) for k,p in enumerate(P) for a in(-1,0,1) for b in(-1,0,1)]
pts=[q for q in pts if -.25<q[0][0]<1.25 and -.25<q[0][1]<1.25]; d=np.stack([np.hypot(X-q[0][0],(Y-q[0][1])) for q in pts]); s=np.argsort(d,0)[:2]; a,b=np.take_along_axis(d,s[:1],0)[0],np.take_along_axis(d,s[1:2],0)[0]; ids=np.array([q[1] for q in pts]); I=ids[s[0]]; pa=np.array([q[0] for q in pts]); A,B=pa[s[0]],pa[s[1]]; e=(b*b-a*a)/(2*np.hypot(A[...,0]-B[...,0],A[...,1]-B[...,1])+1e-6)
wd=.0022+.0042*fbm(N,6,3)**1.5; crack=np.clip(1-e/wd,0,1); lip=np.clip(e/(wd*3.2),0,1)**.6; tone=r.uniform(.0,1,len(P))[I]; tilt=r.uniform(-1,1,(len(P),2))[I]; f1,f2=fbm(N,5,6,.55),fbm(N,24,5,.6); small=np.clip(1-np.abs(fbm(N,9,5,.55)-.5)/.012,0,1)*(fbm(N,3,2)>.52)
h=lip*.55+.10*(tilt[...,0]*(X-A[...,0])+tilt[...,1]*(Y-A[...,1]))*6+f1*.16+f2*.05-small*.10-crack*.5
def normal(h,k):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; n=np.stack([-dx,dy,np.ones_like(h)],-1); return n/np.linalg.norm(n,axis=-1,keepdims=True)
n=normal(h,5.5); Image.fromarray(((n*.5+.5)*255).astype('u1')).save(os.path.join(O,'ground_n.webp'),quality=88)
C=np.stack([np.clip(1-crack*.86-small*.4,0,1)*(.55+.45*lip),.5*tone+.5*f1,f2],-1); Image.fromarray((C*255).astype('u1')).save(os.path.join(O,'ground_c.webp'),quality=88)
# stone grain for the columns: long lines up and down, small holes
g=fbm(512,6,6,.58,3,1)*.6+fbm(512,8,5,.6)*.4; hol=np.clip((fbm(512,40,2)-.74)/.08,0,1); g=g-.35*hol; g=(g-g.min())/(g.max()-g.min()); n=normal(g,3.2); Image.fromarray(np.concatenate([((n*.5+.5)*255),g[...,None]*255],-1).astype('u1')).save(os.path.join(O,'stone.webp'),quality=88)
print({f:os.path.getsize(os.path.join(O,f))//1024 for f in os.listdir(O)})
