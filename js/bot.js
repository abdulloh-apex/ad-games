// The bots. One brain for all levels: a higher level sees faster, aims better, moves more, uses cover,
// picks the right weapon for the distance and knows better where you probably are.
import * as THREE from 'three';
import { clamp, damp, rand, wrapAngle } from './util.js';
import { WEAPONS } from './weapons.js';

const DIFF = {
  easy: { iq: 0.1, react: 0.65, err: 0.09, turn: 5, burst: [3, 6], pause: [0.4, 0.8], jump: 0.08, head: 0.05, strafe: 0.55, nade: 0.12, knife: 0.1 },
  normal: { iq: 0.35, react: 0.38, err: 0.05, turn: 8, burst: [4, 9], pause: [0.2, 0.45], jump: 0.2, head: 0.18, strafe: 0.85, nade: 0.25, knife: 0.25 },
  hard: { iq: 0.6, react: 0.22, err: 0.027, turn: 12, burst: [6, 13], pause: [0.1, 0.28], jump: 0.32, head: 0.32, strafe: 1, nade: 0.4, knife: 0.35 },
};
const GRAV = 18, THROW = 18;

// level 0 = beginner, level 150+ = sweaty pro. Low levels miss a lot more.
// bot difficulty the player picks: Normal (the usual bots), Hard, Extreme, Impossible
export const BOT_DIFFS = ['normal', 'hard', 'extreme', 'impossible'];
export function botDiff() { try { const d = localStorage.getItem('rv_botdiff'); return BOT_DIFFS.includes(d) ? d : 'normal'; } catch { return 'normal'; } }
export function setBotDiff(d) { try { if (BOT_DIFFS.includes(d)) localStorage.setItem('rv_botdiff', d); } catch {} }
export function skillFromLevel(lvl, diff = 'normal') {
  const add = { normal: 0, hard: 60, extreme: 130, impossible: 200 }[diff] || 0;
  const t = Math.max(0, Math.min(1, (lvl + add) / 150)), L = (a, b) => a + (b - a) * t;
  const s = { iq: L(0.12, 0.55), react: L(0.85, 0.17), err: L(0.13, 0.022), turn: L(4, 13), burst: [L(2, 7), L(5, 14)], pause: [L(0.5, 0.08), L(0.95, 0.24)], jump: L(0.12, 0.42), head: L(0.03, 0.36), strafe: L(0.6, 1), nade: L(0.1, 0.45), knife: L(0.08, 0.35), miss: L(0.4, 0.05), hear: L(20, 32), sense: 0, spam: 0.6 };
  if (diff === 'hard') Object.assign(s, { iq: 0.66, react: Math.min(s.react, 0.26), err: Math.min(s.err, 0.034), head: Math.max(s.head, 0.3), miss: Math.min(s.miss, 0.1), hear: 34, sense: 7, spam: 0.8 });
  if (diff === 'extreme') Object.assign(s, { iq: 0.85, react: 0.14, err: 0.014, turn: 17, burst: [9, 18], pause: [0.05, 0.14], head: 0.5, miss: 0.03, jump: 0.5, strafe: 1, nade: 0.6, hear: 42, sense: 3.5, spam: 1 });
  if (diff === 'impossible') Object.assign(s, { iq: 1, react: 0.05, err: 0.0045, turn: 28, burst: [40, 60], pause: [0, 0.02], jump: 0.7, head: 0.72, strafe: 1, nade: 0.9, knife: 0.55, miss: 0.004, hear: 70, sense: 1.6, spam: 1.25 });
  return s;
}
// what they carry: a bit of everything. Strong bots like strong sets, but still switch things up
const SETS = [['sniper', 'shorty', 'katana', 'medkit'], ['rifle', 'uzi', 'scythe', 'grenade'], ['lynx', 'revolver', 'axe', 'medkit'], ['minigun', 'shorty', 'katana', 'grenade'], ['rpg', 'uzi', 'maul', 'satchel'], ['shotgun', 'exogun', 'katana', 'molotov'], ['glacier', 'uzi', 'spear', 'grenade'], ['energy', 'shorty', 'scythe', 'flashbang'], ['crossbow', 'epistols', 'axe', 'medkit'], ['gunblade', 'uzi', 'katana', 'grenade'], ['burst', 'shorty', 'spear', 'medkit'], ['shotgun', 'uzi', 'maul', 'elixir'], ['sniper', 'epistols', 'scythe', 'grenade'], ['rifle', 'shorty', 'fists', 'molotov']];
const ALL = [['rifle', 'burst', 'shotgun', 'sniper', 'minigun', 'rpg', 'crossbow', 'energy', 'flamethrower', 'gunblade', 'glauncher', 'distortion', 'bow', 'lynx', 'glacier', 'starstaff', 'paintball'],
  ['pistol', 'uzi', 'revolver', 'shorty', 'epistols', 'exogun', 'flaregun', 'freezeray', 'slingshot', 'daggers', 'spray'],
  ['knife', 'katana', 'scythe', 'fists', 'axe', 'chainsaw', 'spear', 'shield', 'maul', 'trowel'],
  ['grenade', 'flashbang', 'medkit', 'satchel', 'molotov', 'smoke', 'tripmine', 'jumppad', 'elixir']];
