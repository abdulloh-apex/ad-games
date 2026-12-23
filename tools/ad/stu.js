// the studio: a bright gallery with keys, weapons and characters, then a dark room with one light
const X=__X,T3=X.THREE,R=X.renderer,V=(x,y,z)=>new T3.Vector3(x,y,z),PO=innerHeight>innerWidth;
const EZ=(x)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},EO=(x)=>{x=Math.max(0,Math.min(1,x));return 1-Math.pow(1-x,3)},L=(a,b,k)=>a+(b-a)*k,LV=(a,b,k)=>a.map((v,i)=>L(v,b[i],k));
const vf=(f,k=1.5)=>PO?2*Math.atan(Math.tan(f*Math.PI/360)*k)*180/Math.PI:f;
let seed=5; const rnd=(a=0,b=1)=>{seed=(seed*16807)%2147483647;return a+(b-a)*(seed-1)/2147483646};
const cam=new T3.PerspectiveCamera(40,innerWidth/innerHeight,.05,200);
const shot=(e,t,f,roll=0)=>{cam.position.set(...e);cam.up.set(0,1,0);cam.lookAt(...t);if(roll)cam.rotateZ(roll);cam.fov=f;cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};
const draw=(sc)=>{R.setPixelRatio(1);if(R.domElement.width!==innerWidth)R.setSize(innerWidth,innerHeight,false);R.setClearColor(0x000000,1);R.autoClear=true;const s0=R.shadowMap.enabled;R.shadowMap.enabled=true;R.shadowMap.autoUpdate=true;R.shadowMap.needsUpdate=true;R.setRenderTarget(null);R.clear();R.render(sc,cam);R.shadowMap.enabled=s0;return R.domElement.toDataURL('image/jpeg',.93)};
const std=(c,r=.6,m=0)=>new T3.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const mesh=(g,m,x=0,y=0,z=0,p=null)=>{const o=new T3.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p&&p.add(o);return o};
const who=(outfit,lo=['fists','fists','fists','fists'],skins={})=>{const o=X.outfitById(outfit),c=new X.Character({name:'',team:'A',outfit:o,avatar:X.resolveAvatar(null,o),loadout:lo,skins});c.relaxed=true;c.onGround=true;for(const g of [c.guns,c.guns2])for(const k in g||{})if(k==='fists')g[k].visible=false;c.root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}});for(let i=0;i<40;i++)c.animate(.033);return c};
const adv=(c,dt)=>{c.animate(dt);if(c.fxAura)c.fxAura.update(dt);for(const g of [c.guns,c.guns2])for(const k in g||{})if(k==='fists')g[k].visible=false;};
// ---------------- the gallery
const A={}; 
window.__gal=()=>{ const mk=(k,t)=>{const c=who('o_default',[k,'fists','fists','fists'],{[k]:'ws_'+k+'_'+t}),g=c.guns[k];g.parent.remove(g);g.visible=true;g.rotation.set(0,Math.PI/2,0);g.position.set(0,0,0);g.scale.setScalar(1);const h=new T3.Group();h.add(g);return h}; const sc=A.sc=new T3.Scene(); sc.background=new T3.Color(0xe7e3da); sc.fog=new T3.Fog(0xe7e3da,18,46); sc.environment=X.world.roomEnv; sc.environmentIntensity=.5;
 sc.add(new T3.HemisphereLight(0xffffff,0xcfc8bb,.62)); const sun=A.sun=new T3.DirectionalLight(0xfff3df,1.75); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); const q=sun.shadow.camera; q.left=-9;q.right=9;q.top=9;q.bottom=-6;q.near=.5;q.far=40;sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;sun.shadow.radius=5; sc.add(sun,sun.target);
 const seg=(x0,x1,c)=>{const m=std(c,.72),w=x1-x0,f=mesh(new T3.BoxGeometry(w,.2,30),m,(x0+x1)/2,-.1,9.8,sc),b=mesh(new T3.BoxGeometry(w,16,.4),m,(x0+x1)/2,7.8,-3.6,sc);f.castShadow=b.castShadow=false;};
 seg(-30,3.7,0x1f55b5);seg(3.7,16.4,0xf0b426);seg(16.4,24.55,0xd4472e);seg(24.55,60,0x169487); sc.background=new T3.Color(0x169487); sc.fog=null;
 // keys
 const gold=std(0xf0b323,.24,1),key=new T3.Group(); const parts=[[new T3.TorusGeometry(.17,.036,10,24),0,.34,0],[new T3.CylinderGeometry(.034,.034,.62,10),0,-.08,0],[new T3.BoxGeometry(.17,.07,.05),.1,-.32,0],[new T3.BoxGeometry(.12,.07,.05),.08,-.19,0]]; 
 A.kn=PO?300:300; A.K=parts.map(([g,x,y,z])=>{g.translate(x,y,z);const m=new T3.InstancedMesh(g,gold,A.kn);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;sc.add(m);return m});
 A.kd=[];for(let i=0;i<A.kn;i++){const lay=Math.pow(i/A.kn,1),r=Math.sqrt(rnd())*L(2.1,.35,lay),a=rnd(0,6.28);A.kd.push({t:-.9+i/A.kn*2.6+rnd(-.05,.05),x:Math.cos(a)*r,z:Math.sin(a)*r*.8,y:.06+lay*1.05*(1-r/2.6),rx:rnd(1.2,1.9),ry:rnd(0,6.28),rz:rnd(0,6.28),sx:rnd(-9,9),sz:rnd(-9,9)})}
 // weapons on stands
 const G=[['rpg','shark'],['exogun','gourd'],['katana','crystal'],['minigun','grinder']]; A.g=[]; const ped=std(0xf7f5f0,.6);
 G.forEach(([k,s],i)=>{const x=6.2+i*2.7,h=.9; mesh(new T3.CylinderGeometry(.62,.66,h,40),ped,x,h/2,-.4,sc); const w=mk(k,s); const hold=new T3.Group(),bx=new T3.Box3().setFromObject(w),c=bx.getCenter(V()),z=bx.getSize(V()); w.position.sub(c); hold.add(w); hold.scale.setScalar((k==='exogun'?1.75:2.35)/Math.max(z.x,z.y,z.z)); hold.position.set(x,2.0,-.2); w.traverse(o=>{if(o.isMesh)o.castShadow=true}); sc.add(hold); A.g.push(hold); });
 // characters
 const base=(x)=>mesh(new T3.CylinderGeometry(1.15,1.2,.3,48),ped,x,.15,-.4,sc);
 base(19.4);base(22.6);base(26.7); A.reap=who('o_reaper',['scythe','fists','fists','fists'],{});A.nem=who('o_nemesis'); A.reap.pos.set(19.4,.3,-.4);A.nem.pos.set(22.6,.3,-.4);sc.add(A.reap.root,A.nem.root);
 A.body=['o_street','o_cozy','o_galaxy','o_rocker','o_stargirl','o_gold','o_frostwolf','o_strawberry','o_silver','o_horns','o_street'].map(o=>{const c=who(o);c.pos.set(26.7,.3,-.4);c.root.visible=false;sc.add(c.root);return c});
};
const m4=new T3.Matrix4(),qn=new T3.Quaternion(),eu=new T3.Euler(),one=V(1,1,1),sm=V(1.25,1.25,1.25);
window.__s5=(i,t)=>{ // 0..5 s
 A.kd.forEach((k,n)=>{const u=t-k.t;let y,rx=k.rx,rz=k.rz;if(u<0)y=-9;else{const f=.55,y0=7.5;if(u<f){const q=u/f;y=L(y0,k.y,q*q);rx+=k.sx*(1-q);rz+=k.sz*(1-q)}else{const q=(u-f)/.22;y=k.y+(q<1?Math.sin(q*Math.PI)*.16:0)}} eu.set(rx,k.ry,rz);qn.setFromEuler(eu);m4.compose(V(k.x,y,k.z-.3),qn,sm);for(const m of A.K)m.setMatrixAt(n,m4)});for(const m of A.K)m.instanceMatrix.needsUpdate=true;
 A.g.forEach((g,n)=>{g.rotation.y=-.55+Math.sin(t*1.3+n)*.12+t*.55;g.rotation.z=.12;g.position.y=2.0+Math.sin(t*2.2+n*1.3)*.05});
 // the camera walks along the row, a little faster between the stops
 const P=[[0,-.2],[1.35,.45],[1.72,5.6],[2.85,14.0],[3.1,19.3],[3.7,22.5],[4.0,26.7],[5.1,26.7]]; let x=P[P.length-1][1];for(let j=0;j<P.length-1;j++)if(t<P[j+1][0]){const k=(t-P[j][0])/(P[j+1][0]-P[j][0]);x=L(P[j][1],P[j+1][1],j%2?EZ(k):k);break}
 const near=EZ((t-3.7)/.5),st=EZ(t/1.2); A.sun.position.set(x+5,11,8);A.sun.target.position.set(x,0,-.5);
 const tm=PO?1:0; shot([x+L(-1.1,-.5,st)+near*.5,L(1.0,1.75,EZ((t-1.5)/.6)),L(L(3.6,4.4,EZ((t-1.4)/.6)),4.5,near)+tm*.6],[x+.25*(1-near),L(L(.8,1.55,EZ((t-1.5)/.6)),1.45,near),-.4],vf(L(48,42,near),L(1.35,1.12,EZ((t-1.3)/.5))));
 const y=Math.PI+.25; A.reap.yaw=y-.3;A.nem.yaw=y-.2; adv(A.reap,1/30);adv(A.nem,1/30);
 const n=t<3.95?0:Math.min(A.body.length-1,Math.floor((t-3.95)/.13)); A.body.forEach((c,j)=>{c.root.visible=j===n;c.yaw=y+.05+(t>3.9?Math.sin((t-3.9)*4.6)*.55:0);if(j===n){c.sway&&(c.sway.yaw=c.yaw);adv(c,1/30);c.root.rotation.y=c.yaw}});
 return draw(A.sc); };

