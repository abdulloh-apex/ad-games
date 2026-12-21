// Judo Clash: grip fighting, balance breaking (kuzushi), throws, pins. Original game for AD GAMES.
import * as THREE from 'three';
import { Hub } from '../hubkit.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
Hub.keys().then((k) => { if (k != null) $('keys').textContent = k.toLocaleString(); });

// ---------- belts ----------
const BELTS = [['WHITE', '#f3f1ea', 0], ['YELLOW', '#f2cf1d', 2], ['ORANGE', '#f08a1c', 5], ['GREEN', '#2f9e44', 9], ['BLUE', '#2563c9', 14], ['BROWN', '#7a4a22', 20], ['BLACK', '#141414', 28]];
const myWins = () => +(localStorage.getItem('judo_wins') || 0);
const beltOf = (w) => { let b = BELTS[0]; for (const x of BELTS) if (w >= x[2]) b = x; return b; };
const OPP = { easy: { belt: BELTS[1], name: 'Kenta', react: 0.18, atk: 0.35, grip: 0.7, counter: 0.12, def: 0.05 },
  normal: { belt: BELTS[3], name: 'Rustam', react: 0.35, atk: 0.55, grip: 1, counter: 0.3, def: 0.12 },
  hard: { belt: BELTS[5], name: 'Davit', react: 0.55, atk: 0.75, grip: 1.25, counter: 0.5, def: 0.2 },
  expert: { belt: BELTS[6], name: 'Sensei Taro', react: 0.75, atk: 0.95, grip: 1.5, counter: 0.68, def: 0.28 } };
function showBelt() {
  const w = myWins(), b = beltOf(w), nx = BELTS.find((x) => x[2] > w);
  $('myBelt').textContent = b[0]; $('myBelt').style.background = b[1]; $('myBelt').style.color = b[0] === 'BLACK' || b[0] === 'BROWN' || b[0] === 'BLUE' || b[0] === 'GREEN' ? '#fff' : '#111';
  $('myNext').textContent = nx ? `${nx[2] - w} WIN${nx[2] - w > 1 ? 'S' : ''} TO ${nx[0]}` : 'MASTER';
}
showBelt();

// ---------- renderer / scene ----------
const canvas = $('c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch (e) { document.body.insertAdjacentHTML('beforeend', '<div class="ov"><div class="box"><div class="big">NO 3D</div><p class="sub">This browser can\'t show 3D (WebGL is off). Try Chrome or Edge.</p></div></div>'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); Hub.autoRes(renderer, Math.min(devicePixelRatio, 2)); // stays smooth on slow laptops
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x120d09); scene.fog = new THREE.Fog(0x120d09, 14, 30);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

scene.add(new THREE.HemisphereLight(0xfff1dc, 0x3a2a1a, 0.55));
const key = new THREE.DirectionalLight(0xfff0d8, 2.2); key.position.set(-3, 9, 6); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -7, right: 7, top: 6, bottom: -4, near: 1, far: 25 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
scene.add(key);
for (const x of [-4, 0, 4]) { const s = new THREE.SpotLight(0xffd9a0, 18, 14, 0.55, 0.6, 1.4); s.position.set(x, 7, 1); s.target.position.set(x, 0, 0); scene.add(s, s.target); }

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
// tatami: 2:1 mats with woven texture, contest area + red safety border
const matTex = canvasTex(2048, 1024, (g, w, h) => {
  const cols = 16, rows = 8, cw = w / cols, ch = h / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const inner = c >= 2 && c < 14 && r >= 1 && r < 7;
    g.fillStyle = inner ? (((r + c) % 2) ? '#c9c27a' : '#c3bb72') : '#b8332a';
    g.fillRect(c * cw, r * ch, cw, ch);
    g.globalAlpha = 0.07;
    for (let i = 0; i < ch; i += 3) { g.fillStyle = i % 6 ? '#000' : '#fff'; g.fillRect(c * cw, r * ch + i, cw, 1); }
    g.globalAlpha = 1; g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 3; g.strokeRect(c * cw + 1, r * ch + 1, cw - 2, ch - 2);
  }
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 6; g.strokeRect(2 * cw, 1 * ch, 12 * cw, 6 * ch);
  // start marks
  g.fillStyle = '#f3f1ea'; g.fillRect(w / 2 - 2.2 * cw, h / 2 - 30, 14, 60); g.fillStyle = '#1b4fb3'; g.fillRect(w / 2 + 2.2 * cw - 14, h / 2 - 30, 14, 60);
});
const mat = new THREE.Mesh(new THREE.BoxGeometry(14, 0.08, 7, 14, 1, 7), [0, 0, new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.92 }), 0, 0, 0].map((m) => m || new THREE.MeshStandardMaterial({ color: 0x8e2820, roughness: 0.9 })));
mat.position.y = -0.04; mat.receiveShadow = true; scene.add(mat);
const woodTex = canvasTex(1024, 512, (g, w, h) => {
  for (let i = 0; i < 16; i++) { const y = i * h / 16; g.fillStyle = `hsl(28,${35 + (i * 37) % 15}%,${18 + (i * 53) % 9}%)`; g.fillRect(0, y, w, h / 16); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y, w, 2); }
  g.globalAlpha = 0.08; for (let i = 0; i < 400; i++) { g.fillStyle = Math.random() < 0.5 ? '#000' : '#fff'; g.fillRect(Math.random() * w, Math.random() * h, 60 + Math.random() * 200, 1); }
});
woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping; woodTex.repeat.set(3, 3);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40, 20, 14), new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.7 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -0.081; floor.receiveShadow = true; scene.add(floor);
// back wall: wooden slats + banner + windows
const wallTex = canvasTex(2048, 512, (g, w, h) => {
  for (let x = 0; x < w; x += 32) { g.fillStyle = `hsl(30,30%,${14 + ((x / 32) * 7) % 6}%)`; g.fillRect(x, 0, 32, h); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x, 0, 3, h); }
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, h * 0.72, w, 10);
});
const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 10, 10, 2), new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.85 }));
wall.position.set(0, 4.9, -6); scene.add(wall);
const banner = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.5), new THREE.MeshStandardMaterial({ roughness: 0.8, map: canvasTex(1080, 300, (g, w, h) => {
  g.fillStyle = '#efe6d2'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8261c'; g.beginPath(); g.arc(150, h / 2, 95, 0, 7); g.fill();
  g.fillStyle = '#1a1410'; g.font = '900 120px Inter,Arial'; g.textBaseline = 'middle'; g.fillText('AD DOJO', 290, h / 2 + 6);
  g.fillStyle = '#efe6d2'; g.font = '900 90px Georgia,serif'; g.textAlign = 'center'; g.fillText('♛', 150, h / 2 + 8);
}) }));
banner.position.set(0, 3.6, -5.95); scene.add(banner);
for (const x of [-6.5, 6.5]) {
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.2), new THREE.MeshBasicMaterial({ color: 0xffe7b8, map: canvasTex(256, 220, (g, w, h) => { g.fillStyle = '#f7e6c0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a2716'; g.lineWidth = 10; g.strokeRect(0, 0, w, h); for (let i = 1; i < 4; i++) { g.fillStyle = '#3a2716'; g.fillRect(i * w / 4 - 3, 0, 6, h); } g.fillRect(0, h / 2 - 3, w, 6); }) }));
  win.position.set(x, 3.4, -5.94); scene.add(win);
}
// spectators' benches (simple silhouettes)
const crowdMat = new THREE.MeshStandardMaterial({ color: 0x1c1410, roughness: 1 });
for (let i = 0; i < 26; i++) {
  const p = new THREE.Group(), side = i % 2 ? 1 : -1, x = -11 + (i >> 1) * 1.8 + Math.random() * 0.4;
  const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.5, 4, 8), crowdMat); b.position.y = 0.75;
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), crowdMat); h.position.y = 1.35;
  p.add(b, h); p.position.set(x, 0, -4.9 - (side > 0 ? 0.6 : 0)); scene.add(p);
}

