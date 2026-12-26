import numpy as np,sys,json; from PIL import Image
A='/root/work/ad-games/drive/art/'
for n in sys.argv[1:]:
    s=np.fromfile(f'/root/gen/{n}.f',np.float32).reshape(640,2048,3); r=np.fromfile(f'/root/gen/{n}.r',np.float32).reshape(512,4096,4); k=float(np.percentile(s,99.6))*1.1; r=np.where(np.isfinite(r),r,0)
    e=lambda x:np.where(x<=.0031308,x*12.92,1.055*np.clip(x,1e-6,1)**(1/2.4)-.055)
    rng=np.random.default_rng(0); q=e(np.clip(s/k,0,1))*255+rng.random(s.shape[:2]+(1,))-.5; Image.fromarray(np.clip(q,0,255).astype('u1')).save(A+f'sky_{n}.webp',quality=97 if n=='snow' else 93,method=6)
    a=r[...,3:]; c=r[...,:3]/np.maximum(a,.01)
    for y in range(510,-1,-1): m=a[y,:,0]<.02; c[y][m]=c[y+1][m]
    c=np.where(a<.02,c,c); im=np.dstack([e(np.clip(c/k,0,1)),a]); Image.fromarray(np.clip(im*255+.5,0,255).astype('u1')).save(A+f'far_{n}.webp',quality=88,method=6,exact=True)
    d=s[:576]; w=np.sin(np.linspace(0,np.pi/2,576))[:,None,None]; print(n,'k',round(k,3))
