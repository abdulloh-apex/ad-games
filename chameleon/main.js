// CROWN CHAMELEON: hide and seek where you paint your own white body to match the world. Original game for AD GAMES.
import * as THREE from 'three';
import { World, moveBody } from '../js/world.js';
import { MAPS, LIST } from './maps.js';
import { Figure, POSES } from './figure.js';
import { Sound } from './audio.js';
import { Room, newCode, cleanCode } from './net.js';
import { Hub } from '../hubkit.js';

const $ = (id) => document.getElementById(id), rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)), pick = (a) => a[(Math.random() * a.length) | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TEST = location.search.includes('test'), touch = matchMedia('(pointer:coarse)').matches; if (touch) document.body.classList.add('istouch');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('chm_' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('chm_' + k, JSON.stringify(v)); } catch {} } };
const K = 1.35; // how tall the white figures are drawn (1.6 metres)

// ------------------------------------------------------------ picture
const canvas = $('c'); let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('load').innerHTML = '<b>This browser cannot show 3D. Try Chrome or Edge.</b>'; throw e; }
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1; renderer.shadowMap.enabled = false;
const gl = renderer.getContext(), PRMAX = Math.min(devicePixelRatio || 1, touch ? 1.5 : 1.75); let PR = PRMAX; renderer.setPixelRatio(PR);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(64, 1, 0.06, 900); scene.add(camera);
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); } addEventListener('resize', resize); resize();
const world = new World(scene, renderer); world.quality = 'low';
const sound = new Sound(); const vol = () => store.get('vol', 80) / 100;
const play = (n) => { if (vol() > 0) try { sound.init(); if (sound.sfx) sound.sfx.gain.value = vol(); sound.play(n); } catch {} };
addEventListener('pointerdown', () => { try { sound.init(); } catch {} }, { once: true });

// ------------------------------------------------------------ the map: cut into pieces, so only what you look at is drawn
let chunks = [], stageReady = false; const lightMat = new THREE.ShaderMaterial({ uniforms: { uLight: { value: null }, k: { value: 1 } }, vertexShader: 'attribute vec2 uv1; varying vec2 l; void main() { l = uv1; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform sampler2D uLight; uniform float k; varying vec2 l; void main() { gl_FragColor = vec4(sqrt(texture2D(uLight, l).rgb * k / 6.0), 1.0); }', toneMapped: false });
function cut(root) {
  if (root.userData.cut) return root.userData.cut; const list = []; root.updateMatrixWorld(true); const src = []; root.traverse((o) => o.isMesh && src.push(o)); const a = V3(), b = V3(), c = V3(), out = [];
  for (const m of src) {
    const g = m.geometry, ix = g.index, p = g.attributes.position; if (!ix || ix.count < 5000) continue; const buckets = new Map(), M = m.matrix;
    for (let i = 0; i < ix.count; i += 3) {
      const i0 = ix.getX(i), i1 = ix.getX(i + 1), i2 = ix.getX(i + 2); a.fromBufferAttribute(p, i0).applyMatrix4(M); b.fromBufferAttribute(p, i1).applyMatrix4(M); c.fromBufferAttribute(p, i2).applyMatrix4(M);
      const e = Math.max(a.distanceToSquared(b), b.distanceToSquared(c), a.distanceToSquared(c)), small = e < 0.16, k = Math.floor((a.x + b.x + c.x) / 3 / 14) * 1000 + Math.floor((a.z + b.z + c.z) / 3 / 14) + (small ? 0.5 : 0);
      let q = buckets.get(k); if (!q) buckets.set(k, (q = { small, i: [], box: new THREE.Box3() })); q.i.push(i0, i1, i2); q.box.expandByPoint(a).expandByPoint(b).expandByPoint(c);
    }
    for (const q of buckets.values()) {
      const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(new THREE.BufferAttribute(new Uint32Array(q.i), 1));
      const w = q.box.getBoundingSphere(new THREE.Sphere()), s = m.scale.x || 1; n.boundingSphere = w.clone().applyMatrix4(M.clone().invert()); n.boundingBox = new THREE.Box3();
      const o = new THREE.Mesh(n, m.material); o.matrixAutoUpdate = false; o.matrix.copy(M); o.renderOrder = m.renderOrder; out.push([m, o]); if (q.small) list.push({ o, c: w.center.clone(), r: w.radius });
    }
  }
  const gone = new Set(); for (const [m, o] of out) { m.parent.add(o); gone.add(m); } for (const m of gone) m.parent.remove(m);
  return (root.userData.cut = list);
}
world.onStage = (id, g) => { chunks = cut(g); const u = g.userData.u; lightMat.uniforms.uLight.value = u.uLight.value; lightMat.uniforms.k.value = u.uLightK.value; stageReady = true; $('loadBar').style.width = '100%'; setTimeout(() => $('load').classList.add('hidden'), 250); for (const e of G.ents) e.lit = 0; };
function loadMap(id) { if (G.map === id && world.mapId === id) return; if (world.stage) { world.stage.traverse((o) => o.isMesh && o.geometry.dispose()); lightMat.uniforms.uLight.value?.dispose(); } G.map = id; stageReady = false; chunks = []; $('load').classList.remove('hidden'); $('loadBar').style.width = '30%'; world.load(id); if (world.stage) world.onStage(id, world.stage); G.spots = null; }
const W2 = () => world.W / 2 - 0.45, D2 = () => world.D / 2 - 0.45;

// ------------------------------------------------------------ small pictures of the scene: for the picker, the blend meter and the bots' eyes
const eye = new THREE.PerspectiveCamera(20, 1, 0.05, 160), maskScene = new THREE.Scene(), maskMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), box = new THREE.Box3(), bc = V3(), bs = V3();
function shoot(sc, cam, S, buf) {
  const v = (S + 0.02) / PR; renderer.setScissorTest(true); renderer.setViewport(0, 0, v, v); renderer.setScissor(0, 0, v, v); renderer.render(sc, cam); gl.readPixels(0, 0, S, S, gl.RGBA, gl.UNSIGNED_BYTE, buf);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight); return buf;
}
const NV = 36, bA = new Uint8Array(NV * NV * 4), bB = new Uint8Array(NV * NV * 4), bM = new Uint8Array(NV * NV * 4), bL = new Uint8Array(6 * 6 * 4);
function frameOn(fig, from, pad = 1.2) { fig.getBounds(box); box.getCenter(bc); box.getSize(bs); const d = Math.max(0.4, from.distanceTo(bc)); eye.position.copy(from); eye.lookAt(bc); eye.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.min((bs.length() / 2) * pad / d, 2.2))); eye.updateProjectionMatrix(); eye.updateMatrixWorld(); return d; }
// how different does the picture look with and without this figure? 0 = cannot be seen
function visibility(e, from) {
  const r = e.fig.root; frameOn(e.fig, from); const fx = FX.root.visible; FX.root.visible = false; shoot(scene, eye, NV, bA); r.visible = false; shoot(scene, eye, NV, bB); r.visible = true;
  maskScene.add(r); e.fig.setOverride(maskMat); const cc = renderer.getClearColor(new THREE.Color()).clone(), ca = renderer.getClearAlpha(); renderer.setClearColor(0, 1); shoot(maskScene, eye, NV, bM); renderer.setClearColor(cc, ca); e.fig.setOverride(null); scene.add(r); FX.root.visible = fx;
  let n = 0, s = 0, any = 0; for (let i = 0; i < bM.length; i += 4) if (bM[i] > 127) { n++; const a = bA[i] - bB[i], b = bA[i + 1] - bB[i + 1], c = bA[i + 2] - bB[i + 2]; if (a || b || c) any++; s += Math.max(0, Math.sqrt(0.3 * a * a + 0.59 * b * b + 0.11 * c * c) / 255 - 0.035); }
  return n ? { v: s / n, seen: any / n } : { v: 0, seen: 0 };
}
const blendOf = (v) => clamp(1 - (v - 0.008) / 0.16, 0, 1);
// what is behind this figure, seen from there: the perfect paint
function perfectPaint(e, from, q) {
  const S = Math.round(lerp(18, 64, q)), buf = new Uint8Array(S * S * 4), hid = G.ents.filter((x) => x.fig.root.visible); frameOn(e.fig, from, 1.15); for (const x of hid) x.fig.root.visible = false; const fx = FX.root.visible; FX.root.visible = false; shoot(scene, eye, S, buf); FX.root.visible = fx; for (const x of hid) x.fig.root.visible = true;
  return e.fig.projectColors(buf, S, S, eye, { noise: (1 - q) * 70, avgMix: (1 - q) * 0.35, seed: rand(50) });
}
// how bright is it where this figure stands? (the baked light on the ground under it)
const down = new THREE.PerspectiveCamera(75, 1, 0.05, 12);
function lightOf(e) {
  if (!stageReady) return; const p = e.body.pos, hid = G.ents.filter((x) => x.fig.root.visible); down.position.set(p.x, p.y + 0.9, p.z); down.rotation.set(-Math.PI / 2, 0, 0); down.updateMatrixWorld(); for (const x of hid) x.fig.root.visible = false; const s = world.sky.visible, fx = FX.root.visible; world.sky.visible = FX.root.visible = false; scene.overrideMaterial = lightMat; const f = scene.fog; scene.fog = null; shoot(scene, down, 6, bL); scene.fog = f; scene.overrideMaterial = null; world.sky.visible = s; FX.root.visible = fx; for (const x of hid) x.fig.root.visible = true;
  let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < bL.length; i += 4) { const a = bL[i] / 255, c = bL[i + 1] / 255, d = bL[i + 2] / 255; if (a + c + d < 0.02) continue; r += a * a * 6; g += c * c * 6; b += d * d * 6; n++; } if (!n) return; e.litTo = [r / n, g / n, b / n].map((v) => Math.max(0.05, v)); if (!e.lit) e.fig.light.lit.value.set(...e.litTo); e.lit = performance.now(); e.litAt = p.clone();
}

