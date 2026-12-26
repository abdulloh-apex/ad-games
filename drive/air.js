// The light and the air of the driving game: one sky, one sun and one haze for every material, so that all things sit in the same picture.
import * as THREE from 'three';
export { THREE };
export const PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a);
export const touch = matchMedia('(pointer:coarse)').matches;
// quality: 0 low, 1 medium, 2 high, 3 best
export const Q = { v: 2, get near() { return [0, 26, 40, 52][this.v]; } };
// a first guess for this computer: small graphics chips and little memory start with the lighter picture
function guess() { try { const m = navigator.deviceMemory || 8, g = document.createElement('canvas').getContext('webgl2'), e = g && g.getExtension('WEBGL_debug_renderer_info'), n = String(g ? g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER) : ''); g && g.getExtension('WEBGL_lose_context')?.loseContext(); if (m <= 2 || /swiftshader|llvmpipe|basic render/i.test(n)) return 0; return m <= 4 || /mali|adreno|powervr|videocore|intel.*(hd|uhd|iris)|uhd graphics|hd graphics|vega [38]\b|radeon\(tm\) graphics/i.test(n) ? 1 : 2; } catch { return 1; } }
const Qs = new URLSearchParams(location.search); { let s = null; try { s = localStorage.getItem('drive_q'); } catch {} let a = null; try { a = localStorage.getItem('drive_aq'); } catch {} Q.v = Qs.has('q') ? +Qs.get('q') : s != null && s !== 'auto' ? +s : a != null ? +a : touch ? 1 : guess(); Q.auto = !Qs.has('q') && (s == null || s === 'auto'); }
export const VER = 'v=4', AT = (p) => new URL(p + '?' + VER, import.meta.url).href;
const TX = new THREE.TextureLoader(); let maxA = 4; export const setAniso = (r) => { maxA = Math.min(Q.v > 1 ? 8 : 4, r.capabilities.getMaxAnisotropy()); };
const white = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); white.needsUpdate = true; export const FLATN = white;
const TJ = {}; export const Load = { n: 0, d: 0, on: null, tick() { this.d++; this.on && this.on(this.d / Math.max(1, this.n)); } };
export const tex = (n, o = {}) => (TJ[n] ||= new Promise((ok) => { Load.n++; TX.load(AT('art/' + n + '.webp'), (t) => { t.wrapS = o.clampS ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.wrapT = o.clampT ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = o.aniso || maxA; if (o.srgb) t.colorSpace = THREE.SRGBColorSpace; t.name = n; Load.tick(); ok(t); }, undefined, () => { console.warn('missing', n); Load.tick(); ok(white); }); }));
const C = (r, g, b) => new THREE.Color().setRGB(r, g, b), T0 = (t) => ({ value: t });
export const U = { sun: T0(V3(0.6, 0.3, -0.7).normalize()), sunC: T0(C(1, 1, 1)), sky: T0(white), far: T0(white), skyK: T0(1), farR: T0(0), fogD: T0(new THREE.Vector4(0.001, 0.02, 1, 0)), fogT: T0(C(1, 1, 1)), ambT: T0(C(0.5, 0.6, 0.8)), ambB: T0(C(0.2, 0.2, 0.2)), gobo: T0(white), goK: T0(0), T: T0(0), inTun: T0(0), wind: T0(1), hlA: T0(V3()), hlB: T0(new THREE.Vector4(0, 0, -1, 0)), env: T0(null), camV: T0(V3()), glow: T0(0), tunL: T0(V3(0, 0, 0)), fixO: T0(V3()) };
export const AIR = `uniform vec3 sun,sunC,fogT,ambT,ambB,hlA,camV,tunL,fixO;uniform vec4 fogD,hlB;uniform sampler2D sky,far,gobo;uniform float skyK,farR,goK,T,inTun,wind,glow;
vec2 eq(vec3 d){return vec2(atan(d.x,-d.z)*.15915494+.5,1.-(1.5707963-asin(clamp(d.y,-1.,1.)))/1.7453293);}
vec3 skyL(vec3 d,float l){d.y=max(d.y,-.12);return textureLod(sky,eq(d),l).rgb*skyK;}
vec3 airC(vec3 d){vec3 h=normalize(vec3(d.x,.045+max(d.y,0.)*.6,d.z));return textureLod(sky,eq(h),5.).rgb*skyK*fogT;}
vec3 haze(vec3 c,vec3 w){vec3 d=w-cameraPosition;float L=length(d);d/=L;float a=max(cameraPosition.y-fogD.w,0.)*fogD.y,b=max(w.y-fogD.w,0.)*fogD.y,e=abs(b-a)<.002?exp(-a):(exp(-a)-exp(-b))/(b-a),o=L*fogD.x*e;vec3 t=exp(-o*vec3(.9,1.,1.12));if(inTun>.001){vec3 k=vec3(.030,.026,.020)*glow*inTun;t=mix(t,exp(-vec3(L*.0016)),inTun);return c*t+mix(airC(d),k,inTun)*(1.-t);}return c*t+airC(d)*(1.-t);}
float shade(vec3 w){if(goK<.01)return 1.;vec2 p=w.xz-sun.xz*(w.y/max(sun.y,.12));float s=texture2D(gobo,(p+fixO.xz)/48.).r;return mix(1.,s,goK);}
// two beams of the own headlights on what is in front of the car
vec3 beams(vec3 w,vec3 n){if(hlB.w<.01)return vec3(0.);vec3 d=w-hlA;float L=length(d);d/=L;float a=dot(d,hlB.xyz);float k=smoothstep(.80,.985,a)*.55+smoothstep(.955,.995,a);k*=1.-smoothstep(-.02,.035,d.y-hlB.y-.012);return vec3(1.,.95,.86)*hlB.w*k*max(dot(n,-d)*.8+.2,0.)*60./(18.+L*L*.55);}`;
const REP = [['#include <common>', (o) => '#include <common>\nvarying vec3 vWP;\n' + AIR + (o.fh || '')], ['#include <lights_fragment_begin>', (o) => LFB + '\n' + (o.lit || '')], ['#include <color_fragment>', (o) => '#include <color_fragment>\n' + (o.c || '')], ['#include <roughnessmap_fragment>', (o) => '#include <roughnessmap_fragment>\n' + (o.r || '')], ['#include <normal_fragment_maps>', (o) => '#include <normal_fragment_maps>\n' + (o.n || '')], ['#include <emissivemap_fragment>', (o) => '#include <emissivemap_fragment>\n' + (o.e || '')], ['#include <opaque_fragment>', (o) => (o.o || '') + '#include <opaque_fragment>\n' + (o.o2 || '')], ['#include <fog_fragment>', (o) => (o.nohaze ? '' : 'gl_FragColor.rgb=haze(gl_FragColor.rgb,vWP);') + (o.end || '')]];
const LFB = THREE.ShaderChunk.lights_fragment_begin.replace('RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n\t}\n\t#pragma unroll_loop_end\n#endif\n#if ( NUM_RECT', 'directLight.color*=shade(vWP)*(1.-inTun);RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n\t}\n\t#pragma unroll_loop_end\n#endif\n#if ( NUM_RECT');
if (!LFB.includes('shade(vWP)')) console.warn('light patch missing');
let kn = 0;
// gives a standard material our air; o.vh/o.v: vertex code, o.fh/c/r/n/lit/e/end: pixel code, o.u: more numbers
export function dress(m, o = {}) {
  const key = o.key || 'd' + kn++; m.onBeforeCompile = (s) => { for (const k in U) if (k !== 'env') s.uniforms[k] = U[k]; Object.assign(s.uniforms, o.u || {}); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\n' + (o.vh || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.v || '')).replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvWP=(modelMatrix*q).xyz;}\n' + (o.v2 || '')); if (o.vn) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + o.vn); let f = s.fragmentShader; for (const [a, b] of REP) f = f.replace(a, b(o)); s.fragmentShader = f; if (o.dbg) console.log(f); };
  m.customProgramCacheKey = () => key + Q.v; return m;
}
export const std = (p, o) => dress(new THREE.MeshStandardMaterial(p), o);
// free shader in the same air
export const paint = (o) => new THREE.ShaderMaterial({ ...o, uniforms: { ...Object.fromEntries(Object.entries(U).filter(([k]) => k !== 'env')), ...(o.uniforms || {}) }, vertexShader: o.vertexShader.replace('//AIR', AIR), fragmentShader: AIR + o.fragmentShader });