// ---------------- the dark room
const B={};
window.__dark=()=>{ const sc=B.sc=new T3.Scene(); sc.background=new T3.Color(0x050608); sc.fog=new T3.Fog(0x050608,6,17); sc.environment=X.world.roomEnv; B.sp=new T3.SpotLight(0xf4f6ff,0,14,.36,.55,1.4); B.sp.position.set(0,7.2,.5); B.sp.castShadow=true; B.sp.shadow.mapSize.set(2048,2048); B.sp.shadow.bias=-.0005; B.sp.shadow.normalBias=.02; B.sp.target.position.set(0,0,0); sc.add(B.sp,B.sp.target);
 B.rim=new T3.SpotLight(0x5c86ff,0,16,.6,.8,1.2);B.rim.position.set(-3.6,3.6,-4.2);B.rim.target.position.set(0,1.4,0);sc.add(B.rim,B.rim.target); B.rim2=new T3.SpotLight(0xdfe7ff,0,16,.6,.8,1.2);B.rim2.position.set(4.2,2.8,-3.2);B.rim2.target.position.set(0,1.4,0);sc.add(B.rim2,B.rim2.target); B.key=new T3.SpotLight(0xfff1e0,0,16,.5,.9,1.2);B.key.position.set(2.6,2.6,5.4);B.key.target.position.set(0,1.5,0);sc.add(B.key,B.key.target);
 const fl=mesh(new T3.CircleGeometry(30,64),std(0x2a2c31,.42,.1),0,0,0,sc);fl.rotation.x=-Math.PI/2;fl.castShadow=false; const p=mesh(new T3.CylinderGeometry(1.35,1.42,.34,64),std(0x1d1f24,.5,.2),0,.17,0,sc);
 // the light beam in the dust
 const cone=new T3.Mesh(new T3.CylinderGeometry(.12,2.45,7.0,48,1,true),new T3.ShaderMaterial({transparent:true,depthWrite:false,side:T3.DoubleSide,blending:T3.AdditiveBlending,uniforms:{a:{value:0}},vertexShader:'varying vec3 n,v;varying float h;void main(){vec4 q=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-q.xyz);h=uv.y;gl_Position=projectionMatrix*q;}',fragmentShader:'uniform float a;varying vec3 n,v;varying float h;void main(){float f=pow(abs(dot(n,v)),2.2);gl_FragColor=vec4(vec3(.72,.78,.95)*f*a*(.10+.32*h*h),1.);}'}));cone.position.set(0,3.6,.25);sc.add(cone);B.cone=cone;
 const dn=140,dg=new T3.BufferGeometry(),dp=new Float32Array(dn*3);for(let i=0;i<dn;i++){const y=rnd(.3,6),r=(2.3*(1-y/7.2)+.1)*Math.sqrt(rnd()),a=rnd(0,6.28);dp[i*3]=Math.cos(a)*r;dp[i*3+1]=y;dp[i*3+2]=Math.sin(a)*r}dg.setAttribute('position',new T3.BufferAttribute(dp,3));B.dust=new T3.Points(dg,new T3.PointsMaterial({color:0xcfd8ee,size:.018,transparent:true,opacity:0,depthWrite:false}));sc.add(B.dust);
 const c=B.c=who('o_ad');c.pos.set(0,.34,0);sc.add(c.root); };
