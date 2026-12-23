import * as THREE from 'three';
import { mergeGeometries as merge3 } from 'three/addons/utils/BufferGeometryUtils.js';
// joins parts even when one of them misses something the others have (a colour, a texture spot, an index)
function mergeGeometries(P) {
  const names = new Map(); let idx = 0; for (const g of P) { if (g.index) idx++; for (const n in g.attributes) if (!names.has(n)) names.set(n, g.attributes[n]); }
  let same = idx === 0 || idx === P.length; for (const g of P) for (const n of names.keys()) if (!g.attributes[n]) same = false; if (same) return merge3(P);
  return merge3(P.map((g0) => { const g = idx && idx !== P.length && g0.index ? g0.toNonIndexed() : g0, c = g.attributes.position.count; for (const [n, a] of names) if (!g.attributes[n]) g.setAttribute(n, new THREE.BufferAttribute(new a.array.constructor(c * a.itemSize).fill(n === 'color' ? 1 : 0), a.itemSize, a.normalized)); return g; }));
}
import { gunShader, surfOf } from './detail.js';
import { setModelTools, hasModel, buildModel, hasSkinModel, buildSkin } from './models.js';
import './models3.js';
import './skins2.js';
import './gems.js';
import { hasSfx } from './sfx.js';
import { TEXW, texReady, texMaterial } from './texmodels.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// hands: two (rifle style) | heavy | shoulder | one (pistol style) | melee | util
// sight: [height, z] of the sight point in gun space (used to line up aiming)
export const WEAPONS = {
  rifle: { name: 'ASSAULT RIFLE', short: 'AR', type: 'gun', auto: true, dmg: 19, head: 1.6, rate: 0.1, mag: 30, reload: 1.8, spread: 0.02, adsSpread: 0.0035, moveSpread: 0.03, recoil: 0.0115, range: 140, falloff: [28, 60, 0.72], adsFov: 0.72, speed: 1, draw: 0.4, hands: 'two', fore: -0.4, sight: [0.118, -0.06], snd: 'rifle', rel: 'mag', desc: 'Reliable full-auto all-rounder.' },
  burst: { name: 'BURST RIFLE', short: 'BR', type: 'gun', burst: 3, burstGap: 0.075, dmg: 23, head: 1.6, rate: 0.42, mag: 24, reload: 1.9, spread: 0.015, adsSpread: 0.002, moveSpread: 0.025, recoil: 0.009, range: 150, falloff: [35, 70, 0.75], adsFov: 0.7, speed: 1, draw: 0.4, hands: 'two', fore: -0.3, sight: [0.12, -0.22], snd: 'burst', rel: 'mag', desc: '3-round bursts. Deadly at mid range.' },
  shotgun: { name: 'SHOTGUN', short: 'SG', type: 'gun', pellets: 10, dmg: 10, head: 1.35, rate: 0.9, mag: 6, reload: 2.3, spread: 0.085, adsSpread: 0.062, moveSpread: 0.01, recoil: 0.04, range: 60, falloff: [7, 22, 0.25], adsFov: 0.85, speed: 1.02, draw: 0.45, hands: 'two', fore: -0.42, sight: [0.087, -0.73], snd: 'shotgun', rel: 'shell', pump: true, desc: 'Huge damage up close.' },
  sniper: { name: 'SNIPER', short: 'SN', type: 'gun', dmg: 88, head: 1.9, rate: 1.25, mag: 5, reload: 2.5, spread: 0.07, adsSpread: 0, moveSpread: 0.05, recoil: 0.05, range: 320, falloff: [300, 320, 1], adsFov: 0.3, speed: 0.92, draw: 0.5, hands: 'two', fore: -0.42, sight: [0.12, -0.06], scope: true, snd: 'sniper', rel: 'mag', bolt: true, desc: 'One headshot, one elimination. Slow bolt, so make it count.' },
  minigun: { name: 'MINIGUN', short: 'MG', type: 'gun', auto: true, spin: 0.55, dmg: 11, head: 1.4, rate: 0.05, mag: 200, reload: 3.4, spread: 0.04, adsSpread: 0.026, moveSpread: 0.02, recoil: 0.0035, range: 110, falloff: [25, 55, 0.7], adsFov: 0.88, speed: 0.76, draw: 0.7, hands: 'heavy', fore: -0.2, sight: [0.17, -0.05], snd: 'minigun', rel: 'mag', desc: 'Spins up, then shreds everything.' },
  rpg: { name: 'RPG', short: 'RPG', type: 'rocket', dmg: 110, radius: 5.5, rate: 0.6, mag: 1, reload: 2.4, spread: 0.004, adsSpread: 0.001, moveSpread: 0.01, recoil: 0.06, projSpeed: 44, adsFov: 0.8, speed: 0.92, draw: 0.5, hands: 'shoulder', fore: -0.3, sight: [0.17, -0.25], snd: 'rpg', rel: 'rocket', desc: 'Explosive rockets. Try rocket jumping!' },
  pistol: { name: 'HANDGUN', short: 'HG', type: 'gun', auto: false, dmg: 24, head: 1.75, rate: 0.15, mag: 12, reload: 1.3, spread: 0.011, adsSpread: 0.003, moveSpread: 0.018, recoil: 0.02, range: 110, falloff: [22, 50, 0.75], adsFov: 0.85, speed: 1.06, draw: 0.3, hands: 'one', sight: [0.088, -0.19], snd: 'pistol', rel: 'mag', desc: 'Fast, accurate sidearm.' },
  uzi: { name: 'UZI', short: 'UZ', type: 'gun', auto: true, dmg: 12, head: 1.45, rate: 0.065, mag: 32, reload: 1.6, spread: 0.03, adsSpread: 0.012, moveSpread: 0.012, recoil: 0.008, range: 90, falloff: [15, 40, 0.65], adsFov: 0.85, speed: 1.08, draw: 0.3, hands: 'one', sight: [0.108, -0.15], snd: 'uzi', rel: 'mag', desc: 'Sprays bullets while you run.' },
  revolver: { name: 'REVOLVER', short: 'RV', alt: 'fan', altCd: 0.6, noAds: true, type: 'gun', dmg: 42, head: 1.6, rate: 0.5, mag: 6, reload: 2.1, spread: 0.012, adsSpread: 0.002, moveSpread: 0.02, recoil: 0.045, range: 130, falloff: [30, 70, 0.8], adsFov: 0.8, speed: 1.04, draw: 0.35, hands: 'one', sight: [0.092, -0.25], snd: 'revolver', rel: 'cyl', desc: 'Heavy shots. Right click: fan the hammer and empty every bullet at once.' },
  knife: { name: 'KNIFE', short: 'KN', type: 'melee', backstab: 150, heavy: true, dmg: 50, rate: 0.5, range: 2.7, arc: 0.55, speed: 1.18, draw: 0.2, swing: 0.32, hands: 'melee', desc: 'Front 50, back 150. Trick: right click, switch weapon fast, and the stab stays ready for 3 seconds.' },
  katana: { name: 'KATANA', short: 'KT', type: 'melee', snd: 'knife', dmg: 58, rate: 0.62, range: 3.3, arc: 0.4, speed: 1.15, draw: 0.3, swing: 0.4, hands: 'melee', long: true, abl: 'deflect', desc: 'Right click (or F): spin the blade for 1 second and send bullets back to the shooter.' },
  scythe: { name: 'REAPER', short: 'SC', type: 'melee', snd: 'heavy', dmg: 72, rate: 0.85, range: 3.7, arc: 0.3, speed: 1.1, draw: 0.35, swing: 0.5, hands: 'melee', long: true, multi: true, abl: 'dash', desc: 'Hits everyone in front of you. Right click (or F): dash where you look, even up.' },
  grenade: { name: 'GRENADE', short: 'GR', type: 'throw', kind: 'frag', count: 2, dmg: 105, radius: 6.5, fuse: 2.0, rate: 0.75, speed: 1.08, draw: 0.25, hands: 'util', desc: 'Bounces, then explodes.' },
  flashbang: { name: 'FLASHBANG', short: 'FB', type: 'throw', kind: 'flash', count: 2, radius: 22, fuse: 1.1, rate: 0.75, speed: 1.08, draw: 0.25, hands: 'util', desc: 'Blinds anyone looking at it.' },
  satchel: { name: 'BLAST PACK', short: 'ST', type: 'throw', kind: 'satchel', count: 2, dmg: 95, radius: 6, fuse: 99, rate: 0.5, speed: 1.08, draw: 0.3, hands: 'util', desc: 'Right click: throw the sticky charge. Left click: blow it up. Satchel jump!' },
  medkit: { name: 'MEDKIT', short: 'MK', type: 'heal', count: 2, heal: 50, rate: 1.0, use: 0.85, speed: 0.92, draw: 0.3, hands: 'util', desc: 'Heals 50 health. 2 per round.' },
// ---- more weapons
  bow: { name: 'BOW', short: 'BW', charge: 0.75, type: 'gun', vmScale: 0.68, hip: [0.2, -0.19, -0.42], adsSide: [0.1, -0.09, -0.42], proj: { speed: 75, grav: 9, kind: 'arrow' }, dmg: 66, head: 1.7, rate: 0.25, mag: 1, reload: 0.3, spread: 0.004, adsSpread: 0, moveSpread: 0.01, recoil: 0.02, range: 200, falloff: [200, 200, 1], adsFov: 0.75, speed: 1.02, draw: 0.35, hands: 'two', fore: -0.05, sight: [0.05, -0.1], snd: 'bow', rel: 'mag', desc: 'Hold to pull the string: a full pull hits twice as hard. Double jump!' },
  crossbow: { name: 'CROSSBOW', short: 'CB', pierce: true, type: 'gun', proj: { speed: 100, grav: 4, kind: 'bolt' }, dmg: 78, head: 1.6, rate: 0.6, mag: 1, reload: 1.35, spread: 0.003, adsSpread: 0, moveSpread: 0.012, recoil: 0.03, range: 220, falloff: [220, 220, 1], adsFov: 0.65, speed: 0.98, draw: 0.4, hands: 'two', fore: -0.3, sight: [0.09, -0.1], snd: 'crossbow', rel: 'mag', desc: 'Fast flat bolts. They go straight through a katana block.' },
  flamethrower: { name: 'FLAMETHROWER', short: 'FT', tank: 26, alt: 'air', altCd: 4, noAds: true, type: 'gun', auto: true, flame: 'fire', burn: true, pellets: 2, dmg: 5, head: 1, rate: 0.06, mag: 100, reload: 2.6, spread: 0.08, adsSpread: 0.06, moveSpread: 0.01, recoil: 0.002, range: 13, falloff: [10, 13, 0.6], adsFov: 0.95, speed: 1, draw: 0.45, hands: 'two', fore: -0.38, sight: [0.12, -0.2], snd: 'flame', rel: 'mag', desc: 'The tank refills by itself. Right click: an air blast that pushes people, turns shots around and clears smoke.' },
  glauncher: { name: 'GRENADE LAUNCHER', short: 'GL', type: 'gun', proj: { speed: 34, grav: 16, kind: 'nade', radius: 4.6, explode: true, bounce: 6, rest: 0.55, fuse: 1.5 }, dmg: 72, head: 1, rate: 0.6, mag: 6, reload: 2.5, spread: 0.006, adsSpread: 0.002, moveSpread: 0.01, recoil: 0.05, range: 200, falloff: [200, 200, 1], adsFov: 0.8, speed: 0.95, draw: 0.45, hands: 'two', fore: -0.35, sight: [0.12, -0.15], snd: 'rpg', rel: 'cyl', desc: 'Grenades bounce around corners and blow up on whoever they touch. Great for big jumps.' },
  paintball: { name: 'PAINTBALL GUN', short: 'PB', type: 'gun', auto: true, proj: { speed: 62, grav: 7, kind: 'ball', paint: true }, dmg: 24, head: 1.5, rate: 0.12, mag: 16, reload: 1.8, spread: 0.012, adsSpread: 0.004, moveSpread: 0.015, recoil: 0.006, range: 200, falloff: [200, 200, 1], adsFov: 0.82, speed: 1.03, draw: 0.35, hands: 'two', fore: -0.33, sight: [0.13, -0.08], snd: 'pop', rel: 'mag', desc: 'Splat! Paint covers their screen for a moment.' },
  energy: { name: 'ION RIFLE', short: 'ER', inf: true, bounce: 2, beam: true, type: 'gun', auto: true, tracer: 0x2be0ff, dmg: 22, head: 1.5, rate: 0.24, mag: 40, reload: 2.0, spread: 0.014, adsSpread: 0.003, moveSpread: 0.02, recoil: 0.007, range: 150, falloff: [60, 120, 0.85], adsFov: 0.74, speed: 1, draw: 0.35, hands: 'two', fore: -0.36, sight: [0.11, -0.05], snd: 'laser', rel: 'mag', desc: 'Never runs out. Lasers bounce off walls and hit harder after every bounce.' },
  gunblade: { name: 'EDGE CARBINE', short: 'GB', alt: 'lunge', altCd: 1.6, noAds: true, type: 'gun', dmg: 40, head: 1.3, rate: 0.42, mag: 12, reload: 1.8, spread: 0.012, adsSpread: 0.012, moveSpread: 0.01, recoil: 0.035, range: 90, falloff: [20, 50, 0.6], adsFov: 0.86, speed: 1.06, draw: 0.4, hands: 'two', fore: -0.3, sight: [0.08, -0.2], snd: 'revolver', rel: 'mag', desc: 'A gun and a sword in one. Right click: dash forward and slash.' },
  distortion: { name: 'WARP BEAM', short: 'DS', pellets: 5, alt: 'vortex', altCd: 11, noAds: true, type: 'gun', auto: true, tracer: 0xc04cff, dmg: 9, head: 1.3, rate: 0.4, mag: 12, reload: 2.4, spread: 0.045, adsSpread: 0.045, moveSpread: 0.01, recoil: 0.003, range: 60, falloff: [18, 45, 0.6], adsFov: 0.85, speed: 1, draw: 0.4, hands: 'two', fore: -0.35, sight: [0.12, -0.1], snd: 'warble', rel: 'mag', desc: 'Five bolts in one burst. Right click: a black hole that pulls everyone in.' },
  shorty: { name: 'PUNCHER', short: 'SH', type: 'gun', pellets: 10, dmg: 8, head: 1.3, rate: 0.16, mag: 2, reload: 1.6, spread: 0.09, adsSpread: 0.07, moveSpread: 0.01, recoil: 0.05, range: 30, falloff: [6, 16, 0.25], adsFov: 0.9, speed: 1.08, draw: 0.3, hands: 'one', sight: [0.07, -0.15], snd: 'shotgun', rel: 'shell', desc: 'Pocket shotgun with two shells. Up close both of them end it.' },
  epistols: { name: 'TWIN BLASTERS', short: 'EP', auto: true, inf: true, type: 'gun', tracer: 0x2be0ff, dmg: 7, head: 1.6, rate: 0.065, mag: 16, reload: 1.5, spread: 0.02, adsSpread: 0.004, moveSpread: 0.015, recoil: 0.012, range: 110, falloff: [30, 60, 0.75], adsFov: 0.86, speed: 1.06, draw: 0.3, hands: 'one', sight: [0.085, -0.15], snd: 'zap', rel: 'mag', desc: 'One in each hand, never reload, never stop.' },
  exogun: { name: 'PULSE CANNON', short: 'EX', proj: { speed: 95, grav: 0, kind: 'plasma', radius: 2.7, explode: true, soft: 0xff9a2b }, type: 'gun', tracer: 0xff9a2b, dmg: 36, head: 1, rate: 0.34, mag: 6, reload: 1.7, spread: 0.008, adsSpread: 0.001, moveSpread: 0.02, recoil: 0.035, range: 140, falloff: [40, 90, 0.8], adsFov: 0.8, speed: 1.04, draw: 0.35, hands: 'one', sight: [0.09, -0.12], snd: 'pew', rel: 'mag', desc: 'Plasma that bursts on impact. The burst goes around shields and corners.' },
  flaregun: { name: 'FLARE GUN', short: 'FG', type: 'gun', proj: { speed: 55, grav: 6, kind: 'flare', burn: true, zone: 2.2 }, dmg: 32, head: 1.3, rate: 0.8, mag: 1, reload: 1.1, spread: 0.006, adsSpread: 0.002, moveSpread: 0.01, recoil: 0.04, range: 200, falloff: [200, 200, 1], adsFov: 0.86, speed: 1.06, draw: 0.3, hands: 'one', sight: [0.08, -0.1], snd: 'flare', rel: 'mag', desc: 'Sets the ground on fire where it lands.' },
  freezeray: { name: 'FROST BEAM', short: 'FR', type: 'gun', auto: true, flame: 'ice', slow: true, tracer: 0x9fe8ff, dmg: 7, head: 1.2, rate: 0.08, mag: 50, reload: 2.0, spread: 0.02, adsSpread: 0.01, moveSpread: 0.01, recoil: 0.002, range: 30, falloff: [20, 30, 0.6], adsFov: 0.9, speed: 1.05, draw: 0.35, hands: 'one', sight: [0.09, -0.1], snd: 'freeze', rel: 'mag', desc: 'Freezes enemies so they move slowly.' },
  slingshot: { name: 'SLINGSHOT', short: 'SL', type: 'gun', proj: { speed: 58, grav: 7, kind: 'bouncy', bounce: 4, rest: 0.95, fuse: 2.4 }, auto: true, dmg: 10, head: 1.5, rate: 0.1, mag: 99, reload: 2.0, spread: 0.006, adsSpread: 0.002, moveSpread: 0.01, recoil: 0.02, range: 200, falloff: [200, 200, 1], adsFov: 0.86, speed: 1.08, draw: 0.25, hands: 'one', sight: [0.1, -0.08], snd: 'snap', rel: 'mag', desc: '99 bouncy balls. They keep all their damage when they bounce.' },
  spray: { name: 'SPRAY', short: 'SP', burst: 5, burstGap: 0.04, tracer: 0xff3bd0, shieldPass: true, type: 'gun', auto: true, dmg: 8, head: 1.3, rate: 0.42, mag: 30, reload: 1.6, spread: 0.022, adsSpread: 0.01, moveSpread: 0.01, recoil: 0.001, range: 80, falloff: [14, 40, 0.5], adsFov: 0.95, speed: 1.08, draw: 0.25, hands: 'one', sight: [0.1, -0.06], snd: 'spray', rel: 'mag', desc: 'Bursts of five that go straight through riot shields.' },
  daggers: { name: 'DAGGERS', short: 'DG', type: 'melee', dual: true, backstab: 150, head: 2.66, proj: { speed: 62, grav: 4, kind: 'dagger' }, snd: 'knife', dmg: 30, rate: 0.28, range: 2.4, arc: 0.6, speed: 1.2, draw: 0.2, swing: 0.22, hands: 'melee', desc: 'One dagger in each hand. Left click: stab (backstab = 150). Right click: throw both. Double jump!' },
  fists: { name: 'FISTS', short: 'FI', type: 'melee', dual: true, snd: 'punch', dmg: 24, rate: 0.3, range: 2.2, arc: 0.6, speed: 1.22, draw: 0.15, swing: 0.25, hands: 'melee', desc: 'Punch! Fastest movement. Double jump!' },
  chainsaw: { name: 'CHAINSAW', short: 'CS', alt: 'saw', altCd: 5, type: 'melee', snd: 'chainsaw', auto: true, dmg: 11, rate: 0.1, range: 2.6, arc: 0.5, speed: 1.12, draw: 0.4, swing: 0.1, hands: 'melee', desc: 'Hold to shred. Right click: rev it up and run much faster while it cuts.' },
  axe: { name: 'BATTLE AXE', short: 'AX', alt: 'whirl', altCd: 5, type: 'melee', snd: 'heavy', dmg: 70, rate: 0.8, range: 3.4, arc: 0.4, speed: 1.08, draw: 0.4, swing: 0.55, hands: 'melee', long: true, desc: 'Heavy hits. Right click: spin and throw everybody around you back.' },
  molotov: { name: 'MOLOTOV', short: 'ML', type: 'throw', kind: 'fire', count: 2, dmg: 22, radius: 3.6, fuse: 99, rate: 0.75, speed: 1.08, draw: 0.25, hands: 'util', desc: 'Breaks into a pool of fire.' },
  smoke: { name: 'SMOKE GRENADE', short: 'SM', type: 'throw', kind: 'smoke', count: 2, radius: 6, fuse: 1.2, rate: 0.75, speed: 1.08, draw: 0.25, hands: 'util', desc: 'A big cloud nobody can see through.' },
  jumppad: { name: 'JUMP PAD', short: 'JP', type: 'throw', kind: 'pad', count: 2, fuse: 99, rate: 0.6, speed: 1.08, draw: 0.25, hands: 'util', desc: 'Throw it, step on it, fly!' },
  tripmine: { name: 'VOID MINE', short: 'TM', type: 'throw', kind: 'mine', count: 2, dmg: 95, radius: 4.5, fuse: 99, rate: 0.6, speed: 1.08, draw: 0.25, hands: 'util', desc: 'Sticks anywhere. Explodes when enemies come close.' },
  warpstone: { name: 'BLINK STONE', short: 'WS', type: 'throw', kind: 'warp', count: 2, fuse: 99, rate: 0.6, speed: 1.08, draw: 0.25, hands: 'util', desc: 'Teleports you to where it lands.' },
  warhorn: { name: 'RALLY HORN', short: 'WH', type: 'heal', kind: 'horn', count: 1, heal: 0, rate: 1.0, use: 0.8, speed: 1, draw: 0.3, hands: 'util', desc: 'Your team moves faster and hits harder for 6 seconds.' },
  // gift-only: Abdulloh gives these from the admin panel
  shadowreaper: { name: 'SHADOW REAPER', short: 'SR', type: 'melee', snd: 'heavy', dmg: 200, rate: 0.8, range: 3.8, arc: 0.32, speed: 1.12, draw: 0.35, swing: 0.5, hands: 'melee', long: true, multi: true, top: true, abl: 'shadow', aura: { id: 'au_abyss', kind: 'abyss', color: 0x9b4dff }, credit: 'Model by crazymagicknife on Sketchfab, CC BY 4.0. Thank you!', desc: 'One hit kills. Hits everyone in front of you. Right click (or F): use its power. E switches: Shadow Step (teleport behind an enemy and strike), Blink Away, Vanish (invisible).' },
  voidedge: { name: 'VOID EDGE', short: 'VE', type: 'melee', snd: 'knife', dmg: 200, abl: 'void', reach: 18, rate: 0.6, range: 3.3, arc: 0.42, speed: 1.15, draw: 0.3, swing: 0.4, hands: 'melee', long: true, top: true, aura: { id: 'au_abyss', kind: 'abyss', color: 0x9b4dff }, credit: 'Model by crazymagicknife on Sketchfab, CC BY 4.0. Thank you!', desc: 'One hit kills. Right click (or F): use its power. E switches: Void Slash (a wave that cuts through everyone ahead), Rift Dash (dash and strike), Void Burst (a blast around you).' },
  bugnet: { name: 'BUG NET', short: 'BN', type: 'melee', snd: 'knife', dmg: 45, rate: 0.5, range: 3.2, arc: 0.4, speed: 1.15, draw: 0.3, swing: 0.38, hands: 'melee', long: true, gift: true, desc: 'For players who found bugs in Rift Rush. Thank you!' },
  // ---- newest weapons
  lynx: { name: 'LYNX', short: 'LX', type: 'gun', auto: true, dmg: 13, head: 1.45, rate: 0.062, mag: 30, reload: 1.45, spread: 0.024, adsSpread: 0.008, moveSpread: 0.012, recoil: 0.0125, range: 110, falloff: [16, 42, 0.6], adsFov: 0.78, speed: 1.05, draw: 0.32, hands: 'two', fore: -0.3, sight: [0.122, -0.05], snd: 'uzi', rel: 'mag', desc: 'A very fast little gun. It climbs, so pull down while you shoot.' },
  glacier: { name: 'GLACIER', short: 'GC', type: 'gun', burst: 3, burstGap: 0.07, slow: true, tracer: 0x9fe8ff, alt: 'freeze', altCd: 9, noAds: true, dmg: 15, head: 1.4, rate: 0.4, mag: 24, reload: 2.0, spread: 0.014, adsSpread: 0.014, moveSpread: 0.018, recoil: 0.008, range: 120, falloff: [28, 60, 0.7], adsFov: 0.8, speed: 1, draw: 0.4, hands: 'two', fore: -0.23, sight: [0.15, -0.1], snd: 'freeze', rel: 'mag', desc: 'Cold bursts that slow people down. Right click: spend the magazine and freeze one enemy solid.' },
  starstaff: { name: 'STAR STAFF', short: 'SS', type: 'gun', auto: true, proj: { speed: 46, grav: 0, kind: 'star', radius: 2.4, explode: true, soft: 0xffc93a }, dmg: 27, head: 1, rate: 0.26, mag: 24, reload: 1.7, spread: 0.01, adsSpread: 0.006, moveSpread: 0.012, recoil: 0.006, range: 200, falloff: [200, 200, 1], adsFov: 0.85, speed: 1.02, draw: 0.4, hands: 'two', fore: -0.2, sight: [0.12, -0.2], snd: 'pew', rel: 'none', desc: 'Magic stars that burst when they hit something.' },
  gategun: { name: 'GATE GUN', short: 'GG', type: 'gun', gate: true, alt: 'gate2', altCd: 0.5, noAds: true, inf: true, dmg: 0, head: 1, rate: 0.45, mag: 2, reload: 1, spread: 0, adsSpread: 0, moveSpread: 0, recoil: 0.02, range: 80, falloff: [80, 80, 1], adsFov: 0.85, speed: 1.08, draw: 0.3, hands: 'one', sight: [0.12, -0.1], snd: 'zap', rel: 'none', desc: 'Left click: a blue door. Right click: an orange door. You and your team can walk through them.' },
  lastshot: { name: 'LAST SHOT', short: 'LS', type: 'gun', dmg: 150, head: 1.4, rate: 1, mag: 1, reload: 4.5, spread: 0.002, adsSpread: 0, moveSpread: 0.012, recoil: 0.06, range: 300, falloff: [300, 300, 1], tracer: 0xff4b6a, adsFov: 0.7, speed: 1.08, draw: 0.3, hands: 'one', sight: [0.09, -0.15], snd: 'sniper', rel: 'none', hidden: true, desc: 'One crystal bullet. One hit ends it.' },
  shield: { name: 'RIOT SHIELD', short: 'RS', type: 'melee', snd: 'heavy', block: true, vmScale: 0.8, alt: 'shove', altCd: 3, dmg: 26, rate: 0.7, range: 2.8, arc: 0.45, speed: 0.98, draw: 0.35, swing: 0.36, hands: 'melee', desc: 'Stops bullets from the front while you hold it. Right click: push people away.' },
  spear: { name: 'SPEAR', short: 'SP', type: 'melee', snd: 'knife', alt: 'javelin', altCd: 5, dmg: 34, rate: 0.55, range: 5.4, arc: 0.86, speed: 1.12, draw: 0.3, swing: 0.36, hands: 'melee', long: true, desc: 'Very long reach. Right click: throw it like a javelin.' },
  maul: { name: 'WAR MAUL', short: 'WM', type: 'melee', snd: 'heavy', alt: 'quake', altCd: 7, dmg: 80, rate: 1.05, range: 3.4, arc: 0.35, speed: 1.0, draw: 0.45, swing: 0.55, hands: 'melee', long: true, multi: true, desc: 'The slowest and the hardest hits. Right click: jump up and smash the ground.' },
  trowel: { name: 'TROWEL', short: 'TW', type: 'melee', snd: 'knife', alt: 'bricks', altCd: 8, dmg: 48, rate: 0.6, range: 2.8, arc: 0.55, speed: 1.18, draw: 0.2, swing: 0.32, hands: 'melee', desc: 'Right click: build a brick wall in front of you.' },
  elixir: { name: 'ELIXIR', short: 'EL', type: 'throw', kind: 'elixir', count: 2, dmg: 20, radius: 4.2, fuse: 99, rate: 0.75, speed: 1.08, draw: 0.25, hands: 'util', desc: 'Heals your team by 30. Enemies take damage and slow down.' },
  // shots that belong to a right click (never shown in a list)
  x_vortex: { name: 'BLACK HOLE', hidden: true, type: 'gun', proj: { speed: 30, grav: 0, kind: 'void', fuse: 0.75, vortex: 5.5 }, dmg: 12, head: 1, rate: 1, mag: 1, range: 90, falloff: [90, 90, 1], hands: 'two' },
  x_frost: { name: 'FREEZE BLAST', hidden: true, type: 'gun', proj: { speed: 70, grav: 0, kind: 'frost', fuse: 1.2, ice: 1.5 }, dmg: 16, head: 1, rate: 1, mag: 1, range: 90, falloff: [90, 90, 1], hands: 'two' },
  x_spear: { name: 'SPEAR', hidden: true, type: 'gun', pierce: true, proj: { speed: 62, grav: 8, kind: 'spear' }, dmg: 62, head: 1.6, rate: 1, mag: 1, range: 200, falloff: [200, 200, 1], hands: 'melee' },
};
// weapons that left the game: whoever still has one in an old setup gets a normal one instead
const GONE = { doom: 'rpg', thunder: 'pistol', crownblade: 'katana', chasear: 'rifle', aurum: 'rifle', davidsun: 'energy', bloodrose: 'rifle' };
export const realKey = (k) => (WEAPONS[k] ? k : GONE[k] || (/^aurum_/.test(k || '') ? 'rifle' : k));
export const baseKey = (k) => (WEAPONS[k] && WEAPONS[k].base) || k;
for (const k in WEAPONS) { WEAPONS[k].key = k; if (hasSfx(k)) WEAPONS[k].snd = k; }

