// Sky Rift Obby: 50 stages over 5 worlds, each with its own mechanics. Original obstacle course for AD GAMES.
import * as THREE from 'three';
import { Character } from '../js/character.js';
import { resolveAvatar } from '../js/avatar.js';
import { Equip, outfitById } from '../js/catalog.js';
import { Settings } from '../js/util.js';
import { Hub } from '../hubkit.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const dampA = (a, b, k, dt) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * (1 - Math.exp(-k * dt));
Hub.keys().then((k) => { if (k != null) $('keys').textContent = k.toLocaleString(); });

const canvas = $('c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch (e) { document.body.insertAdjacentHTML('beforeend', '<div class="ov"><div class="box"><div class="big">NO 3D</div><p class="sub">This browser can\'t show 3D (WebGL is off). Try Chrome or Edge.</p></div></div>'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); Hub.autoRes(renderer, Math.min(devicePixelRatio, 1.75)); // stays smooth on slow laptops
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(Settings.fov || 78, 1, 0.08, 900); camera.rotation.order = 'YXZ';
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });

// ---------- worlds ----------
// each world has its own pool of stage types and its own big set piece at stage 10
const WORLDS = [
  { id: 'isles', name: 'SUNNY ISLES', tip: 'Islands, ladders and a lighthouse', sky: ['#3fa8ff', '#d8f2ff'], fog: 0xcdeeff, sun: 0xfff2d6, amb: [0xcfe9ff, 0x6b8f5a], pal: [0x4fd17a, 0x41b8f0, 0xffc83a, 0xff8a3a, 0xe8d39a], below: 'sea', level: 'easy',
    pool: ['jumps', 'lily', 'stairs', 'truss', 'killrun', 'movers', 'beam', 'bounce', 'spinner'], finale: 'lighthouse', fx: 'gulls' },
  { id: 'candy', name: 'CANDY CLOUDS', tip: 'Sinking clouds and spinning sweets', sky: ['#ff8fcf', '#ffe6f4'], fog: 0xffd6ee, sun: 0xfff0fa, amb: [0xffe0f3, 0xa86b9a], pal: [0xff6fb5, 0x7ad8ff, 0xfff07a, 0xb98cff, 0x7affc1], below: 'clouds', level: 'normal',
    pool: ['clouds', 'bounce', 'turntable', 'fade', 'candybeam', 'spinner', 'lily', 'jumps', 'movers'], finale: 'cake', fx: 'sparkle' },
  { id: 'magma', name: 'MAGMA CORE', tip: 'Lava geysers and crumbling rock', sky: ['#1a0303', '#6a1606'], fog: 0x3a0a04, sun: 0xffb27a, amb: [0xff9a6a, 0x2a0a04], pal: [0x5a4a46, 0x7a6660, 0x3e3330, 0x8a5a3a, 0x6a6a72], below: 'lava', level: 'hard',
    pool: ['stones', 'geysers', 'fade', 'killrun', 'movers', 'spinner', 'truss', 'stones', 'geysers'], finale: 'crater', fx: 'embers' },
  { id: 'frost', name: 'FROST PEAKS', tip: 'Slippery ice, wind and icicles', sky: ['#2f6fb0', '#e6f4ff'], fog: 0xdcecff, sun: 0xffffff, amb: [0xe6f4ff, 0x5a7a9a], pal: [0x9fd8ff, 0xe8f6ff, 0x6aa8e0, 0xc6b8ff, 0x8ff0e8], below: 'snow', level: 'hard', ice: true,
    pool: ['icejumps', 'wind', 'floes', 'icicles', 'beam', 'truss', 'speed', 'spinner', 'wind'], finale: 'cave', fx: 'snow' },
  { id: 'void', name: 'NEON VOID', tip: 'Blinking floors and lasers', sky: ['#05010f', '#2a0a4a'], fog: 0x12052a, sun: 0xd6c6ff, amb: [0xb08aff, 0x120424], pal: [0x2a2a3a, 0x1e1e2e, 0x3a2a5a, 0x22304a, 0x2a1a3a], neon: true, below: 'grid', level: 'expert',
    pool: ['blink', 'lasers', 'speed', 'movers', 'spinner', 'beam', 'blink', 'fade', 'lasers'], finale: 'tower', fx: 'stars' },
  { id: 'jungle', name: 'JUNGLE RUINS', tip: 'Old stones, vines and swinging traps', sky: ['#2f8a5a', '#d6f5c6'], fog: 0xc6e8b8, sun: 0xfff0c6, amb: [0xd6f5c6, 0x3a5a2a], pal: [0x7a8a5a, 0x5aa04a, 0xa8905a, 0x4a7a3a, 0x8ab06a], below: 'swamp', level: 'normal',
    pool: ['stairs', 'truss', 'lily', 'spinner', 'stones', 'movers', 'killrun', 'beam', 'jumps'], finale: 'lighthouse', fx: 'sparkle' },
  { id: 'desert', name: 'DESERT DUNES', tip: 'Sandstorms, pyramids and hot stones', sky: ['#e8902f', '#ffe9c0'], fog: 0xffe2b0, sun: 0xfff0c0, amb: [0xffe9c0, 0x8a5a2a], pal: [0xe6c27a, 0xd8a85a, 0xc88a4a, 0xf0d8a0, 0xb8783a], below: 'sand', level: 'hard',
    pool: ['stones', 'wind', 'movers', 'bounce', 'killrun', 'fade', 'speed', 'wind', 'spinner'], finale: 'crater', fx: 'embers' },
  { id: 'reef', name: 'CORAL REEF', tip: 'Bouncy coral and drifting floes', sky: ['#0a6ab0', '#7ae0ff'], fog: 0x7ad0f0, sun: 0xd6f6ff, amb: [0xbff0ff, 0x1a4a6a], pal: [0xff7a8a, 0x3ae0d0, 0xffb84a, 0xa07aff, 0x5ad0ff], below: 'deep', level: 'hard',
    pool: ['bounce', 'floes', 'lily', 'turntable', 'movers', 'clouds', 'spinner', 'fade', 'bounce'], finale: 'cave', fx: 'sparkle' },
  { id: 'storm', name: 'THUNDER SKY', tip: 'Wind, lightning and blinking clouds', sky: ['#1a1f3a', '#5a6a8a'], fog: 0x3a4460, sun: 0xcfd8ff, amb: [0xaab8e0, 0x1a1f30], pal: [0x5a6a8a, 0x8a9ab8, 0x3a4a6a, 0xffd23f, 0x6a7aa0], below: 'clouds', level: 'expert',
    pool: ['wind', 'blink', 'clouds', 'lasers', 'beam', 'spinner', 'fade', 'wind', 'speed'], finale: 'tower', fx: 'snow' },
  { id: 'palace', name: 'CROWN PALACE', tip: 'The final golden climb', sky: ['#3a1a5a', '#ffcf7a'], fog: 0xe8b87a, sun: 0xfff0c0, amb: [0xffe6b0, 0x4a2a5a], pal: [0xffd23f, 0xf0f0f0, 0xb88aff, 0xff8a5a, 0xe8c060], below: 'gold', level: 'expert',
    pool: ['lasers', 'blink', 'spinner', 'movers', 'fade', 'beam', 'speed', 'stones', 'turntable'], finale: 'cake', fx: 'sparkle' },
];
const STAGES = WORLDS.length * 10;
const SAVE_KEY = 'obby_save_v2';
let save = { unlocked: 1, w: 0, s: 0, t: 0, deaths: 0, best: {}, cam: 0 };
try { const old = JSON.parse(localStorage.getItem('obby_save_v1') || '{}'); if (old.unlocked) save.unlocked = old.unlocked; if (old.best) save.best = old.best; } catch {}
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch {}
const store = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} };

