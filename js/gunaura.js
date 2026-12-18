// Weapon auras: a living skin of energy around the weapon (and its moving parts), plus particles and lightning.
import * as THREE from 'three';
import { NOISE, OUT, mat, RES, SPR, C, lightning } from './auras.js';

const T = { value: 0 };
// what each aura looks like. back = the burning outline, face = energy that runs over the metal, up = how far flames reach
// p = place on the weapon, q = the same place seen from the side, fr = 0 in the middle, 1 at the edge
const HUE = 'vec3 hue(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }';
const LOOK = {
  fire: { up: 0.06, w: 0.016, solid: 0.55, back: 'float n=fb(q*vec2(13.,10.)-vec2(0.,t*2.8)); a=ss(.2,.55,n)*.95; col=mix(vec3(.85,.08,0.),mix(vec3(1.,.36,.02),vec3(1.,.78,.25),ss(.55,.8,n)),ss(.3,.6,n));', face: 'float n=fb(q*vec2(16.,12.)-vec2(0.,t*2.)); a=ss(.52,.8,n)*.6+fr*.25; col=mix(vec3(1.,.25,0.),vec3(1.,.75,.2),n);' },
  ice: { up: 0.012, w: 0.015, solid: 0.6, back: 'float n=ns(floor(q*55.)); a=.45+.45*n; col=mix(vec3(.2,.62,1.),vec3(.9,.98,1.),n);', face: 'float s=step(.965,h1(floor(q*95.)+floor(t*2.5))); float n=ss(.45,.75,fb(q*14.+3.)); a=n*.4+fr*.5+s; col=mix(vec3(.45,.82,1.),vec3(1.),s+n*.5);' },
  electric: { up: 0.01, w: 0.014, solid: 0.6, back: 'float f=step(.35,h1(vec2(floor(t*16.),3.))); float l=ss(.07,.0,abs(fb(q*9.+vec2(t*3.,0.))-.5)); a=.35+.4*f+l; col=mix(vec3(1.,.72,.05),vec3(1.,.98,.7),l);', face: 'float k=floor(t*12.); float l=ss(.028,.0,abs(fb(q*11.+k*1.7)-.5))*step(.3,h1(vec2(k,1.))); a=l+fr*.2; col=mix(vec3(1.,.9,.25),vec3(1.),l);' },
  // lighter (Dec 18): violet smoke you can see the weapon through, not a black blob
  shadow: { up: 0.045, w: 0.017, solid: 0.55, back: 'float n=fb(q*vec2(10.,8.)-vec2(0.,t*1.1)); a=ss(.25,.55,n)*.75; col=mix(vec3(.55,.2,1.),vec3(.22,.06,.42),ss(.35,.6,n));', face: 'float n=fb(q*vec2(9.,9.)+vec2(t*.4,-t*.6)); a=ss(.5,.78,n)*.35+fr*.25; col=mix(vec3(.3,.1,.55),vec3(.75,.45,1.),ss(.1,.0,abs(n-.5)));' },
  galaxy: { up: 0.018, w: 0.017, solid: 0.75, back: 'float n=fb(q*7.+vec2(t*.3,0.)); a=.85; col=mix(vec3(.16,.08,.7),vec3(.95,.3,.9),n);', face: 'float n=fb(q*6.+vec2(t*.25,t*.1)); float s=step(.975,h1(floor(q*85.)))*(.5+.5*sin(t*5.+q.x*90.)); a=.32+n*.35+s; col=mix(mix(vec3(.1,.06,.5),vec3(.8,.25,.95),ss(.35,.7,n)),vec3(1.),s);' },
  rainbow: { up: 0.016, w: 0.016, solid: 0.6, back: 'a=.9; col=hue(q.x*1.5-t*.45);', face: 'float w=.5+.5*sin(q.x*26.-t*6.+q.y*14.); a=.16+w*.26+fr*.3; col=hue(q.x*1.5-t*.45);' },
  gold: { up: 0.02, w: 0.014, solid: 0.6, back: 'float n=fb(q*9.-vec2(0.,t*.9)); a=.5+.4*n; col=mix(vec3(.95,.5,.05),vec3(1.,.88,.4),n);', face: 'float s=fract(q.x*.85+q.y*.5-t*.4); float l=ss(.07,.0,abs(s-.5))+ss(.02,.0,abs(s-.62))*.7; a=l*.85+fr*.2; col=mix(vec3(1.,.75,.2),vec3(1.,.98,.85),l);' },
  blizzard: { up: 0.03, w: 0.018, solid: 0.7, back: 'float n=fb(q*vec2(9.,9.)+vec2(t*1.6,-t*.4)); a=ss(.2,.6,n)*.9; col=mix(vec3(.4,.75,1.),vec3(1.),n);', face: 'float n=ss(.5,.78,fb(q*12.+vec2(t*.9,0.))); a=n*.55+fr*.5; col=mix(vec3(.65,.9,1.),vec3(1.),n);' },
  aurora: { up: 0.05, w: 0.014, solid: 0.45, back: 'float n=fb(vec2(q.x*9.+sin(q.y*9.+t)*.4,t*.5)); a=ss(.2,.65,n)*.85; col=mix(vec3(.1,1.,.6),mix(vec3(.15,.6,1.),vec3(.75,.25,1.),ss(.55,.8,n)),ss(.35,.6,n));', face: 'float n=fb(vec2(q.x*8.-t*.4,q.y*3.+t*.2)); a=ss(.4,.75,n)*.5+fr*.25; col=mix(vec3(.1,1.,.65),vec3(.5,.35,1.),n);' },
  toxic: { up: 0.02, w: 0.019, solid: 0.85, back: 'float n=fb(q*vec2(8.,5.)+vec2(0.,t*.8)); a=ss(.22,.4,n)*.95; col=mix(vec3(.1,.45,0.),vec3(.65,1.,.1),n);', face: 'vec2 g=q*24.+vec2(0.,-t*1.6),i=floor(g),f=fract(g)-.5; float r=.14+.26*h1(i); float b=ss(r,r-.08,length(f))*step(.55,h1(i+9.)); float s=ss(.48,.62,fb(q*9.+vec2(0.,t*.5))); a=max(s*.65,b*.9)+fr*.2; col=mix(vec3(.25,.75,.02),vec3(.8,1.,.3),b);' },
  lava: { up: 0.012, w: 0.016, solid: 0.95, back: 'float n=fb(q*9.-vec2(0.,t*.5)); a=.9*ss(.15,.45,n); col=mix(vec3(.6,.05,0.),vec3(1.,.5,.08),n);', face: 'float n=ns(q*15.+sin(t*.2)*.4),m=ns(q*27.+5.); float c=ss(.11,.0,abs(n-.5))+ss(.07,.0,abs(m-.5))*.5; float g=.75+.25*sin(t*2.+q.x*9.); a=.72+c*.3; col=mix(vec3(.05,.025,.02),mix(vec3(1.,.22,0.),vec3(1.,.8,.25),ss(.6,1.2,c)),min(c,1.)*g);' },
  ocean: { up: 0.014, w: 0.017, solid: 0.7, back: 'float n=sin(q.x*30.-t*4.+fb(q*8.)*6.)*.5+.5; a=.55+.4*n; col=mix(vec3(0.,.25,.85),vec3(.6,.95,1.),n*n);', face: 'vec2 w=q*13.+vec2(t*.6,0.); float c=ss(.12,.0,abs(fb(w+fb(w+t*.3)*1.4)-.5)); a=.3+c*.6+fr*.3; col=mix(vec3(0.,.35,.9),vec3(.8,1.,1.),c);' },
  sakura: { up: 0.02, w: 0.014, solid: 0.6, back: 'float n=fb(q*8.-vec2(0.,t*.6)); a=.45+.45*n; col=mix(vec3(1.,.35,.65),vec3(1.,.82,.92),n);', face: 'vec2 g=q*13.+vec2(t*.25,0.),i=floor(g),f=fract(g)-.5; float an=atan(f.y,f.x+1e-5)+h1(i)*6.; float r=.2+.12*abs(cos(an*2.5)); float b=ss(r,r-.06,length(f))*step(.5,h1(i+4.)); a=b*.8+fr*.3; col=mix(vec3(1.,.5,.75),vec3(1.,.9,.95),ss(.2,.0,length(f)));' },
  void: { up: 0.07, w: 0.022, solid: 1, back: 'float n=fb(q*vec2(11.,7.)-vec2(t*.3,t*1.6)); a=ss(.18,.42,n); float r=ss(.09,.0,abs(n-.34)); col=mix(vec3(0.),vec3(1.,.12,.3),r);', face: 'float n=fb(q*8.+vec2(-t*.5,t*.2)); float r=ss(.035,.0,abs(fract(n*4.+t*.25)-.5)); a=.82; col=mix(vec3(.01,0.,.015),vec3(1.,.15,.35),r);' },
  abyss: { up: 0.13, w: 0.04, solid: 1, back: 'float n=fb(q*vec2(9.,6.)+vec2(t*.5,-t*1.4)); float m=fb(q*vec2(14.,10.)-vec2(t*.9,t*.6)); a=ss(.1,.4,n)*.98; float f=ss(.06,.0,abs(m-.5))*(.55+.45*sin(t*11.+q.x*40.)); col=mix(vec3(.005,0.,.012),vec3(.62,.25,1.),f);', face: 'float n=fb(q*7.+vec2(-t*.35,t*.25)); float v=ss(.04,.0,abs(fract(n*3.+t*.2)-.5)); float fl=step(.93,h1(vec2(floor(t*9.),floor(q.x*20.)))); a=.55+v*.45+fl*.3; col=mix(vec3(.01,0.,.02),vec3(.7,.35,1.),v+fl*.6);' },
  wisp: { up: 0.018, w: 0.008, solid: 0.25, back: 'float n=fb(q*vec2(9.,6.)+vec2(t*.4,-t*1.3)); a=ss(.5,.8,n)*.45; col=mix(vec3(.5,.22,1.),vec3(.9,.72,1.),n);', face: 'float n=fb(q*7.+vec2(-t*.35,t*.25)); float v=ss(.05,.0,abs(fract(n*3.+t*.2)-.5)); a=v*.3*fr; col=vec3(.82,.6,1.);' },
  plasma: { up: 0.02, w: 0.017, solid: 0.5, back: 'float n=sin(q.x*14.-t*5.)*.5+.5; a=.75+.2*sin(t*9.); col=mix(vec3(0.,.9,1.),vec3(1.,.1,.85),n);', face: 'float n=sin(q.x*18.+sin(q.y*22.+t*3.)*1.5-t*4.); float l=ss(.22,.0,abs(n)); a=l*.7+fr*.35; col=mix(vec3(1.,.15,.85),vec3(.4,1.,1.),sin(q.x*8.-t*2.)*.5+.5);' },
};
const shells = {};
function shellMat(kind) {
  if (shells[kind]) return shells[kind];
  const L = LOOK[kind];
  return (shells[kind] = mat({
    uniforms: { t: T },
    vertexShader: `uniform float t; varying vec3 vP; varying float vF; ${NOISE}
      void main(){ vec3 n=normalize(normal); vP=position; float k=fb(vec2(position.z*12.+position.x*5.,position.y*9.-t*2.));
        float up=.35+.65*max(n.y,0.), far=.3+.7*ss(.12,.75,-(modelViewMatrix*vec4(position,1.)).z); vec3 v=position+far*(n*(${(L.w * 0.5).toFixed(4)}+${L.w.toFixed(4)}*k)+vec3(0.,${L.up.toFixed(3)}*k*k*2.*up,0.));
        vec4 e=modelViewMatrix*vec4(v,1.); vF=abs(dot(normalize(normalMatrix*n),normalize(e.xyz))); gl_Position=projectionMatrix*e; }`,
    fragmentShader: `uniform float t; varying vec3 vP; varying float vF; ${NOISE} ${HUE}
      void main(){ vec2 q=vec2(vP.z,vP.y)+vP.x*.35; float fr=pw(1.-vF,2.); vec3 col=vec3(1.); float a=0.;
        if(gl_FrontFacing){ ${L.face} a*=.8; } else { ${L.back} } a=clamp(a,0.,1.); col=pow(max(col,vec3(0.)),vec3(2.1)); ${OUT(L.solid)} }`,
  }));
}
// ---- particles that live in the box around the weapon
const FLY = {
  rise: 'float y=fract(s.x+t*(.35+s.y*.5)); p=lo+vec3(s.z,0.,s.w)*sz; p.x+=sin(t*3.+s.x*20.)*.015; p.y=lo.y+sz.y*.4+y*(sz.y*.6+.13); k=sin(y*3.1416);',
  fall: 'float y=fract(s.x+t*(.2+s.y*.25)); p=lo+vec3(s.z,0.,s.w)*sz; p.x+=sin(t*2.+s.x*30.)*.035; p.z+=cos(t*1.6+s.y*30.)*.03; p.y=hi.y+.06-y*(sz.y+.16); k=ss(0.,.15,y)*ss(1.,.8,y);',
  drip: 'float y=fract(s.x+t*(.25+s.y*.4)); p=lo+vec3(s.z,0.,s.w)*sz; p.y=lo.y+sz.y*.35-y*y*.22; k=ss(0.,.1,y)*ss(1.,.7,y);',
  orbit: 'float g=s.x*6.283+t*(1.2+s.y*1.6); float r=.05+max(sz.y*.45,sz.x)*(.8+s.w*.5); vec3 m=(lo+hi)*.5; p=vec3(m.x+cos(g)*r,m.y+sin(g)*r,mix(lo.z,hi.z,fract(s.z+t*.05))); k=.55+.45*sin(t*3.+s.x*40.);',
  stream: 'float u=fract(s.x+t*(.5+s.y*.5)); float g=s.z*6.283+u*9.; float r=.035+max(sz.y*.35,sz.x*.8)*(.7+s.w*.5); vec3 m=(lo+hi)*.5; p=vec3(m.x+cos(g)*r,m.y+sin(g)*r,mix(hi.z,lo.z-.1,u)); k=sin(u*3.1416);',
  suck: 'float u=fract(s.x+t*(.4+s.y*.4)); float r=mix(.24,.0,u*u); float g=s.z*6.283+u*6.; vec3 m=vec3((lo.x+hi.x)*.5,(lo.y+hi.y)*.5,mix(lo.z,hi.z,s.w)); p=m+vec3(cos(g)*r,sin(g)*r,0.); k=ss(0.,.2,u)*ss(1.,.75,u);',
};
const DUST = {
  fire: ['rise', 'flame', 0xffc23a, 0xff3a00, 0.05, 0.4, 0], ice: ['fall', 'flake', 0xffffff, 0x8fdcff, 0.05, 0.9, 1], electric: ['orbit', 'star', 0xffffff, 0xffe14a, 0.05, 0.4, 0], shadow: ['rise', 'flame', 0x5a24b0, 0xa64dff, 0.05, 0.7, 0],
  galaxy: ['orbit', 'star', 0xffffff, 0xff8cf0, 0.048, 0.4, 0], rainbow: ['stream', 'dot', 0xff3bd0, 0x3bd0ff, 0.035, 0.6, 0], gold: ['orbit', 'star', 0xfff6c8, 0xffb420, 0.06, 0.4, 0], blizzard: ['fall', 'flake', 0xffffff, 0xbfeaff, 0.06, 0.95, 1.4],
  aurora: ['rise', 'dot', 0x5affb0, 0xa070ff, 0.028, 0.5, 0], toxic: ['drip', 'dot', 0xb8ff3a, 0x3fae08, 0.034, 0.95, 0], lava: ['rise', 'bit', 0xffb030, 0xff3a00, 0.018, 0.7, 2], ocean: ['stream', 'dot', 0xd8fbff, 0x2f9dff, 0.03, 0.7, 0],
  sakura: ['fall', 'petal', 0xffd0e4, 0xff6fae, 0.055, 1, 2], void: ['suck', 'dot', 0xff2a50, 0x14000a, 0.03, 0.95, 0], abyss: ['suck', 'flame', 0xc58cff, 0x050008, 0.075, 0.95, 0], plasma: ['stream', 'star', 0x7ffcff, 0xff5ae0, 0.045, 0.45, 0], wisp: ['rise', 'dot', 0xe6d2ff, 0xa060ff, 0.026, 0.45, 0],
};
const seed = {};
function seeds(n) { if (seed[n]) return seed[n]; const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); return (seed[n] = new THREE.BufferAttribute(a, 4)); }
function dust(kind, b, n) {
  const [move, spr, c1, c2, size, solid, spin] = DUST[kind], g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('s', seeds(n));
  const m = mat({
    uniforms: { t: T, RES, lo: { value: b.min.clone() }, hi: { value: b.max.clone() }, c1: { value: C(c1) }, c2: { value: C(c2) } },
    vertexShader: `attribute vec4 s; uniform float t,RES; uniform vec3 lo,hi,c1,c2; varying vec3 vc; varying vec2 rt; varying float k2;
      void main(){ vec3 sz=hi-lo,p=vec3(0.); float k=1.; ${FLY[move]} vc=mix(c1,c2,fract(s.y*7.3+s.w*3.1)); float a=s.x*6.283+t*${spin.toFixed(1)}*(s.y>.5?1.:-1.); rt=vec2(cos(a),sin(a)); k2=clamp(k*1.6,0.,1.);
        vec4 v=modelViewMatrix*vec4(p,1.); k2*=ss(.28,.6,-v.z); gl_Position=projectionMatrix*v; gl_PointSize=clamp(${size.toFixed(3)}*(.6+s.y*.7)*k*length(modelMatrix[1].xyz)*projectionMatrix[1][1]*RES/max(.08,-v.z),0.,46.*RES/360.); }`,
    fragmentShader: `varying vec3 vc; varying vec2 rt; varying float k2; void main(){ vec2 q=gl_PointCoord-.5; q.y=-q.y; q=mat2(rt.x,-rt.y,rt.y,rt.x)*q; vec3 col=vc; float a=0.; ${SPR[spr]} a=clamp(a,0.,1.)*k2; ${OUT(solid)} }`,
  });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 12; return o;
}
const BOLTS = { electric: [5, 0xffe14a], plasma: [2, 0xff4ae0] };
const LIST = [];
// light = the weapon of somebody else: fewer particles, only the main part glows
export function attachAura(gun, aura, light = false, match = false) {
  if (!aura || !gun) return;
  // in a match the weapon is small on screen: the heavy void aura becomes thin see-through wisps, so the weapon stays in view
  const main = gun.children.find((o) => o.isMesh), k0 = LOOK[aura.kind] ? aura.kind : 'gold', kind = match && k0 === 'abyss' ? 'wisp' : k0;
  if (!main) return;
  const add = (to, o) => { o.userData.fx = true; o.castShadow = false; o.raycast = () => {}; to.add(o); return o; };
  for (const m of light ? [main] : [main, ...Object.values(gun.userData.subs || {})]) if (m.isMesh && m.geometry.attributes.normal) { const s = add(m, new THREE.Mesh(m.geometry, shellMat(kind))); s.renderOrder = 10; }
  if (!main.geometry.boundingBox) main.geometry.computeBoundingBox();
  const b = main.geometry.boundingBox; add(gun, dust(kind, b, light ? 16 : 40));
  if (BOLTS[kind] && !light) {
    const [m, tick] = lightning(BOLTS[kind][0], BOLTS[kind][1], 0xffffff, 3.2), box = new THREE.Group(), c = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3());
    m.rotation.x = -Math.PI / 2; box.add(m); // the bolts run along the barrel
    box.position.set(c.x, c.y, b.max.z); box.scale.set((z.x * 0.5 + 0.035) / 0.75, (z.y * 0.42 + 0.02) / 0.75, z.z / 2.2); add(gun, box); m.renderOrder = 13;
    LIST.push({ gun, tick });
  }
}
export function updateAuras(t, dt) {
  T.value = t % 600;
  for (let i = LIST.length - 1; i >= 0; i--) { const a = LIST[i]; if (!a.gun.parent) { if ((a.lost = (a.lost || 0) + dt) > 3) LIST.splice(i, 1); } else if (a.gun.visible) { a.lost = 0; a.tick(t, dt); } }
}