// ------------------------------------------------------------ players and bots
const NAMES = ['Mochi', 'Pickle', 'Kiwi', 'Zuzu', 'Taro', 'Bean', 'Noodle', 'Olive', 'Sprout', 'Waffle', 'Pepper', 'Tofu', 'Maple', 'Biscuit', 'Juno', 'Nacho', 'Pesto', 'Clover'];
const gunM = [new THREE.MeshStandardMaterial({ color: 0xc9443a, roughness: 0.35 }), new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.5 }), new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.25 })];
function blaster() { const g = new THREE.Group(), add = (geo, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, gunM[m]); o.position.set(x, y, z); o.rotation.x = rx; g.add(o); }; add(new THREE.CapsuleGeometry(0.034, 0.12, 4, 12), 0, 0, 0, 0.02); add(new THREE.CylinderGeometry(0.017, 0.021, 0.1, 12), 1, 0, -0.12, 0.02); add(new THREE.SphereGeometry(0.04, 16, 12), 2, 0, 0.02, 0.075); add(new THREE.CapsuleGeometry(0.015, 0.05, 4, 8), 1, 0, 0.02, -0.03, 1.2); g.position.set(0, -0.21, 0.012); return g; }
let nextId = 1;
class Ent {
  constructor(o) {
    Object.assign(this, { id: o.id || 'b' + nextId++, name: o.name, role: o.role, bot: !!o.bot, mine: !!o.mine, remote: !!o.remote, found: false, stuck: false, yaw: o.yaw || 0, pose: 'stand', moving: 0, t: 0, lit: 0, ver: 0, seenBy: new Map() });
    this.fig = new Figure({ name: o.name }); this.fig.root.scale.setScalar(K); scene.add(this.fig.root);
    this.body = { pos: V3(o.x, o.y || 0, o.z), vel: V3(), radius: 0.24, height: 1.62, curHeight: 1.62, onGround: false }; this.last = this.body.pos.clone(); this.setRole(o.role);
  }
  setRole(r) { this.role = r; if (r === 'seeker' && !this.gun) { this.gun = blaster(); this.fig.joints.elR.add(this.gun); } if (this.gun) this.gun.visible = r === 'seeker'; this.setPose(r === 'seeker' ? 'point' : 'stand'); if (r === 'seeker') { this.fig.clearAll(); this.stuck = false; } }
  setPose(p) { if (!POSES[p]) return; this.pose = p; this.fig.setPose(p); this.body.curHeight = Math.max(0.42, POSES[p].height * K); this.body.radius = clamp(POSES[p].radius * K, 0.2, 0.3); this.ver++; }
  get hider() { return this.role === 'hider' && !this.found; }
  center(o = V3()) { return o.set(this.body.pos.x, this.body.pos.y + this.body.curHeight * 0.52, this.body.pos.z); }
  tick(dt) {
    const b = this.body, p = b.pos;
    if (this.remote) { const q = this.net; if (q) { const k = Math.min(1, dt * 11); if (Math.hypot(q.x - p.x, q.z - p.z) > 6) p.set(q.x, q.y, q.z); p.x += (q.x - p.x) * k; p.y += (q.y - p.y) * k; p.z += (q.z - p.z) * k; this.yaw += turn(this.yaw, q.r) * k; } }
    const v = Math.hypot(p.x - this.last.x, p.z - this.last.z) / Math.max(dt, 0.001); this.moving = lerp(this.moving, v, Math.min(1, dt * 12)); if (v > 0.25 || Math.abs(p.y - this.last.y) > 0.01) { this.still = 0; if (v > 0.25) this.ver++; } else this.still = (this.still || 0) + dt; this.last.copy(p);
    const r = this.fig.root; r.position.copy(p); r.rotation.y = this.yaw + Math.PI; this.fig.update(dt, { moving: this.moving > 0.4 && !this.stuck, speed: this.moving * 0.62, frozen: this.role === 'hider' && this.still > 0.6 }); this.fig.flush();
    if (this.litTo) { const l = this.fig.light.lit.value; l.set(lerp(l.x, this.litTo[0], dt * 5), lerp(l.y, this.litTo[1], dt * 5), lerp(l.z, this.litTo[2], dt * 5)); }
    const t = this.fig.light.tint.value; if (t.lengthSq() > 0.0001) t.multiplyScalar(Math.exp(-dt * 4)); else t.set(0, 0, 0);
  }
  drop() { scene.remove(this.fig.root); this.fig.dispose(); }
}
// walking for you and the bots: wx, wz = wanted direction (length 0..1)
function walk(e, wx, wz, speed, dt, jump) {
  const b = e.body; if (e.stuck) return; if (e.mine && own('fly')) { const up = (key.Space ? 1 : 0) - (key.KeyC ? 1 : 0), q = Math.min(1, dt * 8); b.vel.x += (wx * speed * 1.6 - b.vel.x) * q; b.vel.z += (wz * speed * 1.6 - b.vel.z) * q; b.pos.x = clamp(b.pos.x + b.vel.x * dt, -W2(), W2()); b.pos.z = clamp(b.pos.z + b.vel.z * dt, -D2(), D2()); b.pos.y = clamp(b.pos.y + up * 6 * dt, 0, 14); b.vel.y = 0; b.onGround = false; return; } const k = Math.min(1, dt * (b.onGround ? 14 : 4)); b.vel.x += (wx * speed - b.vel.x) * k; b.vel.z += (wz * speed - b.vel.z) * k; if (jump && b.onGround) { b.vel.y = 8.2; b.onGround = false; if (e.mine) play('jump'); }
  moveBody(b, world, dt); const X = W2(), Z = D2(); b.pos.x = clamp(b.pos.x, -X, X); b.pos.z = clamp(b.pos.z, -Z, Z); if (b.pos.y < -4) { b.pos.y = 2; b.vel.set(0, 0, 0); }
}
const _d = V3(), _o = V3();
function nearWall(p, h, max = 0.95, n = 16) { let best = null; for (let i = 0; i < n; i++) { const a = (i * Math.PI * 2) / n; _d.set(Math.sin(a), 0, Math.cos(a)); _o.set(p.x, p.y + h, p.z); const r = world.raycast(_o, _d, max); if (r && Math.abs(r.ny) < 0.5 && (!best || r.t < best.t)) best = { t: r.t, nx: r.nx, nz: r.nz, x: _o.x + _d.x * r.t, z: _o.z + _d.z * r.t }; } return best; }
function stick(e) { if (e.stuck) { e.stuck = false; return false; } const h = Math.min(0.7, e.body.curHeight * 0.5), w = nearWall(e.body.pos, h); if (!w) return null; const r = 0.165 * K; e.body.pos.x = w.x + w.nx * r; e.body.pos.z = w.z + w.nz * r; e.yaw = Math.atan2(-w.nx, -w.nz); e.stuck = true; e.wall = w; e.floor = e.body.pos.y; e.body.vel.set(0, 0, 0); e.ver++; return true; }
const groundY = (x, z) => { const c = world.cellOf(x, z); return c >= 0 && world.hgt ? world.hgt[c] : 0; };

// ------------------------------------------------------------ little effects: paint splashes and balls in flight
const FX = { root: new THREE.Group(), balls: [], drops: [] }; scene.add(FX.root);
{ const g = new THREE.SphereGeometry(1, 10, 8), m = new THREE.MeshBasicMaterial({ toneMapped: false }); FX.im = new THREE.InstancedMesh(g, m, 260); FX.im.frustumCulled = false; FX.im.setColorAt(0, new THREE.Color()); FX.im.count = 0; FX.root.add(FX.im); }
const M4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), S3 = V3(), C1 = new THREE.Color(), PAINTS = [0xe0533f, 0x2f7fc4, 0xf0b93a, 0x3f9f62, 0xe88a3c, 0x7f5fb0];
FX.splash = (p, n = 14, col = null, k = 1) => { for (let i = 0; i < n; i++) { if (FX.drops.length > 230) FX.drops.shift(); const a = rand(6.28), v = rand(1, 4) * k; FX.drops.push({ p: V3(p.x, p.y, p.z), v: V3(Math.cos(a) * v, rand(0.6, 4.4) * k, Math.sin(a) * v), t: 0, L: rand(0.5, 1), s: rand(0.02, 0.06) * k, c: col ?? pick(PAINTS) }); } };
FX.ball = (a, b, c) => FX.balls.push({ a: a.clone(), b: b.clone(), t: 0, L: Math.max(0.05, a.distanceTo(b) / 60), c });
FX.tick = (dt) => {
  let n = 0; for (let i = FX.balls.length - 1; i >= 0; i--) { const q = FX.balls[i]; q.t += dt; if (q.t >= q.L) { FX.splash(q.b, 12, q.c, 0.8); FX.balls.splice(i, 1); continue; } S3.setScalar(0.045); FX.im.setMatrixAt(n, M4.compose(_o.lerpVectors(q.a, q.b, q.t / q.L), Q0, S3)); FX.im.setColorAt(n++, C1.set(q.c)); }
  for (let i = FX.drops.length - 1; i >= 0; i--) { const q = FX.drops[i]; q.t += dt; if (q.t > q.L) { FX.drops.splice(i, 1); continue; } q.v.y -= 12 * dt; q.p.addScaledVector(q.v, dt); S3.setScalar(q.s * (1 - (q.t / q.L) ** 2)); FX.im.setMatrixAt(n, M4.compose(q.p, Q0, S3)); FX.im.setColorAt(n++, C1.set(q.c)); }
  FX.im.count = n; FX.im.instanceMatrix.needsUpdate = true; if (FX.im.instanceColor) FX.im.instanceColor.needsUpdate = true;
};

// ------------------------------------------------------------ state of the game
const RULES = { classic: { tip: 'Hiders paint and hide. Seekers must find everyone in time.', hide: 60 }, infect: { tip: 'Every hider who is found becomes a seeker too.', hide: 60 }, rush: { tip: 'Only 25 seconds to hide and paint. Fast and messy!', hide: 25, seek: 0.6 } };
const LV = { easy: { q: 0.25, eye: 1.3, hit: 0.5, n: 1 }, normal: { q: 0.55, eye: 2.9, hit: 0.75, n: 1 }, hard: { q: 0.8, eye: 4, hit: 0.85, n: 2 }, expert: { q: 0.97, eye: 6.5, hit: 0.95, n: 2 } };
const G = { now: 1, state: 'menu', ents: [], me: null, map: null, rule: store.get('rule', 'classic'), lv: store.get('lv', 'normal'), pick: store.get('map', 'town'), t: 0, T: 0, yaw: 0, pitch: -0.12, dist: 3.4, painting: false, balls: 8, ballT: 0, whistleT: 0, log: [], online: false, mode: 'hide' };
if (!RULES[G.rule]) G.rule = 'classic'; if (!LV[G.lv]) G.lv = 'normal'; if (!LIST.some((m) => m.id === G.pick)) G.pick = 'town';
window.__C = { G, world, renderer, scene, camera, visibility, blendOf, FX, V3 };
const hiders = () => G.ents.filter((e) => e.hider), seekers = () => G.ents.filter((e) => e.role === 'seeker');
function big(t, s = '', ms = 2200) { const b = $('big'); b.firstChild.textContent = t; b.lastChild.textContent = s; b.classList.add('on'); clearTimeout(big.t); big.t = setTimeout(() => b.classList.remove('on'), ms); }
function feed(t) { const d = document.createElement('div'); d.textContent = t; $('feed').prepend(d); while ($('feed').children.length > 5) $('feed').lastChild.remove(); setTimeout(() => d.remove(), 6000); }
function clearRound() { exitPaint(); for (const e of G.ents) e.drop(); G.ents = []; G.me = null; FX.drops.length = FX.balls.length = 0; $('pings').innerHTML = ''; $('poses').classList.add('hidden'); }
function spawnAt(i, n) { const z = world.spawns.A[0].z * (MAPS[G.map].stage === 'town' ? 1 : 0.8), a = (i / n) * 6.28, r = 1.6 + (i % 3) * 0.9; let x = Math.cos(a) * r, zz = z + Math.sin(a) * r; const c = world.nearestFree(world.cellOf(x, zz)); if (c >= 0 && !world.walkable(x, zz)) { x = world.ox + ((c % world.nx) + 0.5) * world.cs; zz = world.oz + (((c / world.nx) | 0) + 0.5) * world.cs; } return { x, y: groundY(x, zz) + 0.05, z: zz }; }

