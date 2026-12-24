// Sky Rift Obby: 100 stages over 10 worlds, each with its own mechanics. Original obstacle course for AD GAMES.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { Character } from '../js/character.js';
import { resolveAvatar } from '../js/avatar.js';
import { Equip, outfitById } from '../js/catalog.js';
import { Settings } from '../js/util.js';
import { Hub, Bits, UI, Snd, Merge, seeded, sky, tex, touch, busy, sticks, btn, photo, storePics } from '../kit/kit.js';
import { WORLDS, block, disc, cakeDisc, fadeTile, blinkTile, cloudM, padM, ladder, hazard, roller, turner, icicleM, lavaTex, flagM, FLAGS, poleM, padRing, archM, cupM, decorate, below } from './look.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const dampA = (a, b, k, dt) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * (1 - Math.exp(-k * dt));
const HAS = (k) => !!(window.ADStore && window.ADStore.has && window.ADStore.has(k)), ON = (k) => (window.ADStore && window.ADStore.on ? window.ADStore.on(k) : null), OWN = (k) => !!(window.ADOwner && window.ADOwner.has(k));

const canvas = $('c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { document.body.insertAdjacentHTML('beforeend', '<div class="k-no">This browser cannot show 3D.</div>'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); if (!/still/.test(location.search)) Hub.autoRes(renderer, Math.min(devicePixelRatio, 1.75)); // stays smooth on slow laptops
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
const scene = new THREE.Scene(); scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.3;
const camera = new THREE.PerspectiveCamera(Settings.fov || 78, 1, 0.08, 1200); camera.rotation.order = 'YXZ';
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o }), bits = new Bits(scene, 420);

const STAGES = WORLDS.length * 10;
const SAVE_KEY = 'obby_save_v2';
let save = { unlocked: 1, w: 0, s: 0, t: 0, deaths: 0, best: {}, cam: 2 };
try { const old = JSON.parse(localStorage.getItem('obby_save_v1') || '{}'); if (old.unlocked) save.unlocked = old.unlocked; if (old.best) save.best = old.best; } catch {}
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch {}
const store = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} };

