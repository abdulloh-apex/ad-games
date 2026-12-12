import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// hands: two (rifle style) | heavy | shoulder | one (pistol style) | melee | util
// sight: [height, z] of the sight point in gun space (used to line up aiming)
export const WEAPONS = {
  rifle: { name: 'ASSAULT RIFLE', short: 'AR', type: 'gun', auto: true, dmg: 19, head: 1.6, rate: 0.1, mag: 30, reload: 1.8, spread: 0.02, adsSpread: 0.0035, moveSpread: 0.03, recoil: 0.0115, range: 140, falloff: [28, 60, 0.72], adsFov: 0.72, speed: 1, draw: 0.4, hands: 'two', fore: -0.4, sight: [0.118, -0.06], snd: 'rifle', rel: 'mag', desc: 'Reliable full-auto all-rounder.' },
  burst: { name: 'BURST RIFLE', short: 'BR', type: 'gun', burst: 3, burstGap: 0.075, dmg: 23, head: 1.6, rate: 0.42, mag: 24, reload: 1.9, spread: 0.015, adsSpread: 0.002, moveSpread: 0.025, recoil: 0.009, range: 150, falloff: [35, 70, 0.75], adsFov: 0.7, speed: 1, draw: 0.4, hands: 'two', fore: -0.3, sight: [0.12, -0.22], snd: 'burst', rel: 'mag', desc: '3-round bursts. Deadly at mid range.' },
  shotgun: { name: 'SHOTGUN', short: 'SG', type: 'gun', pellets: 8, dmg: 12, head: 1.35, rate: 0.9, mag: 6, reload: 2.3, spread: 0.085, adsSpread: 0.062, moveSpread: 0.01, recoil: 0.04, range: 60, falloff: [7, 22, 0.25], adsFov: 0.85, speed: 1.02, draw: 0.45, hands: 'two', fore: -0.42, sight: [0.087, -0.73], snd: 'shotgun', rel: 'shell', pump: true, desc: 'Huge damage up close.' },
  sniper: { name: 'SNIPER', short: 'SN', type: 'gun', dmg: 88, head: 1.9, rate: 1.25, mag: 5, reload: 2.5, spread: 0.07, adsSpread: 0, moveSpread: 0.05, recoil: 0.05, range: 320, falloff: [300, 320, 1], adsFov: 0.3, speed: 0.92, draw: 0.5, hands: 'two', fore: -0.42, sight: [0.12, -0.06], scope: true, snd: 'sniper', rel: 'mag', bolt: true, desc: 'One headshot, one elimination.' },
  minigun: { name: 'MINIGUN', short: 'MG', type: 'gun', auto: true, spin: 0.55, dmg: 11, head: 1.4, rate: 0.05, mag: 150, reload: 3.4, spread: 0.04, adsSpread: 0.026, moveSpread: 0.02, recoil: 0.0035, range: 110, falloff: [25, 55, 0.7], adsFov: 0.88, speed: 0.78, draw: 0.7, hands: 'heavy', fore: -0.2, sight: [0.17, -0.05], snd: 'minigun', rel: 'mag', desc: 'Spins up, then shreds everything.' },
  rpg: { name: 'RPG', short: 'RPG', type: 'rocket', dmg: 110, radius: 5.5, rate: 0.6, mag: 1, reload: 2.4, spread: 0.004, adsSpread: 0.001, moveSpread: 0.01, recoil: 0.06, projSpeed: 44, adsFov: 0.8, speed: 0.92, draw: 0.5, hands: 'shoulder', fore: -0.3, sight: [0.17, -0.25], snd: 'rpg', rel: 'rocket', desc: 'Explosive rockets. Try rocket jumping!' },
  pistol: { name: 'HANDGUN', short: 'HG', type: 'gun', auto: false, dmg: 24, head: 1.75, rate: 0.15, mag: 12, reload: 1.3, spread: 0.011, adsSpread: 0.003, moveSpread: 0.018, recoil: 0.02, range: 110, falloff: [22, 50, 0.75], adsFov: 0.85, speed: 1.06, draw: 0.3, hands: 'one', sight: [0.088, -0.19], snd: 'pistol', rel: 'mag', desc: 'Fast, accurate sidearm.' },
  uzi: { name: 'UZI', short: 'UZ', type: 'gun', auto: true, dmg: 12, head: 1.45, rate: 0.065, mag: 32, reload: 1.6, spread: 0.03, adsSpread: 0.012, moveSpread: 0.012, recoil: 0.008, range: 90, falloff: [15, 40, 0.65], adsFov: 0.85, speed: 1.08, draw: 0.3, hands: 'one', sight: [0.108, -0.15], snd: 'uzi', rel: 'mag', desc: 'Sprays bullets while you run.' },
  revolver: { name: 'REVOLVER', short: 'RV', type: 'gun', dmg: 46, head: 1.6, rate: 0.5, mag: 6, reload: 2.1, spread: 0.012, adsSpread: 0.002, moveSpread: 0.02, recoil: 0.045, range: 130, falloff: [30, 70, 0.8], adsFov: 0.8, speed: 1.04, draw: 0.35, hands: 'one', sight: [0.092, -0.25], snd: 'revolver', rel: 'cyl', desc: 'Slow, heavy hitting shots.' },
  knife: { name: 'KNIFE', short: 'KN', type: 'melee', dmg: 50, rate: 0.5, range: 2.7, arc: 0.55, speed: 1.18, draw: 0.2, swing: 0.32, hands: 'melee', desc: 'Fast melee. Backstabs deal double.' },
  katana: { name: 'KATANA', short: 'KT', type: 'melee', dmg: 58, rate: 0.62, range: 3.3, arc: 0.4, speed: 1.15, draw: 0.3, swing: 0.4, hands: 'melee', long: true, desc: 'Long reach, wide slashes.' },
  scythe: { name: 'SCYTHE', short: 'SC', type: 'melee', dmg: 72, rate: 0.85, range: 3.7, arc: 0.3, speed: 1.1, draw: 0.35, swing: 0.5, hands: 'melee', long: true, multi: true, desc: 'Sweeps everyone in front of you.' },
  grenade: { name: 'GRENADE', short: 'GR', type: 'throw', kind: 'frag', count: 2, dmg: 105, radius: 6.5, fuse: 2.0, rate: 0.75, speed: 1.08, draw: 0.25, hands: 'util', desc: 'Bounces, then explodes.' },
  flashbang: { name: 'FLASHBANG', short: 'FB', type: 'throw', kind: 'flash', count: 2, radius: 22, fuse: 1.1, rate: 0.75, speed: 1.08, draw: 0.25, hands: 'util', desc: 'Blinds anyone looking at it.' },
  medkit: { name: 'MEDKIT', short: 'MK', type: 'heal', count: 2, heal: 50, rate: 1.0, use: 0.85, speed: 0.92, draw: 0.3, hands: 'util', desc: 'Heals 50 health. 2 per round.' },
};
for (const k in WEAPONS) WEAPONS[k].key = k;

