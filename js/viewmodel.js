import * as THREE from 'three';
import { makeWeaponMesh, WEAPONS, wrapMaterial, attachCharm, attachAura } from './weapons.js';
import { wrapFor, skinTheme } from './catalog.js';
import { damp, clamp, rand } from './util.js';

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
const S = 0.6; // weapon scale in first person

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
    this.adsAmt = 0; this.sprintAmt = 0; this.flashT = 0; this.slash = 0; this.slashDir = 1; this.throwT = 0; this.cylRot = 0; this.t = 0; this.inspT = 0; this.detT = 0;
  }

  // (re)build the four weapon models for this loadout, wrap and outfit
  setup(loadout, outfit, wrap) {
    for (const k in this.models) this.root.remove(this.models[k]);
    this.models = {};
    const av = outfit.av || null;
    const skin = av ? new THREE.MeshStandardMaterial({ color: av.skinColor, roughness: av.skinOpt.metal ? 0.3 : 0.55, metalness: av.skinOpt.metal ? 0.6 : 0, emissive: av.skinOpt.glow || 0 })
      : new THREE.MeshStandardMaterial({ color: outfit.skin, roughness: outfit.metal ? 0.3 : 0.55, metalness: outfit.metal ? 0.6 : 0, emissive: outfit.glow || 0 });
    const sleeve = av ? av.armMat : skin;
    const handGeo = new THREE.BoxGeometry(0.13, 0.13, 0.13);
    const armGeo = new THREE.BoxGeometry(0.14, 0.14, 0.62).translate(0, 0, 0.37);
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
      inner.scale.setScalar(S);
      g.add(inner);
      const wm = wrapMaterial(wrapFor(k, src.wraps, wrap));
      const gun = makeWeaponMesh(k, { material: wm, dot: true, skin: skinTheme(src.skins, k) });
      if (src.charm && /gun|rocket|melee/.test(w.type)) attachCharm(gun, src.charm);
      if (src.aura) attachAura(gun, src.aura);
      inner.add(gun);
      const h = w.hands;
      let R, L = null;
      if (h === 'two' || h === 'shoulder') { R = arm(0, -0.1, 0.05, 0.5, 0.18); L = arm(-0.01, -0.04, w.fore, 0.55, -0.55); }
      else if (h === 'heavy') { R = arm(0, -0.1, 0.07, 0.45, 0.2); L = arm(-0.09, 0.14, -0.05, 0.2, -0.75); }
      else if (h === 'one') { R = arm(0, -0.09, 0.03, 0.45, 0.2); L = arm(-0.045, -0.08, 0.0, 0.5, -0.5); }
      else R = arm(0, 0, 0.06, 0.45, 0.25);
      inner.add(R);
      if (L) inner.add(L);
      const fl = new THREE.Group();
      const p1 = new THREE.Mesh(this.flashGeo, this.flashMat), p2 = new THREE.Mesh(this.flashGeo, this.flashMat);
      p2.rotation.y = Math.PI / 2;
      fl.add(p1, p2);
      fl.position.copy(gun.userData.muzzle);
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
        const dist = Math.max(one ? 0.42 : 0.3, -sight[1] * S + 0.22);
        ads = new THREE.Vector3(0, -sight[0] * S, -dist - sight[1] * S);
        if (h === 'heavy') ads = new THREE.Vector3(0.09, -0.19, -0.44);
      }
      const hipKey = w.type === 'melee' && w.long ? 'long' : h;
      Object.assign(g.userData, { gun, inner, R, L, flash: fl, ads, hip: new THREE.Vector3(...HIP[hipKey]), w });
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
    this.drawDur = w.type === 'rocket' ? 0.75 : w.key === 'revolver' || w.key === 'shotgun' || w.key === 'sniper' ? 0.7 : w.type === 'melee' ? 0.55 : 0.5;
    this.drawT = this.drawDur;
    this.pos.copy(this.models[k].userData.hip);
  }
  fire(kind, w) {
    const m = this.models[this.key];
    this.inspT = 0;
    if (kind === 'detonate') { this.detT = 1; return; }
    if (kind === 'gun') {
      const r = (w && w.recoil) || 0.01;
      const heavy = r * 40;
      this.rc.z.v += 0.6 + heavy * 0.9;
      this.rc.x.v += 2 + heavy * 4;
      this.rc.y.v += rand(-1, 1) * (0.6 + heavy);
      this.rc.r.v += rand(-1, 1) * (0.8 + heavy);
      this.flashT = 0.045;
      m.userData.flash.rotation.z = Math.random() * Math.PI;
      m.userData.flash.scale.setScalar(rand(0.8, 1.25) * (w && w.hands === 'one' ? 0.75 : w && w.key === 'shotgun' ? 1.5 : 1));
      if (w && w.rel === 'cyl') this.cylRot += Math.PI / 3;
    } else if (kind === 'melee') { this.slash = 1; this.slashDir = -this.slashDir; }
    else if (kind === 'throw') this.throwT = 1;
  }
  // weapon inspect (T): each weapon type gets its own little show-off
  inspect() {
    const m = this.models[this.key];
    if (!m || this.inspT > 0) return;
    const w = m.userData.w;
    this.inspDur = w.type === 'melee' ? (w.long ? 2.2 : 1.9) : w.type === 'gun' || w.type === 'rocket' ? 2.8 : 1.6;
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
    let rx = rxk * 0.03 * (1 - ads * 0.5) + sy * 1.5 * swayK - sprint * 0.4 - eq * 0.9 + land * 0.05;
    let ry = sx * 2 * swayK + ryk * 0.02 + sprint * 0.6;
    let rzz = sx * 2.5 * swayK + bx * 2 - s.slide * 0.3 + rr * 0.02 - s.strafe * 0.05 * (1 - ads) + sprint * 0.2;

    // reload animations
    const subs = u.gun.userData.subs;
    const rp = s.reloadP;
    if (u.L) { u.L.position.copy(u.L.userData.base); }
    if (subs.mag) { subs.mag.position.copy(subs.mag.userData.base); subs.mag.visible = true; }
    if (subs.cyl && rp < 0) subs.cyl.position.x = subs.cyl.userData.base.x;
    if (subs.rocket) subs.rocket.visible = !s.empty || (rp >= 0.6);
    if (rp >= 0) {
      const env = Math.sin(clamp(rp, 0, 1) * Math.PI);
      if (w.rel === 'mag') {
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
      if (w.key === 'fists') { r.position.z -= e * 0.34; r.position.x -= d * e * 0.12; rx += e * 0.1; rzz += d * e * 0.25; }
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
    if (this.inspT > 0) {
      if (s.ads || s.reloadP >= 0 || s.sprint) this.inspT = 0;
      this.inspT = Math.max(0, this.inspT - dt);
      const p = 1 - this.inspT / this.inspDur;
      if (w.type === 'gun' || w.type === 'rocket') {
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
    // ---- draw animation: every weapon comes out its own way
    if (this.drawT > 0) {
      this.drawT = Math.max(0, this.drawT - dt);
      const p = 1 - this.drawT / this.drawDur, inv = 1 - sm(0, 0.45, p);
      if (w.type === 'gun' || w.type === 'rocket') {
        rzz += inv * 0.9; ry -= inv * 0.5; rx -= inv * 0.35;
        const act = sm(0.5, 0.65, p) - sm(0.75, 0.95, p);
        if (w.key === 'revolver') gunM.rotation.x = -sm(0, 0.55, p) * Math.PI * 2;
        else if (subs.pump) subs.pump.position.z += act * 0.12;
        else if (subs.bolt) { subs.bolt.position.z += act * 0.1; subs.bolt.rotation.z = -act * 0.8; }
        else if (subs.mag) { subs.mag.position.y += act * 0.03; rx += act * 0.08; }
        if (w.type === 'rocket') { r.position.y -= inv * 0.12; rzz -= inv * 0.5; }
        rx += act * 0.06;
      } else if (w.type === 'melee') {
        if (!w.long) { gunM.rotation.x = (1 - sm(0, 0.6, p)) * Math.PI * 2; gunM.position.y = Math.sin(sm(0, 0.6, p) * Math.PI) * 0.1; }
        else { ry += inv * 1.2; rzz -= inv * 0.6; r.position.z += inv * 0.15; }
      } else { gunM.position.y = Math.sin(p * Math.PI) * 0.12; gunM.rotation.y = (1 - p) * Math.PI * 2; }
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
    r.rotation.set(rx, ry, rzz);
    this.flashT -= dt;
    u.flash.visible = this.flashT > 0;
    m.visible = !scope || this.adsAmt < 0.85;
    if ((w.type === 'throw' || w.type === 'heal') && s.utilLeft <= 0 && this.throwT <= 0) {
      if (u.det && s.detOut) { m.visible = true; gunM.visible = false; u.R.visible = false; } else m.visible = false;
    } else { gunM.visible = true; u.R.visible = true; }
  }
  render(renderer) { renderer.render(this.scene, this.camera); }
}