// ---------- fighters ----------
const SKIN = [0xd9a67e, 0xb98263, 0xe8c09a, 0x8d5b3f];
function capsule(r, l, mat) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 12), mat); m.castShadow = true; m.receiveShadow = true; return m; }
function joint(parent, x, y, z) { const j = new THREE.Group(); j.position.set(x, y, z); parent.add(j); return j; }
// smooth body parts turned on a lathe: [[y, radius], ...] from bottom to top, squashed to an oval with sx / sz
function lathe(pts, mat, sx = 1, sz = 1, seg = 18) { const g = new THREE.LatheGeometry(pts.map(([y, r]) => new THREE.Vector2(Math.max(0.0005, r), y)), seg); g.scale(sx, 1, sz); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m; }
function ball(r, mat, x, y, z, sx = 1, sy = 1, sz = 1, seg = 14) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; return m; }
function tube(pts, r, mat, rs = 6) { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 24, r, rs), mat); m.castShadow = true; return m; }
// woven cotton for the judogi
const weave = (hex) => canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#' + new THREE.Color(hex).getHexString(); g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const v = ((x * 7 + y * 13) % 5) / 5; g.fillStyle = `rgba(0,0,0,${0.03 + v * 0.05})`; g.fillRect(x, y, 1, 1); g.fillStyle = `rgba(255,255,255,${0.02 + (1 - v) * 0.04})`; g.fillRect(x + 1, y, 1, 1); } });
function makeFighter(giHex, beltHex, skinHex) {
  const wt = weave(giHex); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(4, 4);
  const gi = new THREE.MeshStandardMaterial({ color: 0xffffff, map: wt, roughness: 0.9, side: THREE.DoubleSide });
  const giD = new THREE.MeshStandardMaterial({ color: new THREE.Color(giHex).multiplyScalar(0.84), map: wt, roughness: 0.92 });
  const skin = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.55 });
  const skinD = new THREE.MeshStandardMaterial({ color: new THREE.Color(skinHex).multiplyScalar(0.8), roughness: 0.6 });
  const beltM = new THREE.MeshStandardMaterial({ color: beltHex, roughness: 0.75 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x17100b, roughness: 0.95 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x120c08, roughness: 0.4 });
  const body = new THREE.Group(); body.rotation.order = 'YXZ';
  const J = {};
  // hips: loose trousers, the jacket skirt over them, and the belt with its knot and two ends
  body.add(lathe([[-0.13, 0.15], [-0.06, 0.18], [0.04, 0.185], [0.1, 0.17]], gi, 1, 0.78));
  body.add(lathe([[-0.2, 0.235], [-0.1, 0.215], [0.02, 0.2], [0.1, 0.19]], gi, 1, 0.8, 22));
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.196, 0.024, 8, 28), beltM); belt.rotation.x = Math.PI / 2; belt.scale.set(1.0, 0.8, 1.15); belt.position.y = 0.05; belt.castShadow = true; body.add(belt);
  body.add(ball(0.03, beltM, 0, 0.05, 0.165, 1.3, 1, 0.7, 10));
  for (const s of [-1, 1]) body.add(tube([[s * 0.012, 0.045, 0.17], [s * 0.035, -0.02, 0.178], [s * 0.05, -0.11, 0.17]], 0.016, beltM, 4));
  // upper body bends at the spine
  J.spine = joint(body, 0, 0.06, 0);
  J.spine.add(lathe([[0.0, 0.17], [0.12, 0.165], [0.26, 0.19], [0.36, 0.2], [0.42, 0.18], [0.47, 0.11], [0.49, 0.06]], gi, 1.24, 0.74, 22));
  // collar: the thick lapels that cross over the chest
  J.spine.add(tube([[-0.07, 0.47, -0.02], [-0.07, 0.48, 0.05], [-0.035, 0.36, 0.135], [0.03, 0.22, 0.142], [0.08, 0.09, 0.132]], 0.021, giD));
  J.spine.add(tube([[0.07, 0.47, -0.02], [0.07, 0.48, 0.05], [0.04, 0.37, 0.13], [-0.01, 0.27, 0.138]], 0.021, giD));
  J.spine.add(tube([[-0.07, 0.47, -0.02], [0, 0.475, -0.08], [0.07, 0.47, -0.02]], 0.021, giD));
  J.neck = joint(J.spine, 0, 0.5, 0);
  J.neck.add(lathe([[-0.02, 0.055], [0.06, 0.05], [0.1, 0.052]], skin, 1, 1, 14));
  // head: skull, jaw, ears, nose, brows, eyes and short hair
  J.neck.add(ball(0.1, skin, 0, 0.175, 0, 0.92, 1.05, 1.02, 22));
  J.neck.add(ball(0.075, skin, 0, 0.125, 0.02, 1.0, 0.8, 1.05, 16));
  for (const s of [-1, 1]) { J.neck.add(ball(0.022, skinD, s * 0.09, 0.17, -0.005, 0.5, 1, 0.8, 10)); J.neck.add(ball(0.011, dark, s * 0.034, 0.18, 0.088, 1, 0.8, 0.5, 8)); const br = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.008, 0.01), hair); br.position.set(s * 0.035, 0.205, 0.09); br.rotation.z = -s * 0.12; J.neck.add(br); }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.04, 8), skinD); nose.position.set(0, 0.155, 0.1); nose.rotation.x = Math.PI / 2.4; J.neck.add(nose);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.005, 0.006), skinD); mouth.position.set(0, 0.112, 0.092); J.neck.add(mouth);
  const hc = new THREE.Mesh(new THREE.SphereGeometry(0.104, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), hair); hc.position.set(0, 0.19, -0.008); hc.scale.set(0.95, 1.0, 1.06); hc.rotation.x = -0.32; hc.castShadow = true; J.neck.add(hc);
  for (const s of [-1, 1]) {
    // arm: wide judogi sleeve to the forearm, then bare wrist and a closed gripping hand
    const sh = joint(J.spine, s * 0.205, 0.42, 0); J[s < 0 ? 'rSh' : 'lSh'] = sh;
    sh.add(ball(0.078, gi, 0, -0.01, 0, 1, 0.9, 0.95, 14));
    sh.add(lathe([[-0.31, 0.068], [-0.2, 0.072], [-0.06, 0.078], [0.0, 0.075]], gi, 1, 1, 14));
    const el = joint(sh, 0, -0.29, 0); J[s < 0 ? 'rEl' : 'lEl'] = el;
    el.add(lathe([[-0.17, 0.074], [-0.15, 0.072], [-0.05, 0.066], [0.03, 0.068]], gi, 1, 1, 14));
    el.add(lathe([[-0.255, 0.034], [-0.2, 0.038], [-0.12, 0.046]], skin, 1, 0.9, 12));
    el.add(ball(0.042, skin, 0, -0.29, 0.005, 0.95, 1.2, 0.85, 12));
    el.add(ball(0.016, skin, -s * 0.03, -0.27, 0.025, 1, 1.4, 1, 8));
    // leg: loose trousers to the ankle, then a bare foot with a heel and toes
    const hp = joint(body, s * 0.095, -0.06, 0); J[s < 0 ? 'rHip' : 'lHip'] = hp;
    hp.add(lathe([[-0.43, 0.088], [-0.3, 0.095], [-0.12, 0.105], [0.04, 0.11]], gi, 1, 0.95, 16));
    const kn = joint(hp, 0, -0.42, 0); J[s < 0 ? 'rKn' : 'lKn'] = kn;
    kn.add(lathe([[-0.37, 0.085], [-0.2, 0.082], [-0.02, 0.086], [0.03, 0.088]], gi, 1, 1, 16));
    kn.add(lathe([[-0.42, 0.036], [-0.38, 0.04], [-0.34, 0.042]], skin, 1, 1, 12));
    kn.add(ball(0.05, skin, 0, -0.415, 0.055, 0.85, 0.55, 2.3, 14));
    kn.add(ball(0.026, skinD, 0, -0.425, 0.155, 1.7, 0.6, 1, 10));
  }
  scene.add(body);
  return { body, J, mats: [gi, giD] };
}
// poses: spine pitch, hip height, arm [shoulderX, shoulderZ, elbowX] for L/R, leg [hipX, kneeX] for L/R
const P = {
  stance: { sp: 0.28, hy: 0.86, la: [-0.75, 0.22, -1.1], ra: [-0.55, -0.2, -1.2], ll: [-0.45, 0.6], rl: [0.15, 0.3] },
  walk: { sp: 0.3, hy: 0.85, la: [-0.8, 0.2, -1.0], ra: [-0.6, -0.2, -1.1], ll: [-0.6, 0.7], rl: [0.3, 0.45] },
  grip: { sp: 0.34, hy: 0.84, la: [-1.3, 0.12, -0.55], ra: [-1.2, -0.1, -0.7], ll: [-0.5, 0.65], rl: [0.2, 0.35] },
  pull: { sp: 0.02, hy: 0.8, la: [-0.9, 0.2, -1.6], ra: [-0.8, -0.2, -1.7], ll: [-0.15, 0.55], rl: [0.45, 0.5] },
  push: { sp: 0.5, hy: 0.82, la: [-1.45, 0.1, -0.25], ra: [-1.4, -0.08, -0.3], ll: [-0.7, 0.55], rl: [0.5, 0.2] },
  windup: { sp: 0.55, hy: 0.72, la: [-1.4, 0.2, -0.9], ra: [-1.3, -0.25, -0.9], ll: [-0.8, 1.2], rl: [-0.2, 0.9] },
  seoi: { sp: 1.15, hy: 0.6, la: [-2.4, 0.4, -1.6], ra: [-2.2, -0.5, -1.2], ll: [-1.0, 1.55], rl: [-0.95, 1.5] },
  uchi: { sp: 1.25, hy: 0.82, la: [-1.7, 0.3, -0.9], ra: [-1.6, -0.3, -0.9], ll: [-0.25, 0.25], rl: [1.7, 0.05] },
  osoto: { sp: 0.55, hy: 0.84, la: [-1.5, 0.15, -0.7], ra: [-1.3, -0.25, -1.0], ll: [-0.35, 0.4], rl: [1.05, 0.1] },
  fly: { sp: 0.15, hy: 0.9, la: [-2.6, 0.9, -0.4], ra: [-2.4, -0.9, -0.3], ll: [-0.7, 0.5], rl: [-0.2, 0.9] },
  lay: { sp: 0.0, hy: 0.14, la: [-0.4, 1.1, -0.2], ra: [-0.3, -1.1, -0.25], ll: [-0.25, 0.35], rl: [-0.55, 0.9] },
  side: { sp: 0.1, hy: 0.16, la: [-1.2, 1.2, -0.5], ra: [-0.3, -0.6, -0.4], ll: [-0.6, 0.9], rl: [-0.2, 0.4] },
  pin: { sp: 0.15, hy: 0.42, la: [-1.6, 0.7, -0.6], ra: [-1.4, -0.9, -0.8], ll: [-1.5, 2.1], rl: [0.4, 1.7] },
  stagger: { sp: -0.25, hy: 0.84, la: [-0.4, 0.9, -0.6], ra: [-0.5, -1.0, -0.5], ll: [0.25, 0.3], rl: [-0.45, 0.5] },
  bow: { sp: 0.55, hy: 0.9, la: [-0.1, 0.05, -0.05], ra: [-0.1, -0.05, -0.05], ll: [0, 0.05], rl: [0, 0.05] },
  win: { sp: -0.1, hy: 0.9, la: [-2.9, 0.35, -0.3], ra: [-0.4, -0.3, -0.6], ll: [0, 0.05], rl: [0, 0.05] },
};
function applyPose(f, dt, k = 12) {
  // springs instead of plain easing: limbs overshoot a little and settle, so moves have weight and follow-through
  const p = P[f.pose], J = f.rig.J, c = f.cur, v = f.vel || (f.vel = { sp: 0, hy: 0, la: [0, 0, 0], ra: [0, 0, 0], ll: [0, 0], rl: [0, 0] });
  const K = k * k * 1.15, D = 2 * Math.sqrt(K) * 0.72, h = Math.min(dt, 1 / 30);
  const spr = (x, t, vv) => { const a = (t - x) * K - vv * D; vv += a * h; return [x + vv * h, vv]; };
  if (dt >= 1) { Object.assign(c, JSON.parse(JSON.stringify(p))); }
  else {
    [c.sp, v.sp] = spr(c.sp, p.sp, v.sp); [c.hy, v.hy] = spr(c.hy, p.hy, v.hy);
    for (const n of ['la', 'ra', 'll', 'rl']) for (let i = 0; i < p[n].length; i++) [c[n][i], v[n][i]] = spr(c[n][i], p[n][i], v[n][i]);
  }
  const upright = f.pose === 'stance' || f.pose === 'walk' || f.pose === 'grip' || f.pose === 'pull' || f.pose === 'push';
  // footwork: a judo shuffle (tsugi-ashi), lead foot then trail foot, with a little knee lift
  f.step = (f.step || 0) + dt * (f.pose === 'walk' ? 9 : 0);
  const st = f.pose === 'walk' ? Math.sin(f.step) : 0, lift = Math.max(0, st), lift2 = Math.max(0, -st);
  // breathing and weight shifting from foot to foot while standing
  const idle = upright ? 1 : 0, sway = Math.sin(f.t * 1.3 + f.side) * 0.035 * idle, br = f.breath * 0.025 * idle;
  J.spine.rotation.x = c.sp + br + (upright ? Math.max(-0.12, Math.min(0.12, f.lean * 0.18)) : 0);
  J.spine.rotation.z = sway + (upright ? -f.lean * 0.05 : 0);
  J.spine.rotation.y = upright ? Math.sin(f.t * 0.9 + f.side * 2) * 0.05 : 0;
  J.lSh.rotation.set(c.la[0] + f.breath * 0.04, 0, c.la[1] - br); J.lEl.rotation.x = c.la[2] + (f.gripping ? Math.sin(f.t * 7) * 0.05 : 0);
  J.rSh.rotation.set(c.ra[0] - f.breath * 0.04, 0, c.ra[1] + br); J.rEl.rotation.x = c.ra[2] - (f.gripping ? Math.sin(f.t * 7 + 1) * 0.05 : 0);
  J.lHip.rotation.x = c.ll[0] + st * 0.28; J.lKn.rotation.x = c.ll[1] + lift * 0.55;
  J.rHip.rotation.x = c.rl[0] - st * 0.28; J.rKn.rotation.x = c.rl[1] + lift2 * 0.55;
  J.lHip.rotation.z = sway * 0.6; J.rHip.rotation.z = sway * 0.6;
  // eyes on the opponent: the head counters the spine so it keeps looking forward
  J.neck.rotation.x = -c.sp * 0.55 - br * 0.5; J.neck.rotation.z = -sway * 0.8;
  f.bounce = upright ? (Math.abs(st) * 0.018 + f.breath * 0.006) : 0;
}
function newFighter(side, gi, belt, skin, name) {
  const rig = makeFighter(gi, belt, skin);
  return { rig, side, name, x: side * 1.6, face: -side, lean: 0, grip: 0, gripping: false, stun: 0, lastAtk: 0, waza: 0, shido: 0, pose: 'stance', t: 0, breath: 0,
    cur: { sp: 0.28, hy: 0.86, la: [-0.75, 0.22, -1.1], ra: [-0.55, -0.2, -1.2], ll: [-0.45, 0.6], rl: [0.15, 0.3] }, pitch: 0, turn: 0, y: null, input: 0 };
}

