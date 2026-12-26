// Storm Fists: the four big attacks of Skybreak as Grand Finals. The attacks live in skybreak/w_*.js, here are only the body poses they need.
import { LIVE } from '../skybreak/realm.js'; import * as comet from './g_comet.js'; import { POSE, MOVE, P } from './rig.js';
import * as w1 from '../skybreak/w_ink.js'; import * as w2 from '../skybreak/w_tree.js'; import * as w3 from '../skybreak/w_chess.js'; import * as w4 from '../skybreak/w_cube.js';
Object.assign(POSE, {
  kUpW: P({ p: [0, -0.4, 0.05], w: [-0.6, -0.4, 0], n: [0.5, 0.3], R: [0.8, 0, 0.3, 1.6], L: [1.1, 0.2, 0, 1.6], r: [-0.55, 0.15, 1.5], l: [1.05, -0.15, 1.45], h: -0.3 }),
  kRise: P({ p: [0, 0.1, -0.05], t: [0.1, 0.2, 0], w: [0.22, 0.45, 0], n: [0.55, -0.4], R: [3.05, 0, 0, 0.02], L: [-0.25, 0, -0.35, 0.8], r: [-0.3, 0.05, 0.15], l: [0.95, -0.05, 1.6], h: 0.2 }),
  kLim: P({ p: [0, 0, 0], t: [1.25, 0, 0.1], w: [-0.55, 0.2, 0.1], n: [-0.2, 0.3], R: [1.9, 0, 0.35, 0.25], L: [1.6, 0, -0.5, 0.4], r: [1.05, 0.15, 0.3], l: [0.75, -0.15, 0.7] }),
  kCrl: P({ p: [0, 0, 0], t: [0.3, 0, 0.1], w: [-0.9, 0.2, 0], n: [-0.5, 0.1], R: [1.35, 0, -0.1, 0.7], L: [1.2, 0, 0.1, 0.8], r: [1.15, 0.12, 0.7], l: [0.9, -0.12, 0.9] }),
  kFlt: P({ p: [0, 0.05, 0], t: [0.06, -0.1, 0], w: [0.02, -0.2, 0], n: [0.05, 0.3], R: [0.7, 0, 0.3, 1.5], L: [0.95, 0.2, -0.15, 1.4], r: [0.15, 0.12, 0.65], l: [0.75, -0.12, 1.35], h: -0.2 }),
  kDr: P({ p: [0, -0.05, 0], t: [0.05, 0, 0], w: [0.05, 0.4, 0], n: [0.1, -0.3], R: [2.1, 0.5, 0.3, 0.15], L: [0.1, 0, -0.35, 0.5], r: [-0.2, 0.12, 0.2], l: [0.25, -0.12, 0.3] }),
  kHug: P({ p: [0, 0, 0], t: [0.1, 0, 0], w: [-0.15, 0, 0], n: [0.55, 0], R: [0.2, 0, 1.25, 0.25], L: [0.2, 0, -1.25, 0.25], r: [0.2, 0.15, 0.6], l: [0.05, -0.15, 0.9] }),
}); Object.assign(MOVE, { kri: [[0, 'kUpW', 34], [0.12, 'kRise', 60]], klim: [[0, 'kCrl', 58], [0.18, 'kLim', 18]], kflt: [[0, 'kFlt', 14]], kdr: [[0, 'slaW', 26], [0.2, 'kDr', 30]], khug: [[0, 'kHug', 12]] });
export const ink = w1, tree = w2, chess = { load: async (X) => { await Promise.all([w3.load && w3.load(X), comet.load(X)]); }, warm: (st) => { w3.warm && w3.warm(st); comet.warm(st); }, *run(X, a, t) {
  yield* comet.intro(X, a, t); const g = w3.run(X, a, t); let q = g.next(), low = false; const day = LIVE.s && LIVE.s.was ? comet.night(LIVE.s) : null;
  while (!q.done) { q = g.next(yield q.value); if (day && !low && X.place.skK.value < -0.65) { low = true; day(); } }
} }, cube = w4;
