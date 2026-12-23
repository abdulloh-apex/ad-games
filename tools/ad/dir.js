const X=__X,G=__G,T3=X.THREE,V=(x,y,z)=>new T3.Vector3(x,y,z); window.__film=true; window.__V=innerHeight>innerWidth;
const EZ=(x)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}, EO=(x)=>{x=Math.max(0,Math.min(1,x));return 1-Math.pow(1-x,3)}, EI=(x)=>{x=Math.max(0,Math.min(1,x));return x*x*x}, L=(a,b,k)=>a+(b-a)*k, LV=(a,b,k)=>a.map((v,i)=>L(v,b[i],k));
window.EZ=EZ;
const A={}; window.__A=A;
window.__match=(map)=>{ X.Equip.outfit='o_street'; X.Equip.skins={rifle:'ws_rifle_royal',katana:'ws_katana_crystal'}; X.Settings.rscale=1; X.applyScale(); X.resize(); X.renderer.setPixelRatio(1); X.renderer.setSize(innerWidth,innerHeight,false); G.mapId=map; G.gameMode='duel'; G.mode=1; X.startMatch(); G.bots.length=0; for(const c of G.chars) if(!c.isPlayer) X.scene.remove(c.root), c.tag&&X.scene.remove(c.tag.sp); G.chars.splice(0,G.chars.length,G.player); if(G.botChat){G.botChat=null} G.paused=false; G.phase='fight'; G.phaseT=0; G.frozen=false; G.tp=true; const lo=document.getElementById('loDone'); if(G.loPick&&lo)lo.click(); G.frozen=false; G.phase='fight'; };
const actor=(name,outfit,lo,skins,team='B')=>{ const o=X.outfitById(outfit), c=new X.Character({name:'',team,outfit:o,avatar:X.resolveAvatar(null,o),loadout:lo||['rifle','pistol','katana','grenade'],skins:skins||{}}); c.level=0; c.finisher='none'; c.health=1e6; X.scene.add(c.root); c.resetForRound({x:0,y:0,z:0,yaw:0}); c.health=1e6; G.chars.push(c); const b={c,inp:{},think(){return {...X.IDLE,...this.inp}},hear(){},reset(){},onDamaged(){},d:{}}; G.bots.push(b); c.brain=b; A[name]=c; c.root.visible=true; return c; };
const put=(c,x,y,z,yaw)=>{c.pos.set(x,y,z);if(yaw!==undefined)c.yaw=yaw};
const face=(c,x,z)=>{c.yaw=Math.atan2(-(x-c.pos.x),-(z-c.pos.z))};
const slot=(c,i)=>{X.selectSlot(c,i);c.switchT=0};
const cam=(e,t,f,roll=0)=>{const c=X.camera;c.position.set(...e);c.up.set(0,1,0);c.lookAt(...t);if(roll)c.rotateZ(roll);c.fov=f;c.updateProjectionMatrix()};
const hideP=()=>{const p=G.player;p.pos.set(-26,.1,-26);p.vel.set(0,0,0);p.root.visible=false;p.health=100;};
const snap=()=>X.renderer.domElement.toDataURL('image/jpeg',.93);
const vf=(f,k=1.55)=>__V?2*Math.atan(Math.tan(f*Math.PI/360)*k)*180/Math.PI:f;
const SH={}; window.SH=SH;
// one frame of a shot: st.pre moves the actors, then the game takes one step and draws
window.__shot=(name,i,t)=>{ const s=SH[name]; if(i===0||!s.on){ s.on=true; window.__pin=null; window.__camFn=null; s.init&&s.init(); } const ms=s.slow?s.slow(t)*1000/30:1000/30; s.pre&&s.pre(t,i); window.__pin=s.pin?()=>({...X.IDLE,...s.pin(t,i)}):null; window.__camFn=s.cam?()=>{ if(!s.fpv){G.player.root.visible=false;} s.cam(t,i); }:null; __tick(ms); return snap(); };
window.__go=(name)=>{window['__sh_'+name]=(i,t)=>__shot(name,i,t)};
const clean=()=>{ for(const k in A){X.scene.remove(A[k].root);delete A[k]} G.bots.length=0; G.chars.length=0; G.chars.push(G.player); hideP(); X.fx.clear(); X.debris.clear(); };


