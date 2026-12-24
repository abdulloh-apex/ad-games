// The rules and the physics of Crown Soccer, Crown Volley and Street Hoops. No graphics in here, so every match
// can also be played by bots alone in a test, and both sides of an online match run exactly the same code.
// Everything happens in a flat plane: x goes right, y goes up, one unit is one metre.
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sgn = (v) => (v < 0 ? -1 : 1), hyp = Math.hypot;
export const NOKEYS = { l: 0, r: 0, j: 0, a: 0, b: 0, p: 0 };
const STEP = 1 / 120;

// how good a bot is: react = seconds it looks into the past, miss = how far off it aims, press = how often it does the right thing
export const LEVELS = {
  easy: { react: 0.3, miss: 0.9, press: 0.45, speed: 0.8, jump: 0.5, power: 0 },
  normal: { react: 0.18, miss: 0.45, press: 0.75, speed: 0.92, jump: 0.8, power: 0.5 },
  hard: { react: 0.13, miss: 0.26, press: 0.9, speed: 0.98, jump: 0.95, power: 0.9 },
  expert: { react: 0.08, miss: 0.13, press: 0.97, speed: 1.03, jump: 1, power: 1 },
};

class Player {
  constructor(team, slot, o = {}) {
    Object.assign(this, { team, slot, x: 0, y: 0, vx: 0, vy: 0, face: team ? -1 : 1, ground: true, act: 0, actK: '', cd: 0, stun: 0, meter: 0, fire: 0, hold: 0, jumpHeld: false, prev: { ...NOKEYS }, keys: { ...NOKEYS }, level: o.level || null, name: o.name || '', hits: 0, goals: 0 });
  }
  get side() { return this.team ? 1 : -1; } // the half this player defends
}
// a moving circle against a fixed or moving circle. Gives back the contact normal, or null
function touch(b, cx, cy, r) { const dx = b.x - cx, dy = b.y - cy, d = hyp(dx, dy), m = r + b.r; if (d >= m) return null; const nx = d > 1e-4 ? dx / d : 0, ny = d > 1e-4 ? dy / d : 1; return { nx, ny, dep: m - d }; }
function bounce(b, n, vx, vy, e) { b.x += n.nx * n.dep; b.y += n.ny * n.dep; const rv = (b.vx - vx) * n.nx + (b.vy - vy) * n.ny; if (rv < 0) { b.vx -= (1 + e) * rv * n.nx; b.vy -= (1 + e) * rv * n.ny; } return -rv; }
// the ball against a thin wall from (x1,y1) to (x2,y2)
function wall(b, x1, y1, x2, y2, r, e) { const dx = x2 - x1, dy = y2 - y1, t = clamp(((b.x - x1) * dx + (b.y - y1) * dy) / (dx * dx + dy * dy), 0, 1), n = touch(b, x1 + dx * t, y1 + dy * t, r); return n ? bounce(b, n, 0, 0, e) : 0; }

class Match {
  constructor(o) {
    this.o = { size: 1, time: 90, target: 0, level: 'normal', humans: [0], names: [], seed: 1, ...o };
    this.score = [0, 0]; this.t = this.o.time; this.clock = 0; this.acc = 0; this.state = 'ready'; this.stT = 1.6; this.own = {}; this.over = false; this.golden = false; this.ev = []; this.rnd = this.o.seed; this.log = []; this.players = [];
    const n = this.o.size * 2; for (let i = 0; i < n; i++) { const team = i % 2, human = this.o.humans.includes(i); this.players.push(new Player(team, i >> 1, { level: human ? null : Array.isArray(this.o.level) ? this.o.level[team] : this.o.level, name: this.o.names[i] })); }
    this.ball = { x: 0, y: 3, vx: 0, vy: 0, r: 0.36, spin: 0, a: 0, fire: 0, last: -1, lastT: -9 };
  }
  rand() { this.rnd = (this.rnd * 16807) % 2147483647; return (this.rnd - 1) / 2147483646; }
  emit(k, d) { this.ev.push({ k, ...d }); if (this.ev.length > 60) this.ev.shift(); }
  // keys: one entry per human player, by player number
  update(dt, keys) { this.acc = Math.min(0.12, this.acc + dt); while (this.acc >= STEP) { this.acc -= STEP; this.step(STEP, keys || {}); } }
  step(dt, keys) {
    this.clock += dt;
    if (this.state !== 'play') { this.stT -= dt; if (this.stT <= 0) this.next(); }
    else if (this.o.time) { this.t = Math.max(0, this.t - dt); if (this.t <= 0 && !this.golden) this.timeUp(); }
    const b = this.ball; this.log.push([this.clock, b.x, b.y, b.vx, b.vy, b.held ?? -1]); if (this.log.length > 60) this.log.shift();
    this.players.forEach((p, i) => { const k = p.level ? (this.own.freeze && p.team === 1 ? NOKEYS : this.brain(p, i, dt)) : keys[i] || NOKEYS; if (i === 0 && this.own.meter) p.meter = 1; p.prev = p.keys; p.keys = this.state === 'over' ? NOKEYS : { ...k }; // a copy, so a new press can be told from a held key
      this.move(p, dt, i); });
    this.push(); this.rules(dt);
  }
  timeUp() { if (this.score[0] !== this.score[1]) this.finish(); else { this.golden = true; this.emit('golden'); } }
  finish() { if (this.over) return; this.over = true; this.state = 'over'; this.stT = 1e9; this.emit('over', { win: this.score[0] > this.score[1] ? 0 : 1 }); }
  move(p, dt, i) {
    const k = p.stun > 0 ? NOKEYS : p.keys, S = this.S, sp = S.run * (p.level ? LEVELS[p.level].speed : 1) * this.pace(p) * (i === 0 && this.own.speed ? 1.65 : 1), dir = (k.r ? 1 : 0) - (k.l ? 1 : 0);
    p.stun = Math.max(0, p.stun - dt); p.cd = Math.max(0, p.cd - dt); p.act = Math.max(0, p.act - dt); p.fire = Math.max(0, p.fire - dt);
    const ac = (p.ground ? 62 : 30) * dt, want = dir * sp; p.vx += clamp(want - p.vx, -ac, ac);
    if (k.j && !p.prev.j) p.jq = 0.12; else p.jq = Math.max(0, (p.jq || 0) - dt); if (p.jq > 0 && p.ground && this.canJump(p)) { p.vy = S.jump * (i === 0 && this.own.jump ? 1.4 : 1); p.ground = false; p.jumpHeld = true; p.jq = 0; this.emit('jump', { i }); }
    if (!k.j && p.jumpHeld) { p.jumpHeld = false; if (p.vy > 3.5) p.vy *= 0.55; }
    p.vy -= S.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y <= 0) { if (!p.ground && p.vy < -4) this.emit('land', { i }); p.y = 0; p.vy = 0; p.ground = true; }
    this.bounds(p); this.actions(p, k, dt, i);
  }
  pace() { return 1; } canJump() { return true; }
  push() { const P = this.players; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j]; if (this.noPush && this.noPush(a, b)) continue; const dx = b.x - a.x, dy = Math.abs(b.y - a.y), m = 0.82; if (Math.abs(dx) < m && dy < 1.7) { const s = (m - Math.abs(dx)) / 2 * (dx < 0 ? -1 : 1) || 0.01, soft = a.team === b.team ? 0.25 : 1; a.x -= s * soft; b.x += s * soft; if (soft === 1) { const v = (a.vx + b.vx) / 2; if ((a.vx - b.vx) * dx > 0) { a.vx = v * 0.7; b.vx = v * 0.7; } } this.bounds(a); this.bounds(b); } } }
  // what the bot believes about the ball: a little old and a little wrong
  seen(p) { const L = LEVELS[p.level], b = this.ball, want = this.clock - L.react; let s = this.log[0]; for (let i = this.log.length - 1; i >= 0; i--) if (this.log[i][0] <= want) { s = this.log[i]; break; } if (!s) return { x: b.x, y: b.y, vx: b.vx, vy: b.vy }; const d = this.clock - s[0]; return { x: s[1] + s[3] * d * 0.8, y: Math.max(b.r, s[2] + s[4] * d * 0.8), vx: s[3], vy: s[4] }; }
  // where the ball will be when it comes down to height h
  fall(b, h, g = this.S.ballG) { let { x, y, vx, vy } = b; let t = 0; for (; t < 3; t += 1 / 40) { vy -= g / 40; x += vx / 40; y += vy / 40; if (y < b0(h) && vy < 0) break; const X = this.edge(); if (Math.abs(x) > X) { x = sgn(x) * (2 * X - Math.abs(x)); vx *= -0.6; } } return { x, t }; }
  edge() { return 99; }
  snap() { const b = this.ball, q = (v) => Math.round(v * 100) / 100; return { c: q(this.clock), t: q(this.t), s: this.score, st: this.state, sT: q(this.stT), g: this.golden ? 1 : 0, b: [b.x, b.y, b.vx, b.vy, b.spin, b.fire, b.last, b.held ?? -1].map(q), p: this.players.map((p) => [p.x, p.y, p.vx, p.vy, p.face, p.act, p.cd, p.stun, p.meter, p.fire, p.hold, p.ground ? 1 : 0].map(q)), k: this.players.map((p) => p.actK), x: this.extra() }; }
  extra() { return null; } setExtra() {}
  load(s) { const b = this.ball; this.clock = s.c; this.t = s.t; this.score = s.s; this.state = s.st; this.stT = s.sT; this.golden = !!s.g; [b.x, b.y, b.vx, b.vy, b.spin, b.fire, b.last] = s.b; b.held = s.b[7]; this.players.forEach((p, i) => { const v = s.p[i]; if (!v) return; [p.x, p.y, p.vx, p.vy, p.face, p.act, p.cd, p.stun, p.meter, p.fire, p.hold] = v; p.ground = !!v[11]; p.actK = s.k[i]; }); this.setExtra(s.x); }
}
const b0 = (h) => h;

