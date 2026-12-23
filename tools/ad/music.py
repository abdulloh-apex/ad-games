# the music: written in code, 120 beats a minute
import numpy as np, soundfile as sf
from scipy.signal import butter,sosfilt,fftconvolve
SR=48000; T=66.0; N=int(T*SR); rng=np.random.default_rng(4)
mix=np.zeros((N+SR*4,2)); send=np.zeros((N+SR*4,2)); duck=np.ones(N+SR*4)
hz=lambda m:440*2**((m-69)/12)
def filt(x,f,t='low',o=2):
    return sosfilt(butter(o,np.array(f)/(SR/2),t,output='sos'),x,axis=0)
def env(n,a,d,s=0,r=.01,g=None):
    t=np.arange(n)/SR; e=np.minimum(1,t/max(a,1e-4))*(s+(1-s)*np.exp(-np.maximum(0,t-a)/d)); 
    if g is not None: e*=np.clip((g+r-t)/r,0,1)
    return e
def put(x,at,g=1,pan=0,rv=0,dk=False):
    i=int(at*SR); 
    if i<0 or i>=N: return
    if x.ndim==1: x=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.2
    n=min(len(x),len(mix)-i); y=x[:n]*g
    if dk: y=y*duck[i:i+n,None]
    mix[i:i+n]+=y; 
    if rv: send[i:i+n]+=y*rv
def saw(f,n,det=0,ph=None):
    # smooth saw from its overtones, no harsh aliasing
    t=np.arange(n)/SR; p=(rng.random() if ph is None else ph)*2*np.pi; k=int(min(60,18000/f)); x=np.zeros(n)
    w=2*np.pi*f*2**(det/1200)
    for h in range(1,k+1): x+=np.sin(w*h*t+p*h)/h
    return x*.6
def kick(g=1):
    n=int(.42*SR); t=np.arange(n)/SR; f=46+130*np.exp(-t*38); x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*8.5); c=rng.normal(size=n)*np.exp(-t*420)*.35; return np.tanh((x*1.5+filt(c,2500,'high'))*1.2)*.8*g
def snare():
    n=int(.3*SR); t=np.arange(n)/SR; b=np.sin(2*np.pi*190*t)*np.exp(-t*28)*.6; w=filt(rng.normal(size=n),[900,9000],'band')*np.exp(-t*17); return np.tanh(b+w*.95)*.75
def clap():
    n=int(.32*SR); t=np.arange(n)/SR; w=filt(rng.normal(size=n),[850,5200],'band',1); e=np.zeros(n)
    for d in (0,.011,.023): e+=np.where(t>=d,np.exp(-(t-d)*150),0)*.6
    e+=np.where(t>=.031,np.exp(-(t-.031)*19),0); return w*e*1.25
def hat(o=False):
    n=int((.22 if o else .055)*SR); t=np.arange(n)/SR; return filt(rng.normal(size=n),8200,'high')*np.exp(-t*(16 if o else 75))*.5
def tom(f):
    n=int(.35*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*np.cumsum(f*(1+.7*np.exp(-t*30)))/SR)*np.exp(-t*11)
def bass(m,g,drive=1.6,cut=900):
    n=int((g+.05)*SR); f=hz(m); t=np.arange(n)/SR; x=np.sin(2*np.pi*f*t)*.9+filt(saw(f,n,0,0),cut)*.55; return np.tanh(x*drive)*env(n,.004,.35,.65,.03,g)*.55
def stab(ns,g=.16,cut=3600,br=1):
    n=int((g+.25)*SR); x=np.zeros((n,2))
    for m in ns:
        for j,d in enumerate((-9,-3,4,10)): 
            s=saw(hz(m),n,d); x[:,j%2]+=s; x[:,1-j%2]+=s*.45
    return filt(x,cut*br)*env(n,.004,.11,.35,.12,g)[:,None]*.13
def mallet(m,l=.9,b=1):
    n=int(l*SR); t=np.arange(n)/SR; f=hz(m); x=np.sin(2*np.pi*f*t)*np.exp(-t*5.5)+b*.45*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*17)+b*.16*np.sin(2*np.pi*f*9.2*t)*np.exp(-t*42); return x*.42*np.minimum(1,t/.002)
def pizz(m):
    n=int(.35*SR); t=np.arange(n)/SR; f=hz(m); return (np.sin(2*np.pi*f*t)+.5*np.sin(4*np.pi*f*t)+.25*np.sin(6*np.pi*f*t))*np.exp(-t*17)*.4