// ---- places: sky, sun, haze, colours. sun numbers come from tools/drive/sky.c
const az = (e, a) => { e *= PI / 180; a *= PI / 180; return V3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
export const PLACES = {
  snow: { sun: az(24, 60), sunC: [0.855, 0.733, 0.522], sunK: 7, k: 4.861, fog: [0.00125, 0.012, 1], fogT: [0.94, 0.98, 1.04], ambT: [0.50, 0.62, 0.74], ambB: [0.40, 0.45, 0.50], ex: 1.02, gr: [0.96, 1.0, 1.05], sat: 0.86, con: 1.1, ground: [0.62, 0.66, 0.72], bloom: 0.10 },
  forest: { sun: az(17, 75), sunC: [0.817, 0.659, 0.412], sunK: 21, k: 8.143, fog: [0.0021, 0.022, 1], fogT: [0.60, 0.62, 0.60], ambT: [0.40, 0.50, 0.56], ambB: [0.10, 0.12, 0.05], ex: 0.80, gr: [1.05, 1.0, 0.93], sat: 1.08, con: 1.12, ground: [0.07, 0.085, 0.04], bloom: 0.16 },
  bloom: { sun: az(38, 60), sunC: [0.917, 0.828, 0.661], sunK: 16, k: 2.136, fog: [0.00095, 0.014, 1], fogT: [0.92, 0.96, 1.0], ambT: [0.42, 0.56, 0.76], ambB: [0.14, 0.17, 0.09], ex: 1.0, gr: [1.02, 1.0, 1.0], sat: 1.06, con: 1.08, ground: [0.10, 0.13, 0.06], bloom: 0.12 },
  city: { sun: az(-3, 40), sunC: [1, 0.5, 0.25], sunK: 0.0, k: 1.16, fog: [0.0016, 0.012, 1], fogT: [0.62, 0.60, 0.66], ambT: [0.10, 0.12, 0.20], ambB: [0.05, 0.042, 0.035], ex: 1.7, gr: [1.0, 1.0, 1.03], sat: 1.04, con: 1.12, ground: [0.05, 0.045, 0.045], bloom: 0.22, night: 1 },
  track: { sun: az(46, 110), sunC: [0.93, 0.852, 0.702], sunK: 20, k: 2.76, fog: [0.0008, 0.012, 1], fogT: [0.92, 0.97, 1.03], ambT: [0.42, 0.56, 0.76], ambB: [0.16, 0.17, 0.12], ex: 0.86, gr: [1.02, 1.0, 0.98], sat: 1.06, con: 1.12, ground: [0.13, 0.14, 0.09], bloom: 0.12 },
};
// four more, made of the same land with another sky and another season
const more = (n, base, sky, o) => { PLACES[n] = { ...PLACES[base], sun: PLACES[sky].sun, sunC: PLACES[sky].sunC, sunK: PLACES[sky].sunK, k: PLACES[sky].k, ambT: PLACES[sky].ambT, ambB: PLACES[sky].ambB, ex: PLACES[sky].ex, gr: PLACES[sky].gr, night: PLACES[sky].night, ...o, base, skyN: sky }; }; for (const n of Object.keys(PLACES)) Object.assign(PLACES[n], { base: n, skyN: n });
more('rain', 'forest', 'snow', { sunK: 1.2, k: 3.1, fog: [0.0042, 0.016, 1], fogT: [0.80, 0.86, 0.92], ambT: [0.36, 0.43, 0.50], ambB: [0.12, 0.14, 0.10], ex: 1.25, gr: [0.94, 1.0, 1.05], sat: 0.92, con: 1.12, bloom: 0.16, dark: 1 });
more('autumn', 'forest', 'forest', { fog: [0.0017, 0.020, 1], fogT: [0.74, 0.66, 0.56], gr: [1.08, 1.0, 0.90], sat: 1.12, ambB: [0.16, 0.12, 0.05] });
more('moon', 'snow', 'city', { fog: [0.0017, 0.012, 1], fogT: [0.62, 0.68, 0.86], ambT: [0.15, 0.19, 0.33], ambB: [0.10, 0.12, 0.19], ex: 1.55, sat: 0.96, con: 1.1, ground: [0.62, 0.66, 0.72], bloom: 0.2, dark: 1 });
more('dusk', 'bloom', 'forest', { fog: [0.0016, 0.016, 1], fogT: [0.80, 0.66, 0.58], ambT: [0.42, 0.44, 0.52], ambB: [0.20, 0.15, 0.12], ex: 0.78, gr: [1.05, 0.99, 0.96], sat: 1.08, con: 1.1, bloom: 0.18 });
export class Sky {
  constructor(r, scene) {
    this.r = r; this.scene = scene; this.envs = {}; this.pm = new THREE.PMREMGenerator(r);
    const VS = 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}';
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), paint({ side: THREE.BackSide, depthWrite: false, vertexShader: VS, fragmentShader: `varying vec3 vD;vec4 seam(sampler2D t,vec2 u){vec2 a=dFdx(u),b=dFdy(u);a.x-=floor(a.x+.5);b.x-=floor(b.x+.5);return textureGrad(t,u,a,b);}void main(){vec3 d=normalize(vD);vec3 q=d;q.y=max(q.y,.0);vec3 c=seam(sky,eq(q)).rgb*skyK;float mu=max(dot(d,sun),0.);c+=sunC*(smoothstep(.99985,.99995,mu)*14.+pow(mu,900.)*.28+pow(mu,90.)*.02)*(1.-inTun);
float e=asin(clamp(d.y,-1.,1.))*57.29578;vec2 u=vec2(fract(atan(d.x,-d.z)*.15915494+.5+farR),(e+2.)/17.);if(u.y<1.){vec4 f=seam(far,vec2(u.x,max(u.y,.004)));vec3 fc=f.rgb*skyK;float w=1.-exp(-max(.0,(1.6-e))*fogD.x*420.);fc=mix(fc,airC(d),clamp(w,0.,.9));c=mix(c,fc,f.a*smoothstep(-2.,-1.2,e+1.));if(e<-.6)c=mix(c,airC(d),smoothstep(-.4,-2.,e));}
if(inTun>.001)c=mix(c,vec3(.03,.026,.02)*glow,inTun);gl_FragColor=vec4(c,1.);}` })); this.dome.frustumCulled = false; this.dome.renderOrder = 5; this.dome.onBeforeRender = () => {}; scene.add(this.dome);
    this.sunL = new THREE.DirectionalLight(0xffffff, 1); this.sunL.castShadow = true; const S = this.sunL.shadow, R = 26; S.mapSize.set(Q.v > 1 ? 2048 : 1024, Q.v > 1 ? 2048 : 1024); Object.assign(S.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 160 }); S.bias = -0.0004; S.normalBias = 0.03; S.radius = 2.5; scene.add(this.sunL, this.sunL.target);
    this.envScene = new THREE.Scene(); this.envM = paint({ side: THREE.BackSide, uniforms: { gC: { value: new THREE.Color() }, tr: { value: 0 }, trC: { value: new THREE.Color() } }, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 gC,trC;uniform float tr;varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=textureLod(sky,eq(vec3(d.x,max(d.y,0.),d.z)),2.).rgb*skyK;float mu=max(dot(d,sun),0.);c+=sunC*pow(mu,240.)*.10;float a=atan(d.x,-d.z);float h=.10+.10*sin(a*7.)*sin(a*3.1+1.)+.06*sin(a*17.+2.)+.03*sin(a*41.);c=mix(c,trC,tr*smoothstep(h*1.6+.06,h*1.2,d.y));vec3 g=gC*(ambT*3.14159*.32+sunC*max(sun.y,0.)*.25*mix(1.,.45,tr));c=mix(c,g,smoothstep(.02,-.05,d.y));gl_FragColor=vec4(c,1.);}` }); this.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(5, 48, 32), this.envM));
    this.dark = new THREE.Color(0, 0, 0);
  }
  async load(n) { const P = PLACES[n]; if (P.sky) return; const [a, b] = await Promise.all([tex('sky_' + P.skyN, { srgb: true, clampT: true, aniso: 1 }), tex('far_' + P.skyN, { srgb: true, clampT: true, aniso: 2 })]); P.sky = a; P.far = b; }
  use(n) {
    const P = PLACES[n]; this.P = P; this.name = n; U.sun.value.copy(P.sun); U.sunC.value.setRGB(...P.sunC.map((v) => v * P.sunK)); U.sky.value = P.sky; U.far.value = P.far; U.skyK.value = P.k; U.fogD.value.set(P.fog[0], P.fog[1], 1, 0); U.fogT.value.setRGB(...P.fogT); U.ambT.value.setRGB(...P.ambT); U.ambB.value.setRGB(...P.ambB);
    this.sunL.color.copy(U.sunC.value); this.sunL.intensity = 1; this.sunL.visible = P.sunK > 0;
    this.env(n);
    this.scene.environment = this.envs[n]; this.scene.environmentIntensity = 1;
  }
  env(n) { if (this.envs[n]) return; const P = PLACES[n]; const u = this.envM.uniforms, t = U.inTun.value; U.inTun.value = 0; u.gC.value.setRGB(...P.ground); u.tr.value = { forest: 1, bloom: 0.8, track: 0.5, city: 0.85, snow: 0.25 }[P.base] * (n === 'rain' ? 0.8 : 1); u.trC.value.setRGB(...({ forest: [0.05, 0.065, 0.03], bloom: [0.22, 0.17, 0.18], track: [0.08, 0.10, 0.05], city: [0.03, 0.028, 0.03], snow: P.night ? [0.05, 0.06, 0.10] : [0.35, 0.38, 0.42] }[P.base])); this.envs[n] = this.pm.fromScene(this.envScene, 0, 0.1, 20).texture; U.inTun.value = t;  }
  prep(n) { if (this.envs[n]) return; const P = PLACES[n], O = [U.sun.value.clone(), U.sunC.value.clone(), U.sky.value, U.skyK.value, U.ambT.value.clone()]; U.sun.value.copy(P.sun); U.sunC.value.setRGB(...P.sunC.map((v) => v * P.sunK)); U.sky.value = P.sky; U.skyK.value = P.k; U.ambT.value.setRGB(...P.ambT); this.env(n); U.sun.value.copy(O[0]); U.sunC.value.copy(O[1]); U.sky.value = O[2]; U.skyK.value = O[3]; U.ambT.value.copy(O[4]); if (P.far && this.r.initTexture) this.r.initTexture(P.far); }
  follow(p) { const s = U.sun.value, L = this.sunL, k = 52 / 1024; const x = Math.round(p.x / k) * k, y = p.y, z = Math.round(p.z / k) * k; L.target.position.set(x, y, z); L.position.set(x + s.x * 70, y + s.y * 70, z + s.z * 70); L.target.updateMatrixWorld(); }
}
// the small model file (tools/models/pack.py), here also zipped
const MJ = {}; export const model = (n) => (MJ[n] ||= (async () => {
  Load.n++; let b = await (await fetch(AT('models/' + n + '.admz'))).arrayBuffer(); if (new Uint8Array(b, 0, 2)[0] === 0x1f) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const L = new DataView(b).getUint32(4, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, L))), o = 8 + L, P = { x: J.x };
  for (const k in J.parts) {
    const q = J.parts[k], g = new THREE.BufferGeometry(), n3 = q.v * 3, p = new Uint16Array(b, o + q.p, n3), f = new Float32Array(n3); for (let i = 0; i < n3; i++) f[i] = q.lo[i % 3] + p[i] / 65535 * q.d[i % 3];
    g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, o + q.n, n3), 3, true));
    if (q.uv != null) { const u = new Uint16Array(b, o + q.uv, q.v * 2), w = new Float32Array(q.v * 2); for (let i = 0; i < w.length; i++) w[i] = q.ul[i % 2] + u[i] / 65535 * q.ud[i % 2]; g.setAttribute('uv', new THREE.BufferAttribute(w, 2)); }
    if (q.c != null) { const c = new Uint8Array(b, o + q.c, n3), w = new Float32Array(n3); for (let i = 0; i < n3; i++) w[i] = (c[i] / 255) ** 2; g.setAttribute('color', new THREE.BufferAttribute(w, 3)); }
    g.setIndex(new THREE.BufferAttribute(new (q.s === 2 ? Uint16Array : Uint32Array)(b, o + q.i, q.t), 1)); g.computeBoundingSphere(); P[k] = g;
  } Load.tick(); return P;
})());
