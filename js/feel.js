// Game feel: learnable recoil, smooth screen shake, hit flashes, elimination medals and bullet casings.
// Everything here is only for YOUR screen, so online matches are never slowed down or changed by it.
import * as THREE from 'three';
import { clamp, damp, rand, Settings } from './util.js';

// ---------------------------------------------------------------- recoil
// Every gun has its own fixed spray pattern (up first, then side to side), so players can learn to control it.
// It is an offset on top of where you look: it goes back by itself, and pulling the mouse down cancels it.
const seedOf = (k) => { let h = 7; for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0; return (h % 628) / 100; };
export function recoilStep(w, i) {
  const up = i < 8 ? 0.9 : Math.max(0.15, 0.9 - (i - 7) * 0.11);
  const side = i < 3 ? 0.12 * Math.sin(seedOf(w.key)) : 0.8 * Math.sin((i - 3) * 0.42 + (seedOf(w.key) > 3.14 ? Math.PI : 0));
  return [up, side];
}
export class Recoil {
  constructor() { this.reset(); }
  reset() { this.p = this.y = this.tp = this.ty = 0; this.i = 0; this.since = 9; this.rate = 0.1; }
  kick(w, amount) {
    const [u, s] = recoilStep(w, this.i++);
    this.tp += amount * u * rand(0.94, 1.06);
    this.ty += amount * s * rand(0.94, 1.06);
    this.rate = w.burst ? w.burstGap : w.rate; this.since = 0;
  }
  // the mouse pulls against the recoil first; what is left moves your view. Returns that rest.
  counter(dp, dy) {
    if (dp < 0 && this.tp > 0) { const c = Math.min(-dp, this.tp); this.tp -= c; this.p -= c; dp += c; }
    if (dy * this.ty < 0) { const c = Math.min(Math.abs(dy), Math.abs(this.ty)) * Math.sign(dy); this.ty += c; this.y += c; dy -= c; }
    return [dp, dy];
  }
  update(dt) {
    this.since += dt;
    if (this.since > Math.max(0.32, this.rate * 1.3)) this.i = 0; // pattern starts over after a short break
    if (this.since > (this.rate < 0.2 ? this.rate * 1.25 : 0.07)) { const k = Math.exp(-7.5 * dt); this.tp *= k; this.ty *= k; }
    this.p = damp(this.p, this.tp, 34, dt); this.y = damp(this.y, this.ty, 34, dt);
  }
}

// ---------------------------------------------------------------- screen shake
// smooth waves instead of random jumps (random jumps look like buzzing). Strength is a setting, 0 = off.
export const shakeAmt = () => (Settings.shake == null ? 100 : Settings.shake) / 100;
export function shakeAt(t, amount, out) {
  const a = amount * shakeAmt();
  out.x = a * (Math.sin(t * 47.3) * 0.6 + Math.sin(t * 81.1 + 1.7) * 0.4);
  out.y = a * (Math.sin(t * 53.9 + 0.6) * 0.6 + Math.sin(t * 92.7 + 2.9) * 0.4);
  out.z = a * Math.sin(t * 39.7 + 4.1) * 0.7;
  return out;
}

// ---------------------------------------------------------------- hit flash: the player you hit lights up for a moment
const flashing = new Set();
export function flashChar(c, head) {
  if (!c.parts || !c.root.visible) return;
  if (!c.hitFx) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
    const meshes = c.parts.map((p) => { const m = new THREE.Mesh(p.geometry, mat); m.scale.setScalar(1.035); m.castShadow = false; m.renderOrder = 2; m.visible = false; p.add(m); return m; });
    c.hitFx = { mat, meshes, t: 0 };
  }
  c.hitFx.t = 1;
  c.hitFx.mat.color.setHex(head ? 0xffd23f : 0xff8a8a);
  for (const m of c.hitFx.meshes) m.visible = true;
  flashing.add(c);
}
export function updateFlashes(dt) {
  for (const c of flashing) {
    const f = c.hitFx;
    f.t -= dt / 0.13;
    f.mat.opacity = Math.max(0, f.t) * 0.6;
    if (f.t <= 0) { for (const m of f.meshes) m.visible = false; flashing.delete(c); }
  }
}

// ---------------------------------------------------------------- bullet casings
const _cp = new THREE.Vector3(), _cs = new THREE.Vector3();
const NO_CASE = new Set(['revolver', 'flamethrower', 'freezeray', 'spray', 'energy', 'epistols', 'distortion', 'exogun']);
export function casing(fx, w, pos, f, r, u, ads) {
  if (w.proj || w.type !== 'gun' || w.flame || NO_CASE.has(w.key)) return;
  _cp.copy(pos).addScaledVector(f, 0.55).addScaledVector(r, ads ? 0.09 : 0.24).addScaledVector(u, ads ? -0.1 : -0.15);
  _cs.copy(r).multiplyScalar(0.9).addScaledVector(u, 0.35);
  const shell = w.rel === 'shell';
  fx.emit(_cp, 1, { color: shell ? 0xd63a3a : 0xf0bd45, speed: 2.3, up: 1.1, life: 0.8, size: shell ? 0.026 : 0.014, grav: 0.9, spread: _cs });
}

// ---------------------------------------------------------------- elimination medals
const $ = (id) => document.getElementById(id);
const STREAK = { 2: 'DOUBLE ELIM', 3: 'TRIPLE ELIM', 4: 'QUAD ELIM', 5: 'PENTA ELIM' };
const M = { last: -99, chain: 0, life: 0, t: 0 };
export function medalsReset(full) { M.life = 0; if (full) { M.chain = 0; M.last = -99; } }
export function medalsFor({ now, head, dist, air, targetAir, noscope, backstab, melee, hp, payback, ace }) {
  M.chain = now - M.last < 5 ? M.chain + 1 : 1;
  M.last = now; M.life++;
  const out = [];
  if (M.chain > 1) out.push([STREAK[Math.min(5, M.chain)], 'gold']);
  if (ace) out.push(['ACE', 'gold']);
  if (backstab) out.push(['BACKSTAB', 'red']);
  else if (head) out.push(['HEADSHOT', 'gold']);
  if (noscope) out.push(['NO SCOPE', 'blue']);
  if (!melee && dist >= 35) out.push([`LONG SHOT ${Math.round(dist)}M`, 'blue']);
  if (air) out.push(['MID-AIR', 'blue']);
  else if (targetAir) out.push(['SHOT DOWN', 'blue']);
  if (hp <= 20) out.push(['CLUTCH', 'red']);
  if (payback) out.push(['PAYBACK', 'red']);
  if (M.life >= 5 && M.life % 5 === 0) out.push([`${M.life} STREAK`, 'gold']);
  return out.slice(0, 4);
}
export function showMedals(list) {
  const el = $('medals');
  if (!el) return;
  el.innerHTML = '';
  list.forEach(([t, c], i) => { const s = document.createElement('span'); s.className = 'md ' + c; s.textContent = t; s.style.animationDelay = i * 0.07 + 's'; el.appendChild(s); });
  M.t = 1.9;
  el.style.opacity = 1;
}
export function updateMedals(dt) {
  if (M.t <= 0) return;
  M.t -= dt;
  const el = $('medals');
  if (el) el.style.opacity = clamp(M.t * 4, 0, 1);
}
export function hideMedals() { M.t = 0; const el = $('medals'); if (el) el.style.opacity = 0; }
