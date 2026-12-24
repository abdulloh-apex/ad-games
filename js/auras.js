// Player auras: living effects around your whole character. Each one is built from its own parts (flames, storms, orbits, circles...), not just a colour.
// Everything moves on the graphics card, so one aura costs only 3-5 draw calls.
import * as THREE from 'three';

// safe versions: no undefined maths on any graphics card (one bad pixel would spread through the glow effect)
const SAFE = `float ss(float a,float b,float x){ float d=b-a; d=abs(d)<1e-4?(d<0.?-1e-4:1e-4):d; float q=clamp((x-a)/d,0.,1.); return q*q*(3.-2.*q); }
float pw(float x,float e){ return pow(max(x,1e-4),e); }
`;
export const NOISE = `
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return ns(p)*.6+ns(p*2.13+7.1)*.28+ns(p*4.4+3.7)*.12; }`;
// colours in, premultiplied out: solid 1 = paint, 0 = pure light
export const OUT = (solid) => `if(!(a>.004)) discard; a=min(a,1.); col=clamp(col,0.,3.); gl_FragColor=vec4(col,1.);\n#include <colorspace_fragment>\ngl_FragColor=vec4(gl_FragColor.rgb*a,a*${solid.toFixed(2)});`;
export const mat = (o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, ...o, vertexShader: SAFE + o.vertexShader, fragmentShader: SAFE + o.fragmentShader });
export const C = (h) => new THREE.Color(h);