// ===================================================================================== soccer
export class Soccer extends Match {
  constructor(o) { super(o); this.S = { run: 7.4, jump: 10.4, grav: 27, ballG: 17 }; this.W = 11.4; this.GH = 2.7; this.ball.r = 0.38; this.kickoff(0); this.state = 'ready'; this.stT = 1.8; }
  kickoff(toward) { const n = this.o.size; for (const p of this.players) { p.x = p.side * (4.2 + p.slot * 3.4); p.y = 0; p.vx = p.vy = 0; p.face = -p.side; p.act = 0; p.stun = 0; p.ground = true; } Object.assign(this.ball, { x: 0, y: 5.5, vx: toward * 1.6, vy: 0, spin: 0, fire: 0, last: -1 }); this.touches = 0; }
  next() { if (this.state === 'ready') { this.state = 'play'; this.emit('whistle'); } else if (this.state === 'goal') { if (this.golden || (this.o.time && this.t <= 0)) return this.finish(); this.kickoff(this.conceded === 0 ? -1 : 1); this.state = 'ready'; this.stT = 0.8; this.emit('reset'); } }
  edge() { return this.W + 1.5; }
  bounds(p) { const X = this.W + 0.55; if (p.x < -X) { p.x = -X; p.vx = Math.max(0, p.vx); } if (p.x > X) { p.x = X; p.vx = Math.min(0, p.vx); } }
  actions(p, k, dt, i) {
    const b = this.ball; if (this.state === 'play') p.meter = Math.min(1, p.meter + dt / 17);
    if (p.ground || Math.abs(p.vx) > 2) p.face = -p.side; // you always look at the other goal
    if (k.p && !p.prev.p && p.meter >= 1) { p.meter = 0; p.fire = 5; this.emit('power', { i }); }
    const press = (k.a && !p.prev.a) || (k.b && !p.prev.b); if (press && p.cd <= 0) { p.act = 0.24; p.actK = k.b && !p.prev.b ? 'lob' : 'kick'; p.cd = 0.34; p.used = false; this.emit('swing', { i }); }
    if (p.act > 0 && !p.used && this.state === 'play') {
      const f = p.face, dx = (b.x - p.x) * f, dy = b.y - p.y; if (dx > -0.62 && dx < 1.45 && dy > -0.2 && dy < 2.1) {
        p.used = true; const lob = p.actK === 'lob', hi = dy > 1.15, fire = p.fire > 0; let a = lob ? 0.98 : hi ? (p.ground ? 0.2 : -0.1 - Math.min(0.25, p.y * 0.1)) : 0.24 + clamp(dy - 0.4, 0, 0.8) * 0.16, v = lob ? 14.6 : 17.5; if (fire) { v = 27; a = lob ? 0.5 : a; p.fire = 0; b.fire = 1.6; this.emit('fire', { i }); } else b.fire = 0;
        b.vx = Math.cos(a) * v * f + p.vx * 0.35; b.vy = Math.sin(a) * v + p.vy * 0.2; b.spin = -f * (lob ? -6 : 9); b.x += f * 0.05; b.last = i; b.lastT = this.clock; p.hits++; p.meter = Math.min(1, p.meter + 0.06); this.emit('kick', { i, v, x: b.x, y: b.y, fire });
      }
    }
  }
  rules(dt) {
    const b = this.ball, S = this.S, W = this.W, H = this.GH, live = this.state === 'play' || this.state === 'goal'; if (this.state === 'ready') { b.y = 5.5 + Math.sin(this.clock * 3) * 0.08; return; }
    b.fire = Math.max(0, b.fire - dt); b.vy -= S.ballG * (b.fire > 0 ? 0.35 : 1) * dt; b.vx *= 1 - 0.09 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a -= b.spin * dt; b.spin *= 1 - 0.5 * dt;
    if (b.y < b.r) { b.y = b.r; if (b.vy < -1.2) { this.emit('bounce', { v: -b.vy, x: b.x, y: 0 }); b.vy *= -0.66; } else b.vy = 0; b.vx *= b.vy ? 0.93 : 1 - 1.1 * dt; b.spin = -b.vx / b.r * -1; }
    if (b.y > 11 - b.r && b.vy > 0) { b.y = 11 - b.r; b.vy *= -0.6; }
    for (const s of [-1, 1]) {
      const bk = s * (W + 1.75); if ((b.x + s * b.r) * s > bk * s) { b.x = bk - s * b.r; if (b.vx * s > 0) { const v = Math.abs(b.vx); b.vx *= b.y < H ? -0.25 : -0.7; if (v > 2) this.emit(b.y < H ? 'net' : 'wall', { v, x: b.x, y: b.y, s }); } }
      const v = wall(b, s * W, H, bk, H + 0.12, 0.08, 0.6); if (v > 1.5) this.emit('post', { v, x: b.x, y: b.y }); if (b.y > H && b.y < H + 0.75 && b.x * s > W - 0.2) b.vx -= s * 7 * dt;
      if (this.state === 'play' && b.x * s > W + b.r * 0.9 && b.y < H) { const team = s > 0 ? 0 : 1; if (!(this.own.god && team === 1)) this.score[team]++; this.conceded = 1 - team; this.state = 'goal'; this.stT = 2.3; const by = b.last >= 0 && this.players[b.last].team === team ? b.last : -1; if (by >= 0) this.players[by].goals++; this.emit('goal', { team, by, x: b.x, y: b.y, fire: b.fire > 0 }); }
    }
    if (live) this.players.forEach((p, i) => { for (const [oy, r, e] of [[1.72, 0.47, 0.6], [1.05, 0.46, 0.25], [0.42, 0.42, 0.2]]) { const n = touch(b, p.x, p.y + oy, r); if (!n) continue; if (b.fire > 0 && b.last !== i && this.players[b.last] && this.players[b.last].team !== p.team) { p.stun = 0.55; p.vx = sgn(b.vx) * 9; p.vy = 5; p.ground = false; this.emit('knock', { i }); b.vx *= 0.72; b.fire = Math.min(b.fire, 0.5); } const v = bounce(b, n, p.vx, p.vy, e); if (oy > 1.5 && n.ny > 0.2) { b.vy = Math.max(b.vy, 5.5); b.vx += p.face * 1.6; } if (v > 1) { b.last = i; if (v > 2.5) this.emit('body', { i, v, x: b.x, y: b.y }); } } });
    b.vx = clamp(b.vx, -30, 30); b.vy = clamp(b.vy, -30, 30);
    if (this.state === 'play') { // a ball that is stuck gets a push
      this.idle = Math.abs(b.vx) < 0.4 && Math.abs(b.vy) < 0.6 ? (this.idle || 0) + dt : 0; if (this.idle > 3.5) { b.vy = 9; b.vx = -sgn(b.x) * 3; this.idle = 0; this.emit('bounce', { v: 6, x: b.x, y: 0 }); }
    }
  }
  brain(p, i, dt) {
    const L = LEVELS[p.level], s = this.seen(p), f = p.face, own = p.side * this.W, k = { ...NOKEYS }, X = (x) => x * f; // X: how far toward the other goal
    p.think = (p.think || 0) - dt; if (p.think <= 0) { p.think = 0.22 + this.rand() * 0.3; p.err = (this.rand() - 0.5) * 2 * L.miss; p.go = this.rand() < L.press; p.hop = this.rand() < L.jump; p.lob = this.rand(); }
    if (this.state !== 'play') { const h = p.side * (4 + p.slot * 3); if (Math.abs(h - p.x) > 0.4) k[h > p.x ? 'r' : 'l'] = 1; return k; }
    const mates = this.players.filter((q) => q.team === p.team && q !== p), first = mates.every((q) => Math.abs(q.x - s.x) > Math.abs(p.x - s.x) - (p.slot ? 0 : 0.5)), foe = this.players.filter((q) => q.team !== p.team);
    const land = this.fall({ ...s, r: this.ball.r }, 1.3), high = s.y > 2.2 || s.vy > 4, bx = high ? land.x : s.x + s.vx * 0.12; let tx = bx - f * 0.62 + p.err * 0.8;
    if (!first) tx = own * 0.62 + clamp(s.x - own, -3.5, 3.5) * 0.35; // the second player stays home
    const rival = foe.reduce((m, q) => Math.min(m, Math.abs(q.x - s.x)), 99); if (first && rival < Math.abs(p.x - s.x) - 0.8 && X(s.x) > 1.5 - L.press * 2) tx = own * 0.55 + s.x * 0.28; // the other one gets there first: go back and guard
    const past = X(p.x) > X(s.x) + 0.15; // the ball is behind me: get around it, never push it to my own goal
    if (past) { tx = s.x - f * 1.25; if (Math.abs(s.x - p.x) < 1.5 && s.y < 1.4 && p.ground && p.hop) k.j = 1; }
    const danger = X(s.vx) < -6 && X(s.x) > X(own) + 1 && X(p.x) < X(s.x); if (danger && X(s.x) - X(p.x) > 2.2) tx = p.x; // wait for the shot
    const shot = X(s.vx) < -5 && X(s.x) - X(p.x) < 4.2 && X(s.x) > X(p.x); if (shot) { const t = (X(s.x) - X(p.x)) / Math.max(4, -X(s.vx)), y = s.y + s.vy * t - this.S.ballG * t * t / 2; if (y > 1.9 && y < 4.1 && p.hop) k.j = 1; }
    if (tx > p.x + 0.16) k.r = 1; else if (tx < p.x - 0.16) k.l = 1;
    const dx = X(s.x) - X(p.x), dy = s.y - p.y; if (dx > -0.35 && dx < 1.25 && dy < 1.9 && p.go && p.cd <= 0) { const near = foe.some((q) => X(q.x) > X(p.x) && X(q.x) - X(p.x) < 3.2 && q.y < 1), far = X(p.x) < X(own) + 7; if ((near && p.lob < 0.75) || (far && p.lob < 0.45)) k.b = p.prev.b ? 0 : 1; else k.a = p.prev.a ? 0 : 1; }
    if (high && Math.abs(land.x - p.x) < 0.9 && s.y < 3.9 && s.y > 2 && s.vy < 2 && X(s.x) > X(p.x) - 0.2 && p.ground && p.hop) k.j = 1; if (p.jumpHeld) k.j = 1;
    if (p.meter >= 1 && this.rand() < L.power * 0.02 && dx > 0 && dx < 2.5) k.p = 1; return k;
  }
}

