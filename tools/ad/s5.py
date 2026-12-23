from s3 import *
from PIL import Image,ImageDraw; import io
async def main():
    mode,W,H,suf=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4].strip('-')
    async with async_playwright() as p:
        b,c,pg,logs=await open3(p,W,H); await pg.wait_for_timeout(1500); await pg.evaluate("()=>__take()")
        await pg.evaluate('()=>{'+open('stu.js').read()+'}')
        for a in sys.argv[5:]:
            nm,n=a.split(':'); n=int(n); await pg.evaluate("(n)=>{if(n==='s5')__gal();else __dark()}",nm); await pg.wait_for_timeout(1500); await pg.evaluate("(n)=>{window['__'+n](0,0)}",nm)
            if mode=='test':
                ev=max(1,n//15); I=[]
                for i in range(n):
                    if i%ev==0 or i==n-1: I.append((i,await pg.evaluate("([n,i])=>window['__'+n](i,i/30)",[nm,i])))
                cols=4 if W>H else 8; S=Image.new('RGB',(W*cols,H*((len(I)+cols-1)//cols)))
                for j,(i,u) in enumerate(I):
                    im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB'); ImageDraw.Draw(im).text((4,3),f'{i} {i/30:.2f}',fill=(255,0,0)); S.paste(im,(j%cols*W,j//cols*H))
                S.save(f'stills/{nm}{suf}.jpg',quality=88); print(nm,'sheet',flush=True)
            else: await run(pg,nm+suf,n,'__'+nm)
        print(real(logs)[:4]); await b.close()
asyncio.run(main())
