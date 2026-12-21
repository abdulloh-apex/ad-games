// Crown Pool: 8-ball on a lamp-lit table. Real ball physics with spin, ghost-ball aiming, cue camera.
import * as THREE from 'three';
import { Hub } from '../hubkit.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
Hub.keys().then((k) => { if (k != null) $('keys').textContent = k.toLocaleString(); });

// ---------- table geometry (meters, 9ft table) ----------
const R = 0.028575, HX = 1.27, HZ = 0.635, CM = 0.092, SM = 0.064; // corner mouth, side mouth half width
const POCKETS = [[-HX - 0.018, -HZ - 0.018, 0.064], [HX + 0.018, -HZ - 0.018, 0.064], [-HX - 0.018, HZ + 0.018, 0.064], [HX + 0.018, HZ + 0.018, 0.064], [0, -HZ - 0.034, 0.058], [0, HZ + 0.034, 0.058]];
const RAILS = [ // segments [x1,z1,x2,z2]
  [-HX + CM, -HZ, -SM, -HZ], [SM, -HZ, HX - CM, -HZ], [-HX + CM, HZ, -SM, HZ], [SM, HZ, HX - CM, HZ],
  [-HX, -HZ + CM, -HX, HZ - CM], [HX, -HZ + CM, HX, HZ - CM],
  // pocket jaws angle into the pockets
  [-HX + CM, -HZ, -HX + CM - 0.04, -HZ - 0.05], [-HX, -HZ + CM, -HX - 0.05, -HZ + CM - 0.04], [HX - CM, -HZ, HX - CM + 0.04, -HZ - 0.05], [HX, -HZ + CM, HX + 0.05, -HZ + CM - 0.04],
  [-HX + CM, HZ, -HX + CM - 0.04, HZ + 0.05], [-HX, HZ - CM, -HX - 0.05, HZ - CM + 0.04], [HX - CM, HZ, HX - CM + 0.04, HZ + 0.05], [HX, HZ - CM, HX + 0.05, HZ - CM + 0.04],
  [-SM, -HZ, -SM + 0.012, -HZ - 0.05], [SM, -HZ, SM - 0.012, -HZ - 0.05], [-SM, HZ, -SM + 0.012, HZ + 0.05], [SM, HZ, SM - 0.012, HZ + 0.05],
];
const COLORS = { 1: '#f2b705', 2: '#1f4fbf', 3: '#d42a2a', 4: '#5b2a86', 5: '#f07a12', 6: '#127a3c', 7: '#7a1a1a', 8: '#111111' };
const colOf = (n) => (n === 0 ? '#f4f1e8' : COLORS[n > 8 ? n - 8 : n]);
const groupOf = (n) => (n === 8 ? 'eight' : n >= 1 && n <= 7 ? 'solids' : n >= 9 ? 'stripes' : 'cue');

// ---------- renderer ----------
const canvas = $('c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch (e) { document.body.insertAdjacentHTML('beforeend', '<div class="ov"><div class="box"><div class="big">NO 3D</div><p class="sub">This browser can\'t show 3D (WebGL is off). Try Chrome or Edge.</p></div></div>'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); Hub.autoRes(renderer, Math.min(devicePixelRatio, 2)); // stays smooth on slow laptops
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07080a); scene.fog = new THREE.Fog(0x07080a, 5, 14);
const camera = new THREE.PerspectiveCamera(42, 1, 0.02, 40);
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
scene.add(new THREE.HemisphereLight(0xfff2dc, 0x1a120c, 0.35));
const sun = new THREE.DirectionalLight(0xfff3e0, 1.1); sun.position.set(0.4, 4, 0.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -1.8, right: 1.8, top: 1.2, bottom: -1.2, near: 1, far: 6 }); sun.shadow.bias = -0.0005; scene.add(sun);
for (const x of [-0.85, 0, 0.85]) { const s = new THREE.SpotLight(0xffe2b0, 14, 5, 0.6, 0.55, 1.5); s.position.set(x, 1.65, 0); s.target.position.set(x, 0, 0); scene.add(s, s.target); }

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const noise = (g, w, h, a, n = 6000) => { g.globalAlpha = a; for (let i = 0; i < n; i++) { g.fillStyle = Math.random() < 0.5 ? '#000' : '#fff'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.globalAlpha = 1; };
const clothTex = canvasTex(1024, 512, (g, w, h) => {
  g.fillStyle = '#1b6a49'; g.fillRect(0, 0, w, h); noise(g, w, h, 0.05, 20000);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(w * 0.25 - 1, 0, 2, h); // head string
  g.fillStyle = 'rgba(255,255,255,.35)'; for (const x of [0.25, 0.75]) { g.beginPath(); g.arc(w * x, h / 2, 4, 0, 7); g.fill(); }
});
const woodTex = canvasTex(1024, 128, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5a2c12'); gr.addColorStop(0.5, '#3e1c0a'); gr.addColorStop(1, '#5a2c12'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#4b240e'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${20 + Math.random() * 30},8,0,${0.25 + Math.random() * 0.3})`; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 64) g.lineTo(x, y + Math.sin(x * 0.01 + i) * 6); g.stroke(); }
});
woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;

