// David's Weapon: a small sun that floats behind the player, with 8 orbs circling it. It fires yellow laser beams.
import * as THREE from 'three';

const glowMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
// soft noise for the sun's boiling surface
const hash = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
function vnoise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz, s = (t) => t * t * (3 - 2 * t), u = s(fx), v = s(fy), w = s(fz);
  const l = (a, b, t) => a + (b - a) * t, h = (a, b, c) => hash(ix + a, iy + b, iz + c);
  return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const fbm = (x, y, z) => vnoise(x, y, z) * 0.55 + vnoise(x * 2.3, y * 2.3, z * 2.3) * 0.3 + vnoise(x * 5.1, y * 5.1, z * 5.1) * 0.15;
// a ball coloured like a star: white-hot in the middle of the face, deep orange at the rim, with grainy hot and cool patches
function starBall(r, seg, hot, mid, rim, grain, spots = 0) {
  const g = new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), P = g.attributes.position, col = new Float32Array(P.count * 3), H = new THREE.Color(hot), Mi = new THREE.Color(mid), R = new THREE.Color(rim), c = new THREE.Color(), n = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    n.fromBufferAttribute(P, i).normalize();
    const f = Math.abs(n.z), gr = fbm(n.x * grain + 3, n.y * grain, n.z * grain), sp = spots ? Math.max(0, fbm(n.x * 2.2 + 9, n.y * 2.2, n.z * 2.2) - 0.72) * 6 : 0;
    c.copy(R).lerp(Mi, Math.min(1, f * 1.6)).lerp(H, Math.max(0, f - 0.55) * 2.2);
    c.multiplyScalar(0.62 + gr * 0.5 - sp * 0.5);
    col.set([c.r, c.g, c.b], i * 3);
    P.setXYZ(i, P.getX(i) * (1 + (gr - 0.5) * 0.03), P.getY(i) * (1 + (gr - 0.5) * 0.03), P.getZ(i) * (1 + (gr - 0.5) * 0.03));
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
}
// the sun with a glowing corona, soft light rays, flares at its edge, and 8 orbs that keep circling it
export function makeSun(light = false) {
  const g = new THREE.Group(), seg = light ? 20 : 56;
  const core = starBall(0.22, seg, 0xfff3c0, 0xffb21c, 0xc0380a, 9, 1); g.add(core);
  // corona: layered glow that fades outward
  for (const [r, o, c] of [[0.245, 0.2, 0xffd060], [0.29, 0.16, 0xffb030], [0.36, 0.11, 0xff9a1a], [0.47, 0.065, 0xff8a10], [0.62, 0.035, 0xffb020]]) g.add(new THREE.Mesh(new THREE.SphereGeometry(r, light ? 14 : 28, light ? 10 : 20), glowMat(c, o)));
  // light rays: long soft beams that slowly turn
  const rays = new THREE.Group();
  for (let i = 0; i < 12; i++) { const L = i % 3 ? 0.26 : 0.42, an = (i / 12) * Math.PI * 2 + (i % 2) * 0.12, c = new THREE.Mesh(new THREE.ConeGeometry(0.05, L, 8, 1, true), glowMat(0xffc84a, i % 3 ? 0.18 : 0.26)); c.position.set(Math.cos(an) * (0.2 + L / 2), Math.sin(an) * (0.2 + L / 2), 0); c.rotation.z = an + Math.PI / 2; c.rotation.y = Math.PI; c.scale.z = 0.35; rays.add(c); }
  g.add(rays);
  // flares: small glowing arcs leaping off the edge
  const flares = new THREE.Group();
  for (const [an, s] of [[0.6, 1], [2.3, 0.8], [3.9, 1.1], [5.3, 0.7]]) { const f = new THREE.Mesh(new THREE.TorusGeometry(0.045 * s, 0.009 * s, 6, 16, Math.PI), glowMat(0xff7a1a, 0.8)); f.position.set(Math.cos(an) * 0.215, Math.sin(an) * 0.215, 0.02); f.rotation.z = an - Math.PI / 2; flares.add(f); }
  g.add(flares);
  // a faint path where the orbs travel
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.004, 6, light ? 48 : 96), glowMat(0xffd25a, 0.35)));
  // 8 orbs: each a tiny star of its own with a glow around it
  const orbs = new THREE.Group(), halo = glowMat(0xffc83a, 0.3), halo2 = glowMat(0xffa820, 0.12);
  for (let i = 0; i < 8; i++) { const an = (i / 8) * Math.PI * 2, o = starBall(0.055, light ? 12 : 20, 0xffffff, 0xffe066, 0xff9a1a, 11); o.position.set(Math.cos(an) * 0.55, Math.sin(an) * 0.55, 0); o.add(new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 8), halo), new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), halo2)); orbs.add(o); }
  g.add(orbs);
  g.userData = { core, rays, orbs, flares };
  return g;
}
// spin the orbs (a bit faster than a slow turn), turn the rays, flicker the flares, and let the sun breathe
export function updateSun(g, t) {
  const u = g.userData; if (!u.orbs) return;
  u.orbs.rotation.z = t * 2.6; u.rays.rotation.z = -t * 0.35; u.core.rotation.z = t * 0.12; u.core.scale.setScalar(1 + Math.sin(t * 4) * 0.025);
  u.flares.children.forEach((f, i) => { f.scale.setScalar(0.7 + 0.5 * (0.5 + 0.5 * Math.sin(t * (2.2 + i * 0.7) + i))); });
  for (const o of u.orbs.children) { o.rotation.z = -t * 2.6; o.scale.setScalar(1 + Math.sin(t * 7 + o.position.x * 9) * 0.1); }
}
// where the sun sits on a player: behind the back, a little below the top of the head
export const SUN_SPOT = { x: 0, y: 1.78, z: 0.55 };
// the weapon mesh used by the game: the sun, with the place the lasers come from
export function sunWeaponMesh(light = false) {
  const g = new THREE.Group(), s = makeSun(light); g.add(s);
  g.userData.sun = s; g.userData.muzzle = new THREE.Vector3(0.38, 0.38, -0.12); g.userData.subs = {}; g.userData.trail = null;
  return g;
}
// a yellow laser beam from a to b: a white-hot core inside a yellow glow (pictures)
export function makeBeam(a, b) {
  const g = new THREE.Group(), d = new THREE.Vector3().subVectors(b, a), L = d.length();
  for (const [r, m] of [[0.018, new THREE.MeshBasicMaterial({ color: 0xfffbe0, toneMapped: false })], [0.05, glowMat(0xffd21a, 0.55)], [0.11, glowMat(0xffa800, 0.2)]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 10, 1, true), m); c.position.y = L / 2; g.add(c); }
  g.position.copy(a); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return g;
}
