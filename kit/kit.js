// The shared 3D kit of the smaller AD games: light, sky, your own avatar as a light figure, trees and houses, chunky particles, phone sticks and sounds.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { tex, sky, clouds, Merge, noise, std } from '../sports/scenes.js';
import { Snd } from '../sports/sound.js';
import { miniFigure, lookOf } from '../js/character.js';
import { randomAvatar, resolveAvatar } from '../js/avatar.js';
import { Equip, outfitById } from '../js/catalog.js';
import { Hub } from '../hubkit.js';
export { THREE, RoundedBoxGeometry, tex, sky, clouds, Merge, noise, std, Snd, Hub };
export const $ = (i) => document.getElementById(i), PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a), pick = (l) => l[Math.floor(Math.random() * l.length)], damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const seeded = (s) => { const f = () => ((s = (s * 16807) % 2147483647) / 2147483647); f.r = (a, b) => a + f() * (b - a); f.pick = (l) => l[Math.floor(f() * l.length)]; return f; };
export const touch = matchMedia('(pointer:coarse)').matches, busy = () => !!document.getElementById('adSplash');

export function stage(o = {}) {
  const canvas = $('c'); let r; try { r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: !!o.alpha }); } catch { document.body.insertAdjacentHTML('beforeend', '<div class="k-no">This browser cannot show 3D.</div>'); throw new Error('no webgl'); }
  const pr = Math.min(devicePixelRatio || 1, touch ? 1.6 : 2); r.setPixelRatio(pr); r.shadowMap.enabled = o.shadow !== false; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = o.exposure || 0.95; if (o.auto !== false && !/still/.test(location.search)) Hub.autoRes(r, pr);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(o.fov || 40, 1, 0.1, o.far || 600); scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = o.env ?? 0.35;
  const S = { r, scene, cam, canvas, W: 1, H: 1, onSize: null, t: 0, shake: 0 };
  S.fit = () => { S.W = innerWidth; S.H = innerHeight; r.setSize(S.W, S.H, false); cam.aspect = S.W / S.H; cam.fov = S.H > S.W ? (o.fovTall || (o.fov || 40) * 1.35) : o.fov || 40; cam.updateProjectionMatrix(); S.onSize && S.onSize(S.W, S.H); }; addEventListener('resize', S.fit); S.fit();
  // light: one sun with a soft shadow that can follow the player
  S.light = (l = {}) => { const h = new THREE.HemisphereLight(l.skyC ?? 0xdcecff, l.groundC ?? 0x8a8064, l.hemi ?? 1.1), d = new THREE.DirectionalLight(l.sunC ?? 0xfff0d6, l.sun ?? 2.5), R = l.range || 20, off = V3(...(l.dir || [9, 18, 7])); d.castShadow = true; d.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048); Object.assign(d.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 90 }); d.shadow.bias = -0.0005; d.shadow.normalBias = 0.035; d.shadow.radius = 3; scene.add(h, d, d.target); S.sun = d; S.hemi = h; S.follow = (x, z, y = 0) => { d.target.position.set(x, y, z); d.position.set(x + off.x, y + off.y, z + off.z); }; S.follow(0, 0); return d; };
  const ray = new THREE.Raycaster(), pl = new THREE.Plane(V3(0, 1, 0), 0), out = V3(0, 0, 0), nd = new THREE.Vector2();
  S.ground = (px, py, y = 0) => { nd.set((px / S.W) * 2 - 1, -(py / S.H) * 2 + 1); ray.setFromCamera(nd, cam); pl.constant = -y; return ray.ray.intersectPlane(pl, out) || out; };
  S.ray = (px, py) => { nd.set((px / S.W) * 2 - 1, -(py / S.H) * 2 + 1); ray.setFromCamera(nd, cam); return ray; };
  const p = V3(0, 0, 0); S.screen = (x, y, z) => { p.set(x, y, z).project(cam); return [(p.x + 1) * S.W / 2, (1 - p.y) * S.H / 2, p.z < 1]; };
  // the game loop: step(dt, t) moves things, then the picture is drawn; ?still lets a test drive it by hand
  S.run = (step) => { let l = 0; S.tick = (dt) => { S.t += dt; step(dt, S.t); if (S.shake > 0.001) { cam.position.x += rnd(-1, 1) * S.shake; cam.position.y += rnd(-1, 1) * S.shake; S.shake *= Math.exp(-dt * 9); } r.render(scene, cam); }; window.__K = S; if (/still/.test(location.search)) { S.tick(0.016); return; } const f = (n) => { const dt = Math.min(0.045, (n - l) / 1000 || 0.016); l = n; if (!document.hidden) S.tick(dt); requestAnimationFrame(f); }; requestAnimationFrame(f); };
  return S;
}

