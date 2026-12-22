import * as THREE from 'three';
import { xmasDecor, xmasTick, xmasClear } from './xmasmap.js';
import { surfaceMaterial, waterMaterial } from './textures.js';
import { DETAIL } from './detail.js';

import { MAPS } from './maps.js';
import { loadScene } from './scenemesh.js';
import { loadStage, stageEnv } from './stage.js';
import { S as SHAPES } from './stages.js';
export { MAPS };

// ---------------------------------------------------------------- textures / geometry
let gridTex = null;
function getGridTexture(renderer) {
  if (gridTex) return gridTex;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f4f4';
  g.fillRect(0, 0, 256, 256);
  const img = g.getImageData(0, 0, 256, 256);
  for (let i = 0; i < img.data.length; i += 4) { const n = (Math.random() * 14) | 0; img.data[i] -= n; img.data[i + 1] -= n; img.data[i + 2] -= n; }
  g.putImageData(img, 0, 0);
  g.fillStyle = 'rgba(0,0,0,0.13)';
  g.fillRect(0, 0, 256, 4); g.fillRect(0, 0, 4, 256);
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.fillRect(0, 4, 256, 2); g.fillRect(4, 0, 2, 256);
  gridTex = new THREE.CanvasTexture(c);
  gridTex.wrapS = gridTex.wrapT = THREE.RepeatWrapping;
  gridTex.colorSpace = THREE.SRGBColorSpace;
  gridTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return gridTex;
}

const TILE = 2;
const _c = new THREE.Color(), _a = new THREE.Vector3(), _b = new THREE.Vector3();

function rampT(r, x, z) {
  let t;
  if (r.dir === '+x') t = (x - r.minX) / (r.maxX - r.minX);
  else if (r.dir === '-x') t = (r.maxX - x) / (r.maxX - r.minX);
  else if (r.dir === '+z') t = (z - r.minZ) / (r.maxZ - r.minZ);
  else t = (r.maxZ - z) / (r.maxZ - r.minZ);
  return t < 0 ? 0 : t > 1 ? 1 : t;
}
export function rampHeight(r, x, z) { return r.minY + r.h * rampT(r, x, z); }

// a hull is an upright block over any outline without dents: turned walls, six-sided rocks, round towers
export function makeHull(a) {
  const P = [], E = []; for (let i = 2; i < a.length; i += 2) P.push([a[i], a[i + 1]]);
  const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]);
  for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l; E.push({ nx, nz, d: nx * p[0] + nz * p[1], x: p[0], z: p[1], dx: dx / l, dz: dz / l, l }); }
  return { E, minY: a[0], maxY: a[1], minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs), hull: true };
}
const _hd = { d: 0, nx: 0, nz: 0 };
// how far a point is from the outline (below 0 = inside) and which way is out
export function hullDist(h, x, z) {
  let s = -Infinity, e = null; for (const k of h.E) { const v = k.nx * x + k.nz * z - k.d; if (v > s) { s = v; e = k; } }
  if (s > 0) { // outside: the nearest point can be a corner
    let bd = Infinity; for (const k of h.E) { const t = Math.max(0, Math.min(k.l, (x - k.x) * k.dx + (z - k.z) * k.dz)), qx = x - k.x - k.dx * t, qz = z - k.z - k.dz * t, d = Math.hypot(qx, qz); if (d < bd) { bd = d; _hd.nx = d > 1e-6 ? qx / d : k.nx; _hd.nz = d > 1e-6 ? qz / d : k.nz; } }
    _hd.d = bd; return _hd;
  }
  _hd.d = s; _hd.nx = e.nx; _hd.nz = e.nz; return _hd;
}
const hullOver = (h, p, r, ht) => p.y + ht > h.minY && p.y < h.maxY && p.x + r > h.minX && p.x - r < h.maxX && p.z + r > h.minZ && p.z - r < h.maxZ && hullDist(h, p.x, p.z).d < r;

