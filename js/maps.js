import { NEW_MAPS, upgradeMaps } from './maps2.js';
import { STAGED } from './staged.js';
// Map definitions. Units: the player is 2.1 tall. Layouts are original, each with its own theme.
// B: box (x,z centre; w,d size; h height; y bottom). R: ramp rising toward dir. P: solid prism/cylinder. K: decorative prism/cone.
export const B = (x, z, w, d, h, c, y = 0, o = {}) => ({ x, z, w, d, h, c, y, ...o });
export const R = (x, z, w, d, h, dir, c, y = 0, o = {}) => ({ x, z, w, d, h, dir, c, y, ...o });
export const P = (x, z, r, h, c, y = 0, o = {}) => ({ x, z, r, h, c, y, sides: 6, r1: r, ...o });
const K = P;
const flipX = (b) => ({ ...b, x: -b.x, dir: b.dir === '+x' ? '-x' : b.dir === '-x' ? '+x' : b.dir });
const flipZ = (b) => ({ ...b, z: -b.z, dir: b.dir === '+z' ? '-z' : b.dir === '-z' ? '+z' : b.dir });
export const mX = (l) => l.flatMap((b) => (b.x === 0 ? [b] : [b, flipX(b)]));
export const mZ = (l) => l.flatMap((b) => (b.z === 0 ? [b] : [b, flipZ(b)]));
export const m4 = (l) => mZ(mX(l));
function merge(def, ...extras) {
  for (const e of extras) for (const k of ['boxes', 'deco', 'glow', 'ramps', 'prisms', 'decoPrisms']) if (e[k]) def[k] = [...(def[k] || []), ...e[k]];
  return def;
}
const all = (list, fn) => list.reduce((acc, p) => merge(acc, fn(...p)), {});

// ---- props
const roundTree = (x, z) => ({ boxes: [B(x, z, 0.6, 0.6, 3, 0x7a5232)], deco: [B(x, z, 2.8, 2.8, 2.6, 0x56b84a, 2.6), B(x, z, 1.8, 1.8, 0.8, 0x6ccc5a, 5.2)] });
const pine = (x, z, s = 1) => ({ decoPrisms: [K(x, z, 0.35 * s, 2 * s, 0x6b4a2e, 0, { sides: 8 }), K(x, z, 2.2 * s, 2.6 * s, 0x2f6a3a, 1.6 * s, { sides: 8, r1: 0 }), K(x, z, 1.7 * s, 2.3 * s, 0x37793f, 3.3 * s, { sides: 8, r1: 0 }), K(x, z, 1.2 * s, 2 * s, 0x3f8848, 4.8 * s, { sides: 8, r1: 0 })] });
const palm = (x, z) => ({ decoPrisms: [K(x, z, 0.32, 6.5, 0x8a5a33, 0, { sides: 8, r1: 0.24 })], deco: [B(x, z, 4.6, 1, 0.22, 0x3cae3c, 6.4), B(x, z, 1, 4.6, 0.22, 0x3cae3c, 6.4), B(x, z, 3, 3, 0.25, 0x48c048, 6.6)] });
const deadTree = (x, z) => ({ boxes: [B(x, z, 0.5, 0.5, 4.5, 0x3b2a20)], deco: [B(x + 0.8, z, 1.6, 0.22, 0.22, 0x3b2a20, 3.1), B(x - 0.6, z + 0.3, 1.2, 0.2, 0.2, 0x3b2a20, 3.7), B(x, z - 0.7, 0.2, 1.4, 0.2, 0x3b2a20, 2.6)] });
const lamp = (x, z, h = 3.2) => ({ boxes: [B(x, z, 0.22, 0.22, h, 0x24262b)], glow: [B(x, z, 0.5, 0.5, 0.55, 0xffd27a, h)], deco: [B(x, z, 0.7, 0.7, 0.12, 0x24262b, h + 0.55)] });
const tires = (x, z) => ({ boxes: [B(x, z, 1.2, 1.2, 1.3, 0x1d1d20, 0, { hidden: true })], decoPrisms: [0, 0.44, 0.88].map((y) => K(x, z, 0.68, 0.42, 0x1d1d20, y, { sides: 10, r1: 0.68 })) });
const barrel = (x, z, c = 0xc93a32) => ({ prisms: [P(x, z, 0.45, 1.15, c, 0, { sides: 12 })], decoPrisms: [K(x, z, 0.47, 0.12, 0xeeeeee, 0.5, { sides: 12, r1: 0.47 })] });
const flagTower = (x, z, c, roof) => ({ prisms: [P(x, z, 1.1, 4.6, c, 0, { sides: 12 })], decoPrisms: [K(x, z, 1.35, 1.8, roof, 4.6, { sides: 12, r1: 0 })], deco: [B(x, z, 0.08, 0.08, 1.4, 0x333333, 6.3), B(x + 0.45, z, 0.8, 0.06, 0.5, 0xe8443a, 7.1)] });
const crenels = (W, D, h, c) => {
  const out = [];
  for (let x = -W / 2; x <= W / 2; x += 2.4) { out.push(B(x, D / 2 + 0.5, 1.2, 1, 0.8, c, h), B(x, -D / 2 - 0.5, 1.2, 1, 0.8, c, h)); }
  for (let z = -D / 2; z <= D / 2; z += 2.4) { out.push(B(W / 2 + 0.5, z, 1, 1.2, 0.8, c, h), B(-W / 2 - 0.5, z, 1, 1.2, 0.8, c, h)); }
  return out;
};

