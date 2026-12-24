import { PACKS, packThumb } from './packs.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { adHat, adShades, adPrint, adCloth } from './adlook.js';
import { WARDROBE, shirtLook, pantsLook, shoeLook, oldShoe, noShoe, plainCloth, oldCloth, clothParts, hasParts, sleeveCloth } from './tailor.js';
import { TRINKET_ITEMS, trinket } from './trinkets.js';
import { HAIR_ITEMS, newHair } from './locks.js';
import { LOOKS } from './looks.js';

// =====================================================================================
// Avatar catalog: skins, faces, hair, hats, face accessories, neck, back, shirts, pants.
// Everything is generated from a few style lists x colours, so there are hundreds of items.
// =====================================================================================
const COL = { Red: 0xe03a3a, Blue: 0x2f7fe0, Green: 0x34b04a, Yellow: 0xf2c230, Purple: 0x8a4fd6, Black: 0x26282e, White: 0xf2f2f2, Orange: 0xf27a1d, Pink: 0xff7ab6, Teal: 0x18b4a8 };
const C10 = Object.keys(COL);
const C6 = ['Red', 'Blue', 'Green', 'Black', 'White', 'Pink'];
// 20 extra colors -> every colorable item comes in 30 colors
Object.assign(COL, { Navy: 0x1d2f6e, Maroon: 0x7a1c2b, Lime: 0x9be22d, Gold: 0xd9a520, Brown: 0x7a4a26, Grey: 0x8a8f98, Cyan: 0x2fd3f2, Lavender: 0xb7a3f0, Mint: 0x8fe8c4, Coral: 0xff7a62,
  Olive: 0x6b7a2a, Sky: 0x7cc2ff, Magenta: 0xe02ad0, Beige: 0xe6d3a8, Crimson: 0xb3122e, Indigo: 0x3b2b9e, Peach: 0xffb38a, Forest: 0x1f5c3a, Silver: 0xc7ccd4, Charcoal: 0x3a3d44 });
const C30 = Object.keys(COL), CEXTRA = C30.filter((c) => !C10.includes(c));
const HAIRC = { Black: 0x1f1b18, Brown: 0x6b3f22, Blonde: 0xe8c46a, Ginger: 0xc8562a, White: 0xeeeeee, Blue: 0x3a7be0, Pink: 0xff7ab6, Red: 0xc42a2a, Green: 0x2f9e4a, Purple: 0x7a3fd0, Silver: 0xbfc5cc, Teal: 0x18a89c, Orange: 0xf08a24, Dark: 0x3a2a20, Platinum: 0xf2e6c2, Lilac: 0xc9a6ff };
const SKINC = [0xf5cd30, 0xffe0bd, 0xffdbac, 0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0x5c3a21, 0xd9d9d9, 0x9be38a, 0x9fd4ff, 0xff9eb5];
const SKINN = ['Classic', 'Porcelain', 'Light', 'Warm', 'Tan', 'Caramel', 'Brown', 'Deep', 'Robot Grey', 'Alien Green', 'Ice Blue', 'Bubblegum'];

export const AV_SLOTS = ['skin', 'face', 'eyes', 'eyeGlow', 'hair', 'hat', 'faceAcc', 'neck', 'back', 'shirt', 'pants', 'shoes', 'pet', 'anim', 'leg', 'legL'];
export const AV_CATS = [
  { key: 'skin', label: 'Skin' }, { key: 'face', label: 'Faces' }, { key: 'eyes', label: '👁 Eye Color' }, { key: 'eyeGlow', label: '✨ Eye Aura' }, { key: 'hair', label: 'Hair' }, { key: 'hat', label: 'Hats' },
  { key: 'faceAcc', label: 'Face Acc.' }, { key: 'neck', label: 'Neck' }, { key: 'back', label: 'Back' }, { key: 'shirt', label: 'Shirts' }, { key: 'pants', label: 'Pants' }, { key: 'shoes', label: 'Shoes' }, { key: 'pet', label: 'Pets' }, { key: 'anim', label: '🏃 Animations' }, { key: 'leg', label: 'Right leg' }, { key: 'legL', label: 'Left leg' },
];
export const AV_ITEMS = [];
const add = (it) => AV_ITEMS.push(it);

SKINC.forEach((c, i) => add({ id: 'sk_' + i, cat: 'skin', name: SKINN[i], price: 0, color: c }));
[[0xffd23f, 'Golden', 900], [0xc7ccd4, 'Chrome', 700], [0x111111, 'Shadow', 600], [0x6dff6d, 'Toxic', 400], [0xff4d4d, 'Lava', 400], [0xb07bff, 'Galaxy', 600], [0x7cf0ff, 'Hologram', 500], [0xff9ad5, 'Candy', 300],
 [0x3a7be0, 'Smurf Blue', 300], [0xffffff, 'Snow', 300], [0x4a3426, 'Cocoa', 200], [0x9e9e9e, 'Stone', 200]].forEach(([c, n, p], i) => add({ id: 'sk_x' + i, cat: 'skin', name: n, price: p, color: c }));
const FACES = [['smile', 'Smile', 0], ['grin', 'Big Grin', 80], ['happy', 'Joyful', 80], ['wink', 'Wink', 120], ['smug', 'Smug', 150], ['angry', 'Angry', 150], ['surprised', 'Surprised', 120],
  ['sleepy', 'Sleepy', 120], ['tongue', 'Silly', 150], ['kawaii', 'Cute', 250], ['nervous', 'Nervous', 150], ['robot', 'Robot', 300], ['evil', 'Evil Grin', 400], ['cool', 'Too Cool', 300], ['star', 'Star Eyes', 500]];
FACES.forEach(([k, n, p]) => add({ id: 'f_' + k, cat: 'face', name: n, price: p, style: k }));
for (const [k, n, p] of [['calm', 'Calm', 30], ['smirk', 'Side Smile', 30], ['freckle', 'Freckles', 40], ['fang', 'Little Fang', 40], ['focus', 'Focused', 40], ['lash', 'Soft Lashes', 40], ['lashwink', 'Lash Wink', 40], ['blush', 'Rosy Cheeks', 40], ['fierce', 'Fierce', 50], ['gloss', 'Sweet Smile', 50]]) add({ id: 'f_' + k, cat: 'face', name: n, price: p, style: k, keys: true, set: true, fresh: true });
const HAIRS = [['buzz', 'Buzz Cut', 0], ['spiky', 'Spiky', 120], ['bob', 'Bob', 120], ['long', 'Long Hair', 200], ['mohawk', 'Mohawk', 250], ['curly', 'Curly', 200], ['ponytail', 'Ponytail', 180], ['afro', 'Afro', 250], ['swoop', 'Side Swoop', 150], ['bun', 'Top Bun', 150]];
for (const [k, n, p] of HAIRS) for (const c of Object.keys(HAIRC)) add({ id: `hr_${k}_${c.toLowerCase()}`, cat: 'hair', name: `${c} ${n}`, price: p, style: k, color: HAIRC[c] });
const HATS_C = [['cap', 'Cap', 100], ['backcap', 'Backwards Cap', 100], ['beanie', 'Beanie', 120], ['tophat', 'Top Hat', 300], ['cowboy', 'Cowboy Hat', 250], ['fedora', 'Fedora', 250], ['bucket', 'Bucket Hat', 150], ['headband', 'Headband', 80], ['party', 'Party Hat', 120]];
for (const [k, n, p] of HATS_C) for (const c of [...C6, ...C30.filter((x) => !C6.includes(x))]) add({ id: `h_${k}_${c.toLowerCase()}`, cat: 'hat', name: `${c} ${n}`, price: p, style: k, color: COL[c] });
const HATS = [['crown', 'Royal Crown', 2500], ['viking', 'Viking Helmet', 700], ['knight', 'Knight Helmet', 900], ['wizard', 'Wizard Hat', 600], ['witch', 'Witch Hat', 600], ['chef', 'Chef Hat', 300],
  ['headphones', 'Headphones', 400], ['halo', 'Halo', 2000], ['horns', 'Devil Horns', 800], ['catears', 'Cat Ears', 350], ['bunny', 'Bunny Ears', 350], ['propeller', 'Propeller Cap', 450],
  ['hardhat', 'Hard Hat', 250], ['pirate', 'Pirate Hat', 600], ['santa', 'Santa Hat', 400], ['cone', 'Traffic Cone', 300], ['grad', 'Graduation Cap', 350], ['antlers', 'Antlers', 500], ['flowers', 'Flower Crown', 450]];
for (const [k, n, p] of HATS) add({ id: 'h_' + k, cat: 'hat', name: n, price: p, style: k });
add({ id: 'h_santagold', cat: 'hat', name: 'Golden Santa Hat', price: 99999, style: 'santagold', event: true, desc: 'Snow Brawl event prize' });
const FACEACC = [['shades', 'Shades', 200], ['aviators', 'Aviators', 350], ['nerd', 'Nerd Glasses', 150], ['3d', '3D Glasses', 200], ['goggles', 'Ski Goggles', 300], ['eyepatch', 'Eye Patch', 150],
  ['bandana', 'Bandit Mask', 250], ['gasmask', 'Gas Mask', 600], ['mustache', 'Mustache', 120], ['clown', 'Clown Nose', 100], ['visor', 'Cyber Visor', 900], ['monocle', 'Monocle', 400]];
for (const [k, n, p] of FACEACC) add({ id: 'fa_' + k, cat: 'faceAcc', name: n, price: p, style: k });
for (const c of C30) add({ id: 'n_scarf_' + c.toLowerCase(), cat: 'neck', name: c + ' Scarf', price: 150, style: 'scarf', color: COL[c] });
for (const c of C30) add({ id: 'n_bowtie_' + c.toLowerCase(), cat: 'neck', name: c + ' Bow Tie', price: 120, style: 'bowtie', color: COL[c] });
add({ id: 'n_chain', cat: 'neck', name: 'Gold Chain', price: 800, style: 'chain' });
add({ id: 'n_medal', cat: 'neck', name: 'Champion Medal', price: 1200, style: 'medal' });
for (const c of C30) add({ id: 'b_backpack_' + c.toLowerCase(), cat: 'back', name: c + ' Backpack', price: 200, style: 'backpack', color: COL[c] });
for (const c of C30) add({ id: 'b_cape_' + c.toLowerCase(), cat: 'back', name: c + ' Cape', price: 400, style: 'cape', color: COL[c] });
const BACKS = [['angel', 'Angel Wings', 2000], ['bat', 'Bat Wings', 1200], ['dragon', 'Dragon Wings', 2500], ['butterfly', 'Butterfly Wings', 900], ['jetpack', 'Jetpack', 1500],
  ['sword', 'Back Sword', 700], ['guitar', 'Guitar', 600], ['quiver', 'Quiver', 450], ['shield', 'Round Shield', 500], ['foxtail', 'Fox Tail', 700]];
for (const [k, n, p] of BACKS) add({ id: 'b_' + k, cat: 'back', name: n, price: p, style: k });
const SHIRTS = [['plain', 'Tee', 0], ['stripes', 'Striped Tee', 80], ['hoodie', 'Hoodie', 200], ['jacket', 'Zip Jacket', 250], ['camo', 'Camo Shirt', 200], ['plaid', 'Flannel', 180],
  ['polka', 'Polka Shirt', 120], ['tiedye', 'Tie-Dye', 250], ['jersey', 'Jersey', 220], ['checker', 'Checker Shirt', 150], ['twotone', 'Two-Tone', 100], ['tank', 'Tank Top', 80]];
for (const [k, n, p] of SHIRTS) for (const c of C30) add({ id: `s_${k}_${c.toLowerCase()}`, cat: 'shirt', name: `${c} ${n}`, price: p, style: k, color: COL[c] });
add({ id: 's_tuxedo', cat: 'shirt', name: 'Tuxedo', price: 800, style: 'tuxedo', color: 0x1c1d22 });
add({ id: 's_logo_black', cat: 'shirt', name: 'AD Logo Tee', price: 300, style: 'logo', color: 0x1c1d22 });
add({ id: 's_logo_white', cat: 'shirt', name: 'AD Logo Tee (White)', price: 300, style: 'logo', color: 0xf2f2f2 });
add({ id: 's_space', cat: 'shirt', name: 'Galaxy Shirt', price: 700, style: 'space', color: 0x111633 });
add({ id: 's_flames', cat: 'shirt', name: 'Flame Shirt', price: 600, style: 'flames', color: 0x1c1d22 });
add({ id: 's_rainbow', cat: 'shirt', name: 'Rainbow Shirt', price: 500, style: 'rainbow', color: 0xffffff });
const PANTS = [['plain', 'Pants', 0], ['cargo', 'Cargo Pants', 150], ['stripe', 'Track Pants', 120], ['camo', 'Camo Pants', 180], ['plaid', 'Plaid Pants', 150], ['checker', 'Checker Pants', 150]];
for (const [k, n, p] of PANTS) for (const c of C30) add({ id: `p_${k}_${c.toLowerCase()}`, cat: 'pants', name: `${c} ${n}`, price: p, style: k, color: COL[c] });
for (const [c, n] of [[0x3b5f9a, 'Blue Jeans'], [0x22252c, 'Black Jeans'], [0x8fb0d8, 'Light Jeans']]) add({ id: 'p_jeans_' + n.split(' ')[0].toLowerCase(), cat: 'pants', name: n, price: 120, style: 'jeans', color: c });

// eye colours, and eye auras: glowing eyes with a soft light around them
const EYEC = [['Blue', 0x2f7bff, 100], ['Green', 0x2fae4a, 100], ['Brown', 0x7a4a22, 80], ['Hazel', 0xa07a3a, 100], ['Gray', 0x8a93a0, 80], ['Red', 0xe02b2b, 200],
  ['Purple', 0x8a3cff, 200], ['Pink', 0xff5fb0, 200], ['Gold', 0xffc21f, 300], ['Ice', 0x7fdcff, 250], ['White', 0xf2f2f2, 250], ['Orange', 0xff8a1f, 150]];
for (const [n, c, p] of EYEC) add({ id: 'ey_' + n.toLowerCase(), cat: 'eyes', name: n + ' Eyes', price: p, color: c });
const EYEG = [['Blue Flame', 0x2be0ff, 800], ['Red Rage', 0xff2b2b, 900], ['Toxic Green', 0x3dff7a, 800], ['Purple Void', 0xb44cff, 1000], ['Golden', 0xffd23f, 1500],
  ['Pure Light', 0xffffff, 1200], ['Pink Neon', 0xff4fd8, 900], ['Fire', 0xff7a1a, 1000]];
