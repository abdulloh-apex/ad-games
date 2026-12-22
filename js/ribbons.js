// Light trails: thin streaks from hands and feet when you move fast, and wide arcs that follow the real blade of a melee weapon.
import * as THREE from 'three';
const N = 30, SUB = 4, T = { value: 0 };
function mat(color, wide) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(color) }, t: T, k: { value: 1 } },
    vertexShader: 'attribute float age; attribute float side; varying float vA; varying float vS; void main(){ vA = age; vS = side; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 c; uniform float k; varying float vA, vS;
void main(){ if (vA >= 1.0) discard; float f = 1.0 - vA; ${wide
    // a blade: bright at the tip, layered lines that thin out as it fades
    ? 'float ly = 0.62 + 0.38 * sin(vS * 26.0 + vA * 5.0); float edge = smoothstep(0.0, 0.5, vS) * smoothstep(1.0, 0.97, vS); float cut = smoothstep(vA * 1.05, vA * 1.05 + 0.22, vS); float a = edge * cut * (0.35 + 0.65 * ly) * pow(f, 0.7); float w = smoothstep(0.55, 1.0, vS) * f;'
    : 'float d = abs(vS - 0.5) * 2.0; float core = smoothstep(1.0, 0.0, d); float a = core * pow(f, 1.4) * 0.9; float w = smoothstep(0.55, 0.0, d);'}
gl_FragColor = vec4(mix(c, vec3(1.0), clamp(w * 0.85, 0.0, 1.0)) * 1.25, clamp(a * k, 0.0, 0.95));
#include <colorspace_fragment>
}` });
}
const cr = (o, p0, p1, p2, p3, t) => { const t2 = t * t, t3 = t2 * t; for (const k of ['x', 'y', 'z']) o[k] = 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3); return o; };
class Ribbon {
  constructor(scene, color, wide, life) {
    this.life = life; this.wide = wide; this.P = []; const N = (this.n = wide ? 80 : 30); this.on = false; this.idle = 0; const g = (this.g = new THREE.BufferGeometry()), idx = [], side = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { side[i * 2 + 1] = 1; if (i < N - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('age', new THREE.BufferAttribute(new Float32Array(N * 2).fill(1), 1).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('side', new THREE.BufferAttribute(side, 1)); g.setIndex(idx);
    this.m = new THREE.Mesh(g, mat(color, wide)); this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.visible = false; this.m.userData.fx = true; scene.add(this.m);
  }
  push(a, b) { const p = this.P[0]; if (p && p.a.distanceToSquared(a) < 0.0009 && p.b.distanceToSquared(b) < 0.0009) { p.t = 0; return; } this.P.unshift({ a: a.clone(), b: b.clone(), t: 0 }); if (this.P.length > (this.wide ? 20 : N)) this.P.pop(); }
  step(dt) {
    for (const p of this.P) p.t += dt / this.life; while (this.P.length && this.P[this.P.length - 1].t >= 1) this.P.pop();
    this.m.visible = this.P.length > 1; if (!this.m.visible) return; const pos = this.g.attributes.position.array, age = this.g.attributes.age.array, L = this.P.length, sub = this.wide ? SUB : 1, M = (L - 1) * sub + 1;
    for (let i = 0; i < this.n; i++) {
      const q = Math.min(i, M - 1), k = Math.min(L - 1, Math.floor(q / sub)), f = (q - k * sub) / sub, p = this.P[k], j = i * 6; let A = p.a, B = p.b, e = p.t;
      // the blade turns a lot between two frames: a smooth curve through the last spots keeps the arc round
      if (f > 0) { const o = this.P[Math.max(0, k - 1)], n = this.P[k + 1], w = this.P[Math.min(L - 1, k + 2)]; A = cr(_a, o.a, p.a, n.a, w.a, f); B = cr(_b, o.b, p.b, n.b, w.b, f); e = p.t + (n.t - p.t) * f; }
      pos[j] = A.x; pos[j + 1] = A.y; pos[j + 2] = A.z; pos[j + 3] = B.x; pos[j + 4] = B.y; pos[j + 5] = B.z; age[i * 2] = age[i * 2 + 1] = i >= M ? 1 : e;
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.age.needsUpdate = true;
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
    if (blade) for (const [k, G] of [['bl', c.guns], ['bl2', c.guns2]]) { const g = G && G[c.weaponKey]; if (!g || !g.visible) continue; const t = tipOf(g); _a.copy(t).multiplyScalar(0.3); _b.copy(t).multiplyScalar(1.06); g.localToWorld(_a); g.localToWorld(_b); this.get(c, k, blade, true, 0.24).push(_a, _b); }
  }
  update(dt) { T.value += dt; for (const m of this.map.values()) for (const k in m) m[k].step(dt); }
  clear() { for (const m of this.map.values()) for (const k in m) { this.scene.remove(m[k].m); m[k].g.dispose(); m[k].m.material.dispose(); } this.map.clear(); }
}
