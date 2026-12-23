// 3D-rendered tab icons made from simple meshes + the game's own weapons
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { makeWeaponMesh, wrapMaterial } from './weapons.js';
import { wrapById } from './catalog.js';
import { TEXW, texReady } from './texmodels.js';
import { miniFigure, lookOf } from './character.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.1, ...o });
function basket() {
  const g = new THREE.Group(), m = std(0xe8312e), d = std(0xb31d1b);
  const add = (w, h, d2, x, y, z, mat = m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d2), mat); b.position.set(x, y, z); g.add(b); };
  add(1.4, 0.12, 0.9, 0, -0.45, 0, d);
  for (const z of [-0.45, 0.45]) for (let i = 0; i < 5; i++) add(0.1, 0.8, 0.08, -0.6 + i * 0.3, -0.05, z);
  for (const x of [-0.7, 0.7]) for (let i = 0; i < 3; i++) add(0.08, 0.8, 0.1, x, -0.05, -0.3 + i * 0.3);
  for (const z of [-0.45, 0.45]) add(1.45, 0.12, 0.1, 0, 0.35, z, d);
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 8, 24, Math.PI), std(0x222222)); h.position.y = 0.35; g.add(h);
  g.rotation.set(0.35, -0.5, 0);
  return g;
}
function cloth(color) {
  const geo = new THREE.PlaneGeometry(1.6, 1.1, 20, 12), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin(x * 3) * 0.12 + Math.cos(y * 2.5) * 0.06); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, std(color, { side: THREE.DoubleSide, roughness: 0.6 }));
  m.rotation.set(-0.7, 0.3, 0.25);
  return m;
}
function key() {
  const g = new THREE.Group(), m = std(0xffcf1f, { metalness: 0.6, roughness: 0.3 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.12, 12, 28), m); ring.position.x = -0.55; g.add(ring);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.18, 0.18), m); shaft.position.x = 0.2; g.add(shaft);
  for (const x of [0.45, 0.65]) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.18), m); t.position.set(x, -0.2, 0); g.add(t); }
  g.rotation.set(0.3, 0.3, 0.45);
  return g;
}
function bolt() {
  const s = new THREE.Shape([[0.1, 1], [-0.45, -0.1], [-0.05, -0.1], [-0.25, -1], [0.45, 0.2], [0.05, 0.2], [0.3, 1]].map(([x, y]) => new THREE.Vector2(x, y)));
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04 }), std(0xffd23f, { emissive: 0x553300 }));
  m.rotation.set(0.2, -0.4, 0);
  return m;
}
function dude() {
  const g = new THREE.Group();
  const b = (w, h, d, c, x, y, z, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(c)); m.position.set(x, y, z); m.rotation.z = rz; g.add(m); };
  b(0.5, 0.5, 0.5, 0xf5cd30, 0, 1.25, 0); b(0.8, 0.8, 0.4, 0x2f7fe0, 0, 0.6, 0); b(0.35, 0.8, 0.35, 0x34b04a, -0.2, -0.2, 0); b(0.35, 0.8, 0.35, 0x34b04a, 0.2, -0.2, 0);
  b(0.3, 0.75, 0.3, 0xf5cd30, -0.65, 1.0, 0, -2.4); b(0.3, 0.75, 0.3, 0xf5cd30, 0.65, 1.0, 0, 2.4);
  g.rotation.y = -0.4;
  return g;
}
function gun(k, wrapId, ry = -0.35, skin = null) {
  const g = makeWeaponMesh(k, { material: wrapMaterial(wrapById(wrapId)), skin, light: true });
  const w = new THREE.Group(); w.add(g);
  g.rotation.set(0, Math.PI / 2 - 0.55, 0);
  w.rotation.set(0.15, 0, 0.62);
  return w;
}
function skins() { const g = new THREE.Group(); const a = gun('rifle', 'w_ice'), b = gun('rifle', 'w_rose'); b.position.set(0.05, -0.16, 0.2); g.add(a, b); return g; }

