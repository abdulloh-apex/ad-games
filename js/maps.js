import { STAGED } from './staged.js';
// the maps in the order the menu shows them
const ORDER = ['arena', 'docks', 'crossroads', 'construction', 'playground', 'splash', 'onyx', 'station', 'bridge', 'village', 'iceberg', 'battleground', 'graveyard', 'backrooms', 'lobby', 'range'];
export const MAPS = {};
for (const k of ORDER) MAPS[k] = { floor: 0xc9d1de, wall: 0xb4bfd0, wallM: 'concrete', propM: 'concrete', ...STAGED[k] };