// ---------- level pieces ----------
const course = new THREE.Group(); scene.add(course);
let solids = [], spinners = [], winds = [], cps = [], finish = null, killY = -30, lowest = 0, W = WORLDS[0], WI = 0, dome = null, under = null;
let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; const rr = (a, b) => lerp(a, b, rnd()); const chance = (p) => rnd() < p;
const lvT = lavaTex('#f0642a', '#ffb03a', '#c8401a'), waT = lavaTex('#2f8fc0', '#4fa8d4', '#2a7fb0'); lvT.repeat.set(3, 3); waT.repeat.set(3, 3);
const killMat = {}, lavaMat = new THREE.MeshBasicMaterial({ map: lvT }), waterMat = new THREE.MeshStandardMaterial({ map: waT, roughness: 0.15 }), laserMat = new THREE.MeshBasicMaterial({ color: 0xff4a3a, transparent: true, opacity: 0.85 });
const speedTex = tex(128, 128, (g, w, h) => { g.fillStyle = '#2f9fe0'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (const y of [4, 66]) { g.beginPath(); g.moveTo(18, y); g.lineTo(64, y + 40); g.lineTo(110, y); g.lineTo(110, y + 20); g.lineTo(64, y + 60); g.lineTo(18, y + 20); g.fill(); } });
function addSolid(s, mesh) { s.m = mesh; s.base = new THREE.Vector3(s.x, s.y, s.z); solids.push(s); lowest = Math.min(lowest, s.y - s.h); course.add(mesh); return s; }
let bi = 0; function look(kind, w, h, d, c, o) {
  if (kind === 'kill') { if (!o.mat) return hazard(w, h, d); if (o.mat.visible === false) return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o.mat); return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o.mat === laserMat ? laserMat.clone() : o.mat); }
  if (kind === 'bounce') return padM(Math.min(w, d)); if (kind === 'truss') return ladder(w, h, d); if (kind === 'fade') return fadeTile(W, w, h, d); if (kind === 'blink') return blinkTile(w, h, d, o.ph > 0);
  if (kind === 'speed') { const t = speedTex.clone(); t.needsUpdate = true; t.rotation = o.rot || 0; t.center.set(0.5, 0.5); return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(0xffffff, { map: t })); }
  if (o.glass) return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: 0xbfe6fa, transparent: true, opacity: 0.4, roughness: 0.1 })); if (w < 0.5 && d < 0.5) return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(0x4a5160));
  return block(W, w, h, d, c, { wood: o.tex === 'wood' });
}
function box(x, y, z, w, h, d, kind = 'plat', c = 0, extra = {}) {
  const m = look(kind, w, h, d, c, extra); m.position.set(x, y - h / 2, z); m.castShadow = kind !== 'kill' || !extra.mat; m.receiveShadow = true;
  return addSolid({ kind, w, h, d, x, y, z, ice: W.ice, ...extra }, m);
}
function cyl(x, y, z, r, h, kind = 'plat', c = 0, extra = {}) {
  const m = kind === 'sink' ? cloudM(r, W.id === 'storm') : kind === 'turn' ? turner(r, h, W) : extra.cake ? cakeDisc(r, h, extra.cake) : disc(W, r, h, c, { ...extra, stripes: extra.tex === 'stripe' });
  m.position.set(x, y - h / 2, z); m.castShadow = true; m.receiveShadow = true;
  return addSolid({ kind, cyl: true, r, w: r * 2, d: r * 2, h, x, y, z, ice: W.ice, ...extra }, m);
}
function label(text, x, y, z, c = '#ffd23f', sc = 1) {
  const t = tex(256, 128, (g, w, h) => { g.font = '900 86px Rubik, Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 16; g.lineJoin = 'round'; g.strokeStyle = '#17191f'; g.strokeText(text, w / 2, h / 2, 240); g.fillStyle = c; g.fillText(text, w / 2, h / 2, 240); });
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
  g.spin = (u, v, top, len, arms, sp, mat = killMat, thick = 0.4) => { const [x, z] = P(u, v), grp = roller(len, arms, thick, mat !== killMat); grp.position.set(x, top, z); grp.castShadow = true; course.add(grp); spinners.push({ g: grp, x, y: top, z, len, arms, sp, a: rnd() * 6 }); };
  g.wind = (u0, u1, v, width, push, period) => { const [x0, z0] = P(u0, v - width / 2), [x1, z1] = P(u1, v + width / 2); winds.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0: g.y - 1, y1: g.y + 6, vec: new THREE.Vector3(sx * push, 0, sz * push), period, ph: rnd() * 6, streaks: [] }); return winds[winds.length - 1]; };
  return g;
}
const col = (i) => i;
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
    for (let i = 0; i < n; i++) { const r = lerp(1.6, 0.9, d) * rr(0.85, 1.2); g.u += 1.8 + d * 1.6 + rr(0, 0.5); g.v = clamp(g.v + rr(-2.5, 2.5), -5, 5); const bob = chance(0.25 + d * 0.4); g.cyl(g.u + r, g.v, g.y + rr(-0.2, 0.5), r, 0.5, 'plat', i, bob ? { lily: 1, move: { axis: 'y', amp: 0.8, sp: 1.2 + d, ph: i } } : { lily: 1 }); g.u += r * 2; }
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
    g.spin(g.u + S / 2, g.v, g.y + 0.5, S / 2 - 0.6, 1, 1.2 + d * 0.6, 'soft');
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
    for (let i = 0; i < 3 + Math.round(d * 2); i++) { const L = rr(5, 7), mv = i % 2 === 1; g.box(g.u + L / 2, g.v, g.y, L, wd, 0.6, 'plat', i, { ...(mv ? { move: { axis: 's', amp: 1.6 + d, sp: 0.8 + d * 0.6, ph: i } } : {}) }); g.u += L + (mv ? 0.6 : 0); }
  },
  clouds(g, d) {
    const n = 5 + Math.round(d * 3);
    for (let i = 0; i < n; i++) { const r = lerp(1.9, 1.2, d); g.u += 1.6 + d * 1.2; g.v = clamp(g.v + rr(-2, 2), -5, 5); g.y += rr(-0.3, 0.7); const s = g.cyl(g.u + r, g.v, g.y, r, 0.9, 'sink', 0xffffff, { tex: 'tile' }); s.sinkSp = 1.1 + d * 1.2; g.u += r * 2; }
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
    const [lx, lz] = g.P(cx, g.v); const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe39a })); lamp.position.set(lx, g.y + N * rise + 2.4, lz); course.add(lamp);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 2.2, 16), std(0xc8553a)); roof.position.set(lx, g.y + N * rise + 4.4, lz); course.add(roof);
    for (let i = 0; i < N; i++) { const a = Math.PI + (i / (N - 1)) * Math.PI * 3, rad = R + 2.2; const u = cx + Math.cos(a) * rad, v = g.v + Math.sin(a) * rad; g.cyl(u, v, g.y + (i + 1) * rise, 1.1, 0.5, 'plat', col(i)); }
    g.y += N * rise; g.u = cx + R + 3.3;
  },
  cake(g, d) {
    const cx = g.u + 9, layers = [[8, 0xf29bb2], [5.6, 0xfbe3a0], [3.4, 0x9fdcd0]]; let top = g.y;
    layers.forEach(([r, c], i) => { if (i) top += 2.4; cyl(...xyz(g, cx, g.v, top), r, 2.4 + (i ? 0 : 2), 'plat', i, W.id === 'candy' ? { cake: c } : {}); });
    top = g.y;
    for (let i = 0; i < 2; i++) { const r0 = layers[i][0], r1 = layers[i + 1][0]; g.spin(cx, g.v, top + 0.5, r0 - 0.4, 1, (0.9 + i * 0.3) * (i ? -1 : 1), 'soft'); g.cyl(cx + (r0 + r1) / 2, g.v, top + 1.25, 0.8, 0.5, 'plat', 0x7affc1); top += 2.4; }
    g.y = top; g.u = cx + layers[2][0];
  },
  crater(g, d) {
    const start = g.u, cx = g.u + 8.5, N = 9, rad = 6;
    for (let i = 0; i < N; i++) { const a = Math.PI + (i / (N - 1)) * Math.PI; g.cyl(cx + Math.cos(a) * rad, g.v + Math.sin(a) * rad, g.y + i * 0.9, 1.2, 8, 'plat', col(i), { taper: 1.3 }); }
    const ey = g.y + (N - 1) * 0.9;
    g.box(cx + rad + 2 + 2.5, g.v, ey, 5, 5, 1, 'plat', col(2));
    const lava = g.box(cx, g.v, g.y - 2, (rad + 1.5) * 2, 22, 0.6, 'kill', 0, { mat: lavaMat, move: { axis: 'y', amp: 3.2, sp: 0.35, ph: -1.2 } });
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; if (Math.abs(Math.sin(a)) < 0.6) continue; const [x, z] = g.P(cx + Math.cos(a) * 11, g.v + Math.sin(a) * 11); const r = new THREE.Mesh(new THREE.ConeGeometry(rr(2, 3.5), rr(8, 14), 6), std(W.id === 'desert' ? 0xc8965a : 0x3a3230, { flatShading: true })); r.position.set(x, g.y - 2, z); course.add(r); }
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
function icicle(x, y, z, hanging, wd = 1) { const m = icicleM(!hanging, wd); m.position.set(x, y, z); m.castShadow = true; course.add(m); }

