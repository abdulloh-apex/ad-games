// POWERS: every player carries one. Each has its own look, sound and cooldown. Free for everybody, so nobody can buy an advantage.
// Online, the one who uses a power tells everyone; each game then works out what it does to its own player.
import * as THREE from 'three';
import { Equip, saveEquip } from './catalog.js';
import { keyFor, bindLabel } from './binds.js';

const S = (d, f = 1) => `<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="${f ? 'currentColor' : 'none'}" stroke="${f ? 'none' : 'currentColor'}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
export const POWER_LIST = [
  { id: 'dash', name: 'Rift Dash', cd: 6, color: 0x8a5cff, desc: 'A burst of speed the way you move', icon: S('<path d="M4 9l9 7-9 7zM13 7l12 9-12 9zM27 7h2v18h-2z"/>') },
  { id: 'grapple', name: 'Grapple', cd: 7, color: 0xf7b52c, desc: 'Hook any wall and fly to it', icon: S('<path d="M6 26L19 13M19 13l-6-1 11-7 3 3-7 11z M4 28l4-4"/>', 0) },
  { id: 'blink', name: 'Blink', cd: 11, color: 0x4aa8ff, desc: 'Teleport to where you look', icon: S('<circle cx="9" cy="23" r="4.500" opacity=".45"/><circle cx="23" cy="9" r="5"/><path d="M12.500 17l2.500 2.500 4-4L16.500 13z" opacity=".75"/>') },
  { id: 'leap', name: 'Sky Leap', cd: 10, color: 0x59d3ff, desc: 'Jump sky high. Hold jump to glide', icon: S('<path d="M16 3l10 11h-6v6h-8v-6H6zM9 23h14v3H9zM11 28h10v2H11z"/>') },
  { id: 'shield', name: 'Bubble Shield', cd: 18, color: 0x3fc7ff, desc: 'Soaks up 70 damage for 5 seconds', icon: S('<path d="M16 3l11 4v8c0 7-4.500 11.500-11 14C9.500 26.500 5 22 5 15V7z"/><path fill="#fff" opacity=".4" d="M16 6v19.500C11 23 8 19.500 8 14.500V9z"/>') },
  { id: 'slam', name: 'Ground Slam', cd: 14, color: 0xff8a2b, desc: 'Leap and crash down: 45 damage around you', icon: S('<path d="M12 3h8v11h6L16 24 6 14h6zM3 27h26v3H3z"/>') },
  { id: 'time', name: 'Time Slow', cd: 22, color: 0x7a7bff, desc: 'Enemies inside the dome move at half speed', icon: S('<circle cx="16" cy="17" r="11"/><path d="M16 11v6.500l4.500 3M12 3h8"/>', 0) },
  { id: 'shock', name: 'Shockwave', cd: 13, color: 0xff5f6d, desc: 'Blast everyone near you away', icon: S('<circle cx="16" cy="16" r="3.500"/><circle cx="16" cy="16" r="8.500"/><path d="M16 2v3M16 27v3M2 16h3M27 16h3M6.500 6.500l2 2M23.500 23.500l2 2M6.500 25.500l2-2M23.500 8.500l2-2"/>', 0) },
  { id: 'heal', name: 'Heal Pulse', cd: 20, color: 0x46d27a, desc: 'You and your team near you get 45 health', icon: S('<path d="M12 4h8v8h8v8h-8v8h-8v-8H4v-8h8z"/>') },
  { id: 'wall', name: 'Rift Wall', cd: 18, color: 0xb06bff, desc: 'A solid wall for 6 seconds', icon: S('<path d="M4 6h7v6H4zM13 6h15v6H13zM4 14h15v6H4zM21 14h7v6h-7zM4 22h7v5H4zM13 22h15v5H13z"/>') },
  { id: 'cloak', name: 'Cloak', cd: 22, color: 0x9fb4c8, desc: 'Nearly invisible for 5 seconds, until you attack', icon: S('<path d="M16 3c6 0 9 5 9 11v15l-4-3-2.500 3-2.500-3-2.500 3L11 26l-4 3V14C7 8 10 3 16 3z" opacity=".55"/><circle cx="12.500" cy="13" r="2"/><circle cx="19.500" cy="13" r="2"/>') },
  { id: 'turbo', name: 'Overdrive', cd: 16, color: 0xffd23f, desc: 'Run 40% faster and jump higher for 5 seconds', icon: S('<path d="M18 2L6 18h8l-2 12 14-17h-9z"/>') },
];
export const POWER = Object.fromEntries(POWER_LIST.map((p) => [p.id, p]));
export const myPower = () => (POWER[Equip.power] ? Equip.power : 'dash');

// ---------------------------------------------------------------- shared looks
const T = { value: 0 };
function domeMat(color, { hex = 1, op = 1 } = {}) { // glassy bubble: bright rim, thin moving six-sided net
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: T, c: { value: new THREE.Color(color) }, k: { value: op }, hit: { value: 0 }, grow: { value: 1 }, hex: { value: hex } },
    vertexShader: 'varying vec3 vN, vV, vP; void main(){ vP = position; vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: `uniform float t, k, hit, grow, hex; uniform vec3 c; varying vec3 vN, vV, vP;