const _col = new THREE.Color();
function part(geo, color, x, y, z, rx = 0, ry = 0, rz = 0) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  g.translate(x, y, z);
  _col.setHex(color);
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c[i * 3] = _col.r; c[i * 3 + 1] = _col.g; c[i * 3 + 2] = _col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}
const bx = (w, h, d, color, x, y, z, rx, ry, rz) => part(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz);
const cyl = (r, h, color, x, y, z, rx = 0, ry = 0, rz = 0, seg = 10) => part(new THREE.CylinderGeometry(r, r, h, seg), color, x, y, z, rx, ry, rz);

const DARK = 0x4a515c, MID = 0x5d6572, BLACK = 0x2c3036, ACC = 0xf2b33d, TAN = 0xc9b48a, WOOD = 0x8a5a33, OLIVE = 0x56663f, SILVER = 0xc9d0d8, RED = 0xd63a3a, GOLD = 0xe8b830;
const HALF = Math.PI / 2;

const BUILD = {
  rifle: () => ({
    parts: [
      bx(0.08, 0.11, 0.42, DARK, 0, 0.02, -0.1), bx(0.082, 0.022, 0.2, ACC, 0, -0.02, -0.08), bx(0.075, 0.085, 0.26, MID, 0, 0.012, -0.42),
      bx(0.036, 0.036, 0.17, BLACK, 0, 0.025, -0.63), bx(0.05, 0.05, 0.05, BLACK, 0, 0.025, -0.73), bx(0.05, 0.13, 0.06, BLACK, 0, -0.09, 0.04, -0.3),
      bx(0.065, 0.11, 0.24, DARK, 0, 0.0, 0.23), bx(0.07, 0.05, 0.03, BLACK, 0, -0.01, 0.36), bx(0.05, 0.02, 0.11, BLACK, 0, 0.085, -0.06),
      bx(0.008, 0.05, 0.06, BLACK, 0.027, 0.118, -0.06), bx(0.008, 0.05, 0.06, BLACK, -0.027, 0.118, -0.06), bx(0.062, 0.008, 0.06, BLACK, 0, 0.146, -0.06),
    ],
    sub: { mag: { parts: [bx(0.055, 0.19, 0.09, BLACK, 0, -0.12, -0.13, 0.18)] } },
    muzzle: [0, 0.025, -0.77], dot: [0, 0.118, -0.06],
  }),
  burst: () => ({
    parts: [
      bx(0.085, 0.12, 0.5, TAN, 0, 0.02, 0), bx(0.03, 0.03, 0.32, BLACK, 0, 0.095, -0.04), bx(0.03, 0.035, 0.02, BLACK, 0, 0.11, 0.06),
      bx(0.01, 0.035, 0.01, BLACK, 0, 0.11, -0.22), bx(0.036, 0.036, 0.2, BLACK, 0, 0.03, -0.34), bx(0.05, 0.12, 0.06, BLACK, 0, -0.09, -0.02, -0.25),
      bx(0.07, 0.12, 0.04, BLACK, 0, 0.0, 0.26), bx(0.087, 0.02, 0.22, BLACK, 0, -0.03, -0.1),
    ],
    sub: { mag: { parts: [bx(0.05, 0.17, 0.08, BLACK, 0, -0.1, 0.13, 0.1)] } },
    muzzle: [0, 0.03, -0.45],
  }),
  shotgun: () => ({
    parts: [
      bx(0.08, 0.1, 0.26, DARK, 0, 0.02, -0.05), bx(0.045, 0.045, 0.62, BLACK, 0, 0.05, -0.46), bx(0.04, 0.04, 0.45, DARK, 0, 0.0, -0.4),
      bx(0.065, 0.11, 0.3, WOOD, 0, -0.01, 0.22, 0.08), bx(0.05, 0.12, 0.06, WOOD, 0, -0.08, 0.05, -0.3), bx(0.012, 0.014, 0.012, 0xffffff, 0, 0.08, -0.73),
    ],
    sub: { pump: { parts: [bx(0.068, 0.062, 0.18, WOOD, 0, -0.005, -0.42)] } },
    muzzle: [0, 0.05, -0.78],
  }),
  sniper: () => ({
    parts: [
      bx(0.08, 0.1, 0.38, OLIVE, 0, 0.02, -0.05), bx(0.032, 0.032, 0.62, BLACK, 0, 0.035, -0.55), bx(0.05, 0.045, 0.07, BLACK, 0, 0.035, -0.88),
      bx(0.055, 0.055, 0.32, BLACK, 0, 0.12, -0.06), bx(0.07, 0.07, 0.06, BLACK, 0, 0.12, -0.24), bx(0.065, 0.065, 0.05, BLACK, 0, 0.12, 0.12),
      bx(0.02, 0.04, 0.03, BLACK, 0, 0.08, -0.12), bx(0.02, 0.04, 0.03, BLACK, 0, 0.08, 0.02), bx(0.05, 0.12, 0.06, OLIVE, 0, -0.08, 0.06, -0.3),
      bx(0.065, 0.13, 0.32, OLIVE, 0, -0.01, 0.3), bx(0.05, 0.03, 0.15, OLIVE, 0, 0.07, 0.28),
    ],
    sub: {
      bolt: { parts: [bx(0.07, 0.018, 0.018, SILVER, 0.06, 0.05, 0.04), bx(0.03, 0.03, 0.03, SILVER, 0.1, 0.05, 0.04)] },
      mag: { parts: [bx(0.05, 0.08, 0.09, BLACK, 0, -0.07, -0.05)] },
    },
    muzzle: [0, 0.035, -0.93],
  }),
  minigun: () => {
    const bar = [];
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; bar.push(bx(0.03, 0.03, 0.55, BLACK, Math.cos(a) * 0.045, 0.02 + Math.sin(a) * 0.045, -0.45)); }
    bar.push(bx(0.13, 0.13, 0.03, DARK, 0, 0.02, -0.7), bx(0.12, 0.12, 0.03, DARK, 0, 0.02, -0.45));
    return {
      parts: [
        bx(0.16, 0.16, 0.32, DARK, 0, 0.02, -0.05), bx(0.03, 0.03, 0.22, BLACK, 0, 0.15, -0.05), bx(0.03, 0.05, 0.03, BLACK, 0, 0.12, -0.15),
        bx(0.03, 0.05, 0.03, BLACK, 0, 0.12, 0.05), bx(0.05, 0.12, 0.06, BLACK, 0, -0.1, 0.05, -0.2), bx(0.12, 0.13, 0.15, OLIVE, 0.11, -0.04, 0.0),
        bx(0.165, 0.03, 0.2, ACC, 0, -0.04, -0.05),
      ],
      sub: { barrels: { parts: bar, pivot: [0, 0.02, -0.45] } },
      muzzle: [0, 0.02, -0.75],
    };
  },
  rpg: () => ({
    parts: [
      bx(0.12, 0.12, 0.95, OLIVE, 0, 0.06, -0.12), bx(0.15, 0.15, 0.06, DARK, 0, 0.06, 0.36), bx(0.13, 0.13, 0.04, DARK, 0, 0.06, -0.58),
      bx(0.05, 0.12, 0.06, BLACK, 0, -0.07, 0.0, -0.2), bx(0.05, 0.12, 0.06, BLACK, 0, -0.07, -0.3), bx(0.02, 0.05, 0.02, BLACK, 0, 0.145, -0.25),
      bx(0.04, 0.03, 0.02, BLACK, 0, 0.135, 0.05),
    ],
    sub: { rocket: { parts: [part(new THREE.ConeGeometry(0.075, 0.24, 8), RED, 0, 0.06, -0.74, -HALF), bx(0.085, 0.085, 0.07, OLIVE, 0, 0.06, -0.6)] } },
    muzzle: [0, 0.06, -0.62],
  }),
  pistol: () => ({
    parts: [
      bx(0.05, 0.055, 0.25, 0x30343b, 0, 0.045, -0.08), bx(0.046, 0.032, 0.2, BLACK, 0, 0.005, -0.07), bx(0.046, 0.13, 0.07, BLACK, 0, -0.065, 0.02, -0.22),
      bx(0.052, 0.01, 0.05, ACC, 0, 0.074, 0.02), bx(0.01, 0.016, 0.012, 0xffffff, 0, 0.08, -0.19), bx(0.01, 0.016, 0.012, 0xffffff, 0.013, 0.08, 0.03),
      bx(0.01, 0.016, 0.012, 0xffffff, -0.013, 0.08, 0.03),
    ],
    sub: { mag: { parts: [bx(0.036, 0.04, 0.05, BLACK, 0, -0.14, 0.04, -0.22)] } },
    muzzle: [0, 0.045, -0.21],
  }),
  uzi: () => ({
    parts: [
      bx(0.06, 0.085, 0.24, DARK, 0, 0.045, -0.06), bx(0.025, 0.025, 0.06, BLACK, 0, 0.05, -0.21), bx(0.045, 0.13, 0.06, BLACK, 0, -0.05, 0.0, -0.1),
      bx(0.04, 0.06, 0.04, BLACK, 0, -0.02, -0.13), bx(0.01, 0.02, 0.01, BLACK, 0, 0.098, -0.15), bx(0.02, 0.02, 0.01, BLACK, 0, 0.098, 0.03),
      bx(0.062, 0.012, 0.1, ACC, 0, 0.09, -0.05),
    ],
    sub: { mag: { parts: [bx(0.035, 0.12, 0.045, BLACK, 0, -0.15, 0.01, -0.1)] } },
    muzzle: [0, 0.05, -0.25],
  }),
  revolver: () => ({
    parts: [
      bx(0.04, 0.045, 0.2, SILVER, 0, 0.05, -0.16), bx(0.03, 0.025, 0.16, SILVER, 0, 0.02, -0.14), bx(0.045, 0.07, 0.1, SILVER, 0, 0.035, 0.0),
      bx(0.042, 0.12, 0.06, WOOD, 0, -0.06, 0.05, -0.35), bx(0.015, 0.03, 0.02, SILVER, 0, 0.08, 0.05), bx(0.008, 0.02, 0.01, SILVER, 0, 0.082, -0.25),
    ],
    sub: { cyl: { parts: [bx(0.066, 0.066, 0.08, 0x8a9099, 0, 0.035, -0.035), bx(0.07, 0.03, 0.06, 0x8a9099, 0, 0.035, -0.035)], pivot: [0, 0.035, -0.035] } },
    muzzle: [0, 0.05, -0.27],
  }),
  knife: () => ({
    parts: [
      bx(0.036, 0.042, 0.13, BLACK, 0, 0, 0.02), bx(0.05, 0.065, 0.016, 0x555b66, 0, 0, -0.05), bx(0.012, 0.048, 0.22, 0xd4dbe3, 0, 0.004, -0.165),
      bx(0.011, 0.026, 0.05, 0xd4dbe3, 0, 0.014, -0.295), bx(0.013, 0.008, 0.2, ACC, 0, -0.018, -0.16),
    ],
    muzzle: [0, 0, -0.3],
  }),
  katana: () => ({
    parts: [
      bx(0.036, 0.036, 0.26, 0x1a1a1a, 0, 0, 0.06), bx(0.04, 0.012, 0.03, RED, 0, 0.02, 0.0), bx(0.04, 0.012, 0.03, RED, 0, 0.02, 0.1),
      bx(0.09, 0.09, 0.02, GOLD, 0, 0, -0.08), bx(0.012, 0.05, 0.8, 0xdfe5ec, 0, 0.005, -0.49), bx(0.011, 0.03, 0.06, 0xdfe5ec, 0, 0.012, -0.92),
      bx(0.013, 0.01, 0.78, 0xffffff, 0, -0.018, -0.48),
    ],
    muzzle: [0, 0, -0.9],
  }),
  scythe: () => ({
    parts: [
      bx(0.036, 0.036, 1.3, WOOD, 0, 0, -0.35), bx(0.05, 0.05, 0.05, DARK, 0, 0, -0.98), bx(0.05, 0.05, 0.05, DARK, 0, 0, 0.25),
      bx(0.012, 0.55, 0.1, 0xb8c0c8, 0, -0.26, -1.0, 0.25), bx(0.011, 0.14, 0.07, 0xb8c0c8, 0, -0.55, -0.9, 0.7), bx(0.014, 0.5, 0.02, 0xffffff, 0, -0.24, -0.95, 0.25),
    ],
    muzzle: [0, -0.3, -1.0],
  }),
  grenade: () => ({
    parts: [
      part(new THREE.IcosahedronGeometry(0.058, 1), 0x4f7d3a, 0, 0, 0), cyl(0.022, 0.03, 0x8a8f98, 0, 0.065, 0),
      bx(0.012, 0.07, 0.02, 0x8a8f98, 0.025, 0.04, 0, 0, 0, -0.3), part(new THREE.TorusGeometry(0.014, 0.004, 4, 8), 0xd0d4da, -0.02, 0.085, 0),
    ],
    muzzle: [0, 0, 0],
  }),
  flashbang: () => ({
    parts: [cyl(0.036, 0.12, 0x9aa3ad, 0, 0, 0), cyl(0.038, 0.02, 0x3a3f46, 0, 0.03, 0), cyl(0.02, 0.025, 0x6b7280, 0, 0.07, 0), bx(0.012, 0.08, 0.02, 0x6b7280, 0.03, 0.03, 0, 0, 0, -0.2), part(new THREE.TorusGeometry(0.014, 0.004, 4, 8), 0xd0d4da, -0.02, 0.09, 0)],
    muzzle: [0, 0, 0],
  }),
  medkit: () => ({
    parts: [bx(0.22, 0.15, 0.08, 0xf2f2f2, 0, 0.04, -0.04), bx(0.04, 0.11, 0.012, RED, 0, 0.04, -0.083), bx(0.11, 0.04, 0.012, RED, 0, 0.04, -0.083), bx(0.09, 0.02, 0.02, DARK, 0, 0.125, -0.04), bx(0.224, 0.02, 0.082, RED, 0, -0.025, -0.04)],
    muzzle: [0, 0, 0],
  }),
};