for (const [n, c, p] of EYEG) add({ id: 'eg_' + n.toLowerCase().replace(/ /g, '_'), cat: 'eyeGlow', name: n + ' Eye Aura', price: p, color: c, glow: true, desc: 'Glowing eyes' });
// the best eyes in the game: pitch-black shadow eyes with a moving violet glow and smoke around them
add({ id: 'eg_shadow', cat: 'eyeGlow', name: 'Shadow Eye', price: 5000, keys: true, fix: true, solo: true, color: 0xa24bff, glow: true, shadow: true, top: true, desc: 'The best eyes in the game. Black shadow eyes with a living glow' });
// =====================================================================================
// Detailed looks (Dec 21): layered hair made of many strands, knit and denim clothes,
// bows, pearls, chains. Colours come from a soft palette so nothing looks neon.
// =====================================================================================
const SOFT = { Cream: 0xf3eadb, Blush: 0xf2bfcb, Rose: 0xd98a9c, Sage: 0xa3bb9a, Sky: 0xb4cfe8, Mocha: 0x8a6a55, Khaki: 0xb9a582, Charcoal: 0x2b2d33, Ash: 0x9a9ea6, Lilac: 0xc6b3e2, Denim: 0x5b7fa6, Ink: 0x17181c, Snow: 0xf4f4f2, Butter: 0xf2dc8c };
const ell = (r, c, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => part(new THREE.SphereGeometry(r, 10, 7), c, x, y, z, rx, ry, rz, sx, sy, sz);
const _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
// a cone that grows from a point along a direction (for messy spikes)
function spike(out, x, y, z, dx, dy, dz, r, h, col, seg = 5) {
  const g = new THREE.ConeGeometry(r, h, seg).toNonIndexed(); g.translate(0, h / 2, 0);
  _d.set(dx, dy, dz).normalize(); _q.setFromUnitVectors(_up, _d); g.applyQuaternion(_q);
  out.push(part(g, col, x, y, z));
}
// a hanging lock of hair: a chain of soft ovals that can wave and drift
function strand(out, x, y, z, L, w, c1, c2, a = 0, dx = 0, dz = 0, ph = 0, flat = 0.62) {
  const P = []; for (let k = 0; k <= 6; k++) { const t = k / 6; P.push(new THREE.Vector3(x + dx * t + a * Math.sin(ph + k * 1.6) * Math.min(1, t * 3), y - L * t, z + dz * Math.min(1, t * 2))); }
  const curve = new THREE.CatmullRomCurve3(P), S = 14, R = 7, g = new THREE.TubeGeometry(curve, S, w, R, false), pa = g.attributes.position, cen = new THREE.Vector3();
  for (let i = 0; i <= S; i++) { const t = i / S, k = (1 - 0.7 * Math.pow(t, 1.6)) * (t < 0.08 ? 0.75 + t * 3 : 1); curve.getPointAt(t, cen);
    for (let j = 0; j <= R; j++) { const v = i * (R + 1) + j; pa.setXYZ(v, cen.x + (pa.getX(v) - cen.x) * k * (Math.abs(x) > 0.26 ? flat : 1), cen.y + (pa.getY(v) - cen.y) * k, cen.z + (pa.getZ(v) - cen.z) * k * (Math.abs(x) > 0.26 ? 1 : flat)); } }
  g.computeVertexNormals(); out.push(part(g, c1, 0, 0, 0));
  if (c2 !== c1) { const g2 = new THREE.TubeGeometry(curve, S, w * 0.35, 5, false); const p2 = g2.attributes.position;
    for (let i = 0; i <= S; i++) { const t = i / S, k = 1 - 0.7 * Math.pow(t, 1.6); curve.getPointAt(t, cen); for (let j = 0; j <= 5; j++) { const v = i * 6 + j; p2.setXYZ(v, cen.x + (p2.getX(v) - cen.x) * k, cen.y + (p2.getY(v) - cen.y) * k, cen.z + (p2.getZ(v) - cen.z) * k - w * 0.45 * (z < -0.1 ? 1 : z > 0.1 ? -1 : 0) + 0); } }
    out.push(part(g2, c2, (Math.abs(x) > 0.26 ? Math.sign(x) * w * 0.4 : 0), 0, (z > 0.1 ? w * 0.42 : z < -0.1 ? -w * 0.42 : 0))); }
}
const seeded2 = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
// long layered hair down the back and sides, with optional waves
function longBase(out, c, lt, dk, wave, len = 0.95, front = true) {
  out.push(rb(0.54, len * 0.7, 0.07, dk, 0, 0.1 - len * 0.38, 0.27, 0.06, 0, 0, 0.03));
  for (let i = 0; i < 7; i++) { const x = -0.24 + i * 0.08; strand(out, x, 0.12, 0.27 + Math.abs(x) * -0.1, len + (i % 2) * 0.06, 0.09, i % 3 === 1 ? lt : c, i % 3 === 2 ? dk : c, wave, x * 0.15, 0.05, i * 1.3); }
  for (const s of [1, -1]) {
    strand(out, s * 0.29, 0.1, 0.14, len * 0.92, 0.085, c, dk, wave, s * 0.03, 0.16, 2 + s);
    strand(out, s * 0.3, 0.08, 0.0, len * 0.86, 0.085, lt, c, wave, s * 0.02, front ? -0.24 : 0.28, 1 + s);
    if (front) { strand(out, s * 0.24, 0.1, -0.22, len * 0.84, 0.085, c, lt, wave * 0.8, s * 0.02, -0.02, 3 + s); strand(out, s * 0.15, 0.1, -0.24, len * 0.7, 0.07, lt, c, wave * 0.8, s * 0.05, -0.01, 4 + s); }
  }
}
const HAIR2 = {
  wavy(c) { const lt = shadeH(c, 0.07), dk = shadeH(c, -0.07), out = cap(c, 0.035, 0.12, -0.24, -0.22);
    out.push(el(0.17, c, 0.1, 0.235, 0.0, 1, 0.55, 1.3), el(0.17, c, -0.1, 0.235, 0.0, 1, 0.55, 1.3));
    out.push(ell(0.12, lt, 0.11, 0.175, -0.27, 1.3, 0.48, 0.35, 0, 0, -0.6), ell(0.12, lt, -0.11, 0.175, -0.27, 1.3, 0.48, 0.35, 0, 0, 0.6));
    longBase(out, c, lt, dk, 0.028); return out; },
  spacebuns(c) { const lt = shadeH(c, 0.07), dk = shadeH(c, -0.07), out = cap(c, 0.035, 0.12, -0.24, -0.22);
    out.push(el(0.3, c, 0, 0.17, 0.03, 1, 0.5, 1), ell(0.11, lt, 0.12, 0.17, -0.27, 1.2, 0.45, 0.35, 0, 0, -0.45), ell(0.11, lt, -0.12, 0.17, -0.27, 1.2, 0.45, 0.35, 0, 0, 0.45));
    for (const s of [1, -1]) { out.push(el(0.12, c, s * 0.17, 0.35, 0.04), ell(0.05, lt, s * 0.2, 0.42, 0.0), ell(0.045, dk, s * 0.11, 0.39, 0.1), to(0.1, 0.02, shadeH(c, -0.25), s * 0.17, 0.27, 0.04, PI / 2)); }
    longBase(out, c, lt, dk, 0.0, 0.9); return out; },
  halfup(c) { const lt = shadeH(c, 0.07), dk = shadeH(c, -0.07), out = cap(c, 0.035, 0.12, -0.24, -0.22);
    out.push(el(0.3, c, 0, 0.17, 0.03, 1, 0.52, 1), el(0.1, c, 0, 0.22, 0.3), ell(0.06, lt, 0.03, 0.27, 0.34), rb(0.2, 0.06, 0.05, 0x3a2a22, 0, 0.22, 0.37, 0, 0, 0, 0.02));
    for (let i = 0; i < 4; i++) out.push(ell(0.06, i % 2 ? lt : c, -0.15 + i * 0.1, 0.19, -0.27, 1.1, 0.6, 0.4, 0, 0, (i - 1.5) * -0.2));
    longBase(out, c, lt, dk, 0.012); return out; },
  pigtails(c) { const lt = shadeH(c, 0.07), dk = shadeH(c, -0.07), out = cap(c, 0.03, 0.12, -0.12, 0.0);
    out.push(el(0.17, c, 0.1, 0.23, 0.0, 1, 0.55, 1.3), el(0.17, c, -0.1, 0.23, 0.0, 1, 0.55, 1.3));
    [[-0.13, 0.4], [-0.03, -0.1], [0.08, -0.2], [0.17, -0.5]].forEach(([x, rz], i) => out.push(ell(0.06, i % 2 ? lt : c, x, 0.14, -0.275, 0.9, 1.2, 0.4, 0, 0, rz)));
    for (const s of [1, -1]) {
      out.push(to(0.045, 0.02, 0xf4f4f4, s * 0.3, -0.06, 0.1, 0, 0, PI / 2), el(0.09, c, s * 0.3, -0.02, 0.1, 1, 0.8, 1));
      strand(out, s * 0.31, -0.06, 0.08, 0.66, 0.11, c, lt, 0.045, s * 0.0, -0.32, 0);
      strand(out, s * 0.27, -0.06, 0.1, 0.58, 0.08, dk, c, 0.04, s * -0.03, -0.3, 2);
    }
    return out; },
  braids(c) { const lt = shadeH(c, 0.07), dk = shadeH(c, -0.07), out = cap(c, 0.03, 0.12, -0.12, 0.0);
    out.push(el(0.3, c, 0, 0.17, 0.03, 1, 0.5, 1), ell(0.07, lt, -0.1, 0.17, -0.27, 1.4, 0.5, 0.35, 0, 0, 0.3), ell(0.07, c, 0.06, 0.18, -0.275, 1.2, 0.5, 0.35, 0, 0, -0.2));
    for (const s of [1, -1]) {
      out.push(el(0.11, c, s * 0.2, 0.3, 0.13, 1, 1, 1), ell(0.05, lt, s * 0.24, 0.36, 0.1));
      let y = 0.2, x = s * 0.27, z = 0.14;
      for (let i = 0; i < 8; i++) { const r = 0.09 - i * 0.005; out.push(ell(r, i % 2 ? dk : c, x + (i % 2 ? 0.015 : -0.015) * s, y, z, 1, 1.0, 0.85)); if (i % 2) out.push(to(r * 0.8, 0.014, shadeH(c, -0.22), x, y - r * 0.85, z, PI / 2)); y -= r * 1.5; z = Math.max(-0.25, z - 0.12); }
      out.push(to(0.04, 0.02, 0xff9ebf, x, y + 0.03, z, PI / 2), cone(0.05, 0.12, c, x, y - 0.04, z, PI));
    }
    return out; },
  flip(c) { const lt = shadeH(c, 0.07), dk = shadeH(c, -0.07), out = cap(c, 0.035, 0.12, -0.24, -0.2);
    out.push(el(0.17, c, 0.1, 0.235, 0.0, 1, 0.55, 1.3), el(0.17, c, -0.1, 0.235, 0.0, 1, 0.55, 1.3));
    out.push(ell(0.12, lt, 0.11, 0.175, -0.27, 1.3, 0.48, 0.35, 0, 0, -0.6), ell(0.12, lt, -0.11, 0.175, -0.27, 1.3, 0.48, 0.35, 0, 0, 0.6));
    // chin-length locks all round that flick outward at the ends
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const z = -0.17 + i * 0.16; strand(out, s * 0.29, 0.12, z, 0.34, 0.08, i % 2 ? lt : c, c, 0, s * 0.11, 0, 0); }
    for (let i = 0; i < 5; i++) { const x = -0.2 + i * 0.1; strand(out, x, 0.12, 0.28, 0.36, 0.085, i % 2 ? lt : c, c, 0, x * 0.4, 0.1, 0); }
    return out; },
  hime(c) { const lt = shadeH(c, 0.08), dk = shadeH(c, -0.06), out = cap(c, 0.035, 0.12, -0.24, -0.22);
    out.push(el(0.3, c, 0, 0.17, 0.03, 1, 0.5, 1), rb(0.52, 0.11, 0.06, c, 0, 0.165, -0.268, 0, 0, 0, 0.025));
    for (let i = 1; i < 6; i++) out.push(bx(0.006, 0.08, 0.02, dk, -0.25 + i * 0.083, 0.165, -0.297));
    for (const s of [1, -1]) out.push(rb(0.08, 0.55, 0.06, c, s * 0.25, -0.12, -0.2, 0, 0, 0, 0.025), cone(0.04, 0.1, c, s * 0.25, -0.44, -0.2, PI, 0, 0, 5));
    longBase(out, c, lt, dk, 0.0, 1.05, false); return out; },
  emo(c) { const lt = shadeH(c, 0.1), dk = shadeH(c, -0.05), out = cap(c, 0.04, 0.1, -0.2, -0.15), rnd = seeded2(7);
    out.push(el(0.32, c, 0, 0.18, 0.05, 1.12, 0.72, 1.1));
    for (let i = 0; i < 60; i++) { const a = i * 2.399 + rnd() * 0.3, e = -0.35 + (i / 60) * 1.75, d = [Math.sin(a) * Math.cos(e), Math.sin(e) + 0.1, Math.cos(a) * Math.cos(e)];
      if (d[2] < -0.4 && d[1] < 0.8) continue;
      spike(out, d[0] * 0.3, 0.18 + d[1] * 0.2, 0.05 + d[2] * 0.3, d[0], d[1] - 0.45, d[2], 0.05 + rnd() * 0.02, 0.09 + rnd() * 0.08, i % 3 ? c : lt); }
    // the long fringe that falls over one eye
    [[-0.22, 0.24, 0.16, -0.35], [-0.14, 0.25, 0.2, -0.25], [-0.06, 0.25, 0.24, -0.12], [0.02, 0.24, 0.28, 0.0], [0.1, 0.23, 0.3, 0.12], [0.18, 0.2, 0.24, 0.25], [0.25, 0.17, 0.18, 0.4]].forEach(([x, y, h, tilt], i) =>
      spike(out, x, y, -0.28, tilt, -1, -0.15, 0.055, h, i % 2 ? lt : c));
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) spike(out, s * 0.29, 0.12 - i * 0.04, -0.05 + i * 0.09, s * 0.25, -1, 0.1, 0.045, 0.16, i % 2 ? lt : dk);
    for (let i = 0; i < 6; i++) spike(out, -0.22 + i * 0.088, -0.02, 0.3, (i - 2.5) * 0.12, -1, 0.3, 0.05, 0.17, i % 2 ? dk : c);
    return out; },
  wolf(c) { const lt = shadeH(c, 0.08), dk = shadeH(c, -0.06), out = cap(c, 0.035, 0.12, -0.2, -0.18), rnd = seeded2(11);
    out.push(el(0.3, c, 0, 0.18, 0.04, 1.08, 0.62, 1.05));
    for (let i = 0; i < 30; i++) { const a = i * 2.399, e = 0.2 + (i / 30) * 1.2, d = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; if (d[2] < -0.45 && d[1] < 0.85) continue;
      spike(out, d[0] * 0.28, 0.17 + d[1] * 0.17, 0.04 + d[2] * 0.28, d[0] * 0.6, -0.6, d[2] * 0.6, 0.06, 0.1 + rnd() * 0.05, i % 2 ? lt : c); }
    [[-0.17, 0.3], [-0.06, 0.1], [0.05, -0.08], [0.16, -0.28]].forEach(([x, t], i) => spike(out, x, 0.24, -0.28, t, -1, -0.12, 0.06, 0.18, i % 2 ? lt : c));
    for (const s of [1, -1]) { spike(out, s * 0.29, 0.14, -0.1, s * 0.12, -1, -0.05, 0.05, 0.24, c); spike(out, s * 0.29, 0.12, 0.06, s * 0.15, -1, 0.05, 0.055, 0.26, dk); spike(out, s * 0.28, 0.1, 0.2, s * 0.1, -1, 0.15, 0.055, 0.28, c); }
    for (let i = 0; i < 6; i++) spike(out, -0.22 + i * 0.088, 0.04, 0.29, (i - 2.5) * 0.08, -1, 0.2, 0.058, 0.3 + (i % 2) * 0.08, i % 2 ? dk : c);
    return out; },
};
const HAIR2N = [['wavy', 'Wavy Layers', 400], ['spacebuns', 'Space Buns', 400], ['halfup', 'Half Up Claw Clip', 400], ['pigtails', 'Wavy Pigtails', 400], ['braids', 'Bubble Braids', 450],
  ['flip', 'Retro Flip', 350], ['hime', 'Sleek Straight', 400], ['emo', 'Messy Emo', 450], ['wolf', 'Wolf Cut', 400]];
for (const [k, n, p] of HAIR2N) for (const c of Object.keys(HAIRC)) add({ id: `hr_${k}_${c.toLowerCase()}`, cat: 'hair', name: `${c} ${n}`, price: p, style: k, color: HAIRC[c] });

function starGeo(r, d = 0.015) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + PI / 2, rr = i % 2 ? r * 0.45 : r; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); }
function heartGeo(r, d = 0.015) { const s = new THREE.Shape(); s.moveTo(0, -r); s.bezierCurveTo(r * 1.3, -r * 0.1, r * 0.6, r, 0, r * 0.45); s.bezierCurveTo(-r * 0.6, r, -r * 1.3, -r * 0.1, 0, -r); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); }
const HAT2 = {
  bow(c) { const dk = shadeH(c, -0.1); return [ell(0.1, c, 0.11, 0.2, 0.3, 1.2, 0.75, 0.45, 0, 0, -0.25), ell(0.1, c, -0.11, 0.2, 0.3, 1.2, 0.75, 0.45, 0, 0, 0.25), ell(0.045, dk, 0, 0.2, 0.32),
    cone(0.04, 0.2, c, 0.06, 0.06, 0.3, 0, 0, 0.35, 6), cone(0.04, 0.2, c, -0.06, 0.06, 0.3, 0, 0, -0.35, 6)]; },
  pearls() { const out = []; for (let i = 0; i <= 18; i++) { const t = (i / 18) * PI; out.push(sp(0.026, i % 2 ? 0xfaf6ee : 0xf0e8dc, Math.cos(t) * 0.3, 0.12 + Math.sin(t) * 0.24, -0.08)); } return out; },
  clips() { return [part(starGeo(0.045), 0xffd23f, 0.2, 0.2, -0.28), part(starGeo(0.035), 0xff9ebf, 0.12, 0.26, -0.27), part(heartGeo(0.035), 0xf4f4f4, 0.26, 0.12, -0.24, 0, -0.5, 0)]; },
  beret(c) { return [el(0.33, c, 0.04, 0.32, 0.03, 1.02, 0.28, 1.02, 0, 0, -0.16), cy(0.29, 0.29, 0.05, shadeH(c, -0.08), 0, 0.27, 0), cy(0.012, 0.012, 0.05, shadeH(c, -0.1), 0.06, 0.42, 0.03)]; },
  skullbeanie(c) { const dk = shadeH(c, -0.12); return [cy(0.3, 0.29, 0.2, c, 0, 0.32, 0), sp(0.29, c, 0, 0.42, 0, 1, 0.5, 1), cy(0.31, 0.31, 0.09, dk, 0, 0.24, 0),
    el(0.075, WHT, 0, 0.36, -0.27, 1, 0.9, 0.35), bx(0.08, 0.04, 0.02, WHT, 0, 0.3, -0.285), sp(0.018, DARK, 0.028, 0.365, -0.3), sp(0.018, DARK, -0.028, 0.365, -0.3), bx(0.006, 0.035, 0.02, DARK, 0.015, 0.3, -0.296), bx(0.006, 0.035, 0.02, DARK, -0.015, 0.3, -0.296)]; },
  hibiscus(c) { const out = [sp(0.03, 0xffd23f, 0.3, 0.17, -0.04)]; for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; out.push(ell(0.06, c, 0.295, 0.17 + Math.sin(a) * 0.055, -0.04 + Math.cos(a) * 0.055, 0.25, 1, 0.75, a, 0, 0)); } out.push(cy(0.006, 0.006, 0.08, 0xffd23f, 0.32, 0.2, -0.06, 0.6, 0, 0.9)); return out; },
  ramhorns() { const out = []; for (const s of [1, -1]) {
      const curve = new THREE.CatmullRomCurve3([[0.16, 0.27, 0.02], [0.26, 0.42, 0.06], [0.4, 0.45, 0.14], [0.49, 0.33, 0.14], [0.45, 0.2, 0.04], [0.37, 0.22, -0.04], [0.36, 0.3, -0.06]].map(([x, y, z]) => new THREE.Vector3(s * x, y, z)));
      const S = 30, R = 8, g = new THREE.TubeGeometry(curve, S, 0.065, R, false), pa = g.attributes.position, cen = new THREE.Vector3();
      for (let i = 0; i <= S; i++) { const t = i / S, k = 1 - 0.78 * t; curve.getPointAt(t, cen); for (let j = 0; j <= R; j++) { const v = i * (R + 1) + j; pa.setXYZ(v, cen.x + (pa.getX(v) - cen.x) * k, cen.y + (pa.getY(v) - cen.y) * k, cen.z + (pa.getZ(v) - cen.z) * k); } }
      g.computeVertexNormals(); out.push(part(g, 0x57525e, 0, 0, 0));
      for (let i = 1; i < 7; i++) { const t = i / 9, q = curve.getPointAt(t), tg = curve.getTangentAt(t), r = 0.066 * (1 - 0.78 * t); const ring = new THREE.TorusGeometry(r, 0.009, 5, 14).toNonIndexed(); _q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tg); ring.applyQuaternion(_q); out.push(part(ring, 0x77717f, q.x, q.y, q.z)); }
    } return out; },
  glasseson() { return [bx(0.17, 0.09, 0.025, 0x232a33, 0.1, 0.31, -0.13, -1.0), bx(0.17, 0.09, 0.025, 0x232a33, -0.1, 0.31, -0.13, -1.0), bx(0.05, 0.02, 0.02, 0xe8e8e8, 0, 0.32, -0.15, -1.0), bx(0.02, 0.02, 0.3, 0xe8e8e8, 0.27, 0.28, 0.02), bx(0.02, 0.02, 0.3, 0xe8e8e8, -0.27, 0.28, 0.02)]; },
};
const HAT2C = { bow: ['Blush', 'Snow', 'Ink', 'Rose', 'Lilac', 'Sky'], beret: ['Charcoal', 'Cream', 'Rose', 'Ash', 'Ink', 'Mocha'], skullbeanie: ['Ash', 'Ink', 'Snow'], hibiscus: ['Snow', 'Blush'] };
const HAT2N = { bow: ['Big Bow', 250], beret: ['Beret', 300], skullbeanie: ['Skull Beanie', 350], hibiscus: ['Hibiscus', 200] };
for (const k in HAT2C) for (const c of HAT2C[k]) add({ id: `h_${k}_${c.toLowerCase()}`, cat: 'hat', name: `${c} ${HAT2N[k][0]}`, price: HAT2N[k][1], style: k, color: SOFT[c] });
add({ id: 'h_pearls', cat: 'hat', name: 'Pearl Headband', price: 350, style: 'pearls' });
add({ id: 'h_headless', cat: 'hat', name: 'Headless', price: 9000, style: 'headless', keys: true, fix: true, solo: true, top: true, desc: 'Your head disappears. Only the body is left.' });
add({ id: 'h_clips', cat: 'hat', name: 'Star Clips', price: 200, style: 'clips' });
add({ id: 'h_ramhorns', cat: 'hat', name: 'Curled Horns', price: 900, style: 'ramhorns' });
add({ id: 'h_glasseson', cat: 'hat', name: 'Shades Up', price: 250, style: 'glasseson' });
const NECK2 = {
  chains() { const out = [to(0.21, 0.012, SILV, 0, 0.38, -0.05, PI / 2 - 0.45)];
    for (let i = 0; i < 15; i++) { const t = (i / 14) * PI, x = Math.cos(t) * 0.2, y = 0.37 - Math.sin(t) * 0.24; out.push(to(0.016, 0.006, SILV, x, y, -0.212, i % 2 ? 0 : PI / 2, 0, i % 2 ? 0 : t)); }
    out.push(bx(0.07, 0.06, 0.02, SILV, 0, 0.1, -0.215), to(0.022, 0.007, SILV, 0, 0.14, -0.215), sp(0.008, DARK, 0, 0.1, -0.227)); return out; },
  pearls() { const out = []; for (let i = 0; i <= 16; i++) { const t = (i / 16) * PI; out.push(sp(0.019, 0xfaf6ee, Math.cos(t) * 0.17, 0.39 - Math.sin(t) * 0.12, -0.205)); } return out; },
  choker() { return [cy(0.13, 0.13, 0.035, 0x18191d, 0, 0.42, 0, 0, 0, 0, 20), part(heartGeo(0.025), 0xd8dde3, 0, 0.385, -0.14)]; },
};
add({ id: 'n_chains', cat: 'neck', name: 'Layered Chains', price: 600, style: 'chains' });
add({ id: 'n_pearls', cat: 'neck', name: 'Pearl Necklace', price: 400, style: 'pearls' });
add({ id: 'n_choker', cat: 'neck', name: 'Heart Choker', price: 300, style: 'choker' });

