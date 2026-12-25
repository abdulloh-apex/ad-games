# packs the land for the game: heights (16 bit, differences, gzip) and a picture with open sky, forest and gravel. Also the trees' places come from the forest picture
import numpy as np, gzip, json
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom
from path import spline, river
N=2048; W=12288; D='/home/claude/rivals/wings/data/'; a=np.memmap('/home/claude/work/w/land.f32',np.float32,'r').reshape(-1,N,N); h=np.array(a[0]); flow=np.array(a[1]); pd=np.array(a[2]); ps=np.array(a[3]); ao=np.array(a[4])
sm=lambda a,b,x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
q=np.round((h+64)*8).astype(np.int64); assert q.min()>=0 and q.max()<65536
p=np.zeros_like(q); p[0,1:]=q[0,:-1]; p[1:,0]=q[:-1,0]; A,B,C=q[1:,:-1],q[:-1,1:],q[:-1,:-1]; p[1:,1:]=np.where(C>=np.maximum(A,B),np.minimum(A,B),np.where(C<=np.minimum(A,B),np.maximum(A,B),A+B-C)) # same guess as in the game
d=q-p; z=np.where(d>=0,2*d,-2*d-1).astype(np.uint16); raw=np.concatenate([(z&255).astype(np.uint8).ravel(),(z>>8).astype(np.uint8).ravel()]).tobytes(); g=gzip.compress(raw,9); open(D+'land.bin','wb').write(g); print('heights',len(g)//1024,'KB')
gy,gx=np.gradient(gaussian_filter(h,1.),6.); sl=1/np.sqrt(1+gx*gx+gy*gy); X,Z=np.meshgrid((np.arange(N)+.5)*6-W/2,(np.arange(N)+.5)*6-W/2)
r=np.random.default_rng(5); nz=lambda s,seed: (lambda f: f/f.std())(gaussian_filter(np.random.default_rng(seed).normal(size=(N,N)),s,mode='wrap'))
riv=river(); from scipy.spatial import cKDTree; rd,ri=cKDTree(riv[:,:2]).query(np.stack([X.ravel(),Z.ravel()],1),workers=2); rd=rd.reshape(N,N)-riv[ri,3].reshape(N,N)
n1=nz(26,1)*.6+nz(9,2)*.4; F=sm(.80,.90,sl)*sm(5,13,h)*(1-sm(500,690,h+60*n1))*sm(-1.05,.05,n1+.75*sm(20,260,pd)-.5*sm(.94,1,sl)*(pd<0))*sm(6,34,rd)
city=(np.abs(X-3200)<1010)&(Z>-1750)&(Z<2190); can=(ps>.715)&(ps<.94)&(pd<210); F[city]=0; F*=1-can*.92; F*=1-sm(330,120,np.abs(Z+1780))*sm(1750,1350,np.abs(X+2860))*.8; F=gaussian_filter(F.astype(np.float32),1.2)
fl=np.log1p(gaussian_filter(flow,1.0)); fl=np.clip(fl/np.percentile(fl,99.5),0,1); ex=np.clip(ao,0,1)
small=lambda x: x.reshape(N//2,2,N//2,2).mean((1,3)); m=np.stack([small(ex),small(F),small(fl)],-1); Image.fromarray((np.clip(m,0,1)*255).astype(np.uint8)).save(D+'land.webp',quality=88,method=6)
np.save('/home/claude/work/w/forest.npy',small(F)); rr=riv[::4]; json.dump(np.round(rr,1).tolist(),open(D+'river.json','w'),separators=(',',':')); print('forest',F.mean())
