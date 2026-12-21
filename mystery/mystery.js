// Shadow Manor: a hidden-role round game. One Shade, one Sheriff, everyone else innocent. Original game for AD GAMES.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Character } from '../js/character.js';
import { resolveAvatar, randomAvatar } from '../js/avatar.js';
import { Equip, outfitById } from '../js/catalog.js';
import { Hub } from '../hubkit.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (a) => a[(Math.random() * a.length) | 0];
const dampA = (a, b, k, dt) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k * dt);
Hub.keys().then((k) => { if (k != null) $('keys').textContent = k.toLocaleString(); });

// ---------- renderer ----------
const canvas = $('c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch (e) { document.body.insertAdjacentHTML('beforeend', '<div class="ov"><div class="box"><div class="big">NO 3D</div><p class="sub">This browser can\'t show 3D (WebGL is off). Try Chrome or Edge.</p></div></div>'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); Hub.autoRes(renderer, Math.min(devicePixelRatio, 1.75)); // stays smooth on slow laptops
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 300);
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
function canvasTex(w, h, draw, rx = 1, ry = 1) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; }
const speck = (g, w, h, a, n, cols) => { g.globalAlpha = a; for (let i = 0; i < n; i++) { g.fillStyle = cols[(Math.random() * cols.length) | 0]; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.globalAlpha = 1; };

// ---------- maps (grid of 2 m cells) ----------
const CELL = 2, WALL_H = 3.4;
const MAPS = {
  manor: {
    name: 'OLD MANOR', w: 30, h: 22, sky: 0x0b0a1a, wall: ['#4a2f3a', '#3e2631'], trim: 0x2a1810,
    rooms: [[1, 9, 28, 12, 'wood'], [1, 1, 8, 7, 'carpet'], [10, 1, 18, 7, 'wood2'], [20, 1, 28, 7, 'tile'], [1, 14, 8, 20, 'blue'], [10, 14, 18, 20, 'marble'], [20, 14, 28, 20, 'green']],
    doors: [[4, 8], [14, 8], [15, 8], [24, 8], [4, 13], [14, 13], [15, 13], [24, 13], [9, 4], [19, 4], [9, 17], [19, 17], [9, 10], [9, 11], [19, 10], [19, 11]],
    furn: 'B1,1 B2,1 B3,1 B5,1 B6,1 B7,1 T4,4 T5,4 P8,7 F14,1 S12,4 S13,4 S16,4 S17,4 O11,7 K20,1 K21,1 K22,1 K23,1 K26,1 K27,1 K28,1 K23,4 K24,4 K25,4 Z28,7 R2,16 R2,17 R6,16 R6,17 W1,20 W8,20 O11,15 C12,17 C16,17 C12,19 C16,19 P21,15 P27,15 P21,19 P27,19 U24,17 P1,9 P28,12 T14,10 T15,11',
  },
  lodge: {
    name: 'SNOW LODGE', w: 28, h: 20, sky: 0x101a2e, wall: ['#6b4a2e', '#5a3c24'], trim: 0x3a2412,
    rooms: [[8, 6, 19, 13, 'wood'], [1, 1, 6, 8, 'blue'], [1, 11, 6, 18, 'carpet'], [8, 1, 19, 4, 'tile'], [21, 1, 26, 8, 'wood2'], [21, 11, 26, 18, 'green'], [8, 15, 19, 18, 'marble'], [7, 9, 7, 10, 'wood'], [20, 9, 20, 10, 'wood']],
    doors: [[7, 4], [7, 14], [13, 5], [14, 5], [20, 4], [20, 14], [13, 14], [14, 14], [3, 9], [3, 10], [23, 9], [23, 10], [2, 9], [24, 9], [2, 10], [24, 10]],
    furn: 'F13,6 S11,9 S12,9 S15,9 S16,9 T13,10 T14,10 P8,6 P19,6 P8,13 P19,13 R2,2 R2,4 R5,2 R5,4 W6,8 B1,12 B1,13 B1,14 T4,16 T4,17 K8,1 K9,1 K10,1 K11,1 K16,1 K17,1 K18,1 K19,1 Z19,4 T13,3 T14,3 R22,2 R25,2 R22,6 R25,6 O21,18 P26,11 P26,18 C11,16 C16,16 U13,17 U14,17',
  },
};
// extra corridors for the lodge (the doors list carves the cells that join rooms)
let MAP = null, grid = null, GW = 0, GH = 0;
const world = new THREE.Group(); scene.add(world);
const floorTex = {
  wood: () => canvasTex(512, 512, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(28,${38 + (i * 13) % 12}%,${30 + (i * 17) % 10}%)`; g.fillRect(0, i * 64, w, 64); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, i * 64, w, 2); g.fillRect(((i * 197) % w), i * 64, 2, 64); } speck(g, w, h, 0.12, 4000, ['#000', '#fff']); }),
  wood2: () => canvasTex(512, 512, (g, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { g.fillStyle = `hsl(20,${30 + ((i + j) * 7) % 10}%,${24 + ((i * 3 + j) * 5) % 8}%)`; g.fillRect(j * 128 + (i % 2) * 64, i * 64, 128, 64); g.strokeStyle = 'rgba(0,0,0,.45)'; g.strokeRect(j * 128 + (i % 2) * 64, i * 64, 128, 64); } }),
  carpet: () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#6b1420'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a24a'; g.lineWidth = 6; g.strokeRect(24, 24, w - 48, h - 48); g.fillStyle = 'rgba(201,162,74,.5)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(64 + i * 128, 64 + j * 128, 14, 0, 7); g.fill(); } speck(g, w, h, 0.15, 9000, ['#000', '#a33']); }),
  blue: () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#1d3566'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 3; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64 + 64); g.stroke(); } speck(g, w, h, 0.18, 9000, ['#000', '#6a8fd6']); }),
  tile: () => canvasTex(512, 512, (g, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#e9e3d6' : '#2b2b30'; g.fillRect(i * 64, j * 64, 64, 64); } speck(g, w, h, 0.1, 3000, ['#000', '#fff']); }),
  marble: () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#ddd6cc'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,110,100,.35)'; for (let i = 0; i < 30; i++) { g.lineWidth = 1 + Math.random() * 2; g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.random() - 0.5) * 120; y += (Math.random() - 0.5) * 120; g.lineTo(x, y); } g.stroke(); } g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; for (let i = 0; i <= w; i += 128) { g.strokeRect(i, 0, 0.1, h); g.strokeRect(0, i, w, 0.1); } }),
  green: () => canvasTex(512, 512, (g, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = `hsl(${150 + ((i * j) % 3) * 6},35%,${26 + ((i + j) % 3) * 4}%)`; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } }),
};
function wallTex(cols) { return canvasTex(256, 512, (g, w, h) => { g.fillStyle = cols[0]; g.fillRect(0, 0, w, h); g.fillStyle = cols[1]; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 14, h * 0.62); g.fillStyle = '#2a1810'; g.fillRect(0, h * 0.62, w, 10); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, h * 0.64, w, h * 0.36); g.fillStyle = '#1e120b'; g.fillRect(0, h - 26, w, 26); speck(g, w, h, 0.1, 2000, ['#000']); }); }

const solid = (x, z) => { const i = Math.floor(x / CELL), j = Math.floor(z / CELL); return i < 0 || j < 0 || i >= GW || j >= GH || grid[j][i] !== 0; };
const cellFree = (i, j) => i >= 0 && j >= 0 && i < GW && j < GH && grid[j][i] === 0;
let lights = [];
function buildMap(id) {
  world.clear(); MAP = MAPS[id]; GW = MAP.w; GH = MAP.h;
  grid = Array.from({ length: GH }, () => Array(GW).fill(1)); // 1 wall, 0 floor, 2 furniture
  const floorType = Array.from({ length: GH }, () => Array(GW).fill(null));
  for (const [x1, y1, x2, y2, t] of MAP.rooms) for (let j = y1; j <= y2; j++) for (let i = x1; i <= x2; i++) { grid[j][i] = 0; floorType[j][i] = t; }
  for (const [i, j] of MAP.doors) { grid[j][i] = 0; floorType[j][i] = floorType[j][i] || 'wood'; }
  scene.background = new THREE.Color(MAP.sky); scene.fog = new THREE.Fog(MAP.sky, 30, 90);
  world.add(new THREE.HemisphereLight(0xbfb4ff, 0x2a1a10, 0.55));
  const moon = new THREE.DirectionalLight(0xcfd8ff, 1.2); moon.position.set(GW * CELL * 0.3, 40, GH * CELL * 0.2); moon.target.position.set(GW, 0, GH); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 120 }); world.add(moon, moon.target);
  // floors: one plane per room
  const mats = {};
  for (const [x1, y1, x2, y2, t] of MAP.rooms) {
    const w = (x2 - x1 + 1) * CELL, h = (y2 - y1 + 1) * CELL, tex = floorTex[t](); tex.repeat.set(w / 6, h / 6);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, Math.ceil(w / 4), Math.ceil(h / 4)), new THREE.MeshStandardMaterial({ map: tex, roughness: t === 'marble' || t === 'tile' ? 0.35 : 0.85 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x1 * CELL + w / 2, 0, y1 * CELL + h / 2); m.receiveShadow = true; world.add(m);
  }
  for (const [i, j] of MAP.doors) { const tex = floorTex.wood(); const m = new THREE.Mesh(new THREE.PlaneGeometry(CELL, CELL), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 })); m.rotation.x = -Math.PI / 2; m.position.set(i * CELL + 1, 0.005, j * CELL + 1); m.receiveShadow = true; world.add(m); }
  // walls (only cells touching a floor are drawn)
  const wt = wallTex(MAP.wall), wm = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.8 }), cap = new THREE.MeshStandardMaterial({ color: MAP.trim, roughness: 0.6 });
  const cells = [];
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (grid[j][i] === 1) { let near = false; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) if (cellFree(i + di, j + dj)) near = true; if (near) cells.push([i, j]); }
  const wg = new THREE.BoxGeometry(CELL, WALL_H, CELL, 1, 2, 1); wt.repeat.set(1, 1);
  const cg = new THREE.BoxGeometry(CELL + 0.04, 0.18, CELL + 0.04), wgs = [], cgs = [];
  for (const [i, j] of cells) { wgs.push(wg.clone().translate(i * CELL + 1, WALL_H / 2, j * CELL + 1)); cgs.push(cg.clone().translate(i * CELL + 1, WALL_H + 0.09, j * CELL + 1)); }
  const inst = new THREE.Mesh(mergeGeometries(wgs), wm), capI = new THREE.Mesh(mergeGeometries(cgs), cap);
  inst.castShadow = inst.receiveShadow = true; world.add(inst, capI);
  // furniture
  for (const tok of MAP.furn.split(' ')) { const [i, j] = tok.slice(1).split(',').map(Number); if (grid[j][i] !== 0) continue; grid[j][i] = 2; world.add(furniture(tok[0], i * CELL + 1, j * CELL + 1)); }
  // warm room lights + hanging lamps
  lights = [];
  for (const [x1, y1, x2, y2] of MAP.rooms) {
    if (x2 - x1 < 2) continue;
    const x = (x1 + x2 + 1) * CELL / 2, z = (y1 + y2 + 1) * CELL / 2, l = new THREE.PointLight(0xffc98a, 26, 18, 1.6); l.position.set(x, 3.0, z); world.add(l); lights.push(l);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe2b0 })); lamp.position.set(x, 3.1, z); world.add(lamp);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), new THREE.MeshBasicMaterial({ color: 0x111111 })); cord.position.set(x, 3.45, z); world.add(cord);
  }
  // ground outside + snow for the lodge
  const out = new THREE.Mesh(new THREE.PlaneGeometry(400, 400, 20, 20), new THREE.MeshStandardMaterial({ color: id === 'lodge' ? 0xdfe8f2 : 0x14200f, roughness: 1 })); out.rotation.x = -Math.PI / 2; out.position.set(GW, -0.02, GH); out.receiveShadow = true; world.add(out);
  if (id === 'manor') for (let k = 0; k < 40; k++) { const t = tree(0x1a2b18); t.position.set(-10 + Math.random() * (GW * CELL + 20), 0, Math.random() < 0.5 ? -6 - Math.random() * 14 : GH * CELL + 6 + Math.random() * 14); world.add(t); }
  else for (let k = 0; k < 50; k++) { const t = tree(0x1f4a35, true); t.position.set(-10 + Math.random() * (GW * CELL + 20), 0, Math.random() < 0.5 ? -6 - Math.random() * 14 : GH * CELL + 6 + Math.random() * 14); world.add(t); }
}
function tree(col, snow) {
  const g = new THREE.Group(), tm = new THREE.MeshStandardMaterial({ color: 0x3a2616 }), lm = new THREE.MeshStandardMaterial({ color: col, flatShading: true });
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 2, 6), tm); t.position.y = 1; g.add(t);
  for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.4 - i * 0.6, 3, 7), i === 2 && snow ? new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true }) : lm); c.position.y = 2.6 + i * 1.6; g.add(c); }
  g.scale.setScalar(1 + Math.random()); return g;
}
const M = (geo, col, x, y, z, opt = {}) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, roughness: opt.r ?? 0.7, metalness: opt.m ?? 0, emissive: opt.e || 0 })); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
function furniture(k, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  if (k === 'B') { g.add(M(B(1.9, 2.6, 0.8), 0x3b2414, 0, 1.3, 0)); for (let s = 0; s < 4; s++) for (let b = 0; b < 7; b++) g.add(M(B(0.2, 0.42, 0.5), [0x8a2a2a, 0x2a4a8a, 0x2a6a3a, 0xc9a24a, 0x5a2a6a][(s * 7 + b) % 5], -0.75 + b * 0.25, 0.35 + s * 0.6, 0.2)); }
  else if (k === 'T') { g.add(M(B(1.8, 0.12, 1.4), 0x5a3418, 0, 0.82, 0, { r: 0.4 })); for (const [a, b] of [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.6], [0.8, 0.6]]) g.add(M(B(0.1, 0.8, 0.1), 0x3a2010, a, 0.4, b)); g.add(M(new THREE.CylinderGeometry(0.08, 0.1, 0.3, 10), 0xe8e2d0, 0, 1.03, 0)); g.add(M(new THREE.SphereGeometry(0.05, 6, 6), 0xffcc66, 0, 1.22, 0, { e: 0xffaa33 })); }
  else if (k === 'S') { g.add(M(B(1.8, 0.45, 1.0), 0x6a1a2a, 0, 0.35, 0)); g.add(M(B(1.8, 0.7, 0.25), 0x5a1424, 0, 0.75, -0.42)); for (const s of [-1, 1]) g.add(M(B(0.22, 0.55, 1.0), 0x5a1424, s * 0.85, 0.5, 0)); }
  else if (k === 'F') { g.add(M(B(1.9, 2.0, 0.9), 0x6a5a52, 0, 1.0, -0.4, { r: 0.9 })); g.add(M(B(1.1, 0.9, 0.5), 0x120a08, 0, 0.55, -0.2)); g.add(M(B(0.6, 0.35, 0.3), 0xff7a1a, 0, 0.3, -0.1, { e: 0xff5a00 })); const l = new THREE.PointLight(0xff8a3a, 8, 8, 2); l.position.set(0, 0.8, 0.5); g.add(l); }
  else if (k === 'K') { g.add(M(B(1.95, 0.95, 1.2), 0xf0ece2, 0, 0.47, 0, { r: 0.5 })); g.add(M(B(1.98, 0.08, 1.24), 0x2b2b30, 0, 0.98, 0, { r: 0.2, m: 0.3 })); }
  else if (k === 'Z') { g.add(M(B(1.1, 2.2, 1.0), 0xdfe4ea, 0, 1.1, 0, { r: 0.25, m: 0.4 })); g.add(M(B(0.05, 0.8, 0.05), 0x888888, 0.45, 1.3, 0.52, { m: 0.8 })); }
  else if (k === 'R') { g.add(M(B(1.5, 0.45, 1.95), 0x3a2414, 0, 0.3, 0)); g.add(M(B(1.4, 0.2, 1.8), 0xf2efe6, 0, 0.6, 0.05)); g.add(M(B(1.4, 0.12, 1.1), 0x3d5aa8, 0, 0.72, 0.4)); g.add(M(B(0.6, 0.15, 0.35), 0xffffff, 0, 0.78, -0.65)); g.add(M(B(1.5, 1.1, 0.1), 0x3a2414, 0, 0.6, -0.98)); }
  else if (k === 'W') { g.add(M(B(1.8, 2.4, 0.9), 0x4a2c16, 0, 1.2, 0)); g.add(M(B(0.05, 2.2, 0.92), 0x2a180c, 0, 1.2, 0)); }
  else if (k === 'O') { g.add(M(B(1.6, 1.1, 0.7), 0x0d0d10, 0, 0.75, 0, { r: 0.15, m: 0.2 })); g.add(M(B(1.5, 0.05, 0.25), 0xf4f1e8, 0, 1.0, 0.35)); g.add(M(B(1.6, 0.9, 0.12), 0x0d0d10, 0, 1.6, -0.3, { r: 0.15 })); }
  else if (k === 'P') { g.add(M(new THREE.CylinderGeometry(0.35, 0.28, 0.6, 12), 0x8a4a2a, 0, 0.3, 0)); for (let i = 0; i < 6; i++) { const l = M(new THREE.SphereGeometry(0.45, 8, 6), 0x2a7a3a, Math.cos(i) * 0.25, 0.9 + (i % 3) * 0.3, Math.sin(i) * 0.25); l.scale.y = 1.4; g.add(l); } }
  else if (k === 'C') { g.add(M(new THREE.CylinderGeometry(0.4, 0.45, WALL_H, 14), 0xe9e3d6, 0, WALL_H / 2, 0, { r: 0.4 })); }
  else if (k === 'U') { g.add(M(new THREE.CylinderGeometry(0.95, 1.0, 0.5, 20), 0xbfb8ac, 0, 0.25, 0)); g.add(M(new THREE.CylinderGeometry(0.85, 0.85, 0.1, 20), 0x3a8fd0, 0, 0.47, 0, { r: 0.1, e: 0x0a2a4a })); g.add(M(new THREE.CylinderGeometry(0.12, 0.18, 1.2, 10), 0xbfb8ac, 0, 0.9, 0)); }
  return g;
}

// ---------- pathfinding on the grid ----------
function bfs(si, sj, ti, tj) {
  if (!cellFree(ti, tj)) return null;
  const prev = new Int32Array(GW * GH).fill(-1), q = [sj * GW + si]; prev[q[0]] = q[0];
  for (let h = 0; h < q.length; h++) {
    const c = q[h], i = c % GW, j = (c / GW) | 0; if (i === ti && j === tj) break;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = i + di, nj = j + dj, n = nj * GW + ni; if (cellFree(ni, nj) && prev[n] < 0) { prev[n] = c; q.push(n); } }
  }
  const t = tj * GW + ti; if (prev[t] < 0) return null;
  const path = []; for (let c = t; c !== prev[c]; c = prev[c]) path.push(c); return path.reverse().map((c) => [c % GW, (c / GW) | 0]);
}
function los(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.5); for (let k = 1; k < n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; const i = Math.floor(x / CELL), j = Math.floor(z / CELL); if (i < 0 || j < 0 || i >= GW || j >= GH || grid[j][i] === 1) return false; } return true; }
function randomFloor() { for (let k = 0; k < 500; k++) { const i = (Math.random() * GW) | 0, j = (Math.random() * GH) | 0; if (cellFree(i, j)) return [i, j]; } return [1, 1]; }

// ---------- players ----------
const NAMES = ['Milo', 'Zara', 'Kenji', 'Ava', 'Luca', 'Nia', 'Omar', 'Ivy', 'Leo', 'Maya', 'Ezra', 'Sami', 'Rio', 'Tess'];
const LOAD = ['fists', 'knife', 'revolver', 'grenade'];
function makeChar(name, me) {
  const outfit = me ? outfitById(Equip.outfit) : null;
  const av = me ? resolveAvatar(Equip.avatar, outfit) : resolveAvatar(randomAvatar(), null);
  const c = new Character({ name, team: 'A', outfit, avatar: av, skins: me ? { ...Equip.skins } : {}, loadout: LOAD });
  c.setShadow(true); scene.add(c.root); return c;
}
function hideWeapons(c) { for (const k in c.guns) c.guns[k].visible = false; for (const k in c.guns2 || {}) c.guns2[k].visible = false; }
function hold(p, what) { const c = p.c; p.holding = what; c.slot = what === 'knife' ? 1 : what === 'gun' ? 2 : 0; c.showWeapon(); if (!what) hideWeapons(c); }

// ---------- round ----------
let R = null, opts = { map: 'manor', diff: 'normal' };
const DIFF = { easy: { aim: 0.22, react: 0.4, sense: 0.5, gap: 15 }, normal: { aim: 0.11, react: 0.7, sense: 0.75, gap: 10 }, hard: { aim: 0.05, react: 1, sense: 1, gap: 6 } };
for (const [id, k] of [['segM', 'map'], ['segD', 'diff']]) $(id).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; opts[k] = b.dataset.v; for (const x of $(id).children) x.classList.toggle('on', x === b); if (k === 'map') buildMap(opts.map); });
const coinGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.06, 20), coinMat = new THREE.MeshStandardMaterial({ color: 0xffc83a, metalness: 0.9, roughness: 0.25, emissive: 0x553300 });
function feed(t) { const d = document.createElement('div'); d.textContent = t; $('feed').appendChild(d); setTimeout(() => d.remove(), 5000); }
let centerT = 0;
function center(t, ms = 1800) { $('center').textContent = t; clearTimeout(centerT); centerT = setTimeout(() => ($('center').textContent = ''), ms); }

function startRound() {
  if (R) { for (const p of R.ps) scene.remove(p.c.root); for (const k of R.coins) world.remove(k.m); if (R.gunDrop) scene.remove(R.gunDrop); }
  const names = [...NAMES].sort(() => Math.random() - 0.5);
  const ps = [];
  for (let n = 0; n < 8; n++) {
    const me = n === 0, c = makeChar(me ? Hub.name() : names[n], me), [i, j] = randomFloor();
    c.resetForRound({ x: i * CELL + 1, z: j * CELL + 1, yaw: Math.random() * 6.28 }); c.isPlayer = false; c.root.visible = true;
    ps.push({ c, me, name: me ? 'YOU' : names[n], role: 'innocent', alive: true, coins: 0, vy: 0, path: null, goal: null, think: 0, knifeCd: 0, gunCd: 0, scared: 0, suspect: null, holding: null });
  }
  const order = [...ps].sort(() => Math.random() - 0.5); order[0].role = 'shade'; order[1].role = 'sheriff';
  for (const p of ps) hold(p, p.role === 'sheriff' ? 'gun' : null);
  R = { ps, me: ps[0], t: 180, coins: [], coinT: 0, began: performance.now(), over: false, reveal: 3, knives: [], tracers: [], gunDrop: null, camYaw: ps[0].c.yaw + Math.PI, camPitch: 0.35, spec: null };
  for (let k = 0; k < 18; k++) spawnCoin();
  const role = R.me.role, col = { innocent: '#4be38a', sheriff: '#4fa3ff', shade: '#ff4f6d' }[role];
  $('revRole').textContent = role.toUpperCase(); $('revRole').style.color = col;
  $('revTip').textContent = { innocent: 'Collect coins and stay alive. Watch for anyone pulling out a dagger.', sheriff: 'Find the Shade and take them down. Hit an innocent and you are out.', shade: 'Take everyone out before time runs out. E pulls out your dagger, Q throws it.' }[role];
  $('reveal').classList.remove('hidden');
  $('role').className = role; $('role').textContent = role.toUpperCase();
  for (const id of ['hud']) $(id).classList.remove('hidden');
  $('pad').classList.toggle('hidden', !matchMedia('(pointer:coarse)').matches);
  $('coinN').textContent = 0;
}
function spawnCoin() { const [i, j] = randomFloor(); const m = new THREE.Mesh(coinGeo, coinMat); m.rotation.x = Math.PI / 2; m.position.set(i * CELL + 0.4 + Math.random() * 1.2, 0.6, j * CELL + 0.4 + Math.random() * 1.2); m.castShadow = true; world.add(m); R.coins.push({ m }); }
const aliveOf = () => R.ps.filter((p) => p.alive);
const posOf = (p) => p.c.pos;
function eliminate(p, by, how) {
  if (!p.alive) return;
  if (p.me && window.ADOwner && ADOwner.has('god')) return;
  p.alive = false; p.c.startDeath(true, 'fall'); p.deadT = 0; hold(p, null);
  if (p.me) { center('YOU WERE ELIMINATED', 2500); }
  feed(`${p.name} ${how === 'gun' ? 'was hit by the blaster' : 'was eliminated'}`);
  if (p.role === 'sheriff' || (p.hero && p.role !== 'shade')) dropGun(p);
  // witnesses notice
  for (const o of R.ps) if (o.alive && o !== by && by && Math.hypot(posOf(o).x - posOf(p).x, posOf(o).z - posOf(p).z) < 18 && los(posOf(o).x, posOf(o).z, posOf(p).x, posOf(p).z)) { o.scared = 6; if (how !== 'gun') o.suspect = by; }
  checkEnd();
}
function dropGun(p) {
  const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.12), new THREE.MeshStandardMaterial({ color: 0x4fa3ff, emissive: 0x1a4a8a, metalness: 0.6, roughness: 0.3 })); g.add(m);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.05, 8, 24), new THREE.MeshBasicMaterial({ color: 0x4fa3ff })); ring.rotation.x = Math.PI / 2; ring.position.y = -0.5; g.add(ring);
  g.position.set(posOf(p).x, 0.6, posOf(p).z); scene.add(g); R.gunDrop = g; p.role === 'sheriff' && feed('The blaster was dropped!');
}
function checkEnd() {
  if (R.over) return;
  const shade = R.ps.find((p) => p.role === 'shade');
  if (!shade.alive) return endRound('innocent', 'THE SHADE WAS CAUGHT');
  if (aliveOf().filter((p) => p.role !== 'shade').length === 0) return endRound('shade', 'THE SHADE TOOK EVERYONE');
}
async function endRound(side, how) {
  R.over = true; document.exitPointerLock?.();
  const won = (R.me.role === 'shade') === (side === 'shade');
  const shade = R.ps.find((p) => p.role === 'shade'), sher = R.ps.find((p) => p.role === 'sheriff');
  center(how, 2600);
  setTimeout(async () => {
    $('endT').innerHTML = won ? 'YOU <i>WIN</i>' : 'YOU <i>LOSE</i>';
    $('endR').innerHTML = `<div><span>RESULT</span><b>${how}</b></div><div><span style="color:#ff4f6d">SHADE</span><b>${shade.name}</b></div><div><span style="color:#4fa3ff">SHERIFF</span><b>${sher.name}</b></div><div><span>YOUR COINS</span><b>🪙 ${R.me.coins}</b></div>`;
    $('endK').textContent = ''; $('end').classList.remove('hidden');
    const r = await Hub.result('mystery', won, opts.diff, (performance.now() - R.began) / 1000, R.me.coins);
    if (r) { $('keys').textContent = r.coins.toLocaleString(); if (won) $('endK').textContent = r.gained ? `+${r.gained} 🔑 KEYS` : 'No keys this time (daily limit or too quick).'; }
  }, 2400);
}

// ---------- combat ----------
function aimDir() { const d = new THREE.Vector3(); camera.getWorldDirection(d); return d; }
function shoot(p, dir) {
  if (p.gunCd > 0 || !p.alive) return; p.gunCd = 1.1; p.c.kick = 1;
  const from = posOf(p).clone().add(new THREE.Vector3(0, 1.5, 0)), d = dir.clone().normalize();
  p.c.yaw = Math.atan2(-d.x, -d.z);
  let best = null, bt = 40;
  // walls: march
  for (let t = 0.5; t < 40; t += 0.25) { const x = from.x + d.x * t, z = from.z + d.z * t, y = from.y + d.y * t; if (y < 0 || solid(x, z) && grid[Math.floor(z / CELL)]?.[Math.floor(x / CELL)] === 1) { bt = t; break; } }
  for (const o of R.ps) {
    if (o === p || !o.alive) continue;
    const c = posOf(o).clone().add(new THREE.Vector3(0, 1.0, 0)), v = c.clone().sub(from), t = v.dot(d); if (t < 0 || t > bt) continue;
    const off = v.clone().sub(d.clone().multiplyScalar(t)); if (Math.hypot(off.x, off.z) < 0.55 && Math.abs(off.y) < 1.1 && t < bt) { bt = t; best = o; }
  }
  tracer(from, from.clone().add(d.clone().multiplyScalar(bt)));
  bang();
  if (best) {
    eliminate(best, p, 'gun');
    if (best.role !== 'shade' && p.role !== 'shade') { feed(`${p.name} hit an innocent!`); eliminate(p, null, 'gun'); }
  }
}
function stab(p) {
  if (p.knifeCd > 0 || !p.alive) return; p.knifeCd = 0.45; p.c.attackT = 0.32;
  const fx = -Math.sin(p.c.yaw), fz = -Math.cos(p.c.yaw);
  let best = null, bd = 2.4;
  for (const o of R.ps) { if (o === p || !o.alive) continue; const dx = posOf(o).x - posOf(p).x, dz = posOf(o).z - posOf(p).z, d = Math.hypot(dx, dz); if (d < bd && (dx * fx + dz * fz) / (d || 1) > 0.2) { bd = d; best = o; } }
  swish();
  if (best) eliminate(best, p, 'knife');
}
function throwKnife(p, dir) {
  if (p.throwCd > 0 || !p.alive) return; p.throwCd = 4; hold(p, 'knife'); p.c.attackT = 0.32;
  const d = dir.clone(); d.y = clamp(d.y, -0.2, 0.2); d.normalize();
  p.c.yaw = Math.atan2(-d.x, -d.z);
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.6), new THREE.MeshStandardMaterial({ color: 0xdfe6ee, metalness: 0.9, roughness: 0.2, emissive: 0x330010 }));
  m.position.copy(posOf(p)).add(new THREE.Vector3(0, 1.4, 0)); scene.add(m);
  R.knives.push({ m, d, owner: p, life: 1.6 }); swish();
}
function tracer(a, b) { const len = a.distanceTo(b), m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, len, 6), new THREE.MeshBasicMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.9 })); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); scene.add(m); R.tracers.push({ m, life: 0.2 }); }
let ac;
function noise(len, f, vol, type = 'bandpass') { try { ac = ac || new AudioContext(); const t = ac.currentTime, n = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = n; bp.type = type; bp.frequency.value = f; g.gain.value = vol; s.connect(bp).connect(g).connect(ac.destination); s.start(t); } catch {} }
const bang = () => noise(0.25, 900, 1.2, 'lowpass'), swish = () => noise(0.18, 3000, 0.4), ding = () => { try { ac = ac || new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.setValueAtTime(1300, t); o.frequency.setValueAtTime(1750, t + 0.06); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.3); } catch {} };

// ---------- movement ----------
const OWN = (k) => window.ADOwner && ADOwner.has(k);
let shadeMark = null;
function move(p, wx, wz, run, dt, jump) {
  if (p.role === 'shade') { if (OWN('reveal') && p.alive) { if (!shadeMark) { shadeMark = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.7, 4), new THREE.MeshBasicMaterial({ color: 0xff2a4a })); shadeMark.rotation.x = Math.PI; scene.add(shadeMark); } shadeMark.visible = true; shadeMark.position.set(p.c.pos.x, p.c.pos.y + 3.1 + Math.sin(performance.now() / 200) * 0.15, p.c.pos.z); shadeMark.rotation.y += dt * 3; } else if (shadeMark) shadeMark.visible = false; }
  const fly = p.me && OWN('fly');
  const c = p.c, sp = (run ? 9 : 6.2) * (p.me && OWN('speed') ? 1.8 : 1), l = Math.hypot(wx, wz);
  const tx = l ? (wx / l) * sp : 0, tz = l ? (wz / l) * sp : 0;
  c.vel.x += (tx - c.vel.x) * Math.min(1, dt * 12); c.vel.z += (tz - c.vel.z) * Math.min(1, dt * 12);
  if (jump && c.onGround) { p.vy = 7.5; c.onGround = false; }
  if (fly) { const up = (keys[' '] ? 1 : 0) - (keys.c || keys.control ? 1 : 0); p.vy += (up * 8 - p.vy) * Math.min(1, dt * 10); c.pos.y = Math.min(14, c.pos.y + p.vy * dt); if (c.pos.y <= 0) { c.pos.y = 0; p.vy = 0; } c.onGround = c.pos.y <= 0; }
  else { p.vy -= 22 * dt; c.pos.y += p.vy * dt; if (c.pos.y <= 0) { c.pos.y = 0; p.vy = 0; c.onGround = true; } }
  c.vel.y = p.vy;
  let nx = c.pos.x + c.vel.x * dt, nz = c.pos.z + c.vel.z * dt; const r = 0.42;
  // collide with blocked cells
  const i0 = Math.floor((nx - 1) / CELL), i1 = Math.floor((nx + 1) / CELL), j0 = Math.floor((nz - 1) / CELL), j1 = Math.floor((nz + 1) / CELL);
  if (!fly) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    if (cellFree(i, j)) continue;
    const cx = clamp(nx, i * CELL, i * CELL + CELL), cz = clamp(nz, j * CELL, j * CELL + CELL), dx = nx - cx, dz = nz - cz, d = Math.hypot(dx, dz);
    if (d < r) { if (d > 1e-4) { nx = cx + dx / d * r; nz = cz + dz / d * r; } else { nx = c.pos.x; nz = c.pos.z; } }
  }
  c.pos.x = nx; c.pos.z = nz;
  if (l > 0.1 && !p.aimLock) c.yaw = dampA(c.yaw, Math.atan2(-wx, -wz), 12, dt);
  c.sprinting = run;
}
// bots
function botThink(p, dt) {
  const D = DIFF[opts.diff], me = posOf(p);
  p.think -= dt; p.scared = Math.max(0, p.scared - dt);
  const cell = [Math.floor(me.x / CELL), Math.floor(me.z / CELL)];
  const goTo = (i, j) => { const path = bfs(cell[0], cell[1], i, j); if (path) { p.path = path; p.goal = [i, j]; } };
  const enemyShade = R.ps.find((o) => o.role === 'shade' && o.alive);
  const see = (o) => Math.hypot(posOf(o).x - me.x, posOf(o).z - me.z) < 22 && los(me.x, me.z, posOf(o).x, posOf(o).z);
  // armed: sheriff or hero
  if (p.holding === 'gun' && p.role !== 'shade') {
    const tgt = [p.suspect, ...R.ps.filter((o) => o.alive && o !== p && o.holding === 'knife')].find((o) => o && o.alive && see(o));
    if (tgt && Math.random() < D.react) {
      const d = Math.hypot(posOf(tgt).x - me.x, posOf(tgt).z - me.z);
      if (d < 16 && p.gunCd <= 0) { const dir = new THREE.Vector3(posOf(tgt).x - me.x, 0, posOf(tgt).z - me.z).normalize(); dir.x += (Math.random() - 0.5) * D.aim * 2; dir.z += (Math.random() - 0.5) * D.aim * 2; p.aimT = (p.aimT || 0) + dt; if (p.aimT > 0.45 - D.react * 0.2) { shoot(p, dir); p.aimT = 0; } }
      if (p.think <= 0) { goTo(Math.floor(posOf(tgt).x / CELL), Math.floor(posOf(tgt).z / CELL)); p.think = 0.6; }
      return;
    }
  }
  if (p.role === 'shade') {
    p.knifeCd -= 0; // cooldowns tick in update
    const victims = R.ps.filter((o) => o !== p && o.alive);
    const witnesses = (v) => R.ps.filter((o) => o !== p && o !== v && o.alive && Math.hypot(posOf(o).x - posOf(v).x, posOf(o).z - posOf(v).z) < 14 && los(posOf(o).x, posOf(o).z, posOf(v).x, posOf(v).z)).length;
    p.cool = (p.cool ?? 12) - dt;
    if (p.cool > 0) { p.target = null; if (p.holding === 'knife') hold(p, null); }
    else if (!p.target || !p.target.alive || p.think <= 0) {
      const ok = victims.filter((v) => witnesses(v) <= (R.t < 60 ? 1 : 0));
      p.target = ok.sort((a, b) => Math.hypot(posOf(a).x - me.x, posOf(a).z - me.z) - Math.hypot(posOf(b).x - me.x, posOf(b).z - me.z))[0] || null;
    }
    const sher = R.ps.find((o) => o.alive && o.holding === 'gun');
    if (sher && p.holding === 'knife' && see(sher) && Math.hypot(posOf(sher).x - me.x, posOf(sher).z - me.z) < 14 && p.throwCd <= 0 && Math.random() < D.react * 0.08) throwKnife(p, new THREE.Vector3(posOf(sher).x - me.x + (Math.random() - 0.5) * D.aim * 6, 0, posOf(sher).z - me.z + (Math.random() - 0.5) * D.aim * 6));
    if (p.target && p.target.alive) {
      const d = Math.hypot(posOf(p.target).x - me.x, posOf(p.target).z - me.z);
      if (d < 3.5 && p.holding !== 'knife') hold(p, 'knife');
      if (d < 1.9) { p.c.yaw = Math.atan2(-(posOf(p.target).x - me.x), -(posOf(p.target).z - me.z)); stab(p); if (!p.target.alive) { p.cool = D.gap * (0.7 + Math.random() * 0.6); p.target = null; return; } }
      if (p.think <= 0) { goTo(Math.floor(posOf(p.target).x / CELL), Math.floor(posOf(p.target).z / CELL)); p.think = 0.5; }
      return;
    }
    if (p.holding === 'knife' && Math.random() < 0.02) hold(p, null);
  }
  // innocents: flee from a dagger, otherwise collect coins and wander
  const danger = p.role !== 'shade' && (R.ps.find((o) => o.alive && o !== p && o.holding === 'knife' && see(o) && Math.hypot(posOf(o).x - me.x, posOf(o).z - me.z) < 12) || (p.scared > 0 && p.suspect && p.suspect.alive ? p.suspect : null));
  if (danger && p.think <= 0) {
    let best = null; for (let k = 0; k < 12; k++) { const [i, j] = randomFloor(); const s = Math.hypot(i * CELL - posOf(danger).x, j * CELL - posOf(danger).z); if (!best || s > best.s) best = { i, j, s }; }
    goTo(best.i, best.j); p.think = 1.2; p.run = true; return;
  }
  // a dropped blaster: go get it
  if (R.gunDrop && p.role !== 'shade' && p.think <= 0 && Math.hypot(R.gunDrop.position.x - me.x, R.gunDrop.position.z - me.z) < 20) { goTo(Math.floor(R.gunDrop.position.x / CELL), Math.floor(R.gunDrop.position.z / CELL)); p.think = 1; return; }
  if (p.think <= 0 || !p.path || !p.path.length) {
    p.run = false;
    const coin = R.coins.map((k) => ({ k, d: Math.hypot(k.m.position.x - me.x, k.m.position.z - me.z) })).sort((a, b) => a.d - b.d)[0];
    if (coin && coin.d < 16 && Math.random() < 0.8) goTo(Math.floor(coin.k.m.position.x / CELL), Math.floor(coin.k.m.position.z / CELL));
    else { const [i, j] = randomFloor(); goTo(i, j); }
    p.think = 2 + Math.random() * 3;
  }
}
function followPath(p, dt) {
  let wx = 0, wz = 0;
  if (p.path && p.path.length) {
    const [i, j] = p.path[0], tx = i * CELL + 1, tz = j * CELL + 1, dx = tx - posOf(p).x, dz = tz - posOf(p).z;
    if (Math.hypot(dx, dz) < 0.6) p.path.shift(); else { wx = dx; wz = dz; }
  }
  move(p, wx, wz, p.run || p.role === 'shade' && p.target && p.holding === 'knife', dt, false);
}

// ---------- input ----------
const keys = {};
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase(); keys[k] = true; if (k === ' ') e.preventDefault();
  if (!R || R.over || R.reveal > 0 || !R.me.alive) return;
  if (k === 'e' && R.me.role === 'shade') hold(R.me, R.me.holding === 'knife' ? null : 'knife');
  if (k === 'q' && R.me.role === 'shade') throwKnife(R.me, aimDir());
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('click', () => { if (R && !R.over && !matchMedia('(pointer:coarse)').matches && document.pointerLockElement !== canvas) canvas.requestPointerLock?.(); });
addEventListener('mousedown', (e) => {
  if (!R || R.over || R.reveal > 0 || !R.me.alive || e.button !== 0 || document.pointerLockElement !== canvas) return;
  act();
});
function act() {
  const p = R.me;
  if (p.holding === 'gun') { p.aimLock = 0.4; const d = aimDir(); p.c.yaw = Math.atan2(-d.x, -d.z); shoot(p, d); }
  else if (p.role === 'shade') { if (p.holding !== 'knife') hold(p, 'knife'); else { const d = aimDir(); p.c.yaw = Math.atan2(-d.x, -d.z); stab(p); } }
}
addEventListener('mousemove', (e) => { if (!R || document.pointerLockElement !== canvas) return; R.camYaw -= e.movementX * 0.0028; R.camPitch = clamp(R.camPitch + e.movementY * 0.0024, -0.6, 1.1); });
// touch: left stick + drag to look
const stick = { x: 0, z: 0, id: null };
$('stick').addEventListener('pointerdown', (e) => { stick.id = e.pointerId; $('stick').setPointerCapture(e.pointerId); });
$('stick').addEventListener('pointermove', (e) => { if (stick.id !== e.pointerId) return; const r = $('stick').getBoundingClientRect(), dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2), l = Math.min(1, Math.hypot(dx, dy)), a = Math.atan2(dy, dx); stick.x = Math.cos(a) * l; stick.z = Math.sin(a) * l; $('stick').firstElementChild.style.transform = `translate(${stick.x * 38}px,${stick.z * 38}px)`; });
$('stick').addEventListener('pointerup', () => { stick.id = null; stick.x = stick.z = 0; $('stick').firstElementChild.style.transform = ''; });
let look = null;
canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') look = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
canvas.addEventListener('pointermove', (e) => { if (look && e.pointerId === look.id && R) { R.camYaw -= (e.clientX - look.x) * 0.006; R.camPitch = clamp(R.camPitch + (e.clientY - look.y) * 0.005, -0.6, 1.1); look.x = e.clientX; look.y = e.clientY; } });
canvas.addEventListener('pointerup', () => { look = null; });
for (const b of document.querySelectorAll('#pad [data-k]')) b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!R || R.over || !R.me.alive) return; if (b.dataset.k === 'jump') keys[' '] = true, setTimeout(() => (keys[' '] = false), 120); else if (R.me.role === 'shade' && R.me.holding !== 'knife') hold(R.me, 'knife'); else act(); });

// ---------- loop ----------
let last = performance.now();
const camT = new THREE.Vector3();
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  if (R) {
    if (R.reveal > 0) { R.reveal -= dt; if (R.reveal <= 0) { $('reveal').classList.add('hidden'); center('ROUND START', 1200); } }
    else if (!R.over) {
      R.t -= dt; if (R.t <= 0) { R.t = 0; endRound('innocent', 'TIME RAN OUT. INNOCENTS SURVIVED'); }
      // player
      const p = R.me;
      if (p.alive) {
        const f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - stick.z, s = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + stick.x;
        const sy = Math.sin(R.camYaw), cy = Math.cos(R.camYaw);
        // camera looks along (-sin, -cos) of camYaw
        const wx = -sy * f + cy * s, wz = -cy * f - sy * s;
        if (p.aimLock > 0) p.aimLock -= dt;
        move(p, wx, wz, keys.shift || Math.hypot(stick.x, stick.z) > 0.9, dt, keys[' ']);
      }
      // bots
      for (const b of R.ps) if (!b.me && b.alive) { botThink(b, dt); followPath(b, dt); }
      for (const q of R.ps) { q.gunCd -= dt; q.knifeCd -= dt; q.throwCd = (q.throwCd || 0) - dt; if (q.c.attackT > 0) q.c.attackT = Math.max(0, q.c.attackT - dt); }
      // coins
      for (let i = R.coins.length - 1; i >= 0; i--) {
        const k = R.coins[i]; k.m.rotation.z += dt * 3;
        for (const q of aliveOf()) if (Math.hypot(posOf(q).x - k.m.position.x, posOf(q).z - k.m.position.z) < 0.9) { q.coins++; world.remove(k.m); R.coins.splice(i, 1); if (q.me) { ding(); $('coinN').textContent = q.coins; } break; }
      }
      R.coinT -= dt; if (R.coinT <= 0 && R.coins.length < 22) { spawnCoin(); R.coinT = 2.5; }
      // dropped blaster
      if (R.gunDrop) { R.gunDrop.rotation.y += dt * 2; for (const q of aliveOf()) if (q.role !== 'shade' && Math.hypot(posOf(q).x - R.gunDrop.position.x, posOf(q).z - R.gunDrop.position.z) < 1.2) { q.hero = true; hold(q, 'gun'); scene.remove(R.gunDrop); R.gunDrop = null; feed(`${q.name} picked up the blaster!`); if (q.me) center('YOU HAVE THE BLASTER', 1600); break; } }
      // thrown knives
      for (const kn of R.knives) {
        kn.life -= dt; kn.m.position.addScaledVector(kn.d, 30 * dt); kn.m.lookAt(kn.m.position.clone().add(kn.d)); kn.m.rotateX(R.t * 20);
        if (solid(kn.m.position.x, kn.m.position.z) && grid[Math.floor(kn.m.position.z / CELL)]?.[Math.floor(kn.m.position.x / CELL)] === 1) kn.life = 0;
        for (const q of aliveOf()) if (q !== kn.owner && Math.hypot(posOf(q).x - kn.m.position.x, posOf(q).z - kn.m.position.z) < 0.6 && kn.m.position.y < 2.3) { eliminate(q, kn.owner, 'knife'); kn.life = 0; break; }
        if (kn.life <= 0) scene.remove(kn.m);
      }
      R.knives = R.knives.filter((k) => k.life > 0);
    }
    for (const t of R.tracers) { t.life -= dt; t.m.material.opacity = Math.max(0, t.life * 4); if (t.life <= 0) scene.remove(t.m); }
    R.tracers = R.tracers.filter((t) => t.life > 0);
    // animate characters
    for (const q of R.ps) {
      q.c.animate(dt); if (!q.holding) hideWeapons(q.c);
      if (!q.alive) { q.deadT += dt; if (q.deadT > 2.2 && q.c.root.visible) { q.c.root.visible = false; for (let k = 0; k < 14; k++) puff(posOf(q)); } }
    }
    updPuffs(dt);
    // HUD
    const s = Math.ceil(R.t); $('timer').textContent = `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`;
    $('alive').innerHTML = R.ps.map((q) => `<i class="${q.alive ? '' : 'out'}"></i>`).join('');
    const me = R.me;
    $('cross').classList.toggle('on', me.alive && (me.holding === 'gun' || me.holding === 'knife'));
    $('act').textContent = !me.alive ? 'SPECTATING' : me.holding === 'gun' ? 'CLICK  FIRE' : me.role === 'shade' ? (me.holding === 'knife' ? 'CLICK  STRIKE\nQ  THROW\nE  HIDE DAGGER' : 'E  PULL OUT DAGGER\nQ  THROW') : '';
    // camera: third person behind the player (or a living player when spectating)
    const tgt = me.alive ? me : (R.spec && R.spec.alive ? R.spec : (R.spec = aliveOf()[0] || me));
    const hp = posOf(tgt).clone().add(new THREE.Vector3(0, 1.75, 0));
    const dist = 5.2, cp = Math.cos(R.camPitch), dir = new THREE.Vector3(Math.sin(R.camYaw) * cp, Math.sin(R.camPitch), Math.cos(R.camYaw) * cp);
    let d = dist; for (let t = 0.3; t <= dist; t += 0.2) { const q = hp.clone().addScaledVector(dir, t); if (q.y < 0.2 || (q.y < WALL_H + 0.1 && solid(q.x, q.z) && grid[Math.floor(q.z / CELL)]?.[Math.floor(q.x / CELL)] === 1)) { d = Math.max(0.6, t - 0.3); break; } }
    camT.copy(hp).addScaledVector(dir, d); camera.position.lerp(camT, Math.min(1, dt * 18)); camera.lookAt(hp);
    if (me.alive && me.c.root) me.c.root.visible = d > 1.0;
  } else if (MAP) {
    const t = now / 1000; camera.position.set(GW + Math.cos(t * 0.1) * GW * 1.3, 24, GH + Math.sin(t * 0.1) * GH * 1.3); camera.lookAt(GW, 0, GH);
  }
  renderer.render(scene, camera);
}
const puffs = [], puffGeo = new THREE.SphereGeometry(0.25, 8, 6);
function puff(p) { const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: 0x8a7aa8, transparent: true, opacity: 0.7, depthWrite: false })); m.position.set(p.x + (Math.random() - 0.5), 0.5 + Math.random() * 1.5, p.z + (Math.random() - 0.5)); m.userData.v = new THREE.Vector3((Math.random() - 0.5) * 2, 1 + Math.random(), (Math.random() - 0.5) * 2); m.userData.l = 1; scene.add(m); puffs.push(m); }
function updPuffs(dt) { for (let i = puffs.length - 1; i >= 0; i--) { const m = puffs[i]; m.userData.l -= dt; m.position.addScaledVector(m.userData.v, dt); m.scale.multiplyScalar(1 + dt); m.material.opacity = Math.max(0, m.userData.l * 0.7); if (m.userData.l <= 0) { scene.remove(m); puffs.splice(i, 1); } } }

buildMap(opts.map);
requestAnimationFrame(tick);
$('go').addEventListener('click', () => { $('menu').classList.add('hidden'); startRound(); });
$('again').addEventListener('click', () => { $('end').classList.add('hidden'); startRound(); });
export const __M = { get R() { return R; }, scene, camera, startRound, buildMap };