// ---- 1. flames: one picture that always faces you and sits behind the body, so the outline burns
const quad = new THREE.PlaneGeometry(1, 1);
function flames(T, o) {
  const m = mat({
    uniforms: { t: T, c1: { value: C(o.c1) }, c2: { value: C(o.c2) }, c3: { value: C(o.c3) } },
    vertexShader: `varying vec2 p; varying float fd; void main(){ p=vec2(position.x*3.4,(position.y+.5)*${(o.h + 0.5).toFixed(2)}-.2); vec4 c=modelViewMatrix*vec4(0,0,0,1); float s=length(modelMatrix[1].xyz); fd=smoothstep(1.2*s,2.4*s,length(c.xyz));
      vec3 up=normalize((viewMatrix*vec4(0,1,0,0)).xyz), d=normalize(c.xyz), r=cross(d,up); r/=max(length(r),.05); gl_Position=projectionMatrix*vec4(c.xyz+(r*p.x+up*p.y+d*.3)*s,1.); }`,
    fragmentShader: `uniform float t; uniform vec3 c1,c2,c3; varying vec2 p; varying float fd; ${NOISE}
      void main(){ float y=clamp(p.y,.25,1.75); float d=length(vec2(p.x*(1.-(${(o.tp ?? 0.12).toFixed(2)})*p.y),p.y-y)); // how far from the body
        float up=max(p.y,0.); float n=fb(vec2(p.x*${o.f.toFixed(2)}+sin(p.y*2.+t)*.15,p.y*${(o.f * 0.62).toFixed(2)}-t*${o.sp.toFixed(2)}));
        float r=${o.r.toFixed(2)}+(n-.42)*(.5+up*${o.lick.toFixed(2)}); r=max(r,.06); float e=1.-ss(r*.45,r,d);
        float a=e*ss(-.18,.12,p.y)*(1.-ss(${(o.h - 0.75).toFixed(2)},${o.h.toFixed(2)},p.y)); ${o.ring ? 'a*=ss(.0,.4,1.-e)*1.8;' : ''}
        float k=ss(.15,.95,e); vec3 col=mix(c3,mix(c2,c1,ss(.45,1.,k)),ss(.0,.5,k)); ${o.rim ? 'col+=c3*pw(1.-abs(k-.28)*2.,6.)*step(abs(k-.28),.5)*1.5;' : ''} a=pw(a,${(o.pow || 0.8).toFixed(2)})*${o.a.toFixed(2)}*fd; ${OUT(o.solid)} }`,
  });
  const q = new THREE.Mesh(quad, m); q.renderOrder = 3; q.userData.flame = o; return q;
}
// ---- 2. particles
export const SPR = {
  dot: 'float d=length(q); a=ss(.5,.05,d);',
  star: 'float d=length(q); a=ss(.5,.0,d)*.5+max(0.,.06-abs(q.x*q.y)*9.)*14.*ss(.5,.2,d);',
  flake: 'float an=atan(q.y,q.x+1e-5), d=length(q); float s=abs(sin(an*3.)); a=step(d,.48)*ss(.16,.02,s*d*1.6)+ss(.13,.06,d); float b=abs(d-.3); a+=ss(.05,.01,b)*ss(.5,.2,s); a=min(a,1.);',
  petal: 'vec2 z=q*vec2(1.9,1.15); z.y+=.1; float d=length(z)+z.x*z.x*.9-max(0.,.14-abs(z.x)*1.6)*step(0.,z.y)*1.0; a=ss(.5,.42,d); col*=.82+.36*ss(-.4,.5,q.y);',
  bit: 'a=step(max(abs(q.x),abs(q.y)),.34);',
  flame: 'float d=length(q*vec2(1.6,1.)+vec2(0.,.12*q.y)); a=ss(.48,.0,d);',
  feather: 'vec2 z=q; z.x+=z.y*z.y*.5; float w=.15*(1.-ss(.1,.48,abs(z.y))); a=ss(w,w*.6,abs(z.x))*step(abs(z.y),.48); a*=.75+.25*step(.03,abs(z.x));',
};
const MOVE = { // seed s = four random numbers, gives the place p and size k
  rise: 'float y=fract(s.x+t*(.22+s.y*.3)); float g=s.z*6.283+t*.6+y*1.2; float r=.45+s.w*.5+sin(t*2.+s.x*20.)*.06; p=vec3(cos(g)*r,y*MAXY,sin(g)*r); k=sin(y*3.1416)*(.5+s.y*.8);',
  spiral: 'float y=fract(s.x+t*(.12+s.y*.1)); float g=y*9.+s.z*6.283+t*1.1; float r=.62+s.w*.4-y*.18; p=vec3(cos(g)*r,y*MAXY,sin(g)*r); k=ss(0.,.12,y)*ss(1.,.85,y)*(.6+s.y*.6);',
  fall: 'float y=1.-fract(s.x+t*(.1+s.y*.1)); float g=s.z*6.283+t*(.7+s.w*.5); float r=.55+s.w*.65+sin(t*1.7+s.x*30.)*.14; p=vec3(cos(g)*r,y*MAXY,sin(g)*r); k=ss(0.,.1,y)*ss(1.,.88,y)*(.65+s.y*.6);',
  orbit: 'float g=s.z*6.283+t*(.5+s.y*.7); float r=.75+s.w*.6; float q1=s.x*1.2-.6; p=vec3(cos(g)*r,1.05+sin(g+s.x*6.)*r*q1,sin(g)*r); k=.4+.6*abs(sin(t*2.+s.x*40.));',
  suck: 'float y=fract(s.x+t*(.25+s.y*.25)); float r=mix(1.75,.12,y*y); float g=s.z*6.283+t*1.3+y*y*7.; p=vec3(cos(g)*r,1.05+(s.w-.5)*1.5*(1.-y),sin(g)*r); k=ss(0.,.2,y)*ss(1.,.8,y)*(.6+s.y*.6);',
  burst: 'float y=fract(s.x+t*(.9+s.y*.9)); float g=s.z*6.283; float r=.35+s.w*.75; p=vec3(cos(g)*r,y*MAXY,sin(g)*r); k=(1.-y)*(.5+s.y*.7);',
  // comets: s.x = which one, s.y = how far back in its tail
  comet: 'float i=floor(s.x*WISPS); float u=t*(1.1+i*.13)-s.y*1.25; float g=u+i*6.283/WISPS; float r=.85+sin(u*.7+i)*.16; p=vec3(cos(g)*r,1.05+sin(u*.9+i*2.1)*.85,sin(g)*r)+(s.zxw-.5)*.1*s.y; k=pw(1.-s.y,1.25)*(1.-step(.02,s.y)*.25);',
};
const seeds = new Map();
function seedGeo(n) {
  if (seeds.has(n)) return seeds.get(n);
  const g = new THREE.BufferGeometry(), s = new Float32Array(n * 4); let x = 7; const r = () => ((x = (x * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n * 4; i++) s[i] = r();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 4)); seeds.set(n, g); return g;
}
function dust(T, H, o) {
  const m = mat({
    uniforms: { t: T, H, c1: { value: C(o.c1) }, c2: { value: C(o.c2) } },
    vertexShader: `attribute vec4 s; uniform float t,H; uniform vec3 c1,c2; varying vec3 vc; varying vec2 rt; varying float k2;
      void main(){ float k=1.; vec3 p=vec3(0.); float MAXY=${(o.y || 2.5).toFixed(2)}*H; float WISPS=${(o.n2 || 4).toFixed(1)}; ${MOVE[o.move]}
        vc=mix(c1,c2,fract(s.y*7.3+s.w*3.1)); float a=s.x*6.283+t*${(o.spin || 0).toFixed(2)}*(s.y>.5?1.:-1.); rt=vec2(cos(a),sin(a)); k2=clamp(k*1.6,0.,1.);
        vec4 v=modelViewMatrix*vec4(p,1.); float sc=length(modelMatrix[1].xyz); gl_Position=projectionMatrix*v; gl_PointSize=clamp(${o.size.toFixed(3)}*k*sc*projectionMatrix[1][1]*RES/max(.3,-v.z),0.,260.); }`.replace('uniform float t,H;', 'uniform float t,H; uniform float RES;'),
    fragmentShader: `varying vec3 vc; varying vec2 rt; varying float k2; void main(){ vec2 q=gl_PointCoord-.5; q.y=-q.y; q=mat2(rt.x,-rt.y,rt.y,rt.x)*q; vec3 col=vc; float a=0.; ${SPR[o.spr]} a=clamp(a,0.,1.)*${(o.a || 1).toFixed(2)}*k2; if(a<.01) discard; ${OUT(o.solid ?? 0.6)} }`,
  });
  m.uniforms.RES = RES;
  const pts = new THREE.Points(seedGeo(o.n), m); pts.frustumCulled = false; pts.renderOrder = 5; pts.userData.low = /rise|spiral|fall|burst/.test(o.move); pts.userData.dust = o; return pts;
}
export const RES = { value: 360 }; // half of the picture height in pixels
export const setAuraRes = (h) => { RES.value = h / 2; };
// ---- 3. the circle on the ground
const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const FLOOR = {
  swirl: 'float s=fb(vec2(an*1.6+sin(an)*.5+r*5.-t*.9,r*3.-t*.4)); a=ss(1.,.35,r+s*.35-.12)*.95; col=mix(c1,c2,ss(.45,.8,r+s*.25)); a*=1.-ss(.86,1.,r);',
  ripple: 'float w=sin(r*22.-t*5.+fb(p*3.)*4.); a=ss(.2,1.,w)*ss(1.,.5,r)*.9+ss(.9,.1,r)*.35; col=mix(c1,c2,w*.5+.5);',
  burn: 'float s=fb(p*5.+vec2(0.,t*.6)); float ring=ss(.22,.0,abs(r-.72-.1*s)); float cr=ss(.06,.0,abs(ns(p*6.+3.)-.5)*(.4+r)); a=max(ring*.9,cr*ss(1.,.5,r)*.8); col=mix(c1,c2,s+ring*.3);',
  frost: 'float s=abs(sin(an*6.)); float sp=ss(.12,.0,s*r*.8)*ss(1.,.75,r); float br=ss(.07,.0,abs(fract(r*4.-.1)-.5)*.5)*ss(.55,.1,s); a=max(sp,br*ss(1.,.6,r))+ss(1.,.2,r)*.3; col=mix(c1,c2,r);',
  runes: `float A=an+t*.5,B=an-t*.35; float l1=ss(.022,.006,abs(r-.94))+ss(.016,.004,abs(r-.72))+ss(.018,.004,abs(r-.4));
    float seg=fract(A*24./6.2832), id=floor(A*24./6.2832); vec2 g=vec2(seg-.5,(r-.83)*9.); float gl=step(abs(g.x),.3)*step(abs(g.y),.62)*step(.42,h1(floor(vec2((g.x+.3)*5.,(g.y+.62)*4.))+mod(id,24.)*3.7));
    float tri=0.; for(int i=0;i<2;i++){ float o=B+float(i)*1.0472; vec2 z=vec2(cos(o),sin(o))*r; float d=-1.; for(int j=0;j<3;j++){ float w=float(j)*2.0944; d=max(d,dot(z,vec2(cos(w),sin(w)))); } tri+=ss(.016,.004,abs(d-.36)); }
    float dots=ss(.05,.03,length(vec2(fract(B*6./6.2832)-.5,(r-.56)*3.4)*.6)); a=clamp(l1+gl*.95+tri+dots,0.,1.)*(.85+.15*sin(t*3.))+ss(1.,.0,r)*.16; col=mix(c1,c2,r);`,
  crack: 'float n=ns(p*5.+1.), n2=ns(p*9.+6.); float cr=ss(.05,.0,abs(n-.5))+ss(.04,.0,abs(n2-.5))*.6; a=cr*ss(1.,.35,r)*(.75+.25*sin(t*9.+r*9.))+ss(.12,.0,abs(r-fract(t*.9)))*.55*(1.-fract(t*.9)); col=mix(c1,c2,cr);',
  rays: 'float s=pw(abs(sin(an*8.+t*.4)),3.); a=ss(1.,.2,r)*(.35+.5*s)+ss(.03,.005,abs(r-.9)); col=mix(c1,c2,s);',
  petals: 'float s=.62+.3*abs(cos(an*2.5+t*.25)); a=ss(.04,.0,abs(r-s))+ss(s,s-.5,r)*.28+ss(.03,.0,abs(r-.97)); col=mix(c1,c2,r);',
  cloud: 'float s=fb(p*2.6+vec2(t*.5,-t*.3)); a=ss(1.,.45,r+s*.3-.1)*(.45+s*.7); col=mix(c1,c2,s); col+=step(.93,h1(vec2(floor(t*9.),2.)))*.5;',
};
function floor(T, o) {
  const m = mat({
    uniforms: { t: T, c1: { value: C(o.c1) }, c2: { value: C(o.c2) } }, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: 'varying vec2 p; void main(){ p=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float t; uniform vec3 c1,c2; varying vec2 p; ${NOISE} void main(){ float r=length(p), an=atan(p.y,p.x+1e-5); if(r>1.) discard; vec3 col=c1; float a=0.; ${FLOOR[o.type]} a=clamp(a,0.,1.); if(a<.01) discard; ${OUT(o.solid ?? 0.7)} }`,
  });
  const q = new THREE.Mesh(flat, m); q.scale.set(o.r * 2, 1, o.r * 2); q.position.y = 0.035; q.renderOrder = 2; return q;
}
// ---- 4. solid things that fly around you
const solid = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
function fleet(geo, material, n, fn, cols) {
  const im = new THREE.InstancedMesh(geo, material, n); im.frustumCulled = false;
  if (cols) for (let i = 0; i < n; i++) im.setColorAt(i, C(cols[i % cols.length]));
  return [im, (t) => { for (let i = 0; i < n; i++) { const s = fn(i, t); _e.set(s[4], s[5], s[6]); _m.compose(_v.set(s[0], s[1], s[2]), _q.setFromEuler(_e), _s.setScalar(s[3])); im.setMatrixAt(i, _m); } im.instanceMatrix.needsUpdate = true; }];
}
let rockGeo, shardGeo, ballGeo;
const rocks = (n, c, glow) => { rockGeo ||= new THREE.IcosahedronGeometry(0.1, 0).scale(1, 0.75, 0.85); return fleet(rockGeo, solid(c, { flatShading: true, roughness: 0.95, emissive: glow, emissiveIntensity: 0.5 }), n, (i, t) => { const a = i * 2.4 + t * 0.25, r = 0.85 + (i % 3) * 0.17; return [Math.cos(a) * r, 0.35 + ((i * 0.37) % 1) * 1.5 + Math.sin(t * 1.6 + i) * 0.14, Math.sin(a) * r, 0.6 + (i % 4) * 0.28, t * 0.7 + i, t * 0.5 + i * 2, i]; }); };
const shards = (n) => { shardGeo ||= new THREE.OctahedronGeometry(0.12, 0).scale(0.5, 1.7, 0.5); return fleet(shardGeo, new THREE.MeshPhysicalMaterial({ color: 0xa8e8ff, roughness: 0.05, transparent: true, opacity: 0.88, emissive: 0x3aa8ff, emissiveIntensity: 0.55, flatShading: true }), n, (i, t) => { const a = (i / n) * 6.283 + t * 0.9; return [Math.cos(a) * 0.98, 1.1 + Math.sin(t * 1.3 + i * 1.7) * 0.4, Math.sin(a) * 0.98, 0.8 + (i % 3) * 0.3, 0.35, -a, 0.25]; }); };
const planets = () => { ballGeo ||= new THREE.SphereGeometry(0.1, 16, 12); const S = [[0.78, 1.5, 1.4, 0.75], [1.0, 0.9, -0.9, 1.25], [1.2, 1.2, 0.65, 0.9], [0.9, 0.55, 1.1, 0.6], [1.08, 1.85, -0.7, 0.8]]; return fleet(ballGeo, solid(0xffffff, { roughness: 0.45, emissive: 0x222244 }), 5, (i, t) => { const [r, y, w, s] = S[i], a = t * w + i * 1.9; return [Math.cos(a) * r, y + Math.sin(a + i) * 0.22, Math.sin(a) * r, s, 0.4, t, 0]; }, [0xff8a4a, 0x4fc3ff, 0xd9a3ff, 0xffe08a, 0x7dffb0]); };
// the disc of the black hole: light falling in
function disc(T, c1, c2) {
  const g = new THREE.RingGeometry(0.62, 1.4, 64, 1).rotateX(-Math.PI / 2);
  const m = mat({ uniforms: { t: T, c1: { value: C(c1) }, c2: { value: C(c2) } }, vertexShader: 'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float t; uniform vec3 c1,c2; varying vec2 p; ${NOISE} void main(){ float r=(length(p)-.62)/.78, an=atan(p.y,p.x+1e-5); float w=an+t*(2.4-r*1.3)+r*5.; float s=fb(vec2(cos(w)*2.6+r*4.,sin(w)*2.6))*1.15; float a=ss(0.,.1,r)*ss(1.,.35,r)*(.25+s*1.15); vec3 col=mix(c2,c1,ss(.75,.05,r+s*.2-.1)); col+=ss(.09,.0,abs(r-.07))*.6; a=clamp(a,0.,1.); ${OUT(0.75)} }` });
  const q = new THREE.Mesh(g, m); q.position.y = 1.02; q.rotation.set(0.32, 0, 0.2); q.renderOrder = 6; return q;
}
// lightning that jumps around the body
export function lightning(n, color, core = 0xffffff, wide = 1) {
  const SEG = 9, pos = new Float32Array(n * SEG * 2 * 3 * 2), idx = []; let v = 0;
  for (let b = 0; b < n * 2; b++) { for (let i = 0; i < SEG - 1; i++) { const a = v + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } v += SEG * 2; }
  const g = new THREE.BufferGeometry(), at = new THREE.BufferAttribute(pos, 3), col = new Float32Array(pos.length), c = C(color), k = C(core);
  for (let i = 0; i < col.length / 3; i++) { const q = Math.floor(i / (SEG * 2)) % 2 ? k : c; col.set([q.r, q.g, q.b], i * 3); }
  g.setAttribute('position', at); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false, transparent: true, opacity: 0.95, depthWrite: false })); mesh.frustumCulled = false; mesh.renderOrder = 6;
  const R = Math.random, life = new Array(n).fill(0), P = new Float32Array(SEG * 3); let next = 0;
  const strike = (b) => {
    const a0 = R() * 6.283, a1 = a0 + (R() - 0.5) * 2.2, y0 = 0.1 + R() * 2.1, y1 = R() * 2.2, r = 0.62 + R() * 0.28;
    for (let i = 0; i < SEG; i++) { const u = i / (SEG - 1), j = Math.sin(u * 3.14) * 0.16, a = a0 + (a1 - a0) * u; P[i * 3] = Math.cos(a) * r + (R() - 0.5) * j * 2; P[i * 3 + 1] = y0 + (y1 - y0) * u + (R() - 0.5) * j * 2; P[i * 3 + 2] = Math.sin(a) * r + (R() - 0.5) * j * 2; }
    for (let w = 0; w < 2; w++) { const wd = (w ? 0.014 : 0.04) * wide; let o = (b * 2 + w) * SEG * 6; for (let i = 0; i < SEG; i++) { const q = wd * (1 - Math.abs(i / (SEG - 1) - 0.5) * 1.4), out = 1 + w * 0.012; for (const s of [-1, 1]) { pos[o++] = P[i * 3] * out; pos[o++] = P[i * 3 + 1] + s * q; pos[o++] = P[i * 3 + 2] * out + s * q * 0.6; } } }
  };
  const gone = (b) => pos.fill(0, b * SEG * 12, (b + 1) * SEG * 12);
  return [mesh, (t, dt) => { next -= dt; for (let b = 0; b < n; b++) { if (life[b] > 0 && (life[b] -= dt) <= 0) gone(b); else if (life[b] > 0 && R() < dt * 22) strike(b); } if (next <= 0) { next = 0.02 + R() * 0.09; const b = (R() * n) | 0; strike(b); life[b] = 0.14 + R() * 0.26; } at.needsUpdate = true; }];
}
const ringGeo = new THREE.TorusGeometry(0.3, 0.028, 10, 40).rotateX(Math.PI / 2);
const halo = () => { const m = new THREE.Mesh(ringGeo, new THREE.MeshStandardMaterial({ color: 0xffd65a, metalness: 0.6, roughness: 0.25, emissive: 0xffb020, emissiveIntensity: 0.9 })); m.position.y = 2.46; return [m, (t) => { m.position.y = 2.46 + Math.sin(t * 2) * 0.03; m.rotation.x = Math.sin(t * 1.3) * 0.08; }]; };
function pillar(T, c1, c2) {
  const g = new THREE.CylinderGeometry(1.0, 1.1, 4.2, 40, 1, true).translate(0, 2.1, 0);
  const m = mat({ uniforms: { t: T, c1: { value: C(c1) }, c2: { value: C(c2) } }, vertexShader: 'varying vec2 u; varying float f; void main(){ u=uv; vec3 n=normalize(normalMatrix*normal); vec4 v=modelViewMatrix*vec4(position,1.); f=abs(dot(n,normalize(v.xyz))); gl_Position=projectionMatrix*v; }',
    fragmentShader: `uniform float t; uniform vec3 c1,c2; varying vec2 u; varying float f; ${NOISE} void main(){ float s=ns(vec2(u.x*26.,t*.25))*.6+ns(vec2(u.x*60.,-t*.4))*.4; float a=(1.-u.y)*(1.-u.y)*(.06+.36*s*s)*ss(.0,.45,f); vec3 col=mix(c1,c2,u.y); ${OUT(0.35)} }` });
  const q = new THREE.Mesh(g, m); q.renderOrder = 4; return q;
}

