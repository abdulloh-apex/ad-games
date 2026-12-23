import sys; from film import *
PATCH="""
;window.__X={THREE,Character,resolveAvatar,outfitById,Equip,startMatch,camera,scene,renderer,world,selectSlot,GUN_SKINS,WEAPONS,applyDamage,kill,vm,fx,debris,startSkill,tryFire,recoil,ribbons,slashes,Settings,PW,clearMatch,IDLE,selectSlot,LX:typeof lux!=='undefined'?lux:null,applyScale,resize};"""
REP=[("const pin = G.paused ? { ...IDLE } : playerInput();","const pin = window.__pin ? window.__pin(dt) : { ...IDLE };"),
 ("  updateCamera(dt);\n  hud.update();","  updateCamera(dt); if (window.__camFn) window.__camFn(dt);\n  hud.update();"),
 ("if (!G.mvp && !SPEC.on && G.state === 'match' && G.player && G.player.alive &&","if (!window.__camFn && !G.mvp && !SPEC.on && G.state === 'match' && G.player && G.player.alive &&"),
 ("function autoQuality(now) {","function autoQuality(now) { return;"),
 ("function checkRoundEnd() {","function checkRoundEnd() { if (window.__film) return;"),]
LS="try{sessionStorage.setItem('ad_rift','1');localStorage.setItem('rv_settings',JSON.stringify({sens:1,fov:78,vol:0,quality:'high',qManual:true,showFps:false,rscale:1}))}catch(e){}"
async def open3(p,W,H):
    b,c,pg,logs=await page(p,'robots.txt',W,H,LS)
    async def patch(r):
        s=open('/home/claude/rivals/js/main.js').read()
        for a,z in REP:
            assert a in s,a; s=s.replace(a,z)
        await r.fulfill(body=s+PATCH,content_type='text/javascript')
    await c.route('**/js/main.js*',patch); await pg.goto('http://127.0.0.1:8123/index.html?menu'); await pg.wait_for_function('window.__X&&window.__G.world&&window.__G.world.mapId',timeout=90000)
    await pg.evaluate("()=>{Object.defineProperty(document,'pointerLockElement',{configurable:true,get:()=>__G.world.renderer.domElement})}")
    return b,c,pg,logs
