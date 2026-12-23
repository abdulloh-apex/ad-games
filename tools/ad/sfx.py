# sound effects, voice and the final mix
import numpy as np, soundfile as sf, json
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
SR=48000; T=66.0; N=int(T*SR); rng=np.random.default_rng(9)
fx=np.zeros((N+SR*4,2)); send=np.zeros((N+SR*4,2))
def filt(x,f,t='low',o=2): return sosfilt(butter(o,np.array(f)/(SR/2),t,output='sos'),x,axis=0)
def put(x,at,g=1,pan=0,rv=0):
    i=int(at*SR)
    if x.ndim==1: x=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.2
    n=min(len(x),len(fx)-i); fx[i:i+n]+=x[:n]*g
    if rv: send[i:i+n]+=x[:n]*g*rv
def wav(k,sp=1.0):
    x,s=sf.read(f'/home/claude/work/snd_{k}.wav'); x=resample_poly(x,160,147) if s==44100 else x
    if sp!=1: x=np.interp(np.arange(0,len(x)-1,sp),np.arange(len(x)),x)
    return x
nz=lambda n:rng.normal(size=n)
def tt(l): n=int(l*SR); return n,np.arange(n)/SR
def whoosh(l=.6,f0=400,f1=2600,pk=.55):
    n,t=tt(l); w=nz(n); o=np.zeros(n); B=960
    for i in range(0,n,B):
        u=i/n; c=f0+(f1-f0)*np.sin(min(1,u/pk*.5 if u<pk else .5+(u-pk)/(1-pk)*.5)*np.pi); s=butter(1,[c*.6/(SR/2),min(.9,c*1.7/(SR/2))],'band',output='sos'); a=max(0,i-600); o[i:i+B]=sosfilt(s,w[a:i+B])[i-a:]
    u=t/l; e=np.where(u<pk,(u/pk)**2,((1-u)/(1-pk))**1.6); return o*e*.9
def pop(f=420,l=.12): n,t=tt(l); return np.sin(2*np.pi*np.cumsum(f*(1+1.6*t/l))/SR)*np.exp(-t*30)*.8
def boing(): n,t=tt(.5); return np.sin(2*np.pi*np.cumsum(260+170*np.sin(2*np.pi*7*t)*np.exp(-t*3)+240*t)/SR)*np.exp(-t*6)*.35
def tick(f=2100): n,t=tt(.06); return (np.sin(2*np.pi*f*t)*np.exp(-t*90)+filt(nz(n),4000,'high')*np.exp(-t*300)*.5)*.7
def tock(): n,t=tt(.09); return (np.sin(2*np.pi*900*t)*np.exp(-t*70)+np.sin(2*np.pi*1730*t)*np.exp(-t*110)*.5)*.8
def thump(f=70,l=.35,k=9): n,t=tt(l); return np.tanh((np.sin(2*np.pi*np.cumsum(f*(1+1.8*np.exp(-t*32)))/SR)*np.exp(-t*k)+filt(nz(n),1300)*np.exp(-t*40)*1.2)*1.2)*.8
def sand(): n,t=tt(.55); return filt(nz(n),[500,5000],'band',1)*np.exp(-t*8)*np.minimum(1,t/.006)*.9
def net(): n,t=tt(.45); return filt(nz(n),[1800,7500],'band',1)*np.exp(-t*9)*(.6+.4*np.sin(2*np.pi*34*t))*np.minimum(1,t/.02)*.9
def cloth(): n,t=tt(.3); return filt(nz(n),[700,3500],'band',1)*np.sin(np.pi*t/.3)**2*.5
def ding(f=1800,l=.6): n,t=tt(l); return (np.sin(2*np.pi*f*t)*np.exp(-t*9)+.5*np.sin(2*np.pi*f*2.76*t)*np.exp(-t*16)+.3*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*30))*.35
def keyj(): f=rng.uniform(2300,5200); n,t=tt(.22); return (np.sin(2*np.pi*f*t)+.7*np.sin(2*np.pi*f*1.47*t)+.4*np.sin(2*np.pi*f*2.09*t))*np.exp(-t*rng.uniform(22,42))*.16
def clunk(): n,t=tt(.8); return np.tanh((np.sin(2*np.pi*82*t)*np.exp(-t*13)*1.4+np.sin(2*np.pi*233*t)*np.exp(-t*22)*.6+np.sin(2*np.pi*611*t)*np.exp(-t*30)*.35+filt(nz(n),[300,4200],'band')*np.exp(-t*65)*1.6))*.9
def crowd(l,a=.3,r=.6):
    n,t=tt(l); o=np.zeros((n,2))
    for c in (0,1):
        w=filt(nz(n),[350,2300],'band',1); m=1+.35*filt(nz(n),5)*60; o[:,c]=w*np.clip(m,.3,2)
        for _ in range(int(l*16)):
            i=int(rng.uniform(0,max(1,n-9000))); k=int(rng.uniform(4000,9000)); q=np.arange(k)/SR; f=rng.uniform(420,900); v=np.sin(2*np.pi*np.cumsum(f*(1+.12*np.sin(q*rng.uniform(8,22))))/SR); o[i:i+k,c]+=filt(np.sign(v)*.5+v*.5,2400)*np.hanning(k)*rng.uniform(.03,.10)
    return o*(np.minimum(1,t/a)*np.minimum(1,(l-t)/r))[:,None]*.55
