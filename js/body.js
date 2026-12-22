// The body every character wears: our own chunky toy-block shape (big soft head, tapered chest, mitten hands, fat sneakers).
// Sizes follow the old body, so all hats, hair and bags fit, and hit boxes and aiming stay exactly the same.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const G = {}, mk = (k, f) => (G[k] ||= f());
export const HEAD = { s: 0.57, h: 0.54, r: 0.17, y: 0.29, k: 1.13 }; // k: hats and hair are drawn for a 0.5 head
function box(w, h, d, r, s = 3, fn = null) {
  const g = new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
  if (fn) { const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); } }
  return g;
}
const at = (g, x, y, z, rx = 0) => { if (rx) g.rotateX(rx); g.translate(x, y, z); return g; };
const half = (g, top) => { const uv = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < uv.count; i++) if (Math.abs(n.getY(i)) < 0.7) uv.setY(i, uv.getY(i) * 0.5 + (top ? 0.5 : 0)); return g; }; // a sleeve picture runs over both halves
const chest = (y) => 0.87 + 0.15 * Math.min(1, Math.max(0, (y + 0.4) / 0.8)) ** 0.8, deep = (y) => 0.93 + 0.09 * Math.min(1, Math.max(0, (y + 0.4) / 0.8));
export const bodyGeo = {
  torso: () => mk('torso', () => box(0.78, 0.8, 0.43, 0.1, 3, (v) => { const y = v.y; v.x *= chest(y); v.z *= deep(y); })),
  hips: () => mk('hips', () => box(0.7, 0.22, 0.4, 0.08, 2)),
  head: () => mk('head', () => box(HEAD.s, HEAD.h, HEAD.s, HEAD.r, 5)),
  arm: () => mk('arm', () => half(box(0.335, 0.46, 0.36, 0.11, 3, (v) => { const k = 1 + 0.1 * (v.y / 0.23); v.x *= k; v.z *= k; }), true)),
  fore: () => mk('fore', () => half(box(0.315, 0.36, 0.335, 0.07, 2), false)),
  hand: () => mk('hand', () => mergeGeometries([box(0.29, 0.23, 0.31, 0.095, 3), at(box(0.12, 0.17, 0.13, 0.05, 2), -0.1, 0.045, -0.165)])),
  handL: () => mk('handL', () => mergeGeometries([box(0.29, 0.23, 0.31, 0.095, 3), at(box(0.12, 0.17, 0.13, 0.05, 2), 0.1, 0.045, -0.165)])),
  thigh: () => mk('thigh', () => half(box(0.365, 0.46, 0.385, 0.09, 3, (v) => { const k = 1 + 0.05 * (v.y / 0.23); v.x *= k; v.z *= k; }), true)),
  shin: () => mk('shin', () => half(box(0.345, 0.36, 0.36, 0.06, 2), false)),
  shoe: () => mk('shoe', () => mergeGeometries([box(0.375, 0.2, 0.55, 0.09, 3, (v) => { if (v.z < -0.02 && v.y > 0) v.y *= 1 - 0.45 * Math.min(1, (-v.z - 0.02) / 0.2); }), at(box(0.35, 0.12, 0.34, 0.05, 2), 0, 0.09, 0.075)])),
  // light rubber sole, toe cap and three laces
  sole: () => mk('sole', () => mergeGeometries([box(0.4, 0.075, 0.58, 0.032, 2), at(box(0.33, 0.085, 0.15, 0.04, 2), 0, 0.055, -0.222), ...[0, 1, 2].map((i) => at(box(0.19, 0.022, 0.034, 0.01, 1), 0, 0.158 - i * 0.026 + 0.026, -0.085 - i * 0.05, 0.5))])),
  // the face picture hugs the rounded head
  face: () => mk('face', () => { const g = new THREE.PlaneGeometry(0.5, 0.5, 14, 14), p = g.attributes.position, L = HEAD.s / 2 - HEAD.r, H = HEAD.h / 2 - HEAD.r; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), dx = x - Math.max(-L, Math.min(L, x)), dy = y - Math.max(-H, Math.min(H, y)); p.setZ(i, L + Math.sqrt(Math.max(0, HEAD.r * HEAD.r - dx * dx - dy * dy)) + 0.003); } g.computeVertexNormals(); return g; }),
  // the shirt print follows the chest
  print: () => mk('print', () => { const g = new THREE.PlaneGeometry(0.72, 0.74, 1, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * chest(y)); p.setZ(i, 0.215 * deep(y) + 0.003); } g.computeVertexNormals(); return g; }),
};