// ---- colours
const GRID = 0xd2d5e2, YEL = 0xf2b33d;
const IR = 0xe8443a, IB = 0x3c6fe0, IY = 0xf5c838, IG = 0x3cc24a;
const WOOD = 0xa8743f, CRATE = 0xb98250;
const ROCK = 0x4a4650;

export const MAPS = {
  arena: {
    name: 'Neon Coliseum', model: 'arena', modelV: 1, W: 56, D: 48, wallH: 12, spawnZ: 20, scale: 1.2, clouds: 0.5,
    sky: [0x7fa8e8, 0xe4e8f6], sun: 0xfff6ea, floor: 0xd9dbe6, wall: 0xcfd2df, preview: 'linear-gradient(135deg,#c9ccda,#eef0f6)',
    light: { sun: 2.3, hemi: 1.4, sky: 0xe8eeff, ground: 0x8a8ca0, fog: [0xe4e8f6, 80, 260] },
    floorM: 'grid', wallM: 'grid', propM: 'grid', mat: {},
    boxes: [
      ...mX([B(3, 0, 1.6, 4, 3.2, 0xc8cbd9)]), B(0, 0, 7.6, 4, 1.0, GRID, 3.2),
      ...mZ([B(0, 8, 8, 1.6, 1.2, 0xd6d8e4), B(0, 14, 10, 1.6, 3.8, 0xcdd0dd)]),
      ...m4([B(9, 5, 3, 3, 5.5, 0xc4c7d6), B(14, 10, 5, 1.6, 3.8, 0xcfd2df), B(16, 7.5, 1.6, 4, 3.8, 0xcfd2df), B(8.5, 12, 3, 1.6, 1.2, 0xd6d8e4), B(10, 18, 2.4, 2.4, 4.4, 0xc4c7d6)]),
      ...mX([B(12, 0, 1.6, 4.5, 1.2, 0xd6d8e4), B(23, 0, 6, 16, 2.4, GRID), B(20.2, 0, 0.4, 16, 1.0, 0xc8cbd9, 2.4)]),
    ],
    ramps: m4([R(23, 11, 6, 6, 2.4, '-z', GRID)]),
    logos: [{ x: 0, y: 1.5, z: 14.82, w: 2 }, { x: 0, y: 1.5, z: -14.82, w: 2, ry: Math.PI }, { x: 0, y: 1.5, z: 13.18, w: 2, ry: Math.PI }, { x: 0, y: 1.5, z: -13.18, w: 2 }],
  },

  backrooms: (() => {
    const PIL = 0xc9a94a, BASE = 0xe2cf88;
    const def = {
      name: 'Maze Vault', W: 48, D: 44, wallH: 4.2, spawnZ: 19.5, indoor: true, scale: 1.1, clouds: 0, env: 0.4,
      sky: [0x6e5f28, 0x6e5f28], sun: 0xfff1c0, floor: 0x7d6c34, wall: PIL, preview: 'linear-gradient(135deg,#8a6d1c,#3f3410)',
      light: { sun: 0.1, hemi: 1.45, sky: 0xffeab0, ground: 0x5a4a20, fog: [0x4a3e18, 6, 38], shadows: false },
      floorM: 'carpet', wallM: 'wallpaper', propM: 'wallpaper', mat: { [BASE]: 'wood', 0xd8cfa0: 'ceiling' },
      boxes: [], glow: [],
    };
    for (const x of [4, 12, 20]) for (const z of [4, 11, 16]) def.boxes.push(...m4([B(x, z, 2.4, 2.4, 4.2, PIL), B(x, z, 2.75, 2.75, 0.35, BASE)]));
    def.boxes.push(...m4([B(8, 7.5, 5.6, 0.5, 4.2, PIL), B(16, 13.5, 0.5, 5, 4.2, PIL)]), ...mZ([B(0, 9, 4, 0.5, 4.2, PIL)]), B(0, 0, 48, 44, 0.5, 0xd8cfa0, 4.2));
    for (let x = -20; x <= 20; x += 8) for (let z = -16; z <= 16; z += 8) def.glow.push(B(x, z, 2.4, 1.2, 0.05, 0xfff6cc, 4.15));
    return def;
  })(),

  crossroads: merge({
    name: 'Rift Junction', W: 64, D: 64, wallH: 10, spawnZ: 28, scale: 1.1, clouds: 0.75,
    sky: [0x5aaef5, 0xe6f3ff], sun: 0xfff3dc, floor: 0x5fbf5a, wall: 0xc9ccd2, preview: 'linear-gradient(135deg,#5fbf5a,#c9ccd2)',
    floorM: 'grass', wallM: 'stone', propM: 'plastic',
    mat: { 0x9a6a3a: 'grass', 0x5fbf5a: 'grass', 0x4fae4c: 'grass', 0xb9bdc4: 'stone', 0xa7abb3: 'stone', 0xc9ccd2: 'stone', 0x8d5f35: 'wood' },
    boxes: [
      // terraces (dirt + grass top), jump up to 1.2
      ...m4([B(14, 13, 10, 7, 0.9, 0x8d5f35), B(14, 13, 10, 7, 0.3, 0x4fae4c, 0.9), B(25, 6, 6, 9, 0.9, 0x8d5f35), B(25, 6, 6, 9, 0.3, 0x4fae4c, 0.9)]),
      // stepped grey castle blocks (climb for high ground)
      ...mX([B(20, 0, 8, 8, 1.2, 0xb9bdc4), B(20, 0, 5.6, 5.6, 1.2, 0xa7abb3, 1.2), B(20, 0, 3, 3, 1.2, 0xb9bdc4, 2.4)]),
      // scaffold tower in the middle (walk through the bottom)
      ...m4([B(2.6, 2.6, 0.5, 0.5, 11, 0x2b3550)]),
      B(0, 0, 6, 6, 0.3, 0x8fd0f0, 3.2), B(0, 0, 6, 6, 0.3, 0x8fd0f0, 6.4), B(0, 0, 6, 6, 0.3, 0x8fd0f0, 9.6),
      ...mZ([B(0, 9, 6, 1.2, 1.2, 0xb9bdc4), B(0, 18, 4, 1.2, 3.8, 0xb9bdc4)]),
      ...m4([B(7, 20, 2, 2, 1.2, IY)]),
    ],
    deco: [B(0, 0, 4, 64, 0.02, 0x9a6a3a), B(0, 0, 64, 4, 0.02, 0x9a6a3a), ...crenels(64, 64, 10, 0xe8e8ea),
      B(-2.1, 0.3, 0.3, 0.3, 3.0, IY, 0.2), B(2.1, -0.3, 0.3, 0.3, 3.0, IY, 3.5), B(-2.1, 0.3, 0.3, 0.3, 3.0, IY, 6.7)],
  }, ...[[10, 26], [-10, 26], [10, -26], [-10, -26], [28, 18], [-28, -18], [28, -16], [-28, 16]].map(([x, z]) => roundTree(x, z))),

  graveyard: merge({
    name: 'Shade Hollow', W: 60, D: 52, wallH: 8, spawnZ: 23, stars: true, scale: 1.15, clouds: 0.4, cloudColor: 0x33405e, env: 0.22,
    sky: [0x070d22, 0x2b3d63], sun: 0xa9bcff, floor: 0x3f5f3a, wall: 0x5b5f66, preview: 'linear-gradient(135deg,#0a1330,#3f5f3a)',
    light: { sun: 1.4, hemi: 1.0, sky: 0x7a90d0, ground: 0x1d2616, fog: [0x1d2a45, 22, 95], shadows: true },
    floorM: 'grass', wallM: 'stone', propM: 'stone',
    mat: { 0x7a5a44: 'wood', 0x6e5140: 'wood', 0x8a6a54: 'wood', 0x4a3a32: 'shingle', 0x5e463a: 'wood', 0x8a6a50: 'wood', 0x5a4636: 'wood', 0x26262b: 'metal', 0x24262b: 'metal', 0x3b2a20: 'wood' },
    boxes: [
      ...mZ([B(-4.6, 6, 6.8, 0.6, 3.6, 0x7a5a44), B(4.6, 6, 6.8, 0.6, 3.6, 0x7a5a44), B(0, 6, 2.4, 0.6, 0.8, 0x7a5a44, 2.8)]),
      ...mX([B(8, -3.75, 0.6, 4.5, 3.6, 0x6e5140), B(8, 3.75, 0.6, 4.5, 3.6, 0x6e5140), B(8, 0, 0.6, 3, 1.2, 0x6e5140), B(8, 0, 0.6, 3, 1.2, 0x6e5140, 2.4)]),
      B(0, -3.6, 0.4, 4.8, 3.6, 0x8a6a54), B(0, 3.6, 0.4, 4.8, 3.6, 0x8a6a54), B(0, 0, 0.4, 2.4, 0.8, 0x8a6a54, 2.8),
      B(0, 0, 10.8, 12.6, 0.4, 0x4a3a32, 3.6),
      B(6.85, -4.65, 2.9, 3.3, 0.4, 0x4a3a32, 3.6), B(6.85, 5.15, 2.9, 2.3, 0.4, 0x4a3a32, 3.6),
      B(-6.85, 4.65, 2.9, 3.3, 0.4, 0x4a3a32, 3.6), B(-6.85, -5.15, 2.9, 2.3, 0.4, 0x4a3a32, 3.6),
      ...mZ([B(0, 6.15, 16.6, 0.3, 0.9, 0x5e463a, 4)]), ...mX([B(8.15, 0, 0.3, 12, 0.9, 0x5e463a, 4)]),
      ...[13, 16.2, 25.8].flatMap((x) => [-10, -6, -2, 2, 6, 10].flatMap((z, i) => mX([i % 4 === 3 ? B(x, z, 0.26, 0.26, 1.6, 0x9aa0a8) : B(x, z, 1.0, 0.3, 1.15 + (i % 3) * 0.12, 0x8a9098)]))),
      ...mX([B(21, 0, 5, 5, 3.4, 0x6b7078), B(21, 0, 5.8, 5.8, 0.4, 0x50555c, 3.4)]),
      ...m4([B(11, 8, 0.2, 9, 1.1, 0x26262b)]),
      ...mZ([B(0, 14, 4, 1, 3.6, 0x5b5f66), B(6, 19, 3, 1, 1.2, 0x5b5f66), B(-6, 19, 3, 1, 1.2, 0x5b5f66)]),
    ],
    ramps: [R(6.5, 0.5, 1.8, 7, 3.6, '-z', 0x8a6a50), R(-6.5, -0.5, 1.8, 7, 3.6, '+z', 0x8a6a50)],
    deco: [B(0, 0, 15.4, 11.4, 0.02, 0x5a4636)],
  }, ...[[14, 18], [-14, -18], [-14, 18], [14, -18], [27, 15], [-27, -15]].map(([x, z]) => deadTree(x, z)),
    ...[[4, 10], [-4, -10], [-4, 10], [4, -10], [12, 21], [-12, -21], [-12, 21], [12, -21]].map(([x, z]) => lamp(x, z))),

  splash: merge({
    name: 'Tidal Park', W: 60, D: 48, wallH: 5, spawnZ: 20, water: true, ocean: true, floorExt: 320, scale: 1.2, clouds: 0.7,
    sky: [0x3fa7ff, 0xe0f4ff], sun: 0xfff6e6, floor: 0x1f8fd6, wall: IY, preview: 'linear-gradient(135deg,#3c6fe0,#f5c838,#3cc24a)',
    floorM: 'pool', wallM: 'plastic', propM: 'plastic', mat: {},
    boxes: [
      ...mZ([B(0, 19.5, 22, 8, 0.4, IB), B(0, 15.3, 22, 0.6, 0.45, IY)]),
      B(0, 0, 5, 5, 0.4, 0x2a2a2e, 0, { bounce: true }),
      ...mZ([B(0, 2.8, 6.2, 0.6, 0.45, IG)]), ...mX([B(2.8, 0, 0.6, 5, 0.45, IY)]),
      ...m4([B(8, 7, 6, 1.6, 3.4, IG), B(12, 15.5, 2, 2, 1.2, IR), B(5, 11.5, 3, 1.4, 1.2, IY)]),
      ...mX([B(16, 0, 1.6, 8, 3.4, IR), B(25, 0, 6, 10, 2.4, IY), B(22.2, 0, 0.4, 10, 1.0, IG, 2.4)]),
      ...mZ([B(0, 10.5, 8, 1.6, 1.2, IB)]),
    ],
    ramps: m4([R(25, 7.5, 6, 5, 2.4, '-z', IR)]),
  }, all([[10, 10], [-10, 10], [10, -10], [-10, -10]], (x, z) => flagTower(x, z, IB, IR)),
    all([[-26, 30], [-12, 32], [6, 31], [22, 30], [36, 14], [37, -6], [-37, 4], [-36, -16], [-20, -31], [0, -32], [18, -31], [34, -26]], palm)),

  playground: merge({
    name: 'Toybox Yard', W: 56, D: 48, wallH: 7, spawnZ: 20, scale: 1.15, clouds: 0.6,
    sky: [0x4aa0f0, 0xdff0ff], sun: 0xfff1d0, floor: 0x9cbf4c, wall: WOOD, preview: 'linear-gradient(135deg,#9cbf4c,#a8743f)',
    floorM: 'grass', wallM: 'wood', propM: 'wood', mat: {},
    boxes: [
      ...m4([B(8, 6, 6, 0.4, 3.8, WOOD), B(14, 12, 0.4, 7, 3.8, WOOD), B(20, 4, 6, 0.4, 3.8, WOOD), B(5, 15, 0.4, 5, 3.8, WOOD),
        B(11, 6, 0.5, 0.5, 4.1, 0x8a5a30), B(5, 6, 0.5, 0.5, 4.1, 0x8a5a30), B(14, 15.5, 0.5, 0.5, 4.1, 0x8a5a30),
        B(11, 2.5, 1.6, 1.6, 1.6, CRATE), B(12.8, 2.5, 1.6, 1.6, 1.6, CRATE), B(11.9, 2.5, 1.2, 1.2, 1.2, CRATE, 1.6), B(22, 15, 1.6, 1.6, 1.6, CRATE), B(3, 9, 1.6, 1.6, 1.6, CRATE), B(23.6, 15, 1.2, 1.2, 1.2, CRATE)]),
      ...mX([B(17, 0, 0.4, 6, 3.8, WOOD)]),
      ...m4([B(3, 3, 0.4, 0.4, 3.2, 0x8a5a30)]), B(0, 0, 7.4, 7.4, 0.4, 0x7a4f2a, 3.2), B(0, 0, 2, 2, 1.2, CRATE),
    ],
    logos: [{ x: 11, y: 0.8, z: 1.69, w: 1.2, ry: Math.PI }, { x: -11, y: 0.8, z: -1.69, w: 1.2 }, { x: 0, y: 0.6, z: 1.01, w: 1 }, { x: 0, y: 0.6, z: -1.01, w: 1, ry: Math.PI }, { x: 22, y: 0.8, z: 14.19, w: 1.2, ry: Math.PI }, { x: -22, y: 0.8, z: -14.19, w: 1.2 }],
  }, all([[6.5, 10], [-6.5, 10], [6.5, -10], [-6.5, -10], [18, 9], [-18, 9], [18, -9], [-18, -9]], tires),
    all([[-24, 30], [-12, 31], [0, 32], [12, 30], [26, 31], [35, 14], [36, 0], [35, -14], [-35, 12], [-36, -2], [-35, -16], [-22, -31], [-6, -32], [10, -30], [24, -31]], (x, z) => pine(x, z, 1.3))),

  docks: merge({
    name: 'Harbor Nine', W: 64, D: 52, wallH: 8, spawnZ: 23, ocean: true, scale: 1.1, clouds: 0.65,
    sky: [0x4a9ef0, 0xe8f2ff], sun: 0xfff2dc, floor: 0xa9b3bf, wall: 0x7d8794, preview: 'linear-gradient(135deg,#c0392b,#e0b030,#2f5fb0)',
    floorM: 'concrete', wallM: 'metal', propM: 'corrugated', mat: { [CRATE]: 'wood', 0x8f969f: 'metal', 0xe8eaee: 'corrugated' },
    boxes: [
      // warehouses with a big open door facing the middle
      ...mX([B(23.8, 0, 0.4, 14, 5, 0xe8eaee), B(18, 6.8, 12, 0.4, 5, 0xe8eaee), B(18, -6.8, 12, 0.4, 5, 0xe8eaee),
        B(12.2, 5, 0.4, 4, 5, 0xe8eaee), B(12.2, -5, 0.4, 4, 5, 0xe8eaee), B(12.2, 0, 0.4, 6, 1.2, 0xe8eaee, 3.8),
        B(18, 0, 12.6, 14.6, 0.4, 0x8f969f, 5), B(20, 3, 1.6, 1.6, 1.6, CRATE), B(21.6, 3, 1.6, 1.6, 1.6, CRATE), B(20.8, 3, 1.2, 1.2, 1.2, CRATE, 1.6), B(20, -4, 2, 2, 1.2, CRATE)]),
      // shipping containers
      ...m4([B(5, 9, 6, 2.6, 2.6, 0xc0392b), B(14, 14, 2.6, 6, 2.6, 0x2f5fb0), B(25, 15, 6, 2.6, 2.6, 0x9b4dd6), B(25, 15, 6, 2.6, 2.6, 0x3a9a5a, 2.6), B(1.5, 16.5, 6, 2.6, 2.6, 0xe0b030)]),
      ...m4([B(6.5, 3, 1.4, 1.4, 1.4, CRATE)]),
    ],
    logos: [{ x: 11.98, y: 4.4, z: 0, w: 1.6, ry: -Math.PI / 2 }, { x: -11.98, y: 4.4, z: 0, w: 1.6, ry: Math.PI / 2 }, { x: 5, y: 1.3, z: 7.68, w: 2, ry: Math.PI }, { x: -5, y: 1.3, z: -7.68, w: 2 }, { x: 25, y: 3.9, z: 13.68, w: 2, ry: Math.PI }, { x: -25, y: 3.9, z: -13.68, w: 2 }],
    deco: [B(0, -40, 1, 1, 18, 0xc0392b), B(10, -40, 1, 1, 18, 0xc0392b), B(5, -40, 14, 1.4, 1.4, 0xe0b030, 17), B(5, -34, 1, 12, 1, 0xe0b030, 16)],
  }, all([[0, 0], [-1, 1.2], [8, -12], [-8, 12], [16, 9], [-16, -9]], (x, z) => barrel(x, z))),

  construction: merge({
    name: 'Scaffold Zone', W: 56, D: 48, wallH: 9, spawnZ: 20, scale: 1.15, clouds: 0.6,
    sky: [0x6aa8ef, 0xeaf2ff], sun: 0xfff3e0, floor: 0xd2d6db, wall: 0xb8bec7, preview: 'linear-gradient(135deg,#d2d6db,#2a62c9,#c0392b)',
    floorM: 'tile', wallM: 'concrete', propM: 'block', mat: { 0x8a93a6: 'metal', [WOOD]: 'wood', 0xc9ccd2: 'concrete', 0x2a62c9: 'plastic', 0xc0392b: 'corrugated' },
    boxes: [
      // second floor slabs on steel columns, reached by plank ramps
      ...mX([B(14, 0, 10, 12, 0.4, 0xc9ccd2, 3.6)]),
      ...m4([B(9.3, 5.7, 0.6, 0.6, 3.6, 0x8a93a6), B(18.7, 5.7, 0.6, 0.6, 3.6, 0x8a93a6), B(9.3, 5.7, 0.6, 0.6, 4.4, 0x8a93a6, 4), B(18.7, 5.7, 0.6, 0.6, 4.4, 0x8a93a6, 4)]),
      ...mX([B(14, 0, 10, 0.4, 0.4, 0x8a93a6, 8), B(18.7, 0, 0.4, 12, 1.0, 0xd8dadf, 4)]),
      // half-built block walls
      ...m4([B(5, 8, 5, 0.8, 1.6, 0xd8dadf), B(7, 14, 0.8, 4, 2.4, 0xd8dadf), B(3, 3.5, 2, 1, 0.8, 0xd8dadf), B(22, 14, 3, 0.8, 1.2, 0xd8dadf),
        B(13.5, 12, 1.4, 1.4, 0.3, WOOD), B(13.5, 12, 1.4, 1.4, 0.3, WOOD, 0.3), B(13.5, 12, 1.4, 1.4, 0.3, WOOD, 0.6)]),
      ...mZ([B(0, 10, 6, 0.8, 1.2, 0xd8dadf)]), B(0, 0, 3, 3, 1.2, 0xd8dadf),
    ],
    ramps: [...mX([R(14, 8.5, 3, 5, 3.6, '-z', WOOD), R(14, -8.5, 3, 5, 3.6, '+z', WOOD)])],
    logos: [{ x: 0, y: 12, z: 21.7, w: 4, ry: Math.PI }, { x: 0, y: 12, z: -21.7, w: 4 }, { x: 0, y: 8.7, z: 1.22, w: 2 }, { x: 0, y: 8.7, z: -1.22, w: 2, ry: Math.PI }],
    deco: [B(0, 0, 6, 2.4, 2.4, 0xc0392b, 7.5), ...mZ([B(0, 21.9, 4.4, 0.2, 4.4, 0x222222, 9.8)]), B(0, 0, 0.1, 0.1, 6, 0x333333, 9.9), ...mX([B(14, 6.05, 9, 0.05, 2.4, 0x2a62c9, 5.2)]), ...mZ([B(0, 22, 0.4, 0.4, 14, YEL)])],
  }, all([[4, -1.5], [-4, 1.5], [21, 9], [-21, -9]], (x, z) => barrel(x, z, 0xd23a3a))),

  onyx: merge({
    name: 'Obsidian Peak', W: 60, D: 52, wallH: 9, spawnZ: 20, spawnY: 0.4, lava: true, scale: 1.1, clouds: 0.3, cloudColor: 0xffb070, env: 0.3,
    sky: [0xc8501a, 0xffb048], sun: 0xffd08a, floor: 0xffffff, wall: ROCK, preview: 'linear-gradient(135deg,#ff8a1a,#2c2a2f)',
    light: { sun: 1.8, hemi: 1.1, sky: 0xffb070, ground: 0xff6a00, fog: [0xd8742a, 30, 140] },
    floorM: 'lava', wallM: 'stone', propM: 'stone', mat: {},
    boxes: [
      ...mZ([B(0, 20, 16, 8, 0.4, ROCK), B(0, 12, 6, 8.5, 0.4, ROCK), B(11, 14, 8, 6, 0.4, ROCK), B(-11, 14, 8, 6, 0.4, ROCK)]),
      B(0, 0, 16, 16, 0.4, ROCK),
      ...mX([B(18, 0, 10, 24, 0.4, ROCK), B(10.5, 0, 6, 6, 0.4, ROCK)]),
    ],
    prisms: [
      P(0, 0, 2.2, 7.5, 0x57535c), ...mX([P(3.8, 0, 0.9, 1.2, 0x4c4852, 0.4)]), ...mZ([P(0, 3.8, 0.9, 1.2, 0x4c4852, 0.4)]),
      ...m4([P(5.5, 5.5, 1.2, 1.4, 0x514d57, 0.4), P(16, 7, 1.0, 3.6, 0x57535c, 0.4), P(20, -4, 1.5, 6.5, 0x4c4852, 0.4), P(4, 17, 0.9, 1.2, 0x514d57, 0.4), P(8.5, 9, 0.8, 0.9, 0x4c4852)]),
      ...mX([P(14, 0, 1.6, 2.4, 0x514d57, 0.4)]),
      ...m4([P(26, 20, 1.4, 4, 0x4c4852), P(28, 2, 1.2, 2.5, 0x514d57), P(10, 23, 1.1, 1.8, 0x4c4852)]),
    ],
  }),
};
Object.assign(MAPS, NEW_MAPS);
upgradeMaps(MAPS);
for (const k in STAGED) if (MAPS[k]) { const d = MAPS[k], old = {}; for (const f in STAGED[k]) old[f] = d[f]; Object.assign(d, STAGED[k], { old }); }
