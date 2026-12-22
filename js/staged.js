import * as THREE from 'three';
// Maps that are finished in Blender (tools/blender/<stage>.py): size, sky and light. The walk shapes are in js/stages.js.
// glowing sparks that rise from the lava
function embers(root, dt, t) {
  let e = root.userData.embers;
  if (!e) {
    const n = 260, p = new Float32Array(n * 3), s = []; for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * 60; p[i * 3 + 1] = Math.random() * 12; p[i * 3 + 2] = (Math.random() - 0.5) * 56; s.push(0.5 + Math.random() * 1.3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); e = root.userData.embers = { p, s, m: new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffa040, size: 0.055, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending })) }; e.m.frustumCulled = false; root.add(e.m);
  }
  for (let i = 0; i < e.s.length; i++) { const j = i * 3; e.p[j + 1] += e.s[i] * dt; e.p[j] += Math.sin(t * 0.8 + i) * 0.4 * dt; if (e.p[j + 1] > 12) { e.p[j + 1] = 0; e.p[j] = (Math.random() - 0.5) * 60; e.p[j + 2] = (Math.random() - 0.5) * 56; } }
  e.m.geometry.attributes.position.needsUpdate = true;
}
export const STAGED = {
  docks: {
    stage: 'harbor', W: 60, D: 54, wallH: 10, spawnZ: 23.4, spawnY: 0, scale: 1, clouds: 0.7, floorM: 'concrete', ocean: false,
    sky: [0x3f8fe8, 0xdcebfa], sun: 0xffefd8, light: { sun: 2.6, hemi: 1.3, sky: 0xe4eefc, ground: 0x9a9fa8, fog: [0xdcebfa, 120, 480] }, sunPos: [20, 40, 25], shade: 0.5, envAt: [0, 7, 14], envK: 0.9,
  },
  onyx: {
    stage: 'obsidian', W: 53, D: 48.6, wallH: 9, spawnZ: 20.4, spawnY: 0.42, scale: 1, clouds: 0.35, cloudColor: 0xffb27a, lava: true,
    sky: [0xc2502a, 0xffb45e], sun: 0xffcf9a, light: { sun: 2.0, hemi: 1.6, sky: 0xe8d8e8, ground: 0xff8a3a, fog: [0xf0944a, 60, 330] }, sunPos: [25, 40, -20], shade: 0.42, envAt: [0, 5, 0], envK: 0.7, tick: embers,
  },
  splash: {
    stage: 'tidal', W: 56, D: 56, round: 27.1, wallH: 9, spawnZ: 21.4, spawnY: 0.42, scale: 1, water: true, ocean: false, clouds: 0.75,
    sky: [0x3f97f2, 0xbfe4ff], sun: 0xfff0d6, light: { sun: 2.7, hemi: 1.25, sky: 0xdff1ff, ground: 0x6fb6d8, fog: [0xbfe4ff, 130, 520] }, sunPos: [21, 40, -17], shade: 0.5, envAt: [0, 15, 0], envK: 0.95,
  },
};