// cloth bed + cushions + wooden rails
const clothMat = new THREE.MeshStandardMaterial({ map: clothTex, roughness: 0.95 });
const bed = new THREE.Mesh(new THREE.BoxGeometry(2 * HX + 0.16, 0.04, 2 * HZ + 0.16, 8, 1, 4), clothMat); bed.position.y = -0.02; bed.receiveShadow = true; scene.add(bed);
const cushMat = new THREE.MeshStandardMaterial({ color: 0x175c3f, roughness: 0.9 });
const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.45, metalness: 0.05 });
function bar(x1, z1, x2, z2, w, h, y, mat, out) {
  const len = Math.hypot(x2 - x1, z2 - z1), m = new THREE.Mesh(new THREE.BoxGeometry(len, h, w), mat);
  m.position.set((x1 + x2) / 2 + out[0] * w / 2, y, (z1 + z2) / 2 + out[1] * w / 2); m.rotation.y = -Math.atan2(z2 - z1, x2 - x1); m.castShadow = m.receiveShadow = true; scene.add(m); return m;
}
for (let i = 0; i < 6; i++) { const [x1, z1, x2, z2] = RAILS[i], out = i < 2 ? [0, -1] : i < 4 ? [0, 1] : i === 4 ? [-1, 0] : [1, 0]; bar(x1, z1, x2, z2, 0.05, 0.045, 0.02, cushMat, out); }
const RW = 0.13, RY = 0.03;
bar(-HX - 0.05, -HZ - 0.05, HX + 0.05, -HZ - 0.05, RW, 0.07, RY, woodMat, [0, -1]);
bar(-HX - 0.05, HZ + 0.05, HX + 0.05, HZ + 0.05, RW, 0.07, RY, woodMat, [0, 1]);
bar(-HX - 0.05, -HZ - 0.05 - RW, -HX - 0.05, HZ + 0.05 + RW, RW, 0.07, RY, woodMat, [-1, 0]);
bar(HX + 0.05, -HZ - 0.05 - RW, HX + 0.05, HZ + 0.05 + RW, RW, 0.07, RY, woodMat, [1, 0]);
// apron + legs
const apron = new THREE.Mesh(new THREE.BoxGeometry(2 * HX + 0.36, 0.24, 2 * HZ + 0.36), woodMat); apron.position.y = -0.16; apron.castShadow = true; scene.add(apron);
for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.55, 16), woodMat); l.position.set(sx * (HX - 0.1), -0.55, sz * (HZ - 0.08)); scene.add(l); }
// diamonds
const pearl = new THREE.MeshStandardMaterial({ color: 0xf3ead2, roughness: 0.3, metalness: 0.2 });
for (let i = 1; i < 8; i++) if (i !== 4) for (const sz of [-1, 1]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.004, 4), pearl); d.position.set(-HX + i * HX / 4, 0.067, sz * (HZ + 0.115)); d.rotation.y = Math.PI / 4; scene.add(d); }
for (let i = 1; i < 4; i++) for (const sx of [-1, 1]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.004, 4), pearl); d.position.set(sx * (HX + 0.115), 0.067, -HZ + i * HZ / 2); d.rotation.y = Math.PI / 4; scene.add(d); }
// pockets
const pocketMat = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 1 }), leather = new THREE.MeshStandardMaterial({ color: 0x2a160c, roughness: 0.6 });
for (const [x, z, r] of POCKETS) {
  const p = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.012, r + 0.012, 0.05, 24), pocketMat); p.position.set(x, -0.03, z); scene.add(p);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r + 0.018, 0.012, 8, 24), leather); rim.rotation.x = Math.PI / 2; rim.position.set(x, 0.062, z); scene.add(rim);
}
// room: floor, lamp
const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 10, 14, 10), new THREE.MeshStandardMaterial({ color: 0x1a120d, roughness: 0.85 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.82; floor.receiveShadow = true; scene.add(floor);
const lampBar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.03, 0.05), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.7, roughness: 0.3 })); lampBar.position.y = 1.72; scene.add(lampBar);
for (const x of [-0.85, 0, 0.85]) {
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.22, 0.16, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0x0f3b2a, metalness: 0.4, roughness: 0.4, side: THREE.DoubleSide })); sh.position.set(x, 1.6, 0); scene.add(sh);
  const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.2, 28), new THREE.MeshBasicMaterial({ color: 0xffe8b8 })); bulb.rotation.x = Math.PI / 2; bulb.position.set(x, 1.525, 0); scene.add(bulb);
}