// ---------- sound ----------
let ac;
function tone(type = 'thud') {
  try {
    ac = ac || new AudioContext(); const t = ac.currentTime;
    if (type === 'thud') {
      const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.25);
      g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.4);
      const n = ac.createBuffer(1, ac.sampleRate * 0.25, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g2 = ac.createGain(); s.buffer = n; f.type = 'lowpass'; f.frequency.value = 900; g2.gain.value = 0.7; s.connect(f).connect(g2).connect(ac.destination); s.start(t);
    } else if (type === 'grip') {
      const n = ac.createBuffer(1, ac.sampleRate * 0.08, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = n; f.type = 'bandpass'; f.frequency.value = 2500; g.gain.value = 0.35; s.connect(f).connect(g).connect(ac.destination); s.start(t);
    } else if (type === 'crowd') {
      const n = ac.createBuffer(1, ac.sampleRate * 1.6, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / d.length);
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = n; f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.6; g.gain.value = 0.5; s.connect(f).connect(g).connect(ac.destination); s.start(t);
    } else if (type === 'beep') {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = 880; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.5);
    }
  } catch {}
}

// ---------- dust ----------
const dust = [];
const dustMat = new THREE.MeshBasicMaterial({ color: 0xe9dfc4, transparent: true, opacity: 0.5, depthWrite: false });
function puff(x) {
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.05 + Math.random() * 0.06, 6, 5), dustMat.clone());
    const a = Math.random() * Math.PI * 2; m.position.set(x + Math.cos(a) * 0.4, 0.05, Math.sin(a) * 0.4);
    m.userData.v = new THREE.Vector3(Math.cos(a) * (1 + Math.random() * 2), 0.4 + Math.random(), Math.sin(a) * (1 + Math.random() * 2)); m.userData.life = 0.8;
    scene.add(m); dust.push(m);
  }
}

