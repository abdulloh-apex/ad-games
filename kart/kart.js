// Rift Kart: drift-boost kart racing on Rift-themed circuits. Original game for AD GAMES.
import * as THREE from 'three';
import { Hub } from '../hubkit.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
Hub.keys().then((k) => { if (k != null) $('keys').textContent = k.toLocaleString(); });

// ---------- renderer ----------
const canvas = $('c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch (e) { document.body.insertAdjacentHTML('beforeend', '<div class="ov"><div class="box"><div class="big">NO 3D</div><p class="sub">This browser can\'t show 3D (WebGL is off). Try Chrome or Edge.</p></div></div>'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); Hub.autoRes(renderer, Math.min(devicePixelRatio, 1.75)); // stays smooth on slow laptops
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, 0.2, 900);
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t; }
const speck = (g, w, h, a, n, cols) => { g.globalAlpha = a; for (let i = 0; i < n; i++) { g.fillStyle = cols[(Math.random() * cols.length) | 0]; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.globalAlpha = 1; };

// ---------- tracks ----------
const TRACKS = {
  neon: { name: 'NEON RIFT', pts: [[0, 0], [60, -12], [112, 8], [138, 58], [112, 104], [58, 94], [26, 132], [-32, 142], [-84, 112], [-98, 56], [-58, 28], [-92, -22], [-62, -64], [-10, -52]], W: 16 },
  frost: { name: 'FROST RIFT', pts: [[0, 0], [72, 2], [122, -30], [156, 12], [134, 72], [82, 84], [48, 52], [2, 74], [-38, 124], [-102, 104], [-114, 42], [-70, 4], [-112, -50], [-62, -84], [-8, -62]], W: 16 },
};
let T = null; // current track data
const N = 1100;
const world = new THREE.Group(); scene.add(world);
function buildTrack(id) {
  world.clear();
  const def = TRACKS[id], neon = id === 'neon', W = def.W;
  scene.background = new THREE.Color(neon ? 0x07031a : 0xbcd4ea);
  scene.fog = new THREE.Fog(neon ? 0x07031a : 0xcfe0f0, 60, neon ? 380 : 320);
  world.add(new THREE.HemisphereLight(neon ? 0x8a6cff : 0xffffff, neon ? 0x140828 : 0x9fb3c8, neon ? 0.7 : 1.0));
  const sun = new THREE.DirectionalLight(neon ? 0xc7b0ff : 0xfff4e6, neon ? 0.9 : 1.8); sun.position.set(60, 120, 40); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 300 }); world.add(sun, sun.target); T && (T.sun = sun);
  const curve = new THREE.CatmullRomCurve3(def.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
  const P = curve.getSpacedPoints(N).slice(0, N), tan = [], len = curve.getLength();
  for (let i = 0; i < N; i++) { const a = P[(i - 1 + N) % N], b = P[(i + 1) % N]; tan.push(new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize()); }
  T = { id, def, P, tan, len, W, step: len / N, neon, sun };
  const left = (i) => new THREE.Vector3(-tan[i].z, 0, tan[i].x); // left of travel when facing tan... (see steer note)
  // ribbon helper
  function ribbon(o1, o2, y1, y2, mat, vScale = 16) {
    const pos = [], uv = [], idx = [];
    let d = 0;
    for (let i = 0; i <= N; i++) {
      const k = i % N, c = P[k], l = left(k); if (i) d += T.step;
      pos.push(c.x + l.x * o1, y1, c.z + l.z * o1, c.x + l.x * o2, y2, c.z + l.z * o2); uv.push(0, d / vScale, 1, d / vScale);
      if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; world.add(m); return m;
  }
  const road = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = neon ? '#17142a' : '#3a3f47'; g.fillRect(0, 0, w, h); speck(g, w, h, 0.25, 9000, neon ? ['#000', '#2c2650'] : ['#222', '#555']);
    g.fillStyle = neon ? '#c77dff' : '#f2f2f2'; g.fillRect(6, 0, 7, h); g.fillRect(w - 13, 0, 7, h);
    g.fillStyle = neon ? 'rgba(199,125,255,.55)' : 'rgba(255,255,255,.8)'; g.fillRect(w / 2 - 3, 0, 6, h * 0.45);
  }, true);
  ribbon(W / 2, -W / 2, 0.02, 0.02, new THREE.MeshStandardMaterial({ map: road, roughness: neon ? 0.55 : 0.85, metalness: neon ? 0.2 : 0 }));
  const curb = canvasTex(64, 128, (g, w, h) => { g.fillStyle = neon ? '#ff2fd0' : '#e8262c'; g.fillRect(0, 0, w, h / 2); g.fillStyle = neon ? '#14102a' : '#f6f6f6'; g.fillRect(0, h / 2, w, h / 2); }, true);
  const curbM = new THREE.MeshStandardMaterial({ map: curb, roughness: 0.6, emissive: neon ? 0x330a2a : 0, emissiveIntensity: 1 });
  ribbon(W / 2 + 1.6, W / 2, 0.05, 0.05, curbM, 3); ribbon(-W / 2, -W / 2 - 1.6, 0.05, 0.05, curbM, 3);
  // walls with glowing tops
  const wallM = new THREE.MeshStandardMaterial({ color: neon ? 0x110c22 : 0x9fc3df, roughness: 0.4, metalness: neon ? 0.5 : 0, side: THREE.DoubleSide });
  const glowM = new THREE.MeshBasicMaterial({ color: neon ? 0xb061ff : 0x7fd6ff, side: THREE.DoubleSide });
  for (const s of [1, -1]) { const o = s * (W / 2 + 5); ribbon(o, o, 0, 1.0, wallM); ribbon(o, o, 1.0, 1.18, glowM); }
  // ground
  const ground = canvasTex(512, 512, (g, w, h) => {
    if (neon) { g.fillStyle = '#0a0620'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(150,80,255,.35)'; for (let i = 0; i <= w; i += 64) { g.fillRect(i, 0, 2, h); g.fillRect(0, i, w, 2); } }
    else { g.fillStyle = '#eef4fa'; g.fillRect(0, 0, w, h); speck(g, w, h, 0.25, 6000, ['#c9d8e8', '#ffffff', '#b8cadc']); }
  }, true);
  ground.repeat.set(60, 60);
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200, 24, 24), new THREE.MeshStandardMaterial({ map: ground, roughness: 0.95 })); gm.rotation.x = -Math.PI / 2; gm.receiveShadow = true; world.add(gm);
  // start line + gate
  const chk = canvasTex(256, 64, (g, w, h) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? '#111' : '#f5f5f5'; g.fillRect(x * 16, y * 16, 16, 16); } });
  const line = new THREE.Mesh(new THREE.PlaneGeometry(W, 2.4), new THREE.MeshStandardMaterial({ map: chk, roughness: 0.7 }));
  line.rotation.set(-Math.PI / 2, 0, 0); line.rotation.order = 'YXZ'; line.rotation.y = Math.atan2(tan[0].x, tan[0].z); line.position.set(P[0].x, 0.04, P[0].z); world.add(line);
  const gate = new THREE.Group(), pm = new THREE.MeshStandardMaterial({ color: neon ? 0x1a1030 : 0x2b3a55, metalness: 0.6, roughness: 0.3 });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(1, 9, 1), pm); p.position.set(s * (W / 2 + 2), 4.5, 0); p.castShadow = true; gate.add(p); }
  const sign = new THREE.Mesh(new THREE.BoxGeometry(W + 6, 2.6, 0.6), [pm, pm, pm, pm, new THREE.MeshBasicMaterial({ map: canvasTex(1024, 128, (g, w, h) => { g.fillStyle = '#0b0618'; g.fillRect(0, 0, w, h); g.fillStyle = neon ? '#c77dff' : '#7fd6ff'; g.font = 'italic 900 92px Inter,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RIFT KART', w / 2, h / 2 + 4); g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6); }) }), pm]);
  sign.position.y = 9.4; gate.add(sign); gate.position.set(P[0].x, 0, P[0].z); gate.rotation.y = Math.atan2(tan[0].x, tan[0].z); world.add(gate);
  // scenery outside the walls
  const nearTrack = (x, z, r) => { for (let i = 0; i < N; i += 6) if (Math.hypot(P[i].x - x, P[i].z - z) < r) return true; return false; };
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  if (neon) {
    const win = canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#0a0618'; g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 12) for (let x = 6; x < w; x += 12) if (Math.random() < 0.55) { g.fillStyle = ['#b061ff', '#ff4fd8', '#5ad1ff', '#fff2a8'][(Math.random() * 4) | 0]; g.fillRect(x, y, 6, 6); } }, true);
    const towerM = new THREE.MeshStandardMaterial({ map: win, emissiveMap: win, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.5 });
    for (let k = 0; k < 140; k++) { const x = rnd() * 420 - 190, z = rnd() * 380 - 150; if (nearTrack(x, z, W / 2 + 14)) continue; const h = 12 + rnd() * 60, w = 6 + rnd() * 10; const t = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), towerM); t.position.set(x, h / 2, z); world.add(t); }
    const crys = new THREE.MeshStandardMaterial({ color: 0x9a3cff, emissive: 0x7a1fd6, emissiveIntensity: 1.4, roughness: 0.2, metalness: 0.3, flatShading: true });
    T.spin = [];
    for (let k = 0; k < 40; k++) { const i = (rnd() * N) | 0, s = rnd() < 0.5 ? 1 : -1, o = s * (W / 2 + 9 + rnd() * 10), l = left(i); const c = new THREE.Mesh(new THREE.OctahedronGeometry(1 + rnd() * 2.2), crys); c.position.set(P[i].x + l.x * o, 3 + rnd() * 5, P[i].z + l.z * o); c.scale.y = 1.8; world.add(c); T.spin.push(c); }
  } else {
    const pine = new THREE.MeshStandardMaterial({ color: 0x1f5a3a, roughness: 0.9, flatShading: true }), snowM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, flatShading: true }), trunk = new THREE.MeshStandardMaterial({ color: 0x4a3020 });
    for (let k = 0; k < 220; k++) {
      const x = rnd() * 440 - 200, z = rnd() * 400 - 170; if (nearTrack(x, z, W / 2 + 10)) continue;
      const t = new THREE.Group(), s = 0.8 + rnd() * 1.4;
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 2, 6), trunk); tr.position.y = 1; t.add(tr);
      for (let j = 0; j < 3; j++) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.6 - j * 0.7, 3.2, 7), j === 2 ? snowM : pine); c.position.y = 2.6 + j * 1.8; c.castShadow = true; t.add(c); }
      t.scale.setScalar(s); t.position.set(x, 0, z); world.add(t);
    }
    const lights = [0xff3b3b, 0x3bff6a, 0xffd23b, 0x3bb8ff];
    for (let i = 0; i < N; i += 22) for (const s of [1, -1]) { const l = left(i), o = s * (W / 2 + 5); const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: lights[(i / 22 + (s > 0 ? 0 : 2)) % 4 | 0] })); b.position.set(P[i].x + l.x * o, 1.35, P[i].z + l.z * o); world.add(b); }
  }
  // item boxes
  const boxTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = 'rgba(140,60,255,.55)'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#fff'; g.font = '900 86px Inter,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', w / 2, h / 2 + 4); });
  const boxM = new THREE.MeshStandardMaterial({ map: boxTex, transparent: true, opacity: 0.85, emissive: 0x7a1fd6, emissiveIntensity: 0.8 });
  T.boxes = [];
  for (const f of [0.3, 0.68]) { const i = (f * N) | 0, l = left(i); for (const o of [-5.2, -1.8, 1.8, 5.2]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), boxM); m.position.set(P[i].x + l.x * o, 1.3, P[i].z + l.z * o); world.add(m); T.boxes.push({ m, x: m.position.x, z: m.position.z, wait: 0 }); } }
  T.left = left;
  drawMiniBase();
}

