// Special skins leave a trail when you run or swing: a ribbon of light and small sparks
import * as THREE from 'three';
import { sigFor } from './sigs.js';

const GOLD = { pal: [[1, 0.72, 0.12], [1, 0.9, 0.45], [1, 0.5, 0.3], [1, 0.97, 0.8], [1, 0.6, 0.05]], ribbon: [1, 0.6, 0.05], sparks: [0xffc21a, 0xffe27a, 0xff9d00], size: 0.065, grav: 1.2, tracer: 0xffd23f }, ICE = { pal: [[0.3, 0.75, 1], [0.75, 0.95, 1], [0.55, 0.55, 1], [0.35, 1, 0.95], [0.9, 0.98, 1]], ribbon: [0.16, 0.66, 1], sparks: [0xbfefff, 0xffffff, 0x6fd0ff], size: 0.07, grav: -0.25, tracer: 0x9fe8ff };
const FX = { royal: GOLD, keytana: GOLD, keythe: GOLD, ice: ICE, crystal: ICE, diamond: ICE, saber: { pal: [[0, 0.9, 1], [0.6, 1, 1], [0.2, 0.5, 1], [0.9, 1, 1]], ribbon: [0, 0.9, 1], sparks: [0x7ffcff], size: 0.04, grav: 0 } };
// theme lines: the Rare and better ones leave a trail of their own
Object.assign(FX, {
  toxic: { pal: [[0.35, 1, 0.1], [0.6, 1, 0.3], [0.2, 0.8, 0.1], [0.8, 1, 0.5]], ribbon: [0.3, 1, 0.1], sparks: [0x7aff3a, 0xc6ff7a, 0x3aff6a], size: 0.05, grav: 1.6, tracer: 0x7aff3a },
  circuit: { pal: [[0.1, 0.9, 1], [0.5, 1, 1], [0.1, 0.5, 1], [0.8, 1, 1]], ribbon: [0.1, 0.85, 1], sparks: [0x3af0ff, 0xffffff, 0x3a8aff], size: 0.035, grav: 0, tracer: 0x3af0ff },
  inferno: { pal: [[1, 0.35, 0.04], [1, 0.62, 0.15], [1, 0.15, 0.02], [1, 0.85, 0.4], [0.9, 0.25, 0.05]], ribbon: [1, 0.32, 0.04], sparks: [0xff6a1a, 0xffb347, 0xff2a00], size: 0.06, grav: -0.7, tracer: 0xff7a1a },
  aurora: { pal: [[0.2, 1, 0.8], [0.4, 0.6, 1], [1, 0.4, 0.85], [0.6, 1, 0.5], [0.3, 0.9, 1]], ribbon: [0.3, 1, 0.8], sparks: [0x6affd8, 0xff7ad8, 0x7a9aff], size: 0.05, grav: -0.2, tracer: 0x6affd8 },
  galaxy: { pal: [[0.55, 0.3, 1], [0.3, 0.45, 1], [1, 0.45, 0.9], [0.85, 0.8, 1], [0.4, 0.2, 0.9]], ribbon: [0.55, 0.3, 1], sparks: [0xffffff, 0xb08aff, 0x6ab0ff], size: 0.05, grav: 0, tracer: 0xb08aff },
});
// real skins with their own trail
const EMBER = { pal: [[1, 0.42, 0.06], [1, 0.7, 0.25], [1, 0.2, 0.03], [1, 0.88, 0.55]], ribbon: [1, 0.4, 0.05], sparks: [0xff7a1a, 0xffc04a, 0xff3a0a], size: 0.06, grav: -0.6, tracer: 0xff8a2a };
Object.assign(FX, {
  plasma: { pal: [[0.1, 0.9, 1], [0.6, 1, 1], [0.2, 0.6, 1], [0.9, 1, 1]], ribbon: [0.15, 0.9, 1], sparks: [0x3af0ff, 0xffffff], size: 0.045, grav: 0, tracer: 0x3af0ff },
  raygun: { pal: [[0.3, 1, 0.45], [0.7, 1, 0.6], [0.2, 0.85, 0.3]], ribbon: [0.3, 1, 0.45], sparks: [0x5aff7a, 0xd0ffd8], size: 0.045, grav: 0, tracer: 0x5aff7a },
  railgun: { pal: [[0.7, 0.3, 1], [0.45, 0.4, 1], [0.95, 0.7, 1], [0.6, 0.2, 0.95]], ribbon: [0.7, 0.3, 1], sparks: [0xb44cff, 0xffffff, 0x7a6aff], size: 0.05, grav: 0, tracer: 0xc06aff },
  dragonfang: EMBER, dragonblade: EMBER,
  dragonscythe: { pal: [[1, 0.15, 0.08], [1, 0.45, 0.1], [0.8, 0.05, 0.05], [1, 0.7, 0.3]], ribbon: [1, 0.15, 0.06], sparks: [0xff3a1a, 0xff9a3a, 0xffd07a], size: 0.07, grav: -0.5, tracer: 0xff4a2a },
  candycane: { pal: [[1, 0.15, 0.2], [1, 1, 1], [1, 0.3, 0.35], [1, 0.92, 0.92]], ribbon: [1, 0.2, 0.25], sparks: [0xffffff, 0xff3a4a], size: 0.05, grav: 0.8, tracer: 0xff4a5a },
  dragonbreath: { ...EMBER, size: 0.075, tracer: 0xff6a1a }, longshot: GOLD,
  nutcracker: { pal: [[1, 0.15, 0.15], [1, 0.82, 0.3], [1, 0.4, 0.2], [1, 0.95, 0.7]], ribbon: [1, 0.3, 0.2], sparks: [0xffd23f, 0xff3a3a, 0xffffff], size: 0.05, grav: 0.8, tracer: 0xffc04a },
  glass: ICE, snowball: { pal: [[0.85, 0.95, 1], [1, 1, 1], [0.6, 0.85, 1]], ribbon: [0.8, 0.93, 1], sparks: [0xffffff, 0xcfefff], size: 0.05, grav: 1.4, tracer: 0xffffff },
});
export const BASE_FX = { pal: [[0.72, 0.82, 1], [0.95, 0.97, 1], [0.6, 0.72, 0.95]], ribbon: [0.8, 0.88, 1], sparks: [0xffffff, 0xd6e4ff], size: 0.03, grav: 0.1, dim: 0.55, quiet: true };
// the three trail points of a weapon in the world: base, middle, tip. Bows and curved blades bring their own
const _t0 = new THREE.Vector3();
export function trailEnds(g, A, M, B, base = 0.08) {
  const t = g.userData.trail;
  if (t) { A.copy(t[0]).applyMatrix4(g.matrixWorld); M.copy(t[1]).applyMatrix4(g.matrixWorld); B.copy(t[2]).applyMatrix4(g.matrixWorld); return true; }
  _t0.setFromMatrixPosition(g.matrixWorld); B.copy(g.userData.muzzle).applyMatrix4(g.matrixWorld); A.copy(_t0).lerp(B, base); M.copy(A).lerp(B, 0.5); return false;
}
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
  // living mode: the band shifts through a palette, bright and glowing, and shimmers along its length
  live(pal) { if (!pal || this.pal === pal) return this; this.pal = pal; this.lin = pal.map((c) => c.map((x) => Math.pow(x, 2.2))); const m = this.mesh.material; m.blending = THREE.AdditiveBlending; m.needsUpdate = true; return this; }
  clear() { this.s.length = 0; this.mesh.visible = false; }
  dispose() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
  // a, b = the two edges right now, k = how solid (0..1), c = colour, flow = wind that carries the band away (first person)
  update(dt, a, b, k, c, prof = [0, 0.45, 1], flow = null, mid = null) {
    const S = this.s;
    for (const q of S) { q.t += dt; if (flow) { q.ax += flow.x * dt; q.bx += flow.x * dt; q.ay += flow.y * dt; q.by += flow.y * dt; q.az += flow.z * dt; q.bz += flow.z * dt; q.mx += flow.x * dt; q.my += flow.y * dt; q.mz += flow.z * dt; } }
    while (S.length && (S[S.length - 1].t > this.life || S.length >= N)) S.pop();
    if (a && S.length && Math.hypot(a.x - S[0].ax, a.y - S[0].ay, a.z - S[0].az) > 3) S.length = 0; // respawned or teleported: start fresh
    if (a) { // a new piece 50 times a second, between those the newest one just follows the weapon (same length on 60 and 144 Hz screens)
      this.gap = (this.gap || 0) + dt; let h = S[0];
      if (!h || this.gap > this.step || S.length < 2) { this.gap = 0; S.unshift(h = {}); }
      h.ax = a.x; h.ay = a.y; h.az = a.z; h.bx = b.x; h.by = b.y; h.bz = b.z; h.t = 0; h.k = k;
      if (mid) { h.mx = mid.x; h.my = mid.y; h.mz = mid.z; } else { h.mx = (a.x + b.x) / 2; h.my = (a.y + b.y) / 2; h.mz = (a.z + b.z) / 2; }
    }
    this.mesh.visible = S.length > 1 && S.some((q) => q.k > 0.02);
    if (!this.mesh.visible) return;
    const L = this.lin, T = (this.clock = (this.clock || 0) + dt), n = L ? L.length : 0;
    for (let i = 0; i < N; i++) {
      const q = S[Math.min(i, S.length - 1)], age = q.t / this.life, f = i < S.length ? q.k * Math.pow(Math.max(0, 1 - age), L ? 1.5 : 0.75) : 0;
      for (let j = 0; j < 3; j++) {
        const o = i * 9 + j * 3, u = j / 2, v = i * 12 + j * 4, w = (1 - age) * 0.35 * prof[j];
        if (j === 1) { this.pos[o] = q.mx; this.pos[o + 1] = q.my; this.pos[o + 2] = q.mz; } else { this.pos[o] = q.ax + (q.bx - q.ax) * u; this.pos[o + 1] = q.ay + (q.by - q.ay) * u; this.pos[o + 2] = q.az + (q.bz - q.az) * u; }
        if (L) {
          const h = T * 1.4 + i * 0.075 + u * 1.3 + Math.sin(T * 2.3 + i * 0.21) * 0.35, x = ((h % n) + n) % n, i0 = x | 0, t = x - i0, e = t * t * (3 - 2 * t), A = L[i0], B = L[(i0 + 1) % n];
          const hot = (1 - age) * (1 - age) * 0.3 * u * u;
          for (let q = 0; q < 3; q++) { const cc = A[q] + (B[q] - A[q]) * e; this.col[v + q] = cc + (1 - cc) * hot; }
          this.col[v + 3] = f * prof[j] * (0.78 + 0.22 * Math.sin(T * 13 + i * 0.8 + j * 2.1));
          continue;
        }
        for (let n = 0; n < 3; n++) this.col[v + n] = c[n] + (1 - c[n]) * w * 0.6;
        this.col[v + 3] = f * prof[j];
      }
    }
    this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.attributes.color.needsUpdate = true;
  }
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3(), Mv = new THREE.Vector3();
// trails of all players you can see. theme(c) = the skin of the weapon in their hand
// signature weapons (Void Edge, Shadow Reaper, Bug Net, the friends' rifles) get a living trail too
const sigLive = (c, theme) => { const s = c.weaponKey && sigFor(c.weaponKey, theme), f = s && s.fx; return f && f.pal ? f : null; };
export class Trails {
  constructor(scene, fx) { this.scene = scene; this.fx = fx; this.m = new Map(); }
  clear() { for (const r of this.m.values()) r.dispose(); this.m.clear(); }
  update(dt, chars, cam, theme) {
    for (const c of this.m.keys()) if (!chars.includes(c)) { this.m.get(c).dispose(); this.m.delete(c); }
    for (const c of chars) {
      const f = skinFx(theme(c)) || sigLive(c, theme(c)) || BASE_FX, g = c.guns && c.guns[c.weaponKey], show = f && g && c.alive && c.root.visible && !(c.isPlayer && !c.emote) && cam.distanceToSquared(c.pos) < (f.quiet ? 1600 : 3600);
      let r = this.m.get(c);
      if (!show) { if (r) r.update(dt, null, null, 0, [0, 0, 0]); continue; }
      if (!r) this.m.set(c, (r = new Ribbon(this.scene, 0.9))); r.live(f.pal);
      g.updateWorldMatrix(true, false);
      const curve = trailEnds(g, A, Mv, B, 0);
      const speed = Math.hypot(c.vel.x, c.vel.y * 0.6, c.vel.z), swing = c.attackT > 0 || c.deflectT > 0;
      const air = !c.onGround && Math.abs(c.vel.y) > 0.5;
      const band = !air && (c.weapon.type !== 'melee' || !swing); // running: an upright band behind you. Swinging or in the air: a sheet along the whole weapon
      if (!band) { if (!curve) A.lerp(B, 0.08); } else { P.copy(A).lerp(B, 0.35); A.copy(P); B.copy(P); A.y -= 0.17; B.y += 0.17; }
      const k = (air ? 0.75 : swing ? 0.8 : band && f.noTail ? 0 : Math.min(1, Math.max(0, speed - 2) / 4) * 0.85) * (f.dim || 1);
      r.update(dt, A, B, Math.min(0.9, k), f.ribbon, band ? [0, 1, 0] : [0.45, 0.85, 1], null, band || !curve ? null : Mv);
      if (!f.quiet && Math.random() < dt * (k > 0.1 ? 75 * k : 3)) { P.copy(A).lerp(B, Math.random()); this.fx.emit(P, 1, { color: f.sparks, speed: 0.5, up: 0.2, life: 0.75, size: f.size, grav: f.grav }); }
    }
  }
}
