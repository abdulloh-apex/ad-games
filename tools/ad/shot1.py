from s1 import *
async def main(mode,W,H,suf):
    async with async_playwright() as p:
        b,c,pg,logs=await open1(p,W,H); await pg.evaluate(JS); await pg.evaluate('()=>{'+open('s1js.js').read()+'}'); await pg.evaluate("()=>__s1init()"); await pg.evaluate("()=>__s1(0,0)")
        part=sys.argv[5] if len(sys.argv)>5 else 's1'
        if part=='s7':
            if mode=='test':
                for i in range(0,285):
                    if i in (0,90,216,226,250,284): await run(pg,'s7'+suf,0,'__s7',stills=[i])
                    else: await pg.evaluate('(i)=>{__s7(i,i/30);return 0}',i)
            else: await run(pg,'s7'+suf,285,'__s7')
        elif mode=='test':
            await run(pg,'s1'+suf,0,'__s1',stills=[0,224]); 
            for i in range(225,262): await pg.evaluate("(i)=>{__s1(i,i/30);return 0}",i)
            await run(pg,'s1'+suf,0,'__s1',stills=[262,284])
        else: await run(pg,'s1'+suf,285,'__s1')
        print(real(logs)[:3]); await b.close()
if __name__=='__main__': asyncio.run(main(sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4].strip('-') if len(sys.argv)>4 else ''))