// ---------- level pieces ----------
const course = new THREE.Group(); scene.add(course);
let solids = [], spinners = [], winds = [], cps = [], finish = null, killY = -30, lowest = 0, W = WORLDS[0], WI = 0;
let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; const rr = (a, b) => lerp(a, b, rnd()); const chance = (p) => rnd() < p;
const texCache = {};
function tileTex(col, kind = 'tile') {
  const key = col + kind; if (texCache[key]) return texCache[key];
  const c = new THREE.Color(col), hex = '#' + c.getHexString(), dk = '#' + c.clone().multiplyScalar(0.75).getHexString(), lt = '#' + c.clone().lerp(new THREE.Color(1, 1, 1), 0.3).getHexString();
  return (texCache[key] = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = hex; g.fillRect(0, 0, w, h);
    if (kind === 'stripe') { g.fillStyle = '#ffffff'; for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 16, 0); g.lineTo(i * 32 + 16 + h, h); g.lineTo(i * 32 + h, h); g.fill(); } return; }
    if (kind === 'wood') { g.fillStyle = dk; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 3); g.globalAlpha = 0.15; for (let i = 0; i < 30; i++) g.fillRect(Math.random() * w, Math.random() * h, 30, 1); g.globalAlpha = 1; return; }
    if (kind === 'rock') { g.globalAlpha = 0.3; for (let i = 0; i < 60; i++) { g.fillStyle = Math.random() < 0.5 ? dk : lt; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 3 + Math.random() * 10, 0, 7); g.fill(); } g.globalAlpha = 1; return; }
    if (kind === 'ice') { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(Math.random() * w, Math.random() * h); g.lineTo(Math.random() * w, Math.random() * h); g.stroke(); } return; }
    g.fillStyle = lt; g.fillRect(0, 0, w, 6); g.fillRect(0, 0, 6, h); g.fillStyle = dk; g.fillRect(0, h - 6, w, 6); g.fillRect(w - 6, 0, 6, h);
    g.globalAlpha = 0.08; for (let i = 0; i < 400; i++) { g.fillStyle = Math.random() < 0.5 ? '#000' : '#fff'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.globalAlpha = 1;
  }));
}
const killMat = new THREE.MeshStandardMaterial({ color: 0xff2a3a, emissive: 0xff1020, emissiveIntensity: 1.2, roughness: 0.3 });
const lavaMat = new THREE.MeshStandardMaterial({ color: 0xff6a1a, emissive: 0xff3a00, emissiveIntensity: 1.3, roughness: 0.5 });
const waterMat = new THREE.MeshStandardMaterial({ color: 0x1a4a7a, emissive: 0x0a2040, emissiveIntensity: 0.4, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.85 });
const laserMat = new THREE.MeshBasicMaterial({ color: 0xff2a6a, transparent: true, opacity: 0.85 });
const bounceMat = std(0xff5fd2, { emissive: 0xd01a9a, emissiveIntensity: 0.8, roughness: 0.4 });
const speedTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffb21a'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a2400'; for (const y of [8, 68]) { g.beginPath(); g.moveTo(24, y); g.lineTo(64, y + 40); g.lineTo(104, y); g.lineTo(104, y + 18); g.lineTo(64, y + 58); g.lineTo(24, y + 18); g.fill(); } });
const trussTex = canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#d8dde6'; g.lineWidth = 7; g.strokeRect(4, 4, w - 8, h - 8); g.beginPath(); g.moveTo(4, 4); g.lineTo(w - 4, h - 4); g.moveTo(w - 4, 4); g.lineTo(4, h - 4); g.stroke(); });
function matFor(kind, col, w, d, opts = {}) {
  if (kind === 'kill') return opts.mat || killMat;
  if (kind === 'bounce') return bounceMat;
  if (kind === 'truss') { const t = trussTex.clone(); t.needsUpdate = true; t.repeat.set(Math.max(w, d) / 1.2, opts.hgt / 1.2); return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, color: W.neon ? 0x9a8aff : 0xffffff, metalness: 0.5, roughness: 0.4 }); }
  if (kind === 'speed') { const t = speedTex.clone(); t.needsUpdate = true; t.rotation = opts.rot || 0; t.center.set(0.5, 0.5); return std(0xffffff, { map: t, emissive: 0x553300, emissiveIntensity: 0.6 }); }
  const t = tileTex(col, opts.tex || (W.ice ? 'ice' : W.id === 'magma' ? 'rock' : 'tile')).clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, w / 2), Math.max(1, d / 2));
  const m = std(0xffffff, { map: t, roughness: W.ice ? 0.12 : 0.6, metalness: W.ice ? 0.15 : 0, emissive: W.neon ? col : 0, emissiveIntensity: W.neon ? 0.18 : 0 });
  if (['fade', 'blink', 'sink'].includes(kind) || opts.glass) m.transparent = true;
  if (opts.glass) { m.opacity = 0.65; }
  return m;
}
function addSolid(s, mesh) {
  s.m = mesh; s.base = new THREE.Vector3(s.x, s.y, s.z); solids.push(s); lowest = Math.min(lowest, s.y - s.h); course.add(mesh);
  if (W.neon && !['kill', 'bounce', 'truss', 'speed'].includes(s.kind)) { const e = new THREE.Mesh(s.cyl ? new THREE.CylinderGeometry(s.r + 0.02, s.r + 0.02, 0.06, 28) : new THREE.BoxGeometry(s.w + 0.02, 0.06, s.d + 0.02), new THREE.MeshBasicMaterial({ color: [0x3af0ff, 0xff3af0, 0x7a5aff][solids.length % 3] })); e.position.y = s.h / 2 - 0.03; mesh.add(e); }
  return s;
}
function box(x, y, z, w, h, d, kind = 'plat', col = 0xffffff, extra = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matFor(kind, col, w, d, { hgt: h, ...extra }));
  m.position.set(x, y - h / 2, z); m.castShadow = kind !== 'kill' || !!extra.mat; m.receiveShadow = true;
  if (kind === 'kill' && extra.mat === laserMat) m.castShadow = false;
  return addSolid({ kind, w, h, d, x, y, z, ice: W.ice, ...extra }, m);
}
function cyl(x, y, z, r, h, kind = 'plat', col = 0xffffff, extra = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * (extra.taper || 1), h, 32), matFor(kind, col, r * 2, r * 2, extra));
  m.position.set(x, y - h / 2, z); m.castShadow = true; m.receiveShadow = true;
  return addSolid({ kind, cyl: true, r, w: r * 2, d: r * 2, h, x, y, z, ice: W.ice, ...extra }, m);
}
function label(text, x, y, z, col = '#ffd23f', sc = 1) {
  const t = canvasTex(256, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.font = '900 80px Inter, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = '#111'; g.strokeText(text, w / 2, h / 2); g.fillStyle = col; g.fillText(text, w / 2, h / 2); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4 * sc, 1.2 * sc), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, y, z); m.userData.face = true; course.add(m); return m;
}

// ---------- stage builder: local u (forward) / v (side) coordinates ----------
const HEAD = [[1, 0], [0, 1], [0, -1]]; // +x, +z, -z
const yawOf = (h) => [-Math.PI / 2, Math.PI, 0][h];
function builder(ox, oy, oz, h) {
  const [fx, fz] = HEAD[h], sx = -fz, sz = fx;
  const g = { u: 0, v: 0, y: oy, h };
  const P = (u, v) => [ox + fx * u + sx * v, oz + fz * u + sz * v];
  const dims = (lu, lv) => (h === 0 ? [lu, lv] : [lv, lu]);
  const mapMove = (mv) => mv && { ...mv, axis: mv.axis === 'y' ? 'y' : (mv.axis === 'f') === (h === 0) ? 'x' : 'z' };
  g.P = P; g.fwd = [fx, fz]; g.side = [sx, sz];
  g.box = (u, v, top, lu, lv, hh, kind, col, extra = {}) => { const [x, z] = P(u, v), [w, d] = dims(lu, lv); const e = { ...extra, move: mapMove(extra.move) }; if (extra.belt) e.belt = new THREE.Vector3(fx * extra.belt[0] + sx * extra.belt[1], 0, fz * extra.belt[0] + sz * extra.belt[1]); if (extra.boost) e.boost = new THREE.Vector3(fx, 0, fz).multiplyScalar(extra.boost); return box(x, top, z, w, hh, d, kind, col, e); };
  g.cyl = (u, v, top, r, hh, kind, col, extra = {}) => { const [x, z] = P(u, v); return cyl(x, top, z, r, hh, kind, col, { ...extra, move: mapMove(extra.move) }); };
  g.spin = (u, v, top, len, arms, sp, mat = killMat, thick = 0.4) => { const [x, z] = P(u, v); const grp = new THREE.Group(); grp.position.set(x, top, z); course.add(grp); for (let a = 0; a < arms; a++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(len * 2, thick, thick), mat); bar.rotation.y = (a * Math.PI) / arms; bar.castShadow = true; grp.add(bar); } const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, thick + 0.2, 12), std(0x444455, { metalness: 0.6 })); grp.add(cap); spinners.push({ g: grp, x, y: top, z, len, arms, sp, a: rnd() * 6 }); };
  g.wind = (u0, u1, v, width, push, period) => { const [x0, z0] = P(u0, v - width / 2), [x1, z1] = P(u1, v + width / 2); winds.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0: g.y - 1, y1: g.y + 6, vec: new THREE.Vector3(sx * push, 0, sz * push), period, ph: rnd() * 6, streaks: [] }); return winds[winds.length - 1]; };
  return g;
}
const col = (i) => W.pal[((i % W.pal.length) + W.pal.length) % W.pal.length];
// every generator starts at the edge of the last surface (g.u) and ends at the far edge of its own last surface
const GEN = {
  jumps(g, d) {
    const n = 3 + Math.round(d * 3);
    for (let i = 0; i < n; i++) {
      const gap = 2.2 + d * 1.9 + rr(0, 0.6), sz = lerp(3, 1.6, d) * rr(0.9, 1.1); g.u += gap; g.y += rr(-0.6, 1.0); g.v = clamp(g.v + rr(-2.2, 2.2), -5, 5);
      if (chance(0.4)) g.cyl(g.u + sz / 2, g.v, g.y, sz / 2, 1, 'plat', col(i)); else g.box(g.u + sz / 2, g.v, g.y, sz, sz, 1, 'plat', col(i));
      g.u += sz;
    }
  },
  icejumps(g, d) { GEN.jumps(g, d * 0.8); },
  lily(g, d) {
    const n = 4 + Math.round(d * 3);
    for (let i = 0; i < n; i++) { const r = lerp(1.6, 0.9, d) * rr(0.85, 1.2); g.u += 1.8 + d * 1.6 + rr(0, 0.5); g.v = clamp(g.v + rr(-2.5, 2.5), -5, 5); const bob = chance(0.25 + d * 0.4); g.cyl(g.u + r, g.v, g.y + rr(-0.2, 0.5), r, 0.5, 'plat', W.id === 'candy' ? col(i) : 0x4fd17a, bob ? { move: { axis: 'y', amp: 0.8, sp: 1.2 + d, ph: i } } : { tex: 'tile' }); g.u += r * 2; }
  },
  stairs(g, d) {
    const n = 6 + Math.round(d * 3); let side = chance(0.5) ? 1 : -1;
    g.u += 1.5;
    for (let i = 0; i < n; i++) { const w = lerp(2.4, 1.6, d); g.box(g.u + w / 2, g.v, g.y, w, 3, 1, 'plat', col(i), { tex: 'wood' }); g.y += 0.9; g.u += w + (i % 3 === 2 ? 1.2 + d : 0.2); g.v += side * 1.0; if (Math.abs(g.v) > 4) side = -side; }
    g.y -= 0.9;
  },
  truss(g, d) {
    g.u += 1.8; g.box(g.u + 2, g.v, g.y, 4, 4, 1, 'plat', col(1));
    g.u += 4; const H = 4.5 + d * 2.5;
    g.box(g.u + 0.35, g.v, g.y + H, 0.7, 2, H, 'truss', 0xffffff);
    g.u += 0.7; g.y += H; g.box(g.u + 2.5, g.v, g.y, 5, 4, 1, 'plat', col(3)); g.u += 5;
  },
  killrun(g, d) {
    const L = 16 + d * 10, wd = lerp(3.4, 2.3, d); g.u += 2.4;
    g.box(g.u + L / 2, g.v, g.y, L, wd, 1, 'plat', col(1));
    let k = 0;
    for (let x = 6.5; x < L - 2; x += rr(3.8, 4.8) - d * 0.6, k++) {
      const t = rnd();
      if (t < 0.4) g.box(g.u + x, g.v, g.y + 0.6, 0.5, wd, 0.6, 'kill');
      else if (t < 0.75) { const side = chance(0.5) ? 1 : -1; g.box(g.u + x, g.v + side * wd * 0.3, g.y + 1.8, 0.7, wd * 0.4, 1.8, 'kill'); }
      else g.box(g.u + x, g.v, g.y + 1.6, 0.6, wd * 0.45, 1.6, 'kill', 0, { move: { axis: 's', amp: wd * 0.32, sp: 1.2 + d, ph: k } });
    }
    g.u += L;
  },
  movers(g, d) {
    const n = 2 + Math.round(d * 2);
    for (let i = 0; i < n; i++) {
      const sz = lerp(3.4, 2.4, d), ax = ['s', 'y', 'f'][i % 3]; g.u += (ax === 'f' ? 3.5 : 2.6) + d;
      const amp = ax === 's' ? 3 + d * 2 : ax === 'y' ? 1.6 + d : 1.8;
      g.box(g.u + sz / 2 + (ax === 'f' ? amp : 0), g.v, g.y, sz, sz, 0.8, 'plat', col(i + 2), { move: { axis: ax, amp, sp: 0.7 + d * 0.8, ph: i * 1.7 } });
      g.u += sz + (ax === 'f' ? amp * 2 : 0);
    }
  },
  spinner(g, d) {
    const S = 10; g.u += 2.4;
    g.cyl(g.u + S / 2, g.v, g.y, S / 2, 1, 'plat', col(3));
    const arms = d > 0.6 ? 2 : 1;
    g.spin(g.u + S / 2, g.v, g.y + 0.5, S / 2 - 0.5, arms, (arms > 1 ? 0.9 + d * 0.8 : 1 + d) * (chance(0.5) ? 1 : -1));
    g.u += S;
  },
  turntable(g, d) {
    const S = 11; g.u += 2.4;
    g.cyl(g.u + S / 2, g.v, g.y, S / 2, 1.2, 'turn', col(0), { omega: (0.5 + d * 0.6) * (chance(0.5) ? 1 : -1), tex: 'stripe' });
    g.spin(g.u + S / 2, g.v, g.y + 0.5, S / 2 - 0.6, 1, 1.2 + d * 0.6, std(0xffffff, { map: tileTex(0xff3a5a, 'stripe') }));
    g.u += S;
  },
  fade(g, d) {
    const n = 6 + Math.round(d * 3);
    for (let i = 0; i < n; i++) { const sz = 2.5; g.u += 1.1 + d * 0.8; g.v = clamp(g.v + rr(-1.6, 1.6), -5, 5); g.box(g.u + sz / 2, g.v, g.y, sz, sz, 0.5, 'fade', W.id === 'magma' ? 0x8a5a3a : [0xffffff, 0xffe27a][i % 2]); g.u += sz; }
  },
  bounce(g, d) {
    g.u += 2.4; g.box(g.u + 2, g.v, g.y, 4, 4, 1, 'plat', col(0));
    g.box(g.u + 2, g.v, g.y + 0.25, 2.2, 2.2, 0.25, 'bounce');
    const up = 5 + d * 1.5; g.u += 4 + 3.2 + d; g.y += up;
    g.box(g.u + 2.5, g.v, g.y, 5, 5, 1, 'plat', col(2)); g.u += 5;
    if (d > 0.4) { g.box(g.u - 1.5, g.v, g.y + 0.25, 2, 2, 0.25, 'bounce'); g.u += 3.4; g.y += 4; g.box(g.u + 2, g.v, g.y, 4, 4, 1, 'plat', col(4)); g.u += 4; }
  },
  beam(g, d) {
    const wd = lerp(1.3, 0.75, d); g.u += 1.6; let dir = chance(0.5) ? 1 : -1;
    for (let i = 0; i < 3 + Math.round(d * 2); i++) {
      const L = rr(5, 7); g.box(g.u + L / 2, g.v, g.y, L, wd, 0.6, 'plat', col(i + 1)); g.u += L;
      if (i % 2 === 0) { const L2 = rr(3, 5); g.box(g.u + wd / 2, g.v + (dir * L2) / 2, g.y, wd, L2, 0.6, 'plat', col(i + 3)); g.v += dir * L2; g.u += wd; dir = -dir; }
    }
  },
  candybeam(g, d) {
    const wd = lerp(1.4, 0.9, d); g.u += 1.6;
    for (let i = 0; i < 3 + Math.round(d * 2); i++) { const L = rr(5, 7), mv = i % 2 === 1; g.box(g.u + L / 2, g.v, g.y, L, wd, 0.6, 'plat', [0xff4f7a, 0x4fd1a0, 0x7a8aff][i % 3], { tex: 'stripe', ...(mv ? { move: { axis: 's', amp: 1.6 + d, sp: 0.8 + d * 0.6, ph: i } } : {}) }); g.u += L + (mv ? 0.6 : 0); }
  },
  clouds(g, d) {
    const n = 5 + Math.round(d * 3);
    for (let i = 0; i < n; i++) { const r = lerp(1.9, 1.2, d); g.u += 1.6 + d * 1.2; g.v = clamp(g.v + rr(-2, 2), -5, 5); g.y += rr(-0.3, 0.7); const s = g.cyl(g.u + r, g.v, g.y, r, 0.9, 'sink', 0xffffff, { tex: 'tile' }); s.sinkSp = 1.1 + d * 1.2; puffCloud(s); g.u += r * 2; }
  },
  stones(g, d) {
    const n = 5 + Math.round(d * 3), start = g.u; let maxY = g.y;
    for (let i = 0; i < n; i++) { const r = lerp(1.3, 0.85, d); g.u += 1.8 + d * 1.3 + rr(0, 0.5); g.v = clamp(g.v + rr(-2, 2), -5, 5); const top = g.y + rr(-0.4, 0.8); maxY = Math.max(maxY, top); g.cyl(g.u + r, g.v, top, r, 4, 'plat', col(i), d > 0.3 && i % 3 === 1 ? { move: { axis: 'y', amp: 1, sp: 1 + d, ph: i }, taper: 1.25 } : { taper: 1.25 }); g.u += r * 2; }
    g.box((start + g.u) / 2, 0, g.y - 2.5, g.u - start + 4, 16, 0.6, 'kill', 0, { mat: lavaMat });
  },
  geysers(g, d) {
    const n = 4 + Math.round(d * 2); g.u += 2.4;
    for (let i = 0; i < n; i++) {
      const L = 3.2; g.box(g.u + L / 2, g.v, g.y, L, 3.2, 1, 'plat', col(i)); g.u += L;
      const gap = 1.8 + d * 0.6; g.box(g.u + gap / 2, g.v, g.y - 1.2, gap - 0.2, 2.6, 4.5, 'kill', 0, { mat: lavaMat, move: { axis: 'y', amp: 2.3, sp: 1.3 + d * 0.8, ph: i * 1.9 } });
      g.u += gap;
    }
    g.box(g.u + 1.5, g.v, g.y, 3, 3.2, 1, 'plat', col(1)); g.u += 3;
  },
  wind(g, d) {
    const L = 18 + d * 6, wd = lerp(3.2, 2.2, d); g.u += 2.4;
    g.box(g.u + L / 2, g.v, g.y, L, wd, 1, 'plat', col(0));
    for (let x = 6; x < L - 3; x += 7) g.box(g.u + x, g.v, g.y + 0.6, 0.5, wd, 0.6, 'kill');
    g.wind(g.u, g.u + L, g.v, wd + 6, (chance(0.5) ? 1 : -1) * (3.5 + d * 2.5), 3.2);
    g.u += L;
  },
  floes(g, d) {
    const n = 3 + Math.round(d * 2), start = g.u;
    for (let i = 0; i < n; i++) { const r = lerp(1.8, 1.3, d); g.u += 2.2 + d; g.cyl(g.u + r, g.v, g.y, r, 0.6, 'plat', 0xe8f6ff, { move: { axis: 's', amp: 2.4 + d * 1.6, sp: 0.6 + d * 0.6, ph: i * 2 } }); g.u += r * 2; }
    g.box((start + g.u) / 2, g.v, g.y - 1.4, g.u - start + 4, 16, 0.4, 'kill', 0, { mat: waterMat });
  },
  icicles(g, d) {
    const L = 18 + d * 6, wd = 3.4; g.u += 2.4;
    g.box(g.u + L / 2, g.v, g.y, L, wd, 1, 'plat', col(2));
    g.box(g.u + L / 2, g.v, g.y + 4.6, L, wd + 1, 0.6, 'plat', 0xb8e0ff, { glass: true });
    for (let x = 4; x < L - 2; x += rr(2.6, 3.4) - d * 0.4) {
      if (chance(0.5)) { // hanging icicle: don't jump here
        const [ix, iz] = g.P(g.u + x, g.v + rr(-0.8, 0.8)); icicle(ix, g.y + 4.0, iz, true); g.box(g.u + x, g.v, g.y + 4.0, 0.8, wd, 1.7, 'kill', 0, { mat: new THREE.MeshBasicMaterial({ visible: false }) });
      } else { const [ix, iz] = g.P(g.u + x, g.v); icicle(ix, g.y, iz, false, wd); g.box(g.u + x, g.v, g.y + 0.6, 0.5, wd, 0.6, 'kill', 0, { mat: new THREE.MeshBasicMaterial({ visible: false }) }); }
    }
    g.u += L;
  },
  speed(g, d) {
    g.u += 2.4; g.box(g.u + 3, g.v, g.y, 6, 3.4, 1, 'plat', col(1));
    g.box(g.u + 4.2, g.v, g.y + 0.08, 2.2, 2.6, 0.08, 'speed', 0, { boost: 22 + d * 3, rot: g.h === 0 ? -Math.PI / 2 : g.h === 1 ? 0 : Math.PI });
    g.u += 6; const gap = 9 + d * 3; g.u += gap; g.y += rr(-1, 0.5);
    g.box(g.u + 3, g.v, g.y, 6, 4, 1, 'plat', col(3)); g.u += 6;
  },
  blink(g, d) {
    const n = 6 + Math.round(d * 3), per = 2.2 - d * 0.5;
    for (let i = 0; i < n; i++) { const sz = 2.4; g.u += 1.3 + d * 0.6; g.v = clamp(g.v + rr(-1.6, 1.6), -5, 5); g.box(g.u + sz / 2, g.v, g.y, sz, sz, 0.4, 'blink', i % 2 ? 0xff3af0 : 0x3af0ff, { period: per, ph: i % 2 ? 0.5 : 0 }); g.u += sz; }
  },
  lasers(g, d) {
    const L = 18 + d * 8, wd = 3; g.u += 2.4;
    g.box(g.u + L / 2, g.v, g.y, L, wd, 1, 'plat', col(2));
    let k = 0;
    for (let x = 5; x < L - 2; x += 4.2 - d * 0.6, k++) {
      const low = k % 2 === 1;
      if (low) g.box(g.u + x, g.v, g.y + 0.6, 0.15, wd, 0.15, 'kill', 0, { mat: laserMat, period: 2.4, ph: k * 0.3, laser: true });
      else g.box(g.u + x, g.v, g.y + 3, 0.15, wd, 3, 'kill', 0, { mat: laserMat, period: 2.2 - d * 0.4, ph: k * 0.37, laser: true });
      for (const sv of [-1, 1]) g.box(g.u + x, g.v + sv * (wd / 2 + 0.2), g.y + 3.2, 0.4, 0.4, 3.2, 'plat', 0x3a3a4a);
    }
    g.u += L;
  },
  // ---------- set pieces ----------
  lighthouse(g, d) {
    const R = 2.4, cx = g.u + 9, N = 12, rise = 1.0;
    cyl(...xyz(g, cx, g.v, g.y + N * rise + 1), R, N * rise + 12, 'plat', 0xffffff, { tex: 'stripe' });
    const [lx, lz] = g.P(cx, g.v); const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe9a0 })); lamp.position.set(lx, g.y + N * rise + 2.4, lz); course.add(lamp);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 2.2, 16), std(0xd23a3a)); roof.position.set(lx, g.y + N * rise + 4.4, lz); course.add(roof);
    for (let i = 0; i < N; i++) { const a = Math.PI + (i / (N - 1)) * Math.PI * 3, rad = R + 2.2; const u = cx + Math.cos(a) * rad, v = g.v + Math.sin(a) * rad; g.cyl(u, v, g.y + (i + 1) * rise, 1.1, 0.5, 'plat', col(i)); }
    g.y += N * rise; g.u = cx + R + 3.3;
  },
  cake(g, d) {
    const cx = g.u + 9, layers = [[8, 0xffb3d1], [5.6, 0xfff07a], [3.4, 0x9fe8ff]]; let top = g.y;
    layers.forEach(([r, c], i) => { if (i) top += 2.4; cyl(...xyz(g, cx, g.v, top), r, 2.4 + (i ? 0 : 2), 'plat', c, { tex: 'stripe' }); });
    top = g.y;
    for (let i = 0; i < 2; i++) { const r0 = layers[i][0], r1 = layers[i + 1][0]; g.spin(cx, g.v, top + 0.5, r0 - 0.4, 1, (0.9 + i * 0.3) * (i ? -1 : 1), std(0xffffff, { map: tileTex(0xff3a5a, 'stripe') })); g.cyl(cx + (r0 + r1) / 2, g.v, top + 1.25, 0.8, 0.5, 'plat', 0x7affc1); top += 2.4; }
    g.y = top; g.u = cx + layers[2][0];
  },
  crater(g, d) {
    const start = g.u, cx = g.u + 8.5, N = 9, rad = 6;
    for (let i = 0; i < N; i++) { const a = Math.PI + (i / (N - 1)) * Math.PI; g.cyl(cx + Math.cos(a) * rad, g.v + Math.sin(a) * rad, g.y + i * 0.9, 1.2, 8, 'plat', col(i), { taper: 1.3 }); }
    const ey = g.y + (N - 1) * 0.9;
    g.box(cx + rad + 2 + 2.5, g.v, ey, 5, 5, 1, 'plat', col(2));
    const lava = g.box(cx, g.v, g.y - 2, (rad + 1.5) * 2, 22, 0.6, 'kill', 0, { mat: lavaMat, move: { axis: 'y', amp: 3.2, sp: 0.35, ph: -1.2 } });
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; if (Math.abs(Math.sin(a)) < 0.6) continue; const [x, z] = g.P(cx + Math.cos(a) * 11, g.v + Math.sin(a) * 11); const r = new THREE.Mesh(new THREE.ConeGeometry(rr(2, 3.5), rr(8, 14), 6), std(0x2a1a16, { flatShading: true })); r.position.set(x, g.y - 2, z); course.add(r); }
    g.y = ey; g.u = cx + rad + 2 + 5; void start; void lava;
  },
  cave(g, d) {
    GEN.icicles(g, 0.9);
    const w = g.wind(g.u - 10, g.u, g.v, 8, 4.5, 2.6); void w;
    GEN.floes(g, 0.85);
  },
  tower(g, d) {
    let side = 1; g.u += 1.6;
    for (let i = 0; i < 9; i++) { const sz = 2.4; g.box(g.u + sz / 2, g.v, g.y, sz, sz, 0.4, 'blink', i % 2 ? 0xff3af0 : 0x3af0ff, { period: 1.8, ph: i % 2 ? 0.5 : 0 }); g.u += sz + 0.6; g.y += 1.0; g.v += side * 2.2; if (Math.abs(g.v) > 4) side = -side; }
    g.box(g.u + 3, g.v, g.y, 6, 6, 1, 'plat', col(2));
    g.spin(g.u + 3, g.v, g.y + 0.5, 2.6, 2, 1.6); g.u += 6;
    GEN.truss(g, 0.9);
  },
};
const xyz = (g, u, v, y) => { const [x, z] = g.P(u, v); return [x, y, z]; };
function icicle(x, y, z, hanging, wd = 1) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.6, 8), std(0xcfeeff, { roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.85 }));
  if (hanging) { m.rotation.x = Math.PI; m.position.set(x, y - 0.8, z); course.add(m); }
  else { for (let k = -1; k <= 1; k++) { const s = m.clone(); s.scale.set(0.6, 0.38, 0.6); s.position.set(x + (k * wd) / 3.2 * 0, y + 0.3, z + (k * wd) / 3.2); course.add(s); } }
}
function puffCloud(s) { for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(s.r * 0.45, 12, 8), std(0xffffff, { roughness: 1, transparent: true })); const a = (k / 5) * Math.PI * 2; b.position.set(Math.cos(a) * s.r * 0.7, -0.15, Math.sin(a) * s.r * 0.7); b.scale.y = 0.6; s.m.add(b); } }