// ---- the auras
export const PLAYER_AURAS = [
  ['pa_void', 'Black Void', 'Black flames that eat the light', 0x8a3bff], ['pa_abyss', 'Dark Blue Abyss', 'Deep sea fire with water spirits', 0x1f5bff], ['pa_storm', 'Thunder Storm', 'Lightning jumps around you', 0x9ad8ff], ['pa_inferno', 'Inferno', 'You are on fire', 0xff6a1a],
  ['pa_blackhole', 'Black Hole', 'Pulls light and dust into you', 0xffa040], ['pa_galaxy', 'Galaxy', 'Planets and stars orbit you', 0xb06bff], ['pa_blizzard', 'Blizzard', 'Snow and flying ice', 0x9be8ff], ['pa_sakura', 'Cherry Blossom', 'Falling flower petals', 0xff8fc4],
  ['pa_runes', 'Magic Runes', 'A spinning magic circle', 0x35f0c0], ['pa_souls', 'Lost Souls', 'Ghosts fly around you', 0x5dff9a], ['pa_holy', 'Holy Light', 'A halo, light and feathers', 0xffe28a], ['pa_rage', 'Rage', 'The ground breaks and rocks float', 0xff2a3c],
].map(([id, name, desc, color]) => ({ id, name, desc, color, price: 4500, keys: true, fix: true, cat: 'paura' }));
export const playerAura = (id) => PLAYER_AURAS.find((a) => a.id === id) || null;