// detailed fabrics, drawn at 256px
function cv2() { const c = cv(256); return [c, c.getContext('2d')]; }
const rgba = (n, a) => { const c = new THREE.Color(n); return `rgba(${(c.r * 255) | 0},${(c.g * 255) | 0},${(c.b * 255) | 0},${a})`; };
function knitRows(g, color, y0, y1, a = 0.16) { for (let y = y0; y < y1; y += 6) for (let x = (y / 6) % 2 ? 0 : 4; x < 256; x += 8) { g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(x, y, 3, 3); g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(x + 3, y + 3, 3, 3); } }
function ribs(g, y0, y1, a = 0.18) { for (let x = 0; x < 256; x += 6) { g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(x, y0, 2, y1 - y0); g.fillStyle = `rgba(255,255,255,${a * 0.6})`; g.fillRect(x + 3, y0, 1, y1 - y0); } }
function denim(g, color, fade = 0.25) {
  g.fillStyle = hex(color); g.fillRect(0, 0, 256, 256);
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, `rgba(255,255,255,${fade * 0.5})`); gr.addColorStop(0.3, `rgba(255,255,255,${fade})`); gr.addColorStop(0.55, `rgba(255,255,255,${fade * 0.3})`); gr.addColorStop(0.8, `rgba(255,255,255,${fade * 0.7})`); gr.addColorStop(1, 'rgba(0,0,0,0.1)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 1; for (let i = -256; i < 256; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); }
  g.strokeStyle = 'rgba(0,0,0,0.08)'; for (let i = -254; i < 256; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); }
  g.setLineDash([5, 4]); g.strokeStyle = '#d9a640'; g.lineWidth = 2; g.beginPath(); g.moveTo(10, 0); g.lineTo(10, 256); g.moveTo(246, 0); g.lineTo(246, 256); g.stroke(); g.setLineDash([]);
}
const PAT2 = {
  knit(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256); knitRows(g, c, 0, 256, 0.1);
    for (const x0 of [40, 128, 216]) for (let y = 0; y < 256; y += 24) { g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 5; g.beginPath(); g.moveTo(x0 - 10, y); g.bezierCurveTo(x0 + 12, y + 8, x0 + 12, y + 16, x0 - 10, y + 24); g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0 + 10, y + 12); g.bezierCurveTo(x0 - 12, y + 20, x0 - 12, y + 28, x0 + 10, y + 36); g.stroke(); }
    ribs(g, 226, 256, 0.22); },
  stripesweater(c, g) { g.fillStyle = '#eceae4'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 226; y += 36) { g.fillStyle = hex(c); g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + (Math.random() * 3)); for (let x = 256; x >= 0; x -= 8) g.lineTo(x, y + 18 + Math.random() * 3); g.fill(); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.18})`; g.fillRect(Math.random() * 256, Math.random() * 256, 1, 3 + Math.random() * 4); }
    ribs(g, 226, 256, 0.2); },
  gingham(c, g) { g.fillStyle = '#fbf8f4'; g.fillRect(0, 0, 256, 256); g.fillStyle = rgba(c, 0.5); for (let i = 0; i < 256; i += 32) { g.fillRect(i, 0, 16, 256); g.fillRect(0, i, 256, 16); }
    g.fillStyle = 'rgba(255,255,255,0.7)'; for (let x = 0; x < 256; x += 16) { g.beginPath(); g.arc(x + 8, 256, 8, PI, 0); g.fill(); } },
  cami(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256); ribs(g, 0, 256, 0.07);
    g.fillStyle = '#fbf7f2'; for (let x = 0; x < 256; x += 16) { g.beginPath(); g.arc(x + 8, 14, 9, 0, PI); g.fill(); } g.fillRect(0, 0, 256, 14); g.fillStyle = rgba(c, 0.5); for (let x = 0; x < 256; x += 16) { g.beginPath(); g.arc(x + 8, 14, 3, 0, PI * 2); g.fill(); } },
  babytee(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256); ribs(g, 238, 256, 0.15); },
  zipgrunge(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},0.05)`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
    g.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = 60; y < 220; y += 40) g.fillRect(0, y, 256, 3); ribs(g, 222, 256, 0.25); },
  skulltee(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256); for (let i = 0; i < 1200; i++) { g.fillStyle = 'rgba(255,255,255,0.03)'; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } },
  startee(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256); ribs(g, 238, 256, 0.12); },
  cardigan(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256); knitRows(g, c, 0, 256, 0.08); ribs(g, 226, 256, 0.2); },
  denimtop(c, g) { denim(g, c, 0.3); g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(118, 0, 20, 256); },
  // pants: the top half of the picture is the thigh, the bottom half the shin
  baggy(c, g) { denim(g, c, 0.3); g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(70 + i * 6, 20 + i * 9); g.quadraticCurveTo(128, 34 + i * 9, 186 - i * 6, 20 + i * 9); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, 234, 256, 22); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(0, 232, 256, 3); },
  ripped(c, g) { denim(g, c, c === SOFT.Ink ? 0.08 : 0.25);
    for (const [y, w] of [[96, 90], [118, 70], [150, 60]]) { g.fillStyle = 'rgba(20,14,10,0.55)'; g.fillRect(128 - w / 2, y, w, 12); g.strokeStyle = '#f1ede4'; g.lineWidth = 2; for (let x = 128 - w / 2; x < 128 + w / 2; x += 5) { g.beginPath(); g.moveTo(x, y - 1); g.lineTo(x + 2, y + 13); g.stroke(); } } },
  warmers(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256); ribs(g, 0, 120, 0.06);
    g.fillStyle = '#f2efe9'; g.fillRect(0, 140, 256, 116); ribs(g, 140, 256, 0.16); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 160; y < 250; y += 22) { g.beginPath(); g.ellipse(128, y, 140, 4, 0, 0, PI * 2); g.fill(); } g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(0, 140, 256, 6); },
  cargo2(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2000; i++) { g.fillStyle = 'rgba(0,0,0,0.04)'; g.fillRect(Math.random() * 256, Math.random() * 256, 1, 3); }
    g.fillStyle = shade(c, -0.08); g.fillRect(70, 60, 116, 70); g.fillStyle = shade(c, -0.16); g.fillRect(70, 60, 116, 16); g.fillStyle = '#2a2a2a'; g.fillRect(124, 66, 8, 6);
    g.strokeStyle = shade(c, -0.25); g.lineWidth = 3; g.beginPath(); g.moveTo(200, 150); g.quadraticCurveTo(220, 200, 196, 250); g.stroke(); g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(0, 236, 256, 20); },
  chainjeans(c, g) { denim(g, c, 0.06); g.strokeStyle = '#c4cad2'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(40 + i * 20, 30 + Math.sin((i / 8) * PI) * 50, 8, 5, 0.4, 0, PI * 2); g.stroke(); } },
};
// prints and graphics on the shirt front
const DEC2 = {
  babytee(c, g) { g.fillStyle = c === SOFT.Ink || c === SOFT.Charcoal ? '#f4d4dd' : '#e07a96'; g.save(); g.translate(64, 60); g.scale(1.5, 1.5); g.beginPath(); g.moveTo(0, 12); g.bezierCurveTo(18, 0, 14, -14, 0, -5); g.bezierCurveTo(-14, -14, -18, 0, 0, 12); g.fill(); g.restore(); g.font = '700 13px Georgia'; g.textAlign = 'center'; g.fillText('sweet', 64, 98); },
  startee(c, g) { g.fillStyle = '#6aa7e0'; g.save(); g.translate(64, 56); for (let k = 0; k < 2; k++) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 - PI / 2, r = i % 2 ? 11 : 26; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); k ? g.stroke() : g.fill(); g.strokeStyle = '#1d2a44'; g.lineWidth = 2; } g.restore(); g.fillStyle = '#1d2a44'; g.font = '800 14px Arial'; g.textAlign = 'center'; g.fillText('STARGIRL', 64, 104); },
  skulltee(c, g) { const w = '#e9e6df'; g.fillStyle = w; g.beginPath(); g.arc(64, 56, 26, 0, PI * 2); g.fill(); g.fillRect(50, 70, 28, 16); g.fillStyle = hex(c); g.beginPath(); g.arc(54, 56, 7, 0, PI * 2); g.arc(74, 56, 7, 0, PI * 2); g.fill(); g.beginPath(); g.moveTo(64, 63); g.lineTo(60, 70); g.lineTo(68, 70); g.fill(); for (let x = 55; x < 76; x += 6) g.fillRect(x, 76, 2, 10);
    g.font = '900 12px Arial'; g.textAlign = 'center'; g.fillStyle = w; g.fillText('NIGHT SHIFT', 64, 106); },
  zipgrunge(c, g) { const lt = c === SOFT.Snow || c === SOFT.Ash ? '#2b2d33' : '#c9ced6'; g.fillStyle = lt; g.fillRect(62, 0, 4, 128); for (let y = 2; y < 128; y += 5) g.fillRect(60, y, 8, 2);
    g.strokeStyle = lt; g.lineWidth = 2; for (let r = 8; r < 40; r += 8) { g.beginPath(); g.arc(30, 30, r, 0, PI * 2); g.stroke(); } for (let a = 0; a < 8; a++) { g.beginPath(); g.moveTo(30, 30); g.lineTo(30 + Math.cos(a * PI / 4) * 40, 30 + Math.sin(a * PI / 4) * 40); g.stroke(); }
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 3; g.strokeRect(20, 84, 36, 26); g.strokeRect(72, 84, 36, 26); g.strokeStyle = lt; g.lineWidth = 2; g.beginPath(); g.moveTo(52, 4); g.lineTo(50, 40); g.moveTo(76, 4); g.lineTo(78, 40); g.stroke(); },
  cardigan(c, g) { g.fillStyle = shade(c, -0.15); g.beginPath(); g.moveTo(40, 0); g.lineTo(64, 50); g.lineTo(88, 0); g.fill(); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(63, 50, 2, 78); for (const y of [62, 82, 102, 120]) { g.fillStyle = '#fbf6ec'; g.beginPath(); g.arc(70, y, 3.5, 0, PI * 2); g.fill(); } },
  denimtop(c, g) { g.fillStyle = '#d9a640'; for (const y of [30, 54, 78, 102]) { g.beginPath(); g.arc(64, y, 3, 0, PI * 2); g.fill(); } g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(10, 8); g.quadraticCurveTo(64, 26, 118, 8); g.stroke(); },
};
for (const [k, n, p, cols] of [['knit', 'Cable Knit', 400, ['Cream', 'Sage', 'Charcoal', 'Blush', 'Mocha', 'Sky']], ['stripesweater', 'Fuzzy Stripes', 350, ['Denim', 'Rose', 'Charcoal', 'Sage']], ['gingham', 'Gingham Top', 300, ['Rose', 'Sky', 'Butter', 'Lilac']],
  ['cami', 'Lace Cami', 250, ['Snow', 'Blush', 'Sky', 'Ink', 'Sage', 'Butter']], ['babytee', 'Heart Baby Tee', 300, ['Snow', 'Blush', 'Ink']], ['startee', 'Star Tee', 300, ['Snow', 'Butter']], ['zipgrunge', 'Web Zip Hoodie', 500, ['Ink', 'Ash', 'Snow', 'Charcoal']],
  ['skulltee', 'Night Shift Tee', 350, ['Ink', 'Charcoal']], ['cardigan', 'Pearl Cardigan', 400, ['Blush', 'Cream', 'Lilac', 'Ink', 'Ash']], ['denimtop', 'Denim Corset', 400, ['Denim', 'Sky']]])
  for (const c of cols) add({ id: `s_${k}_${c.toLowerCase()}`, cat: 'shirt', name: `${c} ${n}`, price: p, style: k, color: SOFT[c] });
for (const [k, n, p, cols] of [['baggy', 'Baggy Jeans', 350, ['Denim', 'Sky', 'Charcoal']], ['ripped', 'Ripped Jeans', 350, ['Denim', 'Ink', 'Sky']], ['warmers', 'Pants + Leg Warmers', 350, ['Mocha', 'Ink', 'Denim', 'Blush', 'Ash']],
  ['cargo2', 'Utility Cargos', 350, ['Khaki', 'Ash', 'Ink', 'Sage']], ['chainjeans', 'Chain Jeans', 450, ['Ink', 'Charcoal']]])
  for (const c of cols) add({ id: `p_${k}_${c.toLowerCase()}`, cat: 'pants', name: `${c} ${n}`, price: p, style: k, color: SOFT[c] });
const SKIN_ARMS = new Set(['tank', 'cami']);


// ---- Dec 21 drop: new shirts and pants, shoes and pets (original designs) ----
const NEWTOPS = [['galaxy', 'Galaxy Tee', 600, ['Purple', 'Blue', 'Black']], ['flames', 'Flame Tee', 450, ['Black', 'Red', 'Orange']], ['bolt', 'Lightning Tee', 400, ['Black', 'Blue', 'Yellow', 'Purple']],
  ['circuit', 'Circuit Tee', 500, ['Black', 'Teal', 'Green']], ['marble', 'Marble Tee', 350, ['White', 'Pink', 'Black']], ['sunset', 'Sunset Tee', 400, ['Orange', 'Pink', 'Purple']],
  ['splatter', 'Paint Splatter Tee', 300, ['White', 'Black', 'Blue']], ['hearts', 'Hearts Tee', 250, ['Pink', 'White', 'Red']], ['starry', 'Starry Hoodie', 550, ['Black', 'Blue', 'Purple']], ['varsity', 'Varsity Jacket', 650, ['Red', 'Blue', 'Green', 'Black']]];
for (const [k, n, p, cs] of NEWTOPS) for (const c of cs) add({ id: `s_${k}_${c.toLowerCase()}`, cat: 'shirt', name: `${c} ${n}`, price: p, style: k, color: COL[c] });
const NEWBOTTOMS = [['jeans', 'Jeans', 250, ['Blue', 'Black', 'White']], ['ripped', 'Ripped Jeans', 400, ['Blue', 'Black']], ['galaxy', 'Galaxy Pants', 600, ['Purple', 'Blue', 'Black']], ['flames', 'Flame Pants', 450, ['Black', 'Red']],
  ['splatter', 'Splatter Pants', 300, ['White', 'Black']], ['joggers', 'Joggers', 200, ['Black', 'Blue', 'Green', 'Pink', 'Red']]];
for (const [k, n, p, cs] of NEWBOTTOMS) for (const c of cs) add({ id: `p_${k === 'jeans' ? 'denim' : k}_${c.toLowerCase()}`, cat: 'pants', name: `${c} ${n}`, price: p, style: k, color: COL[c] });
for (const c of C30) add({ id: `sh_kicks_${c.toLowerCase()}`, cat: 'shoes', name: `${c} Sneakers`, price: 150, style: 'kicks', color: COL[c], sole: 0xeeeeef });
for (const c of ['Red', 'Blue', 'Black', 'White', 'Green', 'Purple', 'Pink', 'Orange']) add({ id: `sh_hightop_${c.toLowerCase()}`, cat: 'shoes', name: `${c} High-Tops`, price: 250, style: 'hightop', color: COL[c], sole: 0x1d2026 });
for (const [k, n, p, c, sole, glow] of [['gold', 'Golden Kicks', 2500, 0xffd23f, 0xb8860b, 0x5a3a00], ['neon', 'Neon Runners', 1200, 0x2bc8ff, 0xff3dd2, 0x1a6aa0], ['lava', 'Lava Boots', 1500, 0x3a0a04, 0xff5a1a, 0xff3a00],
  ['ice', 'Ice Boots', 1200, 0xbfe9ff, 0xffffff, 0x2a6a9a], ['cloud', 'Cloud Steps', 800, 0xffffff, 0xd7e4f5, 0], ['shadow', 'Shadow Boots', 1800, 0x0a0a12, 0x6a3aff, 0x3a1a8a]])
  add({ id: 'sh_' + k, cat: 'shoes', name: n, price: p, style: k, color: c, sole, glow });
const PETS = [['cat', 'Ginger Cat', 600], ['pup', 'Puppy', 600], ['bunny', 'Snow Bunny', 500], ['penguin', 'Penguin', 700], ['fox', 'Fox Kit', 900], ['owl', 'Night Owl', 900], ['bee', 'Buzzy Bee', 500],
  ['slime', 'Jelly Slime', 400], ['ghost', 'Little Ghost', 800], ['drone', 'Robo Drone', 1200], ['dragon', 'Baby Dragon', 3000], ['unicorn', 'Unicorn', 3500], ['phoenix', 'Phoenix', 6000], ['crownling', 'Crownling', 12000]];
for (const [k, n, p] of PETS) add({ id: 'pet_' + k, cat: 'pet', name: n, price: p, style: k });
// animation packs: how you stand, walk, run, jump and fall
export const ANIM_PACKS = [['ninja', 'Shadow Step', 2500, '#8a5cff', 'Low, fast and sneaky. Flips in the air'], ['robot', 'Mech Walker', 2000, '#2bc8ff', 'Stiff robot steps and snappy head turns'],
  ['zombie', 'Undead Shuffle', 1500, '#6fd46a', 'Slow drag, head tilted, arms of the walking dead'], ['hero', 'Sky Hero', 3500, '#ff4d4d', 'Chest out, and you fly like a hero when you jump'],
  ['bubbly', 'Bubble Bounce', 1500, '#ff7ab6', 'Every step is a happy little hop'], ['levitate', 'Ghost Float', 4000, '#b7c4ff', 'You float above the ground all the time'],
  ['stylish', 'Street Style', 2500, '#ffd23f', 'Hip sway when you walk, head bop when you stand'], ['toon', 'Toon Pop', 3000, '#ff9a3d', 'Big cartoon strides and star jumps']];
for (const [k, n, p, c, d] of ANIM_PACKS) add({ id: 'an_' + k, cat: 'anim', name: n + ' Pack', price: p, style: k, tint: c, desc: d });
for (const [k, n, p, c, d] of PACKS) add({ id: 'an_' + k, cat: 'anim', name: n + ' Pack', price: p, keys: true, fix: true, fresh: true, style: k, tint: c, desc: d });
// a leg that is simply not there, right or left
add({ id: 'lg_right', cat: 'leg', name: 'Invisible Right Leg', price: 2000, keys: true, fix: true, fresh: true, desc: 'Your right leg is gone. Nothing there' });
add({ id: 'lg_left', cat: 'legL', name: 'Invisible Left Leg', price: 2000, keys: true, fix: true, fresh: true, desc: 'Your left leg is gone. Nothing there' });
// Grim Reaper pieces: only worn through the 10B Grim Reaper outfit
for (const it of [{ id: 'sk_bone', cat: 'skin', name: 'Bone', color: 0xe6dfcc }, { id: 'f_skull', cat: 'face', name: 'Skull', style: 'skull' }, { id: 'h_hood', cat: 'hat', name: 'Reaper Hood', style: 'hood', color: 0x111114 },
  { id: 's_robe', cat: 'shirt', name: 'Reaper Robe', style: 'robe', color: 0x16161b }, { id: 'p_robe', cat: 'pants', name: 'Reaper Robe', style: 'robe', color: 0x16161b }, { id: 'b_reaperscythe', cat: 'back', name: 'Reaper Scythe (looks only)', style: 'reaperscythe' }]) add({ price: 10000000000, keys: true, bundleOnly: true, ...it });
// Hell Nemesis, rebuilt as a block knight: horned helm, spiked shoulders and a torn cloak that glows at the hem
for (const it of [{ id: 'sk_void', cat: 'skin', name: 'Void', color: 0x1d1530 }, { id: 'f_nemesis', cat: 'face', name: 'Void Stare', style: 'nemesis' }, { id: 'h_nemesis', cat: 'hat', name: 'Nemesis Helm', style: 'nemesis' },
  { id: 's_nemesis', cat: 'shirt', name: 'Nemesis Plate', style: 'nemplate', color: 0x1b1626 }, { id: 'p_nemesis', cat: 'pants', name: 'Nemesis Greaves', style: 'nemgreave', color: 0x17131f }, { id: 'b_nemesis', cat: 'back', name: 'Nemesis Cloak', style: 'nemesis' }]) add({ price: 10000000000, keys: true, bundleOnly: true, ...it });
// Abdulloh's own avatar (js/adlook.js): every piece costs 999 trillion keys. He has them for free and can gift them
for (const it of [{ id: 'h_ad', cat: 'hat', name: 'AD Hat', style: 'adhat', headless: true, desc: 'No head, the hat floats above the hoodie.' }, { id: 'fa_ad', cat: 'faceAcc', name: 'AD Sunglasses', style: 'adshades', floats: true, desc: 'They stay in the air, even with no head.' },
  { id: 's_ad', cat: 'shirt', name: 'AD Hoodie', style: 'adhoodie', color: 0x14151a, desc: 'Black, with the AD logo and dark blue light.' }, { id: 'p_ad', cat: 'pants', name: 'AD Pants', style: 'plain', color: 0x0f1014, desc: 'Plain black.' },
  { id: 'sh_ad', cat: 'shoes', name: 'AD Sneakers', style: 'kicks', color: 0x0c0d11, sole: 0x0c2ce6, desc: 'Black with a dark blue line.' }]) add({ price: 999e12, keys: true, top: true, ad: true, ...it });
