import { packFx, packMove } from './packs.js';
import { skillPose, MOVES } from './swordskill.js';
import * as THREE from 'three';
import { EMOTE_DEF } from './emotes2.js';
import { FIN_DEF } from './finishers2.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeSwirl, drawSwirl, deflectAmt, deflectSpin } from './blade.js';
import { PlayerAura } from './auras.js';
import { bodyGeo as BG, HEAD } from './body.js';
import { adSleeve, blockGeo, adCloth } from './adlook.js';
import { bodyParts } from './blocks.js';
import { WEAPONS, makeWeaponMesh, wrapMaterial, attachCharm, attachAura, setCharmFigure } from './weapons.js';
import { wrapFor, skinTheme, outfitById } from './catalog.js';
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
const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.55 }), soleMat = new THREE.MeshStandardMaterial({ color: 0xe9e9ec, roughness: 0.8 });
// two-bone leg: keeps the foot on the ground when the hips go down. l = leg swing, h = hip height (0.8 = standing)
const IK = [0, 0];
// one running step, drawn like an animator would: contact, weight on the leg, push off, heel kick, high knee, reach. [thigh, knee] over one cycle
const GAIT = { u: [0, 0.12, 0.25, 0.38, 0.5, 0.62, 0.75, 0.88, 1], run: [[0.5, 0.3, -0.05, -0.45, -0.42, 0.12, 0.8, 0.76, 0.5], [0.25, 0.52, 0.45, 0.2, 0.85, 1.5, 1.3, 0.55, 0.25]], sprint: [[0.56, 0.3, -0.16, -0.68, -0.62, 0.12, 1.15, 1.02, 0.56], [0.3, 0.58, 0.48, 0.18, 1.05, 1.95, 1.75, 0.75, 0.3]] };
const gaitTable = (() => { // smooth curves through the poses, 96 steps, looping
  const N = 96, T = { run: [new Float32Array(N), new Float32Array(N)], sprint: [new Float32Array(N), new Float32Array(N)] }, U = GAIT.u, n = U.length - 1;
  for (const k of ['run', 'sprint']) for (let c = 0; c < 2; c++) { const P = GAIT[k][c]; for (let i = 0; i < N; i++) { const u = i / N; let j = 0; while (j < n - 1 && u >= U[j + 1]) j++; const h = U[j + 1] - U[j], t = (u - U[j]) / h, at = (q) => P[((q % n) + n) % n], du = (q) => { const a = ((q % n) + n) % n, b = a === 0 ? n : a; return (at(q + 1) - at(q - 1)) / ((U[a + 1] - U[a]) + (U[b] - U[b - 1])); }; const t2 = t * t, t3 = t2 * t; T[k][c][i] = (2 * t3 - 3 * t2 + 1) * at(j) + (t3 - 2 * t2 + t) * h * du(j) + (-2 * t3 + 3 * t2) * at(j + 1) + (t3 - t2) * h * du(j + 1); } }
  return T;
})();
const gaitAt = (A, u) => { const x = (u - Math.floor(u)) * 96, i = Math.floor(x) % 96, f = x - Math.floor(x); return A[i] + (A[(i + 1) % 96] - A[i]) * f; };
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mixv = (a, b, t) => a + (b - a) * t;
function legIK(l, h) {
  const s = 0.8 * Math.sin(l), d = Math.min(0.799, Math.max(0.12, Math.hypot(s, h))), a = Math.atan2(s, h), k = Math.acos(d / 0.8);
  IK[0] = a + k; IK[1] = -2 * k;
  return IK;
}

const BLOB_GEO = new THREE.CircleGeometry(0.75, 20);
const BLOB_MAT = new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })(), transparent: true, opacity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
const _hm = new THREE.Matrix4(), _ho = new THREE.Vector3(), _hd = new THREE.Vector3();
export class Character {
  constructor({ name, team, outfit, avatar, wrap, wraps, skins, charm, aura, paura, isPlayer = false, loadout }) {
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
    this.paura = paura || null;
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
    this.cool = 0; this.reloadT = 0; this.switchT = 0; this.attackT = 0; this.meleeT = -1; this.healT = 0; this.skillP = -1; this.skillCd = 0;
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
    const av = this.av, opt = av.skinOpt, B = blockGeo, P = bodyParts(av), hc = opt && (opt.metal || opt.glow) ? av.skinColor : adCloth.hand(av.skinColor), low = av.foreMat || av.armMat, shinM = av.shinMat || av.pantsMat;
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
    this.torso = m(P.torso, av.shirtMat, this.upper, 0, 0.4, 0);
    this.hips = m(B.hips(), av.hipMat || av.pantsMat, body, 0, 0.8, 0);
    if (av.decalMat) { const d = new THREE.Mesh(B.print(), av.decalMat); d.rotation.y = Math.PI; this.torso.add(d); }
    if (av.backMat) this.torso.add(new THREE.Mesh(B.print(), av.backMat));
    this.headPivot = pivot(this.upper, 0, 0.8, 0);
    this.head = m(BG.head(), av.skinColor, this.headPivot, 0, HEAD.y, 0);
    const face = new THREE.Mesh(BG.face(), av.faceMat || getFaceMat());
    face.rotation.y = Math.PI;
    this.head.add(face);
    if (av.headless) this.head.visible = false;
    this.armR = pivot(this.upper, av.block ? 0.594 : 0.585, 0.71, 0);
    this.armL = pivot(this.upper, av.block ? -0.594 : -0.585, 0.71, 0);
    this.legR = pivot(body, 0.195, 0.8, 0);
    this.legL = pivot(body, -0.195, 0.8, 0);
    this.armRMesh = m(P.arm[0], av.armMat, this.armR, 0, -0.14, 0);
    this.armLMesh = m(P.arm[1], av.armMat, this.armL, 0, -0.14, 0);
    this.legRMesh = m(P.thigh[0], av.pantsMat, this.legR, 0, -0.2, 0);
    this.legLMesh = m(P.thigh[1], av.pantsMat, this.legL, 0, -0.2, 0);
    // elbows and knees
    this.foreR = pivot(this.armR, 0, -0.32, 0); this.foreL = pivot(this.armL, 0, -0.32, 0);
    this.shinR = pivot(this.legR, 0, -0.4, 0); this.shinL = pivot(this.legL, 0, -0.4, 0);
    this.lowers = [m(P.fore[0], low, this.foreR, 0, -0.12, 0), m(P.fore[1], low, this.foreL, 0, -0.12, 0), m(P.shin[0], shinM, this.shinR, 0, -0.13, 0), m(P.shin[1], shinM, this.shinL, 0, -0.13, 0)];
    m(B.hand(), hc, this.lowers[0], 0, -0.245, 0); m(B.handL(), hc, this.lowers[1], 0, -0.245, 0);
    this.feet = [2, 3].map((i) => { const f = pivot(this.lowers[i], 0, -0.14, 0); m(P.shoe[i - 2], av.shoeMat || shoeMat, f, 0, -0.02, -0.06); if (!av.shoeH) m(B.sole(), av.soleMat || soleMat, f, 0, -0.094, -0.06); return f; }); // ankles
    const LM = { arm: [this.armRMesh, this.armLMesh], fore: [this.lowers[0], this.lowers[1]], thigh: [this.legRMesh, this.legLMesh], shin: [this.lowers[2], this.lowers[3]] };
    for (const id of av.acc) {
      const a = buildAccessory(id);
      if (!a) continue;
      if (a.slot === 'head') { a.mesh.scale.multiplyScalar(HEAD.k); if (av.headless) { a.mesh.position.y += HEAD.y; this.headPivot.add(a.mesh); } else this.head.add(a.mesh); } else this.torso.add(a.mesh);
      for (const e of a.extra || []) LM[e.at][e.side].add(e.mesh);
    }
    if (av.sleeve) { adSleeve(this.lowers[0]); adSleeve(this.lowers[1]); }
    if (av.noR) this.legRMesh.visible = this.lowers[2].visible = false; if (av.noL) this.legLMesh.visible = this.lowers[3].visible = false; noLegHip(this.hips, av);
    this.pack = av.anim || null; this.packFx = this.pack ? packFx(this.pack) : null; if (this.packFx) root.add(this.packFx);
    if (this.pack === 'genie') this.legR.visible = this.legL.visible = false;
    if (av.pet) { const p = buildAccessory(av.pet); if (p) { this.pet = p.mesh; this.pet.position.set(0.95, 2.05, 0.15); body.add(this.pet); } }
    this.hand = new THREE.Group();
    this.hand.position.set(0, -0.38, -0.02);
    this.foreR.add(this.hand);
    this.buildGuns();
    if (!this.paura && av.aura) this.paura = { id: av.aura };
    if (this.paura) { this.fxAura = new PlayerAura(this.paura.id); root.add(this.fxAura.root); }
    // some avatars stand taller than everyone; the hit boxes follow the body you see
    this.vis = av.scale || 1;
    if (this.vis !== 1) { body.scale.setScalar(this.vis); if (this.fxAura) this.fxAura.root.scale.setScalar(this.vis); }
    this.parts = [this.torso, this.hips, this.head, this.armRMesh, this.armLMesh, this.legRMesh, this.legLMesh, ...this.lowers];
    this.showWeapon();
  }