const F = (o) => ({ h: 3.0, r: 0.82, f: 2.4, sp: 2.0, lick: 0.42, a: 0.9, solid: 0.6, ...o });
const BUILD = {
  pa_void: (T, H) => [flames(T, F({ c1: 0x020104, c2: 0x05020a, c3: 0x6a1ee0, h: 3.2, r: 0.95, lick: 0.55, sp: 1.5, a: 0.97, solid: 1, rim: 1, pow: 0.6 })), dust(T, H, { move: 'comet', n2: 3, n: 84, spr: 'dot', c1: 0x05030a, c2: 0x2a0d55, size: 0.3, solid: 1 }), dust(T, H, { move: 'rise', n: 34, spr: 'flame', c1: 0x08040f, c2: 0x7a2cff, size: 0.2, solid: 0.9, y: 2.9 }), floor(T, { type: 'swirl', c1: 0x020104, c2: 0x5a1cc8, r: 1.45, solid: 1 })],
  // Hell Nemesis: thick black and violet fire all around the body, a bright violet edge, and white sparkles
  pa_nemesis: (T, H) => [flames(T, F({ c1: 0x060209, c2: 0x1e0b3c, c3: 0xa45cff, h: 2.7, r: 0.62, f: 3.4, lick: 0.4, sp: 2.3, tp: -0.1, a: 0.96, solid: 0.92, rim: 1, pow: 0.66 })), flames(T, F({ c1: 0x4a1a8c, c2: 0x8a3cf0, c3: 0xc58aff, h: 2.9, r: 0.8, f: 4.0, lick: 0.5, sp: 3.0, tp: -0.1, a: 0.5, solid: 0.12, ring: 1, pow: 0.9 })), dust(T, H, { move: 'orbit', n: 60, spr: 'star', c1: 0xffffff, c2: 0xf0e2ff, size: 0.06, solid: 0.4 }), dust(T, H, { move: 'rise', n: 44, spr: 'dot', c1: 0xffffff, c2: 0xe2c8ff, size: 0.045, solid: 0.5, y: 2.5 }), dust(T, H, { move: 'rise', n: 18, spr: 'flame', c1: 0xff5af0, c2: 0x9b3cff, size: 0.11, solid: 0.6, y: 2.0 }), floor(T, { type: 'swirl', c1: 0x05020a, c2: 0x8a3bff, r: 1.2, solid: 0.95 })],
  pa_abyss: (T, H) => [flames(T, F({ c1: 0x0a1f9c, c2: 0x030c5c, c3: 0x1a5cff, h: 3.1, r: 0.92, f: 2.0, sp: 1.7, a: 0.96, solid: 0.98, rim: 1, pow: 0.62 })), dust(T, H, { move: 'comet', n2: 2, n: 96, spr: 'dot', c1: 0x39b8ff, c2: 0x1440ff, size: 0.26, solid: 0.75 }), dust(T, H, { move: 'rise', n: 30, spr: 'dot', c1: 0x9fe2ff, c2: 0x2f6bff, size: 0.09, solid: 0.6, y: 2.7 }), floor(T, { type: 'ripple', c1: 0x02106b, c2: 0x2f8bff, r: 1.5, solid: 0.85 })],
  pa_storm: (T, H) => [flames(T, F({ c1: 0x2c3858, c2: 0x161d36, c3: 0x3f6db0, h: 2.9, r: 1.0, f: 1.9, sp: 0.9, a: 0.92, solid: 1, rim: 1, pow: 0.7 })), lightning(8, 0x3fa8ff), dust(T, H, { move: 'orbit', n: 34, spr: 'star', c1: 0xd8f1ff, c2: 0x5fb6ff, size: 0.15, solid: 0.5 }), floor(T, { type: 'cloud', c1: 0x1a2236, c2: 0x7f95c0, r: 1.5, solid: 1 })],
  pa_inferno: (T, H) => [flames(T, F({ c1: 0xff9a14, c2: 0xff4a00, c3: 0xb01200, h: 3.3, r: 0.92, lick: 0.6, f: 2.8, sp: 2.9, a: 0.95, solid: 0.92, pow: 0.75 })), dust(T, H, { move: 'rise', n: 60, spr: 'flame', c1: 0xffd34a, c2: 0xff4a08, size: 0.16, solid: 0.5, y: 3.1 }), dust(T, H, { move: 'burst', n: 26, spr: 'bit', c1: 0xffc23a, c2: 0xff5a10, size: 0.05, solid: 0.7, y: 3.2 }), floor(T, { type: 'burn', c1: 0xff3a00, c2: 0xffc840, r: 1.45, solid: 0.7 })],
  pa_blackhole: (T, H) => [flames(T, F({ c1: 0x000000, c2: 0x000000, c3: 0x2a1030, h: 2.6, r: 0.72, f: 1.4, sp: 0.5, lick: 0.1, a: 0.92, solid: 1, pow: 0.6 })), disc(T, 0xffe2a8, 0xff6a10), dust(T, H, { move: 'suck', n: 90, spr: 'dot', c1: 0xffd9a0, c2: 0xb46bff, size: 0.075, solid: 0.6 }), floor(T, { type: 'swirl', c1: 0x000000, c2: 0xd86a1a, r: 1.5, solid: 1 })],
  pa_galaxy: (T, H) => [flames(T, F({ c1: 0x7a2cff, c2: 0x3a18c8, c3: 0x120a4a, h: 2.8, r: 0.82, f: 1.5, sp: 0.6, lick: 0.22, a: 0.8, solid: 0.85, pow: 0.8 })), planets(), dust(T, H, { move: 'orbit', n: 80, spr: 'star', c1: 0xffffff, c2: 0xff9df0, size: 0.13, solid: 0.45 }), floor(T, { type: 'swirl', c1: 0x1a0a5a, c2: 0xd45cff, r: 1.45, solid: 0.85 })],
  pa_blizzard: (T, H) => [flames(T, F({ c1: 0xbdefff, c2: 0x5cc0f5, c3: 0x1a6fc0, h: 2.8, r: 0.82, f: 1.9, sp: 1.0, lick: 0.28, a: 0.75, solid: 0.9 })), shards(7), dust(T, H, { move: 'fall', n: 60, spr: 'flake', c1: 0xffffff, c2: 0x9fe4ff, size: 0.2, spin: 1.2, solid: 0.95, y: 2.7 }), floor(T, { type: 'frost', c1: 0xeafcff, c2: 0x5fc0f5, r: 1.45, solid: 0.85 })],
  pa_sakura: (T, H) => [flames(T, F({ c1: 0xffb0d6, c2: 0xff78b8, c3: 0xe03c8c, h: 2.7, r: 0.78, f: 1.6, sp: 0.7, lick: 0.18, a: 0.7, solid: 0.85 })), dust(T, H, { move: 'spiral', n: 44, spr: 'petal', c1: 0xffb7d8, c2: 0xff6fae, size: 0.25, spin: 1.7, solid: 1, y: 2.6 }), dust(T, H, { move: 'fall', n: 40, spr: 'petal', c1: 0xffd9ea, c2: 0xff8fc0, size: 0.21, spin: 2.2, solid: 1, y: 2.7 }), floor(T, { type: 'petals', c1: 0xff9ccb, c2: 0xff4f9a, r: 1.4, solid: 0.8 })],
  pa_runes: (T, H) => { const up = floor(T, { type: 'runes', c1: 0xd8fff2, c2: 0x10d8a0, r: 0.78, solid: 0.6 }); up.position.y = 1.0; up.renderOrder = 6; return [flames(T, F({ c1: 0x2fe8b8, c2: 0x0aa87e, c3: 0x034a40, h: 2.7, r: 0.78, f: 2.2, sp: 1.2, lick: 0.22, a: 0.7, solid: 0.85 })), floor(T, { type: 'runes', c1: 0x7dffd8, c2: 0x00b880, r: 1.55, solid: 0.95 }), [up, (t) => { up.position.y = 1.15 + Math.sin(t * 1.1) * 0.85; up.rotation.y = t * 0.6; }], dust(T, H, { move: 'rise', n: 36, spr: 'bit', c1: 0xb8ffe8, c2: 0x18e0a8, size: 0.06, spin: 0.8, solid: 0.7, y: 2.6 })]; },
  pa_souls: (T, H) => [flames(T, F({ c1: 0x0d3a26, c2: 0x0a5a38, c3: 0x1fe07a, h: 2.8, r: 0.78, f: 1.8, sp: 1.1, lick: 0.3, a: 0.75, solid: 0.85, rim: 1 })), dust(T, H, { move: 'comet', n2: 5, n: 170, spr: 'dot', c1: 0xd6ffe6, c2: 0x3dff8e, size: 0.25, solid: 0.5 }), dust(T, H, { move: 'rise', n: 24, spr: 'flame', c1: 0x9affc4, c2: 0x22d070, size: 0.14, solid: 0.5, y: 2.8 }), floor(T, { type: 'cloud', c1: 0x06301e, c2: 0x3df08c, r: 1.45, solid: 0.85 })],
  pa_holy: (T, H) => [flames(T, F({ c1: 0xfff3c4, c2: 0xffd65a, c3: 0xff9f10, h: 2.9, r: 0.84, f: 1.3, sp: 0.5, lick: 0.16, a: 0.8, solid: 0.75 })), pillar(T, 0xfff3c0, 0xffd870), halo(), dust(T, H, { move: 'fall', n: 26, spr: 'feather', c1: 0xffffff, c2: 0xfff0c8, size: 0.24, spin: 0.9, solid: 1, y: 2.9 }), dust(T, H, { move: 'rise', n: 30, spr: 'star', c1: 0xfff8d8, c2: 0xffc840, size: 0.14, solid: 0.5, y: 2.9 }), floor(T, { type: 'rays', c1: 0xffd65a, c2: 0xfffbe0, r: 1.5, solid: 0.65 })],
  pa_rage: (T, H) => [flames(T, F({ c1: 0xff2a1c, c2: 0xc00010, c3: 0x400006, h: 3.4, r: 0.9, f: 3.6, sp: 4.4, lick: 0.6, a: 0.95, solid: 0.95, rim: 1, pow: 0.7 })), rocks(9, 0x4a4040, 0x8a0a10), lightning(3, 0xff2030, 0xffd0c8), dust(T, H, { move: 'burst', n: 44, spr: 'flame', c1: 0xff9a80, c2: 0xff1a2a, size: 0.13, solid: 0.5, y: 3.0 }), floor(T, { type: 'crack', c1: 0xc00812, c2: 0xff7a50, r: 1.6, solid: 0.8 })],
};
// me = true: the small version you see around your own feet in first person
export class PlayerAura {
  constructor(id, me = false) {
    this.id = id; this.root = new THREE.Group(); this.T = { value: Math.random() * 20 }; this.H = { value: me ? 0.45 : 1 }; this.ticks = [];
    for (const x of BUILD[id](this.T, this.H)) {
      const [o, tick] = Array.isArray(x) ? x : [x];
      if (me && (Array.isArray(x) || !(o.geometry === flat || o.userData.low))) continue; // nothing may fly past your eyes
      o.userData.fx = true; o.castShadow = o.receiveShadow = false; o.raycast = () => {};
      this.root.add(o); if (tick) this.ticks.push(tick);
    }
    this.update(0);
  }
  update(dt) { this.T.value += dt; for (const f of this.ticks) f(this.T.value, dt); }
}