// ---------- input ----------
const keys = {}, pressed = {};
addEventListener('keydown', (e) => { const k = e.key.toLowerCase(); if (!keys[k]) pressed[k] = true; keys[k] = true; if (['arrowleft', 'arrowright'].includes(k)) e.preventDefault(); if (k === 'h' && M) { const h = !$('ctl').classList.toggle('hidden'); localStorage.setItem('judo_ctl', h ? '1' : '0'); } });
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
const touch = matchMedia('(pointer:coarse)').matches;
for (const b of document.querySelectorAll('#pad [data-k]')) {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); keys[k] = true; pressed[k] = true; b.classList.add('on'); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { keys[k] = false; b.classList.remove('on'); });
}
const tap = (k) => { const v = pressed[k]; pressed[k] = false; return v; };

// ---------- match ----------
let A, B, M = null, opts = { diff: localStorage.getItem('judo_diff') || 'normal' };
for (const b of $('segD').children) b.classList.toggle('on', b.dataset.v === opts.diff);
$('segD').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; opts.diff = b.dataset.v; for (const x of $('segD').children) x.classList.toggle('on', x === b); });
let callT = 0;
function call(text, ms = 1100, ippon = false) { const c = $('call'); c.textContent = text; c.classList.toggle('ippon', ippon); c.classList.add('show'); clearTimeout(callT); callT = setTimeout(() => c.classList.remove('show'), ms); }
const tip = (t) => { $('tip').textContent = t; };
function shidoMarks(n) { return Array.from({ length: n }, (_, i) => `<i class="${n >= 3 && i === 2 ? 'red' : ''}"></i>`).join(''); }
function board() {
  $('wA').textContent = A.waza; $('wB').textContent = B.waza; $('sA').innerHTML = shidoMarks(A.shido); $('sB').innerHTML = shidoMarks(B.shido);
  const s = Math.max(0, Math.ceil(M.clock)); $('clock').textContent = `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`;
  $('gs').textContent = M.golden ? 'GOLDEN SCORE' : '';
}
function start() {
  if (A) for (const f of [A, B]) scene.remove(f.rig.body);
  const o = OPP[opts.diff], mb = beltOf(myWins());
  A = newFighter(-1, 0xf4f1ea, mb[1], SKIN[0], Hub.name());
  B = newFighter(1, 0x1b4fb3, o.belt[1], SKIN[1 + ((Math.random() * 3) | 0)], o.name);
  B.ai = { ...o, think: 0, plan: 'close', hold: 0 };
  M = { clock: 180, golden: false, phase: 'bow', t: 0, slow: 1, over: false, began: performance.now(), cam: new THREE.Vector3(0, 1.7, 6.2) };
  A.pose = B.pose = 'bow';
  $('nmA').textContent = A.name.toUpperCase(); $('nmB').textContent = B.name.toUpperCase();
  $('beltA').style.background = mb[1]; $('beltB').style.background = o.belt[1];
  for (const id of ['board', 'meters']) $(id).classList.remove('hidden');
  $('pad').classList.toggle('hidden', !touch);
  $('ctl').classList.toggle('hidden', touch || localStorage.getItem('judo_ctl') === '0');
  board(); tip('');
}
function resetPositions() {
  for (const f of [A, B]) { f.x = f.side * 1.4; f.lean = 0; f.grip = 0; f.gripping = false; f.stun = 0; f.pitch = 0; f.turn = 0; f.y = null; f.pose = 'stance'; f.lastAtk = M.t; }
}
function setPhase(p) { M.phase = p; M.pt = 0; }