// ---------- decoration ----------
function decorate(x, y, z, i) {
  const at = (o, dx, dy, dz) => { o.position.set(x + dx, y + dy, z + dz); course.add(o); return o; };
  const sideZ = (chance(0.5) ? 1 : -1) * rr(10, 22), dx = rr(-4, 4);
  if (W.id === 'isles') {
    const isl = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(rr(3, 5), rr(1, 2), rr(3, 5), 9), std(0x8a6a4a, { flatShading: true })); base.position.y = -2; isl.add(base);
    const grass = new THREE.Mesh(new THREE.CylinderGeometry(base.geometry.parameters.radiusTop + 0.2, base.geometry.parameters.radiusTop, 0.6, 9), std(0x4fd17a, { flatShading: true })); isl.add(grass);
    isl.add(palm(rr(-1, 1), 0.3, rr(-1, 1)));
    at(isl, dx, rr(-6, 6), sideZ);
  } else if (W.id === 'candy') {
    const lol = new THREE.Group(); const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 6, 8), std(0xffffff)); stick.position.y = 3; lol.add(stick);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.4, 24), std(0xffffff, { map: tileTex([0xff4f7a, 0x7a8aff, 0x4fd1a0][i % 3], 'stripe') })); disc.rotation.x = Math.PI / 2; disc.position.y = 7; lol.add(disc); lol.userData.spin = 0.3;
    at(lol, dx, rr(-8, 2), sideZ);
    const gd = new THREE.Mesh(new THREE.SphereGeometry(rr(1.5, 3), 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), std([0xff6fb5, 0x7affc1, 0xfff07a, 0xb98cff][i % 4], { roughness: 0.25 })); at(gd, -dx, rr(-12, -4), -sideZ * 1.3);
  } else if (W.id === 'magma') {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(rr(1.5, 3.5)), std(0x2a1e1a, { flatShading: true, emissive: 0x3a0800, emissiveIntensity: 0.3 })); r.userData.spin = rr(0.1, 0.3); at(r, dx, rr(-4, 8), sideZ);
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(rr(2, 4), 40), new THREE.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: 0.8, side: THREE.DoubleSide })); at(fall, -dx * 3, -14, -sideZ * 2.2).userData.face = true;
  } else if (W.id === 'frost') {
    const t = new THREE.Group(); t.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 2, 6), std(0x4a3020)), {})); t.children[0].position.y = 1;
    for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.2 - k * 0.55, 2.6, 8), std(k === 2 ? 0xffffff : 0x2a6a4a, { flatShading: true })); c.position.y = 2.4 + k * 1.4; t.add(c); }
    const rock = new THREE.Mesh(new THREE.CylinderGeometry(3, 1.2, 4, 7), std(0xeef6ff, { flatShading: true })); rock.position.y = -2; t.add(rock); at(t, dx, rr(-6, 4), sideZ);
    const cr = new THREE.Mesh(new THREE.OctahedronGeometry(rr(1, 2)), std(0x9fe8ff, { transparent: true, opacity: 0.7, roughness: 0.05, emissive: 0x2a6a9a, emissiveIntensity: 0.4 })); cr.scale.y = 2; cr.userData.spin = 0.4; at(cr, -dx, rr(-2, 6), -sideZ);
  } else if (W.id === 'jungle') {
    const t = new THREE.Group(); const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.7, 9, 8), std(0x5a3a1a)); trunk.position.y = 4.5; t.add(trunk);
    for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.SphereGeometry(rr(2, 3), 10, 8), std([0x3a8a3a, 0x2a7a4a, 0x4aa04a][k % 3], { flatShading: true })); c.position.set(rr(-1.5, 1.5), 8.5 + rr(0, 2), rr(-1.5, 1.5)); t.add(c); }
    const isl = new THREE.Mesh(new THREE.CylinderGeometry(4, 1.5, 5, 8), std(0x6a5a3a, { flatShading: true })); isl.position.y = -2.5; t.add(isl); at(t, dx, rr(-8, 2), sideZ);
    const ru = new THREE.Group(); for (let k = 0; k < 3; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, rr(3, 7), 1.2), std(0x8a8a6a, { flatShading: true })); p.position.set(k * 2.2 - 2.2, p.geometry.parameters.height / 2, 0); p.rotation.z = rr(-0.08, 0.08); ru.add(p); }
    const lin = new THREE.Mesh(new THREE.BoxGeometry(6, 0.9, 1.4), std(0x7a7a5a)); lin.position.y = 7.2; ru.add(lin); at(ru, -dx, rr(-10, -2), -sideZ);
  } else if (W.id === 'desert') {
    if (i % 4 === 0) { const py = new THREE.Mesh(new THREE.ConeGeometry(rr(8, 14), rr(8, 12), 4), std(0xe0b86a, { flatShading: true })); py.rotation.y = Math.PI / 4; at(py, dx, rr(-24, -14), sideZ * 2.2); }
    const ca = new THREE.Group(); const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 3, 4, 8), std(0x3a9a4a)); body.position.y = 2; ca.add(body);
    for (const sd of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.2, 4, 8), std(0x3a9a4a)); arm.position.set(sd * 0.8, 2.4 + sd * 0.3, 0); ca.add(arm); }
    const mesa = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.6, 4, 7), std(0xc8844a, { flatShading: true })); mesa.position.y = -2; ca.add(mesa); at(ca, -dx, rr(-6, 2), -sideZ);
  } else if (W.id === 'reef') {
    for (let k = 0; k < 2; k++) { const co = new THREE.Group(); const col2 = [0xff6a8a, 0xffa04a, 0xa07aff, 0x3ae0d0][(i + k) % 4];
      for (let b = 0; b < 5; b++) { const br = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, rr(1.5, 3.5), 4, 8), std(col2, { roughness: 0.4 })); br.position.set(rr(-1, 1), 1.5, rr(-1, 1)); br.rotation.set(rr(-0.6, 0.6), 0, rr(-0.6, 0.6)); co.add(br); }
      at(co, k ? -dx : dx, rr(-12, -2), k ? -sideZ : sideZ); }
    const bub = new THREE.Mesh(new THREE.SphereGeometry(rr(0.3, 0.8), 10, 8), std(0xdff8ff, { transparent: true, opacity: 0.45, roughness: 0.05 })); bub.userData.spin = 0.5; at(bub, dx * 0.5, rr(2, 8), sideZ * 0.6);
  } else if (W.id === 'storm') {
    const cl = new THREE.Group(); for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(rr(1.8, 3.2), 12, 8), std(0x5a6480, { roughness: 1 })); b.position.set(rr(-4, 4), rr(-0.6, 0.6), rr(-2, 2)); cl.add(b); }
    at(cl, dx, rr(-4, 10), sideZ);
    if (i % 3 === 0) { const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.25, 12, 0.25), new THREE.MeshBasicMaterial({ color: 0xfff6a0 })); bolt.rotation.z = rr(-0.3, 0.3); at(bolt, -dx, rr(-4, 2), -sideZ); }
  } else if (W.id === 'palace') {
    const pc = new THREE.Group(); const gold = std(0xffd23f, { metalness: 0.7, roughness: 0.25, emissive: 0x6a4a00, emissiveIntensity: 0.3 });
    const col3 = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 10, 16), std(0xf4efe4)); col3.position.y = 5; pc.add(col3);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 2.4), gold); cap.position.y = 10.2; pc.add(cap);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 12), gold); orb.position.y = 11.3; pc.add(orb); at(pc, dx, rr(-12, -4), sideZ);
    const cr = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.25, 8, 6), gold); cr.userData.spin = 0.8; at(cr, -dx, rr(2, 8), -sideZ);
  } else {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr(2, 4), 0.18, 8, 40), new THREE.MeshBasicMaterial({ color: [0x3af0ff, 0xff3af0, 0x7a5aff][i % 3] })); ring.userData.spin = rr(0.3, 0.9); at(ring, dx, rr(-2, 10), sideZ);
    const cube = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), std(0x120428, { emissive: [0x3af0ff, 0xff3af0][i % 2], emissiveIntensity: 0.5 })); cube.userData.spin = 0.7; at(cube, -dx, rr(-6, 8), -sideZ);
  }
}
function palm(x, y, z) { const p = new THREE.Group(); p.position.set(x, y, z); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 4, 7), std(0x8a5a2a)); tr.position.y = 2; tr.rotation.z = 0.15; p.add(tr); for (let k = 0; k < 6; k++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.5, 3, 4), std(0x2fae4a, { flatShading: true })); l.position.set(Math.cos(k) * 1.2 + 0.3, 3.9, Math.sin(k) * 1.2); l.rotation.set(Math.sin(k) * 1.3, 0, -Math.cos(k) * 1.3); p.add(l); } return p; }

