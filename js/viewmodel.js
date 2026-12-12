import * as THREE from 'three';
import { makeWeaponMesh, WEAPONS } from './weapons.js';
import { damp, clamp, rand } from './util.js';

// First person arms + weapon, rendered in its own pass so it never clips into walls.
const HIP = {
  rifle: new THREE.Vector3(0.16, -0.165, -0.42),
  pistol: new THREE.Vector3(0.15, -0.15, -0.42),
  knife: new THREE.Vector3(0.17, -0.18, -0.4),
  grenade: new THREE.Vector3(0.17, -0.17, -0.4),
};
const ADS = {
  rifle: new THREE.Vector3(0, -0.0708, -0.24),
  pistol: new THREE.Vector3(0, -0.055, -0.3),
};

function flashTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,230,1)');
  gr.addColorStop(0.25, 'rgba(255,210,90,0.95)');
  gr.addColorStop(1, 'rgba(255,120,0,0)');
  g.fillStyle = gr;
  g.translate(32, 32);
  for (let i = 0; i < 6; i++) {
    g.rotate(Math.PI / 3);
    g.beginPath(); g.moveTo(-4, 0); g.lineTo(0, -31); g.lineTo(4, 0); g.fill();
  }
  g.beginPath(); g.arc(0, 0, 13, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const FLASH_TEX = flashTexture();

export class ViewModel {
  constructor(colors) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.01, 10);
    this.scene.add(new THREE.HemisphereLight(0xeef6ff, 0x5a5448, 1.4));
    const d = new THREE.DirectionalLight(0xffffff, 2.2);
    d.position.set(0.6, 1.2, 0.4);
    this.scene.add(d);
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.models = {};
    const skinM = new THREE.MeshStandardMaterial({ color: colors.skin, roughness: 0.55 });
    const handGeo = new THREE.BoxGeometry(0.13, 0.13, 0.13);
    const sleeveGeo = new THREE.BoxGeometry(0.14, 0.14, 0.62).translate(0, 0, 0.37);
    const arm = (x, y, z, rx, ry) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(handGeo, skinM));
      g.add(new THREE.Mesh(sleeveGeo, skinM));
      g.position.set(x, y, z);
      g.rotation.set(rx, ry, 0, 'YXZ');
      return g;
    };
    const flashMat = new THREE.MeshBasicMaterial({ map: FLASH_TEX, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const flashGeo = new THREE.PlaneGeometry(0.22, 0.22);
    for (const k of ['rifle', 'pistol', 'knife', 'grenade']) {
      const g = new THREE.Group();
      const gun = makeWeaponMesh(k, true);
      g.add(gun);
      if (k === 'rifle') {
        g.add(arm(0.0, -0.1, 0.05, 0.5, 0.18));
        g.add(arm(-0.01, -0.04, -0.4, 0.55, -0.55));
      } else if (k === 'pistol') {
        g.add(arm(0.0, -0.09, 0.03, 0.45, 0.2));
        g.add(arm(-0.045, -0.08, 0.0, 0.5, -0.5));
      } else if (k === 'knife') {
        g.add(arm(0, 0, 0.06, 0.45, 0.25));
      } else {
        g.add(arm(0, -0.05, 0.06, 0.45, 0.25));
      }
      const fl = new THREE.Group();
      const p1 = new THREE.Mesh(flashGeo, flashMat), p2 = new THREE.Mesh(flashGeo, flashMat);
      p2.rotation.y = Math.PI / 2;
      fl.add(p1, p2);
      fl.position.copy(gun.userData.muzzle);
      fl.visible = false;
      g.add(fl);
      g.userData.flash = fl;
      g.scale.setScalar(0.6);
      g.visible = false;
      this.root.add(g);
      this.models[k] = g;
    }
    this.key = 'rifle';
    this.models.rifle.visible = true;
    this.pos = HIP.rifle.clone();
    this.sway = new THREE.Vector2();
    this.kickZ = 0; this.kickR = 0; this.kickY = 0;
    this.flashT = 0;
    this.slash = 0;
    this.throwT = 0;
    this.adsAmt = 0;
    this.sprintAmt = 0;
    this.land = 0;
  }
  resize(aspect) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }
  setWeapon(k) {
    if (this.key === k) return;
    this.models[this.key].visible = false;
    this.key = k;
    this.models[k].visible = true;
  }
  fire(kind) {
    if (kind === 'gun') {
      const pistol = this.key === 'pistol';
      this.kickZ += pistol ? 0.06 : 0.035;
      this.kickR += pistol ? 0.16 : 0.05;
      this.kickY += rand(-0.012, 0.012);
      this.flashT = 0.045;
      const f = this.models[this.key].userData.flash;
      f.rotation.z = Math.random() * Math.PI;
      f.scale.setScalar(rand(0.8, 1.25) * (pistol ? 0.75 : 1));
    } else if (kind === 'melee') this.slash = 1;
    else if (kind === 'throw') this.throwT = 1;
  }
  landed(v) { this.land = Math.min(0.08, v * 0.006); }

  update(dt, s) {
    // s: {moveAmt, phase, ads, sprint, dx, dy, onGround, reloadP, switchP, slide, crouch}
    const k = this.key;
    this.adsAmt = damp(this.adsAmt, s.ads && ADS[k] ? 1 : 0, 16, dt);
    this.sprintAmt = damp(this.sprintAmt, s.sprint ? 1 : 0, 10, dt);
    const target = HIP[k].clone();
    if (ADS[k]) target.lerp(ADS[k], this.adsAmt);
    this.pos.lerp(target, 1 - Math.exp(-30 * dt));
    this.sway.x = damp(this.sway.x, clamp(-s.dx * 0.0009, -0.06, 0.06), 9, dt);
    this.sway.y = damp(this.sway.y, clamp(s.dy * 0.0009, -0.06, 0.06), 9, dt);
    this.kickZ = damp(this.kickZ, 0, 18, dt);
    this.kickR = damp(this.kickR, 0, 14, dt);
    this.kickY = damp(this.kickY, 0, 14, dt);
    this.land = damp(this.land, 0, 8, dt);
    const bobK = (1 - this.adsAmt * 0.85) * s.moveAmt;
    const bx = Math.sin(s.phase) * 0.014 * bobK * (1 + this.sprintAmt);
    const by = -Math.abs(Math.cos(s.phase)) * 0.012 * bobK * (1 + this.sprintAmt) + Math.sin(performance.now() * 0.0018) * 0.0025 * (1 - this.adsAmt);
    const swayK = 1 - this.adsAmt * 0.7;
    const r = this.root;
    r.position.set(this.pos.x + bx + this.sway.x * swayK, this.pos.y + by + this.sway.y * swayK - this.land - this.sprintAmt * 0.04, this.pos.z + this.kickZ);
    let rx = this.kickR + this.sway.y * 1.5 * swayK - this.sprintAmt * 0.35;
    let ry = this.sway.x * 2 * swayK + this.kickY + this.sprintAmt * 0.55;
    let rz = this.sway.x * 2.5 * swayK + bx * 2 - s.slide * 0.25;
    if (s.reloadP >= 0) {
      const sn = Math.sin(s.reloadP * Math.PI);
      rx -= sn * 0.55; rz += sn * 0.45;
      r.position.y -= sn * 0.1;
    }
    if (s.switchP > 0) { r.position.y -= s.switchP * 0.35; rx -= s.switchP * 0.8; }
    if (this.slash > 0) {
      this.slash = Math.max(0, this.slash - dt / 0.32);
      const p = 1 - this.slash;
      const e = p < 0.3 ? p / 0.3 : 1 - (p - 0.3) / 0.7;
      ry += e * 1.1 - 0.2 * e; rz += e * 0.9; rx += e * 0.3;
      r.position.x -= e * 0.22; r.position.z -= e * 0.12;
    }
    if (this.throwT > 0) {
      this.throwT = Math.max(0, this.throwT - dt / 0.35);
      const e = Math.sin((1 - this.throwT) * Math.PI);
      rx += e * 0.9; r.position.z -= e * 0.2; r.position.y += e * 0.08;
    }
    r.rotation.set(rx, ry, rz);
    const fl = this.models[k].userData.flash;
    this.flashT -= dt;
    fl.visible = this.flashT > 0;
    this.models[k].visible = !(k === 'grenade' && s.noGrenade);
  }
  render(renderer) {
    renderer.render(this.scene, this.camera);
  }
}
