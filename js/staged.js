import * as THREE from 'three';
// Every map is made in Blender (tools/blender/<stage>.py). Here: name, size, sky and light. The walk shapes are in js/stages.js.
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
// soft falling snow
function snowfall(root, dt, t) {
  let e = root.userData.snow; const N = 900, X = 64, Y = 22;
  if (!e) { const p = new Float32Array(N * 3), s = new Float32Array(N); for (let i = 0; i < N; i++) { p[i * 3] = (Math.random() - 0.5) * X; p[i * 3 + 1] = Math.random() * Y; p[i * 3 + 2] = (Math.random() - 0.5) * X; s[i] = 0.8 + Math.random() * 1.1; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); e = root.userData.snow = { p, s, m: new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0.9, depthWrite: false })) }; e.m.frustumCulled = false; root.add(e.m); }
  for (let i = 0; i < N; i++) { const j = i * 3; e.p[j + 1] -= e.s[i] * dt; e.p[j] += Math.sin(t * 0.7 + i) * 0.3 * dt; if (e.p[j + 1] < 0) e.p[j + 1] = Y; }
  e.m.geometry.attributes.position.needsUpdate = true;
}
export const STAGED = {
  arena: {
    name: 'Grid Arena', open: true, edge: 9.2, outY: -40, stage: 'arena', W: 42, D: 58, wallH: 9, spawnZ: 26, spawnY: 0, scale: 1, clouds: 0.6, floorM: 'concrete', ocean: false,
    sky: [0x2f74ea, 0xcfe0fb], sun: 0xfff6e8, light: { sun: 2.4, hemi: 1.35, sky: 0xe2ebff, ground: 0x9fb2dc, fog: [0xcfe0fb, 110, 420] }, sunPos: [25, 40, 17], shade: 0.5, envAt: [0, 9, 0], envK: 0.9,
  },
  backrooms: {
    name: 'Maze Vault', stage: 'maze', W: 46, D: 46, wallH: 4.4, spawnZ: 21, spawnY: 0, scale: 1, clouds: 0, floorM: 'carpet', indoor: true, ocean: false, openSky: false,
    sky: [0x2a2210, 0x2a2210], sun: 0xffe9b0, light: { sun: 0.7, hemi: 1.5, sky: 0xffeab8, ground: 0x7a6430, fog: [0x54451f, 10, 62] }, sunPos: [3, 40, 4], shade: 0.42, envAt: [0, 2.6, 8], envK: 0.55,
  },
  crossroads: {
    name: 'Rift Junction', open: true, edge: [[28.4, 0, 0.8, 16.8, 2.6], [-28.4, 0, 0.8, 16.8, 2.6], [0, 30.4, 22.8, 0.8, 2.6], [0, -30.4, 22.8, 0.8, 2.6], [28.5, 19.4, 1, 22, 18], [28.5, -19.4, 1, 22, 18], [-28.5, 19.4, 1, 22, 17], [-28.5, -19.4, 1, 22, 17], [19.8, 30.5, 17, 1, 20], [-19.8, 30.5, 17, 1, 20], [19.8, -30.5, 17, 1, 20], [-19.8, -30.5, 17, 1, 20]], stage: 'junction', W: 56, D: 60, wallH: 14, spawnZ: 27.4, spawnY: 0, scale: 1, clouds: 0.65, floorM: 'asphalt', ocean: false,
    sky: [0x3f8be8, 0xe6eefa], sun: 0xffeccc, light: { sun: 2.6, hemi: 1.25, sky: 0xe4ecfa, ground: 0x8d8f98, fog: [0xdfe7f4, 90, 330] }, sunPos: [22, 40, -20], shade: 0.5, envAt: [6, 7, 6], envK: 0.8,
  },
  graveyard: {
    name: 'Shade Hollow', open: true, edge: 3.3, stage: 'graveyard', W: 54, D: 56, wallH: 9, spawnZ: 25.4, spawnY: 0, scale: 1, clouds: 0.4, cloudColor: 0x4a5f8c, floorM: 'grass', ocean: false, stars: true,
    sky: [0x0c1a40, 0x47679f], sun: 0xb9ccff, light: { sun: 1.5, hemi: 0.75, sky: 0x9db6ee, ground: 0x3f5a48, fog: [0x33507f, 40, 210] }, sunPos: [25, 40, -22], shade: 0.4, envAt: [0, 8, 12], envK: 0.9,
  },
  playground: {
    name: 'Toybox Yard', open: true, edge: [[28.3, 0, 0.9, 58, 2.5], [-28.3, 0, 0.9, 58, 2.5], [0, 28.3, 56, 0.9, 2.5], [0, -28.3, 56, 0.9, 2.5]], stage: 'toybox', W: 56, D: 56, wallH: 9, spawnZ: 25.4, spawnY: 0, scale: 1, clouds: 0.7, floorM: 'plastic', ocean: false,
    sky: [0x3c95f4, 0xd8ecff], sun: 0xfff2da, light: { sun: 2.6, hemi: 1.35, sky: 0xe6f1ff, ground: 0x7fbf86, fog: [0xd8ecff, 120, 460] }, sunPos: [20, 40, 24], shade: 0.5, envAt: [0, 9, 10], envK: 0.8,
  },
  construction: {
    name: 'Scaffold Zone', open: true, edge: 2.8, stage: 'scaffold', W: 52, D: 56, wallH: 14, spawnZ: 26.2, spawnY: 0, scale: 1, clouds: 0.6, floorM: 'sand', ocean: false,
    sky: [0x3f94ee, 0xe2effb], sun: 0xffedd0, light: { sun: 2.6, hemi: 1.3, sky: 0xe8f0fb, ground: 0xb29a76, fog: [0xe2effb, 110, 420] }, sunPos: [24, 40, -18], shade: 0.5, envAt: [0, 9, 14], envK: 0.8,
  },
  station: {
    name: 'Metro Core', stage: 'metro', W: 41, D: 62, wallH: 8, spawnZ: 28.4, spawnY: 1.1, scale: 1, clouds: 0, floorM: 'tile', indoor: true, ocean: false, openSky: false,
    sky: [0x1a1e26, 0x1a1e26], sun: 0xfff3e0, light: { sun: 0.8, hemi: 1.55, sky: 0xf2f4fa, ground: 0x8a8f98, fog: [0x8f97a3, 40, 190] }, sunPos: [3, 40, 4], shade: 0.42, envAt: [0, 4.0, 16], envK: 0.7,
  },
  bridge: {
    name: 'Skyline Span', open: true, edge: [[0, 40.5, 42, 1, 4.1], [0, -40.5, 42, 1, 4.1], [0, 40.4, 15.8, 0.8, 8], [0, -40.4, 15.8, 0.8, 8]], stage: 'span', W: 40, D: 80, wallH: 14, spawnZ: 37.4, spawnY: 5.2, scale: 1, water: true, ocean: false, clouds: 0.7, cloudColor: 0xffe6cc,
    sky: [0x4f86cf, 0xffdcb0], sun: 0xffd9a6, light: { sun: 2.6, hemi: 1.25, sky: 0xfbeee2, ground: 0x7fa3b4, fog: [0xf8dcbc, 110, 420] }, sunPos: [36, 34, 14], shade: 0.5, envAt: [0, 13, 0], envK: 0.85,
  },
  village: {
    name: 'Lantern Village', open: true, edge: 2.6, stage: 'village', W: 56, D: 58, wallH: 10, spawnZ: 27, spawnY: 0, scale: 1, clouds: 0.6, floorM: 'grass', ocean: false,
    sky: [0x4a97ee, 0xf6e9ec], sun: 0xffeccc, light: { sun: 2.6, hemi: 1.3, sky: 0xf2f0fa, ground: 0x8fa777, fog: [0xeee6ee, 110, 460] }, sunPos: [26, 40, 20], shade: 0.5, envAt: [0, 9, 12], envK: 0.8,
  },
  iceberg: {
    name: 'Frostbite', open: true, edge: 5, outY: -0.6, pad: 3.6, stage: 'frost', W: 56, D: 56, wallH: 9, spawnZ: 25.6, spawnY: 0, scale: 1, clouds: 0.5, floorM: 'snow', ocean: false, water: false,
    sky: [0x3f8fe6, 0xdcecfb], sun: 0xfff0dc, light: { sun: 2.4, hemi: 1.35, sky: 0xeaf4ff, ground: 0xb4cee4, fog: [0xdcecfb, 90, 380] }, sunPos: [28, 36, -20], shade: 0.5, envAt: [0, 9, 14], envK: 0.85, tick: snowfall,
  },
  battleground: {
    name: 'Warfront', open: true, edge: 3, stage: 'warfront', W: 60, D: 60, wallH: 9, spawnZ: 26.8, spawnY: 0, scale: 1, clouds: 0.65, floorM: 'dirt', ocean: false,
    sky: [0x5b9fe6, 0xf3ead6], sun: 0xffe8c4, light: { sun: 2.6, hemi: 1.25, sky: 0xf4f0e6, ground: 0xa58c66, fog: [0xefe6d2, 90, 380] }, sunPos: [24, 38, -22], shade: 0.5, envAt: [0, 8, 14], envK: 0.75,
  },
  range: {
    name: 'Training Range', hidden: true, stage: 'range', W: 44, D: 100, wallH: 9, spawnZ: 44, spawnY: 0, scale: 1, clouds: 0.6, floorM: 'grid', ocean: false,
    sky: [0x2f74ea, 0xcfe0fb], sun: 0xfff6e8, light: { sun: 2.4, hemi: 1.35, sky: 0xe2ebff, ground: 0x9fb2dc, fog: [0xcfe0fb, 130, 460] }, sunPos: [-25, 40, 17], shade: 0.5, envAt: [0, 9, 10], envK: 0.9,
  },
  docks: {
    name: 'Harbor Nine', open: true, edge: 0, outY: -1.7, stage: 'harbor', W: 60, D: 54, wallH: 10, spawnZ: 23.4, spawnY: 0, scale: 1, clouds: 0.7, floorM: 'concrete', ocean: false,
    sky: [0x3f8fe8, 0xdcebfa], sun: 0xffefd8, light: { sun: 2.6, hemi: 1.3, sky: 0xe4eefc, ground: 0x9a9fa8, fog: [0xdcebfa, 120, 480] }, sunPos: [20, 40, 25], shade: 0.5, envAt: [0, 7, 14], envK: 0.9,
  },
  onyx: {
    name: 'Obsidian Peak', open: true, edge: 4.6, outY: 3.9, pad: 1.6, stage: 'obsidian', W: 53, D: 48.6, wallH: 9, spawnZ: 20.4, spawnY: 0.42, scale: 1, clouds: 0.35, cloudColor: 0xffb27a, lava: true,
    sky: [0xc2502a, 0xffb45e], sun: 0xffcf9a, light: { sun: 2.0, hemi: 1.6, sky: 0xe8d8e8, ground: 0xff8a3a, fog: [0xf0944a, 60, 330] }, sunPos: [25, 40, -20], shade: 0.42, envAt: [0, 5, 0], envK: 0.7, tick: embers,
  },
  splash: {
    name: 'Tidal Park', open: true, edge: 0, stage: 'tidal', W: 56, D: 56, round: 27.1, wallH: 9, spawnZ: 21.4, spawnY: 0.42, scale: 1, water: true, ocean: false, clouds: 0.75,
    sky: [0x3f97f2, 0xbfe4ff], sun: 0xfff0d6, light: { sun: 2.7, hemi: 1.25, sky: 0xdff1ff, ground: 0x6fb6d8, fog: [0xbfe4ff, 130, 520] }, sunPos: [21, 40, -17], shade: 0.5, envAt: [0, 15, 0], envK: 0.95,
  },
  // the hub lobby: a bright station hall
  lobby: {
    name: 'Rift Plaza', hidden: true, stage: 'lobby', W: 52, D: 80, wallH: 13, spawnZ: 33.5, indoor: true, scale: 1, clouds: 0.55, floorExt: 0, floorM: 'grid',
    sky: [0x4d9df2, 0xd9ecff], sun: 0xfff1dc, light: { sun: 1.9, hemi: 1.75, sky: 0xe8efff, ground: 0x8d8a96, fog: [0xd9ecff, 160, 600] }, sunPos: [-14, 40, 9.5], shade: 0.42, envAt: [0, 3.2, 10], envK: 0.9,
    tick: (root, dt, t) => { const s = root.userData.layers.spin; if (s) { s.position.set(0, 4.35 + Math.sin(t * 1.1) * 0.16, -1); s.rotation.y = t * 0.45; } },
  },
};