// ---------- checkpoints and world assembly ----------
function checkpoint(n, cx, cy, cz, h) {
  box(cx, cy, cz, 6, 1.2, 6, 'plat', col(n), { tex: 'tile' });
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.12, 28), std(0x5aff9a, { emissive: 0x1aaa4a, emissiveIntensity: 0.9 })); pad.position.set(cx, cy + 0.06, cz); course.add(pad);
  const [sx, sz] = [-HEAD[h][1], HEAD[h][0]];
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.4, 8), std(0xdddddd, { metalness: 0.6 })); pole.position.set(cx - sx * 2.4, cy + 1.7, cz - sz * 2.4); course.add(pole);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 0.05), std(0x5aff9a, { emissive: 0x1a8a3a })); flag.position.set(cx - sx * 2.4, cy + 3.0, cz - sz * 2.4); course.add(flag);
  if (n > 0) label(String(WI * 10 + n + 1), cx - sx * 2.4, cy + 4.1, cz - sz * 2.4);
  cps.push({ n, x: cx, y: cy, z: cz, yaw: yawOf(h), pad, flag, hit: false });
}
function buildWorld(wi) {
  WI = wi; W = WORLDS[wi]; course.clear(); solids = []; spinners = []; winds = []; cps = []; finish = null; lowest = 0; seed = 4321 + wi * 777;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, map: canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, W.sky[0]); gr.addColorStop(0.55, W.sky[1]); gr.addColorStop(1, W.sky[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) }));
  course.add(sky);
  scene.background = new THREE.Color(W.sky[1]); scene.fog = new THREE.Fog(W.fog, 90, 450);
  course.add(new THREE.HemisphereLight(W.amb[0], W.amb[1], 0.9)); sun.color.setHex(W.sun);
  let x = 0, y = 10, z = 0, h = 0;
  const pool = [...W.pool];
  for (let s = 0; s < 10; s++) {
    const cx = x + HEAD[h][0] * 3, cz = z + HEAD[h][1] * 3;
    // turn at the checkpoint: never go back the way we came
    const nh = h === 0 ? (chance(0.5) ? 0 : chance(0.5) ? 1 : 2) : 0;
    checkpoint(s, cx, y, cz, nh); h = nh;
    const g = builder(cx + HEAD[h][0] * 3, y, cz + HEAD[h][1] * 3, h);
    const d = clamp(wi * 0.17 + (s / 9) * 0.3, 0, 1);
    if (s === 9) GEN[W.finale](g, d);
    else {
      const a = pool[(s * 2) % pool.length], b = pool[(s * 2 + 1 + wi) % pool.length];
      GEN[a](g, d);
      if (s > 0 || wi > 0) { g.u += 0.0; GEN[b === a ? pool[(s + 3) % pool.length] : b](g, d); }
    }
    g.u += rr(2.3, 3);
    [x, z] = g.P(g.u, g.v); y = g.y;
    for (let k = 0; k < 3; k++) { const [dx, dz] = g.P(g.u * (k + 0.5) / 3, g.v); decorate(dx, y, dz, s * 3 + k); }
  }
  // finish
  const fx = x + HEAD[h][0] * 6, fz = z + HEAD[h][1] * 6;
  box(fx, y, fz, 12, 1.5, 12, 'plat', 0xffd23f);
  const arch = new THREE.Group(); arch.position.set(fx + HEAD[h][0] * 3, y, fz + HEAD[h][1] * 3); arch.rotation.y = h === 0 ? 0 : Math.PI / 2; course.add(arch);
  const am = std(0xffd23f, { emissive: 0xaa7a00, emissiveIntensity: 0.6, metalness: 0.5, roughness: 0.3 });
  for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.8, 6, 0.8), am); p.position.set(0, 3, sd * 3); arch.add(p); }
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 6.8), am); top.position.y = 6.2; arch.add(top);
  const portal = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.6), new THREE.MeshBasicMaterial({ color: 0x8fe3ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide })); portal.rotation.y = Math.PI / 2; portal.position.y = 2.9; arch.add(portal);
  const cup = new THREE.Group(); cup.position.set(fx - HEAD[h][0] * 2, y, fz - HEAD[h][1] * 2);
  for (const [r1, r2, hh, yy] of [[0.9, 0.5, 1.2, 2.4], [0.15, 0.15, 0.9, 1.4], [0.6, 0.7, 0.3, 0.95]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, hh, 20), am); m.position.y = yy; m.castShadow = true; cup.add(m); }
  course.add(cup);
  finish = { x: arch.position.x, y, z: arch.position.z, h, portal, cup };
  label('FINISH', arch.position.x, y + 7.4, arch.position.z, '#ffd23f', 1.6);
  killY = lowest - 18;
  // below
  const ground = { sea: [0x2a8fd8, 0.2], clouds: [W.id === 'storm' ? 0x4a5470 : 0xfff0f8, 0.9], lava: [0xff5a1a, 0.3], snow: [0xeef6ff, 0.9], grid: [0x0a0418, 0.5], swamp: [0x3a6a3a, 0.4], sand: [0xe6c27a, 1], deep: [0x0a4a7a, 0.15], gold: [0xd8a83a, 0.35] }[W.below];
  const gm = std(ground[0], { roughness: ground[1], emissive: W.below === 'lava' ? 0xff3a00 : 0, emissiveIntensity: W.below === 'lava' ? 0.9 : 0 });
  if (W.below === 'grid') { gm.map = canvasTex(128, 128, (g, w, hh) => { g.fillStyle = '#0a0418'; g.fillRect(0, 0, w, hh); g.strokeStyle = '#7a3aff'; g.lineWidth = 3; g.strokeRect(0, 0, w, hh); }); gm.map.repeat.set(160, 160); gm.emissive.setHex(0x3a1a7a); gm.emissiveMap = gm.map; gm.emissiveIntensity = 1; }
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600, 32, 32), gm); gr.rotation.x = -Math.PI / 2; gr.position.set(x / 2, lowest - 22, z / 2); gr.receiveShadow = true; course.add(gr);
  buildFx();
  $('world').textContent = `WORLD ${wi + 1} · ${W.name}`; $('stT').textContent = STAGES;
}
const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 150 }); scene.add(sun, sun.target);
// world particles (snow, embers, sparkles, stars, gulls)
let fx = null;
function buildFx() {
  if (fx) scene.remove(fx);
  const n = 500, pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = (Math.random() - 0.5) * 60;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = { gulls: 0xffffff, sparkle: 0xffffff, embers: 0xff8a2a, snow: 0xffffff, stars: 0xbfa8ff }[W.fx];
  fx = new THREE.Points(geo, new THREE.PointsMaterial({ color: c, size: W.fx === 'snow' ? 0.18 : 0.12, transparent: true, opacity: W.fx === 'gulls' ? 0.0 : 0.85, depthWrite: false }));
  fx.userData.v = { snow: -2.2, embers: 2.4, sparkle: 0.4, stars: 0.1, gulls: 0 }[W.fx]; scene.add(fx);
}

