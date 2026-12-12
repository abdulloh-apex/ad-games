import * as THREE from 'three';

// box: x,z = center, w,d = size, h = height, y = bottom
const B = (x, z, w, d, h, c, y = 0) => ({ x, z, w, d, h, c, y });
const mX = (l) => l.flatMap((b) => (b.x === 0 ? [b] : [b, { ...b, x: -b.x }]));
const mZ = (l) => l.flatMap((b) => (b.z === 0 ? [b] : [b, { ...b, z: -b.z }]));
const m4 = (l) => mZ(mX(l));

const STEP = 0xdfe4ea;
export const MAPS = {
  arena: {
    name: 'Arena', W: 64, D: 48, wallH: 7,
    sky: [0x3d8ff0, 0xcde8ff], sun: 0xfff2dc, floor: 0xc3cad2, wall: 0x8d9aab, preview: 'linear-gradient(135deg,#4f8bd6,#bcc4cd)',
    boxes: [
      B(0, 0, 8, 8, 1.6, 0x4f8bd6),
      ...mX([B(4.4, 0, 0.8, 3.2, 1.2, STEP), B(5.2, 0, 0.8, 3.2, 0.8, STEP), B(6, 0, 0.8, 3.2, 0.4, STEP)]),
      ...mZ([B(0, 12, 9, 1, 2.6, 0xe0704a)]),
      ...m4([
        B(8, 7, 2.4, 2.4, 1.2, 0xf2b33d), B(16, 4.5, 1, 7, 2.6, 0xd9dee4), B(23, 12, 3.2, 3.2, 3.2, 0x58b368),
        B(12, 16, 2, 2, 1.2, 0xf2b33d), B(6.5, 19, 2.2, 2.2, 1.2, 0xf2b33d), B(28, 17, 2, 2, 1.2, 0xf2b33d),
      ]),
      ...mX([B(26, 0, 4, 1, 2.6, 0xd9dee4), B(20, 0, 2.4, 2.4, 1.2, 0xf2b33d)]),
    ],
  },
  crossroads: {
    name: 'Crossroads', W: 60, D: 56, wallH: 8,
    sky: [0x5aa6e8, 0xf4e6d2], sun: 0xffe7c2, floor: 0x8e959e, wall: 0x7c6a5a, preview: 'linear-gradient(135deg,#c9744f,#8e959e)',
    boxes: [
      B(17, 16, 14, 12, 7, 0xc9744f), B(-17, 16, 14, 12, 7, 0x5f8fc7), B(17, -16, 14, 12, 7, 0x6fae6a), B(-17, -16, 14, 12, 7, 0xd0a14a),
      B(0, 0, 3, 3, 2.6, 0x4a5868),
      ...mZ([B(0, 7, 7, 0.8, 1.2, 0xf0c419), B(-5, 16, 2.4, 4.6, 1.5, 0xd94c4c), B(5, 13, 2.4, 4.6, 1.5, 0x3d7bd9), B(0, 22, 4, 1, 1.2, 0xf0c419)]),
      ...m4([B(9, 4, 1.6, 1.6, 1.2, 0x9a7650), B(27, 6, 2, 2, 1.2, 0x9a7650), B(14, 0, 1, 6, 2.4, 0xe6e6e6), B(27, 24, 2.2, 2.2, 1.2, 0x9a7650)]),
    ],
  },
  warehouse: {
    name: 'Warehouse', W: 56, D: 44, wallH: 9,
    sky: [0xff8a50, 0xffe0c0], sun: 0xffd2a8, floor: 0x83868c, wall: 0x9a8a78, preview: 'linear-gradient(135deg,#ff8a50,#83868c)',
    boxes: [
      ...mZ([B(0, 3.2, 8, 2.5, 2.6, 0x3d7bd9)]),
      ...m4([
        B(11, 8, 6, 2.5, 2.6, 0xd94c4c), B(20, 2.5, 2.5, 6, 2.6, 0x4caf6a), B(9, 16, 2, 2, 1.2, 0xb08a5a),
        B(22, 15, 4, 2, 3.4, 0x6b7380), B(4, 12, 1.6, 1.6, 1.2, 0xb08a5a),
      ]),
      B(11, 8, 6, 2.5, 2.6, 0xe7a33d, 2.6), B(-11, -8, 6, 2.5, 2.6, 0xe7a33d, 2.6),
      ...mX([B(17, 0, 1.2, 1.2, 9, 0x8f8f96)]),
      ...mX([B(26, 0, 2, 2, 1.2, 0xb08a5a)]),
    ],
  },
};

