import * as THREE from 'three';
import { surfaceMaterial, waterMaterial } from './textures.js';

// ---------------------------------------------------------------- map building helpers
// B: solid box (x,z centre, w,d size, h height, y bottom). R: ramp rising toward `dir`.
const B = (x, z, w, d, h, c, y = 0, o = {}) => ({ x, z, w, d, h, c, y, ...o });
const R = (x, z, w, d, h, dir, c, y = 0) => ({ x, z, w, d, h, dir, c, y });
const flipX = (b) => ({ ...b, x: -b.x, dir: b.dir === '+x' ? '-x' : b.dir === '-x' ? '+x' : b.dir });
const flipZ = (b) => ({ ...b, z: -b.z, dir: b.dir === '+z' ? '-z' : b.dir === '-z' ? '+z' : b.dir });
const mX = (l) => l.flatMap((b) => (b.x === 0 ? [b] : [b, flipX(b)]));
const mZ = (l) => l.flatMap((b) => (b.z === 0 ? [b] : [b, flipZ(b)]));
const m4 = (l) => mZ(mX(l));

const WHITE = 0xe9ecf0, YEL = 0xf2b33d;
const tree = (x, z) => ({ boxes: [B(x, z, 0.6, 0.6, 3, 0x7a5232)], deco: [B(x, z, 2.6, 2.6, 2.4, 0x3f8f3a, 2.6), B(x, z, 1.6, 1.6, 1.0, 0x4fa548, 5)] });
const deadTree = (x, z) => ({ boxes: [B(x, z, 0.5, 0.5, 4.5, 0x3b2a20)], deco: [B(x + 0.8, z, 1.6, 0.22, 0.22, 0x3b2a20, 3.1), B(x - 0.6, z + 0.3, 1.2, 0.2, 0.2, 0x3b2a20, 3.7), B(x, z - 0.7, 0.2, 1.4, 0.2, 0x3b2a20, 2.6)] });
const lamp = (x, z, h = 3.2) => ({ boxes: [B(x, z, 0.22, 0.22, h, 0x24262b)], glow: [B(x, z, 0.5, 0.5, 0.55, 0xffd27a, h)], deco: [B(x, z, 0.7, 0.7, 0.12, 0x24262b, h + 0.55)] });
function merge(def, ...extras) {
  for (const e of extras) for (const k of ['boxes', 'deco', 'glow', 'ramps']) if (e[k]) def[k] = [...(def[k] || []), ...e[k]];
  return def;
}
function graveyardTombs() {
  const out = [];
  for (const sx of [1, -1]) {
    let i = 0;
    for (const x of [13, 16.2, 25.8]) for (const z of [-10, -6, -2, 2, 6, 10]) {
      i++;
      if (i % 4 === 0) out.push(B(sx * x, z, 0.26, 0.26, 1.6, 0x9aa0a8));
      else out.push(B(sx * x, z, 1.0, 0.3, 1.15 + (i % 3) * 0.12, 0x8a9098));
    }
  }
  return out;
}