// ---------- balls ----------
function ballTex(n) {
  return canvasTex(512, 256, (g, w, h) => {
    const c = colOf(n);
    if (n === 0) { g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8322a'; for (const [x, y] of [[128, 128], [384, 128], [256, 40], [0, 210]]) { g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); } return; }
    if (n > 8) { g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, w, h); g.fillStyle = c; g.fillRect(0, h * 0.27, w, h * 0.46); }
    else { g.fillStyle = c; g.fillRect(0, 0, w, h); }
    for (const x of [128, 384]) {
      g.fillStyle = '#f4f1e8'; g.beginPath(); g.arc(x, 128, 40, 0, 7); g.fill();
      g.fillStyle = '#111'; g.font = '900 52px Inter,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), x, 131);
    }
  });
}
const ballGeo = new THREE.SphereGeometry(R, 32, 20);
const balls = [];
for (let n = 0; n <= 15; n++) {
  const m = new THREE.Mesh(ballGeo, new THREE.MeshPhysicalMaterial({ map: ballTex(n), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }));
  m.castShadow = true; scene.add(m);
  balls.push({ n, m, x: 0, z: 0, vx: 0, vz: 0, on: true, sink: 0, spin: 0, side: 0, sdx: 0, sdz: 0 });
}
const cue = balls[0];

// cue stick
const stick = new THREE.Group();
{
  const len = 1.45, parts = [[0, 0.03, 0x4fa0ff, 0.0062, 0.0062], [0.03, 0.06, 0xf4efe0, 0.0064, 0.0066], [0.06, 0.95, 0xd8a868, 0.0066, 0.010], [0.95, 1.0, 0xe8c478, 0.0102, 0.0104], [1.0, len, 0x1d120b, 0.0104, 0.0145]];
  for (const [a, b, col, r1, r2] of parts) { const g = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, b - a, 18), new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: col === 0xe8c478 ? 0.6 : 0.05 })); g.rotation.x = Math.PI / 2; g.position.z = -(a + b) / 2; g.castShadow = true; stick.add(g); }
}
scene.add(stick);

// aim guides
// aim guides: thin flat strips on the cloth (visible at any screen size)
const strip = (color, w, op) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, w), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false })); m.rotation.order = 'YXZ'; scene.add(m); return m; };
const lAim = strip(0xffffff, 0.0035, 0.75), lObj = strip(0xffd36a, 0.005, 0.9), lCue = strip(0x8fc8ff, 0.004, 0.75);
const ghost = new THREE.Mesh(new THREE.RingGeometry(R * 0.84, R, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })); ghost.rotation.x = -Math.PI / 2; scene.add(ghost);
const setLine = (l, a, b) => { const len = Math.hypot(b.x - a.x, b.z - a.z); l.scale.set(Math.max(len, 1e-4), 1, 1); l.position.set((a.x + b.x) / 2, 0.0015, (a.z + b.z) / 2); l.rotation.set(-Math.PI / 2, -Math.atan2(b.z - a.z, b.x - a.x), 0); l.visible = true; };

// ---------- game state ----------
let G = null, opts = { diff: localStorage.getItem('pool_diff') || 'normal' };
const AI = { easy: { err: 3.2, name: 'Rookie Rafi', pow: 0.25 }, normal: { err: 1.35, name: 'Hustler Max', pow: 0.15 }, hard: { err: 0.55, name: 'Shark Lena', pow: 0.08 }, expert: { err: 0.2, name: 'King Omar', pow: 0.04 } };
for (const b of $('segD').children) b.classList.toggle('on', b.dataset.v === opts.diff);
$('segD').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; opts.diff = b.dataset.v; for (const x of $('segD').children) x.classList.toggle('on', x === b); });
let msgT = 0;
function msg(t, ms = 2200) { $('msg').textContent = t; clearTimeout(msgT); if (ms) msgT = setTimeout(() => ($('msg').textContent = ''), ms); }

function rack() {
  const order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];
  // apex 1, 8 in the middle, back corners one solid one stripe; others shuffled
  const rest = [2, 3, 4, 5, 6, 7, 10, 11, 12, 13, 14].sort(() => Math.random() - 0.5);
  const slots = []; for (let i = 0; i < 5; i++) for (let j = 0; j <= i; j++) slots.push([i, j]);
  const pick = {}; pick['0,0'] = 1; pick['2,1'] = 8; pick['4,0'] = 9; pick['4,4'] = 15;
  void order;
  for (const [i, j] of slots) { const k = i + ',' + j; const n = pick[k] ?? rest.pop(); const b = balls[n]; b.x = HX / 2 + i * (2 * R * 0.866 + 0.0004); b.z = (j - i / 2) * (2 * R + 0.0004); }
  for (const b of balls) { b.vx = b.vz = 0; b.on = true; b.sink = 0; b.m.visible = true; b.m.quaternion.setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6)); }
  cue.x = -HX / 2; cue.z = 0;
}
function start() {
  rack();
  G = { turn: 0, groups: [null, null], names: [Hub.name(), AI[opts.diff].name], ai: AI[opts.diff], state: 'aim', aim: 0, power: 0, spinX: 0, spinY: 0, inHand: 'kitchen', shot: null, broke: false, over: false, view: 'cue', began: performance.now(), think: 0 };
  G.aim = 0; $('nmA').textContent = G.names[0].toUpperCase(); $('nmB').textContent = G.names[1].toUpperCase();
  for (const id of ['hud', 'power', 'spin', 'tools', 'help']) $(id).classList.remove('hidden');
  setSpin(0, 0); hud(); msg('YOUR BREAK. DRAG THE WHITE BALL TO PLACE IT', 3000);
}
function hud() {
  for (const p of [0, 1]) {
    const el = $(p ? 'bB' : 'bA'), gr = G.groups[p];
    $(p ? 'plB' : 'plA').classList.toggle('on', G.turn === p && !G.over);
    if (!gr) { el.innerHTML = '<small style="font:800 10px Inter;letter-spacing:.12em;color:#9e927a">OPEN TABLE</small>'; continue; }
    const ns = gr === 'solids' ? [1, 2, 3, 4, 5, 6, 7] : [9, 10, 11, 12, 13, 14, 15];
    el.innerHTML = ns.map((n) => `<i class="${n > 8 ? 'st' : ''} ${balls[n].on ? '' : 'gone'}" style="background:${colOf(n)}"></i>`).join('') + `<i style="background:#111;opacity:${ns.every((n) => !balls[n].on) ? 1 : 0.25}"></i>`;
  }
  $('turn').textContent = G.over ? '' : G.turn === 0 ? 'YOUR SHOT' : 'THEIR SHOT';
}
const myTurn = () => G && G.turn === 0 && !G.over;

