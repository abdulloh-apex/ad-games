import { clamp, damp, rand, wrapAngle } from './util.js';
import { WEAPONS } from './weapons.js';

const DIFF = {
  easy: { react: 0.65, err: 0.09, turn: 5, burst: [3, 6], pause: [0.4, 0.8], jump: 0.08, head: 0.05, strafe: 0.55, nade: 0.12, knife: 0.1 },
  normal: { react: 0.38, err: 0.05, turn: 8, burst: [4, 9], pause: [0.2, 0.45], jump: 0.2, head: 0.18, strafe: 0.85, nade: 0.25, knife: 0.25 },
  hard: { react: 0.22, err: 0.027, turn: 12, burst: [6, 13], pause: [0.1, 0.28], jump: 0.32, head: 0.32, strafe: 1, nade: 0.4, knife: 0.35 },
};
const GRAV = 18, THROW = 18;
const PREF = { rifle: [9, 16], burst: [10, 18], shotgun: [3.5, 6], sniper: [20, 28], minigun: [9, 14], rpg: [10, 18] };

// level 0 = beginner, level 150+ = sweaty pro. Low levels miss a lot more.
// bot difficulty the player picks: Normal (the usual bots), Hard, Extreme, Impossible
export const BOT_DIFFS = ['normal', 'hard', 'extreme', 'impossible'];
export function botDiff() { try { const d = localStorage.getItem('rv_botdiff'); return BOT_DIFFS.includes(d) ? d : 'normal'; } catch { return 'normal'; } }
export function setBotDiff(d) { try { if (BOT_DIFFS.includes(d)) localStorage.setItem('rv_botdiff', d); } catch {} }
export function skillFromLevel(lvl, diff = 'normal') {
  const add = { normal: 0, hard: 60, extreme: 130, impossible: 200 }[diff] || 0;
  const t = Math.max(0, Math.min(1, (lvl + add) / 150)), L = (a, b) => a + (b - a) * t;
  const s = { react: L(0.85, 0.17), err: L(0.13, 0.022), turn: L(4, 13), burst: [L(2, 7), L(5, 14)], pause: [L(0.5, 0.08), L(0.95, 0.24)], jump: L(0.12, 0.42), head: L(0.03, 0.36), strafe: L(0.6, 1), nade: L(0.1, 0.45), knife: L(0.08, 0.35), miss: L(0.4, 0.05), hear: L(18, 34) };
  if (diff === 'extreme') Object.assign(s, { react: Math.min(s.react, 0.15), err: Math.min(s.err, 0.018), turn: 15, head: Math.max(s.head, 0.45), miss: Math.min(s.miss, 0.03), jump: 0.5, hear: 40 });
  if (diff === 'impossible') Object.assign(s, { react: 0.08, err: 0.008, turn: 22, burst: [9, 18], pause: [0.04, 0.12], jump: 0.6, head: 0.6, strafe: 1, nade: 0.6, knife: 0.5, miss: 0.01, hear: 50 });
  return s;
}
export function botLoadout(level) {
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const prim = level < 40 ? ['rifle', 'rifle', 'burst', 'shotgun', 'paintball', 'bow'] : ['rifle', 'burst', 'shotgun', 'sniper', 'minigun', 'crossbow', 'energy', 'flamethrower', 'gunblade', 'glauncher', 'distortion', 'bow'];
  return [pick(prim), pick(['pistol', 'pistol', 'uzi', 'revolver', 'shorty', 'epistols', 'exogun', 'flaregun', 'freezeray', 'slingshot', 'daggers']), pick(['knife', 'knife', 'katana', 'scythe', 'fists', 'axe', 'chainsaw']),
    pick(['grenade', 'grenade', 'flashbang', 'medkit', 'satchel', 'molotov', 'smoke', 'tripmine', 'jumppad'])];
}

