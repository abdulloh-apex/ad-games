import numpy as np,sys; from PIL import Image
def aces(x): return np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1)
L=[]
for n in sys.argv[1:]:
    s=np.fromfile(f'/root/gen/{n}.f',np.float32).reshape(640,2048,3); r=np.fromfile(f'/root/gen/{n}.r',np.float32).reshape(512,4096,4); S=np.repeat(np.repeat(s,2,0),2,1) # .078125 deg a row
    H0=(90-15)/100*1280; hh=int(17/100*1280); R=np.asarray([np.asarray(Image.fromarray(r[...,k]).resize((4096,hh),Image.BOX)) for k in range(4)]).transpose(1,2,0); y=int(H0); S[y:y+hh]=S[y:y+hh]*(1-R[...,3:])+R[...,:3]; S[y+hh:]=S[y+hh-1:y+hh].mean(0)
    e=.5/np.exp(np.log(s.mean(2)+1e-4).mean()); L.append((aces(S[520:1240]*e*.7)**(1/2.2)*255).astype('u1')[::2,::2])
Image.fromarray(np.concatenate(L)).save('/root/gen/comp.jpg',quality=88)
