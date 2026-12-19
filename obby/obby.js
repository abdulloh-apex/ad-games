// Sky Rift Obby: 50 stages over 5 worlds. Original obstacle course for AD GAMES.
import * as THREE from 'three';
import { Character } from '../js/character.js';
import { resolveAvatar } from '../js/avatar.js';
import { Equip, outfitById } from '../js/catalog.js';
import { Hub } from '../hubkit.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const dampA = (a, b, k, dt) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k * dt);
Hub.keys().then((k) => { if (k != null) $('keys').textContent = k.toLocaleString(); });

const canvas = $('c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch (e) { document.body.insertAdjacentHTML('beforeend', '<div class="ov"><div class="box"><div class="big">NO 3D</div><p class="sub">This browser can\'t show 3D (WebGL is off). Try Chrome or Edge.</p></div></div>'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 900);
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }

// ---------- worlds ----------
const WORLDS = [
  { id: 'isles', name: 'SUNNY ISLES', tip: 'A warm-up over the sea', sky: ['#4fb6ff', '#d8f2ff'], fog: 0xcdeeff, sun: 0xfff2d6, amb: [0xcfe9ff, 0x6b8f5a], pal: [0x4fd17a, 0x41b8f0, 0xffc83a, 0xff8a3a, 0xb06bff], below: 'sea', level: 'easy',
    gen: ['jumps', 'killrun', 'jumps', 'movers', 'bounce', 'beam', 'jumps', 'spinner', 'fade', 'movers'] },
  { id: 'candy', name: 'CANDY CLOUDS', tip: 'Soft clouds, tricky tiles', sky: ['#ff8fcf', '#ffe6f4'], fog: 0xffd6ee, sun: 0xfff0fa, amb: [0xffe0f3, 0xa86b9a], pal: [0xff6fb5, 0x7ad8ff, 0xfff07a, 0xb98cff, 0x7affc1], below: 'clouds', level: 'normal',
    gen: ['jumps', 'fade', 'bounce', 'spinner', 'killrun', 'conveyor', 'movers', 'beam', 'fade', 'spinner'] },
  { id: 'magma', name: 'MAGMA CORE', tip: 'The floor is lava', sky: ['#1a0303', '#6a1606'], fog: 0x3a0a04, sun: 0xffb27a, amb: [0xff9a6a, 0x2a0a04], pal: [0x5a4a46, 0x7a6660, 0x3e3330, 0x8a5a3a, 0x6a6a72], below: 'lava', level: 'hard',
    gen: ['pillars', 'killrun', 'movers', 'spinner', 'pillars', 'fade', 'conveyor', 'beam', 'pillars', 'movers'] },
  { id: 'frost', name: 'FROST PEAKS', tip: 'Ice is slippery', sky: ['#2f6fb0', '#e6f4ff'], fog: 0xdcecff, sun: 0xffffff, amb: [0xe6f4ff, 0x5a7a9a], pal: [0x9fd8ff, 0xe8f6ff, 0x6aa8e0, 0xc6b8ff, 0x8ff0e8], below: 'snow', level: 'hard', ice: true,
    gen: ['jumps', 'beam', 'movers', 'fade', 'spinner', 'killrun', 'bounce', 'conveyor', 'pillars', 'spinner'] },
  { id: 'void', name: 'NEON VOID', tip: 'The final climb', sky: ['#05010f', '#2a0a4a'], fog: 0x12052a, sun: 0xd6c6ff, amb: [0xb08aff, 0x120424], pal: [0x2a2a3a, 0x1e1e2e, 0x3a2a5a, 0x22304a, 0x2a1a3a], neon: true, below: 'grid', level: 'expert',
    gen: ['movers', 'spinner', 'fade', 'beam', 'killrun', 'conveyor', 'movers', 'pillars', 'spinner', 'fade'] },
];
const SAVE_KEY = 'obby_save_v1';
let save = { unlocked: 1, w: 0, s: 0, t: 0, deaths: 0, best: {} };
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch {}
const store = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} };

