// New maps (Bridge, Station, Village, Iceberg, Battleground), far-away scenery for every outdoor map,
// and extra props for the original maps. Same box format as maps.js.
const B = (x, z, w, d, h, c, y = 0, o = {}) => ({ x, z, w, d, h, c, y, ...o });
const R = (x, z, w, d, h, dir, c, y = 0, o = {}) => ({ x, z, w, d, h, dir, c, y, ...o });
const P = (x, z, r, h, c, y = 0, o = {}) => ({ x, z, r, h, c, y, sides: 6, r1: r, ...o });
const K = P;
const flipX = (b) => ({ ...b, x: -b.x, dir: b.dir === '+x' ? '-x' : b.dir === '-x' ? '+x' : b.dir });
const flipZ = (b) => ({ ...b, z: -b.z, dir: b.dir === '+z' ? '-z' : b.dir === '-z' ? '+z' : b.dir });
const mX = (l) => l.flatMap((b) => (b.x === 0 ? [b] : [b, flipX(b)]));
const mZ = (l) => l.flatMap((b) => (b.z === 0 ? [b] : [b, flipZ(b)]));
const m4 = (l) => mZ(mX(l));
const KEYS = ['boxes', 'deco', 'glow', 'ramps', 'prisms', 'decoPrisms'];
function merge(def, ...extras) {
  for (const e of extras) for (const k of KEYS) if (e && e[k]) def[k] = [...(def[k] || []), ...e[k]];
  return def;
}
const all = (list, fn) => list.reduce((acc, p) => merge(acc, fn(...p)), {});
// mirror a whole prop group (point symmetry, so both teams get the same map)
const flipAll = (g) => { const o = {}; for (const k of KEYS) if (g[k]) o[k] = g[k].map((b) => flipZ(flipX(b))); return o; };
const both = (g) => merge({}, g, flipAll(g));

// ---- colours
const WOOD = 0x8a5a33, DWOOD = 0x6b4a2e, CRATE = 0xb98250, STONE = 0x9a968c, CONC = 0xa9adb3, ICE = 0xa8dcff, SNOW = 0xf4f8ff;
const OLIVE = 0x5d6b3d, TAN = 0xc9b48a, YEL = 0xf2c230, DIRT = 0x9a6a3a, GRASS = 0x6cbf4a, LEAF = 0x4c9e3f;