// ---------- player ----------
const outfit = outfitById(Equip.outfit);
const me = new Character({ name: Hub.name(), team: 'A', outfit, avatar: resolveAvatar(Equip.avatar, outfit), skins: { ...Equip.skins }, loadout: ['fists', 'fists', 'fists', 'fists'] });
me.setShadow(true); scene.add(me.root);
const hideGuns = () => { for (const k in me.guns) me.guns[k].visible = false; for (const k in me.guns2 || {}) me.guns2[k].visible = false; };
hideGuns();
const blob = new THREE.Mesh(new THREE.CircleGeometry(0.45, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false })); blob.rotation.x = -Math.PI / 2; scene.add(blob);
const CAMS = ['FIRST PERSON', 'SHOULDER', 'CLASSIC'];
const P = { vy: 0, ground: null, dead: 0, cp: 0, t: 0, deaths: 0, jumpBuf: 0, coyote: 0, started: false, done: false, yaw: -Math.PI / 2, pitch: -0.25, dist: 9, vx: 0, vz: 0, wi: 0, cam: save.cam || 0, climb: 0, boost: null, bob: 0, land: 0 };
const R = 0.4, H = 2.0;
function respawn() {
  const c = cps[P.cp]; me.resetForRound({ x: c.x, y: c.y, z: c.z, yaw: c.yaw }); me.isPlayer = false; me.pos.set(c.x, c.y + 0.05, c.z);
  P.vy = 0; P.vx = P.vz = 0; P.ground = null; P.dead = 0; P.yaw = c.yaw; P.pitch = P.cam === 0 ? -0.1 : -0.3; P.boost = null; hideGuns();
  for (const s of solids) { if (s.kind === 'fade') { s.t = 0; s.off = 0; s.m.visible = true; s.m.material.opacity = 1; } if (s.kind === 'sink') s.sinkOff = 0; }
  setCamMode(P.cam, true);
}
function die() {
  if (P.dead || P.done) return;
  if (window.ADOwner && (ADOwner.has('god') || ADOwner.has('fly') || ADOwner.has('build'))) { if (me.pos.y < killY) respawn(); return; } P.dead = 0.7; P.deaths++; $('deaths').textContent = P.deaths;
  P.stuck = (P.stuck || 0) + 1; if (P.stuck >= 3 && !P.done) $('skip').classList.remove('hidden');
  for (let k = 0; k < 16; k++) puff(me.pos, 0xffffff); me.root.visible = false; oof();
}
function skipStage() {
  if (!P.started || P.done) return;
  if (P.cp + 1 < cps.length) { const c = cps[P.cp + 1]; c.hit = true; P.cp = c.n; setProgress(); save.w = P.wi; save.s = P.cp; save.t = P.t; store(); respawn(); center(`STAGE ${WI * 10 + c.n + 1}`, 900); ding(); }
  else { me.pos.set(finish.x, finish.y + 0.1, finish.z); }
}
window.addEventListener('ad-owner-once', (e) => { if (e.detail === 'skip') skipStage(); if (e.detail === 'world' && P.started && !P.done) { me.pos.set(finish.x, finish.y + 0.1, finish.z); } });
function setCamMode(m, quiet) {
  P.cam = m; save.cam = m; store(); $('cam').textContent = '👁 ' + CAMS[m]; $('dot').classList.toggle('on', m < 2 && P.started && !P.done);
  camera.fov = m === 0 ? Settings.fov || 78 : 70; camera.updateProjectionMatrix();
  if (!quiet) tipL(CAMS[m] + ' VIEW', 1200);
}
function startWorld(wi, fromCp = 0) {
  P.wi = wi; buildWorld(wi); P.cp = fromCp; P.t = fromCp ? save.t || 0 : 0; P.deaths = fromCp ? save.wdeaths || 0 : 0; P.done = false; P.started = true;
  for (const c of cps) c.hit = c.n <= fromCp;
  respawn(); setProgress(); $('deaths').textContent = P.deaths;
  $('hud').classList.remove('hidden'); $('pad').classList.toggle('hidden', !matchMedia('(pointer:coarse)').matches);
  center(`WORLD ${wi + 1}\n${W.name}`, 2000); tipL(W.tip.toUpperCase(), 3000);
}
function setProgress() { $('stN').textContent = WI * 10 + P.cp + 1; $('progF').style.width = `${((WI * 10 + P.cp) / STAGES) * 100}%`; P.stuck = 0; $('skip').classList.add('hidden'); }