// ---------- karts ----------
const RACERS = [['YOU', 0x9b4dff], ['Blaze', 0xff4a3d], ['Nova', 0x2fd0ff], ['Vex', 0x2fe07a], ['Juno', 0xffc52f], ['Orbit', 0xff5ad0]];
function makeKart(color) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.35 }), dark = new THREE.MeshStandardMaterial({ color: 0x15131c, roughness: 0.6 }), chrome = new THREE.MeshStandardMaterial({ color: 0xcfd3dc, metalness: 0.9, roughness: 0.2 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; body.add(m); return m; };
  add(new THREE.BoxGeometry(1.5, 0.28, 2.3), paint, 0, 0.42, 0);
  add(new THREE.BoxGeometry(1.1, 0.24, 0.9), paint, 0, 0.5, 1.25, -0.25);
  add(new THREE.BoxGeometry(1.9, 0.12, 0.42), dark, 0, 0.38, 1.6);
  add(new THREE.BoxGeometry(1.7, 0.1, 0.4), paint, 0, 1.05, -1.18);
  for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.08, 0.5, 0.2), dark, s * 0.6, 0.8, -1.12); add(new THREE.CylinderGeometry(0.09, 0.11, 0.5, 10), chrome, s * 0.32, 0.55, -1.3, Math.PI / 2); }
  add(new THREE.BoxGeometry(0.8, 0.5, 0.15), dark, 0, 0.75, -0.55);
  // driver
  add(new THREE.CapsuleGeometry(0.28, 0.35, 4, 10), new THREE.MeshStandardMaterial({ color: 0x23202e, roughness: 0.7 }), 0, 0.95, -0.25);
  add(new THREE.SphereGeometry(0.3, 16, 12), paint, 0, 1.48, -0.22);
  add(new THREE.BoxGeometry(0.4, 0.14, 0.1), new THREE.MeshStandardMaterial({ color: 0x080808, roughness: 0.1, metalness: 0.6 }), 0, 1.48, 0.06);
  add(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 16), dark, 0, 0.95, 0.35, -1.0);
  const wheels = [], tire = new THREE.CylinderGeometry(0.36, 0.36, 0.34, 18);
  for (const [x, z, s] of [[-0.92, 0.82, 1], [0.92, 0.82, 1], [-0.95, -0.85, 1.1], [0.95, -0.85, 1.1]]) {
    const w = new THREE.Group(); w.position.set(x, 0.36 * s, z); body.add(w);
    const t = new THREE.Mesh(tire, dark); t.rotation.z = Math.PI / 2; t.scale.set(s, s, s); t.castShadow = true; w.add(t);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.36, 10), chrome); r.rotation.z = Math.PI / 2; r.scale.set(s, s * 1.01, s); w.add(r);
    wheels.push(w);
  }
  const flames = [];
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.9, 10), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85 })); f.rotation.x = -Math.PI / 2; f.position.set(s * 0.32, 0.55, -1.95); f.visible = false; body.add(f); flames.push(f); }
  const shield = new THREE.Mesh(new THREE.SphereGeometry(1.9, 20, 14), new THREE.MeshBasicMaterial({ color: 0x9b4dff, transparent: true, opacity: 0.25 })); shield.position.y = 0.8; shield.visible = false; g.add(shield);
  scene.add(g);
  return { g, body, wheels, flames, paint };
}