const cache = {};
export function getWeaponData(key) {
  if (!cache[key]) {
    const b = BUILD[key]();
    const sub = {};
    const subParts = [];
    for (const [n, s] of Object.entries(b.sub || {})) {
      subParts.push(...s.parts.map((p) => p.clone()));
      const g = mergeGeometries(s.parts);
      const pv = s.pivot || [0, 0, 0];
      g.translate(-pv[0], -pv[1], -pv[2]);
      g.computeVertexNormals();
      sub[n] = { geo: g, pivot: new THREE.Vector3(...pv) };
    }
    const all = mergeGeometries([...b.parts.map((p) => p.clone()), ...subParts]);
    const geo = mergeGeometries(b.parts);
    geo.computeVertexNormals();
    cache[key] = { geo, sub, all, muzzle: new THREE.Vector3(...b.muzzle), dot: b.dot ? new THREE.Vector3(...b.dot) : null };
  }
  return cache[key];
}

export const baseGunMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.15 });
const wrapMats = {};
export function wrapMaterial(wrap) {
  if (!wrap || wrap.id === 'w_none') return baseGunMaterial;
  if (!wrapMats[wrap.id]) {
    wrapMats[wrap.id] = new THREE.MeshStandardMaterial({
      vertexColors: true, color: wrap.color, roughness: wrap.metal ? 0.3 : 0.45, metalness: wrap.metal ? 0.65 : 0.15, emissive: wrap.glow || 0x000000,
    });
  }
  return wrapMats[wrap.id];
}
const dotMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });

// returns a Group; moving parts (mag, pump, bolt, cyl, barrels, rocket) are in userData.subs
export function makeWeaponMesh(key, { material = baseGunMaterial, dot = false, shadow = false } = {}) {
  const d = getWeaponData(key);
  const g = new THREE.Group();
  const main = new THREE.Mesh(d.geo, material);
  main.castShadow = shadow;
  g.add(main);
  g.userData.subs = {};
  for (const [n, s] of Object.entries(d.sub)) {
    const m = new THREE.Mesh(s.geo, material);
    m.position.copy(s.pivot);
    m.userData.base = s.pivot.clone();
    m.castShadow = shadow;
    g.add(m);
    g.userData.subs[n] = m;
  }
  g.userData.muzzle = d.muzzle;
  if (dot && d.dot) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.006, 0.002), dotMat);
    m.position.copy(d.dot);
    g.add(m);
  }
  return g;
}

// side-view silhouette icon generated from the 3D model
export function drawIcon(canvas, key, W = 116, H = 60) {
  const g = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;
  g.clearRect(0, 0, W, H);
  const p = getWeaponData(key).all.attributes.position.array;
  let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
  for (let i = 0; i < p.length; i += 3) {
    const u = -p[i + 2], v = p[i + 1];
    if (u < minU) minU = u; if (u > maxU) maxU = u; if (v < minV) minV = v; if (v > maxV) maxV = v;
  }
  const s = Math.min((W - 10) / (maxU - minU), (H - 10) / (maxV - minV));
  const ox = W / 2 - ((minU + maxU) / 2) * s, oy = H / 2 + ((minV + maxV) / 2) * s;
  g.fillStyle = '#fff';
  for (let i = 0; i < p.length; i += 9) {
    g.beginPath();
    g.moveTo(ox - p[i + 2] * s, oy - p[i + 1] * s);
    g.lineTo(ox - p[i + 5] * s, oy - p[i + 4] * s);
    g.lineTo(ox - p[i + 8] * s, oy - p[i + 7] * s);
    g.closePath();
    g.fill();
  }
}