const top=(x,z,y=20)=>{const r=X.world.raycast(V(x,y,z),V(0,-1,0),40);return r?y-r.t:0};
// ---- R1: dropped into the harbour
const D1=[-10.5,19];
SH.r1={ map:'docks', init(){ clean(); const h=actor('hero','o_street',['rifle','pistol','katana','grenade'],{rifle:'ws_rifle_royal'},'A'); put(h,D1[0],40,D1[1],0); this.land=0; for(let i=0;i<8;i++){h.onGround=false;h.animate(.033)} },
 y(t){ const T=1.12; return t<T?.02+40*(1-Math.pow(t/T,1.7)):.02; },
 pre(t){ const h=A.hero,b=h.brain; h.yaw=t<1.12?L(.5,Math.PI*1.08,EZ(t/1.1)):Math.PI*1.08; if(t<1.12){h.pos.set(D1[0],this.y(t),D1[1]);h.vel.set(0,-20,0);h.onGround=false;b.inp={}} else { if(!this.land){this.land=1;h.pos.set(D1[0],.02,D1[1]);h.vel.set(0,-.1,0);h.landT=1.6;h.onGround=true;X.fx.dust(h.pos,0xd8dbe0,26,.9);X.fx.dust(h.pos,0xb9bec7,18,.6);X.fx.emit(V(D1[0],.15,D1[1]),26,{color:[0xffffff,0xdfe5ee],speed:7,up:2.4,life:.55,size:.07,grav:9});} b.inp=t<1.42?{crouch:true}:t>1.8?{mz:1,mx:-.1,sprint:true}:{}; } },
 cam(t){ const h=A.hero,y=this.y(t),X0=D1[0]; if(t<1.12){h.pos.y=y;h.root.position.y=y;} const a=[X0+.9,y+4.3,D1[1]+2.7],at=[X0+.05,y-.2,D1[1]-.55]; const g=[X0+L(1.9,1.35,EZ((t-1.1)/1.2)),.6,D1[1]+4.4],gt=[X0+.15,1.3,D1[1]]; const k=EZ((t-.78)/.40); const s=t>1.12?Math.exp(-(t-1.12)*7)*.16:0; cam(LV(a,g,k).map((v,i)=>v+(i<2?Math.sin(t*(90+i*17))*s:0)),LV(at,gt,k),vf(L(78,50,k),1.35),L(.16,0,k)); } };

// ---- R2: through your own eyes
SH.r2={ map:'docks', fpv:true, init(){ clean(); const p=G.player; p.setLoadout(['rifle','pistol','katana','grenade']); X.vm.setup(p.loadout,p,p.wrap); slot(p,0); X.vm.setWeapon('rifle'); G.tp=false; p.alive=true; p.pos.set(3.75,.05,20); p.vel.set(0,0,0); p.yaw=.0; p.pitch=-.01; p.health=100; p.mags.rifle=30; for(let i=0;i<20;i++)__tick(33); p.pos.set(3.75,.05,20); const e=actor('foe','o_stargirl',['uzi','pistol','knife','grenade'],{},'B'); put(e,-.2,.05,7.6,Math.PI); e.health=200; this.done=0; },
 pin(t){ const p=G.player,e=A.foe; if(t>.62&&e.alive){ const dx=e.pos.x-p.pos.x,dz=e.pos.z-p.pos.z,y=Math.atan2(-dx,-dz); p.yaw+=(y-p.yaw)*.3; const d=Math.hypot(dx,dz); p.pitch+=(Math.atan2(e.pos.y+1.3-(p.pos.y+1.82),d)-p.pitch)*.3; } return t<.7?{mz:-1,sprint:true}:{mz:t<1.0?-.6:0,ads:t>.72,fire:t>.98&&t<1.62,firePressed:t>.98&&t<1.02}; },
 pre(t){ const e=A.foe; if(!e.alive)return; e.brain.inp=t>.3?{mx:t<.92?1:-.25,sprint:t<.9,fire:t>.86&&t<1.2}:{}; if(t<.8)e.yaw=-Math.PI/2; else face(e,G.player.pos.x,G.player.pos.z); if(t<1.45)e.health=Math.max(e.health,160); if(t>1.5&&!this.done){this.done=1;X.kill(e,G.player,'rifle',true,V(-.3,.2,-1))} } };