// ---------- level building ----------
const course = new THREE.Group(); scene.add(course);
let solids = [], spinners = [], cps = [], finish = null, killY = -30, lowest = 0, W = WORLDS[0];
let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; const rr = (a, b) => lerp(a, b, rnd());
const texCache = {};
function tileTex(col) {
  const key = col; if (texCache[key]) return texCache[key];
  const c = new THREE.Color(col), hex = '#' + c.getHexString(), dk = '#' + c.clone().multiplyScalar(0.78).getHexString(), lt = '#' + c.clone().lerp(new THREE.Color(1, 1, 1), 0.25).getHexString();
  return (texCache[key] = canvasTex(128, 128, (g, w, h) => { g.fillStyle = hex; g.fillRect(0, 0, w, h); g.fillStyle = lt; g.fillRect(0, 0, w, 6); g.fillRect(0, 0, 6, h); g.fillStyle = dk; g.fillRect(0, h - 6, w, 6); g.fillRect(w - 6, 0, 6, h); g.globalAlpha = 0.08; for (let i = 0; i < 400; i++) { g.fillStyle = Math.random() < 0.5 ? '#000' : '#fff'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.globalAlpha = 1; }));
}
const killMat = new THREE.MeshStandardMaterial({ color: 0xff2a3a, emissive: 0xff1020, emissiveIntensity: 1.2, roughness: 0.3 });
const bounceMat = new THREE.MeshStandardMaterial({ color: 0xff5fd2, emissive: 0xd01a9a, emissiveIntensity: 0.8, roughness: 0.4 });
function box(x, y, z, w, h, d, kind = 'plat', col, extra = {}) {
  // x,z = centre, y = top surface
  const geo = new THREE.BoxGeometry(w, h, d);
  let mat;
  if (kind === 'kill') mat = killMat;
  else if (kind === 'bounce') mat = bounceMat;
  else { const t = tileTex(col).clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, w / 2), Math.max(1, d / 2)); mat = new THREE.MeshStandardMaterial({ map: t, color: 0xffffff, roughness: W.ice ? 0.15 : 0.6, metalness: W.ice ? 0.1 : 0, transparent: kind === 'fade', emissive: W.neon ? col : 0, emissiveIntensity: W.neon ? 0.15 : 0 }); }
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y - h / 2, z); m.castShadow = kind !== 'kill'; m.receiveShadow = true; course.add(m);
  if (W.neon && kind !== 'kill' && kind !== 'bounce') { const e = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.06, d + 0.02), new THREE.MeshBasicMaterial({ color: [0x3af0ff, 0xff3af0, 0x7a5aff][solids.length % 3] })); e.position.y = h / 2 - 0.03; m.add(e); }
  const s = { m, kind, w, h, d, x, y, z, ...extra }; s.base = new THREE.Vector3(x, y, z); solids.push(s); lowest = Math.min(lowest, y - h);
  return s;
}
const aabb = (s) => ({ x0: s.x - s.w / 2, x1: s.x + s.w / 2, y0: s.y - s.h, y1: s.y, z0: s.z - s.d / 2, z1: s.z + s.d / 2 });
function label(text, x, y, z, col = '#ffd23f') {
  const t = canvasTex(256, 128, (g, w, h) => { g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, w, h); g.font = '900 88px Inter, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = '#111'; g.strokeText(text, w / 2, h / 2); g.fillStyle = col; g.fillText(text, w / 2, h / 2); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, y, z); m.userData.face = true; course.add(m); return m;
}
function checkpoint(n, c) {
  const p = box(c.x + 3, c.y, c.z, 6, 1.2, 6, 'plat', W.pal[n % W.pal.length]);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.12, 28), new THREE.MeshStandardMaterial({ color: 0x5aff9a, emissive: 0x1aaa4a, emissiveIntensity: 0.9 })); pad.position.set(c.x + 3, c.y + 0.06, c.z); course.add(pad);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.4, 8), new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 0.6 })); pole.position.set(c.x + 1.2, c.y + 1.7, c.z - 2.4); course.add(pole);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 0.05), new THREE.MeshStandardMaterial({ color: 0x5aff9a, emissive: 0x1a8a3a })); flag.position.set(c.x + 1.8, c.y + 3.0, c.z - 2.4); course.add(flag);
  if (n > 0) label(String(n + 1), c.x + 3, c.y + 2.2, c.z - 2.4);
  cps.push({ n, x: c.x + 3, y: c.y, z: c.z, pad, flag, hit: false });
  c.x += 6;
}
// stage generators: c = {x, y, z} is where the last platform ends (x = its far edge, y = top)
const GEN = {
  jumps(c, d) {
    const n = 4 + Math.round(d * 3);
    for (let i = 0; i < n; i++) { const gap = rr(2.4, 3.2) + d * 1.8, sz = lerp(3.2, 1.7, d) * rr(0.9, 1.1), dy = rr(-0.8, 1.1), dz = clamp(c.z + rr(-1.8, 1.8), -6, 6); c.x += gap + sz / 2; c.y += dy; c.z = dz; box(c.x, c.y, c.z, sz, 1, sz, 'plat', W.pal[i % W.pal.length], { ice: W.ice }); c.x += sz / 2; }
    c.x += rr(2.4, 3.2);
  },
  killrun(c, d) {
    const L = 18 + d * 10, wd = lerp(3.4, 2.2, d); c.x += 2.6;
    box(c.x + L / 2, c.y, c.z, L, 1, wd, 'plat', W.pal[1], { ice: W.ice });
    for (let x = 6.5; x < L - 2; x += rr(3.8, 4.8) - d * 0.6) {
      const side = rnd() < 0.3 + d * 0.3 ? 0 : (rnd() < 0.5 ? -1 : 1);
      if (side === 0) box(c.x + x, c.y + 0.6, c.z, 0.5, 0.6, wd, 'kill');
      else box(c.x + x, c.y + 1.8, c.z + side * wd * 0.3, 0.7, 1.8, wd * 0.4, 'kill');
    }
    c.x += L + 2.6;
  },
  movers(c, d) {
    const n = 2 + Math.round(d * 2); c.x += 2.6;
    for (let i = 0; i < n; i++) {
      const sz = lerp(3.4, 2.4, d); c.x += sz / 2;
      const along = i % 2 ? 'z' : 'y';
      box(c.x, c.y + (along === 'y' ? 0 : 0), c.z, sz, 0.8, sz, 'plat', W.pal[(i + 2) % W.pal.length], { move: { axis: along, amp: along === 'z' ? 3 + d * 2 : 1.6 + d, sp: 0.7 + d * 0.9, ph: i * 1.7 } });
      c.x += sz / 2 + rr(2.6, 3.2) + d;
    }
  },
  spinner(c, d) {
    const S = 10; c.x += 2.6; const cx = c.x + S / 2;
    box(cx, c.y, c.z, S, 1, S, 'plat', W.pal[3], { ice: W.ice });
    box(cx, c.y + 2.2, c.z, 0.9, 2.2, 0.9, 'plat', 0x888899);
    const arms = d > 0.6 ? 2 : 1, g = new THREE.Group(); g.position.set(cx, c.y + 0.5, c.z); course.add(g);
    for (let a = 0; a < arms; a++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(S - 1.2, 0.4, 0.4), killMat); bar.rotation.y = (a * Math.PI) / 2; bar.castShadow = true; g.add(bar); }
    spinners.push({ g, x: cx, y: c.y + 0.5, z: c.z, len: (S - 1.2) / 2, arms, sp: (arms > 1 ? 0.9 + d * 0.8 : 1.0 + d * 1.0) * (rnd() < 0.5 ? 1 : -1), a: 0 });
    c.x += S + 2.6;
  },
  fade(c, d) {
    const n = 6 + Math.round(d * 3); c.x += 1.6;
    for (let i = 0; i < n; i++) { const sz = 2.6; c.x += sz / 2 + 1.2; c.z = clamp(c.z + rr(-1.6, 1.6), -6, 6); box(c.x, c.y, c.z, sz, 0.5, sz, 'fade', [0xffffff, 0xffe27a][i % 2]); c.x += sz / 2; }
    c.x += 2.4;
  },
  bounce(c, d) {
    c.x += 2.6; box(c.x + 2, c.y, c.z, 4, 1, 4, 'plat', W.pal[0]);
    box(c.x + 2, c.y + 0.25, c.z, 2.2, 0.25, 2.2, 'bounce');
    const up = 5 + d * 1.5; c.x += 4 + 3.2 + d; c.y += up;
    box(c.x + 2.5, c.y, c.z, 5, 1, 5, 'plat', W.pal[2]);
    c.x += 5;
    if (d > 0.4) { box(c.x - 1.5, c.y + 0.25, c.z, 2, 0.25, 2, 'bounce'); c.x += 3.4; c.y += 4; box(c.x + 2, c.y, c.z, 4, 1, 4, 'plat', W.pal[4]); c.x += 4; }
    c.x += 2.6;
  },
  beam(c, d) {
    const wd = lerp(1.3, 0.75, d); c.x += 1.6;
    let dir = 1;
    for (let i = 0; i < 3 + Math.round(d * 2); i++) {
      const L = rr(5, 7);
      box(c.x + L / 2, c.y, c.z, L, 0.6, wd, 'plat', W.pal[(i + 1) % W.pal.length], { ice: W.ice }); c.x += L;
      if (i % 2 === 0) { const L2 = rr(3, 5); box(c.x + wd / 2, c.y, c.z + (dir * L2) / 2, wd, 0.6, L2, 'plat', W.pal[(i + 3) % W.pal.length], { ice: W.ice }); c.z += dir * L2; c.x += wd; dir = -dir; }
    }
    c.x += 2.6;
  },
  conveyor(c, d) {
    const L = 16 + d * 6; c.x += 2.6; const side = rnd() < 0.5;
    const belt = side ? new THREE.Vector3(0, 0, (rnd() < 0.5 ? 1 : -1) * (2 + d * 2.5)) : new THREE.Vector3(-(3 + d * 3), 0, 0);
    const s = box(c.x + L / 2, c.y, c.z, L, 1, 4, 'plat', 0x2a2a30, { belt });
    // arrow stripes
    const t = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#26262c'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(24, 24); g.lineTo(64, 64); g.lineTo(24, 104); g.lineTo(44, 104); g.lineTo(84, 64); g.lineTo(44, 24); g.fill(); });
    t.repeat.set(L / 2, 2); if (side) { t.rotation = belt.z > 0 ? -Math.PI / 2 : Math.PI / 2; t.repeat.set(2, L / 2); } else t.rotation = Math.PI;
    s.m.material.map = t; s.m.material.needsUpdate = true; s.tex = t;
    for (let x = 7.5; x < L - 2; x += 6 - d * 1.2) box(c.x + x, c.y + 0.6, c.z, 0.5, 0.6, 4, 'kill');
    c.x += L + 2.6;
  },
  pillars(c, d) {
    const n = 5 + Math.round(d * 3); c.x += 1;
    const floorL = n * 4.5 + 6; box(c.x + floorL / 2, c.y - 2.5, c.z, floorL, 0.6, 14, 'kill');
    for (let i = 0; i < n; i++) { const sz = lerp(2.2, 1.5, d), gap = rr(2.2, 3) + d; c.x += gap + sz / 2; c.z = clamp(c.z + rr(-1.4, 1.4), -5, 5); const mv = i % 3 === 2 && d > 0.3; box(c.x, c.y + rr(-0.3, 0.6), c.z, sz, 2.6, sz, 'plat', W.pal[i % W.pal.length], mv ? { move: { axis: 'y', amp: 1.2, sp: 1 + d, ph: i } } : {}); c.x += sz / 2; }
    c.x += 2.6;
  },
};
function buildWorld(wi) {
  W = WORLDS[wi]; course.clear(); solids = []; spinners = []; cps = []; finish = null; lowest = 0; seed = 1234 + wi * 777;
  // sky dome
  const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, map: canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, W.sky[0]); gr.addColorStop(0.55, W.sky[1]); gr.addColorStop(1, W.sky[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) }));
  course.add(sky);
  scene.background = new THREE.Color(W.sky[1]); scene.fog = new THREE.Fog(W.fog, 80, 420);
  course.add(new THREE.HemisphereLight(W.amb[0], W.amb[1], 0.9));
  sun.color.setHex(W.sun);
  const c = { x: 0, y: 10, z: 0 };
  for (let s = 0; s < 10; s++) {
    checkpoint(s, c);
    const d = clamp(wi * 0.18 + (s / 9) * 0.28, 0, 1);
    GEN[W.gen[s]](c, d);
  }
  // finish
  box(c.x + 6, c.y, c.z, 12, 1.5, 12, 'plat', 0xffd23f);
  const arch = new THREE.Group(); arch.position.set(c.x + 9, c.y, c.z); course.add(arch);
  const am = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xaa7a00, emissiveIntensity: 0.6, metalness: 0.5, roughness: 0.3 });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.8, 6, 0.8), am); p.position.set(0, 3, s * 3); arch.add(p); }
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 6.8), am); top.position.y = 6.2; arch.add(top);
  const portal = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.6), new THREE.MeshBasicMaterial({ color: 0x8fe3ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide })); portal.rotation.y = Math.PI / 2; portal.position.y = 2.9; arch.add(portal);
  const cup = new THREE.Group(); cup.position.set(c.x + 4, c.y, c.z);
  for (const [r1, r2, h, y] of [[0.9, 0.5, 1.2, 2.4], [0.15, 0.15, 0.9, 1.4], [0.6, 0.7, 0.3, 0.95]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 20), am); m.position.y = y; m.castShadow = true; cup.add(m); }
  course.add(cup);
  finish = { x: c.x + 9, y: c.y, z: c.z, portal, cup };
  label('FINISH', c.x + 9, c.y + 7.4, c.z, '#ffd23f').scale.setScalar(1.6);
  killY = lowest - 18;
  // what is below
  const ground = { sea: [0x2a8fd8, 0.2], clouds: [0xffffff, 0.9], lava: [0xff5a1a, 0.3], snow: [0xeef6ff, 0.9], grid: [0x0a0418, 0.5] }[W.below];
  const gm = new THREE.MeshStandardMaterial({ color: ground[0], roughness: ground[1], emissive: W.below === 'lava' ? 0xff3a00 : 0, emissiveIntensity: W.below === 'lava' ? 0.9 : 0 });
  if (W.below === 'grid') gm.map = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#0a0418'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a3aff'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }), gm.map.repeat.set(160, 160), gm.emissive.setHex(0x3a1a7a), gm.emissiveMap = gm.map, gm.emissiveIntensity = 1;
  const g = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600, 32, 32), gm); g.rotation.x = -Math.PI / 2; g.position.set(c.x / 2, lowest - 22, 0); g.receiveShadow = true; course.add(g);
  // scenery
  for (let i = 0; i < 40; i++) {
    const x = rr(-40, c.x + 60), z = (rnd() < 0.5 ? -1 : 1) * rr(25, 90), y = lowest - 22;
    if (W.below === 'sea') { const isl = new THREE.Mesh(new THREE.CylinderGeometry(rr(4, 9), rr(6, 12), 4, 10), new THREE.MeshStandardMaterial({ color: 0xe8d39a, flatShading: true })); isl.position.set(x, y + 1, z); course.add(isl); const top2 = new THREE.Mesh(new THREE.ConeGeometry(rr(3, 6), rr(4, 8), 7), new THREE.MeshStandardMaterial({ color: 0x3fae5a, flatShading: true })); top2.position.set(x, y + 5, z); course.add(top2); }
    else if (W.below === 'clouds' || W.below === 'snow') { const cl = new THREE.Group(); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(rr(3, 6), 12, 8), new THREE.MeshStandardMaterial({ color: W.below === 'clouds' ? [0xffffff, 0xffd6ee, 0xe0d6ff][k % 3] : 0xffffff, roughness: 1 })); b.position.set(k * 4 - 6, rr(-1, 2), rr(-2, 2)); cl.add(b); } cl.position.set(x, rr(lowest - 10, c.y + 20), z); course.add(cl); }
    else if (W.below === 'lava') { const r = new THREE.Mesh(new THREE.ConeGeometry(rr(3, 7), rr(15, 40), 6), new THREE.MeshStandardMaterial({ color: 0x2a1a16, flatShading: true })); r.position.set(x, y + 8, z); course.add(r); }
    else { const r = new THREE.Mesh(new THREE.OctahedronGeometry(rr(1.5, 4)), new THREE.MeshStandardMaterial({ color: 0x1a0a3a, emissive: [0x3af0ff, 0xff3af0, 0x7a5aff][i % 3], emissiveIntensity: 0.6, flatShading: true })); r.position.set(x, rr(lowest, c.y + 30), z); r.userData.spin = rr(0.2, 0.8); course.add(r); }
  }
  $('stT').textContent = 10; $('world').textContent = `WORLD ${wi + 1} · ${W.name}`;
}
const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 150 }); scene.add(sun, sun.target);