// maps inspired by the RIVALS map pool
export const MAPS = {
  arena: {
    name: 'Arena', W: 56, D: 48, wallH: 8, spawnZ: 20, scale: 1.2, clouds: 0.5,
    sky: [0x7fa8e8, 0xe4e8f6], sun: 0xfff6ea, floor: 0xd9dbe6, wall: 0xcfd2df, preview: 'linear-gradient(135deg,#c9ccda,#eef0f6)',
    light: { sun: 2.3, hemi: 1.5, sky: 0xe8eeff, ground: 0x8a8ca0, fog: [0xe4e8f6, 80, 260] },
    floorM: 'grid', wallM: 'grid', propM: 'grid', mat: {},
    boxes: [
      // centre arch: walk underneath it
      ...mX([B(3, 0, 1.6, 4, 3.2, 0xc8cbd9)]), B(0, 0, 7.6, 4, 1.0, 0xd2d5e2, 3.2),
      ...mZ([B(0, 8, 8, 1.6, 1.2, 0xd6d8e4), B(0, 14, 10, 1.6, 2.8, 0xcdd0dd)]),
      ...m4([B(9, 5, 3, 3, 4.5, 0xc4c7d6), B(14, 10, 5, 1.6, 2.8, 0xcfd2df), B(16, 7.5, 1.6, 4, 2.8, 0xcfd2df), B(8.5, 12, 3, 1.6, 1.2, 0xd6d8e4), B(10, 18, 2.4, 2.4, 3.2, 0xc4c7d6)]),
      ...mX([B(12, 0, 1.6, 4.5, 1.2, 0xd6d8e4), B(23, 0, 6, 16, 2.4, 0xd2d5e2), B(20.2, 0, 0.4, 16, 1.0, 0xc8cbd9, 2.4)]),
    ],
    ramps: m4([R(23, 11, 6, 6, 2.4, '-z', 0xd2d5e2)]),
  },
  crossroads: merge({
    name: 'Crossroads', W: 64, D: 64, wallH: 5, spawnZ: 28, scale: 1.15, clouds: 0.75,
    floorM: 'grass', wallM: 'stone', propM: 'stone',
    mat: { 0xd94c4c: 'brick', 0x3d7bd9: 'brick', 0xf0c419: 'brick', 0x2e8b57: 'brick', 0xb03a3a: 'brick', 0x2f62b3: 'brick', 0xc9a10f: 'brick', 0x237046: 'brick', 0x9a7650: 'wood', 0x7a5232: 'wood', 0x3f8f3a: 'leaves', 0x4fa548: 'leaves', 0x8d8d8d: 'asphalt', 0xa0a0a0: 'concrete', 0xe33b3b: 'plastic', 0xd0d0d0: 'concrete' },
    sky: [0x5aaef5, 0xe6f3ff], sun: 0xfff1d6, floor: 0x6aa84f, wall: 0x5f8a4e, preview: 'linear-gradient(135deg,#6aa84f,#8d8d8d)',
    boxes: [
      B(20, 20, 12, 12, 2.4, 0xd94c4c), B(-20, 20, 12, 12, 2.4, 0x3d7bd9), B(20, -20, 12, 12, 2.4, 0xf0c419), B(-20, -20, 12, 12, 2.4, 0x2e8b57),
      B(23, 23, 4, 4, 3.6, 0xb03a3a, 2.4), B(-23, 23, 4, 4, 3.6, 0x2f62b3, 2.4), B(23, -23, 4, 4, 3.6, 0xc9a10f, 2.4), B(-23, -23, 4, 4, 3.6, 0x237046, 2.4),
      B(0, 0, 10, 10, 0.4, 0xb4b4b4), B(0, 0, 2, 2, 7, 0x7a7a7a),
      ...m4([B(3.5, 3.5, 1.6, 1.6, 1.2, 0xd0d0d0), B(6, 11, 2, 2, 1.2, 0x9a7650)]),
      ...mZ([B(0, 16, 5, 1, 2.6, 0xd0d0d0)]),
    ],
    ramps: m4([R(11.5, 20, 5, 4, 2.4, '+x', 0xa0a0a0)]),
    deco: [B(0, 0, 8, 64, 0.02, 0x8d8d8d), B(0, 0, 64, 8, 0.02, 0x8d8d8d), B(1.1, 0, 1.6, 0.1, 1.0, 0xe33b3b, 6)],
  }, tree(12, 28), tree(-12, 28), tree(12, -28), tree(-12, -28), tree(28, 4), tree(-28, -4), tree(28, -9), tree(-28, 9)),
  backrooms: (() => {
    const W = 0xd9c46b;
    const def = {
      name: 'Backrooms', W: 48, D: 44, wallH: 4, spawnZ: 19.5, indoor: true, scale: 1.1, clouds: 0, env: 0.55,
      floorM: 'carpet', wallM: 'wallpaper', propM: 'wallpaper', mat: { 0xe2d7a8: 'ceiling' },
      sky: [0xd9c98a, 0xd9c98a], sun: 0xfff1c0, floor: 0xb8a46a, wall: W, preview: 'linear-gradient(135deg,#d9c46b,#b8a46a)',
      light: { sun: 0.15, hemi: 2.3, sky: 0xfff3c8, ground: 0x8a7a45, fog: [0xcfbf80, 12, 52], shadows: false },
      boxes: [
        ...m4([B(4.5, 2.5, 0.5, 5, 4, W), B(11, 5.5, 6, 0.5, 4, W), B(17, 2, 0.5, 4, 4, W), B(20, 8, 8, 0.5, 4, W),
          B(8, 11, 0.5, 6, 4, W), B(14, 13, 0.5, 6, 4, W), B(19, 16, 0.5, 6, 4, W), B(6, 16, 5, 0.5, 4, W),
          B(2, 12, 1, 1, 4, 0xcbb65e), B(22, 3, 1, 1, 4, 0xcbb65e)]),
        ...mZ([B(0, 7, 5, 0.5, 4, W)]),
        B(0, 0, 48, 44, 0.5, 0xe2d7a8, 4),
      ],
      glow: [],
    };
    for (let x = -21; x <= 21; x += 6) for (let z = -18; z <= 18; z += 6) def.glow.push(B(x, z, 1.6, 0.8, 0.06, 0xfffbe8, 3.94));
    return def;
  })(),
  graveyard: merge({
    name: 'Graveyard', W: 60, D: 52, wallH: 4, spawnZ: 23, stars: true, scale: 1.15, clouds: 0.4, cloudColor: 0x33405e, env: 0.22,
    floorM: 'grass', wallM: 'stone', propM: 'stone',
    mat: { 0x7a5a44: 'wood', 0x6e5140: 'wood', 0x8a6a54: 'wood', 0x4a3a32: 'shingle', 0x5e463a: 'wood', 0x8a6a50: 'wood', 0x5a4636: 'wood', 0x26262b: 'metal', 0x24262b: 'metal', 0x3b2a20: 'wood' },
    sky: [0x070d22, 0x2b3d63], sun: 0xa9bcff, floor: 0x3f5f3a, wall: 0x5b5f66, preview: 'linear-gradient(135deg,#0a1330,#3f5f3a)',
    light: { sun: 1.4, hemi: 1.0, sky: 0x7a90d0, ground: 0x1d2616, fog: [0x1d2a45, 22, 95], shadows: true },
    boxes: [
      ...mZ([B(-4.6, 6, 6.8, 0.6, 3.6, 0x7a5a44), B(4.6, 6, 6.8, 0.6, 3.6, 0x7a5a44), B(0, 6, 2.4, 0.6, 0.8, 0x7a5a44, 2.8)]),
      ...mX([B(8, -3.75, 0.6, 4.5, 3.6, 0x6e5140), B(8, 3.75, 0.6, 4.5, 3.6, 0x6e5140), B(8, 0, 0.6, 3, 1.2, 0x6e5140), B(8, 0, 0.6, 3, 1.2, 0x6e5140, 2.4)]),
      B(0, -3.6, 0.4, 4.8, 3.6, 0x8a6a54), B(0, 3.6, 0.4, 4.8, 3.6, 0x8a6a54), B(0, 0, 0.4, 2.4, 0.8, 0x8a6a54, 2.8),
      B(0, 0, 10.8, 12.6, 0.4, 0x4a3a32, 3.6),
      B(6.85, -4.65, 2.9, 3.3, 0.4, 0x4a3a32, 3.6), B(6.85, 5.15, 2.9, 2.3, 0.4, 0x4a3a32, 3.6),
      B(-6.85, 4.65, 2.9, 3.3, 0.4, 0x4a3a32, 3.6), B(-6.85, -5.15, 2.9, 2.3, 0.4, 0x4a3a32, 3.6),
      ...mZ([B(0, 6.15, 16.6, 0.3, 0.9, 0x5e463a, 4)]), ...mX([B(8.15, 0, 0.3, 12, 0.9, 0x5e463a, 4)]),
      ...graveyardTombs(),
      ...mX([B(21, 0, 5, 5, 3.4, 0x6b7078), B(21, 0, 5.8, 5.8, 0.4, 0x50555c, 3.4)]),
      ...m4([B(11, 8, 0.2, 9, 1.1, 0x26262b)]),
      ...mZ([B(0, 14, 4, 1, 2.6, 0x5b5f66), B(6, 19, 3, 1, 1.2, 0x5b5f66), B(-6, 19, 3, 1, 1.2, 0x5b5f66)]),
    ],
    ramps: [R(6.5, 0.5, 1.8, 7, 3.6, '-z', 0x8a6a50), R(-6.5, -0.5, 1.8, 7, 3.6, '+z', 0x8a6a50)],
    deco: [B(0, 0, 15.4, 11.4, 0.02, 0x5a4636)],
  }, deadTree(14, 18), deadTree(-14, -18), deadTree(-14, 18), deadTree(14, -18), deadTree(27, 15), deadTree(-27, -15),
    lamp(4, 10), lamp(-4, -10), lamp(-4, 10), lamp(4, -10), lamp(12, 21), lamp(-12, -21), lamp(-12, 21), lamp(12, -21)),
  splash: {
    name: 'Splash', W: 60, D: 48, wallH: 3, spawnZ: 20, water: true, scale: 1.2, clouds: 0.85,
    floorM: 'pool', wallM: 'plastic', propM: 'plastic', mat: {},
    sky: [0x3fa7ff, 0xe0f4ff], sun: 0xfff6e6, floor: 0x1f8fd6, wall: 0xff6fb1, preview: 'linear-gradient(135deg,#3fa7ff,#ff6fb1)',
    boxes: [
      ...mZ([B(0, 19.5, 22, 8, 0.4, 0xf8f8f8)]),
      B(0, 0, 5, 5, 0.4, 0x3fd6e8, 0, { bounce: true }),
      ...mZ([B(0, 2.75, 6, 0.5, 0.45, YEL)]), ...mX([B(2.75, 0, 0.5, 5, 0.45, YEL)]),
      ...m4([B(8, 7, 6, 1.6, 2.4, 0xff6fb1), B(22, 12.5, 3, 3, 3.2, 0x3fd6e8), B(12, 15.5, 1.4, 1.4, 1.2, YEL)]),
      ...mX([B(16, 0, 1.6, 8, 2.4, YEL), B(25, 0, 6, 10, 2.4, 0xf8f8f8), B(22.2, 0, 0.4, 10, 1.0, 0xff8a3d, 2.4)]),
      ...mZ([B(0, 11, 8, 1.6, 1.2, 0xff8a3d)]),
    ],
    ramps: m4([R(25, 7.5, 6, 5, 2.4, '-z', 0xff8a3d)]),
  },
};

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
    for (const q of p) {
      this.pos.push(q[0], q[1], q[2]);
      this.nor.push(_a.x, _a.y, _a.z);
      const T = this.tile;
      if (ay >= ax && ay >= az) this.uv.push(q[0] / T, -q[2] / T);
      else if (ax >= az) this.uv.push((_a.x > 0 ? -q[2] : q[2]) / T, q[1] / T);
      else this.uv.push((_a.z > 0 ? q[0] : -q[0]) / T, q[1] / T);
      const s = shade && q[1] < 0.01 && ay < 0.5 ? 0.78 : 1;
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
    this.boxes = []; this.ramps = []; this.rayBoxes = [];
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

  setShadows(quality) {
    this.quality = quality;
    this.renderer.shadowMap.enabled = quality !== 'low';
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
    for (const m of this.meshes || []) { this.group.remove(m); m.geometry.dispose(); }
    this.meshes = [];
    const S = def.scale || 1;
    const sc = (b) => ({ ...b, x: b.x * S, z: b.z * S, w: b.w * S, d: b.d * S });
    const W = def.W * S, D = def.D * S, H = def.wallH, T = 2;
    this.W = W; this.D = D;
    const fl = { m: def.floorM }, wl = { m: def.wallM };
    const raw = [
      { minX: -W / 2 - 6, maxX: W / 2 + 6, minY: -1, maxY: 0, minZ: -D / 2 - 6, maxZ: D / 2 + 6, c: def.floor, ...fl },
      { minX: -W / 2 - T, maxX: W / 2 + T, minY: 0, maxY: H, minZ: -D / 2 - T, maxZ: -D / 2, c: def.wall, ...wl },
      { minX: -W / 2 - T, maxX: W / 2 + T, minY: 0, maxY: H, minZ: D / 2, maxZ: D / 2 + T, c: def.wall, ...wl },
      { minX: -W / 2 - T, maxX: -W / 2, minY: 0, maxY: H, minZ: -D / 2, maxZ: D / 2, c: def.wall, ...wl },
      { minX: W / 2, maxX: W / 2 + T, minY: 0, maxY: H, minZ: -D / 2, maxZ: D / 2, c: def.wall, ...wl },
    ];
    if (!def.indoor) {
      const tc = 0xf2f2f2, e = 0.2, m = 'concrete';
      raw.push(
        { minX: -W / 2 - T - e, maxX: W / 2 + T + e, minY: H, maxY: H + 0.4, minZ: -D / 2 - T - e, maxZ: -D / 2 + e, c: tc, m },
        { minX: -W / 2 - T - e, maxX: W / 2 + T + e, minY: H, maxY: H + 0.4, minZ: D / 2 - e, maxZ: D / 2 + T + e, c: tc, m },
        { minX: -W / 2 - T - e, maxX: -W / 2 + e, minY: H, maxY: H + 0.4, minZ: -D / 2, maxZ: D / 2, c: tc, m },
        { minX: W / 2 - e, maxX: W / 2 + T + e, minY: H, maxY: H + 0.4, minZ: -D / 2, maxZ: D / 2, c: tc, m },
      );
    }
    const matOf = (b) => b.m || (def.mat && def.mat[b.c]) || def.propM || 'plastic';
    for (const b of def.boxes) raw.push({ ...toAABB(sc(b)), m: matOf(b) });
    this.boxes = raw;
    this.ramps = (def.ramps || []).map((r) => ({ ...toAABB(sc(r)), m: matOf(r) }));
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
    const gbFor = (m) => (builders[m] ||= new GeoBuilder(surfaceMaterial(m, this.renderer).userData.tile));
    for (const b of raw) gbFor(b.m).box(b);
    for (const r of this.ramps) gbFor(r.m).ramp(r);
    for (const d of def.deco || []) { const a = toAABB(sc(d)); a.m = matOf(d); gbFor(a.m).box(a); }
    const sz = def.spawnZ * S, py = def.water ? 0.4 : 0;
    gbFor('plastic').box({ minX: -5, maxX: 5, minY: py, maxY: py + 0.02, minZ: sz + 1.2, maxZ: sz + 1.7, c: 0x2f8fea });
    gbFor('plastic').box({ minX: -5, maxX: 5, minY: py, maxY: py + 0.02, minZ: -sz - 1.7, maxZ: -sz - 1.2, c: 0xe33b3b });
    for (const [m, gb] of Object.entries(builders)) {
      const mesh = new THREE.Mesh(gb.geometry(), surfaceMaterial(m, this.renderer));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      this.meshes.push(mesh);
    }
    // soft contact shadows (ambient occlusion) where objects meet the ground
    const ao = { pos: [], col: [] };
    for (const b of raw) {
      if (b.minY < -0.5 || b.maxY - b.minY < 0.3) continue;
      let y = null;
      if (Math.abs(b.minY) < 0.01) y = 0.015;
      else for (const s2 of raw) if (s2 !== b && Math.abs(s2.maxY - b.minY) < 0.01 && s2.minX < b.maxX && s2.maxX > b.minX && s2.minZ < b.maxZ && s2.maxZ > b.minZ) { y = b.minY + 0.015; break; }
      if (y !== null) aoRing(ao, b, y, Math.min(1.2, 0.35 + (b.maxY - b.minY) * 0.2), def.indoor ? 0.38 : 0.5);
    }
    for (const r of this.ramps) aoRing(ao, r, 0.015, 0.5, 0.35);
    if (ao.pos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(ao.pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(ao.col, 4));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.renderOrder = 1;
      this.group.add(m);
      this.meshes.push(m);
    }
    if (def.glow && def.glow.length) {
      const g2 = new GeoBuilder();
      for (const g of def.glow) g2.box(toAABB(sc(g)));
      const gm = new THREE.Mesh(g2.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true }));
      this.group.add(gm);
      this.meshes.push(gm);
    }
    this.water = null;
    if (def.water) {
      this.water = new THREE.Mesh(new THREE.PlaneGeometry(W, D), waterMaterial(this.renderer));
      this.water.rotation.x = -Math.PI / 2;
      this.water.position.y = 0.16;
      this.water.receiveShadow = true;
      this.water.renderOrder = 2;
      this.group.add(this.water);
      this.meshes.push(this.water);
    }
    const L = def.light || {};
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
    this.hemi.intensity = (L.hemi ?? 1.15) * 0.8;
    this.hemi.color.setHex(L.sky ?? 0xdfefff);
    this.hemi.groundColor.setHex(L.ground ?? 0x6b6250);
    this.scene.environmentIntensity = def.env ?? 0.45;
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
  }
  update(dt) {
    this.sky.material.uniforms.time.value += dt;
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
    if (bn < 0) return null;
    return { t: best, nx: bn === 0 ? bs : 0, ny: bn === 1 ? bs : 0, nz: bn === 2 ? bs : 0 };
  }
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
    this.blocked = new Uint8Array(n);
    const solids = [...this.boxes.filter((b) => b.maxY > 0.05 && b.minY <= 1.0 && !b.bounce && b.maxY - b.minY > 0.5), ...this.ramps];
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      const x0 = this.ox + i * CS, z0 = this.oz + j * CS;
      let bl = i === 0 || j === 0 || i === this.nx - 1 || j === this.nz - 1;
      if (!bl) for (const b of solids) if (x0 + CS + m > b.minX && x0 - m < b.maxX && z0 + CS + m > b.minZ && z0 - m < b.maxZ) { bl = true; break; }
      this.blocked[j * this.nx + i] = bl ? 1 : 0;
    }
    this.g = new Float32Array(n); this.f = new Float32Array(n); this.came = new Int32Array(n); this.state = new Uint8Array(n); this.heap = new Int32Array(n * 8);
  }
  cellOf(x, z) {
    const i = Math.floor((x - this.ox) / this.cs), j = Math.floor((z - this.oz) / this.cs);
    if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) return -1;
    return j * this.nx + i;
  }
  walkable(x, z) { const c = this.cellOf(x, z); return c >= 0 && !this.blocked[c]; }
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
    for (let s = 1; s <= steps; s++) { const t = s / steps; if (!this.walkable(ax + dx * t, az + dz * t)) return false; }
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
function canStand(boxes, p, r, h, y) {
  const q = { x: p.x, y: y + 0.001, z: p.z };
  for (const b of boxes) if (overlaps(b, q, r - 0.02, h)) return false;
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
    if (grounded && step > 0 && step <= STEP && canStand(world.boxes, p, r, h, b.maxY)) { p.y = b.maxY; c.stepped = (c.stepped || 0) + step; continue; }
    if (v[k] > 0) p[k] = b[mn] - r - 1e-4; else if (v[k] < 0) p[k] = b[mx] + r + 1e-4;
    else p[k] = p[k] < (b[mn] + b[mx]) / 2 ? b[mn] - r - 1e-4 : b[mx] + r + 1e-4;
    v[k] = 0;
  }
  for (const rp of world.ramps) if (rampBlocks(rp, p, r, h)) { p[k] = prev; v[k] = 0; break; }
}
export function moveBody(c, world, dt) {
  const p = c.pos, v = c.vel, r = c.radius, h = c.curHeight || c.height;
  const grounded = c.onGround;
  c.groundBox = null;
  axisMove(c, world, 'x', dt, grounded);
  axisMove(c, world, 'z', dt, grounded);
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
    if (land > -Infinity) { p.y = land; c.onGround = true; c.groundBox = gb; v.y = 0; } else p.y = y0;
  }
}