const _col = new THREE.Color();
function part(geo, color, x, y, z, rx = 0, ry = 0, rz = 0) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  // surf: how close to an edge (rounded boxes only), metal, roughness, wood. Used for worn edges, scratches and wood grain
  const sf = surfOf(color), nr = g.attributes.normal, cnt = g.attributes.position.count, su = new Float32Array(cnt * 4), rb = geo.type === 'RoundedBoxGeometry' || geo.isRounded;
  for (let i = 0; i < cnt; i++) { su[i * 4] = rb ? 1 - Math.max(Math.abs(nr.getX(i)), Math.abs(nr.getY(i)), Math.abs(nr.getZ(i))) : 0; su[i * 4 + 1] = sf[0]; su[i * 4 + 2] = sf[1]; su[i * 4 + 3] = sf[2]; }
  g.setAttribute('surf', new THREE.BufferAttribute(su, 4));
  if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  g.translate(x, y, z);
  _col.setHex(color);
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c[i * 3] = _col.r; c[i * 3 + 1] = _col.g; c[i * 3 + 2] = _col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}
const bx = (w, h, d, color, x, y, z, rx, ry, rz) => { const r = Math.min(w, h, d) * 0.22; const g = r > 0.0012 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, 0.012)) : new THREE.BoxGeometry(w, h, d); g.isRounded = r > 0.0012; return part(g, color, x, y, z, rx, ry, rz); };
setModelTools({ part, box: (w, h, d, r, light) => light && r < 0.006 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, light ? 1 : r > 0.008 ? 4 : 2, Math.min(r, Math.min(w, h, d) * 0.49)) });