// ---------- player ----------
const outfit = outfitById(Equip.outfit);
const me = new Character({ name: Hub.name(), team: 'A', outfit, avatar: resolveAvatar(Equip.avatar, outfit), skins: { ...Equip.skins }, loadout: ['fists', 'fists', 'fists', 'fists'] });
me.setShadow(true); scene.add(me.root);
for (const k in me.guns) me.guns[k].visible = false;
const P = { vy: 0, ground: null, dead: 0, cp: 0, t: 0, deaths: 0, jumpBuf: 0, coyote: 0, started: false, done: false, camYaw: -Math.PI / 2, camPitch: 0.35, dist: 9, vx: 0, vz: 0, wi: 0 };
const R = 0.4, H = 2.0;
function respawn() {
  const c = cps[P.cp]; me.resetForRound({ x: c.x, y: c.y, z: c.z, yaw: -Math.PI / 2 }); me.isPlayer = false; me.root.visible = true; me.pos.set(c.x, c.y + 0.05, c.z);
  P.vy = 0; P.vx = P.vz = 0; P.ground = null; P.dead = 0; P.camYaw = -Math.PI / 2;
  for (const k in me.guns) me.guns[k].visible = false;
  for (const s of solids) if (s.kind === 'fade') { s.t = 0; s.off = 0; s.m.visible = true; s.m.material.opacity = 1; }
}
function die() {
  if (P.dead || P.done) return; P.dead = 0.7; P.deaths++; save.deaths = (save.deaths || 0) + 1; $('deaths').textContent = P.deaths;
  for (let k = 0; k < 16; k++) puff(me.pos, 0xffffff); me.root.visible = false; oof();
}
function startWorld(wi, fromCp = 0) {
  P.wi = wi; buildWorld(wi); P.cp = fromCp; P.t = fromCp ? save.t || 0 : 0; P.deaths = fromCp ? save.wdeaths || 0 : 0; P.done = false; P.started = true;
  for (const c of cps) c.hit = c.n <= fromCp;
  respawn(); setProgress(); $('deaths').textContent = P.deaths;
  $('hud').classList.remove('hidden'); $('pad').classList.toggle('hidden', !matchMedia('(pointer:coarse)').matches);
  center(`WORLD ${wi + 1}\n${W.name}`, 2000);
}
function setProgress() { $('stN').textContent = P.cp + 1; $('progF').style.width = `${(P.cp / 10) * 100}%`; }

