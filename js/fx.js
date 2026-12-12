import * as THREE from 'three';
import { FLASH_TEX } from './viewmodel.js';
import { rand } from './util.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1), _n = new THREE.Vector3(), _c = new THREE.Color();

function holeTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(20,20,20,0.95)');
  gr.addColorStop(0.45, 'rgba(30,30,30,0.7)');
  gr.addColorStop(1, 'rgba(30,30,30,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class FX {
  constructor(scene) {
    this.scene = scene;
    // tracers
    this.tracers = [];
    const tg = new THREE.BoxGeometry(0.03, 0.03, 1).translate(0, 0, 0.5);
    for (let i = 0; i < 28; i++) {
      const m = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: 0xffe7a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.visible = false;
      m.frustumCulled = false;
      scene.add(m);
      this.tracers.push({ m, life: 0 });
    }
    this.ti = 0;
    // sparks (instanced cubes)
    this.MAXP = 300;
    this.sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), this.MAXP);
    this.sparks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.sparks.frustumCulled = false;
    this.parts = [];
    for (let i = 0; i < this.MAXP; i++) {
      this.parts.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, max: 1, size: 0.05, g: 1 });
      this.sparks.setColorAt(i, _c.set(0xffffff));
      _m.makeScale(0, 0, 0);
      this.sparks.setMatrixAt(i, _m);
    }
    this.pi = 0;
    scene.add(this.sparks);
    // bullet holes
    this.MAXH = 90;
    this.holes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.14, 0.14), new THREE.MeshBasicMaterial({ map: holeTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), this.MAXH);
    this.holes.count = 0;
    this.holes.frustumCulled = false;
    this.hi = 0;
    scene.add(this.holes);
    // muzzle flashes for third person
    this.flashes = [];
    for (let i = 0; i < 10; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: FLASH_TEX, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      s.visible = false;
      scene.add(s);
      this.flashes.push({ s, life: 0 });
    }
    this.fi = 0;
    // explosions
    this.booms = [];
    this.boomGeo = new THREE.IcosahedronGeometry(1, 2);
    // flash light (count stays constant so shaders never recompile)
    this.light = new THREE.PointLight(0xffc070, 0, 14, 2);
    scene.add(this.light);
    this.lightT = 0;
  }

  tracer(from, to, color = 0xffe7a0) {
    const t = this.tracers[this.ti++ % this.tracers.length];
    const len = from.distanceTo(to);
    if (len < 0.5) return;
    t.m.position.copy(from);
    t.m.lookAt(to);
    t.m.scale.set(1, 1, len);
    t.m.material.color.setHex(color);
    t.m.material.opacity = 0.9;
    t.m.visible = true;
    t.life = 0.07;
  }

  emit(pos, n, { color = 0xffffff, speed = 5, up = 2, life = 0.35, size = 0.06, grav = 1, spread = null } = {}) {
    for (let i = 0; i < n; i++) {
      const idx = this.pi++ % this.MAXP;
      const q = this.parts[idx];
      q.p.copy(pos);
      if (spread) q.v.set(spread.x * speed + rand(-1, 1) * speed * 0.6, spread.y * speed + rand(-0.5, 1) * speed * 0.6 + up, spread.z * speed + rand(-1, 1) * speed * 0.6);
      else q.v.set(rand(-1, 1) * speed, rand(-0.3, 1) * speed + up, rand(-1, 1) * speed);
      q.life = q.max = life * rand(0.6, 1.2);
      q.size = size * rand(0.7, 1.3);
      q.g = grav;
      this.sparks.setColorAt(idx, _c.setHex(Array.isArray(color) ? color[(Math.random() * color.length) | 0] : color));
    }
    this.sparks.instanceColor.needsUpdate = true;
  }

  impact(point, normal, surfaceColor) {
    _n.set(normal.x, normal.y, normal.z);
    this.emit(point, 6, { color: [0xffffff, 0xffe9a0, surfaceColor || 0xcccccc], speed: 3.5, up: 1, life: 0.3, size: 0.05, spread: _n });
    const i = this.hi++ % this.MAXH;
    _p.copy(point).addScaledVector(_n, 0.012);
    _q.setFromUnitVectors(_z, _n);
    const s = rand(0.8, 1.2);
    _m.compose(_p, _q, _s.set(s, s, s));
    this.holes.setMatrixAt(i, _m);
    this.holes.count = Math.min(this.MAXH, Math.max(this.holes.count, i + 1));
    this.holes.instanceMatrix.needsUpdate = true;
  }

  hitPuff(point, head) {
    this.emit(point, head ? 10 : 6, { color: head ? [0xffd23f, 0xffffff] : [0xffffff, 0xff5a5a], speed: 3, up: 1.5, life: 0.35, size: 0.07 });
  }

  muzzle(pos, scale = 0.5) {
    const f = this.flashes[this.fi++ % this.flashes.length];
    f.s.position.copy(pos);
    f.s.scale.setScalar(scale * rand(0.8, 1.2));
    f.s.material.rotation = Math.random() * Math.PI;
    f.s.visible = true;
    f.life = 0.05;
  }

  flashLight(pos, intensity = 25, t = 0.05) {
    this.light.position.copy(pos);
    this.light.intensity = intensity;
    this.lightT = t;
  }

  explosion(pos, radius) {
    const m = new THREE.Mesh(this.boomGeo, new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.copy(pos);
    m.scale.setScalar(0.3);
    this.scene.add(m);
    this.booms.push({ m, life: 0, r: radius * 0.6 });
    this.emit(pos, 40, { color: [0xffd040, 0xff7020, 0xffffff], speed: 11, up: 3, life: 0.6, size: 0.12, grav: 0.6 });
    this.emit(pos, 18, { color: [0x555555, 0x777777, 0x333333], speed: 4, up: 4, life: 1.2, size: 0.3, grav: -0.15 });
    this.flashLight(pos, 400, 0.18);
  }

  clear() {
    this.holes.count = 0;
    for (const b of this.booms) { this.scene.remove(b.m); b.m.material.dispose(); }
    this.booms.length = 0;
  }

  update(dt) {
    for (const t of this.tracers) {
      if (t.life <= 0) continue;
      t.life -= dt;
      t.m.material.opacity = Math.max(0, t.life / 0.07) * 0.9;
      if (t.life <= 0) t.m.visible = false;
    }
    for (const f of this.flashes) {
      if (f.life <= 0) continue;
      f.life -= dt;
      if (f.life <= 0) f.s.visible = false;
    }
    let any = false;
    for (let i = 0; i < this.MAXP; i++) {
      const q = this.parts[i];
      if (q.life <= 0) continue;
      any = true;
      q.life -= dt;
      q.v.y -= 18 * q.g * dt;
      q.v.multiplyScalar(1 - 2.2 * dt);
      q.p.addScaledVector(q.v, dt);
      if (q.p.y < 0.03) { q.p.y = 0.03; q.v.y *= -0.3; }
      const s = q.life > 0 ? q.size * Math.min(1, (q.life / q.max) * 1.6) : 0;
      _m.makeScale(s, s, s).setPosition(q.p);
      this.sparks.setMatrixAt(i, _m);
    }
    if (any || this._wasAny) this.sparks.instanceMatrix.needsUpdate = true;
    this._wasAny = any;
    for (let i = this.booms.length - 1; i >= 0; i--) {
      const b = this.booms[i];
      b.life += dt;
      const p = b.life / 0.35;
      b.m.scale.setScalar(0.3 + (1 - Math.pow(1 - Math.min(1, p), 3)) * b.r);
      b.m.material.opacity = Math.max(0, 1 - p);
      if (p >= 1) { this.scene.remove(b.m); b.m.material.dispose(); this.booms.splice(i, 1); }
    }
    if (this.lightT > 0) {
      this.lightT -= dt;
      if (this.lightT <= 0) this.light.intensity = 0;
    }
  }
}
