// Light trails: thin streaks from hands and feet when you move fast, and wide arcs that follow the real blade of a melee weapon.
import * as THREE from 'three';
const N = 30, SUB = 4, T = { value: 0 };
const NOISE = `float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { return vn(p) * 0.55 + vn(p * 2.1 + 7.0) * 0.3 + vn(p * 4.3 + 3.0) * 0.15; }`;
function mat(color, wide) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { c: { value: new THREE.Color(color) }, t: T, k: { value: 1 } },
    vertexShader: 'attribute float age; attribute float side; attribute float along; varying float vA, vS, vD; void main(){ vA = age; vS = side; vD = along; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 c; uniform float k, t; varying float vA, vS, vD; ${NOISE}
void main(){ if (vA >= 1.0) discard; float q = smoothstep(${wide ? '0.26' : '0.1'}, 1.0, vA), a, w; vec3 sat = max(c * 1.3 - dot(c, vec3(0.3, 0.59, 0.11)) * 0.3, vec3(0.0)), col; ${wide
    // a blade: a white-hot rim, fine threads along the swing, then the band tears into curling smoke
    ? 'float v = vS + (fb(vec2(vD * 1.2 + 3.0, vA * 2.0 + t * 0.6)) - 0.5) * 0.7 * q * q, th = smoothstep(0.34, 0.78, vn(vec2(vD * 0.45, v * 10.0)) * 0.6 + vn(vec2(vD + 5.0, v * 26.0)) * 0.42), rim = smoothstep(0.86, 0.95, v) * smoothstep(1.0, 0.975, v), body = smoothstep(vA * 0.85 - 0.05, vA * 0.85 + 0.32, v) * smoothstep(1.0, 0.95, v), live = smoothstep(q * 0.95 - 0.2, q * 0.95 + 0.1, fb(vec2(vD * 1.5 - t * 0.4, vS * 4.6 + vA)) + 0.08); a = live * (body * (0.42 + 0.7 * th) * (0.35 + 0.65 * v) + rim) * 1.2 * smoothstep(1.0, 0.8, vA); w = clamp(rim * 1.15 + th * th * 0.28 * v, 0.0, 1.0) * (1.0 - q) * (1.0 - q); col = sat * (0.75 + 1.0 * th);'
    : 'float d = abs(vS - 0.5) * 2.0, th = vn(vec2(vD * 1.5, vS * 7.0)), live = smoothstep(q - 0.2, q + 0.1, fb(vec2(vD * 3.0, vS * 1.5 + vA)) + 0.12); a = smoothstep(1.0, 0.1, d) * live * (0.55 + 0.6 * th); w = smoothstep(0.5, 0.0, d) * (1.0 - q); col = sat * (0.8 + 0.6 * th);'}
a = clamp(a * k, 0.0, 1.0); gl_FragColor = vec4(mix(col, vec3(1.0), w) * 1.2, 1.0);
#include <colorspace_fragment>
gl_FragColor = vec4(gl_FragColor.rgb * a, a * 0.72);
}` });
}
const cr = (o, p0, p1, p2, p3, t) => { const t2 = t * t, t3 = t2 * t; for (const k of ['x', 'y', 'z']) o[k] = 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3); return o; };
class Ribbon {
  constructor(scene, color, wide, life) {
    this.life = life; this.wide = wide; this.P = []; const N = (this.n = wide ? 134 : 30); this.on = false; this.idle = 0; const g = (this.g = new THREE.BufferGeometry()), idx = [], side = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { side[i * 2 + 1] = 1; if (i < N - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('age', new THREE.BufferAttribute(new Float32Array(N * 2).fill(1), 1).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('side', new THREE.BufferAttribute(side, 1)); g.setAttribute('along', new THREE.BufferAttribute(new Float32Array(N * 2), 1).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
    this.m = new THREE.Mesh(g, mat(color, wide)); this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.visible = false; this.m.userData.fx = true; scene.add(this.m);
  }
  push(a, b) { const p = this.P[0]; if (p && p.a.distanceToSquared(a) < 0.0009 && p.b.distanceToSquared(b) < 0.0009) { p.t = 0; return; } this.P.unshift({ a: a.clone(), b: b.clone(), t: 0, d: p ? p.d + p.b.distanceTo(b) : Math.random() * 20 }); if (this.P.length > (this.wide ? 34 : N)) this.P.pop(); }
  step(dt) {
    for (const p of this.P) p.t += dt / this.life; while (this.P.length && this.P[this.P.length - 1].t >= 1) this.P.pop();
    this.m.visible = this.P.length > 1; if (!this.m.visible) return; const pos = this.g.attributes.position.array, age = this.g.attributes.age.array, al = this.g.attributes.along.array, L = this.P.length, sub = this.wide ? SUB : 1, M = (L - 1) * sub + 1;
    for (let i = 0; i < this.n; i++) {
      const q = Math.min(i, M - 1), k = Math.min(L - 1, Math.floor(q / sub)), f = (q - k * sub) / sub, p = this.P[k], j = i * 6; let A = p.a, B = p.b, e = p.t, D = p.d;
      // the blade turns a lot between two frames: a smooth curve through the last spots keeps the arc round
      if (f > 0) { const o = this.P[Math.max(0, k - 1)], n = this.P[k + 1], w = this.P[Math.min(L - 1, k + 2)]; A = cr(_a, o.a, p.a, n.a, w.a, f); B = cr(_b, o.b, p.b, n.b, w.b, f); e = p.t + (n.t - p.t) * f; D = p.d + (n.d - p.d) * f; }
      pos[j] = A.x; pos[j + 1] = A.y; pos[j + 2] = A.z; pos[j + 3] = B.x; pos[j + 4] = B.y; pos[j + 5] = B.z; age[i * 2] = age[i * 2 + 1] = i >= M ? 1 : e; al[i * 2] = al[i * 2 + 1] = D;
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.age.needsUpdate = this.g.attributes.along.needsUpdate = true;
  }
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _s = new THREE.Vector3();
// the far end of a weapon, in its own space
function tipOf(g) {
  if (g.userData.tip) return g.userData.tip; let best = 0; const tip = new THREE.Vector3(0, 0, -0.8), v = new THREE.Vector3(), inv = new THREE.Matrix4(); g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert();
  g.traverse((o) => { const p = o.isMesh && !o.userData.fx && o.geometry && o.geometry.attributes.position; if (!p || p.count > 60000) return; for (let i = 0; i < p.count; i += p.count > 4000 ? 7 : 1) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); const l = v.lengthSq(); if (l > best && l < 9) { best = l; tip.copy(v); } } });
  return (g.userData.tip = tip);
}
export class Ribbons {
  constructor(scene, camera) { this.scene = scene; this.camera = camera; this.map = new Map(); }
  get(c, k, color, wide, life) { let m = this.map.get(c); if (!m) this.map.set(c, (m = {})); const r = (m[k] ||= new Ribbon(this.scene, color, wide, life)); r.m.material.uniforms.c.value.set(color); return r; }
  // fast = color of the limb trails (or null), blade = color of the arc (or null)
  watch(c, fast, blade) {
    if (!c.alive || !c.root.visible || c.hid) return;
    if (fast) {
      _s.copy(c.vel).normalize(); _d.subVectors(this.camera.position, c.pos).cross(_s).normalize().multiplyScalar(0.05 * c.size); if (_d.lengthSq() < 1e-6) _d.set(0.05, 0, 0);
      for (const [k, o, y] of [['hR', c.foreR, -0.36], ['hL', c.foreL, -0.36], ['fR', c.shinR, -0.36], ['fL', c.shinL, -0.36]]) { _a.set(0, y, 0); o.localToWorld(_a); _b.copy(_a).add(_d); _a.sub(_d); this.get(c, k, fast, false, 0.38).push(_a, _b); }
    }
    if (blade) for (const [k, G] of [['bl', c.guns], ['bl2', c.guns2]]) { const g = G && G[c.weaponKey]; if (!g || !g.visible) continue; const t = tipOf(g); _a.copy(t).multiplyScalar(0.22); _b.copy(t).multiplyScalar(1.12); g.localToWorld(_a); g.localToWorld(_b); this.get(c, k, blade, true, 0.42).push(_a, _b); }
  }
  update(dt) { T.value += dt; for (const m of this.map.values()) for (const k in m) m[k].step(dt); }
  clear() { for (const m of this.map.values()) for (const k in m) { this.scene.remove(m[k].m); m[k].g.dispose(); m[k].m.material.dispose(); } this.map.clear(); }
}