// ---------- physics ----------
function overlap(px, py, pz, s, m = 0) { const b = aabb(s); return px + R - m > b.x0 && px - R + m < b.x1 && pz + R - m > b.z0 && pz - R + m < b.z1 && py + H - m > b.y0 && py + m < b.y1; }
const active = (s) => !(s.kind === 'fade' && s.off > 0);
function step(dt, inX, inZ, jump) {
  const ice = P.ground && P.ground.ice, acc = P.ground ? (ice ? 2.2 : 16) : 5, sp = 10.5;
  P.vx += (inX * sp - P.vx) * Math.min(1, acc * dt); P.vz += (inZ * sp - P.vz) * Math.min(1, acc * dt);
  if (P.ground) P.coyote = 0.12; else P.coyote -= dt;
  if (jump) P.jumpBuf = 0.15; else P.jumpBuf -= dt;
  if (P.jumpBuf > 0 && P.coyote > 0) { P.vy = 15.5; P.jumpBuf = 0; P.coyote = 0; P.ground = null; jumpSnd(); }
  P.vy = Math.max(P.vy - 42 * dt, -45);
  let bx = 0, bz = 0; if (P.ground && P.ground.belt) { bx = P.ground.belt.x; bz = P.ground.belt.z; }
  const near = solids.filter((s) => active(s) && Math.abs(s.x - me.pos.x) < s.w / 2 + 6 && Math.abs(s.z - me.pos.z) < s.d / 2 + 6);
  // x
  me.pos.x += (P.vx + bx) * dt;
  for (const s of near) if (overlap(me.pos.x, me.pos.y, me.pos.z, s)) { if (s.kind === 'kill') return die(); const b = aabb(s); if (me.pos.y > b.y1 - 0.45) { me.pos.y = b.y1; continue; } me.pos.x = me.pos.x < s.x ? b.x0 - R : b.x1 + R; P.vx = 0; }
  me.pos.z += (P.vz + bz) * dt;
  for (const s of near) if (overlap(me.pos.x, me.pos.y, me.pos.z, s)) { if (s.kind === 'kill') return die(); const b = aabb(s); if (me.pos.y > b.y1 - 0.45) { me.pos.y = b.y1; continue; } me.pos.z = me.pos.z < s.z ? b.z0 - R : b.z1 + R; P.vz = 0; }
  me.pos.y += P.vy * dt; P.ground = null;
  for (const s of near) if (overlap(me.pos.x, me.pos.y, me.pos.z, s)) {
    if (s.kind === 'kill') return die();
    const b = aabb(s);
    if (P.vy <= 0) { me.pos.y = b.y1; P.vy = 0; P.ground = s; if (s.kind === 'bounce') { P.vy = 25; P.ground = null; boing(); for (let k = 0; k < 8; k++) puff(me.pos, 0xff8ae0); } }
    else { me.pos.y = b.y0 - H; P.vy = 0; }
  }
  // standing just on top counts as ground (resting)
  if (!P.ground && P.vy <= 0) for (const s of near) { const b = aabb(s); if (s.kind !== 'kill' && me.pos.x + R > b.x0 && me.pos.x - R < b.x1 && me.pos.z + R > b.z0 && me.pos.z - R < b.z1 && Math.abs(me.pos.y - b.y1) < 0.02) { P.ground = s; if (s.kind === 'bounce') { P.vy = 25; P.ground = null; boing(); } break; } }
  if (P.ground && P.ground.kind === 'fade' && !P.ground.t && !P.ground.off) P.ground.t = 0.55;
  if (me.pos.y < killY) die();
  // spinners
  for (const sp2 of spinners) {
    const dx = me.pos.x - sp2.x, dz = me.pos.z - sp2.z; if (Math.hypot(dx, dz) > sp2.len + 1 || me.pos.y > sp2.y + 0.2 || me.pos.y + H < sp2.y - 0.3) continue;
    for (let a = 0; a < sp2.arms; a++) { const ang = sp2.a + (a * Math.PI) / 2, ux = Math.cos(ang), uz = -Math.sin(ang), t = clamp(dx * ux + dz * uz, -sp2.len, sp2.len); if (Math.hypot(dx - ux * t, dz - uz * t) < R + 0.12) return die(); }
  }
  // checkpoints and finish
  for (const c of cps) if (!c.hit && Math.hypot(me.pos.x - c.x, me.pos.z - c.z) < 2.6 && Math.abs(me.pos.y - c.y) < 0.6) {
    c.hit = true; if (c.n > P.cp) { P.cp = c.n; setProgress(); save.w = P.wi; save.s = P.cp; save.t = P.t; save.wdeaths = P.deaths; store(); center(`STAGE ${c.n + 1}`, 900); ding(); for (let k = 0; k < 14; k++) puff(new THREE.Vector3(c.x, c.y + 1, c.z), 0x5aff9a); c.pad.material.color.setHex(0xffd23f); c.pad.material.emissive.setHex(0xaa7a00); }
  }
  if (finish && !P.done && Math.abs(me.pos.x - finish.x) < 1.2 && Math.abs(me.pos.z - finish.z) < 3 && me.pos.y < finish.y + 6) worldDone();
}
async function worldDone() {
  P.done = true; document.exitPointerLock?.(); fanfare(); $('progF').style.width = '100%';
  for (let k = 0; k < 40; k++) puff(new THREE.Vector3(finish.x, finish.y + 2 + Math.random() * 3, finish.z + (Math.random() - 0.5) * 5), [0xffd23f, 0x8fe3ff, 0xff6fb5][k % 3]);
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

// ---------- input ----------
const keys = {};
addEventListener('keydown', (e) => { const k = e.key.toLowerCase(); keys[k] = true; if (k === ' ') e.preventDefault(); if (k === 'r' && P.started && !P.done) die(); });
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('click', () => { if (P.started && !P.done && !matchMedia('(pointer:coarse)').matches && document.pointerLockElement !== canvas) canvas.requestPointerLock?.(); });
addEventListener('mousemove', (e) => { if (document.pointerLockElement !== canvas) return; P.camYaw -= e.movementX * 0.0028; P.camPitch = clamp(P.camPitch + e.movementY * 0.0024, -0.5, 1.25); });
addEventListener('wheel', (e) => { P.dist = clamp(P.dist + Math.sign(e.deltaY) * 1.2, 4, 18); });
$('reset').addEventListener('click', () => die());
const stick = { x: 0, z: 0, id: null };
$('stick').addEventListener('pointerdown', (e) => { stick.id = e.pointerId; $('stick').setPointerCapture(e.pointerId); });
$('stick').addEventListener('pointermove', (e) => { if (stick.id !== e.pointerId) return; const r = $('stick').getBoundingClientRect(), dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2), l = Math.min(1, Math.hypot(dx, dy)), a = Math.atan2(dy, dx); stick.x = Math.cos(a) * l; stick.z = Math.sin(a) * l; $('stick').firstElementChild.style.transform = `translate(${stick.x * 38}px,${stick.z * 38}px)`; });
$('stick').addEventListener('pointerup', () => { stick.id = null; stick.x = stick.z = 0; $('stick').firstElementChild.style.transform = ''; });
let look = null;
canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') look = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
canvas.addEventListener('pointermove', (e) => { if (look && e.pointerId === look.id) { P.camYaw -= (e.clientX - look.x) * 0.006; P.camPitch = clamp(P.camPitch + (e.clientY - look.y) * 0.005, -0.5, 1.25); look.x = e.clientX; look.y = e.clientY; } });
canvas.addEventListener('pointerup', () => { look = null; });
for (const b of document.querySelectorAll('#pad [data-k]')) b.addEventListener('pointerdown', (e) => { e.preventDefault(); keys[' '] = true; setTimeout(() => (keys[' '] = false), 140); });

