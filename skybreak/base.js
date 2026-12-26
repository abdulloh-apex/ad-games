// Skybreak: what every part of the game shares. Model files, the light in the air, and the edge between two worlds.
import { THREE, clamp, lerp, damp, rnd, pick, V3, PI } from '../kit/kit.js';
import { NOISE } from '../fists/fx.js';
export { NOISE };
const root = new URL('./models/', import.meta.url), VER = 'v=1';
export const C = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);
// rv: where the other world begins (x, z, how far, 0 off / 1 on). side 0 lives outside of it, side 1 inside
export const U = { rv: { value: new THREE.Vector4(0, 0, 0, 0) }, rvC: { value: C(0xffffff) }, rvW: { value: new THREE.Vector2(3, 0.6) }, sun: { value: V3(0.62, 0.25, -0.74).normalize() }, fA: { value: C(0xb58f9f) }, fB: { value: C(0xffb27a) }, hz: { value: V3(0.0062, 0.02, 0.96) }, nz: { value: NOISE }, T: { value: 0 }, lit: { value: 1 }, hole: { value: new THREE.Vector4(0, 0, 0, 0) } };
export const HEAD = `uniform vec4 rv,hole;uniform vec3 rvC,sun,fA,fB,hz;uniform vec2 rvW;uniform sampler2D nz;uniform float T,lit;varying vec3 vSW;
float rvN(vec2 p){return (texture2D(nz,p*.021).r-.5)*1.1+(texture2D(nz,p*.077).g-.5)*.55+(texture2D(nz,p*.31).b-.5)*.22;}
float rvD(vec3 w){float d=length(w.xz-rv.xy);return d+rvN(w.xz)*min(d*.35+.3,rvW.x*3.)-rv.z+max(w.y,0.)*rvW.y;}
vec3 haze(vec3 c,vec3 w){vec3 d=w-cameraPosition;float l=length(d);d/=l;float h=exp(-max(w.y,0.)*hz.y),f=(1.-exp(-pow(l*hz.x,1.35)))*mix(.5,1.,h),s=pow(max(dot(d,sun),0.),5.);return mix(c,mix(fA,fB,s),clamp(f,0.,hz.z));}`;
const cut = (side) => (side < 0 ? '' : `if(rv.w>.5){float q=rvD(vSW);if(${side ? 'q>0.' : 'q<0.'})discard;}`), glow = (side) => (side < 0 ? '' : `if(rv.w>.5){float q=abs(rvD(vSW));gl_FragColor.rgb=mix(gl_FragColor.rgb,rvC,smoothstep(rvW.x*.16,0.,q)*.95);}`);
// stone between the camera and the fighters gets a soft hole, so that nobody is ever hidden
const HOLE = 'if(hole.w>0.){vec3 b=hole.xyz-cameraPosition,q=vSW-cameraPosition;float L=length(b);b/=L;float t=dot(q,b);if(t<L-.8){float R=hole.w*mix(.6,1.,max(t,0.)/L),k=smoothstep(R,R*.62,length(q-b*t));if(k>fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584)))))discard;}}';
// gives a material our air, our world edge and (o.v, o.f) more of its own
export function dress(m, side = 0, o = {}) {
  const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old && old.call(m, s, r); for (const k of ['rv', 'rvC', 'rvW', 'sun', 'fA', 'fB', 'hz', 'nz', 'T', 'lit', 'hole']) s.uniforms[k] = U[k]; Object.assign(s.uniforms, o.u || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSW;\n' + (o.vh || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.v || '')).replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvSW=(modelMatrix*q).xyz;}\n' + (o.v2 || ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD + (o.fh || '')).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + (o.hole ? HOLE : '') + cut(side)).replace('#include <color_fragment>', '#include <color_fragment>\n' + (o.c || '')).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (o.n || '')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (o.e || '')).replace('#include <fog_fragment>', (o.end || '') + (o.haze === false ? '' : 'gl_FragColor.rgb=haze(gl_FragColor.rgb,vSW);') + glow(side)); };
  const key = 'sb' + side + (o.key || '') + (o.haze === false); m.customProgramCacheKey = () => key; return m;
}
// a free shader in the same air. frag writes vec3 c and float A
export const paint = (u, vert, frag, side = -1, o = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...u }, vertexShader: 'varying vec2 u;varying vec3 vSW,vN;' + (vert || 'void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);vSW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}'), fragmentShader: HEAD.replace('varying vec3 vSW;', 'varying vec3 vSW,vN;varying vec2 u;') + frag.replace('void main(){', 'void main(){' + cut(side)).replace(/}$/, glow(side) + '}'), ...o });
export const std = (o) => new THREE.MeshStandardMaterial(o);
const TX = new THREE.TextureLoader(); export const tex = (n, o = {}) => new Promise((ok) => TX.load(new URL(n + '.webp?' + VER, root).href, (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (o.srgb) t.colorSpace = THREE.SRGBColorSpace; ok(t); }, undefined, () => ok(null)));
// the small model file that tools/models/pack.py writes
const JOB = {}; export const model = (n) => (JOB[n] ||= (async () => {
  const b = await (await fetch(new URL(n + '.adm?' + VER, root))).arrayBuffer(), L = new DataView(b).getUint32(4, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, L))), o = 8 + L, P = { x: J.x };
  for (const k in J.parts) {
    const q = J.parts[k], g = new THREE.BufferGeometry(), n3 = q.v * 3, p = new Uint16Array(b, o + q.p, n3), f = new Float32Array(n3); for (let i = 0; i < n3; i++) f[i] = q.lo[i % 3] + p[i] / 65535 * q.d[i % 3];
    g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, o + q.n, n3), 3, true));
    if (q.uv != null) { const u = new Uint16Array(b, o + q.uv, q.v * 2), w = new Float32Array(q.v * 2); for (let i = 0; i < w.length; i++) w[i] = q.ul[i % 2] + u[i] / 65535 * q.ud[i % 2]; g.setAttribute('uv', new THREE.BufferAttribute(w, 2)); }
    if (q.c != null) { const c = new Uint8Array(b, o + q.c, n3), w = new Float32Array(n3); for (let i = 0; i < n3; i++) w[i] = (c[i] / 255) ** 2; g.setAttribute('color', new THREE.BufferAttribute(w, 3)); }
    g.setIndex(new THREE.BufferAttribute(new (q.s === 2 ? Uint16Array : Uint32Array)(b, o + q.i, q.t), 1)); P[k] = g;
  } return P;
})());
export const ease = { io: (t) => t * t * (3 - 2 * t), out: (t) => 1 - (1 - t) ** 3, out5: (t) => 1 - (1 - t) ** 5, in: (t) => t * t * t, back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 }, ramp = (t, a, b) => clamp((t - a) / (b - a), 0, 1), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export { THREE, clamp, lerp, damp, rnd, pick, V3, PI };
