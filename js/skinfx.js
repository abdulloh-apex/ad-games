// Special skins leave a trail when you run or swing: a ribbon of light and small sparks
import * as THREE from 'three';
import { sigFor } from './sigs.js';

const GOLD = { pal: [[1, 0.72, 0.12], [1, 0.9, 0.45], [1, 0.5, 0.3], [1, 0.97, 0.8], [1, 0.6, 0.05]], ribbon: [1, 0.6, 0.05], sparks: [0xffc21a, 0xffe27a, 0xff9d00], size: 0.065, grav: 1.2, tracer: 0xffd23f }, ICE = { pal: [[0.3, 0.75, 1], [0.75, 0.95, 1], [0.55, 0.55, 1], [0.35, 1, 0.95], [0.9, 0.98, 1]], ribbon: [0.16, 0.66, 1], sparks: [0xbfefff, 0xffffff, 0x6fd0ff], size: 0.07, grav: -0.25, tracer: 0x9fe8ff };
const FX = { royal: GOLD, keytana: GOLD, keythe: GOLD, ice: ICE, crystal: ICE, diamond: ICE, saber: { pal: [[0, 0.9, 1], [0.6, 1, 1], [0.2, 0.5, 1], [0.9, 1, 1]], ribbon: [0, 0.9, 1], sparks: [0x7ffcff], size: 0.04, grav: 0 } };
// theme lines: the Rare and better ones leave a trail of their own
Object.assign(FX, {
  toxic: { pal: [[0.35, 1, 0.1], [0.6, 1, 0.3], [0.2, 0.8, 0.1], [0.8, 1, 0.5]], ribbon: [0.3, 1, 0.1], sparks: [0x7aff3a, 0xc6ff7a, 0x3aff6a], size: 0.05, grav: 1.6, tracer: 0x7aff3a },
  circuit: { pal: [[0.1, 0.9, 1], [0.5, 1, 1], [0.1, 0.5, 1], [0.8, 1, 1]], ribbon: [0.1, 0.85, 1], sparks: [0x3af0ff, 0xffffff, 0x3a8aff], size: 0.035, grav: 0, tracer: 0x3af0ff },
  inferno: { pal: [[1, 0.35, 0.04], [1, 0.62, 0.15], [1, 0.15, 0.02], [1, 0.85, 0.4], [0.9, 0.25, 0.05]], ribbon: [1, 0.32, 0.04], sparks: [0xff6a1a, 0xffb347, 0xff2a00], size: 0.06, grav: -0.7, tracer: 0xff7a1a },
  aurora: { pal: [[0.2, 1, 0.8], [0.4, 0.6, 1], [1, 0.4, 0.85], [0.6, 1, 0.5], [0.3, 0.9, 1]], ribbon: [0.3, 1, 0.8], sparks: [0x6affd8, 0xff7ad8, 0x7a9aff], size: 0.05, grav: -0.2, tracer: 0x6affd8 },
  galaxy: { pal: [[0.55, 0.3, 1], [0.3, 0.45, 1], [1, 0.45, 0.9], [0.85, 0.8, 1], [0.4, 0.2, 0.9]], ribbon: [0.55, 0.3, 1], sparks: [0xffffff, 0xb08aff, 0x6ab0ff], size: 0.05, grav: 0, tracer: 0xb08aff },
});
// real skins with their own trail
const EMBER = { pal: [[1, 0.42, 0.06], [1, 0.7, 0.25], [1, 0.2, 0.03], [1, 0.88, 0.55]], ribbon: [1, 0.4, 0.05], sparks: [0xff7a1a, 0xffc04a, 0xff3a0a], size: 0.06, grav: -0.6, tracer: 0xff8a2a };
Object.assign(FX, {
  plasma: { pal: [[0.1, 0.9, 1], [0.6, 1, 1], [0.2, 0.6, 1], [0.9, 1, 1]], ribbon: [0.15, 0.9, 1], sparks: [0x3af0ff, 0xffffff], size: 0.045, grav: 0, tracer: 0x3af0ff },
  raygun: { pal: [[0.3, 1, 0.45], [0.7, 1, 0.6], [0.2, 0.85, 0.3]], ribbon: [0.3, 1, 0.45], sparks: [0x5aff7a, 0xd0ffd8], size: 0.045, grav: 0, tracer: 0x5aff7a },
  railgun: { pal: [[0.7, 0.3, 1], [0.45, 0.4, 1], [0.95, 0.7, 1], [0.6, 0.2, 0.95]], ribbon: [0.7, 0.3, 1], sparks: [0xb44cff, 0xffffff, 0x7a6aff], size: 0.05, grav: 0, tracer: 0xc06aff },
  dragonfang: EMBER, dragonblade: EMBER,
  dragonscythe: { pal: [[1, 0.15, 0.08], [1, 0.45, 0.1], [0.8, 0.05, 0.05], [1, 0.7, 0.3]], ribbon: [1, 0.15, 0.06], sparks: [0xff3a1a, 0xff9a3a, 0xffd07a], size: 0.07, grav: -0.5, tracer: 0xff4a2a },
  candycane: { pal: [[1, 0.15, 0.2], [1, 1, 1], [1, 0.3, 0.35], [1, 0.92, 0.92]], ribbon: [1, 0.2, 0.25], sparks: [0xffffff, 0xff3a4a], size: 0.05, grav: 0.8, tracer: 0xff4a5a },
  dragonbreath: { ...EMBER, size: 0.075, tracer: 0xff6a1a }, longshot: GOLD,
  nutcracker: { pal: [[1, 0.15, 0.15], [1, 0.82, 0.3], [1, 0.4, 0.2], [1, 0.95, 0.7]], ribbon: [1, 0.3, 0.2], sparks: [0xffd23f, 0xff3a3a, 0xffffff], size: 0.05, grav: 0.8, tracer: 0xffc04a },
  glass: ICE, snowball: { pal: [[0.85, 0.95, 1], [1, 1, 1], [0.6, 0.85, 1]], ribbon: [0.8, 0.93, 1], sparks: [0xffffff, 0xcfefff], size: 0.05, grav: 1.4, tracer: 0xffffff },
});
// the object skins: colours that belong to the thing itself. pal/ribbon = the trail, sparks = what flies off, tracer = the shot
const tint = (hex, o = {}) => { const c = hex.map((h) => [(h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]); return { pal: c, ribbon: c[0], sparks: hex.slice(0, 3), size: 0.05, grav: 0.3, tracer: hex[0], ...o }; };
Object.assign(FX, {
  foamblaster: tint([0xffe2b8, 0xd8904a, 0xffffff], { size: 0.045, grav: 2 }), plasma: { ...EMBER, size: 0.075 }, ribs: tint([0xff5a4a, 0xf2e8d0, 0xff8a6a]), storm: tint([0xffe04a, 0xfff6c0, 0x8ac8ff], { grav: 0, size: 0.04 }), pine: tint([0xff4a3a, 0x4fbf6a, 0xffd84a], { grav: 1.6 }),
  phantom: tint([0x9af0dc, 0xe0fff8, 0x5fb8b0], { grav: -0.6, size: 0.07 }), blunderbuss: tint([0x7ad86a, 0xf29ac0, 0xd8f0a0], { grav: 1.8 }), railgun: tint([0xffb14a, 0xfff0c8, 0x8a6aff], { grav: -0.2 }), nutcracker: tint([0xff4a3a, 0x5ae07a, 0xffffff], { grav: 1.2 }), longshot: tint([0x3ad0ff, 0xffd23f, 0xffffff], { grav: 0 }),
  jet: tint([0xffa04a, 0xffe0b0, 0xc8d8e8], { grav: -0.4, size: 0.07 }), grinder: EMBER, lantern: EMBER, gourd: EMBER, squid: tint([0xff9ab8, 0xffd0e0, 0xc85a88]), shark: { ...EMBER, size: 0.08 }, raven: tint([0x5a6ab8, 0x2a2e48, 0xaab8ff], { grav: 0.8, size: 0.07 }), icebow: ICE, slime: tint([0x8af04a, 0xc8ff9a, 0x4fb82a], { grav: 3 }), ketchup: tint([0xe0322a, 0xff7a6a, 0xffffff], { grav: 3.5 }), brain: tint([0xff9aaa, 0xffd0d8, 0xc85a78], { grav: 3 }),
  hacker: tint([0x3dff7a, 0xb8ffd0, 0x1a9a48], { grav: 1.2, size: 0.035 }), sharkblade: tint([0x9ad0ff, 0xffffff, 0x5a9ad0], { grav: 2 }), glitter: tint([0xff8ad0, 0xffd84a, 0x8ae0ff, 0xffffff], { grav: 1.4 }), gumball: tint([0xff5a5a, 0xffd23f, 0x5aa8ff, 0x7ae07a], { grav: 2.2, size: 0.06 }), magma: EMBER, volcano: EMBER, cyber: tint([0x36e0ff, 0xc8faff, 0xff8a3a], { grav: 0 }), bee: tint([0xffcf3a, 0xfff0b0, 0x4a3a1a]), moon: tint([0xe8e8ff, 0xfff0c0, 0x9ab8ff], { grav: 0 }),
  money: tint([0x7ad88a, 0xd8ffdc, 0xffd84a], { grav: 1.2, size: 0.07 }), electro: tint([0xffe04a, 0xfff8d0, 0x6ab8ff], { grav: 0, size: 0.04 }), demon: tint([0xff4a2a, 0xffb04a, 0x8a1420], { grav: -0.6 }), peppermint: tint([0xff5a5a, 0xffffff, 0xffc0c0], { grav: 1 }), candycane: tint([0xffe04a, 0xfffbe0, 0xffb82a], { grav: 0, size: 0.055 }), sheriff: tint([0xffd86a, 0xfff0c8, 0xd8a04a]), love: tint([0xff7aa0, 0xffd0dc, 0xff4a78], { grav: -0.3 }), skullshort: tint([0xff6a4a, 0xf0e6d0, 0xb8a888]),
  tnt: { ...EMBER, size: 0.07 }, popper: tint([0xff5a8a, 0xffd23f, 0x5ab0ff, 0x7ae07a], { grav: 1.6, size: 0.06 }), voidp: tint([0xb06aff, 0xe8d0ff, 0x6a3ad0], { grav: 0 }), singular: tint([0xfff0d0, 0xffb14a, 0xffffff], { grav: 0 }), pop: tint([0xff9aa8, 0xffe08a, 0xffffff], { grav: 1.6 }), bubble: tint([0xc8f0ff, 0xffffff, 0xffb0e0], { grav: -0.8, size: 0.08 }),
  dragonfang: tint([0xb8c8ff, 0xffffff, 0x7a7ae0], { grav: 0.2 }), dragonblade: tint([0xffa8c8, 0xffe0ec, 0xff6a9a], { grav: 0.7, size: 0.065 }), blossom: tint([0xffa8c8, 0xffe0ec, 0xff6a9a], { grav: 0.7, size: 0.07 }), dragonscythe: tint([0x9a4ad0, 0xd8a8ff, 0x4a1a78], { grav: -0.2, size: 0.065 }), viking: tint([0xff4a4a, 0xffffff, 0xff9a9a]), bearpaw: tint([0xe0e8f0, 0xffffff, 0xff5a5a], { grav: 0 }), trident: tint([0x4fe0d0, 0xd0fff8, 0xffd23f], { grav: 1.6 }), drill: tint([0xffc04a, 0xfff0c0, 0xc8d0d8], { grav: 2 }), buzz: tint([0xffa04a, 0xfff0c0, 0xd8dce0], { grav: 2 }), squeaky: tint([0xff6a5a, 0xffe04a, 0xffffff], { grav: 0.5 }), gavel: GOLD, door: tint([0xd8a05a, 0xf0d0a0, 0x8a5a30], { grav: 3 }), shuriken: tint([0xd0dcf0, 0xffffff, 0xff6a6a]),
});
export const STYLE = { silk: 0, crystal: 1, gold: 2, fire: 3, bolt: 4, petal: 5, smoke: 6 };
// the two luxury sets
const gemFx = { rifle: 0x2468ff, burst: 0x12c46c, shotgun: 0xf01436, sniper: 0x9340ff, energy: 0x26d8e6, rpg: 0xff9410, minigun: 0xf01436, bow: 0x12c46c, crossbow: 0x9340ff, pistol: 0x26d8e6, uzi: 0xff62a8, revolver: 0xf01436, shorty: 0xff9410, epistols: 0xc4ecff, exogun: 0x12c46c, knife: 0x12c46c, daggers: 0x9340ff, katana: 0x2468ff, scythe: 0xf01436, axe: 0xff9410, spear: 0x26d8e6, maul: 0xc4ecff, fists: 0xf01436, grenade: 0x2468ff, flashbang: 0xc4ecff };
export const GEM_FX = {}; for (const k in gemFx) { const h = gemFx[k], c = new THREE.Color(h), w = c.clone().lerp(new THREE.Color(0xffffff), 0.28), d = c.clone().multiplyScalar(0.6); GEM_FX[k] = { ...tint([h, w.getHex(), h, d.getHex()]), ribbon: [c.r, c.g, c.b], style: STYLE.crystal, size: 0.055, grav: 1.1, tracer: w.getHex() }; }
FX.gem = GEM_FX.katana;
for (const [st, ks] of [[STYLE.gold, 'royal keytana keythe gavel sheriff longshot'], [STYLE.crystal, 'ice crystal diamond glass icebow snow'], [STYLE.fire, 'inferno plasma dragonbreath grinder lantern gourd shark magma volcano tnt demon jet raygun'], [STYLE.bolt, 'storm electro candycane cyber saber circuit hacker laser'], [STYLE.petal, 'dragonblade blossom glitter gumball popper money bubble slime ketchup brain love pine nutcracker foamblaster flintlock'], [STYLE.smoke, 'phantom voidp railgun singular dragonscythe raven moon galaxy skullshort ribs']]) for (const k of ks.split(' ')) if (FX[k]) FX[k] = { ...FX[k], style: st };
export const BASE_FX = { pal: [[0.72, 0.82, 1], [0.95, 0.97, 1], [0.6, 0.72, 0.95]], ribbon: [0.8, 0.88, 1], sparks: [0xffffff, 0xd6e4ff], size: 0.03, grav: 0.1, dim: 0.55, quiet: true };
// the three trail points of a weapon in the world: base, middle, tip. Bows and curved blades bring their own
const _t0 = new THREE.Vector3();
export function trailEnds(g, A, M, B, base = 0.08) {
  const t = g.userData.trail;
  if (t) { A.copy(t[0]).applyMatrix4(g.matrixWorld); M.copy(t[1]).applyMatrix4(g.matrixWorld); B.copy(t[2]).applyMatrix4(g.matrixWorld); return true; }
  _t0.setFromMatrixPosition(g.matrixWorld); B.copy(g.userData.muzzle).applyMatrix4(g.matrixWorld); A.copy(_t0).lerp(B, base); M.copy(A).lerp(B, 0.5); return false;
}
export const skinFx = (theme, k) => (theme === 'gem' && GEM_FX[k]) || (theme && FX[theme]) || null;
export const isKeySkin = (t) => t === 'royal' || t === 'keytana' || t === 'keythe';
export const isIceSkin = (t) => t === 'ice' || t === 'crystal' || t === 'diamond';

const N = 48;
// a soft band of colour with three edges. prof = how solid each edge is
// what a trail is made of: 0 silk, 1 cut crystal, 2 gold filigree, 3 fire, 4 lightning, 5 petals and drops, 6 smoke
const RIB_V = `attribute vec4 color; attribute vec3 st; varying vec4 vC; varying vec3 vS; void main() { vC = color; vS = st; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const RIB_F = `uniform float t, gain, cover; uniform int style; varying vec4 vC; varying vec3 vS;
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { return vn(p) * 0.55 + vn(p * 2.1 + 7.0) * 0.3 + vn(p * 4.3 + 3.0) * 0.15; }
void main() {
  float u = vS.x, v = vS.y, d = vS.z, a = vC.a; vec3 c = vC.rgb; float edge = smoothstep(0.0, 0.1, v) * smoothstep(1.0, 0.93, v), young = 1.0 - u, tip = smoothstep(0.72, 0.97, v) * smoothstep(1.0, 0.985, v);
  if (style == 1) { // triangles of stone that go out one after another
    vec2 q = vec2(d * 7.0, v * 3.2); q.x += q.y * 0.5; vec2 i = floor(q), f = fract(q); float up = step(1.0, f.x + f.y); vec2 id = i * 2.0 + up; float h = h1(id), e = min(min(up > 0.5 ? 1.0 - f.x : f.x, up > 0.5 ? 1.0 - f.y : f.y), abs(f.x + f.y - 1.0) * 0.7);
    float live = smoothstep(u * 1.25 - 0.12, u * 1.25 + 0.05, h), line = smoothstep(0.07, 0.015, e), gl = pow(0.5 + 0.5 * sin(t * 6.0 + h * 40.0), 14.0);
    c = c * (0.3 + 1.15 * h * h) + (c * 0.75 + 0.25) * line * 0.7 + (c * 0.4 + 0.6) * gl * 0.7; a *= live * edge * (0.5 + 0.35 * h + line * 0.5 + gl * 0.6);
  } else if (style == 2) { // two gold threads twined around each other, with pearls of light where they cross, over a soft veil
    float x = d * 11.0, w = 0.055 + 0.03 * young, s1 = abs(v - 0.52 - 0.27 * sin(x)), s2 = abs(v - 0.52 + 0.27 * sin(x)), th = max(smoothstep(w, w * 0.25, s1), smoothstep(w, w * 0.25, s2)), s3 = abs(v - 0.52 - 0.12 * sin(x * 2.0 + 1.0)); th = max(th, 0.55 * smoothstep(0.035, 0.0, s3));
    float bead = smoothstep(0.12, 0.02, length(vec2((fract(x / 3.14159) - 0.5) * 1.1, (v - 0.52) * 1.6))), veil = 0.22 * vn(vec2(d * 2.0, v * 30.0)) + 0.1;
    c = c * (0.7 + th) + vec3(1.0, 0.9, 0.62) * (bead * 1.3 + tip * 0.7 + th * 0.25); a *= max(max(th, bead), veil + tip * 0.6) * smoothstep(1.0, 0.75, u) * smoothstep(0.0, 0.05, v) * smoothstep(1.0, 0.95, v);
  } else if (style == 3) { // flames that lick backwards and burn out
    float n = fb(vec2(d * 5.0 - t * 1.4, v * 3.5 + t * 0.6)), n2 = fb(vec2(d * 11.0 + t * 0.8, v * 7.0 - t * 2.2)), f = n * 0.65 + n2 * 0.35 + young * 0.42 - abs(v - 0.55) * 0.42; float b = smoothstep(0.42, 0.72, f), hot = smoothstep(0.7, 0.95, f);
    c = c * (0.55 + 0.9 * b) + vec3(1.0, 0.75, 0.3) * hot * 0.9; a *= b * smoothstep(0.0, 0.08, v) * smoothstep(1.0, 0.9, v);
  } else if (style == 4) { // forked lightning
    float g = 0.0, tk = floor(t * 18.0); for (int k = 0; k < 3; k++) { float fk = float(k), x = d * (4.5 + fk * 2.3), i = floor(x), r = fract(x), y0 = h1(vec2(i, tk * 0.37 + fk * 9.0)), y1 = h1(vec2(i + 1.0, tk * 0.37 + fk * 9.0)), y = 0.5 + (mix(y0, y1, r) - 0.5) * (0.85 - fk * 0.1); float s = abs(v - y); g += smoothstep(0.045, 0.0, s) * (1.0 - fk * 0.25) + 0.16 * smoothstep(0.2, 0.0, s); }
    c = c * (0.5 + g * 0.5) + vec3(1.0) * smoothstep(0.75, 1.3, g) * 0.8; a *= clamp(g + 0.07, 0.0, 1.0) * edge;
  } else if (style == 5) { // petals, drops, notes: round flakes drifting apart
    vec2 q = vec2(d * 5.5, v * 3.0); vec2 i = floor(q), f = fract(q) - 0.5; float h = h1(i), h2 = h1(i + 5.3); vec2 o = vec2(h - 0.5, h2 - 0.5) * 0.45; f -= o; float an = h * 6.28 + t * (h2 - 0.5) * 3.0; f = mat2(cos(an), -sin(an), sin(an), cos(an)) * f; f.y *= 1.65; float r = length(f), sz = (0.17 + 0.17 * h2) * smoothstep(1.0, 0.55, u * (0.7 + h * 0.6)), fl = smoothstep(sz, sz * 0.72, r), vl = 0.2 * vn(vec2(d * 1.5, v * 16.0));
    c = c * (0.65 + 0.55 * h) + vec3(1.0) * fl * 0.18 * (1.0 - r / max(sz, 0.01)); a *= max(fl * 0.95, (vl + tip * 0.5) * young) * smoothstep(0.0, 0.06, v);
  } else if (style == 6) { // smoke curling away
    float n = fb(vec2(d * 3.0 + t * 0.35, v * 2.6 - t * 0.5)); a *= smoothstep(0.28 + u * 0.35, 0.75, n + 0.12) * edge * 1.25; c = mix(c * 0.55, c * 1.25, n);
  } else { // silk: a white-hot rim, fine threads along the swing, then it tears into curling smoke
    float q = smoothstep(0.28, 1.0, u), vv = v + (fb(vec2(d * 1.2 + 3.0, u * 2.0 + t * 0.6)) - 0.5) * 0.7 * q * q, th = smoothstep(0.34, 0.78, vn(vec2(d * 0.45, vv * 10.0)) * 0.6 + vn(vec2(d * 1.0 + 5.0, vv * 26.0)) * 0.42);
    float rim = smoothstep(0.86, 0.95, vv) * smoothstep(1.0, 0.975, vv), body = smoothstep(u * 0.8 - 0.05, u * 0.8 + 0.3, vv) * smoothstep(1.0, 0.95, vv), live = smoothstep(q * 0.95 - 0.2, q * 0.95 + 0.1, fb(vec2(d * 1.5 - t * 0.4, v * 4.6 + u)) + 0.08);
    vec3 sat = max(c * 1.3 - dot(c, vec3(0.3, 0.59, 0.11)) * 0.3, vec3(0.0)); c = mix(sat * (0.7 + 1.0 * th), vec3(1.0), clamp(rim * 1.15 + th * th * 0.28 * vv, 0.0, 1.0) * (1.0 - q) * (1.0 - q)); a *= live * (body * (0.42 + 0.7 * th) * (0.35 + 0.65 * vv) + rim) * 1.3;
  }
  if (a < 0.004) discard; a = clamp(a * gain, 0.0, 1.0); gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * cover);
}`;
const ribMat = () => new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, style: { value: 0 }, gain: { value: 1 }, cover: { value: 1 } }, vertexShader: RIB_V, fragmentShader: RIB_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation });
export class Ribbon {
  constructor(scene, life = 0.45) {
    this.life = life; this.step = Math.max(0.012, life / (N - 6)); this.s = []; this.scene = scene;
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(N * 9); this.col = new Float32Array(N * 12); this.st = new Float32Array(N * 9); this.d = 0;
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 4)); g.setAttribute('st', new THREE.BufferAttribute(this.st, 3));
    const idx = []; for (let i = 0; i < N - 1; i++) for (const j of [0, 1]) { const a = i * 3 + j; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, ribMat());
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 15; this.mesh.visible = false; scene.add(this.mesh);
  }
  // living mode: the band shifts through a palette, bright and glowing, and shimmers along its length
  live(pal, style = 0) { const U = this.mesh.material.uniforms; U.style.value = style; U.gain.value = [1.15, 1.9, 1.6, 1.7, 1.6, 1.5, 1.1][style]; U.cover.value = [0.45, 0.72, 0.8, 0.5, 0.35, 0.85, 0.8][style]; this.st0 = style; if (!pal || this.pal === pal) return this; this.pal = pal; this.lin = pal.map((c) => c.map((x) => Math.pow(x, 2.2))); return this; }
  clear() { this.s.length = 0; this.mesh.visible = false; }
  dispose() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
  // a, b = the two edges right now, k = how solid (0..1), c = colour, flow = wind that carries the band away (first person)
  update(dt, a, b, k, c, prof = [0, 0.45, 1], flow = null, mid = null) {
    const S = this.s;
    for (const q of S) { q.t += dt; if (flow) { q.ax += flow.x * dt; q.bx += flow.x * dt; q.ay += flow.y * dt; q.by += flow.y * dt; q.az += flow.z * dt; q.bz += flow.z * dt; q.mx += flow.x * dt; q.my += flow.y * dt; q.mz += flow.z * dt; } }
    while (S.length && (S[S.length - 1].t > this.life || S.length >= N)) S.pop();
    if (a && S.length && Math.hypot(a.x - S[0].ax, a.y - S[0].ay, a.z - S[0].az) > 3) S.length = 0; // respawned or teleported: start fresh
    if (a) { // a new piece 50 times a second, between those the newest one just follows the weapon (same length on 60 and 144 Hz screens)
      this.gap = (this.gap || 0) + dt; let h = S[0];
      if (!h || this.gap > this.step || S.length < 2) { this.gap = 0; S.unshift(h = { d: h ? h.d : this.d }); }
      { const p = S[1]; if (p) h.d = p.d + (Math.hypot(b.x - p.bx, b.y - p.by, b.z - p.bz) + Math.hypot(a.x - p.ax, a.y - p.ay, a.z - p.az)) * 0.5 * (this.scaleD || 1); this.d = h.d; } // how far it has flown: the pattern sticks to the air
      h.ax = a.x; h.ay = a.y; h.az = a.z; h.bx = b.x; h.by = b.y; h.bz = b.z; h.t = 0; h.k = k;
      if (mid) { h.mx = mid.x; h.my = mid.y; h.mz = mid.z; } else { h.mx = (a.x + b.x) / 2; h.my = (a.y + b.y) / 2; h.mz = (a.z + b.z) / 2; }
    }
    this.mesh.visible = S.length > 1 && S.some((q) => q.k > 0.02);
    if (!this.mesh.visible) return;
    const L = this.lin, T = (this.clock = (this.clock || 0) + dt), n = L ? L.length : 0; this.mesh.material.uniforms.t.value = T;
    for (let i = 0; i < N; i++) {
      const q = S[Math.min(i, S.length - 1)], age = q.t / this.life, f = i < S.length ? q.k * Math.pow(Math.max(0, 1 - age), this.st0 ? 0.6 : L ? 1.3 : 0.75) : 0;
      for (let j = 0; j < 3; j++) {
        const o = i * 9 + j * 3, u = j / 2; this.st[o] = Math.min(1, age); this.st[o + 1] = u; this.st[o + 2] = q.d || 0; const v = i * 12 + j * 4, w = (1 - age) * 0.35 * prof[j];
        if (j === 1) { this.pos[o] = q.mx; this.pos[o + 1] = q.my; this.pos[o + 2] = q.mz; } else { this.pos[o] = q.ax + (q.bx - q.ax) * u; this.pos[o + 1] = q.ay + (q.by - q.ay) * u; this.pos[o + 2] = q.az + (q.bz - q.az) * u; }
        if (L) {
          const h = T * 1.4 + i * 0.075 + u * 1.3 + Math.sin(T * 2.3 + i * 0.21) * 0.35, x = ((h % n) + n) % n, i0 = x | 0, t = x - i0, e = t * t * (3 - 2 * t), A = L[i0], B = L[(i0 + 1) % n];
          const hot = (1 - age) * (1 - age) * 0.22 * u * u;
          for (let q = 0; q < 3; q++) { const cc = A[q] + (B[q] - A[q]) * e; this.col[v + q] = cc + (1 - cc) * hot; }
          this.col[v + 3] = f * (this.st0 ? Math.sqrt(prof[j]) : prof[j]);
          continue;
        }
        for (let n = 0; n < 3; n++) this.col[v + n] = c[n] + (1 - c[n]) * w * 0.6;
        this.col[v + 3] = f * prof[j];
      }
    }
    this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.attributes.color.needsUpdate = true; this.mesh.geometry.attributes.st.needsUpdate = true;
  }
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3(), Mv = new THREE.Vector3();
// trails of all players you can see. theme(c) = the skin of the weapon in their hand
// signature weapons (Void Edge, Shadow Reaper, Bug Net, the friends' rifles) get a living trail too
const sigLive = (c, theme) => { const s = c.weaponKey && sigFor(c.weaponKey, theme), f = s && s.fx; return f && f.pal ? f : null; };
// a kill with a luxury skin: cut stones burst out of the enemy, or a handful of gold coins. One pool, no new objects during a match
const LM = new THREE.Matrix4(), LP = new THREE.Vector3(), LQ = new THREE.Quaternion(), LE = new THREE.Euler(), LS = new THREE.Vector3(), LC = new THREE.Color();
export class LuxKill {
  constructor(scene) {
    const mk = (g, metal, rough, n) => { const m = new THREE.MeshStandardMaterial({ metalness: metal, roughness: rough, flatShading: true }); m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * 0.45;'); }; const im = new THREE.InstancedMesh(g, m, n); im.frustumCulled = false; im.castShadow = false; im.visible = false; im.setColorAt(0, LC.set(0xffffff)); scene.add(im); return { im, it: [], n }; };
    const st = new THREE.OctahedronGeometry(0.09, 0); st.scale(0.6, 1.6, 0.6); const co = new THREE.CylinderGeometry(0.085, 0.085, 0.022, 14);
    this.gem = mk(st, 0.15, 0.12, 90); this.gold = mk(co, 0.85, 0.28, 72);
  }
  clear() { for (const k of ['gem', 'gold']) { this[k].it.length = 0; this[k].im.visible = false; } }
  burst(p, kind, color) {
    const P = this[kind], n = kind === 'gem' ? 30 : 24, r = Math.random;
    for (let i = 0; i < n; i++) {
      if (P.it.length >= P.n) P.it.shift();
      const a = r() * 6.28, h = r(), v = 1.6 + r() * 3.4;
      P.it.push({ x: p.x + Math.cos(a) * 0.25, y: p.y + 0.3 + h * 1.5, z: p.z + Math.sin(a) * 0.25, vx: Math.cos(a) * v, vy: 1.5 + r() * 4.5, vz: Math.sin(a) * v, rx: r() * 6, ry: r() * 6, sx: (r() - 0.5) * 16, sy: (r() - 0.5) * 16, s: 0.55 + r() * 1.1, t: 0, L: 1.5 + r() * 0.9, f: p.y + 0.05, c: LC.set(color).multiplyScalar(0.7 + r() * 0.6).getHex() });
    }
  }
  update(dt) {
    for (const k of ['gem', 'gold']) {
      const { im, it } = this[k]; if (!it.length) { im.visible = false; continue; }
      let n = 0;
      for (let i = it.length - 1; i >= 0; i--) {
        const q = it[i]; q.t += dt; if (q.t > q.L) { it.splice(i, 1); continue; }
        q.vy -= 14 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rx += q.sx * dt; q.ry += q.sy * dt;
        if (q.y < q.f && q.vy < 0) { q.y = q.f; q.vy *= -0.38; q.vx *= 0.55; q.vz *= 0.55; q.sx *= 0.5; q.sy *= 0.5; }
        const s = q.s * Math.min(1, (q.L - q.t) * 3.2); LM.compose(LP.set(q.x, q.y, q.z), LQ.setFromEuler(LE.set(q.rx, q.ry, 0)), LS.set(s, s, s)); im.setMatrixAt(n, LM); im.setColorAt(n, LC.set(q.c)); n++;
      }
      im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
    }
  }
}
export class Trails {
  constructor(scene, fx) { this.scene = scene; this.fx = fx; this.m = new Map(); }
  clear() { for (const r of this.m.values()) r.dispose(); this.m.clear(); }
  update(dt, chars, cam, theme) {
    for (const c of this.m.keys()) if (!chars.includes(c)) { this.m.get(c).dispose(); this.m.delete(c); }
    for (const c of chars) {
      const f = skinFx(theme(c), c.weaponKey) || sigLive(c, theme(c)) || BASE_FX, g = c.guns && c.guns[c.weaponKey], show = f && g && c.alive && c.root.visible && !(c.isPlayer && !c.emote) && cam.distanceToSquared(c.pos) < (f.quiet ? 1600 : 3600);
      let r = this.m.get(c);
      if (!show) { if (r) r.update(dt, null, null, 0, [0, 0, 0]); continue; }
      if (!r) this.m.set(c, (r = new Ribbon(this.scene, 0.9))); r.live(f.pal, f.style || 0);
      g.updateWorldMatrix(true, false);
      const curve = trailEnds(g, A, Mv, B, 0);
      const speed = Math.hypot(c.vel.x, c.vel.y * 0.6, c.vel.z), swing = c.attackT > 0 || c.deflectT > 0;
      const air = !c.onGround && Math.abs(c.vel.y) > 0.5;
      const band = !air && (c.weapon.type !== 'melee' || !swing); // running: an upright band behind you. Swinging or in the air: a sheet along the whole weapon
      if (!band) { if (!curve) A.lerp(B, 0.08); } else { P.copy(A).lerp(B, 0.35); A.copy(P); B.copy(P); A.y -= 0.17; B.y += 0.17; }
      const k = (air ? 0.75 : swing ? 0.8 : band && f.noTail ? 0 : Math.min(1, Math.max(0, speed - 2) / 4) * 0.85) * (f.dim || 1);
      r.update(dt, A, B, Math.min(0.9, k), f.ribbon, band ? [0, 1, 0] : [0.45, 0.85, 1], null, band || !curve ? null : Mv);
      if (!f.quiet && Math.random() < dt * (k > 0.1 ? 75 * k : 3)) { P.copy(A).lerp(B, Math.random()); this.fx.emit(P, 1, { color: f.sparks, speed: 0.5, up: 0.2, life: 0.75, size: f.size, grav: f.grav }); }
    }
  }
}
