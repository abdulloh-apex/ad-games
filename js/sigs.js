// Hand-made, keyframed animations for the special weapons (Void Edge, Shadow Reaper, Bug Net, Chase's AR, August's weapon).
// A clip is [seconds, keys]. A key is [time 0..1, { channels }, ease into the NEXT key]. Missing channels are 0.
// Channels: x y z (hands move, metres) rx ry rz (hands turn) | gx gy gz grx gry grz (only the weapon, in the hand) | Lx Ly Lz (left hand) | s (size) | mag (magazine down)
// Between keys the motion follows a smooth Catmull-Rom curve; the ease bends time inside one step (in = speeds up, out = slows down).
const CH = ['x', 'y', 'z', 'rx', 'ry', 'rz', 'gx', 'gy', 'gz', 'grx', 'gry', 'grz', 'Lx', 'Ly', 'Lz', 's', 'mag'];
const EASE = {
  l: (u) => u,
  io: (u) => u * u * (3 - 2 * u),
  in: (u) => u * u * u,
  in2: (u) => u * u,
  out: (u) => 1 - Math.pow(1 - u, 3),
  out2: (u) => 1 - (1 - u) * (1 - u),
  snap: (u) => 1 - Math.pow(1 - u, 5),
  back: (u) => { const k = 1.7; const t = u - 1; return t * t * ((k + 1) * t + k) + 1; },
};
const cr = (p0, p1, p2, p3, u) => { const u2 = u * u, u3 = u2 * u; return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3); };
const v = (k, c) => (k ? (k[1][c] ?? (c === 's' ? 1 : 0)) : c === 's' ? 1 : 0);
export function sample(keys, p, out) {
  p = Math.max(0, Math.min(1, p));
  let i = 0; while (i < keys.length - 2 && p > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1] || a, t0 = a[0], t1 = b[0];
  let u = t1 > t0 ? (p - t0) / (t1 - t0) : 1; u = (EASE[a[2] || 'io'] || EASE.io)(Math.max(0, Math.min(1, u)));
  const k0 = keys[Math.max(0, i - 1)], k3 = keys[Math.min(keys.length - 1, i + 2)];
  for (const c of CH) out[c] = cr(v(k0, c), v(a, c), v(b, c), v(k3, c), u);
  return out;
}
const K = (t, o = {}, e) => [t, o, e];
// ---------------------------------------------------------------- MELEE
// sword (Void Edge): three different cuts that chain into a combo
const SWORD = [
  // 1: diagonal cut, top right to bottom left
  [K(0, {}, 'out2'), K(0.24, { x: 0.05, y: 0.06, z: 0.02, rx: 0.45, ry: -0.2, rz: -0.5 }, 'in'), K(0.42, { x: -0.1, y: -0.03, z: -0.05, rx: -0.15, ry: 0.3, rz: 0.8 }, 'out'), K(0.62, { x: -0.12, y: -0.05, z: -0.04, rx: -0.2, ry: 0.32, rz: 0.9 }, 'io'), K(1, {})],
  // 2: rising backhand, bottom left to top right
  [K(0, {}, 'out2'), K(0.24, { x: -0.08, y: -0.05, rx: -0.2, ry: 0.25, rz: 0.7 }, 'in'), K(0.42, { x: 0.08, y: 0.04, z: -0.05, rx: 0.15, ry: -0.3, rz: -0.7 }, 'out'), K(0.62, { x: 0.09, y: 0.05, z: -0.03, rx: 0.18, ry: -0.32, rz: -0.75 }, 'io'), K(1, {})],
  // 3: overhead chop, the heavy one
  [K(0, {}, 'out2'), K(0.3, { y: 0.09, z: 0.04, rx: 0.75, rz: 0.1 }, 'in'), K(0.46, { x: -0.03, y: -0.06, z: -0.12, rx: -0.6, rz: 0.12 }, 'snap'), K(0.6, { x: -0.03, y: -0.05, z: -0.11, rx: -0.55, rz: 0.12 }, 'io'), K(1, {})],
];
// scythe (Shadow Reaper): wide reaping sweeps
const SCYTHE = [
  // 1: a wide reap from right to left
  [K(0, {}, 'out2'), K(0.26, { x: 0.06, y: 0.02, rx: 0.2, ry: -0.5, rz: -0.3 }, 'in'), K(0.44, { x: -0.1, y: -0.03, z: -0.05, rx: -0.15, ry: 0.3, rz: 0.8 }, 'out'), K(0.64, { x: -0.1, y: -0.04, z: -0.04, rx: -0.18, ry: 0.33, rz: 0.85 }, 'io'), K(1, {})],
  // 2: back the other way, low and fast
  [K(0, {}, 'out2'), K(0.24, { x: -0.08, y: -0.05, rx: -0.2, ry: 0.25, rz: 0.7 }, 'in'), K(0.42, { x: 0.08, y: 0.03, z: -0.05, rx: 0.1, ry: -0.35, rz: -0.6 }, 'out'), K(0.62, { x: 0.09, y: 0.03, z: -0.03, rx: 0.12, ry: -0.38, rz: -0.65 }, 'io'), K(1, {})],
  // 3: the blade twirls once, then comes down hard
  [K(0, {}, 'out2'), K(0.32, { y: 0.09, z: 0.04, rx: 0.75, rz: 0.1, grz: -6.28 }, 'in'), K(0.48, { x: -0.03, y: -0.06, z: -0.12, rx: -0.6, rz: 0.12, grz: -6.28 }, 'snap'), K(0.62, { x: -0.03, y: -0.05, z: -0.11, rx: -0.55, rz: 0.12, grz: -6.28 }, 'io'), K(1, { grz: -6.28 })],
];
// bug net: scoops, like catching something that flies (the net turns over to trap it)
const NET = [
  [K(0, {}, 'out2'), K(0.24, { x: 0.05, y: 0.06, rx: 0.45, ry: -0.2, rz: -0.5 }, 'in'), K(0.44, { x: -0.1, y: -0.03, z: -0.05, rx: -0.15, ry: 0.3, rz: 0.8, grz: 1.6 }, 'out'), K(0.64, { x: -0.1, y: -0.02, z: -0.04, rx: -0.05, ry: 0.3, rz: 0.75, grz: 3.14 }, 'io'), K(1, { grz: 3.14 })],
  [K(0, { grz: 3.14 }, 'out2'), K(0.24, { x: -0.08, y: -0.05, rx: -0.2, ry: 0.25, rz: 0.7, grz: 3.14 }, 'in'), K(0.44, { x: 0.08, y: 0.04, z: -0.05, rx: 0.15, ry: -0.3, rz: -0.7, grz: 4.7 }, 'out'), K(0.64, { x: 0.08, y: 0.05, z: -0.03, rx: 0.2, ry: -0.3, rz: -0.7, grz: 6.28 }, 'io'), K(1, { grz: 6.28 })],
  [K(0, {}, 'out2'), K(0.3, { y: 0.09, z: 0.04, rx: 0.75, rz: 0.1 }, 'in'), K(0.46, { x: -0.03, y: -0.06, z: -0.12, rx: -0.6, rz: 0.12 }, 'snap'), K(0.54, { x: -0.03, y: -0.04, z: -0.1, rx: -0.45, rz: 0.12, grz: 0.8 }, 'out'), K(0.72, { y: -0.02, z: -0.05, rx: -0.2, grz: -0.3 }, 'io'), K(1, {})],
];
// ---------------------------------------------------------------- DRAWS (taking the weapon out)
const D_SWORD = [1.0, [K(0, { x: -0.3, y: -0.42, z: 0.1, rx: -1.2, ry: 0.9, rz: 1.4, s: 0.3 }, 'out'), K(0.28, { x: 0.03, y: 0.02, z: -0.04, rx: 0.3, ry: -0.15, rz: -0.25, grz: -3.14, s: 1.05 }, 'io'), K(0.5, { x: 0.04, y: 0.05, z: -0.05, rx: 0.4, ry: -0.2, rz: -0.35, grz: -6.28 }, 'out'), K(0.7, { x: -0.03, y: -0.02, z: -0.03, rx: -0.12, ry: 0.1, rz: 0.2, grz: -6.28 }, 'io'), K(0.86, { rx: 0.05, grz: -6.28 }, 'io'), K(1, { grz: -6.28 })]];
const D_SCYTHE = [1.0, [K(0, { x: 0.12, y: -0.2, z: 0.06, rx: 0.7, ry: -0.3, rz: -0.5, s: 0.6 }, 'out'), K(0.32, { x: 0.03, y: 0.06, z: 0.03, rx: 0.5, rz: -0.2, grz: -3.14 }, 'io'), K(0.55, { x: -0.04, y: 0.01, z: -0.06, rx: -0.2, ry: 0.15, rz: 0.25, grz: -6.28 }, 'out'), K(0.72, { x: -0.02, y: -0.02, z: -0.03, rx: -0.12, ry: 0.08, rz: 0.12, grz: -6.28 }, 'io'), K(0.88, { rx: 0.05, grz: -6.28 }, 'io'), K(1, { grz: -6.28 })]];
const D_NET = [0.95, [K(0, { x: 0.2, y: -0.45, rx: 1.0, rz: -0.8 }, 'out'), K(0.3, { y: 0.06, z: -0.05, rx: 0.2, rz: -0.2, grz: 3.14 }, 'io'), K(0.55, { y: 0.1, z: -0.08, rx: 0.1, grz: 6.28 }, 'io'), K(0.7, { y: -0.02, rx: -0.12, grz: 6.28 }, 'io'), K(0.82, { y: 0.02, rx: 0.08, grz: 6.28 }, 'io'), K(1, { grz: 6.28 })]];
const D_RIFLE = [0.95, [K(0, { x: 0.22, y: -0.38, z: 0.1, rx: -0.9, ry: -0.5, rz: -1.2 }, 'out'), K(0.3, { x: 0.02, y: 0.02, rx: 0.05, ry: 0.1, rz: 0.35, mag: 0.0 }, 'io'), K(0.42, { rz: 0.4, Ly: -0.1, Lz: 0.05 }, 'in2'), K(0.5, { rz: 0.38, y: 0.015, Ly: 0.04, Lz: 0.02 }, 'out'), K(0.6, { rz: 0.3, Lz: 0.22, Ly: 0.1 }, 'in2'), K(0.68, { rz: 0.25, Lz: 0.34, Ly: 0.12 }, 'snap'), K(0.76, { rz: 0.15, Lz: 0.05, rx: 0.06 }, 'io'), K(0.88, { rx: -0.03 }, 'io'), K(1, {})]];
// August's weapon: thrown up, spun once in gold, caught as the new gun
const D_AURUM = [0.85, [K(0, { y: -0.3, z: 0.05, rx: -0.6, s: 0.6 }, 'out'), K(0.28, { y: 0.12, z: -0.06, rx: 0.2, grz: 3.14, s: 1.1 }, 'io'), K(0.5, { y: 0.06, z: -0.04, rx: 0.05, grz: 6.28, s: 1.0 }, 'out'), K(0.64, { y: -0.03, rx: -0.12, grz: 6.28 }, 'io'), K(0.8, { rx: 0.05, grz: 6.28 }, 'io'), K(1, { grz: 6.28 })]];
const MODE_END = { // what each mode does after the spin
  aurum_sg: [K(0.64, { grz: 6.28 }, 'in2'), K(0.74, { grz: 6.28, Lz: 0.16, rx: 0.1 }, 'snap'), K(0.84, { grz: 6.28, rx: 0.04 }, 'io'), K(1, { grz: 6.28 })],
  aurum_sn: [K(0.64, { grz: 6.28 }, 'io'), K(0.76, { grz: 6.28, rz: 0.35, Ly: 0.08, Lz: 0.12 }, 'out'), K(0.88, { grz: 6.28, rz: 0.1 }, 'io'), K(1, { grz: 6.28 })],
  aurum_ms: [K(0.64, { grz: 6.28 }, 'io'), K(0.76, { grz: 6.28, y: -0.06, rx: -0.2 }, 'out'), K(0.88, { grz: 6.28, y: 0.02, rx: 0.06 }, 'io'), K(1, { grz: 6.28 })],
  aurum_rl: [K(0.64, { grz: 6.28 }, 'io'), K(0.76, { grz: 6.28, y: -0.07, rx: -0.24, Lz: 0.1 }, 'out'), K(0.88, { grz: 6.28, y: 0.02, rx: 0.08 }, 'io'), K(1, { grz: 6.28 })],
  aurum_gh: [K(0.64, { grz: 6.28, s: 1 }, 'io'), K(0.76, { grz: 6.28, s: 0.92, x: 0.01 }, 'io'), K(0.88, { grz: 6.28, s: 1.04, x: -0.01 }, 'io'), K(1, { grz: 6.28 })],
};
const auDraw = (m) => (MODE_END[m] ? [D_AURUM[0] + 0.1, [...D_AURUM[1].filter((k) => k[0] < 0.64), ...MODE_END[m]]] : D_AURUM);
// ---------------------------------------------------------------- INSPECT (T)
const I_SWORD = [2.6, [K(0, {}, 'io'), K(0.14, { x: -0.06, y: 0.09, z: -0.02, rx: 0.1, ry: 0.3, rz: 1.2 }, 'io'), K(0.44, { x: -0.06, y: 0.095, z: -0.02, rx: 0.1, ry: 0.32, rz: 1.25, grz: -6.28 }, 'io'), K(0.54, { y: 0.03, rx: 0.2, grz: -6.28 }, 'in2'), K(0.72, { y: 0.04, rx: 0.25, grz: -6.28, grx: -6.28 }, 'out'), K(0.8, { x: -0.03, y: 0.01, rx: 0.05, ry: 0.2, rz: -0.15, grz: -6.28, grx: -6.28 }, 'io'), K(1, { grz: -6.28, grx: -6.28 })]];
const I_SCYTHE = [2.6, [K(0, {}, 'io'), K(0.1, { x: -0.03, y: 0.04, z: 0.02, rx: 0.25, rz: -0.1 }, 'io'), K(0.45, { x: -0.03, y: 0.05, z: 0.02, rx: 0.25, rz: -0.1, grz: -12.57 }, 'io'), K(0.6, { x: 0.03, y: 0.04, z: 0.04, rx: 0.35, ry: -0.3, rz: -0.3, grz: -12.57 }, 'io'), K(0.8, { x: 0.03, y: 0.045, z: 0.04, rx: 0.37, ry: -0.32, rz: -0.32, grz: -12.57 }, 'io'), K(1, { grz: -12.57 })]];
const I_NET = [2.4, [K(0, {}, 'io'), K(0.12, { x: -0.06, y: -0.02, z: -0.03, rx: -0.1, ry: 0.2, rz: 0.5 }, 'io'), K(0.5, { x: -0.06, y: -0.015, z: -0.03, rx: -0.1, ry: 0.2, rz: 0.5, grz: -12.57 }, 'io'), K(0.62, { x: 0.03, y: 0.02, rx: 0.15, ry: -0.2, rz: -0.4, grz: -12.57 }, 'in'), K(0.74, { x: -0.1, y: -0.03, z: -0.05, rx: -0.15, ry: 0.3, rz: 0.8, grz: -9.42 }, 'out'), K(0.86, { x: -0.06, y: -0.01, rx: -0.05, ry: 0.2, rz: 0.5, grz: -9.42 }, 'io'), K(1, { grz: -6.28 })]];
const I_RIFLE = [2.4, [K(0, {}, 'io'), K(0.18, { x: -0.04, y: 0.03, z: 0.03, rx: -0.05, ry: 0.45, rz: 0.4 }, 'io'), K(0.36, { x: -0.04, y: 0.03, z: 0.03, rx: -0.05, ry: 0.48, rz: 0.42 }, 'io'), K(0.44, { x: -0.04, y: 0.02, z: 0.04, ry: 0.4, rz: 0.4, mag: 0.08, Ly: -0.1 }, 'io'), K(0.52, { x: -0.04, y: 0.02, z: 0.04, ry: 0.4, rz: 0.4, mag: 0.08, Ly: -0.1 }, 'in2'), K(0.58, { ry: 0.35, rz: 0.35, y: 0.02, Ly: 0.02 }, 'snap'), K(0.72, { x: 0.02, y: 0.03, z: 0.02, rx: 0.12, ry: -0.3, rz: -0.3 }, 'io'), K(0.86, { x: 0.02, y: 0.03, z: 0.02, rx: 0.13, ry: -0.32, rz: -0.32 }, 'io'), K(1, {})]];
// ---------------------------------------------------------------- RELOAD (guns, p 0..1 of the reload)
const R_RIFLE = [K(0, {}, 'out2'), K(0.12, { y: -0.03, rx: -0.18, rz: 0.32 }, 'io'), K(0.22, { y: -0.035, rx: -0.2, rz: 0.36, mag: 0.35, Ly: -0.2, Lz: 0.1 }, 'in2'), K(0.42, { y: -0.04, rx: -0.2, rz: 0.36, mag: 0.4, Ly: -0.25, Lz: 0.12 }, 'io'), K(0.56, { y: -0.035, rx: -0.18, rz: 0.34, mag: 0.06, Ly: -0.06, Lz: 0.04 }, 'in2'), K(0.62, { y: -0.01, rx: -0.1, rz: 0.3, mag: 0, Ly: 0.02 }, 'snap'), K(0.72, { rz: 0.22, rx: -0.08, Lz: 0.3, Ly: 0.12 }, 'in2'), K(0.8, { rz: 0.18, rx: -0.04, Lz: 0.36, Ly: 0.12 }, 'snap'), K(0.88, { rz: 0.06, rx: 0.04 }, 'io'), K(1, {})];
// ---------------------------------------------------------------- POWERS
const P = {
  // Void Slash: pulled far back, then one huge cut across everything ahead
  cast_sword: [0.7, [K(0, {}, 'out2'), K(0.32, { x: 0.1, y: 0.03, z: 0.05, rx: 0.2, ry: -0.5, rz: -0.6 }, 'in'), K(0.48, { x: -0.14, y: -0.03, z: -0.1, rx: -0.1, ry: 0.45, rz: 1.0 }, 'snap'), K(0.72, { x: -0.14, y: -0.035, z: -0.09, rx: -0.12, ry: 0.46, rz: 1.02 }, 'io'), K(1, {})]],
  // Void Burst: up high, then driven into the floor
  slam_sword: [0.8, [K(0, {}, 'out2'), K(0.32, { y: 0.1, z: 0.04, rx: 0.85, rz: 0.1 }, 'in'), K(0.46, { x: -0.03, y: -0.1, z: -0.12, rx: -0.8, rz: 0.15 }, 'snap'), K(0.68, { x: -0.03, y: -0.095, z: -0.115, rx: -0.75, rz: 0.15 }, 'io'), K(1, {})]],
  // Rift Dash: the blade points ahead and you shoot forward
  dash_sword: [0.55, [K(0, {}, 'out2'), K(0.2, { z: 0.05, rx: 0.25 }, 'in'), K(0.36, { x: -0.04, z: -0.14, rx: -0.7, ry: 0.1 }, 'snap'), K(0.68, { x: -0.04, z: -0.13, rx: -0.65, ry: 0.1 }, 'io'), K(1, {})]],
  // Shadow Step / Blink: the scythe is thrown back over your shoulder while you fly
  dash_scythe: [0.55, [K(0, {}, 'out2'), K(0.25, { x: 0.06, y: 0.02, z: 0.04, rx: 0.35, ry: -0.4, rz: -0.3 }, 'out'), K(0.6, { x: 0.06, y: 0.02, z: 0.04, rx: 0.37, ry: -0.42, rz: -0.32 }, 'io'), K(1, {})]],
  // Vanish / Gold Cloak: the weapon is pulled in close and sinks down into shadow
  cloak: [0.9, [K(0, {}, 'io'), K(0.3, { x: -0.04, y: -0.08, z: 0.06, rx: 0.25, ry: 0.2, rz: 0.35, s: 0.9 }, 'io'), K(0.6, { x: -0.04, y: -0.09, z: 0.06, rx: 0.26, ry: 0.2, rz: 0.37, s: 0.88 }, 'io'), K(1, {})]],
  // Gold Shield: the gun is held up across you like a guard
  shield: [0.8, [K(0, {}, 'out2'), K(0.25, { x: -0.04, y: 0.05, rx: 0.1, rz: 0.7 }, 'back'), K(0.65, { x: -0.04, y: 0.05, rx: 0.1, rz: 0.7 }, 'io'), K(1, {})]],
  // Gold Dash: tucked in tight while you fly
  dash_gun: [0.5, [K(0, {}, 'out2'), K(0.22, { x: -0.03, y: -0.05, z: 0.05, rx: -0.25, rz: 0.3 }, 'out'), K(0.62, { x: -0.03, y: -0.05, z: 0.05, rx: -0.25, rz: 0.3 }, 'io'), K(1, {})]],
};
// ---------------------------------------------------------------- which weapon gets what
const fxV = { base: 0.1, pal: [[0.78, 0.42, 1], [1, 0.4, 0.85], [0.4, 0.85, 1], [0.95, 0.78, 1], [0.6, 0.5, 1]], ribbon: [0.72, 0.36, 1], sparks: [0xd09aff, 0x8a3cff, 0xffffff], noTail: true };
const fxR = { base: 0.1, pal: [[0.65, 0.4, 1], [0.35, 0.65, 1], [1, 0.45, 0.75], [0.85, 0.7, 1], [0.45, 0.95, 1]], ribbon: [0.55, 0.25, 0.95], sparks: [0x9b4dff, 0x1a0030, 0xd09aff], noTail: true };
const fxN = { base: 0.1, pal: [[0.6, 1, 0.4], [1, 0.95, 0.45], [0.4, 1, 0.85], [0.9, 1, 0.65], [1, 0.75, 0.4]], ribbon: [0.75, 0.95, 0.6], sparks: [0xb6ff7a, 0xffffff, 0xffe066], noTail: true };
const fxU = { gun: true, base: 0.06, pal: [[0.72, 0.38, 1], [1, 0.38, 0.88], [0.45, 0.8, 1], [0.92, 0.75, 1], [0.6, 0.45, 1]], ribbon: [0.72, 0.36, 1], sparks: [0xd09aff, 0x8a3cff, 0xff5ce1] };
const fxG = { gun: true, pal: [[1, 0.78, 0.2], [1, 0.95, 0.6], [1, 0.55, 0.35], [1, 0.9, 0.35], [0.95, 0.7, 1]], ribbon: [1, 0.75, 0.2], sparks: [0xffd23f, 0xfff3c0, 0xffb347] };
const fxC = { gun: true, pal: [[1, 0.3, 0.25], [1, 0.65, 0.25], [1, 0.9, 0.5], [1, 0.45, 0.55], [0.95, 0.8, 0.6]], ribbon: [1, 0.35, 0.25], sparks: [0xff4a3a, 0xffb347, 0xfff0c8] };
const SIG = {
  voidedge: { swings: SWORD, draw: D_SWORD, inspect: I_SWORD, fx: fxV, cast: P.cast_sword, slam: P.slam_sword, dash: P.dash_sword, cloak: P.cloak, shake: [0.006, 0.006, 0.012] },
  shadowreaper: { swings: SCYTHE, draw: D_SCYTHE, inspect: I_SCYTHE, fx: fxR, dash: P.dash_scythe, cloak: P.cloak, cast: P.cast_sword, shake: [0.007, 0.006, 0.014] },
  'sniper:umbra': { fx: fxU },
  'scythe:bugnet': { swings: NET, draw: D_NET, inspect: I_NET, fx: fxN, dash: P.dash_scythe, shake: [0.004, 0.004, 0.009] },
  chasear: { draw: D_RIFLE, inspect: I_RIFLE, reload: R_RIFLE, fx: fxC },
  bloodrose: { draw: D_RIFLE, inspect: I_RIFLE, reload: R_RIFLE, fx: fxC },
  aurum: { draw: D_AURUM, inspect: I_RIFLE, reload: R_RIFLE, fx: fxG, cloak: P.cloak, shield: P.shield, dash: P.dash_gun },
};
for (const m of ['aurum_sg', 'aurum_sn', 'aurum_ms', 'aurum_rl', 'aurum_gh']) SIG[m] = { ...SIG.aurum, draw: auDraw(m), reload: m === 'aurum_sn' || m === 'aurum_ms' || m === 'aurum_rl' ? null : R_RIFLE };
// theme lines: the Legendary and Mythic looks come out with a flip and have a show-off inspect (cosmetic only: same recoil and feel)
const D_FLIP = [0.7, [K(0, { y: -0.28, z: 0.05, rx: -0.7, s: 0.7 }, 'out'), K(0.35, { y: 0.08, z: -0.04, rx: 0.15, grz: 3.14, s: 1.06 }, 'io'), K(0.62, { y: 0.02, rx: -0.05, grz: 6.28 }, 'out'), K(1, { grz: 6.28 })]];
const I_FLOURISH = [2.2, [K(0, {}, 'io'), K(0.14, { x: -0.03, y: 0.04, z: 0.02, ry: 0.35, rz: 0.3 }, 'io'), K(0.3, { x: -0.03, y: 0.05, z: 0.02, ry: 0.4, rz: 0.32, grz: 0.4 }, 'in2'),
  K(0.52, { x: -0.01, y: 0.09, z: -0.02, rx: 0.15, ry: 0.15, grz: 6.68 }, 'out'), K(0.66, { x: 0.02, y: 0.03, ry: -0.35, rz: -0.35, grz: 6.28 }, 'io'), K(0.82, { x: 0.02, y: 0.03, ry: -0.38, rz: -0.38, grz: 6.28 }, 'io'), K(1, { grz: 6.28 })]];