const cyl = (r, h, color, x, y, z, rx = 0, ry = 0, rz = 0, seg = 16) => part(new THREE.CylinderGeometry(r, r, h, seg), color, x, y, z, rx, ry, rz);
const BLACK = 0x2c3036, SILVER = 0xc9d0d8, RED = 0xd63a3a, GOLD = 0xe8b830;
const HALF = Math.PI / 2;

const cache = {};
// ---------------------------------------------------------------- weapon SKINS (new looks for each weapon)
export const SKIN_THEMES = { pixel: { name: 'Pixel', price: 75 } };
// named skins: the weapon becomes a different object 
export const NAMED_SKINS = [
  ['knife', 'chancla', 'Chancla', 80], ['knife', 'karambit', 'Karambit', 120], ['knife', 'cane', 'Candy Cane', 60],
  ['daggers', 'aces', 'Aces', 90], ['daggers', 'snow', 'Snowflakes', 80], ['daggers', 'shuriken', 'Shurikens', 70], ['daggers', 'planes', 'Paper Planes', 60],
  ['katana', 'keytana', 'Royal Key Katana', 1000], ['katana', 'saber', 'Light Saber', 140], ['scythe', 'anchor', 'Anchor', 110], ['scythe', 'keythe', 'Royal Key Scythe', 1000],
  ['fists', 'boxing', 'Boxing Gloves', 60], ['fists', 'brass', 'Brass Knuckles', 80], ['rpg', 'pencil', 'Pencil Launcher', 100], ['rpg', 'firework', 'Firework Launcher', 120],
  ['shotgun', 'broom', 'Broomstick', 90], ['shotgun', 'present', 'Wrapped Shotgun', 70], ['grenade', 'balloon', 'Water Balloon', 50], ['grenade', 'whoopee', 'Whoopee Cushion', 60],
  ['medkit', 'sandwich', 'Sandwich', 50], ['medkit', 'briefcase', 'Briefcase', 60], ['pistol', 'blaster', 'Blaster', 70], ['pistol', 'hand', 'Hand Gun', 90],
  ['paintball', 'boba', 'Boba Gun', 100], ['slingshot', 'goal', 'Goalpost', 70], ['rifle', 'ak', 'AK-47', 90], ['rifle', 'tommy', 'Tommy Gun', 110],
  ['axe', 'shred', 'The Shred', 130], ['chainsaw', 'handsaw', 'Handsaw', 70], ['bow', 'compound', 'Compound Bow', 90], ['flashbang', 'disco', 'Disco Ball', 80],
  ['flashbang', 'camera', 'Camera', 60], ['minigun', 'laser', 'Laser Gun 3000', 140], ['uzi', 'water', 'Water Uzi', 70],
  ['knife', 'glass', 'Frostbite Knife', 10000000], ['katana', 'crystal', 'Frostbite Katana', 10000000], ['daggers', 'diamond', 'Frostbite Daggers', 10000000], ['scythe', 'ice', 'Frostbite Scythe', 10000000],
  // redesigned skins: the ids are old, so whoever had one keeps one (names in skins2.js)
  ['rifle', 'foamblaster', 'Foam Blaster', 35], ['rifle', 'plasma', 'Plasma Carbine', 100], ['pistol', 'flintlock', 'Flintlock', 60], ['pistol', 'raygun', 'Ray Pistol', 100],
  ['shotgun', 'blunderbuss', 'Blunderbuss', 60], ['sniper', 'railgun', 'Railgun', 160], ['knife', 'dragonfang', 'Dragon Fang', 100], ['katana', 'candycane', 'Candy Cane Katana', 60],
  ['katana', 'dragonblade', 'Dragonbone Blade', 110], ['scythe', 'dragonscythe', 'Dragonbone Scythe', 160], ['axe', 'viking', 'Viking Axe', 60], ['fists', 'bearpaw', 'Bear Paws', 35],
  ['rpg', 'shark', 'Shark Launcher', 100], ['grenade', 'snowball', 'Snowball', 12],
  ['sniper', 'nutcracker', 'Nutcracker Sniper', 60], ['sniper', 'longshot', 'Brass Longshot', 110], ['sniper', 'dragonbreath', 'Dragonbreath Sniper', 1000],
  // the Royal Key set
  ['rifle', 'royal', 'Royal Key Rifle', 1000], ['burst', 'royal', 'Royal Key Burst Rifle', 1000], ['shotgun', 'royal', 'Royal Key Shotgun', 1000], ['sniper', 'royal', 'Royal Key Sniper', 1000], ['energy', 'royal', 'Royal Key Energy Rifle', 1000], ['rpg', 'royal', 'Royal Key RPG', 1000], ['bow', 'royal', 'Royal Key Bow', 1000], ['revolver', 'royal', 'Royal Key Revolver', 1000], ['uzi', 'royal', 'Royal Key Uzi', 1000], ['epistols', 'royal', 'Royal Key Energy Pistols', 1000], ['pistol', 'royal', 'Royal Key Handgun', 1000], ['daggers', 'royal', 'Royal Key Daggers', 1000], ['axe', 'royal', 'Royal Key Battle Axe', 1000], ['knife', 'royal', 'Royal Key Claw', 1000], ['grenade', 'royal', 'Royal Key Lock Grenade', 1000],
];
// Pixel skin: the weapon rebuilt out of little cubes
function voxelize(parts) {
  const S = 0.026, cells = new Map(), box = new THREE.Box3(), cc = new THREE.Color();
  for (const g of parts) {
    g.computeBoundingBox();
    const b = g.boundingBox, c = g.attributes.color;
    for (let x = Math.floor(b.min.x / S); x <= Math.floor(b.max.x / S); x++)
      for (let y = Math.floor(b.min.y / S); y <= Math.floor(b.max.y / S); y++)
        for (let z = Math.floor(b.min.z / S); z <= Math.floor(b.max.z / S); z++) cells.set(x + ',' + y + ',' + z, [c.getX(0), c.getY(0), c.getZ(0)]);
  }
  const out = [];
  for (const [k, col] of cells) {
    const [x, y, z] = k.split(',').map(Number);
    if (cells.has(x + 1 + ',' + y + ',' + z) && cells.has(x - 1 + ',' + y + ',' + z) && cells.has(x + ',' + (y + 1) + ',' + z) && cells.has(x + ',' + (y - 1) + ',' + z) && cells.has(x + ',' + y + ',' + (z + 1)) && cells.has(x + ',' + y + ',' + (z - 1))) continue;
    const f = (x + y + z) & 1 ? 1 : 0.85;
    cc.setRGB(col[0] * f, col[1] * f, col[2] * f);
    out.push(part(new THREE.BoxGeometry(S, S, S), cc.getHex(), (x + 0.5) * S, (y + 0.5) * S, (z + 0.5) * S));
  }
  return out;
}
export function getWeaponData(key, theme, light) {
  const ck = (theme ? key + '|' + theme : key) + (light ? '|lo' : '');
  if (!cache[ck] || (cache[ck].temp && texReady(cache[ck].temp))) {
    if (TEXW[key]) theme = null;
    const b = buildModel(key, light || theme === 'pixel');
    if (theme === 'pixel') { b.parts = voxelize([...b.parts, ...Object.values(b.sub || {}).flatMap((sp) => sp.parts)]); b.sub = {}; }
    else if (theme && hasSkinModel(theme, key)) { const o = buildModel(key, true), sk = buildSkin(theme, light, key); b.parts = sk.parts; b.sub = sk.sub || {}; b.muzzle = sk.muzzle || o.muzzle; b.trail = sk.trail || null; b.dot = null; b.tex = sk.tex || null; b.wait = sk.wait || null; }
    const sub = {};
    const subParts = [];
    for (const [n, sp] of Object.entries(b.sub || {})) {
      subParts.push(...sp.parts.map((p) => p.clone()));
      const g = mergeGeometries(sp.parts);
      const pv = sp.pivot || [0, 0, 0];
      g.translate(-pv[0], -pv[1], -pv[2]);
      sub[n] = { geo: g, pivot: new THREE.Vector3(...pv) };
    }
    const all = mergeGeometries([...b.parts.map((p) => p.clone()), ...subParts]);
    const geo = mergeGeometries(b.parts);
    // where the trail runs: from the model, or for a bow from limb tip to limb tip, or grip to muzzle
    let trail = b.trail ? b.trail.map((v) => new THREE.Vector3(...v)) : null;
    if (!trail && key === 'bow' && all && all.attributes.position) { const P = all.attributes.position; let lo = 0, hi = 0; for (let i = 0; i < P.count; i++) { if (P.getY(i) < P.getY(lo)) lo = i; if (P.getY(i) > P.getY(hi)) hi = i; } const A = new THREE.Vector3().fromBufferAttribute(P, lo), B = new THREE.Vector3().fromBufferAttribute(P, hi); trail = [A, new THREE.Vector3(0, (A.y + B.y) / 2, Math.min(A.z, B.z) - 0.06), B]; }
    cache[ck] = { trail, geo, sub, all, muzzle: new THREE.Vector3(...b.muzzle), dot: b.dot ? new THREE.Vector3(...b.dot) : null, tex: b.tex || null, temp: TEXW[key] && !b.tex ? key : b.wait || false };
  }
  return cache[ck];
}
const skinMats = {};
const GLASSY = {}, ICE = {}; // no see-through glass or crystal looks any more
// pure neon colours (like a light saber blade) glow
const NEON = `{ vec3 vc = vColor.rgb; float neon = step(0.98, max(vc.r, max(vc.g, vc.b))) * step(min(vc.r, min(vc.g, vc.b)), 0.02); totalEmissiveRadiance += vc * neon * 2.2; }`;

