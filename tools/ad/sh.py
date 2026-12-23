# python3 sh.py test|go W H suffix shot:frames[:map] ...    test = contact sheet, small
from s3 import *
from PIL import Image; import io
async def main():
    mode,W,H,suf=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4].strip('-')
    async with async_playwright() as p:
        b,c,pg,logs=await open3(p,W,H); await pg.evaluate('()=>{'+open('dir.js').read()+'}'); cur=None
        for a in sys.argv[5:]:
            nm,n=a.split(':')[:2]; n=int(n); m=await pg.evaluate("(n)=>SH[n].map",nm)
            if m!=cur:
                if cur: await pg.evaluate("()=>{__hold=false;const q=__q.splice(0);for(const f of q)requestAnimationFrame(f)}")
                await pg.evaluate("(m)=>__match(m)",m); await pg.wait_for_function("(m)=>__G.world.stage&&__G.world.mapId===m",arg=m,timeout=60000); await pg.wait_for_timeout(2500); await pg.evaluate("()=>{__G.paused=false;__take()}"); await pg.wait_for_timeout(150); cur=m
            await pg.evaluate("(n)=>{__go(n);SH[n].on=false;__tick(33)}",nm)
            if mode=='test':
                ev=max(1,n//15); I=[]
                for i in range(n):
                    if i%ev==0 or i==n-1: I.append((i,await pg.evaluate("([n,i])=>__shot(n,i,i/30)",[nm,i])))
                    else: await pg.evaluate("([n,i])=>{const s=__shot;__noshot=1;s(n,i,i/30);return 0}",[nm,i])
                cols=4 if W>H else 8; S=Image.new('RGB',(W*cols,H*((len(I)+cols-1)//cols)))
                from PIL import ImageDraw
                for j,(i,u) in enumerate(I):
                    im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB'); ImageDraw.Draw(im).text((4,3),f'{i} {i/30:.2f}',fill=(255,0,0)); S.paste(im,(j%cols*W,j//cols*H))
                S.save(f'stills/{nm}{suf}.jpg',quality=88); print(nm,'sheet',len(I),flush=True)
            else: await run(pg,nm+suf,n,'__sh_'+nm)
        print(real(logs)[:4]); await b.close()
asyncio.run(main())