// ---- people: the same avatars as in Rift Rush, with legs and arms that move
export const lookData = () => ({ av: Equip.avatar, outfit: Equip.outfit }); const myLook = () => { try { return lookOf({ av: Equip.avatar, outfit: Equip.outfit }); } catch { return lookOf({ outfit: 'o_default' }); } };
export class Fig {
  constructor(look = 'bot', o = {}) {
    let av; try { av = look === 'me' ? myLook() : look === 'bot' ? resolveAvatar(randomAvatar(), null) : typeof look === 'object' ? lookOf(look) : lookOf({ outfit: look }); } catch { av = lookOf({ outfit: 'o_default' }); }
    const g = miniFigure(av), P = (x, y) => { const q = new THREE.Group(); q.position.set(x, y, 0); g.add(q); return q; }; this.root = new THREE.Group(); this.body = g; this.root.add(g); const near = (a, b) => Math.abs(a - b) < 0.02, L = [...g.children]; this.arms = {}; this.legs = {};
    for (const s of [1, -1]) { const a = P(s * 0.62, 1.62), h = P(s * 0.195, 0.86), k = new THREE.Group(); k.position.set(0, -0.43, 0); h.add(k); for (const m of L) { const { x, y } = m.position; if (near(x, s * 0.62) && near(y, 1.37)) { a.attach(m); m.rotation.z = 0; } else if (near(x, s * 0.195) && near(y, 0.6)) h.attach(m); else if (near(x, s * 0.195) && near(y, 0.27)) k.attach(m); } this.arms[s] = a; this.legs[s] = { h, k }; } this.head = L.find((m) => near(m.position.x, 0) && m.position.y > 1.7 && m.isMesh) || new THREE.Group();
    this.root.traverse((m) => { if (m.isMesh) { m.castShadow = o.shadow !== false; m.receiveShadow = false; } }); this.root.scale.setScalar(o.scale || 1); this.ph = Math.random() * 6; this.k = 0; this.pose = null; this.hold = null; this.cheer = 0;
  }
  // new colours for the top (a) and the trousers (b); the folds of the cloth stay
  tint(a, b) { const C = {}, mk = (m, c) => { const k = m.uuid + c; if (C[k]) return C[k]; const q = m.clone(); q.map = null; q.vertexColors = false; q.color.setHex(c); if (q.emissive) q.emissive.setHex(0); return (C[k] = q); }; this.root.updateMatrixWorld(true); const o = this.root.getWorldPosition(V3(0, 0, 0)).y; this.root.traverse((m) => { if (!m.isMesh || m.userData.gh) return; const w = m.getWorldPosition(V3(0, 0, 0)), y = (w.y - o) / this.root.scale.y, x = Math.abs(this.root.worldToLocal(w).x), c = y > 1.0 && y < 1.7 ? a : y > 0.1 && y < 1 && x < 0.45 ? b : null; if (c == null) return; m.material = Array.isArray(m.material) ? m.material.map((q) => mk(q, c)) : mk(m.material, c); }); }
  give(mesh, o = {}) { if (this.gun) this.gun.removeFromParent(); this.gun = mesh; if (!mesh) return; const a = this.arms[1]; mesh.position.set(o.x ?? -0.06, o.y ?? -0.68, o.z ?? 0.02); mesh.rotation.set(o.rx ?? -PI / 2, 0, 0); mesh.traverse((m) => { if (m.isMesh) m.castShadow = true; }); a.add(mesh); }
  // speed in metres a second; pose: 'aim', 'carry', 'sit', 'drive', 'fall', 'cheer'
  update(dt, speed = 0, pose = null) {
    const run = Math.min(1, speed / 5); this.k = damp(this.k, run, 12, dt); this.ph += dt * (5 + speed * 1.35) * (this.k > 0.02 ? 1 : 0); const s = Math.sin(this.ph), c = Math.cos(this.ph), k = this.k, R = this.arms[1].rotation, A = this.arms[-1].rotation, m = (r, x, z = 0, y = 0) => { r.x = damp(r.x, x, 18, dt); r.z = damp(r.z, z, 18, dt); r.y = damp(r.y, y, 18, dt); };
    let lr = s * 0.85 * k, ll = -s * 0.85 * k, kr = Math.max(0, -c) * 1.1 * k, kl = Math.max(0, c) * 1.1 * k, by = Math.abs(c) * 0.07 * k, lean = -0.1 * k; const idle = Math.sin(performance.now() / 700 + this.ph) * 0.03;
    if (pose === 'aim') { m(R, 1.5, -0.12, 0); m(A, 1.42, 0.55, 0); } else if (pose === 'carry') { m(R, 1.35, -0.1); m(A, 1.35, 0.1); } else if (pose === 'drive') { m(R, 1.15, -0.25); m(A, 1.15, 0.25); lr = ll = 1.45; kr = kl = 0.9; by = 0; lean = 0; } else if (pose === 'sit') { m(R, 0.7, -0.1); m(A, 0.7, 0.1); lr = ll = 1.5; kr = kl = 1.4; } else if (pose === 'fall') { m(R, 2.7, 0.35 + s * 0.1); m(A, 2.7, -0.35); lr = 0.5; ll = -0.3; kr = 0.5; kl = 0.9; } else if (pose === 'cheer') { const q = Math.sin(performance.now() / 90); m(R, 2.9 + q * 0.2, 0.2); m(A, 2.9 - q * 0.2, -0.2); by = Math.abs(q) * 0.25; } else { m(R, -s * 0.8 * k, 0.12 + idle); m(A, s * 0.8 * k, -0.12 - idle); }
    this.legs[1].h.rotation.x = lr; this.legs[-1].h.rotation.x = ll; this.legs[1].k.rotation.x = -kr; this.legs[-1].k.rotation.x = -kl; this.body.position.y = by; this.body.rotation.x = lean;
  }
  face(dx, dz, k = 1) { const y = Math.atan2(-dx, -dz); let d = y - this.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); this.root.rotation.y += d * k; }
  ghost(col) { const m = new THREE.MeshBasicMaterial({ color: col, depthFunc: THREE.GreaterDepth, depthWrite: false, fog: false }); const L = []; this.root.traverse((q) => { if (q.isMesh && !q.userData.gh) L.push(q); }); for (const q of L) { const g = new THREE.Mesh(q.geometry, m); g.userData.gh = 1; g.renderOrder = 1; q.renderOrder = 2; g.castShadow = false; q.add(g); } }
}

