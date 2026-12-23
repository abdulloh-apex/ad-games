# films our own games frame by frame: the page clock is moved by hand, every frame is one JPEG from the canvas
import asyncio, sys, base64, subprocess, time, os, json
from playwright.async_api import async_playwright
FPS=30
ARGS=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl','--no-sandbox','--mute-audio']
CLOCK="""(()=>{ const q=[]; let t=1000; window.__hold=false; const raf=window.requestAnimationFrame.bind(window); const real=performance.now.bind(performance);
 window.requestAnimationFrame=(f)=>{ if(window.__hold){q.push(f);return q.length} return raf((n)=>{ if(window.__hold) q.push(f); else f(n); }); };
 let base=0; const now=()=>window.__hold?t:real(); performance.now=now;
 window.__take=()=>{ t=real(); window.__hold=true; };
 window.__tick=(ms)=>{ t+=ms; const f=q.splice(0); for(const c of f) c(t); };
 window.__q=q; })();"""
async def page(p,url,w,h,init='',ls=None):
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
    c=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=1); logs=[]
    async def route(r):
        u=r.request.url
        await (r.continue_() if u.startswith('http://127.0.0.1:8123') or u.startswith('data:') or u.startswith('blob:') else r.abort())
    await c.route('**/*',route); await c.add_init_script(CLOCK+init)
    pg=await c.new_page(); pg.on('console',lambda m:logs.append(m.type+': '+m.text) if m.type in('error',) else None); pg.on('pageerror',lambda e:logs.append('PAGEERROR: '+str(e)+' '+(e.stack or '')[:500]))
    await pg.goto('http://127.0.0.1:8123/'+url); return b,c,pg,logs
def real(l): return [x for x in l if not any(k in x for k in ('ERR_FAILED','Failed to load','GL Driver','ReadPixels','supabase','404','conflicted','offline','import map'))]
class Plate:
    # keeps the untouched pictures of one shot; the titles are put on later
    def __init__(s,name,w,h):
        s.fin=f'/home/claude/work/ad/plates/{name}.mkv'; s.tmp=s.fin.replace('.mkv','.part.mkv')
        s.p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate',str(FPS),'-c:v','mjpeg','-i','-','-c','copy',s.tmp],stdin=subprocess.PIPE)
    def add(s,durl): s.p.stdin.write(base64.b64decode(durl.split(',')[1]))
    def close(s):
        s.p.stdin.close(); r=s.p.wait()
        if r==0: os.replace(s.tmp,s.fin)
        return r
async def run(pg,name,n,js,w=1920,h=1080,stills=None):
    """js: name of a page function (i,t)=>dataURL. stills: only these frames, as pictures"""
    t0=time.time()
    if stills is not None:
        for i in stills:
            u=await pg.evaluate(f"(i)=>{js}(i,i/{FPS})",i); open(f'/home/claude/work/ad/stills/{name}_{i:03d}.jpg','wb').write(base64.b64decode(u.split(',')[1]))
        print(name,'stills',len(stills),round((time.time()-t0)/max(1,len(stills)),2),'s each',flush=True); return
    P=Plate(name,w,h)
    for i in range(n): P.add(await pg.evaluate(f"(i)=>{js}(i,i/{FPS})",i))
    print(name,'plate',n,'frames',round(time.time()-t0),'s','ok' if P.close()==0 else 'FAILED',flush=True)