// ---------- checkpoints and world assembly ----------
function checkpoint(n, cx, cy, cz, h) {
  box(cx, cy, cz, 6, 1.2, 6, 'plat', n); const pad = padRing(false), on = padRing(true); for (const p of [pad, on]) { p.position.set(cx, cy + 0.05, cz); p.receiveShadow = true; course.add(p); } on.visible = false;
  const [sx, sz] = [-HEAD[h][1], HEAD[h][0]], pole = poleM(), px = cx - sx * 2.4, pz = cz - sz * 2.4; pole.position.set(px, cy, pz); pole.castShadow = true; course.add(pole); const flag = flagM(ON('flag')); flag.position.set(px, cy + 3.2, pz); flag.castShadow = true; course.add(flag);
  if (n > 0) label(String(WI * 10 + n + 1), px, cy + 4.7, pz); cps.push({ n, x: cx, y: cy, z: cz, yaw: yawOf(h), pad, on, flag, hit: false });
}
function buildWorld(wi) {
  WI = wi; W = WORLDS[wi]; course.traverse((m) => { if (m.isMesh || m.isPoints) { m.geometry.dispose(); if (m.material.transparent && m.material !== laserMat) m.material.dispose(); } }); course.clear(); solids = []; spinners = []; winds = []; cps = []; finish = null; lowest = 0; seed = 4321 + wi * 777; bi = 0;
  dome = sky(course, W.sky[0], W.sky[1], W.sky[2], W.sunAt, W.night ? 0x000000 : W.sun[0]); dome.scale.setScalar(2.2); if (W.night) { const m = new THREE.Mesh(new THREE.SphereGeometry(16, 28, 20), new THREE.MeshBasicMaterial({ color: 0xf6f0d8, fog: false })); m.position.set(...W.sunAt).normalize().multiplyScalar(300); dome.add(m); const p = []; const R = seeded(3); for (let i = 0; i < 500; i++) { const a = R() * 6.3, b = Math.asin(R() * 0.96 + 0.03); p.push(Math.cos(a) * Math.cos(b) * 350, Math.sin(b) * 350, Math.sin(a) * Math.cos(b) * 350); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); dome.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8 }))); }
  scene.fog = new THREE.Fog(W.fog, 60, 330); course.add(new THREE.HemisphereLight(...W.amb)); sun.color.setHex(W.sun[0]); sun.intensity = W.sun[1];
  let x = 0, y = 10, z = 0, h = 0; const later = []; const pool = [...W.pool], DR = seeded(99 + wi * 13);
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
    // the old random numbers for the scenery are still drawn, so that every stage stays the same as before
    for (let k = 0; k < 3; k++) skipOld(s * 3 + k);
    for (let k = 0; k < 4; k++) { const [dx, dz] = g.P(g.u * (k + 0.4) / 4, 0); later.push([s, dx, y - 1, dz, s * 4 + k, g.side[0], g.side[1]]); }
  }
  // finish
  const fx = x + HEAD[h][0] * 6, fz = z + HEAD[h][1] * 6; box(fx, y, fz, 12, 1.5, 12, 'plat', 1); const arch = archM(); arch.position.set(fx + HEAD[h][0] * 3, y, fz + HEAD[h][1] * 3); arch.rotation.y = h === 0 ? 0 : Math.PI / 2; arch.castShadow = true; course.add(arch); const cup = cupM(); cup.position.set(fx - HEAD[h][0] * 2, y, fz - HEAD[h][1] * 2); course.add(cup); label('Finish', arch.position.x, y + 6.4, arch.position.z, '#fff', 1.5).position.addScaledVector(new THREE.Vector3(HEAD[h][0], 0, HEAD[h][1]), -0.6);
  // islands go where nobody has to jump
  const clear = (px, py, pz, r) => !solids.some((q) => { const a = Math.hypot(q.x - px, q.z - pz) - Math.max(q.w, q.d) / 2 - (q.move ? q.move.amp : 0); return a < r + 5 && !(py > q.y + 26) && !(py + 10 < q.y - q.h - 6 && a > r); }); for (let s = 0; s < 10; s++) { const M = new Merge(); for (const l of later) if (l[0] === s) decorate(W, M, l[1], l[2], l[3], l[4], DR, l[5], l[6], clear); if (M.l.length) course.add(M.mesh({ roughness: 0.9 }, false, false)); }
  finish = { x: arch.position.x, y, z: arch.position.z, h, cup }; killY = lowest - 18; under = below(W, x / 2, lowest - 26, z / 2); course.add(under); buildFx();
}
function skipOld(i) { const R = rnd; const base = () => { R(); R(); R(); }; if (W.id === 'isles') { base(); for (let k = 0; k < 6; k++) R(); } else if (W.id === 'candy') { base(); for (let k = 0; k < 3; k++) R(); } else if (W.id === 'magma') { base(); for (let k = 0; k < 4; k++) R(); } else if (W.id === 'frost') { base(); for (let k = 0; k < 3; k++) R(); } else if (W.id === 'jungle') { base(); for (let k = 0; k < 4; k++) for (let q = 0; q < 4; q++) R(); R(); for (let k = 0; k < 6; k++) R(); R(); } else if (W.id === 'desert') { base(); if (i % 4 === 0) for (let k = 0; k < 3; k++) R(); R(); } else if (W.id === 'reef') { base(); for (let k = 0; k < 2; k++) { for (let q = 0; q < 25; q++) R(); R(); } R(); R(); } else if (W.id === 'storm') { base(); for (let q = 0; q < 24; q++) R(); R(); if (i % 3 === 0) { R(); R(); } } else if (W.id === 'palace') { base(); R(); R(); } else { base(); for (let k = 0; k < 4; k++) R(); } }
const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.castShadow = true; sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 150 }); scene.add(sun, sun.target);
// weather around you: snow, sparks, bubbles, rain
let fx = null; const dotT = tex(32, 32, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 14, 0, 7); g.fill(); });
function buildFx() {
  if (fx) scene.remove(fx); fx = null; const K = { sparkle: [0xffffff, 0.12, 0.4], embers: [0xffa04a, 0.16, 2.4], snow: [0xffffff, 0.22, -2.2], bubbles: [0xdff6ff, 0.24, 1.6], rain: [0xd4e0f4, 0.1, -30] }[W.fx]; if (!K) return;
  const n = W.fx === 'rain' ? 900 : 420, pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = (Math.random() - 0.5) * 60; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); fx = new THREE.Points(geo, new THREE.PointsMaterial({ color: K[0], size: K[1], map: dotT, transparent: true, opacity: 0.85, depthWrite: false })); fx.frustumCulled = false; fx.userData.v = K[2]; scene.add(fx);
}