// ---------- particles ----------
const parts = [], partGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
function spark(x, y, z, col, vx = 0, vy = 2, vz = 0, life = 0.35) {
  let p = parts.find((q) => !q.alive);
  if (!p) { if (parts.length > 260) return; p = { m: new THREE.Mesh(partGeo, new THREE.MeshBasicMaterial({ color: col })) }; scene.add(p.m); parts.push(p); }
  p.alive = true; p.m.visible = true; p.m.material.color.setHex(col); p.m.position.set(x, y, z); p.v = new THREE.Vector3(vx, vy, vz); p.life = life; p.max = life;
}

// ---------- race state ----------
let R = null, opts = { track: localStorage.getItem('kart_track') || 'neon', diff: localStorage.getItem('kart_diff') || 'normal' };
const DIFF = { easy: { v: 0.84, skill: 0.6, drift: 0.2 }, normal: { v: 0.93, skill: 0.8, drift: 0.5 }, hard: { v: 1.0, skill: 0.92, drift: 0.8 }, expert: { v: 1.045, skill: 1, drift: 1 } };
const ITEMS = { boost: '⚡', rocket: '🚀', mine: '💣' };
const MAXV = 30, ACC = 16;
function segSel(id, key) { for (const b of $(id).children) b.classList.toggle('on', b.dataset.v === opts[key]); $(id).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; opts[key] = b.dataset.v; for (const x of $(id).children) x.classList.toggle('on', x === b); if (key === 'track') { buildTrack(opts.track); showBest(); } }); }
segSel('segT', 'track'); segSel('segD', 'diff');
function showBest() { const b = localStorage.getItem('kart_best_' + opts.track); $('best').textContent = b ? `BEST LAP ON ${TRACKS[opts.track].name}: ${fmt(+b)}` : ''; }
const fmt = (s) => `${(s / 60) | 0}:${(s % 60).toFixed(2).padStart(5, '0')}`;