// ---------- physics ----------
function shoot(power) {
  const sp = 0.35 + Math.pow(power, 1.25) * (G.broke ? 5.6 : 7.2);
  cue.vx = Math.cos(G.aim) * sp; cue.vz = Math.sin(G.aim) * sp;
  cue.spin = G.spinY * 0.55; cue.side = G.spinX; cue.sdx = Math.cos(G.aim); cue.sdz = Math.sin(G.aim);
  G.shot = { first: null, rail: false, sunk: [], scratch: false, t: 0 };
  G.state = 'roll'; G.strike = 0.09; G.inHand = null;
  click(0.3 + power * 0.7, 2200);
}
function step(dt) {
  const S = G.shot; S.t += dt;
  const live = balls.filter((b) => b.on && !b.sink);
  for (const b of live) {
    const v = Math.hypot(b.vx, b.vz); if (v === 0) continue;
    const dec = (0.22 + 0.12 * v) * dt;
    if (v <= dec) { b.vx = b.vz = 0; } else { b.vx -= b.vx / v * dec; b.vz -= b.vz / v * dec; }
    b.x += b.vx * dt; b.z += b.vz * dt;
    if (b === cue) cue.spin *= Math.exp(-1.1 * dt);
  }
  // ball-ball
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], c = live[j], dx = c.x - a.x, dz = c.z - a.z, d2 = dx * dx + dz * dz;
    if (d2 >= 4 * R * R || d2 === 0) continue;
    const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, rel = (a.vx - c.vx) * nx + (a.vz - c.vz) * nz;
    const over = 2 * R - d; a.x -= nx * over / 2; a.z -= nz * over / 2; c.x += nx * over / 2; c.z += nz * over / 2;
    if (rel <= 0) continue;
    const j2 = rel * (1 + 0.95) / 2;
    a.vx -= j2 * nx; a.vz -= j2 * nz; c.vx += j2 * nx; c.vz += j2 * nz;
    if (a === cue || c === cue) {
      const o = a === cue ? c : a; if (S.first == null) S.first = o.n;
      if (cue.spin) { const k = cue.spin * Math.hypot(rel, 0.4); cue.vx += cue.sdx * k; cue.vz += cue.sdz * k; cue.spin = 0; }
    }
    if (rel > 0.25) click(Math.min(1, rel / 4), 1700 + Math.random() * 300);
  }
  // cushions
  for (const b of live) {
    for (const [x1, z1, x2, z2] of RAILS) {
      const ex = x2 - x1, ez = z2 - z1, L2 = ex * ex + ez * ez, t = clamp(((b.x - x1) * ex + (b.z - z1) * ez) / L2, 0, 1);
      const px = x1 + ex * t, pz = z1 + ez * t, dx = b.x - px, dz = b.z - pz, d2 = dx * dx + dz * dz;
      if (d2 >= R * R || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, vn = b.vx * nx + b.vz * nz;
      b.x += nx * (R - d); b.z += nz * (R - d);
      if (vn >= 0) continue;
      b.vx -= (1 + 0.74) * vn * nx; b.vz -= (1 + 0.74) * vn * nz;
      if (b === cue && cue.side) { const tx = -nz, tz = nx, k = cue.side * 0.28 * Math.abs(vn); b.vx += tx * k; b.vz += tz * k; cue.side = 0; }
      if (S.first != null) S.rail = true;
      if (-vn > 0.3) knock(Math.min(1, -vn / 3));
    }
    // pockets
    for (const [x, z, r] of POCKETS) if (Math.hypot(b.x - x, b.z - z) < r - 0.004) { b.sink = 0.001; b.px = x; b.pz = z; S.sunk.push(b.n); drop(); break; }
    if (!b.sink && (Math.abs(b.x) > HX + 0.06 || Math.abs(b.z) > HZ + 0.06)) { const p = POCKETS.reduce((a, q) => (Math.hypot(b.x - q[0], b.z - q[1]) < Math.hypot(b.x - a[0], b.z - a[1]) ? q : a)); b.sink = 0.001; b.px = p[0]; b.pz = p[1]; S.sunk.push(b.n); drop(); }
  }
}
const moving = () => balls.some((b) => (b.on && !b.sink && (b.vx || b.vz)) || (b.sink && b.sink < 1));

