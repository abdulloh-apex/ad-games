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

const MAKERS = {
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
    const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const dist = Math.max(size.x, size.y) * 1.45 + size.z * 0.3;
    cam.position.set(c.x, c.y + dist * 0.12, c.z + dist);
    cam.lookAt(c);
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
  tr.cam.position.set(0, 1.45, 5.4); tr.cam.lookAt(0, 1.22, 0);
  tr.r.render(tr.scene, tr.cam);
  tr.scene.remove(obj);
  return (thumbCache[ck] = tr.r.domElement.toDataURL());
}

// colored 3D picture of a weapon (optionally in a skin), cached as an image URL
let tr = null;
const thumbCache = {};
export function weaponThumb(key, skin) {
  const ck = key + '|' + (skin || '');
  if (thumbCache[ck]) return thumbCache[ck];
  if (!tr) {
    try { tr = { r: new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }) }; } catch { return ''; }
    tr.r.setSize(200, 140, false);
    tr.r.outputColorSpace = THREE.SRGBColorSpace;
    tr.r.toneMapping = THREE.NeutralToneMapping;
    tr.scene = new THREE.Scene();
    try { tr.scene.environment = new THREE.PMREMGenerator(tr.r).fromScene(new RoomEnvironment(), 0.04).texture; } catch {}
    tr.scene.add(new THREE.HemisphereLight(0xffffff, 0x8890a0, 3));
    const d = new THREE.DirectionalLight(0xffffff, 3); d.position.set(2, 3, 4); tr.scene.add(d);
    const d2 = new THREE.DirectionalLight(0xffffff, 1.4); d2.position.set(-3, 1, 2); tr.scene.add(d2);
    tr.cam = new THREE.PerspectiveCamera(28, 200 / 140, 0.01, 50);
  }
  const obj = gun(key, 'w_none', -0.35, skin);
  tr.scene.add(obj);
  const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const dist = Math.max(size.x * 0.75, size.y) * 1.9 + size.z * 0.3 + 0.1;
  tr.cam.position.set(c.x, c.y + dist * 0.1, c.z + dist);
  tr.cam.lookAt(c);
  tr.r.render(tr.scene, tr.cam);
  tr.scene.remove(obj);
  const url = tr.r.domElement.toDataURL();
  if (TEXW[key] && !texReady(key)) return url; // the real model isn't here yet: draw it again once it is
  return (thumbCache[ck] = url);
}
// a finished 3D model arrived: forget its old placeholder picture
if (typeof addEventListener === 'function') addEventListener('texmodel', (e) => { for (const k in thumbCache) if (k.startsWith(e.detail + '|')) delete thumbCache[k]; });
