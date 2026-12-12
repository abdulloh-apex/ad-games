import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { WEAPONS, makeWeaponMesh } from './weapons.js';
import { damp, rand } from './util.js';

export const RADIUS = 0.42, HEIGHT = 2.1;

const geos = {};
const rgeo = (k, w, h, d, r, s = 2) => (geos[k] ||= new RoundedBoxGeometry(w, h, d, s, r));
const mats = new Map();
const mat = (c) => {
  if (!mats.has(c)) mats.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0 }));
  return mats.get(c);
};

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

export class Character {
  constructor({ name, team, colors, isPlayer = false, loadout }) {
    this.name = name;
    this.team = team;
    this.colors = colors;
    this.isPlayer = isPlayer;
    this.loadout = loadout || ['rifle', 'pistol', 'knife', 'grenade'];
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.radius = RADIUS;
    this.height = HEIGHT;
    this.curHeight = HEIGHT;
    this.yaw = 0; this.pitch = 0;
    this.health = 100; this.alive = true;
    this.slot = 0; this.prevSlot = 1;
    this.mags = {};
    this.grenades = 2;
    this.cool = 0; this.reloadT = 0; this.switchT = 0; this.attackT = 0; this.meleeT = -1;
    this.crouch = 0; this.slideT = 0; this.sprinting = false; this.ads = false;
    this.walkPhase = 0; this.moveAmt = 0; this.kick = 0; this.air = 0;
    this.stats = { kills: 0, deaths: 0, dmg: 0, shots: 0, hits: 0, heads: 0 };
    this.buildModel();
  }

  get weaponKey() { return this.loadout[this.slot]; }
  get weapon() { return WEAPONS[this.loadout[this.slot]]; }
  get eyeY() { return this.slideT > 0 ? 1.05 : 1.82 - this.crouch * 0.55; }