export class Bot {
  constructor(c, diff) {
    this.c = c;
    this.d = typeof diff === 'object' ? diff : DIFF[diff] || DIFF.normal;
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
    const pr = PREF[this.c.loadout[0]] || [9, 16];
    this.prefDist = rand(pr[0], pr[1]);
    this.aimHead = false; this.knifer = Math.random() < this.d.knife;
    this.throwing = false; this.healing = false; this.nadeCd = rand(3, 6);
    this.roam = null; this.roamT = 0; this.peekT = rand(1, 3);
  }
  // bots don't know where you are: they find you by seeing you, hearing your shots, or getting hit
  hear(pos, loud = 1) {
    if (!this.c.alive || this.visible) return;
    const d = Math.hypot(pos.x - this.c.pos.x, pos.z - this.c.pos.z);
    if (d > (this.d.hear || 26) * loud) return;
    const fuzz = Math.min(6, d * 0.18);
    this.lastSeen = { x: pos.x + rand(-fuzz, fuzz), y: pos.y, z: pos.z + rand(-fuzz, fuzz) };
    this.unseenT = 0.9; this.path = null; this.pathT = 0;
  }
  onDamaged(attacker) {
    if (!attacker || attacker === this.c || attacker.team === this.c.team) return;
    if (!this.visible) { this.target = attacker; this.lastSeen = attacker.pos.clone(); this.unseenT = 0; this.react = Math.min(this.react, this.d.react * 0.5); }
  }