for (const it of [...WARDROBE, ...TRINKET_ITEMS, ...HAIR_ITEMS]) add(it);
// things that look like Abdulloh's own black outfit have the same price as his pieces
for (const it of AV_ITEMS) if (['s_hoodie_black', 's_jacket_black', 's_logo_black', 's_starry_black', 'sh_kicks_black', 'p_joggers_black', 'h_witch'].includes(it.id)) Object.assign(it, { price: 999e12, keys: true, top: true, set: true, solo: true });
Object.assign(AV_ITEMS.find((i) => i.id === 'p_plain_black'), { color: 0x3b4250, name: 'Slate Pants' });
export const AV_BY_ID = Object.fromEntries(AV_ITEMS.map((i) => [i.id, i]));
export const AV_DEFAULT = { skin: 'sk_0', face: 'f_smile', hair: 'none', hat: 'none', faceAcc: 'none', neck: 'none', back: 'none', shirt: 's_plain_blue', pants: 'p_plain_black', eyes: 'none', eyeGlow: 'none', shoes: 'none', pet: 'none', leg: 'none' };

// =====================================================================================
// textures
// =====================================================================================
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const shade = (n, k) => { const c = new THREE.Color(n); c.offsetHSL(0, 0, k); return '#' + c.getHexString(); };
function cv(n = 128) { const c = document.createElement('canvas'); c.width = c.height = n; return c; }
function grain(g, n, a = 10) {
  const img = g.getImageData(0, 0, n, n), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const v = (Math.random() - 0.5) * a; d[i] += v; d[i + 1] += v; d[i + 2] += v; }
  g.putImageData(img, 0, 0);
}
function blobs(g, n, cols, count, r0, r1) {
  for (let i = 0; i < count; i++) {
    g.fillStyle = cols[i % cols.length];
    const x = Math.random() * n, y = Math.random() * n, rx = r0 + Math.random() * (r1 - r0), ry = r0 + Math.random() * (r1 - r0);
    for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, Math.random() * 3, 0, Math.PI * 2); g.fill(); }
  }
}