class GeoBuilder {
  constructor(tile = TILE) { this.tile = tile; this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; }
  quad(p, color, shade) {
    _a.set(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]);
    _b.set(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]);
    _a.cross(_b);
    if (_a.lengthSq() < 1e-10) {
      _a.set(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]);
      _b.set(p[3][0] - p[0][0], p[3][1] - p[0][1], p[3][2] - p[0][2]);
      _a.cross(_b);
    }
    if (_a.lengthSq() < 1e-10) return;
    _a.normalize();
    const ax = Math.abs(_a.x), ay = Math.abs(_a.y), az = Math.abs(_a.z);
    const base = this.pos.length / 3;
    // soft built-in shading: the bottom of every wall/prop side is darker (like light can't reach corners)
    let lo = Infinity, hi = -Infinity;
    if (shade && ay < 0.5) for (const q of p) { if (q[1] < lo) lo = q[1]; if (q[1] > hi) hi = q[1]; }
    const ht = hi - lo, dark = ht < 1.5 ? 0.7 : ht < 4 ? 0.76 : 0.84;
    for (const q of p) {
      this.pos.push(q[0], q[1], q[2]);
      this.nor.push(_a.x, _a.y, _a.z);
      const T = this.tile;
      if (ay >= ax && ay >= az) this.uv.push(q[0] / T, -q[2] / T);
      else if (ax >= az) this.uv.push((_a.x > 0 ? -q[2] : q[2]) / T, q[1] / T);
      else this.uv.push((_a.z > 0 ? q[0] : -q[0]) / T, q[1] / T);
      const s = shade && ay < 0.5 && q[1] <= lo + 0.001 ? dark : 1;
      this.col.push(color.r * s, color.g * s, color.b * s);
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  // block with 4 top heights: t00 (minX,minZ) t10 (maxX,minZ) t11 (maxX,maxZ) t01 (minX,maxZ)
  block(x0, x1, z0, z1, y0, t00, t10, t11, t01, hex) {
    _c.setHex(hex);
    const c = { r: _c.r, g: _c.g, b: _c.b };
    this.quad([[x0, t01, z1], [x1, t11, z1], [x1, t10, z0], [x0, t00, z0]], c, false);
    if (y0 > 0.01) this.quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], c, false);
    this.quad([[x0, y0, z1], [x1, y0, z1], [x1, t11, z1], [x0, t01, z1]], c, true);
    this.quad([[x1, y0, z0], [x0, y0, z0], [x0, t00, z0], [x1, t10, z0]], c, true);
    this.quad([[x1, y0, z1], [x1, y0, z0], [x1, t10, z0], [x1, t11, z1]], c, true);
    this.quad([[x0, y0, z0], [x0, y0, z1], [x0, t01, z1], [x0, t00, z0]], c, true);
  }
  prism(x, z, r0, r1, y0, y1, hex, sides = 6, rot = 0) {
    _c.setHex(hex);
    const c = { r: _c.r, g: _c.g, b: _c.b };
    const pts = [];
    for (let i = 0; i <= sides; i++) { const a = rot + (i / sides) * Math.PI * 2; pts.push([Math.cos(a), Math.sin(a)]); }
    const ct = [x, y1, z];
    for (let i = 0; i < sides; i++) {
      const [c0, s0] = pts[i], [c1, s1] = pts[i + 1];
      const b0 = [x + c0 * r0, y0, z + s0 * r0], b1 = [x + c1 * r0, y0, z + s1 * r0], t0 = [x + c0 * r1, y1, z + s0 * r1], t1 = [x + c1 * r1, y1, z + s1 * r1];
      this.quad(r1 > 0.001 ? [b1, b0, t0, t1] : [b1, b0, t0, t0], c, y0 < 0.01);
      if (r1 > 0.001) this.quad([ct, t1, t0, t0], c, false);
    }
  }
  box(b) { this.block(b.minX, b.maxX, b.minZ, b.maxZ, b.minY, b.maxY, b.maxY, b.maxY, b.maxY, b.c); }
  ramp(r) {
    const h = (x, z) => rampHeight(r, x, z);
    this.block(r.minX, r.maxX, r.minZ, r.maxZ, r.minY, h(r.minX, r.minZ), h(r.maxX, r.minZ), h(r.maxX, r.maxZ), h(r.minX, r.maxZ), r.c);
  }
  geometry() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    geo.setIndex(this.idx);
    geo.computeBoundingSphere();
    return geo;
  }
}

// dark-to-clear strips around a footprint
function aoRing(ao, b, y, w, a) {
  const x0 = b.minX, x1 = b.maxX, z0 = b.minZ, z1 = b.maxZ;
  const q = (p, al) => { for (const i of [0, 1, 2, 0, 2, 3]) { ao.pos.push(p[i][0], y, p[i][1]); ao.col.push(0, 0, 0, al[i]); } };
  q([[x0, z1], [x1, z1], [x1, z1 + w], [x0, z1 + w]], [a, a, 0, 0]);
  q([[x1, z0], [x0, z0], [x0, z0 - w], [x1, z0 - w]], [a, a, 0, 0]);
  q([[x1, z1], [x1, z0], [x1 + w, z0], [x1 + w, z1]], [a, a, 0, 0]);
  q([[x0, z0], [x0, z1], [x0 - w, z1], [x0 - w, z0]], [a, a, 0, 0]);
  q([[x1, z1], [x1 + w, z1], [x1 + w, z1 + w], [x1, z1 + w]], [a, 0, 0, 0]);
  q([[x0, z1], [x0, z1 + w], [x0 - w, z1 + w], [x0 - w, z1]], [a, 0, 0, 0]);
  q([[x1, z0], [x1, z0 - w], [x1 + w, z0 - w], [x1 + w, z0]], [a, 0, 0, 0]);
  q([[x0, z0], [x0 - w, z0], [x0 - w, z0 - w], [x0, z0 - w]], [a, 0, 0, 0]);
}
let logoMat = null;
function logoMaterial() {
  if (!logoMat) {
    const t = new THREE.TextureLoader().load('assets/brand/ad.png');
    t.colorSpace = THREE.SRGBColorSpace;
    logoMat = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -3 });
  }
  return logoMat;
}
const B4 = (x, z, w, d, h, y) => ({ x, z, w, d, h, y, c: 0x888888, hidden: true });
const toAABB = (b) => ({ minX: b.x - b.w / 2, maxX: b.x + b.w / 2, minY: b.y, maxY: b.y + b.h, minZ: b.z - b.d / 2, maxZ: b.z + b.d / 2, c: b.c, bounce: !!b.bounce, h: b.h, dir: b.dir });

function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(0x3d8ff0) }, bottom: { value: new THREE.Color(0xcde8ff) }, sunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3).normalize() },
      sunColor: { value: new THREE.Color(0xfff2d0) }, cloudColor: { value: new THREE.Color(0xffffff) }, clouds: { value: 0.6 }, time: { value: 0 }, sunSize: { value: 1 },
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }',
    fragmentShader: `uniform vec3 top; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunColor; uniform vec3 cloudColor; uniform float clouds; uniform float time; uniform float sunSize; varying vec3 vP;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
void main(){
  vec3 d = normalize(vP);
  float h = clamp(d.y * 1.6 + 0.15, 0.0, 1.0);
  vec3 col = mix(bottom, top, pow(h, 0.8));
  float s = max(dot(d, sunDir), 0.0);
  col += sunColor * (smoothstep(0.9994 - 0.0008 * sunSize, 0.9998, s) * 3.0 + pow(s, 14.0) * 0.28 + pow(s, 3.0) * 0.08);
  if (clouds > 0.0 && d.y > 0.0) {
    vec2 uv = d.xz / (d.y + 0.12) * 0.9 + vec2(time * 0.006, time * 0.002);
    float n = fbm(uv);
    float c = smoothstep(0.62 - clouds * 0.22, 0.85, n) * smoothstep(0.0, 0.18, d.y);
    vec3 cc = cloudColor * (0.82 + 0.18 * fbm(uv * 2.0 + 3.0)) + sunColor * pow(s, 6.0) * 0.25;
    col = mix(col, cc, c * 0.92);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`,
  });
}