def ref(l=.45): n,t=tt(l); f=2350+90*np.sign(np.sin(2*np.pi*31*t)); e=np.minimum(1,t/.012)*np.minimum(1,(l-t)/.05); return (np.sin(2*np.pi*np.cumsum(f)/SR)+.3*filt(nz(n),[2000,5000],'band'))*e*.32
def bird(f,k=3):
    o=np.zeros(int(.13*k*SR)+4000)
    for i in range(k): n,t=tt(.09); x=np.sin(2*np.pi*np.cumsum(f*(1+.22*np.sin(np.pi*t/.09)))/SR)*np.sin(np.pi*t/.09)**2; a=int(i*.125*SR); o[a:a+n]+=x
    return o*.12
def wind(l,g=1): n,t=tt(l); return np.stack([filt(nz(n),[150,900],'band',1)*(1+.4*np.sin(t*1.3+c)) for c in (0,1)],1)*(np.minimum(1,t/.6)*np.minimum(1,(l-t)/.4))[:,None]*.14*g
def slash(): return whoosh(.32,900,5200,.3)
def ice(): 
    o=np.zeros(int(.9*SR))
    for _ in range(16): f=rng.uniform(2400,7600); n,t=tt(.3); a=int(rng.uniform(0,.3)*SR); o[a:a+n]+=np.sin(2*np.pi*f*t)*np.exp(-t*rng.uniform(14,30))*rng.uniform(.04,.12)
    return o