// ---------- rules ----------
function endShot() {
  const S = G.shot, me = G.turn, other = 1 - me;
  let gr = G.groups[me];
  const scratch = S.sunk.includes(0), sunk8 = S.sunk.includes(8), objs = S.sunk.filter((n) => n !== 0 && n !== 8);
  const cleared = (g) => !!g && balls.filter((b) => groupOf(b.n) === g).every((b) => !b.on);
  const firstG = S.first == null ? null : groupOf(S.first);
  let foul = null;
  if (scratch) foul = 'SCRATCH';
  else if (S.first == null) foul = 'NO BALL HIT';
  else if (gr && firstG !== gr && !(firstG === 'eight' && cleared(gr) && !objs.length)) foul = 'WRONG BALL FIRST';
  else if (!gr && firstG === 'eight') foul = 'HIT THE 8 FIRST';
  else if (G.broke && !S.sunk.length && !S.rail) foul = 'NO RAIL';
  for (const n of S.sunk) { balls[n].on = false; }
  const wasBreak = !G.broke; G.broke = true;
  if (sunk8) {
    if (wasBreak && !scratch) return over(me, 'GOLDEN BREAK!');
    const legal = !foul && gr && cleared(gr);
    return over(legal ? me : other, legal ? 'BLACK 8 DOWN' : foul ? '8 BALL ON A FOUL' : '8 BALL TOO EARLY');
  }
  if (!gr && !foul && objs.length && !wasBreak) { gr = groupOf(objs[0]); G.groups[me] = gr; G.groups[other] = gr === 'solids' ? 'stripes' : 'solids'; msg(`${me === 0 ? 'YOU ARE' : G.names[me].toUpperCase() + ' IS'} ${gr.toUpperCase()}`); }
  let keep = !foul && (gr ? objs.some((n) => groupOf(n) === gr) : objs.length > 0);
  if (scratch) { cue.on = true; cue.sink = 0; cue.m.visible = true; cue.x = -HX / 2; cue.z = 0; cue.vx = cue.vz = 0; }
  if (foul) { G.turn = other; G.inHand = 'any'; msg(`FOUL: ${foul}. ${other === 0 ? 'BALL IN HAND' : 'THEIR BALL IN HAND'}`, 2800); }
  else if (!keep) { G.turn = other; if (!G.groups[0] && wasBreak) msg('OPEN TABLE'); }
  else msg(me === 0 ? 'NICE. SHOOT AGAIN' : 'THEY GO AGAIN', 1400);
  G.state = 'aim'; G.think = 0.9 + Math.random() * 0.5; G.power = 0;
  hud();
}
async function over(winner, how) {
  G.over = true; G.state = 'over'; hud();
  const won = winner === 0;
  msg(how, 2500);
  setTimeout(async () => {
    $('endT').innerHTML = won ? 'YOU <i>WIN</i>' : `${G.names[1].toUpperCase()} <i>WINS</i>`;
    $('endS').textContent = how; $('endK').textContent = '';
    $('end').classList.remove('hidden');
    const r = await Hub.result('pool', won, opts.diff, (performance.now() - G.began) / 1000);
    if (r) { $('keys').textContent = r.coins.toLocaleString(); if (won) $('endK').textContent = r.gained ? `+${r.gained} 🔑 KEYS` : 'No keys this time (daily limit or too quick).'; }
  }, 1600);
}

