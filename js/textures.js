import * as THREE from 'three';
import { worldShader } from './detail.js';

// Procedural surface textures (near-white so the map's vertex colors tint them) + matching normal maps.
const N = 256;
function canvas(n = N) { const c = document.createElement('canvas'); c.width = c.height = n; return c; }
function noise(g, n, amt, base = 0) {
  n = g.canvas.width; // the picture can be bigger than the units we draw in
  const img = g.getImageData(0, 0, n, n), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const v = (Math.random() - 0.5) * amt + base; d[i] += v; d[i + 1] += v; d[i + 2] += v; }
  g.putImageData(img, 0, 0);
}
function blotches(g, n, count, rMin, rMax, light, alpha) {
  for (let i = 0; i < count; i++) {
    const x = Math.random() * n, y = Math.random() * n, r = rMin + Math.random() * (rMax - rMin);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const c = light ? '255,255,255' : '0,0,0';
    gr.addColorStop(0, `rgba(${c},${alpha})`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr;
    for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { g.save(); g.translate(ox, oy); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
  }
}
function heightToNormal(src, strength) {
  const n = src.width, g = src.getContext('2d'), d = g.getImageData(0, 0, n, n).data;
  const out = canvas(n), og = out.getContext('2d'), img = og.createImageData(n, n), o = img.data;
  const h = (x, y) => d[(((y + n) % n) * n + ((x + n) % n)) * 4] / 255;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (h(x + 1, y) - h(x - 1, y)) * strength, dy = (h(x, y + 1) - h(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
    o[i] = (-dx / l * 0.5 + 0.5) * 255; o[i + 1] = (dy / l * 0.5 + 0.5) * 255; o[i + 2] = (1 / l * 0.5 + 0.5) * 255; o[i + 3] = 255;
  }
  og.putImageData(img, 0, 0);
  return out;
}

const GEN = {
  block(g, n) {
    g.fillStyle = '#ededed'; g.fillRect(0, 0, n, n);
    const rows = 4, h = n / rows, w = n / 2;
    for (let r = 0; r < rows; r++) for (let c = -1; c < 3; c++) {
      const v = 205 + Math.random() * 35 | 0, x = c * w + (r % 2 ? w / 2 : 0);
      g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + 3, r * h + 3, w - 6, h - 6);
    }
    noise(g, n, 24);
  },
  corrugated(g, n) {
    for (let x = 0; x < n; x++) { const v = 200 + Math.sin((x / n) * Math.PI * 2 * 12) * 40 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, n); }
    noise(g, n, 10); blotches(g, n, 10, 20, 50, false, 0.06);
  },
  lava(g, n) {
    g.fillStyle = '#ff9a1a'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 140; i++) {
      const x = Math.random() * n, y = Math.random() * n, r = 6 + Math.random() * 16;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,240,120,0.9)'); gr.addColorStop(0.7, 'rgba(255,170,30,0.5)'); gr.addColorStop(1, 'rgba(200,60,0,0.6)');
      g.fillStyle = gr;
      for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { g.beginPath(); g.arc(x + ox, y + oy, r, 0, Math.PI * 2); g.fill(); }
    }
  },
  grid(g, n) {
    // cast concrete panels: thin dark joints with a light lip, round tie holes, small pits and scuffs
    g.fillStyle = '#dcdde1'; g.fillRect(0, 0, n, n); blotches(g, n, 26, 14, 60, false, 0.05); blotches(g, n, 20, 14, 60, true, 0.07);
    for (const [px, py] of [[0, 0], [n / 2, 0], [0, n / 2], [n / 2, n / 2]]) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${0.02 + Math.random() * 0.05})`; g.fillRect(px, py, n / 2, n / 2); }
    for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(30,32,40,${0.08 + Math.random() * 0.22})`; g.beginPath(); g.arc(Math.random() * n, Math.random() * n, 0.4 + Math.random() * 1.1, 0, 7); g.fill(); }
    g.lineWidth = 0.6; for (let i = 0; i < 26; i++) { const x = Math.random() * n, y = Math.random() * n, a = Math.random() * 6.3, l = 6 + Math.random() * 26; g.strokeStyle = `rgba(${Math.random() < 0.5 ? '60,62,70' : '255,255,255'},${0.1 + Math.random() * 0.16})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    noise(g, n, 13);
    for (const p of [0, n / 2, n]) { g.fillStyle = 'rgba(24,26,34,0.6)'; g.fillRect(p - 1, 0, 2, n); g.fillRect(0, p - 1, n, 2); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(p + 1, 0, 1, n); g.fillRect(0, p + 1, n, 1); }
    for (const bx of [0, n / 2]) for (const by of [0, n / 2]) for (const [ox, oy] of [[18, 18], [n / 2 - 18, 18], [18, n / 2 - 18], [n / 2 - 18, n / 2 - 18]]) {
      const x = bx + ox, y = by + oy; g.fillStyle = 'rgba(20,22,28,0.42)'; g.beginPath(); g.arc(x, y, 2.1, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 0.8; g.beginPath(); g.arc(x, y + 0.5, 2.6, 0.2, 2.9); g.stroke();
    }
  },
  tile(g, n) {
    g.fillStyle = '#ececec'; g.fillRect(0, 0, n, n); noise(g, n, 12); blotches(g, n, 10, 20, 60, false, 0.04);
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(0, 0, n, 3); g.fillRect(0, 0, 3, n);
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(0, 3, n, 2); g.fillRect(3, 0, 2, n);
  },
  concrete(g, n) {
    g.fillStyle = '#e0e0e0'; g.fillRect(0, 0, n, n); blotches(g, n, 40, 10, 50, false, 0.07); blotches(g, n, 25, 10, 40, true, 0.08); noise(g, n, 22);
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 0, n, 2); g.fillRect(0, 0, 2, n);
  },
  grass(g, n) {
    g.fillStyle = '#c9c9c9'; g.fillRect(0, 0, n, n); blotches(g, n, 30, 15, 45, false, 0.12); blotches(g, n, 30, 15, 45, true, 0.12);
    for (let i = 0; i < 5000; i++) {
      const x = Math.random() * n, y = Math.random() * n, l = 3 + Math.random() * 6, a = -Math.PI / 2 + (Math.random() - 0.5) * 0.9;
      const v = 150 + Math.random() * 105 | 0;
      g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1 + Math.random();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    noise(g, n, 16);
  },
  leaves(g, n) {
    g.fillStyle = '#bdbdbd'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 700; i++) { const v = 150 + Math.random() * 105 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(Math.random() * n, Math.random() * n, 4 + Math.random() * 6, 2 + Math.random() * 4, Math.random() * 3, 0, Math.PI * 2); g.fill(); }
    noise(g, n, 20);
  },
  snow(g, n) {
    g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, n, n); blotches(g, n, 40, 12, 50, false, 0.05); blotches(g, n, 30, 10, 40, true, 0.1); noise(g, n, 10);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.5 + Math.random() * 0.5})`; g.fillRect(Math.random() * n, Math.random() * n, 1.5, 1.5); }
  },
  ice(g, n) {
    g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, n, n); blotches(g, n, 30, 20, 60, true, 0.12); blotches(g, n, 20, 20, 60, false, 0.06);
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1;
    for (let i = 0; i < 14; i++) { let x = Math.random() * n, y = Math.random() * n; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (Math.random() - 0.5) * 50; y += (Math.random() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); }
    noise(g, n, 6);
  },
  asphalt(g, n) {
    g.fillStyle = '#cfcfcf'; g.fillRect(0, 0, n, n); noise(g, n, 60); blotches(g, n, 20, 20, 60, false, 0.08);
  },
  brick(g, n) {
    g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, n, n);
    const rows = 8, h = n / rows, w = n / 4;
    for (let r = 0; r < rows; r++) for (let c = -1; c < 5; c++) {
      const v = 175 + Math.random() * 50 | 0, x = c * w + (r % 2 ? w / 2 : 0);
      g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + 2, r * h + 2, w - 4, h - 4);
    }
    noise(g, n, 18);
  },
  wood(g, n) {
    g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, n, n);
    const planks = 4, h = n / planks;
    for (let p = 0; p < planks; p++) {
      const v = 185 + Math.random() * 50 | 0;
      g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, p * h, n, h);
      for (let k = 0; k < 14; k++) {
        const y0 = p * h + Math.random() * h, amp = 1 + Math.random() * 3, fr = 0.02 + Math.random() * 0.04, ph = Math.random() * 6, dv = v - 20 - Math.random() * 30 | 0;
        g.strokeStyle = `rgba(${dv},${dv},${dv},0.5)`; g.lineWidth = 1;
        g.beginPath(); for (let x = 0; x <= n; x += 4) g.lineTo(x, y0 + Math.sin(x * fr + ph) * amp); g.stroke();
      }
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, p * h, n, 2);
      const cut = Math.random() * n; g.fillRect(cut, p * h, 2, h);
    }
    noise(g, n, 10);
  },
  stone(g, n) {
    g.fillStyle = '#d6d6d6'; g.fillRect(0, 0, n, n); blotches(g, n, 50, 10, 50, false, 0.1); blotches(g, n, 30, 10, 40, true, 0.1); noise(g, n, 26);
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1;
    for (let i = 0; i < 9; i++) { let x = Math.random() * n, y = Math.random() * n; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.random() - 0.5) * 30; y += (Math.random() - 0.5) * 30; g.lineTo(x, y); } g.stroke(); }
  },
  carpet(g, n) {
    g.fillStyle = '#dadada'; g.fillRect(0, 0, n, n); noise(g, n, 40); blotches(g, n, 14, 15, 45, false, 0.1);
  },
  wallpaper(g, n) {
    g.fillStyle = '#efefef'; g.fillRect(0, 0, n, n);
    for (let x = 0; x < n; x += 32) { g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(x, 0, 12, n); }
    g.fillStyle = 'rgba(0,0,0,0.08)';
    for (let y = 8; y < n; y += 32) for (let x = 22; x < n; x += 32) { g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 5, y); g.lineTo(x, y + 6); g.lineTo(x - 5, y); g.fill(); }
    noise(g, n, 10); blotches(g, n, 8, 20, 60, false, 0.05);
  },
  ceiling(g, n) {
    g.fillStyle = '#ededed'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 2500; i++) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(Math.random() * n, Math.random() * n, 1.5, 1.5); }
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, 0, n, 4); g.fillRect(0, 0, 4, n); g.fillRect(0, n / 2, n, 4); g.fillRect(n / 2, 0, 4, n);
  },
  metal(g, n) {
    g.fillStyle = '#d0d0d0'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 600; i++) { const v = 170 + Math.random() * 85 | 0; g.fillStyle = `rgba(${v},${v},${v},0.5)`; g.fillRect(0, Math.random() * n, n, 1); }
    noise(g, n, 8);
  },
  shingle(g, n) {
    g.fillStyle = '#cfcfcf'; g.fillRect(0, 0, n, n);
    const rows = 8, h = n / rows, w = n / 6;
    for (let r = 0; r < rows; r++) for (let c = -1; c < 7; c++) {
      const v = 160 + Math.random() * 70 | 0, x = c * w + (r % 2 ? w / 2 : 0);
      g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + 1, r * h + 1, w - 2, h - 1);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, r * h + h - 3, w, 3);
    }
    noise(g, n, 14);
  },
  pool(g, n) {
    g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, n, n);
    g.fillStyle = 'rgba(0,0,0,0.22)';
    for (let i = 0; i <= n; i += n / 8) { g.fillRect(i - 1, 0, 2, n); g.fillRect(0, i - 1, n, 2); }
    noise(g, n, 8);
  },
};
// office buildings: rows of windows. Returns the glass mask too (glass is smooth and mirrors the sky, some rooms are lit)
function facade(lit) {
  const n = 512, c = canvas(n), g = c.getContext('2d'), r = canvas(n), rg = r.getContext('2d'), e = canvas(n), eg = e.getContext('2d'), k = 4, s = n / k;
  g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, n, n); noise(g, n, 16); blotches(g, n, 18, 30, 120, false, 0.07);
  rg.fillStyle = '#00d800'; rg.fillRect(0, 0, n, n); eg.fillStyle = '#000'; eg.fillRect(0, 0, n, n);
  for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) {
    const X = x * s + 14, Y = y * s + 18, w = s - 28, h = s - 44, on = Math.random() < lit, v = 34 + Math.random() * 34 | 0;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(X - 4, Y - 4, w + 8, h + 8);
    const gr = g.createLinearGradient(0, Y, 0, Y + h); gr.addColorStop(0, `rgb(${v + 34},${v + 52},${v + 74})`); gr.addColorStop(1, `rgb(${v},${v + 10},${v + 24})`); g.fillStyle = gr; g.fillRect(X, Y, w, h);
    if (Math.random() < 0.45) { g.fillStyle = 'rgba(225,225,215,0.35)'; g.fillRect(X, Y, w, h * (0.15 + Math.random() * 0.5)); }
    g.fillStyle = '#b9bcc2'; g.fillRect(X + w / 2 - 2, Y, 4, h); g.fillRect(X, Y + h * 0.62, w, 3); g.fillStyle = '#f2f2f2'; g.fillRect(X - 8, Y + h + 4, w + 16, 6);
    rg.fillStyle = '#001800'; rg.fillRect(X, Y, w, h);
    if (on) { const c2 = Math.random() < 0.7 ? '255,214,140' : '190,220,255'; eg.fillStyle = `rgba(${c2},${0.45 + Math.random() * 0.5})`; eg.fillRect(X, Y, w, h); eg.fillStyle = '#000'; eg.fillRect(X + w / 2 - 2, Y, 4, h); }
  }
  g.fillStyle = 'rgba(0,0,0,0.16)'; for (let y = 0; y <= k; y++) g.fillRect(0, y * s - 2, n, 4);
  return [c, r, e];
}
// tile = world units one texture covers; ns = normal strength; big = sharper picture
const SPEC = {
  block: { tile: 2, ns: 3, rough: 0.9 }, corrugated: { tile: 2, ns: 4, rough: 0.55, metal: 0.25 }, lava: { tile: 6, ns: 1, rough: 0.6 },
  grid: { tile: 4, ns: 2.2, rough: 0.62, big: 1, shine: 0.34 }, facade: { tile: 12.8, rough: 1 },
  tile: { tile: 4, ns: 2, rough: 0.55 }, concrete: { tile: 4, ns: 1.8, rough: 0.82, big: 1 }, grass: { tile: 3, ns: 2.5, rough: 0.95 }, leaves: { tile: 2, ns: 3, rough: 0.9 },
  asphalt: { tile: 3, ns: 2, rough: 0.9, big: 1, shine: 0.4 }, brick: { tile: 3, ns: 4, rough: 0.88, big: 1 }, wood: { tile: 2.4, ns: 3, rough: 0.68, big: 1 }, stone: { tile: 3, ns: 3, rough: 0.86, big: 1 },
  carpet: { tile: 2, ns: 2.5, rough: 1 }, wallpaper: { tile: 2, ns: 1, rough: 0.8 }, ceiling: { tile: 2.4, ns: 2, rough: 0.9 }, metal: { tile: 1.5, ns: 1, rough: 0.42, metal: 0.75, shine: 0.35 },
  shingle: { tile: 2, ns: 4, rough: 0.85 }, pool: { tile: 2, ns: 2, rough: 0.3 },
  plastic: { tile: 4, rough: 0.35 }, snow: { tile: 4, ns: 1.2, rough: 0.9 }, ice: { tile: 5, ns: 0.8, rough: 0.12, metal: 0.1 },
};
const cache = {};
export function surfaceMaterial(type, renderer) {
  if (cache[type]) return cache[type];
  const spec = SPEC[type] || SPEC.plastic;
  let map = null, normalMap = null;
  if (GEN[type]) {
    const K = spec.big ? 2 : 1, c = canvas(N * K), g = c.getContext('2d');
    g.scale(K, K);
    GEN[type](g, N);
    map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    normalMap = new THREE.CanvasTexture(heightToNormal(c, spec.ns * (K > 1 ? 1.35 : 1)));
    for (const t of [map, normalMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); }
  }
  const m = new THREE.MeshStandardMaterial({ map, normalMap, vertexColors: true, roughness: spec.rough, metalness: spec.metal || 0 });
  if (normalMap) m.normalScale.set(0.7, 0.7);
  if (type === 'facade') {
    const [a, b, d] = facade(0.16).map((x, i) => { const t = new THREE.CanvasTexture(x); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (i !== 1) t.colorSpace = THREE.SRGBColorSpace; return t; });
    m.map = a; m.roughnessMap = b; m.emissiveMap = d; m.emissive.set(0xffffff); m.emissiveIntensity = 0.55; m.envMapIntensity = 1.6;
  }
  if (!['lava', 'facade'].includes(type)) worldShader(m, { grime: type === 'plastic' ? 0.5 : ['snow', 'ice', 'pool'].includes(type) ? 0.35 : 1, shine: spec.shine || 0.16, key: type });
  if (type === 'lava') { m.emissive.set(0xffffff); m.emissiveMap = map; m.emissiveIntensity = 1.1; m.vertexColors = false; }
  m.userData.tile = spec.tile;
  cache[type] = m;
  return m;
}
export function waterMaterial(renderer) {
  const c = canvas(), g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, N, N);
  blotches(g, N, 120, 8, 30, true, 0.25); blotches(g, N, 120, 8, 30, false, 0.25);
  const nm = new THREE.CanvasTexture(heightToNormal(c, 6));
  nm.wrapS = nm.wrapT = THREE.RepeatWrapping;
  nm.repeat.set(10, 8);
  return new THREE.MeshStandardMaterial({ color: 0x5fc8ff, transparent: true, opacity: 0.55, roughness: 0.06, metalness: 0.2, normalMap: nm, normalScale: new THREE.Vector2(0.6, 0.6), depthWrite: false });
}
