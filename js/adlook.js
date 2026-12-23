// Abdulloh's own avatar: a headless body with a floating black hat and sunglasses, a black hoodie
// with the AD mark in dark blue light, and light on the sleeves. All shapes are made here in code.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const PI = Math.PI, BLUE = 0x1236ff, once = {}, keep = (k, f) => (once[k] ||= f());
const cloth = () => keep('cloth', () => new THREE.MeshStandardMaterial({ color: 0x131418, roughness: 0.86, side: THREE.DoubleSide }));
const navy = () => keep('navy', () => new THREE.MeshStandardMaterial({ color: 0x14245c, roughness: 0.5, side: THREE.DoubleSide }));
const gloss = () => keep('gloss', () => new THREE.MeshStandardMaterial({ color: 0x08090d, roughness: 0.22, metalness: 0.35 }));
const lens = () => keep('lens', () => new THREE.MeshPhysicalMaterial({ color: 0x030406, roughness: 0.05, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide }));
const glow = () => keep('glow', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(BLUE).multiplyScalar(1.25), side: THREE.DoubleSide }));
const put = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); return g; };
const join = (list) => mergeGeometries(list.map((g) => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); return q; }));
const group = (parts) => { const g = new THREE.Group(); for (const [geo, mat] of parts) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); } return g; };

