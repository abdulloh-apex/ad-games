// Finished 3D scenery made in Blender (assets/<name>/mesh.bin): colors per corner, a glow amount for lights,
// and one of four surface kinds per triangle (matte, metal, glossy, light).
import * as THREE from 'three';
const cache = {};
const SURF = [{ roughness: 0.82, metalness: 0.0 }, { roughness: 0.4, metalness: 0.7 }, { roughness: 0.16, metalness: 0.15 }, { roughness: 0.5, metalness: 0.0 }];
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
function material(i) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...SURF[i] });
  if (i === 3) m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vGlow * 2.4;');
  };
  if (i === 3) { m.customProgramCacheKey = () => 'scenelight'; m.userData.light = true; }
  return m;
}
export function loadScene(name, v = 1) {
  if (cache[name]) return cache[name];
  return (cache[name] = fetch('./assets/' + name + '/mesh.bin?v=' + v).then((r) => { if (!r.ok) throw new Error('scene'); return r.arrayBuffer(); }).then((buf) => {
    const dv = new DataView(buf), n = dv.getUint32(0, true), nf = dv.getUint32(4, true), lo = [], hi = [];
    for (let i = 0; i < 3; i++) { lo.push(dv.getFloat32(8 + i * 4, true)); hi.push(dv.getFloat32(20 + i * 4, true)); }
    const pad = (x) => x + ((4 - (x % 4)) % 4);
    let o = 32;
    const pq = new Uint16Array(buf, o, n * 3); o += n * 6;
    const nq = new Int8Array(buf, o, n * 3); o = pad(o + n * 3);
    const cq = new Uint8Array(buf, o, n * 4); o += n * 4;
    const wide = n > 65535, F = wide ? new Uint32Array(buf.slice(o, o + nf * 12)) : new Uint16Array(buf.slice(o, o + nf * 6)); o = pad(o + nf * (wide ? 12 : 6));
    const part = new Uint8Array(buf, o, nf);
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), G = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < 3; c++) { P[i * 3 + c] = lo[c] + (pq[i * 3 + c] / 65535) * (hi[c] - lo[c]); N[i * 3 + c] = nq[i * 3 + c] / 127; C[i * 3 + c] = lin(cq[i * 4 + c]); }
      G[i] = cq[i * 4 + 3] / 255;
    }
    const group = new THREE.Group();
    for (let s = 0; s < 4; s++) {
      const idx = []; for (let f = 0; f < nf; f++) if (part[f] === s) idx.push(F[f * 3], F[f * 3 + 1], F[f * 3 + 2]);
      if (!idx.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('glow', new THREE.BufferAttribute(G, 1));
      g.setIndex(idx.length > 65535 * 3 || n > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1)); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, material(s)); m.receiveShadow = s !== 3; m.castShadow = false; m.matrixAutoUpdate = false; group.add(m);
    }
    return group;
  }).catch((e) => { cache[name] = null; throw e; }));
}
