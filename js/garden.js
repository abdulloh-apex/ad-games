// The Blood Rose garden: grass, vines and roses that grow out of the ground where the rare shot lands, then fade away
import * as THREE from 'three';
export function makeGarden() {
  const root = new THREE.Group();
  const mat = (c, r = 0.8) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 });
  const grassM = [mat(0x2e7d32), mat(0x3f9b43), mat(0x1f5f2a)], redM = [mat(0xa50f33, 0.55), mat(0xc81f45, 0.5), mat(0x6e0a20, 0.6)], leafM = mat(0x2a6b3a), stemM = mat(0x24502c);
  const items = [];
  const add = (m, delay) => { m.scale.setScalar(0.001); root.add(m); items.push({ m, delay, s: m.userData.s || 1 }); };
  const patch = new THREE.Mesh(new THREE.CircleGeometry(2.4, 40).rotateX(-Math.PI / 2), mat(0x2b6a30, 1)); patch.position.y = 0.02; add(patch, 0);
  const blade = new THREE.ConeGeometry(0.035, 0.42, 3).translate(0, 0.21, 0);
  for (let i = 0; i < 140; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 2.3, b = new THREE.Mesh(blade, grassM[i % 3]); b.position.set(Math.cos(a) * r, 0.02, Math.sin(a) * r); b.rotation.set((Math.random() - 0.5) * 0.5, Math.random() * 6, (Math.random() - 0.5) * 0.5); b.userData.s = 0.6 + Math.random() * 0.8; add(b, 0.1 + r * 0.12); }
  // vines curling up out of the ground
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, r = 0.6 + Math.random() * 1.4, h = 0.5 + Math.random() * 0.7, P = [];
    for (let k = 0; k <= 10; k++) { const t = k / 10; P.push(new THREE.Vector3(Math.cos(a) * r + Math.cos(a + t * 6) * 0.15, t * h, Math.sin(a) * r + Math.sin(a + t * 6) * 0.15)); }
    const v = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 24, 0.018, 5), stemM); add(v, 0.3 + i * 0.05);
    for (let k = 2; k < 10; k += 3) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6).scale(1, 0.25, 0.55), leafM); lf.position.copy(P[k]); lf.rotation.y = a + k; add(lf, 0.5 + i * 0.05); } }
  // roses on stems, opening up
  const petalG = new THREE.SphereGeometry(0.07, 10, 8, 0, Math.PI * 0.7, 0.2, 1.5);
  for (let i = 0; i < 16; i++) { const a = Math.random() * 6.283, r = 0.3 + Math.sqrt(Math.random()) * 1.9, h = 0.35 + Math.random() * 0.55, rose = new THREE.Group();
    rose.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, h, 5).translate(0, h / 2, 0), stemM); rose.add(stem);
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6).scale(1, 0.22, 0.5), leafM); lf.position.set(0.05, h * 0.5, 0); lf.rotation.z = -0.5; rose.add(lf);
    const head = new THREE.Group(); head.position.y = h;
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), redM[2]));
    for (let j = 0; j < 9; j++) { const p = new THREE.Mesh(petalG, redM[j % 2]); p.side = THREE.DoubleSide; p.material = p.material.clone(); p.material.side = THREE.DoubleSide; p.rotation.set(j < 4 ? 0.1 : 0.45, (j / 9) * 6.283 + (j < 4 ? 0 : 0.35), 0); p.scale.setScalar(j < 4 ? 0.75 : 1.05); head.add(p); }
    head.scale.setScalar(1.8); rose.add(head); rose.rotation.y = Math.random() * 6; rose.userData.s = 0.9 + Math.random() * 0.5; add(rose, 0.6 + r * 0.15);
  }
  return { root, items, t: 0, life: 28 };
}
export function growGarden(gd, dt) {
  gd.t += dt;
  const fade = gd.t > gd.life - 2 ? Math.max(0, (gd.life - gd.t) / 2) : 1;
  for (const it of gd.items) { const k = Math.min(1, Math.max(0, (gd.t - it.delay) / 1.2)), e = 1 - Math.pow(1 - k, 3); it.m.scale.setScalar(Math.max(0.001, e * it.s * fade)); }
}