const box = (g, w, h, d, c, x, y, z, o) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(c, o)); m.position.set(x, y, z); g.add(m); return m; };
const cyl = (g, r0, r1, h, c, x, y, z, n = 24, o) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, n), std(c, o)); m.position.set(x, y, z); g.add(m); return m; };
const slab = (pts, d, c, o) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), std(c, o)); return m; };
const GOLD = { metalness: 0.65, roughness: 0.28 };
function arenaI() { const g = new THREE.Group(); cyl(g, 1.0, 0.8, 0.5, 0xd9dee8, 0, 0, 0, 32); cyl(g, 0.86, 0.7, 0.52, 0x3f9b46, 0, 0.02, 0, 32); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; box(g, 0.12, 0.62, 0.12, 0x8d96a8, Math.cos(a) * 0.96, 0.05, Math.sin(a) * 0.96); } box(g, 0.9, 0.03, 0.05, 0xffffff, 0, 0.3, 0); for (const x of [-0.95, 0.95]) { cyl(g, 0.03, 0.03, 0.9, 0xc9ced8, x, 0.6, 0); box(g, 0.34, 0.2, 0.03, 0xe6252b, x + 0.18, 0.95, 0); } g.rotation.set(0.5, 0.4, 0); return g; }
function duelI() { const g = new THREE.Group(), a = gun('pistol', 'w_rose'), b = gun('pistol', 'w_ice'); b.scale.x = -1; a.position.x = -0.12; b.position.set(0.12, 0, 0.15); g.add(a, b); return g; }
function giftI() { const g = new THREE.Group(); box(g, 1.1, 0.8, 1.1, 0xe6252b, 0, 0, 0); box(g, 1.24, 0.26, 1.24, 0xf0393e, 0, 0.5, 0); box(g, 0.26, 1.1, 1.27, 0xffd43a, 0, 0.1, 0); box(g, 1.27, 1.1, 0.26, 0xffd43a, 0, 0.1, 0); for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.08, 10, 20), std(0xffd43a)); t.position.set(0.22 * s, 0.82, 0); t.rotation.z = 0.5 * s; g.add(t); } g.rotation.set(0.35, 0.55, 0); return g; }
function cupI() { const g = new THREE.Group(); const L = new THREE.Mesh(new THREE.LatheGeometry([[0.0, -0.1], [0.12, -0.08], [0.16, 0.1], [0.42, 0.35], [0.55, 0.95], [0.5, 0.98], [0.36, 0.42], [0, 0.3]].map(([x, y]) => new THREE.Vector2(x, y)), 28), std(0xffc21f, { ...GOLD, side: THREE.DoubleSide })); g.add(L); for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 10, 20), std(0xffc21f, GOLD)); t.position.set(0.58 * s, 0.62, 0); g.add(t); } cyl(g, 0.1, 0.14, 0.3, 0xffc21f, 0, -0.2, 0, 16, GOLD); cyl(g, 0.38, 0.42, 0.24, 0x3a2a1c, 0, -0.44, 0, 24); g.rotation.set(0.2, 0.3, 0.08); return g; }
function pairI() { const g = new THREE.Group(); for (const [x, z, c, s] of [[-0.42, -0.35, 0x2f7fe0, 0.9], [0.32, 0.2, 0xe6252b, 1]]) { const q = new THREE.Group(); box(q, 0.62, 0.62, 0.62, 0xf2c79a, 0, 0.62, 0); box(q, 0.68, 0.24, 0.68, 0x4a3022, 0, 0.92, 0); for (const e of [-0.14, 0.14]) box(q, 0.07, 0.13, 0.03, 0x1b1822, e, 0.62, 0.32); box(q, 1.0, 0.62, 0.55, c, 0, -0.02, 0); q.position.set(x, 0, z); q.scale.setScalar(s); g.add(q); } g.rotation.set(0.12, 0.25, 0); return g; }
function shieldI() { const g = new THREE.Group(), P = [[0, 1], [0.8, 0.72], [0.74, -0.1], [0, -1], [-0.74, -0.1], [-0.8, 0.72]]; g.add(slab(P, 0.16, 0xdfe4ee, { metalness: 0.5, roughness: 0.3 })); const i = slab(P.map(([x, y]) => [x * 0.8, y * 0.8]), 0.1, 0x2f62c4); i.position.z = 0.14; g.add(i); const st = slab([...Array(10)].map((_, k) => { const a = Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 0.16 : 0.38; return [Math.cos(a) * r, Math.sin(a) * r]; }), 0.08, 0xffc21f, GOLD); st.position.z = 0.26; g.add(st); g.rotation.set(0.05, -0.45, 0.08); return g; }
function ticketI() { const g = new THREE.Group(), h = []; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (i / 8) * Math.PI; h.push([-0.95 + Math.cos(a) * 0.17, Math.sin(a) * 0.17]); } const P = [[-0.95, -0.5], ...h, [-0.95, 0.5], [0.95, 0.5], ...h.map(([x, y]) => [-x, -y]), [0.95, -0.5]]; g.add(slab(P, 0.1, 0xffb52a)); for (let i = 0; i < 4; i++) box(g, 0.05, 0.12, 0.04, 0x8a5300, 0.35, 0.33 - i * 0.22, 0.17); const st = slab([...Array(10)].map((_, k) => { const a = Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 0.12 : 0.28; return [Math.cos(a) * r - 0.25, Math.sin(a) * r]; }), 0.04, 0xffffff); st.position.z = 0.15; g.add(st); g.rotation.set(-0.15, -0.4, 0.3); return g; }
function padI() { const g = new THREE.Group(); const P = [[-0.75, 0.42], [0.75, 0.42], [1.0, -0.35], [0.82, -0.62], [0.4, -0.18], [-0.4, -0.18], [-0.82, -0.62], [-1.0, -0.35]]; g.add(slab(P, 0.26, 0x3b404d)); box(g, 0.36, 0.11, 0.08, 0xe9ecf3, -0.45, 0.14, 0.33); box(g, 0.11, 0.36, 0.08, 0xe9ecf3, -0.45, 0.14, 0.33); for (const [x, y, c] of [[0.45, 0.28, 0xffc21f], [0.45, 0.0, 0x4fce3a], [0.31, 0.14, 0x2f8cff], [0.59, 0.14, 0xe6252b]]) { const b = cyl(g, 0.075, 0.075, 0.1, c, x, y, 0.33, 16); b.rotation.x = Math.PI / 2; } g.rotation.set(-0.3, -0.35, 0.1); return g; }
function gearI() { const g = new THREE.Group(), P = []; for (let i = 0; i < 32; i++) { const a = (i / 32) * 6.2832, r = i % 4 < 2 ? 0.95 : 0.7; P.push([Math.cos(a) * r, Math.sin(a) * r]); } g.add(slab(P, 0.26, 0xaeb6c6, { metalness: 0.55, roughness: 0.35 })); const h = cyl(g, 0.34, 0.34, 0.42, 0x2b2f3a, 0, 0, 0.13, 24); h.rotation.x = Math.PI / 2; g.rotation.set(-0.2, -0.5, 0.2); return g; }
function crownI() { const g = new THREE.Group(); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832, m = box(g, 0.42, i % 2 ? 0.5 : 0.85, 0.1, 0xffc21f, Math.sin(a) * 0.62, i % 2 ? 0 : 0.17, Math.cos(a) * 0.62, GOLD); m.rotation.y = a; } cyl(g, 0.7, 0.7, 0.18, 0xe0a010, 0, -0.26, 0, 24, GOLD); g.rotation.set(0.3, 0.3, 0); return g; }