// ---------- aim prediction ----------
function predict(ang) {
  const dx = Math.cos(ang), dz = Math.sin(ang);
  let best = Infinity, hit = null;
  for (const b of balls) {
    if (b === cue || !b.on || b.sink) continue;
    const ox = b.x - cue.x, oz = b.z - cue.z, t = ox * dx + oz * dz; if (t <= 0) continue;
    const perp2 = ox * ox + oz * oz - t * t, rr = 4 * R * R; if (perp2 > rr) continue;
    const tt = t - Math.sqrt(rr - perp2); if (tt < best) { best = tt; hit = b; }
  }
  // cushion distance
  let tw = Infinity;
  if (dx) tw = Math.min(tw, ((dx > 0 ? HX : -HX) - Math.sign(dx) * R - cue.x) / dx);
  if (dz) tw = Math.min(tw, ((dz > 0 ? HZ : -HZ) - Math.sign(dz) * R - cue.z) / dz);
  if (!hit || tw < best) return { t: tw, hit: null };
  const gx = cue.x + dx * best, gz = cue.z + dz * best, nx = (hit.x - gx) / (2 * R), nz = (hit.z - gz) / (2 * R);
  const dot = dx * nx + dz * nz, tx = dx - nx * dot, tz = dz - nz * dot, tl = Math.hypot(tx, tz) || 1;
  return { t: best, hit, gx, gz, nx, nz, tx: tx / tl, tz: tz / tl, cut: Math.acos(clamp(dot, -1, 1)) };
}
const pathClear = (x1, z1, x2, z2, skip) => {
  const ex = x2 - x1, ez = z2 - z1, L = Math.hypot(ex, ez) || 1;
  for (const b of balls) {
    if (!b.on || b.sink || skip.includes(b)) continue;
    const t = clamp(((b.x - x1) * ex + (b.z - z1) * ez) / (L * L), 0, 1), px = x1 + ex * t, pz = z1 + ez * t;
    if (Math.hypot(b.x - px, b.z - pz) < 2 * R + 0.002) return false;
  }
  return true;
};

// ---------- AI ----------
function aiShot() {
  const gr = G.groups[1], cleared = gr && balls.filter((b) => groupOf(b.n) === gr && b.on).length === 0;
  const targets = balls.filter((b) => b.on && !b.sink && b !== cue && (gr ? (cleared ? b.n === 8 : groupOf(b.n) === gr) : b.n !== 8));
  let best = null;
  for (const t of targets) for (const [px, pz, pr] of POCKETS) {
    const ax = px - t.x, az = pz - t.z, al = Math.hypot(ax, az), ux = ax / al, uz = az / al;
    const gx = t.x - ux * 2 * R, gz = t.z - uz * 2 * R;
    const cx = gx - cue.x, cz = gz - cue.z, cl = Math.hypot(cx, cz);
    const cut = Math.acos(clamp((cx * ux + cz * uz) / cl, -1, 1)); if (cut > 1.3) continue;
    if (!pathClear(cue.x, cue.z, gx, gz, [cue, t]) || !pathClear(t.x, t.z, px, pz, [t, cue])) continue;
    const side = pr < 0.06 ? 0.35 : 0; // side pockets are harder at angles
    const score = cut * 1.6 + cl * 0.6 + al * 0.8 + side * cut;
    if (!best || score < best.score) best = { score, ang: Math.atan2(cz, cx), pow: clamp(0.22 + (cl + al) * 0.17 / Math.max(0.35, Math.cos(cut)), 0.2, 0.85), t };
  }
  if (!best) { // safety: just hit the closest legal ball
    const t = targets.sort((a, b) => Math.hypot(a.x - cue.x, a.z - cue.z) - Math.hypot(b.x - cue.x, b.z - cue.z))[0] || balls.find((b) => b.on && b !== cue);
    best = { ang: Math.atan2(t.z - cue.z, t.x - cue.x), pow: 0.4 };
  }
  if (!G.broke) best = { ang: Math.atan2(balls[1].z - cue.z + (Math.random() - 0.5) * 0.01, balls[1].x - cue.x), pow: 1 };
  const err = (Math.random() * 2 - 1) * G.ai.err * Math.PI / 180;
  return { ang: best.ang + err, pow: clamp(best.pow * (1 + (Math.random() * 2 - 1) * G.ai.pow), 0.15, 1) };
}
function aiPlace() {
  // ball in hand: try spots and keep the one with the easiest shot
  let bestSpot = null;
  const gr = G.groups[1];
  for (let k = 0; k < 60; k++) {
    const x = (Math.random() * 2 - 1) * (HX - 0.1), z = (Math.random() * 2 - 1) * (HZ - 0.1);
    if (G.inHand === 'kitchen' && x > -HX / 2) continue;
    if (balls.some((b) => b !== cue && b.on && Math.hypot(b.x - x, b.z - z) < 2.2 * R)) continue;
    const ox = cue.x, oz = cue.z; cue.x = x; cue.z = z;
    const targets = balls.filter((b) => b.on && b !== cue && (gr ? groupOf(b.n) === gr : b.n !== 8));
    let sc = 9;
    for (const t of targets) for (const [px, pz] of POCKETS) {
      const ax = px - t.x, az = pz - t.z, al = Math.hypot(ax, az), gx = t.x - ax / al * 2 * R, gz = t.z - az / al * 2 * R, cx = gx - x, cz = gz - z, cl = Math.hypot(cx, cz);
      const cut = Math.acos(clamp((cx * ax + cz * az) / (cl * al), -1, 1));
      if (cut < 0.6 && pathClear(x, z, gx, gz, [cue, t]) && pathClear(t.x, t.z, px, pz, [t, cue])) sc = Math.min(sc, cut + cl * 0.4 + al * 0.4);
    }
    cue.x = ox; cue.z = oz;
    if (!bestSpot || sc < bestSpot.sc) bestSpot = { x, z, sc };
  }
  if (bestSpot) { cue.x = bestSpot.x; cue.z = bestSpot.z; }
}

