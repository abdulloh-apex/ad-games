import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const WEAPONS = {
  rifle: {
    key: 'rifle', name: 'ASSAULT RIFLE', short: 'AR', type: 'gun', auto: true, dmg: 19, head: 1.6, rate: 0.1, mag: 30, reload: 1.75,
    spread: 0.02, adsSpread: 0.0035, moveSpread: 0.03, recoil: 0.0115, range: 140, falloff: [28, 60, 0.72], adsFov: 0.72, speed: 1, draw: 0.38,
  },
  pistol: {
    key: 'pistol', name: 'HANDGUN', short: 'HG', type: 'gun', auto: false, dmg: 24, head: 1.75, rate: 0.15, mag: 12, reload: 1.3,
    spread: 0.011, adsSpread: 0.003, moveSpread: 0.018, recoil: 0.02, range: 110, falloff: [22, 50, 0.75], adsFov: 0.85, speed: 1.06, draw: 0.25,
  },
  knife: { key: 'knife', name: 'KNIFE', short: 'KN', type: 'melee', dmg: 50, rate: 0.5, range: 2.7, speed: 1.18, draw: 0.2 },
  grenade: { key: 'grenade', name: 'GRENADE', short: 'GR', type: 'throw', rate: 0.75, dmg: 105, radius: 6.5, fuse: 2.0, speed: 1.08, draw: 0.25, count: 2 },
};

const _col = new THREE.Color();
function part(geo, color, x, y, z, rx = 0, ry = 0, rz = 0) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  g.translate(x, y, z);
  _col.setHex(color);
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c[i * 3] = _col.r; c[i * 3 + 1] = _col.g; c[i * 3 + 2] = _col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}
const bx = (w, h, d, color, x, y, z, rx, ry, rz) => part(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz);

const DARK = 0x4a515c, MID = 0x5d6572, BLACK = 0x2c3036, ACC = 0xf2b33d;
const BUILD = {
  rifle() {
    return {
      parts: [
        bx(0.08, 0.11, 0.42, DARK, 0, 0.02, -0.1),
        bx(0.082, 0.022, 0.2, ACC, 0, -0.02, -0.08),
        bx(0.075, 0.085, 0.26, MID, 0, 0.012, -0.42),
        bx(0.036, 0.036, 0.17, BLACK, 0, 0.025, -0.63),
        bx(0.05, 0.05, 0.05, BLACK, 0, 0.025, -0.73),
        bx(0.055, 0.19, 0.09, BLACK, 0, -0.12, -0.13, 0.18),
        bx(0.05, 0.13, 0.06, BLACK, 0, -0.09, 0.04, -0.3),
        bx(0.065, 0.11, 0.24, DARK, 0, 0.0, 0.23),
        bx(0.07, 0.05, 0.03, BLACK, 0, -0.01, 0.36),
        bx(0.05, 0.02, 0.11, BLACK, 0, 0.085, -0.06),
        bx(0.008, 0.05, 0.06, BLACK, 0.027, 0.118, -0.06),
        bx(0.008, 0.05, 0.06, BLACK, -0.027, 0.118, -0.06),
        bx(0.062, 0.008, 0.06, BLACK, 0, 0.146, -0.06),
      ],
      muzzle: new THREE.Vector3(0, 0.025, -0.77),
      dot: new THREE.Vector3(0, 0.118, -0.06),
    };
  },
  pistol() {
    return {
      parts: [
        bx(0.05, 0.055, 0.25, 0x30343b, 0, 0.045, -0.08),
        bx(0.046, 0.032, 0.2, BLACK, 0, 0.005, -0.07),
        bx(0.046, 0.13, 0.07, BLACK, 0, -0.065, 0.02, -0.22),
        bx(0.052, 0.01, 0.05, ACC, 0, 0.074, 0.02),
        bx(0.01, 0.016, 0.012, 0xffffff, 0, 0.08, -0.19),
        bx(0.01, 0.016, 0.012, 0xffffff, 0.013, 0.08, 0.03),
        bx(0.01, 0.016, 0.012, 0xffffff, -0.013, 0.08, 0.03),
      ],
      muzzle: new THREE.Vector3(0, 0.045, -0.21),
    };
  },
  knife() {
    return {
      parts: [
        bx(0.036, 0.042, 0.13, BLACK, 0, 0, 0.02),
        bx(0.05, 0.065, 0.016, 0x555b66, 0, 0, -0.05),
        bx(0.012, 0.048, 0.22, 0xd4dbe3, 0, 0.004, -0.165),
        bx(0.011, 0.026, 0.05, 0xd4dbe3, 0, 0.014, -0.295),
        bx(0.013, 0.008, 0.2, ACC, 0, -0.018, -0.16),
      ],
      muzzle: new THREE.Vector3(0, 0, -0.3),
    };
  },
  grenade() {
    return {
      parts: [
        part(new THREE.IcosahedronGeometry(0.058, 1), 0x4f7d3a, 0, 0, 0),
        part(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 8), 0x8a8f98, 0, 0.065, 0),
        bx(0.012, 0.07, 0.02, 0x8a8f98, 0.025, 0.04, 0, 0, 0, -0.3),
        part(new THREE.TorusGeometry(0.014, 0.004, 4, 8), 0xd0d4da, -0.02, 0.085, 0),
      ],
      muzzle: new THREE.Vector3(0, 0, 0),
    };
  },
};

const cache = {};
export const gunMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.15 });
const dotMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });

export function getWeaponGeometry(key) {
  if (!cache[key]) {
    const b = BUILD[key]();
    cache[key] = { geo: mergeGeometries(b.parts), muzzle: b.muzzle, dot: b.dot };
    cache[key].geo.computeVertexNormals();
  }
  return cache[key];
}

export function makeWeaponMesh(key, withDot = false) {
  const g = getWeaponGeometry(key);
  const m = new THREE.Mesh(g.geo, gunMaterial);
  m.userData.muzzle = g.muzzle;
  if (withDot && g.dot) {
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.006, 0.002), dotMat);
    d.position.copy(g.dot);
    m.add(d);
  }
  return m;
}

// small 2D icons for the HUD slots
export function drawIcon(canvas, key) {
  const g = canvas.getContext('2d');
  const W = (canvas.width = 116), H = (canvas.height = 60);
  g.clearRect(0, 0, W, H);
  g.fillStyle = '#fff';
  g.save();
  g.translate(W / 2, H / 2);
  const r = (x, y, w, h) => g.fillRect(x, y, w, h);
  if (key === 'rifle') {
    r(-46, -6, 62, 10); r(16, -4, 26, 6); r(-50, -6, 10, 16); r(-14, 4, 8, 16); r(2, 4, 7, 10); r(-30, -12, 12, 6);
  } else if (key === 'pistol') {
    r(-20, -10, 40, 10); r(-18, 0, 12, 20); r(4, 0, 6, 6);
  } else if (key === 'knife') {
    g.rotate(-0.3);
    r(-30, -4, 18, 8); r(-12, -8, 4, 16);
    g.beginPath(); g.moveTo(-8, -5); g.lineTo(32, -3); g.lineTo(26, 5); g.lineTo(-8, 5); g.fill();
  } else {
    g.beginPath(); g.arc(0, 4, 13, 0, Math.PI * 2); g.fill(); r(-5, -14, 10, 8); r(4, -12, 10, 4);
  }
  g.restore();
}