// a round against bots. mode = what you are
async function startSolo(mode) {
  G.online = false; G.mode = mode; clearRound(); loadMap(G.pick); showScreen('hud'); await ready(); const L = { ...LV[G.lv] }; if (G.pick === 'town') L.n++; const n = mode === 'hide' ? 8 + L.n : G.pick === 'town' ? 11 : 9, roles = []; for (let i = 0; i < n; i++) roles.push(i ? (mode === 'hide' ? (i <= L.n ? 'seeker' : 'hider') : 'hider') : mode === 'hide' ? 'hider' : 'seeker');
  const names = [...NAMES].sort(() => Math.random() - 0.5); roles.forEach((r, i) => G.ents.push(new Ent({ id: i ? undefined : 'me', name: i ? names[i] : myName(), role: r, bot: i > 0, mine: i === 0, ...spawnAt(i, n) }))); G.me = G.ents[0]; begin(mode === 'seek' ? 20 : RULES[G.rule].hide);
}
const ready = () => new Promise((ok) => { const f = () => (stageReady ? ok() : setTimeout(f, 60)); f(); });
function begin(hideT) {
  G.state = 'hide'; G.t = hideT; G.T = 0; G.balls = 8; G.whistleT = 40; G.callT = 0; G.spec = null; G.log = []; G.done = false; G.yaw = Math.PI; G.pitch = -0.12; G.dist = 3.4; G.ents.forEach((e, i) => { e.yaw = G.yaw; if (e.bot && !e.remote) e.ai = { state: 'think', wait: i * 0.09, sus: new Map(), path: [] }; }); setRoleUi(); $('blind').classList.toggle('hidden', G.me.role !== 'seeker');
  if (G.me.role === 'hider') big('Hide!', `${Math.round(hideT)} seconds. ${touch ? 'Tap Paint' : 'Press E'} to paint yourself`, 3200); play('go'); lock();
}
function setRoleUi() {
  const s = G.me && G.me.role === 'seeker'; document.body.classList.toggle('seeking', !!s); $('role').textContent = !G.me || G.me.found ? 'Watching' : s ? 'Seeker' : 'Hider'; $('role').className = s ? 'seek' : ''; $('shots').classList.toggle('hidden', !s); $('meter').classList.toggle('hidden', !!s || !G.me || G.me.found); help(); drawBalls();
}
function help() { const s = G.me && G.me.role === 'seeker', L = !G.me || G.me.found ? [['Click', 'next player'], ['Mouse', 'look around']] : s ? [['Click', 'shoot'], ['F', 'make hiders whistle'], ['Shift', 'run'], ['Space', 'jump']] : [['E', 'paint'], ['Q', 'pose'], ['R', 'stick to the wall'], ['Z X', 'turn'], ['T', 'whistle']]; $('keysHelp').innerHTML = L.map(([k, t]) => `<span><kbd>${k}</kbd>${t}</span>`).join(''); }
function drawBalls() { $('shots').innerHTML = Array.from({ length: 8 }, (_, i) => `<i class="${i < G.balls ? 'on' : ''}"></i>`).join(''); }
function beginSeek() {
  const M = LIST.find((m) => m.id === G.map) || LIST[0]; G.state = 'seek'; G.t = (M.seek || 200) * (RULES[G.rule].seek || 1); G.whistleT = 40; $('blind').classList.add('hidden'); for (const e of G.ents) if (e.bot && !e.remote && e.role === 'hider' && e.ai.state !== 'hidden') { if (e.ai.state === 'think') brain(e); settleNow(e); }
  if (G.me.role === 'seeker') big('Find them!', `${hiders().length} hiders are somewhere here`, 3000); else { big('Seekers are coming', 'Hold still', 2600); } play('whoosh'); G.online && net.phase();
}
function tag(e, by) { // a hider was found
  if (!e || e.found || e.role !== 'hider') return; play(e.mine ? 'caught' : 'found'); FX.splash(e.center(), 40, null, 1.5); e.foundT = Math.round(G.T); feed(`${by ? by.name : 'A seeker'} found ${e.mine ? 'you' : e.name}`); G.log.push({ id: e.id, name: e.name, t: e.foundT }); if (by) by.finds = (by.finds || 0) + 1; if (by && by.mine) { big('Found ' + e.name + '!', '', 1500); G.balls = Math.min(8, G.balls + 2); drawBalls(); }
  if (G.rule === 'infect') { e.wasHider = true; if (e.mine) exitPaint(); e.setRole('seeker'); e.infected = true; if (e.bot && !e.remote) brain(e); if (e.mine) { G.balls = 8; setRoleUi(); big('Now you seek!', 'Help find the others', 2600); lock(); } }
  else { e.found = true; e.fig.root.visible = false; if (e.mine) { exitPaint(); setRoleUi(); big('You were found', 'Click to watch the others', 2600); } }
  if (!hiders().length) finish('seekers');
}
function finish(win) {
  if (G.state === 'end' || G.state === 'menu' || G.done) return; G.done = true; G.state = 'end'; G.t = 0; G.win = win; exitPaint(); unlock(); const me = G.me, won = me.wasHider || me.found ? win === 'seekers' && me.infected : me.role === 'seeker' ? win === 'seekers' : win === 'hiders'; if (G.online && net.host) net.send('end', { win }); play(won ? 'win' : 'lose'); document.body.classList.remove('seeking');
  $('endT').textContent = win === 'hiders' ? 'Hiders win' : 'Seekers win'; const L = hiders(); $('endS').textContent = win === 'hiders' ? `${L.length} ${L.length === 1 ? 'hider was' : 'hiders were'} never found.` : `Everyone was found in ${mmss(G.T)}.`;
  $('endL').innerHTML = ''; for (const e of [...L.map((x) => ({ n: x.name, me: x.mine, s: 'Never found', c: 'ok' })), ...[...G.log].reverse().map((x) => ({ n: x.name, me: G.me && x.id === G.me.id, s: mmss(x.t), c: 'no' }))]) { const d = document.createElement('div'), a = document.createElement('span'), b = document.createElement('span'); a.textContent = e.me ? e.n + ' (you)' : e.n; b.textContent = e.s; b.className = e.c; d.append(a, b); $('endL').append(d); }
  $('endK').textContent = ''; $('againBtn').textContent = G.online ? 'Back to the room' : 'Play again'; setTimeout(() => { if (G.state === 'end') $('end').classList.remove('hidden'); }, 900); $('hud').classList.add('hidden'); G.show = L.length ? L : G.ents.filter((e) => e.role === 'seeker'); G.showI = 0;
  const score = me.role === 'seeker' ? me.finds || 0 : Math.round(me.foundT ?? G.T); Hub.result('chameleon', won, G.online ? 'normal' : G.lv, Math.max(31, G.T), score).then((r) => { if (r) { $('endK').textContent = r.gained ? `+${r.gained} keys` : ''; showKeys(r.coins); } });
}
const mmss = (s) => `${(s / 60) | 0}:${String(Math.floor(s % 60)).padStart(2, '0')}`, showKeys = (k) => { if (k != null) $('keys').textContent = k >= 1e12 ? +(k / 1e12).toFixed(2) + 'T' : k.toLocaleString(); };

// ------------------------------------------------------------ whistles
function pan(p) { const a = Math.atan2(p.x - camera.position.x, p.z - camera.position.z), f = Math.atan2(-Math.sin(G.yaw), -Math.cos(G.yaw)); return turn(f, a); }
function whistle(e, own) { if (!e.hider) return; const d = camera.position.distanceTo(e.body.pos), v = clamp(1.1 - d / 48, 0, 1); if (v > 0.03) { try { sound.init(); if (sound.ctx && vol() > 0) { const c = sound.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(), pn = c.createStereoPanner(), h = 1500 + (e.id.length * 97 + e.name.length * 131) % 700; o.frequency.setValueAtTime(h, t); o.frequency.linearRampToValueAtTime(h * 1.35, t + 0.16); o.frequency.linearRampToValueAtTime(h * 0.92, t + 0.42); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.22 * vol(), t + 0.04); g.gain.linearRampToValueAtTime(0, t + 0.46); pn.pan.value = clamp(-Math.sin(pan(e.body.pos)), -0.9, 0.9); o.connect(g).connect(pn).connect(c.destination); o.start(t); o.stop(t + 0.5); } } catch {} }
  if (G.me && G.me.role === 'seeker' && d < 60) ping(e.body.pos, d); for (const s of G.ents) if (s.role === 'seeker' && s.ai && !s.remote) { const q = s.body.pos.distanceTo(e.body.pos); if (q < (own ? 40 : 30) && (!s.ai.hear || q < s.ai.hearD)) { s.ai.hear = V3(e.body.pos.x + rand(-5, 5), 0, e.body.pos.z + rand(-5, 5)); s.ai.hearD = q; } } }
function ping(p, d) { const s = document.createElement('span'); const q = V3(p.x + rand(-3, 3), p.y + 1, p.z + rand(-3, 3)).project(camera), a = pan(p); let x = (q.x * 0.5 + 0.5) * innerWidth, y = (-q.y * 0.5 + 0.5) * innerHeight; if (q.z > 1 || x < 40 || x > innerWidth - 40 || y < 70 || y > innerHeight - 70) { x = innerWidth / 2 - Math.sin(a) * (innerWidth / 2 - 60); y = innerHeight / 2 - Math.cos(a) * (innerHeight / 2 - 90); } s.style.left = x + 'px'; s.style.top = y + 'px'; s.textContent = '♪'; s.style.opacity = clamp(1.2 - d / 60, 0.45, 1); $('pings').append(s); setTimeout(() => s.remove(), 2600); }
const allWhistle = () => hiders().forEach((e, i) => setTimeout(() => { if (G.state === 'seek') whistle(e); }, i * 260 + rand(200)));