const dirTo = (f, o) => Math.sign(o.x - f.x) || f.face;
const OWN = (k) => window.ADOwner && ADOwner.has(k);
function attempt(att, kind) {
  const def = att === A ? B : A, d = dirTo(att, def);
  if (att === A && OWN('grip')) att.grip = 1;
  if (Math.abs(def.x - att.x) > 1.05 || att.grip < 0.25 || att.stun > 0) {
    if (att === A) tip(att.grip < 0.25 ? 'GRIP FIRST (J)' : 'GET CLOSER'); return;
  }
  // lean > 0 means leaning toward the opponent (forward)
  const fw = kind !== 'osoto', match = fw ? Math.max(0, def.lean) : Math.max(0, -def.lean);
  let p = 0.08 + match * 0.72 + att.grip * 0.25 - (def.ai ? def.ai.def : 0.08) - (fw && def.lean < -0.2 ? 0.3 : 0) - (!fw && def.lean > 0.2 ? 0.3 : 0);
  if (kind === 'uchi') p -= 0.06;
  p = clamp(p, 0.04, 0.95);
  const r = Math.random();
  let res = r < p * (kind === 'uchi' ? 0.62 : 0.5) ? 'ippon' : r < p ? 'waza' : 'fail';
  if (att === A && OWN('ippon')) res = 'ippon';
  if (att === B && OWN('wall')) res = 'fail';
  att.lastAtk = M.t; def.lastAtk = Math.max(def.lastAtk, M.t - 8);
  M.throw = { att, def, kind, res, p, d, t: 0, x0: def.x, ax: att.x, counter: false, cWin: 0.32 };
  att.pose = 'windup'; setPhase('windup');
  if (att === B) flash();
}
function flash() { document.body.animate([{ boxShadow: 'inset 0 0 0 0 rgba(226,58,46,0)' }, { boxShadow: 'inset 0 0 120px 30px rgba(226,58,46,.55)' }, { boxShadow: 'inset 0 0 0 0 rgba(226,58,46,0)' }], { duration: 380 }); }
function score(f, kind) {
  const o = f === A ? B : A;
  if (kind === 'ippon' || f.waza >= 1 && kind === 'waza') { if (kind === 'waza') f.waza = 2; board(); return finish(f, kind === 'ippon' ? 'IPPON' : 'WAZA-ARI AWASETE IPPON'); }
  f.waza++; board(); call('WAZA-ARI', 1300); tone('crowd');
  if (M.golden) return finish(f, 'WAZA-ARI · GOLDEN SCORE');
  return false;
}
function shido(f, why) {
  f.shido++; board(); call('SHIDO', 1000); tip(`${f === A ? 'YOU' : f.name.toUpperCase()}: ${why}`); tone('beep');
  if (f.shido >= 3) finish(f === A ? B : A, 'HANSOKU-MAKE');
}
function finish(winner, how) {
  if (M.over) return true;
  M.over = true; setPhase('end'); M.winner = winner; M.how = how;
  if (how.includes('IPPON')) { call('IPPON', 2200, true); tone('crowd'); }
  setTimeout(endScreen, 2600);
  return true;
}
async function endScreen() {
  const won = M.winner === A, secs = (performance.now() - M.began) / 1000;
  A.pose = won ? 'win' : 'stance'; B.pose = won ? 'stance' : 'win';
  if (won) localStorage.setItem('judo_wins', myWins() + 1);
  $('endT').innerHTML = won ? 'YOU <i>WIN</i>' : `${M.winner.name.toUpperCase()} <i>WINS</i>`;
  $('endS').textContent = M.how + (won ? '' : '. Bow, and try again.');
  $('endK').textContent = '';
  const before = beltOf(myWins() - (won ? 1 : 0)), after = beltOf(myWins());
  if (won && before !== after) $('endS').textContent += ` · NEW BELT: ${after[0]}!`;
  $('end').classList.remove('hidden'); showBelt();
  const r = await Hub.result('judo', won, opts.diff, secs);
  if (r) { $('keys').textContent = r.coins.toLocaleString(); if (won) $('endK').textContent = r.gained ? `+${r.gained} 🔑 KEYS` : 'No keys this time (daily limit or too fast).'; }
}