// ---------- sound and effects ----------
let ac;
function tone(f1, f2, len, type = 'sine', vol = 0.12) { try { ac = ac || new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + 0.02); } catch {} }
const jumpSnd = () => tone(380, 620, 0.12, 'triangle', 0.08), boing = () => tone(200, 900, 0.3, 'sine', 0.15), oof = () => tone(320, 90, 0.35, 'square', 0.08), ding = () => { tone(880, 880, 0.12); setTimeout(() => tone(1320, 1320, 0.2), 90); };
const fanfare = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, f, 0.25, 'triangle', 0.12), i * 120));
const puffs = [], puffGeo = new THREE.SphereGeometry(0.22, 8, 6);
function puff(p, col) { const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, depthWrite: false })); m.position.set(p.x + (Math.random() - 0.5), p.y + 0.5 + Math.random() * 1.4, p.z + (Math.random() - 0.5)); m.userData.v = new THREE.Vector3((Math.random() - 0.5) * 5, 2 + Math.random() * 3, (Math.random() - 0.5) * 5); m.userData.l = 0.8; scene.add(m); puffs.push(m); }
let centerT = 0;
function center(t, ms = 1500) { $('center').textContent = t; clearTimeout(centerT); centerT = setTimeout(() => ($('center').textContent = ''), ms); }

