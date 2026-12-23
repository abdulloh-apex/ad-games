from film import *
from PIL import Image,ImageDraw; import io
SEED="(()=>{let s=23;Math.random=()=>{s=(s*16807)%2147483647;return (s-1)/2147483646}})();try{sessionStorage.setItem('ad_penalty','1');localStorage.setItem('sp_penalty_arena',String.fromCharCode(34)+'night'+String.fromCharCode(34))}catch(e){};"
PATCH="\n;window.__P={get ball(){return ball},set turn(v){turn=v},next,kick,get dive(){return dive},set dive(v){dive=v},get me(){return me},get foe(){return foe},get fly(){return fly},get st(){return st},bp,net,get slow(){return slow},set slow(v){slow=v}};"
JS=r"""
const S=__S,P=__P,V=innerHeight>innerWidth; const EZ=(x)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},L=(a,b,k)=>a+(b-a)*k;
const vf=(f,k=1.45)=>V?2*Math.atan(Math.tan(f*Math.PI/360)*k)*180/Math.PI:f; const fixR=()=>{const r=S.renderer; if(r.getPixelRatio()!==1||r.domElement.width!==innerWidth){r.setPixelRatio(1);r.setSize(innerWidth,innerHeight,false);} };
window.__pen=async()=>{ const A=await import('../js/avatar.js'),C=await import('../js/catalog.js'),{Equip}=C; Equip.avatar=undefined; Equip.outfit='o_street'; window.__shoot=()=>{const T=.62;P.kick(2.45,1.35,11/T,-2.2);P.dive={who:P.me,at:.13,x:2.5,y:1.42,t:0,go:false}}; S.start('bot'); P.turn=1; P.next(); document.querySelectorAll('body>*:not(canvas)').forEach(e=>e.style.visibility='hidden'); for(let i=0;i<36;i++)S.tick(1/30,false); fixR(); S.renderer.render(S.scene,S.camera); };
const f={x:0,y:1.1,z:0}; let done=0,dt0=0;
const ball3=()=>{P.ball.scale.setScalar(1.75)};
window.__one=(i,t)=>{ S.tick(1/30,false); if(P.st==='fly')P.slow=.5; if(P.st==='done'&&!done){done=1;dt0=t;P.slow=.12} if(done&&t-dt0<.5)P.slow=Math.min(P.slow,.3); const c=S.camera,m=P.me,k=EZ((t-1.0)/.6); c.clearViewOffset(); c.up.set(0,1,0); const Z=-11;
 f.x+=((V?m.x+(m.rx||0)*.82:m.x*.75+P.bp.x*.2)-f.x)*(V?.34:.26); const e=[L(V?-.75:-1.25,-.2,k)+f.x*(V?.72:.35),L(1.75,1.35,k),Z-L(2.9,3.3,k)]; c.position.set(e[0],e[1],e[2]); c.lookAt(f.x*(V?1.02:.9)-L(V?.1:.35,0,k),L(1.15,1.3,k),L(-3,-9,k)); c.fov=vf(L(42,52,k),V?1.62:1.45); c.aspect=innerWidth/innerHeight; c.updateProjectionMatrix(); if(P.net.see)P.net.see(.16); fixR(); ball3(); S.renderer.render(S.scene,c); return S.renderer.domElement.toDataURL('image/jpeg',.93); };
"""
async def main():
    mode,W,H,suf=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4].strip('-'); n=84
    async with async_playwright() as p:
        b,c,pg,logs=await page(p,'robots.txt',W,H,SEED)
        async def patch(r):
            s=open('/home/claude/rivals/sports/penalty.js').read(); a="function shootBot() {"; assert a in s; s=s.replace(a,a+" if(window.__shoot) return window.__shoot();"); await r.fulfill(body=s+PATCH,content_type='text/javascript')
        await c.route('**/sports/penalty.js*',patch); await pg.goto('http://127.0.0.1:8123/penalty/?still'); await pg.wait_for_function('window.__S&&window.__P',timeout=60000); await pg.wait_for_timeout(1500)
        await pg.evaluate('()=>{'+JS+'}'); await pg.evaluate("()=>__pen()")
        if mode=='test':
            I=[]
            for i in range(n):
                u=await pg.evaluate("(i)=>__one(i,i/30)",i)
                if i%7==0 or i==n-1: I.append((i,u))
            S=Image.new('RGB',(W*4,H*((len(I)+3)//4)))
            for j,(i,u) in enumerate(I):
                im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB'); ImageDraw.Draw(im).text((4,3),f'{i}',fill=(255,0,0)); S.paste(im,(j%4*W,j//4*H))
            S.save(f'stills/g4{suf}.jpg',quality=88)
        else: await run(pg,'g4'+suf,n,'__one')
        print(real(logs)[:3]); await b.close()
if __name__=='__main__': asyncio.run(main())