function nearestIdx(k) {
  let best = k.idx, bd = Infinity;
  for (let j = -25; j <= 60; j++) { const i = (k.idx + j + N) % N, p = T.P[i], d = (p.x - k.x) ** 2 + (p.z - k.z) ** 2; if (d < bd) { bd = d; best = i; } }
  return best;
}
function lateral(k) { const p = T.P[k.idx], l = T.left(k.idx); return (k.x - p.x) * l.x + (k.z - p.z) * l.z; }
function start() {
  if (R) for (const k of R.karts) scene.remove(k.v.g);
  const dif = DIFF[opts.diff];
  const karts = RACERS.map(([name, col], n) => {
    const row = Math.floor(n / 2), side = n % 2 ? -1 : 1, i = (N - 10 - row * 9) % N, l = T.left(i);
    const k = { name: n ? name : Hub.name(), col, me: n === 0, v: makeKart(col), x: T.P[i].x + l.x * side * 3.4, z: T.P[i].z + l.z * side * 3.4, h: Math.atan2(T.tan[i].x, T.tan[i].z), vx: 0, vz: 0, idx: i, lap: 0, half: true, drift: 0, dch: 0, boost: 0, spin: 0, item: null, rolling: 0, shield: 0, stall: 0, slip: 0, lapStart: 0, best: Infinity, done: false, time: 0, lane: (Math.random() * 2 - 1) * 3, ai: n ? { skill: dif.skill * (0.92 + Math.random() * 0.1), v: dif.v * (0.97 + Math.random() * 0.05), drift: dif.drift, hold: 0 } : null };
    return k;
  });
  R = { karts, me: karts[0], t: -3.6, rockets: [], mines: [], over: false, began: 0, gasAt: null };
  for (const id of ['hud']) $(id).classList.remove('hidden');
  $('pad').classList.toggle('hidden', !matchMedia('(pointer:coarse)').matches);
  $('slot').textContent = '';
}

// ---------- input ----------
const keys = {};
addEventListener('keydown', (e) => { const k = e.key.toLowerCase(); keys[k] = true; if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault(); if ((k === 'e' || k === 'enter') && R) useItem(R.me); });
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
for (const b of document.querySelectorAll('#pad [data-k]')) {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); keys[k] = true; b.classList.add('on'); if (k === 'e' && R) useItem(R.me); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { keys[k] = false; b.classList.remove('on'); });
}

// ---------- items ----------
function rollItem(k) {
  const place = R.karts.indexOf(k) >= 0 ? rank().indexOf(k) : 0, back = place / 5;
  const r = Math.random();
  k.item = r < 0.25 + back * 0.4 ? 'boost' : r < 0.6 + back * 0.25 ? 'rocket' : 'mine';
  if (k.me) { $('slot').classList.add('roll'); $('slot').textContent = '❔'; setTimeout(() => { $('slot').classList.remove('roll'); $('slot').textContent = k.item ? ITEMS[k.item] : ''; }, 900); k.rolling = 0.9; }
}
function useItem(k) {
  if (!k.item || k.rolling > 0 || R.t < 0 || k.done) return;
  const it = k.item; k.item = null; if (k.me) $('slot').textContent = '';
  if (it === 'boost') { k.boost = Math.max(k.boost, 1.3); k.boostCol = 0xffb340; if (k.me) note('BOOST!'); }
  if (it === 'rocket') { const ahead = rank(); const me = ahead.indexOf(k), tgt = me > 0 ? ahead[me - 1] : null; R.rockets.push({ idx: k.idx, lat: lateral(k), x: k.x, z: k.z, tgt, owner: k, life: 7, m: rocketMesh() }); if (k.me) note('RIFT ROCKET!'); }
  if (it === 'mine') { const b = (k.idx - 6 + N) % N, l = T.left(b), lat = lateral(k), m = mineMesh(); const x = T.P[b].x + l.x * lat, z = T.P[b].z + l.z * lat; m.position.set(x, 0.5, z); R.mines.push({ x, z, m, owner: k, arm: 0.6 }); }
}
function rocketMesh() { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.4, 10), new THREE.MeshStandardMaterial({ color: 0xe8e2ff, metalness: 0.6, roughness: 0.3 })); b.rotation.x = Math.PI / 2; g.add(b); const n = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 10), new THREE.MeshBasicMaterial({ color: 0xb061ff })); n.rotation.x = Math.PI / 2; n.position.z = 0.95; g.add(n); scene.add(g); return g; }
function mineMesh() { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), new THREE.MeshStandardMaterial({ color: 0x2a0b52, emissive: 0xb061ff, emissiveIntensity: 1.2, flatShading: true })); scene.add(m); return m; }
function hit(k) {
  if (k.shield > 0) { k.shield = 0; return; }
  k.spin = 1.1; k.drift = 0; k.dch = 0; k.vx *= 0.3; k.vz *= 0.3;
  for (let i = 0; i < 18; i++) spark(k.x, 1, k.z, 0xb061ff, (Math.random() - 0.5) * 8, 3 + Math.random() * 4, (Math.random() - 0.5) * 8, 0.6);
  if (k.me) note('SPUN OUT!');
}
let noteT = 0;
function note(t, ms = 1100) { $('note').textContent = t; clearTimeout(noteT); noteT = setTimeout(() => ($('note').textContent = ''), ms); }