const I_TOSS = [1.9, [K(0, {}, 'io'), K(0.18, { y: -0.03, rx: -0.15 }, 'in2'), K(0.42, { y: 0.16, z: -0.04, rx: 0.4, grx: 6.28, s: 1.0 }, 'out'), K(0.6, { y: 0.02, rx: 0.1, grx: 6.28 }, 'snap'), K(0.8, { ry: 0.3, rz: 0.3, grx: 6.28 }, 'io'), K(1, { grx: 6.28 })]];
const THEME_SIG = { galaxy: { draw: D_FLIP, inspect: I_FLOURISH, cosmetic: true }, aurora: { inspect: I_FLOURISH, cosmetic: true }, inferno: { draw: D_FLIP, inspect: I_TOSS, cosmetic: true },
  railgun: { draw: D_FLIP, inspect: I_FLOURISH, cosmetic: true }, plasma: { inspect: I_FLOURISH, cosmetic: true }, raygun: { draw: D_FLIP, inspect: I_TOSS, cosmetic: true }, dragonfang: { draw: D_FLIP, inspect: I_TOSS, cosmetic: true },
  dragonblade: { draw: D_FLIP, inspect: I_FLOURISH, cosmetic: true }, dragonscythe: { draw: D_FLIP, inspect: I_FLOURISH, cosmetic: true }, candycane: { inspect: I_FLOURISH, cosmetic: true }, dragonbreath: { draw: D_FLIP, inspect: I_FLOURISH, cosmetic: true }, longshot: { inspect: I_FLOURISH, cosmetic: true }, nutcracker: { inspect: I_TOSS, cosmetic: true }, shark: { inspect: I_TOSS, cosmetic: true } };
export const sigFor = (k, theme) => (theme && (SIG[k + ':' + theme] || THEME_SIG[theme])) || (theme ? null : SIG[k]) || null;
