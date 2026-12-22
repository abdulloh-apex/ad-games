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
    root.rotation.order = 'YZX'; root.rotation.set(h.pitch || 0, fy, h.roll);
    const layers = [];
    // a few copies a bit apart make the thick, many-lined look; the white one is the hot core
    const light = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.65).getHex();
    const L = h.thin ? [[1, light, 0.8, 0], [0.95, 0xffffff, 0.45, 0.04]] : h.small ? [[1, color, 1, 0], [0.9, light, 0.7, 0.05], [0.82, 0xffffff, 0.4, 0.09]] : [[1, color, 1, 0], [0.93, light, 0.75, 0.05], [1.07, color, 0.55, -0.07], [0.86, 0xffffff, 0.5, 0.1]];
    for (const [s, col, op, off] of L) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: slashTex(), color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.scale.set(h.r * s * (h.dir < 0 ? -1 : 1), 1, h.r * s);
      // the arc starts behind you and sweeps across the front
      m.rotation.y = (h.dir < 0 ? -1 : 1) * (Math.PI / 2 + h.sweep / 2) + off;
      m.renderOrder = 22; root.add(m); layers.push({ m, op });
    }
    this.scene.add(root);
    this.list.push({ root, layers, t: 0, life: h.life || (h.slam ? 0.55 : 0.42), grow: h.around ? 0.25 : 0.12, vx: h.travel ? -Math.sin(fy) * h.travel : 0, vz: h.travel ? -Math.cos(fy) * h.travel : 0, spinR: h.spinR || 0 });
  }
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const s = this.list[i]; s.t += dt;
      const p = s.t / s.life, k = p < 0.12 ? p / 0.12 : Math.max(0, 1 - (p - 0.12) / 0.88);
      for (const L of s.layers) { L.m.material.opacity = k * k * L.op; L.m.material.map.offset.x = -0.25 * (1 - Math.min(1, p * 3)); }
      s.root.scale.setScalar(1 + s.grow * p); if (s.vx || s.vz) { s.root.position.x += s.vx * dt; s.root.position.z += s.vz * dt; } if (s.spinR) for (const L of s.layers) L.m.rotation.y += s.spinR * dt * 9;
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

