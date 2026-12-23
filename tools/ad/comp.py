# puts the pictures in order, adds the words, one encode.  comp.py go|test W H suffix out [times...]
import sys, json, subprocess, numpy as np, cv2, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
mode,W,H,suf,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4].strip('-'),sys.argv[5]; PO=H>W; FPS=30
A='/home/claude/work/ad/'; F='/root/.fonts/rubik-%s.ttf'
ORDER=[('s1',285),('s2',180),('r1',66),('r2',63),('r3a',30),('r3b',51),('r4',54),('r5',60),('r6',66),('g0',66),('g1',60),('g2',60),('g3',60),('g4',84),('s5',150),('s6',360),('s7',285)]
TOTAL=sum(n for _,n in ORDER)
VP=json.load(open(A+'snd/vopos.json')); VD=json.load(open(A+'snd/vo.json')); end=lambda k:VP[k]+VD[k]
WHITE=(255,255,255); INK=(20,18,12); GOLD=(244,194,31)
def font(w,s): return ImageFont.truetype(F%w,s)
def wrap(t,f,mx):
    d=ImageDraw.Draw(Image.new('L',(4,4))); L=[]; c=''
    for q in t.split(' '):
        n=(c+' '+q).strip()
        if d.textlength(n,font=f)>mx and c: L.append(c); c=q
        else: c=n
    L.append(c)
    if len(L)==2: # two lines of about the same length
        ws=t.split(' '); best=min(range(1,len(ws)),key=lambda i:abs(d.textlength(' '.join(ws[:i]),font=f)-d.textlength(' '.join(ws[i:]),font=f))+(1e5 if max(d.textlength(' '.join(ws[:i]),font=f),d.textlength(' '.join(ws[i:]),font=f))>mx else 0)); L=[' '.join(ws[:best]),' '.join(ws[best:])]
    return L
def text(t,size,w=900,col=WHITE,shadow=True,mx=None,track=0,lh=1.12):
    f=font(w,size); L=wrap(t,f,mx) if mx else [t]; d=ImageDraw.Draw(Image.new('L',(4,4))); tw=max(d.textlength(l,font=f)+track*len(l) for l in L); p=int(size*.55); im=Image.new('RGBA',(int(tw)+2*p,int(size*lh*len(L))+2*p),(0,0,0,0))
    def lay(dr,c):
        for i,l in enumerate(L):
            x=(im.width-d.textlength(l,font=f)-track*len(l))/2; y=p+i*size*lh-size*.10
            if track:
                for ch in l: dr.text((x,y),ch,font=f,fill=c); x+=d.textlength(ch,font=f)+track
            else: dr.text((x,y),l,font=f,fill=c)
    if shadow:
        s=Image.new('RGBA',im.size,(0,0,0,0)); lay(ImageDraw.Draw(s),(8,10,16,255)); a=np.asarray(s.filter(ImageFilter.GaussianBlur(size*.11)))[...,3].astype(np.float32); b=np.asarray(s.filter(ImageFilter.GaussianBlur(size*.03)))[...,3].astype(np.float32); al=np.clip(a*.95+b*.45,0,235).astype(np.uint8); im=Image.fromarray(np.dstack([np.full_like(al,8),np.full_like(al,10),np.full_like(al,16),al]),'RGBA'); o=Image.new('RGBA',im.size,(0,0,0,0)); lay(ImageDraw.Draw(o),col+(255,)); im=Image.alpha_composite(im,o)
    else: lay(ImageDraw.Draw(im),col+(255,))
    return prep(im)
def prep(im): a=np.asarray(im).astype(np.float32); al=a[...,3:]/255; return np.dstack([a[...,2::-1]*al,al*255]).astype(np.uint8) # BGR, already multiplied
def paste(fr,L,cx,cy,sc=1.0,al=1.0):
    if al<=.004: return
    if abs(sc-1)>.002: L=cv2.resize(L,None,fx=sc,fy=sc,interpolation=cv2.INTER_AREA if sc<1 else cv2.INTER_LINEAR)
    h,w=L.shape[:2]; x=int(round(cx-w/2)); y=int(round(cy-h/2)); x0,y0,x1,y1=max(0,x),max(0,y),min(W,x+w),min(H,y+h)
    if x1<=x0 or y1<=y0: return
    P=L[y0-y:y1-y,x0-x:x1-x]; 
    if al<1: P=cv2.convertScaleAbs(P,alpha=al)
    R=fr[y0:y1,x0:x1]; inv=255-P[...,3]; fr[y0:y1,x0:x1]=cv2.add(cv2.multiply(R,cv2.merge([inv]*3),scale=1/255),P[...,:3])