// makes a figure see-through (the owner's invisible power) and solid again
export const seeThrough = (root, on) => { if (!!root.userData.st === !!on) return; root.userData.st = !!on; root.traverse((m) => { if (!m.isMesh) return; if (on) { m.userData.mt = m.material; const f = (q) => { const c = q.clone(); c.transparent = true; c.opacity = 0.3; c.depthWrite = false; return c; }; m.material = Array.isArray(m.material) ? m.material.map(f) : f(m.material); } else if (m.userData.mt) { m.material = m.userData.mt; delete m.userData.mt; } }); };

// ---- chunky particles, one draw call
export class Bits {
  constructor(scene, n = 420) { this.m = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 1, 0.16), std({ roughness: 0.7 }), n); this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.m.frustumCulled = false; this.m.castShadow = false; this.l = Array.from({ length: n }, () => ({ t: 0 })); this.i = 0; this.M = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.s = V3(0, 0, 0); this.p = V3(0, 0, 0); this.c = new THREE.Color(); for (let i = 0; i < n; i++) { this.m.setMatrixAt(i, this.M.makeScale(0, 0, 0)); this.m.setColorAt(i, this.c.set(0xffffff)); } scene.add(this.m); this.glow = new THREE.InstancedMesh(this.m.geometry, new THREE.MeshBasicMaterial({ toneMapped: false }), 120); }
  add(x, y, z, o = {}) { const k = this.i++ % this.l.length, p = this.l[k]; Object.assign(p, { x, y, z, vx: rnd(-1, 1) * (o.v ?? 3), vy: rnd(0.2, 1) * (o.up ?? 4), vz: rnd(-1, 1) * (o.v ?? 3), t: o.life ?? 0.7, T: o.life ?? 0.7, s: (o.size ?? 0.14) * rnd(0.6, 1.2), g: o.g ?? 14, f: o.floor ?? 0, r: rnd(0, 6), w: rnd(-9, 9), d: o.drag ?? 0.6 }); this.m.setColorAt(k, this.c.set(Array.isArray(o.c) ? pick(o.c) : o.c ?? 0xffffff)); this.m.instanceColor.needsUpdate = true; return p; }
  burst(n, x, y, z, o) { for (let i = 0; i < n; i++) this.add(x, y, z, o); }
  update(dt) { this.l.forEach((p, i) => { if (p.t <= 0) { if (p.on) { p.on = 0; this.m.setMatrixAt(i, this.M.makeScale(0, 0, 0)); } return; } p.on = 1; p.t -= dt; p.vy -= p.g * dt; const d = Math.exp(-p.d * dt); p.vx *= d; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.f + p.s * 0.5 && p.vy < 0) { p.y = p.f + p.s * 0.5; p.vy *= -0.35; p.vx *= 0.6; p.vz *= 0.6; p.w *= 0.5; } p.r += p.w * dt; const s = p.s * Math.min(1, p.t / (p.T * 0.4)); this.q.setFromEuler(this.e.set(p.r, p.r * 0.7, 0)); this.m.setMatrixAt(i, this.M.compose(this.p.set(p.x, p.y, p.z), this.q, this.s.set(s, s, s))); }); this.m.instanceMatrix.needsUpdate = true; }
}

