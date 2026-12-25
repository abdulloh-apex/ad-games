// Storm Wings: the world. Land that reaches to the horizon, sun shadows of every mountain, water, sky. Everything is lit by the same few lines (LIT).
import { THREE, touch, clamp } from '../kit/kit.js';
const T = THREE; export const N = 2048, W = 12288, CELL = W / N, DIR = new URL('./data/', import.meta.url).href;
export const low = touch || /low/.test(location.search);

// ---- what every shader of the game knows
export const U = { uSun: { value: new T.Vector3(0.08, 0.35, -0.93).normalize() }, uSunC: { value: new T.Color() }, uZen: { value: new T.Color() }, uHor: { value: new T.Color() }, uGlo: { value: new T.Color() }, uAmb: { value: new T.Color() }, uGnd: { value: new T.Color() }, uNight: { value: 0 }, uT: { value: 0 }, tHS: { value: null }, tN: { value: null }, tM: { value: null }, tZ: { value: null } };
export const LIT = `uniform vec3 uSun,uSunC,uZen,uHor,uGlo,uAmb,uGnd;uniform float uT,uNight;uniform sampler2D tHS,tN,tM,tZ;
const float WW=12288.;
vec2 HS(vec2 p){return texture2D(tHS,p/WW+.5).rg;}
vec3 skyC(vec3 d){float y=max(d.y,0.),m=max(dot(d,uSun),0.);vec3 c=mix(uHor,uZen,1.-exp(-y*4.2));float a=dot(normalize(d.xz+1e-5),normalize(uSun.xz))*.5+.5;c=mix(c,uGlo,exp(-y*5.5)*a*a*.75);c+=uGlo*(pow(m,7.)*.32+pow(m,40.)*.55);return c;}
float clouds(vec2 p){return smoothstep(.36,.62,texture2D(tZ,p/6400.+vec2(uT*.0011,0.)).r*.8+texture2D(tZ,p/1900.+vec2(uT*.0014,.3)).r*.2);}
float sunAt(vec3 p,float soft){float s=HS(p.xz).g;return smoothstep(-soft*.35,soft,p.y-s);}
float sunAll(vec3 p,float soft){return sunAt(p,soft)*mix(.34,1.,clouds(p.xz));}
float ggx(float nh,float a){float d=nh*nh*(a*a-1.)+1.;return a*a/(3.1416*d*d+1e-6);}
vec3 lit(vec3 al,vec3 n,vec3 v,float ro,float me,float ao,float sh){float nl=max(dot(n,uSun),0.),nv=max(dot(n,v),.02);vec3 h=normalize(v+uSun),f0=mix(vec3(.04),al,me),F=f0+(1.-f0)*pow(1.-max(dot(v,h),0.),5.);float a=ro*ro,k=(ro+1.)*(ro+1.)/8.,G=1./((nv*(1.-k)+k)*(nl*(1.-k)+k));vec3 c=(al*(1.-me)*.3183*3.1416+F*min(ggx(max(dot(n,h),0.),a)*G*.25*3.1416,40.))*uSunC*nl*sh;
vec3 r=reflect(-v,n);vec3 e=mix(mix(uGnd*1.6+uAmb*.25,skyC(vec3(r.x,abs(r.y)*.6,r.z)),smoothstep(-.16,.08,r.y)),uAmb,ro*ro);vec3 Fe=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-nv,5.);return c+(al*(1.-me)*mix(uGnd,uAmb,n.y*.5+.5)+e*Fe*(1.-ro*.45))*ao;}
vec3 landLite(vec3 p){vec4 t=texture2D(tN,p.xz/WW+.5);vec3 n=vec3(t.r*2.-1.,0.,t.g*2.-1.);n.y=sqrt(max(1.-dot(n.xz,n.xz),.02));vec3 m=texture2D(tM,p.xz/WW+.5).rgb;float z=texture2D(tZ,p.xz/700.).r;vec3 c=mix(vec3(.17,.215,.06),vec3(.045,.075,.03),m.g);c=mix(c,vec3(.25,.235,.225),smoothstep(.16,.3,1.-n.y+(z-.5)*.2));c=mix(c,vec3(.8,.86,.95),smoothstep(700.,860.,p.y+(z-.5)*260.)*smoothstep(.6,.78,n.y));return c*(uSunC*max(dot(n,uSun),0.)*sunAt(p,16.)+mix(uGnd,uAmb,n.y*.5+.5)*m.r);}
`;
// the fog lives in the last picture (look.js), so nothing here needs to know about it
export const mat = (o) => new T.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms || {}) } });

