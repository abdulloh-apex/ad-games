window.__cam1={e:[-20,2,0],t:[-28,1.5,-6],f:46};
window.__setup1=(L)=>{ const C=__C,x=C.x,G=C.G; for(const e of G.ents)e.drop(); G.ents=[]; const cv=__cam1; __look(cv.e,cv.t,cv.f); const cam=C.camera, out=[];
 for(const q of L){ const o=cam.position.clone(), d=C.V3((q.sx-.5)*2,-(q.sy-.5)*2,.5).unproject(cam).sub(o).normalize(); const r=C.world.raycast(o,d,40); if(!r){out.push('miss');continue}
  const px=o.x+d.x*r.t, pz=o.z+d.z*r.t, off=q.off??.29; const X=px+r.nx*off, Z=pz+r.nz*off, y=q.y??x.groundY(X,Z);
  const e=new x.Ent({name:'',role:'hider',x:X,y,z:Z,yaw:0}); e.setPose(q.pose); e.yaw=q.yaw!==undefined?q.yaw:Math.atan2(-r.nx,-r.nz); e.stuck=true; G.ents.push(e);
  e.fig.update(1,{frozen:true}); e.fig.root.position.copy(e.body.pos); e.fig.root.rotation.y=e.yaw+Math.PI; for(let i=0;i<3;i++)e.fig.update(1,{frozen:true}); out.push([X,y,Z,r.nx,r.nz,r.t].map(v=>+v.toFixed(2))); }
 C.renderer.render(C.scene,cam);
 for(const e of G.ents){ e.white=e.fig.snapshot(); e.paint=x.perfectPaint(e,C.V3(...cv.e),1); e.fig.applyColors(e.paint); e.fig.flush(); }
 return out; };
window.__V=innerHeight>innerWidth;
window.__s1init=()=>{ __cam1.f=44; __cam1.t=__V?[-28,1.2,-6.72]:[-28,1.5,-6.0]; const k=__V?1.8:1; __cam1.f=2*Math.atan(Math.tan(22*Math.PI/180)*k)*180/Math.PI;
 const o=__setup1(__V?[]:[]); __look(__cam1.e,[-28,1.5,-6],44); const a=innerWidth/innerHeight;
 // the three hiding places are fixed spots in the map, whatever the shape of the picture is
 const C=__C,G=C.G,x=C.x; for(const e of G.ents)e.drop(); G.ents=[];
 const S=[{p:[-27.70,0,-4.05],yaw:Math.atan2(-1,0),pose:'star'},{p:[-23.42,0,-3.33],yaw:Math.atan2(-.96,-.29),pose:'sit'},{p:[-24.62,0,-7.42],yaw:Math.atan2(-.24,-.97),pose:'sit'},{p:[-27.70,0,-7.95],yaw:Math.atan2(-1,0),pose:'stand'}];
 __look(__cam1.e,__cam1.t,__cam1.f);
 for(const q of S){ const e=new x.Ent({name:'',role:'hider',x:q.p[0],y:q.p[1],z:q.p[2],yaw:q.yaw}); e.setPose(q.pose); e.yaw=q.yaw; G.ents.push(e); for(let i=0;i<4;i++)e.fig.update(1,{frozen:true}); e.fig.root.position.copy(e.body.pos); e.fig.root.rotation.y=e.yaw+Math.PI; e.fig.update(1,{frozen:true}); }
 C.renderer.render(C.scene,C.camera);
 for(const e of G.ents){ e.white=e.fig.snapshot(); e.paint=x.perfectPaint(e,C.V3(...__cam1.e),1); e.fig.applyColors(e.paint); e.fig.flush(); e.home=e.body.pos.clone(); }
 __s1.last=0; };
const EZ=(x)=>x<0?0:x>1?1:x*x*(3-2*x);
window.__s1=(i,t)=>{ const C=__C,G=C.G,dt=1/30; const T=[7.5,7.8,8.1], P=['cheer','cheer','cheer'];
 G.ents.forEach((e,n)=>{ if(n>2)return; const u=t-T[n]; if(u>=0){ if(!e.out){ e.out=true; e.setPose(P[n]); const c=e.center(); C.FX.splash(c,60,null,2.1); C.FX.splash(c,30,0xffffff,1.6); }
   e.fig.revealColors(e.paint,e.white,Math.min(1.2,u/.13)); const out=C.camera.position.clone().sub(e.home).setY(0).normalize(), k=EZ(u/.45); const hop=u<.5?Math.sin(Math.min(1,u/.5)*Math.PI)*.62:u<.95?Math.sin((u-.5)/.45*Math.PI)*.25:0;
   e.fig.root.position.copy(e.home).addScaledVector(out,k*(n===1?.22:.5)); e.fig.root.position.y+=hop; const ty=Math.atan2(C.camera.position.x-e.home.x,C.camera.position.z-e.home.z); let a=ty-(e.yaw+Math.PI); a=Math.atan2(Math.sin(a),Math.cos(a)); e.fig.root.rotation.y=e.yaw+Math.PI+a*k+(u>.4?Math.sin((u-.4)*9)*.12:0); e.fig.update(dt*2.2,{moving:0,frozen:false}); e.fig.flush(); } });
 C.FX.tick(dt); const f0=__cam1.f; let f=f0-(f0*.085)*(t/7.5); if(t>7.5) f=f0*.915+Math.sin(Math.min(1,(t-7.5)/.25)*Math.PI*.5)*f0*.045-(t-7.5)*.5;
 const s=t>7.5?Math.exp(-(t-7.5)*5)*.02:0; const g=__cam1.t; const dn=EZ((t-7.5)/.5)*.42; __look(__cam1.e,[g[0],g[1]-dn+Math.sin(t*70)*s*6,g[2]+Math.cos(t*61)*s*6],f); return __draw(); };

// the last picture: the same place again, and the fourth one comes out
window.__s7=(i,t)=>{ const C=__C,G=C.G,dt=1/30,T=7.1; if(!i){ G.ents.slice(0,3).forEach(e=>{e.fig.root.visible=false}); const e=G.ents[3]; e.out=false; C.FX.drops.length=0; }
 const e=G.ents[3],u=t-T; if(u>=0){ if(!e.out){e.out=true;e.setPose('cheer');const c=e.center();C.FX.splash(c,40,null,1.9);C.FX.splash(c,20,0xffffff,1.4);} e.fig.revealColors(e.paint,e.white,Math.min(1.2,u/.13)); const k=EZ(u/.5),hop=u<.55?Math.sin(u/.55*Math.PI)*.75:u<1.0?Math.sin((u-.55)/.45*Math.PI)*.35:Math.abs(Math.sin((u-1)*7.5))*.12; const out=C.V3(.72,0,-.7).normalize(); e.fig.root.position.copy(e.home).addScaledVector(out,k*1.15); e.fig.root.position.y+=hop; const ty=Math.atan2(C.camera.position.x-e.home.x,C.camera.position.z-e.home.z);let a=ty-(e.yaw+Math.PI);a=Math.atan2(Math.sin(a),Math.cos(a));e.fig.root.rotation.y=e.yaw+Math.PI+a*k+(u>.4?Math.sin((u-.4)*8)*.16:0);e.fig.update(dt*2.2,{moving:0,frozen:false});e.fig.flush(); }
 C.FX.tick(dt); const f0=__cam1.f,z=EZ((t-T-.05)/.7),g=__cam1.t; __look(__cam1.e,[g[0],g[1]+(1-z)*(__V?1.5:.95)+z*.35,g[2]+(-1.95)*z],f0*(1-.012*t)-f0*.30*z); return __draw(); };