// ---- theme lines (Camo, Toxic, Circuit, Inferno, Aurora, Galaxy): the weapon keeps its shape, the surface changes and some of it moves
export const SKIN_T = { value: 0 };
if (typeof requestAnimationFrame === 'function') { const tk = (t) => { SKIN_T.value = (t || 0) / 1000; requestAnimationFrame(tk); }; requestAnimationFrame(tk); }
const TH_HEAD = `float tL = dot(vColor.rgb, vec3(0.299, 0.587, 0.114)); float tKeep = step(vSurf.z, -0.01); vec3 th = diffuseColor.rgb; vec3 em = vec3(0.0);`;
const TH_TAIL = `diffuseColor.rgb = mix(th * (0.86 + 0.28 * gGrime), diffuseColor.rgb, tKeep); totalEmissiveRadiance += em * (1.0 - tKeep);`;
const THEME_GLSL = {
  camo: { r: 0.7, m: 0.05, src: `float c1 = dn(vOP * 14.0), c2 = dn(vOP * 14.0 + 31.0);
    th = c1 > 0.62 ? vec3(0.07, 0.055, 0.035) : c2 > 0.55 ? vec3(0.3, 0.25, 0.15) : c1 > 0.42 ? vec3(0.14, 0.2, 0.08) : vec3(0.22, 0.3, 0.13);
    th *= 0.75 + tL * 0.7;` },
  toxic: { r: 0.35, m: 0.2, src: `float w = dn(vOP * 18.0);
    float vein = 1.0 - smoothstep(0.0, 0.08, abs(sin(vOP.z * 55.0 + w * 7.0 - uSkinT * 3.0)));
    th = mix(vec3(0.025, 0.05, 0.025), vec3(0.1, 0.3, 0.05), w);
    em = vec3(0.35, 1.0, 0.1) * vein * (0.75 + 0.25 * sin(uSkinT * 5.0)) * 1.4;` },
  circuit: { r: 0.3, m: 0.6, src: `vec3 q = vOP * 45.0; vec3 f = abs(fract(q) - 0.5);
    float line = (1.0 - smoothstep(0.0, 0.07, min(f.x, min(f.y, f.z)))) * step(0.45, dh(floor(q * 0.5)));
    float pulse = smoothstep(0.82, 1.0, fract(vOP.z * 6.0 + dh(floor(q * 0.5)) - uSkinT * 0.9));
    th = mix(vec3(0.035, 0.04, 0.055), vec3(0.12, 0.13, 0.16), clamp(tL * 2.0, 0.0, 1.0));
    em = vec3(0.1, 0.9, 1.0) * line * (0.3 + 1.7 * pulse);` },
  inferno: { r: 0.55, m: 0.1, src: `float n = dn(vOP * 26.0 + vec3(0.0, -uSkinT * 0.5, uSkinT * 0.35)); float n2 = dn(vOP * 70.0 - vec3(uSkinT * 0.8));
    th = mix(vec3(0.05, 0.018, 0.012), vec3(0.3, 0.05, 0.015), smoothstep(0.2, 0.8, n));
    float crack = smoothstep(0.55, 0.61, n) * (1.0 - smoothstep(0.61, 0.7, n)) * 3.5 + smoothstep(0.8, 0.92, n2) * 0.7;
    em = vec3(1.0, 0.36, 0.04) * crack * (0.8 + 0.4 * sin(uSkinT * 3.0 + vOP.z * 20.0));` },
  aurora: { r: 0.25, m: 0.55, src: `vec3 hue = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + vOP.z * 2.2 + vOP.y * 3.0 + uSkinT * 0.18));
    th = mix(vec3(0.04), hue, 0.55 + clamp(tL * 0.6, 0.0, 0.4)); em = hue * 0.22;` },
  galaxy: { r: 0.2, m: 0.3, src: `float neb = dn(vOP * 9.0 + vec3(uSkinT * 0.05)); float neb2 = dn(vOP * 22.0 - vec3(uSkinT * 0.08));
    th = mix(vec3(0.02, 0.01, 0.06), vec3(0.18, 0.05, 0.35), neb) + vec3(0.0, 0.08, 0.2) * neb2 * 0.6;
    vec3 cell = floor(vOP * 180.0); float st = step(0.975, dh(cell)); float tw = 0.5 + 0.5 * sin(uSkinT * 4.0 + dh(cell + 3.0) * 40.0);
    em = th * 0.35 + vec3(0.6, 0.4, 1.0) * pow(neb2, 3.0) * 0.8 + vec3(1.0) * st * tw * 2.5;` },
};
export const isThemeLine = (t) => !!THEME_GLSL[t];
// cut gems: every flat side is its own facet. The look goes INTO the stone: two layers of inner facets that move against each other when you turn it,
// bright edges, a touch of rainbow where light splits, sparks that jump from facet to facet, and a slow wave of light along the weapon
const GEM_FN = `varying vec3 vOV; uniform float uSkinT;
vec3 gemCell(vec3 p) { vec4 x = vec4(dot(p, vec3(0.62, 0.71, 0.33)), dot(p, vec3(-0.75, 0.38, 0.54)), dot(p, vec3(0.21, -0.64, 0.74)), dot(p, vec3(0.05, 0.33, -0.94))) * 24.0 + vec4(0.13, 0.41, 0.77, 0.29);
  vec4 i = floor(x), f = fract(x); vec4 d = min(f, 1.0 - f); float e = min(min(d.x, d.y), min(d.z, d.w)); float h = fract(sin(dot(i, vec4(12.99, 78.23, 37.72, 9.15))) * 43758.55); return vec3(h, 1.0 - smoothstep(0.0, 0.05, e), fract(h * 57.31)); }`;
