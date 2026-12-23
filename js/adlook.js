// Abdulloh's own avatar: a headless block body with real cloth folds, a floating pointed hat and thin
// square glasses. Everything is black, dark blue is only on edges and outlines. All made here in code.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const PI = Math.PI, BLUE = 0x0c2ce6, INK = '#1238ff', once = {}, keep = (k, f) => (once[k] ||= f());
const glow = () => keep('glow', () => new THREE.MeshBasicMaterial({ color: BLUE, side: THREE.DoubleSide }));
const gloss = () => keep('gloss', () => new THREE.MeshStandardMaterial({ color: 0x08090c, roughness: 0.25, metalness: 0.3 }));
const lens = () => keep('lens', () => new THREE.MeshPhysicalMaterial({ color: 0x030406, roughness: 0.05, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide }));
const put = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); return g; };
const join = (list) => mergeGeometries(list.map((g) => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); return q; }));
const group = (parts) => { const g = new THREE.Group(); for (const [geo, mat] of parts) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); } return g; };

// ---------------------------------------------------------------- cloth: folds are carved into a height map, which gives the shadows and a normal map
const seed = (n) => () => ((n = (n * 16807) % 2147483647) / 2147483647);
export function fabric({ base, folds = [], ribs = null, seam = null, n = 256, deep = 1, edge = 0.26, rough = 0.92, lift = 1 }) {
  const H = new Float32Array(n * n), rnd = seed(77 + folds.length);
  for (const [x0, y0, cx, cy, x1, y1, w, a] of folds) { // a fold is a soft ridge along a curve
    const P = []; for (let i = 0; i <= 14; i++) { const t = i / 14, q = 1 - t; P.push([(q * q * x0 + 2 * q * t * cx + t * t * x1) * n, (q * q * y0 + 2 * q * t * cy + t * t * y1) * n, Math.sin(PI * Math.min(1, t * 1.15 + 0.04))]); }
    const R = w * n * 2.6, sg = w * n;
    const bx0 = Math.max(0, Math.floor(Math.min(...P.map((p) => p[0])) - R)), bx1 = Math.min(n - 1, Math.ceil(Math.max(...P.map((p) => p[0])) + R)), by0 = Math.max(0, Math.floor(Math.min(...P.map((p) => p[1])) - R)), by1 = Math.min(n - 1, Math.ceil(Math.max(...P.map((p) => p[1])) + R));
    for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
      let best = 1e9, k = 0; for (let i = 0; i < 14; i++) { const [ax, ay, ak] = P[i], [ex, ey, ek] = P[i + 1], dx = ex - ax, dy = ey - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy + 1e-6))), qx = x - ax - dx * t, qy = y - ay - dy * t, d = qx * qx + qy * qy; if (d < best) { best = d; k = ak + (ek - ak) * t; } }
      const d = Math.sqrt(best) / sg; if (d < 2.6) H[y * n + x] += a * k * (Math.exp(-d * d) - 0.42 * Math.exp(-((d - 1.35) ** 2) * 3.2));
    }
  }
  if (ribs) for (let y = Math.floor(ribs[0] * n); y < Math.min(n, ribs[1] * n); y++) for (let x = 0; x < n; x++) H[y * n + x] = H[y * n + x] * 0.25 + 0.22 * Math.sin(x / n * PI * 2 * ribs[2]) + (y === Math.floor(ribs[0] * n) ? -0.7 : 0);
  if (seam != null) for (let y = 0; y < n; y++) for (let d = -3; d <= 3; d++) { const x = Math.round(seam * n) + d; H[y * n + x] += d === 0 ? -0.45 : 0.14 * (1 - Math.abs(d) / 4); }
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); return [c, g, g.createImageData(n, n)]; }, [ca, ga, ia] = mk(), [cn, gn, im] = mk(), at = (x, y) => H[Math.max(0, Math.min(n - 1, y)) * n + Math.max(0, Math.min(n - 1, x))];
  const B = [(base >> 16) & 255, (base >> 8) & 255, base & 255];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4, h = at(x, y), sx = (at(x + 2, y) - at(x - 2, y)) * 1.5 * deep, sy = (at(x, y + 2) - at(x, y - 2)) * 1.5 * deep, L = Math.hypot(sx, sy, 1), e = Math.min(x, n - 1 - x, (n - 1 - y) * 1.4 + 3) / n;
    const occ = 1 - edge * Math.exp(-e * 16), weave = 1 + ((x + y) % 3 === 0 ? -0.035 : 0.012) + (rnd() - 0.5) * 0.06, sh = Math.max(0.35, (0.94 + 0.42 * h * lift - 0.16 * sy) * occ * weave);
    for (let k = 0; k < 3; k++) ia.data[i + k] = Math.min(255, B[k] * sh); ia.data[i + 3] = 255;
    im.data[i] = 127.5 - 127.5 * sx / L; im.data[i + 1] = 127.5 + 127.5 * sy / L; im.data[i + 2] = 127.5 + 127.5 / L; im.data[i + 3] = 255;
  }
  ga.putImageData(ia, 0, 0); gn.putImageData(im, 0, 0);
  const map = new THREE.CanvasTexture(ca), nm = new THREE.CanvasTexture(cn); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = nm.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map, normalMap: nm, normalScale: new THREE.Vector2(0.9, 0.9), roughness: rough });
}
export const adCloth = {
  torso: (b = 0x212329) => keep('c_torso' + b, () => fabric({ base: b, ribs: [0.905, 1, 26], folds: [[0.02, 0.1, 0.2, 0.2, 0.3, 0.42, 0.03, 0.8], [0.98, 0.1, 0.8, 0.22, 0.72, 0.44, 0.03, 0.8], [0, 0.2, 0.13, 0.32, 0.17, 0.5, 0.022, 0.55], [1, 0.2, 0.88, 0.34, 0.84, 0.52, 0.022, 0.55], [0.03, 0.8, 0.3, 0.9, 0.5, 0.84, 0.026, 0.8], [0.97, 0.78, 0.74, 0.9, 0.52, 0.85, 0.026, 0.75], [0.08, 0.7, 0.25, 0.78, 0.42, 0.75, 0.02, 0.5], [0.92, 0.68, 0.72, 0.77, 0.6, 0.74, 0.02, 0.5], [0.4, 0.3, 0.44, 0.5, 0.38, 0.66, 0.03, 0.35], [0.62, 0.32, 0.58, 0.5, 0.64, 0.64, 0.03, 0.35], [0.01, 0.55, 0.1, 0.62, 0.22, 0.6, 0.02, 0.5], [0.99, 0.54, 0.9, 0.6, 0.8, 0.6, 0.02, 0.5]] })),
  sleeve: (b = 0x212329) => keep('c_sleeve' + b, () => fabric({ base: b, ribs: [0.9, 1, 14], folds: [[0.02, 0.5, 0.45, 0.62, 0.98, 0.52, 0.026, 0.95], [0.04, 0.42, 0.4, 0.5, 0.8, 0.44, 0.02, 0.6], [0.3, 0.6, 0.6, 0.68, 1, 0.61, 0.02, 0.65], [0, 0.76, 0.4, 0.88, 0.96, 0.78, 0.026, 0.95], [0.1, 0.7, 0.5, 0.78, 0.9, 0.71, 0.018, 0.55], [0.05, 0.86, 0.5, 0.92, 0.95, 0.86, 0.02, 0.8], [0.2, 0.06, 0.3, 0.22, 0.16, 0.36, 0.03, 0.4], [0.74, 0.05, 0.68, 0.2, 0.82, 0.36, 0.03, 0.4]] })),
  pants: (b = 0x15161a) => keep('c_pants' + b, () => fabric({ base: b, seam: 0.5, folds: [[0, 0.5, 0.42, 0.6, 1, 0.5, 0.024, 0.9], [0.02, 0.43, 0.4, 0.5, 0.86, 0.43, 0.02, 0.6], [0.2, 0.58, 0.6, 0.66, 1, 0.58, 0.018, 0.6], [0, 0.86, 0.5, 0.95, 1, 0.86, 0.026, 1], [0.06, 0.79, 0.5, 0.87, 0.94, 0.79, 0.02, 0.7], [0, 0.93, 0.5, 1, 1, 0.94, 0.02, 0.8], [0.02, 0.03, 0.28, 0.12, 0.44, 0.05, 0.022, 0.6], [0.98, 0.04, 0.74, 0.14, 0.56, 0.06, 0.022, 0.6], [0.24, 0.16, 0.2, 0.28, 0.28, 0.4, 0.03, 0.35], [0.78, 0.66, 0.74, 0.74, 0.8, 0.8, 0.03, 0.35]], rough: 0.88 })),
  hand: (c) => keep('c_hand' + c, () => fabric({ base: c, folds: [[0.02, 0.62, 0.5, 0.68, 0.98, 0.62, 0.05, 0.12]], edge: 0.2, deep: 0.4, rough: 0.6, n: 64 })),
  hat: () => keep('c_hat', () => fabric({ base: 0x1b1c22, folds: [[0, 0.3, 0.3, 0.35, 0.6, 0.29, 0.016, 0.7], [0.4, 0.22, 0.7, 0.27, 1, 0.21, 0.014, 0.7], [0.1, 0.14, 0.35, 0.18, 0.62, 0.13, 0.012, 0.6], [0.5, 0.4, 0.75, 0.44, 0.98, 0.39, 0.016, 0.5]], edge: 0, rough: 0.95 })),
};

