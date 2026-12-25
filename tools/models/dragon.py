# builds the golden dragon: python3 dragon.py <folder of the game's models>
from dragon_parts import *; from pack import pack
from PIL import Image
import warnings; warnings.filterwarnings('ignore')
DST=sys.argv[1]; os.makedirs(DST,exist_ok=True); h=float(os.environ.get('H','.0145')); T0=time.time(); reset(); say=lambda *a: print(round(time.time()-T0),*a,flush=True)
sz=lambda V: np.clip(.075+.05*(V[:,2]+3.4)/2.2,.07,.22)
hi=[]; lo=[]
for n,s,a,b,z,tr,k in (('head',head(),(-2.2,-1.4,-4.2),(2.2,2.0,2.7),sz,9000,1),('jaw',jaw(),(-1.4,-1.8,-3.9),(1.4,.2,1),sz,3000,2),('leg',leg(),(-1.4,-3.5,-1.6),(1.5,1.2,1.6),lambda V: np.clip(.1+(V[:,1]+3.2)*.035,.09,.2),3600,3)):
    V,W,F,c,o=skin(s,a,b,h,z,seed=k,back=(0,.25,1) if n!='leg' else (0,-1,.2)); hi.append(obj(n+'H',W,F,{'c':c,'o':o})); L0=low(n,smooth(W,F,6),F,tr); lo.append(L0); say(n,len(F),'->',len(L0.data.polygons))
unwrap(lo); say('uv'); im=bake(list(zip(hi,lo)),2048,'dragon',dist=.07); say('baked')
R=lambda k: np.asarray(Image.open(OUT+f'dragon_{k}.png').convert('RGB')).astype(np.float32)/255
webp(DST+'/dragon_n.webp',R('n'),q=90); Image.open(OUT+'dragon_c.png').convert('RGB').save(DST+'/dragon_c.webp',quality=86,method=6); webp(DST+'/dragon_o.webp',R('o')[::2,::2],q=84)
N,c,o=scaletile(1024); webp(DST+'/scale_n.webp',N*.5+.5,q=90); webp(DST+'/scale_c.webp',c,True,86); webp(DST+'/scale_o.webp',o[::2,::2],q=84); N,c=wingtex(); webp(DST+'/wing_n.webp',N*.5+.5,q=86); webp(DST+'/wing_c.webp',c,True,86); say('textures')
def hard(m): V,F,C=m; return dict(p=V,n=normals(V,F),c=C,i=F)
U,D=teeth(); claws=[]; V,F,t=tube(spline([(0,-.6,-.3),(0,-.52,-1.2),(0,-.42,-2.2),(.04,-.3,-2.9),(.05,-.2,-3.35)],18),lambda q:.3*(1-q)**.45*(.75+.5*q)+.01,10,flat=.34); D=join([D,(V,F,mix(srgb(0x4a0a2a),srgb(0xc8487a),t))])
for x,z in ((-.05,-1.0),(.4,-1.2),(.85,-1.0)): V,F,t=tube(spline([(x,-2.98,z+.12),(x*1.05,-2.9,z-.16),(x*1.1,-3.02,z-.42),(x*1.12,-3.3,z-.6)],9),lambda q:.15*(1-q)**.7+.006,9); claws.append((V,F,mix(srgb(0x3a1f10),IV,np.clip(t*1.6,0,1))))
V,F,t=tube(spline([(.5,-3.02,.6),(.51,-3.0,.88),(.53,-3.25,1.1)],7),lambda q:.13*(1-q)**.7+.006,9); claws.append((V,F,mix(srgb(0x3a1f10),IV,np.clip(t*1.6,0,1))))
tuft=[lock((.5+.1*q,-1.6-.12*i,.95),(.12*q,.15-.25*i,1),(0,.3,1),1.3-.2*i,.15,.35) for i in range(3) for q in (-1,0,1)]
P={n:data(l) for n,l in zip(('head','jaw','leg'),lo)}; M,K=wing(); P.update(teeth=hard(U),teethJ=hard(D),horns=hard(horns()),mane=hard(mane()),claws=hard(join(claws)),tuft=hard(join(tuft)),body=body(),plates=plates(),crest=crest(),wing=M,wingB=K)
x=dict(len=LEN,nb=NB,wj=WJ,tip=TIP,tr=TR,rt=RT); n=pack(DST+'/dragon.adm',P,x); say('file',n,{k:(len(v['p']),len(v['i'])) for k,v in P.items()})