// ===================================================================================== beach volleyball
export class Volley extends Match {
  constructor(o) { super({ time: 0, target: 11, ...o }); this.S = { run: 7.2, jump: 10.6, grav: 25, ballG: 10.5 }; this.L = 9; this.NH = 2.75; this.ball.r = 0.36; this.server = 0; this.serveSlot = [0, 0]; this.setServe(); }
  extra() { return [this.server, this.touches, this.tside, this.hitter ?? -1, this.toss ? 1 : 0, this.serveP || 0]; } setExtra(x) { if (x) { [this.server, this.touches, this.tside, this.hitter, , this.serveP] = x; this.toss = !!x[4]; } }
  home(p) { return p.side * (this.o.size === 1 ? 5 : p.slot ? 7 : 3.2); }
  setServe() { this.rally = 0; this.touches = 0; this.tside = 0; this.hitter = -1; this.toss = false; this.serveP = 0; for (const p of this.players) { p.x = this.home(p); p.y = 0; p.vx = p.vy = 0; p.ground = true; p.face = -p.side; p.act = 0; p.hold = 0; } const sv = (this.sv = this.players.findIndex((p) => p.team === this.server && p.slot === this.serveSlot[this.server] % this.o.size)), q = this.players[sv]; q.x = q.side * (this.L - 0.6); Object.assign(this.ball, { x: q.x + q.face * 0.55, y: 1.35, vx: 0, vy: 0, spin: 0, fire: 0, last: sv }); this.state = 'serve'; this.stT = 1e9; this.serveT = 0; }
  next() { if (this.state === 'ready') this.setServe(); else if (this.state === 'point') { const [a, b] = this.score, T = this.o.target; if ((a >= T || b >= T) && (Math.abs(a - b) >= 2 || Math.max(a, b) >= T + 4)) return this.finish(); this.setServe(); this.emit('reset'); } }
  bounds(p) { const lo = 0.5, hi = this.L + 1.6; const x = clamp(p.x * p.side, lo, hi) * p.side; if (x !== p.x) { p.x = x; p.vx = 0; } }
  canJump(p) { return !(this.state === 'serve' && this.players[this.sv] === p); }
  pace(p) { return this.state === 'serve' && this.players[this.sv] === p ? 0.35 : 1; }
  noPush(a, b) { return a.team !== b.team; }
  // throw the ball so that it lands at x = tx after rising to height top
  arc(b, tx, top) { const g = this.S.ballG, h = Math.max(top, b.y + 0.3), vy = Math.sqrt(2 * g * (h - b.y)), t = vy / g + Math.sqrt((2 * (h - 0.4)) / g); b.vy = vy; b.vx = (tx - b.x) / t; }
  hit(p, i, kind, aim) {
    const b = this.ball, f = p.face, far = this.L; if (this.tside !== p.side) { this.tside = p.side; this.touches = 0; } this.touches++; b.last = i; this.hitter = i; b.lastT = this.clock; p.hits++; b.fire = 0;
    if (kind === 'spike') { const fire = p.fire > 0; const tx = f * (aim > 0 ? far - 1.1 : aim < 0 ? 2.4 : 5.4), v = (fire ? 25 : 18.5) + Math.min(7, (this.rally = (this.rally || 0) + 1) * 0.7), dx = tx - b.x, dy = -b.y + 0.3, d = hyp(dx, dy); let vx = (dx / d) * v, vy = (dy / d) * v + this.S.ballG * (d / v) * 0.5; const tn = Math.abs(b.x / vx), yn = b.y + vy * tn - this.S.ballG * tn * tn / 2; if (yn < this.NH + 0.55) vy += (this.NH + 0.55 - yn) / Math.max(0.08, tn); b.vx = vx; b.vy = vy; b.spin = -f * 14; if (fire) { p.fire = 0; b.fire = 1.2; } this.emit('spike', { i, x: b.x, y: b.y, fire }); }
    else if (kind === 'tip') { this.arc(b, f * 1.7, Math.max(b.y + 0.5, 3.7)); b.spin = 0; this.emit('set', { i, x: b.x, y: b.y }); }
    else if (kind === 'over') { this.arc(b, f * (aim > 0 ? 7.6 : aim < 0 ? 3.2 : 5.6), 5.4); b.spin = -f * 4; this.emit('bump', { i, x: b.x, y: b.y }); }
    else { const mate = this.players.find((q) => q.team === p.team && q !== p && !(q.slot === p.slot)); const tx = this.touches === 1 ? -f * 2.6 : -f * 1.75; this.arc(b, mate && this.touches === 1 ? -f * 2.4 : tx, this.touches === 1 ? 5.6 : 5.0); b.spin = f * 3; this.emit(this.touches === 1 ? 'bump' : 'set', { i, x: b.x, y: b.y }); }
  }
  actions(p, k, dt, i) {
    const b = this.ball; p.face = -p.side; if (this.state === 'play') p.meter = Math.min(1, p.meter + dt / 22); if (k.p && !p.prev.p && p.meter >= 1) { p.meter = 0; p.fire = 7; this.emit('power', { i }); }
    if (this.state === 'serve') { if (this.sv !== i) return; this.serveT += dt; b.x = p.x + p.face * 0.55; b.y = 1.3 + Math.sin(this.clock * 4) * 0.04; const c = k.a || k.b; if (c) { p.hold = Math.min(1, p.hold + dt / 0.95); p.actK = 'serve'; p.act = 0.3; } if ((!c && p.hold > 0) || (p.hold >= 1 && c)) { const q = p.hold; p.hold = 0; b.y = 2.5; b.x = p.x + p.face * 0.5; const tx = p.face * (1.9 + q * 7.6), top = q > 0.72 ? 3.9 : 4.9; this.arc(b, tx, top); this.state = 'play'; this.touches = 0; this.tside = 0; b.last = i; p.act = 0.25; p.actK = 'spike'; p.cd = 0.4; this.emit('serve', { i, x: b.x, y: b.y }); } return; }
    if (this.state !== 'play') return; const press = (k.a && !p.prev.a) || (k.b && !p.prev.b); if (press && p.cd <= 0) { p.act = 0.22; p.actK = p.ground ? 'bump' : 'spike'; p.want = k.b && !p.prev.b ? 'over' : ''; p.cd = 0.3; p.used = false; this.emit('swing', { i }); }
    if (p.act > 0 && !p.used && this.canTouch(p, i)) { const dx = b.x - p.x, dy = b.y - (p.y + 1.55), d = hyp(dx, dy * 0.8); if (d < 1.55 && b.x * p.side > -0.5) { p.used = true; const aim = ((k.r ? 1 : 0) - (k.l ? 1 : 0)) * p.face, air = p.y > 0.35, up = b.y > this.NH - 0.35; if (air && up) this.hit(p, i, p.want ? 'tip' : 'spike', aim); else this.hit(p, i, p.want || (this.tside === p.side && this.touches >= 2) ? 'over' : 'up', aim); } }
  }
  canTouch(p, i) { if (this.tside === p.side && this.touches >= 3) return false; if (this.o.size > 1 && this.hitter === i && this.tside === p.side) return false; return this.clock - this.ball.lastT > 0.12 || this.ball.last !== i; }
  point(team, why) { if (this.state !== 'play') return; if (this.own.god && team === 1) why = 'NO POINT'; else this.score[team]++; if (team !== this.server) this.serveSlot[team]++; this.server = team; this.state = 'point'; this.stT = 1.9; this.emit('point', { team, why, x: this.ball.x, by: this.ball.last }); }
  rules(dt) {
    const b = this.ball, S = this.S; if (this.state === 'serve' || this.state === 'ready') return; b.fire = Math.max(0, b.fire - dt); b.vy -= S.ballG * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a -= b.spin * dt; b.vx *= 1 - 0.05 * dt;
    if (b.y < b.r) { b.y = b.r; const v = -b.vy; b.vy = v > 1.5 ? v * 0.38 : 0; b.vx *= 0.55; if (v > 1) this.emit('sand', { v, x: b.x }); if (this.state === 'play') { const out = Math.abs(b.x) > this.L + b.r, lt = this.players[b.last].team; if (out) this.point(1 - lt, 'OUT'); else this.point(b.x < 0 ? 1 : 0, lt === (b.x < 0 ? 1 : 0) ? 'POINT' : 'POINT'); } }
    if (Math.abs(b.x) < b.r + 0.07 || Math.abs(b.x - b.vx * dt) < b.r + 0.07) { const v = wall(b, 0, 0, 0, this.NH, 0.06, 0.3); if (v > 1) this.emit('net', { v, x: 0, y: b.y }); }
    if (this.state !== 'play') return;
    if (this.tside && b.x * this.tside < -0.1) { this.tside = -this.tside; this.touches = 0; this.hitter = -1; }
    this.players.forEach((p, i) => { if (!this.canTouch(p, i)) { if (this.tside === p.side && this.touches >= 3 && touch(b, p.x, p.y + 1.7, 0.4) && b.vy < 0 && this.clock - b.lastT > 0.3) this.point(1 - p.team, 'FOUR TOUCHES'); return; }
      const atNet = !p.ground && Math.abs(p.x) < 1.7, arms = atNet && touch(b, p.x + p.face * 0.35, p.y + 2.45, 0.42); if (arms && b.vx * p.face < -2) { bounce(b, arms, p.face * 3, 1, 0.4); b.vx = p.face * Math.max(5, Math.abs(b.vx) * 0.45); b.vy = Math.min(b.vy, 1); b.last = i; b.lastT = this.clock; b.fire = 0; this.tside = p.side; this.touches = 0; this.hitter = -1; this.emit('block', { i, x: b.x, y: b.y }); return; }
      for (const [oy, r] of [[1.75, 0.45], [1.05, 0.44], [0.45, 0.4]]) { const n = touch(b, p.x, p.y + oy, r); if (!n) continue; const v = bounce(b, n, p.vx, p.vy, 0.35); if (v < 0.3) continue; if (this.tside !== p.side) { this.tside = p.side; this.touches = 0; } this.touches++; this.hitter = i; b.last = i; b.lastT = this.clock; b.vy = Math.max(b.vy, 6.2); b.vx = b.vx * 0.5 + p.face * 0.9; if (b.fire > 0) { p.stun = 0.4; b.fire = 0; b.vx = -p.face * 4; b.vy = 5; this.emit('knock', { i }); } this.emit('body', { i, v, x: b.x, y: b.y }); break; } });
    if (Math.abs(b.x) > this.L + 7) this.point(1 - this.players[b.last].team, 'OUT');
  }
  brain(p, i, dt) {
    const L = LEVELS[p.level], k = { ...NOKEYS }, f = p.face, sd = p.side, s = this.seen(p), go = (x, d = 0.18) => { if (x > p.x + d) k.r = 1; else if (x < p.x - d) k.l = 1; };
    p.think = (p.think || 0) - dt; if (p.think <= 0) { p.think = 0.25 + this.rand() * 0.25; p.err = (this.rand() - 0.5) * 2 * (L.miss + (this.rally || 0) * 0.045); p.go = this.rand() < L.press; p.hop = this.rand() < L.jump; p.aim = this.rand(); }
    if (this.state === 'serve') { if (this.sv === i) { if (this.serveT > 0.9) { const w = p.sw || (p.sw = 0.42 + this.rand() * 0.45 + (this.rand() - 0.5) * L.miss * 0.5); k.a = p.hold < w ? 1 : 0; if (p.hold > 0 && !k.a) p.sw = 0; } } else go(this.home(p)); return k; }
    if (this.state !== 'play') { go(this.home(p)); return k; }
    const land = this.fall({ ...s, r: this.ball.r }, 1.9), mine = land.x * sd > -0.15 && land.x * sd < this.L + 0.9, mates = this.players.filter((q) => q.team === p.team && q !== p), foe = this.players.filter((q) => q.team !== p.team);
    const out = land.x * sd > this.L + 0.5 && this.players[this.ball.last] && this.players[this.ball.last].team !== p.team; // let a ball fly out
    const turn = this.canTouch(p, i) && mates.every((q) => !this.canTouch(q, this.players.indexOf(q)) || Math.abs(q.x - land.x) > Math.abs(p.x - land.x) - (p.slot ? 0 : 0.2));
    if (mine && !out && turn) {
      const after = this.tside === sd ? this.touches : 0, attack = after >= (this.o.size === 1 ? 1 : 1) && s.x * sd < 5.2; const bx = land.x + p.err * 0.75;
      if (attack && p.hop) { // jump and spike: meet the ball high near the net
        const tx = land.x + sd * 0.5; go(tx, 0.12); const top = 3.35, m = this.fall({ ...s, r: 0.36 }, top); if (p.ground && s.vy < 2.5 && s.y > 2.6 && m.t < 0.36 && Math.abs(m.x - p.x) < 1.15) k.j = 1; if (!p.ground) { k.j = 1; const d = hyp(s.x - p.x, (s.y - p.y - 1.55) * 0.8); if (d < 1.4 && p.y > 0.6 && p.cd <= 0 && s.y > 2.5) { k[p.want2 && p.aim < 0.18 ? 'b' : 'a'] = 1; const q = foe[0], deep = q.x * -sd < 4.6 ? 1 : -1, dir = p.aim < 0.78 ? deep : -deep; k.l = k.r = 0; if (dir * f > 0) k.r = 1; else k.l = 1; } }
      } else { go(bx - f * 0.12); const d = hyp(s.x - p.x, (s.y - p.y - 1.55) * 0.8); if (d < 1.3 && s.vy < 1.5 && s.y < 2.7 && p.cd <= 0 && (p.go || s.y < 1.3)) { if (after >= 2 || (this.o.size > 1 && after >= 1 && s.x * sd > 5.4)) { k.a = 1; k[f > 0 ? 'r' : 'l'] = this.rand() < 0.5 ? 1 : 0; } else k.a = 1; } }
    } else { // cover, and jump to block a spike
      const threat = s.x * sd < 0 && s.x * sd > -2.6 && s.y > 2.6, front = this.o.size === 1 || !p.slot; if (threat && front && p.hop && this.o.size > 1) { go(sd * 0.9); const q = foe.find((e) => !e.ground && Math.abs(e.x) < 3); if (q && p.ground && Math.abs(p.x) < 1.6) k.j = 1; } else go(this.home(p) + p.err * 0.4);
    }
    if (p.jumpHeld && p.vy > 0) k.j = 1; if (p.meter >= 1 && this.rand() < L.power * 0.01) k.p = 1; for (const q of ['a', 'b']) if (k[q] && p.prev[q]) k[q] = 0; return k;
  }
}