export function botLoadout(level, diff = 'normal') {
  const pick = (a) => a[(Math.random() * a.length) | 0], strong = { normal: 0.15, hard: 0.4, extreme: 0.75, impossible: 0.94 }[diff] || 0.15;
  if (Math.random() < strong) return [...pick(SETS)];
  if (level < 40 && diff === 'normal') return [pick(['rifle', 'rifle', 'burst', 'shotgun', 'paintball', 'bow', 'lynx', 'crossbow']), pick(ALL[1]), pick(ALL[2]), pick(ALL[3])];
  return ALL.map(pick);
}
// how good a weapon is at this distance (about damage per second)
function worth(k, d) {
  const w = WEAPONS[k]; if (!w) return 0;
  if (w.type === 'melee') return d < (w.range || 2.8) + 1.2 ? 120 : 0;
  if (w.type !== 'gun' && w.type !== 'rocket' || !w.dmg) return 0;
  const per = w.rate + (w.burst ? (w.burstGap || 0.07) * w.burst : 0) + (w.charge ? w.charge * 0.8 : 0), n = (w.pellets || 1) * (w.burst || 1); let v = Math.min(340, (w.dmg * n) / Math.max(0.05, per));
  const f = w.falloff || [30, 60, 0.7]; v *= d <= f[0] ? 1 : d >= f[1] ? f[2] : 1 + (f[2] - 1) * (d - f[0]) / (f[1] - f[0]);
  v *= Math.min(1, 0.75 / (0.35 + (w.spread || 0.01) * d * 1.6)); if (w.range && d > w.range) v = 0;
  if (w.proj || w.projSpeed) v *= clamp(1.25 - d / ((w.projSpeed || w.proj.speed) * 0.75), 0.15, 1);
  if ((w.type === 'rocket' || (w.proj && w.proj.explode)) && d < 5) v *= 0.35; // do not blow yourself up
  if (k === 'sniper' || k === 'crossbow') v = d > 16 ? 230 : d > 9 ? 120 : 60;
  return v;
}
const sweet = (w) => w.type === 'melee' ? 1.4 : w.key === 'sniper' || w.key === 'crossbow' || w.key === 'bow' ? 23 : w.pellets >= 8 ? 4 : w.key === 'flamethrower' || w.key === 'freezeray' || w.key === 'spray' ? 5 : w.type === 'rocket' || (w.proj && w.proj.explode) ? 13 : 11;
const _a = new THREE.Vector3(), _b = new THREE.Vector3();

