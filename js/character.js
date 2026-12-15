import * as THREE from 'three';
import { EMOTE_DEF } from './emotes2.js';
import { FIN_DEF } from './finishers2.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { WEAPONS, makeWeaponMesh, wrapMaterial, attachCharm, attachAura } from './weapons.js';
import { wrapFor, skinTheme } from './catalog.js';
import { damp, rand } from './util.js';
import { resolveAvatar, buildAccessory } from './avatar.js';

export const RADIUS = 0.42, HEIGHT = 2.1;

const geos = {};
const rgeo = (k, w, h, d, r, s = 2) => (geos[k] ||= new RoundedBoxGeometry(w, h, d, s, r));
const mats = new Map();
function mat(c, o = {}) {
  const k = c + '|' + (o.metal ? 1 : 0) + '|' + (o.glow || 0);
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: o.metal ? 0.28 : 0.55, metalness: o.metal ? 0.7 : 0, emissive: o.glow || 0 }));
  return mats.get(k);
}
let faceMat = null;
function getFaceMat() {
  if (faceMat) return faceMat;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#111';
  g.beginPath(); g.ellipse(46, 50, 7, 12, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(82, 50, 7, 12, 0, 0, Math.PI * 2); g.fill();
  g.lineWidth = 7; g.lineCap = 'round'; g.strokeStyle = '#111';
  g.beginPath(); g.arc(64, 64, 30, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  faceMat = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  return faceMat;
}
const faceGeo = new THREE.PlaneGeometry(0.44, 0.44);
const decalGeo = new THREE.PlaneGeometry(0.76, 0.76);

const BLOB_GEO = new THREE.CircleGeometry(0.75, 20);
const BLOB_MAT = new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })(), transparent: true, opacity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
export class Character {
  constructor({ name, team, outfit, avatar, wrap, wraps, skins, charm, aura, isPlayer = false, loadout }) {
    this.name = name;
    this.team = team;
    this.outfit = outfit;
    this.av = avatar || resolveAvatar(null, outfit);
    this.colors = { skin: this.av.skinColor };
    this.wrap = wrap;
    this.wraps = wraps || {};
    this.skins = skins || {};
    this.charm = charm || null;
    this.aura = aura || null;
    this.emote = null;
    this.isPlayer = isPlayer;
    this.loadout = loadout;
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.radius = RADIUS; this.height = HEIGHT; this.curHeight = HEIGHT;
    this.yaw = 0; this.pitch = 0;
    this.health = 100; this.alive = true;
    this.slot = 0; this.prevSlot = 1;
    this.mags = {}; this.util = 0;
    this.cool = 0; this.reloadT = 0; this.switchT = 0; this.attackT = 0; this.meleeT = -1; this.healT = 0;
    this.burstLeft = 0; this.burstT = 0; this.spin = 0; this.boltT = 0; this.pumpT = 0;
    this.crouch = 0; this.slideT = 0; this.sprinting = false; this.ads = false; this.blindT = 0;
    this.walkPhase = 0; this.moveAmt = 0; this.sprintAmt = 0; this.kick = 0; this.air = 0; this.landT = 0; this.flinch = 0; this.swingDir = 1;
    this.t = Math.random() * 10;
    this.size = 1;
    this.stats = { kills: 0, deaths: 0, dmg: 0, shots: 0, hits: 0, heads: 0 };
    this.buildModel();
  }

  get weaponKey() { return this.loadout[this.slot]; }
  get weapon() { return WEAPONS[this.loadout[this.slot]]; }
  get eyeY() { return (this.slideT > 0 ? 1.05 : 1.82 - this.crouch * 0.55) * this.size; }