const MAKERS = {
  n_plaza: arenaI, n_play: duelI, n_loadout: () => gun('rifle', 'w_gold'), n_shop: basket, n_gift: giftI, n_quests: cupI, n_friends: pairI, n_clan: shieldI, n_codes: ticketI, n_games: padI, n_gear: gearI, n_admin: crownI, n_avatar: dude,
  home: basket, daily: () => cloth(0x2a8cff), weapons: () => gun('rifle', 'w_none'), wraps: skins, outfits: () => gun('rpg', 'w_rose'),
  emotes: dude, wrapsx: () => cloth(0xc04cff), auras: bolt, finishers: bolt, keys: key, more: () => gun('sniper', 'w_gold'),
};
export function renderTabIcons() {
  const out = {};
  let r;
  try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch { return out; }
  r.setSize(128, 128, false);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  try { scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; } catch {}
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8890a0, 3.2));
  const d = new THREE.DirectionalLight(0xffffff, 3.2); d.position.set(2, 3, 4); scene.add(d);
  const d2 = new THREE.DirectionalLight(0xffffff, 1.6); d2.position.set(-3, 1, 2); scene.add(d2);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 50);
  for (const k in MAKERS) {
    const obj = MAKERS[k]();
    scene.add(obj);
    frameObject(cam, obj, new THREE.Vector3(0, 0.12, 1), 1.04);
    r.render(scene, cam);
    out[k] = r.domElement.toDataURL();
    scene.remove(obj);
  }
  r.dispose();
  return out;
}

// picture of a charm: the avatar of the player it belongs to
export function charmThumb(look) {
  weaponThumb('knife'); // makes sure the little picture studio exists
  if (!tr) return '';
  const ck = 'charm|' + JSON.stringify(look || 0);
  if (thumbCache[ck]) return thumbCache[ck];
  const obj = miniFigure(lookOf(look));
  obj.rotation.y = Math.PI * 0.86;
  tr.scene.add(obj);
  frameObject(tr.cam, obj, _c8.set(0, 0.08, 1), 1.02);
  tr.r.render(tr.scene, tr.cam);
  tr.scene.remove(obj);
  return (thumbCache[ck] = tr.r.domElement.toDataURL());
}