// ---- props (y = what they stand on)
const tree = (x, z, y = 0, s = 1) => ({ boxes: [B(x, z, 0.6 * s, 0.6 * s, 3 * s, 0x7a5232, y, { m: 'wood' })], deco: [B(x, z, 2.8 * s, 2.8 * s, 2.6 * s, 0x56b84a, y + 2.6 * s, { m: 'leaves' }), B(x, z, 1.8 * s, 1.8 * s, 0.8 * s, 0x6ccc5a, y + 5.2 * s, { m: 'leaves' })] });
const pine = (x, z, y = 0, s = 1, snow = false) => ({
  prisms: [P(x, z, 0.35 * s, 2 * s, 0x6b4a2e, y, { sides: 8, m: 'wood' })],
  decoPrisms: [K(x, z, 2.2 * s, 2.6 * s, snow ? 0x3d6a50 : 0x2f6a3a, y + 1.6 * s, { sides: 8, r1: 0, m: 'leaves' }), K(x, z, 1.7 * s, 2.3 * s, 0x37793f, y + 3.3 * s, { sides: 8, r1: 0, m: 'leaves' }),
    K(x, z, 1.2 * s, 2 * s, snow ? SNOW : 0x3f8848, y + 4.8 * s, { sides: 8, r1: 0, m: snow ? 'snow' : 'leaves' }), ...(snow ? [K(x, z, 2.25 * s, 0.5 * s, SNOW, y + 1.6 * s, { sides: 8, r1: 1.8 * s, m: 'snow' })] : [])],
});
const crate = (x, z, s = 1.4, y = 0) => B(x, z, s, s, s, CRATE, y, { m: 'wood' });
const crates = (x, z, y = 0) => ({ boxes: [crate(x, z, 1.5, y), crate(x + 1.6, z, 1.5, y), crate(x + 0.8, z, 1.1, y + 1.5)] });
const barrel = (x, z, c = 0xc93a32, y = 0) => ({ prisms: [P(x, z, 0.45, 1.15, c, y, { sides: 12, m: 'metal' })], decoPrisms: [K(x, z, 0.47, 0.08, 0x333333, y + 0.3, { sides: 12, r1: 0.47 }), K(x, z, 0.47, 0.08, 0x333333, y + 0.8, { sides: 12, r1: 0.47 })] });
const lamp = (x, z, y = 0, h = 3.4) => ({ boxes: [B(x, z, 0.22, 0.22, h, 0x24262b, y, { m: 'metal' })], glow: [B(x, z, 0.5, 0.5, 0.5, 0xffd27a, y + h)], deco: [B(x, z, 0.7, 0.7, 0.12, 0x24262b, y + h + 0.5, { m: 'metal' })] });
const bench = (x, z, alongZ = false, y = 0) => ({ boxes: [B(x, z, alongZ ? 0.6 : 2.2, alongZ ? 2.2 : 0.6, 0.45, WOOD, y, { m: 'wood' })], deco: [B(x + (alongZ ? 0.32 : 0), z + (alongZ ? 0 : 0.32), alongZ ? 0.1 : 2.2, alongZ ? 2.2 : 0.1, 0.55, WOOD, y + 0.45, { m: 'wood' })] });
const rock = (x, z, r, h, y = 0, c = 0x7d7f86) => ({ prisms: [P(x, z, r, h, c, y, { sides: 7, r1: r * 0.55, m: 'stone' })] });
const bush = (x, z, y = 0, s = 1) => ({ deco: [B(x, z, 1.6 * s, 1.6 * s, 1.0 * s, LEAF, y, { m: 'leaves' }), B(x + 0.4 * s, z - 0.3 * s, 1.0 * s, 1.0 * s, 1.4 * s, 0x5cb04a, y, { m: 'leaves' })] });
const flowers = (x, z, c = 0xff5aa0) => ({ deco: [B(x, z, 2.4, 1.2, 0.3, 0x7a5232, 0, { m: 'wood' }), B(x, z, 2.2, 1.0, 0.18, 0x3f8a2f, 0.3, { m: 'grass' }), ...[-0.8, -0.3, 0.2, 0.7].map((o, i) => B(x + o, z + (i % 2 ? 0.2 : -0.2), 0.22, 0.22, 0.22, i % 2 ? c : 0xffe14a, 0.48))] });
const hay = (x, z, y = 0) => B(x, z, 1.5, 1.1, 1.0, 0xe2c25a, y, { m: 'carpet' });
const cone = (x, z) => ({ decoPrisms: [K(x, z, 0.32, 0.75, 0xff7a1a, 0, { sides: 10, r1: 0.04, m: 'plastic' }), K(x, z, 0.24, 0.12, 0xffffff, 0.3, { sides: 10, r1: 0.2 })], deco: [B(x, z, 0.75, 0.75, 0.06, 0xff7a1a, 0, { m: 'plastic' })] });
const umbrella = (x, z, c) => ({ deco: [B(x, z, 0.1, 0.1, 2.6, 0xffffff, 0, { m: 'plastic' })], decoPrisms: [K(x, z, 1.9, 0.6, c, 2.4, { sides: 8, r1: 0.05, m: 'plastic' })] });
const sandbags = (x, z, len, alongX = true) => ({ boxes: [B(x, z, alongX ? len : 1.1, alongX ? 1.1 : len, 0.55, 0xb9a57a, 0, { m: 'carpet' }), B(x, z, alongX ? len - 0.3 : 0.9, alongX ? 0.9 : len - 0.3, 0.5, 0xc7b38a, 0.55, { m: 'carpet' })] });
const crater = (x, z, r = 2.2) => ({ decoPrisms: [K(x, z, r, 0.05, 0x4a3b2a, 0.005, { sides: 14, r1: r * 0.92, m: 'concrete' }), K(x, z, r * 0.6, 0.05, 0x2e251b, 0.01, { sides: 12, m: 'concrete' })] });
const flag = (x, z, c) => ({ deco: [B(x, z, 0.12, 0.12, 6, 0xdddddd, 0, { m: 'metal' }), B(x + 0.9, z, 1.6, 0.06, 1.0, c, 4.9, { m: 'carpet' })], prisms: [P(x, z, 0.5, 0.3, STONE, 0, { sides: 8, m: 'stone' })] });
const snowman = (x, z) => ({
  decoPrisms: [K(x, z, 0.75, 1.0, SNOW, 0, { sides: 14, r1: 0.55, m: 'snow' }), K(x, z, 0.58, 0.8, SNOW, 1.0, { sides: 14, r1: 0.4, m: 'snow' }), K(x, z, 0.44, 0.7, SNOW, 1.8, { sides: 14, r1: 0.3, m: 'snow' }),
    K(x, z, 0.45, 0.06, 0x222222, 2.5), K(x, z, 0.3, 0.5, 0x222222, 2.56, { sides: 12 })],
  deco: [B(x, z + 0.42, 0.09, 0.32, 0.09, 0xff8a1a, 2.12), B(x - 0.13, z + 0.38, 0.07, 0.04, 0.07, 0x111111, 2.3), B(x + 0.13, z + 0.38, 0.07, 0.04, 0.07, 0x111111, 2.3), B(x, z, 1.2, 0.2, 0.18, 0xd63a3a, 1.75, { m: 'carpet' })],
});
const igloo = (x, z, r = 3, door = 1) => ({
  prisms: [P(x, z, r, 0.9, SNOW, 0, { sides: 16, r1: r * 0.96, m: 'snow' }), P(x, z, r * 0.96, 0.8, SNOW, 0.9, { sides: 16, r1: r * 0.82, m: 'snow' }), P(x, z, r * 0.82, 0.7, SNOW, 1.7, { sides: 16, r1: r * 0.52, m: 'snow' })],
  decoPrisms: [K(x, z, r * 0.52, 0.45, SNOW, 2.4, { sides: 16, r1: r * 0.1, m: 'snow' })],
  deco: [B(x, z + door * (r - 0.1), 1.5, 1.4, 1.5, 0xe6f0fa, 0, { m: 'snow' }), B(x, z + door * (r + 0.62), 0.9, 0.06, 1.1, 0x23303e, 0)],
});
const spike = (x, z, r, h) => ({ prisms: [P(x, z, r, h, 0xbfe8ff, 0, { sides: 5, r1: 0.05, m: 'ice' })] });
// hollow house: doorway on one side, flat roof with a stepped (walkable) gable
const house = (x, z, w, d, h, wallC, roofC, door = '+z', y = 0) => {
  const t = 0.4, dw = 2.2, out = { boxes: [], deco: [] };
  const wall = (cx, cz, ww, dd, hh = h, yy = y) => out.boxes.push(B(cx, cz, ww, dd, hh, wallC, yy, { m: 'brick' }));
  const sides = { '+z': [x, z + d / 2 - t / 2, w, t], '-z': [x, z - d / 2 + t / 2, w, t], '+x': [x + w / 2 - t / 2, z, t, d - 2 * t], '-x': [x - w / 2 + t / 2, z, t, d - 2 * t] };
  for (const [k, [cx, cz, ww, dd]] of Object.entries(sides)) {
    if (k !== door) { wall(cx, cz, ww, dd); continue; }
    const alongX = k[1] === 'z', L = alongX ? ww : dd, seg = (L - dw) / 2;
    for (const sg of [-1, 1]) wall(alongX ? cx + sg * (dw / 2 + seg / 2) : cx, alongX ? cz : cz + sg * (dw / 2 + seg / 2), alongX ? seg : ww, alongX ? dd : seg);
    wall(cx, cz, alongX ? dw : ww, alongX ? dd : dw, h - 2.5, y + 2.5);
    out.deco.push(B(cx, cz, alongX ? dw + 0.3 : ww + 0.08, alongX ? dd + 0.08 : dw + 0.3, 0.2, DWOOD, y + 2.45, { m: 'wood' }));
  }
  const alongZ = door[1] === 'x';
  out.boxes.push(B(x, z, w + 0.6, d + 0.6, 0.3, roofC, y + h, { m: 'shingle' }));
  for (let i = 1; i <= 3; i++) out.boxes.push(B(x, z, alongZ ? w + 0.6 : w + 0.6 - i * 1.6, alongZ ? d + 0.6 - i * 1.6 : d + 0.6, 0.4, roofC, y + h + 0.3 + (i - 1) * 0.4, { m: 'shingle' }));
  // windows on the walls next to the door
  const win = 0x6fa8d8;
  if (alongZ) out.deco.push(B(x, z + d / 2 + 0.02, 1.4, 0.06, 1.0, win, y + 1.3), B(x, z - d / 2 - 0.02, 1.4, 0.06, 1.0, win, y + 1.3));
  else out.deco.push(B(x + w / 2 + 0.02, z, 0.06, 1.4, 1.0, win, y + 1.3), B(x - w / 2 - 0.02, z, 0.06, 1.4, 1.0, win, y + 1.3));
  out.deco.push(B(x + w / 2 - 1, z - d / 2 + 1, 0.6, 0.6, 1.6, 0x7a6a5a, y + h + 0.3, { m: 'brick' }));
  return out;
};
const stall = (x, z, c, flip = 1) => ({
  boxes: [B(x, z, 3.2, 1.2, 1.0, WOOD, 0, { m: 'wood' })],
  deco: [...[-1.5, 1.5].flatMap((ox) => [B(x + ox, z - 0.5 * flip, 0.14, 0.14, 2.7, DWOOD, 0), B(x + ox, z + 0.9 * flip, 0.14, 0.14, 2.7, DWOOD, 0)]),
    B(x, z + 0.2 * flip, 3.6, 2.4, 0.14, c, 2.7, { m: 'carpet' }), ...[-1.2, 0, 1.2].map((ox) => B(x + ox, z + 0.2 * flip, 0.6, 2.42, 0.15, 0xffffff, 2.7, { m: 'carpet' })),
    B(x - 0.9, z, 0.6, 0.6, 0.3, 0xff5a3a, 1.0), B(x, z, 0.6, 0.6, 0.3, 0xffd23f, 1.0), B(x + 0.9, z, 0.6, 0.6, 0.3, 0x6ccc5a, 1.0)],
});
const well = (x, z) => ({ prisms: [P(x, z, 1.1, 1.0, STONE, 0, { sides: 12, m: 'stone' })], decoPrisms: [K(x, z, 0.85, 0.05, 0x2a5a7a, 0.96, { sides: 12 }), K(x, z, 1.7, 1.0, 0x8a3a2a, 3.0, { sides: 4, r1: 0.05, m: 'shingle' })], deco: [B(x - 0.95, z, 0.15, 0.15, 2.2, DWOOD, 1.0), B(x + 0.95, z, 0.15, 0.15, 2.2, DWOOD, 1.0), B(x, z, 2.0, 0.1, 0.1, DWOOD, 2.6)] });
const fountain = (x, z) => ({
  prisms: [P(x, z, 3.4, 0.8, 0xc9c4b8, 0, { sides: 20, m: 'stone' }), P(x, z, 0.55, 2.4, 0xc9c4b8, 0.8, { sides: 12, m: 'stone' })],
  decoPrisms: [K(x, z, 3.05, 0.04, 0x4fb6f0, 0.79, { sides: 20, m: 'pool' }), K(x, z, 1.5, 0.35, 0xc9c4b8, 3.2, { sides: 16, r1: 0.6, m: 'stone' }), K(x, z, 1.3, 0.04, 0x7fd0ff, 3.53, { sides: 16, m: 'pool' }), K(x, z, 0.18, 0.7, 0xbfeaff, 3.5, { sides: 8, r1: 0.02, m: 'pool' })],
});
const tank = (x, z, rot = 1) => ({
  boxes: [B(x, z, 5.2, 3.0, 1.6, OLIVE, 0, { m: 'metal' }), B(x - 0.3 * rot, z, 2.4, 2.0, 0.9, 0x55613a, 1.6, { m: 'metal' })],
  deco: [B(x, z + 1.45, 5.6, 0.6, 0.9, 0x2c2f2a, 0, { m: 'metal' }), B(x, z - 1.45, 5.6, 0.6, 0.9, 0x2c2f2a, 0, { m: 'metal' }), B(x + 2.3 * rot, z, 3.4, 0.28, 0.28, 0x3a4230, 2.0, { m: 'metal' }), B(x - 0.6 * rot, z + 0.5, 0.7, 0.7, 0.3, 0x3a4230, 2.5)],
});
const bunker = (x, z, side = 1) => {
  const w = 6, d = 4.2;
  return {
    boxes: [B(x, z - side * (d / 2 - 0.3), w, 0.6, 2.6, CONC, 0, { m: 'concrete' }), B(x, z + side * (d / 2 - 0.3), w, 0.6, 1.1, CONC, 0, { m: 'concrete' }), B(x, z + side * (d / 2 - 0.3), w, 0.6, 0.6, CONC, 2.0, { m: 'concrete' }),
      B(x + w / 2 - 0.3, z, 0.6, d - 1.2, 2.6, CONC, 0, { m: 'concrete' }), B(x - w / 2 + 0.3, z - side * 0.9, 0.6, d - 3.0, 2.6, CONC, 0, { m: 'concrete' }), B(x, z, w + 0.6, d + 0.6, 0.45, 0x8d9197, 2.6, { m: 'concrete' })],
    deco: [B(x, z, w + 0.2, d + 0.2, 0.4, 0xb9a57a, 3.05, { m: 'carpet' })],
  };
};
const tower = (x, z, dir = 1) => ({
  boxes: [...[[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]].map(([a, b]) => B(x + a, z + b, 0.35, 0.35, 4.0, WOOD, 0, { m: 'wood' })), B(x, z, 3.6, 3.6, 0.3, WOOD, 4.0, { m: 'wood' }),
    B(x, z + 1.7, 3.6, 0.2, 1.0, WOOD, 4.3, { m: 'wood' }), B(x, z - 1.7, 3.6, 0.2, 1.0, WOOD, 4.3, { m: 'wood' }), B(x - dir * 1.7, z, 0.2, 3.6, 1.0, WOOD, 4.3, { m: 'wood' })],
  ramps: [R(x + dir * 5.3, z, 7, 1.8, 4.3, dir > 0 ? '-x' : '+x', WOOD, 0, { m: 'wood' })],
  deco: [...[[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]].map(([a, b]) => B(x + a, z + b, 0.14, 0.14, 2.1, DWOOD, 4.3)), B(x, z, 4.4, 4.4, 0.25, 0x6b4a2e, 6.4, { m: 'wood' })],
});
const tent = (x, z, c = TAN) => ({ boxes: [B(x, z, 3.4, 4.2, 0.9, c, 0, { m: 'carpet' }), B(x, z, 2.3, 4.2, 0.7, c, 0.9, { m: 'carpet' }), B(x, z, 1.1, 4.2, 0.5, c, 1.6, { m: 'carpet' })], deco: [B(x, z + 2.12, 0.9, 0.04, 1.2, 0x3a3020, 0)] });
const wire = (x, z, len) => ({ deco: [...Array.from({ length: Math.round(len / 2) + 1 }, (_, i) => B(x - len / 2 + i * 2, z, 0.1, 0.1, 1.2, 0x5a4a3a, 0)), B(x, z, len, 0.04, 0.04, 0x888888, 0.5), B(x, z, len, 0.04, 0.04, 0x888888, 0.9)] });
const train = (x, z, L) => ({
  boxes: [B(x, z, L, 3.4, 3.4, 0xdfe3ea, 0.4, { m: 'metal' })],
  deco: [B(x, z, L - 0.6, 3.0, 0.4, 0x2a2a2e, 0, { m: 'metal' }), B(x, z, L + 0.04, 3.44, 0.5, 0x2a62c9, 1.0, { m: 'plastic' }), B(x, z, L + 0.04, 3.44, 0.15, 0xf2c230, 1.5, { m: 'plastic' }),
    ...Array.from({ length: Math.floor(L / 3) }, (_, i) => B(x - L / 2 + 1.5 + i * 3, z, 1.8, 3.46, 1.0, 0x1f2a3a, 2.0, { m: 'plastic' })), B(x, z, L - 1, 2.4, 0.3, 0xb7bcc5, 3.8, { m: 'metal' })],
  glow: [B(x + L / 2 + 0.02, z - 1.1, 0.06, 0.4, 0.3, 0xfff2b0, 1.2), B(x + L / 2 + 0.02, z + 1.1, 0.06, 0.4, 0.3, 0xfff2b0, 1.2)],
});
const vending = (x, z, c, face = 1, y = 0) => ({ boxes: [B(x, z, 1.1, 0.9, 2.2, c, y, { m: 'plastic' })], glow: [B(x, z + face * 0.46, 0.8, 0.04, 1.3, 0xd8f4ff, y + 0.7)] });

