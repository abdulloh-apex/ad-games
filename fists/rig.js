// Storm Fists: how a fighter's body moves. Every joint is a small spring that chases the pose it is given, so punches snap, overshoot and settle.
import { THREE, PI, clamp, lerp, damp, rnd, V3 } from '../kit/kit.js';
import { miniFigure, lookOf } from '../js/character.js';
const hyp2 = Math.hypot, N = 26, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max;
// px py pz | tx ty tz whole body | wx wy wz waist | nx ny neck | right arm x y z elbow | left arm x y z elbow | right leg x z knee | left leg x z knee | hip turn
const BASE = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.05, 0, 0.12, 0.15, 0.05, 0, -0.12, 0.15, 0, 0.04, 0.05, 0, -0.04, 0.05, 0];
export const P = (o) => { const a = BASE.slice(), put = (i, l) => l && l.forEach((v, k) => (a[i + k] = v)); put(0, o.p); put(3, o.t); put(6, o.w); put(9, o.n); put(11, o.R); put(15, o.L); put(19, o.r); put(22, o.l); if (o.h != null) a[25] = o.h; return a; };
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
  awe: P({ p: [0, -0.04, 0.08], w: [0.16, 0, 0.04], n: [0.5, 0.05], R: [0.5, 0, 0.45, 0.7], L: [0.35, 0, -0.5, 0.6], r: [-0.25, 0.14, 0.45], l: [0.2, -0.14, 0.3] }),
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
  // the attack book
  slaW: P({ p: [0, -0.2, 0.08], w: [-0.05, -1.05, 0.12], n: [0, 0.95], R: [1.5, -0.9, 1.0, 0.7], L: [1.1, -0.4, -0.2, 1.4], r: [-0.5, 0.2, 0.8], l: [0.6, -0.15, 0.6], h: -0.6 }),
  sla: P({ p: [0, -0.3, -0.24], w: [-0.3, 0.95, -0.12], n: [0.15, -0.75], R: [1.45, 0.9, -0.55, 0.12], L: [-0.5, 0, -0.7, 0.7], r: [-0.95, 0.16, 0.4], l: [0.95, -0.14, 1.0], h: 0.35 }),
  slbW: P({ p: [0, -0.24, 0.02], w: [-0.12, 1.15, 0.1], n: [0, -0.8], R: [1.35, 1.1, -0.7, 0.7], L: [0.3, 0, -0.6, 1.0], r: [-0.45, 0.2, 0.8], l: [0.6, -0.2, 0.75], h: 0.4 }),
  slb: P({ p: [0, -0.24, -0.2], w: [-0.12, -1.0, 0.1], n: [0.05, 0.85], R: [1.6, -1.2, 0.95, 0.05], L: [0.4, 0, -0.8, 0.9], r: [-0.8, 0.22, 0.6], l: [0.8, -0.18, 0.85], h: -0.5 }),
  chopW: P({ p: [0, 0.02, 0.12], t: [0.18, 0, 0], w: [0.42, -0.25, 0], n: [0.25, 0.2], R: [3.1, 0.1, 0, 0.9], L: [2.9, -0.35, 0.2, 1.1], r: [-0.5, 0.16, 0.6], l: [0.55, -0.12, 0.35], h: -0.2 }),
  chop: P({ p: [0, -0.5, -0.28], w: [-1.0, 0.1, 0], n: [0.7, 0], R: [0.95, 0.1, -0.02, 0.02], L: [0.9, -0.3, 0.15, 0.25], r: [-0.75, 0.2, 1.2], l: [1.3, -0.2, 1.45] }),
  riseW: P({ p: [0, -0.62, 0.02], w: [-0.75, -0.6, 0], n: [0.6, 0.5], R: [-0.5, 0, 0.5, 0.9], L: [1.0, 0.2, 0, 1.5], r: [-0.25, 0.24, 1.75], l: [1.3, -0.2, 1.75], h: -0.4 }),
  risen: P({ p: [0, 0.16, -0.08], t: [0.2, 0, 0], w: [0.34, 0.55, 0], n: [0.5, -0.3], R: [3.0, 0.1, 0.05, 0.05], L: [-0.35, 0, -0.5, 0.9], r: [-0.5, 0.1, 0.35], l: [1.5, -0.1, 1.9], h: 0.35 }),
  bowW: P({ p: [0, -0.18, 0.05], w: [0.02, -1.25, 0], n: [0.02, 1.2], R: [1.5, 0.95, 0.55, 2.35], L: [1.6, 0.95, -0.1, 0.0], r: [-0.35, 0.3, 0.45], l: [0.5, -0.25, 0.45], h: -0.8 }),
  bow2: P({ p: [0, -0.18, 0.08], w: [0.05, -1.25, 0], n: [0.05, 1.2], R: [1.2, -0.6, 1.2, 0.5], L: [1.62, 0.95, -0.1, 0.02], r: [-0.4, 0.3, 0.4], l: [0.5, -0.25, 0.45], h: -0.8 }),
  wide: P({ p: [0, -0.12, 0.06], w: [0.25, 0, 0], n: [0.1, 0], R: [1.35, -1.0, 0.95, 0.3], L: [1.35, 1.0, -0.95, 0.3], r: [-0.4, 0.24, 0.6], l: [0.45, -0.2, 0.6] }),
  clap: P({ p: [0, -0.36, -0.22], w: [-0.4, 0, 0], n: [0.3, 0], R: [1.5, 0.52, -0.2, 0.1], L: [1.5, -0.52, 0.2, 0.1], r: [-0.85, 0.2, 0.65], l: [0.95, -0.2, 1.1] }),
  liftW: P({ p: [0, -0.45, 0], w: [-0.65, 0, 0], n: [0.55, 0], R: [0.35, 0.2, 0.35, 0.5], L: [0.35, -0.2, -0.35, 0.5], r: [-0.2, 0.26, 1.45], l: [1.15, -0.24, 1.5] }),
  lift: P({ p: [0, 0.04, 0.02], t: [0.06, 0, 0], w: [0.28, 0, 0], n: [0.15, 0], R: [2.35, -0.3, 0.55, 0.55], L: [2.35, 0.3, -0.55, 0.55], r: [-0.25, 0.26, 0.2], l: [0.3, -0.24, 0.25] }),
  hang: P({ p: [0, 0.1, 0], t: [0.1, 0, 0], w: [0.18, 0, 0], n: [0.05, 0], R: [0.75, -0.5, 1.2, 0.35], L: [0.75, 0.5, -1.2, 0.35], r: [0.15, 0.08, 0.35], l: [0.65, -0.08, 1.1] }),
  brace: P({ p: [0, -0.36, 0.05], w: [-0.12, 0, 0], n: [0.1, 0], R: [1.5, 0.35, -0.22, 0.25], L: [1.5, -0.35, 0.22, 0.25], r: [-0.95, 0.24, 0.5], l: [0.95, -0.22, 1.2] }),
  pullW: P({ p: [0, -0.25, -0.25], w: [-0.35, 0.8, 0], n: [0.15, -0.65], R: [1.6, -0.2, 0, 0], L: [0.5, 0, -0.35, 1.6], r: [-0.9, 0.14, 0.4], l: [0.95, -0.12, 0.95], h: 0.3 }),
  pull: P({ p: [0, -0.3, 0.22], t: [0.22, 0, 0], w: [0.12, -1.0, 0], n: [0, 0.95], R: [0.05, 0.3, 0.35, 2.0], L: [1.4, 0.2, -0.4, 0.4], r: [-0.1, 0.24, 1.3], l: [1.0, -0.2, 0.5], h: -0.6 }),
  stompW: P({ p: [0, 0.02, 0.04], w: [-0.1, 0, 0.05], n: [0.2, 0], R: [1.0, 0, 1.0, 1.1], L: [1.0, 0, -1.0, 1.1], r: [2.0, 0.2, 1.9], l: [-0.05, -0.1, 0.2] }),
  stomp: P({ p: [0, -0.4, -0.05], w: [-0.55, 0, 0], n: [0.4, 0], R: [0.3, 0, 0.9, 0.5], L: [0.3, 0, -0.9, 0.5], r: [0.95, 0.24, 1.2], l: [-0.35, -0.26, 1.2] }),
  heel: P({ p: [0, 0.06, -0.1], t: [0.42, 0, 0], w: [0.2, 0.2, 0], n: [-0.3, 0], R: [-0.6, 0, 0.7, 0.5], L: [0.7, 0, -0.9, 0.6], r: [2.35, 0.06, 0.02], l: [-0.35, -0.08, 0.2] }),
  side: P({ p: [0, 0.02, -0.12], t: [0.1, 0, 0.5], w: [0.05, 0.1, 0.35], n: [0, -0.9], R: [0.5, 0, 0.5, 1.6], L: [0.9, 0.2, -0.2, 1.9], r: [1.7, 0.45, 0.0], l: [-0.1, -0.05, 0.25], h: 1.35 }),
  sideC: P({ p: [0, -0.1, 0.02], t: [0.02, 0, 0.18], w: [-0.05, -0.1, 0.15], n: [0, -0.3], R: [0.7, 0, 0.4, 1.8], L: [1.0, 0.2, -0.2, 1.8], r: [1.75, 0.4, 2.1], l: [-0.05, -0.06, 0.45], h: 0.7 }),
  whipW: P({ p: [0, -0.12, 0.1], w: [0.1, -0.95, 0.1], n: [0, 0.9], R: [2.75, -0.5, 0.5, 1.5], L: [1.2, 0.3, -0.2, 0.9], r: [-0.4, 0.2, 0.6], l: [0.6, -0.14, 0.45], h: -0.5 }),
  whip: P({ p: [0, -0.26, -0.2], w: [-0.3, 0.85, 0], n: [0.2, -0.65], R: [1.3, -0.1, -0.15, 0.0], L: [-0.5, 0, -0.6, 0.6], r: [-0.85, 0.14, 0.45], l: [0.9, -0.12, 0.95], h: 0.3 }),
  barA: P({ p: [0, -0.26, -0.18], w: [-0.28, 0.6, 0], n: [0.15, -0.5], R: [1.6, -0.25, 0.02, 0.02], L: [0.7, 0, -0.1, 2.2], r: [-0.8, 0.16, 0.5], l: [0.85, -0.14, 0.95], h: 0.1 }),
  barB: P({ p: [0, -0.26, -0.18], w: [-0.28, -0.6, 0], n: [0.15, 0.6], R: [0.7, 0, 0.1, 2.2], L: [1.6, 0.25, -0.02, 0.02], r: [-0.8, 0.16, 0.5], l: [0.85, -0.14, 0.95], h: -0.2 }),
  kneel: P({ p: [0, -0.66, -0.02], w: [-0.62, 0.3, 0], n: [0.5, -0.1], R: [0.6, 0, 0.12, 0.02], L: [0.9, 0.3, -0.1, 1.5], r: [-0.3, 0.16, 2.05], l: [1.5, -0.2, 1.7] }),
  hero: P({ p: [0, -0.03, 0], w: [0.12, -0.35, 0], n: [0.12, 0.35], R: [0.1, 0, 0.35, 0.35], L: [0.35, -0.4, -0.3, 1.5], r: [-0.15, 0.2, 0.08], l: [0.25, -0.2, 0.18], h: -0.2 }),
  hitU: P({ p: [0, -0.02, 0.14], t: [0.25, 0, 0], w: [0.5, 0, 0.12], n: [0.65, 0.2], R: [1.2, 0, 0.9, 0.5], L: [1.0, 0, -0.95, 0.5], r: [-0.3, 0.16, 0.35], l: [0.5, -0.14, 0.7] }),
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
  hitA: [[0, 'hitA', 60], [0.16, 'guard', 13]], hitB: [[0, 'hitB', 60], [0.16, 'guard', 13]], hitG: [[0, 'hitG', 60], [0.22, 'guard', 12]], fly: [[0, 'fly', 34]], lie: [[0, 'lie', 24]], rise: [[0, 'rise', 18], [0.3, 'guard', 16]], stun: [[0, 'stun', 12]], awe: [[0, 'stun', 14], [0.35, 'awe', 9]], freeze: [[0, 'freeze', 60]],
  dash: [[0, 'dash', 46]], dback: [[0, 'back', 46]], dr: [[0, 'sideR', 46]], dl: [[0, 'sideL', 46]], block: [[0, 'block', 46]], surf: [[0, 'surf', 26]], tuck: [[0, 'tuck', 40]], knee: [[0, 'up', 40]],
  sla: [[0, 'slaW', 26], [0.17, 'sla', 54], [0.5, 'guard', 13]], slb: [[0, 'slbW', 28], [0.13, 'slb', 54], [0.44, 'guard', 13]], chop: [[0, 'chopW', 24], [0.24, 'chop', 58], [0.66, 'guard', 12]], rise2: [[0, 'riseW', 28], [0.17, 'risen', 52], [0.55, 'fall', 13]],
  bowW: [[0, 'pullW', 20], [0.12, 'bowW', 20]], bow2: [[0, 'bow2', 52]], wide: [[0, 'wide', 22]], clap: [[0, 'wide', 24], [0.2, 'clap', 60], [0.62, 'guard', 13]], lift: [[0, 'liftW', 24], [0.2, 'lift', 40], [0.7, 'guard', 12]], hang: [[0, 'hang', 12]], brace: [[0, 'charge', 24], [0.28, 'brace', 50]],
  grab: [[0, 'pullW', 48]], pull: [[0, 'pull', 46], [0.36, 'guard', 14]], stomp: [[0, 'stompW', 26], [0.22, 'stomp', 62], [0.6, 'guard', 13]], heel: [[0, 'crouch', 30], [0.12, 'heel', 50], [0.4, 'fall', 14]], side: [[0, 'sideC', 30], [0.13, 'side', 56], [0.4, 'sideC', 22], [0.52, 'guard', 14]], whip: [[0, 'whipW', 28], [0.15, 'whip', 58], [0.4, 'guard', 14]], whip2: [[0, 'slbW', 30], [0.12, 'slb', 56], [0.36, 'guard', 14]],
  barr: [[0, 'barB', 60], [0.07, 'barA', 60], [0.14, 'barB', 60], [0.21, 'barA', 60], [0.28, 'barB', 60], [0.35, 'barA', 60], [0.42, 'barB', 60], [0.49, 'barA', 60], [0.56, 'barB', 60], [0.63, 'barA', 60], [0.7, 'crossW', 40], [0.84, 'cross', 60], [1.15, 'guard', 13]], kneel: [[0, 'chopW', 26], [0.18, 'kneel', 56], [0.62, 'guard', 12]], sow: [[0, 'slbW', 30], [0.1, 'slb', 46], [0.26, 'slbW', 34], [0.38, 'slb', 46], [0.58, 'guard', 14]],
  scyW: [[0, 'slaW', 22]], scy: [[0, 'sla', 34], [0.42, 'slb', 26], [0.7, 'guard', 12]], hero: [[0, 'guard', 16], [0.2, 'hero', 11]], hitU: [[0, 'hitU', 58], [0.2, 'guard', 13]],
  cheer: [[0, 'crouch', 18], [0.25, 'cheer', 20]], arms: [[0, 'arms', 12]], point: [[0, 'crossW', 16], [0.25, 'point', 26]], bow: [[0, 'bow', 9]], flex: [[0, 'cheer', 16], [0.35, 'flex', 24]], sit: [[0, 'sit', 12]], lose: [[0, 'stun', 6]],
};
const wrap = (a) => Math.atan2(sin(a), cos(a)), LEG = [1, 3, 19, 20, 21, 22, 23, 24];
// ---- soft limbs. The blocks of an arm or a leg get extra rows of points around the joint and bend like rubber, so nothing comes apart at the elbow or the knee
const CUT = new Map(), smooth = (t) => t * t * (3 - 2 * t);
function slice(geo, m, yj, w) {
  const key = geo.uuid + m.elements.map((v) => v.toFixed(3)).join(); if (CUT.has(key)) return CUT.get(key); let g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m); const names = Object.keys(g.attributes).filter((n) => /^(position|normal|uv|color)$/.test(n)), size = names.map((n) => g.attributes[n].itemSize), py = names.indexOf('position');
  let T = []; const n = g.attributes.position.count; for (let i = 0; i < n; i += 3) T.push([0, 1, 2].map((q) => names.map((a, k) => Array.from({ length: size[k] }, (_, c) => g.attributes[a].array[(i + q) * size[k] + c]))));
  const mix = (A, B, t) => A.map((a, k) => a.map((v, c) => v + (B[k][c] - v) * t)); for (let l = -5; l <= 5; l++) { const y = yj + l / 5 * w, out = []; for (const t of T) { const d = t.map((v) => v[py][1] - y), up = [0, 1, 2].filter((i) => d[i] > 1e-5), dn = [0, 1, 2].filter((i) => d[i] < -1e-5); if (!up.length || !dn.length) { out.push(t); continue; } const one = up.length === 1 ? up[0] : dn.length === 1 ? dn[0] : up[0], a = one, b = (one + 1) % 3, c = (one + 2) % 3, A = t[a], B = t[b], X = t[c], ab = mix(A, B, d[a] / (d[a] - d[b] || 1e-9)), ac = mix(A, X, d[a] / (d[a] - d[c] || 1e-9)); if (Math.abs(d[b]) < 1e-5) out.push([A, B, ac], [B, X, ac]); else if (Math.abs(d[c]) < 1e-5) out.push([A, ab, X], [ab, B, X]); else out.push([A, ab, ac], [ab, B, ac], [B, X, ac]); } T = out; }
  const q = new THREE.BufferGeometry(); names.forEach((a, k) => { const f = new Float32Array(T.length * 3 * size[k]); let i = 0; for (const t of T) for (const v of t) for (const c of v[k]) f[i++] = c; q.setAttribute(a, new THREE.BufferAttribute(f, size[k])); }); const P0 = q.attributes.position, si = new Uint16Array(P0.count * 4), sw = new Float32Array(P0.count * 4); for (let i = 0; i < P0.count; i++) { const t = clamp((P0.getY(i) - yj) / w, -1, 1), u = smooth(max(t, 0)), l = smooth(max(-t, 0)); si.set([0, 1, 2, 0], i * 4); sw.set([u, 1 - u - l, l, 0], i * 4); } q.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); q.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); CUT.set(key, q); return q;
}
const bend = (m, bones, w, home) => { m.updateWorldMatrix(true, false); const yj = V3(0, 0, 0).setFromMatrixPosition(bones[1].matrixWorld).y, k = new THREE.SkinnedMesh(slice(m.geometry, m.matrixWorld, yj, w), m.material), sk = new THREE.Skeleton(bones, bones.map((b) => b.matrixWorld.clone().invert())); k.bind(sk, new THREE.Matrix4()); k.visible = m.visible; k.renderOrder = m.renderOrder; bones[0].add(k); for (const c of [...m.children]) (c.userData.at || home).attach(c); m.removeFromParent(); return k; };
// every fighter has his own light on the edges of his body and his own flash when something hits him
const RIM = (m, U) => { if (!(m.isMeshStandardMaterial || m.isMeshPhongMaterial || m.isMeshLambertMaterial) || m.userData.rim) return m; const n = m.clone(), old = m.onBeforeCompile, ok = m.customProgramCacheKey; n.userData = { ...m.userData, rim: 1 }; n.onBeforeCompile = (s, r) => { old.call(m, s, r); s.uniforms.uFl = U.fl; s.uniforms.uRm = U.rm; s.fragmentShader = 'uniform vec4 uFl;uniform vec3 uRm;\n' + s.fragmentShader.replace('#include <opaque_fragment>', '{float rf=1.-abs(dot(normalize(vViewPosition),normal));outgoingLight+=uRm*rf*rf*rf+outgoingLight*rf*rf*.22;outgoingLight=mix(outgoingLight,uFl.rgb,uFl.a*(.25+.75*rf*rf));}\n#include <opaque_fragment>'); }; n.customProgramCacheKey = () => 'sfrim|' + ok.call(m); return n; };

