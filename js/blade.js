// Katana deflect + scythe dash: how they look (the rules are in main.js)
import * as THREE from 'three';

export const DEFLECT = { time: 1, cd: 4 }, DASH = { time: 0.2, cd: 4, speed: 26 };

// round sword trails: bright edge, fading tail
let swirlTex = null;
const h1 = (x, y) => { const s = Math.sin(x * 127.1 + (((y % 5) + 5) % 5) * 311.7) * 43758.5453; return s - Math.floor(s); }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h1(i, j) * (1 - u) + h1(i + 1, j) * u) * (1 - v) + (h1(i, j + 1) * (1 - u) + h1(i + 1, j + 1) * u) * v; };
function tex() {
  if (swirlTex) return swirlTex;
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'), im = g.createImageData(N, N), D = im.data;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (x + 0.5) / N * 2 - 1, dy = (y + 0.5) / N * 2 - 1, r = Math.hypot(dx, dy);
    if (r > 1) continue;
    let a = (Math.atan2(dy, dx) / (Math.PI * 2) + 1) % 1; // 0..1 around
    const tail = Math.pow((a * 2) % 1, 2.6);              // two blades
    const st = vn(r * 19 + a * 2, a * 5) * 0.6 + vn(r * 43, a * 9 + 3) * 0.4, streak = 0.35 + 1.05 * Math.max(0, Math.min(1, (st - 0.34) / 0.4)); // fine silk threads
    const band = Math.min(1, r / 0.22) * (r < 0.9 ? 1 : Math.max(0, (1 - r) / 0.1));
    const rim = Math.exp(-Math.pow((r - 0.9) / 0.035, 2));
    const v = Math.min(1, tail * band * (0.22 + 0.5 * r * r) * streak + rim * (0.25 + tail * 0.75));
    const i = (y * N + x) * 4;
    D[i] = D[i + 1] = D[i + 2] = 255 * v; D[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  swirlTex = new THREE.CanvasTexture(c); swirlTex.colorSpace = THREE.SRGBColorSpace;
  return swirlTex;
}
const geo = new THREE.PlaneGeometry(2, 2);
// the spinning shield of light. size = radius in metres
export function makeSwirl(size, color = 0x7fe3ff, onTop = false) {
  const g = new THREE.Group(), mk = (s, col, z) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex(), color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: !onTop, side: THREE.DoubleSide, toneMapped: false }));
    m.scale.setScalar(size * s); m.position.z = z; m.renderOrder = 20; g.add(m); return m;
  };
  g.userData = { a: mk(1, color, 0), b: mk(0.72, 0xffffff, 0.01), size, flash: 0 };
  g.visible = false;
  return g;
}
// k = how visible (0..1), spin = angle of the blade
export function drawSwirl(g, k, spin, dt) {
  const u = g.userData;
  u.flash = Math.max(0, u.flash - dt * 5);
  g.visible = k > 0.01;
  if (!g.visible) return;
  const f = u.flash;
  u.a.rotation.z = spin; u.b.rotation.z = spin * 1.35 + 0.8;
  const far = u.size > 0.8 ? 1.6 : 1; // other players: stronger, so everyone can see it
  u.a.material.opacity = Math.min(1, k * (0.6 + f * 0.4) * far); u.b.material.opacity = Math.min(1, k * (0.28 + f * 0.6) * far);
  g.scale.setScalar((0.86 + 0.14 * k) * (1 + f * 0.16));
}
// 0..1 in, hold, out
export const deflectAmt = (left) => { const p = 1 - left / DEFLECT.time; return left <= 0 ? 0 : Math.min(1, p / 0.1) * Math.min(1, (1 - p) / 0.14); };
// angle of the blade during the second: starts fast, 4 turns, slows down at the end
export const deflectSpin = (left) => { const p = 1 - left / DEFLECT.time; return (1 - Math.pow(1 - p, 1.5)) * Math.PI * 8; };
