// Sword Skill "Crimson Bloom": a 5-hit melee combo with glowing, many-lined slash arcs.
// Press H with a melee weapon out. Rising slash, spin, dash slash, X slash, then a leap and a ground slam.
import * as THREE from 'three';

export const SKILL = { time: 1.95, cd: 12, name: 'CRIMSON BLOOM' };
// when each hit lands: [time, range, arc (cos of half angle, -1 = all around), damage, slash look]
export const HITS = [
  [0.16, 3.6, 0.2, 14, { roll: -0.95, y: 1.3, r: 1.6, sweep: 2.4, dir: 1, ahead: 0.15 }],
  [0.5, 3.4, -1, 12, { roll: 0.05, y: 1.0, r: 2.3, sweep: 5.9, dir: -1, around: true }],
  [0.86, 4.2, 0.1, 16, { roll: 0.12, y: 1.15, r: 2.0, sweep: 2.8, dir: 1, ahead: 0.6 }],
  [1.12, 3.6, 0.25, 9, { roll: 0.85, y: 1.3, r: 1.6, sweep: 2.4, dir: 1, ahead: 0.15 }],
  [1.24, 3.6, 0.25, 9, { roll: -0.85, y: 1.3, r: 1.6, sweep: 2.4, dir: -1, ahead: 0.15 }],
  [1.68, 5.0, 0.0, 22, { roll: 1.57, y: 1.0, r: 2.2, sweep: 2.6, dir: 1, ahead: 0.5, slam: true }],
];

// the slash look: a band of many thin glowing lines, brightest at the leading edge, fading to the tail
let tex = null;
function slashTex() {
  if (tex) return tex;
  const W = 512, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), im = g.createImageData(W, H), D = im.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / (W - 1), v = y / (H - 1); // u: along the arc (1 = blade), v: across the band (1 = outer edge)
    // crescent: thick at the blade, thin at the tail, lines run along the arc
    const th = 0.18 + 0.82 * Math.pow(u, 0.7), vv = (v - (1 - th)) / th;
    if (vv <= 0) { const i = (y * W + x) * 4; D[i] = D[i + 1] = D[i + 2] = 0; D[i + 3] = 255; continue; }
    const tail = Math.pow(u, 1.4), edge = Math.pow(Math.sin(Math.PI * Math.min(1, vv)), 0.45);
    const lines = 0.62 + 0.38 * Math.pow(0.5 + 0.5 * Math.sin(vv * 46 + Math.sin(vv * 11 + u * 3) * 2.5), 2);
    const rim = Math.exp(-Math.pow((vv - 0.8) / 0.07, 2)) * 1.4 + Math.exp(-Math.pow((u - 0.975) / 0.025, 2)) * vv;
    const feather = Math.min(1, (1 - u) * 22);
    const a = Math.min(1, (tail * edge * lines * (0.55 + 0.6 * vv) * 1.35 + rim * tail) * feather);
    const i = (y * W + x) * 4, hot = Math.min(1, a * 1.4);
    D[i] = 255 * Math.min(1, a * 1.3); D[i + 1] = 255 * hot * hot; D[i + 2] = 255 * Math.min(1, a * 1.15); D[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
// a flat arc made of strips: x = angle, y = radius
function arcGeo(sweep, r0, r1, seg = 40) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, a = u * sweep;
    for (const [r, v] of [[r0, 0], [r1, 1]]) { pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); uv.push(u, v); }
    if (i < seg) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