let gridTex = null;
function getGridTexture(renderer) {
  if (gridTex) return gridTex;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f4f4';
  g.fillRect(0, 0, 256, 256);
  const img = g.getImageData(0, 0, 256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() * 14) | 0;
    img.data[i] -= n; img.data[i + 1] -= n; img.data[i + 2] -= n;
  }
  g.putImageData(img, 0, 0);
  g.fillStyle = 'rgba(0,0,0,0.13)';
  g.fillRect(0, 0, 256, 4); g.fillRect(0, 0, 4, 256);
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.fillRect(0, 4, 256, 2); g.fillRect(4, 0, 2, 256);
  gridTex = new THREE.CanvasTexture(c);
  gridTex.wrapS = gridTex.wrapT = THREE.RepeatWrapping;
  gridTex.colorSpace = THREE.SRGBColorSpace;
  gridTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return gridTex;
}

const TILE = 2;
const _c = new THREE.Color();

function buildGeometry(boxes) {
  const pos = [], nor = [], uv = [], col = [], idx = [];
  const face = (corners, n, uvs, color, shadeBottom) => {
    const base = pos.length / 3;
    for (let i = 0; i < 4; i++) {
      const p = corners[i];
      pos.push(p[0], p[1], p[2]);
      nor.push(n[0], n[1], n[2]);
      uv.push(uvs[i][0], uvs[i][1]);
      const s = shadeBottom && p[1] < 0.01 && n[1] === 0 ? 0.78 : 1;
      col.push(color.r * s, color.g * s, color.b * s);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  for (const b of boxes) {
    _c.setHex(b.c);
    const color = { r: _c.r, g: _c.g, b: _c.b };
    const x0 = b.minX, x1 = b.maxX, y0 = b.minY, y1 = b.maxY, z0 = b.minZ, z1 = b.maxZ;
    const t = TILE;
    // +Y
    face([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], [[x0 / t, -z1 / t], [x1 / t, -z1 / t], [x1 / t, -z0 / t], [x0 / t, -z0 / t]], color, false);
    if (y0 > 0.01) face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], [[x0 / t, z0 / t], [x1 / t, z0 / t], [x1 / t, z1 / t], [x0 / t, z1 / t]], color, false);
    // +Z
    face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], [[x0 / t, y0 / t], [x1 / t, y0 / t], [x1 / t, y1 / t], [x0 / t, y1 / t]], color, true);
    // -Z
    face([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], [[-x1 / t, y0 / t], [-x0 / t, y0 / t], [-x0 / t, y1 / t], [-x1 / t, y1 / t]], color, true);
    // +X
    face([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], [[-z1 / t, y0 / t], [-z0 / t, y0 / t], [-z0 / t, y1 / t], [-z1 / t, y1 / t]], color, true);
    // -X
    face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], [[z0 / t, y0 / t], [z1 / t, y0 / t], [z1 / t, y1 / t], [z0 / t, y1 / t]], color, true);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  return geo;
}

function skyMaterial(top, bottom) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y*1.6+0.15,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, pow(h,0.8)),1.0);\n#include <colorspace_fragment>\n}',
  });
}

export class World {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.boxes = [];
    this.def = null;
    this.mapId = null;