// ---- far-away scenery (no collision) so the outside of every map looks alive
export function scenery(kind, W, D, opt = {}) {
  let seed = (opt.seed || 7) * 9301 + 49297;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out = { deco: [], decoPrisms: [], glow: [] };
  const Rr = Math.max(W, D) / 2;
  if (opt.ground) out.deco.push(B(0, 0, 900, 900, 0.05, opt.ground, -0.08, { m: opt.groundM || 'grass' }));
  if (kind.includes('mountains') || kind.includes('snowpeaks') || kind.includes('volcano')) {
    const n = 15, volc = kind.includes('volcano'), snowy = kind.includes('snowpeaks');
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd() * 0.3, dist = Rr + 60 + rnd() * 50, r = 24 + rnd() * 24, h = 24 + rnd() * 34;
      const x = Math.cos(a) * dist, z = Math.sin(a) * dist;
      const col = volc ? [0x3a3238, 0x2e292f][i % 2] : snowy ? [0xa9bccf, 0x93a9bf][i % 2] : [0x5f7a4c, 0x6d7f5c, 0x7d828a][i % 3];
      out.decoPrisms.push(K(x, z, r, h, col, -1, { sides: 7, r1: r * 0.1, m: 'stone' }));
      if (volc) out.decoPrisms.push(K(x, z, r * 0.12, 1.2, 0xffffff, h - 1.9, { sides: 7, r1: r * 0.16, m: 'lava' }));
      else out.decoPrisms.push(K(x, z, r * 0.42, h * 0.32, 0xffffff, h * 0.68 - 1.04, { sides: 7, r1: r * 0.1, m: 'snow' }));
    }
  }
  if (kind.includes('forest')) {
    const n = 46, snowy = kind.includes('snowpeaks');
    for (let i = 0; i < n; i++) {
      const t = i / n, side = Math.floor(t * 4), f = (t * 4) % 1, off = 7 + rnd() * 16;
      const x = side === 0 ? -W / 2 + f * W : side === 2 ? W / 2 - f * W : side === 1 ? W / 2 + off : -W / 2 - off;
      const z = side === 1 ? -D / 2 + f * D : side === 3 ? D / 2 - f * D : side === 0 ? -D / 2 - off : D / 2 + off;
      const s = 1.3 + rnd() * 1.1, p = pine(x, z, 0, s, snowy);
      out.decoPrisms.push(...p.decoPrisms, ...p.prisms);
    }
  }
  if (kind.includes('city')) {
    const n = 26, night = !!opt.night;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd() * 0.15, dist = Rr + 28 + rnd() * 40, w = 9 + rnd() * 10, d = 9 + rnd() * 10, h = 16 + rnd() * 42;
      const x = Math.cos(a) * dist, z = Math.sin(a) * dist, col = [0x8d97a8, 0xa3abb8, 0x7b8596, 0xb8bec8, 0x6d7a8c][i % 5];
      out.deco.push(B(x, z, w, d, h, col, -1, { m: 'facade' }), B(x, z, w + 0.5, d + 0.5, 0.7, 0x9aa1ab, h - 1, { m: 'concrete' }), B(x + w * 0.12, z - d * 0.1, w * 0.4, d * 0.35, 2.4, 0x6a7482, h - 0.4, { m: 'metal' }), B(x - w * 0.25, z + d * 0.2, 0.18, 0.18, 4 + rnd() * 4, 0x3a3f48, h - 0.4, { m: 'metal' }));
      if (night) for (let y = 3; y < h - 3; y += 3.2) if (rnd() < 0.6) out.glow.push(B(x, z, w + 0.06, d + 0.06, 1.1, 0xffe7a8, y, { m: 'plastic' }));
    }
  }
  if (kind.includes('floes')) {
    for (let i = 0; i < 28; i++) {
      const a = rnd() * Math.PI * 2, dist = Rr + 14 + rnd() * 70, s = 3 + rnd() * 9;
      out.deco.push(B(Math.cos(a) * dist, Math.sin(a) * dist, s, s * (0.6 + rnd() * 0.8), 0.4 + rnd() * 1.6, SNOW, -0.5, { m: 'snow' }));
    }
  }
  // mark it all as far scenery (no shadows) — except the big ground, which should still get shadows
  for (const k of ['deco', 'decoPrisms']) out[k].forEach((b, i) => { if (!(opt.ground && k === 'deco' && i === 0)) b.far = 1; });
  return out;
}