const GEM_SRC = `if (vSurf.z < -1.5) {
  vec3 oV = normalize(vOV), oN = normalize(cross(dFdx(vOP), dFdy(vOP))); if (dot(oN, oV) < 0.0) oN = -oN;
  float nv = clamp(dot(oN, oV), 0.0, 1.0), fr = pow(1.0 - nv, 3.0); vec3 rd = refract(-oV, oN, 0.6), tint = vColor.rgb, deep = tint * tint * 0.07 + tint * 0.018;
  vec3 g1 = gemCell(vOP + rd * 0.010), g2 = gemCell(vOP * 0.72 + rd * 0.034 + 3.7);
  float lit = 0.5 + 0.5 * dot(oN, normalize(vec3(0.35, 0.85, 0.4)));
  vec3 body = mix(deep, tint * 1.12, clamp(0.03 + 0.55 * pow(g1.x, 2.2) + 0.5 * g2.x * g2.x * lit * lit, 0.0, 1.0)); body += (tint * 0.5 + 0.5) * smoothstep(0.93, 1.0, g1.x) * lit * 0.5;
  vec3 split = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + nv * 1.3 + g2.x));
  float wave = pow(max(0.0, sin(vOP.z * 7.0 + vOP.y * 2.0 - uSkinT * 1.7)), 18.0);
  float tw = pow(0.5 + 0.5 * sin(dot(oV, vec3(37.0, 51.0, 43.0)) * (0.6 + g1.z) + g1.x * 40.0), 42.0) * step(0.55, g1.z);
  totalEmissiveRadiance = body * body * 0.55 + body * 0.16 + tint * wave * 0.3 + (tint * 0.8 + 0.12) * (g1.y * 0.15 + g2.y * 0.05) + mix(tint, vec3(1.0), 0.15) * fr * 0.4 + split * tint * (g1.y * 0.12 + fr * 0.35) + vec3(1.0) * tw * 1.2;
  diffuseColor.rgb = body * 0.12; roughnessFactor = 0.07; metalnessFactor = 0.0;
}`;
// royal gold: scrolls engraved into every gold surface, and a glint that travels over the weapon
const ROYAL_FN = `uniform float uSkinT;
float scroll(vec2 uv) { vec2 i = floor(uv), f = fract(uv) - 0.5; if (mod(i.x + i.y, 2.0) > 0.5) f.x = -f.x; if (mod(i.y, 2.0) > 0.5) f.y = -f.y; float r = length(f), a = atan(f.y, f.x) / 6.2832; float s = abs(fract(r * 3.4 - a) - 0.5) * 2.0;
  float l = smoothstep(0.62, 0.9, s) * smoothstep(0.47, 0.4, r); l = max(l, smoothstep(0.075, 0.045, r)); vec2 c = abs(f); l = max(l, smoothstep(0.035, 0.015, abs(length(c - 0.5) - 0.12))); return l; }`;