// ---------- loop ----------
let last = performance.now(), time = 0;
const camT = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.033, (now - last) / 1000); last = now; time += dt;
  // moving parts
  for (const s of solids) {
    if (s.move) { const o = Math.sin(time * s.move.sp + s.move.ph) * s.move.amp, nx = s.base.x, ny = s.base.y + (s.move.axis === 'y' ? o : 0), nz = s.base.z + (s.move.axis === 'z' ? o : 0); const dx = nx - s.x, dy = ny - s.y, dz = nz - s.z; s.x = nx; s.y = ny; s.z = nz; s.m.position.set(nx, ny - s.h / 2, nz); if (P.ground === s && !P.dead) { me.pos.x += dx; me.pos.y += dy; me.pos.z += dz; } }
    if (s.kind === 'fade') { if (s.t > 0) { s.t -= dt; s.m.material.opacity = 0.35 + 0.65 * Math.abs(Math.sin(s.t * 30)); if (s.t <= 0) { s.t = 0; s.off = 2.6; s.m.visible = false; if (P.ground === s) P.ground = null; } } else if (s.off > 0) { s.off -= dt; if (s.off <= 0) { s.off = 0; s.m.visible = true; s.m.material.opacity = 1; } } }
    if (s.tex) s.tex.offset.x -= dt * 0.8 * (s.belt.x ? 1 : 1);
  }
  for (const sp of spinners) { sp.a += sp.sp * dt; sp.g.rotation.y = sp.a; }
  killMat.emissiveIntensity = 0.9 + Math.sin(time * 5) * 0.35;
  for (const ch of course.children) { if (ch.userData.spin) ch.rotation.y += ch.userData.spin * dt; if (ch.userData.face) ch.lookAt(camera.position.x, ch.position.y, camera.position.z); }
  if (finish) { finish.cup.rotation.y += dt * 1.5; finish.portal.material.opacity = 0.45 + Math.sin(time * 3) * 0.15; }
  for (const c of cps) c.flag.rotation.y = Math.sin(time * 2 + c.n) * 0.25;
  if (P.started) {
    if (P.dead > 0) { P.dead -= dt; if (P.dead <= 0) respawn(); }
    else if (!P.done) {
      P.t += dt;
      const f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - stick.z, s = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + stick.x;
      const sy = Math.sin(P.camYaw), cy = Math.cos(P.camYaw);
      let wx = -sy * f + cy * s, wz = -cy * f - sy * s; const l = Math.hypot(wx, wz); if (l > 1) { wx /= l; wz /= l; }
      step(dt, wx, wz, keys[' ']);
      if (l > 0.1) me.yaw = dampA(me.yaw, Math.atan2(-wx, -wz), 14, dt);
      me.vel.set(P.vx, P.vy, P.vz); me.onGround = !!P.ground;
    }
    if (!P.done || true) { me.animate(dt); for (const k in me.guns) me.guns[k].visible = false; }
    const sec = P.t | 0; $('timer').textContent = `${(sec / 60) | 0}:${String(sec % 60).padStart(2, '0')}`;
    // camera
    const hp = me.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), cp = Math.cos(P.camPitch);
    const dir = new THREE.Vector3(Math.sin(P.camYaw) * cp, Math.sin(P.camPitch), Math.cos(P.camYaw) * cp);
    camT.copy(hp).addScaledVector(dir, P.dist); camera.position.lerp(camT, Math.min(1, dt * 14)); camera.lookAt(hp);
    sun.position.set(me.pos.x + 20, me.pos.y + 40, me.pos.z + 14); sun.target.position.copy(me.pos);
  } else if (cps.length) {
    const t = time * 0.12, c = cps[0]; camera.position.set(c.x + 40 + Math.cos(t) * 30, c.y + 18, c.z + Math.sin(t) * 40); camera.lookAt(c.x + 40, c.y, c.z);
    sun.position.set(c.x + 60, c.y + 50, c.z + 20); sun.target.position.set(c.x + 40, c.y, c.z);
  }
  for (let i = puffs.length - 1; i >= 0; i--) { const m = puffs[i]; m.userData.l -= dt; m.userData.v.y -= 6 * dt; m.position.addScaledVector(m.userData.v, dt); m.material.opacity = Math.max(0, m.userData.l); if (m.userData.l <= 0) { scene.remove(m); puffs.splice(i, 1); } }
  renderer.render(scene, camera);
}

