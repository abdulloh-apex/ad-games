// Three new quests every day, and medals for the race maps.
import { Hub } from '../kit/kit.js';
const ls = (k, v) => { try { if (v === undefined) return localStorage[k]; localStorage[k] = v; } catch {} };
// key, how much, words. 'max' counts the best try, the others add up
const POOL = [
  ['km', 15, 'Drive 15 km'], ['km', 25, 'Drive 25 km'], ['near', 15, 'Pass 15 cars closely'], ['near', 30, 'Pass 30 cars closely'], ['boost', 60, 'Boost for 60 seconds'], ['win', 1, 'Win a race'], ['race', 2, 'Finish 2 races'], ['race', 3, 'Finish 3 races'],
  ['top', 310, 'Reach 310 km/h', 'max'], ['top', 330, 'Reach 330 km/h', 'max'], ['places', 3, 'See 3 places in one drive', 'max'], ['places', 4, 'See 4 places in one drive', 'max'], ['clean', 4, 'Drive 4 km without touching anything', 'max'], ['clean', 7, 'Drive 7 km without touching anything', 'max'],
  ['combo', 4, 'Pass 4 cars closely in a row', 'max'], ['combo', 6, 'Pass 6 cars closely in a row', 'max'], ['drift', 15, 'Drift for 15 seconds'], ['tunnel', 3, 'Drive through 3 tunnels'], ['photo', 1, 'Take a picture in photo mode'], ['snow', 6, 'Drive 6 km in the snow'], ['city', 5, 'Drive 5 km in the city'], ['forest', 6, 'Drive 6 km in the forest'], ['track', 6, 'Drive 6 km on the race track'],
];
const day = () => { const d = new Date(); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
export const Quests = {
  S: null, on: null,
  load() { const d = day(); let S = null; try { S = JSON.parse(ls('adDrQ') || 'null'); } catch {} if (!S || S.d !== d) { let a = (d * 7919) % 2147483647; const r = () => (a = (a * 16807) % 2147483647) / 2147483647, L = []; r(); r(); while (L.length < 3) { const i = Math.floor(r() * POOL.length); if (!L.some((j) => POOL[j][0] === POOL[i][0])) L.push(i); } S = { d, L, p: [0, 0, 0], ok: [0, 0, 0] }; } this.S = S; return this; },
  list() { if (!this.S || this.S.d !== day()) this.load(); return this.S.L.map((i, n) => ({ k: POOL[i][0], n: POOL[i][1], t: POOL[i][2], v: this.S.p[n], ok: this.S.ok[n] })); },
  add(k, v) { const S = this.S; if (!S || !(v > 0)) return; S.L.forEach((i, n) => { const q = POOL[i]; if (q[0] !== k || S.ok[n]) return; S.p[n] = q[3] ? Math.max(S.p[n], v) : S.p[n] + v; this.dirty = 1; if (S.p[n] >= q[1] - 1e-6) { S.p[n] = q[1]; S.ok[n] = 1; this.save(); this.on && this.on(q[2]); Hub.prize && Hub.prize('drive', 'quest', 'q' + (n + 1)).then((r) => { if (r && r.ok && r.gained) this.on && this.on(q[2], r.gained); }).catch(() => {}); } }); },
  save() { if (this.S) ls('adDrQ', JSON.stringify(this.S)); this.dirty = 0; },
};
export const Medal = { get: (id) => +ls('adDrM_' + id) || 0, win(id, place) { if (place > 3) return false; const o = this.get(id); if (o && o <= place) return false; ls('adDrM_' + id, place); return true; } };