// ---------- player ----------
const outfit = outfitById(Equip.outfit);
const me = new Character({ name: Hub.name(), team: 'A', outfit, avatar: resolveAvatar(Equip.avatar, outfit), skins: { ...Equip.skins }, loadout: ['fists', 'fists', 'fists', 'fists'] });
me.setShadow(true); scene.add(me.root);
const hideGuns = () => { for (const k in me.guns) me.guns[k].visible = false; for (const k in me.guns2 || {}) me.guns2[k].visible = false; };
hideGuns();
const blob = new THREE.Mesh(new THREE.CircleGeometry(0.45, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false })); blob.rotation.x = -Math.PI / 2; scene.add(blob);
const CAMS = ['View: your eyes', 'View: shoulder', 'View: behind'];
const P = { vy: 0, ground: null, dead: 0, cp: 0, t: 0, deaths: 0, jumpBuf: 0, coyote: 0, started: false, done: false, yaw: -Math.PI / 2, pitch: -0.25, dist: 9, vx: 0, vz: 0, wi: 0, cam: save.cam || 0, climb: 0, boost: null, bob: 0, land: 0 };
const R = 0.4, H = 2.0;
function respawn() {
  const c = cps[P.cp]; me.resetForRound({ x: c.x, y: c.y, z: c.z, yaw: c.yaw }); me.isPlayer = false; me.pos.set(c.x, c.y + 0.05, c.z);
  P.vy = 0; P.vx = P.vz = 0; P.ground = null; P.dead = 0; P.yaw = c.yaw; P.pitch = P.cam === 0 ? -0.1 : -0.3; P.boost = null; P.inv = 0; P.dbl = 0; hideGuns();
  for (const s of solids) { if (s.kind === 'fade') { s.t = 0; s.off = 0; s.m.visible = true; s.m.material.opacity = 1; } if (s.kind === 'sink') s.sinkOff = 0; }
  setCamMode(P.cam, true);
}
function die(by) {
  if (P.dead || P.done || (by && P.inv > 0)) return; if (by && P.safe) { P.safe = 0; P.inv = 1.4; P.vy = 13; P.ground = null; UI.say('Safe', 'The first touch does not count'); Snd.play('perfect'); for (let k = 0; k < 14; k++) puff(me.pos, 0x9fd8f5); return; }
  if (OWN('god') || OWN('fly') || OWN('build')) { if (me.pos.y < killY) respawn(); return; } P.dead = 0.7; P.deaths++; $('deaths').textContent = P.deaths; window.ADParty && P.deaths % 5 === 0 && window.ADParty.report({ score: WI * 10 + P.cp + 1, status: 'Stage ' + (WI * 10 + P.cp + 1) });
  P.stuck = (P.stuck || 0) + 1; if (P.stuck >= 3 && !P.done) $('skip').classList.remove('hidden');
  for (let k = 0; k < 16; k++) puff(me.pos, 0xffffff); me.root.visible = false; oof();
}
function skipStage() {
  if (!P.started || P.done) return;
  if (P.cp + 1 < cps.length) { const c = cps[P.cp + 1]; c.hit = true; P.cp = c.n; setProgress(); save.w = P.wi; save.s = P.cp; save.t = P.t; store(); respawn(); center('Stage ' + (WI * 10 + c.n + 1)); ding(); }
  else { me.pos.set(finish.x, finish.y + 0.1, finish.z); }
}
window.addEventListener('ad-owner-once', (e) => { if (e.detail === 'skip') skipStage(); if (e.detail === 'world' && P.started && !P.done) { me.pos.set(finish.x, finish.y + 0.1, finish.z); } });
function setCamMode(m, quiet) {
  P.cam = m; save.cam = m; store(); $('cam').textContent = CAMS[m]; $('dot').classList.toggle('on', m < 2 && P.started && !P.done);
  camera.fov = m === 0 ? Settings.fov || 78 : 70; camera.updateProjectionMatrix();
  if (!quiet) tipL(CAMS[m], 1200);
}
function startWorld(wi, fromCp = 0) {
  P.wi = wi; buildWorld(wi); P.cp = fromCp; P.t = fromCp ? save.t || 0 : 0; P.deaths = fromCp ? save.wdeaths || 0 : 0; P.done = false; P.started = true;
  for (const c of cps) c.hit = c.n <= fromCp;
  respawn(); setProgress(); $('deaths').textContent = P.deaths;
  document.body.classList.add('play'); $('menu').classList.add('hidden'); UI.say(W.name, W.tip);
}
function setProgress() { $('stN').textContent = WI * 10 + P.cp + 1; $('progF').innerHTML = Array.from({ length: 10 }, (_, i) => `<i class="${i < P.cp ? 'ok' : i === P.cp ? 'on' : ''}"></i>`).join(''); P.stuck = 0; P.safe = HAS('p_safe') ? 1 : 0; $('skip').classList.toggle('hidden', !HAS('p_skip')); window.ADParty && window.ADParty.report({ score: WI * 10 + P.cp + 1, status: 'Stage ' + (WI * 10 + P.cp + 1) }); }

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
  const ice = P.ground && P.ground.ice, acc = P.ground ? (ice ? 2.4 : 16) : 5.5, sp = (sprint ? 12.5 : 10) * (HAS('p_run') ? 1.09 : 1) * (OWN('speed') ? 1.7 : 1); if (P.inv > 0) P.inv -= dt;
  P.vx += (inX * sp - P.vx) * Math.min(1, acc * dt); P.vz += (inZ * sp - P.vz) * Math.min(1, acc * dt);
  if (P.ground) P.coyote = 0.12; else P.coyote -= dt;
  if (jump) P.jumpBuf = 0.15; else P.jumpBuf -= dt;
  if (P.jumpBuf > 0 && P.coyote > 0) { P.vy = 15.5 * (HAS('p_jump') ? 1.09 : 1); P.jumpBuf = 0; P.coyote = 0; P.ground = null; P.dbl = HAS('p_double') ? 1 : 0; jumpSnd(); } else if (jump && !P.jh && P.dbl && !P.ground && P.coyote <= 0) { P.dbl = 0; P.vy = 14; jumpSnd(); for (let k = 0; k < 8; k++) puff(me.pos, 0xffffff); } P.jh = jump; if (P.ground) P.dbl = HAS('p_double') ? 1 : 0;
  P.climb -= dt;
  if (OWN('fly')) { const up = (keys[' '] ? 1 : 0) - (keys.c || keys.control ? 1 : 0); P.vy += (up * 14 - P.vy) * Math.min(1, 10 * dt); P.coyote = 0; P.jumpBuf = 0; }
  else if (P.climb > 0 && Math.hypot(inX, inZ) > 0.2) P.vy = 7; else P.vy = Math.max(P.vy - 42 * dt, jump && HAS('p_glide') ? -6.5 : -45); P.gl = jump && HAS('p_glide') && P.vy < -5 && !P.ground;
  let bx = 0, bz = 0;
  if (P.ground && P.ground.belt) { bx = P.ground.belt.x; bz = P.ground.belt.z; }
  if (P.boost) { P.boost.t -= dt; bx += P.boost.v.x; bz += P.boost.v.z; if (P.boost.t <= 0 || (P.ground && P.boost.t < 0.5)) P.boost = null; }
  for (const w of winds) if (w.on && me.pos.x > w.x0 && me.pos.x < w.x1 && me.pos.z > w.z0 && me.pos.z < w.z1 && me.pos.y > w.y0 && me.pos.y < w.y1) { bx += w.vec.x; bz += w.vec.z; }
  const near = solids.filter((s) => active(s) && Math.abs(s.x - me.pos.x) < s.w / 2 + 6 && Math.abs(s.z - me.pos.z) < s.d / 2 + 6);
  for (const axis of ['x', 'z']) {
    me.pos[axis] += (axis === 'x' ? P.vx + bx : P.vz + bz) * dt;
    for (const s of near) if (overlap(me.pos.x, me.pos.y, me.pos.z, s, s.kind === 'kill' ? 0.06 : 0)) {
      if (s.kind === 'kill') { if (P.inv > 0) continue; return die(1); }
      if (me.pos.y > s.y - 0.45) { me.pos.y = s.y; continue; }
      if (s.kind === 'truss') P.climb = 0.12;
      pushOut(s, axis);
    }
  }
  me.pos.y += P.vy * dt; const wasGround = P.ground; P.ground = null;
  for (const s of near) if (overlap(me.pos.x, me.pos.y, me.pos.z, s, s.kind === 'kill' ? 0.06 : 0)) {
    if (s.kind === 'kill') { if (P.inv > 0) continue; return die(1); }
    if (P.vy <= 0) { me.pos.y = s.y; if (P.vy < -18) P.land = 1; P.vy = 0; P.ground = s; }
    else { me.pos.y = s.y - s.h - H; P.vy = 0; }
  }
  if (!P.ground && P.vy <= 0) for (const s of near) if (s.kind !== 'kill' && onTop(s) && Math.abs(me.pos.y - s.y) < 0.03) { P.ground = s; break; }
  const gs = P.ground;
  if (gs) {
    if (gs.kind === 'bounce') { P.vy = 25; P.ground = null; boing(); for (let k = 0; k < 8; k++) puff(me.pos, 0xf4c21f); }
    else if (gs.kind === 'speed' && (!P.boost || P.boost.t < 0.3)) { P.boost = { v: gs.boost.clone(), t: 0.9 }; P.vy = 11; P.ground = null; zoom(); for (let k = 0; k < 8; k++) puff(me.pos, 0xffc83a); }
    else if (gs.kind === 'fade' && !gs.t && !gs.off) gs.t = 0.55;
  }
  if (!wasGround && P.ground && P.cam === 0) P.land = Math.max(P.land, 0.4);
  if (me.pos.y < killY) die();
  for (const sp2 of spinners) {
    const dx = me.pos.x - sp2.x, dz = me.pos.z - sp2.z; if (Math.hypot(dx, dz) > sp2.len + 1 || me.pos.y > sp2.y + 0.2 || me.pos.y + H < sp2.y - 0.3) continue;
    for (let a = 0; a < sp2.arms; a++) { const ang = sp2.a + (a * Math.PI) / sp2.arms, ux = Math.cos(ang), uz = -Math.sin(ang), t = clamp(dx * ux + dz * uz, -sp2.len, sp2.len); if (Math.hypot(dx - ux * t, dz - uz * t) < R + 0.12 && !(P.inv > 0)) return die(1); }
  }
  for (const c of cps) if (!c.hit && Math.hypot(me.pos.x - c.x, me.pos.z - c.z) < 2.6 && Math.abs(me.pos.y - c.y) < 0.6) {
    c.hit = true; if (c.n > P.cp) { P.cp = c.n; setProgress(); save.w = P.wi; save.s = P.cp; save.t = P.t; save.wdeaths = P.deaths; store(); center('Stage ' + (WI * 10 + c.n + 1)); ding(); bits.burst(26, c.x, c.y + 0.6, c.z, { c: [0xf4c21f, 0x58b947, 0xffffff], size: 0.2, v: 5, up: 8, floor: c.y }); c.on.visible = true; c.pad.visible = false; }
  }
  if (finish && !P.done && Math.hypot(me.pos.x - finish.x, me.pos.z - finish.z) < 2.2 && me.pos.y < finish.y + 6) worldDone();
}
const fmt = (s) => `${(s / 60) | 0}:${String((s | 0) % 60).padStart(2, '0')}`;
async function worldDone() {
  P.done = true; document.exitPointerLock?.(); Snd.play('win'); $('dot').classList.remove('on'); bits.burst(90, finish.x, finish.y + 3, finish.z, { c: [0xf4c21f, 0xe0453a, 0x3f82d8, 0x58b947, 0xffffff], size: 0.26, v: 8, up: 11, life: 1.6, floor: finish.y }); window.ADStore && window.ADStore.celebrate();
  const wi = P.wi; save.unlocked = Math.max(save.unlocked, Math.min(WORLDS.length, wi + 2)); save.w = Math.min(WORLDS.length - 1, wi + 1); save.s = 0; save.t = 0; save.wdeaths = 0;
  const best = save.best[wi], rec = !best || P.t < best; if (rec) save.best[wi] = Math.floor(P.t * 100) / 100; store(); const secs = P.t; window.ADParty && window.ADParty.report({ score: wi * 10 + 10, status: 'Finished ' + W.name, done: true });
  setTimeout(async () => {
    const last = wi === WORLDS.length - 1; $('over').innerHTML = `<div class="card"><h2>${last ? 'You finished them all' : W.name + ' done'}</h2><p>${last ? 'One hundred stages. Nothing is left but the clock.' : 'The next world is open: ' + WORLDS[wi + 1].name + '.'} <b id="kg"></b></p><div class="k-rows"><div><b>${fmt(secs)}</b><span>${rec ? 'new record' : 'time'}</span></div><div><b>${fmt(save.best[wi])}</b><span>your record</span></div><div><b>${P.deaths}</b><span>falls</span></div></div><div class="k-act"><button class="main" id="next">${last ? 'Play again' : 'Next world'}</button><button class="alt" id="toM">Menu</button></div></div>`; $('over').classList.remove('hidden'); $('next').onclick = () => { $('over').classList.add('hidden'); startWorld(last ? 0 : wi + 1, 0); }; $('toM').onclick = menu;
    const r = await Hub.result('obby', true, W.level, secs, 10); if (r && r.gained && $('kg')) { $('kg').textContent = `+${r.gained} keys`; $('kg').className = 'on'; }
  }, 1700);
}
function menu() { P.started = false; P.done = false; document.exitPointerLock?.(); document.body.classList.remove('play'); $('over').classList.add('hidden'); $('menu').classList.remove('hidden'); pickW = Math.min(save.w || 0, save.unlocked - 1); drawMenu(); buildWorld(pickW); }