const LAG = [0, 0, 0, 0, 0, 0, 0.008, 0.008, 0.008, 0.03, 0.03, 0.02, 0.02, 0.02, 0.034, 0.02, 0.02, 0.02, 0.034, 0, 0, 0.012, 0, 0, 0.012, 0];
export class Rig {
  constructor(look, o = {}) {
    const data = typeof look === 'object' && look.av ? { ...look, av: { ...look.av, pet: 'none' } } : { outfit: 'o_default' }; let av; try { av = lookOf(data); } catch { av = lookOf({ outfit: 'o_default' }); }
    const g = miniFigure(av), G = (par, x, y, z) => { const q = new THREE.Group(); q.position.set(x, y, z); par.add(q); return q; }, near = (a, b) => abs(a - b) < 0.02, L = [...g.children];
    this.root = new THREE.Group(); this.size = G(this.root, 0, 0, 0); this.tilt = G(this.size, 0, 0.92, 0); this.tilt.rotation.order = 'YXZ'; this.hips = G(this.tilt, 0, 0, 0); this.waist = G(this.tilt, 0, 0.02, 0); this.waist.rotation.order = 'YXZ'; this.neck = G(this.waist, 0, 0.66, 0); this.neck.rotation.order = 'YXZ';
    this.sh = {}; this.el = {}; this.th = {}; this.kn = {}; this.hand = {}; this.foot = {}; this.em = {}; this.km = {}; this.wr = {}; this.an = {}; this.U = { fl: { value: new THREE.Vector4(1, 1, 1, 0) }, rm: { value: new THREE.Color(0x26303f) } }; this.rim0 = new THREE.Color(0x26303f); this.rimC = new THREE.Color(0); this.rimK = 0; this.root.add(g); this.root.updateMatrixWorld(true);
    for (const s of [1, -1]) { this.sh[s] = G(this.waist, s * 0.56, 0.62, 0); this.el[s] = G(this.sh[s], s * 0.06, -0.36, 0); this.th[s] = G(this.hips, s * 0.195, -0.08, 0); this.kn[s] = G(this.th[s], 0, -0.42, 0); this.em[s] = G(this.sh[s], s * 0.06, -0.36, 0); this.km[s] = G(this.th[s], 0, -0.42, 0); this.wr[s] = G(this.el[s], 0, -0.27, 0); this.an[s] = G(this.kn[s], 0, -0.3, 0.02); this.hand[s] = G(this.wr[s], 0, -0.15, 0); this.foot[s] = G(this.an[s], 0, -0.1, -0.07); } this.root.updateMatrixWorld(true);
    for (const m of L) { const { x, y } = m.position, s = x > 0.02 ? 1 : -1; if (near(abs(x), 0.62) && near(y, 1.37)) { m.rotation.z = 0; const f = m.children.find((q) => near(q.position.y, -0.3)); m.updateMatrixWorld(true); if (f) this.el[s].attach(f); this.sh[s].attach(m); } else if (near(abs(x), 0.195) && near(y, 0.6)) this.th[s].attach(m); else if (near(abs(x), 0.195) && near(y, 0.27)) this.kn[s].attach(m); else if (near(y, 0.8)) this.hips.attach(m); else if (y > 1.5) this.neck.attach(m); else this.waist.attach(m); } g.removeFromParent();
    // hands turn at the wrist, shoes at the ankle, and the skin runs over the joints
    for (const s of [1, -1]) for (const [up, mid, lo, end, y0] of [[this.sh[s], this.em[s], this.el[s], this.wr[s], -0.12], [this.th[s], this.km[s], this.kn[s], this.an[s], -0.1]]) { for (const par of [up, lo]) for (const m of [...par.children]) if (m.isMesh && !m.isSkinnedMesh) { for (const c of m.children) if (par === lo && c.position.y < y0) c.userData.at = end; bend(m, [up, mid, lo], 0.15, par); } }
    this.mats = new Map(); this.root.traverse((m) => { if (m.isMesh) { m.castShadow = o.shadow !== false; m.receiveShadow = o.shadow !== false; m.frustumCulled = false; const f = (q) => { if (!this.mats.has(q)) this.mats.set(q, RIM(q, this.U)); return this.mats.get(q); }; m.material = Array.isArray(m.material) ? m.material.map(f) : f(m.material); } });
    if (o.scale) this.size.scale.setScalar(o.scale); this.x = POSE.guard.slice(); this.v = new Array(N).fill(0); this.to = BASE.slice(); this.ph = Math.random() * 6; this.t = Math.random() * 9; this.move = null; this.mt = 0; this.ms = 1; this.k = 0; this.air = 0; this.lt = 0; this.bank = 0; this.spin = null; this.cloth = []; this.K = 18; this.stop = 0;
  }
  // play a move; speed 1 is normal. A turn is a flip or a spin on top of it: [axis, how many radians, seconds]
  play(n, sp = 1, turn = null) { this.move = MOVE[n] || null; this.name = n; this.mt = 0; this.ms = sp; if (turn) this.spin = { a: turn[0], n: turn[1], T: turn[2], t: 0 }; }
  end() { this.move = null; this.name = ''; }
  // m: { sp speed, a direction of moving seen from the body, vy, air, sprint, turn, lock }
  update(dt, m) {
    this.t += dt; const T = this.to, x = this.x, v = this.v; let K = 18, Z = 0.72;
    if (this.move) { this.mt += dt * this.ms; const at = (t) => { let f = this.move[0]; for (const q of this.move) if (t >= q[0]) f = q; return f; }, f = at(this.mt), long = this.move.length > 1; for (let i = 0; i < N; i++) { const q = long && LAG[i] ? at(this.mt - LAG[i]) : f; T[i] = POSE[q[1]][i]; } K = f[2] * Math.sqrt(this.ms); if (f[1] === 'guard') Z = 0.8; const hold = Math.min(1, (this.mt - f[0]) * 1.6); if (f[1] !== 'guard') { T[6] *= 1 + hold * 0.06; T[7] *= 1 + hold * 0.08; T[1] -= hold * 0.012; } const b = sin(this.t * 3.1) * 0.012; T[1] += b; this.k = damp(this.k, 0, 14, dt); this.land = 0; }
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
    this.gw = damp(this.gw || 0, this.gT ? 1 : 0, this.gT ? 16 : 40, dt); if (this.gT) for (const i of LEG) { const q = lerp(x[i], T[i], this.gw); v[i] = (q - x[i]) / max(dt, 0.004) * 0.35; x[i] = q; } this.gT = false; if (this.rimK > 0) { this.rimK = max(0, this.rimK - dt * 1.7); this.U.rm.value.copy(this.rim0).lerp(this.rimC, Math.min(1, this.rimK) * 0.9).multiplyScalar(1 + this.rimK * 1.1); }
    this.apply(sx, sy, dt); for (const c of this.cloth) c.update(dt);
  }
  // walking, running and sidestepping. Each foot stays where it touched the ground while the body moves over it, then swings to the next place; the knees and hips follow from that
  walk(dt, m, T) {
    const g = POSE.guard; this.k = damp(this.k, clamp(m.sp / 3.2, 0, 1), 10, dt); const k = this.k, e = 1 - k, run = clamp((m.sp - 3.5) / 5.5, 0, 1), fast = clamp((m.sp - 9.5) / 4, 0, 1); let a = m.a || 0, dir = 1; if (abs(a) > 1.9) { a = wrap(a + PI); dir = -1; } a = clamp(a, -1.25, 1.25); this.ha = damp(this.ha || 0, a * k, 12, dt); a = this.ha;
    const S = lerp(0.3, 0.56, run) + fast * 0.08, duty = lerp(0.6, 0.38, run) - fast * 0.06, cyc = max(0.27, 2 * S / max(m.sp, 0.8) / duty); this.ph = (this.ph + dt * dir / cyc * (m.sp > 0.25 ? 1 : 0) + 1) % 1; const ph = this.ph, w = ph * PI * 2, s = -sin(w + 0.5), b = sin(this.t * 3.1), hop = abs(sin(this.t * 3.4));
    for (let i = 0; i < N; i++) T[i] = g[i] * e; T[11] += b * 0.06 * e; T[15] -= sin(this.t * 3.1 + 0.8) * 0.06 * e; T[6] += b * 0.025 * e; T[8] += sin(this.t * 1.7) * 0.03 * e; T[2] += sin(this.t * 1.7) * 0.025 * e; T[9] -= b * 0.02 * e;
    const lean = lerp(0.04, 0.2, run) + (m.sprint ? 0.13 : 0) + fast * 0.05, bob = -cos((w + 0.9) * 2) * lerp(0.018, 0.05, run); T[3] = T[3] * e - lean * k * dir; T[5] += this.bank; const hipH = 0.84 + (g[1] + 0.02 - 0.035 * hop) * e + (bob - lerp(0.03, 0.075, run)) * k; T[1] = hipH - 0.84;
    const foot = (p, rest) => { let x, y = 0; if (p < duty) { x = lerp(S, -S, p / duty); } else { const u = (p - duty) / (1 - duty), q = u * u * (3 - 2 * u); x = lerp(-S, S * 1.04, q); y = sin(PI * u ** 0.68) * lerp(0.13, 0.42, run); } return [lerp(rest, x - 0.05 * run * k, k), y * k, p]; }, A = foot(ph, -0.27), B = foot((ph + 0.5) % 1, 0.27);
    const ik = ([x, y]) => { const dy = hipH - y, D = clamp(hyp2(x, dy), 0.12, 0.812), kn = PI - Math.acos(clamp((0.1764 + 0.16 - D * D) / 0.336, -1, 1)); return [Math.atan2(x, dy) + Math.acos(clamp((0.1764 + D * D - 0.16) / (0.84 * D), -1, 1)) - T[3], kn]; }, R1 = ik(A), L1 = ik(B); T[19] = R1[0]; T[21] = R1[1]; T[22] = L1[0]; T[24] = L1[1]; T[20] = lerp(g[20], 0.035, k); T[23] = lerp(g[23], -0.035, k); this.gait = [A, B, duty, S, run];
    T[25] = g[25] * e + (a - s * 0.16 * dir * k); T[7] += (-a * 0.8 + s * lerp(0.18, 0.36, run) * dir) * k; T[10] += (-a * 0.15 - s * 0.24 * dir) * k; T[6] += -lerp(0.03, 0.12, run) * k; T[9] += (lean * 0.95 + 0.05) * k; T[8] += -sin(w) * 0.05 * k * run;
    const ar = lerp(0.42, 0.95, run) * k, eb = lerp(0.45, 1.6, run) * k; T[11] += -s * ar + 0.12 * run * k; T[15] += s * ar + 0.12 * run * k; T[14] += eb + max(0, -s) * 0.35 * k; T[18] += eb + max(0, s) * 0.35 * k; T[13] += 0.15 * k; T[17] -= 0.15 * k; T[12] += 0.3 * run * k; T[16] -= 0.3 * run * k;
    const st = A[2] < duty ? 1 : 0, st2 = B[2] < duty ? 1 : 0; if ((st && !this.st) || (st2 && !this.st2)) if (k > 0.5 && this.onStep) this.onStep(m.sp); this.st = st; this.st2 = st2; this.gT = true;
  }
  apply(sx = 0, sy = 0, dt = 0.016) {
    const x = this.x, t = this.tilt; t.position.set(x[0], 0.92 + x[1], x[2]); t.rotation.set(x[3] + sx, x[4] + sy, x[5]); this.waist.rotation.set(x[6], x[7], x[8]); this.neck.rotation.set(x[9], x[10], 0);
    this.sh[1].rotation.set(x[11], x[12], x[13]); this.el[1].rotation.x = max(-0.05, x[14]); this.sh[-1].rotation.set(x[15], x[16], x[17]); this.el[-1].rotation.x = max(-0.05, x[18]); this.hips.rotation.y = x[25]; this.th[1].rotation.set(x[19], 0, x[20]); this.kn[1].rotation.x = -max(-0.05, x[21]); this.th[-1].rotation.set(x[22], 0, x[23]); this.kn[-1].rotation.x = -max(-0.05, x[24]);
    this.plant(); const flat = 1 - clamp(abs(x[3] + sx) * 0.9 - 0.35, 0, 1), y0 = {}; for (const s of [1, -1]) { this.em[s].rotation.x = this.el[s].rotation.x * 0.5; this.km[s].rotation.x = this.kn[s].rotation.x * 0.5; const a = this.th[s].rotation.x, b = a + this.kn[s].rotation.x; y0[s] = t.position.y - 0.08 - cos(a) * 0.42 * cos(this.th[s].rotation.z) - cos(b) * 0.4; }
    // the shoe lies flat on the ground, rolls off over the toes and hangs down in the air. The hand trails a little behind the arm
    for (const s of [1, -1]) { const leg = t.rotation.x + this.th[s].rotation.x + this.kn[s].rotation.x, near = this.free ? 0 : clamp(1 - (y0[s] - 0.03) / 0.16, 0, 1) * flat; let to = lerp(-0.42, -leg, near); if (this.gw > 0.5 && this.gait && this.k > 0.4) { const g = this.gait[s > 0 ? 0 : 1], u = g[2], d = this.gait[2]; to += (u < d ? (u > d * 0.62 ? -(u / d - 0.62) * 1.9 : u < d * 0.16 ? 0.3 * (1 - u / d / 0.16) : 0) : u > d + (1 - d) * 0.6 ? 0.3 : -0.45) * this.k; } this.ank = this.ank || { 1: 0, [-1]: 0 }; this.ank[s] = damp(this.ank[s], clamp(to, -0.85, 0.7), 26, dt); this.an[s].rotation.x = this.ank[s];
      const i = s > 0 ? 11 : 15, vel = clamp((this.v[i] + this.v[i + 3]) * -0.022, -0.5, 0.5); this.wrs = this.wrs || { 1: 0, [-1]: 0 }; this.wrs[s] = damp(this.wrs[s], vel, 22, dt); this.wr[s].rotation.x = this.wrs[s]; }
  }
  // the feet stay on the floor: after posing, the body is moved down or up until the lower foot touches it
  plant() { if (this.free || this.gw > 0.6) { if (!this.free) this.tilt.position.y = 0.92 + this.x[1] + (this.lift || 0) + 0.02; return; } const y = (s) => { const a = this.th[s].rotation.x, b = a + this.kn[s].rotation.x; return -0.08 - cos(a) * 0.42 * cos(this.th[s].rotation.z) - cos(b) * 0.4; }, lo = Math.min(y(1), y(-1)), w = clamp(1 - abs(this.x[3]) * 1.4, 0, 1); this.tilt.position.y = lerp(this.tilt.position.y, max(0.3, -lo + (this.lift || 0) + 0.02), w * (this.k > 0.4 ? 0.55 : 0.92)); }
  at(part, s = 1, out = V3(0, 0, 0)) { const o = part === 'hand' ? this.hand[s] : part === 'foot' ? this.foot[s] : part === 'head' ? this.neck : this.waist; o.updateWorldMatrix(true, false); return out.setFromMatrixPosition(o.matrixWorld); }
  // a coloured flash over the whole body when something hits
  flash(c, k) { const v = this.U.fl.value; if (k > 0.01) { const q = (this.fcol ||= new THREE.Color()).set(c); v.set(q.r, q.g, q.b, Math.min(0.42, k * 1.2)); } else v.w = 0; }
  // light of a power on the edges of the body; it fades by itself
  glow(c, k = 1) { this.rimC.set(c); this.rimK = max(this.rimK, k); }
  // where every block of the body is right now: for the copies that stay behind
  snap(out) { const B = [[this.waist, 0, 0.29, 0, 0.8, 0.78, 0.4], [this.neck, 0, 0.26, 0, 0.52, 0.52, 0.52], [this.hips, 0, -0.08, 0, 0.76, 0.2, 0.38]]; for (const s of [1, -1]) B.push([this.sh[s], s * 0.06, -0.17, 0, 0.36, 0.42, 0.38], [this.el[s], 0, -0.22, 0, 0.35, 0.44, 0.37], [this.th[s], 0, -0.2, 0, 0.37, 0.44, 0.38], [this.kn[s], 0, -0.2, 0, 0.37, 0.42, 0.38]); this.root.updateMatrixWorld(true); return B.map(([o, x, y, z, w, h, d]) => (out ||= new THREE.Matrix4(), out.makeScale(w, h, d).setPosition(x, y, z).premultiply(o.matrixWorld).clone())); }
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
