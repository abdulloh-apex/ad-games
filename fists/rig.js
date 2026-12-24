// Storm Fists: how a fighter's body moves. Every joint is a small spring that chases the pose it is given, so punches snap, overshoot and settle.
import { THREE, PI, clamp, lerp, damp, rnd, V3 } from '../kit/kit.js';
import { miniFigure, lookOf } from '../js/character.js';
const N = 26, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max;
// px py pz | tx ty tz whole body | wx wy wz waist | nx ny neck | right arm x y z elbow | left arm x y z elbow | right leg x z knee | left leg x z knee | hip turn
const BASE = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.05, 0, 0.12, 0.15, 0.05, 0, -0.12, 0.15, 0, 0.04, 0.05, 0, -0.04, 0.05, 0];
const P = (o) => { const a = BASE.slice(), put = (i, l) => l && l.forEach((v, k) => (a[i + k] = v)); put(0, o.p); put(3, o.t); put(6, o.w); put(9, o.n); put(11, o.R); put(15, o.L); put(19, o.r); put(22, o.l); if (o.h != null) a[25] = o.h; return a; };
// arms: x forward and up, y turn, z away from the body, elbow. legs: x forward, z out, knee
export const POSE = {
  guard: P({ p: [0, -0.09, 0], w: [-0.12, -0.1, 0], n: [0.05, 0.5], R: [0.62, 0, 0.1, 1.85], L: [0.95, 0.2, -0.02, 1.4], r: [-0.3, 0.16, 0.42], l: [0.34, -0.12, 0.42], h: -0.42 }),
  jabW: P({ p: [0, -0.16, 0.05], w: [-0.15, 0.25, 0], n: [0, 0.2], R: [0.8, 0, 0.15, 2], L: [0.7, 0.2, -0.3, 2.2], r: [-0.45, 0.14, 0.6], l: [0.55, -0.1, 0.65], h: -0.3 }),
  jab: P({ p: [0, -0.18, -0.16], w: [-0.2, -0.62, 0], n: [0.05, 0.95], R: [0.75, 0, 0.1, 2.15], L: [1.62, 0.32, -0.02, 0], r: [-0.75, 0.14, 0.4], l: [0.75, -0.1, 0.75], h: -0.45 }),
  crossW: P({ p: [0, -0.2, 0.08], w: [-0.12, -0.55, 0.08], n: [0, 0.85], R: [0.35, -0.3, 0.55, 2.2], L: [1.3, 0.2, 0, 1.2], r: [-0.5, 0.16, 0.8], l: [0.5, -0.1, 0.5], h: -0.55 }),
  cross: P({ p: [0, -0.24, -0.28], w: [-0.32, 0.75, 0], n: [0.15, -0.65], R: [1.66, -0.35, 0.04, 0], L: [0.6, 0, -0.2, 2.2], r: [-0.95, 0.1, 0.35], l: [0.95, -0.1, 0.95], h: 0.3 }),
  hookW: P({ p: [0, -0.22, 0.05], w: [-0.1, 0.8, -0.1], n: [0, -0.6], R: [0.8, 0, 0.1, 2.1], L: [0.9, 0.3, -1.1, 1.4], r: [-0.4, 0.2, 0.7], l: [0.5, -0.15, 0.7], h: 0.35 }),
  hook: P({ p: [0, -0.2, -0.2], w: [-0.18, -0.95, 0.14], n: [0.1, 0.85], R: [0.7, 0, 0.15, 2.1], L: [1.5, -0.55, -0.35, 1.1], r: [-0.8, 0.2, 0.5], l: [0.7, -0.15, 0.8], h: -0.55 }),
  roundW: P({ p: [0, -0.18, 0.05], w: [-0.05, -0.5, 0.1], n: [0, 0.6], R: [0.6, 0, 0.6, 1.4], L: [1.2, 0, -0.3, 1.4], r: [-0.5, 0.2, 1.4], l: [0.3, -0.1, 0.5], h: -0.6 }),
  round: P({ p: [0, 0.02, -0.18], t: [0.12, 0, 0.28], w: [0.12, 0.2, 0.3], n: [0, -0.7], R: [-0.7, 0, 0.7, 0.4], L: [1.2, 0.2, -0.5, 1.8], r: [1.62, 0.35, 0.04], l: [-0.05, -0.06, 0.12], h: 1.05 }),
  upperW: P({ p: [0, -0.42, 0.05], w: [-0.55, -0.5, 0], n: [0.35, 0.5], R: [-0.35, 0, 0.35, 1.3], L: [1.2, 0.2, 0, 1.6], r: [-0.4, 0.2, 1.3], l: [0.95, -0.15, 1.35], h: -0.4 }),
  upper: P({ p: [0, 0.12, -0.12], t: [0.12, 0, 0], w: [0.3, 0.6, 0], n: [0.45, -0.3], R: [2.75, 0, 0.02, 0.25], L: [0.2, 0, -0.3, 1.7], r: [-0.25, 0.1, 0.15], l: [0.75, -0.1, 1.5], h: 0.35 }),
  slamW: P({ p: [0, 0.05, 0.1], t: [0.15, 0, 0], w: [0.4, 0, 0], n: [0.2, 0], R: [3.0, 0.2, -0.15, 0.55], L: [3.0, -0.2, 0.15, 0.55], r: [-0.4, 0.15, 0.5], l: [0.4, -0.15, 0.5] }),
  slam: P({ p: [0, -0.42, -0.2], w: [-0.95, 0, 0], n: [0.6, 0], R: [1.05, 0.15, -0.05, 0.15], L: [1.05, -0.15, 0.05, 0.15], r: [-0.55, 0.2, 1.4], l: [1.15, -0.2, 1.35] }),
  axeW: P({ p: [0, 0.1, 0], t: [0.3, 0, 0], w: [0.2, 0, 0], n: [-0.3, 0], R: [0.6, 0, 0.9, 0.6], L: [0.6, 0, -0.9, 0.6], r: [2.5, 0.05, 0.05], l: [-0.2, -0.05, 0.9] }),
  axe: P({ p: [0, -0.1, 0], t: [-0.35, 0, 0], w: [-0.5, 0, 0], n: [0.4, 0], R: [-0.5, 0, 0.8, 0.6], L: [-0.5, 0, -0.8, 0.6], r: [0.35, 0.05, 0], l: [0.5, -0.05, 1.7] }),
  dive: P({ p: [0, 0, 0], t: [-0.5, 0, 0], w: [0.2, 0.3, 0], n: [0.4, -0.2], R: [0.3, 0, 0.7, 1.2], L: [-0.6, 0, -0.5, 0.5], r: [0.75, 0.05, 0], l: [1.2, -0.05, 2.1], h: 0.2 }),
  // powers
  palm: P({ p: [0, -0.22, -0.2], w: [-0.12, 0.7, 0], n: [0.05, -0.6], R: [1.62, -0.3, 0.02, 0.02], L: [-0.4, 0, -0.35, 0.6], r: [-0.85, 0.12, 0.35], l: [0.85, -0.12, 0.85], h: 0.25 }),
  both: P({ p: [0, -0.3, -0.12], w: [-0.2, 0, 0], n: [0.15, 0], R: [1.55, 0.18, -0.12, 0.15], L: [1.55, -0.18, 0.12, 0.15], r: [-0.8, 0.22, 0.6], l: [0.85, -0.22, 0.95] }),
  charge: P({ p: [0, -0.4, 0.1], w: [-0.3, -0.75, 0], n: [0.15, 0.75], R: [0.1, 0.4, -0.05, 1.5], L: [0.75, -0.7, 0.35, 1.5], r: [-0.55, 0.3, 1.1], l: [0.75, -0.25, 1.05], h: -0.5 }),
  gather: P({ p: [0, -0.1, 0], w: [0.04, 0, 0], n: [0.06, 0], R: [1.1, 0.5, 0.55, 1.35], L: [1.1, -0.5, -0.55, 1.35], r: [-0.2, 0.22, 0.35], l: [0.2, -0.22, 0.35] }),
  sky: P({ p: [0, 0, 0], w: [0.1, 0.15, 0], n: [0.16, 0], R: [3.05, 0, 0.05, 0.05], L: [-0.25, 0, -0.45, 0.5], r: [-0.25, 0.12, 0.2], l: [0.3, -0.12, 0.35] }),
  down: P({ p: [0, -0.62, -0.1], w: [-0.85, 0.35, 0], n: [0.75, -0.2], R: [0.62, 0, 0.05, 0.05], L: [-0.7, 0, -0.55, 0.5], r: [-0.35, 0.15, 2.0], l: [1.45, -0.2, 1.65] }),
  sweepW: P({ p: [0, -0.2, 0], w: [-0.1, 0.9, 0], n: [0, -0.6], R: [1.4, 1.0, -0.6, 0.6], L: [0.3, 0, -0.5, 1], r: [-0.5, 0.2, 0.6], l: [0.55, -0.2, 0.7], h: 0.3 }),
  sweep: P({ p: [0, -0.22, -0.08], w: [-0.12, -1.0, 0], n: [0.05, 0.9], R: [1.5, -1.1, 0.7, 0.1], L: [0.2, 0, -0.7, 0.8], r: [-0.6, 0.2, 0.6], l: [0.7, -0.2, 0.75], h: -0.5 }),
  throwW: P({ p: [0, -0.05, 0.2], t: [0.18, 0, 0], w: [0.25, -0.9, 0], n: [0, 0.95], R: [2.3, -0.5, 0.75, 0.9], L: [1.5, 0.1, -0.15, 0.1], r: [-0.5, 0.15, 0.9], l: [0.95, -0.1, 0.5], h: -0.7 }),
  throw: P({ p: [0, -0.25, -0.35], t: [-0.15, 0, 0], w: [-0.6, 0.8, 0], n: [0.45, -0.7], R: [1.1, -0.4, -0.05, 0.1], L: [-0.6, 0, -0.4, 0.7], r: [-1.0, 0.1, 0.5], l: [1.05, -0.1, 1.05], h: 0.35 }),
  cross2: P({ p: [0, -0.25, 0], w: [-0.3, 0, 0], n: [0.1, 0], R: [1.5, 0.75, -0.35, 1.5], L: [1.5, -0.75, 0.35, 1.5], r: [-0.4, 0.2, 0.75], l: [0.45, -0.2, 0.8] }),
  burst: P({ p: [0, 0.02, 0], t: [0.05, 0, 0], w: [0.24, 0, 0], n: [0.02, 0], R: [0.4, -0.5, 1.45, 0.25], L: [0.4, 0.5, -1.45, 0.25], r: [-0.25, 0.32, 0.3], l: [0.25, -0.32, 0.3] }),
  snap: P({ p: [0, -0.02, 0], w: [0.05, 0.25, 0], n: [0.1, -0.2], R: [1.75, 0.1, 0.1, 0.95], L: [0.15, 0, -0.15, 0.4], r: [-0.12, 0.08, 0.1], l: [0.2, -0.08, 0.2], h: 0.1 }),
  // being hit, blocking, falling
  block: P({ p: [0, -0.26, 0.05], w: [-0.28, 0, 0], n: [-0.1, 0], R: [1.55, 0.45, -0.15, 1.95], L: [1.5, -0.45, 0.15, 1.95], r: [-0.45, 0.18, 0.85], l: [0.6, -0.16, 1.0], h: -0.25 }),
  hitA: P({ p: [0, -0.1, 0.12], t: [0.14, 0, 0], w: [0.42, 0.55, 0.1], n: [0.5, 0.6], R: [0.5, 0, 0.7, 0.7], L: [0.3, 0, -0.5, 0.9], r: [-0.35, 0.15, 0.6], l: [0.35, -0.12, 0.3] }),
  hitB: P({ p: [0, -0.1, 0.12], t: [0.14, 0, 0], w: [0.42, -0.55, -0.1], n: [0.5, -0.6], R: [0.3, 0, 0.5, 0.9], L: [0.5, 0, -0.7, 0.7], r: [-0.35, 0.15, 0.6], l: [0.35, -0.12, 0.3] }),
  hitG: P({ p: [0, -0.2, 0.18], w: [-0.95, 0, 0], n: [-0.35, 0], R: [1.0, 0, -0.1, 0.9], L: [1.0, 0, 0.1, 0.9], r: [0.1, 0.12, 0.7], l: [0.2, -0.12, 0.8] }),
  fly: P({ p: [0, 0, 0], t: [1.15, 0, 0], w: [-0.3, 0.1, 0], n: [-0.45, 0], R: [1.5, 0, 0.5, 0.35], L: [1.7, 0, -0.45, 0.3], r: [0.95, 0.1, 0.35], l: [0.7, -0.12, 0.6] }),
  lie: P({ p: [0, -0.74, 0], t: [1.53, 0, 0], w: [0, 0, 0], n: [0.1, 0.3], R: [0.25, 0, 0.9, 0.3], L: [0.1, 0, -1.1, 0.5], r: [0.1, 0.14, 0.15], l: [0.45, -0.1, 0.9] }),
  rise: P({ p: [0, -0.55, 0.1], t: [0.1, 0, 0], w: [-0.7, 0.2, 0], n: [0.5, 0], R: [0.3, 0, 0.4, 0.1], L: [0.9, 0, -0.1, 0.9], r: [-0.3, 0.2, 1.9], l: [1.35, -0.2, 1.7] }),
  stun: P({ p: [0, -0.06, 0], w: [-0.2, 0, 0.1], n: [-0.5, 0.2], R: [0.1, 0, 0.15, 0.1], L: [0.1, 0, -0.15, 0.1], r: [-0.1, 0.12, 0.3], l: [0.15, -0.12, 0.35] }),
  freeze: P({ p: [0, -0.1, 0], w: [0.1, 0, 0], n: [0.25, 0], R: [1.3, 0.2, 0.3, 1.2], L: [1.2, -0.2, -0.35, 1.4], r: [-0.2, 0.15, 0.4], l: [0.3, -0.15, 0.5] }),
  // moving
  dash: P({ p: [0, -0.3, 0], t: [-0.6, 0, 0], w: [-0.25, 0, 0], n: [0.75, 0], R: [-0.95, 0, 0.35, 0.15], L: [-0.95, 0, -0.35, 0.15], r: [-0.75, 0.05, 0.35], l: [1.25, -0.05, 1.5] }),
  back: P({ p: [0, -0.22, 0], t: [0.35, 0, 0], w: [-0.35, 0, 0], n: [-0.05, 0], R: [1.1, 0, 0.35, 1.1], L: [1.1, 0, -0.35, 1.1], r: [0.85, 0.12, 0.5], l: [1.2, -0.12, 1.1] }),
  sideR: P({ p: [0, -0.28, 0], t: [0, 0, -0.42], w: [-0.2, 0, 0.3], n: [0.1, 0], R: [0.8, 0, 0.9, 0.9], L: [1.1, 0, 0.1, 1.5], r: [0.35, 0.65, 0.9], l: [0.1, -0.1, 0.35] }),
  sideL: P({ p: [0, -0.28, 0], t: [0, 0, 0.42], w: [-0.2, 0, -0.3], n: [0.1, 0], R: [1.1, 0, -0.1, 1.5], L: [0.8, 0, -0.9, 0.9], r: [0.1, 0.1, 0.35], l: [0.35, -0.65, 0.9] }),
  crouch: P({ p: [0, -0.42, 0], w: [-0.6, 0, 0], n: [0.5, 0], R: [-0.7, 0, 0.3, 0.4], L: [-0.7, 0, -0.3, 0.4], r: [0.75, 0.16, 1.5], l: [0.95, -0.16, 1.55] }),
  up: P({ p: [0, 0.04, 0], t: [-0.12, 0, 0], w: [0.1, 0.1, 0], n: [0.35, 0], R: [2.2, 0, 0.45, 0.9], L: [-0.6, 0, -0.35, 0.8], r: [-0.35, 0.06, 0.45], l: [1.35, -0.06, 1.75] }),
  top: P({ p: [0, 0, 0], w: [-0.1, 0, 0], n: [0.1, 0], R: [0.9, 0, 0.9, 0.8], L: [0.7, 0, -0.95, 0.8], r: [0.4, 0.1, 1.1], l: [0.95, -0.1, 1.5] }),
  fall: P({ p: [0, 0, 0], t: [0.05, 0, 0], w: [-0.12, 0, 0], n: [-0.25, 0], R: [2.1, 0, 0.85, 0.5], L: [2.1, 0, -0.85, 0.5], r: [0.15, 0.16, 0.55], l: [0.65, -0.16, 1.0] }),
  land: P({ p: [0, -0.55, -0.05], w: [-0.7, 0.2, 0], n: [0.6, 0], R: [0.55, 0, 0.1, 0.1], L: [-0.55, 0, -0.6, 0.4], r: [0.1, 0.25, 1.9], l: [1.35, -0.2, 1.8] }),
  tuck: P({ p: [0, 0, 0], w: [-0.7, 0, 0], n: [-0.4, 0], R: [1.2, 0, -0.1, 1.2], L: [1.2, 0, 0.1, 1.2], r: [1.9, 0.05, 2.2], l: [1.9, -0.05, 2.2] }),
  surf: P({ p: [0, -0.35, 0], w: [-0.2, -0.9, 0], n: [0.1, 1.0], R: [1.1, -0.5, 1.0, 0.3], L: [1.2, 0.3, -0.9, 0.25], r: [0.1, 0.55, 0.8], l: [0.15, -0.6, 0.85], h: -1.0 }),
  // winning
  cheer: P({ p: [0, 0.02, 0], w: [0.08, 0, 0], n: [0.1, 0], R: [2.85, 0, 0.35, 0.2], L: [2.85, 0, -0.35, 0.2], r: [-0.05, 0.2, 0.1], l: [0.1, -0.2, 0.1] }),
  arms: P({ p: [0, -0.02, 0], w: [0.1, -0.15, 0], n: [0.15, 0.15], R: [0.95, 1.0, -0.25, 1.95], L: [0.85, -1.0, 0.25, 1.95], r: [-0.1, 0.16, 0.05], l: [0.12, -0.14, 0.15], h: -0.15 }),
  point: P({ p: [0, -0.04, 0], w: [0, 0.35, 0], n: [0.05, -0.3], R: [1.6, -0.15, 0.05, 0.02], L: [0.35, 0, -0.75, 1.75], r: [-0.18, 0.14, 0.15], l: [0.22, -0.14, 0.25], h: 0.1 }),
  bow: P({ p: [0, -0.05, 0.05], w: [-0.85, 0, 0], n: [-0.2, 0], R: [1.0, 0.7, -0.4, 1.7], L: [-0.35, 0, -0.3, 0.9], r: [-0.1, 0.05, 0.05], l: [0.1, -0.05, 0.1] }),
  flex: P({ p: [0, -0.12, 0], w: [0.12, 0, 0], n: [0.15, 0.5], R: [0.4, -0.2, 1.5, 2.1], L: [0.4, 0.2, -1.5, 2.1], r: [-0.05, 0.35, 0.35], l: [0.05, -0.35, 0.35] }),
  sit: P({ p: [0, -0.5, 0], w: [0.12, 0, 0], n: [0.1, 0.2], R: [0.7, 0, 0.1, 1.2], L: [1.1, -0.3, 0.1, 1.9], r: [1.5, 0.15, 1.5], l: [1.5, -0.35, 1.2] }),
};
// a move is a list of [when, pose, how hard the springs pull]. The last pose is held until the move ends
export const MOVE = {
  jab: [[0, 'jabW', 40], [0.05, 'jab', 62], [0.19, 'guard', 22]], cross: [[0, 'crossW', 38], [0.07, 'cross', 60], [0.24, 'guard', 20]], hook: [[0, 'hookW', 36], [0.08, 'hook', 58], [0.25, 'guard', 20]],
  round: [[0, 'roundW', 34], [0.09, 'round', 52], [0.3, 'guard', 17]], upper: [[0, 'upperW', 32], [0.13, 'upper', 56], [0.42, 'guard', 15]], slam: [[0, 'slamW', 30], [0.2, 'slam', 60], [0.55, 'guard', 15]],
  airA: [[0, 'hookW', 36], [0.06, 'hook', 56], [0.22, 'top', 18]], airB: [[0, 'crossW', 36], [0.06, 'cross', 56], [0.22, 'top', 18]], airC: [[0, 'axeW', 34], [0.13, 'axe', 58], [0.4, 'fall', 15]], dive: [[0, 'tuck', 34], [0.1, 'dive', 50]],
  palm: [[0, 'crossW', 30], [0.16, 'palm', 58], [0.5, 'guard', 14]], both: [[0, 'charge', 28], [0.22, 'both', 58], [0.7, 'guard', 13]], charge: [[0, 'charge', 26]], gather: [[0, 'gather', 22]], sky: [[0, 'crouch', 28], [0.14, 'sky', 46]],
  down: [[0, 'slamW', 28], [0.18, 'down', 60]], sweep: [[0, 'sweepW', 32], [0.13, 'sweep', 56], [0.42, 'guard', 16]], back: [[0, 'sweep', 32], [0.13, 'sweepW', 56], [0.42, 'guard', 16]], throw: [[0, 'throwW', 26], [0.26, 'throw', 58], [0.6, 'guard', 15]],
  aim: [[0, 'throwW', 24]], cross2: [[0, 'cross2', 34]], burst: [[0, 'cross2', 34], [0.2, 'burst', 58]], snap: [[0, 'crossW', 24], [0.16, 'snap', 48]], both2: [[0, 'both', 50]], palm2: [[0, 'palm', 54]],
  hitA: [[0, 'hitA', 60], [0.16, 'guard', 13]], hitB: [[0, 'hitB', 60], [0.16, 'guard', 13]], hitG: [[0, 'hitG', 60], [0.22, 'guard', 12]], fly: [[0, 'fly', 34]], lie: [[0, 'lie', 24]], rise: [[0, 'rise', 18], [0.3, 'guard', 16]], stun: [[0, 'stun', 12]], freeze: [[0, 'freeze', 60]],
  dash: [[0, 'dash', 46]], dback: [[0, 'back', 46]], dr: [[0, 'sideR', 46]], dl: [[0, 'sideL', 46]], block: [[0, 'block', 46]], surf: [[0, 'surf', 26]], tuck: [[0, 'tuck', 40]], knee: [[0, 'up', 40]],
  cheer: [[0, 'crouch', 18], [0.25, 'cheer', 20]], arms: [[0, 'arms', 12]], point: [[0, 'crossW', 16], [0.25, 'point', 26]], bow: [[0, 'bow', 9]], flex: [[0, 'cheer', 16], [0.35, 'flex', 24]], sit: [[0, 'sit', 12]], lose: [[0, 'stun', 6]],
};
const wrap = (a) => Math.atan2(sin(a), cos(a));