// ------------------------------------------------------------ bots
const WALLPOSE = ['stand', 'pillar', 'oops', 'cross', 'star', 'lean', 'facepalm', 'pillar'], LOWPOSE = ['curl', 'sit', 'pray'], FLOORPOSE = ['lie', 'flat', 'curl', 'lie'];
function findSpot(e, from, maxD = 0) {
  let best = null, bs = -1e9; const other = G.ents.filter((x) => x !== e && x.role === 'hider').map((x) => (x.ai && x.ai.spot) || x.body.pos);
  for (let i = 0; i < 26; i++) {
    const r = world.randomPoint(), D = Math.hypot(r.x - from.x, r.z - from.z); if (maxD && D > maxD) continue; const y = groundY(r.x, r.z), p = V3(r.x, y, r.z), w = nearWall(p, 0.6, 1.3, 8); let s;
    if (w) { _d.set(-w.nx, 0, -w.nz); _o.set(w.x + w.nx * 0.2, y + 1.45, w.z + w.nz * 0.2); const tall = world.raycast(_o, _d, 0.4); s = { x: w.x + w.nx * 0.165 * K, y, z: w.z + w.nz * 0.165 * K, yaw: Math.atan2(-w.nx, -w.nz), pose: tall ? pick(WALLPOSE) : pick(LOWPOSE), nx: w.nx, nz: w.nz }; } else s = { x: r.x, y, z: r.z, yaw: rand(6.28), pose: pick(FLOORPOSE), floor: true };
    let sc = rand(12) + Math.min(24, D * 0.4) + (w ? 6 : 0); for (const o of other) if (Math.hypot(o.x - s.x, o.z - s.z) < 6) sc -= 30; _o.set(r.x, y + 1.5, r.z); if (world.raycast(_o, _d.set(0, 1, 0), 7)) sc += 7; if (sc > bs) { bs = sc; best = s; }
  }
  return best || { ...from, y: 0, yaw: 0, pose: 'curl', floor: true };
}
function brain(e) {
  if (e.role === 'hider') { const s = findSpot(e, e.body.pos, G.rule === 'rush' ? 45 : 0); e.ai = { state: 'go', spot: s, path: world.findPath(e.body.pos.x, e.body.pos.z, s.x, s.z) || [], i: 0, t: 0 }; }
  else e.ai = { state: 'roam', path: [], i: 0, t: rand(1), sus: new Map(), wait: rand(1.5), seen: [], fireT: 0 };
}
function viewFrom(s) { const a = s.floor ? rand(6.28) : 0, nx = s.floor ? Math.sin(a) : s.nx, nz = s.floor ? Math.cos(a) : s.nz, L = s.floor ? 3 : 4.6; _o.set(s.x + nx * 0.2, s.y + 1.1, s.z + nz * 0.2); _d.set(nx, 0, nz); const r = world.raycast(_o, _d, L + 0.4), d = Math.max(0.9, r ? r.t - 0.35 : L); return V3(s.x + nx * d, s.y + (s.floor ? 1.75 : 1.5), s.z + nz * d); }
function settle(e, now) {
  const s = e.ai.spot, b = e.body; b.pos.set(s.x, s.y, s.z); b.vel.set(0, 0, 0); e.yaw = s.yaw; e.setPose(s.pose); e.stuck = true; e.still = 1; const r = e.fig.root; r.position.copy(b.pos); r.rotation.y = e.yaw + Math.PI; for (let i = 0; i < 3; i++) e.fig.update(1, { frozen: true });
  const q = clamp(LV[G.lv].q + rand(-0.12, 0.12), 0.1, 1); e.ai.from = e.fig.snapshot(); e.ai.to = perfectPaint(e, viewFrom(s), G.online ? 0.75 : q); e.ai.state = 'paint'; e.ai.t = 0; if (now) { e.fig.applyColors(e.ai.to); e.ai.state = 'hidden'; e.ver++; e.dirty = true; }
}
function settleNow(e) { if (e.ai.state === 'paint') { e.fig.applyColors(e.ai.to); e.ai.state = 'hidden'; e.ver++; e.dirty = true; return; } if (e.ai.state === 'go') { const p = e.body.pos, w = nearWall(p, 0.6, 1.2); e.ai.spot = w ? { x: w.x + w.nx * 0.165 * K, y: p.y, z: w.z + w.nz * 0.165 * K, yaw: Math.atan2(-w.nx, -w.nz), pose: pick(WALLPOSE), nx: w.nx, nz: w.nz } : { x: p.x, y: p.y, z: p.z, yaw: e.yaw, pose: pick(FLOORPOSE), floor: true }; } settle(e, true); }
function follow(e, speed, dt) { // along the path; true when there
  const a = e.ai, p = e.body.pos, q = a.path[a.i]; if (!q) { walk(e, 0, 0, 0, dt); return true; } const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < 0.35) { a.i++; a.stuckT = 0; return a.i >= a.path.length; }
  walk(e, dx / d, dz / d, speed, dt, a.stuckT > 0.35); a.stuckT = (a.stuckT || 0) + (e.moving < speed * 0.3 ? dt : -dt * 2); if (a.stuckT < 0) a.stuckT = 0; if (a.stuckT > 1.6) { a.i++; a.stuckT = 0; } a.dir = Math.atan2(-dx, -dz); return false;
}
function botHider(e, dt) {
  const a = e.ai; a.t += dt; if (a.state === 'think') { a.wait -= dt; if (a.wait <= 0) brain(e); return; }
  if (a.state === 'go') { if (follow(e, a.run ? 5.6 : 4.8, dt)) settle(e); else e.yaw += turn(e.yaw, a.dir ?? e.yaw) * Math.min(1, dt * 9); if (G.state === 'hide' && G.t < 4 && a.state === 'go') { a.path = []; settleNow(e); } }
  else if (a.state === 'paint') { const T = G.t < 5 && G.state === 'hide' ? 1.2 : 3; e.fig.revealColors(a.from, a.to, Math.min(1, a.t / T)); if (a.t >= T) { e.fig.applyColors(a.to); a.state = 'hidden'; a.from = a.to = null; e.ver++; e.dirty = true; } }
}
function bolt(e) { if (!e.ai || e.ai.state !== 'hidden') return; e.stuck = false; e.setPose('stand'); const s = findSpot(e, e.body.pos, 26); e.ai = { state: 'go', run: true, spot: s, path: world.findPath(e.body.pos.x, e.body.pos.z, s.x, s.z) || [], i: 0, t: 0 }; play('eek'); feed(e.name + ' got scared and ran!'); }
const eyeOf = (e, o = V3()) => o.set(e.body.pos.x, e.body.pos.y + 1.42, e.body.pos.z);
function canSee(s, h, max = 28) { const a = eyeOf(s, V3()), b = h.center(V3()), d = a.distanceTo(b); if (d > max) return 0; const f = Math.atan2(-(b.x - a.x), -(b.z - a.z)); if (Math.abs(turn(s.yaw, f)) > 1.05 && d > 1.6) return 0; _d.subVectors(b, a).normalize(); const r = world.raycast(a, _d, d); return r && r.t < d - 0.5 ? 0 : d; }
function botSeeker(e, dt) {
  const a = e.ai; if (a.state === 'think') { a.wait -= dt; if (a.wait <= 0) brain(e); return; } if (G.state !== 'seek') return; a.t += dt; a.fireT -= dt;
  if (a.state === 'chase') {
    const h = a.target; if (!h || !h.hider) { a.state = 'roam'; a.path = []; return; } const d = canSee(e, h, 32), p = h.body.pos; a.lost = d ? 0 : (a.lost || 0) + dt; a.pathT = (a.pathT || 0) - dt; if (a.pathT <= 0) { a.pathT = 0.6; a.path = world.findPath(e.body.pos.x, e.body.pos.z, p.x, p.z) || []; a.i = a.path.length > 1 ? 1 : 0; }
    const D = Math.hypot(p.x - e.body.pos.x, p.z - e.body.pos.z); if (D > 5.5 || !d) follow(e, 5.5, dt); else walk(e, 0, 0, 0, dt); const f = Math.atan2(-(p.x - e.body.pos.x), -(p.z - e.body.pos.z)); e.yaw += turn(e.yaw, d ? f : (a.dir ?? f)) * Math.min(1, dt * 8);
    if (d && d < 13) { a.aim = (a.aim || 0) + dt; if (a.aim > 0.55 && a.fireT <= 0) { a.fireT = 1.1; const hit = Math.random() < LV[G.lv].hit * (h.moving > 1.5 ? 0.45 : 1), to = h.center(V3()); if (!hit) to.add(V3(rand(-0.9, 0.9), rand(-0.2, 0.9), rand(-0.9, 0.9))); fire(e, to); if (hit) { const c = pick(PAINTS); setTimeout(() => { if (G.state === 'seek') doTag(h, e); }, 160); a.state = 'roam'; a.path = []; a.sus.delete(h); void c; } } } else a.aim = 0;
    if (a.lost > 3.2) { a.state = 'roam'; a.path = [{ x: p.x, z: p.z }]; a.i = 0; a.sus.set(h, 0.35); } return;
  }
  if (a.hear) { a.path = world.findPath(e.body.pos.x, e.body.pos.z, a.hear.x, a.hear.z) || []; a.i = 0; a.hear = null; a.wait = 0; }
  if (a.wait > 0) { a.wait -= dt; walk(e, 0, 0, 0, dt); e.yaw += Math.sin(a.t * 1.7 + e.name.length) * dt * 1.5; return; }
  if (follow(e, 3.9, dt)) { a.wait = rand(0.6, 2); a.seen.push(e.body.pos.clone()); if (a.seen.length > 14) a.seen.shift(); let b = null, s = -1; for (let i = 0; i < 10; i++) { const q = world.randomPoint(); let m = 60; for (const v of a.seen) m = Math.min(m, Math.hypot(v.x - q.x, v.z - q.z)); m -= Math.hypot(q.x - e.body.pos.x, q.z - e.body.pos.z) * 0.35; if (m > s) { s = m; b = q; } } if (b) { a.path = world.findPath(e.body.pos.x, e.body.pos.z, b.x, b.z) || []; a.i = 0; } }
  else e.yaw += turn(e.yaw, (a.dir ?? e.yaw) + Math.sin(a.t * 1.3) * 0.75) * Math.min(1, dt * 5);
}
// one pair of eyes is checked at a time, so this never makes the game stutter
let pairI = 0, visT = 0;
function botEyes(dt) {
  visT -= dt; const S = G.ents.filter((e) => e.role === 'seeker' && e.ai && !e.remote), H = hiders(); if (!S.length || !H.length || G.state !== 'seek') return; for (const s of S) for (const [h, v] of s.ai.sus) s.ai.sus.set(h, Math.max(0, v - dt * 0.09));
  const step = Math.min(3, S.length * H.length); for (let n = 0; n < step; n++) {
    pairI = (pairI + 1) % (S.length * H.length); const s = S[pairI % S.length], h = H[(pairI / S.length) | 0]; if (!s || !h || s.ai.state === 'chase' || (h.mine && own('ghost'))) continue; const now = G.now, k = s.id + h.id, last = h.seenBy.get(k) || { t: now - 0.1 }, el = Math.min(0.5, now - last.t); last.t = now; h.seenBy.set(k, last); const d = canSee(s, h); if (!d) continue;
    const key = h.ver + '_' + Math.round(d / 2) + '_' + Math.round(Math.atan2(s.body.pos.x - h.body.pos.x, s.body.pos.z - h.body.pos.z) * 2.2); if (last.key !== key) { if (visT > 0) { if (last.key == null) continue; } else { visT = 0.22; const r = visibility(h, eyeOf(s, V3())); last.v = r.v * clamp(r.seen * 1.6, 0.15, 1); last.key = key; } }
    const v = (last.v ?? 0.1) + clamp(h.moving * 0.12, 0, 0.45), u = (s.ai.sus.get(h) || 0) + el * LV[G.lv].eye * Math.max(0, v - 0.012) * clamp(8 / d, 0.12, 3.2); s.ai.sus.set(h, u); if (u > 1) { s.ai.state = 'chase'; s.ai.target = h; s.ai.lost = 0; s.ai.pathT = 0; s.ai.aim = 0; if (h.mine) { play('spotted'); big('You were spotted!', 'Run or stay very still', 1500); } } else if (u > 0.45 && s.ai.wait <= 0 && !s.ai.look) { s.ai.look = now; s.ai.hear = h.body.pos.clone().lerp(s.body.pos, 0.35); if (h.mine) play('curious'); } else if (s.ai.look && now - s.ai.look > 5) s.ai.look = 0;
  }
}
function fire(e, to) { const a = eyeOf(e, V3()); a.y -= 0.12; a.x += -Math.sin(e.yaw) * 0.5; a.z += -Math.cos(e.yaw) * 0.5; FX.ball(a, to, pick(PAINTS)); const d = camera.position.distanceTo(a); if (d < 30) play('pop'); if (G.online && !e.remote) net.send('sh', { i: e.id, b: [to.x, to.y, to.z].map(r2) }); }
function doTag(h, by) { if (!h || !h.hider) return; if (G.online) net.send('tag', { i: h.id, by: by && by.id }); tag(h, by); }