// ---------- physics ----------
const active = (s) => !(s.kind === 'fade' && s.off > 0) && !(s.kind === 'blink' && !s.on) && !(s.laser && !s.on);
function overlap(px, py, pz, s, m = 0) {
  if (py + H - m <= s.y - s.h || py + m >= s.y) return false;
  if (s.cyl) return Math.hypot(px - s.x, pz - s.z) < s.r + R - m;
  return px + R - m > s.x - s.w / 2 && px - R + m < s.x + s.w / 2 && pz + R - m > s.z - s.d / 2 && pz - R + m < s.z + s.d / 2;
}
const onTop = (s) => (s.cyl ? Math.hypot(me.pos.x - s.x, me.pos.z - s.z) < s.r + R * 0.5 : me.pos.x + R > s.x - s.w / 2 && me.pos.x - R < s.x + s.w / 2 && me.pos.z + R > s.z - s.d / 2 && me.pos.z - R < s.z + s.d / 2);
function pushOut(s, axis) {
  if (s.cyl) { const dx = me.pos.x - s.x, dz = me.pos.z - s.z, l = Math.hypot(dx, dz) || 1; me.pos.x = s.x + (dx / l) * (s.r + R); me.pos.z = s.z + (dz / l) * (s.r + R); return; }
  if (axis === 'x') { me.pos.x = me.pos.x < s.x ? s.x - s.w / 2 - R : s.x + s.w / 2 + R; P.vx = 0; }
  else { me.pos.z = me.pos.z < s.z ? s.z - s.d / 2 - R : s.z + s.d / 2 + R; P.vz = 0; }
}
function step(dt, inX, inZ, jump, sprint) {
  const ice = P.ground && P.ground.ice, acc = P.ground ? (ice ? 2.4 : 16) : 5.5, sp = sprint ? 12.5 : 10;
  P.vx += (inX * sp - P.vx) * Math.min(1, acc * dt); P.vz += (inZ * sp - P.vz) * Math.min(1, acc * dt);
  if (P.ground) P.coyote = 0.12; else P.coyote -= dt;
  if (jump) P.jumpBuf = 0.15; else P.jumpBuf -= dt;
  if (P.jumpBuf > 0 && P.coyote > 0) { P.vy = 15.5; P.jumpBuf = 0; P.coyote = 0; P.ground = null; jumpSnd(); }
  P.climb -= dt;
  if (window.ADOwner && ADOwner.has('fly')) { const up = (keys[' '] ? 1 : 0) - (keys.c || keys.control ? 1 : 0); P.vy += (up * 14 - P.vy) * Math.min(1, 10 * dt); P.coyote = 0; P.jumpBuf = 0; }
  else if (P.climb > 0 && Math.hypot(inX, inZ) > 0.2) P.vy = 7; else P.vy = Math.max(P.vy - 42 * dt, -45);
  let bx = 0, bz = 0;
  if (P.ground && P.ground.belt) { bx = P.ground.belt.x; bz = P.ground.belt.z; }
  if (P.boost) { P.boost.t -= dt; bx += P.boost.v.x; bz += P.boost.v.z; if (P.boost.t <= 0 || (P.ground && P.boost.t < 0.5)) P.boost = null; }
  for (const w of winds) if (w.on && me.pos.x > w.x0 && me.pos.x < w.x1 && me.pos.z > w.z0 && me.pos.z < w.z1 && me.pos.y > w.y0 && me.pos.y < w.y1) { bx += w.vec.x; bz += w.vec.z; }
  const near = solids.filter((s) => active(s) && Math.abs(s.x - me.pos.x) < s.w / 2 + 6 && Math.abs(s.z - me.pos.z) < s.d / 2 + 6);
  for (const axis of ['x', 'z']) {
    me.pos[axis] += (axis === 'x' ? P.vx + bx : P.vz + bz) * dt;
    for (const s of near) if (overlap(me.pos.x, me.pos.y, me.pos.z, s, s.kind === 'kill' ? 0.06 : 0)) {
      if (s.kind === 'kill') return die();
      if (me.pos.y > s.y - 0.45) { me.pos.y = s.y; continue; }
      if (s.kind === 'truss') P.climb = 0.12;
      pushOut(s, axis);
    }
  }
  me.pos.y += P.vy * dt; const wasGround = P.ground; P.ground = null;
  for (const s of near) if (overlap(me.pos.x, me.pos.y, me.pos.z, s, s.kind === 'kill' ? 0.06 : 0)) {
    if (s.kind === 'kill') return die();
    if (P.vy <= 0) { me.pos.y = s.y; if (P.vy < -18) P.land = 1; P.vy = 0; P.ground = s; }
    else { me.pos.y = s.y - s.h - H; P.vy = 0; }
  }
  if (!P.ground && P.vy <= 0) for (const s of near) if (s.kind !== 'kill' && onTop(s) && Math.abs(me.pos.y - s.y) < 0.03) { P.ground = s; break; }
  const gs = P.ground;
  if (gs) {
    if (gs.kind === 'bounce') { P.vy = 25; P.ground = null; boing(); for (let k = 0; k < 8; k++) puff(me.pos, 0xff8ae0); }
    else if (gs.kind === 'speed' && (!P.boost || P.boost.t < 0.3)) { P.boost = { v: gs.boost.clone(), t: 0.9 }; P.vy = 11; P.ground = null; zoom(); for (let k = 0; k < 8; k++) puff(me.pos, 0xffc83a); }
    else if (gs.kind === 'fade' && !gs.t && !gs.off) gs.t = 0.55;
  }
  if (!wasGround && P.ground && P.cam === 0) P.land = Math.max(P.land, 0.4);
  if (me.pos.y < killY) die();
  for (const sp2 of spinners) {
    const dx = me.pos.x - sp2.x, dz = me.pos.z - sp2.z; if (Math.hypot(dx, dz) > sp2.len + 1 || me.pos.y > sp2.y + 0.2 || me.pos.y + H < sp2.y - 0.3) continue;
    for (let a = 0; a < sp2.arms; a++) { const ang = sp2.a + (a * Math.PI) / sp2.arms, ux = Math.cos(ang), uz = -Math.sin(ang), t = clamp(dx * ux + dz * uz, -sp2.len, sp2.len); if (Math.hypot(dx - ux * t, dz - uz * t) < R + 0.12) return die(); }
  }
  for (const c of cps) if (!c.hit && Math.hypot(me.pos.x - c.x, me.pos.z - c.z) < 2.6 && Math.abs(me.pos.y - c.y) < 0.6) {
    c.hit = true; if (c.n > P.cp) { P.cp = c.n; setProgress(); save.w = P.wi; save.s = P.cp; save.t = P.t; save.wdeaths = P.deaths; store(); center(`STAGE ${WI * 10 + c.n + 1}`, 900); ding(); for (let k = 0; k < 14; k++) puff(new THREE.Vector3(c.x, c.y + 1, c.z), 0x5aff9a); c.pad.material.color.setHex(0xffd23f); c.pad.material.emissive.setHex(0xaa7a00); }
  }
  if (finish && !P.done && Math.hypot(me.pos.x - finish.x, me.pos.z - finish.z) < 2.2 && me.pos.y < finish.y + 6) worldDone();
}
async function worldDone() {
  P.done = true; document.exitPointerLock?.(); fanfare(); $('progF').style.width = `${((WI + 1) / WORLDS.length) * 100}%`; $('dot').classList.remove('on');
  for (let k = 0; k < 40; k++) puff(new THREE.Vector3(finish.x, finish.y + 2 + Math.random() * 3, finish.z), [0xffd23f, 0x8fe3ff, 0xff6fb5][k % 3]);
  const wi = P.wi; save.unlocked = Math.max(save.unlocked, Math.min(WORLDS.length, wi + 2)); save.w = Math.min(WORLDS.length - 1, wi + 1); save.s = 0; save.t = 0; save.wdeaths = 0;
  const best = save.best[wi]; if (!best || P.t < best) save.best[wi] = Math.round(P.t); store();
  const secs = P.t, fmt = (s) => `${(s / 60) | 0}:${String((s | 0) % 60).padStart(2, '0')}`;
  setTimeout(async () => {
    $('endT').innerHTML = wi === WORLDS.length - 1 ? 'OBBY <i>CLEARED</i>' : `WORLD ${wi + 1} <i>DONE</i>`;
    $('endR').innerHTML = `<div><span>WORLD</span><b>${W.name}</b></div><div><span>TIME</span><b>${fmt(secs)}</b></div><div><span>BEST</span><b>${fmt(save.best[wi])}</b></div><div><span>FALLS</span><b>${P.deaths}</b></div>`;
    $('next').textContent = wi === WORLDS.length - 1 ? 'PLAY AGAIN' : 'NEXT WORLD'; $('endK').textContent = '';
    $('end').classList.remove('hidden'); $('hud').classList.add('hidden');
    const r = await Hub.result('obby', true, W.level, secs, 10);
    if (r) { $('keys').textContent = r.coins.toLocaleString(); $('endK').textContent = r.gained ? `+${r.gained} 🔑 KEYS` : 'No keys this time (daily limit or too quick).'; }
  }, 1600);
}