// head and shoulders of an avatar, for round pictures in the chat
export function headThumb(look) {
  weaponThumb('knife'); if (!tr) return ''; const ck = 'head|' + JSON.stringify(look || 0); if (thumbCache[ck]) return thumbCache[ck];
  const obj = miniFigure(lookOf(look)); obj.rotation.y = Math.PI * 0.89; tr.scene.add(obj); const a = tr.cam.aspect, w = tr.r.domElement.width, h = tr.r.domElement.height; const d = 0.74 / Math.tan((tr.cam.fov * Math.PI) / 360); tr.cam.position.set(0, 1.86, d); tr.cam.lookAt(0, 1.78, 0); tr.r.render(tr.scene, tr.cam); tr.scene.remove(obj);
  const c = document.createElement('canvas'), n = Math.min(w, h); c.width = c.height = 128; c.getContext('2d').drawImage(tr.r.domElement, (w - n) / 2, (h - n) / 2, n, n, 0, 0, 128, 128); return (thumbCache[ck] = c.toDataURL('image/webp', 0.85));
}
// colored 3D picture of a weapon (optionally in a skin), cached as an image URL
let tr = null;
const thumbCache = {}, TW = 288, TH = 216;
// moves the camera so the thing fills the picture, seen from direction dir
const _c8 = new THREE.Vector3(), _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function frameObject(cam, obj, dir, pad = 1.03) {
  const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3()); if (box.isEmpty()) return;
  _f.copy(dir).normalize(); _r.set(0, 1, 0).cross(_f).normalize(); _u.copy(_f).cross(_r); const t = Math.tan((cam.fov * Math.PI) / 360); let d = 0; const v = new THREE.Vector3(); let x0 = 9e9, x1 = -9e9, y0 = 9e9, y1 = -9e9, near = -9e9;
  obj.updateMatrixWorld(true); obj.traverse((o) => { const p = o.isMesh && o.visible && o.geometry && o.geometry.attributes.position; if (!p) return; const st = p.count > 3000 ? 5 : 1; for (let i = 0; i < p.count; i += st) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).sub(c); const x = v.dot(_r), y = v.dot(_u), z = v.dot(_f); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z > near) near = z; } });
  d = (Math.max((x1 - x0) / 2 / cam.aspect, (y1 - y0) / 2) / t) * pad + near * 0.6; c.addScaledVector(_r, (x0 + x1) / 2).addScaledVector(_u, (y0 + y1) / 2);
  cam.position.copy(c).addScaledVector(_f, d); cam.lookAt(c);
}
export function weaponThumb(key, skin) {
  const ck = key + '|' + (skin || '');
  if (thumbCache[ck]) return thumbCache[ck];
  if (!tr) {
    try { tr = { r: new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }) }; } catch { return ''; }
    tr.r.setSize(TW, TH, false);
    tr.r.outputColorSpace = THREE.SRGBColorSpace;
    tr.r.toneMapping = THREE.NeutralToneMapping;
    tr.scene = new THREE.Scene();
    try { tr.scene.environment = new THREE.PMREMGenerator(tr.r).fromScene(new RoomEnvironment(), 0.04).texture; } catch {}
    tr.scene.environmentIntensity = 1.5; tr.scene.add(new THREE.HemisphereLight(0xffffff, 0xa8b0c0, 4.2)); for (const [x, z] of [[3, -2.5], [-3, -2.5]]) { const rim = new THREE.DirectionalLight(0xffffff, 3.4); rim.position.set(x, 2.2, z); tr.scene.add(rim); }
    const d = new THREE.DirectionalLight(0xffffff, 3); d.position.set(2, 3, 4); tr.scene.add(d);
    const d2 = new THREE.DirectionalLight(0xffffff, 1.4); d2.position.set(-3, 1, 2); tr.scene.add(d2);
    tr.cam = new THREE.PerspectiveCamera(24, TW / TH, 0.01, 60);
  }
  const obj = gun(key, 'w_none', -0.35, skin);
  tr.scene.add(obj);
  frameObject(tr.cam, obj, _c8.set(0.0, 0.16, 1));
  tr.r.render(tr.scene, tr.cam);
  tr.scene.remove(obj);
  const url = tr.r.domElement.toDataURL();
  if (TEXW[key] && !texReady(key)) return url; // the real model isn't here yet: draw it again once it is
  return (thumbCache[ck] = url);
}
// a finished 3D model arrived: forget its old placeholder picture
if (typeof addEventListener === 'function') addEventListener('texmodel', (e) => { for (const k in thumbCache) if (k.startsWith(e.detail + '|')) delete thumbCache[k]; });