const own = (k) => !G.online && !!(window.ADOwner && window.ADOwner.has(k)); // the owner's own powers, only against bots
// ------------------------------------------------------------ your own shots
const ray = new THREE.Raycaster(); let shotT = 0;
// a railing or a shop window in front does not save a hider, a real wall does
function meShoot() {
  if (G.state !== 'seek' || !G.me || G.me.role !== 'seeker' || shotT > 0) return; if (G.balls <= 0) { play('miss'); big('No balls left', 'They come back in a moment', 900); return; }
  shotT = 0.32; if (!own('balls')) G.balls--; drawBalls(); camera.getWorldDirection(_d); const o = camera.position.clone(), d = _d.clone(), w = world.raycast(o, d, 90), wt = w ? w.t : 90; ray.set(o, d); ray.near = 0.05; ray.far = 90; let hit = null;
  for (const h of hiders()) { const r = ray.intersectObjects(h.fig.meshes, false)[0]; if (r && (!hit || r.distance < hit.d) && (r.distance < wt + 0.4 || visibility(h, o).seen > 0.3)) hit = { d: r.distance, h, p: r.point }; } const to = hit ? hit.p : o.clone().addScaledVector(d, Math.min(wt, 60)); G.me.yaw = G.yaw; fire(G.me, to); play('splat');
  if (hit) { const h = hit.h; setTimeout(() => doTag(h, G.me), 120); } else { $('cross').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.7)' }, { transform: 'scale(1)' }], 180); for (const h of hiders()) if (h.ai && !h.remote && h.body.pos.distanceTo(to) < 1.7 && Math.random() < 0.5) { bolt(h); break; } }
}

// ------------------------------------------------------------ painting
const P = { tool: 'brush', prev: 'brush', rgb: [214, 92, 64], hsv: [0.03, 0.7, 0.84], size: 0.38, soft: 0.25, fill: 'all', undo: [], recent: store.get('recent', []), last: null, down: false, want: null, mx: 0, my: 0 };
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''), css = (c) => `rgb(${c.map(Math.round).join()})`, unhex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function hsv2rgb([h, s, v]) { const f = (n) => { const k = (n + h * 6) % 6; return 255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))); }; return [f(5), f(3), f(1)]; }
function rgb2hsv([r, g, b]) { r /= 255; g /= 255; b /= 255; const v = Math.max(r, g, b), c = v - Math.min(r, g, b), h = c ? (v === r ? (g - b) / c : v === g ? 2 + (b - r) / c : 4 + (r - g) / c) / 6 : P.hsv[0]; return [(h + 1) % 1, v ? c / v : 0, v]; }
const PAL = ['#f4f2ec', '#d2cfc6', '#a3a5a8', '#6e737b', '#3c4149', '#17191d', '#7a5638', '#a9793f', '#d8b98a', '#8c4a3a', '#a8553d', '#c8443c', '#e07a3c', '#e8b23a', '#f1dfa0', '#8fae3f', '#4f8a45', '#2f5f3c', '#3f8f86', '#7fb7c4', '#3d6f9c', '#24416b', '#6a4f8c', '#d8849c'];
function setColor(rgb, keepHsv) { P.rgb = rgb.map((v) => clamp(v, 0, 255)); if (!keepHsv) P.hsv = rgb2hsv(P.rgb); $('colNow').style.background = css(P.rgb); $('colHex').textContent = hex(P.rgb).toUpperCase(); drawSV(); const [h, s, v] = P.hsv; [...$('shades').children].forEach((b, i) => { const k = (i - 4) / 4, c = k < 0 ? hsv2rgb([h, Math.min(1, s * (1 - k * 0.25)), v * (1 + k * 0.62)]) : hsv2rgb([h, s * (1 - k * 0.62), v + (1 - v) * k * 0.85]); b.style.background = css(c); b._c = c; }); }
function remember() { const h = hex(P.rgb); P.recent = [h, ...P.recent.filter((x) => x !== h)].slice(0, 8); store.set('recent', P.recent); drawRecent(); }
function drawRecent() { $('recent').innerHTML = ''; for (let i = 0; i < 8; i++) { const h = P.recent[i], b = document.createElement('button'); if (h) { b.style.background = h; b.onclick = () => setColor(unhex(h)); b.setAttribute('aria-label', 'Recent ' + h); } else b.style.opacity = 0.35; $('recent').append(b); } }
function drawSV() { const c = $('sv'), g = c.getContext('2d'), [h, s, v] = P.hsv; g.fillStyle = css(hsv2rgb([h, 1, 1])); g.fillRect(0, 0, c.width, c.height); let q = g.createLinearGradient(0, 0, c.width, 0); q.addColorStop(0, '#fff'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, c.width, c.height); q = g.createLinearGradient(0, 0, 0, c.height); q.addColorStop(0, '#0000'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, c.width, c.height); g.beginPath(); g.arc(clamp(s * c.width, 6, c.width - 6), clamp((1 - v) * c.height, 6, c.height - 6), 6, 0, 7); g.lineWidth = 3; g.strokeStyle = v > 0.6 ? '#1d2026' : '#fff'; g.stroke(); const u = $('hue'), k = u.getContext('2d'), w = k.createLinearGradient(0, 0, u.width, 0); for (let i = 0; i <= 6; i++) w.addColorStop(i / 6, css(hsv2rgb([(i / 6) % 1, 0.85, 0.95]))); k.fillStyle = w; k.fillRect(0, 0, u.width, u.height); k.fillStyle = '#fff'; k.fillRect(h * u.width - 3, 0, 6, u.height); k.fillStyle = '#1d2026'; k.fillRect(h * u.width - 1, 0, 2, u.height); }
{ const drag = (el, f) => { el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); f(e); el.onpointermove = f; }); el.addEventListener('pointerup', () => { el.onpointermove = null; remember(); }); }, at = (el, e) => { const r = el.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)]; };
  drag($('sv'), (e) => { const [x, y] = at($('sv'), e); P.hsv = [P.hsv[0], x, 1 - y]; setColor(hsv2rgb(P.hsv), true); }); drag($('hue'), (e) => { P.hsv = [Math.min(0.999, at($('hue'), e)[0]), P.hsv[1], P.hsv[2]]; setColor(hsv2rgb(P.hsv), true); });
  for (let i = 0; i < 9; i++) { const b = document.createElement('button'); b.onclick = () => { const k = P.hsv.slice(); setColor(b._c); if (k[1] > 0.02) P.hsv[0] = k[0]; remember(); }; b.setAttribute('aria-label', 'Shade ' + (i + 1)); $('shades').append(b); } for (const h of PAL) { const b = document.createElement('button'); b.style.background = h; b.onclick = () => { setColor(unhex(h)); remember(); }; b.setAttribute('aria-label', h); $('pal').append(b); } }
const loupe = document.createElement('div'); loupe.style.cssText = 'position:fixed;z-index:15;pointer-events:none;border-radius:50%;display:none'; document.body.append(loupe);
const TIPS = { brush: 'Drag on your body to paint. Right mouse turns the view.', pick: 'Click anything to take its exact colour.', fill: 'Click your body to pour the colour on it.', erase: 'Drag to wipe paint off.' };
function setTool(t) { if (t === 'pick' && P.tool !== 'pick') P.prev = P.tool; P.tool = t; for (const b of document.querySelectorAll('[data-tool]')) b.classList.toggle('on', b.dataset.tool === t); $('paintTip').textContent = touch ? '' : TIPS[t]; }
function enterPaint() { if (!G.me || !G.me.hider || G.state === 'end' || G.painting) return; G.painting = true; document.body.classList.add('painting'); $('paint').classList.remove('hidden'); $('poses').classList.add('hidden'); unlock(); G.dist0 = G.dist; G.dist = 2.5; G.orbit = true; play('pop'); setTool(P.tool === 'pick' ? P.prev : P.tool); setColor(P.rgb, true); drawRecent(); }
function exitPaint() { if (!G.painting) return; G.painting = false; P.down = false; document.body.classList.remove('painting'); $('paint').classList.add('hidden'); loupe.style.display = 'none'; G.dist = G.dist0 || 3.4; canvas.style.cursor = ''; if (G.me) { G.me.ver++; G.me.dirty = true; } lock(); }
const rayAt = (x, y) => { ray.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera); ray.near = 0.02; ray.far = 40; return ray.intersectObjects(G.me.fig.meshes, false)[0]; }, brushR = () => 0.012 + 0.2 * P.size * P.size;
function keepUndo() { P.undo.push(G.me.fig.snapshot()); if (P.undo.length > 16) P.undo.shift(); } function undo() { const s = P.undo.pop(); if (s && G.me) { G.me.fig.restore(s); changed(); play('click'); } } function changed() { G.me.ver++; G.me.dirty = true; }
function dab(pt) { const f = G.me.fig, r = brushR(), a = P.last || pt, n = clamp(Math.ceil(a.distanceTo(pt) / (r * 0.4)), 1, 14); for (let i = 1; i <= n; i++) f.dab(_o.lerpVectors(a, pt, i / n), r, P.tool === 'erase' ? null : P.rgb, 1, 1 - P.soft * 0.95); P.last = pt.clone(); changed(); }
function paintDown(x, y, right, alt) {
  if (alt || P.tool === 'pick') { P.want = { x, y, set: true }; return 'pick'; } if (right) return 'orbit'; const h = rayAt(x, y); if (!h) return 'orbit';
  if (P.tool === 'fill') { keepUndo(); if (P.fill === 'all') G.me.fig.fillAll(P.rgb); else G.me.fig.fillGroup(h.object.userData.part, P.rgb); changed(); play('splat'); remember(); FX.splash(h.point, 10, C1.setRGB(...P.rgb.map((v) => v / 255), THREE.SRGBColorSpace).getHex(), 0.6); return 'done'; }
  keepUndo(); G.me.fig.prepareWorld(); P.last = null; dab(h.point); if (P.tool === 'brush') remember(); return 'stroke';
}
const px = new Uint8Array(4 * 9);
function readPick() { // right after the picture is drawn: the real colour on the screen
  const w = P.want; if (!w) return; P.want = null; const x = clamp(Math.floor(w.x * PR) - 1, 0, canvas.width - 3), y = clamp(canvas.height - Math.floor(w.y * PR) - 2, 0, canvas.height - 3); gl.readPixels(x, y, 3, 3, gl.RGBA, gl.UNSIGNED_BYTE, px); const c = [0, 1, 2].map((k) => { let s = 0; for (let i = 0; i < 9; i++) s += px[i * 4 + k]; return s / 9; });
  if (w.set) { setColor(c); remember(); play('dropper'); $('colTip').textContent = 'Exact colour taken from the map'; if (P.tool === 'pick') setTool(P.prev); } else { loupe.style.background = css(c); }
}
function meterTick() { if (!G.me || !G.me.hider || !stageReady) return; const c = camera.position.clone(); if (c.distanceTo(G.me.center(_o)) < 1.2) return; const b = Math.round(blendOf(visibility(G.me, c).v) * 100), el = $('meter'); G.blend = b; el.querySelector('s').style.width = b + '%'; el.querySelector('s').style.background = b > 74 ? '#2f8f5b' : b > 45 ? '#e8b23a' : '#c9443a'; el.querySelector('b').textContent = b + '%'; }