  think(dt, g) {
    const c = this.c, d = this.d, inp = this.inp;
    inp.mx = inp.mz = 0; inp.jump = inp.sprint = inp.fire = inp.firePressed = inp.reload = inp.slidePress = inp.ads = false; inp.slot = -1;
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
    if (this.losT <= 0) { this.losT = 0.08; this.visible = !blind && g.canSee(c, t); }
    const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, dist = Math.hypot(dx, dz) || 0.001;
    if (this.visible) {
      if (this.visT === 0) { this.react = Math.max(this.react, d.react * rand(0.8, 1.3)); this.aimHead = Math.random() < d.head; }
      this.visT += dt; this.unseenT = 0;
      this.lastSeen = { x: t.pos.x, y: t.pos.y, z: t.pos.z };
    } else { this.visT = 0; this.unseenT += dt; }
    if (this.react > 0) this.react -= dt;

    // ---- weapon choice ----
    const key = c.weaponKey, w = c.weapon, util = WEAPONS[c.loadout[3]];
    if (!this.healing && util.type === 'heal' && c.util > 0 && c.health < 50 && !this.visible && this.unseenT > 0.6) this.healing = true;
    if (this.throwing || this.healing) {
      if (c.slot !== 3) inp.slot = 3;
    } else if (this.visible && (dist < 3.4 || (this.knifer && dist < 7)) && w.type !== 'melee' && d.knife > 0.1) inp.slot = 2;
    else if (w.type === 'melee' && (dist > 8 || (!this.knifer && dist > 5))) inp.slot = 0;
    else if (c.slot === 3) inp.slot = 0;
    else if (c.slot === 1 && ((c.mags[c.loadout[0]] > 0 && c.reloadT <= 0) || (!this.visible && this.unseenT > 0.6))) inp.slot = 0;
    if (w.type === 'gun') {
      const m = c.mags[key];
      if (m <= 0 && c.reloadT <= 0) {
        if (this.visible && c.slot === 0 && dist < 18 && Math.random() < 0.5) inp.slot = 1; else inp.reload = true;
      } else if (!this.visible && this.unseenT > 0.8 && m < w.mag * 0.5 && c.reloadT <= 0) inp.reload = true;
    }

    // ---- utility plan ----
    this.nadeCd -= dt;
    if (!this.throwing && util.type === 'throw' && this.nadeCd <= 0 && !this.visible && this.unseenT > 1.2 && this.unseenT < 5 && c.util > 0 && this.lastSeen) {
      const ld = Math.hypot(this.lastSeen.x - c.pos.x, this.lastSeen.z - c.pos.z);
      this.nadeCd = rand(2, 4);
      if (ld > 7 && ld < 17 && Math.random() < d.nade) this.throwing = true;
    }
    if (this.healing && c.slot === 3 && c.switchT <= 0) {
      inp.fire = inp.firePressed = true;
      if (c.healT > 0 || c.util <= 0 || c.health >= 100) this.healing = false;
    }

    // ---- aiming ----
    this.errT -= dt;
    if (this.errT <= 0) {
      this.errT = rand(0.22, 0.45);
      const k = (blind ? 0.8 : d.err * (1 + 1.3 * Math.max(0, 1 - this.visT / 1.3)) * (t.onGround ? 1 : 1.3));
      this.errTY = rand(-1, 1) * k; this.errTP = rand(-1, 1) * k * 0.7;
      if (Math.random() < (d.miss || 0.1)) { const big = 0.06 + rand(0, 0.08); this.errTY += (Math.random() < 0.5 ? -1 : 1) * big; this.errTP += rand(-0.5, 0.5) * big; }
    }
    this.errY = damp(this.errY, this.errTY, 7, dt);
    this.errP = damp(this.errP, this.errTP, 7, dt);
    let wantYaw = c.yaw, wantPitch = 0, aimOk = false;
    if (this.throwing && this.lastSeen) {
      const lx = this.lastSeen.x - c.pos.x, lz = this.lastSeen.z - c.pos.z, R = Math.hypot(lx, lz);
      wantYaw = Math.atan2(-lx, -lz);
      wantPitch = 0.5 * Math.asin(clamp((GRAV * R) / (THROW * THROW), 0, 1)) - 0.08;
      c.yaw += clamp(wrapAngle(wantYaw - c.yaw), -10 * dt, 10 * dt);
      c.pitch = damp(c.pitch, wantPitch, 10, dt);
      if (c.slot === 3 && c.switchT <= 0 && Math.abs(wrapAngle(wantYaw - c.yaw)) < 0.1) {
        inp.fire = inp.firePressed = true;
        if (c.cool <= 0) this.throwing = false;
      }
    } else if (this.visible || this.unseenT < 0.8) {
      const hy = t.slideT > 0 ? 0.9 : t.crouch > 0.5 ? 1.45 : 1.88;
      const by = t.slideT > 0 ? 0.6 : 1.2;
      const lead = this.visible ? 0.06 : 0;
      const px = t.pos.x + t.vel.x * lead, py = t.pos.y + (this.aimHead ? hy : by), pz = t.pos.z + t.vel.z * lead;
      const ex = px - c.pos.x, ey = py - (c.pos.y + c.eyeY), ez = pz - c.pos.z;
      wantYaw = Math.atan2(-ex, -ez);
      wantPitch = Math.atan2(ey, Math.hypot(ex, ez));
      this.turn(wantYaw + this.errY, wantPitch + this.errP, dt);
      const tol = Math.atan(0.55 / dist) + d.err * 0.8;
      aimOk = Math.abs(wrapAngle(c.yaw - wantYaw)) < tol && Math.abs(c.pitch - wantPitch) < tol * 1.3;
      inp.ads = w.key === 'sniper' && dist > 12;
    }

    // ---- shooting ----
    if (this.visible && !blind && this.react <= 0 && aimOk && !this.throwing && !this.healing && c.reloadT <= 0 && c.switchT <= 0) {
      if (w.type === 'gun') {
        if (w.auto) {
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
            this.shotGap = (w.key === 'sniper' ? rand(0.3, 0.7) : rand(0.12, 0.3)) + d.pause[0];
          }
        }
      } else if (w.type === 'melee' && dist < w.range) inp.fire = inp.firePressed = true;
    }

