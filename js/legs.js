// AD GAMES · the special leg. One leg is thin and black with a line of light, and the player picks the colour of the light. Our own design, built here.
import * as THREE from 'three';
export const LEGS = [
  { id: 'lg_volt', style: 'volt', name: 'Volt Leg', price: 3000, color: 0xf4c21f, desc: 'A thin black leg with a line of light. You pick the colour of the light' },
];
export const LEG_SWATCH = ['#f4c21f', '#f2f4f8', '#8a919e', '#d23a3a', '#f07a2a', '#34b04a', '#18b4a8', '#7cc8ff', '#2f7bff', '#14327a', '#7a4fe0', '#ff7ab6', '#7a4a2a'];
const HEX = /^#[0-9a-f]{6}$/i, num = (h, d) => (typeof h === 'string' && HEX.test(h) ? parseInt(h.slice(1), 16) : d);
export const legOf = (it, own) => ({ style: it.style, a: num(own && own.legA, it.color) });
const G = {}, geo = (k, f) => (G[k] ||= f()), M = new Map(), keep = (k, f) => { let m = M.get(k); if (!m) { if (M.size > 60) M.delete(M.keys().next().value); M.set(k, (m = f())); } return m; };
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, shade = (c, k) => new THREE.Color(c).lerp(new THREE.Color(k < 0 ? 0x000000 : 0xffffff), Math.abs(k)).getHex();
const mat = (c, ro, me, em = 0) => keep([c, ro, me, em].join(), () => new THREE.MeshStandardMaterial({ color: c, roughness: ro, metalness: me, emissive: em ? c : 0, emissiveIntensity: em }));
// a smooth line through a few numbers
const line = (v) => (t) => { const n = v.length - 1, x = Math.min(0.99999, Math.max(0, t)) * n, i = Math.floor(x), f = x - i, a = v[Math.max(0, i - 1)], b = v[i], c = v[i + 1], d = v[Math.min(n, i + 2)]; return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };
// skin around a curved bone: w and d are half width and half depth along it, e makes it round (2) or boxy (5)
const limb = (pts, w, d, e = [2, 2], n = 24, m = 30, lobe) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), W = line(w), D = line(d), E = line(e), v = [], ix = [], S = V(), N = V();
  for (let i = 0; i <= m; i++) { const t = i / m, p = c.getPoint(t), T = c.getTangent(t); S.set(1, 0, 0).addScaledVector(T, -T.x).normalize(); N.crossVectors(T, S); const ww = Math.max(0.0008, W(t)), dd = Math.max(0.0008, D(t)), ee = E(t); for (let j = 0; j < n; j++) { const a = j / n * PI * 2, x = Math.cos(a), y = Math.sin(a), f = Math.pow(Math.abs(x) ** ee + Math.abs(y) ** ee, -1 / ee) * (lobe ? lobe(t, a) : 1), u = ww * x * f, q = dd * y * f; v.push(p.x + S.x * u + N.x * q, p.y + S.y * u + N.y * q, p.z + S.z * u + N.z * q); if (i < m) { const o = i * n, k = (j + 1) % n; ix.push(o + j, o + k, o + n + j, o + k, o + n + k, o + n + j); } } }
  for (const [r, fl] of [[0, 1], [m, 0]]) { const b = v.length / 3, p = c.getPoint(r / m); for (let j = 0; j < n; j++) v.push(v[(r * n + j) * 3], v[(r * n + j) * 3 + 1], v[(r * n + j) * 3 + 2]); v.push(p.x, p.y, p.z); for (let j = 0; j < n; j++) { const k = (j + 1) % n; fl ? ix.push(b + k, b + j, b + n) : ix.push(b + j, b + k, b + n); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); g.userData = { c, W, D }; return g; };