// ======================================================================= new maps
export const NEW_MAPS = {
  bridge: merge({
    name: 'Skyline Span', W: 48, D: 76, wallH: 7, spawnZ: 32, spawnY: 1.0, water: true, scale: 1.1, clouds: 0.7,
    sky: [0x4fa3f0, 0xe4f2ff], sun: 0xfff3dc, floor: 0x5f8a96, wall: 0x9a968c, preview: 'linear-gradient(135deg,#6cbf4a,#3f8fd0,#8a5a33)',
    floorM: 'stone', wallM: 'stone', propM: 'stone', mat: {},
    boxes: [
      // grass banks on both sides, the river runs through the middle
      ...mZ([B(0, 24, 48, 28, 1.0, GRASS, 0, { m: 'grass' })]),
      // steps from the river up to the banks
      ...m4([B(17, 8.5, 3, 1, 0.33, STONE), B(17, 9.5, 3, 1, 0.66, STONE), B(9, 8.5, 2.4, 1, 0.33, STONE), B(9, 9.5, 2.4, 1, 0.66, STONE)]),
      // the bridge
      B(0, 0, 8, 26, 0.4, WOOD, 2.6, { m: 'wood' }),
      ...mX([B(4.1, 0, 0.3, 26, 1.0, DWOOD, 3.0, { m: 'wood' })]),
      // cover on the banks
      ...mZ([B(0, 23, 4.5, 1, 1.2, STONE, 1.0), B(-7, 29, 4, 1, 1.2, STONE, 1.0), B(7, 29, 4, 1, 1.2, STONE, 1.0), B(-20, 21, 1, 5, 1.6, STONE, 1.0), B(20, 21, 1, 5, 1.6, STONE, 1.0)]),
      // river boats
      B(-14, -3, 2.6, 6.5, 1.1, 0xb0452f, 0, { m: 'wood' }), B(-14, -3.8, 2.0, 2.4, 1.4, 0xeeeeee, 1.1, { m: 'plastic' }),
      B(14, 3, 2.6, 6.5, 1.1, 0xb0452f, 0, { m: 'wood' }), B(14, 3.8, 2.0, 2.4, 1.4, 0xeeeeee, 1.1, { m: 'plastic' }),
    ],
    prisms: [...m4([P(3.2, 5, 0.85, 2.6, STONE, 0, { sides: 10 })]), ...mX([P(3.2, 0, 0.85, 2.6, STONE, 0, { sides: 10 })])],
    ramps: mZ([R(0, 16.5, 8, 7, 2.0, '-z', WOOD, 1.0, { m: 'wood' })]),
    deco: [...mZ([B(0, 10.15, 48, 0.3, 1.02, 0x8d8f96, 0, { m: 'stone' })]), ...mZ([B(0, 26, 3, 10, 0.02, DIRT, 1.0, { m: 'concrete' })])],
  }, both(merge(house(-15, 28, 7, 6, 3.6, 0xe8d2a8, 0xa6452f, '-z', 1.0), crates(9, 17, 1.0), crates(-1.5, -2), rock(-8, -5, 1.2, 1.0), rock(19, -6, 1.4, 1.2), rock(6, -8, 0.9, 0.8),
    lamp(4.1, 6, 4.0, 1.8), lamp(-4.1, 6, 4.0, 1.8), tree(-22, 14, 1.0), tree(22, 33, 1.0, 1.1), pine(12, 35, 1.0, 1.3), bush(-9, 12, 1.0), bush(14, 12, 1.0), barrel(11, 22, 0x3a7ad6, 1.0), bench(-4, 34, false, 1.0)))),

  station: merge({
    name: 'Metro Core', W: 56, D: 44, wallH: 9, spawnZ: 18, spawnY: 1.2, scale: 1.1, clouds: 0.55,
    sky: [0x6aa8ef, 0xe8f0ff], sun: 0xfff3e0, floor: 0x6b6a66, wall: 0xb08a6e, preview: 'linear-gradient(135deg,#2a62c9,#c9c9cf,#6b6a66)',
    floorM: 'asphalt', wallM: 'brick', propM: 'tile', mat: {},
    boxes: [
      // platforms
      ...mZ([B(0, 14, 56, 16, 1.2, 0xc9c9cf, 0, { m: 'tile' })]),
      // steps down to the tracks
      ...m4([B(24, 4.95, 3, 0.7, 0.4, 0xb9b9bf, 0, { m: 'tile' }), B(24, 5.65, 3, 0.7, 0.8, 0xb9b9bf, 0, { m: 'tile' }), B(12, 4.95, 2.4, 0.7, 0.4, 0xb9b9bf, 0, { m: 'tile' }), B(12, 5.65, 2.4, 0.7, 0.8, 0xb9b9bf, 0, { m: 'tile' })]),
      // canopy pillars + roofs
      ...mZ([-18, -9, 0, 9, 18].map((x) => B(x, 12.5, 0.5, 0.5, 4.0, 0x7a8492, 1.2, { m: 'metal' }))), ...mZ([-16, -6, 6, 16].map((x) => B(x, 18.5, 0.5, 0.5, 4.0, 0x7a8492, 1.2, { m: 'metal' }))),
      ...mZ([B(0, 15.5, 44, 8, 0.3, 0xd5dae2, 5.2, { m: 'plastic' })]),
      // ticket booth in the middle of each platform side
      ...mZ([B(-22, 16, 3.5, 3, 2.6, 0x2a62c9, 1.2, { m: 'plastic' })]), ...mZ([B(22, 16, 3.5, 3, 2.6, 0x2a62c9, 1.2, { m: 'plastic' })]),
      // concrete blocks between the tracks
      B(14, 0, 4, 1, 1.0, CONC, 0, { m: 'concrete' }), B(-24, 0, 4, 1, 1.0, CONC, 0, { m: 'concrete' }),
    ],
    deco: [
      ...mZ([B(0, 6.35, 56, 0.35, 0.02, YEL, 1.2)]),
      ...[-2.6, 2.6].flatMap((z) => [B(0, z - 0.72, 56, 0.12, 0.16, 0x8a8f98, 0, { m: 'metal' }), B(0, z + 0.72, 56, 0.12, 0.16, 0x8a8f98, 0, { m: 'metal' }), ...Array.from({ length: 40 }, (_, i) => B(-27 + i * 1.4, z, 0.35, 2.2, 0.08, 0x5a4636, 0, { m: 'wood' }))]),
      ...mZ([B(0, 21.85, 10, 0.1, 1.4, 0x1f2a3a, 6.0)]), ...mZ([B(0, 21.8, 9.4, 0.1, 0.9, 0xf2c230, 6.25)]),
      ...mZ([B(0, 12.5, 0.6, 0.6, 0.6, 0xffffff, 4.0)]),
    ],
  }, train(-6, -2.6, 26), both(merge(bench(-10, 15, false, 1.2), bench(10, 15, false, 1.2), vending(-13, 20.9, 0xd63a3a, -1, 1.2), vending(13, 20.9, 0x3cc24a, -1, 1.2), barrel(-3.5, 13, 0x444b55, 1.2), barrel(3.5, 13, 0x444b55, 1.2),
    crates(-14, 9, 1.2), lamp(-26, 8, 1.2), lamp(26, 8, 1.2)))),

  village: merge({
    name: 'Lantern Village', W: 60, D: 56, wallH: 7, spawnZ: 24, scale: 1.1, clouds: 0.7,
    sky: [0x58a8f5, 0xe6f3ff], sun: 0xfff1d8, floor: 0x76b84e, wall: 0x9a968c, preview: 'linear-gradient(135deg,#76b84e,#a6452f,#e8d2a8)',
    floorM: 'grass', wallM: 'stone', propM: 'wood', mat: {},
    boxes: [...mZ([B(-8, 19, 5, 1, 1.2, STONE, 0, { m: 'stone' }), B(8, 19, 5, 1, 1.2, STONE, 0, { m: 'stone' })])],
    deco: [B(0, 0, 4, 56, 0.02, DIRT, 0, { m: 'concrete' }), B(0, 0, 60, 4, 0.02, DIRT, 0, { m: 'concrete' }), ...m4([B(14, 6.2, 3, 2.4, 0.02, DIRT, 0, { m: 'concrete' })])],
  }, fountain(0, 0), both(merge(house(14, 10, 8, 6, 3.6, 0xe8d2a8, 0xa6452f, '-x'), house(-14, 10, 8, 6, 3.6, 0xd9c49a, 0x4a6aa6, '+x'), house(24, -2, 6, 8, 3.6, 0xefe2c4, 0x6a8a3a, '-x'),
    stall(6, 8, 0xd63a3a, 1), stall(-6, 8, 0x3c6fe0, 1), well(22, 18), hay(-20, 16), hay(-21, 17.2), hay(-19.6, 16, 1.0), crates(17, 18), barrel(-10, 4, 0x6b4a2e), lamp(4, 13), lamp(-4, 13),
    tree(-26, 22), tree(27, 10), pine(-27, 4, 0, 1.2), pine(26, 24, 0, 1.3), bush(-8, 23), bush(10, 24), flowers(-18, 6), flowers(18, 4, 0xffa020), bench(-3.5, 5.5), bench(3.5, 5.5)))),

  iceberg: merge({
    name: 'Frostbite', W: 56, D: 50, wallH: 5, spawnZ: 21, scale: 1.15, clouds: 0.6, ocean: true, env: 0.24,
    sky: [0x7cc0f5, 0xeef8ff], sun: 0xffffff, floor: SNOW, wall: 0xbfe6ff, preview: 'linear-gradient(135deg,#eef8ff,#7cc0f5,#a8dcff)',
    light: { sun: 1.75, hemi: 1.15, sky: 0xe8f6ff, ground: 0xa8c8e0, fog: [0xdff0ff, 70, 230] },
    floorM: 'snow', wallM: 'ice', propM: 'ice', mat: {},
    boxes: [
      B(0, 0, 8, 8, 1.2, ICE, 0, { m: 'ice' }),
      ...m4([B(7, 12, 6, 1, 2.2, ICE, 0, { m: 'ice' }), B(10, 18, 1.6, 1.6, 1.6, ICE, 0, { m: 'ice' }), B(22, 6, 3, 3, 1.2, ICE, 0, { m: 'ice' }), B(22, 6, 2, 2, 1.2, ICE, 1.2, { m: 'ice' })]),
      ...mX([B(20, 0, 1, 8, 2.4, ICE, 0, { m: 'ice' })]),
    ],
    ramps: [...mZ([R(0, 5.5, 3, 3, 1.2, '-z', SNOW, 0, { m: 'snow' })]), ...mX([R(5.5, 0, 3, 3, 1.2, '-x', SNOW, 0, { m: 'snow' })])],
    decoPrisms: [K(12, 0, 3.6, 0.03, 0xbfe6ff, 0.005, { sides: 18, m: 'ice' }), K(-12, 0, 3.6, 0.03, 0xbfe6ff, 0.005, { sides: 18, m: 'ice' })],
  }, all([[14, 8, 1], [-14, -8, -1], [-14, 8, 1], [14, -8, -1]], (x, z, d) => igloo(x, z, 2.8, d)),
    all([[2.4, 2.4, 0.5, 2.2], [-2.4, -2.4, 0.5, 2.6], [24, 16, 1.3, 4.5], [-24, -16, 1.3, 4.5], [-24, 16, 1.0, 3.5], [24, -16, 1.0, 3.5], [16, 0, 0.8, 2.2], [-16, 0, 0.8, 2.2]], spike),
    both(merge(snowman(8, 19.5), pine(-26, 12, 0, 1.2, true), pine(26, 22, 0, 1.4, true), pine(-12, 22, 0, 1.1, true)))),

  battleground: merge({
    name: 'Warfront', W: 64, D: 56, wallH: 7, spawnZ: 24, scale: 1.1, clouds: 0.5,
    sky: [0x8ab0d8, 0xeae6dc], sun: 0xfff0d0, floor: 0x7c8c4e, wall: 0x8a7f6a, preview: 'linear-gradient(135deg,#5d6b3d,#c9b48a,#7c8c4e)',
    light: { sun: 2.1, hemi: 1.3, sky: 0xf0e8d8, ground: 0x6a6a4a, fog: [0xd8d2c0, 60, 220] },
    floorM: 'grass', wallM: 'concrete', propM: 'concrete', mat: {},
    boxes: [
      // ruined building in the middle
      B(0, 0, 8, 1, 3.0, CONC, 0, { m: 'brick' }), B(-4, 3, 1, 6, 2.0, CONC, 0, { m: 'brick' }), B(4.5, -3, 1, 5, 1.4, CONC, 0, { m: 'brick' }), B(-1.5, -4.5, 3, 1, 1.0, CONC, 0, { m: 'brick' }),
      B(2, 3, 1.2, 1.2, 0.6, 0x8d9197, 0, { m: 'concrete' }), B(-2.5, -1.8, 1.0, 1.4, 0.5, 0x8d9197, 0, { m: 'concrete' }),
    ],
    deco: [B(0, 0, 3, 56, 0.02, 0x8a7350, 0, { m: 'concrete' }), B(0, 0, 64, 3, 0.02, 0x8a7350, 0, { m: 'concrete' })],
  }, both(merge(tank(12, 7, 1), bunker(-20, 10, 1), tower(-27, 21, 1), sandbags(0, 13, 9), sandbags(-12, 18, 6), sandbags(14, 18, 6), sandbags(-24, 2, 6, false), sandbags(24, 4, 6, false),
    tent(14, 23.5), crates(-9, 6), barrel(8, -2, 0x5d6b3d), barrel(9, -1, 0x5d6b3d), crater(-10, -4), crater(20, 5, 1.6), flag(-6, 25, 0x3c6fe0), wire(-16, 14, 8), crates(25, 12)))),
  // the hub lobby: a sci-fi hangar with a long runway, glowing play pads on both sides, stalls at the entrance and the range gate at the far end
  lobby: merge({
    name: 'Rift Plaza', hidden: true, W: 34, D: 96, wallH: 10, spawnZ: 42, indoor: true, scale: 1, clouds: 0, env: 0.35,
    sky: [0x0d1020, 0x1c2240], sun: 0xe8ecff, floor: 0x1d212b, wall: 0x3b4152, preview: 'linear-gradient(135deg,#1d212b,#3b4152)',
    floorM: 'grid', wallM: 'metal', propM: 'metal', mat: {},
    boxes: [
      // range gate at the far end: two towers and a beam
      B(-5, -44, 2.4, 2.4, 9, 0x2a2f3d, 0, { m: 'metal' }), B(5, -44, 2.4, 2.4, 9, 0x2a2f3d, 0, { m: 'metal' }), B(0, -44, 12.4, 2.4, 1.2, 0x2a2f3d, 8, { m: 'metal' }),
      // stall counters at the entrance (weapons left, shop right)
      B(-13, 30, 5, 7, 1.15, 0x2c3142, 0, { m: 'metal' }), B(13, 30, 5, 7, 1.15, 0x2c3142, 0, { m: 'metal' }),
      // wall pillars between the pad bays
      ...[-30, -18, -6, 6, 18].flatMap((z) => [B(-16.2, z, 1.6, 1.6, 10, 0x4a5163, 0, { m: 'metal' }), B(16.2, z, 1.6, 1.6, 10, 0x4a5163, 0, { m: 'metal' })]),
    ],
    deco: [
      // the runway: dark strip with colored lane lines
      B(0, 0, 9, 92, 0.02, 0x14171f, 0, { m: 'plastic' }),
      // chevrons pointing down the runway
      ...[34, 20, 8, -4, -16, -28].flatMap((z) => [B(-0.7, z, 1.8, 0.35, 0.035, 0xdfe6ff, 0, { m: 'plastic', ry: 0.6 }), B(0.7, z, 1.8, 0.35, 0.035, 0xdfe6ff, 0, { m: 'plastic', ry: -0.6 })]),
      // wall panels behind each pad bay and screens above them
      ...[-24, -12, 0, 12, 24].flatMap((z) => [B(-16.6, z, 0.4, 10, 6, 0x2c3140, 0, { m: 'metal' }), B(16.6, z, 0.4, 10, 6, 0x2c3140, 0, { m: 'metal' }), B(-16.3, z, 0.2, 7, 2.6, 0x0b0e16, 3.6, { m: 'plastic' }), B(16.3, z, 0.2, 7, 2.6, 0x0b0e16, 3.6, { m: 'plastic' })]),
      // stall roofs
      B(-13, 30, 6, 8, 0.4, 0xff8a1f, 4, { m: 'plastic' }), B(13, 30, 6, 8, 0.4, 0xf0399f, 4, { m: 'plastic' }),
      // ceiling with light panels
      B(0, 0, 34, 96, 0.4, 0x232836, 10, { m: 'metal' }),
    ],
    glow: [
      ...[-36, -24, -12, 0, 12, 24, 36].map((z) => B(0, z, 10, 2.2, 0.1, 0xdfe8ff, 9.85)),
      ...[-24, -12, 0, 12, 24].flatMap((z) => [B(-16.15, z, 0.1, 6.6, 0.12, 0x2f9cff, 3.5), B(16.15, z, 0.1, 6.6, 0.12, 0xff3344, 3.5)]),
      B(-2.2, 0, 0.25, 92, 0.03, 0xff3344, 0.01), B(2.2, 0, 0.25, 92, 0.03, 0x2f9cff, 0.01), B(-4.6, 0, 0.18, 92, 0.03, 0xffc21f, 0.01), B(4.6, 0, 0.18, 92, 0.03, 0x8a4bff, 0.01),
      B(0, -44.2, 9.6, 0.3, 7.6, 0x7a5cff, 0.2), B(-13, 26.4, 4.6, 0.2, 0.25, 0xffc46b, 1.15), B(13, 26.4, 4.6, 0.2, 0.25, 0xff8fd6, 1.15),
    ],
  }),
  // training range: shoot dummies at 10 / 20 / 40 / 60 / 80 m, moving targets, and a movement course
  range: merge({
    name: 'Training Range', hidden: true, W: 44, D: 100, wallH: 9, spawnZ: 44, scale: 1, clouds: 0.6,
    sky: [0x5aa6f2, 0xe8f2ff], sun: 0xfff6e6, floor: 0xb9bec8, wall: 0x6f7a8c, preview: 'linear-gradient(135deg,#b9bec8,#6f7a8c)',
    floorM: 'grid', wallM: 'concrete', propM: 'concrete', mat: {},
    boxes: [
      // shooting booth wall the player stands behind
      B(4, 38, 14, 0.6, 1.1, 0x8796ad, 0, { m: 'metal' }),
      // movement course on the left: steps, jump boxes, a slide tunnel, ramps
      B(-12, 30, 3, 3, 1.0, 0xf2c230, 0, { m: 'plastic' }), B(-12, 26, 3, 3, 2.0, 0xf2c230, 0, { m: 'plastic' }), B(-12, 22, 3, 3, 3.0, 0xf2c230, 0, { m: 'plastic' }),
      B(-15.5, 12, 0.6, 6, 1.4, 0x3c6fe0, 0, { m: 'plastic' }), B(-8.5, 12, 0.6, 6, 1.4, 0x3c6fe0, 0, { m: 'plastic' }), B(-12, 12, 7.6, 6, 0.4, 0x3c6fe0, 1.4, { m: 'plastic' }),
      B(-12, 0, 6, 1, 1.1, 0xe33b3b, 0, { m: 'plastic' }), B(-12, -6, 6, 1, 1.1, 0xe33b3b, 0, { m: 'plastic' }),
      B(-12, -20, 8, 8, 3.0, 0x8a93a3, 0, { m: 'concrete' }),
    ],
    ramps: [R(-12, -12.5, 6, 7, 3.0, '-z', 0x8a93a3, 0, { m: 'concrete' })],
    deco: [
      // distance lines (10, 20, 40, 60, 80 m)
      ...[[32, 0x3cc24a], [22, 0xf2c230], [2, 0xff8a1a], [-18, 0xe33b3b], [-38, 0xb04cff]].map(([z, c]) => B(8.5, z, 20, 0.5, 0.03, c, 0, { m: 'plastic' })),
      // target boards behind the dummies
      ...[32, 22, 2, -18, -38].flatMap((z) => [B(4, z - 1.4, 2.6, 0.2, 3, 0xffffff, 0, { m: 'plastic' }), B(4, z - 1.5, 1.6, 0.06, 1.6, 0xe33b3b, 1.0), B(4, z - 1.54, 0.8, 0.06, 0.8, 0xffffff, 1.4)]),
      // rails for the moving targets
      ...[22, 2].map((z) => B(14, z, 12, 0.3, 0.12, 0x2a2f38, 0, { m: 'metal' })),
      B(4, 41, 40, 6, 0.03, 0x2a3346, 0, { m: 'plastic' }),
    ],
  }, scenery('city', 44, 100, { ground: 0x9aa0ad, groundM: 'concrete', seed: 21 })),
};
// the red team's flag on their side
NEW_MAPS.battleground.deco.forEach((b) => { if (b.c === 0x3c6fe0 && b.z < 0) b.c = 0xe8443a; });