# ---- the garden
put(wind(7.6),0,.55)
for a,f,k,p in ((.25,3300,3,-.6),(1.5,4100,2,.5),(2.8,3500,4,-.3),(4.15,4300,2,.7),(5.1,3300,3,-.7),(6.0,3900,2,.3)): put(bird(f,k),a,.8,p,.5)
for a in (4.75,5.65,6.55): put(tock(),a,1.0,0,.3); put(tock()*.5,a+.45,.45,0,.3)
for i,a in enumerate((7.5,7.8,8.1)): p=(-.4,.05,.45)[i]; put(pop(380+90*i),a,.95,p,.25); put(boing(),a,.55,p,.2); put(sand(),a,.35,p); put(ding(1500+300*i,.4),a+.02,.35,p,.3)
# ---- the wall
put(whoosh(1.5,250,2300,.25),9.5,.75,0,.2)
for i in range(26): a=9.72+i*.052+rng.uniform(0,.02); put(cloth(),a,.35,rng.uniform(-.8,.8)); put(tick(rng.uniform(900,1700)),a+.2,.26,rng.uniform(-.8,.8),.1)
for a in (11.7,12.85,14.15): put(thump(90,.25,14),a,.6); put(tick(1500),a,.4)
put(whoosh(1.3,300,4200,.85),14.3,.95,0,.2)
# ---- Rift Rush
put(wind(1.2,3),15.5,1.0); put(whoosh(1.0,500,3000,.9),15.62,.9); put(thump(52,.7,6),16.62,1.25,0,.3); put(sand(),16.64,.5); put(wav('thud'),16.62,.6)
put(wav('equip'),17.0,.7); 
for i,a in enumerate(np.arange(17.3,17.7,.16)): put(thump(120,.12,26),a,.35)
for i,a in enumerate(np.arange(17.75,18.45,.17)): put(thump(130,.12,28),a,.4,(-1)**i*.2)
for i in range(7): put(wav('rifle',1+.02*(i%3)),18.7+i*.1,.62,.05,.12)
put(ding(2600,.3),19.22,.5); put(wav('stab'),19.2,.5)
put(whoosh(.5,300,1500,.4),19.75,.5); put(wav('bolt'),20.15,.75,.2,.35); put(whoosh(.18,1500,3000),20.78,.5)
put(wav('sniper',.94),22.42,1.15,0,.4); put(thump(45,.8,5),22.42,.9)
for i,a in enumerate((22.55,22.7,22.85)): put(thump(110,.12,26),a,.35)
put(slash(),23.0,1.0,-.2,.2); put(wav('katana'),23.02,.8,.1,.3); put(ice(),23.08,1.1,.2,.5); put(thump(48,.9,4.5),23.08,.9); put(slash(),23.48,.7,.3,.2); put(ice(),23.6,.6,-.3,.5); put(slash(),23.9,.9,-.3,.2); put(wav('katana',1.12),23.92,.6)
put(whoosh(.9,350,2900,.2),24.52,1.1,0,.2); put(thump(75,.5,8),24.54,.9); put(wav('jet',.8),24.54,.5); put(wind(1.3,2.2),24.9,1)
put(whoosh(.5,500,2600,.8),26.3,.7); put(slash(),26.66,.9,0,.2); put(thump(44,1.0,4),26.83,1.25,0,.3); put(ice(),26.85,1.1,.1,.5); put(wav('stab'),26.83,.8); put(wav('thud',.9),27.95,.7,0,.2)
# ---- the sports
put(crowd(11.2,.25,.7),28.45,.42); put(ref(.55),28.6,.8,-.2,.35)
put(thump(105,.22,15),30.7+.6,1.1); put(whoosh(.4,700,3800,.6),31.28,.7); put(net(),31.63,1.0,0,.1); put(crowd(2.0,.12,1.4),31.63,1.15); put(ref(.7),31.8,.55,.3,.3)
put(whoosh(.25,900,3000,.7),33.0,.5); put(thump(150,.2,18),33.23,1.15); put(filt(nz(3000),3000,'high')*np.exp(-np.arange(3000)/500),33.23,.5); put(sand(),33.67,1.15,.3); put(crowd(1.2,.1,.9),33.7,.95)
for a in (34.75,34.98): put(thump(125,.16,22),a,.7)
put(whoosh(.45,500,2300,.8),35.05,.6); put(thump(95,.3,12),35.53,1.1); put(ding(520,.5),35.54,.7,0,.2); put(net(),35.56,.85); put(crowd(1.7,.1,1.2),35.55,1.1)
put(ref(.35),36.75,.6,.2,.3); put(thump(100,.24,14),37.75,1.1); put(whoosh(1.0,300,1700,.9),37.8,.6); put(thump(140,.2,16),38.82,.9); put(cloth(),38.8,.9); put(crowd(1.55,.18,.5),38.88,1.0)
# ---- the shop
for i in range(150): a=39.35+rng.uniform(0,1.75)**.95; put(keyj(),a,rng.uniform(.16,.45),rng.uniform(-.8,.8),.15)
put(whoosh(.45,300,1300,.5),41.12,.3)
for i,a in enumerate((41.35,41.72,42.08,42.42)): put(ding(1300+220*i,.4),a+.1,.24,.2,.25); put(whoosh(.3,500,1500,.5),a-.05,.2,.4)
put(thump(60,.5,8),42.65,.9); put(thump(54,.6,7),43.1,1.0)
for i in range(8): put(pop(300+45*i,.1),43.47+i*.13,.6); put(tick(1700+120*i),43.47+i*.13,.35)
# ---- the dark room
put(clunk(),45.0,1.1,0,.8); n,t=tt(10.6); hum=(np.sin(2*np.pi*60*t)*.5+np.sin(2*np.pi*120*t)*.35+np.sin(2*np.pi*180*t)*.12)*np.minimum(1,t/.3)*np.minimum(1,(10.6-t)/.02); put(hum,45.1,.045)
for i in range(30): u=i/30; put(tick(1500+900*u),47.6+2.0*(1-(1-u)**1.0),.20+.1*u,0,.2)
put(thump(46,1.2,3.6),49.86,.9,0,.5); put(clunk(),55.86,1.0,0,.8)
# ---- back in the garden
put(wind(9.3),56.6,.5)
for a,f,k,p in ((56.9,3300,3,-.6),(58.2,4100,2,.5),(60.9,3500,4,-.3),(61.3,4300,2,.7),(62.6,3900,2,.4)): put(bird(f,k),a,.8,p,.5)
put(pop(420),63.6,1.0,.1,.25); put(boing(),63.6,.6,.1,.2); put(sand(),63.6,.35); put(ding(1900,.4),63.62,.35,.1,.3)
for i in range(3): put(boing(),64.35+i*.42,.22,.1,.2)
ns,t=tt(1.7); ir=np.stack([filt(nz(ns),[250,6500],'band',1)*np.exp(-t*3.6) for _ in (0,1)],1); ir/=np.sqrt((ir**2).sum(0)); wet=np.stack([fftconvolve(send[:,c],ir[:,c])[:len(send)] for c in (0,1)],1); fx=(fx+wet*.5)[:N]
# ---- the voice
P={'a1':.6,'a2':3.15,'a3':7.42,'b1':9.8,'b2':11.65,'b3':12.8,'b4':14.12,'c1':15.75,'c2':19.86,'c3':22.72,'c4':24.4,'c5':26.78,'d1':28.8,'d2':30.95,'d3':32.95,'d4':34.8,'d5':36.72,'d6':37.98,'e1':39.6,'e2':41.45,'e3':42.68,'e4':43.42,'f1':45.35,'f2':47.55,'f3':50.35,'f4':51.95,'f5':54.1,'g1':56.95,'g2':58.2,'g3':59.8,'h1':61.65,'h2':63.0}
json.dump(P,open('snd/vopos.json','w')); vo=np.zeros(N)
for k,a in P.items(): x,s=sf.read(f'snd/vo_{k}.wav'); x=x*(.16/np.sqrt((x[np.abs(x)>.02]**2).mean())); i=int(a*SR); vo[i:i+len(x)]+=x[:N-i]
vo=filt(vo,75,'high'); vo=vo+.35*filt(vo,[95,230],'band',1)+.28*filt(vo,[2600,6500],'band',1)
e=np.sqrt(np.maximum(1e-9,filt(vo**2,12,'low',1))); g=np.where(e>.09,(.09/np.maximum(e,1e-6))**.5,1.0); vo=np.tanh(vo*g*1.75*1.1)/1.1
lv=np.sqrt(np.maximum(0,filt(np.abs(vo),5,'low',1))); act=np.clip(lv/.28,0,1); act=filt(act,6,'low',1)
n6=int(.5*SR); t=np.arange(n6)/SR; vr=np.stack([filt(nz(n6),[300,4500],'band',1)*np.exp(-t*13) for _ in (0,1)],1); vr/=np.sqrt((vr**2).sum(0)); wetv=np.stack([fftconvolve(vo,vr[:,c])[:N] for c in (0,1)],1)
dark=np.zeros(N); dark[int(45*SR):int(56.4*SR)]=1; dark=filt(dark,2,'low',1); bigv=np.stack([fftconvolve(vo*dark,ir[:,c])[:N] for c in (0,1)],1)
mu,_=sf.read('snd/music.wav'); shop=np.ones(N); shop[int(39.6*SR):int(44.6*SR)]=.72; shop=filt(shop,3,'low',1); mu=mu[:N]*shop[:,None]*(1-.60*act)[:,None]*.60; fxm=np.tanh(fx*.55)*(1-.42*act)[:,None]*.95
out=mu+fxm+vo[:,None]*.92+wetv*.10+bigv*.16
end=np.ones(N); k=int(.35*SR); end[-k:]=np.linspace(1,0,k); out*=end[:,None]
print('voice rms',round(float(np.sqrt((vo[act>.3]**2).mean())),3),'music under voice',round(float(np.sqrt((mu[act>.3]**2).mean())),3),'fx',round(float(np.sqrt((fxm[act>.3]**2).mean())),3),'peak',round(float(abs(out).max()),2))
sf.write('snd/mix_raw.wav',out.astype(np.float32),SR); sf.write('snd/vo_only.wav',vo.astype(np.float32),SR)