  buildModel() {
    const av = this.av, opt = av.skinOpt;
    const root = (this.root = new THREE.Group());
    const body = (this.body = new THREE.Group());
    root.add(body);
    const m = (geo, color, parent, x, y, z) => {
      const mesh = new THREE.Mesh(geo, typeof color === 'number' ? mat(color, opt) : color);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const pivot = (parent, x, y, z) => {
      const p = new THREE.Group();
      p.position.set(x, y, z);
      p.rotation.order = 'YXZ';
      parent.add(p);
      return p;
    };
    this.upper = pivot(body, 0, 0.8, 0);
    this.torso = m(rgeo('torso', 0.8, 0.8, 0.4, 0.05), av.shirtMat, this.upper, 0, 0.4, 0);
    if (av.decalMat) { const d = new THREE.Mesh(decalGeo, av.decalMat); d.position.set(0, 0, -0.202); d.rotation.y = Math.PI; this.torso.add(d); }
    this.headPivot = pivot(this.upper, 0, 0.8, 0);
    this.head = m(rgeo('head', 0.5, 0.5, 0.5, 0.15, 3), av.skinColor, this.headPivot, 0, 0.27, 0);
    const face = new THREE.Mesh(faceGeo, av.faceMat || getFaceMat());
    face.position.set(0, 0, -0.252);
    face.rotation.y = Math.PI;
    this.head.add(face);
    const limb = rgeo('limb', 0.4, 0.8, 0.4, 0.05);
    this.armR = pivot(this.upper, 0.6, 0.72, 0);
    this.armL = pivot(this.upper, -0.6, 0.72, 0);
    this.legR = pivot(body, 0.2, 0.8, 0);
    this.legL = pivot(body, -0.2, 0.8, 0);
    this.armRMesh = m(limb, av.armMat, this.armR, 0, -0.32, 0);
    this.armLMesh = m(limb, av.armMat, this.armL, 0, -0.32, 0);
    this.legRMesh = m(limb, av.pantsMat, this.legR, 0, -0.4, 0);
    this.legLMesh = m(limb, av.pantsMat, this.legL, 0, -0.4, 0);
    for (const id of av.acc) {
      const a = buildAccessory(id);
      if (a) (a.slot === 'head' ? this.head : this.torso).add(a.mesh);
    }
    this.hand = new THREE.Group();
    this.hand.position.set(0, -0.7, -0.02);
    this.armR.add(this.hand);
    this.buildGuns();
    this.parts = [this.torso, this.head, this.armRMesh, this.armLMesh, this.legRMesh, this.legLMesh];
    this.showWeapon();
  }

  buildGuns() {
    this.guns = {}; this.guns2 = {};
    for (const k of this.loadout) {
      const g = makeWeaponMesh(k, { material: wrapMaterial(wrapFor(k, this.wraps, this.wrap)), skin: skinTheme(this.skins, k), shadow: true });
      if (this.charm && /gun|rocket|melee/.test(WEAPONS[k].type)) attachCharm(g, this.charm);
      if (this.aura) attachAura(g, this.aura);
      g.rotation.x = -Math.PI / 2;
      g.scale.setScalar(1.25);
      g.visible = false;
      this.hand.add(g);
      this.guns[k] = g;
      if (WEAPONS[k].dual) {
        // daggers / fists: the left hand holds one too
        if (!this.handL) { this.handL = new THREE.Group(); this.handL.position.set(0, -0.7, -0.02); this.armL.add(this.handL); }
        const g2 = makeWeaponMesh(k, { material: wrapMaterial(wrapFor(k, this.wraps, this.wrap)), skin: skinTheme(this.skins, k), shadow: true });
        if (this.aura) attachAura(g2, this.aura);
        g2.rotation.x = -Math.PI / 2; g2.scale.setScalar(1.25); g2.visible = false;
        this.handL.add(g2); this.guns2[k] = g2;
      }
    }
  }
  // swap weapons between rounds
  setLoadout(l) {
    for (const k in this.guns) this.hand.remove(this.guns[k]);
    for (const k in this.guns2 || {}) this.handL.remove(this.guns2[k]);
    this.loadout = [...l];
    this.buildGuns();
    this.mags = {};
    for (const k of this.loadout) if (WEAPONS[k].mag) this.mags[k] = WEAPONS[k].mag;
    this.util = WEAPONS[this.loadout[3]].count || 0;
    this.slot = 0; this.prevSlot = 1; this.switchT = 0; this.reloadT = 0;
    this.showWeapon();
  }

  // real shadows (High) or a soft blob under the feet (Medium/Low)
  setShadow(on) {
    this.root.traverse((o) => { if (o.isMesh && o !== this.blob) o.castShadow = on; });
    if (!this.blob) { this.blob = new THREE.Mesh(BLOB_GEO, BLOB_MAT.clone()); this.blob.rotation.x = -Math.PI / 2; this.blob.renderOrder = 1; this.root.add(this.blob); }
    this.blob.visible = !on;
  }
  showWeapon() { for (const k in this.guns) this.guns[k].visible = k === this.weaponKey; for (const k in this.guns2 || {}) this.guns2[k].visible = k === this.weaponKey; }

  muzzleWorld(out) {
    const g = this.guns[this.weaponKey];
    g.updateWorldMatrix(true, false);
    return out.copy(g.userData.muzzle).applyMatrix4(g.matrixWorld);
  }

  resetForRound(sp) {
    this.pos.set(sp.x, sp.y || 0, sp.z);
    this.vel.set(0, 0, 0);
    this.yaw = sp.yaw; this.pitch = 0;
    this.health = 100; this.alive = true;
    for (const k of this.loadout) if (WEAPONS[k].mag) this.mags[k] = WEAPONS[k].mag;
    this.util = WEAPONS[this.loadout[3]].count || 0;
    this.slot = 0; this.prevSlot = 1;
    this.cool = 0; this.reloadT = 0; this.switchT = 0; this.attackT = 0; this.meleeT = -1; this.healT = 0;
    this.burstLeft = 0; this.spin = 0; this.boltT = 0; this.pumpT = 0; this.blindT = 0;
    this.crouch = 0; this.slideT = 0; this.ads = false; this.kick = 0; this.flinch = 0;
    this.onGround = true;
    this.dying = null; this.root.rotation.x = 0; this.root.rotation.z = 0; this.hipYaw = 0;
    this.root.visible = !this.isPlayer;
    this.showWeapon();
  }
  // fall over when eliminated (then break apart, Roblox style)
  startDeath(forward) { this.dying = { t: 0, dir: forward ? -1 : 1, side: Math.random() < 0.5 ? -1 : 1 }; }

  headBox() {
    const k = this.size, y = this.pos.y + (this.slideT > 0 ? 1.18 : 1.87 - this.crouch * 0.5) * k, h = 0.3 * k;
    return { minX: this.pos.x - h, maxX: this.pos.x + h, minY: y - h, maxY: y + h, minZ: this.pos.z - h, maxZ: this.pos.z + h };
  }
  bodyBox() {
    const k = this.size, top = (this.slideT > 0 ? 0.9 : 1.6 - this.crouch * 0.5) * k, w = 0.46 * k;
    return { minX: this.pos.x - w, maxX: this.pos.x + w, minY: this.pos.y, maxY: this.pos.y + top, minZ: this.pos.z - w, maxZ: this.pos.z + w };
  }

  // procedural animation: walk/strafe/sprint cycles, leaning, landing, recoil, reload, swings
  animate(dt) {
    this.t += dt;
    if (this.dying) {
      const d = this.dying, k = Math.min(1, (d.t += dt) / 0.5), e = k * k * (3 - 2 * k);
      this.root.position.copy(this.pos);
      this.root.rotation.y = this.yaw;
      this.root.rotation.x = d.dir * e * 1.45;
      this.root.rotation.z = d.side * e * 0.25;
      this.armR.rotation.x = damp(this.armR.rotation.x, -d.dir * 2.4, 8, dt); this.armL.rotation.x = damp(this.armL.rotation.x, -d.dir * 2.2, 8, dt);
      this.armR.rotation.z = damp(this.armR.rotation.z, 0.5, 8, dt); this.armL.rotation.z = damp(this.armL.rotation.z, -0.5, 8, dt);
      this.legR.rotation.x = damp(this.legR.rotation.x, 0.25, 8, dt); this.legL.rotation.x = damp(this.legL.rotation.x, -0.2, 8, dt);
      this.headPivot.rotation.x = damp(this.headPivot.rotation.x, d.dir * 0.4, 8, dt);
      return;
    }
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const vf = -this.vel.x * sy - this.vel.z * cy, vr = this.vel.x * cy - this.vel.z * sy;
    const hs = Math.hypot(this.vel.x, this.vel.z);
    const ground = this.onGround && this.slideT <= 0;
    this.moveAmt = damp(this.moveAmt, ground ? Math.min(1, hs / 7) : 0, 10, dt);
    this.sprintAmt = damp(this.sprintAmt, this.sprinting && hs > 6 ? 1 : 0, 8, dt);
    this.air = damp(this.air, this.onGround ? 0 : 1, 10, dt);
    this.landT = damp(this.landT, 0, 9, dt);
    this.flinch = damp(this.flinch, 0, 10, dt);
    this.kick = damp(this.kick, 0, 14, dt);
    this.walkPhase += hs * dt * 1.5;
    const ph = this.walkPhase, s = Math.sin(ph), mv = this.moveAmt;
    const fwdK = hs > 0.5 ? Math.abs(vf) / hs : 1, sideK = hs > 0.5 ? vr / hs : 0;
    const amp = 0.8 * mv * (1 + 0.4 * this.sprintAmt);
    const slide = this.slideT > 0 ? 1 : 0;

    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;
    // strafing: hips turn toward where you run, upper body keeps aiming
    const moveAng = hs > 1.5 && ground ? Math.atan2(vr, Math.abs(vf) + 0.001) * (vf >= 0 ? 1 : -1) : 0;
    this.hipYaw = damp(this.hipYaw || 0, Math.max(-0.75, Math.min(0.75, -moveAng * 0.7)), 10, dt);
    // body bob, lean and landing squash
    const bob = -Math.abs(Math.cos(ph)) * 0.07 * mv + Math.sin(this.t * 2.1) * 0.012 * (1 - mv);
    this.body.position.y = damp(this.body.position.y, bob - slide * 0.42 - this.crouch * 0.38 - this.landT * 0.18, 18, dt);
    this.body.position.z = damp(this.body.position.z, slide * 0.3, 14, dt);
    this.body.rotation.x = damp(this.body.rotation.x, slide * 0.75 + (vf / 7) * 0.06 * mv + this.sprintAmt * 0.12 - this.flinch * 0.25, 10, dt);
    this.body.rotation.z = damp(this.body.rotation.z, -(vr / 7) * 0.09 * mv, 8, dt);
    this.body.rotation.y = this.emote ? this.body.rotation.y : this.hipYaw;
    this.upper.rotation.y = damp(this.upper.rotation.y, s * 0.08 * mv + this.flinch * 0.3 * this.swingDir - this.hipYaw, 12, dt);
    this.upper.rotation.x = damp(this.upper.rotation.x, this.pitch * 0.12, 12, dt);
    this.torso.scale.y = 1 + Math.sin(this.t * 2.1) * 0.012;
    // legs
    const crouchLeg = this.crouch * 0.6 + this.landT * 0.4;
    const lp = s * amp * fwdK, lr = s * amp * 0.45 * sideK;
    const rising = this.vel.y > 1 ? 1 : 0, falling = this.vel.y < -3 ? 1 : 0;
    const airR = this.air * (rising ? 0.95 : falling ? 0.25 : 0.55), airL = this.air * (rising ? -0.55 : falling ? -0.1 : -0.3);
    this.legR.rotation.x = damp(this.legR.rotation.x, lp + airR - crouchLeg + slide * -1.1, 16, dt);
    this.legL.rotation.x = damp(this.legL.rotation.x, -lp + airL + crouchLeg * 0.6 + slide * -1.3, 16, dt);
    this.legR.rotation.z = damp(this.legR.rotation.z, lr + this.air * 0.08, 20, dt);
    this.legL.rotation.z = damp(this.legL.rotation.z, -lr - this.air * 0.08, 20, dt);
    this.headPivot.rotation.x = damp(this.headPivot.rotation.x, this.pitch * 0.5 - this.flinch * 0.45, 15, dt);
    this.headPivot.rotation.y = damp(this.headPivot.rotation.y, -this.upper.rotation.y * 0.8, 15, dt);

    // arms
    const w = this.weapon;
    let rx, ry, rz = 0, lx, ly, lz = 0, hz = 0;
    const aim = Math.PI / 2 + this.pitch * 0.88 - slide * 0.7;
    const sp = this.sprintAmt * (this.ads ? 0 : 1);
    if (w.type === 'gun' || w.type === 'rocket') {
      const one = w.hands === 'one';
      rx = aim + this.kick - sp * 0.75; ry = 0.12 + sp * 0.35;
      lx = aim - 0.05 + this.kick * 0.6 - sp * 0.7; ly = one ? -0.42 : w.hands === 'two' ? -0.62 : -0.5;
      if (w.hands === 'shoulder') { rx = aim + 0.1 + this.kick; lx = aim - 0.1; ly = -0.55; }
      if (this.reloadT > 0) {
        const p = 1 - this.reloadT / w.reload, k = Math.sin(p * Math.PI);
        rx -= k * 0.45; hz = k * 0.6;
        lx -= k * (0.9 + Math.sin(p * Math.PI * 4) * 0.12); ly += k * 0.45;
      }
      if (this.pumpT > 0 || this.boltT > 0) { const k = Math.sin(Math.max(this.pumpT, this.boltT) * Math.PI); lx -= k * 0.25; ly += k * 0.1; }
    } else if (w.type === 'melee') {
      rx = 0.45 + s * 0.35 * mv + this.air * 0.3; ry = 0.05;
      lx = -s * 0.6 * mv + this.air * 0.5; ly = 0; lz = -0.08 - this.air * 0.2;
      if (w.dual) { lx = rx; ly = -0.05; lz = 0; }
      if (this.attackT > 0) {
        const p = 1 - this.attackT / w.swing;
        const e = p < 0.3 ? p / 0.3 : 1 - (p - 0.3) / 0.7;
        if (w.dual && this.swingDir < 0) { lx = 0.5 + e * 2.1; ly = -0.2 + p * 0.4; }
        else {
          rx = 0.5 + e * 2.3;
          ry = this.swingDir * (-0.6 + p * 1.2);
          rz = this.swingDir * e * 0.4;
        }
      }
    } else if (w.type === 'heal') {
      rx = 1.2; ry = -0.45; lx = 1.0; ly = 0.4;
      if (this.healT > 0) { const k = Math.sin((1 - this.healT / w.use) * Math.PI); rx += k * 0.3; lx += k * 0.4; }
    } else {
      rx = this.attackT > 0 ? 2.8 - (1 - this.attackT / 0.3) * 2.3 : 0.9 + this.pitch * 0.4 + s * 0.2 * mv; ry = 0.1;
      lx = -s * 0.5 * mv + 0.3; ly = -0.2;
    }
    if (this.switchT > 0) { const k = this.switchT / w.draw; rx -= k * 1.1; lx -= k * 0.6; }
    this.armR.rotation.x = damp(this.armR.rotation.x, rx, 22, dt);
    this.armR.rotation.y = damp(this.armR.rotation.y, ry, 22, dt);
    this.armR.rotation.z = damp(this.armR.rotation.z, rz, 22, dt);
    this.armL.rotation.x = damp(this.armL.rotation.x, lx, 18, dt);
    this.armL.rotation.y = damp(this.armL.rotation.y, ly, 18, dt);
    this.armL.rotation.z = damp(this.armL.rotation.z, lz, 18, dt);
    this.hand.rotation.z = damp(this.hand.rotation.z, hz, 14, dt);
    const g = this.guns[this.weaponKey];
    if (g && g.userData.subs.barrels) g.userData.subs.barrels.rotation.z += this.spin * dt * 30;
    if (this.emote) this.emotePose(dt);
    else if (this._emoHid) { this._emoHid = false; this._ep = null; this._epId = null; this.showWeapon(); this.body.rotation.set(0, 0, 0); this.body.rotation.order = 'XYZ'; this.body.position.set(0, 0, 0); this.legR.rotation.z = this.legL.rotation.z = this.headPivot.rotation.z = 0; }
  }
  // emotes: full-body poses driven by time (t)
  emotePose(dt) {
    const e = this.emote, t = (e.t += dt), id = e.id, S = Math.sin, PI = Math.PI;
    if (!this._emoHid) { this._emoHid = true; for (const k in this.guns) this.guns[k].visible = false; for (const k in this.guns2 || {}) this.guns2[k].visible = false; }
    let rR = [0, 0, 0], rL = [0, 0, 0], lR = 0, lL = 0, by = 0, bry = 0, brx = 0, brz = 0, hx = 0, hy = 0, bx = 0;
    let lRz = 0, lLz = 0, bz = 0, hz = 0, ux = 0, flags = '';
    const def = EMOTE_DEF[id];
    if (def) {
      const o = { rR, rL, lR, lL, lRz, lLz, by, bx, bz, bry, brx, brz, ux, hx, hy, hz };
      def.fn(t * def.sp, o);
      ({ rR, rL, lR, lL, lRz, lLz, by, bx, bz, bry, brx, brz, ux, hx, hy, hz } = o);
      flags = def.flags;
    }
    switch (id) {
      case 'em_wave': rR = [0, 0, 2.7 + S(t * 9) * 0.35]; rL = [0.1, 0, -0.1]; hy = 0.2; break;
      case 'em_crown': rR = [0.3, 0, 2.5 + S(t * 6) * 0.25]; rL = [0.9, 0, -0.5]; hx = -0.15; by = 0.03 * S(t * 6); brx = -0.05; break;
      case 'em_dance': { const b = S(t * 8); rR = [b * 1.2 + 1, 0, 0.5]; rL = [-b * 1.2 + 1, 0, -0.5]; lR = b * 0.4; lL = -b * 0.4; by = Math.abs(b) * 0.12; bry = S(t * 4) * 0.4; hy = S(t * 4) * 0.3; break; }
      case 'em_flex': { const p = 0.1 * S(t * 7); rR = [0, -1.2, 1.7 + p]; rL = [0, 1.2, -1.7 - p]; by = -0.05; brx = -0.08; break; }
      case 'em_laugh': { const b = S(t * 14); rR = [0.7, 0, 0.2]; rL = [0.7, 0, -0.2]; brx = 0.2 + b * 0.08; hx = -0.3 + b * 0.1; break; }
      case 'em_spin': rR = [0, 0, 1.5]; rL = [0, 0, -1.5]; bry = t * 12; by = 0.05; break;
      case 'em_sit': rR = [0.5, 0, 0.1]; rL = [0.5, 0, -0.1]; lR = -1.55; lL = -1.55; by = -0.78; break;
      case 'em_salute': rR = [2.3, -0.4, 0.9]; rL = [0, 0, -0.05]; hx = -0.05; break;
      case 'em_clap': { const c = Math.abs(S(t * 9)); rR = [1.45, 0.5 - c * 0.5, 0]; rL = [1.45, -0.5 + c * 0.5, 0]; break; }
      case 'em_robot': { const st = Math.floor(t * 3) % 4; rR = [st % 2 ? 1.57 : 0, 0, st > 1 ? 0.3 : 0]; rL = [st % 2 ? 0 : 1.57, 0, st > 1 ? -0.3 : 0]; hy = [0.6, 0, -0.6, 0][st]; break; }
      case 'em_shuffle': { const b = S(t * 10); rR = [0.2, 0, 0.6 + b * 0.5]; rL = [0.2, 0, -0.6 + b * 0.5]; bx = b * 0.12; brz = -b * 0.1; lR = b * 0.3; lL = -b * 0.3; by = Math.abs(S(t * 20)) * 0.06; break; }
      case 'em_backflip': { const p = Math.min(1, (t % 1.6) / 0.9); rR = [0, 0, 2.6]; rL = [0, 0, -2.6]; by = S(p * PI) * 1.6; brx = -p * PI * 2; lR = lL = -S(p * PI) * 1.2; break; }
    }
    // emote pose has its own smoothed state, written straight onto the rig (so walking/aiming code can't weaken it)
    if (this._epId !== id) {
      // new emote: start smoothing fresh, and unwind big spin angles from the last one
      this._epId = id; this._ep = null;
      const w = (a) => Math.atan2(Math.sin(a), Math.cos(a)), r = this.body.rotation;
      r.set(w(r.x), w(r.y), w(r.z));
    }
    const ep = this._ep || (this._ep = new Map());
    const d = (o, k, v, sp = 16) => { let m = ep.get(o); if (!m) { m = {}; ep.set(o, m); } const cur = k in m ? m[k] : o[k]; o[k] = m[k] = damp(cur, v, sp, dt); };
    d(this.armR.rotation, 'x', rR[0]); d(this.armR.rotation, 'y', rR[1]); d(this.armR.rotation, 'z', rR[2]);
    d(this.armL.rotation, 'x', rL[0]); d(this.armL.rotation, 'y', rL[1]); d(this.armL.rotation, 'z', rL[2]);
    d(this.legR.rotation, 'x', lR); d(this.legL.rotation, 'x', lL); d(this.legR.rotation, 'z', lRz); d(this.legL.rotation, 'z', lLz);
    d(this.body.position, 'y', by, 20); d(this.body.position, 'x', bx, 20); d(this.body.position, 'z', bz, 20);
    this.body.rotation.order = flags.includes('s') && flags.includes('f') ? 'YXZ' : 'XYZ';
    if (id === 'em_spin' || id === 'em_backflip') { this.body.rotation.y = id === 'em_spin' ? bry : 0; this.body.rotation.x = brx; }
    else {
      if (flags.includes('s')) this.body.rotation.y = bry; else d(this.body.rotation, 'y', bry, 10);
      if (flags.includes('f')) this.body.rotation.x = brx; else d(this.body.rotation, 'x', brx, 10);
    }
    if (flags.includes('r')) this.body.rotation.z = brz; else d(this.body.rotation, 'z', brz, 10);
    d(this.upper.rotation, 'x', ux, 12); this.upper.rotation.y = damp(this.upper.rotation.y, 0, 12, dt);
    d(this.headPivot.rotation, 'x', hx, 10); d(this.headPivot.rotation, 'y', hy, 10); d(this.headPivot.rotation, 'z', hz, 10);
  }
}

// finisher materials (what the body turns into when you get eliminated with a finisher)
const FIN_MATS = {
  fin_gold: () => new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 1, roughness: 0.22 }),
  fin_ice: () => new THREE.MeshStandardMaterial({ color: 0xbfefff, transparent: true, opacity: 0.75, roughness: 0.05, emissive: 0x1d4f6e }),
  fin_ascend: () => new THREE.MeshStandardMaterial({ color: 0xfff6d0, emissive: 0xffe9a0, emissiveIntensity: 1.2, transparent: true, opacity: 0.85 }),
  fin_ghost: () => new THREE.MeshStandardMaterial({ color: 0xd8f0ff, emissive: 0x6fb8ff, emissiveIntensity: 0.6, transparent: true, opacity: 0.45, depthWrite: false }),
  fin_lightning: () => new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 }),
  fin_pixel: () => new THREE.MeshStandardMaterial({ color: 0x55ffcc, emissive: 0x119966, roughness: 0.6, flatShading: true }),
};
// generated finishers: one shared material per finisher
const genMats = {};
function genFinMat(id) {
  if (genMats[id]) return genMats[id];
  const d = FIN_DEF[id], c = d.color, g = d.glow;
  const P = {
    glass: { color: c, transparent: true, opacity: 0.72, roughness: 0.05, metalness: 0.1, emissive: g, emissiveIntensity: 0.8 },
    gloss: { color: c, roughness: 0.12, metalness: 0.3, emissive: g },
    metal: { color: c, roughness: 0.25, metalness: 1 },
    chrome: { color: c, roughness: 0.04, metalness: 1 },
    neon: { color: c, emissive: g, emissiveIntensity: 1.4, roughness: 0.5 },
    goo: { color: c, emissive: g, emissiveIntensity: 0.9, transparent: true, opacity: 0.8, roughness: 0.2 },
    ghost: { color: c, emissive: 0x2a1060, emissiveIntensity: 0.6, transparent: true, opacity: 0.55, depthWrite: false },
    toon: { color: c, roughness: 0.85 },
    flat: { color: c, emissive: g, emissiveIntensity: 1, flatShading: true, roughness: 0.6 },
  }[d.kind];
  return (genMats[id] = new THREE.MeshStandardMaterial(P));
}
const OLD_STYLE = { fin_pixel: 'pixel', fin_ascend: 'ascend', fin_ghost: 'haunt', fin_gold: 'gold', fin_ice: 'shatter' };
// Roblox-style "break apart" when a character is eliminated
export class Debris {
  constructor(scene) { this.scene = scene; this.items = []; }
  burst(c, dir, fin) {
    c.root.updateMatrixWorld(true);
    const list = [...c.parts, c.guns[c.weaponKey]];
    const gen = FIN_DEF[fin];
    const mat = gen ? genFinMat(fin) : FIN_MATS[fin] ? FIN_MATS[fin]() : null;
    const style = gen ? gen.motion : OLD_STYLE[fin] || '';
    const cx = c.pos.x, cz = c.pos.z, cy = c.pos.y + 1.1;
    for (const p of list) {
      if (!p) continue;
      const m = p.clone();
      p.matrixWorld.decompose(m.position, m.quaternion, m.scale);
      m.traverse((o) => { o.castShadow = true; if (mat && o.isMesh) o.material = mat; });
      this.scene.add(m);
      let v = new THREE.Vector3(dir.x * rand(3, 7) + rand(-2.5, 2.5), rand(2.5, 6.5), dir.z * rand(3, 7) + rand(-2.5, 2.5));
      let av = new THREE.Vector3(rand(-9, 9), rand(-9, 9), rand(-9, 9)), grav = 26;
      const it = { m, v, av, grav, fin, style, life: 0, half: p === c.head ? 0.25 : 0.2, s0: m.scale.x, floor: c.pos.y, rest: 0.35, cx, cz, cy, ph: rand(0, 6) };
      switch (style) {
        case 'gold': case 'statue': v.multiplyScalar(0.25); v.y = 1; av.multiplyScalar(0.15); break;
        case 'shatter': v.multiplyScalar(1.7); av.multiplyScalar(1.5); break;
        case 'ascend': case 'haunt': v.set(rand(-0.4, 0.4), rand(1.2, 2.2), rand(-0.4, 0.4)); av.multiplyScalar(0.08); it.grav = style === 'haunt' ? -0.5 : -1.2; break;
        case 'pixel': v.multiplyScalar(0.4); av.set(0, 0, 0); it.grav = 6; break;
        case 'boom': v.multiplyScalar(2.4); v.y += 5; av.multiplyScalar(2); break;
        case 'tornado': it.a = Math.atan2(m.position.z - cz, m.position.x - cx); it.r = Math.hypot(m.position.x - cx, m.position.z - cz) + 0.3; av.multiplyScalar(0.6); break;
        case 'implode': v.multiplyScalar(0.35); av.multiplyScalar(0.5); it.grav = 0; break;
        case 'melt': v.multiplyScalar(0.12); v.y = 0; av.multiplyScalar(0.1); it.rest = 0; break;
        case 'balloon': v.set(rand(-0.5, 0.5), rand(1.4, 2.6), rand(-0.5, 0.5)); av.multiplyScalar(0.08); it.grav = -0.6; break;
        case 'rocket': v.set(rand(-1, 1), rand(9, 15), rand(-1, 1)); av.multiplyScalar(0.3); it.grav = -14; break;
        case 'bounce': v.multiplyScalar(1.3); v.y += 4; it.rest = 0.88; break;
      }
      it.grav = style === 'ascend' || style === 'haunt' || style === 'implode' || style === 'balloon' || style === 'rocket' || style === 'pixel' ? it.grav : grav;
      this.items.push(it);
    }
  }
  _kill(i) { this.scene.remove(this.items[i].m); this.items.splice(i, 1); }
  update(dt) {
    const e = new THREE.Euler(), q = new THREE.Quaternion();
    // shrink + remove after `from` seconds, over `len` seconds; returns true if removed
    const fade = (it, i, from, len, step) => {
      if (it.life <= from) return false;
      let k = Math.max(0, 1 - (it.life - from) / len);
      if (step) k = Math.floor(k * 6) / 6;
      it.m.scale.setScalar(it.s0 * k);
      if (k <= 0) { this._kill(i); return true; }
      return false;
    };
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i], m = it.m;
      it.life += dt;
      e.set(it.av.x * dt, it.av.y * dt, it.av.z * dt);
      m.quaternion.multiply(q.setFromEuler(e));
      const st = it.style;
      if (st === 'tornado') {
        it.a += (5 + it.life * 5) * dt; it.r += 0.7 * dt;
        m.position.set(it.cx + Math.cos(it.a) * it.r, m.position.y + (0.8 + it.life * 1.5) * dt, it.cz + Math.sin(it.a) * it.r);
        fade(it, i, 1.9, 0.7);
        continue;
      }
      if (st === 'implode' && it.life > 0.3) {
        const k = 1 - Math.exp(-7 * dt);
        m.position.x += (it.cx - m.position.x) * k; m.position.y += (it.cy - m.position.y) * k; m.position.z += (it.cz - m.position.z) * k;
        it.av.multiplyScalar(1 + 3 * dt);
        fade(it, i, 0.45, 0.4);
        continue;
      }
      it.v.y -= it.grav * dt;
      if (st === 'balloon') { m.position.x += Math.sin(it.life * 4 + it.ph) * 0.6 * dt; m.position.z += Math.cos(it.life * 3 + it.ph) * 0.6 * dt; }
      if (st === 'statue' && it.life > 2) { m.position.y -= 0.9 * dt; if (it.life > 3.6) { this._kill(i); continue; } it.v.set(0, 0, 0); continue; }
      m.position.addScaledVector(it.v, dt);
      if (st !== 'rocket' && st !== 'balloon' && m.position.y < it.floor + it.half) {
        m.position.y = it.floor + it.half;
        it.v.y = Math.abs(it.v.y) > 1.5 ? -it.v.y * it.rest : 0;
        const f = st === 'bounce' ? 0.96 : 0.75;
        it.v.x *= f; it.v.z *= f; if (st !== 'bounce') it.av.multiplyScalar(0.7);
      }
      if (st === 'melt' && it.life > 0.45) {
        const sy = Math.max(0.06, 1 - (it.life - 0.45) / 1.1), wide = 1 + (1 - sy) * 0.9;
        m.scale.set(it.s0 * wide, it.s0 * sy, it.s0 * wide); it.av.set(0, 0, 0);
        if (it.life > 3) { const k = Math.max(0, 1 - (it.life - 3) / 0.6); m.scale.multiplyScalar(Math.max(0.001, k)); if (k <= 0) { this._kill(i); } }
        continue;
      }
      if (st === 'pixel' && it.life > 0.25) { if (fade(it, i, 0.25, 0.7, true)) continue; continue; }
      if ((st === 'ascend' || st === 'haunt') && fade(it, i, 1.6, 1.2)) continue;
      if (st === 'balloon' && fade(it, i, 2.6, 0.8)) continue;
      if (st === 'rocket' && fade(it, i, 1.2, 0.4)) continue;
      if (st === 'shatter' && fade(it, i, 1.4, 0.5)) continue;
      if (st === 'bounce' && fade(it, i, 3.2, 0.5)) continue;
      fade(it, i, 4, 0.6);
    }
  }
  clear() { for (const it of this.items) this.scene.remove(it.m); this.items.length = 0; }
}