def logo(h,col):
    im=Image.open('/home/claude/rivals/assets/brand/ad.png').convert('RGBA'); a=im.getchannel('A'); bb=a.getbbox(); a=a.crop(bb); a=a.resize((int(a.width*h/a.height),h),Image.LANCZOS); o=Image.new('RGBA',a.size,col+(0,)); o.putalpha(a); return prep(o)
ez=lambda x:(lambda x:x*x*(3-2*x))(max(0,min(1,x))); back=lambda x:(lambda x:1+2.7*(x-1)**3+1.7*(x-1)**2)(max(0,min(1,x)))
EV=[] # (start, end, draw(frame,time))
SY=int(H*.755) if PO else int(H*.885); SUB=62 if PO else 56; HIT=104 if PO else 100; MX=int(W*.86) if PO else int(W*.8)
def sub(t,a,b,col=WHITE,y=None):
    L=text(t,SUB,700,col,mx=MX); EV.append((a-.04,b,lambda f,s:paste(f,L,W/2,(y or SY)+(1-ez((s-a+.04)/.14))*14,1,min(ez((s-a+.04)/.12),ez((b-s)/.12)))))
def hit(t,a,b,size=None,y=None,col=WHITE):
    L=text(t,size or HIT,900,col,mx=MX); EV.append((a-.03,b,lambda f,s:paste(f,L,W/2,y or (SY-int(H*.012)),.72+.28*back((s-a+.03)/.2),min(1,(s-a+.07)/.1,max(0,(b-s)/.1)))))
# the garden
sub('Three players are hiding in this picture.',VP['a1'],3.05); sub('You have three seconds.',VP['a2'],4.7)
for n,a in ((3,4.75),(2,5.65),(1,6.55)):
    L=text(str(n),300 if PO else 210,900); EV.append((a,a+.86,(lambda L,a:lambda f,s:paste(f,L,W/2,H*(.15 if PO else .17),1.35-.35*ez((s-a)/.14),min(1,(a+.86-s)/.2)))(L,a)))
hit('Too late.',VP['a3'],8.75)
# the wall
BY=int(H*.125) if PO else int(H*.115)
ttl=text('AD Games',130 if PO else 128,900,INK,False); lg=logo(102 if PO else 104,INK)
def T1(f,s):
    a,b=10.62,11.62; k=back((s-a)/.26); al=min(1,(s-a)/.1,(b-s)/.09); gap=26; w=lg.shape[1]+gap+ttl.shape[1]-2*int((130 if PO else 128)*.55); x=W/2-w/2; dy=(1-k)*46; paste(f,lg,x+lg.shape[1]/2,BY+dy,1,al); paste(f,ttl,x+lg.shape[1]+gap+(w-lg.shape[1]-gap)/2,BY+dy,1,al)
EV.append((10.62,11.62,T1))
for i,(n,l,k) in enumerate((('1','website','b2'),('28','games','b3'),('0','installs','b4'))):
    N=text(n,210 if PO else 148,900,INK,False); M=text(l,62 if PO else 50,700,INK,False); a=VP[k]-.02; x=W*((.2,.5,.8)[i] if PO else (.27,.5,.73)[i]); b=14.62+i*.03
    def g(f,s,N=N,M=M,a=a,x=x,b=b):
        sc=.6+.4*back((s-a)/.2); al=min(1,(s-a+.02)/.07,(b-s)/.09); paste(f,N,x,BY-(34 if PO else 22),sc,al); paste(f,M,x,BY+(104 if PO else 72),1,al)
    EV.append((a,b,g))