const ROYAL_SRC = `{ float gold = step(0.75, vSurf.y) * step(-0.01, vSurf.z) * smoothstep(0.1, 0.3, vColor.r - vColor.b);
  vec3 oN = abs(normalize(cross(dFdx(vOP), dFdy(vOP)))); vec2 uv = (oN.x > oN.y && oN.x > oN.z ? vOP.zy : oN.y > oN.z ? vOP.zx : vOP.xy) * 27.0;
  float near = smoothstep(0.42, 0.12, max(fwidth(uv.x), fwidth(uv.y))) * gold, l0 = scroll(uv), l1 = scroll(uv + vec2(0.035, -0.045));
  diffuseColor.rgb *= 1.0 - 0.62 * l0 * near; roughnessFactor = clamp(roughnessFactor + l0 * near * 0.28, 0.07, 1.0);
  totalEmissiveRadiance += vec3(1.0, 0.72, 0.28) * clamp(l0 - l1, -0.25, 1.0) * near * 0.3;
  float sw = fract((vOP.z * 0.9 + vOP.y * 0.7) - uSkinT * 0.42); sw = smoothstep(0.0, 0.05, sw) * smoothstep(0.13, 0.05, sw);
  totalEmissiveRadiance += (vec3(1.0, 0.86, 0.5) * gold + vColor.rgb * 0.9 * step(vSurf.y, 0.6)) * sw * 0.5; }`;
