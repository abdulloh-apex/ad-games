# Storm Wings: the wonders. Giant koi, giant shark (skin like the jets), the tower with the spiral railway, the castle that builds itself. python3 wonders.py
import sys, json; sys.argv=[sys.argv[0]]
from jets import *; import scenery_kit as sk
def fan(j,rows,kind='rays',part='body',mir=True,n=(12,8),tag='fin',th=.05): # a fin: rows of (front point, back point), from the body outwards. Double skin
    A=np.array([r[0] for r in rows],float); B=np.array([r[1] for r in rows],float); a,b=Curve(A),Curve(B)
    def P(u,v): k=np.abs(2*u-1); s=np.where(u>=.5,1.,-1.); p=a(v)*(1-k)[...,None]+b(v)*k[...,None]; d=np.cross((b(v)-a(v)),np.gradient(a(np.linspace(0,1,20)),axis=0).mean(0)); d/=np.linalg.norm(d,axis=-1,keepdims=True)+1e-9; w=np.sin(np.pi*np.clip(k*.96+.02,0,1))**.5*th*(1-.8*v); p=p+d*(s*w)[...,None]; return p
    L=np.linalg.norm(np.diff(a(np.linspace(0,1,30)),axis=0),axis=1).sum(); W=np.linalg.norm(b(np.linspace(0,1,9))-a(np.linspace(0,1,9)),axis=1).mean(); return j.add(P,(n[0]*2,n[1]),2*W,L,kind,part,mir,tag=tag)
def ball(j,c,r,part='body',tag='eye',mir=True,sq=(1,1,1)): c=np.array(c,float); j.add(lambda u,v: np.stack([c[0]+r*sq[0]*np.cos(u*TAU)*np.sin(v*np.pi),c[1]+r*sq[1]*np.cos(v*np.pi),c[2]+r*sq[2]*np.sin(u*TAU)*np.sin(v*np.pi)],-1),(14,10),.8,.4,'rod',part,mir,tag=tag,wrapu=True,den=1.4)
def koi():
    j=Jet('koi',2); j.beast=1; j.net=.35; j.x={'hinge':{}}; j.stat=dict(L=26)
    j.body([(-13,-.30,.10,.10,.10,2),(-12.4,-.25,.85,.62,.62,2.2),(-11,.0,1.65,1.45,1.35,2.2),(-9,.2,2.25,2.30,2.05,2.15),(-6,.3,2.55,2.95,2.55,2.1),(-2,.25,2.45,2.95,2.60,2.1),(2,.15,2.0,2.45,2.15,2.1),(6,.1,1.35,1.75,1.55,2.1),(9,.1,.75,1.2,1.15,2.1),(10.8,.1,.40,1.05,1.05,2)],None,(24,80)); j.S[-1]['kind']='scales'
    fan(j,[((0,2.4,-5.5),(0,2.5,4.6)),((0,4.6,-4.2),(0,3.9,5.4)),((0,6.2,-1.6),(0,4.9,6.6))],mir=False,n=(16,7)); fan(j,[((0,.95,9.6),(0,-.75,9.6)),((0,2.9,12.4),(0,-2.7,12.4)),((0,5.4,16.2),(0,-5.2,16.0)),((0,6.6,19.6),(0,-6.3,19.2))],mir=False,n=(22,12)); fan(j,[((0,-1.7,4.0),(0,-1.3,7.0)),((0,-3.6,6.0),(0,-2.7,8.6)),((0,-4.5,8.0),(0,-3.6,9.6))],mir=False,n=(8,6))
    fan(j,[((1.9,-.9,-8.2),(1.9,-1.2,-6.2)),((4.0,-1.7,-6.8),(3.5,-1.9,-3.8)),((6.4,-2.5,-4.2),(4.9,-2.6,-1.0)),((7.6,-2.9,-1.8),(6.3,-3.0,.8))],n=(12,9)); fan(j,[((1.3,-2.0,-1.0),(1.2,-2.0,1.0)),((2.5,-3.4,.6),(2.1,-3.3,3.0)),((3.2,-4.3,2.6),(2.7,-4.1,4.6))],n=(8,6)); ball(j,(1.52,.45,-10.7),.42); j.rod((.5,-.55,-12.6),(1.2,-1.7,-12.9),[.11,.08,.02],(6,5),True,tag='whisk')
    def paint(q,X):
        x,y,z=X[...,0],X[...,1],X[...,2]; m2=x*0; ac=x*0; bk=x*0
        if q['tag']=='body': n=np.sin(z*.52+1.)+.7*np.sin(z*.93+x*.8)+.55*np.sin(x*1.5+z*.33)+.35*np.sin(y*1.9+z*1.3); m2=smooth(.02,.12,n*.5+.24*(y-.3)-.10)*smooth(-1.6,-.6,y); ac=smooth(.94,.98,q['P'].__defaults__ is None and 0 or 0*x); bk=smooth(.75,.80,np.sin(z*1.1+2)*np.sin(x*2.2+z*.4)*smooth(.5,1.6,y))
        elif q['tag']=='fin': r=np.clip(np.linspace(0,1,x.shape[0])[:,None]*np.ones_like(x),0,1); u=np.abs(2*np.linspace(0,1,x.shape[1])[None,:]-1); ac=np.maximum(smooth(.93,.96,r),np.maximum(smooth(.95,.98,u),smooth(.05,.02,u))); m2=smooth(.62,.10,r)*.85
        elif q['tag']=='eye': ac=smooth(.35,.33,np.hypot(y-.45,(z+10.7)))*0; bk=smooth(.26,.24,np.hypot(y-.45,z+10.7)); ac=1-bk
        elif q['tag']=='whisk': ac=ac+1
        return m2,ac,bk
    j.paint=paint; return j