const join = (L) => { const p = [], q = [], ix = []; for (const g of L) { const o = p.length / 3; for (const x of g.attributes.position.array) p.push(x); for (const x of g.attributes.normal.array) q.push(x); if (g.index) for (const k of g.index.array) ix.push(k + o); else for (let k = 0; k < g.attributes.position.count; k++) ix.push(k + o); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.setIndex(ix); return g; };
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)), cyl = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n);
// two groups: one hangs on the hip (0.4 long), one on the knee (0.4 to the floor). The toes look to -z
export function legParts(L) {
  const T = new THREE.Group(), K = new THREE.Group(), put = (g, k, f, m) => { const q = new THREE.Mesh(geo(k, f), m); q.castShadow = q.receiveShadow = true; g.add(q); };
  const black = mat(0x1b1d23, 0.34, 0.25), dark = mat(0x0c0d11, 0.7, 0), light = mat(L.a, 0.35, 0.05, 0.5), R = [3, 3], ring = (r, w, y, z = 0) => at(new THREE.TorusGeometry(r, w, 10, 40), 0, y, z, PI / 2);
  // hip cap, thin upper bone, round knee
  put(T, 'v1', () => join([limb([[0, -0.08, 0], [0, -0.12, 0], [0, -0.165, 0], [0, -0.2, 0]], [0.182, 0.176, 0.125, 0.07], [0.192, 0.186, 0.13, 0.072], [6, 5, 3, 2.4], 40, 16), limb([[0, -0.18, 0], [0, -0.27, 0], [0, -0.36, 0]], [0.066, 0.058, 0.05], [0.07, 0.062, 0.052], R, 28, 10), at(cyl(0.074, 0.074, 0.13, 36), 0, -0.4, 0, 0, 0, PI / 2)]), black);
  put(T, 'v2', () => join([limb([[0, -0.102, 0], [0, -0.111, 0], [0, -0.12, 0]], [0.184, 0.187, 0.182], [0.194, 0.197, 0.192], [5.6, 5.4, 5.2], 44, 4), limb([[0, -0.21, -0.064], [0, -0.27, -0.0585], [0, -0.325, -0.053]], [0.013, 0.014, 0.012], [0.008, 0.009, 0.008], R, 14, 10), ...[1, -1].map((x) => at(new THREE.TorusGeometry(0.043, 0.011, 10, 36), x * 0.066, -0.4, 0, 0, PI / 2, 0))]), light);
  // shin with a line of light, ankle, a small sharp shoe
  put(K, 'v3', () => join([limb([[0, -0.03, 0], [0, -0.11, 0.008], [0, -0.21, 0.004], [0, -0.32, 0.0]], [0.05, 0.068, 0.054, 0.036], [0.052, 0.076, 0.058, 0.038], R, 30, 18), limb([[0, -0.352, 0.088], [0, -0.345, 0.03], [0, -0.352, -0.06], [0, -0.366, -0.15], [0, -0.374, -0.2]], [0.05, 0.066, 0.078, 0.07, 0.04], [0.03, 0.043, 0.036, 0.022, 0.012], [3.4, 3.4], 30, 26)]), black);
  put(K, 'v4', () => join([limb([[0, -0.07, -0.062], [0, -0.13, -0.069], [0, -0.21, -0.0535], [0, -0.275, -0.043]], [0.011, 0.016, 0.014, 0.008], [0.008, 0.009, 0.009, 0.007], R, 14, 18), ring(0.041, 0.009, -0.305)]), light);
  put(K, 'v5', () => limb([[0, -0.3885, 0.09], [0, -0.3885, -0.05], [0, -0.3885, -0.198]], [0.054, 0.08, 0.044], [0.011, 0.011, 0.011], [4, 4], 24, 14), dark); put(K, 'v6', () => limb([[0, -0.3775, 0.09], [0, -0.3775, -0.05], [0, -0.3785, -0.2]], [0.056, 0.082, 0.046], [0.0045, 0.0045, 0.0045], [4, 4], 24, 14), light);
  return { thigh: T, shin: K };
}
