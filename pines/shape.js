// Ember Pines: the clay. Small helpers that build painted low-poly shapes in code.
import { THREE, clamp, PI } from '../kit/kit.js';
const T = THREE, C1 = new T.Color(), C2 = new T.Color(), C3 = new T.Color(), M4 = new T.Matrix4(), Q4 = new T.Quaternion(), EU = new T.Euler(), VP = new T.Vector3(), VS = new T.Vector3();
// paint a shape: `top` above, `bot` below, every face a little different; o.cap colours the faces that look up
export function dye(g, top, bot = top, o = {}) {
  g = g.index ? g.toNonIndexed() : g; if (o.flat) g.computeVertexNormals(); g.deleteAttribute('uv'); g.computeBoundingBox();
  const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3), y0 = g.boundingBox.min.y, h = Math.max(0.001, g.boundingBox.max.y - y0), R = o.R || Math.random; C1.set(top); C2.set(bot);
  for (let i = 0; i < p.count; i += 3) { const j = 1 + (R() - 0.5) * (o.j ?? 0.09); for (let k = i; k < i + 3; k++) { const q = o.up ? clamp(n.getY(k) * 0.5 + 0.5, 0, 1) : clamp((p.getY(k) - y0) / h, 0, 1); C3.copy(C2).lerp(C1, q ** (o.pw || 1)).multiplyScalar(j); if (o.cap != null && n.getY(k) > (o.cy ?? 0.6)) C3.set(o.cap).multiplyScalar(j); c[k * 3] = C3.r; c[k * 3 + 1] = C3.g; c[k * 3 + 2] = C3.b; } }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); return g;
}
export const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, sy = s, sz = s) => g.applyMatrix4(M4.compose(VP.set(x, y, z), Q4.setFromEuler(EU.set(rx, ry, rz)), VS.set(s, sy, sz)));
// push every corner a little, the same corner always the same way
export const rough = (g, R, k, ky = k * 0.5) => { const p = g.attributes.position, m = {}; for (let i = 0; i < p.count; i++) { const q = `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`, d = (m[q] ||= [R.r(-k, k), R.r(-ky, ky), R.r(-k, k)]); p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]); } g.computeVertexNormals(); return g; };
export function join(l) { let n = 0; for (const g of l) n += g.attributes.position.count; const o = new T.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let i = 0; for (const g of l) { a.set(g.attributes[k].array, i); i += g.attributes[k].array.length; } o.setAttribute(k, new T.BufferAttribute(a, 3)); } o.computeBoundingSphere(); for (const g of l) g.dispose(); return o; }
export const MAT = new T.MeshLambertMaterial({ vertexColors: true }), lit = (c, k = 1) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), toneMapped: k <= 1 });
export class B {
  constructor(R = Math.random) { this.l = []; this.R = R; if (!R.r) { this.R = () => Math.random(); this.R.r = (a, b) => a + Math.random() * (b - a); this.R.pick = (l) => l[Math.floor(Math.random() * l.length)]; } }
  add(g, top, bot, x, y, z, rx, ry, rz, o = {}) { this.l.push(at(dye(g, top, bot ?? top, { R: this.R, ...o }), x, y, z, rx, ry, rz, o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1)); return this; }
  box(w, h, d, top, bot, x, y, z, rx, ry, rz, o) { return this.add(new T.BoxGeometry(w, h, d), top, bot, x, y, z, rx, ry, rz, o); }
  cyl(a, b, h, n, top, bot, x, y, z, rx, ry, rz, o = {}) { return this.add(new T.CylinderGeometry(a, b, h, n, o.hs || 1), top, bot, x, y, z, rx, ry, rz, o); }
  cone(r, h, n, top, bot, x, y, z, rx, ry, rz, o) { return this.add(new T.ConeGeometry(r, h, n), top, bot, x, y, z, rx, ry, rz, o); }
  ball(r, top, bot, x, y, z, o = {}) { return this.add(new T.SphereGeometry(r, o.n || 10, o.m || 8), top, bot, x, y, z, o.rx, o.ry, o.rz, o); }
  blob(r, top, bot, x, y, z, o = {}) { return this.add(rough(new T.IcosahedronGeometry(r, o.d ?? 1), this.R, r * (o.k ?? 0.12)), top, bot, x, y, z, this.R() * 6, this.R() * 6, 0, { up: 1, flat: 1, ...o, s: 1, sy: o.sy ?? 1 }); }
  // a plank with the grain of old wood: slightly bent ends, own shade
  plank(w, h, d, c, x, y, z, rx, ry, rz) { const k = this.R.r(0.86, 1.1); C1.set(c).multiplyScalar(k); const q = C1.getHex(); return this.box(w, h, d, q, new T.Color(q).multiplyScalar(0.82).getHex(), x, y, z, (rx || 0) + this.R.r(-0.012, 0.012), ry, (rz || 0) + this.R.r(-0.012, 0.012)); }
  limb(p, r, n, top, bot, o) { this.l.push(dye(limb(p, r, n), top, bot, { R: this.R, ...o })); return this; }
  geo() { return join(this.l); }
  mesh(mat = MAT, cast = true, recv = true) { const m = new T.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
}
// a round tube through points [[x,y,z]...] with its own thickness at every point; ends are closed
export function limb(p, r, n = 6, o = {}) {
  const P = p.map((q) => new T.Vector3(...q)), rad = (i) => (Array.isArray(r) ? r[Math.min(i, r.length - 1)] : r), v = [], ix = [], t = new T.Vector3(), u = new T.Vector3(0, 1, 0), a = new T.Vector3(), b = new T.Vector3(); let last = null;
  for (let i = 0; i < P.length; i++) { t.subVectors(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]).normalize(); if (!last) { a.set(1, 0, 0); if (Math.abs(t.x) > 0.8) a.set(0, 0, 1); } else a.copy(last); a.addScaledVector(t, -a.dot(t)).normalize(); last = a.clone(); b.crossVectors(t, a); for (let j = 0; j < n; j++) { const q = j / n * PI * 2, w = rad(i) * (o.ridge ? 1 + o.ridge * (j % 2 ? 1 : -1) : 1), c = Math.cos(q) * w, s = Math.sin(q) * w * (o.fl ?? 1); v.push(P[i].x + a.x * c + b.x * s, P[i].y + a.y * c + b.y * s, P[i].z + a.z * c + b.z * s); } }
  for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n, A = i * n + j, D = i * n + k; ix.push(A, D, A + n, D, D + n, A + n); }
  for (const e of [0, P.length - 1]) { const c = v.length / 3; v.push(P[e].x, P[e].y, P[e].z); for (let j = 0; j < n; j++) { const k = (j + 1) % n; e ? ix.push(c, e * n + j, e * n + k) : ix.push(c, k, j); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// a body along z from rings { z, y, w, h }: back in one colour, belly in another
export function hull(rings, n = 12, back = 0x888888, belly = 0xcccccc, o = {}) {
  const v = [], c = [], ix = [], K = new T.Color(), A = new T.Color(back), D = new T.Color(belly), E = new T.Color(o.side ?? back);
  const col = (s, z, j) => { K.copy(s > 0.25 ? E : D); if (s > 0.25) K.lerp(A, clamp((s - 0.25) / 0.5, 0, 1)); else K.copy(D).lerp(E, clamp((s + 0.45) / 0.7, 0, 1)); if (o.mark) { const q = o.mark(s, z, j); if (q != null) K.set(q); } c.push(K.r, K.g, K.b); };
  rings.forEach((r) => { for (let j = 0; j < n; j++) { const a = j / n * PI * 2, s = Math.sin(a), q = o.sq ?? 1, cs = Math.cos(a); v.push(Math.sign(cs) * Math.abs(cs) ** q * r.w, r.y + Math.sign(s) * Math.abs(s) ** q * r.h, r.z); col(s, r.z, j); } });
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n, a = i * n + j, d = i * n + k; ix.push(a, d, a + n, d, d + n, a + n); }
  for (const e of [0, rings.length - 1]) { const q = v.length / 3; v.push(0, rings[e].y, rings[e].z + (e ? 1 : -1) * rings[e].w * 0.3); col(0.3, rings[e].z, 0); for (let j = 0; j < n; j++) { const k = (j + 1) % n; e ? ix.push(q, e * n + j, e * n + k) : ix.push(q, k, j); } }
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g.toNonIndexed();
}