    this.hemi = new THREE.HemisphereLight(0xdfefff, 0x6b6250, 1.15);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.6);
    this.sun.position.set(18, 40, 14);
    this.sun.target.position.set(0, 0, 0);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    scene.add(this.hemi, this.sun, this.sun.target);

    this.sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 12), skyMaterial(0x3d8ff0, 0xcde8ff));
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -1;
    scene.add(this.sky);
  }

  setShadows(quality) {
    const on = quality !== 'low';
    this.renderer.shadowMap.enabled = on;
    this.sun.castShadow = on;
    const size = quality === 'high' ? 2048 : 1024;
    if (this.sun.shadow.mapSize.x !== size) {
      this.sun.shadow.mapSize.set(size, size);
      if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    }
    this.scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
  }

  load(id) {
    if (this.mapId === id) return;
    this.mapId = id;
    const def = (this.def = MAPS[id]);
    if (this.mesh) { this.group.remove(this.mesh); this.mesh.geometry.dispose(); }
    const W = def.W, D = def.D, H = def.wallH, T = 2;
    const raw = [
      { minX: -W / 2 - 6, maxX: W / 2 + 6, minY: -1, maxY: 0, minZ: -D / 2 - 6, maxZ: D / 2 + 6, c: def.floor },
      { minX: -W / 2 - T, maxX: W / 2 + T, minY: 0, maxY: H, minZ: -D / 2 - T, maxZ: -D / 2, c: def.wall },
      { minX: -W / 2 - T, maxX: W / 2 + T, minY: 0, maxY: H, minZ: D / 2, maxZ: D / 2 + T, c: def.wall },
      { minX: -W / 2 - T, maxX: -W / 2, minY: 0, maxY: H, minZ: -D / 2, maxZ: D / 2, c: def.wall },
      { minX: W / 2, maxX: W / 2 + T, minY: 0, maxY: H, minZ: -D / 2, maxZ: D / 2, c: def.wall },
      // trim on top of the walls
      { minX: -W / 2 - T - 0.2, maxX: W / 2 + T + 0.2, minY: H, maxY: H + 0.4, minZ: -D / 2 - T - 0.2, maxZ: -D / 2 + 0.2, c: 0xf2f2f2 },
      { minX: -W / 2 - T - 0.2, maxX: W / 2 + T + 0.2, minY: H, maxY: H + 0.4, minZ: D / 2 - 0.2, maxZ: D / 2 + T + 0.2, c: 0xf2f2f2 },
      { minX: -W / 2 - T - 0.2, maxX: -W / 2 + 0.2, minY: H, maxY: H + 0.4, minZ: -D / 2, maxZ: D / 2, c: 0xf2f2f2 },
      { minX: W / 2 - 0.2, maxX: W / 2 + T + 0.2, minY: H, maxY: H + 0.4, minZ: -D / 2, maxZ: D / 2, c: 0xf2f2f2 },
    ];
    for (const b of def.boxes) {
      raw.push({ minX: b.x - b.w / 2, maxX: b.x + b.w / 2, minY: b.y, maxY: b.y + b.h, minZ: b.z - b.d / 2, maxZ: b.z + b.d / 2, c: b.c });
    }
    // floor stripes / spawn pads (visual only, slightly above floor)
    const deco = [];
    for (const s of [1, -1]) {
      deco.push({ minX: -6, maxX: 6, minY: 0, maxY: 0.02, minZ: s * (D / 2 - 7.5), maxZ: s * (D / 2 - 7.5) + s * 0.6, c: s > 0 ? 0x2f8fea : 0xe33b3b });
    }
    for (const d of deco) if (d.minZ > d.maxZ) { const t = d.minZ; d.minZ = d.maxZ; d.maxZ = t; }
    this.boxes = raw;
    const mat = new THREE.MeshStandardMaterial({ map: getGridTexture(this.renderer), vertexColors: true, roughness: 0.82, metalness: 0 });
    this.mesh = new THREE.Mesh(buildGeometry([...raw, ...deco]), mat);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.group.add(this.mesh);

    // lighting / sky per map
    this.sky.material.uniforms.top.value.setHex(def.sky[0]);
    this.sky.material.uniforms.bottom.value.setHex(def.sky[1]);
    this.sun.color.setHex(def.sun);
    this.scene.fog = new THREE.Fog(def.sky[1], 70, 220);
    const sc = this.sun.shadow.camera;
    const ext = Math.hypot(W, D) / 2 + 3;
    sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 120;
    sc.updateProjectionMatrix();

    this.spawns = {
      A: [0, -4, 4].map((x) => ({ x, z: D / 2 - 5, yaw: 0 })),
      B: [0, 4, -4].map((x) => ({ x, z: -D / 2 + 5, yaw: Math.PI })),
    };
    this.buildNav();
  }

  // ---------- raycasting ----------
  // returns {t, nx, ny, nz} or null
  raycast(o, d, maxT) {
    let best = maxT, bn = -1, bs = 0;
    const ix = 1 / (d.x || 1e-9), iy = 1 / (d.y || 1e-9), iz = 1 / (d.z || 1e-9);
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      let t1 = (b.minX - o.x) * ix, t2 = (b.maxX - o.x) * ix;
      let tmin = Math.min(t1, t2), tmax = Math.max(t1, t2), ax = 0, sg = t1 < t2 ? -1 : 1;
      t1 = (b.minY - o.y) * iy; t2 = (b.maxY - o.y) * iy;
      let a = Math.min(t1, t2);
      if (a > tmin) { tmin = a; ax = 1; sg = t1 < t2 ? -1 : 1; }
      tmax = Math.min(tmax, Math.max(t1, t2));
      t1 = (b.minZ - o.z) * iz; t2 = (b.maxZ - o.z) * iz;
      a = Math.min(t1, t2);
      if (a > tmin) { tmin = a; ax = 2; sg = t1 < t2 ? -1 : 1; }
      tmax = Math.min(tmax, Math.max(t1, t2));
      if (tmax < tmin || tmax < 0 || tmin < 0 || tmin >= best) continue;
      best = tmin; bn = ax; bs = sg;
    }
    if (bn < 0) return null;
    return { t: best, nx: bn === 0 ? bs : 0, ny: bn === 1 ? bs : 0, nz: bn === 2 ? bs : 0 };
  }

  clear(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-4) return true;
    _d.set(dx / len, dy / len, dz / len);
    return !this.raycast(a, _d, len);
  }

  // ---------- navigation grid ----------
  buildNav() {
    const def = this.def;
    this.nx = def.W; this.nz = def.D;
    this.ox = -def.W / 2; this.oz = -def.D / 2;
    const n = this.nx * this.nz;
    this.blocked = new Uint8Array(n);
    const m = 0.55;
    for (let j = 0; j < this.nz; j++) {
      for (let i = 0; i < this.nx; i++) {
        const x0 = this.ox + i, z0 = this.oz + j;
        let bl = i === 0 || j === 0 || i === this.nx - 1 || j === this.nz - 1;
        if (!bl) {
          for (const b of this.boxes) {
            if (b.maxY <= 0.05 || b.minY > 1.0) continue;
            if (x0 + 1 + m > b.minX && x0 - m < b.maxX && z0 + 1 + m > b.minZ && z0 - m < b.maxZ) { bl = true; break; }
          }
        }
        this.blocked[j * this.nx + i] = bl ? 1 : 0;
      }
    }
    this.g = new Float32Array(n);
    this.f = new Float32Array(n);
    this.came = new Int32Array(n);
    this.state = new Uint8Array(n);
    this.heap = new Int32Array(n * 8);
  }
  cellOf(x, z) {
    const i = Math.floor(x - this.ox), j = Math.floor(z - this.oz);
    if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) return -1;
    return j * this.nx + i;
  }
  walkable(x, z) {
    const c = this.cellOf(x, z);
    return c >= 0 && !this.blocked[c];
  }
  nearestFree(c) {
    if (c < 0) return -1;
    if (!this.blocked[c]) return c;
    const ci = c % this.nx, cj = (c / this.nx) | 0;
    for (let r = 1; r < 8; r++) {
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        if (Math.abs(di) !== r && Math.abs(dj) !== r) continue;
        const i = ci + di, j = cj + dj;
        if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) continue;
        const k = j * this.nx + i;
        if (!this.blocked[k]) return k;
      }
    }
    return -1;
  }
  lineWalkable(ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    const steps = Math.ceil(len / 0.35);
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      if (!this.walkable(ax + dx * t, az + dz * t)) return false;
    }
    return true;
  }
  findPath(sx, sz, tx, tz) {
    const s = this.nearestFree(this.cellOf(sx, sz));
    const goal = this.nearestFree(this.cellOf(tx, tz));
    if (s < 0 || goal < 0) return null;
    const nx = this.nx, g = this.g, f = this.f, came = this.came, st = this.state, heap = this.heap;
    st.fill(0);
    const gi = goal % nx, gj = (goal / nx) | 0;
    const h = (k) => { const di = Math.abs((k % nx) - gi), dj = Math.abs(((k / nx) | 0) - gj); return Math.max(di, dj) + 0.414 * Math.min(di, dj); };
    let hs = 0;
    const push = (k) => {
      let i = hs++; heap[i] = k;
      while (i > 0) { const p = (i - 1) >> 1; if (f[heap[p]] <= f[heap[i]]) break; const t = heap[p]; heap[p] = heap[i]; heap[i] = t; i = p; }
    };
    const pop = () => {
      const top = heap[0]; heap[0] = heap[--hs];
      let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1; let m = i;
        if (l < hs && f[heap[l]] < f[heap[m]]) m = l;
        if (r < hs && f[heap[r]] < f[heap[m]]) m = r;
        if (m === i) break;
        const t = heap[m]; heap[m] = heap[i]; heap[i] = t; i = m;
      }
      return top;
    };
    g[s] = 0; f[s] = h(s); came[s] = -1; st[s] = 1; push(s);
    let found = false, iter = 0;
    while (hs > 0 && iter++ < 6000) {
      const k = pop();
      if (st[k] === 2) continue;
      st[k] = 2;
      if (k === goal) { found = true; break; }
      const ki = k % nx, kj = (k / nx) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const i = ki + di, j = kj + dj;
        if (i < 0 || j < 0 || i >= nx || j >= this.nz) continue;
        const nk = j * nx + i;
        if (this.blocked[nk] || st[nk] === 2) continue;
        if (di && dj && (this.blocked[kj * nx + i] || this.blocked[j * nx + ki])) continue;
        const ng = g[k] + (di && dj ? 1.414 : 1);
        if (st[nk] === 1 && ng >= g[nk]) continue;
        g[nk] = ng; f[nk] = ng + h(nk); came[nk] = k; st[nk] = 1; push(nk);
        if (hs >= heap.length - 2) break;
      }
    }
    if (!found) return null;
    const cells = [];
    for (let k = goal; k !== -1; k = came[k]) cells.push(k);
    cells.reverse();
    const pts = cells.map((k) => ({ x: this.ox + (k % nx) + 0.5, z: this.oz + ((k / nx) | 0) + 0.5 }));
    pts[pts.length - 1] = this.walkable(tx, tz) ? { x: tx, z: tz } : pts[pts.length - 1];
    // string pulling
    const out = [];
    let cur = { x: sx, z: sz }, i = 0;
    while (i < pts.length) {
      let far = i;
      for (let k = pts.length - 1; k > i; k--) {
        if (this.lineWalkable(cur.x, cur.z, pts[k].x, pts[k].z)) { far = k; break; }
      }
      out.push(pts[far]);
      cur = pts[far];
      i = far + 1;
    }
    return out;
  }
}
const _d = new THREE.Vector3();

