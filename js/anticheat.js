// Cheat protection for online matches.
import { Net } from './net.js';
import { WEAPONS } from './weapons.js';

// Your game is the boss of your own health, so it checks every hit before taking damage:
// the weapon must be one they carry, the damage must be possible for that weapon, they must be in range,
// and they can't hit faster than the weapon can shoot. Fake hits are ignored and the player gets reported.
let ADMIN_IDS = new Set(), G = null, NET = null;
export function initCheats(ctx) { G = ctx.G; NET = ctx.NET; Net.adminIds().then((s) => (ADMIN_IDS = s)); }
export const isOwnerId = (id) => ADMIN_IDS.has(id);
function maxHit(w) {
  if (!w) return 0;
  let m = w.type === 'melee' ? Math.max(w.dmg, w.backstab || 0) : w.dmg * Math.max(1, w.head || 2) * (w.pellets || 1);
  if (w.proj && w.proj.explode) m = Math.max(m, w.dmg);
  if (w.type === 'throw' || w.type === 'rocket') m = Math.max(m, w.dmg || 100);
  if (w.burn || (w.proj && w.proj.burn)) m += 10;
  return m * 1.25 + 2;
}
export function cheatStrike(c, why) {
  const n = (NET.cheat.get(c.remote) || 0) + 1;
  NET.cheat.set(c.remote, n);
  if (n === 4) Net.flag(c.remote, why);
}
export function hitLooksReal(c, wkey, dmg, tg = G.player) {
  if (ADMIN_IDS.has(c.remote)) return true;
  const w = WEAPONS[wkey]; const own = { x_spear: 'spear', x_frost: 'glacier', x_vortex: 'distortion' }[wkey] || wkey; // a thrown spear comes from the spear
  const sentBack = c.deflAt && performance.now() - c.deflAt < 6000 && w && w.proj && G.player.loadout.includes(wkey);
  if (!w || (!sentBack && wkey !== 'flamethrower' && !c.loadout.includes(own) && !['molotov', 'grenade', 'satchel', 'tripmine', 'elixir'].includes(wkey))) { cheatStrike(c, 'Hit with a weapon they do not have'); return false; }
  if (dmg > maxHit(w)) { cheatStrike(c, `Too much damage (${Math.round(dmg)}) with ${w.name}`); return false; }
  const d = Math.hypot(c.pos.x - tg.pos.x, c.pos.z - tg.pos.z);
  if (w.type === 'melee' && d > (w.reach || w.range || 3) * 1.6 + 3) { cheatStrike(c, `Melee hit from ${Math.round(d)}m away`); return false; }
  // hit rate: no more hits per second than the weapon can make (plus room for lag)
  const now = performance.now(), log = (c.hitLog ||= []);
  log.push(now);
  while (log.length && now - log[0] > 1000) log.shift();
  const perSec = (1 / Math.max(0.05, w.rate || 0.5)) * (w.pellets || 1) * (w.burst || 1) + 4;
  if (log.length > perSec * 1.5) { cheatStrike(c, `Hitting too fast with ${w.name}`); return false; }
  return true;
}
