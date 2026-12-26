// The road that never ends: it is thought up piece by piece while you drive, from one number (the seed). Places change inside tunnels.
import { clamp, lerp, sst, PI } from './air.js';
export const DS = 4, CL = 96, HALF = 7.4;
export const rng = (s) => { let a = (s * 2654435761) >>> 0 || 1; const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.r = (x, y) => x + f() * (y - x); f.pick = (l) => l[Math.floor(f() * l.length)]; return f; };
const hs = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = hs(i, j), b = hs(i + 1, j), c = hs(i, j + 1), d = hs(i + 1, j + 1); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g; };
export const fbm = (x, y, o = 4) => { let v = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { v += a * n2(x, y); t += a; const q = x * 1.6 - y * 1.2; y = x * 1.2 + y * 1.6 + 17.3; x = q; a *= 0.5; } return v / t; };
export const ridge = (x, y, o = 4) => { let v = 0, a = 0.5, t = 0, p = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(n2(x, y) * 2 - 1); n *= n; v += a * n * p; t += a; p = n; const q = x * 1.6 - y * 1.2; y = x * 1.2 + y * 1.6 + 9.7; x = q; a *= 0.5; } return v / t; };
export const ORDER = ['snow', 'forest', 'bloom', 'city', 'track', 'rain', 'dusk', 'moon', 'autumn'];
export const BASE = { rain: 'forest', autumn: 'forest', moon: 'snow', dusk: 'bloom' };
// the race maps: one long road each, always the same bends. o: [place, kilometres]
export const MAPS = [
  { id: 'lake', n: 'Frost Lake', km: 8, seed: 41, o: [['snow', 5], ['forest', 5]] }, { id: 'petal', n: 'Blossom Run', km: 9, seed: 58, o: [['bloom', 5], ['dusk', 6]] }, { id: 'night', n: 'Midnight Mile', km: 10, seed: 23, o: [['city', 6], ['moon', 6]] },
  { id: 'ring', n: 'Apex Ring', km: 12, seed: 77, o: [['track', 14]] }, { id: 'storm', n: 'Storm Pass', km: 13, seed: 90, o: [['rain', 7], ['autumn', 8]] }, { id: 'grand', n: 'Grand Tour', km: 30, seed: 12, o: [['snow', 3.4], ['rain', 3.4], ['bloom', 3.4], ['city', 3.4], ['track', 3.4], ['moon', 3.4], ['dusk', 3.4], ['autumn', 9]] },
];
const BEND = { snow: [0.0034, 0.030], forest: [0.0042, 0.026], bloom: [0.0036, 0.020], city: [0.0016, 0.004], track: [0.0058, 0.012] };
export class Path {
  constructor(seed = 7, first = 'forest', plan = null) { this.seed = seed; this.plan = plan; this.R = rng(seed); this.x = [0]; this.y = [60]; this.z = [0]; this.h = [0]; this.k = [0]; this.g = [0]; this.secs = []; this.turn = null; this.kc = 0; this.gc = 0; this.gt = 0; this.gl = 0; this.i0 = 0; let i = ORDER.indexOf(first); this.oi = plan ? 0 : i < 0 ? 0 : i; this.addSec(-200); }
  addSec(s0) {
    const R = this.R, pl = this.plan && this.plan[this.oi], look = pl ? pl[0] : ORDER[this.oi % ORDER.length], name = BASE[look] || look; this.oi++; const rl = R.r(3000, 4300), len = Math.round((pl ? pl[1] * 1000 + (this.oi === 1 ? 200 : 0) : rl) / CL) * CL, S = { name, look, s0, s1: s0 + len, id: this.secs.length, seed: Math.floor(R() * 1e6), feats: [], y0: null }; const T = 336; S.tun = [S.s1 - T / 2, S.s1 + T / 2];
    const add = (t, m, l) => { const a = Math.round((s0 + m) / CL) * CL; if (a + l < S.s1 - 500) S.feats.push({ t, a, b: a + l }); }; const every = (f0, st, f) => { for (let m = f0, i = 0; m < len - 700; m += st, i++) f(m, i); };
    if (name === 'snow') every(1050, 1650, (m, i) => add('arch', m, i % 2 ? 192 : 288)); if (name === 'forest') every(1900, 2600, (m) => add('cable', m, 288)); if (name === 'bloom') every(1950, 2300, (m) => add('arch', m, 192)); if (name === 'track') every(420, 1900, (m, i) => add('stands', m, i % 2 ? 288 : 384)); if (name === 'city') every(1500, 1700, (m) => add('over', m, 96));
    this.secs.push(S); return S;
  }
  sec(s) { while (this.secs[this.secs.length - 1].s1 < s + 10) this.addSec(this.secs[this.secs.length - 1].s1); for (let i = this.secs.length - 1; i >= 0; i--) if (s >= this.secs[i].s0) return this.secs[i]; return this.secs[0]; }
  feat(s, pad = 0) { const S = this.sec(s); for (const f of S.feats) if (s >= f.a - pad && s <= f.b + pad) return f; return null; }
  tunnel(s, pad = 0) { const S = this.sec(s); if (s > S.tun[0] - pad) return S.tun; const P = this.secs[S.id - 1]; return P && s < P.tun[1] + pad ? P.tun : null; }
  grow(s) {
    const R = this.R; let i = this.x.length - 1; const n = Math.ceil(s / DS) + 2;
    while (i < n) {
      const ss = i * DS, S = this.sec(Math.max(0, ss)), B = BEND[S.name];
      if (!this.turn || ss >= this.turn.e) { const h = this.h[i], str = R() < 0.42; let k = str ? R.r(-0.0004, 0.0004) : R.r(0.35, 1) * B[0] * (R() < 0.5 ? -1 : 1); if (Math.abs(h + k * 200) > 1.0) k = -Math.sign(h) * Math.abs(k); let l = str ? R.r(90, 300) : R.r(0.35, 1.15) / Math.max(Math.abs(k), 0.0006); l = clamp(l, 80, 420); this.turn = { k, e: ss + l }; }
      let k = this.turn.k; const f = this.feat(ss + 60, 70); if (f && f.t !== 'over') k *= f.t === 'stands' ? 0.05 : 0; const tn = this.tunnel(ss + 30, 60); if (tn) { const u = (ss - tn[0]) / (tn[1] - tn[0]); k = (S.id % 2 ? 1 : -1) * 0.0030 * sst(0.0, 0.25, u) * sst(1.0, 0.75, u); if (Math.abs(this.h[i] + k * 100) > 1.15) k = -Math.sign(this.h[i]) * Math.abs(k); }
      if (ss < 260) k = 0; this.kc += clamp(k - this.kc, -0.00013, 0.00013) ; this.kc = lerp(this.kc, k, 0.03);
      if (ss >= this.gl) { this.gt = R.r(-1, 1) * B[1]; this.gl = ss + R.r(120, 420); if (S.base == null) S.base = this.y[i]; const over = this.y[i] - S.base; if (over > 16) this.gt = -Math.abs(this.gt); if (over < -4) this.gt = Math.abs(this.gt); }
      let g = this.gt; if ((f && f.t !== 'over') || tn || ss < 160) g = 0; if (S.name === 'snow' || S.name === 'bloom') { if (S.base == null) S.base = this.y[i]; } this.gc = lerp(this.gc, g, 0.035);
      const h = this.h[i] + this.kc * DS, hm = this.h[i] + this.kc * DS * 0.5; this.x.push(this.x[i] + Math.sin(hm) * DS); this.z.push(this.z[i] - Math.cos(hm) * DS); this.y.push(this.y[i] + this.gc * DS); this.h.push(h); this.k.push(this.kc); this.g.push(this.gc); i++;
    }
  }
  at(s, o = {}) { if (s < 0) { o.x = 0; o.z = -s; o.y = this.y[0]; o.h = 0; o.k = 0; o.g = 0; o.b = 0; return o; } const f = s / DS, i = Math.floor(f), t = f - i; if (i + 2 >= this.x.length) this.grow(s + 400); o.x = lerp(this.x[i], this.x[i + 1], t); o.y = lerp(this.y[i], this.y[i + 1], t); o.z = lerp(this.z[i], this.z[i + 1], t); o.h = lerp(this.h[i], this.h[i + 1], t); o.k = lerp(this.k[i], this.k[i + 1], t); o.g = lerp(this.g[i], this.g[i + 1], t); o.b = clamp(-o.k * 11, -0.055, 0.055); return o; }
  // nearest place on the road for a point: s and how far to the right
  find(x, z, s, o = {}) { const p = this._p || (this._p = {}); for (let k = 0; k < 3; k++) { this.at(s, p); const dx = x - p.x, dz = z - p.z, f = dx * Math.sin(p.h) - dz * Math.cos(p.h); s += f; } this.at(s, p); const dx = x - p.x, dz = z - p.z; o.s = s; o.d = dx * Math.cos(p.h) + dz * Math.sin(p.h); o.p = p; return o; }
  pos(s, d, up = 0, o = {}) { const p = this.at(s, this._q || (this._q = {})); o.x = p.x + Math.cos(p.h) * d; o.z = p.z + Math.sin(p.h) * d; o.y = p.y - d * p.b * (Math.abs(d) < 9 ? 1 : 9 / Math.abs(d)) + up; o.h = p.h; o.g = p.g; o.b = p.b; return o; }
}
// ---- the shape of the land beside the road. d: metres to the right (+) or left (-) of the middle
export function land(P, s, d, S, road) {
  const a = Math.abs(d) - 8.2, side = d < 0 ? -1 : 1; const y = road.y - Math.sign(d) * Math.min(Math.abs(d), 9) * road.b; if (a <= 0) return y - 0.06; const u = s + S.seed * 3.1, v = d + S.seed * 0.7, ditch = -0.32 * sst(0.2, 1.6, a) * (1 - sst(2.0, 4.2, a)); let h = y - 0.05, lake = S.lake;
  const f = P.feat(s, 0), tn = P.tunnel(s, 0);
  if (tn) { const e = Math.min(s - tn[0], tn[1] - s); return y + 9.5 + 26 * sst(0, 60, e) * (0.6 + 0.6 * fbm(u / 60, v / 60)) + Math.max(0, a - 6) * 0.35 * fbm(u / 30, v / 30, 3); }
  const nt = P.tunnel(s, 90), tk = nt ? 1 - Math.min(Math.abs(s - nt[0]), Math.abs(s - nt[1])) / 90 : 0;
  switch (S.name) {
    case 'snow': {
      const m = clamp((n2(u / 620, 3.3) - 0.5) * 6 + 0.25, -1, 1) * side, up = Math.max(0, m), dn = Math.max(0, -m); const cl = fbm(u / 26, v / 26, 4), rg = ridge(u / 150, v / 150, 5); h += ditch + sst(1, 6, a) * (0.5 + 1.1 * fbm(u / 9, v / 9, 3)) + sst(2, 40, a) * (fbm(u / 70, v / 70) - 0.32) * 9 * (1 - up) * (1 - dn);
      h += up * (sst(2.5, 9 + 6 * cl, a) * (5 + 16 * cl * n2(u / 90, 8)) + sst(8, 70, a) * 34 * rg * 1.2 + sst(40, 330, a) * 170 * rg); const lk = lake - 5 + sst(170, 420, a) * (90 * rg + 6); h = lerp(h, Math.min(h, lk + Math.max(0, 1 - a / 60) * 3 * cl), dn * sst(1.5, 26 + 16 * cl, a)); if (dn > 0) h += dn * sst(200, 420, a) * 60 * rg; break; }
    case 'forest': { const m = (n2(u / 330, 5.1) - 0.45) * 2 * side, n = fbm(u / 34, v / 34, 4); h += ditch + sst(1.2, 9, a) * (m * 3.4 + (n - 0.42) * 3.2) + sst(6, 60, a) * (m * 13 + (n - 0.4) * 10) + sst(40, 300, a) * (24 * fbm(u / 160, v / 160) + 10 * m); break; }
    case 'bloom': { const m = (n2(u / 420, 2.2) - 0.5) * 2 * side, n = fbm(u / 48, v / 48, 4); h += ditch * 0.7 + sst(3, 26, a) * (m * 2.6 + (n - 0.45) * 3) + sst(26, 130, a) * (m * 9 + 9 * (n - 0.35)) + sst(110, 400, a) * 46 * ridge(u / 260, v / 260, 4); break; }
    case 'city': { h += a < 5.2 ? 0.17 : 0.17; break; }
    case 'track': { const n = fbm(u / 60, v / 60, 3); h += sst(9, 60, a) * (n - 0.45) * 6 + sst(60, 300, a) * 22 * fbm(u / 190, v / 190); break; }
  }
  if (f && (f.t === 'arch' || f.t === 'cable')) { const e = Math.min(s - f.a, f.b - s), k = sst(-2, 26, e), deep = f.t === 'cable' ? 46 : 26; const bed = lake != null && S.name === 'snow' ? lake - 6 : y - deep; h = lerp(h, Math.min(h, bed + 5 * fbm(u / 20, v / 20, 3) + Math.max(0, 1 - e / 60) * 7), k); }
  if (tk > 0) h += sst(1.5, 9, a) * (12 + 16 * fbm(u / 24, v / 24)) * tk * tk; return h;
}