// ---------------------------------------------------------------- world
export class World {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.boxes = []; this.ramps = []; this.rayBoxes = []; this.hulls = []; this.stage = null;
    this.def = null; this.mapId = null; this.quality = 'high';
    this.hemi = new THREE.HemisphereLight(0xdfefff, 0x6b6250, 1.15);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.6);
    this.sun.position.set(18, 40, 14);
    this.sun.target.position.set(0, 0, 0);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    scene.add(this.hemi, this.sun, this.sun.target);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), skyMaterial());
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -1;
    scene.add(this.sky);
    const sp = [];
    for (let i = 0; i < 700; i++) {
      const u = Math.random() * Math.PI * 2, v = Math.random() * 0.9 + 0.08;
      sp.push(Math.cos(u) * Math.cos(v) * 380, Math.sin(v) * 380, Math.sin(u) * Math.cos(v) * 380);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 }));
    this.stars.frustumCulled = false;
    this.stars.visible = false;
    scene.add(this.stars);
  }

  // the real sky of this map (and its ground colour) is what shiny things mirror, so metal, glass and wet spots look right
  makeEnv(def) {
    if (def.indoor || !this.renderer) { this.scene.environment = this.roomEnv; this.scene.environmentIntensity = def.env ?? 0.27; }
    else {
      this.pm ||= new THREE.PMREMGenerator(this.renderer);
      const es = new THREE.Scene(), gm = new THREE.MeshBasicMaterial({ color: def.floor, side: THREE.DoubleSide }), gr = new THREE.Mesh(new THREE.CircleGeometry(300, 32), gm);
      gm.color.multiplyScalar(def.stars ? 1.2 : 0.8);
      gr.rotation.x = -Math.PI / 2; gr.position.y = -6;
      const sky = new THREE.Mesh(this.sky.geometry, this.sky.material);
      es.add(sky, gr);
      const old = this.envRT;
      this.envRT = this.pm.fromScene(es, 0.015, 0.1, 900);
      if (old) old.dispose();
      gr.geometry.dispose(); gm.dispose();
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = def.stars ? 2.8 : 0.66;
    }
    if (this.onEnv) this.onEnv(this.scene.environment, def);
  }
  setShadows(quality) {
    this.quality = quality;
    DETAIL.value = quality === 'low' ? 0 : 1;
    this.renderer.shadowMap.enabled = quality !== 'low';
    // High: shadows redrawn every frame (players cast them too). Medium: the map's shadows are drawn once = much faster
    this.renderer.shadowMap.autoUpdate = quality === 'high';
    this.renderer.shadowMap.needsUpdate = true;
    this.sun.castShadow = quality !== 'low' && !(this.def && this.def.light && this.def.light.shadows === false);
    this.sun.shadow.radius = quality === 'high' ? 3 : 2;
    const size = quality === 'high' ? 2048 : 1024;
    if (this.sun.shadow.mapSize.x !== size) {
      this.sun.shadow.mapSize.set(size, size);
      if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    }
    this.scene.traverse((o) => { if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; });
  }

  load(id) {
    if (this.mapId === id) return;
    this.mapId = id;
    const def = (this.def = MAPS[id]);
    const SH = def.stage && !def.stageOff ? SHAPES[def.stage] : null; // a finished map from Blender: its shapes come with it
    if (SH && !def.boxesS) { def.boxesS = SH.boxes.map(([x, z, w, d, h, y, f]) => ({ ...B4(x, z, w, d, h, y), bounce: f === 'b' })); def.rampsS = SH.ramps.map(([x, z, w, d, h, y, dir]) => ({ ...B4(x, z, w, d, h, y), dir })); def.hullsS = SH.hulls.map(makeHull); }
    this.hulls = SH ? def.hullsS : []; this.pwHulls = false;
    if (this.stage) { this.group.remove(this.stage); this.stage = null; }
    for (const m of this.meshes || []) { this.group.remove(m); m.geometry.dispose(); }
    this.meshes = [];
    const S = SH ? 1 : def.scale || 1;
    const sc = (b) => ({ ...b, x: b.x * S, z: b.z * S, w: b.w * S, d: b.d * S });
    const W = def.W * S, D = def.D * S, H = def.wallH, T = 2;
    this.W = W; this.D = D;
    const fl = { m: def.floorM }, wl = { m: def.wallM, ...(def.hideShell ? { hidden: true } : {}) }; // hideShell: a finished model draws the walls
    const raw = [
      { minX: -W / 2 - (def.floorExt || 6), maxX: W / 2 + (def.floorExt || 6), minY: -1, maxY: 0, minZ: -D / 2 - (def.floorExt || 6), maxZ: D / 2 + (def.floorExt || 6), c: def.floor, ...fl },
      { minX: -W / 2 - T, maxX: W / 2 + T, minY: 0, maxY: H, minZ: -D / 2 - T, maxZ: -D / 2, c: def.wall, ...wl },
      { minX: -W / 2 - T, maxX: W / 2 + T, minY: 0, maxY: H, minZ: D / 2, maxZ: D / 2 + T, c: def.wall, ...wl },
      { minX: -W / 2 - T, maxX: -W / 2, minY: 0, maxY: H, minZ: -D / 2, maxZ: D / 2, c: def.wall, ...wl },
      { minX: W / 2, maxX: W / 2 + T, minY: 0, maxY: H, minZ: -D / 2, maxZ: D / 2, c: def.wall, ...wl },
    ];
    if (def.round && SH) raw.length = 1;
    else if (!def.indoor) {
      const tc = 0xf2f2f2, e = 0.2, m = 'concrete';
      raw.push(
        { minX: -W / 2 - T - e, maxX: W / 2 + T + e, minY: H, maxY: H + 0.4, minZ: -D / 2 - T - e, maxZ: -D / 2 + e, c: tc, m },
        { minX: -W / 2 - T - e, maxX: W / 2 + T + e, minY: H, maxY: H + 0.4, minZ: D / 2 - e, maxZ: D / 2 + T + e, c: tc, m },
        { minX: -W / 2 - T - e, maxX: -W / 2 + e, minY: H, maxY: H + 0.4, minZ: -D / 2, maxZ: D / 2, c: tc, m },
        { minX: W / 2 - e, maxX: W / 2 + T + e, minY: H, maxY: H + 0.4, minZ: -D / 2, maxZ: D / 2, c: tc, m },
      );
    }
    const matOf = (b) => b.m || (def.mat && def.mat[b.c]) || def.propM || 'plastic';
    const full = !!def.model || !!SH; // a finished Blender model draws the whole map: the boxes are only for walking and shooting
    if (full) for (const b of raw) b.hidden = true;
    for (const b of SH ? def.boxesS : def.boxes) raw.push({ ...toAABB(sc(b)), m: matOf(b), hidden: full || !!b.hidden });
    const prisms = ((!SH && def.prisms) || []).map((p) => ({ ...p, x: p.x * S, z: p.z * S }));
    for (const p of prisms) { const h = p.r * 0.82; raw.push({ minX: p.x - h, maxX: p.x + h, minY: p.y, maxY: p.y + p.h, minZ: p.z - h, maxZ: p.z + h, c: p.c, m: matOf(p), hidden: true }); }
    this.boxes = raw;
    this.ramps = ((SH ? def.rampsS : def.ramps) || []).map((r) => ({ ...toAABB(sc(r)), m: matOf(r) }));
    this.rayBoxes = [...raw];
    for (const r of this.ramps) {
      const N = 6, alongX = r.dir === '+x' || r.dir === '-x';
      for (let i = 0; i < N; i++) {
        const a = i / N, b = (i + 1) / N, s = { ...r };
        if (alongX) { s.minX = r.minX + (r.maxX - r.minX) * a; s.maxX = r.minX + (r.maxX - r.minX) * b; }
        else { s.minZ = r.minZ + (r.maxZ - r.minZ) * a; s.maxZ = r.minZ + (r.maxZ - r.minZ) * b; }
        s.maxY = rampHeight(r, (s.minX + s.maxX) / 2, (s.minZ + s.maxZ) / 2);
        this.rayBoxes.push(s);
      }
    }
    // one geometry per surface material
    const builders = {};
    // far-away scenery goes in its own meshes that skip the shadow pass (much faster)
    const gbFor = (m, far) => (builders[far ? m + '|far' : m] ||= new GeoBuilder(surfaceMaterial(m, this.renderer).userData.tile));
    for (const b of raw) if (!b.hidden) gbFor(b.m).box(b);
    if (!full) for (const p of [...prisms, ...(def.decoPrisms || []).map((q) => ({ ...q, x: q.x * S, z: q.z * S }))]) gbFor(matOf(p), p.far).prism(p.x, p.z, p.r, p.r1, p.y, p.y + p.h, p.c, p.sides, p.rot || 0);
    if (!full) for (const r of this.ramps) gbFor(r.m).ramp(r);
    if (!full) for (const d of def.deco || []) { const a = toAABB(sc(d)); a.m = matOf(d); gbFor(a.m, d.far).box(a); }
    const sz = def.spawnZ * S, py = def.spawnY ?? (def.water ? 0.4 : 0);
    if (!full) {
      gbFor('plastic').box({ minX: -5, maxX: 5, minY: py, maxY: py + 0.02, minZ: sz + 1.2, maxZ: sz + 1.7, c: 0x2f8fea });
      gbFor('plastic').box({ minX: -5, maxX: 5, minY: py, maxY: py + 0.02, minZ: -sz - 1.7, maxZ: -sz - 1.2, c: 0xe33b3b });
    }
    for (const [key, gb] of Object.entries(builders)) {
      const far = key.endsWith('|far'), m = far ? key.slice(0, -4) : key;
      const mesh = new THREE.Mesh(gb.geometry(), surfaceMaterial(m, this.renderer));
      mesh.castShadow = !far;
      mesh.receiveShadow = !far;
      this.group.add(mesh);
      this.meshes.push(mesh);
    }
    // soft contact shadows (ambient occlusion) where objects meet the ground
    const ao = { pos: [], col: [] };
    if (!SH) for (const b of raw) {
      if (b.minY < -0.5 || b.maxY - b.minY < 0.3 || (b.hidden && b.maxY - b.minY > 1.5 && def.lava)) continue;
      let y = null;
      if (Math.abs(b.minY) < 0.01) y = 0.015;
      else for (const s2 of raw) if (s2 !== b && Math.abs(s2.maxY - b.minY) < 0.01 && s2.minX < b.maxX && s2.maxX > b.minX && s2.minZ < b.maxZ && s2.maxZ > b.minZ) { y = b.minY + 0.015; break; }
      if (y !== null) aoRing(ao, b, y, Math.min(1.2, 0.35 + (b.maxY - b.minY) * 0.2), def.indoor ? 0.38 : 0.5);
    }
    if (!SH) for (const r of this.ramps) aoRing(ao, r, 0.015, 0.5, 0.35);
    if (ao.pos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(ao.pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(ao.col, 4));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.renderOrder = 1;
      this.group.add(m);
      this.meshes.push(m);
    }
    if (this.model) { this.group.remove(this.model); this.model = null; }
    if (SH) {
      const want = id, D0 = def;
      loadStage(def.stage, SH, { shade: def.shade, tick: def.tick }).then((g) => {
        if (this.mapId !== want) return;
        this.stage = g; this.group.add(g); if (g.userData.layers.xmas) g.userData.layers.xmas.visible = typeof window === 'undefined' || window.XMAS !== false;
        if (def.envAt) { try { this.stageEnv = D0.envTex ||= stageEnv(g, this.renderer, def.envAt, def.openSky === false ? null : this.sky); this.scene.environment = this.stageEnv; this.scene.environmentIntensity = def.envK ?? 1; if (this.onEnv) this.onEnv(this.stageEnv, def); } catch (e) { console.warn('env', e); } }
        if (this.onStage) this.onStage(id, g);
      }).catch((e) => { console.warn('map model did not load, using the simple one', e); if (this.mapId === want && def.boxes) { if (def.old) Object.assign(def, def.old); def.stageOff = true; this.mapId = null; this.load(want); } });
    } else if (full) {
      const want = id;
      loadScene(def.model, def.modelV).then((g) => {
        if (this.mapId !== want || !g) return;
        for (const m of g.children) m.castShadow = !m.material.userData.light;
        this.model = g; this.group.add(g);
      }).catch(() => {});
    }
    if (!full && def.glow && def.glow.length) {
      const g2 = new GeoBuilder();
      for (const g of def.glow) g2.box(toAABB(sc(g)));
      const gm = new THREE.Mesh(g2.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true }));
      this.group.add(gm);
      this.meshes.push(gm);
    }
    this.water = null;
    if (!SH && (def.water || def.ocean)) {
      const big = def.ocean ? 700 : 0;
      this.water = new THREE.Mesh(new THREE.PlaneGeometry(W + big, D + big), waterMaterial(this.renderer));
      if (big) this.water.material.normalMap.repeat.set(60, 60);
      this.water.rotation.x = -Math.PI / 2;
      this.water.position.y = def.water ? 0.16 : -0.35;
      this.water.receiveShadow = true;
      this.water.renderOrder = 2;
      this.group.add(this.water);
      this.meshes.push(this.water);
    }
    for (const lg of (!SH && def.logos) || []) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(lg.w * 0.8, lg.w * 0.42), logoMaterial());
      m.position.set(lg.x * S, lg.y, lg.z * S);
      m.rotation.y = lg.ry || 0;
      this.group.add(m);
      this.meshes.push(m);
    }
    const L = def.light || {};
    if (def.sunPos) this.sun.position.set(...def.sunPos); else this.sun.position.set(18, 40, 14);
    const u = this.sky.material.uniforms;
    u.top.value.setHex(def.sky[0]);
    u.bottom.value.setHex(def.sky[1]);
    u.sunColor.value.setHex(def.stars ? 0xdfe8ff : 0xfff0c8);
    u.cloudColor.value.setHex(def.cloudColor || 0xffffff);
    u.clouds.value = def.clouds || 0;
    u.sunSize.value = def.stars ? 2.5 : 1;
    u.sunDir.value.copy(this.sun.position).normalize();
    this.sun.color.setHex(def.sun);
    this.sun.intensity = L.sun ?? 2.6;
    this.hemi.intensity = (L.hemi ?? 1.15) * (def.indoor ? 0.8 : def.stars ? 2 : 0.6);
    this.hemi.color.setHex(L.sky ?? 0xdfefff);
    this.hemi.groundColor.setHex(L.ground ?? 0x6b6250);
    this.makeEnv(def);
    const fog = L.fog || [def.sky[1], 80, 260];
    this.scene.fog = new THREE.Fog(fog[0], fog[1], fog[2]);
    this.stars.visible = !!def.stars;
    const cam = this.sun.shadow.camera, ext = Math.hypot(W, D) / 2 + 3;
    cam.left = -ext; cam.right = ext; cam.top = ext; cam.bottom = -ext; cam.near = 1; cam.far = 150;
    cam.updateProjectionMatrix();
    this.setShadows(this.quality);
    this.spawns = {
      A: [0, -3, 3].map((x) => ({ x, y: py, z: sz, yaw: 0 })),
      B: [0, 3, -3].map((x) => ({ x, y: py, z: -sz, yaw: Math.PI })),
    };
    this.buildNav();
    if (!SH) xmasDecor(this); else xmasClear(this);
    this.renderer.shadowMap.needsUpdate = true;
  }
  update(dt) {
    this.sky.material.uniforms.time.value += dt;
    xmasTick(this, dt);
    if (this.stage) this.stage.userData.tick(dt);
    if (this.def && this.def.lava) { const lm = surfaceMaterial('lava', this.renderer); lm.map.offset.x += dt * 0.015; lm.map.offset.y += dt * 0.01; }
    if (this.water) { const nm = this.water.material.normalMap; nm.offset.x += dt * 0.02; nm.offset.y += dt * 0.012; }
  }

  raycast(o, d, maxT) {
    let best = maxT, bn = -1, bs = 0;
    const ix = 1 / (d.x || 1e-9), iy = 1 / (d.y || 1e-9), iz = 1 / (d.z || 1e-9);
    const list = this.rayBoxes;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      let t1 = (b.minX - o.x) * ix, t2 = (b.maxX - o.x) * ix;
      let tmin = Math.min(t1, t2), tmax = Math.max(t1, t2), ax = 0, sg = t1 < t2 ? -1 : 1;
      t1 = (b.minY - o.y) * iy; t2 = (b.maxY - o.y) * iy;
      let a = Math.min(t1, t2);
      if (a > tmin) { tmin = a; ax = 1; sg = t1 < t2 ? -1 : 1; }
      tmax = Math.min(tmax, Math.max(t1, t2));
      t1 = (b.minZ - o.z) * iz; t2 = (b.maxZ - o.z) * iz;
      a = Math.min(t1, t2);
      if (a > tmin) { tmin = a; ax = 2; sg = t1 < t2 ? -1 : 1; }
      tmax = Math.min(tmax, Math.max(t1, t2));
      if (tmax < tmin || tmax < 0 || tmin < 0 || tmin >= best) continue;
      best = tmin; bn = ax; bs = sg;
    }
    let hn = null;
    for (const h of this.hulls) {
      let t0 = 0, t1 = best, nx = 0, ny = 0, nz = 0, miss = false;
      if (Math.abs(d.y) < 1e-9) { if (o.y < h.minY || o.y > h.maxY) continue; }
      else { const a = (h.minY - o.y) / d.y, b = (h.maxY - o.y) / d.y, lo = Math.min(a, b), hi = Math.max(a, b); if (lo > t0) { t0 = lo; ny = a < b ? -1 : 1; } if (hi < t1) t1 = hi; }
      if (t0 > t1) continue;
      for (const k of h.E) {
        const vn = k.nx * d.x + k.nz * d.z, ds = k.d - k.nx * o.x - k.nz * o.z;
        if (Math.abs(vn) < 1e-9) { if (ds < 0) { miss = true; break; } continue; }
        const t = ds / vn; if (vn < 0) { if (t > t0) { t0 = t; nx = k.nx; nz = k.nz; ny = 0; } } else if (t < t1) t1 = t;
        if (t0 > t1) { miss = true; break; }
      }
      if (miss || t0 <= 0 || t0 >= best) continue;
      best = t0; hn = { t: t0, nx, ny, nz };
    }
    if (hn) return hn;
    if (bn < 0) return null;
    return { t: best, nx: bn === 0 ? bs : 0, ny: bn === 1 ? bs : 0, nz: bn === 2 ? bs : 0 };
  }
  // is this small thing inside a turned or round wall?
  hullHit(p, r) { for (const h of this.hulls) if (p.y + r > h.minY && p.y - r < h.maxY && p.x + r > h.minX && p.x - r < h.maxX && p.z + r > h.minZ && p.z - r < h.maxZ && hullDist(h, p.x, p.z).d < r) return true; return false; }
  clear(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, len = Math.hypot(dx, dy, dz);
    if (len < 1e-4) return true;
    _d.set(dx / len, dy / len, dz / len);
    return !this.raycast(a, _d, len);
  }

  // navigation grid, 0.5 m cells
  buildNav() {
    const def = this.def, CS = 0.5;
    this.cs = CS;
    this.nx = Math.round(this.W / CS); this.nz = Math.round(this.D / CS);
    this.ox = -this.W / 2; this.oz = -this.D / 2;
    const n = this.nx * this.nz, m = 0.42;
    this.blocked = new Uint8Array(n); this.hgt = null;
    if (def.stage && !def.stageOff) { this.navHeights(n, m); this.g = new Float32Array(n); this.f = new Float32Array(n); this.came = new Int32Array(n); this.state = new Uint8Array(n); this.heap = new Int32Array(n * 8); return; }
    const solids = [...this.boxes.filter((b) => b.maxY > 0.05 && b.minY <= 1.0 && !b.bounce && b.maxY - b.minY > 0.5), ...this.ramps];
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      const x0 = this.ox + i * CS, z0 = this.oz + j * CS;
      let bl = i === 0 || j === 0 || i === this.nx - 1 || j === this.nz - 1 || (def.round && Math.hypot(x0 + CS / 2, z0 + CS / 2) > def.round - 0.9);
      if (!bl) for (const b of solids) if (x0 + CS + m > b.minX && x0 - m < b.maxX && z0 + CS + m > b.minZ && z0 - m < b.maxZ) { bl = true; break; }
      if (!bl) for (const h of this.hulls) if (h.maxY > 0.5 && h.minY <= 1.0 && x0 + CS + m > h.minX && x0 - m < h.maxX && z0 + CS + m > h.minZ && z0 - m < h.maxZ && hullDist(h, x0 + CS / 2, z0 + CS / 2).d < m + CS * 0.4) { bl = true; break; }
      if (!bl && def.lava && !SHAPES[def.stage]) {
        const cx = x0 + CS / 2, cz = z0 + CS / 2;
        bl = !this.boxes.some((b) => b.maxY > 0.05 && b.maxY <= 0.5 && cx > b.minX + 0.3 && cx < b.maxX - 0.3 && cz > b.minZ + 0.3 && cz < b.maxZ - 0.3);
      }
      this.blocked[j * this.nx + i] = bl ? 1 : 0;
    }
    this.g = new Float32Array(n); this.f = new Float32Array(n); this.came = new Int32Array(n); this.state = new Uint8Array(n); this.heap = new Int32Array(n * 8);
  }
  // finished maps: every cell knows how high its ground is, so bots use steps, ramps and low blocks
  navHeights(n, m) {
    const CS = this.cs, def = this.def, H = (this.hgt = new Float32Array(n)), nx = this.nx, nz = this.nz, S = this.boxes.filter((b) => b.maxY > 0.02), all = [...S, ...this.hulls], C = [], N2 = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { C.push(null); N2.push(null); }
    const put = (L, b, e) => { const i0 = Math.max(0, Math.floor((b.minX - e - this.ox) / CS)), i1 = Math.min(nx - 1, Math.floor((b.maxX + e - this.ox) / CS)), j0 = Math.max(0, Math.floor((b.minZ - e - this.oz) / CS)), j1 = Math.min(nz - 1, Math.floor((b.maxZ + e - this.oz) / CS)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) (L[j * nx + i] ||= []).push(b); };
    for (const b of all) { put(C, b, 0); put(N2, b, m); }
    const near = (b, x, z) => { if (b.hull) return hullDist(b, x, z).d < m - 0.04; const qx = Math.max(b.minX, Math.min(b.maxX, x)), qz = Math.max(b.minZ, Math.min(b.maxZ, z)); return (x - qx) ** 2 + (z - qz) ** 2 < (m - 0.04) ** 2; };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, x = this.ox + (i + 0.5) * CS, z = this.oz + (j + 0.5) * CS; let bl = i === 0 || j === 0 || i === nx - 1 || j === nz - 1 || (def.round && Math.hypot(x, z) > def.round - 0.9);
      if (!bl) {
        const ys = def.lava ? [] : [0]; for (const b of C[k] || []) if (!b.bounce && (b.hull ? hullDist(b, x, z).d <= 0 : x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ)) ys.push(b.maxY);
        for (const r of this.ramps) if (x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ) ys.push(rampHeight(r, x, z));
        ys.sort((a, b) => a - b); bl = true;
        for (const y of ys) if (!(N2[k] || []).some((b) => b.minY < y + 1.9 && b.maxY > y + 0.5 && near(b, x, z)) && !this.ramps.some((r) => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ && rampHeight(r, x, z) > y + 0.3 && r.minY < y + 1.9)) { H[k] = y; bl = false; break; }
      }
      this.blocked[k] = bl ? 1 : 0;
    }
  }
  // can you walk from one cell into the next? up a step, or down a drop
  stepOk(a, b) { if (!this.hgt) return true; const d = this.hgt[b] - this.hgt[a]; return d < 0.62 && d > -3.2; }
  cellOf(x, z) {
    const i = Math.floor((x - this.ox) / this.cs), j = Math.floor((z - this.oz) / this.cs);
    if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) return -1;
    return j * this.nx + i;
  }
  walkable(x, z) { const c = this.cellOf(x, z); return c >= 0 && !this.blocked[c]; }
  // a random open spot on the map (bots walk around to look for players)
  randomPoint() {
    for (let i = 0; i < 40; i++) {
      const x = this.ox + 2 + Math.random() * (this.W - 4), z = this.oz + 2 + Math.random() * (this.D - 4);
      if (this.walkable(x, z)) return { x, z };
    }
    return { x: 0, z: 0 };
  }
  nearestFree(c) {
    if (c < 0) return -1;
    if (!this.blocked[c]) return c;
    const ci = c % this.nx, cj = (c / this.nx) | 0;
    for (let r = 1; r < 14; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.abs(di) !== r && Math.abs(dj) !== r) continue;
      const i = ci + di, j = cj + dj;
      if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) continue;
      const k = j * this.nx + i;
      if (!this.blocked[k]) return k;
    }
    return -1;
  }
  lineWalkable(ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az, steps = Math.ceil(Math.hypot(dx, dz) / 0.25);
    let prev = this.cellOf(ax, az);
    for (let s = 1; s <= steps; s++) { const t = s / steps, c = this.cellOf(ax + dx * t, az + dz * t); if (c < 0 || this.blocked[c] || (prev >= 0 && c !== prev && !this.stepOk(prev, c))) return false; prev = c; }
    return true;
  }
  findPath(sx, sz, tx, tz) {
    const s = this.nearestFree(this.cellOf(sx, sz)), goal = this.nearestFree(this.cellOf(tx, tz));
    if (s < 0 || goal < 0) return null;
    const nx = this.nx, g = this.g, f = this.f, came = this.came, st = this.state, heap = this.heap, CS = this.cs;
    st.fill(0);
    const gi = goal % nx, gj = (goal / nx) | 0;
    const h = (k) => { const di = Math.abs((k % nx) - gi), dj = Math.abs(((k / nx) | 0) - gj); return Math.max(di, dj) + 0.414 * Math.min(di, dj); };
    let hs = 0;
    const push = (k) => { let i = hs++; heap[i] = k; while (i > 0) { const p = (i - 1) >> 1; if (f[heap[p]] <= f[heap[i]]) break; const t = heap[p]; heap[p] = heap[i]; heap[i] = t; i = p; } };
    const pop = () => {
      const top = heap[0]; heap[0] = heap[--hs]; let i = 0;
      for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < hs && f[heap[l]] < f[heap[m]]) m = l; if (r < hs && f[heap[r]] < f[heap[m]]) m = r; if (m === i) break; const t = heap[m]; heap[m] = heap[i]; heap[i] = t; i = m; }
      return top;
    };
    g[s] = 0; f[s] = h(s); came[s] = -1; st[s] = 1; push(s);
    let found = false, iter = 0;
    while (hs > 0 && iter++ < 25000) {
      const k = pop();
      if (st[k] === 2) continue;
      st[k] = 2;
      if (k === goal) { found = true; break; }
      const ki = k % nx, kj = (k / nx) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const i = ki + di, j = kj + dj;
        if (i < 0 || j < 0 || i >= nx || j >= this.nz) continue;
        const nk = j * nx + i;
        if (this.blocked[nk] || st[nk] === 2) continue;
        if (di && dj && (this.blocked[kj * nx + i] || this.blocked[j * nx + ki])) continue;
        if (this.hgt && !this.stepOk(k, nk)) continue;
        const ng = g[k] + (di && dj ? 1.414 : 1);
        if (st[nk] === 1 && ng >= g[nk]) continue;
        g[nk] = ng; f[nk] = ng + h(nk); came[nk] = k; st[nk] = 1;
        if (hs < heap.length - 1) push(nk);
      }
    }
    if (!found) return null;
    const cells = [];
    for (let k = goal; k !== -1; k = came[k]) cells.push(k);
    cells.reverse();
    const pts = cells.map((k) => ({ x: this.ox + ((k % nx) + 0.5) * CS, z: this.oz + (((k / nx) | 0) + 0.5) * CS }));
    if (this.walkable(tx, tz)) pts[pts.length - 1] = { x: tx, z: tz };
    const out = [];
    let cur = { x: sx, z: sz }, i = 0;
    while (i < pts.length) {
      let far = i;
      for (let k = Math.min(pts.length - 1, i + 60); k > i; k--) if (this.lineWalkable(cur.x, cur.z, pts[k].x, pts[k].z)) { far = k; break; }
      out.push(pts[far]); cur = pts[far]; i = far + 1;
    }
    return out;
  }
}
const _d = new THREE.Vector3();