window.__s6=(i,t)=>{ const c=B.c,on=t<.5?0:t<.56?.75:t<.62?.25:1,off=t>11.35?(t<11.41?.5:0):1,k=on*off; B.sp.intensity=(t>5.35&&t<9.85?95:135)*k;B.rim.intensity=95*k;B.rim2.intensity=60*k;B.key.intensity=(t>7.25&&t<9.85?44:t>3.1?28:10)*k;B.sc.environmentIntensity=.05*k;B.cone.material.uniforms.a.value=k*.9;B.dust.material.opacity=.55*k;B.dust.rotation.y=t*.05;B.dust.position.y=-t*.02;
 const u=(a,b)=>(t-a)/(b-a); let yaw=Math.PI;
 if(t<3.1){const q=EZ(u(.3,3.1));yaw=Math.PI+.0;shot([L(-.5,-.25,q),L(.75,.95,q),L(8.2,5.6,q)],[0,L(1.75,1.7,q),0],vf(L(40,36,q),1.3));}
 else if(t<5.35){const q=u(3.1,5.35);yaw=Math.PI+L(.95,.45,q);shot([L(1.1,.55,q),L(.9,1.25,q),3.7],[0,L(1.35,1.6,q),0],vf(42,1.45),L(.05,0,q));}
 else if(t<7.25){const q=u(5.35,7.25);yaw=Math.PI-.35+q*.35;shot([L(-1.5,-1.1,q),L(3.15,2.95,q),L(1.75,1.95,q)],[0,2.72,0],vf(L(37,33,q),1.45),-.04);}
 else if(t<9.85){const q=EZ(u(7.25,9.85));yaw=Math.PI+.12*(1-q);shot([L(.25,.0,q),L(2.02,2.1,q),L(2.0,2.75,q)],[0,L(2.18,2.12,q),0],vf(L(36,37,q),1.4));}
 else{const q=u(9.85,12);yaw=Math.PI;shot([0,L(1.0,1.15,q),L(4.6,5.4,q)],[0,1.62,0],vf(38,1.35));}
 c.yaw=yaw;if(c.sway)c.sway.yaw=yaw;adv(c,1/30); return draw(B.sc); };
