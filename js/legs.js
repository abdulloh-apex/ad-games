// AD GAMES · special legs. One leg is something else, and the player picks both of its colours. Our own designs, built here.
import * as THREE from 'three';
export const LEGS = [
  { id: 'lg_runner', style: 'runner', name: 'Runner Blade', price: 1500, color: 0x24304a, c2: 0x4fb2ff, desc: 'A springy carbon blade, like the fastest runners wear. Both colours are yours to pick' },
  { id: 'lg_phantom', style: 'phantom', name: 'Phantom Leg', price: 2200, color: 0xe9f0fb, c2: 0x7a5cff, desc: 'From the hip down there is only a cold flame. Both colours are yours to pick' },
  { id: 'lg_rift', style: 'rift', name: 'Rift Leg', price: 3000, color: 0xf2f4f8, c2: 0x2f7bff, desc: 'Three floating crystals where a leg should be. Both colours are yours to pick' },
];
export const LEG_SWATCH = ['#f2f4f8', '#111318', '#8a919e', '#d23a3a', '#f07a2a', '#f2c230', '#34b04a', '#18b4a8', '#7cc8ff', '#2f7bff', '#14327a', '#7a4fe0', '#ff7ab6', '#7a4a2a'];
const HEX = /^#[0-9a-f]{6}$/i, num = (h, d) => (typeof h === 'string' && HEX.test(h) ? parseInt(h.slice(1), 16) : d);
export const legOf = (it, own) => ({ style: it.style, a: num(own && own.legA, it.color), b: num(own && own.legB, it.c2) });
const G = {}, geo = (k, f) => (G[k] ||= f()), M = new Map(), keep = (k, f) => { let m = M.get(k); if (!m) { if (M.size > 60) M.delete(M.keys().next().value); M.set(k, (m = f())); } return m; };
const solid = (c) => keep('s' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.34, metalness: 0.35 })), carbon = (c) => keep('c' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.28, metalness: 0.5, side: 2 }));
const lit = (c) => keep('l' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.12, metalness: 0.05, emissive: c, emissiveIntensity: 0.55, flatShading: true })), flame = (c, o) => keep('f' + c + o, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, emissive: c, emissiveIntensity: 0.6, transparent: true, opacity: o, side: 2, depthWrite: o > 0.8 }));
const box = (w, h, d) => geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
// a long crystal: six sides, a point at each end
const shard = (r, up, dn) => geo(`sh${r},${up},${dn}`, () => { const p = [new THREE.Vector2(0.0001, -dn), new THREE.Vector2(r * 0.72, -dn * 0.35), new THREE.Vector2(r, up * 0.25), new THREE.Vector2(r * 0.55, up * 0.8), new THREE.Vector2(0.0001, up)]; return new THREE.LatheGeometry(p, 6).toNonIndexed(); });
const curl = (k, pts, w, h) => geo(k, () => { const c = new THREE.CatmullRomCurve3(pts.map(([y, z]) => new THREE.Vector3(0, y, z))), N = 26, v = [], ix = []; for (let i = 0; i <= N; i++) { const t = i / N, p = c.getPoint(t), d = c.getTangent(t), nx = -d.y, ny = d.z, l = Math.hypot(nx, ny) || 1, a = typeof w === 'function' ? w(t) : w, b = (typeof h === 'function' ? h(t) : h) / 2; const oy = (ny / l) * b * -1, oz = (nx / l) * b * -1; v.push(-a / 2, p.y + oy, p.z + oz, a / 2, p.y + oy, p.z + oz, a / 2, p.y - oy, p.z - oz, -a / 2, p.y - oy, p.z - oz); if (i < N) { const o = i * 4; for (let j = 0; j < 4; j++) { const k2 = (j + 1) % 4; ix.push(o + j, o + 4 + j, o + 4 + k2, o + j, o + 4 + k2, o + k2); } } } const e = N * 4; ix.push(0, 1, 2, 0, 2, 3, e, e + 2, e + 1, e, e + 3, e + 2); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); const q = g.toNonIndexed(); q.computeVertexNormals(); return q; });
// two groups: one hangs on the hip (0.4 long), one on the knee (0.4 to the floor)
export function legParts(L) {
  const T = new THREE.Group(), K = new THREE.Group(), put = (g, ge, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s) => { const q = new THREE.Mesh(ge, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); if (s) q.scale.set(...s); q.castShadow = true; g.add(q); return q; };
  const a = solid(L.a), b = lit(L.b);
  if (L.style === 'runner') {
    const c = carbon(L.a); put(T, box(0.36, 0.13, 0.38), a, 0, -0.04, 0); put(T, box(0.37, 0.028, 0.39), b, 0, -0.115, 0); put(T, geo('stem', () => new THREE.CylinderGeometry(0.1, 0.075, 0.24, 18)), a, 0, -0.23, 0); put(T, geo('kn', () => new THREE.CylinderGeometry(0.085, 0.085, 0.24, 22).rotateZ(Math.PI / 2)), b, 0, -0.38, 0);
    const P = [[0.02, 0.02], [-0.09, 0.075], [-0.2, 0.1], [-0.29, 0.03], [-0.345, -0.08], [-0.375, -0.2], [-0.35, -0.31]]; put(K, curl('blade', P, (t) => 0.13 + t * 0.09, (t) => 0.05 - t * 0.022), c); put(K, curl('edge', P.map(([y, z]) => [y - 0.004, z + 0.002]), (t) => 0.045 + t * 0.03, (t) => 0.062 - t * 0.022), b); put(K, box(0.2, 0.022, 0.2), a, 0, -0.388, -0.22);
  } else if (L.style === 'phantom') {
    put(T, box(0.37, 0.1, 0.39), a, 0, -0.03, 0); put(T, box(0.3, 0.03, 0.32), solid(L.b), 0, -0.09, 0);
    const wisp = (k, n, h, r, tw) => geo(k, () => { const p = []; for (let i = 0; i <= 16; i++) { const t = i / 16; p.push(new THREE.Vector2(Math.max(0.001, r * Math.pow(1 - t, 0.8) * (0.9 + 0.1 * Math.sin(t * 9))), -t * h)); } const g = new THREE.LatheGeometry(p, n), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const y = -q.getY(i) / h, an = Math.atan2(q.getZ(i), q.getX(i)), l = 1 + 0.2 * Math.sin(an * 3 + y * 5) * y; q.setX(i, q.getX(i) * l + Math.sin(y * 4) * tw * y); q.setZ(i, q.getZ(i) * l + Math.cos(y * 3.1) * tw * y); } g.computeVertexNormals(); return g; });
    put(T, wisp('w1', 18, 0.5, 0.15, 0.03), flame(L.a, 0.95), 0, -0.08, 0); put(T, wisp('w2', 20, 0.62, 0.185, 0.07), flame(L.b, 0.6), 0, -0.07, 0); put(K, wisp('w3', 16, 0.3, 0.075, 0.05), flame(L.b, 0.75), 0, 0.03, 0.01); for (const [x, y, z, s] of [[0.1, 0.02, 0.05, 0.035], [-0.08, -0.12, -0.05, 0.028], [0.05, -0.27, 0.06, 0.022], [-0.03, -0.34, -0.02, 0.016]]) put(K, geo('orb', () => new THREE.IcosahedronGeometry(1, 2)), flame(L.a, 0.95), x, y, z, 0, 0, 0, [s, s, s]);
  } else {
    put(T, box(0.36, 0.12, 0.38), a, 0, -0.04, 0); put(T, box(0.24, 0.05, 0.26), b, 0, -0.115, 0); put(T, shard(0.145, 0.1, 0.175), b, 0, -0.25, 0, 0, 0.3, 0);
    for (let i = 0; i < 3; i++) { const an = i / 3 * Math.PI * 2 + 0.5; put(T, shard(0.034, 0.055, 0.09), a, Math.cos(an) * 0.165, -0.25 - i * 0.03, Math.sin(an) * 0.165, 0.2, an, 0.15); }
    put(K, geo('ring', () => new THREE.TorusGeometry(0.1, 0.022, 8, 28).rotateX(Math.PI / 2)), a, 0, 0.0, 0); put(K, shard(0.045, 0.045, 0.05), b, 0, 0.0, 0); put(K, shard(0.115, 0.1, 0.255), b, 0, -0.135, 0, 0, 0.5, 0); put(K, shard(0.036, 0.05, 0.14), a, 0.115, -0.17, 0.02, 0, 0, 0.12); put(K, shard(0.032, 0.045, 0.12), a, -0.11, -0.13, -0.03, 0, 0, -0.12);
  }
  return { thigh: T, shin: K };
}
