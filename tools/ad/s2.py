from film import *
async def main():
    mode,W,H,suf=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4].strip('-'); n=180
    A='/home/claude/work/ad/'; 
    subprocess.run(f"ffmpeg -y -loglevel error -sseof -0.05 -i {A}plates/s1{suf}.mkv -update 1 -q:v 2 {A}stills/home{suf}.jpg; ffmpeg -y -loglevel error -i {A}plates/r1{suf}.mkv -frames:v 1 -q:v 2 {A}stills/rift{suf}.jpg",shell=True,check=True)
    async with async_playwright() as p:
        b,c,pg,logs=await page(p,'robots.txt',W,H)
        async def fl(r):
            u=r.request.url; f=A+('wall.html' if 'wall' in u else f'stills/home{suf}.jpg' if 'home' in u else f'stills/rift{suf}.jpg'); await r.fulfill(body=open(f,'rb').read(),content_type='text/html' if 'wall' in u else 'image/jpeg')
        await c.route('**/__film/**',fl); await pg.goto('http://127.0.0.1:8123/__film/wall.html'); await pg.wait_for_function('window.__ready',timeout=60000)
        if mode=='test': await run(pg,'s2'+suf,0,'__s2',stills=[0,9,20,34,60,100,150,165,179])
        else: await run(pg,'s2'+suf,n,'__s2')
        print(real(logs)[:3]); await b.close()
asyncio.run(main())