export class Rig {
  constructor(look, o = {}) {
    const data = typeof look === 'object' && look.av ? { ...look, av: { ...look.av, pet: 'none' } } : { outfit: 'o_default' }; let av; try { av = lookOf(data); } catch { av = lookOf({ outfit: 'o_default' }); }
    const g = miniFigure(av), G = (par, x, y, z) => { const q = new THREE.Group(); q.position.set(x, y, z); par.add(q); return q; }, near = (a, b) => abs(a - b) < 0.02, L = [...g.children];
    this.root = new THREE.Group(); this.size = G(this.root, 0, 0, 0); this.tilt = G(this.size, 0, 0.92, 0); this.tilt.rotation.order = 'YXZ'; this.hips = G(this.tilt, 0, 0, 0); this.waist = G(this.tilt, 0, 0.02, 0); this.waist.rotation.order = 'YXZ'; this.neck = G(this.waist, 0, 0.66, 0); this.neck.rotation.order = 'YXZ';
    this.sh = {}; this.el = {}; this.th = {}; this.kn = {}; this.hand = {}; this.foot = {}; this.root.add(g); this.root.updateMatrixWorld(true);
    for (const s of [1, -1]) { this.sh[s] = G(this.waist, s * 0.56, 0.62, 0); this.el[s] = G(this.sh[s], s * 0.06, -0.36, 0); this.th[s] = G(this.hips, s * 0.195, -0.08, 0); this.kn[s] = G(this.th[s], 0, -0.42, 0); this.hand[s] = G(this.el[s], 0, -0.42, 0); this.foot[s] = G(this.kn[s], 0, -0.4, -0.05); } this.root.updateMatrixWorld(true);
    for (const m of L) { const { x, y } = m.position, s = x > 0.02 ? 1 : -1; if (near(abs(x), 0.62) && near(y, 1.37)) { m.rotation.z = 0; const f = m.children.find((q) => near(q.position.y, -0.3)); m.updateMatrixWorld(true); if (f) this.el[s].attach(f); this.sh[s].attach(m); } else if (near(abs(x), 0.195) && near(y, 0.6)) this.th[s].attach(m); else if (near(abs(x), 0.195) && near(y, 0.27)) this.kn[s].attach(m); else if (near(y, 0.8)) this.hips.attach(m); else if (y > 1.5) this.neck.attach(m); else this.waist.attach(m); } g.removeFromParent();
    this.mats = new Map(); this.root.traverse((m) => { if (m.isMesh) { m.castShadow = o.shadow !== false; m.receiveShadow = o.shadow !== false; m.frustumCulled = false; } });
    if (o.scale) this.size.scale.setScalar(o.scale); this.x = POSE.guard.slice(); this.v = new Array(N).fill(0); this.to = BASE.slice(); this.ph = Math.random() * 6; this.t = Math.random() * 9; this.move = null; this.mt = 0; this.ms = 1; this.k = 0; this.air = 0; this.lt = 0; this.bank = 0; this.spin = null; this.cloth = []; this.K = 18; this.stop = 0;
  }
  // play a move; speed 1 is normal. A turn is a flip or a spin on top of it: [axis, how many radians, seconds]
  play(n, sp = 1, turn = null) { this.move = MOVE[n] || null; this.name = n; this.mt = 0; this.ms = sp; if (turn) this.spin = { a: turn[0], n: turn[1], T: turn[2], t: 0 }; }
  end() { this.move = null; this.name = ''; }
  // m: { sp speed, a direction of moving seen from the body, vy, air, sprint, turn, lock }
  update(dt, m) {
    this.t += dt; const T = this.to, x = this.x, v = this.v; let K = 18, Z = 0.72;
    if (this.move) { this.mt += dt * this.ms; let f = this.move[0]; for (const q of this.move) if (this.mt >= q[0]) f = q; const p = POSE[f[1]]; for (let i = 0; i < N; i++) T[i] = p[i]; K = f[2] * Math.sqrt(this.ms); if (f[1] === 'guard') Z = 0.8; const b = sin(this.t * 3.1) * 0.012; T[1] += b; this.k = damp(this.k, 0, 14, dt); this.land = 0; }
    else if (m.air) { const p = m.vy > 5 ? POSE.up : m.vy > -4 ? POSE.top : POSE.fall, w = sin(this.t * 11) * (m.vy < -6 ? 0.16 : 0.05); for (let i = 0; i < N; i++) T[i] = p[i]; T[11] += w; T[15] -= w; T[13] += w * 0.6; T[17] += w * 0.6; K = m.vy > 5 ? 26 : 13; this.k = damp(this.k, 0, 8, dt); this.fell = m.vy; this.wasAir = true; }
    else {
      if (this.wasAir) { this.wasAir = false; this.land = (this.fell || 0) < -9 ? 0.24 : 0.12; }
      if (this.land > 0) { this.land -= dt; const p = POSE.land, q = m.sp > 3 ? 0.5 : 1; for (let i = 0; i < N; i++) T[i] = lerp(POSE.guard[i], p[i], q); K = 34; } else this.walk(dt, m, T);
      if (this.land <= 0 || this.land == null) K = 20 + this.k * 16;
    }
    // a flip or a spin runs on its own clock and always ends where it started
    let sx = 0, sy = 0; if (this.spin) { const s = this.spin; s.t += dt; const q = clamp(s.t / s.T, 0, 1), e = q < 0.5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2; if (s.a === 'x') sx = s.n * e; else sy = s.n * e; if (q >= 1) this.spin = null; }
    this.bank = damp(this.bank, m.air || this.move ? 0 : clamp((m.turn || 0) * 0.05 * this.k, -0.3, 0.3), 8, dt);
    const n = max(1, Math.ceil(dt * K / 0.55)), h = dt / n; for (let q = 0; q < n; q++) for (let i = 0; i < N; i++) { v[i] += (K * K * (T[i] - x[i]) - 2 * Z * K * v[i]) * h; x[i] += v[i] * h; } this.K = K;
    this.apply(sx, sy); for (const c of this.cloth) c.update(dt);
  }
  // walking, running and sidestepping: the legs follow the way you go, the chest keeps looking at the enemy
  walk(dt, m, T) {
    const g = POSE.guard; this.k = damp(this.k, clamp(m.sp / 4.5, 0, 1), 11, dt); const k = this.k, run = clamp((m.sp - 4) / 6, 0, 1); let a = m.a || 0, dir = 1; if (abs(a) > 1.9) { a = wrap(a + PI); dir = -1; } a = clamp(a, -1.25, 1.25);
    this.ph += dt * dir * m.sp * lerp(2.35, 1.42, run); const s = sin(this.ph), c = cos(this.ph), b = sin(this.t * 3.1), e = 1 - k; for (let i = 0; i < N; i++) T[i] = g[i] * e; T[1] += b * 0.02 * e; T[11] += b * 0.05 * e; T[15] -= sin(this.t * 3.1 + 0.8) * 0.05 * e; T[6] += b * 0.02 * e;
    const A = lerp(0.62, 1.12, run) * k, kn = lerp(0.75, 1.75, run) * k, up = max(0, c * dir), un = max(0, -c * dir), stand = lerp(0.06, 0.3, run) * k;
    T[19] += s * A + 0.12 * k * run; T[22] += -s * A + 0.12 * k * run; T[21] += stand + up ** 1.3 * kn; T[24] += stand + un ** 1.3 * kn; T[20] += 0.03 * k; T[23] -= 0.03 * k;
    T[1] += (-0.05 - 0.05 * run + abs(c) * lerp(0.05, 0.13, run)) * k; T[25] += (a - s * 0.18 * dir) * k; T[7] += (-a * 0.85 + s * lerp(0.2, 0.34, run) * dir) * k; T[10] += (-a * 0.1 - s * 0.2 * dir) * k;
    T[3] += -lerp(0.03, m.sprint ? 0.3 : 0.17, run) * k * dir; T[6] += -lerp(0.04, 0.16, run) * k; T[9] += lerp(0.04, m.sprint ? 0.4 : 0.26, run) * k; T[8] += s * 0.05 * k; T[5] += this.bank;
    const ar = lerp(0.55, 1.0, run) * k, eb = lerp(0.5, 1.55, run) * k; T[11] += (-s * ar + 0.18 * run) * 1; T[15] += s * ar + 0.18 * run * k; T[14] += eb + max(0, -s) * 0.3 * k; T[18] += eb + max(0, s) * 0.3 * k; T[13] += 0.14 * k; T[17] -= 0.14 * k; T[12] += 0.25 * run * k; T[16] -= 0.25 * run * k;
    this.step = this.step || 0; const st = Math.floor(this.ph / PI); if (st !== this.st) { this.st = st; if (k > 0.5 && this.onStep) this.onStep(m.sp); }
  }
  apply(sx = 0, sy = 0) {
    const x = this.x, t = this.tilt; t.position.set(x[0], 0.92 + x[1], x[2]); t.rotation.set(x[3] + sx, x[4] + sy, x[5]); this.waist.rotation.set(x[6], x[7], x[8]); this.neck.rotation.set(x[9], x[10], 0);
    this.sh[1].rotation.set(x[11], x[12], x[13]); this.el[1].rotation.x = max(-0.05, x[14]); this.sh[-1].rotation.set(x[15], x[16], x[17]); this.el[-1].rotation.x = max(-0.05, x[18]); this.hips.rotation.y = x[25]; this.th[1].rotation.set(x[19], 0, x[20]); this.kn[1].rotation.x = -max(-0.05, x[21]); this.th[-1].rotation.set(x[22], 0, x[23]); this.kn[-1].rotation.x = -max(-0.05, x[24]);
    this.plant();
  }
  // the feet stay on the floor: after posing, the body is moved down or up until the lower foot touches it
  plant() { if (this.free) return; const y = (s) => { const a = this.th[s].rotation.x, b = a + this.kn[s].rotation.x; return -0.08 - cos(a) * 0.42 * cos(this.th[s].rotation.z) - cos(b) * 0.4; }, lo = Math.min(y(1), y(-1)), w = clamp(1 - abs(this.x[3]) * 1.4, 0, 1); this.tilt.position.y = lerp(this.tilt.position.y, max(0.3, -lo + (this.lift || 0) + 0.02), w * (this.k > 0.4 ? 0.55 : 0.92)); }
  at(part, s = 1, out = V3(0, 0, 0)) { const o = part === 'hand' ? this.hand[s] : part === 'foot' ? this.foot[s] : part === 'head' ? this.neck : this.waist; o.updateWorldMatrix(true, false); return out.setFromMatrixPosition(o.matrixWorld); }
  // a coloured flash over the whole body when something hits
  flash(c, k) { this.root.traverse((m) => { if (!m.isMesh || m.userData.cl) return; let e = this.mats.get(m); if (!e) { const f = (q) => { const n = q.clone(); if (n.emissive) { n.userData.e = n.emissive.clone(); n.userData.i = n.emissiveIntensity; n.userData.m = n.emissiveMap; } return n; }; m.material = Array.isArray(m.material) ? m.material.map(f) : f(m.material); e = Array.isArray(m.material) ? m.material : [m.material]; this.mats.set(m, e); } for (const q of e) if (q.emissive) { if (k > 0.01) { q.emissive.set(c); q.emissiveIntensity = k; } else { q.emissive.copy(q.userData.e); q.emissiveIntensity = q.userData.i; } } }); }
}