const geoCache = {};
// each melee weapon's slash color (a skin with its own trail color wins)
const WCOL = { knife: 0x8fe3ff, katana: 0xff4f9a, scythe: 0xb07bff, crownblade: 0xffc23a, daggers: 0x4fffc6, fists: 0xffa24f, chainsaw: 0xff6a2a, axe: 0xff3b3b, shadowreaper: 0x8a3cff, voidedge: 0x6a5cff, bugnet: 0x7fff6a };
export function slashColor(key, fx) {
  if (fx && fx.ribbon && !fx.quiet) { const [r, g, b] = fx.ribbon; return (Math.round(r * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(b * 255); }
  return WCOL[key] || 0xff4f9a;
}
// the slash for a normal swing. style 0 = side slash, 1 = overhead chop, 2 = thrust
export function swingLook(w, style, dir) {
  const big = w.long ? 1.2 : w.key === 'fists' ? 0.7 : w.key === 'axe' || w.key === 'scythe' ? 1.25 : 1;
  if (style === 1) return { roll: 1.45 * dir, y: 1.2, r: 1.35 * big, sweep: 2.0, dir, ahead: 0.1, life: 0.3, small: true };
  if (style === 2) return { roll: 0.35 * dir, y: 1.25, r: 1.75 * big, sweep: 1.2, dir, ahead: 0.25, life: 0.26, small: true };
  return { roll: -0.6 * dir, y: 1.3, r: 1.4 * big, sweep: 2.4, dir, ahead: 0.05, life: 0.32, small: true };
}
// all slashes in the scene
export class SlashFX {
  constructor(scene) { this.scene = scene; this.list = []; }
  // c: the character, h: slash look from HITS, color: main glow
  spawn(c, h, color = 0xff4f9a) {
    const key = h.sweep.toFixed(2), geo = geoCache[key] || (geoCache[key] = arcGeo(h.sweep, 0.5, 1));
    const root = new THREE.Group(), fy = c.yaw;
    root.position.set(c.pos.x - Math.sin(fy) * (h.ahead || 0.4), c.pos.y + h.y, c.pos.z - Math.cos(fy) * (h.ahead || 0.4));
    root.rotation.order = 'YZX'; root.rotation.set(0, fy, h.roll);
    const layers = [];
    // a few copies a bit apart make the thick, many-lined look; the white one is the hot core
    const light = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.65).getHex();
    const L = h.small ? [[1, color, 1, 0], [0.9, light, 0.7, 0.05], [0.82, 0xffffff, 0.4, 0.09]] : [[1, color, 1, 0], [0.93, light, 0.75, 0.05], [1.07, color, 0.55, -0.07], [0.86, 0xffffff, 0.5, 0.1]];
    for (const [s, col, op, off] of L) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: slashTex(), color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.scale.set(h.r * s * (h.dir < 0 ? -1 : 1), 1, h.r * s);
      // the arc starts behind you and sweeps across the front
      m.rotation.y = (h.dir < 0 ? -1 : 1) * (Math.PI / 2 + h.sweep / 2) + off;
      m.renderOrder = 22; root.add(m); layers.push({ m, op });
    }
    this.scene.add(root);
    this.list.push({ root, layers, t: 0, life: h.life || (h.slam ? 0.55 : 0.42), grow: h.around ? 0.25 : 0.12 });
  }
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const s = this.list[i]; s.t += dt;
      const p = s.t / s.life, k = p < 0.12 ? p / 0.12 : Math.max(0, 1 - (p - 0.12) / 0.88);
      for (const L of s.layers) { L.m.material.opacity = k * k * L.op; L.m.material.map.offset.x = -0.25 * (1 - Math.min(1, p * 3)); }
      s.root.scale.setScalar(1 + s.grow * p);
      if (p >= 1) { this.scene.remove(s.root); for (const L of s.layers) L.m.material.dispose(); this.list.splice(i, 1); }
    }
  }
}
// pose for the character during the combo. p = seconds since the skill started
export function skillPose(c, p) {
  const o = { ax: null, ay: 0, az: 0, lx: null, ly: 0, spin: 0, lean: 0, lift: 0, crouch: 0, legs: 0 };
  const e = (a, b) => Math.max(0, Math.min(1, (p - a) / (b - a))), ease = (x) => 1 - Math.pow(1 - x, 3);
  if (p < 0.32) { const k = ease(e(0.02, 0.22)); o.ax = 0.3 + k * 2.6; o.az = 0.9 - k * 1.6; o.lean = 0.12 * k; o.crouch = 0.12 * (1 - k); o.spin = -0.4 + k * 0.8; }
  else if (p < 0.7) { const k = ease(e(0.32, 0.62)); o.ax = 1.57; o.az = -0.25; o.spin = k * Math.PI * 2; o.crouch = 0.15; o.lx = 1.2; o.ly = -0.8; }
  else if (p < 1.05) { const k = ease(e(0.74, 0.95)); o.ax = 1.5; o.ay = 1.1 - k * 2.2; o.lean = -0.45; o.crouch = 0.2; o.legs = 0.7; o.spin = 0.5 - k * 1.0; }
  else if (p < 1.4) { const k1 = ease(e(1.06, 1.16)), k2 = ease(e(1.18, 1.3)); o.ax = 2.6 - (k1 - k2 * 0.3) * 1.6; o.az = 0.7 - k1 * 1.4 + k2 * 1.4; o.spin = 0.3 - k1 * 0.6 + k2 * 0.6; o.lean = -0.1; }
  else { const up = e(1.4, 1.58), down = e(1.6, 1.72); o.ax = 3.0 - ease(down) * 2.3; o.lift = Math.sin(Math.min(1, up) * Math.PI * 0.5) * (1 - down) * 0.6; o.lean = 0.2 - ease(down) * 0.6; o.crouch = down * 0.35; o.legs = (1 - down) * -0.9; }
  return o;
}