// ---- props, all into one Merge. R is a seeded random
export const prop = {
  tree(M, x, z, R, s = 1, cols = [0x4f8f3a, 0x5d9e42, 0x447f34]) { const h = s * R.r(1.5, 2.1); M.cyl(0.13 * s, 0.22 * s, h, 0x7a5637, x, h / 2, z, 0, R() * 3, 0, 7); const c = R.pick(cols); for (const [dx, dy, dz, q] of [[0, 0.55, 0, 1.15], [0.55, 0.15, 0.2, 0.8], [-0.5, 0.1, 0.35, 0.78], [0.05, 0.05, -0.6, 0.8]]) M.add(new THREE.IcosahedronGeometry(q * s, 1), c, x + dx * s, h + dy * s + 0.35 * s, z + dz * s, R() * 3, R() * 3, 0); },
  pine(M, x, z, R, s = 1, cols = [0x2f7048, 0x37794c, 0x296540], snow = false) { const c = R.pick(cols); M.cyl(0.14 * s, 0.2 * s, 0.9 * s, 0x6f4d33, x, 0.45 * s, z, 0, 0, 0, 7); for (let i = 0; i < 3; i++) M.add(new THREE.ConeGeometry((1.25 - i * 0.3) * s, 1.35 * s, 8), snow && i === 2 ? 0xeef4fa : c, x, (1.35 + i * 0.78) * s, z, 0, R() * 3, 0); },
  rock(M, x, z, R, s = 1, col = 0x8f9599) { M.add(new THREE.DodecahedronGeometry(s, 0), col, x, s * 0.42, z, R() * 3, R() * 3, R() * 3); if (R() < 0.6) M.add(new THREE.DodecahedronGeometry(s * 0.5, 0), col, x + s * 0.95, s * 0.2, z + s * 0.4, R() * 3, R() * 3, 0); },
  bush(M, x, z, R, s = 1, c = 0x4c8c3c) { M.add(new THREE.IcosahedronGeometry(0.6 * s, 1), c, x, 0.35 * s, z, R() * 3).add(new THREE.IcosahedronGeometry(0.44 * s, 1), c, x + 0.5 * s, 0.26 * s, z + 0.15 * s, R() * 3); },
  crate(M, x, z, s = 1, y = 0, c = 0xb98549, ry = 0) { M.rbox(s, s, s, 0.05 * s, c, x, y + s / 2, z, 0, ry, 0); const e = 0x8d6032; for (const k of [-1, 1]) { M.box(s * 1.03, s * 0.14, s * 1.03, e, x, y + s / 2 + k * s * 0.43, z, 0, ry, 0); } M.box(s * 1.02, s * 0.12, s * 0.5, e, x, y + s / 2, z, 0, ry, 0); },
  barrel(M, x, z, c = 0xc8443a, s = 1) { M.cyl(0.42 * s, 0.42 * s, 1.1 * s, c, x, 0.55 * s, z, 0, 0, 0, 16).cyl(0.45 * s, 0.45 * s, 0.08 * s, 0xe9e4d8, x, 0.3 * s, z, 0, 0, 0, 16).cyl(0.45 * s, 0.45 * s, 0.08 * s, 0xe9e4d8, x, 0.8 * s, z, 0, 0, 0, 16); },
  // a small house on a w by d floor: walls, stone foot, gable roof, door, windows and a chimney
  house(M, x, z, w, d, h, wall, roof, R, o = {}) {
    M.box(w, h, d, wall, x, h / 2, z).box(w + 0.16, 0.45, d + 0.16, o.foot ?? 0x9a978f, x, 0.22, z); const lx = w >= d, L = (lx ? w : d) + 0.7, S = (lx ? d : w), rise = S * 0.42, sl = Math.hypot(S / 2 + 0.35, rise * (S / 2 + 0.35) / (S / 2)), a = Math.atan2(rise, S / 2);
    const tri = new THREE.Shape(); tri.moveTo(-S / 2, 0); tri.lineTo(S / 2, 0); tri.lineTo(0, rise); const g = new THREE.ExtrudeGeometry(tri, { depth: (lx ? w : d) - 0.02, bevelEnabled: false }); g.translate(0, 0, -((lx ? w : d) - 0.02) / 2); M.add(g, wall, x, h, z, 0, lx ? PI / 2 : 0, 0);
    for (const s of [-1, 1]) { const off = (S / 2 + 0.35) / 2, y = h + rise - Math.tan(a) * off + 0.1; if (lx) M.box(L, 0.2, sl, roof, x, y, z + s * off, s * a, 0, 0); else M.box(sl, 0.2, L, roof, x + s * off, y, z, 0, 0, -s * a); } M.box(lx ? L : 0.34, 0.2, lx ? 0.34 : L, o.ridge ?? 0x5b3b2c, x, h + rise + 0.14, z);
    const tm = 0xf4efe2, dc = o.door ?? 0x7b4a2c, gl = 0x3f6f8f; M.box(1.15, 2.0, 0.12, tm, x, 1.0, z + d / 2 + 0.03).box(0.92, 1.86, 0.14, dc, x, 0.93, z + d / 2 + 0.05); for (const s of [-1, 1]) if (w > 4) M.box(1.05, 1.0, 0.1, tm, x + s * w * 0.31, h * 0.55, z + d / 2 + 0.03).box(0.86, 0.8, 0.12, gl, x + s * w * 0.31, h * 0.55, z + d / 2 + 0.05); for (const s of [-1, 1]) if (d > 3.4) M.box(0.1, 1.0, 1.05, tm, x + s * (w / 2 + 0.03), h * 0.55, z).box(0.12, 0.8, 0.86, gl, x + s * (w / 2 + 0.05), h * 0.55, z);
    if (o.chimney !== false && R() < 0.75) M.box(0.6, 1.5, 0.6, 0x9b5a45, x + w * 0.27, h + rise * 0.7 + 0.35, z - d * 0.16).box(0.74, 0.16, 0.74, 0xd8d2c4, x + w * 0.27, h + rise * 0.7 + 1.1, z - d * 0.16);
  },
  fence(M, x0, z0, x1, z1, c = 0xf1ece0) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 1.6)), a = -Math.atan2(z1 - z0, x1 - x0); for (let i = 0; i <= n; i++) M.box(0.14, 1.05, 0.14, c, x0 + (x1 - x0) * i / n, 0.52, z0 + (z1 - z0) * i / n, 0, a, 0); for (const y of [0.42, 0.82]) M.box(l, 0.12, 0.07, c, (x0 + x1) / 2, y, (z0 + z1) / 2, 0, a, 0); },
};
// a soft round shadow under things that fly
let bt; export const blob = (r = 0.6, op = 0.34) => { bt ||= tex(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: bt, transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -PI / 2; m.renderOrder = 1; return m; };

// ---- phone sticks: touch the left half to move, the right half to aim (or a plain list of buttons)
export function sticks(o = {}) {
  const st = { l: { x: 0, y: 0, on: false }, r: { x: 0, y: 0, on: false } }; if (!touch) return st; const el = document.createElement('div'); el.className = 'k-sticks'; el.innerHTML = '<i class="l"><b></b></i>' + (o.right === false ? '' : '<i class="r"><b></b></i>'); document.body.append(el); const id = {};
  const set = (k, e, end) => { const q = st[k], box = el.querySelector('.' + k), kn = box.firstChild; if (end) { q.x = q.y = 0; q.on = false; kn.style.transform = ''; box.classList.remove('on'); return; } const c = box.getBoundingClientRect(), dx = e.clientX - c.left - c.width / 2, dy = e.clientY - c.top - c.height / 2, l = Math.hypot(dx, dy) || 1, m = Math.min(1, l / 46); q.x = dx / l * m; q.y = dy / l * m; q.on = true; box.classList.add('on'); kn.style.transform = `translate(${q.x * 40}px,${q.y * 40}px)`; };
  const cv = $('c'); cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; const k = e.clientX < innerWidth / 2 || o.right === false ? 'l' : 'r'; if (o.right === false && e.clientX > innerWidth * 0.6) return; if (Object.values(id).includes(k)) return; id[e.pointerId] = k; set(k, e); }); addEventListener('pointermove', (e) => id[e.pointerId] && set(id[e.pointerId], e)); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (id[e.pointerId]) { set(id[e.pointerId], e, true); delete id[e.pointerId]; } }); return st;
}
export const btn = (txt, cls, down, up) => { const b = document.createElement('button'); b.className = 'k-tb ' + (cls || ''); b.innerHTML = txt; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); b.classList.add('dn'); down && down(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { b.classList.remove('dn'); up && up(); }); document.body.append(b); return b; };