const img = async (f) => { const b = await (await fetch(DIR + f)).blob(); return createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); };
const pix = (im) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
export const LOOKS = {
  gold: { az: 5, el: 21.5, sun: [5.1, 3.35, 1.95], zen: [0.10, 0.22, 0.50], hor: [0.62, 0.60, 0.62], glo: [1.55, 0.86, 0.36], amb: [0.44, 0.55, 0.78], gnd: [0.20, 0.17, 0.12], night: 0.15, ex: 1 },
  day: { az: -32, el: 46, sun: [4.6, 4.2, 3.6], zen: [0.09, 0.26, 0.66], hor: [0.62, 0.76, 0.92], glo: [0.75, 0.72, 0.62], amb: [0.42, 0.56, 0.78], gnd: [0.17, 0.16, 0.11], night: 0, ex: 0.95 },
  dusk: { az: 5, el: 13, sun: [3.7, 1.55, 0.72], zen: [0.05, 0.09, 0.26], hor: [0.40, 0.32, 0.46], glo: [1.5, 0.52, 0.20], amb: [0.20, 0.23, 0.42], gnd: [0.08, 0.06, 0.07], night: 1, ex: 1.15 },
};

export class World {
  static async load(prog = () => 0) {
    const w = new World(), F = async (f) => { const r = await fetch(DIR + f); return r; };
    const [bin, m, g, gn, z, path, riv] = await Promise.all([F('land.bin').then(async (r) => { prog(0.3); return new Uint8Array(await new Response((await r.blob()).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }), img('land.webp'), img('ground.webp'), img('groundn.webp'), img('noise.webp'), F('path.json').then((r) => r.json()), F('river.json').then((r) => r.json())]);
    prog(0.5); w.path = path; w.riv = riv; w.unpack(bin); w.normals(); w.mask(m); w.grounds(g, gn); const nz = new T.Texture(z); nz.wrapS = nz.wrapT = T.RepeatWrapping; nz.generateMipmaps = true; nz.minFilter = T.LinearMipmapLinearFilter; nz.anisotropy = 4; nz.flipY = false; nz.needsUpdate = true; U.tZ.value = nz; w.nz = pix(z); prog(0.7); return w;
  }
  // the numbers are differences to a guess from the neighbours
  unpack(b) { const n = N * N, h = (this.h = new Float32Array(n)), q = new Int32Array(n); for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const z = b[i] | (b[i + n] << 8), d = z & 1 ? -((z + 1) >> 1) : z >> 1; let p = 0; if (y === 0) p = x ? q[i - 1] : 0; else if (x === 0) p = q[i - N]; else { const A = q[i - 1], B = q[i - N], C = q[i - N - 1]; p = C >= Math.max(A, B) ? Math.min(A, B) : C <= Math.min(A, B) ? Math.max(A, B) : A + B - C; } q[i] = p + d; h[i] = q[i] / 8 - 64; } const t = (this.tH = new T.DataTexture(h, N, N, T.RedFormat, T.FloatType)); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; this.hb = h; }
  normals() { const h = this.h, o = new Uint8Array(N * N * 2), M = N - 1; for (let y = 0, i = 0; y < N; y++) { const a = (y ? y - 1 : 0) * N, b = y * N, c = (y < M ? y + 1 : M) * N; for (let x = 0; x < N; x++, i += 2) { const l = x ? x - 1 : 0, r = x < M ? x + 1 : M; const gx = (h[a + r] - h[a + l] + 2 * (h[b + r] - h[b + l]) + h[c + r] - h[c + l]) / 48, gz = (h[c + l] - h[a + l] + 2 * (h[c + x] - h[a + x]) + h[c + r] - h[a + r]) / 48, s = 1 / Math.sqrt(1 + gx * gx + gz * gz); o[i] = (0.5 - gx * s * 0.5) * 255 + 0.5; o[i + 1] = (0.5 - gz * s * 0.5) * 255 + 0.5; } } const t = new T.DataTexture(o, N, N, T.RGFormat, T.UnsignedByteType); t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = low ? 2 : 8; t.unpackAlignment = 1; t.needsUpdate = true; U.tN.value = t; }
  mask(im) { this.m = pix(im); const t = new T.Texture(im); t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; U.tM.value = t; }
  grounds(a, b) { const A = pix(a), B = pix(b), S = 512, c = new Uint8Array(S * S * 24), n = new Uint8Array(S * S * 12); for (let l = 0; l < 6; l++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const s = ((((l / 3) | 0) * S + y) * S * 3 + (l % 3) * S + x) * 4, d = l * S * S + y * S + x; c[d * 4] = A[s]; c[d * 4 + 1] = A[s + 1]; c[d * 4 + 2] = A[s + 2]; c[d * 4 + 3] = B[s + 2]; n[d * 2] = B[s]; n[d * 2 + 1] = B[s + 1]; } const mk = (d, f, cs) => { const t = new T.DataArrayTexture(d, S, S, 6); t.format = f; t.colorSpace = cs; t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = low ? 2 : 8; t.unpackAlignment = 1; t.needsUpdate = true; return t; }; this.tG = mk(c, T.RGBAFormat, T.SRGBColorSpace); this.tGn = mk(n, T.RGFormat, T.NoColorSpace); }
  static mir(i) { i = Math.abs(i + 0.5) - 0.5; const p = N * 2; i %= p; return i >= N ? p - 1 - i : i; }
  H(x, z) { const h = this.h; let u = (x + W / 2) / CELL - 0.5, v = (z + W / 2) / CELL - 0.5; const i = Math.floor(u), j = Math.floor(v); u -= i; v -= j; const m = World.mir, a = m(i), b = m(i + 1), c = m(j) * N, d = m(j + 1) * N; return (h[c + a] * (1 - u) + h[c + b] * u) * (1 - v) + (h[d + a] * (1 - u) + h[d + b] * u) * v; }
  nrm(x, z, o) { const e = 6; return o.set(this.H(x - e, z) - this.H(x + e, z), 2 * e, this.H(x, z - e) - this.H(x, z + e)).normalize(); }
  forest(x, z) { const a = clamp(((x + W / 2) / 12) | 0, 0, 1023), b = clamp(((z + W / 2) / 12) | 0, 0, 1023); return this.m[(b * 1024 + a) * 4 + 1] / 255; }
  sunny(x, y, z) { const i = clamp(((x + W / 2) / this.sc) | 0, 0, this.sn - 1), j = clamp(((z + W / 2) / this.sc) | 0, 0, this.sn - 1); return clamp((y - this.S[j * this.sn + i] + 4) / 14, 0, 1); }

  // ---- the sun: for every place, how high does the shadow of the mountains (and towers) reach?
  look(name = 'gold', towers = null) {
    const L = LOOKS[name] || LOOKS.gold, A = L.az * Math.PI / 180, E = L.el * Math.PI / 180; this.L = L; this.name = name; U.uSun.value.set(Math.sin(A) * Math.cos(E), Math.sin(E), -Math.cos(A) * Math.cos(E)); for (const [k, v] of [['uSunC', 'sun'], ['uZen', 'zen'], ['uHor', 'hor'], ['uGlo', 'glo'], ['uAmb', 'amb'], ['uGnd', 'gnd']]) U[k].value.setRGB(...L[v]); U.uNight.value = L.night;
    const k = low ? 2 : 1, n = N / k, c = CELL * k, h = new Float32Array(n * n); this.sn = n; this.sc = c; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = Math.max(0, k === 1 ? this.h[y * n + x] : Math.max(this.h[y * 2 * N + x * 2], this.h[(y * 2 + 1) * N + x * 2 + 1])); if (towers) for (const [x, z, r, y] of towers) { const a = Math.max(0, Math.round((x - r + W / 2) / c)), b = Math.min(n - 1, Math.round((x + r + W / 2) / c) - 1), d = Math.max(0, Math.round((z - r + W / 2) / c)), e = Math.min(n - 1, Math.round((z + r + W / 2) / c) - 1); for (let j = d; j <= e; j++) for (let i = a; i <= b; i++) h[j * n + i] = Math.max(h[j * n + i], y); }
    const S = h.slice(), s = U.uSun.value, sw = Math.abs(s.x) > Math.abs(s.z), p = sw ? s.x : s.z, q = sw ? s.z : s.x, kk = q / Math.abs(p), drop = s.y / Math.abs(p) * c, dz = Math.sign(p), I = sw ? (a, b) => b * n + a : (a, b) => a * n + b; for (let j = dz < 0 ? 1 : n - 2; j >= 0 && j < n; j -= dz) for (let i = 0; i < n; i++) { const u = clamp(i + kk, 0, n - 1.001), f = u | 0, g = u - f, r = S[I(j + dz, f)] * (1 - g) + S[I(j + dz, f + 1)] * g - drop, o = I(j, i); if (r > S[o]) S[o] = r; }
    this.S = S; const F = T.DataUtils.toHalfFloat, d = new Uint16Array(n * n * 2); for (let i = 0; i < n * n; i++) { d[i * 2] = F(k === 1 ? Math.max(this.h[i], h[i] > this.h[i] + 1 && h[i] > 1 ? h[i] : -64) : h[i] <= 0 ? this.h[((i / n) | 0) * 2 * N + (i % n) * 2] : h[i]); d[i * 2 + 1] = F(S[i]); } if (U.tHS.value) U.tHS.value.dispose(); const t = new T.DataTexture(d, n, n, T.RGFormat, T.HalfFloatType); t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; U.tHS.value = t;
  }

  // ---- things to draw
  build(scene, tunnel) {
    this.g = new T.Group(); scene.add(this.g); this.land(tunnel); this.water(); this.sky(); return this;
  }
  land(tunnel) {
    const G = low ? 96 : 160, half = G / 2, V = G + 1, pos = new Int16Array(V * V * 2); for (let j = 0, k = 0; j < V; j++) for (let i = 0; i < V; i++) { pos[k++] = i - half; pos[k++] = j - half; } const attr = new T.BufferAttribute(new Float32Array(pos), 2), Q = 8, qs = G / Q;
    const tun = (tunnel || []).slice(0, 28).map((p) => new T.Vector3(...p)); while (tun.length < 28) tun.push(tun[tun.length - 1] || new T.Vector3(9e5, 0, 9e5));
    this.lm = mat({ uniforms: { tH: { value: this.tH }, tG: { value: this.tG }, tGn: { value: this.tGn }, uO: { value: new T.Vector3() }, tun: { value: tun }, tunR: { value: 46 }, tunK: { value: tunnel ? 1 : 0 } }, defines: low ? { LOW: 1 } : {}, vertexShader: `precision highp sampler2D;attribute vec2 g;uniform sampler2D tH;uniform vec3 uO;varying vec3 P;
int mi(int i){int p=${N * 2};i=i<0?-1-i:i;i=i%p;return i>=${N}?p-1-i:i;}
float hf(ivec2 i){return texelFetch(tH,ivec2(mi(i.x),mi(i.y)),0).r;}
void main(){vec2 a=abs(g)/${half}.;float k=clamp((max(a.x,a.y)-.72)/.2,0.,1.);vec2 v=g-mod(g,2.)*k;vec2 q=(v+uO.xy)*uO.z;ivec2 i=ivec2(floor(q));vec2 f=fract(q);float h=mix(mix(hf(i),hf(i+ivec2(1,0)),f.x),mix(hf(i+ivec2(0,1)),hf(i+ivec2(1,1)),f.x),f.y);P=vec3((q+.5)*${CELL}.-${W / 2}.,h).xzy;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
      fragmentShader: LIT + `precision highp sampler2DArray;uniform sampler2DArray tG,tGn;uniform vec3 tun[28];uniform float tunR,tunK;varying vec3 P;
vec4 A;vec2 B;void add(float l,vec2 u,float w,inout float s){vec4 c=texture(tG,vec3(u,l));float k=w*(.25+c.a);A+=c*k;B+=(texture(tGn,vec3(u,l)).rg*2.-1.)*k;s+=k;}
void main(){
if(tunK>.5&&P.z<-1880.&&P.x>1300.){for(int i=0;i<27;i++){vec3 a=tun[i],b=tun[i+1]-a,q=P-a;float t=dot(q,b)/dot(b,b);if(t>-.02&&t<1.02&&length(q-b*t)<tunR)discard;}}
vec2 p=P.xz,uv=p/WW+.5;vec2 t=texture2D(tN,uv).rg*2.-1.;vec2 fl=mod(floor(uv),2.);t*=1.-2.*fl;vec3 n=vec3(t.x,sqrt(max(1.-dot(t,t),.01)),t.y),m=texture2D(tM,uv).rgb;vec4 z1=texture2D(tZ,p/1150.),z2=texture2D(tZ,p/170.),z3=texture2D(tZ,p/37.);vec3 vd=cameraPosition-P;float D=length(vd);vec3 v=vd/D;float far=smoothstep(900.,5200.,D);
float red=smoothstep(3650.,4150.,p.y+(z1.g-.5)*700.)*smoothstep(-1950.,-1650.,p.x+(z1.r-.5)*300.)*smoothstep(1950.,1650.,p.x+(z1.b-.5)*300.)*(1.-fl.y);
float s=1.-n.y,rock=smoothstep(.15,.27,s+(z2.r-.5)*.20+(z1.g-.5)*.07+(z3.g-.5)*.10*(1.-far)),snow=smoothstep(-40.,90.,P.y-790.-330.*(z1.r-.5)-140.*(z2.g-.5)-90.*(m.r-.75)*3.)*smoothstep(.60,.80,n.y+(z2.r-.5)*.24),fo=smoothstep(.12,.5,m.g+(z3.r-.5)*.35),
gr=max(smoothstep(5.5,1.6,P.y+(z3.r-.5)*4.),smoothstep(.10,.16,s+(z2.g-.5)*.16)*(1.-fo)*.8);gr=max(gr,smoothstep(.52,.86,m.b+(z2.r-.5)*.3)*smoothstep(260.,520.,P.y)*.8);gr=max(gr,red*smoothstep(.55,.35,z2.r)*.0);
A=vec4(0.);B=vec2(0.);float w=0.;float r1=1.-rock,s1=1.-snow;
if(r1*s1*(1.-gr)*(1.-fo)>.004){float k=r1*s1*(1.-gr)*(1.-fo);add(0.,p/14.,k*(1.-.45*far),w);add(0.,p.yx/61.+.3,k*.55,w);}
if(r1*s1*(1.-gr)*fo>.004)add(1.,p/12.,r1*s1*(1.-gr)*fo,w);
if(r1*s1*gr>.004)add(3.,p/11.,r1*s1*gr,w);
if(snow>.004){add(4.,p/38.,snow*.8,w);}
vec3 nd=vec3(0.);vec4 cT=w>0.?A/w:vec4(0.);vec2 bT=w>0.?B/w:vec2(0.);nd.xz=bT*(snow>.5?.5:.85);
if(rock>.004){float rs=(1.-snow)*rock,rl=red>.5?5.:2.;float bl=smoothstep(-.15,.15,abs(n.x)-abs(n.z)+(z3.g-.5)*.3);float sc=red>.5?46.:62.;vec2 ux=vec2(p.y,P.y)/sc,uz=vec2(p.x,P.y)/sc;
vec4 c=vec4(0.);vec3 k=vec3(0.);if(bl>.01){c+=texture(tG,vec3(ux,rl))*bl;vec2 q=texture(tGn,vec3(ux,rl)).rg*2.-1.;k+=vec3(0.,q.y,q.x)*bl;}if(bl<.99){c+=texture(tG,vec3(uz,rl))*(1.-bl);vec2 q=texture(tGn,vec3(uz,rl)).rg*2.-1.;k+=vec3(q.x,q.y,0.)*(1.-bl);}
#ifndef LOW
{vec2 u2=(bl>.5?vec2(p.y,P.y):vec2(p.x,P.y))/(sc*5.3);vec4 c2=texture(tG,vec3(u2,rl));c.rgb*=mix(vec3(1.),c2.rgb/vec3(.150,.143,.134)*(red>.5?.42:1.),.42);vec2 q=texture(tGn,vec3(u2,rl)).rg*2.-1.;k+=(bl>.5?vec3(0.,q.y,q.x):vec3(q.x,q.y,0.))*.8;}
#endif
if(red<=.5)c.rgb*=mix(vec3(1.28,1.24,1.2),vec3(1.5,1.32,1.1),smoothstep(.35,.7,z1.b));else c.rgb*=mix(vec3(.88,.80,.78),vec3(1.12,1.06,1.),smoothstep(.3,.7,z1.r));
float tw=max(w,1e-3),rk=rs*(.35+c.a)*1.4;float f=rk/(rk+(1.-rs)*(.3+cT.a)+1e-4);if(w<=0.)f=1.;cT=mix(cT,c,f);nd=mix(nd,k*1.25,f);}
vec3 al=cT.rgb;if(red>.01&&rock<.99)al=mix(al,al*vec3(1.55,1.0,.72)+vec3(.05,.018,.0),red*(1.-rock)*.65);
al*=mix(vec3(.84,.90,.80),vec3(1.14,1.08,1.02),z1.r)*(.82+.36*z2.g);al=mix(al,al*vec3(1.25,1.02,.62),smoothstep(.55,.8,z1.g)*(1.-rock)*(1.-snow)*(1.-fo)*.6);
al=mix(al,vec3(.040,.064,.026)*(.6+.8*z3.r),fo*(1.-rock)*(1.-snow)*mix(.35,.92,smoothstep(1400.,3600.,D)));
float wet=smoothstep(3.2,.4,P.y)*(1.-step(P.y,-60.));al*=1.-.5*wet;
nd*=1.-.55*far;vec3 nn=normalize(n+nd);
float ao=mix(.30,1.,smoothstep(.10,.95,m.r))*(1.-.40*fo*(1.-far));float sh=sunAll(P,9.+D*.004);sh*=1.-.72*fo*smoothstep(.05,.5,texture2D(tM,(p+uSun.xz*26.)/WW+.5).g)*(1.-rock);
vec3 c=lit(al,nn,v,mix(.93,.62,max(snow*.7,wet)),0.,ao*mix(1.,.55+.6*cT.a,1.-far*.6),sh);c+=al*mix(vec3(.10,.11,.13),vec3(.42,.20,.12),red)*(1.-m.r)*uSunC*.32;c+=al*uSunC*.05*max(dot(nn,normalize(vec3(-uSun.x,.25,-uSun.z))),0.)*m.r;
gl_FragColor=vec4(c,1.);}` });
    this.tiles = []; const LV = low ? 7 : 6; this.lv = LV; for (let l = 0; l < LV; l++) { const m = this.lm.clone(); m.uniforms = { ...this.lm.uniforms, uO: { value: new T.Vector3() } }; for (let b = 0; b < Q; b++) for (let a = 0; a < Q; a++) { const ix = []; for (let j = b * qs; j < (b + 1) * qs; j++) for (let i = a * qs; i < (a + 1) * qs; i++) { const x = i - half, y = j - half, q = half / 2 - 2; if (l && x >= -q && x < q && y >= -q && y < q) continue; const o = j * V + i; if ((i + j) & 1) ix.push(o, o + V, o + V + 1, o, o + V + 1, o + 1); else ix.push(o, o + V, o + 1, o + 1, o + V, o + V + 1); } if (!ix.length) continue; const g = new T.BufferGeometry(); g.setAttribute('g', attr); g.setAttribute('position', attr); g.setIndex(ix); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5); const me = new T.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 2; this.g.add(me); this.tiles.push({ me, l, a, b, m }); } } this.G = G; this.qs = qs; this.fr = new T.Frustum(); this.bx = new T.Box3(); this.pm = new T.Matrix4();
    // rough height range of every 384 m square, to leave out what is not in the picture
    const R = 32, s = N / R; this.rng = new Float32Array(R * R * 2); for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) { let a = 1e9, b = -1e9; for (let y = j * s; y < (j + 1) * s; y += 2) for (let x = i * s; x < (i + 1) * s; x += 2) { const h = this.h[y * N + x]; if (h < a) a = h; if (h > b) b = h; } this.rng[(j * R + i) * 2] = a; this.rng[(j * R + i) * 2 + 1] = b; }
  }
  see(cam) { // which pieces of the land are in the picture
    this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.pm); const cx = (cam.position.x + W / 2) / CELL - 0.5, cz = (cam.position.z + W / 2) / CELL - 0.5, half = this.G / 2; let last = -1, ox = 0, oz = 0; for (const t of this.tiles) { const st = 2 ** t.l; if (t.l !== last) { ox = 2 * Math.round(cx / (2 * st)); oz = 2 * Math.round(cz / (2 * st)); t.m.uniforms.uO.value.set(ox, oz, st); last = t.l; } const x0 = ((t.a * this.qs - half + ox) * st - 2 * st) * CELL - W / 2, z0 = ((t.b * this.qs - half + oz) * st - 2 * st) * CELL - W / 2, w = (this.qs + 4) * st * CELL; let lo = 1e9, hi = -1e9; if (w > 3000) { lo = -64; hi = 2100; } else for (let j = Math.floor((z0 + W / 2) / 384); j <= Math.floor((z0 + w + W / 2) / 384); j++) for (let i = Math.floor((x0 + W / 2) / 384); i <= Math.floor((x0 + w + W / 2) / 384); i++) { const m = (q) => { q = q < 0 ? -1 - q : q; q %= 64; return q > 31 ? 63 - q : q; }, o = (m(j) * 32 + m(i)) * 2; lo = Math.min(lo, this.rng[o]); hi = Math.max(hi, this.rng[o + 1]); } this.bx.min.set(x0, lo - 5, z0); this.bx.max.set(x0 + w, hi + 5, z0 + w); t.me.visible = this.fr.intersectsBox(this.bx); }
  }
  water() {
    // waves: many small swells, once, as a picture that repeats
    const n = 256, d = new Uint8Array(n * n * 4), w = []; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const a = (r() - 0.5) * 3.4 + 0.6, f = 2 + Math.pow(r(), 1.6) * 34; w.push([Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), r() * 6.28, 1 / Math.pow(f, 0.75)]); } for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let gx = 0, gz = 0; for (const [a, b, p, k] of w) { const c = Math.cos((a * x + b * y) / n * Math.PI * 2 + p) * k; gx += c * a; gz += c * b; } const o = (y * n + x) * 4; d[o] = clamp(128 + gx * 6.2, 0, 255); d[o + 1] = clamp(128 + gz * 6.2, 0, 255); d[o + 3] = 255; } const wt = new T.DataTexture(d, n, n); wt.wrapS = wt.wrapT = T.RepeatWrapping; wt.generateMipmaps = true; wt.minFilter = T.LinearMipmapLinearFilter; wt.magFilter = T.LinearFilter; wt.anisotropy = 8; wt.needsUpdate = true; this.wt = wt;
    this.wm = mat({ side: T.DoubleSide, uniforms: { tW: { value: wt }, wake: { value: Array.from({ length: 8 }, () => new T.Vector4(0, 0, 0, 0)) } }, defines: { ST: low ? 14 : 30 }, vertexShader: 'attribute vec4 rv;varying vec3 P;varying vec4 R;void main(){R=rv;P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}', fragmentShader: LIT + `uniform sampler2D tW;uniform vec4 wake[8];varying vec3 P;varying vec4 R;
void main(){vec3 vd=cameraPosition-P;float D=length(vd);vec3 v=vd/D;vec2 p=P.xz;vec2 hs=HS(p);bool river=R.w>.5;float dep=river?R.z:max(-hs.x,0.);if(!river&&hs.x>5.)discard;
vec2 fl=river?R.xy*uT*3.4:vec2(0.);vec2 w=(texture2D(tW,(p-fl)/23.+vec2(uT*.021,uT*.012)).rg-.5)*.55+(texture2D(tW,(p.yx-fl.yx)/71.-vec2(uT*.010,uT*.017)).rg-.5)*.5+(texture2D(tW,p/310.+uT*.004).rg-.5)*.55;float gust=.45+.75*texture2D(tZ,p/1500.+uT*.003).r;w*=gust;
float k=1./(1.+D*.0011);vec3 n=normalize(vec3(-w.x*.42*k,1.,-w.y*.42*k));float nv=max(dot(n,v),.0),F=.02+.98*pow(1.-max(nv,.03),5.);vec3 r=reflect(-v,n);r.y=abs(r.y)+.004;r=normalize(r);
vec3 rc=skyC(r);float hit=0.;{float t=6.,o=0.;vec3 q=P;for(int i=0;i<ST;i++){q=P+r*t;float h=HS(q.xz).r;if(q.y<h){float a=o,b=t;for(int j=0;j<4;j++){float m=(a+b)*.5;vec3 e=P+r*m;if(e.y<HS(e.xz).r)b=m;else a=m;}q=P+r*b;hit=1.;t=b;break;}o=t;t*=${low ? '1.62' : '1.27'};if(q.y>2100.)break;}
if(hit>.5){vec3 g=landLite(q);if(q.x>2100.&&q.z>-1750.&&q.z<2250.&&HS(q.xz).r>14.)g=vec3(.19,.19,.21)*(uSunC*.45*sunAt(q,20.)+uAmb)+uNight*vec3(1.,.72,.4)*step(.72,fract(sin(dot(floor(q/vec3(4.,3.6,4.)),vec3(12.9,78.2,37.7)))*43758.5));float f=1.-exp(-t*.00016);rc=mix(g,mix(uAmb*.8,skyC(normalize(vec3(r.x,.02,r.z))),.6),f);}}
float sh=sunAll(vec3(P.x,P.y+1.,P.z),5.);vec3 deep=vec3(.010,.052,.062),sha=vec3(.050,.190,.165);vec3 body=mix(sha,deep,1.-exp(-dep*.16))*(uSunC*.42*sh*max(uSun.y+.25,0.)+uAmb*.95);
float bedz=texture2D(tZ,p/19.).g;vec3 bed=mix(vec3(.17,.15,.115),vec3(.25,.23,.19),bedz)*(uSunC*.5*sh+uAmb)*exp(-dep*vec3(.55,.28,.30));vec3 c=mix(bed,body,1.-exp(-dep*.42));
c=mix(c,rc,F*(river?.8:1.));vec3 h=normalize(v+uSun);float al=.055+.0*D;float g=min(ggx(max(dot(n,h),0.),al+.03)*.20,26.);c+=uSunC*g*sh*(.05+.95*pow(1.-max(dot(v,h),0.),5.))*1.6;
float fo=0.;if(!river)fo=smoothstep(1.5+.8*sin(uT*.8+p.x*.05+p.y*.04),.1,dep)*smoothstep(.35,.62,texture2D(tZ,p/13.+vec2(uT*.01,0.)).g);else fo=.55*smoothstep(.70,.90,texture2D(tZ,(p-fl)/33.).g*.6+texture2D(tZ,(p-fl*1.2)/12.).b*.42+max(0.,1.3-R.z)*.16)*smoothstep(1500.,250.,D);
for(int i=0;i<8;i++){vec4 q=wake[i];if(q.w>.01){vec2 e=p-q.xy;float l=length(e);fo=max(fo,q.w*smoothstep(q.z,q.z*.2,l)*smoothstep(.3,.7,texture2D(tZ,p/9.+uT*.05).g));}}
c=mix(c,vec3(.78,.84,.86)*(uSunC*.55*sh+uAmb),clamp(fo,0.,1.)*.85);gl_FragColor=vec4(c,1.);}` });
    const g = new T.PlaneGeometry(W * 2.2, W * 2.2, 40, 40); g.rotateX(-Math.PI / 2); g.setAttribute('rv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)); const m = new T.Mesh(g, this.wm); m.frustumCulled = false; m.renderOrder = 3; this.g.add(m); this.sea = m;
    // the river: a band of water that follows its bed
    const R = this.riv, K = 5, P = [], V = [], I = []; for (let i = 0; i < R.length; i++) { const [x, z, y, b] = R[i], a = R[Math.max(0, i - 1)], c = R[Math.min(R.length - 1, i + 1)]; let dx = c[0] - a[0], dz = c[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const dir = c[2] < a[2] ? 1 : -1; for (let k = 0; k <= K; k++) { const e = (k / K * 2 - 1) * (b + 9), X = x - dz * e, Z = z + dx * e; P.push(X, y - 0.25, Z); V.push(dx * dir, dz * dir, Math.max(0.05, y - this.H(X, Z)), 1); if (i && k) { const o = i * (K + 1) + k; I.push(o, o - 1, o - K - 2, o, o - K - 2, o - K - 1); } } } const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); rg.setAttribute('rv', new T.Float32BufferAttribute(V, 4)); rg.setIndex(I); const rm = new T.Mesh(rg, this.wm); rm.renderOrder = 3; this.g.add(rm);
  }
  sky() {
    this.sm = mat({ depthWrite: false, side: T.BackSide, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.);gl_Position=p.xyww;}', fragmentShader: LIT + `varying vec3 d;
float dn(vec2 p,float c){float a=texture2D(tZ,p*.11+vec2(uT*.0006,0.)).r*.62+texture2D(tZ,p*.31+vec2(uT*.0009,.2)).b*.30+texture2D(tZ,p*1.3).g*.12+texture2D(tZ,p*3.7).g*.05;return smoothstep(c,c+.24,a);}
void main(){vec3 r=normalize(d);vec3 c=skyC(r);float m=max(dot(r,uSun),0.);c+=uSunC*(smoothstep(.99955,.99985,m)*9.+pow(m,900.)*.7);
if(r.y>.004){float s=1./(r.y+.055);vec2 p=r.xz*s+vec2(3.1,1.7);float a=dn(p,.60);if(a>.003){vec2 l=normalize(uSun.xz)*.05;float o=dn(p+l,.56)*.55+dn(p+l*2.6,.56)*.45;float b=exp(-o*1.9);vec3 cc=mix(uAmb*.85+uHor*.18,uSunC*.30+uGlo*.35,b)+uSunC*pow(m,14.)*.5*(1.-a*.7);a*=smoothstep(.004,.10,r.y);c=mix(c,cc,a*.94);}
vec2 q=r.xz/(r.y+.12);float ci=smoothstep(.50,.92,texture2D(tZ,q*vec2(.05,.22)+.4).r*.7+texture2D(tZ,q*vec2(.16,.6)).g*.35)*smoothstep(.02,.25,r.y);c+=(uSunC*.10+uHor*.10)*ci*.35;}
if(uNight>.6){vec3 g=r*220.;vec3 i=floor(g);float h=fract(sin(dot(i,vec3(12.9,78.2,37.7)))*43758.5);c+=step(.9975,h)*smoothstep(.5,.1,length(fract(g)-.5))*smoothstep(.1,.5,r.y)*.7*(1.-m);}
gl_FragColor=vec4(c,1.);}` }); const m = new T.Mesh(new T.SphereGeometry(1, 48, 32), this.sm); m.frustumCulled = false; m.renderOrder = 50; this.g.add(m);
  }
}