def shark():
    j=Jet('shark',4); j.beast=1; j.x={'hinge':{}}; j.stat=dict(L=34)
    j.body([(-17,1.0,.15,.12,.10,2),(-16.3,.95,1.0,.50,.35,2.2),(-14.5,.9,1.9,1.05,.55,2.3),(-12,.8,2.5,1.75,.75,2.3),(-9.8,.6,2.85,2.3,1.6,2.2),(-6,.4,3.05,2.75,2.75,2.1),(-1,.3,2.85,2.85,2.8,2.05),(4,.4,2.1,2.3,2.1,2),(9,.7,1.15,1.35,1.2,2),(12.6,.9,.55,.75,.65,2),(14.2,1.0,.30,.85,.60,2)],None,(26,84))
    # lower jaw, throat, teeth
    def J(u,v): a=np.pi*(.5-u); w=2.15*np.sin(np.pi*np.clip(v*.62+.0,0,1))**.55; z=-14.6+6.4*v; y0=-1.15+.55*v; return np.stack([w*np.cos(a),y0+np.where(np.sin(a)>0,.30,1.15-.2*v)*np.sin(a)*np.minimum(1,v*5+.15),z],-1)
    j.add(J,(18,16),3.4,6.4,'plain','body',True,tag='jaw')
    def T_(u,v): a=np.pi*(.5-u); w=2.0*np.sin(np.pi*np.clip(v*.60+.12,0,1))**.5; return np.stack([w*np.cos(a),-.25+.85*np.sin(a)*np.where(np.sin(a)>0,.9,1.0),-13.6+5.6*v],-1)
    j.add(T_,(14,8),2.,5.6,'plain','body',True,flip=True,tag='duct',den=.5)
    for k in range(11):
        f=k/10; a=f*1.35; x=2.0*math.sin(a)*.98+.05; z=-15.4+4.6*(1-math.cos(a))*1.05; j.rod((x*.95,.62,z),(x*.90,-.35-.25*(1-f),z+.12),[.24,.17,.03],(6,4),True,tag='tooth'); x2=1.75*math.sin(a)+.05; j.rod((x2,-.95,z+.75),(x2*.95,-.10-.15*(1-f),z+.7),[.20,.14,.03],(6,4),True,tag='tooth')
    j.wing([(0,-3.4,1.8,0,.06),(2.6,-1.0,2.6,0,.05),(5.2,1.9,3.6,0,.035)],(0,2.8,0),(0,1,0),(1,0,0),mir=False,n=(20,10),tag='fin'); j.wing([(1.8,-6.6,-2.6,0,.07),(5.0,-4.2,-1.0,-.9,.055),(9.2,.2,1.8,-2.6,.035)],(0,-1.2,0),n=(20,12),tag='fin'); j.wing([(0,12.4,15.0,0,.07),(3.5,14.4,16.4,0,.055),(7.6,17.6,18.8,0,.035)],(0,1.2,0),(0,1,0),(1,0,0),mir=False,n=(18,10),tag='fin'); j.wing([(0,12.6,14.9,0,.07),(2.4,13.8,15.6,0,.055),(4.6,15.4,16.6,0,.035)],(0,.8,0),(0,-1,0),(1,0,0),mir=False,n=(18,8),tag='fin'); j.wing([(0,8.2,9.8,0,.06),(1.3,9.6,10.6,0,.04)],(0,1.9,0),(0,1,0),(1,0,0),mir=False,n=(14,5),tag='fin')
    ball(j,(2.32,1.35,-12.6),.36)
    def paint(q,X):
        x,y,z=X[...,0],X[...,1],X[...,2]; m2=x*0; ac=x*0; bk=x*0; t=q['tag']
        if t in('body','jaw'): l=.15+.45*np.sin(z*.42)*.5+.18*np.sin(z*1.3); m2=smooth(-.05,.12,y-l); s=np.sin(z*1.05+.9*np.sin(y*.9)); ac=smooth(.72,.80,s)*smooth(.2,.9,y-l)*smooth(-9,-7.5,z)*smooth(11,9,z); g=np.abs(((z+8.9)%.62)-.31); bk=smooth(.10,.06,g)*smooth(-9.1,-9.0,z)*smooth(-6.3,-6.4,z)*smooth(-1.4,-1.2,y-.12*(z+9))*smooth(1.5,1.3,y)*(x>1.2)
        elif t=='fin': m2=m2+1; ac=smooth(.90,.93,np.linspace(0,1,x.shape[0])[:,None]*np.ones_like(x))
        elif t=='eye': bk=bk+1
        return m2,ac,bk
    j.paint=paint; return j
for n,f in(('koi',koi),('shark',shark)): build(n,1024,make=f)
sk.make()
