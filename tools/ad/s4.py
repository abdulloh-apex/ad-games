from film import *
from PIL import Image,ImageDraw; import io
SEED="(()=>{let s=11;Math.random=()=>{s=(s*16807)%2147483647;return (s-1)/2147483646}})();"
JS=r"""
const S=__S,V=innerHeight>innerWidth; window.__V=V; const EZ=(x)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},L=(a,b,k)=>a+(b-a)*k,LV=(a,b,k)=>a.map((v,i)=>L(v,b[i],k));
const vf=(f,k=1.5)=>V?2*Math.atan(Math.tan(f*Math.PI/360)*k)*180/Math.PI:f;
window.__snap=()=>S.renderer.domElement.toDataURL('image/jpeg',.93);
const cam=(e,t,f,roll=0)=>{const c=S.camera;c.clearViewOffset();c.position.set(...e);c.up.set(0,1,0);c.lookAt(...t);if(roll)c.rotateZ(roll);c.fov=f;c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix()};
let sk={x:0,y:0};
window.__begin=async(seed,pre,looks,arena)=>{ S.renderer.setPixelRatio(1); S.renderer.setSize(innerWidth,innerHeight,false); const A=await import('../js/avatar.js'),C=await import('../js/catalog.js'); S.start('demo',{seed,looks:looks.map(o=>({res:A.resolveAvatar(null,C.outfitById(o)),outfit:o})),arena}); const s=S.sim; for(let i=0;i<pre;i++){s.update(1/30,{});s.ev.length=0} if(s.players[0].meter!==undefined&&0)0; for(let i=0;i<2;i++)S.tick(1/3000,false); fixR(); S.renderer.render(S.scene,S.camera); };
const fixR=()=>{ if(S.renderer.getPixelRatio()!==1||S.renderer.domElement.width!==innerWidth){S.renderer.setPixelRatio(1);S.renderer.setSize(innerWidth,innerHeight,false);} };
window.__f=(name,i,t)=>{ S.tick(1/30,false); CAMS[name](t,i,S.sim.ball,S.sim.players); fixR(); S.renderer.render(S.scene,S.camera); return __snap(); };
const fl={x:0,y:0};
const CAMS={
 g0(t){ const k=EZ(t/2.3); cam(LV([-15.5,8.2,15],[-3.6,1.35,8.2],k),LV([0,1.5,-6],[.4,1.35,0],k),vf(L(46,40,k),1.35),L(-.08,0,k)); },
 g1(t,i,b){ if(!i){fl.x=b.x;fl.y=b.y} fl.x+=(b.x-fl.x)*.3; fl.y+=(b.y-fl.y)*.3; const k=EZ(t/1.9); cam([-15.1+k*.7,L(1.0,1.45,k),L(1.5,2.3,k)],[Math.max(-11.2,Math.min(-3,fl.x)),L(1.4,1.5,k),0],vf(L(52,46,k),1.4),.04); },
 g2(t,i,b,p){ if(!i){fl.x=b.x;fl.y=b.y} const late=i>35; fl.x+=((late?p[0].x+1.2:b.x)-fl.x)*(late?.13:.28); fl.y+=((late?1.6:b.y)-fl.y)*(late?.13:.28); const k=EZ(t/1.9); cam([L(9.4,9.9,k),L(1.0,.55,k),L(4.4,3.3,k)],[Math.max(-1.6,Math.min(7,fl.x*.8)),Math.max(1.4,fl.y*.62+.4),0],vf(L(44,33,EZ((t-1.15)/.7)),1.4),-.05); },
 g3(t,i,b,p){ if(!i){fl.x=b.x;fl.y=b.y} fl.x+=(b.x-fl.x)*.25; fl.y+=(b.y-fl.y)*.25; const k=EZ(t/1.9); cam([L(12.6,12.0,k),L(.7,1.2,k),L(3.7,3.0,k)],[Math.max(4.5,Math.min(9.6,fl.x)),L(1.7,2.7,EZ(t/.8)),0],vf(50,1.4),.06); },
};
"""
PEN=1
SH={'g0':('soccer',5,4,['o_street','o_stargirl'],'',66),'g1':('soccer',5,650,['o_street','o_stargirl'],'',60),'g2':('volley',6,428,['o_beach','o_silver'],'',60),'g3':('hoops',1,672,['o_street','o_rocker'],'',60)}
async def main():
    mode,W,H,suf=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4].strip('-')
    async with async_playwright() as p:
        for nm in sys.argv[5:]:
            g,seed,pre,looks,ar,n=SH[nm]
            b,c,pg,logs=await page(p,g+'/?still',W,H,SEED+"try{sessionStorage.setItem('ad_%s','1')}catch(e){}"%g); await pg.wait_for_function('window.__S&&__S.sim',timeout=60000); await pg.wait_for_timeout(1500)
            await pg.evaluate('()=>{'+JS+'}'); await pg.evaluate("([s,p,l,a])=>__begin(s,p,l,a||undefined)",[seed,pre,looks,ar]); await pg.evaluate("(n)=>{window.__one=(i,t)=>__f(n,i,t)}",nm)
            if mode=='test':
                ev=max(1,n//11); I=[]
                for i in range(n):
                    u=await pg.evaluate("(i)=>__one(i,i/30)",i)
                    if i%ev==0 or i==n-1: I.append((i,u))
                cols=4; S=Image.new('RGB',(W*cols,H*((len(I)+cols-1)//cols)))
                for j,(i,u) in enumerate(I):
                    im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB'); ImageDraw.Draw(im).text((4,3),f'{i}',fill=(255,0,0)); S.paste(im,(j%cols*W,j//cols*H))
                S.save(f'stills/{nm}{suf}.jpg',quality=88); print(nm,'sheet')
            else: await run(pg,nm+suf,n,'__one')
            print(real(logs)[:3]); await b.close()
asyncio.run(main())
