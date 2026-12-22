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

function puffTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  for (let i = 0; i < 7; i++) {
    const x = 32 + (Math.random() - 0.5) * 18, y = 32 + (Math.random() - 0.5) * 18, r = 14 + Math.random() * 12;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(c);
}
// a spark: thin, pointed at both ends, long side along z
const SPARK = new THREE.OctahedronGeometry(0.5, 0);
// a rolling fireball: hot white middle, orange flames, dark red edges, then it breaks apart into nothing
const fireMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { p: { value: 0 }, sd: { value: 0 }, c: { value: new THREE.Color(0xff7a1a) } },
  vertexShader: `uniform float p, sd; varying vec3 vP; varying float vN;
float h3(vec3 q){ q = fract(q * 0.3183099 + 0.1); q *= 17.0; return fract(q.x * q.y * q.z * (q.x + q.y + q.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main(){ vP = position; float n = n3(position * 2.4 + vec3(sd, -p * 2.2, sd)); vec4 m = modelViewMatrix * vec4(position * (0.72 + 0.55 * n), 1.0); vN = abs(dot(normalize(normalMatrix * normal), normalize(m.xyz))); gl_Position = projectionMatrix * m; }`,
  fragmentShader: `uniform float p, sd; uniform vec3 c; varying vec3 vP; varying float vN;
float h3(vec3 q){ q = fract(q * 0.3183099 + 0.1); q *= 17.0; return fract(q.x * q.y * q.z * (q.x + q.y + q.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main(){ vec3 q = vP * 3.0 + vec3(sd, -p * 3.2, sd); float n = n3(q) * 0.6 + n3(q * 2.3) * 0.3 + n3(q * 4.9) * 0.1; float hot = n * 1.25 + vN * 0.45 - p * 1.15; if (n < p * 1.25 - 0.28) discard;
vec3 col = mix(c * vec3(0.30, 0.10, 0.10), c, smoothstep(0.05, 0.38, hot)); col = mix(col, vec3(1.0, 0.78, 0.28), smoothstep(0.36, 0.66, hot)); col = mix(col, vec3(1.0, 0.98, 0.88), smoothstep(0.66, 0.95, hot));
gl_FragColor = vec4(col * 1.35, smoothstep(0.02, 0.22, vN) * smoothstep(1.0, 0.8, p));
#include <colorspace_fragment>
}` });
const _cq = new THREE.Quaternion(), _rq = new THREE.Quaternion();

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
    this.sparks = new THREE.InstancedMesh(SPARK, new THREE.MeshBasicMaterial({ color: 0xffffff }), this.MAXP);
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
    this.boomGeo = new THREE.IcosahedronGeometry(1, 5);
    // smoke / dust / splash puffs: camera-facing soft quads, each with its own fade
    this.MAXS = 220;
    const sg = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
    this.sAlpha = new THREE.InstancedBufferAttribute(new Float32Array(this.MAXS), 1);
    this.sAlpha.setUsage(THREE.DynamicDrawUsage);
    sg.setAttribute('aAlpha', this.sAlpha);
    const smat = new THREE.MeshBasicMaterial({ map: puffTexture(), transparent: true, depthWrite: false });
    smat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aAlpha;\nvarying float vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = aAlpha;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a *= vA;');
    };
    this.smokeMesh = new THREE.InstancedMesh(sg, smat, this.MAXS);
    this.smokeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.smokeMesh.frustumCulled = false;
    this.smokeMesh.renderOrder = 2;
    this.puffs = [];
    for (let i = 0; i < this.MAXS; i++) {
      this.puffs.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, max: 1, s0: 1, s1: 2, a: 0.5, rise: 1, rot: 0 });
      this.smokeMesh.setColorAt(i, _c.set(0xffffff));
      this.smokeMesh.setMatrixAt(i, _m.makeScale(0, 0, 0));
    }
    this.si = 0;
    scene.add(this.smokeMesh);
    // explosion shock rings
    this.rings = [];
    const rg = new THREE.RingGeometry(0.8, 1, 40).rotateX(-Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.visible = false; scene.add(m);
      this.rings.push({ m, life: 0, r: 1 });
    }
    this.ri = 0;
    // pooled fireballs
    this.boomPool = [];
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(this.boomGeo, fireMat());
      m.visible = false; m.renderOrder = 4; scene.add(m); this.boomPool.push(m);
    }
    this.bi = 0;
    // flash light (count stays constant so shaders never recompile)
    this.light = new THREE.PointLight(0xffc070, 0, 14, 2);
    scene.add(this.light);
    this.lightT = 0;
  }

  // a thick glowing laser (David's Weapon)
  beam(from, to, color) { this.tracer(from, to, color); const t = this.tracers[(this.ti - 1) % this.tracers.length]; t.m.scale.x = t.m.scale.y = 3.2; t.life = 0.06; }
  tracer(from, to, color = 0xffe7a0) {
    const t = this.tracers[this.ti++ % this.tracers.length];
    const len = from.distanceTo(to);
    if (len < 0.5) return;
    t.m.position.copy(from);
    t.m.lookAt(to);
    t.m.scale.set(1, 1, len); // a beam makes it thicker right after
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

  // soft puffs: smoke, dust, steam, splash mist
  smoke(pos, n, { color = 0x888888, size = 1, grow = 2, life = 1.2, alpha = 0.5, rise = 1, speed = 1, spread = 0.2 } = {}) {
    for (let i = 0; i < n; i++) {
      const idx = this.si++ % this.MAXS, q = this.puffs[idx];
      q.p.set(pos.x + rand(-spread, spread), pos.y + rand(-spread, spread) * 0.5, pos.z + rand(-spread, spread));
      q.v.set(rand(-1, 1) * speed, rand(0.2, 1) * speed * 0.6, rand(-1, 1) * speed);
      q.life = q.max = life * rand(0.75, 1.25);
      q.s0 = size * rand(0.8, 1.2); q.s1 = q.s0 * grow; q.a = alpha; q.rise = rise; q.rot = Math.random() * 6.28;
      this.smokeMesh.setColorAt(idx, _c.setHex(Array.isArray(color) ? color[(Math.random() * color.length) | 0] : color));
    }
    this.smokeMesh.instanceColor.needsUpdate = true;
  }
  explosion(pos, radius) {
    const k = Math.min(2.2, Math.max(0.7, radius / 5.5));
    const m = this.boomPool[this.bi++ % this.boomPool.length];
    m.position.copy(pos); m.scale.setScalar(0.3); m.visible = true; m.material.uniforms.p.value = 0; m.material.uniforms.sd.value = Math.random() * 30; m.rotation.set(0, Math.random() * 6.28, 0);
    this.booms.push({ m, life: 0, r: radius * 0.72, y: pos.y, pooled: true });
    this.emit(pos, Math.round(40 * k), { color: [0xffd040, 0xff7020, 0xffffff], speed: 11 * k, up: 3, life: 0.6, size: 0.12, grav: 0.6 });
    this.emit(pos, Math.round(14 * k), { color: [0x3a3a3a, 0x555555], speed: 7 * k, up: 6, life: 1.1, size: 0.14, grav: 1.4 });
    // fire, then thick smoke that rises and spreads
    this.smoke(pos, Math.round(8 * k), { color: [0xffb040, 0xff7020, 0xffd070], size: 1.2 * k, grow: 2.2, life: 0.45, alpha: 0.9, rise: 2, speed: 3 * k, spread: 0.6 * k });
    this.smoke(pos, Math.round(14 * k), { color: [0x4a4a4a, 0x5d5d5d, 0x3a3a3a, 0x707070], size: 1.4 * k, grow: 2.6, life: 2.4, alpha: 0.6, rise: 1.6, speed: 2.2 * k, spread: 0.9 * k });
    const r = this.rings[this.ri++ % this.rings.length];
    r.m.position.set(pos.x, pos.y + 0.08, pos.z); r.m.scale.setScalar(0.5); r.m.visible = true; r.life = 0; r.r = radius * 1.1;
    this.flashLight(pos, 400, 0.18);
  }
  splash(pos, big = 1) {
    this.emit(pos, Math.round(14 * big), { color: [0xffffff, 0xbfe8ff, 0x7fd0ff], speed: 2.2 * big, up: 4 * big, life: 0.6, size: 0.07, grav: 1 });
    this.smoke(pos, Math.round(4 * big), { color: 0xe8f6ff, size: 0.4 * big, grow: 2.2, life: 0.6, alpha: 0.45, rise: 0.6, speed: 0.8 });
  }
  dust(pos, color = 0xcbbfa6, n = 6, size = 0.45) {
    this.smoke(pos, n, { color, size, grow: 2.4, life: 0.7, alpha: 0.4, rise: 0.25, speed: 1.6, spread: 0.25 });
  }

  clear() {
    if (this.icons) for (const it of this.icons) { it.life = 0; it.sp.visible = false; }
    this.holes.count = 0;
    for (const q of this.puffs) q.life = 0;
    for (const r of this.rings) r.m.visible = false;
    for (const b of this.booms) { if (b.pooled) b.m.visible = false; else { this.scene.remove(b.m); b.m.material.dispose(); } }
    this.booms.length = 0;
  }

  // floating symbol sprites (hearts, music notes, snowflakes, Zzz, stars...) for emotes
  icon(pos, ch, color = '#ffffff', { up = 1.2, life = 1.4, size = 0.35, drift = 0.4, grav = 0, vx = 0, vz = 0 } = {}) {
    if (!this.icons) { this.icons = []; this.iconTex = {}; this.ii = 0; }
    const key = ch + color;
    let tex = this.iconTex[key];
    if (!tex) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 64;
      const g = cv.getContext('2d'); g.font = '900 48px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",Rubik,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 6; g.fillStyle = color; g.fillText(ch, 32, 35);
      tex = this.iconTex[key] = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    }
    let it = this.icons.find((x) => x.life <= 0);
    if (!it) {
      if (this.icons.length >= 60) it = this.icons[(this.ii = (this.ii + 1) % 60)];
      else { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); sp.renderOrder = 3; this.scene.add(sp); it = { sp, life: 0 }; this.icons.push(it); }
    }
    it.sp.material.map = tex; it.sp.material.needsUpdate = true; it.sp.visible = true;
    it.sp.position.copy(pos); it.v = new THREE.Vector3(vx + (Math.random() - 0.5) * drift, up, vz + (Math.random() - 0.5) * drift);
    it.life = it.max = life; it.size = size; it.grav = grav; it.ph = Math.random() * 6;
  }
  update(dt) {
    if (this.icons) for (const it of this.icons) {
      if (it.life <= 0) continue;
      it.life -= dt;
      it.v.y -= it.grav * dt;
      it.sp.position.addScaledVector(it.v, dt);
      it.sp.position.x += Math.sin(it.life * 5 + it.ph) * 0.3 * dt;
      const k = it.life / it.max, s = it.size * Math.min(1, (1 - k) * 6) * (0.6 + 0.4 * k);
      it.sp.scale.set(s, s, s);
      it.sp.material.opacity = Math.min(1, k * 3);
      if (it.life <= 0) it.sp.visible = false;
    }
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
      // stretched along the way it flies, so fast sparks are streaks
      const v = q.v.length(), th = s * 0.75, ln = s * (1 + Math.min(9, v * 1.15));
      if (v > 0.01) _q.setFromUnitVectors(_z, _n.copy(q.v).multiplyScalar(1 / v)); else _q.identity();
      _m.compose(q.p, _q, _s.set(th, th, ln));
      this.sparks.setMatrixAt(i, _m);
    }
    if (any || this._wasAny) this.sparks.instanceMatrix.needsUpdate = true;
    this._wasAny = any;
    for (let i = this.booms.length - 1; i >= 0; i--) {
      const b = this.booms[i];
      b.life += dt;
      const p = b.life / (b.pooled ? 0.62 : 0.35);
      b.m.scale.setScalar(0.3 + (1 - Math.pow(1 - Math.min(1, p), 4)) * b.r);
      if (b.pooled) { b.m.material.uniforms.p.value = Math.min(1, p); b.m.position.y = b.y + p * p * b.r * 0.35; } else b.m.material.opacity = Math.max(0, 1 - p);
      if (p >= 1) { if (b.pooled) b.m.visible = false; else { this.scene.remove(b.m); b.m.material.dispose(); } this.booms.splice(i, 1); }
    }
    for (const r of this.rings) {
      if (!r.m.visible) continue;
      r.life += dt;
      const p = r.life / 0.45;
      r.m.scale.setScalar(0.5 + (1 - Math.pow(1 - Math.min(1, p), 2)) * r.r);
      r.m.material.opacity = Math.max(0, 0.7 * (1 - p));
      if (p >= 1) r.m.visible = false;
    }
    // smoke puffs face the camera
    if (this.camera) _cq.copy(this.camera.quaternion);
    let sAny = false;
    for (let i = 0; i < this.MAXS; i++) {
      const q = this.puffs[i];
      if (q.life <= 0) { if (this.sAlpha.array[i] !== 0) { this.sAlpha.array[i] = 0; this.smokeMesh.setMatrixAt(i, _m.makeScale(0, 0, 0)); sAny = true; } continue; }
      sAny = true;
      q.life -= dt;
      q.v.multiplyScalar(1 - 1.8 * dt);
      q.v.y += q.rise * dt;
      q.p.addScaledVector(q.v, dt);
      const t = 1 - Math.max(0, q.life) / q.max, sz = q.s0 + (q.s1 - q.s0) * (1 - (1 - t) * (1 - t));
      this.sAlpha.array[i] = q.a * Math.min(1, t * 6) * (1 - t);
      _rq.setFromAxisAngle(_z, q.rot);
      _q.copy(_cq).multiply(_rq);
      _m.compose(q.p, _q, _s.set(sz, sz, sz));
      this.smokeMesh.setMatrixAt(i, _m);
    }
    if (sAny) { this.smokeMesh.instanceMatrix.needsUpdate = true; this.sAlpha.needsUpdate = true; }
    if (this.lightT > 0) {
      this.lightT -= dt;
      if (this.lightT <= 0) this.light.intensity = 0;
    }
  }
}