// new fabrics for the Dec 21 drop
const rnd2 = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
Object.assign(PAT2, {
  nemplate(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256); const P = (pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x, y)); g.fill(); };
    for (const m of [0, 1]) { const X = (x) => (m ? 256 - x : x); P([[X(14), 18], [X(120), 40], [X(120), 118], [X(26), 96]], '#2c2440'); P([[X(26), 106], [X(120), 128], [X(120), 168], [X(38), 150]], '#251e36'); P([[X(38), 160], [X(120), 178], [X(120), 214], [X(48), 200]], '#2c2440'); P([[X(14), 18], [X(120), 40], [X(120), 46], [X(15), 25]], '#4a3d6b'); }
    g.shadowColor = '#a24bff'; g.shadowBlur = 18; P([[128, 58], [146, 92], [128, 134], [110, 92]], '#b06bff'); g.shadowBlur = 0; P([[128, 70], [137, 92], [128, 116], [119, 92]], '#ecd8ff'); g.fillStyle = '#8a3cff'; g.fillRect(0, 232, 256, 6); },
  nemgreave(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256); for (const [y, h] of [[20, 74], [104, 40], [154, 78]]) { g.fillStyle = '#2c2440'; g.beginPath(); g.moveTo(26, y); g.lineTo(230, y); g.lineTo(206, y + h); g.lineTo(128, y + h + 12); g.lineTo(50, y + h); g.fill(); g.fillStyle = '#4a3d6b'; g.fillRect(26, y, 204, 5); } g.fillStyle = '#8a3cff'; g.fillRect(122, 112, 12, 30); },
  robe(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256);
    for (let x = 6; x < 256; x += 22 + rnd2() * 10) { const w = 6 + rnd2() * 6; g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - w, 0, w * 2, 256); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x - w / 2, 0, w, 256); g.fillStyle = 'rgba(255,255,255,0.045)'; g.fillRect(x + w, 0, 3, 256); }
    g.fillStyle = '#050507'; g.beginPath(); g.moveTo(0, 256); for (let x = 0; x <= 256; x += 16) g.lineTo(x, 236 + ((x / 16) % 2 ? 14 : 0)); g.lineTo(256, 256); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 90); g.stroke(); },
  galaxy(c, g) { const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, '#0b0620'); gr.addColorStop(0.5, shade(c, -0.25)); gr.addColorStop(1, '#05030f'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 6; i++) { const r = g.createRadialGradient(rnd2() * 256, rnd2() * 256, 2, rnd2() * 256, rnd2() * 256, 90); r.addColorStop(0, rgba(c, 0.55)); r.addColorStop(1, rgba(c, 0)); g.fillStyle = r; g.fillRect(0, 0, 256, 256); }
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${0.4 + rnd2() * 0.6})`; const z = rnd2() < 0.1 ? 3 : 1.5; g.fillRect(rnd2() * 256, rnd2() * 256, z, z); } },
  flames(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256);
    for (const [col, h] of [['#ff3a00', 150], ['#ff8a1a', 110], ['#ffd23f', 70]]) { g.fillStyle = col; g.beginPath(); g.moveTo(0, 256); for (let x = 0; x <= 256; x += 32) { g.quadraticCurveTo(x + 8, 256 - h - rnd2() * 40, x + 16, 256 - h * 0.6); g.quadraticCurveTo(x + 24, 256 - h * 0.3, x + 32, 256 - h * 0.7); } g.lineTo(256, 256); g.fill(); } },
  bolt(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256); const y = c === COL.Yellow ? '#26282e' : '#ffd23f';
    g.fillStyle = y; g.beginPath(); g.moveTo(150, 20); g.lineTo(80, 140); g.lineTo(125, 140); g.lineTo(95, 240); g.lineTo(185, 105); g.lineTo(138, 105); g.lineTo(175, 20); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 4; g.stroke(); },
  circuit(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256); const l = c === COL.Black ? '#2bffc8' : '#e8fff8';
    g.strokeStyle = l; g.lineWidth = 3; for (let i = 0; i < 22; i++) { let x = Math.round(rnd2() * 16) * 16, y = Math.round(rnd2() * 16) * 16; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { if (rnd2() < 0.5) x += (rnd2() < 0.5 ? -1 : 1) * 32; else y += (rnd2() < 0.5 ? -1 : 1) * 32; g.lineTo(x, y); } g.stroke(); g.fillStyle = l; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } },
  marble(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256); g.strokeStyle = c === COL.Black ? 'rgba(255,255,255,0.35)' : 'rgba(40,40,50,0.28)';
    for (let i = 0; i < 9; i++) { g.lineWidth = 1 + rnd2() * 3; g.beginPath(); let x = rnd2() * 256, y = 0; g.moveTo(x, y); while (y < 256) { x += (rnd2() - 0.5) * 40; y += 12 + rnd2() * 20; g.lineTo(x, y); } g.stroke(); } },
  sunset(c, g) { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#ffd23f'); gr.addColorStop(0.45, hex(c)); gr.addColorStop(1, '#3a1a6a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(255,240,200,0.85)'; g.beginPath(); g.arc(128, 150, 48, PI, 0); g.fill(); g.fillStyle = 'rgba(58,26,106,0.8)'; for (let y = 150; y < 200; y += 10) g.fillRect(70, y, 116, 4); },
  splatter(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256); const cs = ['#ff3dd2', '#2bc8ff', '#ffd23f', '#3ee08a', '#ff7a3d'];
    for (let i = 0; i < 26; i++) { g.fillStyle = cs[i % 5]; const x = rnd2() * 256, y = rnd2() * 256, r = 4 + rnd2() * 16; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + (rnd2() - 0.5) * r * 3, y + (rnd2() - 0.5) * r * 3, r * 0.2, 0, 7); g.fill(); } } },
  hearts(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256); g.fillStyle = c === COL.Red ? '#ffffff' : '#ff4d7a';
    for (let y = 16; y < 256; y += 48) for (let x = (y / 48 % 2) * 24 + 12; x < 256; x += 48) { g.beginPath(); g.moveTo(x, y + 6); g.bezierCurveTo(x - 16, y - 8, x - 10, y - 18, x, y - 8); g.bezierCurveTo(x + 10, y - 18, x + 16, y - 8, x, y + 6); g.fill(); } },
  starry(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff3b0';
    for (let i = 0; i < 26; i++) { const x = rnd2() * 256, y = rnd2() * 220, r = 3 + rnd2() * 6; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * PI / 5 - PI / 2, rr = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }
    g.fillStyle = shade(c, -0.08); g.fillRect(0, 230, 256, 26); },
  varsity(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256); g.fillStyle = '#f0ece0'; g.fillRect(0, 0, 40, 256); g.fillRect(216, 0, 40, 256); g.fillRect(40, 236, 176, 20);
    g.fillStyle = '#d9c9a0'; for (let y = 236; y < 256; y += 5) g.fillRect(40, y, 176, 2); g.fillStyle = '#f0ece0'; g.font = '900 64px Georgia,serif'; g.textAlign = 'center'; g.fillText('AD', 128, 150); },
  jeans(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 1; for (let i = -256; i < 256; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); }
    g.setLineDash([6, 4]); g.strokeStyle = '#d9a640'; g.lineWidth = 2; g.beginPath(); g.moveTo(14, 0); g.lineTo(14, 256); g.moveTo(242, 0); g.lineTo(242, 256); g.stroke(); g.setLineDash([]); },
  ripped(c, g) { PAT2.jeans(c, g); g.fillStyle = '#efe6dc'; for (const [x, y] of [[70, 80], [180, 150], [90, 200]]) { g.beginPath(); g.ellipse(x, y, 26, 7, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1; for (let k = -24; k < 26; k += 4) { g.beginPath(); g.moveTo(x + k, y - 6); g.lineTo(x + k, y + 6); g.stroke(); } } },
  joggers(c, g) { g.fillStyle = hex(c); g.fillRect(0, 0, 256, 256); g.fillStyle = '#f4f4f4'; g.fillRect(20, 0, 12, 256); g.fillRect(224, 0, 12, 256); g.fillStyle = shade(c, -0.15); g.fillRect(0, 226, 256, 30); },
});
// folds and light on cloth: lighter at the top, darker toward the seams, with a stitched hem
function cloth(g, n) {
  const l = g.createLinearGradient(0, 0, 0, n); l.addColorStop(0, 'rgba(255,255,255,.10)'); l.addColorStop(0.35, 'rgba(255,255,255,0)'); l.addColorStop(0.72, 'rgba(12,10,30,0)'); l.addColorStop(1, 'rgba(12,10,30,.20)'); g.fillStyle = l; g.fillRect(0, 0, n, n);
  for (const [a, b] of [[0, 0.13], [1, 0.87]]) { const e = g.createLinearGradient(a * n, 0, b * n, 0); e.addColorStop(0, 'rgba(12,10,30,.15)'); e.addColorStop(1, 'rgba(12,10,30,0)'); g.fillStyle = e; g.fillRect(0, 0, n, n); }
  g.save(); g.setLineDash([n * 0.03, n * 0.022]); g.lineWidth = n * 0.008; g.strokeStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(0, n * 0.955); g.lineTo(n, n * 0.955); g.stroke(); g.restore();
  g.fillStyle = 'rgba(12,10,30,.16)'; g.fillRect(0, n * 0.925, n, n * 0.008);
}
function pattern(style, color) {
  if (PAT2[style]) { const [c2, g2] = cv2(); PAT2[style](color, g2); cloth(g2, 256); const t2 = new THREE.CanvasTexture(c2); t2.colorSpace = THREE.SRGBColorSpace; return t2; }
  const c = cv(256), g = c.getContext('2d'), n = 128, base = hex(color); g.scale(2, 2);
  g.fillStyle = base; g.fillRect(0, 0, n, n);
  switch (style) {
    case 'stripes': g.fillStyle = color === COL.White ? '#26282e' : '#f4f4f4'; for (let y = 0; y < n; y += 32) g.fillRect(0, y, n, 14); break;
    case 'hoodie': g.fillStyle = shade(color, -0.08); g.fillRect(0, n - 14, n, 14); break;
    case 'camo': case 'camoP': blobs(g, n, [shade(color, -0.15), shade(color, 0.12), '#5a6b3a', shade(color, -0.3)], 26, 8, 22); break;
    case 'plaid': {
      g.fillStyle = shade(color, -0.2); for (let i = 0; i < n; i += 32) { g.fillRect(i, 0, 12, n); g.fillRect(0, i, n, 12); }
      g.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 20; i < n; i += 32) { g.fillRect(i, 0, 2, n); g.fillRect(0, i, n, 2); }
      break;
    }
    case 'polka': g.fillStyle = color === COL.White ? '#e03a3a' : '#ffffff'; for (let y = 8; y < n; y += 32) for (let x = (y / 32) % 2 ? 24 : 8; x < n; x += 32) { g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill(); } break;
    case 'tiedye': for (let r = 90; r > 0; r -= 9) { g.fillStyle = `hsl(${(r * 7) % 360},80%,60%)`; g.globalAlpha = 0.55; g.beginPath(); g.arc(64, 64, r, 0, Math.PI * 2); g.fill(); } g.globalAlpha = 1; g.fillStyle = base; g.globalAlpha = 0.25; g.fillRect(0, 0, n, n); g.globalAlpha = 1; break;
    case 'jersey': g.fillStyle = '#ffffff'; g.fillRect(0, 0, 10, n); g.fillRect(n - 10, 0, 10, n); g.fillRect(0, n - 10, n, 10); break;
    case 'checker': case 'checkerP': for (let y = 0; y < n; y += 16) for (let x = 0; x < n; x += 16) if ((x + y) / 16 % 2) { g.fillStyle = color === COL.Black ? '#f2f2f2' : '#1c1d22'; g.fillRect(x, y, 16, 16); } break;
    case 'twotone': g.fillStyle = shade(color, -0.22); g.fillRect(0, n / 2, n, n / 2); break;
    case 'space': g.fillStyle = '#ffffff'; for (let i = 0; i < 80; i++) { const s = Math.random() * 2 + 0.5; g.globalAlpha = Math.random(); g.fillRect(Math.random() * n, Math.random() * n, s, s); } g.globalAlpha = 1; g.fillStyle = '#7a4fd6'; g.beginPath(); g.arc(90, 40, 14, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.beginPath(); g.ellipse(90, 40, 24, 6, -0.4, 0, Math.PI * 2); g.stroke(); break;
    case 'flames': { const gr = g.createLinearGradient(0, n, 0, n * 0.3); gr.addColorStop(0, '#ffdd33'); gr.addColorStop(0.5, '#ff6a00'); gr.addColorStop(1, 'rgba(255,40,0,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, n); for (let x = 0; x <= n; x += 16) g.lineTo(x, n * (0.35 + Math.random() * 0.3)), g.lineTo(x + 8, n * 0.8); g.lineTo(n, n); g.fill(); break; }
    case 'rainbow': ['#e03a3a', '#f27a1d', '#f2c230', '#34b04a', '#2f7fe0', '#8a4fd6'].forEach((col, i) => { g.fillStyle = col; g.fillRect(0, (i * n) / 6, n, n / 6 + 1); }); break;
    case 'jeans': g.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = -n; i < n; i += 3) { g.save(); g.translate(i, 0); g.rotate(0.6); g.fillRect(0, -n, 1, n * 3); g.restore(); } g.strokeStyle = '#d9a640'; g.setLineDash([4, 3]); g.lineWidth = 2; g.strokeRect(6, -2, n - 12, n + 4); g.setLineDash([]); break;
    case 'cargo': g.fillStyle = shade(color, -0.12); g.fillRect(30, 48, 68, 40); g.fillStyle = shade(color, -0.22); g.fillRect(30, 48, 68, 8); break;
    case 'stripe': g.fillStyle = '#ffffff'; g.fillRect(0, 0, 10, n); g.fillRect(n - 10, 0, 10, n); break;
  }
  cloth(g, n);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// the AD mark, only the shape: black on light cloth, white on dark cloth
const logoImgs = {};
function getLogo(dark, cb) {
  const k = dark ? 'ad-white' : 'ad', im = (logoImgs[k] ||= Object.assign(new Image(), { src: `assets/brand/${k}.svg` }));
  if (im.complete && im.naturalWidth) cb(im); else im.addEventListener('load', () => cb(im), { once: true });
}
// front-of-torso decals for some shirts
function decal(style, color) {
  if (DEC2[style]) { const c2 = cv(384), g2 = c2.getContext('2d'); g2.scale(3, 3); DEC2[style](color, g2); const t2 = new THREE.CanvasTexture(c2); t2.colorSpace = THREE.SRGBColorSpace; return t2; }
  const c = cv(384), g = c.getContext('2d'), n = 128; g.scale(3, 3);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (style === 'hoodie') {
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 5; g.beginPath(); g.arc(64, 0, 40, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    g.strokeStyle = '#f2f2f2'; g.lineWidth = 3; g.beginPath(); g.moveTo(52, 30); g.lineTo(50, 62); g.moveTo(76, 30); g.lineTo(78, 62); g.stroke();
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(30, 80, 68, 30);
  } else if (style === 'jacket') {
    g.fillStyle = '#c8ccd2'; g.fillRect(62, 0, 4, n); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(14, 70, 30, 4); g.fillRect(84, 70, 30, 4);
    g.fillStyle = shade(color, -0.2); g.beginPath(); g.moveTo(40, 0); g.lineTo(64, 34); g.lineTo(88, 0); g.fill();
  } else if (style === 'jersey') {
    g.font = '900 64px Arial'; g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 4;
    const num = String(((color * 7) % 98) + 1); g.strokeText(num, 64, 92); g.fillText(num, 64, 92);
  } else if (style === 'tuxedo') {
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(40, 0); g.lineTo(64, 110); g.lineTo(88, 0); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.moveTo(50, 14); g.lineTo(64, 20); g.lineTo(50, 26); g.fill(); g.beginPath(); g.moveTo(78, 14); g.lineTo(64, 20); g.lineTo(78, 26); g.fill();
    for (const y of [42, 62, 82]) { g.beginPath(); g.arc(64, y, 3, 0, Math.PI * 2); g.fill(); }
  } else if (style === 'logo') {
    getLogo(((color >> 16) & 255) * 0.3 + ((color >> 8) & 255) * 0.59 + (color & 255) * 0.11 < 120, (img) => { g.drawImage(img, 36, 38, 56, 29.5); t.needsUpdate = true; });
  } else return null;
  return t;
}
function faceTexture(style, eye, glow, shadow) {
  const c = cv(384), g = c.getContext('2d'); g.scale(3, 3);
  const ink = '#1b1822';
  g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = 7; g.lineCap = 'round';
  const brows = (y = 30, a = 0) => { g.save(); g.lineWidth = 4.2; g.strokeStyle = 'rgba(27,24,34,.78)'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64 + s * 10.5, y + a); g.quadraticCurveTo(64 + s * 19, y - 4.5 - a * 0.3, 64 + s * 27.5, y + 0.5 - a); g.stroke(); } g.restore(); };
  const eyes = (rx = 7.8, ry = 12.6, y = 50) => {
    const one = (x) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
    if (eye == null) {
      one(46); one(82);
      for (const x of [46, 82]) { // a soft glow low in the eye, and two bright glints
        g.save(); g.beginPath(); g.ellipse(x, y, rx * 0.86, ry * 0.9, 0, 0, Math.PI * 2); g.clip(); const q = g.createLinearGradient(0, y, 0, y + ry); q.addColorStop(0, 'rgba(96,86,140,0)'); q.addColorStop(1, 'rgba(116,104,170,.85)'); g.fillStyle = q; g.fillRect(x - rx, y, rx * 2, ry); g.restore();
        g.save(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - rx * 0.28, y - ry * 0.42, rx * 0.36, ry * 0.27, -0.3, 0, Math.PI * 2); g.fill(); g.globalAlpha = 0.75; g.beginPath(); g.arc(x + rx * 0.36, y + ry * 0.36, rx * 0.17, 0, Math.PI * 2); g.fill(); g.restore();
      }
      return;
    }
    if (shadow) {
      // black eyes with a violet rim, a bright violet pupil and a small glint
      g.save(); g.shadowColor = hex(eye); g.shadowBlur = 20; g.fillStyle = '#05000a'; one(46); one(82); one(46); one(82);
      g.shadowBlur = 0; g.strokeStyle = hex(eye); g.lineWidth = 2; for (const x of [46, 82]) { g.beginPath(); g.ellipse(x, y, rx + 1, ry + 1, 0, 0, Math.PI * 2); g.stroke(); }
      g.shadowColor = hex(eye); g.shadowBlur = 10; g.fillStyle = hex(eye); for (const x of [46, 82]) { g.beginPath(); g.ellipse(x, y + 1, rx * 0.32, ry * 0.4, 0, 0, Math.PI * 2); g.fill(); }
      g.shadowBlur = 0; g.fillStyle = '#fff'; for (const x of [46, 82]) { g.beginPath(); g.arc(x - rx * 0.35, y - ry * 0.4, Math.max(1.5, rx * 0.22), 0, Math.PI * 2); g.fill(); }
      g.restore(); return;
    }
    g.save(); g.fillStyle = hex(eye); if (glow) { g.shadowColor = hex(eye); g.shadowBlur = 14; }
    one(46); one(82);
    g.shadowBlur = 0; g.fillStyle = glow ? '#ffffff' : ink;
    for (const x of [46, 82]) { g.beginPath(); g.ellipse(x, y + 1, rx * 0.45, ry * 0.45, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#fff'; for (const x of [46, 82]) { g.beginPath(); g.arc(x - rx * 0.35, y - ry * 0.4, Math.max(1.5, rx * 0.28), 0, Math.PI * 2); g.fill(); }
    g.restore();
  };
  const arc = (r, a0, a1, y = 64) => { g.beginPath(); g.arc(64, y, r, a0 * Math.PI, a1 * Math.PI); g.stroke(); };
  // eyelids and lashes, small mouths, cheeks: the parts of the newer faces
  const lids = (y = 38, l = true) => { g.save(); g.lineWidth = 4.6; for (const s of [-1, 1]) { const x = 64 + s * 18; g.beginPath(); g.moveTo(x - s * 9.5, y + 7); g.quadraticCurveTo(x, y - 5, x + s * 11, y + 6.5); g.stroke(); if (l) { g.lineWidth = 3; for (const [a, b, d] of [[10.5, 5.5, 5], [8, 1.5, 5.4], [4.6, -1, 4.6]]) { g.beginPath(); g.moveTo(x + s * a, y + b); g.lineTo(x + s * (a + d), y + b - d * 0.72); g.stroke(); } g.lineWidth = 4.6; } } g.restore(); };
  const mouth = (w, y, d, lw = 4.6, dx = 0) => { g.save(); g.lineWidth = lw; g.beginPath(); g.moveTo(64 - w + dx, y); g.quadraticCurveTo(64 + dx, y + d, 64 + w + dx, y); g.stroke(); g.restore(); };
  const lips = (y = 84, c = '#c45f6d') => { g.save(); g.fillStyle = c; g.beginPath(); g.moveTo(52, y); g.quadraticCurveTo(59, y - 4.5, 64, y - 1.6); g.quadraticCurveTo(69, y - 4.5, 76, y); g.quadraticCurveTo(64, y + 10.5, 52, y); g.fill(); g.strokeStyle = 'rgba(90,20,35,.75)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(51, y); g.quadraticCurveTo(64, y + 4.6, 77, y); g.stroke(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(61, y + 4, 3.4, 1.2, 0, 0, 7); g.fill(); g.restore(); };
  const cheeks = (a = 0.42) => { g.save(); g.fillStyle = `rgba(232,110,120,${a})`; for (const x of [31, 97]) { g.beginPath(); g.ellipse(x, 71, 8.5, 4.8, 0, 0, 7); g.fill(); } g.restore(); };
  switch (style) {
    case 'calm': eyes(7.4, 11.4, 51); lids(39, false); brows(28); mouth(13, 81, 9); break;
    case 'smirk': eyes(7.4, 11.4, 51); lids(39, false); brows(28); g.save(); g.lineWidth = 4.8; g.beginPath(); g.moveTo(50, 84); g.quadraticCurveTo(68, 89, 82, 77); g.stroke(); g.restore(); break;
    case 'freckle': eyes(); brows(); mouth(17, 79, 14); g.save(); g.fillStyle = 'rgba(150,80,50,.62)'; for (const s of [-1, 1]) for (const [x, y] of [[25, 66], [31, 69], [37, 66], [28, 73], [34, 74]]) { g.beginPath(); g.arc(64 + s * x, y, 1.7, 0, 7); g.fill(); } g.restore(); break;
    case 'fang': eyes(7.4, 11.6, 51); lids(39, false); brows(28); mouth(17, 79, 13); g.save(); g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = 1.6; g.beginPath(); g.moveTo(71, 84.6); g.lineTo(78, 82.4); g.lineTo(76, 92); g.closePath(); g.fill(); g.stroke(); g.restore(); break;
    case 'focus': eyes(7.4, 10.4, 53); lids(42, false); g.save(); g.lineWidth = 5.4; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64 + s * 9, 38); g.lineTo(64 + s * 29, 30.5); g.stroke(); } g.restore(); mouth(11, 85, 2); break;
    case 'lash': eyes(8.2, 12.6, 51); lids(); brows(25.5); lips(); break;
    case 'lashwink': g.save(); g.beginPath(); g.rect(0, 0, 64, 128); g.clip(); eyes(8.2, 12.6, 51); g.restore(); g.save(); g.beginPath(); g.rect(0, 0, 64, 128); g.clip(); lids(); g.restore(); g.save(); g.lineWidth = 4.6; g.beginPath(); g.moveTo(73, 50); g.quadraticCurveTo(82, 58, 92, 49); g.stroke(); g.lineWidth = 3; for (const [x, y, d] of [[91, 51, 5], [87, 54, 4.6], [82, 55.5, 4]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + d * 0.8, y + d); g.stroke(); } g.restore(); brows(25.5); lips(); cheeks(0.3); break;
    case 'blush': eyes(8.4, 13, 51); lids(38, true); brows(25.5); mouth(9, 81, 8); cheeks(); break;
    case 'fierce': eyes(8, 11, 53); lids(41); g.save(); g.lineWidth = 4.6; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64 + s * 9, 33.5); g.quadraticCurveTo(64 + s * 20, 25, 64 + s * 30, 27.5); g.stroke(); } g.restore(); lips(85, '#9a2f42'); break;
    case 'gloss': eyes(8.4, 13, 51); lids(); brows(25.5); g.save(); g.fillStyle = '#8a2f3e'; g.beginPath(); g.moveTo(50, 80); g.quadraticCurveTo(64, 84, 78, 80); g.quadraticCurveTo(64, 99, 50, 80); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(53, 81.6); g.quadraticCurveTo(64, 85, 75, 81.6); g.lineTo(73, 85); g.quadraticCurveTo(64, 88, 55, 85); g.fill(); g.restore(); cheeks(0.36); break;
    case 'grin': eyes(); brows(); g.beginPath(); g.moveTo(34, 70); g.quadraticCurveTo(64, 110, 94, 70); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(44, 72, 40, 8); break;
    case 'happy': g.beginPath(); g.moveTo(36, 54); g.lineTo(46, 44); g.lineTo(56, 54); g.moveTo(72, 54); g.lineTo(82, 44); g.lineTo(92, 54); g.stroke(); arc(30, 0.15, 0.85, 62); break;
    case 'wink': g.save(); g.beginPath(); g.rect(0, 0, 64, 128); g.clip(); eyes(); g.restore(); brows(); g.beginPath(); g.moveTo(74, 52); g.lineTo(90, 50); g.stroke(); arc(28, 0.2, 0.8); break;
    case 'smug': g.fillRect(36, 48, 20, 6); g.fillRect(72, 48, 20, 6); g.beginPath(); g.moveTo(48, 86); g.quadraticCurveTo(70, 92, 90, 76); g.stroke(); break;
    case 'angry': eyes(7, 10, 54); g.beginPath(); g.moveTo(32, 34); g.lineTo(56, 42); g.moveTo(96, 34); g.lineTo(72, 42); g.stroke(); arc(24, 1.2, 1.8, 104); break;
    case 'surprised': g.lineWidth = 5; g.beginPath(); g.arc(46, 50, 10, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(82, 50, 10, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.ellipse(64, 90, 9, 12, 0, 0, Math.PI * 2); g.fill(); break;
    case 'sleepy': g.beginPath(); g.moveTo(36, 52); g.lineTo(56, 52); g.moveTo(72, 52); g.lineTo(92, 52); g.stroke(); g.beginPath(); g.arc(64, 88, 6, 0, Math.PI * 2); g.fill(); g.font = '900 20px Arial'; g.fillText('z', 100, 30); g.font = '900 14px Arial'; g.fillText('z', 112, 18); break;
    case 'tongue': eyes(); brows(); arc(28, 0.15, 0.85); g.fillStyle = '#e8577a'; g.beginPath(); g.ellipse(70, 94, 9, 11, 0, 0, Math.PI * 2); g.fill(); break;
    case 'kawaii': eyes(9, 13); g.fillStyle = '#fff'; g.beginPath(); g.arc(49, 45, 4, 0, Math.PI * 2); g.arc(85, 45, 4, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(255,120,150,0.6)'; g.beginPath(); g.ellipse(30, 72, 9, 5, 0, 0, Math.PI * 2); g.ellipse(98, 72, 9, 5, 0, 0, Math.PI * 2); g.fill(); g.lineWidth = 4; g.beginPath(); g.moveTo(56, 78); g.quadraticCurveTo(60, 84, 64, 78); g.quadraticCurveTo(68, 84, 72, 78); g.stroke(); break;
    case 'nervous': eyes(6, 10); arc(20, 1.15, 1.85, 104); g.fillStyle = '#5fb2ff'; g.beginPath(); g.moveTo(100, 30); g.quadraticCurveTo(110, 48, 100, 52); g.quadraticCurveTo(90, 48, 100, 30); g.fill(); break;
    case 'robot': g.fillRect(34, 40, 22, 16); g.fillRect(72, 40, 22, 16); g.fillStyle = '#3af'; g.fillRect(38, 44, 14, 8); g.fillRect(76, 44, 14, 8); g.fillStyle = ink; for (let x = 40; x <= 84; x += 11) g.fillRect(x, 78, 6, 14); break;
    case 'evil': g.fillStyle = '#e02020'; g.beginPath(); g.moveTo(34, 44); g.lineTo(58, 52); g.lineTo(36, 58); g.fill(); g.beginPath(); g.moveTo(94, 44); g.lineTo(70, 52); g.lineTo(92, 58); g.fill(); g.fillStyle = ink; g.beginPath(); g.moveTo(32, 72); g.quadraticCurveTo(64, 112, 96, 72); g.quadraticCurveTo(64, 92, 32, 72); g.fill(); g.fillStyle = '#fff'; for (let x = 42; x < 88; x += 10) { g.beginPath(); g.moveTo(x, 78); g.lineTo(x + 5, 88); g.lineTo(x + 10, 80); g.fill(); } break;
    case 'cool': g.beginPath(); g.moveTo(32, 44); g.lineTo(58, 40); g.stroke(); eyes(7, 10, 54); g.beginPath(); g.moveTo(44, 84); g.quadraticCurveTo(66, 90, 88, 78); g.stroke(); break;
    case 'star': { const st = (x, y) => { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 14, a = (i / 10) * Math.PI * 2 - Math.PI / 2; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }; g.fillStyle = '#ffc61a'; st(46, 50); st(82, 50); g.fillStyle = ink; arc(28, 0.15, 0.85); break; }
    case 'nemesis': g.shadowColor = '#b35cff'; g.shadowBlur = 16; g.fillStyle = '#d9a8ff'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64 + s * 8, 58); g.lineTo(64 + s * 34, 42); g.lineTo(64 + s * 30, 58); g.lineTo(64 + s * 14, 62); g.fill(); } g.shadowBlur = 0; g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64 + s * 14, 57); g.lineTo(64 + s * 30, 47); g.lineTo(64 + s * 27, 56); g.fill(); } break;
    case 'skull': g.fillStyle = '#0b0b0d'; for (const x of [44, 84]) { g.beginPath(); g.ellipse(x, 52, 15, 17, 0, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#c62a3a'; g.shadowColor = '#ff3046'; g.shadowBlur = 10; for (const x of [44, 84]) { g.beginPath(); g.arc(x, 55, 3.2, 0, Math.PI * 2); g.fill(); } g.shadowBlur = 0;
      g.fillStyle = '#0b0b0d'; g.beginPath(); g.moveTo(64, 70); g.lineTo(57, 84); g.lineTo(71, 84); g.closePath(); g.fill();
      g.fillRect(40, 94, 48, 14); g.fillStyle = '#e6dfcc'; for (let x = 42; x < 88; x += 8) g.fillRect(x, 95, 6, 12);
      g.lineWidth = 2.5; g.strokeStyle = 'rgba(40,30,20,0.55)'; g.beginPath(); g.moveTo(98, 24); g.lineTo(92, 34); g.lineTo(96, 40); g.stroke(); break;
    default: eyes(); brows(); g.lineWidth = 5.6; g.beginPath(); g.moveTo(45, 79); g.quadraticCurveTo(64, 97, 83, 79); g.stroke(); g.lineWidth = 4; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64 + s * 16.5, 80.5); g.lineTo(64 + s * 21.5, 76.5); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// =====================================================================================
// 3D accessories (built from simple parts with vertex colours)
// head space: head centre at 0, top y=0.25, face at z=-0.25. torso space: top y=0.4, front z=-0.2, back z=0.2
// =====================================================================================
const _c = new THREE.Color();
function part(geo, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  g.scale(sx, sy, sz);
  if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  g.translate(x, y, z);
  _c.setHex(color);
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c[i * 3] = _c.r; c[i * 3 + 1] = _c.g; c[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}
const bx = (w, h, d, c, x, y, z, rx, ry, rz) => { const r = Math.min(0.028, Math.min(w, h, d) * 0.3); return part(new RoundedBoxGeometry(w, h, d, 1, r), c, x, y, z, rx, ry, rz); };
const cy = (r0, r1, h, c, x, y, z, rx = 0, ry = 0, rz = 0, seg = 16) => {
  if (seg < 12 || h < 0.02 || Math.min(r0, r1) < 0.05) return part(new THREE.CylinderGeometry(r1, r0, h, seg), c, x, y, z, rx, ry, rz);
  const b = Math.min(0.022, h * 0.3, r0 * 0.2), P = [[0, -h / 2], [r0 - b, -h / 2], [r0, -h / 2 + b], [r1, h / 2 - b], [r1 - b, h / 2], [0, h / 2]].map((p) => new THREE.Vector2(p[0], p[1])); // rounded edge
  return part(new THREE.LatheGeometry(P, 24).toNonIndexed(), c, x, y, z, rx, ry, rz);
};
const sp = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => part(new THREE.SphereGeometry(r, 14, 10), c, x, y, z, 0, 0, 0, sx, sy, sz);
const to = (R, r, c, x, y, z, rx = 0, ry = 0, rz = 0) => part(new THREE.TorusGeometry(R, r, 6, 20), c, x, y, z, rx, ry, rz);
const cone = (r, h, c, x, y, z, rx = 0, ry = 0, rz = 0, seg = 12) => part(new THREE.ConeGeometry(r, h, seg), c, x, y, z, rx, ry, rz);
const GOLD = 0xf2c230, SILV = 0xb8c0ca, DARK = 0x222428, WHT = 0xf4f4f4, PI = Math.PI;

// Hair hugs the rounded head (0.5 cube, corner radius 0.15): a rounded cap over the top and a rounded
// back piece, then chunks (ellipsoids / rounded blocks) for fringes, curls and tails. Eyes sit at y~0.05,
// brows at y~0.1, so nothing in front goes below y=0.1.
const rb = (w, h, d, c, x, y, z, rx = 0, ry = 0, rz = 0, r = 0.03) => part(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), c, x, y, z, rx, ry, rz);
const el = (r, c, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => part(new THREE.SphereGeometry(r, 16, 12), c, x, y, z, rx, ry, rz, sx, sy, sz);
const shadeH = (c, l) => new THREE.Color(c).offsetHSL(0, 0, l).getHex();
// a thin copy of the head's rounded shape with the face cut out: hair that hugs like it is painted on
const shellCache = {};
function cap(c, t = 0.03, front = 0.11, back = -0.1, side = front) {
  const key = [t, front, back, side].join();
  if (!shellCache[key]) {
    const h = 0.25 + t, r = 0.15 + t, n = 12, lim = h - r;
    const src = new THREE.BoxGeometry(2 * h, 2 * h, 2 * h, n, n, n).toNonIndexed().attributes.position.array, v = new THREE.Vector3(), inner = new THREE.Vector3(); let T = [];
    for (let i = 0; i < src.length; i += 9) { const q = []; for (let k = 0; k < 9; k += 3) { v.set(src[i + k], src[i + k + 1], src[i + k + 2]); inner.set(Math.max(-lim, Math.min(lim, v.x)), Math.max(-lim, Math.min(lim, v.y)), Math.max(-lim, Math.min(lim, v.z))); v.sub(inner).normalize(); q.push([inner.x + v.x * r, inner.y + v.y * r, inner.z + v.z * r, v.x, v.y, v.z]); } T.push(q); }
    const split = (ax, val) => { const O = []; for (const q of T) { const d = q.map((p) => p[ax] - val); if (Math.max(...d) <= 1e-5 || Math.min(...d) >= -1e-5) { O.push(q); continue; }
      const A = [], B = []; for (let i = 0; i < 3; i++) { const p = q[i], e = q[(i + 1) % 3], a = d[i], c = d[(i + 1) % 3]; if (a >= 0) A.push(p); if (a <= 0) B.push(p); if (a * c < 0) { const m = a / (a - c), x = p.map((w, k) => w + (e[k] - w) * m); A.push(x); B.push(x); } }
      for (const L of [A, B]) for (let i = 1; i + 1 < L.length; i++) O.push([L[0], L[i], L[i + 1]]); } T = O; };
    split(1, front); split(1, back); split(1, side); split(1, -0.235); split(2, 0.03); split(2, -0.13); split(0, 0.21); split(0, -0.21);
    const P = [], N = [];
    for (const q of T) {
      const x = (q[0][0] + q[1][0] + q[2][0]) / 3, y = (q[0][1] + q[1][1] + q[2][1]) / 3, z = (q[0][2] + q[1][2] + q[2][2]) / 3;
      if (y > -0.235 && (y >= front || (z > 0.03 && y >= back) || (Math.abs(x) > 0.21 && z > -0.13 && y >= side))) for (const p of q) { P.push(p[0], p[1], p[2]); N.push(p[3], p[4], p[5]); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    shellCache[key] = g;
  }
  return [part(shellCache[key].clone(), c, 0, 0, 0)];
}
function hairParts(s, c) {
  const lt = shadeH(c, 0.05), dk = shadeH(c, -0.05);
  switch (s) {
    case 'buzz': return cap(shadeH(c, -0.02), 0.012, 0.13, -0.14, 0.02);
    case 'spiky': {
      const out = cap(c, 0.03, 0.12, -0.12, 0.0);
      const sp4 = (x, y, z, h, rx, rz, col) => out.push(cone(0.09, h, col, x, y, z, rx, PI / 4, rz, 4));
      [[0, 0.37, 0.0, 0.26, -0.3, 0], [0.14, 0.35, 0.03, 0.22, -0.2, -0.5], [-0.14, 0.35, 0.03, 0.22, -0.2, 0.5], [0.07, 0.36, -0.12, 0.22, -0.7, -0.2], [-0.07, 0.36, -0.12, 0.22, -0.7, 0.2],
        [0, 0.34, 0.15, 0.22, 0.5, 0], [0.18, 0.3, 0.13, 0.18, 0.5, -0.8], [-0.18, 0.3, 0.13, 0.18, 0.5, 0.8], [0.2, 0.29, -0.08, 0.18, -0.4, -1.0], [-0.2, 0.29, -0.08, 0.18, -0.4, 1.0],
        [0.13, 0.22, -0.25, 0.17, -1.85, -0.3], [-0.13, 0.22, -0.25, 0.17, -1.85, 0.3], [0, 0.23, -0.26, 0.18, -1.95, 0]].forEach(([x, y, z, h, rx, rz], i) => sp4(x, y, z, h, rx, rz, i % 3 === 0 ? lt : c));
      return out;
    }
    case 'bob': return [
      ...cap(c, 0.035, 0.12, -0.24, -0.2),
      rb(0.06, 0.42, 0.4, c, 0.287, -0.02, 0.06, 0, 0, 0, 0.035), rb(0.06, 0.42, 0.4, c, -0.287, -0.02, 0.06, 0, 0, 0, 0.03),
      el(0.08, c, 0.28, -0.21, -0.05, 0.6, 0.5, 1.2), el(0.08, c, -0.28, -0.21, -0.05, 0.6, 0.5, 1.2), el(0.29, c, 0, -0.22, 0.17, 1.02, 0.2, 0.55),
      el(0.12, lt, -0.14, 0.17, -0.265, 1.15, 0.55, 0.42, 0, 0, 0.15), el(0.12, c, 0.02, 0.165, -0.27, 1.2, 0.55, 0.42), el(0.12, lt, 0.16, 0.17, -0.265, 1.1, 0.55, 0.42, 0, 0, -0.15),
    ];
    case 'long': return [
      ...cap(c, 0.035, 0.12, -0.24, -0.22),
      el(0.16, c, 0.27, -0.24, 0.1, 0.42, 0.5, 1.05), el(0.16, c, -0.27, -0.24, 0.1, 0.42, 0.5, 1.05),
      rb(0.58, 0.72, 0.1, c, 0, -0.5, 0.3, 0.08, 0, 0, 0.045), el(0.29, dk, 0, -0.86, 0.33, 1, 0.2, 0.3),
      el(0.12, lt, -0.15, 0.175, -0.26, 1.2, 0.5, 0.42, 0, 0, 0.3), el(0.12, lt, 0.15, 0.175, -0.26, 1.2, 0.5, 0.42, 0, 0, -0.3), el(0.1, c, 0, 0.2, -0.27, 1.2, 0.5, 0.4),
      rb(0.07, 0.62, 0.015, lt, 0.13, -0.46, 0.352, 0.08, 0, 0, 0.007), rb(0.07, 0.62, 0.015, lt, -0.14, -0.46, 0.352, 0.08, 0, 0, 0.007),
    ];
    case 'mohawk': {
      const out = cap(shadeH(c, -0.35), 0.01, 0.14, -0.12, 0.02);
      out.push(rb(0.1, 0.06, 0.56, c, 0, 0.28, 0.02, 0, 0, 0, 0.03));
      [[-0.22, 0.12], [-0.1, 0.19], [0.02, 0.23], [0.14, 0.21], [0.25, 0.15]].forEach(([z, h], i) => out.push(cone(0.075, h, i % 2 ? lt : c, 0, 0.29 + h / 2, z, -0.25 + z * 1.4, PI / 4, 0, 4)));
      return out;
    }
    case 'curly': {
      const out = cap(c, 0.03, 0.13, -0.18, -0.02);
      let k = 0;
      const curl = (x, y, z, r = 0.07) => { k++; out.push(el(r, k % 2 ? c : dk, x, y, z, 1, 0.9, 1)); };
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) curl(-0.21 + i * 0.084 + (j % 2) * 0.03, 0.28 + ((i + j) % 2) * 0.015, -0.2 + j * 0.084);
      for (let i = 0; i < 6; i++) curl(-0.22 + i * 0.088, 0.17, -0.265, 0.065);
      for (let i = 0; i < 4; i++) for (const sx of [1, -1]) curl(sx * 0.285, 0.18 - (i % 2) * 0.1, -0.12 + i * 0.12, 0.065);
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) curl(-0.2 + i * 0.1, 0.17 - j * 0.12, 0.29, 0.07);
      return out;
    }
    case 'ponytail': return [
      ...cap(c, 0.025, 0.13, -0.1, 0.0),
      to(0.055, 0.022, 0x2a2a2a, 0, 0.13, 0.3, -0.5),
      el(0.085, c, 0, 0.05, 0.36, 1, 1.4, 1), el(0.08, c, 0, -0.13, 0.39, 1, 1.3, 1), el(0.065, dk, 0, -0.29, 0.38, 1, 1.3, 1), el(0.045, dk, 0, -0.41, 0.35, 1, 1.2, 1),
    ];
    case 'afro': {
      const out = [el(0.4, c, 0, 0.2, 0.13, 1.08, 0.95, 0.98), ...cap(c, 0.03, 0.12, -0.18, -0.02)];
      for (let i = 0; i < 30; i++) {
        const a = i * 2.4, y = 0.04 + (i / 30) * 0.54;
        const r = Math.sqrt(Math.max(0, 1 - ((y - 0.2) / 0.38) ** 2)) * 0.41;
        const z = 0.13 + Math.sin(a) * r;
        if (z < -0.12 && y < 0.3) continue;
        out.push(el(0.085, i % 3 ? c : dk, Math.cos(a) * r * 1.05, y, z));
      }
      return out;
    }
    case 'swoop': return [
      ...cap(c, 0.03, 0.15, -0.12, 0.0),
      el(0.2, c, 0.04, 0.24, -0.18, 1.45, 0.42, 0.75, 0.15, 0, -0.32), el(0.15, lt, 0.17, 0.2, -0.22, 1.2, 0.38, 0.55, 0.2, 0, -0.55),
      el(0.1, c, 0.26, 0.16, -0.2, 0.9, 0.4, 0.6, 0.2, 0, -0.9),
    ];
    case 'bun': return [
      ...cap(c, 0.02, 0.13, -0.12, 0.02),
      el(0.13, c, 0, 0.37, 0.11), el(0.06, lt, 0.05, 0.45, 0.05), to(0.095, 0.022, shadeH(c, -0.2), 0, 0.29, 0.11, PI / 2),
    ];
  }
  return HAIR2[s] ? HAIR2[s](c) : [];
}
function hatParts(s, c = 0xe03a3a) {
  const dk = new THREE.Color(c).offsetHSL(0, 0, -0.18).getHex();
  switch (s) {
    case 'headless': return [];
    case 'nemesis': { const a = 0x2a2240, b = 0x1a1528, e = 0x5a4a86, v = 0xa24bff; return [rb(0.58, 0.3, 0.58, a, 0, 0.2, 0.01, 0, 0, 0, 0.11), rb(0.09, 0.5, 0.5, b, 0.275, -0.03, 0.05, 0, 0, 0, 0.04), rb(0.09, 0.5, 0.5, b, -0.275, -0.03, 0.05, 0, 0, 0, 0.04), rb(0.58, 0.54, 0.1, b, 0, -0.01, 0.27, 0, 0, 0, 0.05), rb(0.46, 0.17, 0.1, a, 0, -0.18, -0.265, 0.12, 0, 0, 0.04), rb(0.07, 0.34, 0.08, e, 0, 0.13, -0.3, 0, 0, 0, 0.03),
      ...[1, -1].flatMap((s) => [rb(0.2, 0.05, 0.07, e, s * 0.13, 0.12, -0.285, 0, 0, s * 0.35, 0.02), rb(0.12, 0.12, 0.12, e, s * 0.29, 0.22, 0, 0, 0, 0, 0.04), cy(0.075, 0.055, 0.2, b, s * 0.38, 0.3, 0, 0, 0, s * -0.9, 12), cone(0.056, 0.34, b, s * 0.475, 0.5, 0, 0, 0, s * -0.12, 8), cone(0.03, 0.12, v, s * 0.495, 0.66, 0, 0, 0, s * -0.12, 8)]), cone(0.06, 0.26, a, 0, 0.44, -0.12, -0.35, PI / 4, 0, 4)]; }
    case 'cap': return [cy(0.29, 0.27, 0.13, c, 0, 0.3, 0), sp(0.27, c, 0, 0.36, 0, 1, 0.4, 1), bx(0.46, 0.03, 0.24, c, 0, 0.25, -0.36), sp(0.025, dk, 0, 0.47, 0)];
    case 'backcap': return [cy(0.29, 0.27, 0.13, c, 0, 0.3, 0), sp(0.27, c, 0, 0.36, 0, 1, 0.4, 1), bx(0.46, 0.03, 0.24, c, 0, 0.27, 0.36), sp(0.025, dk, 0, 0.47, 0)];
    case 'beanie': return [cy(0.295, 0.28, 0.2, c, 0, 0.32, 0), sp(0.28, c, 0, 0.42, 0, 1, 0.55, 1), cy(0.305, 0.305, 0.08, dk, 0, 0.24, 0), sp(0.07, WHT, 0, 0.59, 0)];
    case 'tophat': return [cy(0.4, 0.4, 0.03, c, 0, 0.27, 0), cy(0.25, 0.25, 0.45, c, 0, 0.51, 0), cy(0.257, 0.257, 0.07, c === COL.Black ? COL.Red : DARK, 0, 0.32, 0)];
    case 'cowboy': return [part(new THREE.CylinderGeometry(0.48, 0.48, 0.03, 20), c, 0, 0.27, 0, 0, 0, 0, 1.05, 1, 0.9), cy(0.26, 0.22, 0.26, c, 0, 0.41, 0), cy(0.262, 0.262, 0.05, dk, 0, 0.31, 0)];
    case 'fedora': return [cy(0.38, 0.38, 0.025, c, 0, 0.27, 0), cy(0.24, 0.21, 0.22, c, 0, 0.39, 0), cy(0.245, 0.245, 0.05, DARK, 0, 0.31, 0)];
    case 'bucket': return [cy(0.42, 0.3, 0.07, c, 0, 0.26, 0), cy(0.29, 0.26, 0.2, c, 0, 0.36, 0)];
    case 'headband': return [cy(0.268, 0.268, 0.07, c, 0, 0.13, 0, 0, 0, 0, 20)];
    case 'party': return [cone(0.17, 0.42, c, 0, 0.47, 0), sp(0.05, WHT, 0, 0.69, 0), cy(0.172, 0.172, 0.03, WHT, 0, 0.29, 0)];
    case 'crown': return [cy(0.27, 0.27, 0.1, GOLD, 0, 0.3, 0, 0, 0, 0, 10), ...[0, 1, 2, 3, 4].map((i) => cone(0.05, 0.16, GOLD, Math.cos((i / 5) * PI * 2) * 0.22, 0.42, Math.sin((i / 5) * PI * 2) * 0.22, 0, 0, 0, 4)), sp(0.035, 0xe03a3a, 0, 0.3, -0.27), sp(0.03, 0x2f7fe0, 0.2, 0.3, -0.18), sp(0.03, 0x34b04a, -0.2, 0.3, -0.18)];
    case 'viking': return [sp(0.3, SILV, 0, 0.12, 0, 1, 0.85, 1), cy(0.305, 0.305, 0.06, 0x8a6a3a, 0, 0.08, 0), cone(0.06, 0.3, WHT, 0.32, 0.3, 0, 0, 0, -0.9), cone(0.06, 0.3, WHT, -0.32, 0.3, 0, 0, 0, 0.9), bx(0.06, 0.2, 0.04, SILV, 0, 0.0, -0.3)];
    case 'hood': { const d = 0x08080a, l = 0x24242b; return [...cap(c, 0.075, 0.17, -0.232, -0.232), rb(0.5, 0.09, 0.15, l, 0, 0.255, -0.3, -0.3, 0, 0, 0.04), rb(0.06, 0.44, 0.1, l, 0.27, 0.0, -0.27, 0, 0, 0.05, 0.028), rb(0.06, 0.44, 0.1, l, -0.27, 0.0, -0.27, 0, 0, -0.05, 0.028),
      cone(0.15, 0.36, c, 0, 0.22, 0.34, -1.05, PI / 4, 0, 4), rb(0.74, 0.13, 0.56, c, 0, -0.3, 0.04, 0, 0, 0, 0.055), rb(0.42, 0.1, 0.12, l, 0, -0.27, -0.26, 0.2, 0, 0, 0.04), bx(0.44, 0.05, 0.02, d, 0, 0.2, -0.262)]; }
    case 'knight': return [bx(0.58, 0.62, 0.58, SILV, 0, 0.03, 0), bx(0.42, 0.05, 0.02, DARK, 0, 0.06, -0.29), bx(0.06, 0.25, 0.02, DARK, 0, -0.08, -0.29), bx(0.06, 0.16, 0.36, 0xe03a3a, 0, 0.42, 0.04)];
    case 'wizard': return [cy(0.42, 0.42, 0.03, 0x5a3fb0, 0, 0.27, 0), cone(0.25, 0.7, 0x5a3fb0, 0, 0.62, 0.02, 0.12), sp(0.03, GOLD, 0.1, 0.5, -0.15), sp(0.025, GOLD, -0.08, 0.65, -0.08), sp(0.025, GOLD, 0.05, 0.38, -0.23)];
    case 'witch': return [cy(0.44, 0.44, 0.03, DARK, 0, 0.27, 0), cone(0.24, 0.72, DARK, 0, 0.63, 0.04, 0.2), cy(0.245, 0.245, 0.06, 0x8a4fd6, 0, 0.32, 0), bx(0.08, 0.06, 0.02, GOLD, 0, 0.32, -0.25)];
    case 'chef': return [cy(0.27, 0.27, 0.12, WHT, 0, 0.31, 0), sp(0.32, WHT, 0, 0.5, 0, 1, 0.7, 1)];
    case 'headphones': return [to(0.29, 0.03, DARK, 0, 0.05, 0, 0, PI / 2, 0), cy(0.1, 0.1, 0.08, DARK, 0.28, 0, 0, 0, 0, PI / 2), cy(0.1, 0.1, 0.08, DARK, -0.28, 0, 0, 0, 0, PI / 2), cy(0.07, 0.07, 0.09, 0x2f7fe0, 0.29, 0, 0, 0, 0, PI / 2), cy(0.07, 0.07, 0.09, 0x2f7fe0, -0.29, 0, 0, 0, 0, PI / 2)];
    case 'horns': return [cone(0.06, 0.2, 0xd02020, 0.15, 0.33, -0.05, 0, 0, -0.45), cone(0.06, 0.2, 0xd02020, -0.15, 0.33, -0.05, 0, 0, 0.45)];
    case 'catears': return [cone(0.09, 0.17, DARK, 0.16, 0.32, 0, 0, 0, -0.25, 4), cone(0.09, 0.17, DARK, -0.16, 0.32, 0, 0, 0, 0.25, 4), cone(0.05, 0.1, 0xff9eb5, 0.155, 0.31, -0.03, 0, 0, -0.25, 4), cone(0.05, 0.1, 0xff9eb5, -0.155, 0.31, -0.03, 0, 0, 0.25, 4)];
    case 'bunny': return [bx(0.09, 0.4, 0.04, WHT, 0.1, 0.46, 0, 0, 0, -0.12), bx(0.09, 0.4, 0.04, WHT, -0.1, 0.46, 0, 0, 0, 0.12), bx(0.05, 0.3, 0.01, 0xff9eb5, 0.1, 0.46, -0.025, 0, 0, -0.12), bx(0.05, 0.3, 0.01, 0xff9eb5, -0.1, 0.46, -0.025, 0, 0, 0.12)];
    case 'propeller': return [cy(0.29, 0.27, 0.13, 0xe03a3a, 0, 0.3, 0), sp(0.27, 0x2f7fe0, 0, 0.36, 0, 1, 0.4, 1), bx(0.46, 0.03, 0.22, 0xf2c230, 0, 0.25, -0.35), cy(0.015, 0.015, 0.12, DARK, 0, 0.5, 0), bx(0.5, 0.02, 0.06, 0xf2c230, 0, 0.56, 0)];
    case 'hardhat': return [sp(0.3, 0xf2c230, 0, 0.27, 0, 1, 0.6, 1), cy(0.37, 0.37, 0.03, 0xf2c230, 0, 0.26, 0), bx(0.06, 0.06, 0.5, 0xe0b020, 0, 0.44, 0)];
    case 'pirate': return [cy(0.42, 0.42, 0.12, DARK, 0, 0.33, 0, 0, PI / 6, 0, 3), cy(0.26, 0.24, 0.15, DARK, 0, 0.36, 0), sp(0.05, WHT, 0, 0.39, -0.28)];
    case 'santagold': return [cy(0.29, 0.29, 0.08, WHT, 0, 0.27, 0), cone(0.27, 0.46, 0xffb21f, 0.04, 0.5, 0.04, 0.2, 0, -0.3), sp(0.07, 0xfff4c0, 0.16, 0.7, 0.1)];
    case 'santa': return [cy(0.29, 0.29, 0.08, WHT, 0, 0.27, 0), cone(0.27, 0.46, 0xd62828, 0.04, 0.5, 0.04, 0.2, 0, -0.3), sp(0.07, WHT, 0.16, 0.7, 0.1)];
    case 'cone': return [bx(0.5, 0.04, 0.5, 0xff6a00, 0, 0.27, 0), cone(0.22, 0.56, 0xff6a00, 0, 0.56, 0), cy(0.14, 0.11, 0.09, WHT, 0, 0.58, 0)];
    case 'grad': return [cy(0.27, 0.27, 0.12, DARK, 0, 0.31, 0), bx(0.56, 0.03, 0.56, DARK, 0, 0.38, 0, 0, PI / 4, 0), cy(0.01, 0.01, 0.24, GOLD, 0.25, 0.27, 0), sp(0.03, GOLD, 0.25, 0.15, 0)];
    case 'antlers': return [...[1, -1].flatMap((sx) => [cy(0.025, 0.03, 0.3, 0x7a5232, sx * 0.14, 0.38, 0, 0, 0, -sx * 0.4), cy(0.02, 0.025, 0.16, 0x7a5232, sx * 0.24, 0.48, 0, 0, 0, -sx * 1.1), cy(0.02, 0.025, 0.14, 0x7a5232, sx * 0.17, 0.53, 0, 0, 0, -sx * 0.1)])];
    case 'flowers': { const out = []; const cs = [0xff7ab6, 0xf2c230, 0xffffff, 0x8a4fd6, 0xe03a3a]; for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; out.push(sp(0.05, cs[i % 5], Math.cos(a) * 0.27, 0.24, Math.sin(a) * 0.27)); } out.push(to(0.27, 0.015, 0x34b04a, 0, 0.23, 0, PI / 2)); return out; }
  }
  return HAT2[s] ? HAT2[s](c) : [];
}
function faceAccParts(s) {
  const lens = (w, h, c, x, y = 0.03) => bx(w, h, 0.03, c, x, y, -0.27);
  switch (s) {
    case 'shades': return [lens(0.17, 0.09, DARK, 0.1), lens(0.17, 0.09, DARK, -0.1), bx(0.06, 0.02, 0.02, DARK, 0, 0.05, -0.27), bx(0.02, 0.02, 0.28, DARK, 0.27, 0.05, -0.13), bx(0.02, 0.02, 0.28, DARK, -0.27, 0.05, -0.13)];
    case 'aviators': return [lens(0.15, 0.11, 0x3b3020, 0.1, 0.02), lens(0.15, 0.11, 0x3b3020, -0.1, 0.02), bx(0.38, 0.015, 0.02, GOLD, 0, 0.075, -0.275), bx(0.02, 0.02, 0.28, GOLD, 0.27, 0.06, -0.13), bx(0.02, 0.02, 0.28, GOLD, -0.27, 0.06, -0.13)];
    case 'nerd': return [...[0.1, -0.1].flatMap((x) => [bx(0.15, 0.025, 0.03, DARK, x, 0.09, -0.27), bx(0.15, 0.025, 0.03, DARK, x, -0.02, -0.27), bx(0.025, 0.11, 0.03, DARK, x + 0.065, 0.035, -0.27), bx(0.025, 0.11, 0.03, DARK, x - 0.065, 0.035, -0.27)]), bx(0.27, 0.02, 0.02, DARK, 0, 0.07, -0.13, 0, PI / 2, 0)];
    case '3d': return [bx(0.44, 0.13, 0.025, WHT, 0, 0.03, -0.265), lens(0.15, 0.08, 0xe02020, 0.1), lens(0.15, 0.08, 0x2f9be0, -0.1)];
    case 'goggles': return [cy(0.27, 0.27, 0.07, DARK, 0, 0.05, 0, 0, 0, 0, 20), cy(0.07, 0.07, 0.05, 0xff8a1a, 0.1, 0.05, -0.27, PI / 2), cy(0.07, 0.07, 0.05, 0xff8a1a, -0.1, 0.05, -0.27, PI / 2)];
    case 'eyepatch': return [bx(0.13, 0.12, 0.03, DARK, -0.1, 0.04, -0.265), cy(0.262, 0.262, 0.02, DARK, 0, 0.06, 0, 0.25, 0, 0, 20)];
    case 'bandana': return [bx(0.54, 0.2, 0.04, 0xd02020, 0, -0.12, -0.265), cone(0.12, 0.12, 0xd02020, 0, -0.27, -0.265, PI, 0, 0, 3)];
    case 'gasmask': return [bx(0.4, 0.3, 0.06, DARK, 0, -0.07, -0.27), cy(0.07, 0.08, 0.12, 0x4a5a3a, 0, -0.12, -0.34, PI / 2), cy(0.05, 0.05, 0.08, 0x4a5a3a, 0.16, -0.14, -0.3, PI / 2, 0, -0.6), cy(0.05, 0.05, 0.08, 0x4a5a3a, -0.16, -0.14, -0.3, PI / 2, 0, 0.6), lens(0.11, 0.08, 0x8fd0f0, 0.1, 0.05), lens(0.11, 0.08, 0x8fd0f0, -0.1, 0.05)];
    case 'mustache': return [bx(0.12, 0.04, 0.03, 0x4a2a14, 0.06, -0.06, -0.265, 0, 0, -0.25), bx(0.12, 0.04, 0.03, 0x4a2a14, -0.06, -0.06, -0.265, 0, 0, 0.25)];
    case 'clown': return [sp(0.065, 0xe02020, 0, -0.01, -0.29)];
    case 'visor': return [bx(0.54, 0.11, 0.05, 0x1a1a1a, 0, 0.04, -0.27), bx(0.48, 0.06, 0.01, 0x22e0ff, 0, 0.04, -0.3)];
    case 'monocle': return [to(0.06, 0.012, GOLD, 0.1, 0.04, -0.27), cy(0.004, 0.004, 0.3, GOLD, 0.15, -0.12, -0.26)];
  }
  return [];
}
function torsoParts(s, c = 0xe03a3a) {
  switch (s) {
    case 'scarf': return [bx(0.62, 0.12, 0.46, c, 0, 0.42, 0), bx(0.12, 0.38, 0.04, c, 0.15, 0.2, -0.22, 0.1, 0, 0.06)];
    case 'bowtie': return [cone(0.07, 0.11, c, 0.06, 0.33, -0.22, 0, 0, PI / 2, 3), cone(0.07, 0.11, c, -0.06, 0.33, -0.22, 0, 0, -PI / 2, 3), bx(0.04, 0.05, 0.03, c, 0, 0.33, -0.22)];
    case 'chain': return [part(new THREE.TorusGeometry(0.22, 0.018, 6, 24), GOLD, 0, 0.36, -0.06, PI / 2 - 0.5, 0, 0, 1, 1, 1), sp(0.05, GOLD, 0, 0.22, -0.22, 1, 1, 0.5)];
    case 'medal': return [bx(0.05, 0.25, 0.02, 0x2f7fe0, 0.06, 0.3, -0.21, 0, 0, 0.3), bx(0.05, 0.25, 0.02, 0xe03a3a, -0.06, 0.3, -0.21, 0, 0, -0.3), cy(0.07, 0.07, 0.02, GOLD, 0, 0.14, -0.22, PI / 2)];
    case 'backpack': return [bx(0.56, 0.56, 0.22, c, 0, 0.02, 0.31), bx(0.4, 0.2, 0.06, new THREE.Color(c).offsetHSL(0, 0, -0.15).getHex(), 0, -0.1, 0.44), bx(0.06, 0.62, 0.03, DARK, 0.2, 0.05, -0.215), bx(0.06, 0.62, 0.03, DARK, -0.2, 0.05, -0.215)];
    case 'cape': return [bx(0.78, 1.15, 0.03, c, 0, -0.2, 0.25, -0.12), bx(0.8, 0.08, 0.06, GOLD, 0, 0.38, 0.22)];
    case 'angel': return [1, -1].flatMap((sx) => [0, 1, 2, 3].map((i) => bx(0.5 - i * 0.08, 0.14, 0.05, WHT, sx * (0.32 + i * 0.05), 0.25 - i * 0.14, 0.3, 0, 0, sx * (0.5 - i * 0.15))));
    case 'bat': return [1, -1].flatMap((sx) => [bx(0.6, 0.06, 0.04, 0x2a1a3a, sx * 0.4, 0.3, 0.3, 0, 0, sx * 0.45), cone(0.3, 0.5, 0x3a2050, sx * 0.42, 0.05, 0.3, 0, 0, sx * 0.4, 3)]);
    case 'dragon': return [1, -1].flatMap((sx) => [bx(0.85, 0.07, 0.05, 0x1f6b3a, sx * 0.55, 0.42, 0.32, 0, 0, sx * 0.55), cone(0.45, 0.8, 0x2f8a4a, sx * 0.55, 0.05, 0.32, 0, 0, sx * 0.35, 3), cone(0.04, 0.12, WHT, sx * 0.9, 0.7, 0.32, 0, 0, sx * -0.4, 4)]);
    case 'butterfly': return [1, -1].flatMap((sx) => [part(new THREE.CircleGeometry(0.3, 12), 0xff7ab6, sx * 0.3, 0.2, 0.25, 0, 0, 0, 1, 1.2, 1), part(new THREE.CircleGeometry(0.2, 10), 0x5fb2ff, sx * 0.26, -0.2, 0.25)]);
    case 'jetpack': return [cy(0.12, 0.12, 0.6, SILV, 0.14, 0, 0.32), cy(0.12, 0.12, 0.6, SILV, -0.14, 0, 0.32), cone(0.12, 0.16, 0xe03a3a, 0.14, 0.38, 0.32), cone(0.12, 0.16, 0xe03a3a, -0.14, 0.38, 0.32), cy(0.07, 0.1, 0.1, DARK, 0.14, -0.35, 0.32), cy(0.07, 0.1, 0.1, DARK, -0.14, -0.35, 0.32)];
    case 'nemesis': { const a = 0x2a2240, b = 0x17121f, v = 0xa24bff, w = 0xd7a4ff, out = []; // spiked shoulders and seven strips of torn cloak
      for (const s of [1, -1]) out.push(rb(0.44, 0.16, 0.5, a, s * 0.56, 0.42, 0, 0, 0, s * -0.22, 0.06), rb(0.36, 0.1, 0.42, 0x4a3d6b, s * 0.58, 0.5, 0, 0, 0, s * -0.22, 0.04), cone(0.07, 0.24, b, s * 0.68, 0.6, 0.1, 0, 0, s * -0.5, 6), cone(0.06, 0.18, b, s * 0.6, 0.6, -0.12, 0, 0, s * -0.3, 6));
      for (let i = 0; i < 7; i++) { const x = -0.33 + i * 0.11, L = [0.92, 1.08, 0.96, 1.16, 1.0, 1.1, 0.9][i]; out.push(rb(0.115, L, 0.035, i % 2 ? b : a, x * 1.12, 0.38 - L / 2, 0.29 + L * 0.1, -0.2, 0, x * -0.14, 0.012), rb(0.1, 0.1, 0.037, 0x6a35b8, x * 1.12 + x * 0.12, 0.43 - L, 0.29 + L * 0.195, -0.2, 0, x * -0.14, 0.012), cone(0.05, 0.13, i % 2 ? v : w, x * 1.27, 0.33 - L, 0.3 + L * 0.21, PI - 0.2, 0, 0, 4)); }
      return out; }
    case 'reaperscythe': { const st = 0xc9ced6, wd = 0x2b211a, sh = new THREE.Shape();
      // a crescent blade: outer curve and a tighter inner curve meeting at a point
      sh.absarc(0, 0, 0.5, 0, PI * 0.62, false); sh.absarc(0.04, -0.06, 0.4, PI * 0.6, 0.12, true); sh.lineTo(0.5, 0);
      const bl = new THREE.ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: false, curveSegments: 10 });
      const tx = -0.43, ty = 1.12;
      return [cy(0.028, 0.028, 1.75, wd, 0.05, 0.35, 0.3, 0, 0, 0.55), cy(0.036, 0.036, 0.2, 0x111111, 0.3, -0.03, 0.3, 0, 0, 0.55), cy(0.036, 0.036, 0.16, 0x111111, -0.06, 0.55, 0.3, 0, 0, 0.55),
        cy(0.045, 0.045, 0.07, SILV, tx + 0.02, ty - 0.04, 0.3, 0, 0, 0.55), bx(0.05, 0.05, 0.16, SILV, tx, ty, 0.37), part(bl, st, tx - 0.5 * Math.cos(PI * 0.62), ty - 0.5 * Math.sin(PI * 0.62), 0.43)]; }
    case 'sword': return [bx(0.06, 1.0, 0.02, 0xdfe5ec, 0, 0.05, 0.24, 0, 0, 0.7), bx(0.2, 0.04, 0.05, GOLD, -0.23, -0.2, 0.25, 0, 0, 0.7), bx(0.05, 0.22, 0.05, 0x1a1a1a, -0.31, -0.3, 0.25, 0, 0, 0.7)];
    case 'guitar': return [cy(0.22, 0.22, 0.08, 0xc0392b, 0.05, -0.18, 0.28, PI / 2), cy(0.16, 0.16, 0.08, 0xc0392b, 0.15, 0.04, 0.28, PI / 2), bx(0.06, 0.6, 0.03, 0x6b3f22, 0.3, 0.38, 0.29, 0, 0, -0.45), cy(0.05, 0.05, 0.09, DARK, 0.05, -0.18, 0.28, PI / 2)];
    case 'quiver': return [cy(0.1, 0.1, 0.6, 0x7a4f2a, 0.12, 0.05, 0.3, 0, 0, -0.4), ...[0, 1, 2].map((i) => cy(0.01, 0.01, 0.3, 0xdddddd, 0.24 + i * 0.03, 0.42, 0.3 - i * 0.03, 0, 0, -0.4)), ...[0, 1, 2].map((i) => cone(0.03, 0.08, 0xe03a3a, 0.3 + i * 0.03, 0.56, 0.3 - i * 0.03, 0, 0, -0.4, 4))];
    case 'shield': return [cy(0.36, 0.36, 0.05, 0x8a5a33, 0, 0, 0.27, PI / 2), cy(0.3, 0.3, 0.06, 0xb0b8c4, 0, 0, 0.27, PI / 2), cy(0.08, 0.08, 0.08, GOLD, 0, 0, 0.3, PI / 2)];
    case 'foxtail': return [cone(0.13, 0.6, 0xf27a1d, 0, -0.45, 0.4, -2.2), sp(0.08, WHT, 0, -0.62, 0.62)];
  }
  return NECK2[s] ? NECK2[s](c) : [];
}
const accMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1 });
const hairMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
const accCache = {};
// returns { mesh, slot: 'head'|'torso', glow? }
const glowTex = {};
const radTex = (key, stops) => (glowTex[key] ||= (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 1, 32, 32, 32);
  for (const [o, col] of stops) r.addColorStop(o, col);
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
})());
// Shadow Eye: dark smoke behind each eye, a violet glow that breathes, and a slow spinning ring of light
function shadowEyeMesh(color) {
  const k = new THREE.Color(color), rgb = `${(k.r * 255) | 0},${(k.g * 255) | 0},${(k.b * 255) | 0}`;
  const smoke = new THREE.MeshBasicMaterial({ map: radTex('smoke', [[0, 'rgba(0,0,0,0.92)'], [0.45, 'rgba(8,0,16,0.6)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const glow = new THREE.MeshBasicMaterial({ map: radTex('sg' + color, [[0, `rgba(${rgb},1)`], [0.3, `rgba(${rgb},0.55)`], [1, `rgba(${rgb},0)`]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const ringT = radTex('sr' + color, [[0, 'rgba(0,0,0,0)'], [0.62, 'rgba(0,0,0,0)'], [0.72, `rgba(${rgb},0.9)`], [0.82, 'rgba(255,255,255,0.5)'], [0.9, `rgba(${rgb},0.3)`], [1, 'rgba(0,0,0,0)']]);
  const ringM = new THREE.MeshBasicMaterial({ map: ringT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const g = new THREE.Group();
  for (const x of [-0.062, 0.062]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), smoke); s.position.set(x, 0.048, -0.2625); s.userData.fx = true; g.add(s);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), glow); gl.position.set(x, 0.048, -0.264); gl.userData.fx = true; g.add(gl);
    const rg = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15), ringM); rg.position.set(x, 0.048, -0.265); rg.userData.fx = true; g.add(rg);
    const ph = x > 0 ? 1.3 : 0;
    gl.onBeforeRender = () => { const t = performance.now() / 1000, p = 0.85 + 0.3 * Math.sin(t * 3 + ph); gl.scale.set(p, p, 1); };
    rg.onBeforeRender = () => { const t = performance.now() / 1000; rg.rotation.z = (x > 0 ? 1 : -1) * t * 1.6; const p = 1 + 0.12 * Math.sin(t * 2 + ph); rg.scale.set(p, p * 0.85, 1); };
    s.onBeforeRender = () => { const t = performance.now() / 1000; s.rotation.z = t * 0.5; const p = 1 + 0.1 * Math.sin(t * 1.4 + ph); s.scale.set(p, p, 1); };
  }
  g.userData.eyeGlow = true;
  return g;
}
function eyeGlowMesh(color) {
  const t = (glowTex[color] ||= (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    const k = new THREE.Color(color); const rgb = `${(k.r * 255) | 0},${(k.g * 255) | 0},${(k.b * 255) | 0}`;
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, `rgba(${rgb},0.95)`); r.addColorStop(0.5, `rgba(${rgb},0.35)`); r.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
  })());
  const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), geo = new THREE.PlaneGeometry(0.16, 0.16), g = new THREE.Group();
  for (const x of [-0.062, 0.062]) { const m = new THREE.Mesh(geo, mat); m.position.set(x, 0.048, -0.262); m.userData.fx = true; g.add(m); }
  g.userData.eyeGlow = true;
  return g;
}

// pets float beside the shoulder. Front is -z, about 0.45 across
function petParts(s) {
  const eye = (x, y, z, r = 0.028) => [sp(r, DARK, x, y, z), sp(r * 0.35, WHT, x - r * 0.3, y + r * 0.35, z - r * 0.7)];
  const face2 = (y, z, dx = 0.055) => [...eye(dx, y, z), ...eye(-dx, y, z)];
  const quad = (c, b, ear) => [sp(0.15, c, 0, -0.04, 0.05, 1.05, 0.85, 1.25), sp(0.1, b, 0, -0.07, -0.03, 1, 0.7, 1), sp(0.13, c, 0, 0.13, -0.11), sp(0.06, b, 0, 0.09, -0.22, 1.2, 0.8, 0.8), sp(0.018, DARK, 0, 0.12, -0.26),
    ...face2(0.16, -0.225), ...[[0.08, -0.04], [-0.08, -0.04], [0.08, 0.15], [-0.08, 0.15]].map(([x, z]) => cy(0.035, 0.035, 0.1, c, x, -0.15, z)), ...ear];
  switch (s) {
    case 'cat': { const c = 0xf0a24a; return [...quad(c, 0xfff1df, [cone(0.05, 0.09, c, 0.07, 0.25, -0.1, 0, 0, -0.3, 4), cone(0.05, 0.09, c, -0.07, 0.25, -0.1, 0, 0, 0.3, 4)]), cy(0.022, 0.018, 0.26, c, 0, 0.05, 0.22, -0.7), bx(0.16, 0.025, 0.012, 0xc77a2a, 0, 0.2, -0.235)]; }
    case 'pup': { const c = 0xc98a4b, e = 0x6b4426; return [...quad(c, 0xf3e2c8, [bx(0.05, 0.12, 0.08, e, 0.12, 0.12, -0.1, 0, 0, 0.3), bx(0.05, 0.12, 0.08, e, -0.12, 0.12, -0.1, 0, 0, -0.3)]), cy(0.025, 0.02, 0.16, c, 0, 0.06, 0.2, -0.9), bx(0.2, 0.035, 0.2, 0xd62828, 0, 0.03, -0.1)]; }
    case 'bunny': return [sp(0.15, WHT, 0, -0.02, 0.03, 1, 0.95, 1.1), sp(0.12, WHT, 0, 0.14, -0.08), bx(0.05, 0.2, 0.03, WHT, 0.05, 0.32, -0.06, 0, 0, -0.12), bx(0.05, 0.2, 0.03, WHT, -0.05, 0.32, -0.06, 0, 0, 0.12),
      bx(0.025, 0.14, 0.01, 0xffb3c6, 0.05, 0.31, -0.08, 0, 0, -0.12), bx(0.025, 0.14, 0.01, 0xffb3c6, -0.05, 0.31, -0.08, 0, 0, 0.12), sp(0.02, 0xff8fb0, 0, 0.12, -0.2), ...face2(0.16, -0.18, 0.05), sp(0.05, WHT, 0, -0.02, 0.18)];
    case 'penguin': return [sp(0.16, DARK, 0, 0, 0, 1, 1.2, 1), sp(0.12, WHT, 0, -0.02, -0.06, 1, 1.15, 0.8), sp(0.07, WHT, 0, 0.12, -0.11, 1.4, 1, 0.8), ...face2(0.14, -0.16, 0.045), cone(0.03, 0.07, 0xffa21f, 0, 0.1, -0.2, -PI / 2),
      bx(0.04, 0.16, 0.08, DARK, 0.16, -0.02, 0, 0, 0, 0.35), bx(0.04, 0.16, 0.08, DARK, -0.16, -0.02, 0, 0, 0, -0.35), bx(0.06, 0.02, 0.09, 0xffa21f, 0.05, -0.2, -0.04), bx(0.06, 0.02, 0.09, 0xffa21f, -0.05, -0.2, -0.04)];
    case 'fox': { const c = 0xff7a2a; return [...quad(c, WHT, [cone(0.055, 0.12, c, 0.075, 0.27, -0.1, 0, 0, -0.25, 4), cone(0.055, 0.12, c, -0.075, 0.27, -0.1, 0, 0, 0.25, 4)]), sp(0.08, c, 0, 0.03, 0.28, 0.8, 0.8, 1.8), sp(0.05, WHT, 0, 0.04, 0.4)]; }
    case 'owl': { const c = 0x7a5a3e; return [sp(0.16, c, 0, 0, 0, 1, 1.15, 0.95), sp(0.11, 0xd8c19a, 0, -0.03, -0.08, 1, 1.1, 0.7), to(0.05, 0.014, 0xf2c230, 0.06, 0.09, -0.14), to(0.05, 0.014, 0xf2c230, -0.06, 0.09, -0.14),
      ...face2(0.09, -0.15, 0.06), cone(0.025, 0.06, 0xf2c230, 0, 0.03, -0.16, -PI / 2), cone(0.035, 0.08, c, 0.1, 0.2, -0.02, 0, 0, -0.4, 4), cone(0.035, 0.08, c, -0.1, 0.2, -0.02, 0, 0, 0.4, 4), bx(0.04, 0.18, 0.12, 0x5a4230, 0.16, -0.01, 0.02, 0, 0, 0.25), bx(0.04, 0.18, 0.12, 0x5a4230, -0.16, -0.01, 0.02, 0, 0, -0.25)]; }
    case 'bee': return [sp(0.15, 0xf2c230, 0, 0, 0.02, 1, 0.95, 1.2), bx(0.3, 0.29, 0.045, DARK, 0, 0, 0.04), bx(0.3, 0.28, 0.045, DARK, 0, 0, 0.13), ...face2(0.04, -0.15, 0.05), bx(0.16, 0.02, 0.1, 0xdff3ff, 0.12, 0.15, 0.03, 0, 0, 0.5), bx(0.16, 0.02, 0.1, 0xdff3ff, -0.12, 0.15, 0.03, 0, 0, -0.5), cone(0.02, 0.06, DARK, 0, 0, 0.21, PI / 2), cy(0.008, 0.008, 0.1, DARK, 0.04, 0.17, -0.08, 0.4), cy(0.008, 0.008, 0.1, DARK, -0.04, 0.17, -0.08, 0.4), sp(0.018, DARK, 0.05, 0.22, -0.1), sp(0.018, DARK, -0.05, 0.22, -0.1)];
    case 'slime': return [sp(0.17, 0x5fdc7a, 0, -0.04, 0, 1.1, 0.8, 1.1), sp(0.06, 0x9cf5b0, 0.06, 0.04, -0.07), ...face2(0.0, -0.17, 0.05), bx(0.05, 0.015, 0.01, DARK, 0, -0.06, -0.185)];
    case 'ghost': return [sp(0.15, 0xf2f4f8, 0, 0.04, 0, 1, 1.1, 1), cy(0.15, 0.15, 0.14, 0xf2f4f8, 0, -0.08, 0, 0, 0, 0, 14), ...[0, 1, 2, 3, 4, 5].map((i) => cone(0.05, 0.08, 0xf2f4f8, Math.cos((i / 6) * PI * 2) * 0.11, -0.19, Math.sin((i / 6) * PI * 2) * 0.11, PI)),
      sp(0.03, DARK, 0.05, 0.07, -0.14, 0.8, 1.3, 0.5), sp(0.03, DARK, -0.05, 0.07, -0.14, 0.8, 1.3, 0.5), sp(0.022, DARK, 0, -0.01, -0.145, 1, 1.2, 0.5)];
    case 'drone': return [bx(0.24, 0.08, 0.24, 0x2a2f3a, 0, 0, 0), bx(0.12, 0.05, 0.02, 0x22e0ff, 0, 0, -0.125), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([x, z]) => [bx(0.2, 0.025, 0.03, SILV, x * 0.13, 0.02, z * 0.13, 0, x * z * PI / 4), cy(0.075, 0.075, 0.012, 0x9aa3b0, x * 0.2, 0.06, z * 0.2), cy(0.015, 0.015, 0.05, DARK, x * 0.2, 0.035, z * 0.2)])];
    case 'dragon': { const c = 0x3fbf6a, b = 0xf3d98a; return [sp(0.14, c, 0, -0.02, 0.04, 1, 0.9, 1.2), sp(0.08, b, 0, -0.05, -0.05, 1, 0.9, 0.8), sp(0.11, c, 0, 0.14, -0.09), sp(0.06, c, 0, 0.11, -0.19, 1, 0.8, 1.1), ...face2(0.18, -0.18, 0.05),
      cone(0.025, 0.09, b, 0.05, 0.27, -0.06, -0.3, 0, -0.2), cone(0.025, 0.09, b, -0.05, 0.27, -0.06, -0.3, 0, 0.2), ...[1, -1].map((x) => cone(0.13, 0.03, 0x2a8a4a, x * 0.17, 0.08, 0.06, 0, 0, x * -1.2, 3)), cone(0.035, 0.22, c, 0, -0.04, 0.24, 1.9), ...[0, 1, 2].map((i) => cone(0.02, 0.05, b, 0, 0.12 - i * 0.03, 0.03 + i * 0.07, -0.4))]; }
    case 'unicorn': { const c = 0xfbf6ff; return [...quad(c, 0xf3e8ff, [cone(0.022, 0.14, GOLD, 0, 0.3, -0.16, -0.4, 0, 0, 8), cone(0.04, 0.07, c, 0.07, 0.24, -0.06, 0, 0, -0.3, 4), cone(0.04, 0.07, c, -0.07, 0.24, -0.06, 0, 0, 0.3, 4)]),
      ...[0xff8fc4, 0xb07bff, 0x7cd4ff].map((m, i) => bx(0.03, 0.06, 0.08, m, 0, 0.24 - i * 0.05, -0.02 + i * 0.05)), cy(0.03, 0.01, 0.18, 0xb07bff, 0, 0.0, 0.22, -0.9)]; }
    case 'phoenix': { const c = 0xff5a1f; return [sp(0.13, c, 0, 0, 0.03, 1, 1, 1.15), sp(0.1, c, 0, 0.14, -0.08), ...face2(0.17, -0.165, 0.045), cone(0.028, 0.07, GOLD, 0, 0.13, -0.2, -PI / 2), ...[0, 1, 2].map((i) => cone(0.02, 0.09, GOLD, (i - 1) * 0.04, 0.27, -0.06, -0.2, 0, (1 - i) * 0.35)),
      ...[1, -1].map((x) => cone(0.14, 0.03, 0xffb21f, x * 0.17, 0.08, 0.05, 0, 0, x * -1.1, 3)), ...[0, 1, 2].map((i) => cone(0.04, 0.24, i === 1 ? GOLD : 0xff8a1a, (i - 1) * 0.06, -0.06, 0.22, 1.85 + (i - 1) * 0.05))]; }
    case 'crownling': return [cy(0.15, 0.15, 0.16, GOLD, 0, 0, 0, 0, 0, 0, 10), ...[0, 1, 2, 3, 4].map((i) => cone(0.045, 0.12, GOLD, Math.cos((i / 5) * PI * 2) * 0.12, 0.13, Math.sin((i / 5) * PI * 2) * 0.12)), ...[0, 1, 2, 3, 4].map((i) => sp(0.022, [0xe03a3a, 0x2f7fe0, 0x3fbf6a, 0xb07bff, 0xe03a3a][i], Math.cos((i / 5) * PI * 2 + 0.6) * 0.152, 0.0, Math.sin((i / 5) * PI * 2 + 0.6) * 0.152)), ...face2(0.02, -0.165, 0.05)];
  }
  return [];
}
export function buildAccessory(id) {
  const it = AV_BY_ID[id];
  if (!it) return null;
  if (it.wd) return clothParts(it);
  if (it.hk) return newHair(it);
  const tk = trinket(it); if (tk) return tk;
  let parts = [], slot = 'head';
  if (it.cat === 'hair') parts = hairParts(it.style, it.color);
  else if (it.cat === 'hat') parts = hatParts(it.style, it.color);
  else if (it.cat === 'faceAcc') parts = faceAccParts(it.style);
  else if (it.cat === 'neck' || it.cat === 'back') { parts = torsoParts(it.style, it.color); slot = 'torso'; }
  else if (it.cat === 'pet') { parts = petParts(it.style); slot = 'pet'; }
  if (it.style === 'adhat') return { mesh: adHat(), slot };
  if (it.style === 'adshades') return { mesh: adShades(), slot };
  if (it.cat === 'eyeGlow') return { mesh: it.shadow ? shadowEyeMesh(it.color) : eyeGlowMesh(it.color), slot: 'head', glow: true };
  if (!parts.length && it.style !== 'halo') return null;
  const g = new THREE.Group();
  if (parts.length) {
    if (!accCache[id]) accCache[id] = mergeGeometries(parts);
    const mesh = new THREE.Mesh(accCache[id], it.cat === 'hair' ? hairMat : accMat);
    mesh.castShadow = true;
    g.add(mesh);
  }
  if (it.style === 'halo' || it.style === 'visor') {
    const glow = new THREE.Mesh(it.style === 'halo' ? new THREE.TorusGeometry(0.22, 0.025, 8, 24) : new THREE.BoxGeometry(0.48, 0.06, 0.012), new THREE.MeshBasicMaterial({ color: it.style === 'halo' ? 0xfff27a : 0x22e0ff }));
    if (it.style === 'halo') { glow.rotation.x = PI / 2; glow.position.y = 0.48; } else glow.position.set(0, 0.04, -0.302);
    g.add(glow);
  }
  return { mesh: g, slot };
}

// =====================================================================================
// resolve an equipped avatar into ready-to-use materials
// =====================================================================================
const matCache = {};
const M = (key, make) => (matCache[key] ||= make());
// what a player changed on top of the bundle they wear: { b: bundle id, <slot>: item id or 'none' }
export const mixOf = (av, bundle) => {
  const m = av && av.mix, o = {};
  if (bundle && bundle.id && bundle.id !== 'o_default' && m && typeof m === 'object' && m.b === bundle.id) for (const s of AV_SLOTS) if (typeof m[s] === 'string' && (m[s] === 'none' || (AV_BY_ID[m[s]] && AV_BY_ID[m[s]].cat === s))) o[s] = m[s];
  return o;
};
function wearable(a) {
  const sh = AV_BY_ID[a.shirt] || AV_BY_ID.s_plain_blue, pa = AV_BY_ID[a.pants] || AV_BY_ID.p_plain_black, ad = sh.style === 'adhoodie', o = {};
  if (sh.wd) { const w = shirtLook(sh); Object.assign(o, w, { decalMat: null, backMat: null, fpMat: sleeveCloth(sh) }); if (hasParts(sh)) o.partS = sh.id; }
  else {
    const dt = ad ? adPrint(false) : M('d:' + sh.id, () => { const t = decal(sh.style, sh.color); return t ? new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }) : 'none'; }), img = ad ? null : M('si:' + sh.id, () => pattern(sh.style, sh.color).image);
    Object.assign(o, { shirtMat: ad ? adCloth.torso() : oldCloth(sh.id, img, 'torso'), decalMat: dt === 'none' ? null : dt, bareArms: SKIN_ARMS.has(sh.style), backMat: ad ? adPrint(true) : null, sleeve: ad, armMat: ad ? adCloth.sleeve() : SKIN_ARMS.has(sh.style) ? null : oldCloth(sh.id, img, 'sleeve') });
  }
  if (pa.wd) { Object.assign(o, pantsLook(pa)); if (hasParts(pa)) o.partP = pa.id; }
  else o.pantsMat = pa.id === 'p_ad' ? adCloth.pants() : oldCloth(pa.id, M('pi:' + pa.id, () => pattern(pa.style === 'camo' ? 'camoP' : pa.style === 'checker' ? 'checkerP' : pa.style, pa.color).image), 'pants');
  return o;
}
const cloth1 = (color, o, kind) => (o.metal || o.glow ? solid(color, o) : plainCloth(color, kind));
export function resolveAvatar(av, bundle) {
  // a full-look bundle: its own hair, hat and clothes, worn like a normal avatar. av.mix holds the
  // parts the player swapped on top of a bundle (another shirt, Headless, a new hat ...)
  const mix = mixOf(av, bundle), own = av || {};
  const a = bundle && bundle.look ? { ...AV_DEFAULT, pet: own.pet || 'none', anim: own.anim || AV_DEFAULT.anim, leg: own.leg || 'none', legL: own.legL || 'none', ...bundle.look, ...mix } : { ...AV_DEFAULT, ...own, ...mix }, ex = bundle && bundle.look ? { aura: bundle.aura, scale: bundle.scale, block: !!bundle.block } : {};
  if (bundle && bundle.look) bundle = null;
  const skinIt = AV_BY_ID[a.skin] || AV_BY_ID.sk_0, old = !!(bundle && bundle.id && bundle.id !== 'o_default'), o = old ? { metal: bundle.metal, glow: bundle.glow } : {}, c = wearable(a);
  const out = { acc: [], ...ex, block: true }; // every avatar has the same clean block body
  out.skinColor = old && !mix.skin ? bundle.skin : skinIt.color; out.skinOpt = old && !mix.skin ? o : {};
  if (!old || mix.shirt) { out.shirtMat = c.shirtMat; out.decalMat = c.decalMat; out.backMat = c.backMat; out.sleeve = c.sleeve; out.wrapS = c.wrapS; const sk = solid(out.skinColor, out.skinOpt); out.armMat = c.bareArms ? sk : c.armMat; if (c.skinFore || c.bareArms) out.foreMat = sk; if (c.bareArms) out.wrapS = false, out.wrapT = c.wrapS; if (c.partS) out.acc.push(c.partS); out.fpMat = c.wrapS ? c.fpMat || sk : c.armMat || sk; }
  else { out.shirtMat = cloth1(bundle.shirt, o, 'torso'); out.armMat = solid(out.skinColor, out.skinOpt); }
  if (!old || mix.pants) { out.pantsMat = c.pantsMat; out.hipMat = c.hipMat; out.wrapP = c.wrapP; if (c.skinShin) out.shinMat = solid(out.skinColor, out.skinOpt); if (c.partP) out.acc.push(c.partP); }
  else out.pantsMat = cloth1(bundle.pants, o, 'pants');
  const fc = AV_BY_ID[a.face] || AV_BY_ID.f_smile, ey = AV_BY_ID[a.eyes], eg = AV_BY_ID[a.eyeGlow], col = eg ? eg.color : ey ? ey.color : null;
  out.faceMat = M('f:' + fc.id + ':' + (ey ? ey.id : '') + ':' + (eg ? eg.id : ''), () => {
    const t = faceTexture(fc.style, col, !!eg, !!(eg && eg.shadow));
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, ...(eg ? { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.6 } : {}) });
  });
  for (const s of ['hair', 'hat', 'faceAcc', 'neck', 'back', 'eyeGlow']) if (a[s] && a[s] !== 'none') out.acc.push(a[s]);
  // headless: no head, so nothing that sits on it either (only things that float stay)
  if ((AV_BY_ID[a.hat] || {}).headless) out.headless = true;
  if (a.hat === 'h_headless') { out.headless = true; out.acc = out.acc.filter((id) => { const it = AV_BY_ID[id], c = it && it.cat; return (it && it.floats) || (c !== 'hair' && c !== 'hat' && c !== 'faceAcc' && c !== 'eyeGlow'); }); }
  // shoes and pet
  const sh = AV_BY_ID[a.shoes];
  if (sh && sh.id === 'sh_ad') { out.shoeMat = M('sh:' + sh.id, () => new THREE.MeshStandardMaterial({ color: sh.color, roughness: 0.55 })); out.soleMat = solid(sh.sole); }
  else Object.assign(out, sh && sh.wd ? shoeLook(sh) : sh && sh.cat === 'shoes' ? oldShoe(sh) : noShoe());
  const pe = AV_BY_ID[a.pet];
  if (pe && pe.cat === 'pet') out.pet = pe.id;
  const an = AV_BY_ID[a.anim];
  if (an && an.cat === 'anim') out.anim = an.style;
  out.noR = a.leg === 'lg_right'; out.noL = a.legL === 'lg_left';
  // the knight helmet and the reaper hood replace hair
  if (a.hat === 'h_hood' || a.hat === 'h_nemesis') out.acc = out.acc.filter((id) => !id.startsWith('hr_'));
  if ((AV_BY_ID[a.hat] || {}).nohair) out.acc = out.acc.filter((id) => !id.startsWith('hr_'));
  if (a.hat === 'h_knight') out.acc = out.acc.filter((id) => !id.startsWith('hr_'));
  return out;
}
function solid(color, o = {}) {
  return M(`c:${color}:${o.metal ? 1 : 0}:${o.glow || 0}`, () => new THREE.MeshStandardMaterial({ color, roughness: o.metal ? 0.28 : 0.6, metalness: o.metal ? 0.7 : 0, emissive: o.glow || 0 }));
}
export function randomAvatar() {
  if (Math.random() < 0.9) return { ...LOOKS[(Math.random() * LOOKS.length) | 0].look };
  const pick = (cat, chance = 1) => {
    if (Math.random() > chance) return 'none';
    const l = AV_ITEMS.filter((i) => i.cat === cat && !i.ad);
    return l[(Math.random() * l.length) | 0].id;
  };
  return { skin: pick('skin'), face: pick('face'), hair: pick('hair', 0.75), hat: pick('hat', 0.4), faceAcc: pick('faceAcc', 0.3), neck: pick('neck', 0.2), back: pick('back', 0.3), shirt: pick('shirt'), pants: pick('pants') };
}
// small 2D thumbnails for flat items
export function drawFlatThumb(canvas, it) {
  const g = canvas.getContext('2d');
  canvas.width = canvas.height = 96;
  g.clearRect(0, 0, 96, 96);
  if (it.cat === 'skin') { g.fillStyle = hex(it.color); g.beginPath(); g.roundRect(18, 18, 60, 60, 14); g.fill(); return; }
  if (it.cat === 'eyes' || it.cat === 'eyeGlow') { g.fillStyle = '#f5cd30'; g.beginPath(); g.roundRect(10, 10, 76, 76, 16); g.fill(); if (it.shadow) { g.fillStyle = '#140a22'; g.beginPath(); g.roundRect(10, 10, 76, 76, 16); g.fill(); for (const x of [37, 59]) { const r = g.createRadialGradient(x, 40, 1, x, 40, 18); r.addColorStop(0, 'rgba(0,0,0,0.95)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(x - 18, 22, 36, 36); } }
    g.drawImage(faceTexture('smile', it.color, it.cat === 'eyeGlow', !!it.shadow).image, 10, 10, 76, 76);
    if (it.cat === 'eyeGlow') { g.globalCompositeOperation = 'lighter'; for (const x of [37, 59]) { const r = g.createRadialGradient(x, 40, 1, x, 40, 16); r.addColorStop(0, hex(it.color)); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(x - 16, 24, 32, 32); } g.globalCompositeOperation = 'source-over'; }
    return; }
  if (it.cat === 'anim') { g.fillStyle = it.tint; g.globalAlpha = 0.18; g.beginPath(); g.roundRect(6, 6, 84, 84, 18); g.fill(); g.globalAlpha = 1;
    const P = { ninja: [0.5, -0.9, 0.9, 1.2, -1.1, 6], robot: [0, -0.35, 0.35, 0.35, -0.35, 0], zombie: [0.35, 1.45, 1.45, 0.25, -0.25, 4], hero: [-0.1, 2.9, -0.3, 0.1, -0.1, -6], bubbly: [0, 2.4, -2.4, 0.5, -0.5, -10], levitate: [0, 0.5, -0.5, 0.2, 0.3, -14], stylish: [-0.15, 0.6, -0.4, 0.4, -0.3, 0], toon: [0, 2.6, -2.6, 0.9, -0.9, -8] }[it.style] || packThumb(it.style) || [0, 0, 0, 0, 0, 0];
    const [lean, aR, aL, lR, lL, dy] = P; g.save(); g.translate(48, 52 + dy); g.rotate(lean); g.strokeStyle = it.tint; g.lineCap = 'round'; g.lineWidth = 8;
    const limb = (x, y, a, l) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * l, y + Math.cos(a) * l); g.stroke(); };
    limb(7, -10, aR, 18); limb(-7, -10, aL, 18); limb(4, 8, lR, 20); limb(-4, 8, lL, 20);
    g.fillStyle = it.tint; g.beginPath(); g.roundRect(-10, -14, 20, 24, 4); g.fill(); g.beginPath(); g.roundRect(-8, -32, 16, 16, 5); g.fill(); g.restore();
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(14, 36 + i * 9); g.lineTo(24 - i * 3, 36 + i * 9); g.stroke(); } return; }
  if (it.cat === 'shoes') { const sh = (dx) => { g.fillStyle = hex(it.color); g.beginPath(); g.roundRect(dx + 6, it.style === 'hightop' ? 28 : 44, 26, 40, 8); g.roundRect(dx + 6, 52, 38, 22, 9); g.fill();
      if (it.glow) { g.save(); g.globalAlpha = 0.35; g.shadowColor = hex(it.glow); g.shadowBlur = 14; g.fill(); g.restore(); }
      g.fillStyle = hex(it.sole != null ? it.sole : 0xeeeeef); g.beginPath(); g.roundRect(dx + 4, 70, 42, 9, 4); g.fill(); g.fillStyle = 'rgba(255,255,255,0.55)'; for (let k = 0; k < 3; k++) g.fillRect(dx + 14, (it.style === 'hightop' ? 36 : 50) + k * 6, 12, 2); };
    sh(2); sh(46); return; }
  if (it.cat === 'face') { g.fillStyle = '#f5cd30'; g.beginPath(); g.roundRect(10, 10, 76, 76, 16); g.fill(); g.drawImage(faceTexture(it.style).image, 10, 10, 76, 76); return; }
  const tex = pattern(it.cat === 'pants' && it.style === 'camo' ? 'camoP' : it.style === 'adhoodie' ? 'plain' : it.style, it.color).image;
  g.save();
  g.beginPath();
  if (it.cat === 'shirt') { g.moveTo(26, 14); g.lineTo(70, 14); g.lineTo(90, 32); g.lineTo(78, 44); g.lineTo(70, 38); g.lineTo(70, 86); g.lineTo(26, 86); g.lineTo(26, 38); g.lineTo(18, 44); g.lineTo(6, 32); g.closePath(); }
  else { g.moveTo(24, 10); g.lineTo(72, 10); g.lineTo(76, 88); g.lineTo(52, 88); g.lineTo(48, 40); g.lineTo(44, 88); g.lineTo(20, 88); g.closePath(); }
  g.clip();
  g.drawImage(tex, 0, 0, 96, 96);
  if (it.style === 'adhoodie') { g.drawImage(adPrint(false).map.image, 22, 14, 52, 60); }
  else if (it.cat === 'shirt') { const d = decal(it.style, it.color); if (d) g.drawImage(d.image, 28, 16, 40, 40); }
  g.restore();
}
// for the fabric preview page
export const avTexture = (style, color, kind) => (kind === 'decal' ? decal(style, color) : pattern(style, color));