// ---------- AI ----------
function ai(f, o, dt) {
  if (OWN('freeze')) { f.input = 0; return; }
  const a = f.ai; a.think -= dt; f.input = a.move || 0;
  const dx = o.x - f.x, dist = Math.abs(dx), d = Math.sign(dx);
  // resist being off-balanced
  if (Math.abs(f.lean) > 0.25 && a.resist) f.input = f.lean > 0 ? -d : d; // step against
  if (o.gripping && f.grip < 0.6 && Math.random() < a.react * dt * 1.6) { o.grip -= 0.5; if (o.grip <= 0) { o.grip = 0; o.gripping = false; } tone('grip'); }
  if (a.think > 0) return;
  a.think = 0.18 + Math.random() * 0.25; a.resist = Math.random() < a.react;
  a.move = 0;
  if (dist > 0.9) { a.move = d; return; }
  if (!f.gripping) { f.gripping = true; tone('grip'); return; }
  // work kuzushi: alternate pull/push to rock the opponent, then attack
  if (a.hold <= 0) { a.plan = Math.random() < 0.5 ? 'pull' : 'push'; a.hold = 0.6 + Math.random() * 1.2; }
  a.hold -= a.think;
  a.move = a.plan === 'pull' ? -d : d;
  const fwd = o.lean > 0.42, back = o.lean < -0.42;
  if (f.grip > 0.55 && (fwd || back) && Math.random() < a.atk * 0.3) attempt(f, fwd ? (Math.random() < 0.5 ? 'seoi' : 'uchi') : 'osoto');
  else if (f.grip > 0.6 && M.t - f.lastAtk > 15 && Math.random() < 0.25) attempt(f, ['seoi', 'uchi', 'osoto'][(Math.random() * 3) | 0]);
}