def lead(m,g,v=1):
    n=int((g+.12)*SR); x=(saw(hz(m),n,-6)+saw(hz(m),n,6)); x=np.stack([x+saw(hz(m),n,-14)*.6,x+saw(hz(m),n,14)*.6],1); return filt(x,4200)*env(n,.006,.25,.6,.08,g)[:,None]*.12*v
def pad(ns,g,cut=900,a=.8):
    n=int(g*SR); x=np.zeros((n,2))
    for m in ns:
        for j,d in enumerate((-11,-4,5,12)): x[:,j%2]+=saw(hz(m),n,d)
    t=np.arange(n)/SR; return filt(x,cut)*(np.minimum(1,t/a)*np.minimum(1,(g-t)/min(1.2,g*.4)))[:,None]*.055
def riser(l,f0=300,f1=9000):
    n=int(l*SR); w=rng.normal(size=(n,2)); o=np.zeros((n,2)); B=2400
    for i in range(0,n,B):
        c=f0*(f1/f0)**(i/n); s=butter(2,[max(60,c*.7)/(SR/2),min(.95,c*1.4/(SR/2))],'band',output='sos'); a=max(0,i-1200); o[i:i+B]=sosfilt(s,w[a:i+B],axis=0)[i-a:]
    t=np.linspace(0,1,n); return o*(t**2.2)[:,None]*.5
def boom(l=2.2,f=38):
    n=int(l*SR); t=np.arange(n)/SR; x=np.sin(2*np.pi*np.cumsum(f*(1+2.6*np.exp(-t*16)))/SR)*np.exp(-t*2.3); w=filt(rng.normal(size=n),700)*np.exp(-t*7)*1.4; return np.tanh((x+w)*1.3)*.85
def crash():
    n=int(2.2*SR); t=np.arange(n)/SR; return np.stack([filt(rng.normal(size=n),4200,'high')*np.exp(-t*2.6) for _ in (0,1)],1)*.34
def K(at,g=.85):
    put(kick(),at,g); i=int(at*SR); n=int(.26*SR); duck[i:i+n]=np.minimum(duck[i:i+n],.35+.65*np.linspace(0,1,n)**1.4)
B=.5
# where the kicks are has to be known first, because the other parts move out of their way
kicks=[]
def grid(a,b,s): return np.arange(a,b-1e-6,s)
for a in grid(9.5,14.5,1): kicks+= [a,a+.75] if int(round((a-9.5)))%2 else [a]
kicks+=[14.5,14.75]
for a in grid(15.5,19.5,B): kicks.append(a)
for a in grid(22.5,28.0,B): kicks.append(a)
for a in grid(28.5,39.0,2*B): kicks+=[a,a+.25+.25*0]
for a in grid(39.5,44.0,1): kicks+=[a,a+.75]
for a in kicks: K(a,.8)
# ---- 0 to 9.5: somebody is hiding here
put(pad([33,45],7.4,240,1.5),0,1.1)
for i,a in enumerate(grid(0,7.4,1.0)): put(kick()*.5,a,.55); put(kick()*.35,a+.22,.4)
mot=[(0.5,69),(1.0,72),(1.25,71),(2.5,69),(3.0,76),(3.25,75),(4.5,69),(5.0,72),(5.25,71),(6.0,68),(6.5,69)]
for a,m in mot: put(mallet(m,1.1,.8),a,.36,rng.uniform(-.4,.4),.5)
put(riser(1.6),5.85,.42)
for a,ch in ((7.5,[57,64]),(7.8,[60,67]),(8.1,[64,72])):
    for m in ch: put(pizz(m),a,.62,0,.3)
    put(tom(110+30*(a-7.5)/.3),a,.4)
for i,a in enumerate((8.5,8.75,9.0,9.125,9.25,9.375)): put(tom(150-i*8),a,.4+.05*i,(-1)**i*.35,.15); put(snare(),a,.2+.05*i)
put(riser(1.0,500,11000),8.5,.4)
# ---- 9.5 to 15.5: the wall with all the games. A minor: Am F C G
prog=[(57,60,64),(53,57,60),(48,52,55),(55,59,62)]
put(crash(),9.5,.5,0,.2)
for a in grid(10.0,15.4,1): put(clap(),a,.5,0,.18)
for a in grid(9.5,15.4,.25): put(hat(),a,.24 if round(a*4)%2 else .38,.2)
R=[33,33,29,29,36,31]
for i in range(6):
    r=R[i]; a=9.5+i
    for o,l,m in ((0,.2,0),(.25,.1,0),(.5,.2,12),(.75,.18,7)): put(bass(r+m,l),a+o,.72,0,0,True)
    ch=[(57,60,64,69),(57,60,64,69),(53,60,65,69),(53,60,65,69),(55,60,64,67),(55,59,62,67)][i]
    for o in (.25,.75): put(stab(ch,.11),a+o,.9,0,.25,True)