// ---- R3: somebody is watching. a = behind the hunter, b = through the scope
const NEST=[-2.2,4.6];
SH.r3a={ map:'docks', init(){ clean(); const y=top(NEST[0],NEST[1]); const r=actor('reaper','o_reaper',['sniper','pistol','scythe','grenade'],{},'B'); put(r,NEST[0],y+.02,NEST[1]+.6,Math.PI); this.y=y; const h=actor('hero','o_street',['rifle','pistol','katana','grenade'],{rifle:'ws_rifle_royal'},'A'); put(h,-6.4,.05,19.5,-Math.PI/2); for(let i=0;i<20;i++){r.brain.inp={crouch:true,ads:true};__tick(33)} },
 pre(t){ const r=A.reaper,h=A.hero; r.brain.inp={crouch:true,ads:true}; face(r,h.pos.x,h.pos.z); r.pitch=-.28; h.brain.inp={mx:.55}; h.yaw=-Math.PI/2; },
 cam(t){ const r=A.reaper.pos,y=this.y; const k=EZ(t/1.1); cam([r.x-L(2.3,1.5,k),y+L(1.0,1.35,k),r.z+L(3.6,2.5,k)],[r.x+.1,y+L(1.35,1.5,k),r.z],vf(L(46,40,k),1.35),-.05); } };
SH.r3b={ map:'docks', init(){ clean(); this.y=top(NEST[0],NEST[1]); const h=actor('hero','o_street',['rifle','pistol','katana','grenade'],{rifle:'ws_rifle_royal'},'A'); put(h,-13.4,.05,20.2,-Math.PI/2); for(let i=0;i<14;i++){h.brain.inp={mx:.5};h.yaw=-Math.PI/2;__tick(33)} h.pos.x=-13; this.a=[-12.8,1.5]; },
 pre(t){ const h=A.hero; h.brain.inp=t<.72?{mx:.5}:{}; const k=EZ((t-.95)/.32); const ty=Math.atan2(-(NEST[0]-h.pos.x),-(NEST[1]+.6-h.pos.z)); let d=ty+Math.PI/2; d=Math.atan2(Math.sin(d),Math.cos(d)); h.yaw=-Math.PI/2+d*k; h.pitch=.27*k; },
 cam(t){ const h=A.hero,lag=.16; this.a[0]+=(h.pos.x-this.a[0])*lag; const sx=Math.sin(t*2.1)*.16+Math.sin(t*5.3)*.03, sy=Math.sin(t*2.9+1)*.10; const kick=t>1.62?Math.exp(-(t-1.62)*9)*1.6:0; cam([NEST[0],this.y+1.15,NEST[1]+.6],[this.a[0]+sx,1.62+sy+kick,h.pos.z],vf(L(12.2,9.2,EZ(t/1.5)),1.0)); } };

// ---- R4: crystal blades on the lava map
SH.r4={ map:'onyx', slow:(t)=>t>.52&&t<1.45?.28:1, init(){ clean(); const h=actor('hero','o_street',['rifle','pistol','katana','grenade'],{katana:'ws_katana_crystal'},'A'),n=actor('nem','o_nemesis',['rifle','pistol','scythe','grenade'],{scythe:'ws_scythe_ice'},'B'); slot(h,2);slot(n,2); this.z=6.4; put(h,-3.7,top(-3.7,this.z)+.03,this.z,-Math.PI/2); put(n,3.7,top(3.7,this.z)+.03,this.z,Math.PI/2); this.hit=0; for(let i=0;i<6;i++)__tick(33); h.pos.x=-3.7;n.pos.x=3.7; h.vel.set(6,0,0);n.vel.set(-6,0,0); },
 pre(t){ const h=A.hero,n=A.nem; const go=t<.5; face(h,n.pos.x,n.pos.z);face(n,h.pos.x,h.pos.z); h.pos.z+=(this.z-h.pos.z)*.3;n.pos.z+=(this.z-n.pos.z)*.3; const near=n.pos.x-h.pos.x<2.1; h.brain.inp={mx:near?0:1,sprint:!near,jump:t>.28&&t<.34,firePressed:t>.46&&t<.5||t>.98&&t<1.02||t>1.4&&t<1.44,fire:t>.46}; n.brain.inp={mx:near?0:-1,sprint:!near,firePressed:t>.5&&t<.54||t>1.1&&t<1.14,fire:t>.5}; if(t>.6&&!this.hit){this.hit=1;const p=V((h.pos.x+n.pos.x)/2,h.pos.y+1.5,this.z+.2);X.fx.emit(p,60,{color:[0xffffff,0x9fe6ff,0x59d3ff],speed:7,up:2,life:.5,size:.07,grav:5});X.fx.flashLight(p,40,.12);} },
 cam(t){ const mx=(A.hero.pos.x+A.nem.pos.x)/2,y=A.hero.pos.y*.5+A.nem.pos.y*.5; const a=L(-.5,.42,EZ(t/1.8)),d=L(5.6,4.0,EZ(t/.7)); cam([mx+Math.sin(a)*d,y+L(.75,.95,t),this.z+Math.cos(a)*d],[mx,y+1.35,this.z],vf(54,1.5),L(.03,-.03,t/1.8)); } };