// ------------------------------------------------------------ keys, mouse, fingers
const key = {}; const locked = () => document.pointerLockElement === canvas; function lock() { if (!touch && !TEST && G.me && (G.state === 'hide' || G.state === 'seek') && !G.painting) canvas.requestPointerLock && canvas.requestPointerLock()?.catch?.(() => {}); } function unlock() { if (locked()) document.exitPointerLock(); }
const playing = () => G.state === 'hide' || G.state === 'seek', typing = () => /INPUT|TEXTAREA/.test(document.activeElement?.tagName) && document.activeElement.type !== 'range';
addEventListener('keydown', (e) => {
  if (typing() || !playing()) return; const c = e.code; if (['Space', 'Tab', 'AltLeft', 'ArrowUp', 'ArrowDown'].includes(c)) e.preventDefault(); if (e.repeat) return; key[c] = true; const m = G.me;
  if (G.painting) { if (c === 'KeyE' || c === 'Escape') exitPaint(); else if (c === 'Digit1') setTool('brush'); else if (c === 'Digit2') setTool('pick'); else if (c === 'Digit3') setTool('fill'); else if (c === 'Digit4') setTool('erase'); else if (c === 'KeyZ') undo(); else if (c === 'BracketLeft') $('size').value = (P.size = clamp(P.size - 0.08, 0.01, 1)) * 100; else if (c === 'BracketRight') $('size').value = (P.size = clamp(P.size + 0.08, 0.01, 1)) * 100; return; }
  if (c === 'KeyE') enterPaint(); else if (c === 'KeyQ') togglePoses(); else if (c === 'KeyR') doStick(); else if (c === 'KeyT') doWhistle(); else if (c === 'KeyF') callAll(); else if (/^Digit\d/.test(c) && !$('poses').classList.contains('hidden')) { const n = Object.keys(POSES)[(+c.slice(5) + 9) % 10]; if (n) choosePose(n); } void m;
});
addEventListener('keyup', (e) => { key[e.code] = false; }); addEventListener('blur', () => { for (const k in key) key[k] = false; });
function doStick() { const m = G.me; if (!m || !m.hider) return; const r = stick(m); if (r === null) big('No wall close enough', 'Walk up to a wall or a big object', 1100); else { play('pose'); if (r) big('Stuck to the wall', 'Space up, C down, R lets go', 1300); } }
function doWhistle() { const m = G.me; if (!m || !m.hider || G.state !== 'seek' || (G.myW || 0) > performance.now()) return; G.myW = performance.now() + 4000; whistle(m, true); if (G.online) net.send('wh', { i: m.id }); feed('You whistled'); }
function callAll() { if (!G.me || G.me.role !== 'seeker' || G.state !== 'seek') return; if (G.callT > 0) return big(`Wait ${Math.ceil(G.callT)} seconds`, '', 700); G.callT = 25; allWhistle(); if (G.online) net.send('call', {}); big('Listen!', '', 900); }
function togglePoses() { const p = $('poses'); if (!G.me || !G.me.hider) return; const h = p.classList.toggle('hidden'); if (h) lock(); else { unlock(); p.focus?.(); } }
function choosePose(n) { const m = G.me; if (!m || !m.hider) return; m.setPose(n); play('pose'); for (const b of $('poseList').children) b.classList.toggle('on', b.dataset.p === n); if (m.stuck) { const w = nearWall(m.body.pos, 0.3, 1.4); if (w) { const r = 0.165 * K; m.body.pos.x = w.x + w.nx * r; m.body.pos.z = w.z + w.nz * r; } } $('poses').classList.add('hidden'); lock(); }
for (const n in POSES) { const b = document.createElement('button'); b.textContent = POSES[n].label; b.dataset.p = n; b.onclick = () => choosePose(n); $('poseList').append(b); } $('poseList').firstChild.classList.add('on');
document.addEventListener('mousemove', (e) => { if (locked()) look(e.movementX, e.movementY); }); const look = (dx, dy) => { const s = (store.get('sens', 100) / 100) * 0.0023; G.yaw -= dx * s; G.pitch = clamp(G.pitch - dy * s, -1.35, 1.3); };
let drag = null; canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  if (!playing()) return; if (G.painting) { const what = paintDown(e.clientX, e.clientY, e.button === 2 || e.button === 1, e.altKey); canvas.setPointerCapture(e.pointerId); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, what }; return; }
  if (touch) { drag = drag || { id: e.pointerId, x: e.clientX, y: e.clientY, what: 'orbit' }; return; } $('poses').classList.add('hidden'); if (!locked() && !TEST) { lock(); return; } if (e.button === 0) { if (G.me.role === 'seeker') meShoot(); else if (G.me.found) nextView(); }
});
addEventListener('pointermove', (e) => { P.mx = e.clientX; P.my = e.clientY; if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; if (drag.what === 'orbit') look(dx * 2.1, dy * 2.1); else if (drag.what === 'stroke' && G.me) { const h = rayAt(e.clientX, e.clientY); if (h) dab(h.point); else P.last = null; } });
const up = (e) => { if (drag && drag.id === e.pointerId) drag = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
canvas.addEventListener('wheel', (e) => { if (playing()) G.dist = clamp(G.dist * (e.deltaY > 0 ? 1.12 : 0.89), 0.9, 8); }, { passive: true });
document.addEventListener('pointerlockchange', () => { if (!locked() && playing() && !G.painting && !TEST && $('poses').classList.contains('hidden') && !document.hidden && !touch) setTimeout(() => { if (!locked() && playing() && !G.painting && $('poses').classList.contains('hidden')) $('pause').classList.remove('hidden'); }, 120); });
$('pauseBtn').onclick = () => { unlock(); $('pause').classList.remove('hidden'); }; $('resumeBtn').onclick = () => { $('pause').classList.add('hidden'); lock(); }; $('quitBtn').onclick = () => { $('pause').classList.add('hidden'); toMenu(); }; $('sens').value = store.get('sens', 100); $('sens').oninput = (e) => store.set('sens', +e.target.value); $('vol').value = store.get('vol', 80); $('vol').oninput = (e) => { store.set('vol', +e.target.value); if (sound.sfx) sound.sfx.gain.value = vol(); };
for (const b of document.querySelectorAll('[data-tool]')) b.onclick = () => setTool(b.dataset.tool); $('undoBtn').onclick = undo; $('doneBtn').onclick = exitPaint; $('size').oninput = (e) => (P.size = e.target.value / 100); $('soft').oninput = (e) => (P.soft = e.target.value / 100);
function seg(id, v, f) { const s = $(id), set = (x) => { for (const b of s.children) b.classList.toggle('on', b.dataset.v === x); }; set(v); for (const b of s.children) b.onclick = () => { set(b.dataset.v); f(b.dataset.v); play('click'); }; } seg('segFill', P.fill, (v) => (P.fill = v));
const T = { x: 0, y: 0 }; if (touch) { const st = $('stick'), kn = st.firstElementChild; let id = null; st.addEventListener('pointerdown', (e) => { id = e.pointerId; st.setPointerCapture(id); mv(e); }); const mv = (e) => { if (e.pointerId !== id) return; const r = st.getBoundingClientRect(); let x = (e.clientX - r.left - 62) / 50, y = (e.clientY - r.top - 62) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } T.x = x; T.y = y; kn.style.transform = `translate(${x * 40}px,${y * 40}px)`; }; st.addEventListener('pointermove', mv); const en = () => { id = null; T.x = T.y = 0; kn.style.transform = ''; }; st.addEventListener('pointerup', en); st.addEventListener('pointercancel', en);
  for (const b of document.querySelectorAll('[data-t]')) b.addEventListener('pointerdown', (e) => { e.preventDefault(); const t = b.dataset.t; if (t === 'jump') { key.Space = true; setTimeout(() => (key.Space = false), 160); } else if (t === 'paint') enterPaint(); else if (t === 'pose') togglePoses(); else if (t === 'stick') doStick(); else if (t === 'whistle') G.me && G.me.role === 'seeker' ? callAll() : doWhistle(); else if (t === 'shoot') meShoot(); }); }
function nextView() { const L = G.ents.filter((e) => !e.found && e !== G.me); if (L.length) G.spec = L[(L.indexOf(G.spec) + 1) % L.length]; }

