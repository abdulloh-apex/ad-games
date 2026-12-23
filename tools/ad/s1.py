import sys; from film import *
PATCH="\n;window.__C.x={perfectPaint,nearWall,groundY,Ent,lightOf,eye};window.__C.THREE=THREE;"
async def open1(p,W,H,m='village'):
    b,c,pg,logs=await page(p,'about:blank' if 0 else 'robots.txt',W,H,"try{localStorage.setItem('chm_map','\"%s\"');sessionStorage.setItem('ad_chameleon','1')}catch(e){}"%m)
    async def patch(r):
        s=open('/home/claude/rivals/chameleon/main.js').read()+PATCH; await r.fulfill(body=s,content_type='text/javascript')
    await c.route('**/chameleon/main.js*',patch); await pg.goto('http://127.0.0.1:8123/chameleon/?test'); await pg.wait_for_function("window.__C&&__C.x&&__C.world.stage",timeout=90000); await pg.wait_for_timeout(2500)
    await pg.add_style_tag(content='body>*:not(canvas){visibility:hidden!important}')
    await pg.evaluate("()=>{const C=__C;for(const e of C.G.ents)e.drop();C.G.ents=[];C.G.state='film';__take()}"); return b,c,pg,logs
JS="""window.__snap=()=>__C.renderer.domElement.toDataURL('image/jpeg',.93);
window.__look=(e,t,f)=>{const c=__C.camera;c.position.set(...e);c.up.set(0,1,0);c.lookAt(...t);c.fov=f||50;c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix();c.updateMatrixWorld()};
window.__draw=()=>{__C.renderer.render(__C.scene,__C.camera);return __snap()}"""
if __name__=='__main__':
    async def main():
        async with async_playwright() as p:
            b,c,pg,logs=await open1(p,640,360); await pg.evaluate(JS); print(await pg.evaluate("()=>[__C.world.W,__C.world.D,Object.keys(__C.world).join(' ')]"))
            from PIL import Image; import io; V=[]
            for a in sys.argv[1:]: V.append([float(x) for x in a.split(',')])
            X=Image.new('RGB',(1920,360*((len(V)+2)//3)))
            for i,v in enumerate(V):
                u=await pg.evaluate("(v)=>{__look(v.slice(0,3),v.slice(3,6),v[6]);__draw();return __draw()}",v); X.paste(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))),(i%3*640,i//3*360))
            X.save('stills/s1v.jpg'); print(real(logs)[:3]); await b.close()
    asyncio.run(main())
