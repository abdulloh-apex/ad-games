import * as THREE from 'three';
import { drawTime, drawPose, showTime, showPose } from './draws.js';
import { updateSun } from './sunweapon.js';
import { Ribbon, skinFx, isKeySkin, isIceSkin, BASE_FX, trailEnds } from './skinfx.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeSwirl, drawSwirl, deflectAmt, deflectSpin } from './blade.js';
import { makeWeaponMesh, WEAPONS, wrapMaterial, attachCharm, attachAura } from './weapons.js';
import { wrapFor, skinTheme, priceOf, rarity } from './catalog.js';
import { damp, clamp, rand } from './util.js';
import { sample, sigFor } from './sigs.js';
// keyframes from sigs.js -> the pose format that pose() takes
const _S = {}, _Z = () => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 });
const _SD = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, sx: 1, g: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sy: 1 }, L: _Z(), R2: _Z(), L2: _Z(), RB: _Z(), LB: _Z() };
function sigD(keys, p) {
  const k = sample(keys, p, _S), d = _SD;
  d.x = k.x; d.y = k.y; d.z = k.z; d.rx = k.rx; d.ry = k.ry; d.rz = k.rz; d.s = k.s;
  d.g.x = k.gx; d.g.y = k.gy; d.g.z = k.gz; d.g.rx = k.grx; d.g.ry = k.gry; d.g.rz = k.grz;
  d.L.x = k.Lx; d.L.y = k.Ly; d.L.z = k.Lz;
  return d;
}