// ---------- owner build mode: move, add and delete parts live. Nothing is saved: the world resets when you leave or restart ----------
const BUILD = { held: null, dist: 7, col: 0, ray: new THREE.Raycaster(), hint: null, sel: null };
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
  buildHint(BUILD.held ? 'Holding a block. G drop, wheel or [ ] closer and farther, X delete' : 'Build mode. G grab, B new block, X delete, 1 to 5 colour. Nothing is saved');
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
  if ('12345'.includes(k) && k.length === 1) { BUILD.col = +k - 1; return true; }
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
const stick = { x: 0, z: 0 }; let st = null; if (touch) { st = sticks({ right: false }); btn('Jump', 'kj', () => (keys[' '] = true), () => (keys[' '] = false)); }
let drag = null;
canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && e.clientX > innerWidth * 0.6) drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
canvas.addEventListener('pointermove', (e) => { if (drag && e.pointerId === drag.id) { P.yaw -= (e.clientX - drag.x) * 0.006; P.pitch = clamp(P.pitch - (e.clientY - drag.y) * 0.005, -1.5, 1.4); drag.x = e.clientX; drag.y = e.clientY; } });
addEventListener('pointerup', (e) => { if (drag && drag.id === e.pointerId) drag = null; });

// ---------- sound and effects ----------
const jumpSnd = () => Snd.tone(380, 0.12, { to: 620, type: 'triangle', vol: 0.14 }), boing = () => Snd.tone(200, 0.3, { to: 900, vol: 0.25 }), oof = () => Snd.tone(320, 0.32, { to: 90, type: 'triangle', vol: 0.3 }), zoom = () => Snd.noise(0.5, { f: 500, to: 2600, vol: 0.3 }), ding = () => { Snd.tone(880, 0.14, { vol: 0.18 }); Snd.tone(1320, 0.24, { vol: 0.18, at: 0.09 }); };
const puff = (p, c) => bits.add(p.x + (Math.random() - 0.5), p.y + 0.4 + Math.random() * 1.2, p.z + (Math.random() - 0.5), { c, size: 0.22, v: 3, up: 5, life: 0.7, floor: -999 });
let tipT = 0; function center(t, sub) { UI.say(t, sub); } function tipL(t, ms = 1500) { $('tipL').textContent = t; $('tipL').className = 'on'; clearTimeout(tipT); tipT = setTimeout(() => ($('tipL').className = ''), ms); }
const TRAIL = { t_dust: [0xe8e4d8, 0xd0ccc0], t_petal: [0xf4a9bf, 0xf9cbd7], t_leaf: [0x58b947, 0x8ecb5f, 0xe08a34], t_star: [0xf4c21f, 0xfff0b8], t_bubble: [0xbfe6fa, 0xffffff], t_party: [0xe0453a, 0xf4c21f, 0x3f82d8, 0x58b947, 0xf29bb2], t_fire: [0xffc24a, 0xf0642a, 0xe0453a], t_gold: [0xe8b63a, 0xf6d77a, 0xfff0b8] }; let trT = 0;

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
let last = performance.now(), time = 0; const STILL = /still/.test(location.search);
function tick(now) {
  if (!STILL) requestAnimationFrame(tick);
  const dt = STILL ? now : Math.min(0.033, (now - last) / 1000); last = now; time += dt * (HAS('p_calm') ? 0.8 : 1); if (st) { stick.x = st.l.on ? st.l.x : 0; stick.z = st.l.on ? st.l.y : 0; }
  for (const s of solids) {
    if (s.move) { const o = Math.sin(time * s.move.sp + s.move.ph) * s.move.amp, nx = s.base.x + (s.move.axis === 'x' ? o : 0), ny = s.base.y + (s.move.axis === 'y' ? o : 0), nz = s.base.z + (s.move.axis === 'z' ? o : 0); const dx = nx - s.x, dy = ny - s.y, dz = nz - s.z; s.x = nx; s.y = ny; s.z = nz; s.m.position.set(nx, ny - s.h / 2, nz); if (P.ground === s && !P.dead) { me.pos.x += dx; me.pos.y += dy; me.pos.z += dz; } }
    if (s.kind === 'fade') { if (s.t > 0) { s.t -= dt; s.m.material.opacity = 0.35 + 0.65 * Math.abs(Math.sin(s.t * 30)); if (s.t <= 0) { s.t = 0; s.off = 2.6; s.m.visible = false; if (P.ground === s) P.ground = null; } } else if (s.off > 0) { s.off -= dt; if (s.off <= 0) { s.off = 0; s.m.visible = true; s.m.material.opacity = 1; } } }
    if (s.kind === 'blink' || s.laser) { const ph = ((time / s.period + s.ph) % 1 + 1) % 1, frac = s.laser ? 0.5 : 0.64, on = ph < frac, warn = ph > frac - 0.14 && ph < frac; s.on = on; s.m.visible = s.laser ? on : true; s.m.material.opacity = on ? (warn ? 0.45 + 0.4 * Math.abs(Math.sin(time * 30)) : 1) : s.laser ? 0 : 0.15; }
    if (s.kind === 'sink') { const stood = P.ground === s && !P.dead; const prev = s.sinkOff || 0; s.sinkOff = stood ? Math.max(-4, prev - s.sinkSp * dt) : Math.min(0, prev + 1.2 * dt); const dy = s.sinkOff - prev; s.y = s.base.y + s.sinkOff; s.m.position.y = s.y - s.h / 2; if (stood) me.pos.y += dy; }
    if (s.kind === 'turn') { const da = s.omega * dt; s.m.rotation.y += da; if (P.ground === s && !P.dead) { const dx = me.pos.x - s.x, dz = me.pos.z - s.z, c = Math.cos(-da), sn = Math.sin(-da); me.pos.x = s.x + dx * c - dz * sn; me.pos.z = s.z + dx * sn + dz * c; } }
  }
  for (const sp of spinners) { sp.a += sp.sp * dt; sp.g.rotation.y = sp.a; }
  for (const w of winds) { const on = Math.sin(time * (Math.PI * 2 / w.period) + w.ph) > 0.1; if (on && !w.on && P.started && Math.abs(me.pos.x - (w.x0 + w.x1) / 2) < 20 && Math.abs(me.pos.z - (w.z0 + w.z1) / 2) < 20) tipL('Wind', 900); w.on = on; }
  lvT.offset.set(Math.sin(time * 0.2) * 0.2, time * 0.05); waT.offset.set(time * 0.04, Math.sin(time * 0.3) * 0.1); if (under && under.lava) under.lava.offset.set(time * 0.01, time * 0.014); for (const w of winds) if (w.on && Math.random() < 0.5 && Math.abs(me.pos.x - (w.x0 + w.x1) / 2) < 40) { const b = bits.add(lerp(w.x0, w.x1, Math.random()), w.y0 + 1 + Math.random() * 4, lerp(w.z0, w.z1, Math.random()), { c: 0xffffff, size: 0.12, v: 0.2, up: 0.2, g: 0, life: 0.6, floor: -999 }); b.vx += w.vec.x * 3; b.vz += w.vec.z * 3; }
  for (const ch of course.children) { if (ch.userData.spin) ch.rotation.y += ch.userData.spin * dt; if (ch.userData.face) ch.lookAt(camera.position.x, ch.position.y, camera.position.z); }
  if (finish) { finish.cup.rotation.y += dt * 1.2; }
  for (const c of cps) c.flag.rotation.y = c.yaw + Math.sin(time * 2 + c.n) * 0.22;
  if (fx) { const a = fx.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) + fx.userData.v * dt * (0.6 + (i % 5) * 0.2); if (y < -30) y += 60; if (y > 30) y -= 60; a.setY(i, y); } a.needsUpdate = true; fx.position.set(camera.position.x, camera.position.y, camera.position.z); }
  if (P.started) {
    if (P.dead > 0) { P.dead -= dt; if (P.dead <= 0) respawn(); }
    else if (!P.done) {
      P.t += dt;
      const f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - stick.z, s = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + stick.x;
      const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
      let wx = -sy * f + cy * s, wz = -cy * f - sy * s; const l = Math.hypot(wx, wz); if (l > 1) { wx /= l; wz /= l; }
      step(dt, wx, wz, keys[' '], keys.shift || (touch && l > 0.92)); const tc = TRAIL[ON('trail')]; if (tc && Math.hypot(P.vx, P.vz) > 3 && (trT -= dt) <= 0) { trT = 0.045; bits.add(me.pos.x, me.pos.y + 0.12, me.pos.z, { c: tc, size: 0.24, v: 0.6, up: 1.6, g: 2, life: 0.8, floor: -999 }); } if (P.gl && Math.random() < 0.4) puff(me.pos, 0xffffff);
      if (P.cam < 2) me.yaw = dampA(me.yaw, P.yaw, 20, dt); else if (l > 0.1) me.yaw = dampA(me.yaw, Math.atan2(-wx, -wz), 14, dt);
      me.vel.set(P.vx, P.vy, P.vz); me.onGround = !!P.ground; me.sprinting = !!keys.shift;
    }
    me.animate(dt); hideGuns(); if (P.inv > 0) me.root.visible = Math.sin(time * 40) > 0;
    const sec = P.t | 0; $('timer').textContent = fmt(sec);
    placeCamera(dt);
    // drop shadow under the player
    let gy = -1e9; for (const s2 of solids) if (active(s2) && s2.kind !== 'kill' && s2.y <= me.pos.y + 0.05 && s2.y > gy && onTop(s2)) gy = s2.y;
    blob.visible = gy > -1e8 && !P.dead; blob.position.set(me.pos.x, gy + 0.03, me.pos.z); blob.material.opacity = clamp(0.45 - (me.pos.y - gy) * 0.03, 0.12, 0.45);
    if (camera.view && camera.view.enabled) camera.clearViewOffset(); sun.position.set(me.pos.x + W.sunAt[0] * 40, me.pos.y + 44, me.pos.z + W.sunAt[2] * 40); sun.target.position.copy(me.pos);
  } else if (cps.length) {
    const t = time * 0.12, c = cps[0]; const m = cps[2], mx = (c.x + m.x) / 2, mz = (c.z + m.z) / 2; camera.position.set(mx + Math.cos(t) * 30, c.y + 13, mz + Math.sin(t) * 30); camera.lookAt(mx, c.y, mz); if (camera.fov !== 55) { camera.fov = 55; } camera.setViewOffset(innerWidth, innerHeight, innerWidth > innerHeight ? -innerWidth * 0.19 : 0, innerWidth > innerHeight ? 0 : innerHeight * 0.24, innerWidth, innerHeight); camera.updateProjectionMatrix();
    sun.position.set(mx + W.sunAt[0] * 60, c.y + 50, mz + W.sunAt[2] * 60); sun.target.position.set(mx, c.y, mz); blob.visible = false; me.root.visible = false;
  }
  bits.update(dt); if (dome) dome.position.copy(camera.position);
  buildTick();
  renderer.render(scene, camera);
}