export class Bot {
  constructor(c, diff) {
    this.c = c;
    this.d = typeof diff === 'object' ? diff : DIFF[diff] || DIFF.normal;
    if (this.d.iq === undefined) this.d.iq = 0.4;
    this.inp = { mx: 0, mz: 0, jump: false, sprint: false, crouch: false, slidePress: false, fire: false, firePressed: false, reload: false, slot: -1, ads: false };
    this.reset();
  }
  reset() {
    this.target = null; this.retarget = 0; this.visible = false; this.losT = 0; this.visT = 0; this.unseenT = 0;
    this.react = 0; this.path = null; this.pathT = 0; this.pi = 0;
    this.strafe = Math.random() < 0.5 ? 1 : -1; this.strafeT = 0;
    this.errY = 0; this.errP = 0; this.errTY = 0; this.errTP = 0; this.errT = 0;
    this.burstLeft = 0; this.pauseT = 0; this.shotGap = 0;
    this.lastSeen = null; this.stuckT = 0; this.lastX = this.c.pos.x; this.lastZ = this.c.pos.z;
    this.aimHead = false; this.knifer = Math.random() < this.d.knife;
    this.throwing = false; this.healing = false; this.nadeCd = rand(2, 5);
    this.roam = null; this.roamT = 0; this.peekT = rand(1, 3); this.senseT = rand(1.5, 3); this.side = null; this.sideT = 0;
    this.cover = null; this.coverT = 0; this.coverCd = 0; this.duck = 0; this.swapT = 0; this.wideD = rand(0.85, 1.2);
    this.spam = null; this.spamT = rand(4, 11); this.crT = 0;
  }
  // bots don't know where you are: they find you by seeing you, hearing your shots, or getting hit
  hear(pos, loud = 1) {
    if (!this.c.alive || this.visible) return;
    const d = Math.hypot(pos.x - this.c.pos.x, pos.z - this.c.pos.z);
    if (d > (this.d.hear || 26) * loud) return;
    const fuzz = Math.min(6, d * 0.18) * (1.15 - this.d.iq);
    this.lastSeen = { x: pos.x + rand(-fuzz, fuzz), y: pos.y, z: pos.z + rand(-fuzz, fuzz) };
    this.unseenT = 0.9; this.path = null; this.pathT = 0;
  }
  onDamaged(attacker) {
    if (!attacker || attacker === this.c || attacker.team === this.c.team) return;
    this.hurtT = 0.7; if (this.d.iq > 0.6 && Math.random() < 0.6) { this.strafe = -this.strafe; this.strafeT = rand(0.2, 0.5); }
    if (!this.visible) { this.target = attacker; this.lastSeen = attacker.pos.clone(); this.unseenT = 0; this.react = Math.min(this.react, this.d.react * 0.5); }
  }
  // a spot close by that the enemy cannot see
  findCover(g, t) {
    const c = this.c, W = g.world; let best = null, bs = 1e9; _b.set(t.pos.x, t.pos.y + 1.7, t.pos.z);
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * 6.283, r = 2 + Math.random() * 8, x = c.pos.x + Math.cos(a) * r, z = c.pos.z + Math.sin(a) * r;
      if (!W.walkable(x, z)) continue; const k = W.cellOf(x, z), y = W.hgt ? W.hgt[k] : c.pos.y; if (Math.abs(y - c.pos.y) > 1.4) continue;
      _a.set(x, y + 1.3, z); if (W.clear(_a, _b)) continue;
      const s = r + (W.lineWalkable(c.pos.x, c.pos.z, x, z) ? 0 : 5); if (s < bs) { bs = s; best = { x, z }; }
    }
    return best;
  }

  think(dt, g) {
    const c = this.c, d = this.d, iq = d.iq, inp = this.inp;
    inp.mx = inp.mz = 0; inp.jump = inp.sprint = inp.fire = inp.firePressed = inp.reload = inp.slidePress = inp.ads = inp.crouch = false; inp.slot = -1;
    if (!c.alive) return inp;
    this.retarget -= dt;
    if (!this.target || !this.target.alive || this.retarget <= 0) {
      const t = g.nearestEnemy(c, this.target);
      if (t !== this.target) { this.target = t; this.visible = false; this.visT = 0; }
      this.retarget = 0.7;
    }
    const t = this.target;
    if (!t) return inp;
    if (g.frozen) { this.look(c.pos.x * 0.2, c.pos.y + 1.6, c.pos.z * 0.2, dt); return inp; }
    const blind = c.blindT > 0;
    this.losT -= dt;
    if (this.losT <= 0) { this.losT = iq > 0.8 ? 0.04 : 0.08; this.visible = !blind && g.canSee(c, t); }
    const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, dist = Math.hypot(dx, dz) || 0.001;
    if (this.visible) {
      if (this.visT === 0) { this.react = Math.max(this.react, d.react * rand(0.8, 1.3)); this.aimHead = Math.random() < d.head; }
      this.visT += dt; this.unseenT = 0; this.side = null;
      this.lastSeen = { x: t.pos.x, y: t.pos.y, z: t.pos.z };
    } else {
      this.visT = 0; this.unseenT += dt;
      // game sense: good bots guess where you went
      this.senseT -= dt;
      if (d.sense && this.senseT <= 0 && !(t.cloakT > 0)) { this.senseT = d.sense * rand(0.7, 1.3); const f = 9 * (1.12 - iq); this.lastSeen = { x: t.pos.x + rand(-f, f), y: t.pos.y, z: t.pos.z + rand(-f, f) }; if (this.unseenT > 5) this.unseenT = 1.5; this.pathT = Math.min(this.pathT, 0.1); }
    }
    if (this.react > 0) this.react -= dt;
    if (this.hurtT > 0) this.hurtT -= dt;
    if (this.coverCd > 0) this.coverCd -= dt;
    if (this.swapT > 0) this.swapT -= dt;
    // sometimes they just spam: jumping around, crouching up and down, shooting the corner, throwing everything
    this.spamT -= dt * (d.spam || 0.6);
    if (this.spam) { if (this.spamT <= 0) { this.spam = null; this.spamT = rand(5, 13); } }
    else if (this.spamT <= 0) { const l = this.visible ? ['jump', 'duck', 'jump', 'mix'] : ['corner', 'nade', 'jump']; this.spam = l[(Math.random() * l.length) | 0]; this.spamT = rand(1.2, 2.8) * (d.spam || 0.6); }

    // ---- weapon choice ----
    const key = c.weaponKey, w = c.weapon, util = WEAPONS[c.loadout[3]], ammo = (k) => { const q = WEAPONS[k]; return q.type === 'melee' || (c.mags[k] || 0) > 0; };
    const low = c.health < 45, canHeal = (util.type === 'heal' || util.kind === 'elixir') && c.util > 0;
    if (!this.healing && util.type === 'heal' && c.util > 0 && c.health < 55 && !this.visible && this.unseenT > (iq > 0.8 ? 0.25 : 0.6)) this.healing = true;
    if (this.throwing || this.healing) { if (c.slot !== 3) inp.slot = 3; }
    else if (this.swapT <= 0 || (this.visible && !ammo(key))) {
      const D = this.visible ? dist : this.lastSeen ? Math.min(30, Math.hypot(this.lastSeen.x - c.pos.x, this.lastSeen.z - c.pos.z)) : 14;
      const k0 = c.loadout[0], k1 = c.loadout[1], k2 = c.loadout[2]; let best = 0, bs = -1;
      for (const [i, k] of [[0, k0], [1, k1]]) { let s = worth(k, D) * (i === c.slot ? 1.3 : 1); if (!ammo(k)) s *= this.visible ? 0.06 : 0.75; if (iq < 0.5 && i === 1) s *= 0.45; if (s > bs) { bs = s; best = i; } }
      if (this.visible && D < 3.2 && d.knife > 0.1 && Math.random() < 0.3 + iq * 0.5 && worth(k2, D) * (WEAPONS[c.loadout[best]].pellets >= 8 && ammo(c.loadout[best]) ? 0.4 : 1.25) > bs * 0.6) best = 2;
      else if (this.knifer && this.visible && D < 7) best = 2;
      else if (c.slot === 2 && this.visible && D < 4.2) best = 2;
      if (best !== c.slot) { inp.slot = best; this.swapT = iq > 0.8 ? 0.7 : 1.2; }
    }
    if ((w.type === 'gun' || w.type === 'rocket') && w.mag) {
      const m = c.mags[key];
      if (c.reloadT <= 0 && inp.slot < 0 && (m <= 0 || (!this.visible && this.unseenT > 0.7 && m < w.mag * (iq > 0.6 ? 0.7 : 0.5)))) inp.reload = true;
    }

    // ---- utility plan ----
    this.nadeCd -= dt * (this.spam === 'nade' ? 6 : 1);
    if (!this.throwing && !this.healing && util.type === 'throw' && this.nadeCd <= 0 && c.util > 0 && this.lastSeen) {
      const ld = Math.hypot(this.lastSeen.x - c.pos.x, this.lastSeen.z - c.pos.z), good = util.kind === 'elixir' ? (c.health < 60 || ld < 14) : util.kind === 'smoke' ? low : util.kind === 'mine' || util.kind === 'pad' ? ld < 9 : ld > 6 && ld < 19;
      this.nadeCd = rand(1.5, 3.5);
      if (good && ((!this.visible && this.unseenT > 0.5 && this.unseenT < 7) || (this.visible && iq > 0.75 && dist > 8 && Math.random() < 0.35)) && Math.random() < d.nade) this.throwing = true;
    }
    if (this.throwing && c.util <= 0) this.throwing = false;
    if (this.healing && c.slot === 3 && c.switchT <= 0) {
      inp.fire = inp.firePressed = true;
      if (c.healT > 0 || c.util <= 0 || c.health >= 100) this.healing = false;
    }

    // ---- aiming ----
    this.errT -= dt;
    if (this.errT <= 0) {
      this.errT = rand(0.22, 0.45);
      const k = (blind ? 0.8 : d.err * (1 + 1.3 * (1.05 - iq) * Math.max(0, 1 - this.visT / 1.3)) * (t.onGround ? 1 : 1 + 0.35 * (1.1 - iq)));
      this.errTY = rand(-1, 1) * k; this.errTP = rand(-1, 1) * k * 0.7;
      if (Math.random() < (d.miss || 0)) { const big = 0.06 + rand(0, 0.08); this.errTY += (Math.random() < 0.5 ? -1 : 1) * big; this.errTP += rand(-0.5, 0.5) * big; }
    }
    this.errY = damp(this.errY, this.errTY, 7, dt);
    this.errP = damp(this.errP, this.errTP, 7, dt);
    let wantYaw = c.yaw, wantPitch = 0, aimOk = false;
    const L = this.lastSeen;
    if (this.throwing && L) {
      const lx = L.x - c.pos.x, lz = L.z - c.pos.z, R = Math.hypot(lx, lz);
      wantYaw = Math.atan2(-lx, -lz);
      wantPitch = 0.5 * Math.asin(clamp((GRAV * R) / (THROW * THROW), 0, 1)) - 0.08;
      if (util.kind === 'elixir' && c.health < 60) wantPitch = -1.2;
      c.yaw += clamp(wrapAngle(wantYaw - c.yaw), -14 * dt, 14 * dt);
      c.pitch = damp(c.pitch, wantPitch, 14, dt);
      if (c.slot === 3 && c.switchT <= 0 && Math.abs(wrapAngle(wantYaw - c.yaw)) < 0.12) {
        inp.fire = inp.firePressed = true;
        if (c.cool <= 0) this.throwing = false;
      }
    } else if (this.visible || this.unseenT < 0.8 || (iq > 0.55 && L && this.unseenT < 6 && Math.hypot(L.x - c.pos.x, L.z - c.pos.z) < 17 && g.world.clear(_a.set(c.pos.x, c.pos.y + c.eyeY, c.pos.z), _b.set(L.x, L.y + 1.4, L.z)))) {
      const see = this.visible, P = see ? t.pos : L || t.pos, boom = w.type === 'rocket' || (w.proj && w.proj.explode);
      const hy = t.slideT > 0 ? 0.9 : t.crouch > 0.5 ? 1.45 : 1.88, by = t.slideT > 0 ? 0.6 : 1.2;
      const sp = w.projSpeed || (w.proj && w.proj.speed) || 0, gv = (w.proj && w.proj.grav) || 0, D3 = Math.hypot(dx, dz, t.pos.y - c.pos.y), tf = sp ? D3 / sp : 0, lead = see ? (sp ? tf * (0.35 + 0.65 * iq) : 0.02) : 0;
      const ty = boom && t.onGround ? 0.35 : this.aimHead && !boom ? hy : by, vy = t.onGround ? 0 : t.vel.y;
      const ex = P.x + t.vel.x * lead - c.pos.x, ey = P.y + ty + clamp(vy * lead, -2, 2) + 0.5 * gv * tf * tf - (c.pos.y + c.eyeY), ez = P.z + t.vel.z * lead - c.pos.z;
      wantYaw = Math.atan2(-ex, -ez);
      wantPitch = Math.atan2(ey, Math.hypot(ex, ez));
      this.turn(wantYaw + this.errY, wantPitch + this.errP, dt);
      const tol = Math.atan((boom ? 1.4 : w.pellets >= 6 ? 0.9 : 0.55) / dist) + d.err * 0.8;
      aimOk = Math.abs(wrapAngle(c.yaw - wantYaw)) < tol && Math.abs(c.pitch - wantPitch) < tol * 1.3;
      inp.ads = see && !w.noAds && (w.key === 'sniper' ? dist > 10 : iq > 0.6 && dist > 11 && !(w.pellets >= 6) && w.type === 'gun');
    }

    // ---- shooting ----
    const ready = !blind && !this.throwing && !this.healing && c.reloadT <= 0 && c.switchT <= 0;
    const corner = this.spam === 'corner' && !this.visible && L && this.unseenT < 4 && w.type === 'gun' && !w.charge && w.dmg < 60 && (c.mags[key] || 0) > w.mag * 0.4;
    if (ready && ((this.visible && this.react <= 0 && aimOk) || (corner && Math.abs(wrapAngle(c.yaw - Math.atan2(-(L.x - c.pos.x), -(L.z - c.pos.z)))) < 0.25))) {
      if (w.type === 'gun' || w.type === 'rocket') {
        if (w.charge) inp.fire = true;
        else if (w.auto) {
          if (this.pauseT > 0) this.pauseT -= dt;
          else {
            inp.fire = true;
            if (c.cool <= 0 && c.spin >= (w.spin ? 0.95 : 0)) {
              if (this.burstLeft <= 0) this.burstLeft = Math.round(rand(d.burst[0], d.burst[1]) * (dist < 12 ? 1.6 : 1) * (w.spin ? 2.5 : 1));
              this.burstLeft--;
              if (this.burstLeft <= 0) this.pauseT = rand(d.pause[0], d.pause[1]) * (dist > 25 ? 1.6 : 1);
            }
          }
        } else {
          this.shotGap -= dt;
          if (this.shotGap <= 0 && c.cool <= 0 && c.burstLeft <= 0) {
            inp.fire = inp.firePressed = true;
            this.shotGap = (w.key === 'sniper' ? rand(0.3, 0.7) : rand(0.12, 0.3)) * (1.1 - iq) + d.pause[0];
          }
        }
      } else if (w.type === 'melee' && dist < w.range + (this.spam ? 1.2 : 0)) inp.fire = inp.firePressed = true;
    } else if (w.charge && c.drawP > 0 && this.visible) inp.fire = true; // keep the bow pulled while you line it up

    // ---- movement ----
    let mx = 0, mz = 0;
    const fx = dx / dist, fz = dz / dist, W = g.world;
    // jump out of the way of rockets and grenades
    let dodge = false;
    if (iq > 0.6) for (const n of [...(g.rockets || []), ...(g.nades || [])]) { const p = n.pos || (n.mesh && n.mesh.position); if (!p || n.owner === c || (n.owner && n.owner.team === c.team && n.owner !== undefined && n.team === c.team)) continue; const qx = c.pos.x - p.x, qz = c.pos.z - p.z, q = Math.hypot(qx, qz); if (q < 6.5 && q > 0.05 && Math.random() < 0.4 + iq * 0.6) { mx += qx / q; mz += qz / q; dodge = true; } }
    // hurt or empty: get behind something, then come back
    const empty = w.type !== 'melee' && (c.reloadT > 0.35 || (c.mags[key] || 0) <= 0) && inp.slot < 0;
    if (!this.cover && this.visible && this.coverCd <= 0 && iq > 0.45 && dist > 4 && ((low && (canHeal || Math.random() < 0.5 * iq)) || (empty && dist > 5)) && !(t.health < 30)) { this.coverCd = rand(1.2, 2.2); this.cover = this.findCover(g, t); this.coverT = rand(1.6, 2.8); this.path = null; }
    if (this.cover) { this.coverT -= dt; if (this.coverT <= 0 || (!low && !empty && !this.healing) || Math.hypot(this.cover.x - c.pos.x, this.cover.z - c.pos.z) < 0.6 && !this.healing && c.reloadT <= 0 && !(low && canHeal)) this.cover = null; }
    if (blind) {
      this.strafeT -= dt;
      if (this.strafeT <= 0) { this.strafe = -this.strafe; this.strafeT = rand(0.3, 0.7); }
      mx = -fz * this.strafe * 0.6; mz = fx * this.strafe * 0.6;
    } else if (dodge) { inp.sprint = true; if (c.onGround && Math.random() < dt * 14) inp.jump = true; }
    else if (this.cover) {
      const q = this.follow(g, this.cover, dt); mx = q.x; mz = q.z; inp.sprint = !this.healing; if (c.onGround && iq > 0.7 && Math.random() < dt * 0.9) inp.slidePress = true;
    } else if (this.visible && !this.throwing) {
      this.strafeT -= dt;
      const quick = this.spam === 'mix' || this.spam === 'jump' ? 0.55 : 1;
      if (this.strafeT <= 0) { this.strafe = Math.random() < 0.8 ? -this.strafe : this.strafe; this.strafeT = (iq > 0.75 ? rand(0.16, 0.6) : rand(0.25, 0.8)) * quick; }
      const melee = w.type === 'melee', pref = sweet(w) * this.wideD, push = (t.reloadT > 0.4 || t.health < 35) && iq > 0.55 && !low;
      let fw = 0;
      if (melee) fw = 1;
      else if (dist > pref + (push ? -4 : 3)) fw = push ? 1 : 0.85;
      else if (dist < pref - 4) fw = low ? -0.9 : -0.55;
      const st = melee ? this.strafe * (dist > 4 ? 0.45 : 0.25) : this.strafe * d.strafe * (w.key === 'sniper' && inp.ads ? 0.6 : 1);
      mx = fx * fw - fz * st; mz = fz * fw + fx * st;
      const l = Math.hypot(mx, mz);
      if (l > 0.01) {
        mx /= l; mz /= l;
        if (!W.walkable(c.pos.x + mx * 1.3, c.pos.z + mz * 1.3)) {
          this.strafe = -this.strafe; this.strafeT = rand(0.4, 0.9);
          mx = fx * fw + fz * this.strafe * 0.8; mz = fz * fw - fx * this.strafe * 0.8;
        }
      }
      const jmp = d.jump * (this.spam === 'jump' ? 7 : this.spam === 'mix' ? 4 : this.hurtT > 0 && iq > 0.7 ? 3 : 2);
      if (c.onGround && Math.random() < jmp * dt * (w.key === 'sniper' ? 0.35 : 1)) inp.jump = true;
      if (this.spam === 'duck' || this.spam === 'mix') { this.crT -= dt; if (this.crT <= 0) { this.crT = rand(0.09, 0.22); this.duck = this.duck ? 0 : 1; } inp.crouch = !!this.duck && c.onGround; }
      inp.sprint = melee || (push && dist > 9);
      if (c.onGround && Math.random() < dt * (melee && dist < 9 && dist > 4 ? 1.2 : iq > 0.7 ? 0.55 * iq : 0) && Math.hypot(c.vel.x, c.vel.z) > 3.5) inp.slidePress = true;
    } else {
      if (L && this.unseenT > (d.sense ? 14 : 7)) this.lastSeen = null;
      this.roamT -= dt;
      if (!this.lastSeen && (!this.roam || this.roamT <= 0 || Math.hypot(this.roam.x - c.pos.x, this.roam.z - c.pos.z) < 2)) { this.roam = W.randomPoint(); this.roamT = rand(5, 9); this.pathT = 0; }
      let goal = this.lastSeen || this.roam;
      // clever ones do not always run straight at you: they come from the side
      if (this.lastSeen && iq > 0.5) {
        const far = Math.hypot(L.x - c.pos.x, L.z - c.pos.z); this.sideT -= dt;
        if (far > 13 && !this.side && this.sideT <= 0) { this.sideT = 4; if (Math.random() < 0.25 + iq * 0.35) { const a = Math.atan2(c.pos.z - L.z, c.pos.x - L.x) + (Math.random() < 0.5 ? 1 : -1) * rand(0.8, 1.7), r = rand(7, 12), x = L.x + Math.cos(a) * r, z = L.z + Math.sin(a) * r; if (W.walkable(x, z) && W.reach[W.cellOf(x, z)]) { this.side = { x, z }; this.pathT = 0; } } }
        if (this.side) { if (Math.hypot(this.side.x - c.pos.x, this.side.z - c.pos.z) < 2 || far < 7) { this.side = null; this.pathT = 0; } else goal = this.side; }
      }
      const q = this.follow(g, goal, dt); mx = q.x; mz = q.z; inp.sprint = !this.throwing && !this.healing;
      // stay active: hop and slide around while searching
      if (c.onGround && Math.random() < d.jump * dt * (this.spam === 'jump' ? 5 : 0.9)) inp.jump = true;
      if (c.onGround && Math.random() < dt * (0.12 + iq * 0.5) && !this.throwing && !this.healing) inp.slidePress = true;
      this.peekT -= dt;
      const close = L && Math.hypot(L.x - c.pos.x, L.z - c.pos.z) < 15;
      if (!this.throwing && this.unseenT > 0.8 && (mx || mz) && !aimOk) {
        const face = iq > 0.6 && close ? Math.atan2(-(L.x - c.pos.x), -(L.z - c.pos.z)) : Math.atan2(-mx, -mz) + (this.peekT < 0 ? Math.sin(this.peekT * 3) * 0.9 : 0);
        this.turn(face, 0, dt * 0.6);
      }
      if (this.peekT < -1.2) this.peekT = rand(1.5, 4);
      if (q.done && this.lastSeen && goal === this.lastSeen) { this.lastSeen = null; this.roam = null; }
      if (this.throwing || this.healing) { mx *= 0.3; mz *= 0.3; }
    }
    { const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; } }
    this.stuckT += dt;
    if (this.stuckT > 0.9) {
      const moved = Math.hypot(c.pos.x - this.lastX, c.pos.z - this.lastZ);
      if (moved < 0.35 && (mx || mz)) { inp.jump = true; this.pathT = 0; this.path = null; this.side = null; this.strafe = -this.strafe; }
      this.lastX = c.pos.x; this.lastZ = c.pos.z; this.stuckT = 0;
    }
    inp.mx = mx; inp.mz = mz;
    return inp;
  }
  // walk to a place around the obstacles
  follow(g, goal, dt) {
    const c = this.c; if (!goal) return { x: 0, z: 0 };
    if (g.world.isOut && g.world.isOut(c.pos)) { const l = Math.hypot(c.pos.x, c.pos.z) || 1; this.path = null; return { x: -c.pos.x / l, z: -c.pos.z / l }; } // outside: straight back in
    this.pathT -= dt;
    if (this.pathT <= 0 || !this.path) { this.pathT = rand(0.4, 0.7); this.path = g.world.findPath(c.pos.x, c.pos.z, goal.x, goal.z); this.pi = 0; }
    if (!this.path) return { x: 0, z: 0, done: true };
    while (this.pi < this.path.length && Math.hypot(this.path[this.pi].x - c.pos.x, this.path[this.pi].z - c.pos.z) < 0.6) this.pi++;
    if (this.pi >= this.path.length) return { x: 0, z: 0, done: true };
    const p = this.path[this.pi], x = p.x - c.pos.x, z = p.z - c.pos.z, l = Math.hypot(x, z) || 1; return { x: x / l, z: z / l };
  }
  turn(yaw, pitch, dt) {
    const c = this.c, k = 1 - Math.exp(-this.d.turn * 1.6 * dt), max = (9 + 9 * this.d.iq) * dt;
    c.yaw += clamp(wrapAngle(yaw - c.yaw) * k, -max, max);
    c.pitch = clamp(c.pitch + clamp((pitch - c.pitch) * k, -max, max), -1.3, 1.3);
  }
  look(x, y, z, dt) {
    const c = this.c, ex = x - c.pos.x, ey = y - (c.pos.y + c.eyeY), ez = z - c.pos.z;
    this.turn(Math.atan2(-ex, -ez), Math.atan2(ey, Math.hypot(ex, ez)), dt);
  }
}