// ------------------------------------------------------------ every frame
function meTick(dt) {
  const m = G.me; if (!m) return; if (m.found) { if (!G.spec || G.spec.found) nextView(); return; } const wait = m.role === 'seeker' && G.state === 'hide' && !m.infected;
  let f = (key.KeyW || key.ArrowUp ? 1 : 0) - (key.KeyS || key.ArrowDown ? 1 : 0) - T.y, r = (key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0) + T.x; const L = Math.hypot(f, r); if (L > 1) { f /= L; r /= L; } if (wait || G.painting) f = r = 0;
  if (!G.painting) { const t = (key.KeyZ ? 1 : 0) - (key.KeyX ? 1 : 0); if (t && m.role === 'hider') { m.yaw += t * dt * 2.2; m.ver++; } }
  if (m.stuck) { const u = (key.Space ? 1 : 0) - (key.KeyC ? 1 : 0); if (u && !G.painting) { const y = m.body.pos.y + u * dt * 1.5; _o.set(m.body.pos.x, y + (u > 0 ? m.body.curHeight : 0.05), m.body.pos.z); _d.set(-m.wall.nx, 0, -m.wall.nz); if (y >= m.floor && y < m.floor + 3.4 && (u < 0 || world.raycast(_o, _d, 0.6))) m.body.pos.y = y; m.ver++; } if (L > 0.3 && !G.painting) m.stuck = false; }
  const run = key.ShiftLeft || key.ShiftRight || (touch && L > 0.92), sp = (m.role === 'seeker' ? (run ? 6.2 : 4.2) : run ? 5.8 : 3.9) * (own('speed') ? 1.8 : 1), sn = Math.sin(G.yaw), cs = Math.cos(G.yaw), wx = -sn * f + cs * r, wz = -cs * f - sn * r; if (L > 0.1 && !m.stuck && m.role === 'hider' && !m.fig.standing && !G.painting) choosePoseQuiet('stand');
  walk(m, wx, wz, sp, dt, key.Space && !G.painting && !wait); if (m.role === 'seeker') m.yaw = G.yaw; else if (L > 0.1 && !m.stuck && !G.painting) m.yaw += turn(m.yaw, Math.atan2(-wx, -wz)) * Math.min(1, dt * 11);
}
function choosePoseQuiet(n) { G.me.setPose(n); for (const b of $('poseList').children) b.classList.toggle('on', b.dataset.p === n); }
let camD = 3.4; const camP = V3(), foc = V3();
function camTick(dt) {
  if (G.state === 'menu') { const t = performance.now() / 1000, M = G.view || [0, 5, 20, 0]; camera.fov = 58; camera.updateProjectionMatrix(); const a = M[3] + Math.sin(t * 0.09) * 0.35; camera.position.set(M[0], M[1], M[2]); camera.rotation.set(-0.1 + Math.sin(t * 0.13) * 0.02, a, 0, 'YXZ'); return; }
  let e = G.me; if (G.state === 'end') { const S = G.show || []; e = S[Math.floor(G.t / 4.5) % Math.max(1, S.length)] || G.me; G.yaw = e.yaw + Math.PI + Math.sin(G.t * 0.35) * 0.5; G.pitch = -0.18; G.dist = 3.6 + Math.sin(G.t * 1.4) * 0.3; if (G.t % 4.5 > 1.6 && G.t % 4.5 < 1.75) e.fig.light.tint.value.set(0.35, 0.3, 0.05); } else if (e && e.found) e = G.spec || e; if (!e) return;
  const s = e.role === 'seeker', p = e.body.pos, h = s ? 1.5 : Math.max(0.42, e.body.curHeight * (G.painting ? 0.55 : 0.86)); foc.set(p.x, p.y + h, p.z); if (s && G.state !== 'end') { foc.x += Math.cos(G.yaw) * 0.42; foc.z -= Math.sin(G.yaw) * 0.42; const o = V3(p.x, p.y + h, p.z); if (!world.clear(o, foc)) foc.copy(o); }
  if (e !== G.me && G.state !== 'end' && s) { G.yaw += turn(G.yaw, e.yaw) * Math.min(1, dt * 4); } const cp = Math.cos(G.pitch), dir = _d.set(Math.sin(G.yaw) * cp, -Math.sin(G.pitch), Math.cos(G.yaw) * cp), want = s && G.state !== 'end' ? Math.min(G.dist, 2.5) : G.dist, r = world.raycast(foc, dir, want + 0.25), d = Math.max(0.35, r ? Math.min(want, r.t - 0.22) : want); camD = d < camD ? d : lerp(camD, d, Math.min(1, dt * 7)); if (G.hid && G.hid !== e && !G.hid.found) G.hid.fig.root.visible = true; G.hid = e; e.fig.root.visible = !e.found && camD > (s ? 1.05 : 0.6); camP.copy(foc).addScaledVector(dir, camD); camera.position.copy(camP); camera.rotation.set(G.pitch, G.yaw, 0, 'YXZ'); const fv = s ? 70 : 62; if (Math.abs(camera.fov - fv) > 0.1) { camera.fov = fv; camera.updateProjectionMatrix(); }
}
let last = performance.now(), litI = 0, litT = 0, mT = 0, chT = 0, fN = 0, fT = 0, good = 0;
function frame(now) {
  requestAnimationFrame(frame); step(Math.min(0.05, (now - last) / 1000)); last = now;
  fN++; if (now - fT > 1000) { const f = (fN * 1000) / (now - fT); fN = 0; fT = now; if (!TEST && !document.hidden && stageReady && f > 5) { if (f < 50 && PR > 0.7) { PR = Math.max(0.7, PR * 0.87); good = 0; renderer.setPixelRatio(PR); resize(); } else if (f > 58 && PR < PRMAX && ++good > 6) { PR = Math.min(PRMAX, PR * 1.1); good = 0; renderer.setPixelRatio(PR); resize(); } } G.fps = f; }
}
function step(dt) {
  G.now += dt;
  if (playing()) {
    G.t -= dt; if (G.state === 'seek') G.T += dt; if (shotT > 0) shotT -= dt; G.callT = Math.max(0, G.callT - dt); if (G.me.role === 'seeker' && G.balls < 8) { G.ballT += dt; if (G.ballT > 4) { G.ballT = 0; G.balls++; drawBalls(); } }
    meTick(dt); for (const e of G.ents) if (e.ai && !e.remote && !e.found) (e.role === 'hider' ? botHider : botSeeker)(e, dt); if (G.online) net.tick(dt);
    if (G.state === 'hide') { if (G.t <= 0 && (!G.online || net.host || G.t < -4)) beginSeek(); if (G.me.role === 'seeker') $('blindN').textContent = Math.max(0, Math.ceil(G.t)); } else { G.whistleT -= dt; if (G.whistleT <= 0) { G.whistleT = 40; if (!G.online || net.host) { allWhistle(); if (G.online) net.send('call', { a: 1 }); feed('Everyone whistles!'); } } if (G.t <= 0 && (!G.online || net.host)) finish('hiders'); }
    if (!touch && !TEST) $('clickHint').classList.toggle('hidden', locked() || G.painting || !$('poses').classList.contains('hidden') || !$('pause').classList.contains('hidden') || !$('blind').classList.contains('hidden'));
    const s = Math.max(0, Math.ceil(G.t)), ck = $('clock'), tx = mmss(s); if (ck.textContent !== tx) { ck.textContent = tx; ck.classList.toggle('low', s <= 10); if (s <= 5 && s > 0) play('tick'); $('count').textContent = `${hiders().length} hiding`; }
  } else if (G.state === 'end') G.t += dt;
  if (G.me && G.me.role === 'seeker' && playing() && own('xray')) for (const h of hiders()) h.fig.light.tint.value.set(0.45, 0.32, 0);
  for (const e of G.ents) e.tick(dt); FX.tick(dt); world.update(dt); camTick(dt); camera.updateMatrixWorld();
  if (stageReady) {
    botEyes(dt); litT -= dt; if (litT <= 0 && G.ents.length) { litT = 0.07; const e = G.ents[litI++ % G.ents.length]; if (!e.found && (!e.lit || (e.litAt && e.litAt.distanceToSquared(e.body.pos) > 0.6))) lightOf(e); } mT -= dt; if (mT <= 0 && playing()) { mT = G.painting ? 0.45 : 0.9; meterTick(); }
    chT -= dt; if (chT <= 0) { chT = 0.25; for (const c of chunks) c.o.visible = c.c.distanceTo(camera.position) - c.r < 34; }
  }
  if (G.painting) { const f = (innerHeight / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), over = document.elementFromPoint(P.mx, P.my) === canvas, pk = P.tool === 'pick' || key.AltLeft; if (over && !touch) { const R = pk ? 23 : P.tool === 'fill' ? 9 : Math.max(3, (brushR() * f) / Math.max(0.3, camD)); loupe.style.display = 'block'; loupe.style.width = loupe.style.height = R * 2 + 'px'; loupe.style.left = P.mx - R + (pk ? 34 : 0) + 'px'; loupe.style.top = P.my - R - (pk ? 34 : 0) + 'px'; loupe.style.border = pk ? '4px solid #fff' : '2px solid #fff'; loupe.style.boxShadow = '0 0 0 1px #0008'; if (pk) { if (!P.want) P.want = { x: P.mx, y: P.my }; } else loupe.style.background = P.tool === 'fill' ? css(P.rgb) : 'transparent'; canvas.style.cursor = pk ? 'crosshair' : 'none'; } else loupe.style.display = 'none'; }
  if (!window.__C.quiet || P.want) renderer.render(scene, camera); readPick();
}
window.__C.step = step;