// ---------- menu ----------
let pickW = Math.min(save.w || 0, save.unlocked - 1);
function drawMenu() {
  const fmt = (s) => `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`;
  $('worlds').innerHTML = WORLDS.map((w, i) => `<button data-w="${i}" class="${i === pickW ? 'on' : ''}" ${i >= save.unlocked ? 'disabled' : ''}><span class="dot" style="background:linear-gradient(${w.sky[0]},${w.sky[1]})"></span><span><b>${i + 1}. ${w.name}</b><small>${i >= save.unlocked ? 'LOCKED · finish world ' + i : w.tip + (save.best[i] ? ' · best ' + fmt(save.best[i]) : '') + (save.w === i && save.s ? ' · saved at stage ' + (save.s + 1) : '')}</small></span></button>`).join('');
  $('go').textContent = save.w === pickW && save.s ? `CONTINUE · STAGE ${save.s + 1}` : `PLAY WORLD ${pickW + 1}`;
}
$('worlds').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; pickW = +b.dataset.w; drawMenu(); buildWorld(pickW); });
$('go').addEventListener('click', () => { $('menu').classList.add('hidden'); startWorld(pickW, save.w === pickW ? save.s || 0 : 0); });
$('next').addEventListener('click', () => { $('end').classList.add('hidden'); const n = P.wi === WORLDS.length - 1 ? 0 : P.wi + 1; startWorld(n, 0); });
drawMenu(); buildWorld(pickW); requestAnimationFrame(tick);
export const __O = { get P() { return P; }, me, get cps() { return cps; }, get solids() { return solids; }, get finish() { return finish; }, startWorld, step, keys, camera, scene };