// ---------- driving ----------
const rank = () => [...R.karts].sort((a, b) => (b.done ? 1e9 - b.finish * 1000 : b.lap * N + b.idx) - (a.done ? 1e9 - a.finish * 1000 : a.lap * N + a.idx));
function control(k) {
  if (k.me) {
    return { gas: keys.w || keys.arrowup ? 1 : 0, brake: keys.s || keys.arrowdown ? 1 : 0, steer: (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), drift: !!(keys.shift || keys[' ']) };
  }
  const a = k.ai, sp = Math.hypot(k.vx, k.vz), look = (k.idx + 14 + Math.round(sp * 0.55)) % N;
  // curvature ahead
  const t0 = T.tan[k.idx], t1 = T.tan[(k.idx + 45) % N], bend = Math.atan2(t0.x * t1.z - t0.z * t1.x, t0.x * t1.x + t0.z * t1.z);
  k.lane += (Math.random() - 0.5) * 0.1; k.lane = clamp(k.lane, -4, 4);
  const lat = clamp(k.lane - Math.sign(bend) * Math.min(4, Math.abs(bend) * 6), -T.W / 2 + 1.5, T.W / 2 - 1.5), l = T.left(look);
  const tx = T.P[look].x + l.x * lat, tz = T.P[look].z + l.z * lat;
  const want = Math.atan2(tx - k.x, tz - k.z), err = wrapA(want - k.h);
  let steer = clamp(-err * 2.4 * a.skill, -1, 1);
  const vmax = MAXV * a.v * (1 - clamp(Math.abs(bend) - 0.35, 0, 1) * 0.45 * (2 - a.skill));
  // drift on long bends
  if (a.hold > 0) a.hold -= 1 / 60;
  if (Math.abs(bend) > 0.6 && sp > 18 && Math.random() < a.drift * 0.05 && !k.drift) a.hold = 0.8 + Math.random() * 1.3;
  // items
  if (k.item && k.rolling <= 0 && Math.random() < 0.01) {
    const order = rank(), me = order.indexOf(k), ahead = order[me - 1], behind = order[me + 1];
    if (k.item === 'boost' && Math.abs(bend) < 0.3) useItem(k);
    else if (k.item === 'rocket' && ahead && ((ahead.idx - k.idx + N) % N) < 90) useItem(k);
    else if (k.item === 'mine' && behind && ((k.idx - behind.idx + N) % N) < 40) useItem(k);
  }
  return { gas: sp < vmax ? 1 : 0, brake: sp > vmax + 4 ? 1 : 0, steer, drift: a.hold > 0 };
}
function drive(k, dt) {
  const c = R.t < 0 || k.done && !k.me ? { gas: 0, brake: 0, steer: 0, drift: false } : control(k);
  if (k.done) { c.gas = 0.6; if (!k.me) Object.assign(c, control(k)); }
  const fx = Math.sin(k.h), fz = Math.cos(k.h);
  let vf = k.vx * fx + k.vz * fz, vl = k.vx * fz - k.vz * fx; // lateral (right = +)
  const off = Math.abs(lateral(k)) > T.W / 2 + 0.6;
  let maxV = MAXV * (k.ai ? 1 : 1) * (off ? 0.55 : 1) * (k.slip > 0.6 ? 1.08 : 1);
  if (k.ai) { const lead = rank().indexOf(k) < rank().indexOf(R.me) ? -0.06 : 0.06; maxV *= k.ai.v + (R.me.done ? 0 : lead); }
  const OW = window.ADOwner;
  if (OW && OW.owner) {
    if (k.me && OW.has('boost')) k.boost = Math.max(k.boost, 0.3);
    if (k.me && OW.has('items') && !k.item) k.item = 'rocket';
    if (k.me && OW.has('tank')) { k.spin = 0; k.stall = 0; }
    if (!k.me && OW.has('slow')) maxV *= 0.6;
  }
  if (k.boost > 0) { maxV *= 1.38; k.boost -= dt; }
  if (k.stall > 0) { k.stall -= dt; c.gas = 0; }
  if (k.spin > 0) { k.spin -= dt; c.gas = 0; c.steer = 0; c.drift = false; }
  // throttle / brake
  if (c.gas) vf += (k.boost > 0 ? ACC * 2.2 : ACC) * (1 - clamp(vf / maxV, 0, 1.2)) * dt;
  if (c.brake) vf -= (vf > 0 ? 30 : 8) * dt;
  if (vf > maxV) vf -= (vf - maxV) * 2.5 * dt;
  vf -= vf * (off ? 1.2 : 0.18) * dt; vf = Math.max(vf, -8);
  // drift
  if (c.drift && !k.drift && Math.abs(c.steer) > 0.2 && vf > 14 && k.spin <= 0) { k.drift = Math.sign(c.steer); k.dch = 0; k.hop = 0.18; }
  if (k.drift && (!c.drift || vf < 8)) {
    const lvl = k.dch > 2.1 ? 3 : k.dch > 1.3 ? 2 : k.dch > 0.6 ? 1 : 0;
    if (lvl) { k.boost = Math.max(k.boost, [0, 0.6, 1.0, 1.5][lvl]); k.boostCol = [0, 0x46b4ff, 0xffa040, 0xb061ff][lvl]; if (k.me) note(['', 'BOOST', 'SUPER BOOST', 'RIFT BOOST!'][lvl], 700); }
    k.drift = 0; k.dch = 0;
  }
  let steer = c.steer;
  if (k.drift) { steer = k.drift * 0.62 + c.steer * 0.42; k.dch += dt * (0.8 + 0.5 * Math.abs(c.steer + k.drift) / 2); }
  const turn = (k.drift ? 2.15 : 1.9) * clamp(Math.abs(vf) / 9, 0, 1) * (1 - clamp(vf / 60, 0, 0.35));
  k.h -= steer * turn * dt * Math.sign(vf || 1);
  // grip: lateral velocity decays (less while drifting)
  vl *= Math.exp(-(k.drift ? 2.6 : 10) * dt);
  if (k.drift) vl += k.drift * vf * 0.18 * dt * 6;
  const nfx = Math.sin(k.h), nfz = Math.cos(k.h);
  k.vx = nfx * vf + nfz * vl; k.vz = nfz * vf - nfx * vl;
  k.x += k.vx * dt; k.z += k.vz * dt;
  // walls
  k.idx = nearestIdx(k);
  const lat = lateral(k), lim = T.W / 2 + 4.2;
  if (Math.abs(lat) > lim) {
    const l = T.left(k.idx), s = Math.sign(lat), push = Math.abs(lat) - lim;
    k.x -= l.x * s * push; k.z -= l.z * s * push;
    const vn = k.vx * l.x + k.vz * l.z; if (vn * s > 0) { k.vx -= l.x * vn * 1.5; k.vz -= l.z * vn * 1.5; k.vx *= 0.82; k.vz *= 0.82; if (k.me) shake = 0.25; }
  }
  // laps
  if (k.me && k.skipLap) { k.skipLap = false; k.half = true; k.prevIdx = N - 1; k.idx = 0; }
  if (k.idx > N * 0.45 && k.idx < N * 0.55) k.half = true;
  if (k.prevIdx != null && k.prevIdx > N - 80 && k.idx < 80 && k.half) {
    k.half = false; k.lap++;
    if (k.lap > 1) { const lt = R.t - k.lapStart; k.best = Math.min(k.best, lt); if (k.me && lt > 5) { const b = +localStorage.getItem('kart_best_' + T.id) || Infinity; if (lt < b) { localStorage.setItem('kart_best_' + T.id, lt); note('BEST LAP ' + fmt(lt), 1500); } } }
    k.lapStart = R.t;
    if (k.lap > 3 && !k.done) { k.done = true; k.finish = R.t; if (k.me) finish(); }
    else if (k.me && k.lap === 3) note('FINAL LAP', 1500);
  }
  if (k.prevIdx != null && k.prevIdx < 80 && k.idx > N - 80) k.half = false; // went backwards over the line
  k.prevIdx = k.idx;
  // slipstream
  k.slip = Math.max(0, k.slip - dt * 0.5);
  if (vf > 18) for (const o of R.karts) { if (o === k) continue; const dx = o.x - k.x, dz = o.z - k.z, along = dx * nfx + dz * nfz, side = Math.abs(dx * nfz - dz * nfx); if (along > 2 && along < 14 && side < 1.8) { k.slip = Math.min(1.5, k.slip + dt * 1.5); if (k.me && k.slip > 0.6 && k.slip < 0.62) note('SLIPSTREAM', 700); } }
  // boxes
  for (const b of T.boxes) if (!b.wait && Math.hypot(b.x - k.x, b.z - k.z) < 1.8) { b.wait = 3; b.m.visible = false; if (!k.item) rollItem(k); for (let i = 0; i < 10; i++) spark(b.x, 1.3, b.z, 0xc78bff, (Math.random() - 0.5) * 6, Math.random() * 5, (Math.random() - 0.5) * 6); }
  if (k.rolling > 0) k.rolling -= dt;
  if (k.shield > 0) k.shield -= dt;
  k.vf = vf; k.steerVis = c.steer;
}
function collideKarts() {
  const ks = R.karts;
  for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
    const a = ks[i], b = ks[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
    if (d > 0 && d < 2.1) { const nx = dx / d, nz = dz / d, o = (2.1 - d) / 2; a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o; const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (rv < 0) { a.vx += nx * rv * 0.6; a.vz += nz * rv * 0.6; b.vx -= nx * rv * 0.6; b.vz -= nz * rv * 0.6; } }
  }
}
function finish() {
  R.over = true;
  setTimeout(async () => {
    const meT = R.me.finish;
    const rows = R.karts.map((k) => ({ k, t: k.done ? k.finish : meT + ((4 * N - (k.lap * N + k.idx)) * T.step) / 26 }));
    rows.sort((a, b) => a.t - b.t);
    const place = rows.findIndex((r) => r.k.me) + 1;
    $('endT').innerHTML = place === 1 ? 'YOU <i>WIN!</i>' : `${place}${suf(place)} <i>PLACE</i>`;
    $('res').innerHTML = rows.map((r, i) => `<div class="${r.k.me ? 'me' : ''}"><b>${i + 1}</b><i style="width:10px;height:10px;border-radius:3px;background:#${r.k.col.toString(16).padStart(6, '0')}"></i><span>${r.k.name.toUpperCase()}</span><small>${fmt(r.t)}${r.k.done ? '' : ' *'}</small></div>`).join('');
    $('endK').textContent = '';
    $('end').classList.remove('hidden');
    const res = await Hub.result('kart', place === 1, opts.diff, meT, place);
    if (res) { $('keys').textContent = res.coins.toLocaleString(); if (place === 1) $('endK').textContent = res.gained ? `+${res.gained} 🔑 KEYS` : 'No keys this time (daily limit).'; }
  }, 1400);
  note('FINISH!', 2000);
}
const suf = (n) => (n === 1 ? 'ST' : n === 2 ? 'ND' : n === 3 ? 'RD' : 'TH');