// ---------- update ----------
function fight(dt) {
  M.clock -= dt;
  if (M.clock <= 0 && !M.golden) {
    if (A.waza !== B.waza) return finish(A.waza > B.waza ? A : B, 'WAZA-ARI · TIME');
    M.golden = true; M.clock = 0; call('GOLDEN SCORE', 1500); tone('beep');
  }
  if (M.golden) M.clock = 0;
  // player input
  A.input = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  if (tap('j')) { if (Math.abs(B.x - A.x) < 0.95) { if (!A.gripping) { A.gripping = true; tone('grip'); } } else tip('GET CLOSER TO GRIP'); }
  if (tap('k') && B.gripping) { B.grip -= 0.55; if (B.grip <= 0) { B.grip = 0; B.gripping = false; tip('GRIP BROKEN'); } tone('grip'); }
  if (tap('u')) attempt(A, 'seoi'); else if (tap('i')) attempt(A, 'uchi'); else if (tap('o')) attempt(A, 'osoto');
  if (M.phase !== 'fight') return;
  ai(B, A, dt);
  for (const [f, o] of [[A, B], [B, A]]) {
    const d = dirTo(f, o), dist = Math.abs(o.x - f.x);
    f.face = d;
    if (f.gripping && dist > 1.15) { f.gripping = false; f.grip = 0; }
    if (f.gripping) f.grip = Math.min(1, f.grip + dt * 0.55 * (f.ai ? f.ai.grip : 1));
    if (f.stun > 0) { f.stun -= dt; f.input = 0; }
    // movement and kuzushi
    const mv = f.input * d; // +1 toward opponent, -1 away
    if (f.gripping && mv !== 0) {
      const power = 0.95 * (0.35 + f.grip);
      o.lean += (mv < 0 ? 1 : -1) * power * dt; // pull -> they lean toward me (forward), push -> back
      f.x += f.input * 0.75 * dt; o.x += f.input * 0.72 * dt;
      f.pose = mv < 0 ? 'pull' : 'push';
    } else {
      f.x += f.input * 1.7 * dt;
      f.pose = f.stun > 0 ? 'stagger' : f.gripping ? 'grip' : f.input ? 'walk' : 'stance';
    }
    // own input against lean steadies you
    if (f.input && Math.sign(f.lean) === -mv) f.lean -= Math.sign(f.lean) * 1.4 * dt;
    f.lean -= f.lean * 1.1 * dt; f.lean = clamp(f.lean, -1, 1);
  }
  // spacing
  const gap = B.x - A.x, minG = 0.62;
  if (Math.abs(gap) < minG) { const push = (minG - Math.abs(gap)) / 2 * Math.sign(gap || 1); A.x -= push; B.x += push; }
  // out of bounds (contest area is 8m)
  for (const f of [A, B]) if (Math.abs(f.x) > 4.05) { setPhase('matte'); call('MATTE', 900); shido(f, 'STEPPED OFF THE MAT'); return; }
  // passivity
  for (const f of [A, B]) if (M.t - f.lastAtk > 25) { f.lastAtk = M.t; shido(f, 'NO ATTACKS'); }
  if (!A.gripping && Math.abs(B.x - A.x) < 0.95) tip('J: GRIP'); else if (A.gripping && Math.abs(B.lean) < 0.3) tip('WALK AWAY TO PULL · WALK IN TO PUSH'); else if (A.gripping && B.lean >= 0.3) tip('THEY LEAN FRONT: U SEOI · I UCHI MATA'); else if (A.gripping) tip('THEY LEAN BACK: O OSOTO GARI'); else tip('');
}
function throwUpdate(dt) {
  const T = M.throw, { att, def, d } = T;
  T.t += dt;
  if (M.phase === 'windup') {
    if (def === A && tap('k')) T.counter = true;
    if (def === B && !T.ai && T.t > 0.08) { T.ai = true; if (Math.random() < def.ai.counter * (1 - T.p * 0.6)) T.counter = true; }
    if (T.t >= T.cWin) {
      if (T.counter && Math.random() < 0.85 - T.p * 0.5) {
        // counter: defender throws attacker
        call('COUNTER!', 900); tone('grip');
        const kind = T.kind === 'osoto' ? 'osoto' : 'osoto';
        M.throw = { att: def, def: att, kind, res: Math.random() < 0.3 ? 'ippon' : 'waza', p: 0.6, d: -d, t: 0, x0: att.x, ax: def.x };
        def.pose = 'windup'; return setPhase('throw');
      }
      att.pose = T.kind; setPhase('throw'); T.t = 0;
      if (T.res === 'ippon') M.slow = 0.35;
    }
    return;
  }
  // throw animation
  const dur = T.res === 'fail' ? 0.7 : T.kind === 'osoto' ? 0.95 : 1.15;
  const u = clamp(T.t / dur, 0, 1), e = ease(u);
  if (!T.landed) att.pose = T.kind; att.face = d;
  if (T.kind !== 'osoto' && T.res !== 'fail') att.turn = Math.PI * ease(clamp(u * 3.2, 0, 1));
  if (T.res === 'fail') {
    def.pose = 'stagger'; if (u >= 1) { att.turn = 0; att.stun = 0.7; att.lean = d * 0 + 0.6; def.lean = 0; setPhase('fight'); M.slow = 1; att.pose = 'stance'; tip(def === A ? 'BLOCKED IT!' : 'NO BALANCE. BUILD KUZUSHI FIRST'); }
    return;
  }
  def.pose = u < 0.75 ? 'fly' : T.res === 'ippon' ? 'lay' : 'side';
  def.face = -d;
  const full = T.res === 'ippon' ? 1 : 0.86;
  if (T.kind === 'osoto') {
    def.pitch = -Math.PI / 2 * full * e;
    def.x = T.x0 + d * 0.55 * e; def.y = lerp(0.86, 0.15, e) + Math.sin(u * Math.PI) * 0.25;
  } else {
    def.pitch = Math.PI * 1.5 * full * e;
    // uke goes over tori's back and lands in front of tori (the side tori now faces)
    const arc = T.kind === 'uchi' ? 1.05 : 0.75;
    def.x = lerp(T.x0, T.ax - d * 0.95, e); def.y = lerp(0.86, 0.15, e) + Math.sin(u * Math.PI) * arc;
  }
  if (u >= 1 && !T.landed) {
    T.landed = true; tone('thud'); puff(def.x); shake = 0.25; M.slow = 1;
    att.pose = 'grip';
    if (T.res === 'ippon') { def.pose = 'lay'; score(att, 'ippon'); return; }
    if (score(att, 'waza')) return;
    setPhase('ground'); M.ground = { att, def, win: 1.6, pinning: false, time: 0, esc: 0 };
    if (att === A) tip('PRESS J TO PIN!');
  }
}
function groundUpdate(dt) {
  const G = M.ground, { att, def } = G;
  def.pose = 'side'; def.y = 0.16;
  if (!G.pinning) {
    G.win -= dt;
    const want = att === A ? tap('j') : (Math.random() < att.ai.atk * dt * 3);
    if (want) { G.pinning = true; call('OSAEKOMI', 1000); tone('beep'); $('pin').classList.remove('hidden'); att.pose = 'pin'; att.x = def.x - dirTo(def, att) * -0.05; att.face = -dirTo(att, def); }
    else if (G.win <= 0) { call('MATTE', 900); setPhase('matte'); }
    return;
  }
  G.time += dt; att.pose = 'pin'; att.pitch = 0.35; att.y = 0.45; att.x = def.x + (att.side < def.side ? -0.32 : 0.32);
  // escape mashing
  if (def === A && tap('k')) G.esc += 0.075;
  if (att === A && tap('j')) G.esc -= 0.04;
  if (def === B) G.esc += dt * def.ai.react * 0.45;
  if (att === B) G.esc -= dt * 0.06 * att.ai.grip;
  G.esc = clamp(G.esc - dt * 0.03, 0, 1);
  $('pinT').style.width = (G.time / 20 * 100) + '%'; $('pinE').style.width = (G.esc * 100) + '%';
  $('pinL').textContent = `OSAEKOMI ${Math.floor(G.time)}s`;
  $('pinH').textContent = def === A ? 'MASH K TO ESCAPE!' : 'MASH J TO HOLD!';
  if (G.time >= 10 && !G.ten) { G.ten = true; if (score(att, 'waza')) return pinOff(); }
  if (G.time >= 20) { pinOff(); return score(att, 'ippon'); }
  if (G.esc >= 1) { pinOff(); call('TOKETA', 900); setPhase('matte'); }
}
function pinOff() { $('pin').classList.add('hidden'); }

