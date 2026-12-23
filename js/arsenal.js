// What the weapons can do besides shooting: right click moves, black holes, doors, freezing, shields, bouncing shots.
// Every game works out what happens to its own player (and its own bots), like explosions do, so online matches stay fair.
import * as THREE from 'three';
import { WEAPONS } from './weapons.js';

const V = () => new THREE.Vector3(), r2 = (v) => Math.round(v * 100) / 100, S = (n) => n.toString(16).padStart(6, '0');
const T = { value: 0 };
// a round door: a bright rim, slow smoke turning inside
const gateMat = (c) => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, uniforms: { c: { value: new THREE.Color(c) }, t: T, k: { value: 0 }, on: { value: 0 } },
  vertexShader: 'varying vec2 v; void main(){ v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 c; uniform float t, k, on; varying vec2 v; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main(){ float r = length(v) / max(0.01, k); if (r > 1.0) discard; float a = atan(v.y, v.x); vec2 q = vec2(a * 1.6 + r * 3.0 - t * 1.4, r * 3.4 - t * 0.7); float s = n(q * 2.0) * 0.65 + n(q * 4.7) * 0.35;
float rim = smoothstep(0.80, 0.9, r) * smoothstep(1.0, 0.95, r + (s - 0.5) * 0.10), glow = smoothstep(0.45, 0.95, r); vec3 deep = c * 0.16; vec3 col = mix(deep, c, glow * 0.75 + s * 0.35 * on); col = mix(col, vec3(1.0), rim * 0.75 + smoothstep(0.72, 0.85, s) * 0.35 * on);
gl_FragColor = vec4(col * 1.15, clamp(0.86 + rim, 0.0, 1.0) * smoothstep(1.0, 0.97, r));
#include <colorspace_fragment>
}` });
// a black hole: a dark ball and a bright ring of light that spirals in
const holeMat = () => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { t: T, k: { value: 0 } },
  vertexShader: 'varying vec2 v; void main(){ v = uv * 2.0 - 1.0; vec4 m = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); m.xy += position.xy * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * m; }',
  fragmentShader: `uniform float t, k; varying vec2 v; float h(float n){ return fract(sin(n * 91.7) * 4375.5); } float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h(i), h(i + 1.0), f); }