// ---------- menu ----------
let pickW = Math.min(save.w || 0, save.unlocked - 1);
function drawMenu() {
  $('maps').innerHTML = WORLDS.map((w, i) => { const o = i < save.unlocked, d = save.best[i]; return `<button data-w="${i}" class="${i === pickW ? 'on' : ''}" ${o ? '' : 'disabled'}><img src="assets/obby/${w.id}.jpg?v=1" alt="" width="320" height="180"><b>${i + 1}. ${w.name}</b><small>${!o ? 'Locked' : d ? fmt(d) : save.w === i && save.s ? 'Stage ' + (i * 10 + save.s + 1) : 'Open'}</small></button>`; }).join('');
  $('rec').textContent = `${WORLDS[pickW].tip}.`; $('go').textContent = save.w === pickW && save.s ? `Go on from stage ${pickW * 10 + save.s + 1}` : `Play ${WORLDS[pickW].name}`; $('bar100').firstElementChild.style.width = (Object.keys(save.best).length * 10 + (save.best[save.w] ? 0 : save.s)) + '%';
}
$('maps').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; pickW = +b.dataset.w; drawMenu(); buildWorld(pickW); });
$('go').addEventListener('click', () => startWorld(pickW, save.w === pickW ? save.s || 0 : 0)); $('skip').addEventListener('click', () => { skipStage(); $('skip').blur(); }); $('back').addEventListener('click', menu);
storePics((x, w, h) => { if (x.kind === 'flag') { const g = new THREE.Group(), f = flagM(x.id), p = poleM(); f.position.y = 3.2; p.position.y = 0; g.add(f, p); return photo(g, w, h, { yaw: 0.2, pitch: 0.08, fill: 0.9 }); } const g = new THREE.Group(), c = TRAIL[x.id] || [0x6a707c]; for (let i = 0; i < 44; i++) { const q = i / 44, m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), std(c[i % c.length])); m.scale.setScalar(x.id === 't_none' ? 0.02 : 0.5 * (1 - q * 0.75)); m.position.set(-q * 6 + Math.sin(i * 7) * 0.2, Math.sin(q * 5) * 0.8 + Math.cos(i * 5) * 0.3, Math.sin(i * 3) * 0.4); m.rotation.set(i, i * 2, 0); g.add(m); } return photo(g, w, h, { yaw: 0.3, pitch: 0.2, fill: 0.86 }); });
addEventListener('ad-store', () => { for (const c of cps) { const f = flagM(ON('flag')); f.position.copy(c.flag.position); f.castShadow = true; course.remove(c.flag); course.add(f); c.flag = f; } $('skip').classList.toggle('hidden', !(HAS('p_skip') || P.stuck >= 3)); });
setCamMode(P.cam, true); drawMenu(); buildWorld(pickW); if (STILL) { window.__K = { tick: (d) => tick(d || 0.016), r: renderer, scene, cam: camera }; tick(0.016); } else requestAnimationFrame(tick); window.__G = { get P() { return P; }, me, get cps() { return cps; }, get solids() { return solids; }, get spinners() { return spinners; }, get finish() { return finish; }, startWorld, buildWorld, keys, setCamMode, die, save, WORLDS, bits };
export const __O = { stick, get spinners() { return spinners; }, get P() { return P; }, me, get cps() { return cps; }, get solids() { return solids; }, get finish() { return finish; }, startWorld, keys, camera, scene, setCamMode };