// ---- R5: Sky Leap over the containers
SH.r5={ map:'docks', slow:(t)=>t>.95&&t<1.5?.55:1, init(){ clean(); const h=actor('hero','o_street',['rifle','pistol','katana','grenade'],{rifle:'ws_rifle_royal'},'A'); h.power='leap'; h.pwCd=0; put(h,-8.3,.05,20.6,0); for(let i=0;i<8;i++){h.brain.inp={mz:-1,sprint:true};__tick(33)} h.pos.set(-8.3,.05,19.4); this.u=0; this.c=[-10.0,.7,22.7]; },
 pre(t){ const h=A.hero; h.yaw=0; h.brain.inp={mz:-1,sprint:true,jump:t>.8}; if(t>.24&&!this.u){this.u=1;X.PW.use(h,{mx:0,mz:-1})} },
 cam(t){ const h=A.hero.pos,k=.15; this.c[0]+=(h.x-1.6-this.c[0])*k; this.c[1]+=Math.max(t>.6?0:-9,(Math.max(.7,h.y*.66)-this.c[1])*k); this.c[2]+=(Math.max(14.6,h.z+3.5)-this.c[2])*k; cam(this.c,[h.x-.1,h.y+1.0,h.z-.6],vf(62,1.35),L(0,-.08,EZ(t))); } };

// ---- R6: the last round
SH.r6={ map:'docks', slow:(t)=>t>.5&&t<1.25?.2:t>1.25?.75:1, init(){ clean(); const r=actor('reaper','o_reaper',['sniper','pistol','scythe','grenade'],{},'B'); put(r,-10.2,.05,17.4,Math.PI*.98); const h=actor('hero','o_street',['rifle','pistol','katana','grenade'],{katana:'ws_katana_crystal'},'A'); slot(h,2); put(h,-10.2,6.2,22.4,0); for(let i=0;i<4;i++){__tick(33)} h.pos.set(-10.2,5.4,21.6);h.vel.set(0,1,-7);h.onGround=false; this.k=0; },
 pre(t){ const h=A.hero,r=A.reaper; h.yaw=0; if(!this.k){ const u=Math.min(1,t/.56); h.pos.set(-10.2,.02+5.4*(1-u*u)+Math.sin(u*Math.PI)*.8,L(21.6,18.7,u)); h.vel.set(0,-6,-5); h.onGround=false; } h.brain.inp={firePressed:t>.36&&t<.4,fire:t>.36}; r.brain.inp={}; r.yaw=Math.PI; r.pitch=.4; if(t>.53&&!this.k){this.k=1;h.pos.y=.05;h.onGround=true;h.vel.set(0,0,0);h.landT=1.2;X.fx.dust(h.pos,0xd8dbe0,20,.8);const p=V(r.pos.x,1.4,r.pos.z+.3);X.fx.emit(p,70,{color:[0xffffff,0x9fe6ff,0x59d3ff],speed:8,up:3,life:.7,size:.08,grav:6});X.fx.flashLight(p,40,.12);r.health=1;h.finisher='none';X.kill(r,h,'katana',false,V(.25,.35,-1)); } },
 cam(t){ const k=EZ(t/.55),o=EZ((t-.5)/1.7); const s=t>.53?Math.exp(-(t-.53)*6)*.10:0; cam([-10.2+L(3.4,2.6,k)+o*.5+Math.sin(t*80)*s,L(.8,.72,k)+Math.sin(t*93)*s,L(14.6,15.0,k)-o*.25],[-10.2,L(3.1,1.25,k),18.3],vf(L(64,54,k),1.45)); } };