// ---- the frame around a game: numbers on top, a short word, the end card, sound on and off
export const UI = {
  set(id, v) { const e = $(id); if (e && e.textContent !== String(v)) e.textContent = v; },
  pop(id) { const e = $(id); if (!e) return; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); },
  say(t, sub = '') { let e = $('kBig'); if (!e) { e = document.createElement('div'); e.id = 'kBig'; document.body.append(e); } e.innerHTML = `${t}${sub ? `<small>${sub}</small>` : ''}`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); },
  float(S, x, y, z, t, cls = '') { const [a, b, ok] = S.screen(x, y, z); if (!ok) return; const e = document.createElement('b'); e.className = 'k-fl ' + cls; e.textContent = t; e.style.left = a + 'px'; e.style.top = b + 'px'; document.body.append(e); setTimeout(() => e.remove(), 900); },
  over(title, line, rows = [], again) { const o = $('over'); o.innerHTML = `<div class="card"><h2>${title}</h2><p>${line}</p>${rows.length ? `<div class="k-rows">${rows.map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>` : ''}<div class="k-act"><button class="main" id="again">Play again</button><a class="alt" href="./">All games</a></div></div>`; o.classList.remove('hidden'); $('again').onclick = () => { o.classList.add('hidden'); again(); }; setTimeout(() => $('again') && $('again').focus({ preventScroll: true }), 60); },
  closed() { const o = $('over'); return !o || o.classList.contains('hidden'); },
};
{ const m = $('mute'), K = 'ad_kit_mute'; let off = false; try { off = localStorage.getItem(K) === '1'; } catch {} const show = () => { if (m) { m.textContent = off ? 'Sound off' : 'Sound on'; m.setAttribute('aria-pressed', String(!off)); } }; show(); if (m) m.onclick = () => { off = !off; try { localStorage.setItem(K, off ? '1' : '0'); } catch {} Snd.mute(off); show(); }; const go = () => { Snd.init(); Snd.mute(off); }; addEventListener('pointerdown', go); addEventListener('keydown', go); }
// on a phone a row of choices shows only the chosen one; a tap opens the rest
addEventListener('click', (e) => { const g = e.target.closest && e.target.closest('.k-seg'), small = matchMedia('(max-width:760px),(max-height:480px)').matches; document.querySelectorAll('.k-seg.open').forEach((q) => q !== g && q.classList.remove('open')); if (!g || !small) return; if (!g.classList.contains('open')) { g.classList.add('open'); e.stopPropagation(); e.preventDefault(); } else setTimeout(() => g.classList.remove('open'), 0); }, true);