# Rift Rush
RR=text('Rift Rush',178 if PO else 190,900); EV.append((15.9,17.62,lambda f,s:paste(f,RR,W/2,SY-int(H*.02),.8+.2*back((s-15.9)/.22),min(1,(s-15.88)/.1,(17.62-s)/.1))))
sub('with a weapon in your hand.',17.75,19.6); sub('And somebody already knows where you are.',VP['c2'],22.38)
hit('Crystal blades.',VP['c3'],24.25); hit('Powers that throw you over the wall.',VP['c4'],26.35,88 if PO else 84); hit('First to five rounds.',VP['c5'],28.4)
S0,S1=20.8,22.5
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); rad=np.hypot(xx-W/2,yy-H/2); R0=.47*min(W,H); mask=np.clip((R0-rad)/10,0,1); inner=1-.45*np.clip((rad-R0*.72)/(R0*.28),0,1)**2; SM=(mask*inner*255).astype(np.uint8); SM3=cv2.merge([SM]*3); del yy,xx,rad
def scope(f,s):
    f[:]=cv2.multiply(f,SM3,scale=1/255); c=(18,18,18); cx,cy=W//2,H//2; r=int(R0)
    for q in ((cx-r,cy,cx-60,cy),(cx+60,cy,cx+r,cy),(cx,cy+60,cx,cy+r)): cv2.line(f,q[:2],q[2:],c,7,cv2.LINE_AA)
    cv2.line(f,(cx-60,cy),(cx+60,cy),c,2,cv2.LINE_AA); cv2.line(f,(cx,cy-r),(cx,cy+60),c,2,cv2.LINE_AA)
    for i in range(1,5): cv2.line(f,(cx-12,cy+i*46),(cx+12,cy+i*46),c,2,cv2.LINE_AA)
    cv2.circle(f,(cx,cy),5,(40,40,235),-1,cv2.LINE_AA)
EV.insert(0,(S0,S1,scope))
def flash(a,l): EV.append((a,a+l,lambda f,s:cv2.addWeighted(f,1-(1-(s-a)/l)*.95,np.full_like(f,255),(1-(s-a)/l)*.95,0,f)))
# the sports
sub('Not in the mood for a fight?',VP['d1'],30.55)
for n,a,b in (('Crown Soccer',30.75,32.7),('Crown Volley',32.72,34.7),('Street Hoops',34.72,36.7),('Penalty Kings',36.72,39.5)):
    L=text(n,58 if PO else 50,700); EV.append((a,b,(lambda L,a,b:lambda f,s:paste(f,L,W/2 if PO else 84+L.shape[1]/2-26,H*.115 if PO else 88,1,min(1,(s-a+.03)/.12,(b-s)/.06)))(L,a,b)))
hit('Score one.',VP['d2'],32.3); hit('Spike one.',VP['d3'],34.4); hit('Dunk one on a friend.',VP['d4'],36.5); hit('Or stand in the goal,',VP['d5'],37.95,88 if PO else 84); hit('and guess left.',VP['d6'],39.45)
# the shop
hit('Every win pays you in keys.',VP['e1'],41.38,88 if PO else 84); hit('Keys buy skins,',VP['e2'],42.62); hit('bundles,',VP['e3'],43.38); hit('whole new bodies.',VP['e4'],44.5)
# the dark room
sub('And then, there is this one.',VP['f1'],47.3)
DS=86 if PO else 146; DY=int(H*.73) if PO else int(H*.80); cache={}
kys=text('keys',64 if PO else 58,700,GOLD)
def digits(f,s):
    a=47.6; k=min(1,(s-a)/2.0); k=1-(1-k)**3; v=999*10**12 if k>=.999 else int(999*10**12*k)//1000003*1000003; t=f'{v:,}'
    if t not in cache: cache.clear(); cache[t]=text(t,DS,900,GOLD)
    al=min(1,(s-a+.03)/.15,(49.84-s)/.05); p=1+.05*max(0,1-abs(s-49.6)/.12); paste(f,cache[t],W/2,DY,p,al); paste(f,kys,W/2,DY+DS*.98,1,al)
