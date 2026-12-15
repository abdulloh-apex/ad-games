// Special skins leave a trail when you run or swing: a ribbon of light and small sparks
import * as THREE from 'three';

const GOLD = { ribbon: [1, 0.6, 0.05], sparks: [0xffc21a, 0xffe27a, 0xff9d00], size: 0.065, grav: 1.2, tracer: 0xffd23f }, ICE = { ribbon: [0.16, 0.66, 1], sparks: [0xbfefff, 0xffffff, 0x6fd0ff], size: 0.07, grav: -0.25, tracer: 0x9fe8ff };
const FX = { royal: GOLD, keytana: GOLD, keythe: GOLD, ice: ICE, crystal: ICE, diamond: ICE, saber: { ribbon: [0, 0.9, 1], sparks: [0x7ffcff], size: 0.04, grav: 0 } };
export const skinFx = (theme) => (theme && FX[theme]) || null;
export const isKeySkin = (t) => t === 'royal' || t === 'keytana' || t === 'keythe';
export const isIceSkin = (t) => t === 'ice' || t === 'crystal' || t === 'diamond';

const N = 48;
// a soft band of colour with three edges. prof = how solid each edge is
export class Ribbon {
  constructor(scene, life = 0.45) {
    this.life = life; this.step = Math.max(0.012, life / (N - 6)); this.s = []; this.scene = scene;
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(N * 9); this.col = new Float32Array(N * 12);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 4));
    const idx = []; for (let i = 0; i < N - 1; i++) for (const j of [0, 1]) { const a = i * 3 + j; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 15; this.mesh.visible = false; scene.add(this.mesh);
  }
  clear() { this.s.length = 0; this.mesh.visible = false; }
  dispose() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
  // a, b = the two edges right now, k = how solid (0..1), c = colour, flow = wind that carries the band away (first person)
  update(dt, a, b, k, c, prof = [0, 0.45, 1], flow = null) {
    const S = this.s;
    for (const q of S) { q.t += dt; if (flow) { q.ax += flow.x * dt; q.bx += flow.x * dt; q.ay += flow.y * dt; q.by += flow.y * dt; q.az += flow.z * dt; q.bz += flow.z * dt; } }
    while (S.length && (S[S.length - 1].t > this.life || S.length >= N)) S.pop();
    if (a && S.length && Math.hypot(a.x - S[0].ax, a.y - S[0].ay, a.z - S[0].az) > 3) S.length = 0; // respawned or teleported: start fresh
    if (a) { // a new piece 50 times a second, between those the newest one just follows the weapon (same length on 60 and 144 Hz screens)
      this.gap = (this.gap || 0) + dt; let h = S[0];
      if (!h || this.gap > this.step || S.length < 2) { this.gap = 0; S.unshift(h = {}); }
      h.ax = a.x; h.ay = a.y; h.az = a.z; h.bx = b.x; h.by = b.y; h.bz = b.z; h.t = 0; h.k = k;
    }
    this.mesh.visible = S.length > 1 && S.some((q) => q.k > 0.02);
    if (!this.mesh.visible) return;
    for (let i = 0; i < N; i++) {
      const q = S[Math.min(i, S.length - 1)], age = q.t / this.life, f = i < S.length ? q.k * Math.pow(Math.max(0, 1 - age), 0.75) : 0;
      for (let j = 0; j < 3; j++) {
        const o = i * 9 + j * 3, u = j / 2, v = i * 12 + j * 4, w = (1 - age) * 0.35 * prof[j];
        this.pos[o] = q.ax + (q.bx - q.ax) * u; this.pos[o + 1] = q.ay + (q.by - q.ay) * u; this.pos[o + 2] = q.az + (q.bz - q.az) * u;
        for (let n = 0; n < 3; n++) this.col[v + n] = c[n] + (1 - c[n]) * w * 0.6;
        this.col[v + 3] = f * prof[j];
      }
    }
    this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.attributes.color.needsUpdate = true;
  }
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3();
// trails of all players you can see. theme(c) = the skin of the weapon in their hand
export class Trails {
  constructor(scene, fx) { this.scene = scene; this.fx = fx; this.m = new Map(); }
  clear() { for (const r of this.m.values()) r.dispose(); this.m.clear(); }
  update(dt, chars, cam, theme) {
    for (const c of this.m.keys()) if (!chars.includes(c)) { this.m.get(c).dispose(); this.m.delete(c); }
    for (const c of chars) {
      const f = skinFx(theme(c)), g = c.guns && c.guns[c.weaponKey], show = f && g && c.alive && c.root.visible && !(c.isPlayer && !c.emote) && cam.distanceToSquared(c.pos) < 3600;
      let r = this.m.get(c);
      if (!show) { if (r) r.update(dt, null, null, 0, [0, 0, 0]); continue; }
      if (!r) this.m.set(c, (r = new Ribbon(this.scene, 0.9)));
      g.updateWorldMatrix(true, false);
      A.setFromMatrixPosition(g.matrixWorld); B.copy(g.userData.muzzle).applyMatrix4(g.matrixWorld);
      const speed = Math.hypot(c.vel.x, c.vel.y * 0.6, c.vel.z), swing = c.attackT > 0 || c.deflectT > 0;
      const band = c.weapon.type !== 'melee' || !swing; // running: an upright band behind you. Swinging: a band behind the blade
      if (!band) A.lerp(B, 0.5); else { P.copy(A).lerp(B, 0.35); A.copy(P); B.copy(P); A.y -= 0.17; B.y += 0.17; }
      const k = Math.min(1, Math.max(0, speed - 2) / 4) * 0.85 + (swing ? 0.2 : 0);
      r.update(dt, A, B, Math.min(0.9, k), f.ribbon, band ? [0, 1, 0] : [0, 0.5, 1]);
      if (Math.random() < dt * (k > 0.1 ? 75 * k : 3)) { P.copy(A).lerp(B, Math.random()); this.fx.emit(P, 1, { color: f.sparks, speed: 0.5, up: 0.2, life: 0.75, size: f.size, grav: f.grav }); }
    }
  }
}
