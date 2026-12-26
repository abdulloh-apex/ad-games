// Races with friends: everybody in the same room drives the same road, and each car tells the others where it is, eight times a second.
import { Room } from '../chameleon/net.js';
import { Hub } from '../kit/kit.js';
import { Other } from './traffic.js';
import { clamp, damp, lerp } from './air.js';
const clean = (s) => String(s || 'Player').replace(/[<>&"]/g, '').slice(0, 16), num = (v, a, b) => (Number.isFinite(+v) ? clamp(+v, a, b) : a);
export const Friends = {
  room: null, code: null, id: Math.random().toString(36).slice(2, 10), t0: Date.now(), P: new Map(), st: 'off', on: null, map: null, ids: [],
  get host() { let h = [this.t0, this.id]; for (const p of this.P.values()) if (p.t0 < h[0] || (p.t0 === h[0] && p.i < h[1])) h = [p.t0, p.i]; return h[1] === this.id; },
  me(look) { return { i: this.id, n: clean(Hub.name()), t0: this.t0, c: look[0], p: look[1] }; },
  tell() { this.on && this.on(); },
  async join(code, look) {
    if (this.code === code) return; this.leave(); this.code = code; this.look = look; this.st = 'join'; this.tell(); const R = (this.room = new Room('DRV-' + code)); this.t0 = Date.now(); this.P = new Map();
    R.on('hi', (d) => { if (!d || !d.i || d.i === this.id) return; const o = this.P.get(d.i); if (!o && this.P.size > 6) return; this.P.set(d.i, { ...(o || {}), i: String(d.i), n: clean(d.n), t0: num(d.t0, 0, 9e15), c: String(d.c).slice(0, 5), p: String(d.p).slice(0, 8), at: Date.now() }); if (!o) { this.hi(); this.tell(); } });
    R.on('bye', (d) => { if (d && this.P.delete(d.i)) this.tell(); }); R.on('map', (d) => { if (d && !this.host) { this.map = String(d.m).slice(0, 8); this.tell(); } });
    R.on('go', (d) => { if (d && Array.isArray(d.ids) && d.ids.includes(this.id)) { this.ids = d.ids.slice(0, 8).map(String); this.map = String(d.m).slice(0, 8); this.ready = new Set(); this.onGo && this.onGo(this.map, this.ids); } }); R.on('rdy', (d) => { if (d && this.ready) { this.ready.add(d.i); } }); R.on('run', () => { this.onRun && this.onRun(); });
    R.on('s', (d) => { const p = d && this.P.get(d.i); if (!p) return; p.at = Date.now(); p.q = { s: num(d.s, 0, 1e6), d: num(d.d, -13, 13), v: num(d.v, -12, 170), w: num(d.w, -1, 1), b: !!d.b, k: !!d.k }; if (p.car) p.car.hear(p.q); }); R.on('fin', (d) => { const p = d && this.P.get(d.i); if (p) { p.fin = num(d.t, 1, 5000); if (p.car) p.car.done = p.fin; } });
    const ok = await R.connect(); if (this.room !== R) return; this.st = ok ? 'in' : 'fail'; this.tell(); if (!ok) return; this.hi(); clearInterval(this.iv); this.iv = setInterval(() => { this.hi(); const n = Date.now(); for (const [i, p] of this.P) if (n - p.at > 9000) { this.P.delete(i); if (p.car) p.car.gone = 1; this.tell(); } if (this.host && this.map) R.send('map', { m: this.map }); }, 2000);
  },
  hi() { this.room && this.room.send('hi', this.me(this.look)); }, leave() { clearInterval(this.iv); if (this.room) { this.room.send('bye', { i: this.id }); const r = this.room; setTimeout(() => r.close(), 200); } this.room = null; this.code = null; this.st = 'off'; this.P = new Map(); this.map = null; this.tell(); },
  start(map) { const ids = [this.id, ...[...this.P.values()].sort((a, b) => a.t0 - b.t0).map((p) => p.i)].slice(0, 8); this.room.send('go', { m: map, ids }); this.ids = ids; this.ready = new Set(); this.onGo && this.onGo(map, ids); },
  // everybody loads first; the host lets them go together
  async wait() { this.ready.add(this.id); const t = Date.now(); for (;;) { this.room.send('rdy', { i: this.id }); if (this.host) { const all = this.ids.every((i) => this.ready.has(i) || !this.P.has(i)); if (all || Date.now() - t > 25000) { this.room.send('run', {}); return true; } } else if (this.ran) { return true; } if (Date.now() - t > 40000 || !this.room) return false; await new Promise((k) => setTimeout(k, 250)); } },
  send(m, dt) { this.tt = (this.tt || 0) - dt; if (this.tt > 0 || !this.room) return; this.tt = 0.125; this.room.send('s', { i: this.id, s: +m.s.toFixed(1), d: +m.d.toFixed(2), v: +m.v.toFixed(1), w: +clamp(m.h - m.hr, -0.9, 0.9).toFixed(2), b: m.bon ? 1 : 0, k: m.brk > 0.3 ? 1 : 0 }); }, fin(t) { this.room && this.room.send('fin', { i: this.id, t: +t.toFixed(2) }); },
};
// the car of a friend: goes on by itself between two messages
export class Pal extends Other {
  constructor(c, p, lv, name) { super(c, p, lv); this.name = name; this.racer = true; this.pal = true; this.on = true; this.root.visible = true; this.ts = null; } hear(q) { this.q = q; this.ts = q.s; this.td = q.d; this.age = 0; }
  think(dt, me, T, tr) { const q = this.q; if (this.gone) { this.root.visible = this.on = false; return; } if (q) { this.age += dt; const go = this.age < 1.6 ? q.v : 0; this.ts += go * dt; this.v = damp(this.v, go, 6, dt); const e = this.ts - this.s; if (Math.abs(e) > 40) this.s = this.ts; else this.s += this.v * dt + e * (1 - Math.exp(-3.2 * dt)); this.d = damp(this.d, this.td, 6, dt); this.yaw = damp(this.yaw || 0, q.w, 7, dt); this.st = clamp(this.yaw * 1.5, -0.4, 0.4); this.br = q.k; this.bo = q.b; } this.show(tr.W.P, tr.W.O, dt); }
}