// the hat: a wide brim that dips in front and lifts at the sides, a pinched crown, a dark blue band and a star pin
const dip = (x, z) => 0.075 * (x / 0.44) ** 2 - 0.05 * Math.max(0, -z / 0.44) ** 2 - 0.022 * Math.max(0, z / 0.44) ** 2;
const bend = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), y = p.getY(i), k = Math.min(1, Math.max(0, (r - 0.25) / 0.19)); let Y = y + dip(x, z) * k; if (y > 0.12) { const u = (y - 0.12) / 0.15; Y -= u * 0.055 * Math.exp(-((x / 0.055) ** 2)) * (1 - 0.35 * z / 0.24); p.setX(i, x * (1 - 0.16 * u * Math.max(0, -z / 0.24))); } p.setY(i, Y); } g.computeVertexNormals(); return g; };
const V2 = (l) => l.map(([a, b]) => new THREE.Vector2(a, b));
export function adHat() {
  const P = keep('hat', () => {
    const body = bend(new THREE.LatheGeometry(V2([[0.236, 0], [0.3, 0.002], [0.38, 0.006], [0.436, 0.012], [0.444, 0.02], [0.436, 0.028], [0.36, 0.024], [0.262, 0.026], [0.25, 0.05], [0.246, 0.1], [0.238, 0.15], [0.226, 0.2], [0.2, 0.243], [0.16, 0.264], [0.1, 0.27], [0.05, 0.27], [0, 0.27]]), 72));
    const edge = []; for (let i = 0; i < 72; i++) { const a = i / 72 * PI * 2, x = Math.cos(a) * 0.445, z = Math.sin(a) * 0.445; edge.push(new THREE.Vector3(x, 0.02 + dip(x, z), z)); }
    const ring = (y, r) => put(new THREE.TorusGeometry(r, 0.0045, 6, 60), 0, y, 0, PI / 2);
    const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + PI / 2, q = i % 2 ? 0.017 : 0.037; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
    const star = put(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }), Math.sin(0.5) * 0.262, 0.066, -Math.cos(0.5) * 0.262, 0, -0.5, 0);
    const line = new THREE.CatmullRomCurve3(edge, true);
    return [body, new THREE.CylinderGeometry(0.2505, 0.2565, 0.056, 60, 1, true).translate(0, 0.063, 0), join([new THREE.TubeGeometry(line, 144, 0.0072, 6, true), ring(0.036, 0.258), ring(0.091, 0.2505), star])];
  });
  const g = group([[P[0], cloth()], [P[1], navy()], [P[2], glow()]]);
  g.position.set(0, 0.125, 0); g.rotation.set(-0.04, 0, 0.05);
  const w = new THREE.Group(); w.add(g); return w;
}
// the sunglasses: a thin black frame with black glass
export function adShades() {
  const P = keep('shades', () => {
    // one lens: flat on top, softly rounded below. o moves the outline outward by the same amount everywhere
    const outline = (o) => { const s = new THREE.Shape(), a = 0.103 + o, b = 0.056 + o; s.moveTo(0, b); s.lineTo(a * 0.72, b); s.quadraticCurveTo(a, b, a, b * 0.6); s.bezierCurveTo(a, -b * 0.55, a * 0.62, -b, 0, -b); s.bezierCurveTo(-a * 0.62, -b, -a * 0.94, -b * 0.55, -a * 0.94, b * 0.6); s.quadraticCurveTo(-a * 0.94, b, -a * 0.68, b); s.lineTo(0, b); return s; };
    const F = [], L = [], wire = (pts, r = 0.0042) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 20, r, 6);
    for (const e of [-1, 1]) {
      const rim = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outline(0).getPoints(10).slice(0, -1).map((v) => new THREE.Vector3(v.x * e, v.y, 0)), true), 90, 0.0052, 6, true);
      const l = new THREE.ShapeGeometry(outline(0.001), 14), p = l.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) * e, y = p.getY(i); p.setXYZ(i, x, y, 0); } l.computeVertexNormals();
      F.push(put(rim, e * 0.122, 0, 0, 0, -e * 0.1, 0), wire([[e * 0.224, 0.034, 0.008], [e * 0.246, 0.036, 0.03], [e * 0.25, 0.034, 0.14], [e * 0.248, 0.024, 0.24], [e * 0.244, -0.012, 0.29]])); L.push(put(l, e * 0.122, 0, 0, 0, -e * 0.1, 0));
    }
    F.push(wire([[-0.03, 0.026, -0.006], [0, 0.034, -0.012], [0.03, 0.026, -0.006]]));
    return [join(F), join(L)];
  });
  const g = group([[P[0], gloss()], [P[1], lens()]]); g.position.set(0, 0.015, -0.262);
  const w = new THREE.Group(); w.add(g); return w;
}
// light on a sleeve: a thin band just above the hand (added to a lower arm)
export function adSleeve(arm) {
  arm.geometry.computeBoundingBox(); const b = arm.geometry.boundingBox, y = b.min.y + 0.052, w = b.max.x * 2, d = b.max.z * 2;
  const P = keep('sleeve', () => [new THREE.BoxGeometry(w + 0.014, 0.016, d + 0.014)]);
  const g = group([[P[0], glow()]]); g.position.y = y; arm.add(g);
}
let ready = false;
export const adReady = () => { adPrint(false); return ready; }; // the logo picture has arrived
// the hoodie is drawn on the cloth, front and back: collar, strings, pocket, hem and the AD mark
const canvas = () => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.scale(4, 4); return [c, g]; };
export function adPrint(back) {
  return keep(back ? 'pb' : 'pf', () => {
    const [c, g] = canvas(), [e, k] = canvas(), t = new THREE.CanvasTexture(c), te = new THREE.CanvasTexture(e); t.colorSpace = te.colorSpace = THREE.SRGBColorSpace; t.anisotropy = te.anisotropy = 4;
    k.fillStyle = '#000'; k.fillRect(0, 0, 128, 128);
    const path = (q, pts) => { q.beginPath(); for (const p of pts) p.length === 2 ? (p === pts[0] ? q.moveTo(...p) : q.lineTo(...p)) : q.quadraticCurveTo(...p); };
    const shape = (pts, fill, line, lw = 1.2) => { path(g, pts); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } };
    const lit = (pts, lw = 1.3) => { for (const q of [g, k]) { path(q, pts); q.strokeStyle = '#0a35f0'; q.lineWidth = lw; q.stroke(); } };
    g.fillStyle = '#0e0f13'; g.fillRect(0, 115, 128, 13); g.fillStyle = 'rgba(255,255,255,.05)'; for (let x = 2; x < 128; x += 4) g.fillRect(x, 116, 1.4, 12);
    if (back) {
      shape([[33, 0], [32, 36, 64, 48], [96, 36, 95, 0]], '#1d1f26', '#30333f', 1.4); shape([[44, 0], [45, 22, 64, 30], [83, 22, 84, 0]], '#14151a', '#282b35'); shape([[64, 30], [64, 47]], null, '#30333f');
      lit([[33, 0], [32, 36, 64, 48], [96, 36, 95, 0]], 1);
    } else {
      shape([[30, 0], [38, 26, 64, 35], [90, 26, 98, 0], [84, 0], [78, 15, 64, 21], [50, 15, 44, 0]], '#1f2129', '#30333f'); shape([[44, 0], [50, 15, 64, 21], [78, 15, 84, 0]], '#050609');
      lit([[44, 0], [50, 15, 64, 21], [78, 15, 84, 0]], 1); shape([[64, 21], [64, 35]], null, '#30333f');
      shape([[34, 106], [34, 95], [46, 80], [82, 80], [94, 95], [94, 106]], '#191b21', '#30333f');
      for (const s of [-1, 1]) { g.lineCap = 'round'; path(g, [[64 + s * 8, 30], [64 + s * 9.5, 44, 64 + s * 8.5, 57]]); g.strokeStyle = '#e4e7ee'; g.lineWidth = 2.2; g.stroke(); g.fillStyle = '#1f3cf0'; g.fillRect(64 + s * 8.5 - 1.4, 56, 2.8, 5); }
      const im = new Image(); im.onload = () => {
        const [m, q] = canvas(); q.drawImage(im, 80, 43, 32, 32 * 178 / 338); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#0a3cff'; q.fillRect(0, 0, 128, 128);
        for (const w of [g, k]) { w.save(); w.shadowColor = '#0030ff'; w.shadowBlur = 18; w.drawImage(m, 0, 0, 128, 128); w.shadowBlur = 9; w.drawImage(m, 0, 0, 128, 128); w.restore(); } t.needsUpdate = te.needsUpdate = ready = true;
      }; im.src = 'assets/brand/ad.svg';
    }
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.86, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, emissive: 0xffffff, emissiveMap: te, emissiveIntensity: 0.62 });
  });
}
