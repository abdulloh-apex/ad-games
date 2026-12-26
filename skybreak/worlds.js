// Skybreak: the four big attacks. Each one opens another world around both fighters, does its work there, and lets the old world come back.
import { LIVE, mirror, kill, warm } from './realm.js'; import * as ink from './w_ink.js'; import * as tree from './w_tree.js'; import * as chess from './w_chess.js'; import * as cube from './w_cube.js';
export { mirror, kill }; const ALL = [ink, tree, chess, cube], OK = [];
export const ready = (i) => !!OK[i];
export async function load(G) { for (const [i, m] of ALL.entries()) try { await m.load(G); OK[i] = true; await warm(G, m.warm); } catch (e) { console.error('skybreak', i, e); } }
export function update(G, dt, dt0) { if (LIVE.s && LIVE.s.step) LIVE.s.step(dt0); }
export const LIST = [
  ['Ink Dragon', '<path d="M6 34c6-14 14-4 20-12s2-14 12-13M38 9l5-3M38 9l4 5M26 22c4 8 12 6 13 13M10 40c10 3 20 1 29-5"/><circle cx="36" cy="12" r="1.2"/>', ink.run, 'A dragon painted with one brush stroke'],
  ['Giant Blossom', '<path d="M24 44V25M24 30l-9-7M24 27l10-8"/><circle cx="24" cy="14" r="8"/><circle cx="12" cy="20" r="6"/><circle cx="37" cy="17" r="6"/>', tree.run, 'A tree grows in seconds and blooms'],
  ['Checkmate', '<path d="M24 4v8M20 8h8M16 16h16l-3 9 3 13H16l3-13zM12 43h24M15 38h18"/>', chess.run, 'The ground becomes a board of giants'],
  ['Black Cubes', '<path d="M24 5l16 9v19l-16 10L8 33V14zM8 14l16 10 16-10M24 24v19"/>', cube.run, 'They fall, they rise, they close'],
];