EV.append((47.6,49.84,digits))
hit('For the hat.',VP['f3'],51.6,None,int(H*.87) if PO else int(H*.94)); sub('Nobody has ever bought it.',VP['f4'],54.0); sub('Somebody will be first.',VP['f5'],55.86)
# the garden again
PW,PH=(972,416) if PO else (980,356); PY=int(H*.165) if PO else 214
im=Image.new('RGBA',(PW*2+240,PH*2+240),(0,0,0,0)); sd=Image.new('RGBA',im.size,(0,0,0,0)); ImageDraw.Draw(sd).rounded_rectangle((120,140,120+PW*2,140+PH*2),60,fill=(10,20,10,120)); im=Image.alpha_composite(im,sd.filter(ImageFilter.GaussianBlur(26))); ImageDraw.Draw(im).rounded_rectangle((120,120,119+PW*2,119+PH*2),60,fill=GOLD+(255,)); PNL=prep(im.resize((PW+120,PH+120),Image.LANCZOS))
E1=text('AD Games',118 if PO else 124,900,INK,False); LG=logo(92 if PO else 97,INK); FB=text('Free, in your browser',58 if PO else 50,700,INK,False)
U=ImageFont.truetype(F%700,46 if PO else 42); u='abdulloh-apex.github.io/ad-games'; uw=int(U.getlength(u)); bw,bh=uw+76,(98 if PO else 86); im=Image.new('RGBA',(bw*2,bh*2),(0,0,0,0)); ImageDraw.Draw(im).rounded_rectangle((0,0,bw*2-1,bh*2-1),36,fill=INK+(255,)); im=im.resize((bw,bh),Image.LANCZOS); ImageDraw.Draw(im).text((38,bh/2),u,font=U,fill=GOLD+(255,),anchor='lm'); UB=prep(im)
def endt(f,s):
    a=VP['g1']; k=back((s-a)/.3); al=min(1,(s-a+.02)/.08); sz=118 if PO else 124; gap=24; dy=(1-k)*-70; paste(f,PNL,W/2,PY+dy,1,al); w=LG.shape[1]+gap+E1.shape[1]-2*int(sz*.55); x=W/2-w/2; y=PY-(108 if PO else 94)+dy; paste(f,LG,x+LG.shape[1]/2,y,1,al); paste(f,E1,x+LG.shape[1]+gap+(w-LG.shape[1]-gap)/2,y,1,al)
EV.append((VP['g1'],99,endt)); FY=PY+(12 if PO else 12); UY=PY+(122 if PO else 104)
EV.append((VP['g2'],99,lambda f,s:paste(f,FB,W/2,FY+(1-ez((s-VP['g2'])/.18))*18,1,min(1,(s-VP['g2']+.02)/.14)))); EV.append((VP['g3'],99,lambda f,s:paste(f,UB,W/2,UY,.7+.3*back((s-VP['g3'])/.24),min(1,(s-VP['g3']+.02)/.08))))
sub('Oh, and by the way.',VP['h1'],62.95); hit('There were four.',VP['h2'],65.9,None,None if PO else int(H*.93))
flash(22.44,.12)
def draw(f,s):
    for a,b,d in EV:
        if a<=s<b: d(f,s)
    if s>TOTAL/FPS-.3: f[:]=cv2.convertScaleAbs(f,alpha=max(0,(TOTAL/FPS-s-1/FPS)/.27))
def frames():
    n=0
    for nm,k in ORDER:
        c=cv2.VideoCapture(f'{A}plates/{nm}{suf}.mkv'); last=None
        for i in range(k):
            ok,f=c.read()
            if not ok: f=last.copy() if last is not None else np.zeros((H,W,3),np.uint8); print('short plate',nm,i)
            last=f.copy() if i==k-1 or not ok else f; yield n,f; n+=1
        c.release()
if mode=='test':
    ts=[float(x) for x in sys.argv[6:]]; os.makedirs(A+'stills/c',exist_ok=True)
    starts={}; q=0
    for nm,k in ORDER: starts[nm]=q; q+=k
    for t in ts:
        n=int(round(t*FPS)); nm=[m for m,k in ORDER if starts[m]<=n][-1]; p=f'{A}plates/{nm}{suf}.mkv'
        if not os.path.exists(p): f=np.full((H,W,3),(120,140,90),np.uint8)
        else:
            c=cv2.VideoCapture(p); 
            for _ in range(n-starts[nm]+1): ok,f=c.read()
        f=f.copy(); draw(f,n/FPS); cv2.imwrite(f'{A}stills/c/{suf}{t:05.2f}.jpg',f,[1,88])
else:
    tmp=out.replace('.mp4','.part.mp4'); p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',A+'snd/mix.wav','-map','0:v','-map','1:a','-c:v','libx264','-preset','medium','-crf','18','-maxrate','14M','-bufsize','28M','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',tmp],stdin=subprocess.PIPE)
    for n,f in frames(): f=np.ascontiguousarray(f); draw(f,n/FPS); p.stdin.write(f.tobytes())
    p.stdin.close(); r=p.wait(); print('frames',TOTAL,'exit',r); r==0 and os.replace(tmp,out)