hook=[(0,76),(.5,72),(.75,74),(1,76),(1.75,79),(2,77),(2.5,72),(2.75,74),(3,77),(3.75,76),(4,72),(4.5,76),(5,74),(5.25,76),(5.5,79)]
for o,m in hook: put(mallet(m,.8),9.5+o,.42,.25,.35); put(mallet(m+12,.5,.5),9.5+o,.14,-.3,.4)
put(riser(1.4,400,12000),14.1,.6)
# ---- 15.5 to 28.5: Rift Rush. D minor, driving
put(boom(),15.5,.75); put(crash(),15.5,.6,0,.2)
def drive(a,b,rts):
    for i,x in enumerate(grid(a,b,.25)):
        r=rts[int((x-a)//2)%len(rts)]; put(bass(r+(12 if i%4==3 else 0),.17,2.4,1500),x,.72,0,0,True)
    for x in grid(a+.5,b,1): put(snare(),x,.52,0,.14)
    for i,x in enumerate(grid(a,b,.125)): put(hat(),x,(.34,.13,.24,.13)[i%4],-.15)
    for x in grid(a+.25,b,.5): put(hat(True),x,.2,.2)
drive(16.75,19.75,[38,38]); 
for x in grid(15.5,16.6,.25): put(bass(38,.17,2.2,700),x,.5,0,0,True)
put(boom(1.6,44),16.62,.8)
for o,m in ((0,74),(.75,77),(1.5,81),(2.0,79),(2.5,77)): put(lead(m,.4 if o!=2.5 else .3),16.75+o,.9,0,.35,True)
put(stab((62,65,69,74),.5,4200),16.75,.9,0,.3,True)
# the hunter: everything stops, only a heart and a low note
put(boom(2.6,36),19.8,.55); put(pad([38,41,50],2.9,420,.3),19.75,1.5)
for x in (20.0,20.85,21.55,22.05): put(kick()*.8,x,.62); put(kick()*.5,x+.17,.45)
for i,x in enumerate(grid(20.0,22.3,.25)): put(pizz(74 if i%2 else 73),x,.10+.018*i,.4*(-1)**i,.4)
put(crash(),22.5,.6,0,.2); put(boom(),22.5,.7)
drive(22.5,28.0,[38,34,36]); 
for i,(o,m,l) in enumerate(((0,86,.2),(.25,84,.2),(.5,81,.45),(1.25,77,.2),(1.5,79,.2),(1.75,81,.3),(2,82,.45),(2.75,81,.2),(3,79,.45),(3.5,77,.4),(4,79,.2),(4.25,81,.2),(4.5,84,.3),(5,86,.5))): put(lead(m-12,l),22.5+o,1.0,0,.35,True)
for a,ch in ((22.5,(62,65,69)),(24.5,(58,62,65)),(26.5,(60,64,67))): put(pad(ch,2.0,2600,.02),a,1.1,0,.2,True)
for i,a in enumerate((28.0,28.125,28.25,28.375)): put(snare(),a,.35+.1*i); put(tom(170-i*14),a,.5)
# ---- 28.5 to 39.5: the stadium. Two stamps and a clap, a whistle tune on top. F major
for a in grid(28.5,39.4,1): 
    put(clap(),a+.5,.75,0,.4); put(clap(),a+.5,.45,.3,.4); put(tom(80),a,.55); put(tom(80),a+.25,.5)
put(crash(),28.5,.45,0,.2)
F=[41,41,46,46,48,48,41,41,46,48,41]; CH=[(65,69,72),(65,69,72),(65,70,74),(65,70,74),(64,67,72),(64,67,72),(65,69,72),(65,69,72),(65,70,74),(64,67,72),(65,69,72)]
for i in range(11):
    a=28.5+i; r=F[i]
    for o,l,m in ((0,.22,0),(.375,.1,0),(.5,.2,7),(.75,.2,12)): put(bass(r-12+m,l,1.7),a+o,.75,0,0,True)
    for o in (0,.375,.75): put(stab(CH[i],.12,4600),a+o,.95,0,.22,True)
    for o in grid(0,1,.25): put(hat(o==.75),a+o,.26,.2)
br=[(0,77,.2),(.25,77,.1),(.5,81,.2),(.75,84,.4),(1.5,82,.2),(1.75,81,.2),(2,82,.2),(2.25,82,.1),(2.5,86,.2),(2.75,84,.4),(3.5,82,.2),(3.75,81,.2),(4,79,.2),(4.5,84,.2),(4.75,82,.2),(5,81,.2),(5.25,79,.2),(5.5,81,.4),(6,77,.2),(6.5,81,.2),(6.75,84,.4),(7.5,86,.2),(8,82,.2),(8.5,86,.2),(8.75,84,.2),(9,79,.2),(9.5,84,.3),(10,84,.2),(10.25,81,.2),(10.5,77,.4)]
for o,m,l in br: put(lead(m-12,l,.9),28.5+o,.85,.1,.3,True); put(mallet(m,.4,.6),28.5+o,.2,-.3,.3)
# ---- 39.5 to 44.5: the shop. Bells that climb
put(crash(),39.5,.35,0,.2)
for a in grid(40.0,44.4,1): put(clap(),a,.5,0,.2)
for a in grid(39.5,44.3,.25): put(hat(),a,.3,.2)
S=[(41,(65,69,72,76)),(43,(67,71,74,77)),(45,(69,72,76,79)),(46,(70,74,77,81)),(48,(72,76,79,82))]
for i,(r,ch) in enumerate(S):
    a=39.5+i
    for o,l,m in ((0,.2,0),(.25,.1,0),(.5,.2,12),(.75,.18,7)): put(bass(r-12+m,l),a+o,.7,0,0,True)
    for o in (.25,.75): put(stab(ch[:3],.11),a+o,.8,0,.25,True)
    for j in range(8): put(mallet(ch[j%4]+(12 if j>3 else 0),.6),a+j*.125,.3+.02*i,.5*(-1)**j,.35)
put(riser(1.2,600,12000),43.3,.5)
# ---- 44.5 to 56.5: the dark room
put(boom(3,32),45.0,.5); put(pad([26,38],11.0,170,1.2),45.0,2.0)
put(pad([50,57,65],5.5,620,2.0),46.5,1.0,0,.5); put(pad([46,53,62],4.8,620,1.6),51.2,1.0,0,.5)
for a,ms in ((45.0,(38,50)),(47.5,(65,)),(48.25,(64,)),(49.0,(57,)),(50.0,(38,45,62)),(51.75,(65,)),(52.5,(67,)),(53.25,(64,)),(54.0,(34,46,58)),(55.0,(65,)),(55.5,(64,))):
    for m in ms: put(mallet(m,2.8,.35),a,.55 if m<50 else .34,rng.uniform(-.3,.3),.8)
# ---- 56.5 to 66: back in the garden, warm. F major
for a,ch in ((56.5,(53,60,65,69)),(58.5,(50,57,62,65)),(60.0,(48,55,60,64))): put(pad(ch,2.4 if a<60 else 1.7,1500,.5),a,1.0,0,.4)
for a,m in ((56.5,77),(57.0,81),(57.25,84),(58.0,81),(58.5,77),(59.0,81),(59.25,82),(59.5,81),(60.0,79),(60.5,76),(60.75,79),(61.0,84)): put(mallet(m,1.2),a,.36,rng.uniform(-.4,.4),.5)
for a in (56.5,57.5,58.5,59.5,60.5): put(kick()*.5,a,.4)
for m in (72,76): put(pizz(m),63.6,.55,0,.3)
for a,m in ((63.6,72),(64.0,76),(64.25,79),(64.5,84)): put(pizz(m),a,.5,0,.35); put(mallet(m,1.2),a,.3,0,.4)
for m in (41,53,60,65,69,77): put(mallet(m,2.2),65.0-.25,.32,0,.5)
put(kick(),64.75,.6)
# ---- the room
n=int(1.9*SR); t=np.arange(n)/SR; ir=np.stack([filt(rng.normal(size=n),[250,6500],'band',1)*np.exp(-t*3.4) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0)); 
wet=np.stack([fftconvolve(send[:,c],ir[:,c])[:len(send)] for c in (0,1)],1); out=mix+wet*.55
out=filt(out,28,'high'); out=np.tanh(out*1.05)
print('rms by part',[ (a,round(float(np.sqrt((out[int(a*SR):int(b*SR)]**2).mean())),3)) for a,b in ((0,7.4),(7.5,9.5),(9.5,15.5),(15.5,19.7),(19.8,22.4),(22.5,28.4),(28.5,39.5),(39.5,44.5),(45,56),(56.5,61),(61.2,63.4),(63.6,66))],'peak',round(float(abs(out).max()),2))
sf.write('snd/music.wav',out[:N].astype(np.float32),SR)
