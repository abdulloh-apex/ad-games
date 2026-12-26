# blue hour over the city: the cloud picture of sky.c with the colours of the sky after sunset, and a low dark skyline of hills
import numpy as np; from PIL import Image
a=np.fromfile('c2.f',np.float32).reshape(640,2048,3); L=a.mean(2); H,W=L.shape
el=90-(np.arange(H)+.5)/H*100; az=((np.arange(W)+.5)/W-.5)*360; E,A=np.meshgrid(el,az,indexing='ij'); e=np.clip(E,0,90)
da=np.abs((A-40+180)%360-180); near=np.exp(-(da/62)**2)
def mix(a,b,t): return a+(b-a)*t[...,None]
zen=np.array([.018,.042,.120]); mid=np.array([.050,.098,.215]); hor=np.array([.150,.150,.225]); org=np.array([.95,.38,.105]); pk=np.array([.42,.185,.19])
t=np.clip(e/90,0,1); c=mix(np.ones(L.shape+(3,))*mid,zen,np.clip((e-18)/60,0,1)**.8); c=mix(c,hor,np.exp(-(e/9)**1.2)*.9); c=mix(c,pk,near*np.exp(-(e/13)**1.4)*.9); c=mix(c,org,near**1.6*np.exp(-(e/5.2)**1.5))
# clouds: how much brighter or darker than the clear sky around
from scipy.ndimage import gaussian_filter
L=np.exp(gaussian_filter(np.log(L+1e-5),(1.6,1.6),mode=('nearest','wrap'))); lg=np.log(L+1e-5); sm=gaussian_filter(lg,(26,90),mode=('nearest','wrap')); d=np.clip((lg-sm),-1.2,1.6)
R=a[...,0]/np.maximum(a[...,2],1e-5); cl=np.clip((gaussian_filter(lg,(1.2,1.2),mode=('nearest','wrap'))-gaussian_filter(np.percentile(lg,30,axis=1,keepdims=True),(6,0)))/1.4,0,1); cl=cl*cl*(3-2*cl); cl*=np.clip(e/4,0,1)
lit=mix(np.ones(L.shape+(3,))*np.array([.085,.105,.175]),np.array([.70,.27,.15]),near**.8*np.exp(-((e-7)/20)**2)); c=mix(c,lit*np.exp(d*.55)[...,None],cl*.72); c*=np.exp(d*.18)[...,None]
rng=np.random.default_rng(5); st=np.zeros((H,W)); n=900; y=(rng.random(n)**.9*330).astype(int); x=rng.integers(0,W,n); st[y,x]=rng.random(n)**5*.9; c+=st[...,None]*(1-cl[...,None])*np.clip((e-20)/30,0,1)[...,None]*np.array([.9,.95,1.])*(1-near[...,None]*.7)
c.astype(np.float32).tofile('city.f')
# far hills, dark, with the glow of the town at their foot
h=512; w=4096; r=np.zeros((h,w,4),np.float32); xs=np.arange(w)/w*2*np.pi; prof=0
for k in range(1,60): prof=prof+rng.normal()*np.cos(k*xs+rng.random()*6.28)/k**1.25
prof=(prof-prof.min())/(prof.max()-prof.min())*2.0+.5
ang=15-(np.arange(h)+.5)/h*17
for i in range(w): r[:,i,3]=np.clip((prof[i]-ang)/.05,0,1)
aa=np.abs((np.arange(w)/w*360-180-40+180)%360-180); nn=np.exp(-(aa/60)**2); col=np.array([.030,.036,.062])[None]+nn[:,None]*np.array([.10,.045,.02])[None]; g=np.exp(-np.clip(ang,0,9)/.7)[:,None,None]; r[...,:3]=(col[None]*(1+1.4*g*np.array([1.2,.9,.7])))*r[...,3:]
r.tofile('city.r')