// a picture of one 3D thing for the store, on its own small stage; f(item) gives the object, o: { yaw, pitch, fill, lift }
let pr; export function photo(obj, w = 360, h = 270, o = {}) {
  if (!pr) { const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(26, 1, 0.01, 200), k = new THREE.DirectionalLight(0xfff2dc, 2.6), b = new THREE.DirectionalLight(0xcfe2ff, 0.9); k.position.set(3, 5, 6); b.position.set(-5, 2, -4); s.add(new THREE.HemisphereLight(0xffffff, 0x8f95a3, 1.5), k, b); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.45; pr = { r, s, c }; }
  const { r, s, c } = pr, g = new THREE.Group(); g.add(obj); g.rotation.set(o.pitch || 0, o.yaw || 0, o.roll || 0, 'ZXY'); s.add(g); g.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(g), m = bx.getCenter(V3(0, 0, 0)), z = bx.getSize(V3(0, 0, 0)); r.setSize(w, h, false); c.aspect = w / h; const t = Math.tan(c.fov * PI / 360), d = Math.max(z.y / 2 / t, z.x / 2 / t / c.aspect) / (o.fill || 0.86) + z.z / 2; c.position.set(m.x, m.y + d * 0.04, m.z + d); c.lookAt(m); c.updateProjectionMatrix(); r.render(s, c); s.remove(g); return r.domElement.toDataURL('image/png');
}
export const storePics = (f) => { const go = () => window.ADStore && window.ADStore.pics(f); if (window.ADStore) go(); else addEventListener('ad-store-ready', go, { once: true }); };