// ------------------------------------------------------------ playing with real people. One player (the one who came first) keeps the clock and moves the bots
const r2 = (v) => Math.round(v * 100) / 100, cleanN = (s) => String(s || 'Player').replace(/[<>&"]/g, '').slice(0, 18);
const guest = 'Guest ' + ((Math.random() * 900 + 100) | 0); function myName() { const n = Hub.name(); return n && n !== 'YOU' ? n : guest; }
const net = {
  room: null, dir: null, peers: new Map(), id: ((Hub.me && Hub.me.id) || 'g') + '-' + Math.random().toString(36).slice(2, 7), pub: false, code: '', st: 'wait', cd: 0, sendT: 0, helloT: 0,
  get host() { return this.order()[0]?.i === this.id; }, order() { return [...this.peers.values()].sort((a, b) => a.t0 - b.t0 || (a.i < b.i ? -1 : 1)); },
  send(ev, d) { if (this.room) this.room.send(ev, d); },
  async join(code, pub) {
    this.leave(true); this.code = code; this.pub = pub; this.st = 'wait'; this.cd = 0; this.t0 = Date.now(); this.peers.set(this.id, { i: this.id, n: myName(), t0: this.t0, at: Infinity }); const R = (this.room = new Room(code)); const on = (ev, f) => R.on(ev, (d) => { if (d) f(d); });
    on('hi', (d) => { const old = this.peers.get(d.i); if (d.i === this.id) return; this.peers.set(d.i, { i: d.i, n: cleanN(d.n), t0: +d.t0 || 0, at: performance.now() }); if (!old) { this.hello(); if (this.host) this.lobby(); play('join'); roomUi(); } });
    on('bye', (d) => this.gone(d.i)); on('lob', (d) => { if (this.host) return; this.map = d.m; this.rule = d.r; this.st2 = d.st; this.cd = d.cd; this.pub = !!d.pub; roomUi(); }); on('start', (d) => this.onStart(d)); on('ph', () => { if (G.online && G.state === 'hide') beginSeek(); }); on('end', (d) => { if (G.online && playing()) finish(d.win === 'hiders' ? 'hiders' : 'seekers'); });
    on('s', (d) => { for (const q of d.l || []) { const e = this.ent(q.i); if (!e || !e.remote) continue; if (!e.net) e.body.pos.set(q.x, q.y, q.z); e.net = q; if (q.p && POSES[q.p] && q.p !== e.pose) e.setPose(q.p); e.stuck = !!q.k; } }); on('pt', (d) => { const e = this.ent(d.i); if (e && e.remote && typeof d.d === 'string' && /^data:image\/(webp|png|jpeg);base64,/.test(d.d) && d.d.length < 240000) e.fig.applyImage(d.d).then(() => e.ver++); });
    on('tag', (d) => { const h = this.ent(d.i); if (h) tag(h, this.ent(d.by)); }); on('sh', (d) => { const e = this.ent(d.i); if (e && d.b) { fire(e, V3(...d.b)); for (const h of hiders()) if (h.ai && !h.remote && h.body.pos.distanceTo(_o.set(...d.b)) < 1.7 && Math.random() < 0.4) { bolt(h); break; } } }); on('wh', (d) => { const e = this.ent(d.i); if (e) whistle(e, true); }); on('call', () => allWhistle());
    on('_status', (s) => { if (s === 'lost') msg('The connection was lost.'); }); const ok = await R.connect(); if (this.room !== R) return false; if (!ok) { this.leave(true); return false; } this.hello(); roomUi(); return true;
  },
  hello() { this.send('hi', { i: this.id, n: myName(), t0: this.t0 }); }, lobby() { this.send('lob', { m: G.pick, r: G.rule, st: this.st, cd: Math.ceil(this.cd), pub: this.pub }); }, ent(i) { return G.ents.find((e) => e.id === i); },
  gone(i) { if (!this.peers.delete(i)) return; play('leave'); const e = this.ent(i); if (e && G.online && playing()) { feed(e.name + ' left'); e.drop(); G.ents.splice(G.ents.indexOf(e), 1); if (!hiders().length) finish('seekers'); else if (!seekers().length) finish('hiders'); if (this.host) for (const b of G.ents) if (b.bot && b.remote) { b.remote = false; if (b.role === 'seeker') brain(b); else b.ai = { state: 'hidden', spot: b.body.pos.clone(), t: 0 }; } } roomUi(); },
  leave(quiet) { if (this.room) { this.send('bye', { i: this.id }); const R = this.room; setTimeout(() => R.close(), 200); this.room = null; } if (this.dir) { this.dir.close(); this.dir = null; } this.peers.clear(); if (!quiet) roomUi(); },
  async quick() {
    const D = (this.dirL = new Room('DIR')), open = new Map(); D.on('open', (d) => { if (d && /^[A-Z]{4}$/.test(d.c)) open.set(d.c, d); }); msg('Looking for an open room…'); if (!(await D.connect())) { D.close(); return msg('Could not connect. Check the internet and try again.'); } await new Promise((r) => setTimeout(r, 3400)); const L = [...open.values()].filter((d) => d.n < 12).sort((a, b) => (a.st === 'wait' ? 0 : 1) - (b.st === 'wait' ? 0 : 1) || b.n - a.n);
    if (L.length) { D.close(); msg(''); return this.join(L[0].c, true).then((k) => k || msg('Could not join. Try again.')); } const ok = await this.join(newCode(), true); if (!ok) { D.close(); return msg('Could not connect. Try again.'); } this.dir = D; this.cd = 20; msg(''); roomUi();
  },
  start() { // host: who is what, and where
    const P0 = this.order().slice(0, 12), n = Math.max(P0.length, 8), names = NAMES.filter((x) => !P0.some((p) => p.n === x)).sort(() => Math.random() - 0.5), list = P0.map((p) => ({ i: p.i, n: p.n })); while (list.length < n) list.push({ i: 'b' + list.length + Math.random().toString(36).slice(2, 5), n: names.pop(), b: 1 }); const S = Math.max(1, Math.round(n / 6)), o = [...list].sort((a, b) => (a.b || 0) - (b.b || 0) || Math.random() - 0.5), real = P0.length; const cand = real > 1 ? o.slice(0, real).sort(() => Math.random() - 0.5) : o.sort(() => Math.random() - 0.5); for (let k = 0; k < S; k++) (cand[k] || o[k]).r = 's';
    const go = () => { const L = list.map((q, k) => { const s = spawnAt(k, n); return { ...q, x: r2(s.x), y: r2(s.y), z: r2(s.z) }; }), d = { m: G.pick, r: G.rule, l: L, t: RULES[G.rule].hide }; this.send('start', d); this.onStart(d, true); }; this.st = 'play'; this.lobby(); loadMap(G.pick); ready().then(go);
  },
  async onStart(d, mineHost) {
    if (!MAPS[d.m] || !Array.isArray(d.l)) return; const t0 = performance.now(); this.st = 'play'; G.online = true; G.rule = RULES[d.r] ? d.r : 'classic'; clearRound(); loadMap(d.m); showScreen('hud'); await ready(); if (!this.room) return;
    for (const q of d.l) { const me = q.i === this.id; G.ents.push(new Ent({ id: q.i, name: cleanN(q.n), role: q.r === 's' ? 'seeker' : 'hider', bot: !!q.b, mine: me, remote: !me && !(q.b && this.host), x: +q.x || 0, y: +q.y || 0, z: +q.z || 0 })); } G.me = G.ents.find((e) => e.mine); if (!G.me) { G.online = false; clearRound(); toRoom(); return msg('A round is running. You join the next one.'); } G.mode = G.me.role === 'seeker' ? 'seek' : 'hide'; begin(Math.max(8, (+d.t || 60) - (mineHost ? 0 : (performance.now() - t0) / 1000)));
  },
  phase() { if (this.host) this.send('ph', {}); },
  tick(dt) { // send what moved, about 7 times a second
    this.sendT -= dt; if (this.sendT > 0) return; this.sendT = 0.14; const L = []; for (const e of G.ents) { if (e.remote || e.found) continue; const p = e.body.pos, k = [r2(p.x), r2(p.y), r2(p.z), Math.round(e.yaw * 20), e.pose, e.stuck].join(), now = performance.now(); if (k !== e.sent || now - (e.sentT || 0) > 3000) { e.sent = k; e.sentT = now; L.push({ i: e.id, x: r2(p.x), y: r2(p.y), z: r2(p.z), r: r2(e.yaw), p: e.pose, k: e.stuck ? 1 : 0 }); } } if (L.length) this.send('s', { l: L });
    for (const e of G.ents) if (!e.remote && e.dirty && e.role === 'hider' && !P.down && !drag && performance.now() - (e.ptT || 0) > (e.mine ? 1300 : 0)) { e.dirty = false; e.ptT = performance.now(); this.send('pt', { i: e.id, d: e.fig.paintImage(0.85) }); break; }
  },
  slow() { // twice a second, also in the room
    if (!this.room) return; this.helloT = (this.helloT || 0) + 1; if (this.helloT % 6 === 0) this.hello(); const now = performance.now(); for (const p of [...this.peers.values()]) if (p.i !== this.id && now - p.at > 13000) this.gone(p.i);
    if (this.host) { if (this.helloT % 3 === 0) this.lobby(); if (this.pub && !this.dir && !this.dirBusy) { this.dirBusy = true; const D = new Room('DIR'); D.connect().then((ok) => { this.dirBusy = false; if (ok && this.room) this.dir = D; else D.close(); }); } if (this.dir && this.helloT % 4 === 0) this.dir.send('open', { c: this.code, n: this.peers.size, st: this.st });
      if (this.pub && this.st === 'wait' && !$('online').classList.contains('hidden')) { this.cd = (this.cd || 20) - 0.5; if (this.cd <= 0) { this.cd = 20; this.start(); } roomUi(); } } else if (this.cd > 0) { this.cd -= 0.5; roomUi(); }
  },
};
setInterval(() => net.slow(), 500); addEventListener('pagehide', () => net.leave(true));
const msg = (t) => { $('onMsg').textContent = t; };
function roomUi() {
  const inn = !!net.room; $('onA').classList.toggle('hidden', inn); $('onB').classList.toggle('hidden', !inn); if (!inn) return; $('roomKind').textContent = net.pub ? 'Open room' : 'Room code'; $('roomCode').textContent = net.code; $('roster').innerHTML = ''; for (const p of net.order()) { const s = document.createElement('span'); s.textContent = p.n; if (p.i === net.id) s.className = 'me'; $('roster').append(s); }
  const h = net.host, M = LIST.find((m) => m.id === (h ? G.pick : net.map)) || LIST[0]; $('startBtn').classList.toggle('hidden', !h); $('hostPick').classList.toggle('hidden', !h); if (h) { $('mapSel').value = G.pick; $('ruleSel').value = G.rule; } $('roomTip').textContent = `${M.name}, ${{ classic: 'Classic', infect: 'Infection', rush: 'Paint Rush' }[h ? G.rule : net.rule] || 'Classic'}. ` + (net.pub && net.cd > 0 && (h || net.st2 === 'wait') ? `Starts in ${Math.ceil(net.cd)} seconds, bots fill the empty places.` : h ? 'Press Start when everyone is here. Bots fill up to 8 players.' : 'Waiting for the first player to start.');
}
function toRoom() { showScreen('menu'); $('online').classList.remove('hidden'); net.st = 'wait'; net.cd = 20; if (net.host) net.lobby(); roomUi(); }

// ------------------------------------------------------------ menu
const VIEWS = { town: [9.5, 3.4, 12.5, 0.72], village: [6, 4.2, 22, 0.25], docks: [4, 5, 24, 0.2], station: [3, 2.6, 9, 0.5], playground: [6, 4.5, 22, 0.25], construction: [6, 4.5, 23, 0.25], crossroads: [4, 4, 24, 0.15], graveyard: [5, 4, 23, 0.2] };
function showScreen(s) { document.body.classList.toggle('inround', s === 'hud'); G.state = s === 'menu' ? 'menu' : G.state; $('menu').classList.toggle('hidden', s !== 'menu'); $('hud').classList.toggle('hidden', s !== 'hud'); $('end').classList.add('hidden'); $('pause').classList.add('hidden'); $('online').classList.add('hidden'); $('touch').classList.toggle('hidden', !(touch && s === 'hud')); }
function toMenu() { const on = G.online; G.online = false; if (on) net.leave(true); exitPaint(); clearRound(); unlock(); document.body.classList.remove('seeking'); showScreen('menu'); menuScene(); }
async function menuScene() { G.view = VIEWS[G.pick]; loadMap(G.pick); await ready(); if (G.state !== 'menu' || G.map !== G.pick) return; clearRound(); const v = G.view, a = v[3], ps = ['cheer', 'point', 'lean', 'sit', 'star']; for (let i = 0; i < 5; i++) { const d = 6.2 + (i % 3) * 1.7, s = 0.6 + i * 1.25, x = v[0] - Math.sin(a) * d + Math.cos(a) * s, z = v[2] - Math.cos(a) * d - Math.sin(a) * s; if (!world.walkable(x, z)) continue; const e = new Ent({ name: '', role: 'hider', x, y: groundY(x, z), z, yaw: a + Math.PI + rand(-0.5, 0.5) }); e.setPose(ps[i]); G.ents.push(e); if (i % 2) { e.fig.update(1); e.fig.root.position.copy(e.body.pos); e.fig.root.rotation.y = e.yaw + Math.PI; e.fig.applyColors(perfectPaint(e, V3(v[0], v[1], v[2]), 0.95)); } } }
for (const m of LIST) { const b = document.createElement('button'); b.dataset.m = m.id; b.innerHTML = `<img src="chameleon/img/${m.id}.jpg?v=1" alt="" loading="lazy"><b>${m.name}</b><span>${m.tip}</span>`; b.classList.toggle('on', m.id === G.pick); b.onclick = () => { G.pick = m.id; store.set('map', m.id); for (const x of $('maps').children) x.classList.toggle('on', x === b); play('click'); menuScene(); }; $('maps').append(b); }
for (const m of LIST) $('mapSel').add(new Option(m.name, m.id)); $('mapSel').onchange = (e) => { [...$('maps').children].find((b) => b.dataset.m === e.target.value)?.click(); if (net.host) net.lobby(); roomUi(); }; $('ruleSel').onchange = (e) => { [...$('segRule').children].find((b) => b.dataset.v === e.target.value)?.click(); if (net.host) net.lobby(); roomUi(); };
seg('segRule', G.rule, (v) => { G.rule = v; store.set('rule', v); $('ruleTip').textContent = RULES[v].tip; }); $('ruleTip').textContent = RULES[G.rule].tip; seg('segBot', G.lv, (v) => { G.lv = v; store.set('lv', v); });
for (const b of document.querySelectorAll('[data-play]')) b.onclick = () => { play('click'); if (b.dataset.play === 'online') { $('online').classList.remove('hidden'); msg(''); roomUi(); } else { if (net.room) net.leave(true); startSolo(b.dataset.play); } };
for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('.ov').classList.add('hidden'); $('howBtn').onclick = () => $('how').classList.remove('hidden');
$('againBtn').onclick = () => { $('end').classList.add('hidden'); if (G.online) { G.online = false; clearRound(); toRoom(); menuScene(); } else startSolo(G.mode); }; $('menuBtn').onclick = toMenu;
$('quickBtn').onclick = async () => { $('quickBtn').disabled = true; await net.quick(); $('quickBtn').disabled = false; }; $('makeBtn').onclick = async () => { msg('Opening a room…'); msg((await net.join(newCode(), false)) ? '' : 'Could not connect. Try again.'); }; const joinCode = async (c) => { c = cleanCode(c); if (c.length !== 4) return msg('A code has 4 letters.'); msg('Joining…'); msg((await net.join(c, false)) ? '' : 'Could not join. Try again.'); };
$('joinBtn').onclick = () => joinCode($('codeIn').value); $('codeIn').onkeydown = (e) => { if (e.key === 'Enter') joinCode(e.target.value); }; $('leaveBtn').onclick = () => { net.leave(); msg(''); }; $('startBtn').onclick = () => { if (net.host && net.st === 'wait') net.start(); }; $('copyBtn').onclick = async () => { const u = location.origin + location.pathname + '?room=' + net.code; try { await navigator.clipboard.writeText(u); $('copyBtn').textContent = 'Copied'; } catch { prompt('Copy this link', u); } setTimeout(() => ($('copyBtn').textContent = 'Copy invite'), 1500); };
Hub.keys().then(showKeys); setColor(P.rgb, true); menuScene(); { const c = new URLSearchParams(location.search).get('room'); if (c) { $('online').classList.remove('hidden'); joinCode(c); } }
window.__C.net = net; window.__C.startSolo = startSolo; window.__C.P = P; window.__C.enterPaint = enterPaint; window.__C.exitPaint = exitPaint; window.__C.beginSeek = beginSeek; window.__C.meShoot = meShoot; window.__C.paintDown = paintDown; window.__C.stick = doStick; window.__C.choosePose = choosePose; window.__C.finish = finish; window.__C.settleNow = settleNow; window.__C.findSpot = findSpot; window.__C.eyeOf = eyeOf; window.__C.key = key;
if (!TEST || location.search.includes('live')) requestAnimationFrame(frame);