float hx(vec2 p){ p *= vec2(1.1547, 1.0); p.y += mod(floor(p.x), 2.0) * 0.5; p = abs(mod(p, 1.0) - 0.5); return abs(max(p.x * 1.5 + p.y, p.y * 2.0) - 1.0); }
void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4); vec3 q = normalize(vP); vec2 u = vec2(atan(q.x, q.z) * 3.2, q.y * 4.0 + t * 0.12); float n = smoothstep(0.10, 0.0, hx(u)) * hex; float band = smoothstep(0.12, 0.0, abs(fract(q.y * 0.5 - t * 0.35) - 0.5) - 0.04);
float a = f * 0.95 + n * (0.16 + 0.34 * band) + 0.05 + hit * (0.35 + n * 0.6); gl_FragColor = vec4(mix(c * 1.1, vec3(1.0), clamp(f * 0.4 + n * 0.35 + hit * 0.5, 0.0, 1.0)), clamp(a * k * grow, 0.0, 0.92));
#include <colorspace_fragment>
}` });
}
const ringMat = (color) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(color) }, p: { value: 0 }, k: { value: 1 } }, // a wave that runs over the ground
  vertexShader: 'varying vec2 v; void main(){ v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 c; uniform float p, k; varying vec2 v; float h(float n){ return fract(sin(n * 91.7) * 4375.5); } float ns(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h(mod(i, 48.0)), h(mod(i + 1.0, 48.0)), f); }
void main(){ float r = length(v), an = (atan(v.y, v.x) / 6.28318 + 0.5) * 48.0, sp = ns(an) * 0.65 + ns(an * 0.5 + 11.0) * 0.35, e = p * (0.80 + 0.20 * sp); if (r > 1.0) discard;
float thin = smoothstep(e - 0.045, e, r) * smoothstep(e + 0.022, e, r), body = smoothstep(e - (0.16 + 0.30 * sp) * (1.0 - p * 0.4), e, r) * step(r, e) * (0.35 + 0.65 * sp), in2 = smoothstep(p * 0.62 - 0.02, p * 0.62, r) * smoothstep(p * 0.62 + 0.012, p * 0.62, r) * 0.5;
float a = (thin + body * 0.62 + in2) * pow(1.0 - p, 0.75) * k; gl_FragColor = vec4(mix(c * 1.15, vec3(1.0), clamp(thin * 0.9 + body * 0.35, 0.0, 1.0)), clamp(a * 1.35, 0.0, 0.96));
#include <colorspace_fragment>
}` });
const beamMat = (color) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(color) }, k: { value: 1 }, t: T },
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 c; uniform float k, t; varying vec2 v; void main(){ float s = 0.6 + 0.4 * sin(v.x * 50.0 + sin(v.y * 7.0 - t * 9.0) * 2.0); float a = pow(1.0 - v.y, 1.6) * s * k; gl_FragColor = vec4(mix(c * 1.2, vec3(1.0), 0.35 * s), clamp(a * 0.85, 0.0, 0.9));
#include <colorspace_fragment>
}` });
const starMat = (color) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(color) }, p: { value: 0 }, sd: { value: Math.random() * 40 } },
  vertexShader: 'varying vec2 v; void main(){ v = uv * 2.0 - 1.0; vec4 m = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = length(modelMatrix[0].xyz); m.xy += position.xy * s; gl_Position = projectionMatrix * m; }',
  fragmentShader: `uniform vec3 c; uniform float p, sd; varying vec2 v; float h(float n){ return fract(sin(n * 78.2 + sd) * 4375.5); }
void main(){ float r = length(v), a0 = (atan(v.y, v.x) / 6.28318 + 0.5) * 26.0, i = floor(a0), f = abs(fract(a0) - 0.5) * 2.0, L = (0.35 + 0.65 * h(i)) * (0.35 + 0.65 * min(1.0, p * 3.5)), w = max(0.0, 1.0 - r / L); float sp = smoothstep(1.0, 0.35, f / max(0.05, w)) * step(r, L) * step(p * p * 0.9, r / L); float core = smoothstep(0.34 * (1.0 - p), 0.0, r) * (1.0 - p);
float a = clamp(sp + core * 1.4, 0.0, 1.0) * (1.0 - p * p); gl_FragColor = vec4(mix(c, vec3(1.0), clamp(w * 0.8 + core, 0.0, 1.0)) * 1.2, a);
#include <colorspace_fragment>
}` });
const wallMat = (color) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(color) }, up: { value: 0 }, k: { value: 1 }, t: T },
  vertexShader: 'varying vec3 vP; varying vec3 vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 c; uniform float up, k, t; varying vec3 vP, vN; void main(){ float y = vP.y + 0.5; if (y > up) discard; vec2 g = vec2(vP.x * 4.0, y * 4.0); float row = floor(g.y); g.x += mod(row, 2.0) * 0.5; vec2 f = abs(fract(g) - 0.5); float line = smoothstep(0.43, 0.49, max(f.x, f.y)); float edge = smoothstep(0.03, 0.0, up - y) + smoothstep(0.47, 0.5, abs(vP.x)); float sw = 0.5 + 0.5 * sin(row * 1.7 + floor(g.x) * 2.3 + t * 3.0);
gl_FragColor = vec4(mix(c * (0.45 + 0.25 * sw), vec3(1.0), clamp(line * 0.55 + edge, 0.0, 1.0)), (0.62 + line * 0.3 + edge * 0.3) * k);
#include <colorspace_fragment>
}` });
const QUAD = new THREE.PlaneGeometry(2, 2), SPH = new THREE.SphereGeometry(1, 40, 26), PLN = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), CYL = new THREE.CylinderGeometry(1, 1, 1, 36, 1, true).translate(0, 0.5, 0), BOX = new THREE.BoxGeometry(1, 1, 1), ROPE = new THREE.CylinderGeometry(0.022, 0.022, 1, 6).translate(0, 0.5, 0).rotateX(Math.PI / 2), HOOK = new THREE.OctahedronGeometry(0.13);