  buildModel() {
    const { skin, shirt, pants } = this.colors;
    const root = (this.root = new THREE.Group());
    const body = (this.body = new THREE.Group());
    root.add(body);
    const m = (geo, color, parent, x, y, z) => {
      const mesh = new THREE.Mesh(geo, mat(color));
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
    this.torso = m(rgeo('torso', 0.8, 0.8, 0.4, 0.05), shirt, body, 0, 1.2, 0);
    this.headPivot = pivot(body, 0, 1.6, 0);
    this.head = m(rgeo('head', 0.5, 0.5, 0.5, 0.15, 3), skin, this.headPivot, 0, 0.27, 0);
    const face = new THREE.Mesh(faceGeo, getFaceMat());
    face.position.set(0, 0, -0.252);
    face.rotation.y = Math.PI;
    this.head.add(face);
    const limb = rgeo('limb', 0.4, 0.8, 0.4, 0.05);
    this.armR = pivot(body, 0.6, 1.52, 0);
    this.armL = pivot(body, -0.6, 1.52, 0);
    this.legR = pivot(body, 0.2, 0.8, 0);
    this.legL = pivot(body, -0.2, 0.8, 0);
    this.armRMesh = m(limb, skin, this.armR, 0, -0.32, 0);
    this.armLMesh = m(limb, skin, this.armL, 0, -0.32, 0);
    this.legRMesh = m(limb, pants, this.legR, 0, -0.4, 0);
    this.legLMesh = m(limb, pants, this.legL, 0, -0.4, 0);
    // weapons held in right hand
    this.hand = new THREE.Group();
    this.hand.position.set(0, -0.7, -0.02);
    this.armR.add(this.hand);
    this.guns = {};
    for (const k of this.loadout) {
      const g = makeWeaponMesh(k);
      g.rotation.x = -Math.PI / 2;
      g.scale.setScalar(1.25);
      g.castShadow = true;
      g.visible = false;
      this.hand.add(g);
      this.guns[k] = g;
    }
    this.parts = [this.torso, this.head, this.armRMesh, this.armLMesh, this.legRMesh, this.legLMesh];
    this.showWeapon();
  }

  showWeapon() {
    for (const k in this.guns) this.guns[k].visible = k === this.weaponKey;
  }

  muzzleWorld(out) {
    const g = this.guns[this.weaponKey];
    g.updateWorldMatrix(true, false);
    return out.copy(g.userData.muzzle).applyMatrix4(g.matrixWorld);
  }

  resetForRound(sp) {
    this.pos.set(sp.x, 0, sp.z);
    this.vel.set(0, 0, 0);
    this.yaw = sp.yaw; this.pitch = 0;
    this.health = 100; this.alive = true;
    for (const k of this.loadout) if (WEAPONS[k].mag) this.mags[k] = WEAPONS[k].mag;
    this.grenades = WEAPONS.grenade.count;
    this.slot = 0; this.prevSlot = 1;
    this.cool = 0; this.reloadT = 0; this.switchT = 0; this.attackT = 0; this.meleeT = -1;
    this.crouch = 0; this.slideT = 0; this.ads = false; this.kick = 0;
    this.onGround = true;
    this.root.visible = !this.isPlayer;
    this.showWeapon();
  }

  // hitboxes (axis aligned, good enough for blocky characters)
  headBox() {
    const y = this.pos.y + (this.slideT > 0 ? 1.18 : 1.87 - this.crouch * 0.5);
    return { minX: this.pos.x - 0.3, maxX: this.pos.x + 0.3, minY: y - 0.3, maxY: y + 0.3, minZ: this.pos.z - 0.3, maxZ: this.pos.z + 0.3 };
  }
  bodyBox() {
    const top = this.slideT > 0 ? 0.9 : 1.6 - this.crouch * 0.5;
    return { minX: this.pos.x - 0.46, maxX: this.pos.x + 0.46, minY: this.pos.y, maxY: this.pos.y + top, minZ: this.pos.z - 0.46, maxZ: this.pos.z + 0.46 };
  }

  animate(dt) {
    const hs = Math.hypot(this.vel.x, this.vel.z);
    this.moveAmt = damp(this.moveAmt, this.onGround && this.slideT <= 0 ? Math.min(1, hs / 7) : 0, 12, dt);
    this.walkPhase += hs * dt * 1.55;
    this.air = damp(this.air, this.onGround ? 0 : 1, 12, dt);
    const sw = Math.sin(this.walkPhase) * 0.85 * this.moveAmt;
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;
    const slide = this.slideT > 0 ? 1 : 0;
    this.body.rotation.x = damp(this.body.rotation.x, slide * 0.75, 14, dt);
    this.body.position.y = damp(this.body.position.y, -slide * 0.42 - this.crouch * 0.38, 14, dt);
    this.body.position.z = damp(this.body.position.z, slide * 0.3, 14, dt);
    const crouchLeg = this.crouch * 0.6;
    this.legR.rotation.x = damp(this.legR.rotation.x, sw + this.air * 0.45 - crouchLeg + slide * -1.1, 18, dt);
    this.legL.rotation.x = damp(this.legL.rotation.x, -sw - this.air * 0.3 + crouchLeg + slide * -1.3, 18, dt);
    this.headPivot.rotation.x = damp(this.headPivot.rotation.x, this.pitch * 0.55, 15, dt);
    this.kick = damp(this.kick, 0, 14, dt);

    const w = this.weapon;
    let rx, ry, lx, ly, lz = 0;
    const aim = Math.PI / 2 + this.pitch - slide * 0.7;
    if (w.type === 'gun') {
      rx = aim + this.kick; ry = 0.12;
      lx = aim - 0.05 + this.kick; ly = w.key === 'rifle' ? -0.62 : -0.42;
      if (this.reloadT > 0) {
        const p = 1 - this.reloadT / w.reload, s = Math.sin(p * Math.PI);
        rx -= s * 0.7; lx -= s * 1.0; ly += s * 0.3;
      }
    } else if (w.type === 'melee') {
      rx = 0.5 + sw * 0.4; ry = 0;
      if (this.attackT > 0) { const p = 1 - this.attackT / 0.32; rx = p < 0.35 ? 0.5 + p / 0.35 * 2.2 : 2.7 - (p - 0.35) / 0.65 * 2.4; ry = -0.4 + p * 0.8; }
      lx = -sw * 0.6 + this.air * 0.4; ly = 0; lz = -0.1;
    } else {
      rx = this.attackT > 0 ? 2.6 - (1 - this.attackT / 0.3) * 2.2 : 2.4 + this.pitch * 0.5; ry = 0.1;
      lx = 0.8 + this.pitch; ly = -0.3;
    }
    if (this.switchT > 0) rx -= this.switchT / w.draw * 0.9;
    this.armR.rotation.x = damp(this.armR.rotation.x, rx, 22, dt);
    this.armR.rotation.y = damp(this.armR.rotation.y, ry, 22, dt);
    this.armL.rotation.x = damp(this.armL.rotation.x, lx, 18, dt);
    this.armL.rotation.y = damp(this.armL.rotation.y, ly, 18, dt);
    this.armL.rotation.z = damp(this.armL.rotation.z, lz, 18, dt);
  }
}

// Roblox-style "break apart" when a character is eliminated
export class Debris {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
  }
  burst(c, dir) {
    c.root.updateMatrixWorld(true);
    const list = [...c.parts, c.guns[c.weaponKey]];
    for (const p of list) {
      const m = p.clone();
      p.matrixWorld.decompose(m.position, m.quaternion, m.scale);
      m.castShadow = true;
      this.scene.add(m);
      const v = new THREE.Vector3(dir.x * rand(3, 7) + rand(-2.5, 2.5), rand(2.5, 6.5), dir.z * rand(3, 7) + rand(-2.5, 2.5));
      const av = new THREE.Vector3(rand(-9, 9), rand(-9, 9), rand(-9, 9));
      this.items.push({ m, v, av, life: 0, half: p === c.head ? 0.25 : 0.2, s0: m.scale.x });
    }
  }
  update(dt) {
    const e = new THREE.Euler(), q = new THREE.Quaternion();
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.life += dt;
      it.v.y -= 26 * dt;
      it.m.position.addScaledVector(it.v, dt);
      if (it.m.position.y < it.half) {
        it.m.position.y = it.half;
        it.v.y = Math.abs(it.v.y) > 2 ? -it.v.y * 0.35 : 0;
        it.v.x *= 0.75; it.v.z *= 0.75; it.av.multiplyScalar(0.7);
      }
      e.set(it.av.x * dt, it.av.y * dt, it.av.z * dt);
      it.m.quaternion.multiply(q.setFromEuler(e));
      if (it.life > 4) {
        const s = Math.max(0, 1 - (it.life - 4) / 0.6) * it.s0;
        it.m.scale.setScalar(s);
        if (s <= 0) { this.scene.remove(it.m); this.items.splice(i, 1); }
      }
    }
  }
  clear() {
    for (const it of this.items) this.scene.remove(it.m);
    this.items.length = 0;
  }
}