// First-person arms + weapon in their own render pass. Motion uses damped springs for a weighty feel.
class Spring {
  constructor(k = 170, c = 16) { this.x = 0; this.v = 0; this.k = k; this.c = c; }
  update(dt, target = 0) {
    const n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n;
    for (let i = 0; i < n; i++) { this.v += (-this.k * (this.x - target) - this.c * this.v) * h; this.x += this.v * h; }
    return this.x;
  }
}
const HIP = { two: [0.16, -0.165, -0.42], heavy: [0.19, -0.21, -0.46], shoulder: [0.17, -0.14, -0.38], one: [0.15, -0.15, -0.42], melee: [0.17, -0.18, -0.4], long: [0.2, -0.2, -0.36], util: [0.17, -0.17, -0.4] };
const _dfp = new THREE.Vector3(), _dq = new THREE.Quaternion(), _dq2 = new THREE.Quaternion(), _dx = new THREE.Vector3(1, 0, 0), _dz = new THREE.Vector3(0, 0, 1);
// how blades are held, so you can see them: [x, y, z, turn x, turn y, turn z]
const HOLD = { shield: [-0.4, -0.13, -0.2, 0.05, 0.34, 0.05], spear: [0, 0.02, 0.1, 0.1, 0.12, 0], maul: [0, 0.02, 0, 0.72, 0.3, -0.35], trowel: [0, 0.01, 0, 0.42, 0.3, -0.4], davidsun: [0.5, 0.55, 0, 0, 0, 0], knife: [0, 0.015, 0, 0.6, 0.42, -1.14], katana: [0, 0.01, 0, 0.62, 0.42, -1.14], voidedge: [0, 0.01, 0, 0.62, 0.42, -1.14], shadowreaper: [0, 0.02, 0, 0.92, 0.12, -1.25], scythe: [0, 0.02, 0, 0.92, 0.12, -1.25], axe: [0, 0.01, 0, 0.82, 0.2, 1.75], crownblade: [0, 0.01, 0, 0.6, 0.34, -1.14], chainsaw: [0, 0.02, 0, 0.16, 0.16, 0.12], warhorn: [0.01, 0.1, -0.02, 0.1, 0.9, 0] };
const S = 0.6; // weapon scale in first person
// rarer skins get fancier animations: 3 Epic, 4 Legendary, 5 Mythic, 6 Godly
const TIER_COL = { 3: [0xb04cff, 0xe2b8ff], 4: [0xff4d4d, 0xffb0b0], 5: [0xffd23f, 0xfff0a0], 6: [0xfff27a, 0x7ffcff, 0xff7af0, 0xffffff] };
const MAXP = 160;
const _pv = new THREE.Vector3(), _pv2 = new THREE.Vector3(), _pv3 = new THREE.Vector3(), _pv4 = new THREE.Vector3(), _flow = new THREE.Vector3(), _pvM = new THREE.Vector3();
function sparkTex() {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

function flashTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(0.25, 'rgba(255,210,90,0.95)'); gr.addColorStop(1, 'rgba(255,120,0,0)');
  g.fillStyle = gr;
  g.translate(32, 32);
  for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(-4, 0); g.lineTo(0, -31); g.lineTo(4, 0); g.fill(); }
  g.beginPath(); g.arc(0, 0, 13, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const FLASH_TEX = flashTexture();
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export class ViewModel {
  constructor() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.01, 10);
    this.scene.add(new THREE.HemisphereLight(0xeef6ff, 0x5a5448, 1.4));
    const d = new THREE.DirectionalLight(0xffffff, 2.2);
    d.position.set(0.6, 1.2, 0.4);
    this.scene.add(d);
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.models = {};
    this.key = null;
    this.flashMat = new THREE.MeshBasicMaterial({ map: FLASH_TEX, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.flashGeo = new THREE.PlaneGeometry(0.22, 0.22);
    this.sw = { x: new Spring(120, 14), y: new Spring(120, 14) };
    this.rc = { z: new Spring(260, 20), x: new Spring(200, 16), y: new Spring(200, 16), r: new Spring(200, 16) };
    this.landS = new Spring(160, 14);
    this.equip = new Spring(140, 15);
    this.pos = new THREE.Vector3();
    // sparkles for rare skins
    this.pGeo = new THREE.BufferGeometry();
    this.pPos = new Float32Array(MAXP * 3); this.pCol = new Float32Array(MAXP * 4);
    this.pGeo.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3));
    this.pGeo.setAttribute('color', new THREE.BufferAttribute(this.pCol, 4));
    this.pts = new THREE.Points(this.pGeo, new THREE.PointsMaterial({ size: 0.028, map: sparkTex(), vertexColors: true, transparent: true, toneMapped: false, depthWrite: false, depthTest: false }));
    this.pts.frustumCulled = false; this.pts.renderOrder = 10;
    this.scene.add(this.pts);
    this.swirl = makeSwirl(0.5, 0x7fe3ff, true); this.scene.add(this.swirl); this.clashT = 0; this.dashT = 0;
    this.parts = []; this.sparkT = 0; this.heavyT = 0; this.dthrowT = 0;
    this.adsAmt = 0; this.sprintAmt = 0; this.flashT = 0; this.slash = 0; this.slashDir = 1; this.throwT = 0; this.cylRot = 0; this.t = 0; this.inspT = 0; this.detT = 0;
  }

  // (re)build the four weapon models for this loadout, wrap and outfit
  setup(loadout, outfit, wrap) {
    this.args = [loadout, outfit, wrap];
    if (!this.texHook) { this.texHook = true; addEventListener('texmodel', (e) => { const a = this.args; if (a && a[0].includes(e.detail)) { const k = this.key; this.setup(...a); if (k && k !== a[0][0]) this.setWeapon(k); } }); } // the real model arrived after the match started
    for (const k in this.models) this.root.remove(this.models[k]);
    this.models = {};
    const av = outfit.av || null;
    const skin = av ? new THREE.MeshStandardMaterial({ color: av.skinColor, roughness: av.skinOpt.metal ? 0.3 : 0.55, metalness: av.skinOpt.metal ? 0.6 : 0, emissive: av.skinOpt.glow || 0 })
      : new THREE.MeshStandardMaterial({ color: outfit.skin, roughness: outfit.metal ? 0.3 : 0.55, metalness: outfit.metal ? 0.6 : 0, emissive: outfit.glow || 0 });
    const sleeve = av ? av.armMat : skin;
    const handGeo = new RoundedBoxGeometry(0.13, 0.13, 0.13, 4, 0.034);
    const armGeo = new RoundedBoxGeometry(0.14, 0.14, 0.62, 4, 0.028).translate(0, 0, 0.37);
    const arm = (x, y, z, rx, ry) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(handGeo, skin), new THREE.Mesh(armGeo, sleeve));
      g.position.set(x, y, z);
      g.rotation.set(rx, ry, 0, 'YXZ');
      g.userData.base = g.position.clone();
      g.userData.rot = g.rotation.clone();
      return g;
    };
    const src = outfit || {};
    for (const k of loadout) {
      const w = WEAPONS[k];
      const g = new THREE.Group();
      const inner = new THREE.Group();
      const SC = S * (w.vmScale || 1);
      inner.scale.setScalar(SC);
      g.add(inner);
      const wm = wrapMaterial(wrapFor(k, src.wraps, wrap));
      const gun = makeWeaponMesh(k, { material: wm, dot: true, skin: skinTheme(src.skins, k) });
      gun.updateMatrixWorld(true);
      const gbb = new THREE.Box3().setFromObject(gun); // size of this exact model (skins too), before charm/aura
      if (src.charm && /gun|rocket|melee/.test(w.type)) {
        // the charm hangs in front of your arm, so you can always see it
        const c = attachCharm(gun, src.charm);
        if (c) { c.traverse((o) => { o.renderOrder = 50; }); const h = c.userData.hook; h.renderOrder = 49; h.onBeforeRender = (r) => r.clearDepth(); }
      }
      if (w.aura || src.aura) attachAura(gun, w.aura || src.aura, false, true);
      const hold = new THREE.Group(), hp = HOLD[k]; inner.add(hold); hold.add(gun);
      if (hp) { hold.position.set(hp[0], hp[1], hp[2]); hold.rotation.set(hp[3], hp[4], hp[5]); }
      else if (w.hands === 'util') hold.position.set(0, 0.045 - Math.min(0, gbb.min.y), -0.015); // on top of the open hand
      const hold0 = hold.quaternion.clone();
      const h = w.hands;
      let R, L = null;
      if (h === 'two' || h === 'shoulder') { R = arm(0, -0.1, 0.05, 0.5, 0.18); L = arm(-0.01, -0.04, w.fore, 0.55, -0.55); }
      else if (h === 'heavy') { R = arm(0, -0.1, 0.07, 0.45, 0.2); L = arm(-0.035, 0.145, -0.06, 1.02, -1.15); }
      else if (h === 'one') { R = arm(0, -0.09, 0.03, 0.45, 0.2); L = arm(-0.045, -0.08, 0.0, 0.5, -0.5); }
      else if (h === 'none') { R = arm(0, 0, 0.06, 0.45, 0.25); R.visible = false; } // David's Weapon floats by itself
      else R = arm(0, 0, 0.06, 0.45, 0.25);
      inner.add(R);
      if (L) inner.add(L);
      let rg = null, lg = null, gun2 = null;
      if (w.dual) {
        // one in each hand
        // daggers tip up and a bit bigger so you can see the blades over your hands
        const tilt = w.key === 'daggers' ? 0.75 : 0, big = w.key === 'daggers' ? 1.45 : 1;
        const h1 = new THREE.Group(); h1.rotation.x = tilt; h1.rotation.z = tilt ? 1.57 : 0; h1.scale.setScalar(big); h1.position.y = tilt ? 0.03 : 0; h1.add(gun);
        rg = new THREE.Group(); rg.add(h1, R); inner.add(rg);
        const glove = w.key === 'fists'; if (glove) { h1.scale.setScalar(1.28); R.children[0].visible = false; }
        gun2 = makeWeaponMesh(k, { material: wm, dot: true, skin: skinTheme(src.skins, k) });
        if (src.aura) attachAura(gun2, src.aura, false, true);
        const h2 = new THREE.Group(); h2.rotation.x = tilt; h2.rotation.z = tilt ? -1.57 : 0; h2.scale.setScalar(big); h2.position.y = h1.position.y; h2.add(gun2);
        const LA = arm(0, 0, 0.06, 0.45, -0.25); if (glove) { h2.scale.set(-1.28, 1.28, 1.28); LA.children[0].visible = false; }
        lg = new THREE.Group(); lg.add(h2, LA); lg.position.set(-0.56, 0, 0); lg.rotation.y = 0.12;
        inner.add(lg);
      }
      const sk = src.skins && src.skins[k], wr = wrapFor(k, src.wraps, wrap);
      const tierOf = (pr) => +rarity(pr)[1].slice(1);
      const tier = w.owner ? 6 : Math.max(sk ? tierOf(priceOf(sk)) : 1, wr && wr.id !== 'w_none' ? tierOf(wr.price || 0) : 1);
      const fl = new THREE.Group();
      const p1 = new THREE.Mesh(this.flashGeo, this.flashMat), p2 = new THREE.Mesh(this.flashGeo, this.flashMat);
      p2.rotation.y = Math.PI / 2;
      fl.add(p1, p2);
      fl.position.copy(gun.userData.muzzle); if (w.sun) { hold.updateMatrix(); fl.position.applyMatrix4(hold.matrix); fl.scale.setScalar(0.4); }
      fl.visible = false;
      inner.add(fl);
      if (w.kind === 'satchel') {
        const det = makeWeaponMesh('detonator', { material: wm });
        det.position.set(-0.32, 0.02, 0.06);
        det.rotation.set(0.5, 0.3, 0.15);
        det.visible = false;
        const LH = arm(-0.32, -0.04, 0.08, 0.5, -0.35);
        LH.visible = false;
        inner.add(det, LH);
        g.userData.det = det; g.userData.LH = LH;
      }
      const sight = w.sight;
      let ads = null;
      if (sight) {
        const one = h === 'one';
        const dist = Math.max(one ? 0.42 : 0.3, -sight[1] * SC + 0.22);
        // aim just over the top of the gun, so the gun never covers what you are aiming at
        const top = w.scope ? sight[0] : Math.max(sight[0], gbb.max.y + 0.014);
        ads = new THREE.Vector3(0, -top * SC, -dist - sight[1] * SC);
        if (h === 'heavy') ads = new THREE.Vector3(0.09, -0.19, -0.44);
        if (w.adsSide) ads = new THREE.Vector3(...w.adsSide);
      }
      const hipKey = w.hip ? null : w.type === 'melee' && w.long ? 'long' : h;
      Object.assign(g.userData, { theme: skinTheme(src.skins, k), gun, inner, hold, hold0, R, L, flash: fl, ads, hip: new THREE.Vector3(...(w.hip || HIP[hipKey])), w, rg, lg, gun2, tier });
      g.visible = false;
      this.root.add(g);
      this.models[k] = g;
    }
    this.key = null;
    this.setWeapon(loadout[0]);
  }
  resize(aspect) { this.camera.aspect = aspect; this.camera.updateProjectionMatrix(); }
  setWeapon(k) {
    if (this.key === k || !this.models[k]) return;
    if (this.key) this.models[this.key].visible = false;
    this.key = k;
    this.models[k].visible = true;
    this.equip.x = 0.55; this.equip.v = 0;
    this.inspT = 0;
    const w = this.models[k].userData.w;
    this.drawDur = drawTime(k, this.models[k].userData.theme); this.unlocked = false;
    this.sig = sigFor(k, this.models[k].userData.theme); this.sigSw = 0; this.sigP = null; this.combo = 0;
    if (this.sig && this.sig.draw) this.drawDur = this.sig.draw[0];
    if (this.sigRibbon) this.sigRibbon.clear();
    if (this.ribbon) this.ribbon.clear();
    this.drawT = this.drawDur;
    this.heavyT = 0; this.dthrowT = 0;
    this.pos.copy(this.models[k].userData.hip);
    this.burstPending = this.models[k].userData.tier >= 3 ? 0.12 : 0;
  }
  fire(kind, w) {
    const m = this.models[this.key];
    this.inspT = 0;
    if (kind === 'detonate') { this.detT = 1; return; }
    if (kind === 'clash') { this.clashT = 1; this.swirl.userData.flash = 1; this.rc.z.v += 2.2; this.rc.r.v += rand(-4, 4); return; }
    const sp = this.sig && this.sig[kind === 'heavy' ? '_' : kind];
    if (sp && (kind === 'cast' || kind === 'slam' || kind === 'dash' || kind === 'cloak' || kind === 'shield')) { this.sigP = { c: sp, t: 0, hit: false }; this.sigSw = 0; this.castB = 1; return; }
    if (kind === 'shield') kind = 'cast';
    if (kind === 'dash') { this.dashT = 1; return; }
    if (kind === 'cast') { this.castT = 1; this.castB = 1; return; }
    if (kind === 'slam') { this.slamT = 1; this.castB = 1; return; }
    if (kind === 'cloak') { this.cloakT = 1; this.castB = 1; return; }
    if (kind === 'heavy') { this.slash = 0; this.heavyT = 1; return; }
    if (kind === 'dthrow') { this.dthrowT = 1; return; }
    if (kind === 'gun') {
      const r = (w && w.recoil) || 0.01;
      const heavy = r * 40;
      this.rc.z.v += 0.6 + heavy * 0.9;
      this.rc.x.v += 2 + heavy * 4;
      this.rc.y.v += rand(-1, 1) * (0.6 + heavy);
      this.rc.r.v += rand(-1, 1) * (0.8 + heavy);
      this.flashT = 0.045; this.slideK = 1;
      m.userData.flash.rotation.z = Math.random() * Math.PI;
      m.userData.flash.scale.setScalar(rand(0.8, 1.25) * (w && w.hands === 'one' ? 0.75 : w && w.key === 'shotgun' ? 1.5 : 1));
      if (w && w.rel === 'cyl') this.cylRot += Math.PI / 3;
      if (this.sig && !this.sig.cosmetic) { this.rc.x.v += 1.8; this.rc.z.v += 0.5; this.rc.r.v += rand(-1.5, 1.5); this.rc.y.v += rand(-0.6, 0.6); }
    } else if (kind === 'melee' && this.sig && this.sig.swings) {
      // combo: each swing that comes soon after the last one is the next cut of the set
      const gap = this.t - (this.lastSw ?? -9), win = Math.max(w ? w.rate || 0 : 0, w ? w.swing || 0.4 : 0.4) + 0.5;
      this.combo = gap < win ? (this.combo + 1) % this.sig.swings.length : 0;
      this.lastSw = this.t; this.sigSw = 1; this.sigHit = false; this.sigP = null; this.slash = 0;
      this.sigDur = (w && w.swing || 0.45) * (this.combo === 2 ? 1.3 : 1.08);
    } else if (kind === 'melee') { this.slash = 1; this.slashDir = -this.slashDir; }
    else if (kind === 'throw') this.throwT = 1;
  }
  // weapon inspect (T): each weapon type gets its own little show-off
  inspect() {
    const m = this.models[this.key];
    if (!m || this.inspT > 0) return;
    const w = m.userData.w;
    this.inspDur = w.type === 'melee' ? (w.long ? 2.2 : 1.9) : w.type === 'gun' || w.type === 'rocket' ? 2.8 : 1.6;
    this.inspDur = showTime(this.key, m.userData.theme) || this.inspDur;
    if (this.sig && this.sig.inspect) this.inspDur = this.sig.inspect[0];
    this.inspT = this.inspDur;
  }
  get inspecting() { return this.inspT > 0; }
  landed(v) { this.landS.v -= Math.min(2.5, v * 0.12); }

  update(dt, s) {
    this.root.visible = !s.emote;
    this.t += dt;
    const m = this.models[this.key];
    if (!m) return;
    const u = m.userData, w = u.w;
    if (u.gun && u.gun.userData.sun) updateSun(u.gun.userData.sun, this.t);
    const scope = w.scope && s.ads;
    this.adsAmt = damp(this.adsAmt, s.ads && u.ads ? 1 : 0, w.scope ? 12 : 16, dt);
    this.sprintAmt = damp(this.sprintAmt, s.sprint ? 1 : 0, 9, dt);
    const target = u.hip.clone();
    if (u.ads) target.lerp(u.ads, this.adsAmt);
    this.pos.lerp(target, 1 - Math.exp(-28 * dt));
    const ads = this.adsAmt;
    const sx = this.sw.x.update(dt, clamp(-s.dx * 0.0011, -0.07, 0.07));
    const sy = this.sw.y.update(dt, clamp(s.dy * 0.0011, -0.07, 0.07));
    const rz = this.rc.z.update(dt), rxk = this.rc.x.update(dt), ryk = this.rc.y.update(dt), rr = this.rc.r.update(dt);
    const land = this.landS.update(dt);
    const eq = this.equip.update(dt);
    const sprint = this.sprintAmt;
    const bobK = (1 - ads * 0.88) * s.moveAmt * (1 + sprint * 0.9);
    const bx = Math.sin(s.phase) * 0.013 * bobK;
    const by = -Math.abs(Math.cos(s.phase)) * 0.011 * bobK;
    const idle = Math.sin(this.t * 1.7) * 0.0025 * (1 - ads), idle2 = Math.sin(this.t * 1.1) * 0.0015 * (1 - ads);
    const swayK = 1 - ads * 0.75;
    const air = clamp(-s.velY * 0.0025, -0.03, 0.03) * (1 - ads);
    const r = this.root;
    r.position.set(this.pos.x + bx + sx * swayK + idle2, this.pos.y + by + sy * swayK + idle + land * 0.04 + air - sprint * 0.05 - eq * 0.32, this.pos.z + rz * 0.02 * (1 - ads * 0.5));
    if (s.draw > 0) { r.position.z += s.draw * 0.06; r.position.x += s.draw * 0.012; r.position.y += Math.sin(this.t * 34) * 0.0012 * s.draw; }
    let rx = rxk * 0.03 * (1 - ads * 0.5) + sy * 1.5 * swayK - sprint * 0.4 - eq * 0.9 + land * 0.05;
    let ry = sx * 2 * swayK + ryk * 0.02 + sprint * 0.6;
    let rzz = sx * 2.5 * swayK + bx * 2 - s.slide * 0.3 + rr * 0.02 - s.strafe * 0.05 * (1 - ads) + sprint * 0.2;

    // reload animations
    const subs = u.gun.userData.subs;
    const rp = s.reloadP;
    for (const n in subs) if (n !== 'cyl' || rp < 0) subs[n].position.copy(subs[n].userData.base); // moving parts start from their own place every frame
    if (u.L) { u.L.position.copy(u.L.userData.base); }
    if (u.lg) { u.rg.position.set(0, 0, 0); u.rg.rotation.set(0, 0, 0); u.lg.position.set(-0.56, 0, 0); u.lg.rotation.set(0, 0.12, 0); }
    if (subs.mag) { subs.mag.position.copy(subs.mag.userData.base); subs.mag.visible = true; }
    if (subs.cyl && rp < 0) subs.cyl.position.x = subs.cyl.userData.base.x;
    if (subs.rocket) subs.rocket.visible = !s.empty || (rp >= 0.6);
    if (rp >= 0) {
      const env = Math.sin(clamp(rp, 0, 1) * Math.PI);
      if (w.rel === 'mag' && this.sig && this.sig.reload) {
        const k = sample(this.sig.reload, rp, _S);
        r.position.x += k.x; r.position.y += k.y; r.position.z += k.z; rx += k.rx; ry += k.ry; rzz += k.rz;
        if (u.L) { u.L.position.x += k.Lx; u.L.position.y += k.Ly; u.L.position.z += k.Lz; }
        if (subs.mag) { subs.mag.position.y -= k.mag; subs.mag.visible = k.mag < 0.3; }
        if (rp > 0.6 && rp < 0.64 && !this.slapped) { this.slapped = true; this.rc.y.v += 1.2; this.rc.r.v += 2; }
        if (rp < 0.5) this.slapped = false;
      } else if (w.rel === 'mag') {
        rzz += env * 0.55; rx -= env * 0.3;
        r.position.y -= env * 0.06;
        if (subs.mag) {
          const out = sm(0.12, 0.32, rp), back = sm(0.55, 0.75, rp);
          subs.mag.position.y -= (out - back) * 0.35 + (out > 0.99 && back < 0.01 ? 0.2 : 0);
          subs.mag.visible = !(out > 0.99 && back < 0.01);
        }
        if (u.L) { const k = sm(0.05, 0.3, rp) - sm(0.7, 0.92, rp); u.L.position.y -= k * 0.22; u.L.position.z += k * 0.25; }
        if (rp > 0.8) rx += Math.sin((rp - 0.8) / 0.2 * Math.PI) * 0.12;
      } else if (w.rel === 'shell') {
        rzz += env * 0.7; rx -= env * 0.15;
        if (u.L) { const k = env * (0.5 + 0.5 * Math.abs(Math.sin(rp * Math.PI * 6))); u.L.position.y -= k * 0.12; u.L.position.z += k * 0.18; }
      } else if (w.rel === 'cyl') {
        rzz += env * 1.0; rx -= env * 0.2;
        if (subs.cyl) { subs.cyl.position.x = subs.cyl.userData.base.x - env * 0.07; this.cylRot += dt * 12 * env; }
      } else if (w.rel === 'rocket') {
        rx -= env * 0.5; r.position.y -= env * 0.1; rzz += env * 0.2;
      }
    }
    if (subs.cyl) subs.cyl.rotation.z = damp(subs.cyl.rotation.z, this.cylRot, 16, dt);
    if (subs.pump) {
      const k = s.pumpP > 0 ? Math.sin(s.pumpP * Math.PI) : 0;
      subs.pump.position.z = subs.pump.userData.base.z + k * 0.12;
      if (u.L) u.L.position.z += k * 0.12 * S;
      rx += k * 0.06;
    }
    if (subs.bolt) {
      const k = s.boltP > 0 ? Math.sin(s.boltP * Math.PI) : 0;
      subs.bolt.position.z = subs.bolt.userData.base.z + k * 0.1;
      subs.bolt.rotation.z = -k * 0.8;
      rzz += k * 0.15;
    }
    if (subs.barrels) subs.barrels.rotation.z += s.spin * dt * 40;
    // melee swings alternate direction
    if (this.slash > 0) {
      this.slash = Math.max(0, this.slash - dt / (w.swing || 0.32));
      const p = 1 - this.slash, e = p < 0.28 ? sm(0, 0.28, p) : 1 - sm(0.28, 1, p), d = this.slashDir;
      const big = w.long ? 1.4 : 1;
      if (u.lg) {
        // left and right hand take turns
        const hand = d > 0 ? u.rg : u.lg, sx = d > 0 ? 1 : -1;
        if (w.key === 'fists') { hand.position.z -= e * 0.62; hand.position.x -= sx * e * 0.16; hand.position.y += e * 0.06; hand.rotation.x = e * 0.15; }
        else { hand.position.z -= e * 0.5; hand.position.y += e * 0.07; hand.rotation.x = -e * 0.35; hand.rotation.z = sx * e * 0.45; }
        rzz += d * e * 0.06; rx += e * 0.04;
      } else if (w.key === 'fists') { r.position.z -= e * 0.34; r.position.x -= d * e * 0.12; rx += e * 0.1; rzz += d * e * 0.25; }
      else if (w.key === 'chainsaw') { r.position.z -= e * 0.1; rx += e * 0.12; }
      else if (w.key === 'daggers') { r.position.z -= e * 0.25; ry += d * e * 0.4; rzz += d * e * 0.6; }
      else if (w.key === 'axe') { rx -= e * 1.3 - sm(0.3, 1, p) * 1.3; r.position.y += e * 0.12; r.position.z -= e * 0.1; rzz += d * e * 0.3; }
      else {
        ry += d * (e * 1.1 * big - 0.2 * e); rzz += d * e * 0.9 * big; rx += e * 0.35;
        r.position.x -= d * e * 0.2 * big; r.position.z -= e * 0.12;
      }
    }
    // chainsaw rumbles while held out, energy weapons hum
    if (w.key === 'chainsaw') { r.position.x += (Math.random() - 0.5) * 0.006; r.position.y += (Math.random() - 0.5) * 0.006; }
    // bow / crossbow: pull the string back while reloading
    if ((w.key === 'bow' || w.key === 'crossbow') && s.reloadP >= 0) { const k = Math.sin(s.reloadP * Math.PI); r.position.z += k * 0.08; rzz += k * 0.25; rx -= k * 0.1; }
    if (this.throwT > 0) {
      this.throwT = Math.max(0, this.throwT - dt / 0.35);
      const p = 1 - this.throwT, e = p < 0.35 ? -sm(0, 0.35, p) * 0.6 : Math.sin((p - 0.35) / 0.65 * Math.PI);
      rx += e * 0.9; r.position.z -= Math.max(0, e) * 0.22; r.position.y += e * 0.08;
    }
    if (s.healP >= 0 && w.type === 'heal') {
      const k = Math.sin(s.healP * Math.PI);
      r.position.x -= k * 0.14; r.position.y += k * 0.06; rx += k * 0.5; ry -= k * 0.5;
    }
    // ---- inspect
    const gunM = u.gun;
    gunM.rotation.set(0, 0, 0);
    gunM.position.set(0, 0, 0);
    if (u.gun2) { u.gun2.rotation.set(0, 0, 0); u.gun2.position.set(0, 0, 0); }
    if (this.inspT > 0) {
      if (s.ads || s.reloadP >= 0 || s.sprint) this.inspT = 0;
      this.inspT = Math.max(0, this.inspT - dt);
      const p = 1 - this.inspT / this.inspDur, special = showTime(this.key, u.theme) > 0;
      if (this.sig && this.sig.inspect) {
        [rx, ry, rzz] = this.pose(sigD(this.sig.inspect[1], p), 1, u, m, gunM, r, rx, ry, rzz);
        if (subs.mag) { subs.mag.position.y -= _S.mag; if (u.L) u.L.position.y -= _S.mag * 0.8; }
        if (Math.random() < dt * 30) this.burst(u, 1, 0.5);
      }
      else if (special) { [rx, ry, rzz] = this.pose(showPose(this.key, p, u.theme), 1, u, m, gunM, r, rx, ry, rzz); if (Math.random() < dt * 40) this.burst(u, 1, 0.5); }
      else if (w.type === 'gun' || w.type === 'rocket') {
        const a = sm(0, 0.2, p) - sm(0.42, 0.56, p), b = sm(0.42, 0.56, p) - sm(0.82, 1, p);
        ry += a * 0.95 - b * 0.55; rzz += a * 0.85 - b * 0.35; rx += b * 0.55 - a * 0.12;
        r.position.x -= a * 0.07 + b * 0.02; r.position.y += a * 0.05 + b * 0.04; r.position.z += a * 0.06 + b * 0.03;
        const mid = sm(0.5, 0.58, p) - sm(0.68, 0.76, p);
        if (subs.mag) { subs.mag.position.y -= mid * 0.09; if (u.L) { u.L.position.y -= mid * 0.08; u.L.position.z += mid * 0.06; } }
        if (subs.pump) subs.pump.position.z += mid * 0.12;
        if (subs.bolt) { subs.bolt.position.z += mid * 0.1; subs.bolt.rotation.z = -mid * 0.8; }
        if (subs.cyl) { subs.cyl.position.x = subs.cyl.userData.base.x - mid * 0.07; this.cylRot += dt * 14 * mid; }
        if (subs.barrels) subs.barrels.rotation.z += dt * 12 * (a + b);
      } else if (w.type === 'melee') {
        if (!w.long) {
          // knife flip: toss it up, spin twice, catch
          const up = sm(0.2, 0.42, p) - sm(0.5, 0.72, p), spin = sm(0.22, 0.7, p);
          gunM.position.y = up * 0.35;
          gunM.rotation.x = spin * Math.PI * 4;
          const a = sm(0, 0.15, p) - sm(0.85, 1, p);
          ry += a * 0.5; rzz += a * 0.3; r.position.x -= a * 0.05;
          rx += up * 0.15;
        } else {
          // blade twirl, then admire the edge
          const tw = sm(0.08, 0.5, p), a = sm(0.5, 0.65, p) - sm(0.85, 1, p);
          gunM.rotation.z = tw * Math.PI * 2;
          ry += a * 0.9; rzz -= a * 0.6; rx += a * 0.2; r.position.x -= a * 0.08;
          rx += Math.sin(tw * Math.PI) * 0.2;
        }
      } else {
        const up = sm(0.15, 0.4, p) - sm(0.45, 0.7, p);
        gunM.position.y = up * 0.25;
        gunM.rotation.y = sm(0.15, 0.7, p) * Math.PI * 2;
        rx += up * 0.2;
      }
    }
    // ---- signature combo swings (sigs.js)
    if (this.sigSw > 0) {
      this.sigSw = Math.max(0, this.sigSw - dt / this.sigDur);
      const p = 1 - this.sigSw;
      [rx, ry, rzz] = this.pose(sigD(this.sig.swings[this.combo] || this.sig.swings[0], p), 1, u, m, gunM, r, rx, ry, rzz);
      if (!this.sigHit && p > 0.4) { this.sigHit = true; if (this.onShake) this.onShake(this.sig.shake ? this.sig.shake[this.combo] : 0.006); this.rc.r.v += (this.combo === 1 ? -1 : 1) * 3; }
    }
    if (this.sig && !this.sig.cosmetic && !s.ads) { const b = 1 - Math.min(1, this.sprintAmt); rx += Math.sin(this.t * 1.6) * 0.012 * b; rzz += Math.sin(this.t * 1.1 + 1) * 0.014 * b; r.position.y += Math.sin(this.t * 1.6 + 0.5) * 0.004 * b; }
    // ---- draw animation: every weapon comes out its own way (see draws.js)
    m.scale.setScalar(1); gunM.scale.setScalar(1);
    if (subs.slide) { this.slideK = Math.max(0, (this.slideK || 0) - dt * 11); subs.slide.position.z = subs.slide.userData.base.z + Math.sin(Math.min(1, this.slideK) * Math.PI) * 0.045; }
    if (this.drawT > 0) {
      this.drawT = Math.max(0, this.drawT - dt);
      const q = 1 - this.drawT / this.drawDur;
      if (this.sig && this.sig.draw) { [rx, ry, rzz] = this.pose(sigD(this.sig.draw[1], q), 1 - ads * 0.9, u, m, gunM, r, rx, ry, rzz); if (subs.mag) subs.mag.position.y -= _S.mag; if (q > 0.45 && q < 0.5 && !this.drawPop) { this.drawPop = true; this.burst(u, 26, 1.8); } if (q < 0.4) this.drawPop = false; }
      else [rx, ry, rzz] = this.pose(drawPose(this.key, q, subs, dt, this, u.theme), 1 - ads * 0.9, u, m, gunM, r, rx, ry, rzz);
      if (!this.unlocked && q > 0.76 && isKeySkin(u.theme)) { this.unlocked = true; this.burst(u, 46, 2.2); if (this.onUnlock) this.onUnlock(); }
    }
    if (u.gun2) u.gun2.rotation.z = 0;
    if (this.burstPending > 0) { this.burstPending -= dt; if (this.burstPending <= 0) this.burst(u, u.tier >= 6 ? 90 : u.tier >= 5 ? 60 : u.tier >= 4 ? 40 : 24, 1.6); }
    if (u.tier >= 4 && !s.emote) { this.sparkT -= dt * (u.tier - 3) * (this.inspT > 0 ? 4 : 1); if (this.sparkT <= 0) { this.sparkT = 0.22; this.burst(u, 1, 0.25); } }
    // knife heavy stab (right click): pull back, then lunge
    if (this.heavyT > 0) {
      this.heavyT = Math.max(0, this.heavyT - dt / 0.6);
      const p = 1 - this.heavyT, wind = sm(0, 0.3, p) - sm(0.3, 0.42, p), thr = sm(0.3, 0.42, p) - sm(0.62, 1, p);
      r.position.z += wind * 0.12 - thr * 0.34; r.position.y += wind * 0.05 - thr * 0.02; r.position.x -= thr * 0.06;
      rx += wind * 0.55 - thr * 0.25; ry -= wind * 0.35 - thr * 0.15; gunM.rotation.x -= thr * 0.7;
    }
    // daggers: throw the right one, then the left one, then new ones pop back in
    let hideR = false, hideL = false;
    if (this.dthrowT > 0 && u.lg) {
      this.dthrowT = Math.max(0, this.dthrowT - dt / 0.9);
      const p = 1 - this.dthrowT;
      for (const [hand, t0] of [[u.rg, 0], [u.lg, 0.17]]) {
        const q = p - t0, wind = sm(0, 0.08, q) - sm(0.08, 0.14, q), thr = sm(0.08, 0.14, q) - sm(0.2, 0.42, q);
        hand.position.z += wind * 0.3 - thr * 0.6; hand.position.y += wind * 0.3 + thr * 0.05; hand.rotation.x += wind * 1.0 - thr * 0.5;
      }
      hideR = p > 0.13 && p < 0.78; hideL = p > 0.3 && p < 0.84;
      const back = sm(0.78, 0.95, p) * (1 - sm(0.95, 1, p));
      rx += back * 0.1;
    }
    // ---- satchel detonator
    if (u.det) {
      const out = !!s.detOut;
      u.det.visible = out; u.LH.visible = out;
      if (this.detT > 0) {
        this.detT = Math.max(0, this.detT - dt / 0.3);
        const k = Math.sin((1 - this.detT) * Math.PI);
        u.det.rotation.x = 0.5 + k * 0.5; u.LH.rotation.x = u.LH.userData.rot.x + k * 0.5;
        rx += k * 0.08;
      } else { u.det.rotation.x = 0.5; u.LH.rotation.x = u.LH.userData.rot.x; }
    }
    // scythe dash: the blade is thrown back while you fly forward
    if (this.dashT > 0) { this.dashT = Math.max(0, this.dashT - dt / 0.42); const k = Math.sin(this.dashT * Math.PI); rx += k * 0.75; rzz += k * 0.5; r.position.z += k * 0.1; r.position.y -= k * 0.05; }
    // powers: thrust forward (cast), smash down (slam), sink into shadow (cloak)
    if (this.castB) { this.castB = 0; this.burst(u, 30, 2); }
    if (this.castT > 0) { this.castT = Math.max(0, this.castT - dt / 0.5); const p = 1 - this.castT, w1 = sm(0, 0.25, p) - sm(0.25, 0.4, p), th = sm(0.25, 0.4, p) - sm(0.6, 1, p); r.position.z += w1 * 0.1 - th * 0.3; r.position.y += w1 * 0.08; rx += w1 * 0.6 - th * 0.3; rzz += th * 0.25; }
    if (this.slamT > 0) { this.slamT = Math.max(0, this.slamT - dt / 0.6); const p = 1 - this.slamT, up = sm(0, 0.3, p) - sm(0.3, 0.42, p), dn = sm(0.3, 0.42, p) - sm(0.6, 1, p); r.position.y += up * 0.22 - dn * 0.16; rx += up * 1.2 - dn * 0.7; r.position.z -= dn * 0.1; if (p > 0.38 && p < 0.5 && Math.random() < 0.6) this.burst(u, 4, 2.5); }
    if (this.cloakT > 0) { this.cloakT = Math.max(0, this.cloakT - dt / 0.7); const p = 1 - this.cloakT, k = Math.sin(p * Math.PI); r.position.y -= k * 0.2; r.position.z += k * 0.08; rzz -= k * 0.6; rx += k * 0.3; }
    if (this.sigP) {
      const P = this.sigP; P.t += dt / P.c[0];
      if (P.t >= 1) this.sigP = null;
      else {
        [rx, ry, rzz] = this.pose(sigD(P.c[1], P.t), 1, u, m, gunM, r, rx, ry, rzz);
        if (!P.hit && P.t > 0.45) { P.hit = true; this.burst(u, 24, 2.6); if (this.onShake) this.onShake(0.012); }
        if (Math.random() < dt * 50) this.burst(u, 1, 1.2);
      }
    }
    r.rotation.set(rx, ry, rzz);
    // katana deflect: the blade becomes a spinning shield in front of you
    const df = w.abl === 'deflect' ? deflectAmt(s.deflect || 0) : 0, spin = deflectSpin(s.deflect || 0);
    this.clashT = Math.max(0, this.clashT - dt * 6);
    if (df > 0) {
      const jit = this.clashT * 0.02;
      r.position.lerp(_dfp.set(0.1 + rand(-jit, jit), -0.13 + rand(-jit, jit), -0.62 + this.clashT * 0.05), df);
      r.quaternion.slerp(_dq.set(0, 0, 0, 1), df);
      u.hold.quaternion.copy(u.hold0).slerp(_dq, df); this.dfHold = true;
      gunM.quaternion.slerp(_dq.setFromAxisAngle(_dz, -spin).multiply(_dq2.setFromAxisAngle(_dx, 1.42)), df);
    }
    else if (this.dfHold) { this.dfHold = false; for (const k in this.models) { const q = this.models[k].userData; q.hold.quaternion.copy(q.hold0); } }
    this.swirl.position.set(0.1, -0.13, -0.66);
    drawSwirl(this.swirl, df, -spin, dt);
    this.flashT -= dt;
    u.flash.visible = this.flashT > 0;
    m.visible = !scope || this.adsAmt < 0.85;
    if ((w.type === 'throw' || w.type === 'heal') && s.utilLeft <= 0 && this.throwT <= 0) {
      if (u.det && s.detOut) { m.visible = true; gunM.visible = false; u.R.visible = false; } else m.visible = false;
    } else { gunM.visible = true; u.R.visible = w.hands !== 'none'; }
    if (hideR) gunM.visible = false;
    this.skinTrail(dt, u, s);
    this.sigTrail(dt, u, s);
    if (u.gun2) u.gun2.visible = !hideL;
    this.updateParts(dt);
  }
  // adds a pose from draws.js to what the hands are doing
  pose(d, k, u, m, gunM, r, rx, ry, rzz) {
    r.position.x += d.x * k; r.position.y += d.y * k; r.position.z += d.z * k;
    gunM.position.x += d.g.x; gunM.position.y += d.g.y; gunM.position.z += d.g.z; gunM.rotation.x += d.g.rx; gunM.rotation.y += d.g.ry; gunM.rotation.z += d.g.rz; gunM.scale.y = d.g.sy;
    if (d.s !== 1 || d.sx !== 1) m.scale.set(d.s * d.sx, d.s, d.s / Math.max(0.6, d.sx));
    if (u.L) { u.L.position.x += d.L.x; u.L.position.y += d.L.y; u.L.position.z += d.L.z; }
    if (u.gun2) for (const [h, o] of [[u.gun, d.RB], [u.gun2, d.LB]]) { h.position.y += o.y; h.position.z += o.z; h.rotation.x += o.rx; } // blades only, hands stay
    if (u.lg) for (const [h, o] of [[u.rg, d.R2], [u.lg, d.L2]]) { h.position.x += o.x; h.position.y += o.y; h.position.z += o.z; h.rotation.x += o.rx; h.rotation.y += o.ry; h.rotation.z += o.rz; }
    return [rx + d.rx * k, ry + d.ry * k, rzz + d.rz * k];
  }
  // special skins: light streams off the weapon while you run, and a ribbon follows every swing
  skinTrail(dt, u, s) {
    const f = skinFx(u.theme) || (this.sig && this.sig.fx && this.sig.fx.ribbon ? null : BASE_FX); // every weapon leaves a trail; special skins a brighter one
    if (!f) { if (this.ribbon) this.ribbon.update(dt, null, null, 0, [0, 0, 0]); return; }
    (this.ribbon ||= new Ribbon(this.scene, 0.34)).live(f.pal);
    this.root.updateMatrixWorld(true);
    const curve = trailEnds(u.gun, _pv, _pvM, _pv2, 0), dim = f.dim || 1;
    const v = this.lastTip ? _pv2.distanceTo(this.lastTip) / Math.max(dt, 0.004) : 0; (this.lastTip ||= new THREE.Vector3()).copy(_pv2);
    const melee = u.w.type === 'melee', k = melee ? clamp((v - 1.2) / 6, 0, this.drawT > 0 || this.inspT > 0 ? 0.25 : 0.85) : 0;
    const run = s.moveAmt * (s.sprint ? 1 : 0.45), still = s.emote || s.ads || this.drawT > 0.2;
    // in the air: a full sheet of light follows the WHOLE weapon, guard to tip, and stays behind as you rise or fall
    this.airK = damp(this.airK || 0, s.air && !still && k < 0.05 ? 0.75 : 0, 12, dt);
    // running: the band streams off the end of the weapon and past you, like a scarf in the wind
    const tail = !still && run > 0.2 && k < 0.05 && this.airK < 0.1;
    const base = curve ? _pv3.copy(_pv) : _pv3.lerpVectors(_pv, _pv2, 0.08), mid = curve ? _pvM : null;
    if (this.airK > 0.05 && k < 0.05) this.ribbon.update(dt, base, _pv2, this.airK * dim, f.ribbon, [0.35, 0.85, 1], _flow.set(0.15 - s.strafe * 0.25, -clamp(s.velY || 0, -12, 12) * 0.07, 0.35 + 0.4 * run), mid);
    else if (tail) { _pv3.copy(_pv2); const w = Math.sin(performance.now() / 90) * 0.006, h = melee ? 0.046 : 0.038; _pv3.y += h + w; _pv4.copy(_pv2); _pv4.y += w - h; this.ribbon.update(dt, _pv4, _pv3, Math.min(1, run) * dim, f.ribbon, [0, 1, 0], _flow.set(0.5 - s.strafe * 0.25, 0.2, 0.7 * run)); }
    else this.ribbon.update(dt, base, _pv2, s.emote ? 0 : k * dim, f.ribbon, [0.5, 0.9, 1], null, mid); // swings: the whole blade, guard to tip, bending with a curved blade
    this.trailT = f.quiet ? 0 : (this.trailT || 0) + dt * run * 60;
    while (this.trailT > 1 && !s.emote && !s.ads && !f.quiet) {
      this.trailT--;
      if (this.parts.length >= MAXP) this.parts.shift();
      const p = new THREE.Vector3().lerpVectors(_pv, _pv2, 0.15 + Math.random() * 0.85).add(new THREE.Vector3(rand(-0.02, 0.02), rand(-0.02, 0.02), rand(-0.02, 0.02)));
      this.parts.push({ p, v: new THREE.Vector3(rand(0.1, 0.4) - s.strafe * 0.3, rand(-0.05, 0.16), rand(0.5, 1.0) * run), c: new THREE.Color(f.sparks[(Math.random() * f.sparks.length) | 0]), life: rand(0.35, 0.75), max: 0.8 });
    }
  }
  // signature weapons: a living band of shifting colour follows the WHOLE weapon, grip to tip, on every swing and power.
  // the friends' rifles stream it off the whole gun while you run
  sigTrail(dt, u, s) {
    const fx = this.sig && this.sig.fx, f = fx && fx.ribbon;
    if (!f || skinFx(u.theme)) { if (this.sigRibbon) this.sigRibbon.update(dt, null, null, 0, [0, 0, 0]); return; }
    (this.sigRibbon ||= new Ribbon(this.scene, 0.2)).live(fx.pal);
    this.root.updateMatrixWorld(true);
    u.gun.getWorldPosition(_pv); _pv2.copy(u.gun.userData.muzzle).applyMatrix4(u.gun.matrixWorld);
    const v = this.sigTip ? _pv2.distanceTo(this.sigTip) / Math.max(dt, 0.004) : 0; (this.sigTip ||= new THREE.Vector3()).copy(_pv2);
    const act = this.sigSw > 0 || this.sigP ? 1 : this.inspT > 0 ? 0.3 : 0, run = s.moveAmt * (s.sprint ? 1 : 0.5);
    let k = s.emote ? 0 : act * clamp((v - 1.5) / 6, 0, 0.6);
    _pv3.lerpVectors(_pv, _pv2, fx.base ?? 0.04);
    if (fx.gun && k < 0.05 && !s.emote && !s.ads && this.drawT <= 0.2 && run > 0.2) { // running with a friend's rifle: the whole gun leaves a glowing sheet behind it
      k = Math.min(0.5, run * 0.5);
      this.sigRibbon.update(dt * 0.6, _pv3, _pv2, k, f, [0.35, 0.8, 1], _flow.set(0.2 - s.strafe * 0.25, 0.75, 0.35 * run)); // slower ageing: the sheet rises off the gun like heat
    } else this.sigRibbon.update(dt, _pv3, _pv2, k, f, [0.15, 0.6, 1]);
    if (k > 0.2 && Math.random() < dt * (fx.gun ? 40 : 110)) {
      if (this.parts.length >= MAXP) this.parts.shift();
      const cs = fx.sparks, p = new THREE.Vector3().lerpVectors(_pv3, _pv2, Math.random());
      this.parts.push({ p, v: new THREE.Vector3(rand(-0.3, 0.3), rand(-0.1, 0.35), rand(-0.3, 0.3)), c: new THREE.Color(cs[(Math.random() * cs.length) | 0]), life: rand(0.25, 0.55), max: 0.6 });
    }
  }
  // sparkle burst along the weapon (rarity colours)
  burst(u, n, speed) {
    const cols = (skinFx(u.theme) || {}).sparks || (this.sig && this.sig.fx && this.sig.fx.sparks) || TIER_COL[Math.min(6, u.tier)] || TIER_COL[3];
    u.gun.getWorldPosition(_pv); u.flash.getWorldPosition(_pv2);
    for (let i = 0; i < n; i++) {
      if (this.parts.length >= MAXP) this.parts.shift();
      const t = Math.random(), c = new THREE.Color(cols[(Math.random() * cols.length) | 0]);
      const p = new THREE.Vector3().lerpVectors(_pv, _pv2, t).add(new THREE.Vector3(rand(-0.02, 0.02), rand(-0.02, 0.02), rand(-0.02, 0.02)));
      const v = new THREE.Vector3(rand(-1, 1), rand(-0.6, 1.2), rand(-1, 1)).normalize().multiplyScalar(speed * rand(0.2, 0.5) * 0.3);
      this.parts.push({ p, v, c, life: rand(0.35, 0.8), max: 0.8 });
    }
  }
  updateParts(dt) {
    const P = this.parts;
    for (let i = P.length - 1; i >= 0; i--) { const q = P[i]; q.life -= dt; if (q.life <= 0) { P.splice(i, 1); continue; } q.p.addScaledVector(q.v, dt); q.v.multiplyScalar(Math.pow(0.08, dt)); q.v.y += dt * 0.05; }
    for (let i = 0; i < MAXP; i++) {
      const q = P[i];
      if (q) { const f = Math.min(1, q.life / 0.3); this.pPos.set([q.p.x, q.p.y, q.p.z], i * 3); this.pCol.set([q.c.r, q.c.g, q.c.b, f], i * 4); }
      else { this.pPos[i * 3 + 2] = 10; this.pCol.fill(0, i * 4, i * 4 + 4); }
    }
    this.pGeo.attributes.position.needsUpdate = true; this.pGeo.attributes.color.needsUpdate = true;
  }
  render(renderer) { renderer.render(this.scene, this.camera); }
}
