// Weapons that use a finished 3D model with pictures on it (loaded from assets/w/<key>/), not one built from shapes
import * as THREE from 'three';
export const TEXW = { voidedge: 1, shadowreaper: 1, umbrasniper: 1, bscythe: 1 };
const SKIN_OF = { umbrasniper: 'sniper', bscythe: 'scythe' }; // skin models: also tell whoever shows that weapon
const BASE = './assets/w/', V = '?v=3';
const geo = {}, mats = {}, wait = {};
export const texReady = (k) => !!geo[k];
export const texGeo = (k) => geo[k] || null;
export function loadTex(k) {
  if (!TEXW[k] || geo[k] || wait[k]) return wait[k] || null;
  wait[k] = fetch(BASE + k + '/mesh.bin' + V).then((r) => { if (!r.ok) throw new Error('model'); return r.arrayBuffer(); }).then((buf) => {
    const dv = new DataView(buf), n = dv.getUint32(0, true), nf = dv.getUint32(4, true), lo = [], hi = [];
    for (let i = 0; i < 3; i++) { lo.push(dv.getFloat32(8 + i * 4, true)); hi.push(dv.getFloat32(20 + i * 4, true)); }
    let o = 32;
    const pq = new Uint16Array(buf, o, n * 3); o += n * 6;
    const nq = new Int8Array(buf, o, n * 3); o += n * 3; o += (4 - ((n * 3) % 4)) % 4;
    const uq = new Uint16Array(buf, o, n * 2); o += n * 4;
    const F = new Uint16Array(buf.slice(o, o + nf * 6));
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2);
    for (let i = 0; i < n * 3; i++) { const c = i % 3; P[i] = lo[c] + (pq[i] / 65535) * (hi[c] - lo[c]); N[i] = nq[i] / 127; }
    for (let i = 0; i < n * 2; i++) U[i] = uq[i] / 65535;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('tuv', new THREE.BufferAttribute(U, 2));
    g.setIndex(new THREE.BufferAttribute(F, 1));
    geo[k] = g;
    if (typeof window !== 'undefined' && window.dispatchEvent) { window.dispatchEvent(new CustomEvent('texmodel', { detail: k })); if (SKIN_OF[k]) window.dispatchEvent(new CustomEvent('texmodel', { detail: SKIN_OF[k] })); }
  }).catch(() => { wait[k] = null; });
  return wait[k];
}
export function texMaterial(k) {
  if (mats[k]) return mats[k];
  const L = new THREE.TextureLoader(), t = (f, srgb) => { const x = L.load(BASE + k + '/' + f + V); x.flipY = false; if (srgb) x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x; };
  return (mats[k] = new THREE.MeshStandardMaterial({ map: t('color.jpg', 1), normalMap: t('normal.jpg'), emissiveMap: t('glow.jpg', 1), emissive: 0xffffff, emissiveIntensity: 1.5, roughness: 0.36, metalness: 0.45, envMapIntensity: 1.2, side: THREE.DoubleSide }));
}
// start loading straight away, so the models are there before anyone picks them
if (typeof fetch === 'function' && typeof window !== 'undefined' && window.location) for (const k in TEXW) loadTex(k);
