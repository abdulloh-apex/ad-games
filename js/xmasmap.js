// Christmas arena look for every match map: snow on the ground, falling snow, red and green
// garlands with blinking lights on the walls, big decorated trees outside the corners and gifts.
// All of it is decoration only (no collision) and drawn in a few draw calls, so it costs little.
import * as THREE from 'three';
const on = () => typeof window === 'undefined' || window.XMAS !== false;
let snowTex = null;
function snowTexture() {
  if (snowTex) return snowTex;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, r = 6 + Math.random() * 26, a = Math.random();
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(255,255,255,${0.25 + a * 0.5})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(190,215,240,${Math.random() * 0.25})`; g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 10, 0, 7); g.fill(); }
  snowTex = new THREE.CanvasTexture(c); snowTex.wrapS = snowTex.wrapT = THREE.RepeatWrapping; snowTex.colorSpace = THREE.SRGBColorSpace;
  return snowTex;
}
const RED = 0xd42a2a, GREEN = 0x1f8a3c, GOLD = 0xffc23a;
export function xmasClear(world) { if (world.xmas) { world.scene.remove(world.xmas); world.xmas.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); world.xmas = null; } }
export function xmasDecor(world) {
  if (world.xmas) { world.scene.remove(world.xmas); world.xmas.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); world.xmas = null; }
  if (!on() || !world.def) return;
  const def = world.def, W = world.W, D = world.D, H = def.wallH || 6, root = new THREE.Group(), x = { root };
  // snow on the ground
  const t = snowTexture().clone(); t.needsUpdate = true; t.repeat.set(W / 9, D / 9);
  const snow = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  snow.rotation.x = -Math.PI / 2; snow.position.y = 0.02; snow.receiveShadow = true; snow.renderOrder = 1; root.add(snow);
  // garland: a green band with red bows along the top of every wall (inside face)
  const gm = new THREE.MeshLambertMaterial({ color: GREEN }), rm = new THREE.MeshLambertMaterial({ color: RED });
  const band = (w, d, px, pz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.45, d), gm); m.position.set(px, H - 0.35, pz); root.add(m); };
  band(W, 0.25, 0, -D / 2 + 0.12); band(W, 0.25, 0, D / 2 - 0.12); band(0.25, D, -W / 2 + 0.12, 0); band(0.25, D, W / 2 - 0.12, 0);
  // blinking lights and bows along the walls
  const pts = [], bows = [];
  const line = (ax, az, bx, bz, nx, nz) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.floor(len / 1.3));
    for (let i = 0; i <= n; i++) { const k = i / n; pts.push([ax + (bx - ax) * k + nx * 0.3, H - 0.62 - 0.18 * Math.sin(k * n * 0.9), az + (bz - az) * k + nz * 0.3]); if (i % 5 === 2) bows.push([ax + (bx - ax) * k + nx * 0.28, az + (bz - az) * k + nz * 0.28]); }
  };
  line(-W / 2, -D / 2, W / 2, -D / 2, 0, 1); line(-W / 2, D / 2, W / 2, D / 2, 0, -1); line(-W / 2, -D / 2, -W / 2, D / 2, 1, 0); line(W / 2, -D / 2, W / 2, D / 2, -1, 0);
  const lights = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 6, 4), new THREE.MeshBasicMaterial({ toneMapped: false }), pts.length);
  const M = new THREE.Matrix4(), cols = [new THREE.Color(RED).multiplyScalar(2.2), new THREE.Color(0x39e06a).multiplyScalar(2), new THREE.Color(GOLD).multiplyScalar(2.2)];
  pts.forEach((p, i) => { M.makeTranslation(p[0], p[1], p[2]); lights.setMatrixAt(i, M); lights.setColorAt(i, cols[i % 3]); });
  root.add(lights); x.lights = lights; x.cols = cols; x.blink = 0; x.phase = 0;
  const bow = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.36, 0.12), rm, bows.length);
  bows.forEach((b, i) => { M.makeTranslation(b[0], H - 0.2, b[1]); bow.setMatrixAt(i, M); }); root.add(bow);
  // big decorated trees just outside the four corners
  const treeM = new THREE.MeshLambertMaterial({ color: 0x17733a }), trunkM = new THREE.MeshLambertMaterial({ color: 0x5a3a22 }), starM = new THREE.MeshBasicMaterial({ color: GOLD, toneMapped: false });
  const orn = [], th = H + 7;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const tx = sx * (W / 2 + 4.5), tz = sz * (D / 2 + 4.5);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 1.6, 8), trunkM); tr.position.set(tx, 0.8, tz); root.add(tr);
    for (let k = 0; k < 3; k++) {
      const h = th * (0.5 - k * 0.1), r = 3.6 - k * 1.05, y = 1.4 + k * th * 0.24;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), treeM); cone.position.set(tx, y + h / 2, tz); cone.castShadow = true; root.add(cone);
      for (let j = 0; j < 9; j++) { const a = j / 9 * Math.PI * 2 + k, rr = r * 0.78; orn.push([tx + Math.cos(a) * rr, y + h * 0.22, tz + Math.sin(a) * rr, j % 3]); }
    }
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.7), starM); star.position.set(tx, 1.4 + th * 0.48 + th * 0.3 + 0.4, tz); root.add(star);
  }
  const om = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshStandardMaterial({ metalness: 0.6, roughness: 0.25 }), orn.length);
  const oc = [new THREE.Color(RED), new THREE.Color(GOLD), new THREE.Color(0xe8e8ff)];
  orn.forEach((o, i) => { M.makeTranslation(o[0], o[1], o[2]); om.setMatrixAt(i, M); om.setColorAt(i, oc[o[3]]); }); root.add(om);
  // gifts tucked against the walls
  const gifts = [], gc = [RED, GREEN, 0x2c6fd6, GOLD, 0xb43cd0];
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 16; i++) {
    const side = i % 4, k = rnd() - 0.5, s = 0.55 + rnd() * 0.45;
    const px = side < 2 ? k * W * 0.9 : (side === 2 ? -1 : 1) * (W / 2 - 0.6), pz = side < 2 ? (side === 0 ? -1 : 1) * (D / 2 - 0.6) : k * D * 0.9;
    gifts.push([px, s, pz, gc[i % gc.length]]);
  }
  const box = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), gifts.length);
  const rib = new THREE.InstancedMesh(new THREE.BoxGeometry(1.04, 1.04, 0.2), new THREE.MeshLambertMaterial({ color: GOLD }), gifts.length * 2);
  const S = new THREE.Matrix4(), R = new THREE.Matrix4().makeRotationY(Math.PI / 2);
  gifts.forEach((g, i) => {
    M.makeTranslation(g[0], g[1] / 2, g[2]).multiply(S.makeScale(g[1], g[1], g[1])); box.setMatrixAt(i, M); box.setColorAt(i, new THREE.Color(g[3]));
    rib.setMatrixAt(i * 2, M); rib.setMatrixAt(i * 2 + 1, M.clone().multiply(R));
  });
  box.castShadow = true; root.add(box, rib);
  // falling snow (outdoor maps)
  if (!def.indoor) {
    const n = 1400, p = new Float32Array(n * 3), sp = new Float32Array(n), ex = 12;
    for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * (W + ex * 2); p[i * 3 + 1] = Math.random() * 28; p[i * 3 + 2] = (Math.random() - 0.5) * (D + ex * 2); sp[i] = 1 + Math.random() * 1.6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const flakes = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.13, transparent: true, opacity: 0.9, depthWrite: false }));
    flakes.frustumCulled = false; root.add(flakes); x.flakes = flakes; x.sp = sp; x.ext = [W / 2 + ex, D / 2 + ex];
  }
  world.scene.add(root); world.xmas = root; world.xmasData = x;
}
export function xmasTick(world, dt) {
  const x = world.xmasData; if (!world.xmas || !x) return;
  if (x.flakes) {
    const a = x.flakes.geometry.attributes.position, p = a.array, t = performance.now() / 1000;
    for (let i = 0, n = x.sp.length; i < n; i++) {
      const j = i * 3; p[j + 1] -= x.sp[i] * dt; p[j] += Math.sin(t * 0.7 + i) * 0.25 * dt;
      if (p[j + 1] < 0) { p[j + 1] = 28; p[j] = (Math.random() * 2 - 1) * x.ext[0]; p[j + 2] = (Math.random() * 2 - 1) * x.ext[1]; }
    }
    a.needsUpdate = true;
  }
  x.blink += dt;
  if (x.blink > 0.6) {
    x.blink = 0; x.phase = (x.phase + 1) % 3;
    const L = x.lights, n = L.count;
    for (let i = 0; i < n; i++) L.setColorAt(i, x.cols[(i + x.phase) % 3]);
    L.instanceColor.needsUpdate = true;
  }
}
