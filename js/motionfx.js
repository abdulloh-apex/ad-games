// Movement effects: white wind streaks when you go fast, air bursts when you dash or jump,
// a shock ring when you land hard, and an impact ring when a melee hit lands.
import * as THREE from 'three';

let streakTex = null, ringTex = null;
function makeTex(W, H, f) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), im = g.createImageData(W, H), D = im.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = Math.max(0, Math.min(1, f(x / (W - 1), y / (H - 1)))), i = (y * W + x) * 4;
    D[i] = D[i + 1] = D[i + 2] = 255 * a; D[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// a thin line, bright at the head (u = 1) and fading to nothing at the tail
const getStreak = () => streakTex || (streakTex = makeTex(256, 16, (u, v) => Math.pow(u, 1.6) * Math.min(1, (1 - u) * 14) * Math.exp(-Math.pow((v - 0.5) / 0.16, 2))));
// a ring band: crisp outer line with a soft inner wash
const getRing = () => ringTex || (ringTex = makeTex(256, 32, (u, v) => (Math.exp(-Math.pow((v - 0.8) / 0.1, 2)) * 1.3 + 0.45 * Math.pow(v, 2)) * (0.75 + 0.25 * Math.sin(u * 60))));

// one streak is two crossed strips, so it shows from any side
const STRIP = (() => {
  const g = new THREE.BufferGeometry(), p = [], uv = [], ix = [];
  for (let k = 0; k < 2; k++) {
    const o = p.length / 3;
    for (const [x, u] of [[0, 0], [1, 1]]) for (const s of [-0.5, 0.5]) { p.push(x, k ? 0 : s, k ? s : 0); uv.push(u, s + 0.5); }
    ix.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  return g;
})();
// a flat ring band in the xz plane, radius 1
function ringGeo(sweep = Math.PI * 2, seg = 56) {
  const g = new THREE.BufferGeometry(), p = [], uv = [], ix = [];
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * sweep;
    for (const r of [0.8, 1]) { p.push(Math.cos(a) * r, 0, Math.sin(a) * r); uv.push(i / seg, r === 1 ? 1 : 0); }
    if (i < seg) { const o = i * 2; ix.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  return g;
}
const RING = ringGeo(), ARC = ringGeo(Math.PI * 1.25, 40);
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _x = new THREE.Vector3(1, 0, 0), _y = new THREE.Vector3(0, 1, 0);

export class MotionFX {
  constructor(scene) {
    this.scene = scene; this.items = []; this.seen = new WeakMap(); this.on = true;
  }
  mat(tex, op) { return new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, color: 0xffffff }); }
  add(mesh, life, step) { mesh.frustumCulled = false; this.scene.add(mesh); this.items.push({ mesh, life, t: 0, step }); if (this.items.length > 220) this.kill(0); }
  kill(i) { const it = this.items[i]; this.scene.remove(it.mesh); it.mesh.material.dispose(); this.items.splice(i, 1); }
  // a wind line at p, pointing along dir (the way you move), sliding back as it fades
  streak(p, dir, len, op = 0.85, life = 0.32) {
    const m = new THREE.Mesh(STRIP, this.mat(getStreak(), op));
    _v.copy(dir).normalize(); m.quaternion.setFromUnitVectors(_x, _v); m.rotateX(Math.random() * Math.PI);
    m.position.copy(p).addScaledVector(_v, -len); m.scale.set(len, 0.075, 0.075);
    const back = _v.clone().multiplyScalar(-len * 1.6), op0 = op;
    this.add(m, life, (it, k) => { m.position.addScaledVector(back, it.dt / life); m.scale.x = len * (1 + k * 0.6); m.material.opacity = op0 * (1 - k) * (1 - k); });
  }
  // the air burst: a shell of thin rings around the body, popping outward
  burst(p, dir, size = 1, n = 3) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(i ? ARC : RING, this.mat(getRing(), 0.95));
      if (dir && dir.lengthSq() > 0.01) { _v.copy(dir).normalize(); m.quaternion.setFromUnitVectors(_y, _v); } else m.quaternion.identity();
      m.rotateX((Math.random() - 0.5) * 1.3 * (i ? 1 : 0.2)); m.rotateZ((Math.random() - 0.5) * 1.3 * (i ? 1 : 0.2)); m.rotateY(Math.random() * 6.28);
      m.position.copy(p); const r0 = 0.35 * size, r1 = (1.45 + i * 0.32) * size, life = 0.34 + i * 0.05;
      this.add(m, life, (it, k) => { const e = 1 - Math.pow(1 - k, 3), r = r0 + (r1 - r0) * e; m.scale.set(r, 1, r); m.material.opacity = 0.95 * (1 - k); });
    }
  }
  // flat shock ring on the ground (hard landings, slam)
  ground(p, size = 1) {
    const m = new THREE.Mesh(RING, this.mat(getRing(), 0.9)); m.position.set(p.x, p.y + 0.04, p.z);
    this.add(m, 0.4, (it, k) => { const r = (0.3 + 1.6 * (1 - Math.pow(1 - k, 3))) * size; m.scale.set(r, 1, r); m.material.opacity = 0.9 * (1 - k); });
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28 + Math.random() * 0.4; _v.set(Math.cos(a), 0.12, Math.sin(a)); this.streak(new THREE.Vector3(p.x + _v.x * 0.5, p.y + 0.15, p.z + _v.z * 0.5), _v, 0.7 * size, 0.7, 0.28); }
  }
  // melee hit: a ring that faces the attacker and a spray of short lines
  impact(p, from, color = 0xffffff) {
    _v.copy(p).sub(from); _v.y = 0; if (_v.lengthSq() < 1e-4) _v.set(0, 0, 1); _v.normalize();
    const m = new THREE.Mesh(RING, this.mat(getRing(), 1)); m.material.color.set(color);
    m.quaternion.setFromUnitVectors(_y, _v); m.position.copy(p);
    this.add(m, 0.26, (it, k) => { const r = 0.15 + 0.75 * (1 - Math.pow(1 - k, 2)); m.scale.set(r, 1, r); m.material.opacity = 1 - k; });
    for (let i = 0; i < 7; i++) { const d = _v.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.4, (Math.random() - 0.2) * 1.2, (Math.random() - 0.5) * 1.4)); this.streak(p.clone().addScaledVector(d.normalize(), 0.35), d, 0.5 + Math.random() * 0.4, 0.9, 0.22); }
  }
  // watches every character and adds the effects by itself
  watch(c, dt) {
    if (!this.on || !c.root || !c.alive) return;
    const hidden = !c.root.visible || c.vanishT > 0 || (c.cloakT || 0) > 0;
    let s = this.seen.get(c); if (!s) { s = { g: c.onGround, vy: 0, dash: 0, slide: 0, acc: 0 }; this.seen.set(c, s); }
    const k = (c.size || 1) * (c.vis || 1), hs = Math.hypot(c.vel.x, c.vel.z), mid = _v.set(c.pos.x, c.pos.y + 1.0 * k, c.pos.z);
    if (!hidden) {
      if (c.dashT > 0 && !(s.dash > 0)) this.burst(mid, c.dashDir || c.vel, 1.05 * k, 3);
      if (c.slideT > 0 && !(s.slide > 0)) this.burst(new THREE.Vector3(c.pos.x, c.pos.y + 0.45 * k, c.pos.z), c.vel, 0.8 * k, 2);
      if (s.g && !c.onGround && c.vel.y > 4 && hs > 6.5) this.burst(new THREE.Vector3(c.pos.x, c.pos.y + 0.2, c.pos.z), _y, 0.75 * k, 2);
      if (!s.g && c.onGround && s.vy < -13) this.ground(c.pos, Math.min(1.6, -s.vy / 14) * k);
      // wind lines while you go fast
      const fast = c.dashT > 0 ? 4 : c.slideT > 0 ? 1.6 : hs > 9.5 ? (hs - 9.5) / 3 + 0.5 : c.vel.y < -14 ? 1 : 0;
      if (fast > 0) {
        s.acc += dt * 34 * Math.min(4, fast);
        const sp = Math.max(hs, Math.abs(c.vel.y)), dir = new THREE.Vector3(c.vel.x, c.vel.y * (c.onGround ? 0 : 1), c.vel.z);
        if (c.dashT > 0 && c.dashDir) dir.copy(c.dashDir);
        while (s.acc > 1) {
          s.acc -= 1;
          const a = Math.random() * 6.28, r = (0.35 + Math.random() * 0.4) * k;
          const p = new THREE.Vector3(c.pos.x + Math.cos(a) * r, c.pos.y + (0.15 + Math.random() * 1.7) * k, c.pos.z + Math.sin(a) * r);
          this.streak(p, dir, (0.8 + Math.random() * 1.1) * Math.min(1.6, sp / 10) * k, 0.75 + Math.random() * 0.25, 0.3);
        }
      }
    }
    s.g = c.onGround; s.vy = c.vel.y; s.dash = c.dashT; s.slide = c.slideT;
  }
  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i]; it.t += dt; it.dt = dt;
      if (it.t >= it.life) { this.kill(i); continue; }
      it.step(it, it.t / it.life);
    }
  }
}