// ---------- owner build mode: move, add and delete parts live. Nothing is saved: the world resets when you leave or restart ----------
const BUILD = { held: null, dist: 7, col: 0x41b8f0, ray: new THREE.Raycaster(), hint: null, sel: null };
const buildOn = () => window.ADOwner && ADOwner.has('build') && P.started && !P.done;
function aimed() {
  BUILD.ray.setFromCamera(new THREE.Vector2(0, 0), camera); BUILD.ray.far = 60;
  const hit = BUILD.ray.intersectObjects(solids.map((x) => x.m).filter((m) => m && m.visible), false)[0];
  return hit ? solids.find((x) => x.m === hit.object) : null;
}
function setSolidPos(sd, x, y, z) { sd.x = x; sd.y = y; sd.z = z; if (sd.base) sd.base.set(x, y, z); sd.m.position.set(x, y - sd.h / 2, z); }
function buildHint(t) {
  if (!BUILD.hint) { BUILD.hint = document.createElement('div'); BUILD.hint.id = 'buildHint'; document.body.appendChild(BUILD.hint); }
  BUILD.hint.textContent = t; BUILD.hint.style.display = t ? 'block' : 'none';
}
function buildTick() {
  if (!buildOn()) { if (BUILD.held) BUILD.held = null; if (BUILD.sel) { BUILD.sel.visible = false; } buildHint(''); return; }
  buildHint(BUILD.held ? 'HOLDING A BLOCK · G drop · wheel or [ ] closer/farther · X delete it' : 'BUILD MODE · G grab · B new block · X delete · 1-5 color · nothing is saved');
  if (!BUILD.sel) { BUILD.sel = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0xffd23f })); scene.add(BUILD.sel); }
  const t = BUILD.held || aimed();
  BUILD.sel.visible = !!t;
  if (BUILD.held) {
    const d = new THREE.Vector3(); camera.getWorldDirection(d);
    const p = camera.position.clone().addScaledVector(d, BUILD.dist), sn = (v) => Math.round(v * 2) / 2;
    setSolidPos(BUILD.held, sn(p.x), sn(p.y + BUILD.held.h / 2), sn(p.z));
  }
  if (t) { BUILD.sel.position.copy(t.m.position); BUILD.sel.scale.set((t.cyl ? t.r * 2 : t.w) + 0.08, t.h + 0.08, (t.cyl ? t.r * 2 : t.d) + 0.08); BUILD.sel.rotation.copy(t.m.rotation); }
}
function buildKey(k) {
  if (!buildOn()) return false;
  if (k === 'g') { if (BUILD.held) BUILD.held = null; else { const t = aimed(); if (t) { BUILD.held = t; BUILD.dist = Math.max(3, Math.min(30, t.m.position.distanceTo(camera.position))); t.move = null; } } return true; }
  if (k === 'x') { const t = BUILD.held || aimed(); if (t) { course.remove(t.m); solids.splice(solids.indexOf(t), 1); if (P.ground === t) P.ground = null; BUILD.held = null; puff(t.m.position, 0xffd23f); } return true; }
  if (k === 'b') { const d = new THREE.Vector3(); camera.getWorldDirection(d); const p = camera.position.clone().addScaledVector(d, 6); const nb = box(Math.round(p.x * 2) / 2, Math.round(p.y * 2) / 2, Math.round(p.z * 2) / 2, 3, 1, 3, 'plat', BUILD.col); BUILD.held = nb; BUILD.dist = 6; return true; }
  if (k === '[' || k === ']') { BUILD.dist = Math.max(3, Math.min(30, BUILD.dist + (k === ']' ? 1 : -1))); return true; }
  if ('12345'.includes(k) && k.length === 1) { BUILD.col = W.pal[(+k - 1) % W.pal.length]; return true; }
  return false;
}
addEventListener('wheel', (e) => { if (buildOn() && BUILD.held) BUILD.dist = Math.max(3, Math.min(30, BUILD.dist - Math.sign(e.deltaY))); }, { passive: true });

// ---------- input ----------
const keys = {};
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase(); keys[k] = true; if (k === ' ') e.preventDefault();
  if (!P.started || P.done) return;
  if (buildKey(k)) return;
  if (k === 'r') die();
  if (k === 'v') setCamMode((P.cam + 1) % 3);
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('click', () => { if (P.started && !P.done && !matchMedia('(pointer:coarse)').matches && document.pointerLockElement !== canvas) canvas.requestPointerLock?.(); });
addEventListener('mousemove', (e) => { if (document.pointerLockElement !== canvas) return; const s = 0.0022 * (Settings.sens || 1); P.yaw -= clamp(e.movementX, -250, 250) * s; P.pitch = clamp(P.pitch - clamp(e.movementY, -250, 250) * s, -1.5, 1.4); });
addEventListener('wheel', (e) => { if (P.cam === 2) P.dist = clamp(P.dist + Math.sign(e.deltaY) * 1.2, 4, 18); else if (P.cam === 0 && e.deltaY > 0) setCamMode(1); else if (P.cam === 1 && e.deltaY < 0) setCamMode(0); });
$('reset').addEventListener('click', () => die());
$('cam').addEventListener('click', () => setCamMode((P.cam + 1) % 3));
const stick = { x: 0, z: 0, id: null };
$('stick').addEventListener('pointerdown', (e) => { stick.id = e.pointerId; $('stick').setPointerCapture(e.pointerId); });
$('stick').addEventListener('pointermove', (e) => { if (stick.id !== e.pointerId) return; const r = $('stick').getBoundingClientRect(), dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2), l = Math.min(1, Math.hypot(dx, dy)), a = Math.atan2(dy, dx); stick.x = Math.cos(a) * l; stick.z = Math.sin(a) * l; $('stick').firstElementChild.style.transform = `translate(${stick.x * 38}px,${stick.z * 38}px)`; });
$('stick').addEventListener('pointerup', () => { stick.id = null; stick.x = stick.z = 0; $('stick').firstElementChild.style.transform = ''; });
let look = null;
canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') look = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
canvas.addEventListener('pointermove', (e) => { if (look && e.pointerId === look.id) { P.yaw -= (e.clientX - look.x) * 0.006; P.pitch = clamp(P.pitch - (e.clientY - look.y) * 0.005, -1.5, 1.4); look.x = e.clientX; look.y = e.clientY; } });
canvas.addEventListener('pointerup', () => { look = null; });
for (const b of document.querySelectorAll('#pad [data-k]')) b.addEventListener('pointerdown', (e) => { e.preventDefault(); keys[' '] = true; setTimeout(() => (keys[' '] = false), 140); });

// ---------- sound and effects ----------
let ac;
function tone(f1, f2, len, type = 'sine', vol = 0.12) { try { ac = ac || new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + 0.02); } catch {} }
const jumpSnd = () => tone(380, 620, 0.12, 'triangle', 0.08), boing = () => tone(200, 900, 0.3, 'sine', 0.15), oof = () => tone(320, 90, 0.35, 'square', 0.08), zoom = () => tone(300, 1400, 0.35, 'sawtooth', 0.06), ding = () => { tone(880, 880, 0.12); setTimeout(() => tone(1320, 1320, 0.2), 90); };
const fanfare = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, f, 0.25, 'triangle', 0.12), i * 120));
const puffs = [], puffGeo = new THREE.SphereGeometry(0.22, 8, 6);
function puff(p, c) { const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false })); m.position.set(p.x + (Math.random() - 0.5), p.y + 0.5 + Math.random() * 1.4, p.z + (Math.random() - 0.5)); m.userData.v = new THREE.Vector3((Math.random() - 0.5) * 5, 2 + Math.random() * 3, (Math.random() - 0.5) * 5); m.userData.l = 0.8; scene.add(m); puffs.push(m); }
let centerT = 0, tipT = 0;
function center(t, ms = 1500) { $('center').textContent = t; clearTimeout(centerT); centerT = setTimeout(() => ($('center').textContent = ''), ms); }
function tipL(t, ms = 1500) { $('tipL').textContent = t; clearTimeout(tipT); tipT = setTimeout(() => ($('tipL').textContent = ''), ms); }