// ---------------------------------------------------------------- character physics
export const GRAVITY = 26;
const STEP = 0.45, RAMP_STEP = 0.75;
function overlaps(b, p, r, h) {
  return p.x + r > b.minX && p.x - r < b.maxX && p.z + r > b.minZ && p.z - r < b.maxZ && p.y + h > b.minY && p.y < b.maxY;
}
function canStand(world, p, r, h, y) {
  const q = { x: p.x, y: y + 0.001, z: p.z };
  for (const b of world.boxes) if (overlaps(b, q, r - 0.02, h)) return false;
  for (const b of world.hulls) if (hullOver(b, q, r - 0.02, h)) return false;
  return true;
}
function rampBlocks(rp, p, r, h) {
  const cx = Math.max(rp.minX, Math.min(p.x, rp.maxX)), cz = Math.max(rp.minZ, Math.min(p.z, rp.maxZ));
  if ((p.x - cx) ** 2 + (p.z - cz) ** 2 >= r * r * 0.8) return false;
  return p.y + h > rp.minY && p.y < rampHeight(rp, cx, cz) - RAMP_STEP;
}
function axisMove(c, world, k, dt, grounded) {
  const p = c.pos, v = c.vel, r = c.radius, h = c.curHeight || c.height;
  const mn = k === 'x' ? 'minX' : 'minZ', mx = k === 'x' ? 'maxX' : 'maxZ';
  const prev = p[k];
  p[k] += v[k] * dt;
  for (const b of world.boxes) {
    if (!overlaps(b, p, r, h)) continue;
    const step = b.maxY - p.y;
    if (grounded && step > 0 && step <= STEP && canStand(world, p, r, h, b.maxY)) { p.y = b.maxY; c.stepped = (c.stepped || 0) + step; continue; }
    if (v[k] > 0) p[k] = b[mn] - r - 1e-4; else if (v[k] < 0) p[k] = b[mx] + r + 1e-4;
    else p[k] = p[k] < (b[mn] + b[mx]) / 2 ? b[mn] - r - 1e-4 : b[mx] + r + 1e-4;
    v[k] = 0;
  }
  for (const rp of world.ramps) if (rampBlocks(rp, p, r, h)) { p[k] = prev; v[k] = 0; break; }
}
// slide along turned and round walls, or step up on low ones
function hullMove(c, world, grounded) {
  const p = c.pos, v = c.vel, r = c.radius, h = c.curHeight || c.height;
  for (let it = 0; it < 2; it++) for (const b of world.hulls) {
    if (!hullOver(b, p, r, h)) continue;
    const step = b.maxY - p.y, d = _hd.d, nx = _hd.nx, nz = _hd.nz;
    if (step < 0.02) continue;
    if (grounded && step <= STEP && canStand(world, p, r, h, b.maxY)) { p.y = b.maxY; c.stepped = (c.stepped || 0) + step; continue; }
    p.x += nx * (r - d + 1e-4); p.z += nz * (r - d + 1e-4); const vn = v.x * nx + v.z * nz; if (vn < 0) { v.x -= nx * vn; v.z -= nz * vn; }
  }
}
// invisible barrier: nobody can leave the map (over the walls) or fly into the sky
export function moveBody(c, world, dt) {
  moveBodyRaw(c, world, dt);
  const r = c.radius || 0.4, hx = world.W / 2 - r - 0.05, hz = world.D / 2 - r - 0.05;
  if (c.pos.x > hx) { c.pos.x = hx; if (c.vel.x > 0) c.vel.x = 0; } else if (c.pos.x < -hx) { c.pos.x = -hx; if (c.vel.x < 0) c.vel.x = 0; }
  if (c.pos.z > hz) { c.pos.z = hz; if (c.vel.z > 0) c.vel.z = 0; } else if (c.pos.z < -hz) { c.pos.z = -hz; if (c.vel.z < 0) c.vel.z = 0; }
  const R = world.def && world.def.round; // round maps: a soft ring instead of four walls
  if (R) { const d = Math.hypot(c.pos.x, c.pos.z), m = R - r; if (d > m) { const nx = c.pos.x / d, nz = c.pos.z / d, o = c.vel.x * nx + c.vel.z * nz; c.pos.x = nx * m; c.pos.z = nz * m; if (o > 0) { c.vel.x -= nx * o; c.vel.z -= nz * o; } } }
  const top = (world.def && world.def.wallH ? world.def.wallH : 10) + 10;
  if (c.pos.y > top) { c.pos.y = top; if (c.vel.y > 0) c.vel.y = 0; }
  if (c.pos.y < -20) { c.pos.y = 2; c.vel.set(0, 0, 0); }
}
function moveBodyRaw(c, world, dt) {
  const p = c.pos, v = c.vel, r = c.radius, h = c.curHeight || c.height;
  const grounded = c.onGround;
  c.groundBox = null;
  axisMove(c, world, 'x', dt, grounded);
  axisMove(c, world, 'z', dt, grounded);
  if (world.hulls.length) hullMove(c, world, grounded);
  v.y -= GRAVITY * dt;
  if (v.y < -40) v.y = -40;
  p.y += v.y * dt;
  c.onGround = false;
  for (const b of world.boxes) {
    if (!overlaps(b, p, r, h)) continue;
    if (v.y <= 0) { p.y = b.maxY; c.onGround = true; c.groundBox = b; }
    else p.y = b.minY - h - 1e-4;
    v.y = 0;
  }
  for (const b of world.hulls) {
    if (!hullOver(b, p, r - 0.01, h)) continue;
    if (v.y <= 0 && b.maxY - p.y < 0.9) { p.y = b.maxY; c.onGround = true; c.groundBox = b; v.y = 0; } else if (v.y > 0 && p.y + h - b.minY < 0.9) { p.y = b.minY - h - 1e-4; v.y = 0; }
  }
  for (const rp of world.ramps) {
    if (p.x < rp.minX || p.x > rp.maxX || p.z < rp.minZ || p.z > rp.maxZ) continue;
    const s = rampHeight(rp, p.x, p.z);
    if (p.y <= s + 0.02 && p.y >= s - RAMP_STEP - 0.2) {
      if (v.y <= 0 || p.y < s) { p.y = s; if (v.y < 0) v.y = 0; c.onGround = true; c.groundBox = null; }
    } else if (grounded && v.y <= 0 && p.y > s && p.y - s < 0.6) { p.y = s; v.y = 0; c.onGround = true; }
  }
  if (!c.onGround && grounded && v.y <= 0) {
    const y0 = p.y;
    p.y -= 0.42;
    let land = -Infinity, gb = null;
    for (const b of world.boxes) if (overlaps(b, p, r, h) && b.maxY <= y0 + 1e-3 && b.maxY > land) { land = b.maxY; gb = b; }
    for (const b of world.hulls) if (b.maxY <= y0 + 1e-3 && b.maxY > land && hullOver(b, p, r - 0.01, h)) { land = b.maxY; gb = b; }
    if (land > -Infinity) { p.y = land; c.onGround = true; c.groundBox = gb; v.y = 0; } else p.y = y0;
  }
}