// ---------- minimap ----------
const mini = $('mini'), mg = mini.getContext('2d');
let miniBase = null, mm = null;
function drawMiniBase() {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of T.P) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
  const s = Math.min((mini.width - 24) / (x1 - x0), (mini.height - 24) / (z1 - z0));
  mm = { s, ox: (mini.width - (x1 - x0) * s) / 2 - x0 * s, oz: (mini.height - (z1 - z0) * s) / 2 - z0 * s };
  const c = document.createElement('canvas'); c.width = mini.width; c.height = mini.height; const g = c.getContext('2d');
  g.lineJoin = 'round'; g.lineCap = 'round';
  for (const [w, col] of [[9, 'rgba(176,97,255,.35)'], [5, '#e9ddff']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); T.P.forEach((p, i) => (i ? g.lineTo : g.moveTo).call(g, p.x * s + mm.ox, p.z * s + mm.oz)); g.closePath(); g.stroke(); }
  miniBase = c;
}
function drawMini() {
  mg.clearRect(0, 0, mini.width, mini.height); if (miniBase) mg.drawImage(miniBase, 0, 0);
  for (const k of [...R.karts].reverse()) { mg.fillStyle = '#' + k.col.toString(16).padStart(6, '0'); mg.beginPath(); mg.arc(k.x * mm.s + mm.ox, k.z * mm.s + mm.oz, k.me ? 6 : 4.5, 0, 7); mg.fill(); if (k.me) { mg.strokeStyle = '#fff'; mg.lineWidth = 2; mg.stroke(); } }
}