let shake = 0, last = performance.now();
function tick(now) {
  requestAnimationFrame(tick);
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (M) {
    dt *= M.slow;
    M.t += dt; M.pt = (M.pt || 0) + dt;
    if (M.phase === 'bow') { if (M.pt > 1.2) { A.pose = B.pose = 'stance'; resetPositions(); setPhase('hajime'); call('HAJIME!', 900); tone('beep'); } }
    else if (M.phase === 'hajime') { if (M.pt > 0.9) setPhase('fight'); }
    else if (M.phase === 'fight') fight(dt);
    else if (M.phase === 'windup' || M.phase === 'throw') throwUpdate(dt);
    else if (M.phase === 'ground') groundUpdate(dt);
    else if (M.phase === 'matte') { if (M.pt > 1.3) { resetPositions(); setPhase('hajime'); call('HAJIME!', 700); } }
    if (M.phase !== 'fight') { pressed.u = pressed.i = pressed.o = false; if (M.phase !== 'ground') pressed.j = false; if (M.phase !== 'windup' && M.phase !== 'ground') pressed.k = false; }
    board();
    // meters
    $('gripA').style.width = (A.grip * 100) + '%';
    const lb = (el, v) => { el.style.width = Math.abs(v) * 50 + '%'; el.style.left = v >= 0 ? '50%' : (50 - Math.abs(v) * 50) + '%'; el.style.background = Math.abs(v) > 0.35 ? '#ff5a3c' : '#f0c36a'; };
    lb($('leanB'), B.lean); lb($('leanA'), A.lean);
    // pose + transforms
    for (const f of [A, B]) {
      f.t += dt; f.breath = Math.sin(f.t * 2.2);
      applyPose(f, dt, M.phase === 'throw' ? 18 : 10);
      const b = f.rig.body, yaw = (f.face > 0 ? Math.PI / 2 : -Math.PI / 2) + f.turn;
      const leanP = f.y == null ? f.lean * 0.22 : 0;
      // smooth the whole body too, so poses and turns never jump between frames
      const ty = f.y == null ? f.cur.hy : f.y, sm = 1 - Math.exp(-dt * (M.phase === 'throw' ? 30 : 16));
      if (f.sy == null) { f.sy = ty; f.sx = f.x; f.syaw = yaw; f.spit = f.pitch + leanP; }
      f.sx += (f.x - f.sx) * sm; f.sy += (ty - f.sy) * sm; f.spit += (f.pitch + leanP - f.spit) * sm;
      let dy = yaw - f.syaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); f.syaw += dy * sm;
      b.position.set(f.sx, f.sy + (f.bounce || 0), 0);
      b.rotation.set(f.spit, f.syaw, 0);
      if (M.phase === 'matte' || M.phase === 'hajime' || M.phase === 'bow') { f.pitch = lerp(f.pitch, 0, Math.min(1, dt * 8)); if (M.phase !== 'bow') f.y = null; }
    }
    // camera
    const mid = (A.x + B.x) / 2, spread = Math.abs(A.x - B.x);
    const tgt = M.throw && (M.phase === 'throw') && M.slow < 1 ? new THREE.Vector3(mid + 1.2, 1.2, 3.4) : new THREE.Vector3(mid * 0.85, 1.6, 4.7 + spread * 0.4);
    if (M.phase === 'ground') tgt.set(mid, 2.1, 4.4);
    M.cam.lerp(tgt, Math.min(1, dt * 3 / Math.max(M.slow, 0.3)));
    camera.position.copy(M.cam);
    if (shake > 0) { shake -= dt; camera.position.x += (Math.random() - 0.5) * shake * 0.4; camera.position.y += (Math.random() - 0.5) * shake * 0.4; }
    camera.lookAt(mid, 0.85, 0);
  } else {
    const t = now / 1000; camera.position.set(Math.sin(t * 0.15) * 5, 2.4, 6.5); camera.lookAt(0, 0.8, 0);
  }
  for (let i = dust.length - 1; i >= 0; i--) {
    const m = dust[i]; m.userData.life -= dt; m.position.addScaledVector(m.userData.v, dt); m.userData.v.multiplyScalar(0.92); m.material.opacity = Math.max(0, m.userData.life * 0.6); m.scale.multiplyScalar(1 + dt * 1.5);
    if (m.userData.life <= 0) { scene.remove(m); dust.splice(i, 1); }
  }
  renderer.render(scene, camera);
}
requestAnimationFrame(tick);

// idle preview fighters on the menu
A = newFighter(-1, 0xf4f1ea, beltOf(myWins())[1], SKIN[0], 'YOU'); B = newFighter(1, 0x1b4fb3, OPP[opts.diff].belt[1], SKIN[1], 'BOT');
for (const f of [A, B]) { applyPose(f, 1, 1); f.rig.body.position.set(f.x, 0.86, 0); f.rig.body.rotation.set(0, f.face > 0 ? Math.PI / 2 : -Math.PI / 2, 0); }

$('go').addEventListener('click', () => { localStorage.setItem('judo_diff', opts.diff); $('menu').classList.add('hidden'); tone('grip'); start(); });
$('again').addEventListener('click', () => { $('end').classList.add('hidden'); pinOff(); start(); });
addEventListener('ad-owner-once', (e) => { if (e.detail === 'win' && M && !M.over) score(A, 'ippon'); });
