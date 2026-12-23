// Turns the wardrobe into shop items, ready cloth and 3D parts for a figure.
import * as THREE from 'three';
import { SHIRTS, PANTS, SHOES } from './wardrobe.js';
import { clothMat, build, mov, foldTex, css } from './sew.js';
export const WARDROBE = []; const lists = { shirt: [SHIRTS, 's_x_'], pants: [PANTS, 'p_x_'], shoes: [SHOES, 'sh_x_'] };
for (const cat in lists) { const [L, pre] = lists[cat]; for (const k in L) for (const c in L[k].cols) WARDROBE.push({ id: pre + k + '_' + c.toLowerCase(), cat, name: `${c} ${L[k].n}`, price: L[k].p, keys: true, set: true, fresh: true, wd: k, col: c, fam: L[k].n, style: 'x', color: L[k].cols[c][0], c2: L[k].cols[c][1] || null }); }
const C = {}, keep = (k, f) => (C[k] ||= f()), Q = matchMedia('(pointer:coarse)').matches ? 0.67 : 1, px = (n) => Math.round(n * Q / 4) * 4;
// painted clothes are kept for the looks in use; the ones nobody looked at for a while give their memory back (they are painted again when needed)
const USED = new Map(), free = (l) => { for (const k in l) if (l[k] && l[k].isMaterial && l[k].map) { l[k].map.dispose(); l[k].dispose(); } };
const lru = (k, f) => { const l = USED.get(k) || f(); USED.delete(k); USED.set(k, l); if (USED.size > 70) { const o = USED.keys().next().value; free(USED.get(o)); USED.delete(o); } return l; };
export const forget = (id, worn = []) => { if (worn.includes(id)) return; const l = USED.get(id); if (l) { free(l); USED.delete(id); } };
const of = (it) => { const S = lists[it.cat][0][it.wd]; return [S, S.cols[it.col], S.art && S.art[it.col]]; };
const four = (w, f) => [0, 1, 2, 3].map((i) => ({ w, paint: (g) => f(g, i) }));
export const shirtLook = (it) => lru(it.id, () => { const [S, [a, b, c], art] = of(it); return { shirtMat: clothMat('torso', 'torso', [{ w: px(384), paint: (g) => S.front(g, a, b, c, art) }, { w: px(192), sx: 50, x0: 25, paint: (g) => S.side(g, a, b, c) }, { w: px(384), paint: (g) => S.back(g, a, b, c, art) }], px(384)), armMat: clothMat('arm', 'sleeve', four(px(176), (g, f) => S.arm(g, a, b, c, f)), px(320)), wrapS: true, skinFore: !!S.fore, bareArms: S.bare === 2 }; });
export const pantsLook = (it) => lru(it.id, () => { const [S, [a, b, c]] = of(it); return { pantsMat: clothMat('leg', 'pants', four(px(176), (g, f) => S.leg(g, a, b, c, f)), px(320)), hipMat: plainCloth(a, 'pants'), wrapP: true, skinShin: !!S.skinLo }; });
const shoeMat = (S, cols) => clothMat(null, null, four(128, (g, f) => S.paint(g, cols[0], cols[1], cols[2], f)), Math.max(56, Math.round(S.h * 420)), S.metal ? { rough: 0.35, metal: 0.4 } : { rough: 0.6 });
export const shoeLook = (it) => lru(it.id, () => { const [S, cols] = of(it); return { shoeMat: shoeMat(S, cols), shoeH: S.h }; });
// the older shoes get the same painted blocks
const OLD = { kicks: 'runner', hightop: 'court', gold: 'runner', neon: 'runner', lava: 'combat', ice: 'moon', cloud: 'runner', shadow: 'combat' };
export const oldShoe = (it) => keep('old' + it.id, () => { const S = SHOES[OLD[it.style] || 'runner'], m = shoeMat(S, [it.color, it.sole === 0xeeeeef || it.sole === 0x1d2026 || it.sole == null ? (it.color === 0xf2f2f2 ? 0x8f98a3 : 0xf3f1ea) : it.sole, 0xf3f1ea]); if (it.glow) { m.emissive.set(it.glow); m.emissiveIntensity = 0.35; } if (it.style === 'gold') { m.metalness = 0.6; m.roughness = 0.3; } return { shoeMat: m, shoeH: S.h }; });
export const noShoe = () => keep('noshoe', () => ({ shoeMat: shoeMat(SHOES.runner, [0x3a3d45, 0xf3f1ea, 0xf3f1ea]), shoeH: SHOES.runner.h }));
// one colour of cloth with real folds, and the older square pictures with real folds
export const plainCloth = (c, kind) => keep('pc' + c + kind, () => { const k = document.createElement('canvas'); k.width = k.height = 4; const g = k.getContext('2d'); g.fillStyle = css(c); g.fillRect(0, 0, 4, 4); return new THREE.MeshStandardMaterial({ ...foldTex(k, kind), roughness: 0.88 }); });
export const oldCloth = (key, img, kind) => keep('oc' + key + kind, () => new THREE.MeshStandardMaterial({ ...foldTex(img, kind), roughness: 0.88 }));
// 3D parts: on the chest, and on each half of an arm or leg (made for the right side, s = 1, and the left side, s = -1)
const K = { arm: { sx: 1.15, sz: 1.115 }, fore: { sx: 1.15, sz: 1.115 }, thigh: { sx: 1.075, sz: 1.04 }, shin: { sx: 1.136, sz: 1.11 } };
export function clothParts(it) {
  const [S, [a, b, c]] = of(it), leg = it.cat === 'pants', extra = [], names = leg ? ['thigh', 'shin'] : ['arm', 'fore'];
  [S.up, S.lo].forEach((f, i) => { if (f) for (const s of [1, -1]) { const m = build(it.id + names[i] + s, () => mov(K[names[i]], () => f(s, a, b, c))); if (m) extra.push({ at: names[i], side: s > 0 ? 0 : 1, mesh: m }); } });
  return { mesh: (S.parts && build(it.id, () => mov({ sx: 1.01, sz: 0.955 }, () => S.parts(a, b, c)))) || new THREE.Group(), slot: 'torso', extra };
}
export const hasParts = (it) => { const [S] = of(it); return !!(S.parts || S.up || S.lo); };
// the sleeve you see in first person: plain cloth in the colour of the sleeve
export const sleeveCloth = (it) => { const [S, k] = of(it); return S.bare === 2 || S.fore ? null : plainCloth(k[{ gilet: 1, letter: 1, vestknit: 1, layer: 2 }[it.wd] || 0], 'sleeve'); };