// ---------- loop ----------
let shake = 0, last = performance.now(), camPos = new THREE.Vector3(0, 30, 30), camLook = new THREE.Vector3();
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  if (T && T.spin) for (const c of T.spin) c.rotation.y += dt * 0.6;
  if (T) for (const b of T.boxes) { if (b.wait > 0) { b.wait -= dt; if (b.wait <= 0) { b.wait = 0; b.m.visible = true; } } b.m.rotation.y += dt * 1.6; b.m.rotation.x = 0.5; b.m.position.y = 1.3 + Math.sin(now / 400 + b.x) * 0.15; }
  if (R) {
    const prevT = R.t; R.t += dt;
    // countdown + rocket start
    if (R.t < 0) {
      const n = Math.ceil(-R.t); $('count').textContent = n <= 3 ? n : '';
      if ((keys.w || keys.arrowup) && R.gasAt == null) R.gasAt = R.t;
      if (!(keys.w || keys.arrowup)) R.gasAt = null;
    } else if (prevT < 0) {
      $('count').textContent = 'GO!'; setTimeout(() => { if ($('count').textContent === 'GO!') $('count').textContent = ''; }, 800);
      if (R.gasAt != null) { if (R.gasAt > -0.45) { R.me.boost = 1.2; R.me.boostCol = 0xb061ff; note('ROCKET START!'); } else if (R.gasAt < -1.4) { R.me.stall = 0.8; note('STALLED', 900); } }
      for (const k of R.karts) if (k.ai && Math.random() < k.ai.skill * 0.5) { k.boost = 0.8; k.boostCol = 0xb061ff; }
    }
    const sub = 2; for (let s = 0; s < sub; s++) { for (const k of R.karts) drive(k, dt / sub); collideKarts(); }
    // rockets: follow the track toward the target
    for (const r of R.rockets) {
      r.life -= dt; r.idx = (r.idx + Math.round(52 * dt / T.step)) % N;
      if (r.tgt) r.lat += clamp(lateral(r.tgt) - r.lat, -8 * dt, 8 * dt);
      const l = T.left(r.idx); r.x = T.P[r.idx].x + l.x * r.lat; r.z = T.P[r.idx].z + l.z * r.lat;
      r.m.position.set(r.x, 1.0, r.z); r.m.rotation.y = Math.atan2(T.tan[r.idx].x, T.tan[r.idx].z);
      spark(r.x, 1, r.z, 0xb061ff, 0, 1, 0, 0.3);
      for (const k of R.karts) if (k !== r.owner && Math.hypot(k.x - r.x, k.z - r.z) < 2.2) { hit(k); r.life = 0; }
      if (r.life <= 0) scene.remove(r.m);
    }
    R.rockets = R.rockets.filter((r) => r.life > 0);
    for (const m of R.mines) { m.arm -= dt; m.m.rotation.y += dt * 3; if (m.arm <= 0) for (const k of R.karts) if (Math.hypot(k.x - m.x, k.z - m.z) < 1.7) { hit(k); m.dead = true; scene.remove(m.m); } }
    R.mines = R.mines.filter((m) => !m.dead);
    // visuals
    for (const k of R.karts) {
      const v = k.v; v.g.position.set(k.x, 0, k.z);
      const slide = k.drift ? k.drift * -0.38 : 0;
      v.g.rotation.y = k.h + slide + (k.spin > 0 ? (1.1 - k.spin) * Math.PI * 2 : 0);
      if (k.hop > 0) { k.hop -= dt; v.body.position.y = Math.sin((0.18 - k.hop) / 0.18 * Math.PI) * 0.35; } else v.body.position.y = 0;
      v.body.rotation.z = (k.drift ? k.drift * 0.08 : 0) + (k.steerVis || 0) * 0.03;
      for (let i = 0; i < 4; i++) { const w = v.wheels[i]; w.children[0].rotation.x += (k.vf || 0) * dt / 0.36; if (i < 2) w.rotation.y = -(k.steerVis || 0) * 0.35; }
      const boosting = k.boost > 0; for (const f of v.flames) { f.visible = boosting; if (boosting) { f.scale.set(1, 0.8 + Math.random() * 0.6, 1); f.material.color.setHex(k.boostCol || 0xffa040); } }
      v.g.children[1].visible = k.shield > 0;
      if (k.drift && k.dch > 0.6) { const col = k.dch > 2.1 ? 0xb061ff : k.dch > 1.3 ? 0xffa040 : 0x46b4ff, fx = Math.sin(k.h), fz = Math.cos(k.h); for (const s of [-1, 1]) spark(k.x - fx * 1 + fz * s * 0.95, 0.25, k.z - fz * 1 - fx * s * 0.95, col, (Math.random() - 0.5) * 3, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 3, 0.25); }
    }
    // hud
    const order = rank(), me = R.me, place = order.indexOf(me) + 1, sp = Math.abs(me.vf || 0);
    $('posN').textContent = place; $('posS').textContent = suf(place); $('posOf').textContent = '/ ' + R.karts.length;
    $('lapN').textContent = clamp(me.lap, 1, 3); $('time').textContent = fmt(Math.max(0, me.done ? me.finish : R.t));
    $('spd').textContent = Math.round(sp * 3.6);
    const dc = me.drift ? me.dch : 0; $('dch').style.width = clamp(dc / 2.1, 0, 1) * 100 + '%'; $('dch').style.background = dc > 2.1 ? '#b061ff' : dc > 1.3 ? '#ffa040' : '#46b4ff';
    $('board').innerHTML = order.map((k, i) => `<div class="${k.me ? 'me' : ''}"><b>${i + 1}</b><i style="background:#${k.col.toString(16).padStart(6, '0')}"></i>${k.name.toUpperCase().slice(0, 10)}</div>`).join('');
    drawMini();
    // chase camera
    const fx = Math.sin(me.h), fz = Math.cos(me.h), d = 6.2 + sp * 0.04;
    const tp = new THREE.Vector3(me.x - fx * d, 2.6 + sp * 0.02, me.z - fz * d), tl = new THREE.Vector3(me.x + fx * 6, 1.1, me.z + fz * 6);
    camPos.lerp(tp, Math.min(1, dt * 7)); camLook.lerp(tl, Math.min(1, dt * 10));
    camera.position.copy(camPos); if (shake > 0) { shake -= dt; camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; }
    camera.lookAt(camLook);
    camera.fov = 68 + clamp(sp - 20, 0, 20) * 0.5 + (me.boost > 0 ? 6 : 0); camera.updateProjectionMatrix();
    if (T.sun) { T.sun.position.set(me.x + 60, 120, me.z + 40); T.sun.target.position.set(me.x, 0, me.z); }
  } else if (T) {
    const t = now / 1000, i = ((t * 40) | 0) % N, p = T.P[i], tn = T.tan[i];
    camera.position.set(p.x - tn.x * 14 + 6, 7, p.z - tn.z * 14); camera.lookAt(p.x + tn.x * 10, 1, p.z + tn.z * 10);
  }
  for (const p of parts) if (p.alive) { p.life -= dt; p.m.position.addScaledVector(p.v, dt); p.v.y -= 9 * dt; p.m.scale.setScalar(Math.max(0.01, p.life / p.max)); if (p.life <= 0) { p.alive = false; p.m.visible = false; } }
  renderer.render(scene, camera);
}
buildTrack(opts.track); showBest();
requestAnimationFrame(tick);
$('go').addEventListener('click', () => { localStorage.setItem('kart_track', opts.track); localStorage.setItem('kart_diff', opts.diff); $('menu').classList.add('hidden'); start(); });
$('again').addEventListener('click', () => { $('end').classList.add('hidden'); start(); });
addEventListener('ad-owner-once', (e) => { if (e.detail === 'lap' && R && R.me && !R.me.done) R.me.skipLap = true; });