// the light that comes back out of a stone has the stone's colour; only the hardest glints stay white
const GEM_OUT = `if (vSurf.z < -1.5) { vec3 h = vColor.rgb / max(0.001, max(vColor.r, max(vColor.g, vColor.b))); float L = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); h = mix(h * h, h, smoothstep(0.1, 0.9, L)); outgoingLight = mix(outgoingLight, h * L, 0.86 * (1.0 - smoothstep(1.3, 2.6, L))) * 0.94; }\n#include <opaque_fragment>`;
const withTime = (m, fn, ov = false) => { const ob = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { ob(sh, r); sh.uniforms.uSkinT = SKIN_T; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + fn); if (ov) { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', GEM_OUT); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOV;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOV = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz - position;'); } }; return m; };
export function skinMaterial(theme) {
  if (skinMats[theme]) return skinMats[theme];
  if (theme === 'gem') return (skinMats[theme] = withTime(gunShader(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.9, envMapIntensity: 1.7 }), { key: 'gem', extra: NEON + GEM_SRC, clean: true }), GEM_FN, true));
  if (theme === 'royal' || theme === 'keytana' || theme === 'keythe') { const m = withTime(gunShader(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.9, envMapIntensity: 1.7 }), { key: 'royal', extra: NEON + ROYAL_SRC, clean: true }), ROYAL_FN); m.emissive.setHex(0x2e1d02); return (skinMats[theme] = m); }
  if (THEME_GLSL[theme]) {
    const T = THEME_GLSL[theme], m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: T.r, metalness: T.m, envMapIntensity: 1.4 });
    gunShader(m, { key: 'th_' + theme, extra: TH_HEAD + '{ ' + T.src + ' }' + TH_TAIL, clean: true });
    const ob = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { ob(sh, r); sh.uniforms.uSkinT = SKIN_T; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSkinT;'); };
    return (skinMats[theme] = m);
  }
  if (ICE[theme]) { // glowing ice: light inside, bright edges
    const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.07, metalness: 0.0, transparent: true, opacity: 0.93, envMapIntensity: 1.7, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 0.35, iridescenceIOR: 1.4 });
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float fr = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 1.8); totalEmissiveRadiance += vColor.rgb * (0.34 + fr * 0.95) + vec3(0.25, 0.5, 0.6) * fr * 0.4;'); };
    m.customProgramCacheKey = () => 'skin_ice';
    return (skinMats[theme] = m);
  }
  const glass = GLASSY[theme], gold = theme === 'royal' || theme === 'keytana' || theme === 'keythe' || theme === 'brass' || theme === 'owner', flat = theme === 'disco' || theme === 'pixel';
  const m = glass ? new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.74, envMapIntensity: 2.4, iridescence: 0.7, iridescenceIOR: 1.6, clearcoat: 1 })
    : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: theme === 'disco' ? 0.12 : 0.4, metalness: theme === 'disco' ? 0.95 : 0.2, flatShading: flat, envMapIntensity: gold ? 1.6 : 1.25 });
  if (glass || flat) {
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + NEON); };
    m.customProgramCacheKey = () => 'skin_neon_' + (glass ? 'g' : 'f');
  } else gunShader(m, { key: 'neon', extra: NEON, clean: gold && theme !== 'brass' });
  if (gold && theme !== 'brass') m.emissive.setHex(0x2e1d02); // polished, always a bit bright
  return (skinMats[theme] = m);
}
export const baseGunMaterial = gunShader(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.28, envMapIntensity: 1.25 }), { key: 'base' });
const wrapMats = {};
const wrapTex = {};
function wrapTexture(wrap) {
  const kind = wrap.pattern, P = wrap.pal || [];
  if (wrapTex[wrap.id]) return wrapTex[wrap.id];
  const N = 256, c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  let seed = 7;
  const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const blobs = (cols, n, r0, r1) => {
    for (const col of cols) for (let i = 0; i < n; i++) {
      g.fillStyle = col;
      const x = R() * N, y = R() * N, r = r0 + R() * (r1 - r0);
      for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g.beginPath(); g.ellipse(x + ox, y + oy, r, r * (0.5 + R() * 0.6), R() * 3, 0, Math.PI * 2); g.fill(); }
    }
  };
  const stripes = (bg, col, n, w, wav) => {
    g.fillStyle = bg; g.fillRect(0, 0, N, N);
    g.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const y0 = (i / n) * N + R() * 10, ww = w * (0.5 + R());
      g.beginPath(); g.moveTo(0, y0);
      for (let x = 0; x <= N; x += 8) g.lineTo(x, y0 + Math.sin((x / N) * Math.PI * 2 * 2 + i) * wav);
      for (let x = N; x >= 0; x -= 8) g.lineTo(x, y0 + ww * (0.4 + 0.6 * Math.abs(Math.sin(x * 0.05 + i))) + Math.sin((x / N) * Math.PI * 4 + i) * wav);
      g.fill();
    }
  };
  switch (kind) {
    case 'camo_': break;
    case 'tiger': stripes('#f08a1c', '#1a1208', 9, 10, 18); break;
    case 'zebra': stripes('#f4f4f4', '#151515', 10, 11, 22); break;
    case 'carbon': {
      for (let y = 0; y < N; y += 16) for (let x = 0; x < N; x += 16) {
        const gr = g.createLinearGradient(x, y, x + 16, y + 16);
        const k = ((x + y) / 16) % 2;
        gr.addColorStop(0, k ? '#2b2f35' : '#16181c'); gr.addColorStop(1, k ? '#16181c' : '#2b2f35');
        g.fillStyle = gr; g.fillRect(x, y, 16, 16);
      }
      break;
    }
    case 'galaxy': {
      const gr = g.createLinearGradient(0, 0, N, N);
      gr.addColorStop(0, '#120a3a'); gr.addColorStop(0.5, '#3a1580'); gr.addColorStop(1, '#0b2a6b');
      g.fillStyle = gr; g.fillRect(0, 0, N, N);
      g.globalAlpha = 0.35; blobs(['#c04cff', '#3aa0ff', '#ff5ad0'], 5, 20, 50); g.globalAlpha = 1;
      for (let i = 0; i < 160; i++) { g.fillStyle = R() < 0.8 ? '#fff' : '#ffe27a'; const s = R() < 0.9 ? 1.5 : 3; g.fillRect(R() * N, R() * N, s, s); }
      break;
    }
    case 'lava': {
      g.fillStyle = '#1b0f0c'; g.fillRect(0, 0, N, N);
      g.strokeStyle = '#ff6a12'; g.lineCap = 'round';
      for (let i = 0; i < 26; i++) { g.lineWidth = 2 + R() * 5; g.beginPath(); let x = R() * N, y = R() * N; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (R() - 0.5) * 60; y += (R() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
      g.strokeStyle = '#ffd23f'; g.lineWidth = 1.2; g.globalAlpha = 0.8;
      for (let i = 0; i < 14; i++) { g.beginPath(); let x = R() * N, y = R() * N; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (R() - 0.5) * 40; y += (R() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
      g.globalAlpha = 1;
      break;
    }
    case 'ocean': {
      g.fillStyle = '#0d4f8a'; g.fillRect(0, 0, N, N);
      for (let i = 0; i < 14; i++) { g.strokeStyle = i % 2 ? '#2fa4e0' : '#7fd8ff'; g.lineWidth = 3 + R() * 3; g.beginPath(); const y0 = (i / 14) * N; for (let x = 0; x <= N; x += 4) g.lineTo(x, y0 + Math.sin((x / N) * Math.PI * 6 + i) * 6); g.stroke(); }
      break;
    }
    case 'candy': {
      g.fillStyle = '#fff'; g.fillRect(0, 0, N, N);
      g.fillStyle = '#ff4f9a';
      for (let i = -N; i < N * 2; i += 42) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 20, 0); g.lineTo(i + 20 - N, N); g.lineTo(i - N, N); g.fill(); }
      g.fillStyle = '#7fd8ff';
      for (let i = -N + 26; i < N * 2; i += 42) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 6, 0); g.lineTo(i + 6 - N, N); g.lineTo(i - N, N); g.fill(); }
      break;
    }
    case 'damascus': {
      g.fillStyle = '#7c838c'; g.fillRect(0, 0, N, N);
      for (let i = 0; i < 40; i++) { g.strokeStyle = i % 2 ? '#c9d0d8' : '#4b5159'; g.lineWidth = 2.5; g.beginPath(); const y0 = (i / 40) * N; for (let x = 0; x <= N; x += 4) g.lineTo(x, y0 + Math.sin((x / N) * Math.PI * 4 + i * 0.4) * 10 + Math.sin((x / N) * Math.PI * 10) * 3); g.stroke(); }
      break;
    }
    case 'circuit': {
      g.fillStyle = '#06140e'; g.fillRect(0, 0, N, N);
      g.strokeStyle = '#2bff88'; g.fillStyle = '#2bff88'; g.lineWidth = 2;
      for (let i = 0; i < 34; i++) {
        let x = Math.round(R() * 16) * 16, y = Math.round(R() * 16) * 16;
        g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 3; k++) { if (R() < 0.5) x += (R() < 0.5 ? -1 : 1) * 32; else y += (R() < 0.5 ? -1 : 1) * 32; g.lineTo(x, y); }
        g.stroke(); g.beginPath(); g.arc(x, y, 3.5, 0, Math.PI * 2); g.fill();
      }
      break;
    }
    case 'leopard': g.fillStyle = '#e0b060'; g.fillRect(0, 0, N, N); blobs(['#2a1a0c'], 26, 6, 11); g.globalAlpha = 0.6; blobs(['#a86b2a'], 20, 4, 7); g.globalAlpha = 1; break;
    case 'camo': { const pl = P.length ? P : ['#5d6b3a', '#3e4a26', '#8a7d52', '#2a2f1c', '#6e7c45']; g.fillStyle = pl[0]; g.fillRect(0, 0, N, N); blobs(pl.slice(1), 9, 14, 34); break; }
    case 'digital': {
      g.fillStyle = P[0]; g.fillRect(0, 0, N, N);
      for (let i = 0; i < 900; i++) { g.fillStyle = P[1 + Math.floor(R() * 3)]; const x = Math.floor(R() * 32) * 8, y = Math.floor(R() * 32) * 8; g.fillRect(x, y, 8 * (1 + Math.floor(R() * 3)), 8); }
      break;
    }
    case 'stripes': {
      g.fillStyle = P[0]; g.fillRect(0, 0, N, N); g.fillStyle = P[1];
      for (let i = -N; i < N * 2; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 28, 0); g.lineTo(i + 28 - N, N); g.lineTo(i - N, N); g.fill(); }
      break;
    }
    case 'dots': {
      g.fillStyle = P[0]; g.fillRect(0, 0, N, N); g.fillStyle = P[1];
      const big = wrap.id === 'w_dalmatian';
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { if (big && R() < 0.5) continue; g.beginPath(); g.arc(x * 32 + (y % 2) * 16 + 16, y * 32 + 16, big ? 5 + R() * 8 : 8, 0, Math.PI * 2); g.fill(); }
      break;
    }
    case 'checker': for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = P[(x + y) % 2]; g.fillRect(x * 32, y * 32, 32, 32); } break;
    case 'hex': {
      g.fillStyle = P[0]; g.fillRect(0, 0, N, N); g.strokeStyle = P[1]; g.lineWidth = 3;
      const r = 16, h = r * Math.sqrt(3);
      for (let row = -1; row < 11; row++) for (let col = -1; col < 11; col++) {
        const cx = col * r * 1.5, cy = row * h + (col % 2 ? h / 2 : 0);
        g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); g.stroke();
      }
      break;
    }
    case 'grad': { const gr = g.createLinearGradient(0, 0, N, N); P.forEach((c, i) => gr.addColorStop(i / Math.max(1, P.length - 1), c)); g.fillStyle = gr; g.fillRect(0, 0, N, N); if (wrap.metal) { g.globalAlpha = 0.25; g.fillStyle = '#fff'; for (let i = 0; i < 30; i++) g.fillRect(R() * N, R() * N, 2, 2); g.globalAlpha = 1; } break; }
    case 'marble': {
      g.fillStyle = P[0]; g.fillRect(0, 0, N, N); g.strokeStyle = P[1];
      for (let i = 0; i < 16; i++) { g.lineWidth = 0.6 + R() * 2.2; g.globalAlpha = 0.4 + R() * 0.6; g.beginPath(); let x = R() * N, y = R() * N; g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (R() - 0.3) * 40; y += (R() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
      g.globalAlpha = 1;
      break;
    }
    case 'snake': {
      g.fillStyle = P[0]; g.fillRect(0, 0, N, N);
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = (x * 7 + y * 3) % 5 === 0 ? P[1] : 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(x * 16 + (y % 2) * 8, y * 16, 7, 6, 0, 0, Math.PI * 2); g.fill(); }
      break;
    }
    case 'flames': {
      g.fillStyle = P[0]; g.fillRect(0, 0, N, N);
      for (const [col, sc] of [[P[1], 1], [P[2], 0.55]]) {
        g.fillStyle = col;
        for (let i = 0; i < 6; i++) { const x0 = i * 46 + 10; g.beginPath(); g.moveTo(x0 - 20 * sc, N); g.quadraticCurveTo(x0 - 30 * sc, N * (1 - 0.5 * sc), x0, N * (1 - 0.95 * sc)); g.quadraticCurveTo(x0 + 26 * sc, N * (1 - 0.45 * sc), x0 + 20 * sc, N); g.fill(); }
      }
      break;
    }
    case 'hearts': {
      g.fillStyle = P[0]; g.fillRect(0, 0, N, N); g.fillStyle = P[1]; g.font = '28px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) g.fillText('❤', x * 44 + (y % 2) * 22 + 12, y * 44 + 20);
      break;
    }
    case 'stars': {
      g.fillStyle = P[0]; g.fillRect(0, 0, N, N); g.fillStyle = P[1];
      const star = (cx, cy, r) => { g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, rr = k % 2 ? r * 0.45 : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.fill(); };
      for (let i = 0; i < 22; i++) star(R() * N, R() * N, 4 + R() * 9);
      break;
    }
    case 'plaid': {
      g.fillStyle = P[0]; g.fillRect(0, 0, N, N);
      g.globalAlpha = 0.55; g.fillStyle = P[1];
      for (let i = 0; i < N; i += 64) { g.fillRect(i, 0, 26, N); g.fillRect(0, i, N, 26); }
      g.globalAlpha = 0.35; g.fillStyle = '#fff';
      for (let i = 40; i < N; i += 64) { g.fillRect(i, 0, 3, N); g.fillRect(0, i, N, 3); }
      g.globalAlpha = 1;
      break;
    }
    case 'owner': {
      // Abdulloh's owner skin: black + gold with the AD logo
      g.fillStyle = '#0b0b0d'; g.fillRect(0, 0, N, N);
      g.strokeStyle = '#ffd23f'; g.lineWidth = 3;
      for (let i = -N; i < N * 2; i += 48) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + N, N); g.stroke(); }
      g.globalAlpha = 0.5; g.lineWidth = 1;
      for (let i = -N + 24; i < N * 2; i += 48) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + N, N); g.stroke(); }
      g.globalAlpha = 1;
      const img = new Image();
      img.onload = () => {
        for (const [x, y] of [[64, 64], [192, 192], [192, 64], [64, 192]]) {
          g.save(); g.beginPath(); g.arc(x, y, 34, 0, Math.PI * 2); g.fillStyle = '#ffd23f'; g.fill(); g.clip();
          g.drawImage(img, x - 25, y - 13, 50, 26.3); g.restore();
          g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 34, 0, Math.PI * 2); g.stroke();
        }
        if (wrapTex[wrap.id]) wrapTex[wrap.id].needsUpdate = true;
      };
      img.src = 'assets/brand/ad.svg';
      break;
    }
    case 'rainbow': {
      const gr = g.createLinearGradient(0, 0, N, N);
      ['#ff3b3b', '#ff9b2b', '#ffe23b', '#4be05b', '#3aa0ff', '#8a4fff', '#ff3b3b'].forEach((col, i, a) => gr.addColorStop(i / (a.length - 1), col));
      g.fillStyle = gr; g.fillRect(0, 0, N, N);
      break;
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return (wrapTex[kind] = t);
}
export function wrapMaterial(wrap) {
  if (!wrap || wrap.id === 'w_none') return baseGunMaterial;
  if (!wrapMats[wrap.id]) {
    if (wrap.pattern) {
      const tex = wrapTexture(wrap);
      const m = new THREE.MeshStandardMaterial({
        vertexColors: true, map: tex, roughness: wrap.metal ? 0.26 : 0.45, metalness: wrap.metal ? 0.85 : 0.08, envMapIntensity: wrap.metal ? 1.5 : 1.2,
        emissive: wrap.glow ? 0xffffff : 0x000000, emissiveMap: wrap.glow ? tex : null, emissiveIntensity: wrap.glow || 0,
      });
      const scale = (wrap.scale || 3.2).toFixed(2);
      gunShader(m, { wrap: 2, key: 'w', scale });
      wrapMats[wrap.id] = m;
    } else {
      wrapMats[wrap.id] = gunShader(new THREE.MeshStandardMaterial({
        vertexColors: true, color: wrap.color, roughness: wrap.metal ? 0.24 : 0.42, metalness: wrap.metal ? 0.74 : 0.1, emissive: wrap.glow || (wrap.metal ? new THREE.Color(wrap.color).multiplyScalar(0.1) : 0x000000), envMapIntensity: wrap.metal ? 1.6 : 1.2,
      }), { wrap: 1, key: 'c' });
    }
  }
  return wrapMats[wrap.id];
}
export function wrapSwatch(wrap) {
  if (wrap.pattern) { const t = wrapTexture(wrap); return `url(${t.image.toDataURL()}) center/cover`; }
  return '#' + (wrap.color || 0xffffff).toString(16).padStart(6, '0');
}
const dotMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });

// returns a Group; moving parts (mag, pump, bolt, cyl, barrels, rocket) are in userData.subs
export function makeWeaponMesh(key0, { material = baseGunMaterial, dot = false, shadow = false, skin = null, light = false } = {}) {
  const key = realKey(key0);
  if (TEXW[key]) skin = null;
  const d = getWeaponData(key, skin, light);
  if (skin) material = skinMaterial(skin);
  if (d.tex) { material = texMaterial(d.tex); if (!d.geo.attributes.uv && d.geo.attributes.tuv) d.geo.setAttribute('uv', d.geo.attributes.tuv); }
  const g = new THREE.Group();
  const main = new THREE.Mesh(d.geo, material);
  main.castShadow = shadow;
  g.add(main);
  g.userData.subs = {};
  for (const [n, s] of Object.entries(d.sub)) {
    const m = new THREE.Mesh(s.geo, material);
    m.position.copy(s.pivot);
    m.userData.base = s.pivot.clone();
    m.castShadow = shadow;
    g.add(m);
    g.userData.subs[n] = m;
  }
  g.userData.muzzle = d.muzzle;
  g.userData.trail = d.trail || null;
  if (dot && d.dot && (!skin || skin === 'pixel')) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.006, 0.002), dotMat);
    m.position.copy(d.dot);
    g.add(m);
  }
  return g;
}


// ---------------------------------------------------------------- charms (little keychains that hang off your weapons)
const linkGeo = new THREE.TorusGeometry(0.012, 0.004, 6, 12);
const chainMat = new THREE.MeshStandardMaterial({ color: 0xc9ccd1, metalness: 0.9, roughness: 0.3 });
export const CHARM_SWING = [];
let figure = null; // makes the tiny avatar (character.js fills this in)
export const setCharmFigure = (f) => { figure = f; };
const hookGeo = new THREE.TorusGeometry(0.014, 0.0035, 6, 14);
let charmLook = (ch) => ch.avatar || null;
export const setCharmLook = (f) => { charmLook = f; };
export function attachCharm(gun, ch) {
  if (!ch || !gun) return null;
  const box = new THREE.Box3();
  gun.traverse((o) => { if (o.isMesh && o.geometry) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone(); if (o !== gun) b.applyMatrix4(o.matrix); box.union(b); } });
  if (box.isEmpty()) return null;
  const pivot = new THREE.Group();
  // near the front on the left side, so you see it while you play
  pivot.position.set(Math.max(box.min.x, -0.06) - 0.012, box.min.y + (box.max.y - box.min.y) * 0.7, box.min.z + (box.max.z - box.min.z) * (box.max.z - box.min.z > 0.6 ? 0.4 : 0.6));
  const holder = new THREE.Group();
  pivot.add(holder);
  for (let i = 0; i < 2; i++) { const l = new THREE.Mesh(linkGeo, chainMat); l.position.y = -0.016 - i * 0.02; l.rotation.y = i % 2 ? Math.PI / 2 : 0; holder.add(l); }
  // the player the charm belongs to, as a tiny figure (hat, hair, clothes: everything they wear right now)
  const hook = new THREE.Mesh(hookGeo, new THREE.MeshStandardMaterial({ color: ch.color || '#ffd23f', metalness: 0.9, roughness: 0.25 }));
  hook.position.y = -0.056; holder.add(hook); pivot.userData.hook = hook;
  const fig = figure(charmLook(ch)), s = 0.068;
  const fb = new THREE.Box3().setFromObject(fig);
  fig.scale.setScalar(s);
  fig.position.y = -0.064 - Math.min(2.6, fb.max.y) * s;
  fig.rotation.y = Math.PI * 0.82;
  holder.add(fig);
  pivot.userData.charm = true;
  gun.add(pivot);
  CHARM_SWING.push(holder);
  holder.userData.ph = Math.random() * 6;
  return pivot;
}
export function swingCharms(t) {
  for (let i = CHARM_SWING.length - 1; i >= 0; i--) {
    const h = CHARM_SWING[i];
    if (!h.parent || !h.parent.parent) { CHARM_SWING.splice(i, 1); continue; }
    h.rotation.x = Math.sin(t * 3.1 + h.userData.ph) * 0.35;
    h.rotation.z = Math.sin(t * 2.3 + h.userData.ph * 1.7) * 0.25;
  }
}

// ---------------------------------------------------------------- projectiles (arrows, bolts, paintballs, rocks, flares, grenades)
const projGeo = {};
const projMats = {};
export function makeProjMesh(kind) {
  if (!projGeo[kind]) {
    const P = {
      arrow: [bx(0.012, 0.012, 0.75, 0xcfb58a, 0, 0, 0), bx(0.03, 0.03, 0.06, SILVER, 0, 0, -0.39), bx(0.004, 0.05, 0.1, RED, 0, 0, 0.33)],
      bolt: [bx(0.014, 0.014, 0.42, SILVER, 0, 0, 0), bx(0.03, 0.04, 0.04, RED, 0, 0, -0.22)],
      ball: [part(new THREE.SphereGeometry(0.06, 10, 8), 0xff3bd0, 0, 0, 0)],
      rock: [part(new THREE.DodecahedronGeometry(0.06), 0x8a8f98, 0, 0, 0)],
      flare: [part(new THREE.SphereGeometry(0.07, 10, 8), 0xffb32b, 0, 0, 0)],
      nade: [part(new THREE.SphereGeometry(0.07, 10, 8), 0x56663f, 0, 0, 0), bx(0.02, 0.04, 0.02, BLACK, 0, 0.07, 0)],
      dagger: [bx(0.03, 0.035, 0.1, BLACK, 0, 0, 0.1), bx(0.06, 0.02, 0.015, GOLD, 0, 0, 0.045), bx(0.01, 0.04, 0.17, 0xd4dbe3, 0, 0, -0.05), part(new THREE.ConeGeometry(0.02, 0.06, 4), 0xd4dbe3, 0, 0, -0.16, -HALF)],
      missile: [cyl(0.08, 0.4, 0x17171d, 0, 0, 0.05, HALF), part(new THREE.ConeGeometry(0.08, 0.2, 10), 0xff2020, 0, 0, -0.25, -HALF), bx(0.2, 0.02, 0.08, GOLD, 0, 0, 0.2), bx(0.02, 0.2, 0.08, GOLD, 0, 0, 0.2)],
      spark: [part(new THREE.IcosahedronGeometry(0.07, 1), 0x7ffcff, 0, 0, 0)],
      plasma: [part(new THREE.IcosahedronGeometry(0.085, 2).scale(0.8, 0.8, 1.7), 0xffb45a, 0, 0, 0)],
      bouncy: [part(new THREE.IcosahedronGeometry(0.07, 2), 0xff5a4a, 0, 0, 0)],
      star: [part(new THREE.OctahedronGeometry(0.13, 0).scale(1, 1, 0.45), 0xffe27a, 0, 0, 0), part(new THREE.OctahedronGeometry(0.1, 0).scale(1, 1, 0.45), 0xffc93a, 0, 0, 0, 0, 0, Math.PI / 4)],
      void: [part(new THREE.IcosahedronGeometry(0.17, 2), 0x120820, 0, 0, 0), part(new THREE.TorusGeometry(0.25, 0.022, 8, 28), 0xc04cff, 0, 0, 0, 0.5)],
      frost: [part(new THREE.OctahedronGeometry(0.2, 0).scale(0.6, 0.6, 1.5), 0xc9f0ff, 0, 0, 0), part(new THREE.OctahedronGeometry(0.15, 0).scale(1.2, 0.5, 0.6), 0x7fd0ff, 0, 0, 0.05)],
      spear: [part(new THREE.CylinderGeometry(0.022, 0.022, 1.7, 8), 0x5c351c, 0, 0, 0.15, HALF), part(new THREE.ConeGeometry(0.06, 0.36, 4), 0xcfd6de, 0, 0, -0.86, -HALF), part(new THREE.CylinderGeometry(0.034, 0.034, 0.08, 10), 0xffc93a, 0, 0, -0.68, HALF), part(new THREE.SphereGeometry(0.05, 8, 6), 0xc9252b, 0, 0, -0.6)],
    }[kind] || [part(new THREE.SphereGeometry(0.06, 8, 6), 0xffffff, 0, 0, 0)];
    projGeo[kind] = mergeGeometries(P);
    projGeo[kind].computeVertexNormals();
  }
  const glow = { flare: 0xff7a00, spark: 0x33f6ff, missile: 0xff3000, plasma: 0xff8a1f, star: 0xffb020, void: 0x4a1a80, frost: 0x3aa0e0 }[kind];
  if (glow && !projMats[kind]) projMats[kind] = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: glow, emissiveIntensity: kind === 'missile' ? 0.35 : 1.5 });
  return new THREE.Mesh(projGeo[kind], glow ? projMats[kind] : baseGunMaterial);
}

export { attachAura, updateAuras } from './gunaura.js';
