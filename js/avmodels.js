// Full-body avatars made from a finished 3D model (loaded from assets/a/<key>/).
// The model is cut into the same parts as the blocky body (head, arms, forearms, legs, shins),
// so it walks, aims, shoots and slides with the normal animations. The long coat hangs from the hips.
import * as THREE from 'three';
export const AVM = {
  nemesis: {
    // joints in body space (feet on the ground, facing -z)
    J: { hip: [0, 0.974, 0], neck: [0, 1.702, 0], shR: [0.224, 1.568, 0], elR: [0.314, 1.254, -0.045], fiR: [0.291, 0.985, -0.19], shL: [-0.235, 1.579, 0], elL: [-0.314, 1.276, -0.034], fiL: [-0.314, 1.03, -0.09], hpR: [0.123, 0.974, 0], knR: [0.179, 0.492, -0.034], hpL: [-0.123, 0.974, 0], knL: [-0.19, 0.492, 0.146] },
    aura: 'pa_nemesis',
    scale: 1.18, // a bit taller and bigger than everyone else
    coat: [1.0, 0.16, 0.92], // the coat burns magenta at the bottom and the edges
  },
  reaper: {
    // Grim Reaper: a full-body model with a scythe worn on the back (looks only)
    J: { hip: [0.0, 0.87, 0.1], neck: [-0.02, 1.37, 0.15], shR: [0.28, 1.45, 0.12], elR: [0.28, 1.153, 0.12], fiR: [0.28, 0.842, 0.073], shL: [-0.3, 1.43, 0.15], elL: [-0.3, 1.046, 0.15], fiL: [-0.3, 0.742, 0.104], hpR: [0.14, 0.85, 0.15], knR: [0.14, 0.424, 0.15], hpL: [-0.12, 0.85, 0.05], knL: [-0.12, 0.495, 0.05] },
    scale: 1.06,
    lazy: true, // only loads when someone wears it
  },
};
// part i of the file belongs to this pivot of the character, which sits on this joint
const PARTS = [['upper', 'hip'], ['headPivot', 'neck'], ['armR', 'shR'], ['foreR', 'elR'], ['armL', 'shL'], ['foreL', 'elL'], ['legR', 'hpR'], ['shinR', 'knR'], ['legL', 'hpL'], ['shinL', 'knL'], ['body', null]];
const BASE = './assets/a/', V = '?v=4';
const geos = {}, wait = {}, mats = {};
export const avReady = (k) => !!geos[k];
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
export function loadAvModel(k) {
  if (!AVM[k] || geos[k] || wait[k]) return wait[k] || null;
  wait[k] = fetch(BASE + k + '/mesh.bin' + V).then((r) => { if (!r.ok) throw new Error('model'); return r.arrayBuffer(); }).then((buf) => {
    const dv = new DataView(buf), n = dv.getUint32(0, true), nf = dv.getUint32(4, true), lo = [], hi = [];
    for (let i = 0; i < 3; i++) { lo.push(dv.getFloat32(8 + i * 4, true)); hi.push(dv.getFloat32(20 + i * 4, true)); }
    const pad = (x) => x + ((4 - (x % 4)) % 4);
    let o = 32;
    const pq = new Uint16Array(buf, o, n * 3); o += n * 6;
    const nq = new Int8Array(buf, o, n * 3); o = pad(o + n * 3);
    const cq = new Uint8Array(buf, o, n * 4); o += n * 4;
    const wide = n > 65535, F = wide ? new Uint32Array(buf.slice(o, o + nf * 12)) : new Uint16Array(buf.slice(o, o + nf * 6)); o = pad(o + nf * (wide ? 12 : 6));
    const part = new Uint8Array(buf, o, nf);
    const J = AVM[k].J, out = [];
    for (let p = 0; p < PARTS.length; p++) {
      const map = new Map(), idx = [];
      for (let f = 0; f < nf; f++) if (part[f] === p) for (let c = 0; c < 3; c++) { const v = F[f * 3 + c]; if (!map.has(v)) map.set(v, map.size); idx.push(map.get(v)); }
      const m = map.size, P = new Float32Array(m * 3), N = new Float32Array(m * 3), C = new Float32Array(m * 3), G = new Float32Array(m);
      const j = PARTS[p][1] ? J[PARTS[p][1]] : [0, 0, 0];
      for (const [v, i] of map) {
        for (let c = 0; c < 3; c++) { P[i * 3 + c] = lo[c] + (pq[v * 3 + c] / 65535) * (hi[c] - lo[c]) - j[c]; N[i * 3 + c] = nq[v * 3 + c] / 127; C[i * 3 + c] = lin(cq[v * 4 + c]); }
        G[i] = cq[v * 4 + 3] / 255;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('glow', new THREE.BufferAttribute(G, 1));
      g.setIndex(idx); g.computeBoundingSphere(); g.computeBoundingBox();
      out.push(g);
    }
    geos[k] = out;
    if (typeof window !== 'undefined' && window.dispatchEvent) window.dispatchEvent(new CustomEvent('avmodel', { detail: k }));
  }).catch(() => { wait[k] = null; });
  return wait[k];
}
const T = { value: 0 };
export const tickAvModels = (dt) => { T.value = (T.value + dt) % 600; };
function avMaterial(k, coat) {
  const key = k + (coat ? ':coat' : '');
  if (mats[key]) return mats[key];
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide });
  const cc = coat && AVM[k].coat;
  m.onBeforeCompile = (s) => {
    s.uniforms.gt = T;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow; vP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; varying vec3 vP; uniform float gt;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vGlow * (2.0 + 0.8 * sin(gt * 2.6));' + (cc ? `
      { // the coat: magenta fire rising from the hem, and its edges glow
        float w = sin(vP.x * 23. + gt * 3.1) * .5 + sin(vP.z * 17. - gt * 4.3) * .35 + sin((vP.x + vP.z) * 41. + gt * 6.) * .15;
        float hem = smoothstep(.62, .04, vP.y + w * .09);
        float edge = pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.2) * smoothstep(1.15, .3, vP.y);
        float fl = .82 + .18 * sin(gt * 9. + vP.y * 14.);
        totalEmissiveRadiance += vec3(${cc.map((x) => x.toFixed(2)).join(',')}) * (hem * hem * 2.4 + edge * 1.3) * fl;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.35, .05, .5), hem * .6);
      }` : ''));
  };
  m.customProgramCacheKey = () => 'avm' + (cc ? 'c' : '');
  return (mats[key] = m);
}
// put the model on a character (ch = Character). Waits for the file if it is still loading.
export function wearAvModel(ch, k) {
  if (!AVM[k]) return;
  if (!geos[k]) {
    loadAvModel(k);
    // hide the blocky body while the real model loads, so it never shows the wrong look
    if (ch.parts) for (const p of ch.parts) p.visible = false;
    const on = (e) => { if (e.detail !== k) return; window.removeEventListener('avmodel', on); if (ch.root && ch.av && ch.av.model === k) wearAvModel(ch, k); };
    window.addEventListener('avmodel', on);
    return;
  }
  if (ch.avParts) return;
  const J = AVM[k].J, v = (a, b) => [a[0] - (b ? b[0] : 0), a[1] - (b ? b[1] : 0), a[2] - (b ? b[2] : 0)];
  // move the joints to where the model has them
  ch.upper.position.set(...J.hip); ch.headPivot.position.set(...v(J.neck, J.hip));
  ch.armR.position.set(...v(J.shR, J.hip)); ch.armL.position.set(...v(J.shL, J.hip));
  ch.foreR.position.set(...v(J.elR, J.shR)); ch.foreL.position.set(...v(J.elL, J.shL));
  ch.hand.position.set(...v(J.fiR, J.elR)); ch.handLPos = v(J.fiL, J.elL); if (ch.handL) ch.handL.position.set(...ch.handLPos);
  ch.legR.position.set(...J.hpR); ch.legL.position.set(...J.hpL);
  ch.shinR.position.set(...v(J.knR, J.hpR)); ch.shinL.position.set(...v(J.knL, J.hpL));
  // hide the blocky body (hands and shoes go with their parts)
  for (const p of ch.parts) p.visible = false;
  const mat = avMaterial(k), coat = AVM[k].coat ? avMaterial(k, true) : mat;
  ch.avParts = geos[k].map((g, i) => {
    const m = new THREE.Mesh(g, PARTS[i][0] === 'body' ? coat : mat); m.castShadow = true; m.userData.avm = true;
    ch[PARTS[i][0]].add(m); return m;
  });
  const by = (n) => ch.avParts[PARTS.findIndex((x) => x[0] === n)];
  ch.parts = [by('upper'), by('headPivot'), by('armR'), by('armL'), by('legR'), by('legL'), by('foreR'), by('foreL'), by('shinR'), by('shinL'), by('body')];
  ch.head = by('headPivot');
  if (ch.hitFx) { for (const m of ch.hitFx.meshes) m.removeFromParent(); ch.hitFx = null; }
}
if (typeof fetch === 'function' && typeof window !== 'undefined' && window.location) for (const k in AVM) if (!AVM[k].lazy) loadAvModel(k);