// a scarf, a sash or a coat tail: a strip of points on strings that hangs from the body and flies behind it
const _a = V3(0, 0, 0), _b = V3(0, 0, 0), _q = new THREE.Quaternion(), _s = V3(0, 0, 0), _w = V3(0, 0, 0);
export class Strip {
  constructor(rig, par, at, o = {}) {
    this.rig = rig; this.par = par; this.at = V3(...at); this.n = o.n || 7; this.l = (o.len || 1) / this.n; this.w = o.w || 0.16; this.w1 = o.w1 ?? this.w; this.back = o.back ?? 0.25; this.p = []; this.o = []; for (let i = 0; i <= this.n; i++) { this.p.push(V3(0, 0, 0)); this.o.push(V3(0, 0, 0)); }
    const g = new THREE.BufferGeometry(), I = []; this.pos = new Float32Array((this.n + 1) * 6); this.nor = new Float32Array((this.n + 1) * 6); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3)); for (let i = 0; i < this.n; i++) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } g.setIndex(I);
    this.m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: o.c || 0xc8372f, roughness: 0.85, side: THREE.DoubleSide })); this.m.castShadow = true; this.m.frustumCulled = false; this.m.userData.cl = 1; this.init = false;
  }
  update(dt) {
    if (!this.m.parent && this.rig.root.parent) this.rig.root.parent.add(this.m); this.m.visible = this.rig.root.visible; this.par.updateWorldMatrix(true, false); _a.copy(this.at).applyMatrix4(this.par.matrixWorld); this.par.getWorldQuaternion(_q); _b.set(0, 0, 1).applyQuaternion(_q); _s.set(1, 0, 0).applyQuaternion(_q); const h = Math.min(dt, 0.033), t = this.rig.t;
    if (!this.init || this.p[0].distanceToSquared(_a) > 36) { this.init = true; this.p.forEach((p, i) => { p.copy(_a).addScaledVector(_b, i * this.l * 0.4); p.y -= i * this.l * 0.8; this.o[i].copy(p); }); }
    for (let i = 1; i <= this.n; i++) { const p = this.p[i], o = this.o[i]; _w.copy(p).sub(o).multiplyScalar(0.93); o.copy(p); p.add(_w); p.y -= 13 * h * h; p.addScaledVector(_b, (this.back * 9 + sin(t * 4 + i * 0.9 + this.at.x * 5) * 1.6) * h * h); p.addScaledVector(_s, sin(t * 3.1 + i * 0.7) * 2.2 * h * h); }
    this.p[0].copy(_a); for (let q = 0; q < 3; q++) for (let i = 1; i <= this.n; i++) { const A = this.p[i - 1], B = this.p[i]; _w.copy(B).sub(A); const d = _w.length() || 1e-4; _w.multiplyScalar((d - this.l) / d); if (i === 1) B.sub(_w); else { A.addScaledVector(_w, 0.5); B.addScaledVector(_w, -0.5); } } this.p[0].copy(_a);
    const fl = this.rig.floor ?? -99; for (let i = 0; i <= this.n; i++) { const p = this.p[i]; if (p.y < fl + 0.04) p.y = fl + 0.04; const w = lerp(this.w, this.w1, i / this.n) * 0.5, k = i * 6; for (let q = 0; q < 2; q++) { const s = q ? 1 : -1; this.pos[k + q * 3] = p.x + _s.x * w * s; this.pos[k + q * 3 + 1] = p.y + _s.y * w * s; this.pos[k + q * 3 + 2] = p.z + _s.z * w * s; this.nor[k + q * 3] = _b.x; this.nor[k + q * 3 + 1] = _b.y + 0.3; this.nor[k + q * 3 + 2] = _b.z; } }
    this.m.geometry.attributes.position.needsUpdate = true; this.m.geometry.attributes.normal.needsUpdate = true;
  }
  drop() { this.m.removeFromParent(); this.m.geometry.dispose(); this.m.material.dispose(); }
}