// ---------------------------------------------------------------- every melee weapon has its own move
// pose(p, dir, n): p = 0..1 through the swing, dir = +1/-1 (sides swap each swing), n = swing count
// arm: rx up (0 down, 1.57 forward, 3 overhead), ry across the body, rz roll, eR elbow. Body: spin, lean (minus = forward), crouch
// slashes(dir, n): list of [when (0..1 of the swing), look]
const E = { out: (x) => 1 - Math.pow(1 - x, 3), io: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2) };
const seg = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)));
const strike = (p, w = 0.25, s = 0.5) => (p < w ? -0.35 * E.out(p / w) : p < s ? -0.35 + 1.35 * E.out(seg(p, w, s)) : 1 - 0.25 * seg(p, s, 1)); // wind back, snap through, settle
export const MOVES = {
  katana: { name: 'Iai Draw', // a sheathed-style draw cut, then a rising cut
    pose: (p, d, n) => { const k = strike(p, 0.2, 0.42); return n % 2 ? { rx: 0.5 + k * 2.4, ry: d * (0.8 - k * 1.4), rz: -d * 0.3, eR: 0.15, lean: -0.1 * k, spin: d * (0.4 - k * 0.8) } : { rx: 1.45, ry: d * (1.5 - k * 2.9), rz: d * 0.15, eR: 0.1, crouch: 0.14 * Math.sin(Math.min(1, p * 2) * Math.PI), lean: -0.22 * k, spin: d * (0.6 - k * 1.2) }; },
    slashes: (d, n) => n % 2 ? [[0.3, { roll: -1.05 * d, y: 1.35, r: 1.6, sweep: 2.4, dir: d, ahead: 0.05, life: 0.32, small: true }]]
      : [[0.26, { roll: -0.38 * d, y: 1.25, r: 1.7, sweep: 3.0, dir: d, ahead: 0, life: 0.34, small: true }], [0.34, { roll: -0.32 * d, y: 1.3, r: 2.05, sweep: 2.4, dir: d, ahead: 0, life: 0.26, small: true, thin: true }]] },
  knife: { name: 'Twin Flick', // two quick flicks in one swing
    pose: (p, d) => { const a = E.out(seg(p, 0, 0.35)), b = E.out(seg(p, 0.4, 0.75)); return { rx: 1.3 + (a - b) * 0.4, ry: d * (0.7 - a * 1.3 + b * 1.3), rz: d * 0.5 * (a - b), eR: 0.9 - a * 0.7 + b * 0.5, lean: -0.1 }; },
    slashes: (d) => [[0.18, { roll: -0.5 * d, y: 1.3, r: 1.0, sweep: 1.7, dir: d, ahead: 0.15, life: 0.22, small: true }], [0.55, { roll: 0.5 * d, y: 1.2, r: 1.0, sweep: 1.7, dir: -d, ahead: 0.15, life: 0.22, small: true }]] },
  scythe: { name: 'Reaper Wheel', // a full spin with the blade held out
    pose: (p, d) => { const k = E.io(seg(p, 0.05, 0.75)); return { rx: 1.35, ry: d * 1.1, rz: d * 0.2, eR: 0.05, lx: 1.2, ly: -0.6, spin: d * k * Math.PI * 2, crouch: 0.18 * Math.sin(p * Math.PI) }; },
    slashes: (d) => [[0.3, { roll: 0.08, y: 1.0, r: 2.2, sweep: 5.6, dir: d, ahead: 0, life: 0.42, small: true, around: true }]] },
  crownblade: { name: 'Rising Star', // an uppercut that throws the blade to the sky
    pose: (p, d) => { const k = strike(p, 0.18, 0.45); return { rx: 0.15 + k * 2.9, ry: d * 0.15, rz: 0, eR: 0.1, lean: 0.12 * k, crouch: 0.2 * (1 - Math.min(1, p * 2.5)), lift: 0.12 * Math.sin(Math.min(1, p * 1.5) * Math.PI) }; },
    slashes: (d) => [[0.25, { roll: 1.5 * d, y: 1.15, r: 1.75, sweep: 2.5, dir: -1, ahead: 0.2, life: 0.36, small: true }], [0.33, { roll: 1.5 * d, y: 1.2, r: 1.2, sweep: 2.2, dir: -1, ahead: 0.25, life: 0.3, small: true, thin: true }]] },
  daggers: { name: 'Cross Cut', // both blades cross in an X
    pose: (p) => { const k = strike(p, 0.15, 0.45); return { rx: 1.9 - k * 0.6, ry: 1.0 - k * 2.0, rz: 0.3, eR: 0.3, lx: 1.9 - k * 0.6, ly: -1.0 + k * 2.0, lz: -0.3, eL: 0.3, lean: -0.15 * k }; },
    slashes: () => [[0.3, { roll: -0.8, y: 1.3, r: 1.2, sweep: 2.0, dir: 1, ahead: 0.15, life: 0.26, small: true }], [0.3, { roll: 0.8, y: 1.3, r: 1.2, sweep: 2.0, dir: -1, ahead: 0.15, life: 0.26, small: true }]] },
  fists: { name: 'Shock Jab', // a jab that bursts a ring of air
    pose: (p, d) => { const k = strike(p, 0.12, 0.35); return d > 0 ? { rx: 1.5, ry: 0.15, eR: 1.4 - k * 1.35, lean: -0.18 * k, spin: -0.35 * k } : { lx: 1.5, ly: -0.15, eL: 1.4 - k * 1.35, lean: -0.18 * k, spin: 0.35 * k }; },
    slashes: (d) => [[0.3, { roll: 0, pitch: Math.PI / 2, y: 1.35, r: 0.6, sweep: 6.2, dir: 1, ahead: 1.0, life: 0.22, small: true, around: true, spinR: d }]] },
  chainsaw: { name: 'Grinder', // pushes in and shakes
    pose: (p, d, n) => ({ rx: 1.3 + Math.sin(n * 2.1) * 0.08, ry: -0.2 + Math.sin(n * 1.3) * 0.08, eR: 0.5, lx: 1.2, ly: -0.5, eL: 0.6, lean: -0.15 }),
    slashes: (d, n) => (n % 3 ? [] : [[0.2, { roll: (n % 2 ? 0.6 : -0.6), y: 1.2, r: 1.0, sweep: 1.2, dir: d, ahead: 0.5, life: 0.16, small: true }]]) },
  axe: { name: 'Earth Splitter', // a slow lift, then a heavy chop that cracks the ground
    pose: (p) => { const up = E.out(seg(p, 0, 0.32)), dn = E.io(seg(p, 0.34, 0.52)); return { rx: 0.6 + up * 2.5 - dn * 2.8, ry: -0.1, rz: 0, eR: 0.3 - up * 0.2, lx: 0.6 + up * 2.4 - dn * 2.6, ly: -0.25, eL: 0.4, lean: 0.15 * up - 0.45 * dn, crouch: 0.28 * dn * (1 - seg(p, 0.7, 1)) }; },
    slashes: () => [[0.42, { roll: 1.55, y: 1.15, r: 2.0, sweep: 2.4, dir: -1, ahead: 0.35, life: 0.32, small: true }], [0.5, { roll: 0, y: 0.08, r: 1.5, sweep: 6.2, dir: 1, ahead: 1.6, life: 0.4, small: true, around: true }]] },
  shadowreaper: { name: 'Shade Spiral', // a spin with two dark blades of shadow
    pose: (p, d) => { const k = E.io(seg(p, 0.05, 0.7)); return { rx: 1.5, ry: d * 0.9, rz: d * 0.3, eR: 0.1, spin: d * k * Math.PI * 2, lift: 0.1 * Math.sin(p * Math.PI) }; },
    slashes: (d) => [[0.25, { roll: 0.3, y: 1.1, r: 2.0, sweep: 3.0, dir: d, ahead: 0, life: 0.4, small: true }], [0.45, { roll: -0.3, y: 1.3, r: 2.0, sweep: 3.0, dir: -d, ahead: 0, life: 0.4, small: true }]] },
  voidedge: { name: 'Void Wave', // a diagonal cut whose slash keeps flying
    pose: (p, d) => { const k = strike(p, 0.2, 0.45); return { rx: 2.6 - k * 1.5, ry: d * (0.9 - k * 1.8), rz: -d * 0.4, eR: 0.1, lean: -0.25 * k, spin: d * (0.5 - k) }; },
    slashes: (d) => [[0.3, { roll: -0.75 * d, y: 1.3, r: 1.5, sweep: 2.4, dir: d, ahead: 0.2, life: 0.5, small: true, travel: 13 }]] },
  bugnet: { name: 'Net Scoop', // swoops low to high, like catching a bug
    pose: (p, d) => { const k = strike(p, 0.2, 0.55); return { rx: 0.15 + k * 2.3, ry: d * (-0.9 + k * 1.6), rz: d * 0.3, eR: 0.2, lean: -0.3 * (1 - k) + 0.1 * k, crouch: 0.2 * (1 - k) }; },
    slashes: (d) => [[0.35, { roll: 1.0 * d, y: 0.95, r: 1.5, sweep: 2.4, dir: -d, ahead: 0.2, life: 0.32, small: true }]] },
};