    // ---- movement ----
    let mx = 0, mz = 0;
    const fx = dx / dist, fz = dz / dist;
    if (blind) {
      this.strafeT -= dt;
      if (this.strafeT <= 0) { this.strafe = -this.strafe; this.strafeT = rand(0.3, 0.7); }
      mx = -fz * this.strafe * 0.6; mz = fx * this.strafe * 0.6;
    } else if (this.visible && !this.throwing) {
      this.strafeT -= dt;
      if (this.strafeT <= 0) { this.strafe = Math.random() < 0.75 ? -this.strafe : this.strafe; this.strafeT = rand(0.25, 0.8); }
      const melee = c.weapon.type === 'melee';
      let fw = 0;
      if (melee) fw = 1;
      else if (dist > this.prefDist + 4) fw = 0.8;
      else if (dist < this.prefDist - 5) fw = -0.6;
      const st = melee ? this.strafe * 0.35 : this.strafe * d.strafe * (w.key === 'sniper' ? 0.5 : 1);
      mx = fx * fw - fz * st; mz = fz * fw + fx * st;
      const l = Math.hypot(mx, mz);
      if (l > 0.01) {
        mx /= l; mz /= l;
        if (!g.world.walkable(c.pos.x + mx * 1.3, c.pos.z + mz * 1.3)) {
          this.strafe = -this.strafe; this.strafeT = rand(0.4, 0.9);
          mx = fx * fw + fz * this.strafe * 0.8; mz = fz * fw - fx * this.strafe * 0.8;
        }
      }
      if (c.onGround && Math.random() < d.jump * dt * 2.2 && w.key !== 'sniper') inp.jump = true;
      inp.sprint = melee;
      if (melee && dist < 9 && dist > 4 && c.onGround && Math.random() < dt * 0.8 && d.knife > 0.2) inp.slidePress = true;
    } else {
      if (this.lastSeen && this.unseenT > 7) this.lastSeen = null;
      this.roamT -= dt;
      if (!this.lastSeen && (!this.roam || this.roamT <= 0 || Math.hypot(this.roam.x - c.pos.x, this.roam.z - c.pos.z) < 2)) { this.roam = g.world.randomPoint(); this.roamT = rand(5, 9); this.pathT = 0; }
      const goal = this.lastSeen || this.roam;
      this.pathT -= dt;
      if (this.pathT <= 0 || !this.path) {
        this.pathT = rand(0.4, 0.7);
        this.path = g.world.findPath(c.pos.x, c.pos.z, goal.x, goal.z);
        this.pi = 0;
      }
      // stay active: hop and slide around while searching
      if (c.onGround && Math.random() < d.jump * dt * 0.9) inp.jump = true;
      if (c.onGround && Math.random() < dt * 0.12 && !this.throwing) inp.slidePress = true;
      // look around corners now and then
      this.peekT -= dt;
      if (this.path) {
        while (this.pi < this.path.length && Math.hypot(this.path[this.pi].x - c.pos.x, this.path[this.pi].z - c.pos.z) < 0.6) this.pi++;
        if (this.pi < this.path.length) {
          const p = this.path[this.pi];
          mx = p.x - c.pos.x; mz = p.z - c.pos.z;
          const l = Math.hypot(mx, mz) || 1;
          mx /= l; mz /= l;
          inp.sprint = !this.throwing && !this.healing;
          if (!this.throwing && this.unseenT > 0.8) this.turn(Math.atan2(-mx, -mz) + (this.peekT < 0 ? Math.sin(this.peekT * 3) * 0.9 : 0), 0, dt * 0.6);
          if (this.peekT < -1.2) this.peekT = rand(1.5, 4);
        } else if (this.lastSeen) { this.lastSeen = null; this.roam = null; }
      }
      if (this.throwing || this.healing) { mx *= 0.3; mz *= 0.3; }
    }
    this.stuckT += dt;
    if (this.stuckT > 0.9) {
      const moved = Math.hypot(c.pos.x - this.lastX, c.pos.z - this.lastZ);
      if (moved < 0.35 && (mx || mz)) { inp.jump = true; this.pathT = 0; this.strafe = -this.strafe; }
      this.lastX = c.pos.x; this.lastZ = c.pos.z; this.stuckT = 0;
    }
    inp.mx = mx; inp.mz = mz;
    return inp;
  }
  turn(yaw, pitch, dt) {
    const c = this.c, k = 1 - Math.exp(-this.d.turn * 1.6 * dt), max = 11 * dt;
    c.yaw += clamp(wrapAngle(yaw - c.yaw) * k, -max, max);
    c.pitch = clamp(c.pitch + clamp((pitch - c.pitch) * k, -max, max), -1.3, 1.3);
  }
  look(x, y, z, dt) {
    const c = this.c, ex = x - c.pos.x, ey = y - (c.pos.y + c.eyeY), ez = z - c.pos.z;
    this.turn(Math.atan2(-ex, -ez), Math.atan2(ey, Math.hypot(ex, ez)), dt);
  }
}