// ---------- sound ----------
let ac;
function click(v, f = 2000) {
  try { ac = ac || new AudioContext(); const t = ac.currentTime, n = ac.createBuffer(1, ac.sampleRate * 0.04, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 6);
    const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = n; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 3; g.gain.value = 0.25 + v * 0.9; s.connect(bp).connect(g).connect(ac.destination); s.start(t); } catch {}
}
const knock = (v) => click(v * 0.6, 420);
const drop = () => { click(0.6, 260); setTimeout(() => click(0.4, 180), 90); };

// ---------- input ----------
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -R), ptr = new THREE.Vector2();
function tablePoint(e) { ptr.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ptr, camera); const p = new THREE.Vector3(); return ray.ray.intersectPlane(plane, p) ? p : null; }
let drag = null;
canvas.addEventListener('pointerdown', (e) => {
  if (!myTurn() || G.state !== 'aim') return;
  canvas.setPointerCapture(e.pointerId);
  if (G.inHand) { const p = tablePoint(e); if (p && Math.hypot(p.x - cue.x, p.z - cue.z) < 0.12) { drag = { mode: 'place' }; return; } }
  drag = { mode: 'aim', x: e.clientX };
  if (G.view === 'top') { const p = tablePoint(e); if (p) G.aim = Math.atan2(p.z - cue.z, p.x - cue.x); }
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  if (drag.mode === 'place') { const p = tablePoint(e); if (!p) return; let x = clamp(p.x, -HX + R, HX - R), z = clamp(p.z, -HZ + R, HZ - R); if (G.inHand === 'kitchen') x = Math.min(x, -HX / 2); if (!balls.some((b) => b !== cue && b.on && Math.hypot(b.x - x, b.z - z) < 2 * R)) { cue.x = x; cue.z = z; } return; }
  if (G.view === 'top') { const p = tablePoint(e); if (p) G.aim = Math.atan2(p.z - cue.z, p.x - cue.x); }
  else { G.aim += (e.clientX - drag.x) * (e.shiftKey ? 0.0006 : 0.0035); drag.x = e.clientX; }
});
canvas.addEventListener('pointerup', () => { drag = null; });
// power: pull the cue down
const track = document.querySelector('#power .track');
let pDrag = null;
track.addEventListener('pointerdown', (e) => { if (!myTurn() || G.state !== 'aim') return; track.setPointerCapture(e.pointerId); pDrag = { y: e.clientY }; });
track.addEventListener('pointermove', (e) => { if (!pDrag) return; G.power = clamp((e.clientY - pDrag.y) / track.clientHeight, 0, 1); });
track.addEventListener('pointerup', () => { if (!pDrag) return; pDrag = null; if (G.power > 0.02) shoot(G.power); G.power = 0; });
const keys = {};
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase(); if (keys[k]) return; keys[k] = true;
  if (k === ' ') e.preventDefault();
  if (k === 'v') toggleView();
  if (k === ' ' && myTurn() && G.state === 'aim') G.charge = { t: 0 };
});
addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase(); keys[k] = false;
  if (k === ' ' && G && G.charge) { const p = G.power; G.charge = null; G.power = 0; if (myTurn() && G.state === 'aim' && p > 0.02) shoot(p); }
});
// spin
const spinBall = document.querySelector('#spin .ball');
function setSpin(x, y) { const l = Math.hypot(x, y); if (l > 0.8) { x *= 0.8 / l; y *= 0.8 / l; } if (G) { G.spinX = x; G.spinY = y; } $('spinDot').style.left = (50 + x * 50) + '%'; $('spinDot').style.top = (50 - y * 50) + '%'; }
let sDrag = false;
const spinAt = (e) => { const r = spinBall.getBoundingClientRect(); setSpin(((e.clientX - r.left) / r.width - 0.5) * 2, -((e.clientY - r.top) / r.height - 0.5) * 2); };
spinBall.addEventListener('pointerdown', (e) => { sDrag = true; spinBall.setPointerCapture(e.pointerId); spinAt(e); });
spinBall.addEventListener('pointermove', (e) => { if (sDrag) spinAt(e); });
spinBall.addEventListener('pointerup', () => { sDrag = false; });
spinBall.addEventListener('dblclick', () => setSpin(0, 0));
function toggleView() { if (!G) return; G.view = G.view === 'cue' ? 'top' : 'cue'; $('viewBtn').textContent = 'VIEW: ' + G.view.toUpperCase(); }
$('viewBtn').addEventListener('click', toggleView);