// ---------- camera ----------
const camT = new THREE.Vector3(), tmp = new THREE.Vector3();
function blocked(p) { for (const s of solids) { if (!active(s) || s.kind === 'kill' || s.kind === 'truss') continue; if (p.y < s.y && p.y > s.y - s.h && (s.cyl ? Math.hypot(p.x - s.x, p.z - s.z) < s.r : Math.abs(p.x - s.x) < s.w / 2 && Math.abs(p.z - s.z) < s.d / 2)) return true; } return false; }
function placeCamera(dt) {
  const head = tmp.set(me.pos.x, me.pos.y + 1.65, me.pos.z);
  if (P.cam === 0) {
    const mv = Math.hypot(P.vx, P.vz) / 10, onG = !!P.ground; P.bob += dt * (onG ? mv * 11 : 0);
    P.land = damp(P.land, 0, 9, dt);
    camera.position.set(head.x, head.y + (onG ? -Math.abs(Math.cos(P.bob)) * 0.05 * mv : 0) - P.land * 0.18, head.z);
    camera.rotation.set(P.pitch, P.yaw, damp(camera.rotation.z, -(P.vx * Math.cos(P.yaw) - P.vz * Math.sin(P.yaw)) * 0.002, 10, dt));
    const target = (Settings.fov || 78) * (P.boost ? 1.15 : keys.shift ? 1.06 : 1);
    if (Math.abs(camera.fov - target) > 0.05) { camera.fov = damp(camera.fov, target, 10, dt); camera.updateProjectionMatrix(); }
    me.root.visible = false;
    return;
  }
  const back = P.cam === 1 ? 4.2 : P.dist, cp = Math.cos(P.pitch);
  const dir = new THREE.Vector3(Math.sin(P.yaw) * cp, -Math.sin(P.pitch), Math.cos(P.yaw) * cp);
  const right = new THREE.Vector3(Math.cos(P.yaw), 0, -Math.sin(P.yaw));
  const origin = head.clone().addScaledVector(right, P.cam === 1 ? 0.9 : 0).add(new THREE.Vector3(0, P.cam === 1 ? 0.35 : 0.2, 0));
  let d = back; for (let t = 0.4; t <= back; t += 0.25) { if (blocked(origin.clone().addScaledVector(dir, t))) { d = Math.max(0.5, t - 0.35); break; } }
  camT.copy(origin).addScaledVector(dir, d);
  camera.position.lerp(camT, 1 - Math.exp(-16 * dt));
  camera.rotation.set(P.pitch, P.yaw, 0);
  if (Math.abs(camera.fov - 70) > 0.05) { camera.fov = damp(camera.fov, P.boost ? 80 : 70, 10, dt); camera.updateProjectionMatrix(); }
  me.root.visible = !P.dead && d > 1.1;
}

// ---------- loop ----------
let last = performance.now(), time = 0;
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.033, (now - last) / 1000); last = now; time += dt;
  for (const s of solids) {
    if (s.move) { const o = Math.sin(time * s.move.sp + s.move.ph) * s.move.amp, nx = s.base.x + (s.move.axis === 'x' ? o : 0), ny = s.base.y + (s.move.axis === 'y' ? o : 0), nz = s.base.z + (s.move.axis === 'z' ? o : 0); const dx = nx - s.x, dy = ny - s.y, dz = nz - s.z; s.x = nx; s.y = ny; s.z = nz; s.m.position.set(nx, ny - s.h / 2, nz); if (P.ground === s && !P.dead) { me.pos.x += dx; me.pos.y += dy; me.pos.z += dz; } }
    if (s.kind === 'fade') { if (s.t > 0) { s.t -= dt; s.m.material.opacity = 0.35 + 0.65 * Math.abs(Math.sin(s.t * 30)); if (s.t <= 0) { s.t = 0; s.off = 2.6; s.m.visible = false; if (P.ground === s) P.ground = null; } } else if (s.off > 0) { s.off -= dt; if (s.off <= 0) { s.off = 0; s.m.visible = true; s.m.material.opacity = 1; } } }
    if (s.kind === 'blink' || s.laser) { const ph = ((time / s.period + s.ph) % 1 + 1) % 1, frac = s.laser ? 0.5 : 0.64, on = ph < frac, warn = ph > frac - 0.14 && ph < frac; s.on = on; s.m.visible = s.laser ? on : true; s.m.material.opacity = on ? (warn ? 0.45 + 0.4 * Math.abs(Math.sin(time * 30)) : 1) : s.laser ? 0 : 0.15; }
    if (s.kind === 'sink') { const stood = P.ground === s && !P.dead; const prev = s.sinkOff || 0; s.sinkOff = stood ? Math.max(-4, prev - s.sinkSp * dt) : Math.min(0, prev + 1.2 * dt); const dy = s.sinkOff - prev; s.y = s.base.y + s.sinkOff; s.m.position.y = s.y - s.h / 2; if (stood) me.pos.y += dy; }
    if (s.kind === 'turn') { const da = s.omega * dt; s.m.rotation.y += da; if (P.ground === s && !P.dead) { const dx = me.pos.x - s.x, dz = me.pos.z - s.z, c = Math.cos(-da), sn = Math.sin(-da); me.pos.x = s.x + dx * c - dz * sn; me.pos.z = s.z + dx * sn + dz * c; } }
  }
  for (const sp of spinners) { sp.a += sp.sp * dt; sp.g.rotation.y = sp.a; }
  for (const w of winds) { const on = Math.sin(time * (Math.PI * 2 / w.period) + w.ph) > 0.1; if (on && !w.on && P.started && Math.abs(me.pos.x - (w.x0 + w.x1) / 2) < 20 && Math.abs(me.pos.z - (w.z0 + w.z1) / 2) < 20) tipL('WIND!', 700); w.on = on; }
  killMat.emissiveIntensity = 0.9 + Math.sin(time * 5) * 0.35; lavaMat.emissiveIntensity = 1.1 + Math.sin(time * 2) * 0.3;
  for (const ch of course.children) { if (ch.userData.spin) ch.rotation.y += ch.userData.spin * dt; if (ch.userData.face) ch.lookAt(camera.position.x, ch.position.y, camera.position.z); }
  if (finish) { finish.cup.rotation.y += dt * 1.5; finish.portal.material.opacity = 0.45 + Math.sin(time * 3) * 0.15; }
  for (const c of cps) c.flag.rotation.y = Math.sin(time * 2 + c.n) * 0.25;
  if (fx) { const a = fx.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) + fx.userData.v * dt * (0.6 + (i % 5) * 0.2); if (y < -30) y += 60; if (y > 30) y -= 60; a.setY(i, y); } a.needsUpdate = true; fx.position.set(Math.round(me.pos.x / 60) * 60, me.pos.y, Math.round(me.pos.z / 60) * 60); }
  if (P.started) {
    if (P.dead > 0) { P.dead -= dt; if (P.dead <= 0) respawn(); }
    else if (!P.done) {
      P.t += dt;
      const f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - stick.z, s = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + stick.x;
      const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
      let wx = -sy * f + cy * s, wz = -cy * f - sy * s; const l = Math.hypot(wx, wz); if (l > 1) { wx /= l; wz /= l; }
      step(dt, wx, wz, keys[' '], keys.shift);
      if (P.cam < 2) me.yaw = dampA(me.yaw, P.yaw, 20, dt); else if (l > 0.1) me.yaw = dampA(me.yaw, Math.atan2(-wx, -wz), 14, dt);
      me.vel.set(P.vx, P.vy, P.vz); me.onGround = !!P.ground; me.sprinting = !!keys.shift;
    }
    me.animate(dt); hideGuns();
    const sec = P.t | 0; $('timer').textContent = `${(sec / 60) | 0}:${String(sec % 60).padStart(2, '0')}`;
    placeCamera(dt);
    // drop shadow under the player
    let gy = -1e9; for (const s2 of solids) if (active(s2) && s2.kind !== 'kill' && s2.y <= me.pos.y + 0.05 && s2.y > gy && onTop(s2)) gy = s2.y;
    blob.visible = gy > -1e8 && !P.dead; blob.position.set(me.pos.x, gy + 0.03, me.pos.z); blob.material.opacity = clamp(0.45 - (me.pos.y - gy) * 0.03, 0.12, 0.45);
    sun.position.set(me.pos.x + 20, me.pos.y + 40, me.pos.z + 14); sun.target.position.copy(me.pos);
  } else if (cps.length) {
    const t = time * 0.12, c = cps[0]; camera.position.set(c.x + 40 + Math.cos(t) * 30, c.y + 18, c.z + Math.sin(t) * 40); camera.lookAt(c.x + 40, c.y, c.z);
    sun.position.set(c.x + 60, c.y + 50, c.z + 20); sun.target.position.set(c.x + 40, c.y, c.z); blob.visible = false; me.root.visible = false;
  }
  for (let i = puffs.length - 1; i >= 0; i--) { const m = puffs[i]; m.userData.l -= dt; m.userData.v.y -= 6 * dt; m.position.addScaledVector(m.userData.v, dt); m.material.opacity = Math.max(0, m.userData.l); if (m.userData.l <= 0) { scene.remove(m); puffs.splice(i, 1); } }
  buildTick();
  renderer.render(scene, camera);
}

// ---------- menu ----------
let pickW = Math.min(save.w || 0, save.unlocked - 1);
function drawMenu() {
  const fmt = (s) => `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`;
  $('worlds').innerHTML = WORLDS.map((w, i) => `<button data-w="${i}" class="${i === pickW ? 'on' : ''}" ${i >= save.unlocked ? 'disabled' : ''}><span class="dot" style="background:linear-gradient(${w.sky[0]},${w.sky[1]})"></span><span><b>${i + 1}. ${w.name}</b><small>${i >= save.unlocked ? 'LOCKED · finish world ' + i : w.tip + (save.best[i] ? ' · best ' + fmt(save.best[i]) : '') + (save.w === i && save.s ? ' · saved at stage ' + (i * 10 + save.s + 1) : '')}</small></span></button>`).join('');
  $('go').textContent = save.w === pickW && save.s ? `CONTINUE · STAGE ${pickW * 10 + save.s + 1}` : `PLAY WORLD ${pickW + 1}`;
}
$('worlds').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; pickW = +b.dataset.w; drawMenu(); buildWorld(pickW); });
$('go').addEventListener('click', () => { $('menu').classList.add('hidden'); startWorld(pickW, save.w === pickW ? save.s || 0 : 0); });
$('skip').addEventListener('click', () => { skipStage(); $('skip').blur(); });
$('next').addEventListener('click', () => { $('end').classList.add('hidden'); const n = P.wi === WORLDS.length - 1 ? 0 : P.wi + 1; startWorld(n, 0); });
setCamMode(P.cam, true); drawMenu(); buildWorld(pickW); requestAnimationFrame(tick);
export const __O = { stick, get spinners() { return spinners; }, get P() { return P; }, me, get cps() { return cps; }, get solids() { return solids; }, get finish() { return finish; }, startWorld, keys, camera, scene, setCamMode };