export function initPowers(X) { // X: { G, scene, world, fx, motion, Sound, soundAt, vm, hud, netEvC, applyDamage, moveBody, HEIGHT, GRAVITY, aim, input }
  const { G, scene, world, fx, motion } = X, _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const live = []; // things in the scene that end by themselves
  const add = (mesh, life, step, end) => { mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.userData.fx = true; scene.add(mesh); const it = { mesh, life, t: 0, step, end }; live.push(it); step && step(mesh, 0, it); return it; };
  const drop = (it) => { if (it.end) it.end(it.mesh); scene.remove(it.mesh); if (it.mesh.material) it.mesh.material.dispose(); it.dead = true; };
  const snd = (c, n, v = 0.7, p = 1) => (c.isPlayer ? X.Sound.play(n, v, 0, 0, p) : X.soundAt(n, c.pos, v));
  const wave = (p, color, r, life = 0.6, y = 0.08) => { const m = new THREE.Mesh(PLN, ringMat(color)); m.position.set(p.x, p.y + y, p.z); m.scale.setScalar(r); return add(m, life, (o, k) => { o.material.uniforms.p.value = 1 - (1 - k) ** 2.2; }); };
  const star = (p, color, r = 1.6, life = 0.32) => { const m = new THREE.Mesh(QUAD, starMat(color)); m.position.copy(p); m.scale.setScalar(r); return add(m, life, (o, k) => { o.material.uniforms.p.value = k; }); };
  const flip = (c, kind, dur = 0.5) => { c.flip = { kind, t: 0, dur }; };
  const column = (p, color, r, h, life = 0.8) => { const m = new THREE.Mesh(CYL, beamMat(color)); m.position.copy(p); return add(m, life, (o, k) => { o.scale.set(r * (0.75 + 0.3 * k), h, r * (0.75 + 0.3 * k)); o.material.uniforms.k.value = Math.min(1, k * 8) * (1 - k) * 0.9; }); };
  const spark = (p, color, n = 24, speed = 4, up = 2, life = 0.6, size = 0.08, grav = 2) => fx.emit(p, n, { color: [color, 0xffffff], speed, up, life, size, grav });
  const mid = (c) => _a.set(c.pos.x, c.pos.y + 1.05 * c.size, c.pos.z);
  const enemies = (c, p, r) => G.chars.filter((t) => t !== c && t.alive && t.team !== c.team && Math.hypot(t.pos.x - p.x, t.pos.z - p.z) < r);
  const mineToMove = (t) => !t.remote; // I only push and hurt who runs on this computer
  const free = (x, y, z, r = 0.42, h = 2.05) => {
    if (Math.abs(x) > world.W / 2 - 0.6 || Math.abs(z) > world.D / 2 - 0.6 || (world.def.round && Math.hypot(x, z) > world.def.round - 0.6)) return false;
    for (const b of world.boxes) if (x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ && y + h > b.minY && y + 0.02 < b.maxY) return false;
    for (const b of world.hulls) if (y + h > b.minY && y + 0.02 < b.maxY && x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ && X.hullDist(b, x, z).d < r) return false;
    return true;
  };
  // hurt and push: the user sees the numbers at once, the victim's own game decides
  function blast(c, at, r, dmg, push, lift) {
    for (const t of enemies(c, at, r)) {
      if (Math.abs(t.pos.y - at.y) > 3) continue;
      const dx = t.pos.x - at.x, dz = t.pos.z - at.z, d = Math.hypot(dx, dz) || 0.01, k = 1 - (d / r) * 0.5, n = Math.round(dmg * k), dir = new THREE.Vector3(dx / d, 0, dz / d);
      if (mineToMove(t)) { t.vel.x = dir.x * push * k; t.vel.z = dir.z * push * k; t.vel.y = lift * (0.7 + 0.3 * k); t.onGround = false; t.launchT = 0.6; if (n > 0) X.applyDamage(t, n, c, 'power', false, dir, null); }
      else if (c.isPlayer && n > 0) { X.hud.dmgNum(t.pos, n, false); X.hud.hit(''); X.Sound.play('hit', 0.8); }
    }
  }
  let wallColor = 0;
  const DO = {
    dash(c, e) {
      const m = Math.hypot(e.x, e.z) > 0.1 ? _b.set(e.x, 0, e.z).normalize() : X.aim(c, _b).setY(0).normalize(); c.dashDir = m.clone(); c.dashDir.y = 0.02; if (!c.remote) { c.dashT = 0.22; c.slideT = 0; } else c.dashT = 0.2;
      const p0 = mid(c).clone(); spark(p0, 0x8a5cff, 26, 2.6, 0.6, 0.5, 0.09, 0); motion.streak(p0, m, 5, 0.9, 0.35); fx.dust(c.pos, 0xcbbfa6, 6, 0.5); snd(c, 'dash', 0.8); trail(c, 0x8a5cff, 0.35); wave(p0, 0x8a5cff, 2.2, 0.4, -0.02); flip(c, Math.abs(m.x * Math.cos(c.yaw) - m.z * Math.sin(c.yaw)) > 0.6 ? (m.x * Math.cos(c.yaw) - m.z * Math.sin(c.yaw) > 0 ? 'rollR' : 'rollL') : 'none', 0.34);
    },
    blink(c, e) {
      const a = mid(c).clone(); wave(c.pos, 0x4aa8ff, 1.7, 0.45); spark(a, 0x4aa8ff, 34, 2.4, 1.2, 0.6, 0.09, -0.5); if (!c.remote) { c.pos.set(e.x, e.y, e.z); c.vel.multiplyScalar(0.25); c.vel.y = 0; if (c.isPlayer) { G.blinkT = 1; G.punch = -10; } } else { c.pos.set(e.x, e.y, e.z); c.snaps = null; }
      const b = _c.set(e.x, e.y + 1.05, e.z).clone(); fx.tracer(a, b, 0x7cc4ff); column(new THREE.Vector3(e.x, e.y, e.z), 0x4aa8ff, 0.7, 2.6, 0.45); wave({ x: e.x, y: e.y, z: e.z }, 0x4aa8ff, 2.2, 0.5); spark(b, 0x9fd4ff, 30, 3.4, 1, 0.5, 0.08, 0); fx.flashLight(b, 14, 0.18); star(a, 0x9fd4ff, 1.5, 0.26); star(b, 0x4aa8ff, 2.1, 0.34); snd(c, 'pblink', 0.8);
    },
    grapple(c, e) {
      const to = new THREE.Vector3(e.x, e.y, e.z), rope = new THREE.Mesh(ROPE, new THREE.MeshStandardMaterial({ color: 0xd9a03a, roughness: 0.6 })), hook = new THREE.Mesh(HOOK, new THREE.MeshStandardMaterial({ color: 0xf7b52c, metalness: 0.6, roughness: 0.3, emissive: 0x5a3600 })); rope.add(hook);
      const len0 = mid(c).distanceTo(to), fly = Math.min(0.16, len0 / 190); c.grap = { to, t: 0, fly, rope }; snd(c, 'pgrap', 0.8);
      add(rope, 2.4, (o, k, it) => {
        if (!c.grap || c.grap.rope !== rope || !c.alive) { if (it) it.life = 0; return; }
        const h = _b.set(c.pos.x + Math.cos(c.yaw) * 0.34, c.pos.y + 1.25 * c.size, c.pos.z - Math.sin(c.yaw) * 0.34); if (c.isPlayer && X.first()) h.y += 0.12; const f = Math.min(1, c.grap.t / Math.max(0.01, fly)), q = _c.copy(h).lerp(to, f); o.position.copy(h); o.lookAt(q); const L = h.distanceTo(q); o.scale.set(1, 1, L); hook.scale.set(1, 1, 1 / Math.max(0.01, L)); hook.position.z = 1;
      });
    },
    leap(c) { if (!c.remote) { c.vel.y = 17; c.onGround = false; c.launchT = 0.4; c.slideT = 0; c.glideT = 4; } column(c.pos, 0x59d3ff, 0.9, 5, 0.6); wave(c.pos, 0x59d3ff, 3, 0.55); spark(_a.set(c.pos.x, c.pos.y + 0.2, c.pos.z), 0x9fe6ff, 30, 3.5, 5, 0.7, 0.09, 4); fx.dust(c.pos, 0xe8eef6, 10, 0.7); trail(c, 0x59d3ff, 0.9); flip(c, 'front', 0.62); star(_a.set(c.pos.x, c.pos.y + 0.4, c.pos.z), 0x9fe6ff, 1.9, 0.3); snd(c, 'pleap', 0.8); if (c.isPlayer) G.shake = Math.max(G.shake, 0.012); },
    shield(c) {
      c.bubble = 70; c.bubbleT = 5; if (c.bubbleM) c.bubbleM.life = 0; const m = new THREE.Mesh(SPH, domeMat(0x3fc7ff)); wave(c.pos, 0x3fc7ff, 2.4, 0.5); snd(c, 'pshield', 0.8);
      c.bubbleM = add(m, 5.2, (o, k, it) => { if (!c.alive || c.bubble <= 0 || c.bubbleT <= 0) { if (it && it.t > 0.05) it.life = 0; return; } const s = Math.min(1, (it ? it.t : 0) * 6), e = 1 + 0.18 * Math.sin(Math.min(1, s) * Math.PI); o.position.copy(c.pos); o.position.y += 1.08 * c.size; o.scale.setScalar(1.36 * c.size * s * e + 0.001); const u = o.material.uniforms; u.hit.value = Math.max(0, u.hit.value - 0.06); u.k.value = (c.isPlayer && X.first() ? 0.22 : 0.85) * (c.bubbleT < 1 ? 0.55 + 0.45 * Math.sin(c.bubbleT * 26) : 1); }, () => { spark(mid(c), 0x8fe0ff, 30, 5, 1.5, 0.5, 0.09, 5); snd(c, 'glass', 0.45); c.bubbleM = null; });
    },
    slam(c) { if (!c.remote) { c.vel.y = Math.max(c.vel.y, 0) + 11.5; c.onGround = false; c.pwSlam = 1; c.slideT = 0; } spark(_a.set(c.pos.x, c.pos.y + 0.2, c.pos.z), 0xff8a2b, 18, 3, 3, 0.5, 0.09, 6); fx.dust(c.pos, 0xcbbfa6, 8, 0.6); snd(c, 'pleap', 0.6, 0.8); trail(c, 0xff8a2b, 1.1); flip(c, 'front', 0.5); },
    slamhit(c, e) { const p = new THREE.Vector3(e.x, e.y, e.z); wave(p, 0xff8a2b, 5.8, 0.7); wave(p, 0xffd9a0, 3.6, 0.45); motion.ground(p, 2.6); star(_a.set(p.x, p.y + 0.6, p.z), 0xffb060, 3.4, 0.36); rubble(p); spark(_a.set(p.x, p.y + 0.2, p.z), 0xffa24a, 46, 8, 5, 0.8, 0.13, 13); fx.dust(p, 0xcbbfa6, 18, 1.2); fx.flashLight(_a, 26, 0.2); snd(c, 'pslam', 1); if (G.player && G.player.pos.distanceTo(p) < 16) G.shake = Math.max(G.shake, 0.05 * (1 - G.player.pos.distanceTo(p) / 18)); c.landT = 1; blast(c, p, 5.8, 45, 9, 7); },
    time(c, e) {
      const p = new THREE.Vector3(e.x, e.y, e.z), R = 7.5, m = new THREE.Mesh(SPH, domeMat(0x7a7bff, { hex: 0.6, op: 0.8 })), Z = { c, p, R, t: 4.5 }; (G.timeZones ||= []).push(Z); wave(p, 0x7a7bff, R, 0.8); snd(c, 'ptime', 0.9); m.position.copy(p);
      add(m, 4.7, (o, k, it) => { const t = it ? it.t : 0, s = Math.min(1, t * 3.2), q = Math.max(0, Math.min(1, (4.7 - t) * 3)); o.scale.setScalar(R * (1 - (1 - s) ** 3) * (0.9 + 0.1 * q) + 0.001); o.material.uniforms.k.value = 0.62 * q; o.rotation.y = t * 0.25; if (Math.random() < 0.3) fx.emit(_a.set(p.x + (Math.random() - 0.5) * R * 1.4, p.y + Math.random() * 3.5, p.z + (Math.random() - 0.5) * R * 1.4), 1, { color: [0xb9baff, 0xffffff], speed: 0.15, up: 0.1, life: 1.4, size: 0.06, grav: 0 }); });
      const dial = new THREE.Mesh(PLN, dialMat()); dial.position.set(p.x, p.y + 0.06, p.z); dial.scale.setScalar(R * 0.62); add(dial, 4.6, (o, k) => { o.rotation.y = k * 2.2; o.material.opacity = 0.75 * Math.min(1, k * 8) * Math.min(1, (1 - k) * 5); });
    },
    shock(c) { const p = c.pos.clone(); wave(p, 0xff5f6d, 7.5, 0.55, 0.9); wave(p, 0xffc2c7, 5.2, 0.4, 0.1); const m = new THREE.Mesh(SPH, domeMat(0xff5f6d, { hex: 0 })); m.position.set(p.x, p.y + 1, p.z); add(m, 0.38, (o, k) => { o.scale.setScalar(0.6 + 6.6 * (1 - (1 - k) ** 2.5)); o.material.uniforms.k.value = (1 - k) * 1.1; }); spark(mid(c), 0xff8a94, 40, 10, 1.5, 0.45, 0.1, 2); fx.dust(p, 0xd9cfc0, 14, 0.9); snd(c, 'pshock', 1); star(mid(c), 0xff8a94, 3.2, 0.32); flip(c, 'spin', 0.42); if (c.isPlayer) { G.shake = Math.max(G.shake, 0.03); G.punch = 8; } blast(c, p, 7.5, 15, 19, 7.5); },
    heal(c) {
      const p = c.pos.clone(); wave(p, 0x46d27a, 6.5, 0.8); column(p, 0x46d27a, 1.0, 3.6, 1.1); snd(c, 'pheal', 0.9);
      for (const t of G.chars) if (t.alive && (t === c || t.team === c.team) && t.pos.distanceTo(p) < 7) { if (!t.remote) t.regen = { left: 45, t: 2.2 }; column(t.pos, 0x7df0a4, 0.7, 2.6, 0.9); for (let i = 0; i < 5; i++) fx.icon(_a.set(t.pos.x + (Math.random() - 0.5) * 1.1, t.pos.y + 0.5 + Math.random() * 1.4, t.pos.z + (Math.random() - 0.5) * 1.1), '+', '#7df0a4', { up: 1.3, life: 1.1, size: 0.34, drift: 0.3 }); }
    },
    wall(c, e) {
      const W = 4.6, H = 2.8, D = 0.34, a = e.a, ca = Math.cos(a), sa = Math.sin(a), P = [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]].map(([u, v]) => [e.x + ca * u + sa * v, e.z - sa * u + ca * v]), h = X.makeHull([e.y, e.y + H, ...P.flat()]); if (world.hulls === world.def.hullsS || !world.pwHulls) { world.hulls = [...world.hulls]; world.pwHulls = true; } world.hulls.push(h);
      const m = new THREE.Mesh(BOX, wallMat(wallColor || 0x9a5cf0)); m.position.set(e.x, e.y + H / 2, e.z); m.rotation.y = a; m.scale.set(W, H, D); snd(c, 'pwall', 0.9); wave({ x: e.x, y: e.y, z: e.z }, 0xb06bff, 2.8, 0.5);
      add(m, 6, (o, k, it) => { const t = it ? it.t : 0, u = o.material.uniforms; u.up.value = Math.min(1.01, t * 5); u.k.value = t > 5.2 ? 0.45 + 0.4 * Math.sin(t * 34) : 1; }, () => { const i = world.hulls.indexOf(h); if (i >= 0) world.hulls.splice(i, 1); for (let i = 0; i < 6; i++) spark(_a.set(e.x + ca * (i - 2.5) * 0.75, e.y + 0.5 + (i % 3) * 0.8, e.z - sa * (i - 2.5) * 0.75), 0xc79bff, 6, 3, 1.5, 0.6, 0.11, 8); snd({ pos: _b.set(e.x, e.y + 1, e.z).clone() }, 'glass', 0.5); });
    },
    cloak(c) { c.cloakT = 5; fx.smoke(mid(c), 7, { color: 0xaebccb, size: 0.6, grow: 1.7, life: 0.8, alpha: 0.4, rise: 0.4, spread: 0.4 }); spark(mid(c), 0xcfdcea, 18, 1.6, 0.6, 0.6, 0.06, 0); snd(c, 'pcloak', 0.8); },
    turbo(c) { c.turboT = 5; wave(c.pos, 0xffd23f, 2.6, 0.45); spark(mid(c), 0xffd23f, 30, 4, 1.5, 0.5, 0.08, 0); trail(c, 0xffd23f, 5); snd(c, 'pturbo', 0.8); },
  };
  let dialT = null;
  function dialMat() {
    if (!dialT) { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); g.translate(128, 128); g.strokeStyle = '#c9caff'; g.lineCap = 'round'; for (const [r, w] of [[120, 4], [92, 2]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } for (let i = 0; i < 12; i++) { g.save(); g.rotate((i * Math.PI) / 6); g.lineWidth = i % 3 ? 3 : 7; g.beginPath(); g.moveTo(0, -114); g.lineTo(0, i % 3 ? -102 : -94); g.stroke(); g.restore(); } g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -62); g.moveTo(0, 0); g.lineTo(40, 24); g.stroke(); dialT = new THREE.CanvasTexture(cv); }
    return new THREE.MeshBasicMaterial({ map: dialT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  }
  function trail(c, color, time) { (c.trails ||= []).push({ color, t: time }); }

  // pieces of ground that fly up, hang for a moment and fall
  const RUB = new THREE.DodecahedronGeometry(0.2, 0);
  function rubble(p) { if (world.mapId === 'splash') { fx.splash(p, 2.6); return; } const col = (world.def && world.def.rubble) || (world.def && world.def.floor) || 0x8a8f99; for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.28 + Math.random() * 0.4, r = 1.2 + Math.random() * 2.6, m = new THREE.Mesh(RUB, new THREE.MeshStandardMaterial({ color: col, roughness: 0.9, flatShading: true })), s = 0.5 + Math.random() * 1.1, v = 5.5 + Math.random() * 3.5, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, w = 3 + Math.random() * 5; m.scale.setScalar(s); add(m, 1.05, (o, k) => { const t = k * 1.05; o.position.set(x + Math.cos(a) * t * 1.3, p.y + Math.max(-0.1, v * t - 9.5 * t * t), z + Math.sin(a) * t * 1.3); o.rotation.set(t * w, t * w * 0.7, 0); }); } }
  // where would it go? returns what everyone needs to know, or null if it can't be used here
  function plan(c, id, inp) {
    if (id === 'dash') return { x: inp ? inp.mx : 0, z: inp ? inp.mz : 0 };
    if (id === 'blink') {
      const o = _a.set(c.pos.x, c.pos.y + c.eyeY, c.pos.z), d = X.aim(c, _b).normalize(), hit = world.raycast(o, d, 14); let L = hit ? hit.t - 0.55 : 14;
      for (; L > 1.6; L -= 0.4) { const x = o.x + d.x * L, z = o.z + d.z * L; let y = o.y + d.y * L - 1.2; const g = world.raycast(_c.set(x, y + 1.6, z), X.down, 6); if (g && y - (y + 1.6 - g.t) < 1.6) y = Math.max(y, y + 1.6 - g.t); if (y < 0.02) y = 0.02; if (free(x, y, z)) return { x, y, z }; const y2 = y + 0.9; if (free(x, y2, z)) return { x, y: y2, z }; }
      return null;
    }
    if (id === 'grapple') { const o = _a.set(c.pos.x, c.pos.y + c.eyeY, c.pos.z), d = X.aim(c, _b).normalize(), hit = world.raycast(o, d, 34); return hit && hit.t > 2.2 ? { x: o.x + d.x * (hit.t - 0.1), y: o.y + d.y * (hit.t - 0.1), z: o.z + d.z * (hit.t - 0.1) } : null; }
    if (id === 'time') return { x: c.pos.x, y: c.pos.y, z: c.pos.z };
    if (id === 'wall') { const fx0 = -Math.sin(c.yaw), fz0 = -Math.cos(c.yaw); let d = 2.6; const hit = world.raycast(_a.set(c.pos.x, c.pos.y + 1, c.pos.z), _b.set(fx0, 0, fz0), 3.2); if (hit) d = Math.max(1.1, hit.t - 0.4); const x = c.pos.x + fx0 * d, z = c.pos.z + fz0 * d, g = world.raycast(_a.set(x, c.pos.y + 1.2, z), X.down, 5); return { x, y: g ? c.pos.y + 1.2 - g.t : c.pos.y, z, a: c.yaw }; }
    return {};
  }
  const r2 = (v) => Math.round((v || 0) * 100) / 100;
  function use(c, inp) {
    const id = c.power || (c.isPlayer ? myPower() : null), P = POWER[id]; if (!P || !c.alive || G.phase !== 'fight' || !X.allowed()) return false;
    if (c.pwCd > 0 || c.grap || c.pwSlam) { if (c.isPlayer) X.Sound.play('empty', 0.4); return false; }
    const e = plan(c, id, inp); if (!e) { if (c.isPlayer) { X.Sound.play('empty', 0.5); X.hud.banner(id === 'grapple' ? 'TOO FAR AWAY' : 'NO ROOM THERE', '', '#ffffff', 0.5); } return false; }
    c.pwCd = c.pwMax = P.cd; c.castT = 0.4; c.emote = null; if (c.isPlayer) { X.vm.fire(id === 'slam' || id === 'shock' ? 'slam' : id === 'dash' ? 'dash' : 'cast'); }
    if (id !== 'cloak' && c.cloakT > 0) c.cloakT = 0;
    DO[id](c, e); X.netEvC(c, 'pw', id, r2(e.x), r2(e.y), r2(e.z), r2(e.a)); return true;
  }
  // someone else used one
  function net(c, ev) {
    const id = String(ev[1]), P = POWER[id] || (id === 'slamhit' ? POWER.slam : null); if (!P || !c.alive) return;
    const now = performance.now(), k = 'pwN_' + id; if (c[k] && now - c[k] < P.cd * 700) return; c[k] = now; // faster than the cooldown: ignored
    const e = { x: +ev[2] || 0, y: +ev[3] || 0, z: +ev[4] || 0, a: +ev[5] || 0 }; if (id !== 'dash' && (e.x || e.z) && Math.hypot(e.x - c.pos.x, e.z - c.pos.z) > 45) return; c.castT = 0.4; DO[id](c, e);
  }
  // moving while a power carries you. true = normal jumping and falling are off
  function move(c, inp, dt) {
    if (c.grap) {
      const g = c.grap; g.t += dt; if (g.t < g.fly) return false;
      const d = _a.copy(g.to).sub(_b.set(c.pos.x, c.pos.y + 1, c.pos.z)), L = d.length(); if (!g.hit) { g.hit = true; spark(g.to, 0xf7b52c, 12, 3, 1, 0.4, 0.07, 5); snd(c, 'clang', 0.4); }
      if (L < 1.7 || g.t > 1.9 || (inp.jumpPressed && g.t > g.fly + 0.1) || !c.alive) { c.grap = null; c.vel.multiplyScalar(0.62); c.vel.y = Math.max(c.vel.y * 0.7, 6.8); c.launchT = 0.9; c.onGround = false; return false; }
      const sp = Math.min(25, 11 + (g.t - g.fly) * 60); d.divideScalar(L).multiplyScalar(sp); const k = 1 - Math.exp(-14 * dt); c.vel.x += (d.x - c.vel.x) * k; c.vel.y += (d.y + 1.2 - c.vel.y) * k; c.vel.z += (d.z - c.vel.z) * k; c.vel.y += X.GRAVITY * dt; c.onGround = false; c.jumpBuf = 0; c.slideT = 0; return true;
    }
    if (c.pwSlam) { if (c.pwSlam === 1 && c.vel.y < 1.5) { c.pwSlam = 2; c.vel.x *= 0.3; c.vel.z *= 0.3; } if (c.pwSlam === 2) c.vel.y = Math.max(-38, c.vel.y - 150 * dt); c.jumpBuf = 0; return true; }
    if (c.glideT > 0) { c.glideT -= dt; if (c.onGround && c.vel.y <= 0) c.glideT = 0; else if (inp.jump && c.vel.y < -3.2) c.vel.y = -3.2 + X.GRAVITY * dt; }
    return false;
  }
  function after(c) { // did a slam land?
    if (c.pwSlam === 2 && c.onGround) { c.pwSlam = 0; const e = { x: c.pos.x, y: c.pos.y, z: c.pos.z }; DO.slamhit(c, e); X.netEvC(c, 'pw', 'slamhit', r2(e.x), r2(e.y), r2(e.z)); }
  }
  const speedK = (c) => (c.turboT > 0 ? 1.4 : 1) * (c.tzT > 0 ? 0.5 : 1);
  function absorb(t, amount) { // the bubble takes it first
    if (!(t.bubble > 0 && t.bubbleT > 0)) return amount;
    const a = Math.min(t.bubble, amount); t.bubble -= a; if (t.bubbleM && t.bubbleM.mesh.material.uniforms) t.bubbleM.mesh.material.uniforms.hit.value = 1; snd(t, 'pabsorb', 0.5); return amount - a;
  }
  function botThink(b, dt) {
    const c = b.c; if (!c.alive || c.pwCd > 0 || !X.allowed() || G.phase !== 'fight' || c.adm && c.adm.freeze) return; b.pwT = (b.pwT ?? 2 + Math.random() * 4) - dt; if (b.pwT > 0) return; const iq = b.d.iq ?? 0.4, R = (p) => Math.random() < p * (0.6 + iq * 1.6); b.pwT = 0.15 + (1 - iq) * 0.35 + Math.random() * 0.4;
    if (!c.power) c.power = (b.d.iq ?? 0) > 0.8 ? ['dash', 'dash', 'shield', 'heal', 'slam', 'blink', 'turbo', 'shock', 'time'][(Math.random() * 9) | 0] : POWER_LIST[(Math.random() * POWER_LIST.length) | 0].id; const t = b.target, d = t ? t.pos.distanceTo(c.pos) : 99, see = b.visible, low = c.health < 55;
    const go = { dash: see ? d < 26 && (R(0.3) || (iq > 0.7 && b.hurtT > 0)) : iq > 0.6 && R(0.12), blink: see && d > 9 && d < 24 && R(0.3), grapple: !see && R(0.14), leap: see && R(0.12), shield: see && (low || (iq > 0.7 && b.hurtT > 0)), slam: see && d < 6.5, time: see && d < 7, shock: see && d < 5.5, heal: c.health < 60 && (!see || iq > 0.8), wall: see && (low || (iq > 0.7 && c.reloadT > 0.5)) && d > 6, cloak: low && R(0.5) || (iq > 0.8 && !see && R(0.05)), turbo: see && R(0.22) }[c.power];
    if (go) use(c, { mx: b.inp.mx, mz: b.inp.mz });
  }
  function reset(c) { c.pwCd = 0; c.grap = null; c.pwSlam = 0; c.bubble = 0; c.bubbleT = 0; c.turboT = 0; c.cloakT = 0; c.tzT = 0; c.regen = null; c.glideT = 0; c.trails = null; if (c.root) c.root.traverse && undefined; }
  function clear() { for (const it of live) drop(it); live.length = 0; G.timeZones = []; if (world.pwHulls) { world.hulls = world.def.hullsS || []; world.pwHulls = false; } for (const c of G.chars || []) reset(c); }
  function tick(dt) {
    T.value += dt;
    for (let i = live.length - 1; i >= 0; i--) { const it = live[i]; it.t += dt; if (it.t >= it.life) { drop(it); live.splice(i, 1); continue; } it.step && it.step(it.mesh, it.t / it.life, it); if (it.life === 0) { drop(it); live.splice(i, 1); } }
    const Z = G.timeZones || []; for (let i = Z.length - 1; i >= 0; i--) if ((Z[i].t -= dt) <= 0) Z.splice(i, 1);
    for (const c of G.chars) {
      if (c.pwCd > 0) { c.pwCd = Math.max(0, c.pwCd - dt); if (c.pwCd === 0 && c.isPlayer) X.Sound.play('pready', 0.45); }
      for (const k of ['turboT', 'cloakT', 'bubbleT', 'tzT', 'castT']) if (c[k] > 0) c[k] -= dt;
      if (!c.alive) continue;
      if (!c.remote) for (const z of Z) if (z.c.team !== c.team && c.pos.distanceTo(z.p) < z.R) { c.tzT = 0.12; if (c.vel.y < -4) c.vel.y *= 1 - 3 * dt; }
      if (c.regen) { const q = Math.min(c.regen.left, (45 / 2.2) * dt); c.regen.left -= q; if (c.health < 100) c.health = Math.min(100, c.health + q); if (c.regen.left <= 0.01) { c.regen = null; c.health = Math.round(c.health); if (c.tag && X.drawTag) X.drawTag(c); } }
      if (c.trails) for (let i = c.trails.length - 1; i >= 0; i--) { const t = c.trails[i]; t.t -= dt; if (t.t <= 0) { c.trails.splice(i, 1); continue; } if (Math.hypot(c.vel.x, c.vel.y, c.vel.z) > 3 && !(c.isPlayer && X.first())) fx.emit(_a.set(c.pos.x + (Math.random() - 0.5) * 0.5, c.pos.y + 0.3 + Math.random() * 1.4, c.pos.z + (Math.random() - 0.5) * 0.5), 1, { color: [t.color, 0xffffff], speed: 0.4, up: 0.1, life: 0.45, size: 0.1, grav: 0 }); }
      // cloak: others only see a faint shimmer
      if (c.cloakT > 0 && (c.attackT > 0 || c.kick > 0.25 || c.flinch > 0.4)) c.cloakT = 0;
      const hide = c.cloakT > 0 && !(c.isPlayer && !X.first() && false); if (hide !== !!c.hid) { c.hid = hide; ghost(c, hide); if (!hide) { snd(c, 'pcloak', 0.4, 1.12); spark(mid(c), 0xcfdcea, 14, 2, 0.6, 0.4, 0.06, 0); } }
      if (hide && c.moveAmt > 0.3 && Math.random() < dt * 7) fx.emit(_a.set(c.pos.x, c.pos.y + 0.2 + Math.random() * 1.6, c.pos.z), 1, { color: [0xdfe9f5, 0xffffff], speed: 0.3, up: 0.2, life: 0.5, size: 0.05, grav: 0 });
    }
    for (const b of G.bots) botThink(b, dt);
    hud();
  }
  const ghostM = new THREE.MeshStandardMaterial({ color: 0xbfd4e8, transparent: true, opacity: 0.1, roughness: 0.1, metalness: 0.2, depthWrite: false });
  function ghost(c, on) {
    c.root.traverse((o) => { if (!o.isMesh || o === c.blob || o.userData.fx) return; if (on) { if (!o.userData.realM) { o.userData.realM = o.material; o.userData.realS = o.castShadow; o.material = ghostM; o.castShadow = false; } } else if (o.userData.realM) { o.material = o.userData.realM; o.castShadow = o.userData.realS; o.userData.realM = null; } });
    if (c.tag) c.tag.sp.visible = !on && c.alive; if (c.isPlayer) document.body.classList.toggle('cloaked', on);
  }
  // ---- on screen: one round button with the icon, the key and how long until it is ready
  let el = null, was = '';
  function hud() {
    el ||= document.getElementById('pwrBtn'); if (!el) return; const p = G.player, on = !!p && G.state === 'match' && X.allowed() && !X.lobby() && !X.spec(), id = p ? p.power || myPower() : 'dash', P = POWER[id], cd = p && p.pwCd > 0 ? p.pwCd : 0, s = `${on}|${id}|${Math.ceil(cd * 10)}|${p && p.alive}`;
    if (s === was) return; const first = was.split('|')[1] !== id || was === ''; was = s; el.classList.toggle('hidden', !on); if (!on) return;
    if (first) { el.innerHTML = `<i></i>${P.icon}<b></b><kbd></kbd><small>${P.name}</small>`; el.style.setProperty('--c', '#' + P.color.toString(16).padStart(6, '0')); }
    el.style.setProperty('--p', cd > 0 ? (cd / (p.pwMax || P.cd)) * 360 + 'deg' : '0deg'); el.classList.toggle('wait', cd > 0); if (cd <= 0 && el.dataset.w === '1') { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } el.dataset.w = cd > 0 ? '1' : '0';
    el.querySelector('b').textContent = cd > 0 ? (cd < 1 ? cd.toFixed(1) : Math.ceil(cd)) : ''; el.querySelector('kbd').textContent = bindLabel(keyFor('power'));
  }
  // the trowel uses the same wall, made of bricks
  const wallSpot = (c) => plan(c, 'wall', {}), wallAt = (c, e, color) => { wallColor = color; DO.wall(c, e); wallColor = 0; };
  return { star, wave, flip, column, rubble, wallSpot, wallAt, use, net, move, after, speedK, absorb, reset, clear, tick, setMine(id) { if (!POWER[id]) return; Equip.power = id; saveEquip(); if (G.player) { G.player.power = null; if (G.phase === 'fight' && !X.free()) G.player.pwCd = G.player.pwMax = Math.max(G.player.pwCd || 0, POWER[id].cd); } was = ''; } };
}
// the row of powers in the WEAPONS tab and in the M menu
export function powerPicker(box, onPick) {
  if (!box) return; box.innerHTML = `<h4>POWER <small>free for everyone · press <kbd>${bindLabel(keyFor('power'))}</kbd> in a match</small></h4><div class="pwr-row"></div>`; const row = box.querySelector('.pwr-row');
  for (const P of POWER_LIST) { const b = document.createElement('button'); b.className = 'pwr-c' + (P.id === myPower() ? ' on' : ''); b.style.setProperty('--c', '#' + P.color.toString(16).padStart(6, '0')); b.title = P.desc; b.innerHTML = `${P.icon}<b>${P.name}</b><small>${P.desc}</small><em>${P.cd}s</em>`; b.onclick = () => { onPick(P.id); powerPicker(box, onPick); }; row.appendChild(b); }
}