  buildGuns() {
    this.guns = {}; this.guns2 = {};
    for (const k of this.loadout) {
      const g = makeWeaponMesh(k, { material: wrapMaterial(wrapFor(k, this.wraps, this.wrap)), skin: skinTheme(this.skins, k), shadow: true, light: this.name !== 'preview' });
      if (this.charm && /gun|rocket|melee/.test(WEAPONS[k].type)) attachCharm(g, this.charm);
      const au = WEAPONS[k].aura || this.aura; // a weapon with its own aura always wears it
      if (au) attachAura(g, au, this.name !== 'preview', this.name !== 'preview');
      g.visible = false;
      if (WEAPONS[k].block) { g.position.set(0, 0.36, -0.42); g.scale.setScalar(1.32); this.upper.add(g); this.guns[k] = g; continue; } // a shield stands in front of the whole body
      g.rotation.x = -Math.PI / 2;
      g.scale.setScalar(1.25);
      this.hand.add(g);
      this.guns[k] = g;
      if (WEAPONS[k].dual) {
        // daggers / fists: the left hand holds one too
        if (!this.handL) { this.handL = new THREE.Group(); this.handL.position.set(...(this.handLPos || [0, -0.38, -0.02])); this.foreL.add(this.handL); }
        const g2 = makeWeaponMesh(k, { material: wrapMaterial(wrapFor(k, this.wraps, this.wrap)), skin: skinTheme(this.skins, k), shadow: true, light: this.name !== 'preview' });
        if (WEAPONS[k].aura || this.aura) attachAura(g2, WEAPONS[k].aura || this.aura, this.name !== 'preview', this.name !== 'preview');
        g2.rotation.x = -Math.PI / 2; g2.scale.setScalar(1.25); g2.visible = false;
        this.handL.add(g2); this.guns2[k] = g2;
      }
    }
  }
  // swap weapons between rounds
  setLoadout(l) {
    for (const k in this.guns) this.guns[k].removeFromParent();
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
    this.root.traverse((o) => { if (o.isMesh && o !== this.blob && !o.userData.fx) o.castShadow = on; });
    if (!this.blob) { this.blob = new THREE.Mesh(BLOB_GEO, BLOB_MAT.clone()); this.blob.rotation.x = -Math.PI / 2; this.blob.renderOrder = 1; this.root.add(this.blob); }
    this.blob.visible = !on;
  }
  showWeapon() { const on = !this.relaxed; for (const k in this.guns) this.guns[k].visible = on && k === this.weaponKey; for (const k in this.guns2 || {}) this.guns2[k].visible = on && k === this.weaponKey; }
  setRelaxed(on) { if (!!this.relaxed === on) return; this.relaxed = on; this.showWeapon(); } // the plaza: empty hands, arms hang and swing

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
    this.cool = 0; this.reloadT = 0; this.switchT = 0; this.attackT = 0; this.meleeT = -1; this.healT = 0; this.skillP = -1; this.skillCd = 0;
    this.burstLeft = 0; this.spin = 0; this.boltT = 0; this.pumpT = 0; this.blindT = 0;
    this.heavyT = 0; this.stabT = 0; this.heavyHit = false;
    this.deflectT = 0; this.dashT = 0; this.ablCd = 0; this.qmT = 0;
    this.crouch = 0; this.slideT = 0; this.ads = false; this.kick = 0; this.flinch = 0;
    this.onGround = true;
    this.dying = null; this.root.rotation.x = 0; this.root.rotation.z = 0; this.hipYaw = 0;
    this.root.visible = !this.isPlayer;
    this.showWeapon();
  }
  // fall over when eliminated (then break apart, Roblox style)
  // how: 'blast' thrown through the air, 'head' stiff like a board, 'spin' turns around, 'knees' drops to the knees first, 'fall' just falls
  startDeath(forward, how = 'fall') { this.dying = { t: 0, dir: forward ? -1 : 1, side: Math.random() < 0.5 ? -1 : 1, how }; }
  deathPose(dt) {
    const d = this.dying, h = d.how, t = (d.t += dt), E = (a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); }, r = this.root, S = Math.sin;
    r.position.copy(this.pos); r.rotation.y = this.yaw;
    let ar = [-d.dir * 2.4, 0.5], al = [-d.dir * 2.2, -0.5], lr = 0.5, ll = -0.1, sr = -0.9, sl = -0.2, hx = d.dir * 0.4, sp = 8, by = 0, ux = 0;
    if (h === 'blast') { // a backflip through the air, then flat on the floor
      const k = Math.min(1, t / 0.75), a = d.dir * (1.5 + Math.PI * 2) * (1 - Math.pow(1 - k, 1.6)), up = S(k * Math.PI) * 0.75;
      r.rotation.x = a; r.rotation.z = d.side * 0.3 * k; const m = 1 - Math.cos(a), g = k < 1 ? 1 : 0; r.position.y += Math.max(0, m * 0.95 * (1 - k * k * k) + up) + (g ? 0 : 0.12);
      ar = [2.6 + S(t * 14) * 0.5, 0.9]; al = [2.3 + S(t * 12) * 0.5, -0.9]; lr = 0.7 + S(t * 13) * 0.5; ll = -0.5 + S(t * 11) * 0.5; sp = 14;
    } else if (h === 'head') { // stiff as a board, always backwards
      const e = E(0.06, 0.62); r.rotation.x = e * e * 1.5; r.rotation.z = d.side * e * 0.08; hx = 0.75 * (1 - E(0.15, 0.5)); ar = [0.25, 0.12]; al = [0.25, -0.12]; lr = ll = 0; sr = sl = -0.08; sp = 16;
      if (t > 0.6) r.position.y += Math.abs(S((t - 0.6) * 16)) * 0.07 * Math.max(0, 1 - (t - 0.6) * 4);
    } else if (h === 'spin') {
      const e = E(0, 0.75); r.rotation.y += d.side * e * Math.PI * 1.6; r.rotation.x = d.dir * E(0.25, 0.8) * 1.45; r.rotation.z = d.side * E(0.2, 0.8) * 0.14; r.position.y += E(0.3, 0.8) * 0.16; ar = [1.2, 1.5]; al = [1.0, -1.5]; lr = 0.35; ll = -0.35; sp = 10;
    } else if (h === 'knees') { // knees, a moment, then the face
      const a = E(0, 0.32), b = E(0.55, 1.0); by = -0.42 * a; r.rotation.x = -b * 1.45; r.position.y += b * 0.12; lr = ll = 0.12 * a; sr = sl = -1.75 * a * (1 - b * 0.8); ar = [0.3 + b * 1.6, 0.25]; al = [0.3 + b * 1.6, -0.25]; hx = -0.55 * a; ux = -0.25 * a; sp = 13;
    } else { const e = E(0, 0.5); r.rotation.x = d.dir * e * 1.45; r.rotation.z = d.side * e * 0.25; }
    const q = (o, k, v) => { o[k] = damp(o[k], v, sp, dt); };
    q(this.armR.rotation, 'x', ar[0]); q(this.armR.rotation, 'z', ar[1]); q(this.armL.rotation, 'x', al[0]); q(this.armL.rotation, 'z', al[1]);
    q(this.legR.rotation, 'x', lr); q(this.legL.rotation, 'x', ll); q(this.shinR.rotation, 'x', sr); q(this.shinL.rotation, 'x', sl); q(this.foreR.rotation, 'x', 0.45); q(this.foreL.rotation, 'x', 0.6);
    q(this.headPivot.rotation, 'x', hx); q(this.body.position, 'y', by); q(this.body.rotation, 'x', 0); q(this.upper.rotation, 'x', ux);
  }

  // exact hits: the ray is tested against every body part where it really is right now (head, body, arms, legs), also in the middle of a flip or a slide
  hitRay(o, d, maxT, pad = 0.03) {
    const cx = this.pos.x - o.x, cy = this.pos.y + 1.1 * this.size - o.y, cz = this.pos.z - o.z, b = cx * d.x + cy * d.y + cz * d.z, R = 2.1 * this.size * (this.vis || 1); // far away from the line: no need to look closer
    if (b < -R || b > maxT + R || cx * cx + cy * cy + cz * cz - b * b > R * R) return null;
    if (!this.root.visible || !this.parts) { const q = (B) => { let t0 = 0, t1 = maxT; for (const [k, a, z] of [['x', B.minX, B.maxX], ['y', B.minY, B.maxY], ['z', B.minZ, B.maxZ]]) { const i = 1 / (d[k] || 1e-9), u = (a - o[k]) * i, v = (z - o[k]) * i; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } return t0 <= t1 ? t0 : null; }, h = q(this.headBox()), y = q(this.bodyBox()); return h !== null && (y === null || h <= y) ? { t: h, head: true } : y !== null ? { t: y, head: false } : null; }
    const now = performance.now(); if (!(now - this._hitAt < 5)) { this._hitAt = now; this.root.position.copy(this.pos); this.root.updateWorldMatrix(true, true); }
    let best = maxT, hit = -1;
    for (let i = 0; i < this.parts.length; i++) {
      const m = this.parts[i], g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox; _hm.copy(m.matrixWorld).invert(); _ho.copy(o).applyMatrix4(_hm); const e = _hm.elements; _hd.set(e[0] * d.x + e[4] * d.y + e[8] * d.z, e[1] * d.x + e[5] * d.y + e[9] * d.z, e[2] * d.x + e[6] * d.y + e[10] * d.z);
      let t0 = 0, t1 = best; for (const k of ['x', 'y', 'z']) { const iv = 1 / (_hd[k] || 1e-9), u = (bb.min[k] - pad - _ho[k]) * iv, v = (bb.max[k] + pad - _ho[k]) * iv; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } if (t0 <= t1 && t0 < best) { best = t0; hit = i; }
    }
    return hit < 0 ? null : { t: best, head: hit === 2, part: hit };
  }
  headBox() {
    const k = this.size, y = this.pos.y + (this.slideT > 0 ? 1.18 : 1.87 - this.crouch * 0.5) * k * (this.vis || 1), h = 0.3 * k;
    return { minX: this.pos.x - h, maxX: this.pos.x + h, minY: y - h, maxY: y + h, minZ: this.pos.z - h, maxZ: this.pos.z + h };
  }
  bodyBox() {
    const k = this.size, top = (this.slideT > 0 ? 0.9 : 1.6 - this.crouch * 0.5) * k * (this.vis || 1), w = 0.46 * k;
    return { minX: this.pos.x - w, maxX: this.pos.x + w, minY: this.pos.y, maxY: this.pos.y + top, minZ: this.pos.z - w, maxZ: this.pos.z + w };
  }

  // procedural animation: walk/strafe/sprint cycles, leaning, landing, recoil, reload, swings
  animate(dt) {
    this.t += dt;
    if (this._po) { for (const [o, k, v] of this._po) o[k] -= v; this._po = null; }
    if (this.pet) { this.pet.position.y = 2.05 + Math.sin(this.t * 2.6) * 0.07; this.pet.rotation.y = Math.sin(this.t * 0.9) * 0.35; this.pet.rotation.z = Math.sin(this.t * 2.6 + 1) * 0.06; }
    if (this.fxAura) { this.fxAura.root.visible = !this.dying && !this.isPlayer; /* your own big flames would cover your camera, you get the low version */ if (this.root.visible) this.fxAura.update(dt); }
    if ((this.dying || this.emote) && this.feet) for (const f of this.feet) f.rotation.x = damp(f.rotation.x, 0, 12, dt);
    if (this.dying) {
      this.deathPose(dt);
      return;
    }
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const vf = -this.vel.x * sy - this.vel.z * cy, vr = this.vel.x * cy - this.vel.z * sy;
    const hs = Math.hypot(this.vel.x, this.vel.z);
    const onW = this.wallMode > 0, ground = (this.onGround || onW) && this.slideT <= 0;
    const hsW = this.wallMode === 2 ? Math.max(hs, Math.abs(this.vel.y) * 1.2) : hs;
    this.moveAmt = damp(this.moveAmt, ground ? Math.min(1, hsW / 7) : 0, 10, dt);
    this.sprintAmt = damp(this.sprintAmt, this.sprinting && hs > 6 ? 1 : 0, 8, dt);
    this.air = damp(this.air, this.onGround || onW ? 0 : 1, 10, dt);
    this.wLean = damp(this.wLean || 0, this.wallMode === 1 ? this.wallSide * 0.7 : 0, 9, dt);
    this.wClimb = damp(this.wClimb || 0, this.wallMode === 2 ? 1 : 0, 10, dt);
    this.landT = damp(this.landT, 0, 7, dt);
    // weight: the body leans into speeding up, stopping and turning, and swings back like a spring
    const idt = 1 / Math.max(dt, 0.004), L = this.sway || (this.sway = { vf: 0, vr: 0, yaw: this.yaw, x: 0, z: 0, y: 0, dx: 0, dz: 0, dy: 0, idle: 0, fid: -1, next: 4 + Math.random() * 5, n: 0, was: 0, side: 1 });
    const cl = (v, m) => Math.max(-m, Math.min(m, v)), dyaw = Math.atan2(Math.sin(this.yaw - L.yaw), Math.cos(this.yaw - L.yaw));
    const push = (p, v, want) => { const n = Math.min(3, Math.ceil(dt * 60)), h = Math.min(dt, 0.05) / n; for (let i = 0; i < n; i++) { L[v] += ((want - L[p]) * 130 - L[v] * 15) * h; L[p] += L[v] * h; } };
    push('x', 'dx', cl((vf - L.vf) * idt * -0.0055, 0.24)); push('z', 'dz', cl((vr - L.vr) * idt * -0.0045 + dyaw * idt * hs * 0.006, 0.2)); push('y', 'dy', cl(dyaw * idt * -0.05, 0.32));
    L.vf = damp(L.vf, vf, 14, dt); L.vr = damp(L.vr, vr, 14, dt); L.yaw = this.yaw;
    // standing around: shift the weight, look around, now and then check the weapon
    L.idle = hs < 0.6 && this.onGround && this.attackT <= 0 && this.reloadT <= 0 && this.kick < 0.05 && !this.ads && !this.emote ? L.idle + dt : 0;
    if (L.idle > L.next && L.fid < 0) { L.fid = 0; L.kind = (Math.random() * 3) | 0; } if (L.fid >= 0) { L.fid += dt / 1.9; if (L.fid >= 1 || L.idle === 0) { L.fid = -1; L.next = L.idle + 5 + Math.random() * 6; } }
    const fid = L.fid >= 0 ? Math.sin(Math.min(1, L.fid) * Math.PI) : 0, rest = Math.min(1, L.idle * 0.7);
    this.flinch = damp(this.flinch, 0, 10, dt);
    this.kick = damp(this.kick, 0, 14, dt);
    // turning on the spot takes little steps
    L.turn = damp(L.turn || 0, hs < 1 && ground ? Math.min(1, Math.abs(dyaw) * idt / 3.5) : 0, 9, dt);
    this.walkPhase += hsW * dt * 1.72 + L.turn * dt * 11;
    const ph = this.walkPhase, s = Math.sin(ph), mv = this.moveAmt;
    const fwdK = hs > 0.5 ? Math.abs(vf) / hs : 1, sideK = hs > 0.5 ? vr / hs : 0;
    const amp = 0.8 * mv * (1 + 0.4 * this.sprintAmt);
    const slide = this.slideT > 0 ? 1 : 0, sl = (this.slA = damp(this.slA || 0, slide, 15, dt)), spr = this.sprintAmt, stand = 1 - Math.min(1, mv + this.air + sl);

    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;
    // strafing: hips turn toward where you run, upper body keeps aiming
    const moveAng = hs > 1.5 && ground ? Math.atan2(vr, Math.abs(vf) + 0.001) * (vf >= 0 ? 1 : -1) : 0;
    this.hipYaw = damp(this.hipYaw || 0, Math.max(-1.05, Math.min(1.05, -moveAng * 0.8)) - stand * (this.relaxed ? 0.08 : 0.3) - slide * 0.42, 11, dt); // standing: one shoulder forward, ready to fight
    // lean: into the run, back in a slide
    this.body.position.x = damp(this.body.position.x, s * 0.05 * mv * (1 - spr * 0.5) * (1 - sl) + Math.sin(this.t * 0.7) * 0.035 * rest, 14, dt);
    this.body.position.z = damp(this.body.position.z, slide * 0.12, 14, dt);
    this.body.rotation.x = damp(this.body.rotation.x, slide * 0.66 - (vf / 7) * 0.1 * mv - spr * 0.24 - this.crouch * 0.16 * (1 - slide) - this.air * (hs > 3 ? 0.1 + Math.max(0, -this.vel.y) * 0.008 : 0) - (this.dashT > 0 ? 0.42 : 0) - this.wClimb * 0.35 + this.flinch * 0.22 - this.landT * 0.3 + L.x, 13, dt);
    this.body.rotation.z = damp(this.body.rotation.z, -(vr / 7) * 0.12 * mv + s * 0.04 * mv + L.z * 1.25 - Math.sin(this.t * 0.7) * 0.02 * rest + slide * 0.16 + this.wLean, 11, dt);
    this.body.rotation.y = this.emote ? this.body.rotation.y : this.hipYaw;
    // every melee swing is different: slash, overhead chop, thrust. The whole body goes into it
    const ww = this.weapon; if (this.attackT > L.was + 0.02) { L.n++; L.style = ww.dual ? 0 : L.n % 3; } L.was = this.attackT;
    const ap = ww.type === 'melee' && this.attackT > 0 ? 1 - this.attackT / ww.swing : -1, ae = ap >= 0 ? (ap < 0.3 ? ap / 0.3 : 1 - (ap - 0.3) / 0.7) : 0, st = L.style || 0;
    const ape = ap >= 0 ? 1 - Math.pow(1 - ap, 3) : 0, twist = ap >= 0 ? (st === 2 ? (0.55 - ap * 1.1) * ae : this.swingDir * (0.95 - ape * 1.9) * (0.4 + ae * 0.6)) : 0;
    const thr = ww.type === 'throw' && this.attackT > 0 ? 1 - this.attackT / 0.3 : -1;
    this.upper.rotation.y = damp(this.upper.rotation.y, s * (0.15 + 0.14 * spr) * mv + this.flinch * 0.3 * this.swingDir - this.hipYaw + L.y + twist + (thr >= 0 ? 0.6 - thr * 1.1 : 0), ap >= 0 ? 24 : 12, dt);
    this.upper.rotation.z = damp(this.upper.rotation.z, -s * 0.05 * mv + this.flinch * 0.16 * this.swingDir + Math.sin(this.t * 0.7) * 0.03 * rest, 12, dt);
    this.upper.rotation.x = damp(this.upper.rotation.x, this.pitch * 0.12 + this.kick * 0.16 - ae * (st === 1 ? 0.34 : 0.16) - (thr >= 0 ? thr * 0.3 : 0) - (this.reloadT > 0 ? 0.07 : 0), 14, dt);
    this.torso.scale.y = 1 + Math.sin(this.t * 2.1) * 0.012;
    // squash and stretch: the body stretches when it shoots up and squashes on a landing, then springs back
    { const v = this.vis || 1, up = Math.max(0, Math.min(1, this.vel.y / 14)) * this.air, sq = this.landT * 0.16;
      this.sqY = damp(this.sqY || 1, 1 + up * 0.09 - sq, 22, dt); const sx = 1 + (1 - this.sqY) * 0.55;
      this.body.scale.set(v * sx, v * this.sqY, v * sx); }
    // ---- legs. Angles are measured against the ground, the hips then sit exactly as high as the standing foot needs
    const rising = this.vel.y > 1 ? 1 : 0, falling = this.vel.y < -3 ? 1 : 0, g0 = 1 - this.air, tilt = this.body.rotation.x, back = vf < -0.5 && Math.abs(vf) > Math.abs(vr);
    const step = Math.max(mv, L.turn * 0.4), gA = back ? 0.68 : 1, cr = this.crouch * (1 - sl), ld = this.landT, cyc = (ph + Math.PI / 2) / (Math.PI * 2), vk = Math.max(-1, Math.min(1, this.vel.y / 10)), up = (vk + 1) / 2, run = Math.min(1, hs / 6);
    let hipH = 0;
    for (let i = 0; i < 2; i++) { // 0 = right, 1 = left
      let u = cyc + i * 0.5; u -= Math.floor(u); if (back) u = 1 - u;
      const gT = mixv(gaitAt(gaitTable.run[0], u), gaitAt(gaitTable.sprint[0], u), spr) * gA, gK = mixv(gaitAt(gaitTable.run[1], u), gaitAt(gaitTable.sprint[1], u), spr) * (back ? 0.75 : 1);
      // standing with one foot ahead, knees loose; a swing of the weapon steps into it
      let th = i ? 0.24 : -0.12, kn = i ? 0.28 : 0.26;
      if (this.relaxed) { th = i ? 0.05 : -0.03; kn = 0.07; }
      if (ae > 0) { th += (i ? 0.5 : -0.34) * ae * (1 - mv); kn += (i ? 0.6 : 0.12) * ae * (1 - mv); }
      th = mixv(th, gT, step); kn = mixv(kn, gK, step);
      // crouching: down on one knee, sneaking keeps the hips low
      if (cr > 0.01) { th = mixv(th, (i ? 1.35 : 0.55) * (1 - step) + (0.78 + gT * 0.6) * step, cr); kn = mixv(kn, (i ? 1.5 : 2.2) * (1 - step) + (1.35 + gK * 0.35) * step, cr); }
      th += ld * (i ? 0.95 : 0.55); kn += ld * (i ? 1.35 : 1.45);
      if (this.av.block) { kn *= cr; th = mixv(th * 0.8, th, cr); }
      const a = th, bw = th - kn, d = Math.max(0.4 * Math.cos(a) + 0.27 * Math.cos(bw) + 0.13, 0.4 * Math.cos(a) + 0.15); if (d > hipH) hipH = d;
      // in the air: one knee drives up, the other trails; coming down both legs reach for the floor
      const aT = i ? mixv(0.12, mixv(0.42, -0.42, run), up) : mixv(0.6, mixv(0.62, 1.3, run), up), aK = i ? mixv(0.95, mixv(1.1, 0.6, run), up) : mixv(0.8, mixv(1.2, 1.75, run), up), pedal = Math.sin(this.t * 8 + i * Math.PI) * 0.16 * run;
      // slide: one leg out in front, the other folded under
      const sT = i ? 1.16 : 1.46, sK = i ? 2.35 : 0.12;
      let T = mixv(th, aT + pedal, this.air), K = mixv(kn, aK, this.air); T = mixv(T, sT, sl); K = mixv(K, sK, sl); if (this.av.block) K *= cr;
      const leg = i ? this.legL : this.legR, shin = i ? this.shinL : this.shinR, foot = this.feet[i], q = 26 + 22 * step;
      leg.rotation.x = damp(leg.rotation.x, T - tilt, q, dt); shin.rotation.x = damp(shin.rotation.x, -K, q, dt);
      // the foot stays flat while it carries you, rolls over the toes and hangs loose in the air
      const on = Math.max(1 - step, 1 - sstep(0.3, 0.46, u) + sstep(0.88, 1, u)) * g0 * (1 - sl), heel = step * 0.12 * sstep(0.24, 0.42, u) * (1 - sstep(0.46, 0.6, u)), kneel = cr * (1 - step) * (i ? 0 : 1);
      const flat = -(leg.rotation.x + shin.rotation.x + tilt); foot.rotation.x = damp(foot.rotation.x, Math.max(-0.95, Math.min(0.95, flat * on * (1 - kneel) - heel - (1 - on) * (1 - sl) * 0.14 + sl * (i ? -0.5 : 0.15) + kneel * 0.6)), 34, dt);
      if (this.av.block) foot.rotation.x = 0;
      leg.rotation.z = this.av.block ? 0 : damp(leg.rotation.z, (i ? -1 : 1) * (0.05 + stand * 0.05 + this.air * 0.1 + cr * 0.12 + sl * (i ? 0.45 : 0.04)) + s * 0.07 * sideK * mv, 20, dt);
    }
    { const hop = step * (0.045 + 0.06 * spr) * Math.pow(Math.max(0, Math.cos(4 * Math.PI * (cyc - 0.45))), 2) * (1 - cr), want = mixv(mixv(hipH - 0.8 * Math.cos(tilt) + hop + Math.sin(this.t * 2.1) * 0.01 * stand, 0, this.air), 0.33 - 0.8 * Math.cos(tilt), sl); this.body.position.y = damp(this.body.position.y, want, 30, dt); }
    this.headPivot.rotation.x = damp(this.headPivot.rotation.x, this.pitch * 0.5 - this.flinch * 0.45 - tilt * 0.72 - (this.reloadT > 0 ? 0.3 : 0) - fid * (L.kind === 0 ? 0.35 : 0) + Math.abs(Math.cos(ph)) * 0.03 * mv, 13, dt);
    this.headPivot.rotation.z = damp(this.headPivot.rotation.z, -L.z * 0.8 - this.body.rotation.z * 0.5, 10, dt);
    this.headPivot.rotation.y = damp(this.headPivot.rotation.y, -this.upper.rotation.y * 0.8 - L.y * 0.6 + (fid > 0 && L.kind === 1 ? Math.sin(L.fid * Math.PI * 2) * 0.75 : 0), 13, dt);

    // arms
    const w = this.weapon;
    let rx, ry, rz = 0, lx, ly, lz = 0, hz = 0, eR = 0.35, eL = 0.35; // e = elbows
    const aim = Math.PI / 2 + this.pitch * 0.88 - slide * 0.7;
    const sp = this.sprintAmt * (this.ads ? 0 : 1);
    if (w.type === 'gun' || w.type === 'rocket') {
      const one = w.hands === 'one';
      rx = aim + this.kick - sp * (0.75 - s * 0.16); ry = 0.12 + sp * (0.35 + s * 0.1);
      lx = aim - 0.05 + this.kick * 0.6 - sp * (0.7 - s * 0.16); ly = one ? -0.42 : w.hands === 'two' ? -0.62 : -0.5;
      eR = one ? 0.3 : 0.55; eL = one ? 0.55 : 0.7; lx -= 0.15;
      if (one && sp > 0.02 && this.reloadT <= 0 && this.kick < 0.1) { rx = mixv(rx, 0.75 + s * 0.75, sp); ry = mixv(ry, 0.1, sp); lx = mixv(lx, 0.55 - s * 0.95, sp); ly = mixv(ly, -0.1, sp); eR = mixv(eR, 1.35, sp); eL = mixv(eL, 1.45, sp); } // pistol sprint: both arms pump
      if (w.hands === 'shoulder') { rx = aim + 0.1 + this.kick; lx = aim - 0.1; ly = -0.55; eR = 0.8; eL = 0.9; }
      if (this.reloadT > 0) {
        const p = 1 - this.reloadT / w.reload, k = Math.sin(p * Math.PI);
        rx -= k * 0.45; hz = k * 0.6;
        lx -= k * (0.75 + Math.sin(p * Math.PI * 4) * 0.12); ly += k * 0.4; eL += k * 0.75;
      }
      if (fid > 0) { if (L.kind === 0) { rx -= fid * 0.35; lx -= fid * 0.25; ry -= fid * 0.45; hz = fid * 0.95; eR += fid * 0.5; } else if (L.kind === 2) { rx -= fid * 0.85; lx -= fid * 0.95; } } // check the gun / lower it and relax
      if (this.pumpT > 0 || this.boltT > 0) { const k = Math.sin(Math.max(this.pumpT, this.boltT) * Math.PI); lx -= k * 0.25; ly += k * 0.1; }
    } else if (w.type === 'melee') {
      rx = 0.45 + s * 0.4 * mv + this.air * 0.5; ry = 0.05;
      lx = 0.15 * mv - s * 0.75 * mv + this.air * 0.7; ly = 0; lz = -0.1 - this.air * 0.55;
      eR = 0.75; eL = 0.45 + mv * 0.85;
      if (w.long && sp > 0.02) { rx = mixv(rx, -0.55 + s * 0.16, sp); ry = mixv(ry, 0.12, sp); rz = 0.22 * sp; eR = mixv(eR, 0.35, sp); lx = mixv(lx, 0.35 - s * 0.9, sp); eL = mixv(eL, 1.4, sp); } // long blades trail behind you
      if (w.dual) { lx = rx; ly = -0.05; lz = 0; eR = eL = w.key === 'fists' ? 1.35 : 0.8; }
      if (w.block) { rx = 1.25; ry = 0.28; lx = 1.2; ly = -0.3; lz = 0; eR = 0.45; eL = 0.5; const a = this.attackT > 0 ? Math.sin((1 - this.attackT / w.swing) * Math.PI) : 0, G2 = this.guns[w.key]; rx += a * 0.35; lx += a * 0.35; if (G2) { G2.position.z = -0.42 - a * 0.34; G2.rotation.x = a * 0.14; } }
      else if (this.attackT > 0) {
        const p = 1 - this.attackT / w.swing;
        const e = p < 0.3 ? p / 0.3 : 1 - (p - 0.3) / 0.7;
        if (w.dual && this.swingDir < 0) { lx = 0.5 + e * 1.5; ly = -0.2 + p * 0.4; eL *= 1 - e; }
        else {
          eR *= 1 - e;
          rx = 0.5 + e * (w.dual ? 1.5 : 2.3);
          const pe = 1 - Math.pow(1 - p, 3); // fast through the middle, like a real cut
          ry = this.swingDir * (-1.1 + pe * 2.2);
          rz = this.swingDir * e * 0.4;
          if (st === 1) { rx = p < 0.3 ? 0.5 + e * 2.5 : 0.35 + e * 2.65; ry = -0.1; rz = 0.05; } // chop from above
          else if (st === 2) { rx = 1.1 + e * 0.5; ry = -0.12; rz = 0; eR = p < 0.18 ? 1.5 : 0.05 + (1 - e) * 0.7; } // thrust
          lx = -0.35 * e; lz = -0.55 * e; // the other arm keeps the balance
        }
      }
      // each melee weapon's own move
      const mv0 = this.attackT > 0 && MOVES[w.key] ? MOVES[w.key].pose(1 - this.attackT / w.swing, this.swingDir, this.mvN || 0) : null;
      if (mv0) { if (mv0.rx != null) rx = mv0.rx; if (mv0.ry != null) ry = mv0.ry; if (mv0.rz != null) rz = mv0.rz; if (mv0.eR != null) eR = mv0.eR; if (mv0.lx != null) lx = mv0.lx; if (mv0.ly != null) ly = mv0.ly; if (mv0.lz != null) lz = mv0.lz; if (mv0.eL != null) eL = mv0.eL; }
      this.mvPose = mv0;
    } else if (w.type === 'heal') {
      rx = 1.2; ry = -0.45; lx = 1.0; ly = 0.4; eR = 0.5; eL = 0.6;
      if (this.healT > 0) { const k = Math.sin((1 - this.healT / w.use) * Math.PI); rx += k * 0.3; lx += k * 0.4; }
    } else {
      rx = this.attackT > 0 ? 2.8 - (1 - this.attackT / 0.3) * 2.3 : 0.9 + this.pitch * 0.4 + s * 0.2 * mv; ry = 0.1;
      lx = -s * 0.5 * mv + 0.3; ly = -0.2;
    }
    // katana deflect: both arms forward, the blade spins like a shield
    const df = w.abl === 'deflect' ? deflectAmt(this.deflectT || 0) : 0, kg = this.guns[this.weaponKey];
    if (df > 0) {
      const spin = deflectSpin(this.deflectT);
      rx += (1.5 + this.pitch * 0.6 - rx) * df; ry += (-0.3 - ry) * df; rz *= 1 - df; eR += (0.25 - eR) * df;
      lx += (1.35 + this.pitch * 0.6 - lx) * df; ly += (-0.55 - ly) * df; eL += (0.5 - eL) * df;
      if (kg) kg.rotation.set(0, spin, 0);
      if (!this.swirl) { this.swirl = makeSwirl(1.15); this.root.add(this.swirl); }
      this.swirl.position.set(0.1, 1.32 + this.pitch * 0.4, -0.95);
      drawSwirl(this.swirl, df, spin, dt); this.dfOn = true;
    } else if (this.dfOn) { this.dfOn = false; this.swirl.visible = false; for (const k in this.guns) if (!this.guns[k].userData.sun) this.guns[k].rotation.set(-Math.PI / 2, 0, 0); }
    if (this.relaxed) { const sw = Math.sin(this.t * 1.7) * 0.025 * (1 - mv), run = 0.55 + this.sprintAmt * 0.35; rx = s * run * mv + sw + this.air * 0.5; lx = -s * run * mv - sw + this.air * 0.5; ry = ly = 0; rz = 0.07 + this.air * 0.35; lz = -rz; eR = eL = 0.12 + mv * (0.35 + this.sprintAmt * 0.75); hz = 0; }
    if (sl > 0.05 && (w.type === 'melee' || w.type === 'throw' || w.hands === 'one' || this.relaxed)) { lx = mixv(lx, -0.95, sl); lz = mixv(lz, -0.75, sl); ly = mixv(ly, 0, sl); eL = mixv(eL, 0.15, sl); } // a hand on the floor behind you
    if (this.dashT > 0) { rx = 0.2; ry = 0.5; lx = -0.9; }
    // powers: the free hand reaches out; on the grapple the body hangs from the arm
    if (this.castT > 0) { const k = Math.min(1, this.castT * 6); lx += (1.75 + this.pitch * 0.7 - lx) * k; ly += (-0.15 - ly) * k; eL *= 1 - k * 0.8; }
    if (this.grap) { lx = 2.5; ly = -0.1; eL = 0.1; }
    if (this.pwSlam === 2) { rx = 2.7; lx = 2.7; eR = eL = 0.2; }
    if (this.switchT > 0) { const k = this.switchT / w.draw; rx -= k * 1.1; lx -= k * 0.6; }
    if (this.av.block) eR = eL = 0; // one long block: the arm stays straight
    // the elbow takes part of the angle, so the gun still points exactly where you aim
    this.foreR.rotation.x = damp(this.foreR.rotation.x, eR, 18, dt); this.foreL.rotation.x = damp(this.foreL.rotation.x, eL, 18, dt);
    this.armR.rotation.x = damp(this.armR.rotation.x, rx - eR, 22, dt);
    this.armR.rotation.y = damp(this.armR.rotation.y, ry, 22, dt);
    this.armR.rotation.z = damp(this.armR.rotation.z, rz, 22, dt);
    this.armL.rotation.x = damp(this.armL.rotation.x, lx - eL * 0.6, 18, dt);
    this.armL.rotation.y = damp(this.armL.rotation.y, ly, 18, dt);
    this.armL.rotation.z = damp(this.armL.rotation.z, lz, 18, dt);
    this.hand.rotation.z = damp(this.hand.rotation.z, hz, 14, dt);
    const g = this.guns[this.weaponKey];
    if (g && g.userData.subs.barrels) g.userData.subs.barrels.rotation.z += this.spin * dt * 30;
    if (this.mvPose && this.attackT > 0 && !this.emote && !(this.skillP >= 0)) {
      const o = this.mvPose, po = this._po || (this._po = []), add = (ob, k, v) => { if (!v) return; ob[k] += v; po.push([ob, k, v]); };
      add(this.body.rotation, 'y', o.spin || 0); add(this.body.rotation, 'x', o.lean || 0); add(this.body.position, 'y', (o.lift || 0) - (o.crouch || 0));
    }
    if (this.skillP >= 0 && !this.emote) {
      const o = skillPose(this, this.skillP), po = this._po || (this._po = []), add = (ob, k, v) => { if (!v) return; ob[k] += v; po.push([ob, k, v]); };
      add(this.body.rotation, 'y', o.spin); add(this.body.rotation, 'x', o.lean); add(this.body.position, 'y', o.lift - o.crouch);
      if (o.ax != null) { add(this.armR.rotation, 'x', o.ax - 0.3 - this.armR.rotation.x); add(this.foreR.rotation, 'x', 0.3 - this.foreR.rotation.x); add(this.armR.rotation, 'y', o.ay - this.armR.rotation.y); add(this.armR.rotation, 'z', o.az - this.armR.rotation.z); }
      if (o.lx != null) { add(this.armL.rotation, 'x', o.lx - this.armL.rotation.x); add(this.armL.rotation, 'y', o.ly - this.armL.rotation.y); }
      add(this.legR.rotation, 'x', o.legs); add(this.legL.rotation, 'x', -o.legs * 0.6); add(this.shinL.rotation, 'x', -Math.abs(o.legs) * 0.8);
    }
    // flips, rolls and spins: the whole body turns around its middle
    if (this.flip && !this.emote) {
      const f = this.flip, k = Math.min(1, (f.t += dt) / f.dur), e = k * k * (3 - 2 * k), po = this._po || (this._po = []), add = (ob, q, v) => { if (!v) return; ob[q] += v; po.push([ob, q, v]); }, B = this.body, tuck = Math.sin(k * Math.PI), PI2 = Math.PI * 2;
      if (f.kind === 'front' || f.kind === 'back') { const a = (f.kind === 'front' ? 1 : -1) * e * PI2; add(B.rotation, 'x', -a); add(B.position, 'y', 1 - Math.cos(a)); add(B.position, 'z', Math.sin(a)); add(this.legR.rotation, 'x', tuck * 1.3); add(this.legL.rotation, 'x', tuck * 1.3); add(this.shinR.rotation, 'x', -tuck * 1.7); add(this.shinL.rotation, 'x', -tuck * 1.7); }
      else if (f.kind === 'rollR' || f.kind === 'rollL') { const a = (f.kind === 'rollR' ? -1 : 1) * e * PI2; add(B.rotation, 'z', a); add(B.position, 'x', Math.sin(a)); add(B.position, 'y', 1 - Math.cos(a)); add(this.legR.rotation, 'x', tuck * 0.8); add(this.legL.rotation, 'x', tuck * 0.5); add(this.shinR.rotation, 'x', -tuck * 1.2); add(this.shinL.rotation, 'x', -tuck * 1.2); }
      else if (f.kind === 'spin') { add(B.rotation, 'y', e * PI2); add(this.armR.rotation, 'z', tuck * 1.2); add(this.armL.rotation, 'z', -tuck * 1.2); add(B.position, 'y', tuck * 0.35); }
      if (k >= 1) this.flip = null;
    }
    if (this.pack && !this.emote && !this.dying) packPose(this, dt, { mv, ph, hs, rest, rising, falling, slide, ground });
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
    // the emote lists count leaning forward, kicking forward and looking down as minus; this body uses plus
    lR = -lR; lL = -lL; brx = -brx; ux = -ux; hx = -hx;
    // knees and elbows
    const upright = Math.abs(brx) < 0.35 && !/[fr]/.test(flags) && id !== 'em_backflip', sit = by < -0.6;
    let kR = 0, kL = 0;
    if (upright && !sit && by < 0.01) { let q = legIK(lR, 0.8 + by); if (0.8 * Math.cos(lR) > 0.8 + by - 0.02) { lR = q[0]; kR = q[1]; } q = legIK(lL, 0.8 + by); if (0.8 * Math.cos(lL) > 0.8 + by - 0.02) { lL = q[0]; kL = q[1]; } }
    if (!sit) { if (lR < 0) kR += lR * 0.9; if (lL < 0) kL += lL * 0.9; if (by > 0.1 && upright) { kR -= by * 0.9; kL -= by * 0.9; lR += by * 0.4; lL += by * 0.4; } }
    const el = (a) => 0.2 + 0.3 * Math.min(1, Math.abs(a[0]) * 0.6) + 0.22 * Math.min(1, Math.abs(a[2]) * 0.5), eR = id === 'em_flex' ? 1.75 : el(rR), eL = id === 'em_flex' ? 1.75 : el(rL);
    // emote pose has its own smoothed state, written straight onto the rig (so walking/aiming code can't weaken it)
    if (this._epId !== id) {
      // new emote: start smoothing fresh, and unwind big spin angles from the last one
      this._epId = id; this._ep = null;
      const w = (a) => Math.atan2(Math.sin(a), Math.cos(a)), r = this.body.rotation;
      r.set(w(r.x), w(r.y), w(r.z));
    }
    const ep = this._ep || (this._ep = new Map());
    const d = (o, k, v, sp = 16) => { let m = ep.get(o); if (!m) { m = {}; ep.set(o, m); } const cur = k in m ? m[k] : o[k]; o[k] = m[k] = damp(cur, v, sp, dt); };
    d(this.foreR.rotation, 'x', eR); d(this.foreL.rotation, 'x', eL); d(this.shinR.rotation, 'x', kR); d(this.shinL.rotation, 'x', kL);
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
const UPV = new THREE.Vector3(0, 1, 0);
const GEO = {
  disc: new THREE.SphereGeometry(1.5, 32, 12).scale(1, 0.17, 1), dome: new THREE.SphereGeometry(0.62, 20, 12), ringL: new THREE.TorusGeometry(1.12, 0.07, 8, 36), beam: new THREE.CylinderGeometry(0.5, 1.35, 6.1, 28, 1, true),
  rock: new THREE.DodecahedronGeometry(0.85, 1), trail: new THREE.ConeGeometry(0.85, 7, 16, 1, true).rotateX(Math.PI / 2).translate(0, 0, 3.4), ball: new THREE.SphereGeometry(1, 28, 18), halo: new THREE.RingGeometry(1.12, 1.9, 48),
  anvTop: new RoundedBoxGeometry(2.3, 0.5, 1.15, 2, 0.06), anvMid: new RoundedBoxGeometry(1.0, 0.5, 0.75, 2, 0.06), anvLow: new RoundedBoxGeometry(1.7, 0.4, 1.15, 2, 0.06), ice: new RoundedBoxGeometry(1.75, 2.45, 1.2, 2, 0.12), slash: new THREE.RingGeometry(0.75, 1.5, 40, 1, 0.3, 3.6).rotateX(-Math.PI / 2),
};
// a tiny copy of somebody's avatar (for charms). Feet at y = 0, about 2.1 high
// animation packs: extra moves on top of the normal walk. Offsets are taken off again next frame, so they never pile up
function packPose(c, dt, q) {
  const po = c._po || (c._po = []), add = (o, k, v) => { if (!v) return; o[k] += v; po.push([o, k, v]); }, S = Math.sin, t = c.t, air = c.air, mv = q.mv, ph = q.ph;
  const B = c.body, U = c.upper, H = c.headPivot;
  if (packMove(c, dt, q, add)) return;
  switch (c.pack) {
    case 'ninja': {
      add(B.position, 'y', -0.1 * mv); add(B.rotation, 'x', -0.32 * mv * (0.5 + c.sprintAmt * 0.5)); add(H.rotation, 'x', 0.2 * mv);
      add(c.legR.rotation, 'x', c.legR.rotation.x * 0.35); add(c.legL.rotation, 'x', c.legL.rotation.x * 0.35);
      // a forward flip while going up
      if (air > 0.5 && q.rising) { const f = (c._flip = (c._flip || 0) + dt * 9); { const a = -Math.min(f, Math.PI * 2) * air; add(B.rotation, 'x', a); add(B.position, 'y', 1 - Math.cos(a)); add(B.position, 'z', -Math.sin(a)); } add(c.shinR.rotation, 'x', -1.4 * air); add(c.shinL.rotation, 'x', -1.4 * air); add(c.legR.rotation, 'x', 0.9 * air); add(c.legL.rotation, 'x', 0.9 * air); }
      else c._flip = 0;
      break;
    }
    case 'robot': {
      // steps snap, knees stay straight, the head turns in jerks
      add(c.shinR.rotation, 'x', -c.shinR.rotation.x * 0.8); add(c.shinL.rotation, 'x', -c.shinL.rotation.x * 0.8);
      const st = Math.round(c.legR.rotation.x * 4) / 4 - c.legR.rotation.x; add(c.legR.rotation, 'x', st); add(c.legL.rotation, 'x', -st);
      add(B.position, 'y', (Math.abs(S(ph)) > 0.7 ? 0.03 : 0) * mv); add(H.rotation, 'y', (Math.floor(t * 0.8) % 3 - 1) * 0.35 * q.rest);
      add(U.rotation, 'z', -U.rotation.z * 0.8);
      break;
    }
    case 'zombie': {
      add(B.rotation, 'x', -0.12); add(U.rotation, 'x', -0.14); add(B.rotation, 'z', 0.1 + S(t * 1.3) * 0.05); add(H.rotation, 'z', 0.38); add(H.rotation, 'x', 0.05); if (c.relaxed) for (const [a, d] of [[c.armR, 0], [c.armL, 0.12]]) { add(a.rotation, 'x', 1.5 - d + S(t * 1.7 + d * 9) * 0.07 - a.rotation.x); add(a.rotation, 'z', -a.rotation.z); }
      add(c.legR.rotation, 'x', -c.legR.rotation.x * 0.4); add(c.legL.rotation, 'x', -c.legL.rotation.x * 0.75); add(c.shinL.rotation, 'x', -c.shinL.rotation.x * 0.8);
      add(B.position, 'y', -0.04 - Math.abs(S(ph * 0.5)) * 0.05 * mv);
      break;
    }
    case 'hero': {
      add(U.rotation, 'x', 0.08); add(H.rotation, 'x', 0.04); if (c.relaxed && q.rest > 0.3) for (const [a, d] of [[c.armR, 1], [c.armL, -1]]) { add(a.rotation, 'z', d * 0.5 * q.rest); add(a.rotation, 'x', -0.25 * q.rest); }
      if (air > 0.3 && q.hs > 3) { add(B.rotation, 'x', -1.05 * air); add(B.position, 'z', 0.7 * air); add(H.rotation, 'x', 0.7 * air); if (c.relaxed) { add(c.armR.rotation, 'x', (2.9 - c.armR.rotation.x) * air); add(c.armL.rotation, 'x', (-0.3 - c.armL.rotation.x) * air); } add(c.legR.rotation, 'x', -c.legR.rotation.x * air); add(c.legL.rotation, 'x', -c.legL.rotation.x * air + 0.1 * air); add(c.shinR.rotation, 'x', -c.shinR.rotation.x * air); add(c.shinL.rotation, 'x', -c.shinL.rotation.x * air - 0.2 * air); }
      break;
    }
    case 'bubbly': {
      const h = Math.abs(S(ph)) * 0.2 * mv + Math.abs(S(t * 3.2)) * 0.035 * (1 - mv);
      add(B.position, 'y', h); add(B.rotation, 'z', S(ph) * 0.1 * mv); add(H.rotation, 'z', S(t * 3.2) * 0.12 * (1 - mv) + S(ph) * 0.1 * mv);
      add(c.shinR.rotation, 'x', -Math.abs(S(ph)) * 0.6 * mv); add(c.shinL.rotation, 'x', -Math.abs(S(ph)) * 0.6 * mv);
      break;
    }
    case 'levitate': {
      const f = 0.42 + S(t * 2) * 0.07;
      add(B.position, 'y', f * (q.ground ? 1 : 0.4)); add(B.rotation, 'x', -0.2 * mv);
      add(c.legR.rotation, 'x', -c.legR.rotation.x * 0.85 + 0.12 + S(t * 2) * 0.08); add(c.legL.rotation, 'x', -c.legL.rotation.x * 0.85 + 0.25 - S(t * 2) * 0.08);
      add(c.shinR.rotation, 'x', -c.shinR.rotation.x - 0.15); add(c.shinL.rotation, 'x', -c.shinL.rotation.x - 0.2); if (c.relaxed) for (const [a, d] of [[c.armR, 1], [c.armL, -1]]) add(a.rotation, 'z', d * (0.35 + S(t * 1.6) * 0.1));
      break;
    }
    case 'stylish': {
      add(B.rotation, 'z', S(ph) * 0.11 * mv); add(B.position, 'x', S(ph) * 0.05 * mv); add(U.rotation, 'x', -0.06);
      add(H.rotation, 'x', S(t * 7) * 0.07 * q.rest); add(B.position, 'y', Math.abs(S(t * 3.5)) * 0.03 * q.rest);
      break;
    }
    case 'toon': {
      add(c.legR.rotation, 'x', c.legR.rotation.x * 0.7); add(c.legL.rotation, 'x', c.legL.rotation.x * 0.7); add(B.position, 'y', Math.abs(S(ph)) * 0.1 * mv);
      if (air > 0.3) { add(c.legR.rotation, 'z', 0.55 * air); add(c.legL.rotation, 'z', -0.55 * air); add(B.rotation, 'x', -0.15 * air); }
      if (c.landT > 0.05) add(B.position, 'y', -c.landT * 0.25);
      break;
    }
  }
}
// an invisible leg takes its half of the hip with it
const noLegHip = (h, av) => { if (av.noR && av.noL) h.visible = false; else if (av.noR || av.noL) { h.scale.x = 0.5; h.position.x = av.noR ? -0.194 : 0.194; } };
export function miniFigure(av) {
  const B = blockGeo, P = bodyParts(av), hc = av.skinOpt && (av.skinOpt.metal || av.skinOpt.glow) ? av.skinColor : adCloth.hand(av.skinColor), g = new THREE.Group(), add = (geo, mt, x, y, z, par = g) => { const q = new THREE.Mesh(geo, typeof mt === 'number' ? mat(mt, av.skinOpt) : mt); q.position.set(x, y, z); par.add(q); return q; }, LM = { arm: [], fore: [], thigh: [], shin: [] };
  const torso = add(P.torso, av.shirtMat, 0, 1.2, 0), head = add(BG.head(), av.skinColor, 0, 1.6 + HEAD.y, 0); noLegHip(add(B.hips(), av.hipMat || av.pantsMat, 0, 0.8, 0), av);
  if (av.decalMat) add(B.print(), av.decalMat, 0, 0, 0, torso).rotation.y = Math.PI;
  if (av.backMat) add(B.print(), av.backMat, 0, 0, 0, torso);
  add(BG.face(), av.faceMat || getFaceMat(), 0, 0, 0, head).rotation.y = Math.PI;
  if (av.headless) head.visible = false;
  for (const s of [1, -1]) { const i = s > 0 ? 0 : 1;
    const a = add(P.arm[i], av.armMat, s * 0.62, 1.37, 0); a.rotation.z = s * 0.06; const f = add(P.fore[i], av.foreMat || av.armMat, 0, -0.3, 0, a); if (av.sleeve) adSleeve(f); add(B.hand(), hc, 0, -0.245, 0, f); LM.arm[i] = a; LM.fore[i] = f;
    LM.thigh[i] = add(P.thigh[i], av.pantsMat, s * 0.195, 0.6, 0); const l = (LM.shin[i] = add(P.shin[i], av.shinMat || av.pantsMat, s * 0.195, 0.27, 0)); add(P.shoe[i], av.shoeMat || shoeMat, 0, -0.16, -0.06, l); if (!av.shoeH) add(B.sole(), av.soleMat || soleMat, 0, -0.234, -0.06, l);
    if (i ? av.noL : av.noR) LM.thigh[i].visible = l.visible = false;
  }
  if (av.pet) { const p = buildAccessory(av.pet); if (p) { p.mesh.position.set(0.95, 2.05, 0.1); p.mesh.rotation.y = -0.35; g.add(p.mesh); } }
  for (const id of av.acc) { const a = buildAccessory(id); if (!a) continue; if (a.slot === 'head') { a.mesh.scale.multiplyScalar(HEAD.k); if (av.headless) { a.mesh.position.y += 1.6 + HEAD.y; g.add(a.mesh); } else head.add(a.mesh); } else torso.add(a.mesh); for (const e of a.extra || []) LM[e.at][e.side].add(e.mesh); }
  return g;
}
export const lookOf = (look) => resolveAvatar(look && typeof look.av === 'object' ? look.av : null, outfitById(look && look.outfit));
setCharmFigure((look) => miniFigure(lookOf(look)));
// Roblox-style "break apart" when a character is eliminated
export class Debris {
  constructor(scene) { this.scene = scene; this.items = []; this.props = []; this.fx = null; this.cols = null; }
  burst(c, dir, fin) {
    c.root.updateMatrixWorld(true);
    const list = [...c.parts, c.guns[c.weaponKey]];
    const gen = FIN_DEF[fin];
    this.cols = gen ? gen.parts : null;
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
      const low = p === c.legRMesh || p === c.legLMesh || p === (c.lowers || [])[2] || p === (c.lowers || [])[3];
      it.p0 = m.position.clone(); it.q0 = m.quaternion.clone(); it.low = low; it.late = Math.max(0, m.position.y - c.pos.y) / 2.2; it.own = 1;
      switch (style) {
        case 'abduct': case 'blackhole': case 'freeze': case 'dust': case 'meteor': case 'crush': case 'slice': case 'firework': it.mode = 0; v.set(0, 0, 0); av.set(0, 0, 0); break;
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
    if (gen) this.prop(style, gen, c.pos);
  }
  // extra things in the scene: UFO, meteor, black hole, anvil, ice block
  prop(style, d, pos) {
    const P = (geo, mat, f, len) => { const m = new THREE.Mesh(geo, mat); m.castShadow = false; this.scene.add(m); f(m, 0); this.props.push({ m, f, len, t: 0 }); return m; };
    const x = pos.x, y = pos.y, z = pos.z, std = (o) => new THREE.MeshStandardMaterial(o), glow = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const cl = (v) => Math.max(0, Math.min(1, v)), E = (v) => v * v * (3 - 2 * v);
    if (style === 'abduct') {
      const fly = (m, t) => { const a = E(cl(t / 0.4)), b = cl((t - 2.1) / 0.5); m.position.set(x + (1 - a) * 9 + b * b * 16, y + 6.2 + Math.sin(t * 5) * 0.08 + b * b * 12, z - (1 - a) * 5); };
      P(GEO.disc, std({ color: 0xb9c4d2, metalness: 0.95, roughness: 0.22 }), (m, t) => { fly(m, t); m.rotation.y = t * 4; }, 2.7);
      P(GEO.dome, std({ color: d.color, emissive: d.parts[0], emissiveIntensity: 0.7, transparent: true, opacity: 0.8, roughness: 0.1 }), (m, t) => { fly(m, t); m.position.y += 0.2; }, 2.7);
      P(GEO.ringL, glow(d.parts[0]), (m, t) => { fly(m, t); m.position.y -= 0.14; m.rotation.x = Math.PI / 2; }, 2.7);
      const beam = glow(d.parts[0], 0); P(GEO.beam, beam, (m, t) => { m.position.set(x, y + 3.05, z); beam.opacity = 0.34 * cl((t - 0.35) * 6) * cl((2.1 - t) * 5) * (0.85 + 0.15 * Math.sin(t * 40)); m.rotation.y = t * 2; }, 2.2);
    } else if (style === 'meteor') {
      const k = (t) => cl(t / 0.6);
      P(GEO.rock, std({ color: 0x3a2a24, emissive: d.parts[0], emissiveIntensity: 0.9, roughness: 1, flatShading: true }), (m, t) => { const q = 1 - k(t) * k(t); m.position.set(x + 7 * q, y + 0.7 + 17 * q, z + 5 * q); m.rotation.set(t * 9, t * 6, 0); m.visible = t < 0.6; }, 0.62);
      const tr = glow(d.parts[0], 0.55); P(GEO.trail, tr, (m, t) => { const q = 1 - k(t) * k(t); m.position.set(x + 7 * q, y + 0.7 + 17 * q, z + 5 * q); m.lookAt(x + 70, y + 170, z + 50); m.visible = t < 0.6; }, 0.62);
    } else if (style === 'blackhole') {
      const s = (t) => E(cl(t / 0.45)) * E(cl((2.05 - t) / 0.25));
      P(GEO.ball, new THREE.MeshBasicMaterial({ color: 0x000000 }), (m, t) => { m.position.set(x, y + 1.7, z); m.scale.setScalar(0.001 + 0.42 * s(t)); }, 2.1);
      P(GEO.halo, glow(d.parts[0], 0.9), (m, t) => { m.position.set(x, y + 1.7, z); m.rotation.set(1.25, 0.25, t * 6); m.scale.setScalar(0.001 + 0.62 * s(t)); }, 2.1);
      P(GEO.halo, glow(d.parts[1] || 0xffffff, 0.5), (m, t) => { m.position.set(x, y + 1.7, z); m.rotation.set(1.35, 0.2, -t * 9); m.scale.setScalar(0.001 + 0.85 * s(t)); }, 2.1);
    } else if (style === 'crush') {
      const mat = std({ color: 0x6a7380, metalness: 0.75, roughness: 0.36 }), yy = (t) => y + (t < 0.32 ? 9 * (1 - (t / 0.32) ** 2) : 0) + (t > 1.5 ? (t - 1.5) ** 2 * 30 : 0);
      for (const [g, o] of [[GEO.anvTop, 1.08], [GEO.anvMid, 0.72], [GEO.anvLow, 0.32]]) P(g, mat, (m, t) => m.position.set(x, yy(t) + o, z), 2.3);
    } else if (style === 'freeze') {
      const ice = std({ color: d.color, emissive: d.glow, emissiveIntensity: 0.35, transparent: true, opacity: 0.42, roughness: 0.04, metalness: 0.1, depthWrite: false });
      P(GEO.ice, ice, (m, t) => { m.position.set(x, y + 1.2, z); m.scale.set(1, 0.02 + 0.98 * E(cl(t / 0.25)), 1); m.position.y = y + 1.2 * m.scale.y; m.rotation.y = 0.3; m.visible = t < 1.05; }, 1.06);
    } else if (style === 'slice') {
      const sl = glow(d.parts[1] || 0xffffff, 0); P(GEO.slash, sl, (m, t) => { m.position.set(x, y + 1.15, z); m.rotation.set(0, t * 1.5, -0.42); m.scale.set(0.2 + cl(t / 0.09) * 1.2, 1, 0.2 + cl(t / 0.09) * 1.2); sl.opacity = cl((0.4 - t) * 4); }, 0.42);
    }
  }
  // parts that follow a script instead of just falling. Returns true when it handled this frame
  script(it, i, dt) {
    const m = it.m, t = it.life, st = it.style, S = Math.sin, C = Math.cos;
    const wild = (k, up) => { const a = Math.atan2(it.p0.z - it.cz, it.p0.x - it.cx) + rand(-0.6, 0.6); it.v.set(C(a) * rand(0.5, 1) * k, rand(0.3, 1) * up, S(a) * rand(0.5, 1) * k); it.av.set(rand(-9, 9), rand(-9, 9), rand(-9, 9)); it.grav = 26; it.mode = 1; it.t1 = t; };
    const spin = (a, r, y) => { const a0 = Math.atan2(it.p0.z - it.cz, it.p0.x - it.cx), r0 = Math.hypot(it.p0.x - it.cx, it.p0.z - it.cz); m.position.set(it.cx + C(a0 + a) * r0 * r, y, it.cz + S(a0 + a) * r0 * r); m.quaternion.setFromAxisAngle(UPV, -a).multiply(it.q0); };
    if (it.mode === 1) { if (t > it.t1 + 1.5) { const k = 1 - (t - it.t1 - 1.5) / 0.5; if (k <= 0) { this._kill(i); return true; } m.scale.setScalar(it.s0 * k); } return false; }
    if (st === 'abduct') {
      const u = Math.max(0, t - 0.55), k = Math.max(0.02, 1 - Math.max(0, u - 1.0) / 0.5);
      spin(u * u * 2.6, 1, it.cy + (it.p0.y - it.cy) * k + 1.9 * u * u); m.scale.setScalar(it.s0 * k);
      if (u > 1.5) this._kill(i);
    } else if (st === 'blackhole') {
      const u = Math.max(0, (t - 0.35 - (1 - it.late) * 0.25) / 1.15), e = Math.min(1, u * u);
      spin(e * 9, 1 + S(Math.min(1, u) * 3.1) * 1.6 - e, it.p0.y + (it.cy + 0.6 - it.p0.y) * e); m.scale.setScalar(Math.max(0.001, it.s0 * (1 - e * 0.95)));
      if (u >= 1) this._kill(i);
    } else if (st === 'freeze') { if (t > 1.05) { wild(6, 5); if (this.fx) this.fx.emit(m.position, 4, { color: [0xffffff, 0xbfefff], speed: 4, up: 2, life: 0.7, size: 0.07, grav: 12 }); } }
    else if (st === 'meteor') { if (t > 0.6) wild(13, 13); }
    else if (st === 'firework') {
      if (t < 0.85) { const u = t / 0.85; spin(u * 7, 1 - u * 0.5, it.p0.y + 8.5 * (1 - (1 - u) ** 2)); m.scale.setScalar(it.s0 * (1 - u * 0.35)); if (this.fx && Math.random() < 0.25) this.fx.emit(m.position, 1, { color: [0xffd23f, 0xff7020], speed: 0.6, up: -3, life: 0.4, size: 0.1, grav: 0 }); }
      else { wild(9, 7); it.grav = 9; it.t1 = t - 0.7; }
    } else if (st === 'dust') {
      const u = t - 0.15 - it.late * 1.0;
      if (u > 0) {
        const k = Math.max(0, 1 - u / 0.55);
        if (this.fx) this.fx.emit(m.position, 1 + (Math.random() < 0.5), { color: this.cols || [0xcbbfa6], speed: 1.2, up: 1.6, life: 1.1, size: 0.07, grav: -0.25 });
        m.scale.set(it.s0 * k, it.s0 * (0.3 + 0.7 * k), it.s0 * k); m.position.x += dt * 0.5; m.position.y += dt * 0.35;
        if (k <= 0) this._kill(i);
      }
    } else if (st === 'crush') {
      if (t > 0.3) { const f = it.low ? 0.05 : 0.07 + it.late * 0.05; m.quaternion.copy(it.q0); m.scale.set(it.s0 * 1.75, it.s0 * 0.07, it.s0 * 1.75); m.position.set(it.cx + (it.p0.x - it.cx) * 1.9, it.floor + f, it.cz + (it.p0.z - it.cz) * 1.9); }
      if (t > 3) { const k = 1 - (t - 3) / 0.5; m.scale.multiplyScalar(Math.max(0.001, k)); if (k <= 0) this._kill(i); }
    } else if (st === 'slice') {
      if (it.low || it.p0.y < it.floor + 0.75) { if (t > 0.75) { it.mode = 1; it.t1 = t + 0.6; it.v.set(rand(-0.6, 0.6), 0.5, rand(-0.6, 0.6)); it.av.set(1.6, 0, 1.2); it.grav = 26; } }
      else if (t > 0.1 && t < 0.62) { const u = (t - 0.1) / 0.52; m.position.set(it.p0.x + u * u * 0.75, it.p0.y - u * u * 0.34, it.p0.z); }
      else if (t >= 0.62) { it.mode = 1; it.t1 = t + 0.7; it.v.set(2.6, 0.6, rand(-0.4, 0.4)); it.av.set(0, 0, -3.2); it.grav = 26; }
    }
    return it.mode !== 1;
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
    for (let i = this.props.length - 1; i >= 0; i--) { const q = this.props[i]; q.t += dt; if (q.t >= q.len) { this.scene.remove(q.m); q.m.material.dispose(); this.props.splice(i, 1); } else q.f(q.m, q.t); }
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i], m = it.m;
      it.life += dt;
      if (it.mode !== undefined && this.script(it, i, dt)) continue;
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
  clear() { for (const it of this.items) this.scene.remove(it.m); this.items.length = 0; for (const q of this.props) { this.scene.remove(q.m); q.m.material.dispose(); } this.props.length = 0; }
}