// ---------- loop ----------
const camPos = new THREE.Vector3(0, 2.4, 1.6), camLook = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), axis = new THREE.Vector3();
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  if (G) {
    if (G.state === 'roll') {
      if (G.strike > 0) G.strike -= dt;
      const n = 24; for (let i = 0; i < n; i++) step(dt / n);
      for (const b of balls) if (b.sink) { b.sink = Math.min(1, b.sink + dt * 3.5); b.x += (b.px - b.x) * 0.3; b.z += (b.pz - b.z) * 0.3; b.vx = b.vz = 0; if (b.sink >= 1) b.m.visible = false; }
      if (!moving() && G.shot.t > 0.2) endShot();
    } else if (G.state === 'aim') {
      if (G.charge) { G.charge.t += dt; G.power = 1 - Math.abs(1 - (G.charge.t / 1.1) % 2); }
      if (myTurn()) { if (keys.a || keys.arrowleft) G.aim -= dt * (keys.shift ? 0.05 : 0.5); if (keys.d || keys.arrowright) G.aim += dt * (keys.shift ? 0.05 : 0.5); }
      else if (!G.over) {
        G.think -= dt;
        if (G.inHand && G.think < 0.6 && !G.placed) { aiPlace(); G.placed = true; }
        if (!G.plan && G.think < 0.5) G.plan = aiShot();
        if (G.plan) { let d = G.plan.ang - G.aim; d = Math.atan2(Math.sin(d), Math.cos(d)); G.aim += d * Math.min(1, dt * 5); G.power = Math.min(G.plan.pow, G.power + dt * 0.9); }
        if (G.think <= -0.7 && G.plan) { G.aim = G.plan.ang; shoot(G.plan.pow); G.plan = null; G.placed = false; }
      }
    }
    // balls
    for (const b of balls) {
      if (!b.m.visible) continue;
      const sp = Math.hypot(b.vx, b.vz);
      if (sp > 0) { axis.set(b.vz, 0, -b.vx).normalize(); tmpQ.setFromAxisAngle(axis, sp * dt / R); b.m.quaternion.premultiply(tmpQ); }
      b.m.position.set(b.x, R - (b.sink ? b.sink * 0.09 : 0), b.z);
    }
    // stick + guides
    const aiming = G.state === 'aim' && !G.over, dx = Math.cos(G.aim), dz = Math.sin(G.aim);
    stick.visible = aiming || (G.strike > 0);
    if (stick.visible) {
      const back = G.state === 'aim' ? 0.02 + G.power * 0.28 : Math.max(0, G.strike - 0.06) * 3;
      stick.position.set(cue.x - dx * (R + back), R + 0.012, cue.z - dz * (R + back));
      stick.lookAt(cue.x + dx, R + 0.012 - 0.11, cue.z + dz);
    }
    const showG = aiming && myTurn();
    for (const l of [lAim, lObj, lCue]) l.visible = false; ghost.visible = false;
    if (showG) {
      const p = predict(G.aim), y = R * 0.25;
      setLine(lAim, new THREE.Vector3(cue.x, y, cue.z), new THREE.Vector3(cue.x + dx * p.t, y, cue.z + dz * p.t));
      if (p.hit) {
        ghost.visible = true; ghost.position.set(p.gx, 0.002, p.gz);
        const L = 0.12 + 0.35 * Math.cos(p.cut);
        setLine(lObj, new THREE.Vector3(p.hit.x, y, p.hit.z), new THREE.Vector3(p.hit.x + p.nx * L, y, p.hit.z + p.nz * L));
        if (p.cut > 0.05) { const L2 = 0.08 + 0.25 * Math.sin(p.cut); setLine(lCue, new THREE.Vector3(p.gx, y, p.gz), new THREE.Vector3(p.gx + p.tx * L2, y, p.gz + p.tz * L2)); }
      }
    }
    $('pfill').style.height = (G.power * 100) + '%'; $('pcue').style.top = (6 + G.power * (track.clientHeight * 0.85)) + 'px';
    // camera
    let tp, tl;
    if (G.state === 'aim' && G.view === 'cue' && !(G.inHand && myTurn() && drag && drag.mode === 'place')) {
      const bx = cue.x - dx * 0.72, bz = cue.z - dz * 0.72, out = Math.max(0, Math.abs(bx) - HX, Math.abs(bz) - HZ);
      tp = new THREE.Vector3(bx, 0.24 + out * 1.1, bz); tl = new THREE.Vector3(cue.x + dx * 0.9, 0, cue.z + dz * 0.9);
    } else { tp = new THREE.Vector3(0, 2.0, 1.7); tl = new THREE.Vector3(0, -0.1, -0.05); }
    const k = Math.min(1, dt * (G.state === 'roll' ? 2.5 : 6));
    camPos.lerp(tp, k); camLook.lerp(tl, k); camera.position.copy(camPos); camera.lookAt(camLook);
  } else {
    const t = now / 1000; camera.position.set(Math.cos(t * 0.12) * 2.6, 1.3, Math.sin(t * 0.12) * 2.0); camera.lookAt(0, -0.1, 0);
  }
  renderer.render(scene, camera);
}
rack(); for (const b of balls) b.m.position.set(b.x, R, b.z);
requestAnimationFrame(frame);

$('go').addEventListener('click', () => { localStorage.setItem('pool_diff', opts.diff); $('menu').classList.add('hidden'); click(0.5); start(); });
$('again').addEventListener('click', () => { $('end').classList.add('hidden'); start(); });