// ======================================================================= upgrades for the original maps
export function upgradeMaps(MAPS) {
  const sc = (id, kind, opt) => { const m = MAPS[id]; if (m) merge(m, scenery(kind, m.W, m.D, opt)); };
  sc('arena', 'city', { ground: 0x9aa0ad, groundM: 'concrete', seed: 2 });
  sc('crossroads', 'mountains forest', { ground: 0x5fbf5a, seed: 3 });
  sc('graveyard', 'mountains forest', { ground: 0x2f4a2c, seed: 4 });
  sc('playground', 'mountains', { ground: 0x8fb84a, seed: 5 });
  sc('docks', 'city', { seed: 6 });
  sc('construction', 'city', { ground: 0xb8bcc2, groundM: 'concrete', seed: 7 });
  sc('onyx', 'volcano', { ground: 0x2c2a2f, groundM: 'stone', seed: 8 });
  sc('bridge', 'mountains forest', { ground: 0x6cbf4a, seed: 9 });
  sc('station', 'city', { ground: 0x8a8d92, groundM: 'asphalt', seed: 10 });
  sc('village', 'mountains forest', { ground: 0x76b84e, seed: 11 });
  sc('iceberg', 'snowpeaks floes', { seed: 12 });
  sc('battleground', 'mountains', { ground: 0x7c8c4e, seed: 13 });
  const add = (id, ...g) => { if (MAPS[id]) merge(MAPS[id], ...g); };
  // team banners hanging on the arena walls
  add('arena', { deco: [...[-16, 16].flatMap((x) => [B(x, 23.85, 3.2, 0.08, 5, 0x2f8fea, 3.5, { m: 'carpet' }), B(x, -23.85, 3.2, 0.08, 5, 0xe33b3b, 3.5, { m: 'carpet' })])] });
  add('crossroads', both(merge(bench(8, 4, true), lamp(6, 24), lamp(-6, 24), bush(12, 22), bush(-18, 24), flowers(4, 26), flowers(-26, 8, 0xa05aff), bush(30, 4))));
  add('graveyard', both(merge(...[[6, 12], [18, 4], [-9, 16], [24, 22]].map(([x, z]) => ({ decoPrisms: [K(x, z, 0.55, 0.6, 0xff8a1a, 0, { sides: 10, r1: 0.4 }), K(x, z, 0.08, 0.2, 0x3a6a2a, 0.6, { sides: 6 })], glow: [B(x, z + 0.42, 0.25, 0.05, 0.15, 0xffc040, 0.25)] })),
    rock(26, -8, 1.3, 1.0, 0, 0x4a4650))));
  add('splash', both(merge(umbrella(25, 17, 0xff4d6d), umbrella(-25, 16, 0x3cc24a), { deco: [B(23, 18, 1.4, 2.6, 0.04, 0xffd23f, 0.4), B(-23, 15.5, 1.4, 2.6, 0.04, 0x3aa0ff, 0.4)] })));
  add('playground', both(merge({ deco: [B(-20, 18, 0.2, 0.2, 3.4, 0xd63a3a, 0, { m: 'metal' }), B(-15, 18, 0.2, 0.2, 3.4, 0xd63a3a, 0, { m: 'metal' }), B(-17.5, 18, 5.2, 0.2, 0.2, 0xd63a3a, 3.3, { m: 'metal' }),
    B(-18.6, 18, 0.9, 0.5, 0.08, 0x3c6fe0, 0.6), B(-16.4, 18, 0.9, 0.5, 0.08, 0xffd23f, 0.6), B(-18.6, 18, 0.03, 0.03, 2.7, 0x888888, 0.65), B(-16.4, 18, 0.03, 0.03, 2.7, 0x888888, 0.65)] },
    { deco: [B(22, -18, 5, 5, 0.25, 0xe8c87a, 0, { m: 'concrete' })] })));
  add('docks', both(merge(crates(-10, 20), barrel(18, 21, 0x3a7ad6), { boxes: [B(8, -21, 1.6, 2.6, 1.2, 0xf2b33d, 0, { m: 'metal' })], deco: [B(8, -22.6, 0.12, 1.2, 2.4, 0x333333, 0.4), B(8, -22, 1.2, 1.6, 0.08, 0x555555, 0.2)] })));
  add('construction', both(merge(cone(6, 18), cone(7.2, 18.6), cone(-2, 6), cone(21, 2), { deco: [B(24, 17, 0.1, 0.1, 2.4, 0x8a5a33), B(25, 17, 0.1, 0.1, 2.4, 0x8a5a33), B(24.5, 17, 1.2, 0.12, 0.3, 0xffffff, 1.6)] })));
  add('backrooms', { boxes: [...mX([B(8, 0, 1.2, 1.2, 1.0, 0xc8a26a, 0, { m: 'carpet' })]), B(0, 4, 1.4, 1.0, 0.9, 0xc8a26a, 0, { m: 'carpet' }), B(0, -4, 1.4, 1.0, 0.9, 0xc8a26a, 0, { m: 'carpet' })] });
}