// ---------- character physics ----------
export const GRAVITY = 26;

function overlaps(b, p, r, h) {
  return p.x + r > b.minX && p.x - r < b.maxX && p.z + r > b.minZ && p.z - r < b.maxZ && p.y + h > b.minY && p.y < b.maxY;
}

export function moveBody(c, world, dt) {
  const boxes = world.boxes, p = c.pos, v = c.vel, r = c.radius, h = c.curHeight || c.height;
  const grounded = c.onGround;
  // X
  p.x += v.x * dt;
  for (const b of boxes) {
    if (!overlaps(b, p, r, h)) continue;
    const step = b.maxY - p.y;
    if (grounded && step > 0 && step <= 0.45 && canStand(boxes, p, r, h, b.maxY)) { p.y = b.maxY; c.stepped = step; continue; }
    if (v.x > 0) p.x = b.minX - r - 1e-4; else if (v.x < 0) p.x = b.maxX + r + 1e-4;
    else p.x = p.x < (b.minX + b.maxX) / 2 ? b.minX - r - 1e-4 : b.maxX + r + 1e-4;
    v.x = 0;
  }
  // Z
  p.z += v.z * dt;
  for (const b of boxes) {
    if (!overlaps(b, p, r, h)) continue;
    const step = b.maxY - p.y;
    if (grounded && step > 0 && step <= 0.45 && canStand(boxes, p, r, h, b.maxY)) { p.y = b.maxY; c.stepped = step; continue; }
    if (v.z > 0) p.z = b.minZ - r - 1e-4; else if (v.z < 0) p.z = b.maxZ + r + 1e-4;
    else p.z = p.z < (b.minZ + b.maxZ) / 2 ? b.minZ - r - 1e-4 : b.maxZ + r + 1e-4;
    v.z = 0;
  }
  // Y
  v.y -= GRAVITY * dt;
  if (v.y < -40) v.y = -40;
  p.y += v.y * dt;
  c.onGround = false;
  for (const b of boxes) {
    if (!overlaps(b, p, r, h)) continue;
    if (v.y <= 0) { p.y = b.maxY; c.onGround = true; }
    else p.y = b.minY - h - 1e-4;
    v.y = 0;
  }
  // ground snap (walking down small steps without "floating")
  if (!c.onGround && grounded && v.y <= 0) {
    const y0 = p.y;
    p.y -= 0.42;
    let land = -Infinity;
    for (const b of boxes) if (overlaps(b, p, r, h) && b.maxY <= y0 + 1e-3) land = Math.max(land, b.maxY);
    if (land > -Infinity) { p.y = land; c.onGround = true; v.y = 0; } else p.y = y0;
  }
}

function canStand(boxes, p, r, h, y) {
  const q = { x: p.x, y: y + 0.001, z: p.z };
  for (const b of boxes) if (overlaps(b, q, r - 0.02, h)) return false;
  return true;
}