void main(){ float r = length(v), a = atan(v.y, v.x) / 6.28318 + 0.5; if (r > 1.0) discard; float ball = 1.0 - smoothstep(0.25, 0.275, r), halo = smoothstep(0.36, 0.28, r) * (1.0 - ball);
float ang = fract(a + log(r + 0.05) * 0.55 + t * 0.55), st = n1(ang * 22.0) * 0.6 + n1(ang * 47.0 + 5.0) * 0.4, arms = smoothstep(0.52, 0.86, st) * smoothstep(1.0, 0.35, r) * (1.0 - ball);
vec3 col = mix(vec3(0.52, 0.22, 1.0), vec3(1.0, 0.75, 1.0), arms * 0.6 + halo); float al = clamp(ball + halo + arms * 0.9 + smoothstep(1.0, 0.2, r) * 0.22, 0.0, 1.0); gl_FragColor = vec4(mix(col, vec3(0.015, 0.0, 0.04), ball) * 1.15, al * k);
#include <colorspace_fragment>
}` });
const DISC = new THREE.CircleGeometry(1, 48), QUAD = new THREE.PlaneGeometry(2, 2);

export function initArsenal(X) {
  const { G, world, fx, motion, scene, vm, hud, Sound, soundAt, PW, aim } = X, live = [], holes = [], gates = new Map(), _a = V(), _b = V(), _d = V();
  const snd = (c, n, v = 0.7) => (c.isPlayer ? Sound.play(n, v) : soundAt(n, c.pos, v)), chest = (c, y = 1.15) => _a.set(c.pos.x, c.pos.y + y, c.pos.z).clone();
  const foes = (c) => G.chars.filter((t) => t.alive && t.team !== c.team), sees = (p, t) => world.clear(p, _b.set(t.pos.x, t.pos.y + 1.2, t.pos.z));
  const ev = (c, ...a) => X.ev(c, 'al', ...a);
  // pushes: only for people whose game this is
  function push(t, dir, side, up) { if (t.remote || !t.alive) return; if (blocks(t, null, null, _d.copy(dir).negate())) { side *= 0.4; up *= 0.4; } t.vel.x += dir.x * side; t.vel.z += dir.z * side; t.vel.y = Math.max(t.vel.y, up); t.onGround = false; t.launchT = Math.max(t.launchT || 0, 0.5); }
  // everybody of the other team around a point
  function area(c, p, R, dmg, wkey, side, up, front) {
    for (const t of foes(c)) {
      const dx = t.pos.x - p.x, dz = t.pos.z - p.z, d = Math.hypot(dx, dz); if (d > R || Math.abs(t.pos.y + 1 - p.y) > 2.8) continue; _d.set(dx, 0, dz); if (d < 0.05) _d.set(0, 0, 1); else _d.normalize();
      if (front && d > 0.8 && _d.x * front.x + _d.z * front.z < front.k) continue; if (!sees(_a.set(p.x, p.y + 0.3, p.z), t)) continue; const dir = _d.clone();
      push(t, dir, side, up); if (dmg && !t.remote) X.applyDamage(t, dmg, c, wkey, false, dir, chest(t)); else if (dmg && c.isPlayer) { hud.hit(''); hud.dmgNum(chest(t), dmg, false); }
    }
  }
  // ---- shields: bullets from the front bounce off
  function blocks(t, from, wkey, dir) {
    if (!t.alive || !t.weapon || !t.weapon.block || t.attackT > 0.08 || t.switchT > 0) return false; const w = wkey && WEAPONS[wkey];
    if (w && (w.type !== 'gun' || w.shieldPass || (w.proj && w.proj.explode))) return false; if (wkey && !w) return false; const x = dir ? -dir.x : from.pos.x - t.pos.x, z = dir ? -dir.z : from.pos.z - t.pos.z, l = Math.hypot(x, z) || 1;
    return (-Math.sin(t.yaw) * x - Math.cos(t.yaw) * z) / l > 0.3;
  }
  function blockFx(t, at) { const p = at || chest(t); fx.emit(p, 9, { color: [0xffffff, 0xffe9a0], speed: 6, up: 1.5, life: 0.28, size: 0.05, grav: 8 }); PW.star(p, 0xfff0c0, 0.55, 0.16); soundAt('clang', p, 0.55); if (t.isPlayer) { vm.fire('clash'); G.shake = Math.max(G.shake, 0.005); } }
  // ---- moves. do = what everybody sees and what it does to the others
  const DO = {
    air(c, e) { // a cone of wind
      const o = V().set(e[0], e[1], e[2]), f = V().set(e[3], e[4], e[5]).normalize(), flat = { x: f.x, z: f.z, k: 0.55 }; snd(c, 'dash', 1); motion.burst(o.clone().addScaledVector(f, 0.7), f, 1.6, 4); for (let i = 0; i < 16; i++) motion.streak(o.clone().addScaledVector(f, 0.6 + Math.random() * 2).add(_a.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(1.5)), f, 1.6 + Math.random() * 2, 0.9, 0.34); fx.smoke(o.clone().addScaledVector(f, 2.2), 7, { color: 0xeef3f8, size: 0.8, grow: 2.4, life: 0.5, alpha: 0.4, speed: 3, spread: 0.7 });
      area(c, o, 8, 0, 'flamethrower', 17, 6.5, flat);
      for (const L of [G.projs, G.rockets, G.nades]) for (const p of L || []) { if (p.owner.team === c.team) continue; _d.copy(p.pos).sub(o); const d = _d.length(); if (d > 9 || (d > 1 && _d.dot(f) / d < 0.5)) continue; const v = Math.max(16, p.vel.length()); p.vel.copy(f).multiplyScalar(v); p.owner = c; p.stuck = false; }
      for (const z of G.zones || []) if (z.kind === 'smoke' && z.pos.distanceTo(o) < 11) z.life = Math.min(z.life, 0.6);
    },
    lunge(c) { snd(c, 'dash', 0.8); motion.burst(chest(c), c.vel, 1, 2); X.slash(c, { roll: -0.35 * (c.swingDir || 1), y: 1.2, r: 2.1, sweep: 2.8, dir: c.swingDir || 1, ahead: 0.5, life: 0.34, small: true }, 0xff5a5a); },
    whirl(c, e) { PW.flip(c, 'spin', 0.42); snd(c, 'heavy', 0.9); for (const [y, d] of [[1.05, 1], [1.25, -1]]) X.slash(c, { roll: 0.07 * d, y, r: 3.1, sweep: 6.1, dir: d, around: true, life: 0.46 }, 0xffd0d0); PW.wave(c.pos, 0xffe3d0, 3.6, 0.45); area(c, V().set(c.pos.x, c.pos.y + 1, c.pos.z), 3.9, 40, 'axe', 11, 6); },
    shove(c) { const f = { x: -Math.sin(c.yaw), z: -Math.cos(c.yaw), k: 0.45 }; snd(c, 'heavy', 0.8); motion.burst(chest(c).add(_a.set(f.x, 0, f.z)), V().set(f.x, 0, f.z), 1.3, 3); area(c, V().set(c.pos.x, c.pos.y + 1, c.pos.z), 3.4, 12, 'shield', 15, 5.5, f); },
    saw(c) { c.sawT = 1.7; snd(c, 'chainsaw', 1); PW.wave(c.pos, 0xffa050, 1.9, 0.4); },
    quake(c, e) { const p = V().set(e[0], e[1], e[2]); PW.wave(p, 0xffc36b, 5.4, 0.62); PW.wave(p, 0xffffff, 3.6, 0.42); PW.star(p.clone().setY(p.y + 0.5), 0xffd9a0, 2.8, 0.34); PW.rubble(p); motion.ground(p, 2.4); fx.dust(p, 0xcbbfa6, 14, 0.9); soundAt('explode', p, 0.8); const cd = X.camera.position.distanceTo(p); G.shake = Math.max(G.shake, Math.max(0, 0.05 - cd * 0.003)); area(c, p.clone().setY(p.y + 0.8), 5, 52, 'maul', 8, 10); },
    freeze(c, e, who) { const t = who || X.byId(e[0]); if (!t) return; iceUp(t); if (!t.remote) { t.iceT = Math.min(1.5, +e[1] || 1.5); t.vel.set(0, Math.min(0, t.vel.y), 0); if (t.isPlayer) hud.banner('FROZEN', '', '#9fe0ff', 0.9); } },
    hole(c, e) { spawnHole(c, V().set(e[0], e[1], e[2])); },
    gate(c, e) { putGate(c, e[0] ? 1 : 0, V().set(e[1], e[2], e[3]), V().set(e[4], e[5], e[6])); },
    bricks(c, e) { PW.wallAt(c, { x: e[0], y: e[1], z: e[2], a: e[3] }, 0xc65a3a); },
    elixir(c, e) { const p = V().set(e[0], e[1], e[2]); PW.wave(p, 0x3ee08a, 4.2, 0.6); fx.smoke(p.clone().setY(p.y + 0.4), 10, { color: [0x7af0b4, 0xbff5dc], size: 0.8, grow: 2.2, life: 1.2, alpha: 0.42, rise: 0.8, speed: 2, spread: 0.8 }); soundAt('glass', p, 0.9); soundAt('pheal', p, 0.6);
      for (const t of G.chars) { if (!t.alive || Math.hypot(t.pos.x - p.x, t.pos.z - p.z) > 4.2 || Math.abs(t.pos.y - p.y) > 2.6) continue; if (t.team === c.team) { PW.column(t.pos, 0x7df0a4, 0.7, 2.6, 0.9); if (!t.remote) t.regen = { left: 30, t: 1.2 }; } else if (!t.remote) { t.slowT = 2.4; X.applyDamage(t, 20, c, 'elixir', false, V().set(t.pos.x - p.x, 0, t.pos.z - p.z).normalize(), chest(t)); } } },
  };
  function iceUp(t) { const p = chest(t, 0.9); fx.emit(p, 30, { color: [0xdff6ff, 0x9fe0ff, 0xffffff], speed: 5, up: 2, life: 0.6, size: 0.08, grav: 8 }); PW.star(p, 0xbfeeff, 1.9, 0.32); PW.wave(t.pos, 0x8fd8ff, 2.4, 0.5); soundAt('freeze', p, 1); }
  // ---- black hole
  function spawnHole(c, p) { const m = new THREE.Mesh(QUAD, holeMat()); m.position.copy(p); m.renderOrder = 7; m.userData.fx = true; m.frustumCulled = false; scene.add(m); holes.push({ c, p, m, t: 0, tick: 0 }); soundAt('ptime', p, 1); }
  function tickHoles(dt) {
    for (let i = holes.length - 1; i >= 0; i--) {
      const h = holes[i]; h.t += dt; h.tick += dt; const L = 1.9, k = Math.min(1, h.t / 0.25) * Math.min(1, Math.max(0, (L - h.t) / 0.22)), R = WEAPONS.x_vortex.proj.vortex; h.m.scale.setScalar(0.4 + 2.5 * k + 0.12 * Math.sin(h.t * 17)); h.m.material.uniforms.k.value = k;
      if (Math.random() < 0.9) { const a = Math.random() * 6.28, b = Math.random() * 2 - 1, q = _a.set(Math.cos(a), b, Math.sin(a)).normalize(); motion.streak(h.p.clone().addScaledVector(q, 2.8), q.clone().negate(), 1.4, 0.55, 0.26); }
      const pulse = h.tick >= 0.3; if (pulse) h.tick = 0;
      if (h.t < L - 0.1) for (const t of foes(h.c)) { if (t.remote) continue; _d.set(h.p.x - t.pos.x, h.p.y - 1 - t.pos.y, h.p.z - t.pos.z); const d = _d.length(); if (d > R || !sees(h.p, t)) continue; _d.multiplyScalar(1 / (d || 1)); const f = Math.min(1, d / 1.4) * 9.5; t.vel.x += (_d.x * f - t.vel.x) * Math.min(1, dt * 9); t.vel.z += (_d.z * f - t.vel.z) * Math.min(1, dt * 9); t.vel.y += (_d.y * f - t.vel.y) * Math.min(1, dt * 5) + 14 * dt; t.launchT = Math.max(t.launchT || 0, 0.2); if (d < 3.4 && pulse) X.applyDamage(t, 5, h.c, 'distortion', false, _d.clone(), chest(t)); }
      if (h.t >= L) { PW.star(h.p, 0xc79bff, 2.8, 0.36); PW.wave(h.p.clone().setY(h.p.y - 0.9), 0xa36bff, 3.6, 0.5); soundAt('pblink', h.p, 0.9); scene.remove(h.m); h.m.material.dispose(); holes.splice(i, 1); }
    }
  }
  // ---- doors
  function putGate(c, i, p, n) {
    let g = gates.get(c); if (!g) gates.set(c, (g = [null, null])); if (g[i]) { scene.remove(g[i].m); g[i].m.material.dispose(); }
    const floor = Math.abs(n.y) > 0.7, m = new THREE.Mesh(DISC, gateMat(i ? 0xff8a1f : 0x2f9bff)); m.scale.set(floor ? 1.15 : 0.95, floor ? 1.15 : 1.35, 1); m.position.copy(p).addScaledVector(n, 0.03); m.lookAt(_a.copy(m.position).add(n)); m.renderOrder = 4; m.userData.fx = true; scene.add(m);
    g[i] = { p: p.clone(), n: n.clone(), m, floor, t: 0 }; soundAt('warp', p, 0.8); PW.star(p.clone().addScaledVector(n, 0.2), i ? 0xffb060 : 0x7fc0ff, 1.5, 0.28); const on = g[0] && g[1] ? 1 : 0; for (const q of g) if (q) q.m.material.uniforms.on.value = on;
  }
  function tickGates(dt) {
    for (const [c, g] of gates) {
      for (const q of g) if (q) { q.t += dt; q.m.material.uniforms.k.value = 1 - (1 - Math.min(1, q.t * 4)) ** 3; } if (!g[0] || !g[1]) continue;
      for (const t of G.chars) {
        if (!t.alive || t.remote || t.team !== c.team || (t.gateT || 0) > 0) continue;
        for (let i = 0; i < 2; i++) {
          const q = g[i], o = g[1 - i], y = q.floor ? 0.1 : 1.0; _d.set(t.pos.x - q.p.x, t.pos.y + y - q.p.y, t.pos.z - q.p.z); const dn = Math.abs(_d.dot(q.n)), side = Math.sqrt(Math.max(0, _d.lengthSq() - dn * dn)); if (dn > (q.floor ? 0.55 : 0.75) || side > (q.floor ? 1.0 : 0.95)) continue;
          const sp = Math.max(6, Math.min(24, t.vel.length())), from = chest(t); t.gateT = 0.7; if (o.floor) { t.pos.set(o.p.x, o.p.y + (o.n.y > 0 ? 0.12 : -2.3), o.p.z); t.vel.set(t.vel.x * 0.4, o.n.y > 0 ? Math.max(8, sp) : -3, t.vel.z * 0.4); } else { t.pos.set(o.p.x + o.n.x * 0.75, o.p.y - 1.0, o.p.z + o.n.z * 0.75); if (world.floorAt) t.pos.y = Math.max(t.pos.y, 0); t.vel.set(o.n.x * sp, Math.max(1.5, t.vel.y * 0.3), o.n.z * sp); t.yaw = Math.atan2(-o.n.x, -o.n.z); }
          t.onGround = false; t.launchT = 0.6; t.airT = 0; PW.star(from, 0xffffff, 1.4, 0.22); PW.star(chest(t), i ? 0x7fc0ff : 0xffb060, 1.8, 0.3); snd(t, 'pblink', 0.8); if (t.isPlayer) { G.shake = Math.max(G.shake, 0.01); G.punch = Math.min(2.2, (G.punch || 0) + 1.6); } break;
        }
      }
    }
  }
  function gateAt(c, i) { const { o, f } = aim(c), h = world.raycast(o, f, 80); if (!h || Math.abs(h.ny) < -0.1) { if (c.isPlayer) Sound.play('empty', 0.5); return false; } const p = o.clone().addScaledVector(f, h.t), n = V().set(h.nx, h.ny, h.nz); if (Math.abs(h.ny) < 0.3) { const down = world.raycast(_a.copy(p).addScaledVector(n, 0.3), _b.set(0, -1, 0), 1.35); if (down) p.y += 1.35 - down.t; } fx.tracer(X.muzzle(c), p, i ? 0xff8a1f : 0x2f9bff); const e = [i, r2(p.x), r2(p.y), r2(p.z), r2(n.x), r2(n.y), r2(n.z)]; DO.gate(c, e); ev(c, 'gate', ...e); return true; }
  // ---- right click
  function alt(c) {
    const w = c.weapon, k = w.alt; if (!k) return false; if (c.altCd > 0 || c.switchT > 0 || c.reloadT > 0 || G.phase !== 'fight') { if (c.isPlayer && c.altCd > 0.3) Sound.play('empty', 0.4); return false; }
    const { o, f } = aim(c), hit = () => { c.altCd = c.altMax = w.altCd; c.shotAt = performance.now(); };
    if (k === 'fan') { const n = Math.floor(c.mags[w.key]); if (n < 2 || c.cool > 0.1) return false; c.burstLeft = n; c.burstT = 0; c.fan = 0.075; hit(); return true; }
    if (k === 'gate2') { if (gateAt(c, 1)) { hit(); c.cool = 0.25; if (c.isPlayer) { vm.fire('gun', w); Sound.play('zap', 0.6); } } return true; }
    if (k === 'vortex') { hit(); c.cool = 0.6; shoot(c, 'x_vortex', o, f); return true; }
    if (k === 'freeze') { if (c.mags[w.key] < 6) { if (c.isPlayer) Sound.play('empty', 0.6); return false; } hit(); if (!(c.isPlayer && G.cheats.ammo)) c.mags[w.key] = 0; c.pendingReload = 0.5; c.cool = 0.5; shoot(c, 'x_frost', o, f); return true; }
    if (k === 'javelin') { hit(); c.cool = 0.6; c.attackT = 0.3; if (c.isPlayer) vm.fire('heavy', w); shoot(c, 'x_spear', o, f); return true; }
    if (k === 'air') { hit(); const e = [o.x, o.y - 0.2, o.z, f.x, f.y, f.z].map(r2); if (c.isPlayer) { vm.fire('gun', { recoil: 0.05 }); G.shake = Math.max(G.shake, 0.012); } if (!c.onGround) { c.vel.addScaledVector(f, -9); c.launchT = 0.5; } DO.air(c, e); ev(c, 'air', ...e); return true; }
    if (k === 'lunge') { hit(); c.cool = 0.3; c.dashDir = V().set(f.x, Math.max(-0.2, Math.min(0.35, f.y)), f.z).normalize(); c.dashT = 0.15; c.slideT = 0; c.swingDir = -(c.swingDir || 1); c.lungeT = 0.24; if (c.isPlayer) vm.fire('dash'); DO.lunge(c); ev(c, 'lunge'); return true; }
    if (k === 'whirl') { hit(); c.cool = 0.5; c.attackT = 0; if (c.isPlayer) vm.fire('dash'); DO.whirl(c); ev(c, 'whirl'); return true; }
    if (k === 'shove') { hit(); c.cool = 0.45; if (c.isPlayer) vm.fire('heavy', w); DO.shove(c); ev(c, 'shove'); return true; }
    if (k === 'saw') { hit(); DO.saw(c); ev(c, 'saw'); return true; }
    if (k === 'quake') { hit(); c.cool = 1; c.quake = 1; c.vel.y = 10.5; c.vel.x += f.x * 4; c.vel.z += f.z * 4; c.onGround = false; c.quakeT = 0; PW.flip(c, 'front', 0.55); if (c.isPlayer) { vm.fire('slam'); Sound.play('pleap', 0.8); } else soundAt('pleap', c.pos, 0.7); return true; }
    if (k === 'bricks') { const p = PW.wallSpot(c); if (!p) return false; hit(); c.cool = 0.4; c.attackT = 0.3; if (c.isPlayer) vm.fire('melee', w); const e = [r2(p.x), r2(p.y), r2(p.z), r2(p.a)]; DO.bricks(c, e); ev(c, 'bricks', ...e); return true; }
    return false;
  }
  function shoot(c, key, o, f) { const w = WEAPONS[key], from = c.isPlayer ? o.clone().addScaledVector(f, 0.6) : X.muzzle(c).clone(); X.spawnProj(c, from, f.clone(), w); if (c.isPlayer) { vm.fire('gun', { recoil: 0.05 }); G.punch = Math.min(2.2, (G.punch || 0) + 1.2); } snd(c, key === 'x_frost' ? 'freeze' : key === 'x_spear' ? 'throw' : 'warble', 0.9); X.ev(c, 'p', key, ...[from.x, from.y, from.z].map(r2), ...[f.x, f.y, f.z].map((v) => Math.round(v * 1000) / 1000)); }
  // a special shot arrived
  function shotEnd(p, hit) {
    const P = p.w.proj; if (P.vortex) { if (!p.owner.remote) { const e = [p.pos.x, Math.max(p.pos.y, 0.6), p.pos.z].map(r2); DO.hole(p.owner, e); ev(p.owner, 'hole', ...e); } return true; }
    if (P.ice) { PW.star(p.pos.clone(), 0xbfeeff, 1.6, 0.3); fx.emit(p.pos, 22, { color: [0xdff6ff, 0x9fe0ff], speed: 6, up: 1, life: 0.5, size: 0.07, grav: 7 }); soundAt('freeze', p.pos, 0.8); let t = hit; if (!t) { let b = 1.7; for (const q of foes(p.owner)) { const d = _a.set(q.pos.x, q.pos.y + 1, q.pos.z).distanceTo(p.pos); if (d < b) { b = d; t = q; } } } if (t && !p.owner.remote) { const e = [X.idOf(t), P.ice]; if (t.remote) iceUp(t); else DO.freeze(p.owner, e, t); ev(p.owner, 'freeze', ...e); } return false; }
    return false;
  }
  // ---- pull the bow
  function charge(c, inp, dt) {
    const w = c.weapon; if (c.switchT > 0 || c.reloadT > 0 || c.cool > 0 || G.phase !== 'fight') { c.drawP = 0; return; }
    if (c.mags[w.key] <= 0) { X.startReload(c); return; }
    if (inp.fire) { if (!(c.drawP > 0) && c.isPlayer) Sound.play('equip', 0.35); c.drawP = Math.min(1, (c.drawP || 0) + dt / w.charge); if (!c.isPlayer && c.drawP > 0.55 + 0.4 * ((c.stats.shots * 0.37) % 1)) loose(c); }
    else if (c.drawP > 0) loose(c);
  }
  function loose(c) { c.pull = Math.max(0.15, c.drawP); c.drawP = 0; X.tryFire(c, true); }
  // ---- every frame
  function each(c, dt) {
    if (c.altCd > 0) c.altCd -= dt; if (c.gateT > 0) c.gateT -= dt; if (c.sawT > 0) c.sawT -= dt; const w = c.weapon; if (!w || c.remote) return;
    if (w.tank && c.mags && performance.now() - (c.shotAt || 0) > 650) c.mags[w.key] = Math.min(w.mag, c.mags[w.key] + w.tank * dt);
    if (c.sawT > 0 && w.alt === 'saw' && c.cool <= 0 && c.skillP < 0) X.tryFire(c, true); if (c.sawT > 0 && w.alt !== 'saw') c.sawT = 0;
    if (c.lungeT > 0) { c.lungeT -= dt; for (const t of foes(c)) { const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, d = Math.hypot(dx, dz); if (d > 2.5 || Math.abs(t.pos.y - c.pos.y) > 1.8 || (d > 1 && (-Math.sin(c.yaw) * dx - Math.cos(c.yaw) * dz) / d < 0.2)) continue; c.lungeT = 0; c.stats.hits++; const dir = V().set(dx, 0, dz).normalize(), at = chest(t, 1.3); fx.hitPuff(at, false); motion.impact(at, chest(c), 0xff7a7a); soundAt('stab', at, 1); X.applyDamage(t, 38, c, 'gunblade', false, dir, at); break; } }
    if (c.quake) { c.quakeT += dt; if (!c.alive || w.alt !== 'quake') c.quake = 0; else { if (c.quakeT > 0.42 && !c.onGround) c.vel.y = Math.min(c.vel.y, -26); if (c.onGround && c.quakeT > 0.2) { c.quake = 0; const e = [c.pos.x, c.pos.y, c.pos.z].map(r2); if (c.isPlayer) { vm.landed(24); } DO.quake(c, e); ev(c, 'quake', ...e); } } }
    // bots use them too
    if (!c.isPlayer && w.alt && !(c.altCd > 0) && G.phase === 'fight' && (c.altThink = (c.altThink || 0) - dt) <= 0) {
      const iq = c.iq ?? 0.4; c.altThink = 0.15 + (1 - iq) * 0.3 + Math.random() * 0.4; const t = X.nearest(c); if (!t) return; const d = t.pos.distanceTo(c.pos), see = sees(chest(c, 1.4), t);
      const go = { fan: see && d < 9, air: see && d < 6, lunge: see && d < 7, vortex: see && d > 5 && d < 22, freeze: see && d < 24 && c.mags[w.key] >= 6, javelin: see && d > 5 && d < 24, whirl: see && d < 3.4, shove: see && d < 3, saw: see && d < 14, quake: see && d > 3 && d < 9, bricks: see && d > 7 && c.health < 55 }[w.alt]; if (go && Math.random() < 0.3 + iq * 0.6) alt(c);
    }
  }
  function tick(dt) { T.value += dt; for (const c of G.chars) each(c, dt); tickHoles(dt); tickGates(dt); }
  function clear() { for (const c of G.chars || []) reset(c); for (const h of holes) { scene.remove(h.m); h.m.material.dispose(); } holes.length = 0; for (const g of gates.values()) for (const q of g) if (q) { scene.remove(q.m); q.m.material.dispose(); } gates.clear(); }
  function reset(c) { c.altCd = 0; c.iceT = 0; c.drawP = 0; c.quake = 0; c.sawT = 0; c.lungeT = 0; c.gateT = 0; c.fan = 0; }
  // online: another player did a move
  const LIM = { air: 3, lunge: 1.2, whirl: 4, shove: 2.4, saw: 4, quake: 5, freeze: 7, hole: 8, gate: 0.25, bricks: 6, elixir: 0.6 }, HAS = { air: 'flamethrower', lunge: 'gunblade', whirl: 'axe', shove: 'shield', saw: 'chainsaw', quake: 'maul', freeze: 'glacier', hole: 'distortion', gate: 'gategun', bricks: 'trowel', elixir: 'elixir' };
  function net(c, e) { const id = e[1]; if (!DO[id] || !c.alive || !c.loadout.includes(HAS[id])) return; const now = performance.now(), L = (c.altLog ||= {}); if (now - (L[id] || -1e9) < LIM[id] * 1000) return; L[id] = now; const a = e.slice(2).map(Number); if (a.some((v) => !Number.isFinite(v))) return; if (['quake', 'hole', 'air', 'bricks', 'elixir'].includes(id) && Math.hypot(a[0] - c.pos.x, a[2] - c.pos.z) > (id === 'hole' || id === 'elixir' ? 60 : 12)) return; DO[id](c, a); }
  return { alt, tick, clear, reset, net, blocks, blockFx, charge, gateAt, shotEnd, elixir(c, p) { const e = [p.x, p.y, p.z].map(r2); DO.elixir(c, e); ev(c, 'elixir', ...e); }, speedK: (c) => (c.sawT > 0 ? 1.65 : 1) * (c.drawP > 0.3 ? 0.86 : 1), holes, gates };
}