// ---------------------------------------------------------------- the block body: every arm and leg is one long block (two halves that line up when straight)
// a tall block with slightly soft edges; every side shows the picture once, v runs from v1 (top) to v0 (bottom)
export function pillar(w, d, y1, y0, { top = 0, bot = 0, v1 = 1, v0 = 0, r = 0.022 } = {}) {
  const pos = [], nor = [], uv = [], idx = [], X = w / 2, Z = d / 2, V = (y) => v0 + (v1 - v0) * (y - y0) / (y1 - y0);
  const rows = [], b = r * 0.95; if (top) for (const a of [90, 60, 30]) rows.push([y1 - b + b * Math.sin(a * PI / 180), b - b * Math.cos(a * PI / 180), Math.sin(a * PI / 180)]); rows.push([top ? y1 - b : y1, 0, 0]); rows.push([bot ? y0 + b : y0, 0, 0]); if (bot) for (const a of [30, 60, 90]) rows.push([y0 + b - b * Math.sin(a * PI / 180), b - b * Math.cos(a * PI / 180), -Math.sin(a * PI / 180)]);
  for (let s = 0; s < 4; s++) { // front, right, back, left, each from the middle of one corner to the middle of the next
    const A = s * PI / 2, hw = s % 2 ? Z : X, hd = s % 2 ? X : Z, ring = []; for (const t of [-45, -22, 0]) ring.push([-hw + r + r * Math.sin(t * PI / 180), hd - r + r * Math.cos(t * PI / 180), t]); for (const t of [0, 22, 45]) ring.push([hw - r + r * Math.sin(t * PI / 180), hd - r + r * Math.cos(t * PI / 180), t]);
    const st = pos.length / 3, c = Math.cos(A), n = Math.sin(A);
    for (const [y, ins, up] of rows) for (const [px, pz, t] of ring) { const ta = t * PI / 180, qx = px - Math.sin(ta) * ins, qz = pz - Math.cos(ta) * ins, k = Math.sqrt(1 - up * up), nx = Math.sin(ta) * k, nz = Math.cos(ta) * k; pos.push(qx * c + qz * n, y, -qx * n + qz * c); nor.push(nx * c + nz * n, up, -nx * n + nz * c); uv.push(px / (hw * 2) + 0.5, V(y)); }
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < 5; j++) { const a = st + i * 6 + j, e = a + 6; idx.push(a, e, a + 1, a + 1, e, e + 1); }
  }
  for (const [y, up, on] of [[y1, 1, 1], [y0, -1, 1]]) { const st = pos.length / 3, q = (up > 0 ? top : bot) ? b : 0; for (const [x, z] of [[-X + q, -Z + q], [X - q, -Z + q], [X - q, Z - q], [-X + q, Z - q]]) { pos.push(x, y, z); nor.push(0, up, 0); uv.push(x / w + 0.5, up > 0 ? 0.93 + 0.05 * (z / d) : v0 + 0.02); } if (up > 0) idx.push(st, st + 2, st + 1, st, st + 3, st + 2); else idx.push(st, st + 1, st + 2, st, st + 2, st + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
const AW = 0.384, AZ = 0.4, LW = 0.392, flat = (g) => g;
export const blockGeo = {
  torso: () => keep('g_torso', () => pillar(0.8, 0.4, 0.4, -0.4, { top: 1, bot: 1 })),
  hips: () => keep('g_hips', () => pillar(0.776, 0.384, 0, -0.1)),
  arm: () => keep('g_arm', () => pillar(AW, AZ, 0.23, -0.18, { top: 1, v0: 0.26 / 0.67 })),
  fore: () => keep('g_fore', () => pillar(AW, AZ, 0.12, -0.14, { v1: 0.26 / 0.67 })),
  hand: () => keep('g_hand', () => pillar(AW - 0.02, AZ - 0.02, 0.11, -0.095, { bot: 1 })),
  handL: () => blockGeo.hand(),
  thigh: () => keep('g_thigh', () => pillar(LW, 0.4, 0.2, -0.2, { top: 1, v0: 0.3 / 0.7 })),
  shin: () => keep('g_shin', () => pillar(LW, 0.4, 0.13, -0.17, { v1: 0.3 / 0.7 })),
  shoe: () => keep('g_shoe', () => mergeGeometries([pillar(LW + 0.012, 0.425, 0, -0.07, { top: 1 }).translate(0, -0.01, 0.055), pillar(LW + 0.012, 0.425, 0, -0.018).translate(0, -0.092, 0.055)])),
  sole: () => keep('g_sole', () => pillar(LW + 0.02, 0.433, 0, -0.013).translate(0, -0.005, 0.055)),
  print: () => keep('g_print', () => flat(new THREE.PlaneGeometry(0.76, 0.77)).translate(0, 0, 0.2025)),
};

// ---------------------------------------------------------------- the hat: a wide round brim and a tall soft point that leans back, dark blue only on the edges
const lean = (y) => { const t = Math.max(0, (y - 0.12) / 0.42); return [0.09 * t * t, 0.12 * t * t]; };
const wave = (a) => 0.016 * Math.sin(a * 2 + 0.6) + 0.007 * Math.sin(a * 5);
export function adHat() {
  const P = keep('hat', () => {
    const V2 = (l) => l.map(([a, b]) => new THREE.Vector2(a, b));
    const shape = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const r = Math.hypot(x, z), a = Math.atan2(z, x), k = Math.max(0, Math.min(1, (r - 0.25) / 0.2)); if (y < 0.06) y += wave(a) * k - 0.03 * k * k; const [lx, lz] = lean(y); if (y > 0.1) { const t = 1 + 0.035 * Math.sin(y * 46 + a * 1.5) * Math.min(1, (y - 0.1) * 8); x *= t; z *= t; } p.setXYZ(i, x + lx, y, z + lz); } g.computeVertexNormals(); return g; };
    const prof = [[0.236, -0.004], [0.32, 0], [0.4, 0.002], [0.452, 0.004], [0.458, 0.011], [0.452, 0.018], [0.38, 0.018], [0.268, 0.022], [0.252, 0.04], [0.244, 0.08], [0.228, 0.13], [0.2, 0.19], [0.168, 0.25], [0.134, 0.31], [0.1, 0.37], [0.068, 0.43], [0.038, 0.49], [0.016, 0.535], [0.006, 0.552], [0, 0.556]];
    const body = shape(new THREE.LatheGeometry(V2(prof), 72)), edge = []; for (let i = 0; i < 96; i++) { const a = i / 96 * PI * 2; edge.push(new THREE.Vector3(Math.cos(a) * 0.458, 0.011 + wave(a) - 0.03, Math.sin(a) * 0.458)); }
    const ring = (y, r) => put(new THREE.TorusGeometry(r, 0.0036, 6, 64), 0, y, 0, PI / 2);
    return [body, new THREE.CylinderGeometry(0.2415, 0.2585, 0.056, 64, 1, true).translate(0, 0.058, 0), join([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true), 160, 0.0062, 6, true), ring(0.031, 0.2595), ring(0.086, 0.2425)])];
  });
  const g = group([[P[0], keep('hatm', () => { const m = adCloth.hat(); m.side = THREE.DoubleSide; return m; })], [P[1], gloss()], [P[2], glow()]]);
  g.position.set(0, 0.1, 0); g.rotation.set(-0.05, 0, 0.06);
  const w = new THREE.Group(); w.add(g); return w;
}
// the glasses: thin black square frames with black glass
export function adShades() {
  const P = keep('shades', () => {
    const outline = (o) => { const s = new THREE.Shape(), a = 0.098 + o, b = 0.068 + o, r = 0.022; s.moveTo(0, b); s.lineTo(a - r, b); s.quadraticCurveTo(a, b, a, b - r); s.lineTo(a - 0.006, -b + r); s.quadraticCurveTo(a - 0.008, -b, a - 0.008 - r, -b); s.lineTo(-a + 0.008 + r, -b); s.quadraticCurveTo(-a + 0.008, -b, -a + 0.006, -b + r); s.lineTo(-a, b - r); s.quadraticCurveTo(-a, b, -a + r, b); s.lineTo(0, b); return s; };
    const F = [], L = [], wire = (pts, r = 0.0048) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 20, r, 6);
    for (const e of [-1, 1]) {
      const fr = outline(0.007); fr.holes = [new THREE.Path(outline(-0.003).getPoints(6))]; const rim = new THREE.ExtrudeGeometry(fr, { depth: 0.012, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1, curveSegments: 6 }), l = new THREE.ShapeGeometry(outline(0), 6);
      F.push(put(rim, e * 0.12, 0, -0.008, 0, -e * 0.08, 0), wire([[e * 0.222, 0.045, 0.006], [e * 0.246, 0.045, 0.03], [e * 0.25, 0.043, 0.14], [e * 0.248, 0.034, 0.24], [e * 0.244, -0.004, 0.29]])); L.push(put(l, e * 0.12, 0, 0, 0, -e * 0.08, 0));
    }
    F.push(new THREE.BoxGeometry(0.044, 0.011, 0.012).translate(0, 0.032, 0));
    return [join(F), join(L)];
  });
  const g = group([[P[0], gloss()], [P[1], lens()]]); g.position.set(0, 0, -0.262);
  const w = new THREE.Group(); w.add(g); return w;
}
// light on a sleeve: a thin band just above the hand (added to a lower arm)
export function adSleeve(arm) {
  arm.geometry.computeBoundingBox(); const b = arm.geometry.boundingBox, y = b.min.y + 0.03, w = b.max.x * 2, d = b.max.z * 2;
  const P = keep('sleeve' + w.toFixed(3), () => [new THREE.BoxGeometry(w + 0.01, 0.012, d + 0.01)]);
  const g = group([[P[0], glow()]]); g.position.y = y; arm.add(g);
}
const AD = 'M51 225V139.31C51 84.56 99.24 47 149.45 47H208V118.7H127.07C108.31 118.7 98.8 133.58 98.8 152.34V225ZM107 171V153.87C107 140.75 121.60 130 137.35 130H208V225H163.8V171Z M223 47H266V225H223ZM273 47H296.56C352.59 47 389 91.92 389 141.23C389 196.34 348.03 225 300.97 225H273V165H322.50C346.93 165 356.11 143.10 381.01 141.5C372.82 129.29 355.93 118.7 333.62 118.7H273Z'; // the AD logo
// the hoodie is drawn on the cloth, front and back: collar, strings, pocket, hem and the AD mark
const canvas = () => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.scale(4, 4); return [c, g]; };
export function adPrint(back) {
  return keep(back ? 'pb' : 'pf', () => {
    const [c, g] = canvas(), [e, k] = canvas(), t = new THREE.CanvasTexture(c), te = new THREE.CanvasTexture(e); t.colorSpace = te.colorSpace = THREE.SRGBColorSpace; t.anisotropy = te.anisotropy = 4;
    k.fillStyle = '#000'; k.fillRect(0, 0, 128, 128);
    const path = (q, pts) => { q.beginPath(); for (const p of pts) p.length === 2 ? (p === pts[0] ? q.moveTo(...p) : q.lineTo(...p)) : q.quadraticCurveTo(...p); };
    const shape = (pts, fill, line, lw = 1.2) => { path(g, pts); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } };
    const lit = (pts, lw = 1.3) => { for (const q of [g, k]) { path(q, pts); q.strokeStyle = INK; q.lineWidth = lw; q.stroke(); } };
    const soft = (pts, a = 0.5, blur = 5) => { g.save(); path(g, pts); g.shadowColor = `rgba(0,0,0,${a})`; g.shadowBlur = blur * 4; g.shadowOffsetY = 6; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 1.2; g.stroke(); g.restore(); };
    if (back) {
      const hood = [[33, 0], [31, 38, 64, 50], [97, 38, 95, 0]]; soft(hood, 0.9, 7); shape(hood, '#1d1f25'); shape([[45, 0], [46, 22, 64, 30], [82, 22, 83, 0]], '#101116', '#2a2d36'); shape([[64, 30], [64, 49]], null, '#0d0e12', 1); shape([[40, 6], [42, 30, 60, 42]], null, 'rgba(255,255,255,.05)', 3); shape([[88, 6], [86, 30, 68, 42]], null, 'rgba(255,255,255,.05)', 3);
      lit(hood, 0.9);
    } else {
      const fold = [[29, 0], [37, 28, 64, 37], [91, 28, 99, 0], [85, 0], [79, 16, 64, 22], [49, 16, 43, 0]], neck = [[43, 0], [49, 16, 64, 22], [79, 16, 85, 0]];
      soft([[29, 0], [37, 28, 64, 37], [91, 28, 99, 0]], 0.95, 7); shape(fold, '#25272e'); shape(neck, '#07080a'); shape([[36, 2], [43, 21, 62, 29]], null, 'rgba(255,255,255,.07)', 3.4); shape([[92, 2], [85, 21, 66, 29]], null, 'rgba(255,255,255,.07)', 3.4); shape([[64, 22], [64, 37]], null, '#0c0d11', 1);
      lit(neck, 0.9);
      const pocket = [[33, 110], [33, 97], [45, 81], [83, 81], [95, 97], [95, 110], [33, 110]]; soft(pocket, 0.9, 6); shape(pocket, 'rgba(38,40,48,.85)', '#0b0c10', 1); shape([[36, 97], [47, 83]], null, 'rgba(255,255,255,.1)', 0.8); shape([[92, 97], [81, 83]], null, 'rgba(255,255,255,.1)', 0.8);
      g.setLineDash([1.6, 1.2]); shape([[47, 83.4], [81, 83.4]], null, 'rgba(150,155,170,.35)', 0.5); g.setLineDash([]);
      for (const s of [-1, 1]) { g.lineCap = 'round'; const str = [[64 + s * 8, 31], [64 + s * 9.5, 45, 64 + s * 8.4, 59]]; g.save(); g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 10; g.shadowOffsetX = 5; path(g, str); g.strokeStyle = '#4b4e59'; g.lineWidth = 2.1; g.stroke(); g.restore(); path(g, [str[0], [64 + s * 9.2, 45, 64 + s * 8.1, 58]]); g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 0.7; g.stroke(); g.fillStyle = '#08090c'; g.fillRect(64 + s * 8.4 - 1.3, 57.5, 2.6, 5); }
      // the AD mark: black, with a dark blue outline
      const mark = new Path2D(AD), k0 = 33 / 338; for (const w of [g, k]) { w.save(); w.translate(80, 43); w.scale(k0, k0); w.translate(-51, -47); if (w === g) { w.fillStyle = '#0b0c10'; w.fill(mark, 'evenodd'); } w.lineJoin = 'round'; w.strokeStyle = INK; w.shadowColor = '#0a2cff'; w.shadowBlur = 14; w.lineWidth = 9; w.stroke(mark); w.restore(); }
    }
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.86, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, emissive: 0xffffff, emissiveMap: te, emissiveIntensity: 0.7 });
  });
}