// ===================================================================================== street basketball
export class Hoops extends Match {
  constructor(o) { super({ time: 90, ...o }); this.S = { run: 7.6, jump: 10.2, grav: 24, ballG: 15 }; this.L = 11.6; this.HX = 9.9; this.RY = 3.55; this.RW = 0.47; this.ball.r = 0.29; this.give(0, true); this.state = 'ready'; this.stT = 1.8; }
  extra() { return [this.shot ? [this.shot.i, this.shot.pts, this.shot.q] : null, this.clockS || 0]; } setExtra(x) { if (x) { this.shot = x[0] ? { i: x[0][0], pts: x[0][1], q: x[0][2] } : null; this.clockS = x[1]; } }
  give(team, tip) { this.players.forEach((p) => { p.y = 0; p.vy = 0; p.ground = true; p.act = 0; p.hold = 0; p.stun = 0; p.dunk = 0; if (tip) p.x = p.side * (2.4 + p.slot * 3.2); }); const q = this.players.find((p) => p.team === team && p.slot === 0); if (!tip) { q.x = q.side * 7.6; q.vx = 0; } this.ball.held = this.players.indexOf(q); this.shot = null; this.clockS = 14; this.follow(); }
  next() { if (this.state === 'ready') { this.state = 'play'; this.emit('whistle'); } else if (this.state === 'score') { if (this.golden || (this.o.time && this.t <= 0 && this.score[0] !== this.score[1])) return this.finish(); if (this.o.target && Math.max(...this.score) >= this.o.target) return this.finish(); this.give(this.to); this.state = 'ready'; this.stT = 0.45; this.emit('reset'); } }
  timeUp() { if (this.ball.held < 0 && this.shot) { this.t = 0.001; return; } super.timeUp(); } // a shot in the air still counts
  bounds(p) { const X = this.L; if (Math.abs(p.x) > X) { p.x = sgn(p.x) * X; p.vx = 0; } }
  pace(p) { const h = this.players[this.ball.held] === p; return p.hold > 0 ? 0.35 : h ? 0.9 : 1; }
  follow() { const b = this.ball, p = this.players[b.held]; if (!p) return; const f = p.face, up = p.hold > 0 || p.dunk > 0 || !p.ground; const t = (this.clock * 2.3) % 1, dr = Math.abs(Math.sin(t * Math.PI)); b.vx = p.vx; b.vy = p.vy; if (up) { b.x = p.x + f * 0.25; b.y = p.y + 2.35; } else { b.x = p.x + f * 0.62; b.y = b.r + dr * 0.95; if (dr < 0.12 && (this.drb || 0) < this.clock - 0.3) { this.drb = this.clock; this.emit('dribble', { x: b.x }); } } }
  hoop(team) { return team ? -this.HX : this.HX; } // the hoop this team shoots at
  shoot(p, i, q) { // q: 0 bad timing, 1 perfect
    const sure = i === 0 && this.own.perfect; if (sure) q = 1;
    const b = this.ball, tx = this.hoop(p.team), d = Math.abs(tx - p.x), foe = this.players.filter((e) => e.team !== p.team), con = foe.some((e) => Math.abs(e.x - p.x) < 1.5 && (e.x - p.x) * p.face > -0.3 && e.y > 0.2) ? 1 : foe.some((e) => Math.abs(e.x - p.x) < 1.2) ? 0.45 : 0, hot = p.fire > 0;
    b.held = -1; b.x = p.x + p.face * 0.3; b.y = p.y + 2.45; const three = d > 6.4, g = this.S.ballG, top = Math.max(this.RY + 1.1 + d * 0.17, b.y + 0.5), vy = Math.sqrt(2 * g * (top - b.y)), t = vy / g + Math.sqrt((2 * (top - this.RY)) / g); const spread = sure || hot || (q > 0.93 && con < 1) ? 0 : (1 - q) * (0.5 + d * 0.06) + con * (0.3 + d * 0.035) + Math.max(0, d - 8) * 0.05, e = (this.rand() < 0.5 ? -1 : 1) * spread * (0.45 + this.rand() * 0.75);
    b.vy = vy; b.vx = (tx + e - b.x) / t; b.spin = p.face * 7; b.last = i; b.lastT = this.clock; b.fire = hot ? 2 : 0; p.fire = 0; p.act = 0.35; p.actK = 'shoot'; p.cd = 0.5; this.shot = { i, pts: three ? 3 : 2, q }; this.emit('shot', { i, q, three, x: b.x, y: b.y, hot });
  }
  actions(p, k, dt, i) {
    const b = this.ball, has = b.held === i, tx = this.hoop(p.team), a = k.a && !p.prev.a, off = this.players[b.held] && this.players[b.held].team === p.team; if (this.state === 'play') p.meter = Math.min(1, p.meter + dt / 24);
    if (k.p && !p.prev.p && p.meter >= 1) { p.meter = 0; p.fire = 9; this.emit('power', { i }); }
    if (p.hold <= 0 && !p.dunk) { if (has && Math.abs(p.vx) > 1) p.face = sgn(p.vx); else if (!has && !off) p.face = sgn(b.x - p.x) || p.face; else if (Math.abs(p.vx) > 1) p.face = sgn(p.vx); }
    if (this.state !== 'play') return;
    if (p.dunk > 0) { p.dunk -= dt; const T = 0.42, u = clamp(1 - p.dunk / T, 0, 1), gx = tx - sgn(tx) * 0.62; p.x = p.dx0 + (gx - p.dx0) * u; p.y = p.dy0 + (1.55 - p.dy0) * Math.sin(u * Math.PI / 2); p.vx = 0; p.vy = 0; p.ground = false; p.act = 0.2; p.actK = 'dunk'; const blk = this.players.find((e) => e.team !== p.team && !e.ground && Math.abs(e.x - p.x) < 1 && e.y > 0.7 && e.vy > -4); if (blk && !p.sure && u > 0.35 && u < 0.85) { p.dunk = 0; p.sure = false; this.loose(p, sgn(-tx) * 5, 5); this.emit('block', { i: this.players.indexOf(blk), x: b.x, y: b.y }); return; } if (p.dunk <= 0) { p.dunk = 0; b.held = -1; b.x = tx; b.y = this.RY + 0.1; b.vx = 0; b.vy = -9; b.last = i; this.shot = { i, pts: 2, q: 1, dunk: 1 }; p.vy = 0; p.hang = 0.25; this.emit('dunk', { i, x: tx, y: this.RY }); } return; }
    if (has) {
      const d = Math.abs(tx - p.x), toward = sgn(tx - p.x);
      if (a && p.cd <= 0) { if (d < 2.9 && d > 0.7 && (p.vx * toward > 2.4 || p.fire > 0) && p.y < 0.9) { p.dunk = 0.42; p.dx0 = p.x; p.dy0 = p.y; p.face = toward; p.sure = p.fire > 0; p.fire = 0; this.emit('jump', { i }); return; } p.hold = 0.001; p.face = toward; if (p.ground) { p.vy = 8.4; p.ground = false; p.jumpHeld = false; this.emit('jump', { i }); } p.actK = 'aim'; }
      if (p.hold > 0) { p.hold += dt; p.act = 0.2; p.actK = 'aim'; const T = 0.36, q = clamp(1 - Math.abs(p.hold - T) / 0.26, 0, 1); if (!k.a || (p.ground && p.hold > 0.1)) { const h = p.hold; p.hold = 0; this.shoot(p, i, h < 0.08 ? 0.15 : q); } }
      else if (k.b && !p.prev.b && p.cd <= 0) { const m = this.players.findIndex((e, j) => j !== i && e.team === p.team); if (m >= 0) { const e = this.players[m], t = clamp(Math.abs(e.x - p.x) / 15, 0.22, 0.6); b.held = -1; b.x = p.x + p.face * 0.4; b.y = p.y + 1.6; b.vx = (e.x + e.vx * t - b.x) / t; b.vy = this.S.ballG * t / 2; b.last = i; b.lastT = this.clock; b.pass = m; p.cd = 0.4; p.act = 0.25; p.actK = 'pass'; this.emit('pass', { i }); } else { p.cd = 0.55; p.vx = p.face * 13.5; p.act = 0.2; p.actK = 'cross'; this.emit('swing', { i }); } }
    } else if ((a || (k.b && !p.prev.b)) && p.cd <= 0) { p.cd = 0.62; p.act = 0.24; p.actK = 'steal'; this.emit('swing', { i }); const q = this.players[b.held]; if (q && q.team !== p.team && !q.dunk && Math.abs(q.x - p.x) < 1.35 && Math.abs(q.y - p.y) < 0.8) { const back = (q.x - p.x) * q.face > 0, ch = (q.hold > 0 ? 0.14 : back ? 0.16 : 0.3) * (q.actK === 'cross' && q.act > 0 ? 0 : 1); if (this.rand() < ch) { this.loose(q, sgn(p.x - q.x) * -1 * 3.5, 4.5); this.emit('steal', { i }); } else p.stun = 0.12; } }
  }
  loose(p, vx, vy) { const b = this.ball; b.held = -1; b.vx = vx; b.vy = vy; b.last = this.players.indexOf(p); b.lastT = this.clock; b.pass = -1; p.hold = 0; p.cd = 0.5; this.shot = null; }
  rules(dt) {
    const b = this.ball, S = this.S; if (this.state === 'ready') { this.follow(); return; }
    if (b.held >= 0) { this.follow(); if (this.state === 'play') { this.clockS -= dt; if (this.clockS <= 0) { const p = this.players[b.held]; this.emit('shotclock', { i: b.held }); this.to = 1 - p.team; this.give(this.to); this.state = 'ready'; this.stT = 0.8; } } return; }
    const py = b.y; b.fire = Math.max(0, b.fire - dt); b.vy -= S.ballG * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a -= b.spin * dt;
    if (b.y < b.r) { b.y = b.r; const v = -b.vy; b.vy = v > 1 ? v * 0.72 : 0; b.vx *= 0.88; b.spin *= 0.6; if (v > 1.5) this.emit('dribble', { x: b.x, v }); if (this.shot && this.state === 'play') this.shot = null; }
    if (Math.abs(b.x) > this.L + 0.9) { b.x = sgn(b.x) * (this.L + 0.9); b.vx *= -0.6; }
    for (const s of [-1, 1]) { const hx = s * this.HX, bx = hx + s * (this.RW + 0.28); const v1 = wall(b, bx, this.RY - 0.15, bx, this.RY + 1.35, 0.05, 0.55); if (v1 > 1.5) this.emit('board', { v: v1, x: bx, y: b.y }); for (const e of [-1, 1]) { const n = touch(b, hx + e * this.RW, this.RY, 0.045); if (n) { const v = bounce(b, n, 0, 0, 0.55); if (v > 1) this.emit('rim', { v, x: hx, y: this.RY, s }); } }
      if (this.state === 'play' && py >= this.RY && b.y < this.RY && b.vy < 0 && Math.abs(b.x - hx) < this.RW - 0.05) { const team = s > 0 ? 0 : 1, sh = this.shot, pts = sh && this.players[sh.i].team === team ? sh.pts : 2; if (!(this.own.god && team === 1)) this.score[team] += pts; if (sh) this.players[sh.i].goals += pts; this.to = 1 - team; b.vx *= 0.2; b.vy = Math.max(b.vy, -4.5); this.state = 'score'; this.stT = sh && sh.dunk ? 1.7 : 1.35; this.emit('basket', { team, pts, by: sh ? sh.i : -1, x: hx, y: this.RY, dunk: !!(sh && sh.dunk), perfect: !!(sh && sh.q > 0.93) }); this.shot = null; } }
    this.looseT = b.held < 0 ? (this.looseT || 0) + dt : 0; if (this.looseT > 5 && this.state === 'play') { this.looseT = 0; this.to = b.last >= 0 ? 1 - this.players[b.last].team : 0; this.give(this.to); this.state = 'ready'; this.stT = 0.6; this.emit('reset'); return; }
    if (this.state !== 'play') return; let best = -1, bd = 1.05; this.players.forEach((p, i) => { if (p.stun > 0 || (i === b.last && this.clock - b.lastT < 0.35)) return; const d = hyp(b.x - p.x, b.y - (p.y + 1.35)); const rise = this.shot && b.vy > 0 && this.players[this.shot.i].team !== p.team; if (rise && !p.ground && Math.abs(b.x - p.x) < 0.75 && Math.abs(b.y - (p.y + 2.35)) < 0.75) { b.vx = p.face * 5; b.vy = 3; b.last = i; b.lastT = this.clock; this.shot = null; this.emit('block', { i, x: b.x, y: b.y }); return; } if (this.shot && b.y > 2.7) return; if (d < bd + (p.ground ? 0 : 0.35)) { bd = d; best = i; } });
    if (best >= 0) { const p = this.players[best], turn = b.last < 0 || this.players[b.last].team !== p.team; b.held = best; b.pass = -1; this.shot = null; if (turn || this.clockS < 6) this.clockS = 14; this.emit('catch', { i: best }); this.follow(); }
    else if (this.t <= 0.01 && !this.shot && !this.golden) super.timeUp();
  }
  brain(p, i, dt) {
    const L = LEVELS[p.level], k = { ...NOKEYS }, b = this.ball, tx = this.hoop(p.team), own = -tx, dir = sgn(tx), s = this.seen(p), go = (x, d = 0.2) => { if (x > p.x + d) k.r = 1; else if (x < p.x - d) k.l = 1; };
    p.think = (p.think || 0) - dt; if (p.think <= 0) { p.think = 0.25 + this.rand() * 0.35; p.go = this.rand() < L.press; p.hop = this.rand() < L.jump; p.mood = this.rand(); p.guess = this.rand(); p.rel = 0.36 + (this.rand() - 0.5) * 0.5 * L.miss; }
    if (this.state !== 'play') { if (this.state === 'score' || this.state === 'ready') go(p.side * (p.team === this.to ? 7 : 2.5)); return k; }
    const holder = this.players[b.held], foes = this.players.filter((q) => q.team !== p.team), near = foes.reduce((m, q) => Math.min(m, Math.abs(q.x - p.x)), 99);
    if (holder === p) {
      const d = Math.abs(tx - p.x), guard = foes.find((q) => (q.x - p.x) * dir > 0 && Math.abs(q.x - p.x) < 2.2); if (p.hold > 0) { k.a = p.hold < p.rel ? 1 : 0; return k; }
      const mate = this.players.find((q) => q !== p && q.team === p.team); if (mate && p.mood > 0.8 && foes.every((q) => Math.abs(q.x - mate.x) > 2) && p.cd <= 0) { k.b = p.prev.b ? 0 : 1; return k; }
      if (d < 2.7) { if (p.vx * dir > 2.4 || near > 1.6) { go(tx); k.a = p.prev.a ? 0 : 1; } else go(tx); return k; }
      const open = !guard || near > 1.9, range = d < 4.6 ? 0.03 : d < 7.4 ? 0.022 : 0.006; const dare = open || (d < 6.5 && this.clockS < 9 && this.rand() < 0.2); if (((dare && this.rand() < range * (0.5 + L.press)) || this.clockS < 2.2) && p.cd <= 0) { k.a = 1; return k; }
      if (guard && !p.hold && p.mood < 0.35 * L.press && p.cd <= 0 && Math.abs(guard.x - p.x) < 1.5) k.b = p.prev.b ? 0 : 1; go(guard && p.mood > 0.75 ? p.x - dir * 2 : tx); if (guard && Math.abs(guard.x - p.x) < 1 && p.ground && p.hop && p.mood < 0.3) k.j = 1; return k;
    }
    if (holder && holder.team === p.team) { go(tx - dir * (p.mood < 0.5 ? 2.5 : 6.8)); return k; }
    if (holder) { // defend: stay between the ball and my hoop, then jump with the shot
      const mark = this.o.size > 1 && holder.slot !== p.slot ? foes.find((q) => q.slot === p.slot) || holder : holder, gap = L.miss * 0.8 + 0.85, want = mark.x + sgn(own - mark.x) * gap; go(want, 0.15); if (mark === holder) { if (holder.hold > 0.05 && Math.abs(holder.x - p.x) < 1.7 && p.ground && p.hop && p.guess < 0.12 + L.press * 0.3) k.j = 1; if (holder.dunk > 0 && p.hop && p.ground && Math.abs(p.x - holder.x) < 2 && p.guess < 0.1 + L.press * 0.22) k.j = 1; if (Math.abs(holder.x - p.x) < 1.3 && p.cd <= 0 && holder.ground && this.rand() < 0.012 * (0.4 + L.press)) k.a = 1; } return k;
    }
    const land = this.shot ? { x: tx * 0 + (Math.abs(s.x) > 4 ? sgn(s.x) * 8.4 : s.x) } : this.fall({ ...s, r: b.r }, 1.4); const mates = this.players.filter((q) => q.team === p.team && q !== p); if (mates.every((q) => Math.abs(q.x - land.x) >= Math.abs(p.x - land.x))) go(land.x, 0.25); else go(own * 0.55);
    if (!this.shot && Math.abs(s.x - p.x) < 1.1 && s.y > 2.2 && s.y < 3.9 && s.vy < 1 && p.ground && p.hop) k.j = 1; return k;
  }
  edge() { return this.L + 0.6; }
}
export const SPORTS = { soccer: Soccer, volley: Volley, hoops: Hoops };
