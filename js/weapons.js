import * as THREE from 'three';
import { mergeGeometries as merge3 } from 'three/addons/utils/BufferGeometryUtils.js';
// joins parts even when one of them misses something the others have (a colour, a texture spot, an index)
function mergeGeometries(P) {
  const names = new Map(); let idx = 0; for (const g of P) { if (g.index) idx++; for (const n in g.attributes) if (!names.has(n)) names.set(n, g.attributes[n]); }
  let same = idx === 0 || idx === P.length; for (const g of P) for (const n of names.keys()) if (!g.attributes[n]) same = false; if (same) return merge3(P);
  return merge3(P.map((g0) => { const g = idx && idx !== P.length && g0.index ? g0.toNonIndexed() : g0, c = g.attributes.position.count; for (const [n, a] of names) if (!g.attributes[n]) g.setAttribute(n, new THREE.BufferAttribute(new a.array.constructor(c * a.itemSize).fill(n === 'color' ? 1 : 0), a.itemSize, a.normalized)); return g; }));
}
import { gunShader, surfOf } from './detail.js';
import { MORE, MORE_SKIN } from './gunparts.js';
import { setModelTools, hasModel, buildModel, hasSkinModel, buildSkin } from './models.js';
import './models3.js';
import { TEXW, texReady, texMaterial } from './texmodels.js';
import { sunWeaponMesh } from './sunweapon.js';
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
  crownblade: { name: 'RIFT SABER', short: 'CB', type: 'melee', snd: 'heavy', dmg: 150, backstab: 150, rate: 0.5, range: 6.5, arc: -0.1, speed: 1.28, draw: 0.3, swing: 0.42, hands: 'melee', long: true, multi: true, owner: true, desc: 'OWNER WEAPON. Giant hitbox, one hit kills everyone in front of you.' },
  doom: { name: 'RUIN LAUNCHER', short: 'DM', type: 'gun', proj: { speed: 70, grav: 0, kind: 'missile', radius: 13, explode: true }, dmg: 250, head: 1, rate: 0.45, mag: 4, reload: 1.6, spread: 0.003, adsSpread: 0.001, moveSpread: 0.008, recoil: 0.07, range: 300, falloff: [300, 300, 1], adsFov: 0.8, speed: 1, draw: 0.45, hands: 'shoulder', fore: -0.3, sight: [0.2, -0.15], snd: 'doom', rel: 'rocket', owner: true, desc: 'OWNER WEAPON. Huge explosions, 4 rockets per mag.' },
  thunder: { name: 'STORM FIST', short: 'TH', type: 'gun', proj: { speed: 150, grav: 0, kind: 'spark', radius: 5, explode: true }, dmg: 110, head: 1, rate: 0.22, mag: 8, reload: 1.2, spread: 0.004, adsSpread: 0.001, moveSpread: 0.01, recoil: 0.04, range: 300, falloff: [300, 300, 1], adsFov: 0.85, speed: 1.1, draw: 0.3, hands: 'one', sight: [0.092, -0.25], snd: 'thunder', rel: 'mag', owner: true, desc: 'OWNER WEAPON. Explosive lightning shots.' },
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
  davidsun: { name: "DAVID'S WEAPON", short: 'DW', type: 'gun', auto: true, sun: true, inf: true, beam: true, tracer: 0xffd21a, dmg: 5, head: 1.2, rate: 0.05, mag: 999, reload: 1, spread: 0.012, adsSpread: 0.004, moveSpread: 0.012, recoil: 0.002, range: 150, falloff: [60, 120, 0.85], adsFov: 0.85, speed: 1.05, draw: 0.35, hands: 'none', vmScale: 0.32, hip: [0.2, -0.02, -0.5], adsSide: [0.2, -0.02, -0.5], sight: [0.11, -0.05], snd: 'sunzap', rel: 'mag', gift: true, desc: 'A sun on your back. 5 damage, 20 laser shots a second, never runs out. Made for David.' },
  bloodrose: { name: "AUGUST'S BLOOD ROSE", short: 'BR', type: 'gun', auto: true, inf: true, tracer: 0xff4d6d, petals: true, dmg: 10, head: 1.5, rate: 0.085, mag: 999, reload: 1.5, spread: 0.014, adsSpread: 0.0022, moveSpread: 0.024, recoil: 0.01, range: 160, falloff: [45, 90, 0.85], adsFov: 0.7, speed: 1, draw: 0.4, hands: 'two', fore: -0.4, sight: [0.118, -0.06], snd: 'rifle', rel: 'mag', gift: true, desc: '10 damage, never runs out of bullets. Made for August.' },
  chasear: { name: "CHASE'S AR", short: 'CA', type: 'gun', auto: true, tracer: 0xffc46b, dmg: 35, head: 1.5, rate: 0.095, mag: 30, reload: 1.7, spread: 0.016, adsSpread: 0.0025, moveSpread: 0.026, recoil: 0.012, range: 160, falloff: [40, 85, 0.8], adsFov: 0.7, speed: 1, draw: 0.4, hands: 'two', fore: -0.4, sight: [0.118, -0.06], snd: 'rifle', rel: 'mag', gift: true, desc: '35 damage, fast fire. Made for Chase.' },
  aurum: { name: "AUGUST'S WEAPON: RIFLE", short: 'AU', type: 'gun', auto: true, tracer: 0xffd23f, dmg: 26, head: 1.6, rate: 0.09, mag: 32, reload: 1.6, spread: 0.016, adsSpread: 0.0025, moveSpread: 0.024, recoil: 0.01, range: 160, falloff: [40, 85, 0.8], adsFov: 0.7, speed: 1, draw: 0.4, hands: 'two', fore: -0.4, sight: [0.118, -0.06], snd: 'rifle', rel: 'mag', gift: true, modes: true, desc: 'Every gun in one. E switches: Rifle, Shotgun, Sniper, Missile, Ghost. Powers: X uses, Z switches (Gold Cloak, Gold Dash, Gold Shield).' },
  aurum_sg: { name: "AUGUST'S WEAPON: SHOTGUN", short: 'AU', type: 'gun', base: 'aurum', tracer: 0xffd23f, pellets: 8, dmg: 13, head: 1.35, rate: 0.8, mag: 6, reload: 2.0, spread: 0.08, adsSpread: 0.06, moveSpread: 0.01, recoil: 0.04, range: 60, falloff: [8, 24, 0.3], adsFov: 0.85, speed: 1, draw: 0.4, hands: 'two', fore: -0.4, sight: [0.118, -0.06], snd: 'shotgun', rel: 'mag', desc: 'Shotgun mode.' },
  aurum_sn: { name: "AUGUST'S WEAPON: SNIPER", short: 'AU', type: 'gun', base: 'aurum', tracer: 0xffd23f, dmg: 90, head: 1.9, rate: 1.2, mag: 5, reload: 2.2, spread: 0.07, adsSpread: 0, moveSpread: 0.05, recoil: 0.05, range: 320, falloff: [300, 320, 1], adsFov: 0.3, speed: 0.95, draw: 0.4, hands: 'two', fore: -0.4, sight: [0.118, -0.06], scope: true, snd: 'sniper', rel: 'mag', desc: 'Sniper mode.' },
  aurum_ms: { name: "AUGUST'S WEAPON: GUIDED MISSILE", short: 'AU', type: 'gun', base: 'aurum', proj: { speed: 42, grav: 0, kind: 'missile', radius: 7, explode: true, guided: true }, dmg: 95, head: 1, rate: 0.9, mag: 3, reload: 2.2, spread: 0.002, adsSpread: 0.001, moveSpread: 0.008, recoil: 0.06, range: 300, falloff: [300, 300, 1], adsFov: 0.8, speed: 1, draw: 0.4, hands: 'two', fore: -0.4, sight: [0.118, -0.06], snd: 'rpg', rel: 'mag', desc: 'Missile mode: it flies where you look.' },
  aurum_gh: { name: "AUGUST'S WEAPON: GHOST", short: 'AU', type: 'gun', base: 'aurum', auto: true, tracer: 0xfff3c0, dmg: 22, head: 1.5, rate: 0.1, mag: 30, reload: 1.6, spread: 0.018, adsSpread: 0.003, moveSpread: 0.024, recoil: 0.009, range: 140, falloff: [35, 70, 0.75], adsFov: 0.7, speed: 1.08, draw: 0.4, hands: 'two', fore: -0.4, sight: [0.118, -0.06], snd: 'rifle', rel: 'mag', ghost: true, desc: 'Ghost mode: invisible while you hold it. Shooting shows you for 1 second.' },
};
WEAPONS.aurum_rl = { name: "AUGUST'S WEAPON: ROCKET LAUNCHER", short: 'AU', type: 'rocket', base: 'aurum', gold: true, dmg: 100, radius: 5.5, rate: 0.75, mag: 2, reload: 2.4, spread: 0.004, adsSpread: 0.001, moveSpread: 0.01, recoil: 0.06, projSpeed: 46, adsFov: 0.8, speed: 1, draw: 0.4, hands: 'two', fore: -0.4, sight: [0.118, -0.06], snd: 'rpg', rel: 'mag', desc: 'Rocket mode: big golden rockets that explode. Rocket jump works too.' };
export const AURUM_MODES = ['aurum', 'aurum_sg', 'aurum_sn', 'aurum_ms', 'aurum_rl', 'aurum_gh'];
export const baseKey = (k) => (WEAPONS[k] && WEAPONS[k].base) || k;
for (const k in WEAPONS) WEAPONS[k].key = k;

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
const cube = (w, h, d, color, x, y, z, rx, ry, rz) => part(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz);
setModelTools({ part, box: (w, h, d, r, light) => light && r < 0.006 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, light ? 1 : r > 0.008 ? 4 : 2, Math.min(r, Math.min(w, h, d) * 0.49)) });
const cyl = (r, h, color, x, y, z, rx = 0, ry = 0, rz = 0, seg = 16) => part(new THREE.CylinderGeometry(r, r, h, seg), color, x, y, z, rx, ry, rz);

const DARK = 0x4a515c, MID = 0x5d6572, BLACK = 0x2c3036, ACC = 0xf2b33d, TAN = 0xc9b48a, WOOD = 0x8a5a33, OLIVE = 0x56663f, SILVER = 0xc9d0d8, RED = 0xd63a3a, GOLD = 0xe8b830;
const HALF = Math.PI / 2;

const BUILD = {

  bow: () => {
    const P = [bx(0.04, 0.16, 0.05, WOOD, 0, 0, 0)];
    for (let i = 1; i <= 6; i++) { const a = i * 0.16, y = Math.sin(a) * 0.52, z = (1 - Math.cos(a)) * 0.38 - 0.02; P.push(bx(0.035, 0.1, 0.04, i % 2 ? WOOD : 0x6e4426, 0, y, z, -a), bx(0.035, 0.1, 0.04, i % 2 ? WOOD : 0x6e4426, 0, -y, z, a)); }
    P.push(bx(0.006, 1.02, 0.006, 0xeeeeee, 0, 0, 0.36), bx(0.012, 0.012, 0.75, 0xcfb58a, 0.02, 0, -0.08), bx(0.03, 0.03, 0.05, SILVER, 0.02, 0, -0.46), bx(0.004, 0.04, 0.08, RED, 0.02, 0.02, 0.27));
    return { parts: P, muzzle: [0.02, 0, -0.5] };
  },
  crossbow: () => ({
    parts: [bx(0.07, 0.08, 0.62, WOOD, 0, 0, -0.1), bx(0.05, 0.12, 0.08, BLACK, 0, -0.09, 0.08, -0.3), bx(0.06, 0.1, 0.18, WOOD, 0, -0.02, 0.28),
      bx(0.7, 0.04, 0.05, DARK, 0, 0.03, -0.36), bx(0.66, 0.006, 0.006, 0xeeeeee, 0, 0.04, -0.12), bx(0.012, 0.012, 0.42, SILVER, 0, 0.06, -0.2), bx(0.03, 0.04, 0.03, RED, 0, 0.065, -0.42),
      bx(0.05, 0.05, 0.12, BLACK, 0, 0.09, -0.02)],
    muzzle: [0, 0.06, -0.45], dot: [0, 0.09, -0.02],
  }),
  flamethrower: () => ({
    parts: [bx(0.09, 0.1, 0.5, 0xb33a1f, 0, 0, -0.1), cyl(0.03, 0.3, BLACK, 0, 0.01, -0.5, HALF), cyl(0.045, 0.06, DARK, 0, 0.01, -0.67, HALF),
      bx(0.05, 0.13, 0.06, BLACK, 0, -0.1, 0.06, -0.25), cyl(0.07, 0.34, 0xe2a12c, 0, -0.1, -0.2, HALF), bx(0.06, 0.1, 0.18, BLACK, 0, 0, 0.26), bx(0.02, 0.06, 0.02, 0x3a8fe0, 0, -0.06, -0.62)],
    muzzle: [0, 0.01, -0.72],
  }),
  glauncher: () => ({
    parts: [bx(0.08, 0.1, 0.4, OLIVE, 0, 0, -0.06), cyl(0.05, 0.36, BLACK, 0, 0.02, -0.38, HALF), bx(0.05, 0.13, 0.06, BLACK, 0, -0.1, 0.06, -0.25), bx(0.06, 0.1, 0.2, OLIVE, 0, 0, 0.26), bx(0.03, 0.04, 0.06, BLACK, 0, 0.09, -0.08)],
    sub: { cyl: { parts: [cyl(0.085, 0.14, DARK, 0, -0.01, -0.12, HALF, 0, 0, 6)], pivot: [0, -0.01, -0.12] } },
    muzzle: [0, 0.02, -0.57], dot: [0, 0.11, -0.08],
  }),
  paintball: () => ({
    parts: [bx(0.08, 0.1, 0.38, 0x2f7fe0, 0, 0, -0.08), cyl(0.026, 0.3, BLACK, 0, 0.02, -0.4, HALF), cyl(0.07, 0.12, 0xffd23f, 0, 0.13, -0.08), bx(0.05, 0.12, 0.06, BLACK, 0, -0.1, 0.04, -0.25),
      cyl(0.05, 0.2, SILVER, 0, -0.03, 0.2, HALF), bx(0.06, 0.1, 0.06, BLACK, 0, -0.02, 0.32)],
    muzzle: [0, 0.02, -0.56],
  }),
  energy: () => ({
    parts: [bx(0.09, 0.12, 0.5, 0xe8edf2, 0, 0, -0.08), bx(0.092, 0.03, 0.4, 0x2be0ff, 0, 0.03, -0.1), bx(0.05, 0.06, 0.2, DARK, 0, 0.01, -0.42), bx(0.05, 0.12, 0.06, DARK, 0, -0.1, 0.06, -0.25),
      bx(0.07, 0.1, 0.18, 0xe8edf2, 0, 0, 0.26), bx(0.03, 0.03, 0.03, 0x2be0ff, 0, 0.01, -0.53), bx(0.04, 0.05, 0.1, DARK, 0, 0.1, -0.05)],
    muzzle: [0, 0.01, -0.55], dot: [0, 0.125, -0.05],
  }),
  gunblade: () => ({
    parts: [bx(0.08, 0.1, 0.36, BLACK, 0, 0, -0.06), cyl(0.03, 0.22, DARK, 0, 0.03, -0.34, HALF), bx(0.012, 0.09, 0.5, 0xdfe5ec, 0, -0.07, -0.4), bx(0.05, 0.13, 0.06, BLACK, 0, -0.1, 0.06, -0.25), bx(0.06, 0.1, 0.16, RED, 0, 0, 0.2)],
    muzzle: [0, 0.03, -0.46],
  }),
  distortion: () => ({
    parts: [bx(0.1, 0.12, 0.44, 0x2a1a3a, 0, 0, -0.08), cyl(0.06, 0.1, 0xc04cff, 0, 0.01, -0.34, HALF), cyl(0.04, 0.14, 0x2a1a3a, 0, 0.01, -0.44, HALF), bx(0.05, 0.12, 0.06, BLACK, 0, -0.1, 0.06, -0.25), bx(0.07, 0.1, 0.18, 0x2a1a3a, 0, 0, 0.24), bx(0.104, 0.02, 0.3, 0xc04cff, 0, 0.04, -0.06)],
    muzzle: [0, 0.01, -0.52],
  }),
  shorty: () => ({
    parts: [cyl(0.025, 0.24, DARK, 0.02, 0.03, -0.13, HALF), cyl(0.025, 0.24, DARK, -0.02, 0.03, -0.13, HALF), bx(0.06, 0.06, 0.1, BLACK, 0, 0.02, 0.02), bx(0.04, 0.11, 0.05, WOOD, 0, -0.06, 0.07, -0.35)],
    muzzle: [0, 0.03, -0.26],
  }),
  epistols: () => ({
    parts: [bx(0.04, 0.06, 0.2, 0xe8edf2, 0, 0.03, -0.06), bx(0.042, 0.015, 0.16, 0x2be0ff, 0, 0.055, -0.06), bx(0.035, 0.1, 0.045, DARK, 0, -0.04, 0.02, -0.25), bx(0.02, 0.02, 0.02, 0x2be0ff, 0, 0.03, -0.17)],
    muzzle: [0, 0.03, -0.18],
  }),
  exogun: () => ({
    parts: [bx(0.05, 0.08, 0.22, 0x8a3fd6, 0, 0.03, -0.07), bx(0.03, 0.03, 0.1, 0xff9a2b, 0, 0.035, -0.22), cyl(0.04, 0.06, 0xff9a2b, 0, 0.03, -0.02, HALF), bx(0.04, 0.11, 0.05, BLACK, 0, -0.05, 0.03, -0.25)],
    muzzle: [0, 0.035, -0.28],
  }),
  flaregun: () => ({
    parts: [bx(0.05, 0.07, 0.14, 0xff7a1d, 0, 0.03, -0.02), cyl(0.032, 0.16, 0xff7a1d, 0, 0.04, -0.12, HALF), bx(0.04, 0.1, 0.05, 0xff7a1d, 0, -0.04, 0.03, -0.3), bx(0.01, 0.03, 0.02, BLACK, 0, -0.01, -0.02)],
    muzzle: [0, 0.04, -0.21],
  }),
  freezeray: () => ({
    parts: [bx(0.06, 0.07, 0.18, 0xdfeff8, 0, 0.03, -0.04), cyl(0.04, 0.05, 0x9fe8ff, 0, 0.03, -0.15, HALF), cyl(0.06, 0.02, 0x9fe8ff, 0, 0.03, -0.19, HALF), cyl(0.06, 0.02, 0x9fe8ff, 0, 0.03, -0.12, HALF), bx(0.04, 0.1, 0.05, DARK, 0, -0.04, 0.03, -0.25)],
    muzzle: [0, 0.03, -0.21],
  }),
  slingshot: () => ({
    parts: [bx(0.035, 0.14, 0.035, WOOD, 0, -0.04, 0), bx(0.03, 0.12, 0.03, WOOD, 0.05, 0.07, 0, 0, 0, -0.45), bx(0.03, 0.12, 0.03, WOOD, -0.05, 0.07, 0, 0, 0, 0.45),
      bx(0.006, 0.006, 0.16, 0xd64a3a, 0.08, 0.12, 0.08, 0, 0.4), bx(0.006, 0.006, 0.16, 0xd64a3a, -0.08, 0.12, 0.08, 0, -0.4), bx(0.05, 0.03, 0.02, 0x6e4426, 0, 0.12, 0.15)],
    muzzle: [0, 0.12, -0.05],
  }),
  spray: () => ({
    parts: [cyl(0.04, 0.2, 0xe03a3a, 0, 0.0, 0), cyl(0.041, 0.04, SILVER, 0, 0.11, 0), bx(0.02, 0.03, 0.03, BLACK, 0, 0.145, -0.01)],
    muzzle: [0, 0.145, -0.04],
  }),
  daggers: () => ({
    parts: [bx(0.03, 0.035, 0.1, BLACK, 0, 0, 0.02), bx(0.06, 0.02, 0.015, GOLD, 0, 0, -0.035), bx(0.01, 0.04, 0.16, 0xd4dbe3, 0, 0, -0.12), bx(0.01, 0.02, 0.04, 0xd4dbe3, 0, 0.0, -0.215, 0.6)],
    muzzle: [0, 0, -0.22],
  }),
  fists: () => ({
    parts: [bx(0.11, 0.1, 0.12, 0xd62828, 0, 0, -0.02), bx(0.1, 0.06, 0.06, 0xd62828, 0, -0.06, 0.05), bx(0.112, 0.02, 0.06, 0xffffff, 0, -0.05, 0.08)],
    muzzle: [0, 0, -0.1],
  }),
  chainsaw: () => ({
    parts: [bx(0.12, 0.14, 0.22, 0xf27a1d, 0, 0, 0.05), bx(0.03, 0.08, 0.55, SILVER, 0, -0.01, -0.33), bx(0.032, 0.012, 0.55, BLACK, 0, 0.035, -0.33), bx(0.032, 0.012, 0.55, BLACK, 0, -0.055, -0.33),
      bx(0.02, 0.1, 0.02, BLACK, 0, 0.1, 0.02), bx(0.1, 0.02, 0.02, BLACK, 0, 0.15, 0.02)],
    muzzle: [0, 0, -0.6],
  }),
  axe: () => ({
    parts: [bx(0.04, 0.04, 0.9, WOOD, 0, 0, -0.25), bx(0.02, 0.26, 0.2, 0xb8c0ca, 0, 0.08, -0.64), bx(0.022, 0.06, 0.05, DARK, 0, -0.02, -0.64), bx(0.045, 0.045, 0.08, BLACK, 0, 0, 0.12)],
    muzzle: [0, 0, -0.7],
  }),
  molotov: () => ({
    parts: [cyl(0.05, 0.14, 0x4a8a3a, 0, 0, 0), cyl(0.02, 0.07, 0x4a8a3a, 0, 0.1, 0), bx(0.03, 0.05, 0.03, 0xeedcb0, 0, 0.15, 0), bx(0.02, 0.03, 0.02, 0xff7a1d, 0, 0.19, 0)],
    muzzle: [0, 0, 0],
  }),
  smoke: () => ({ parts: [cyl(0.045, 0.16, 0x8a9099, 0, 0, 0), cyl(0.046, 0.03, 0x34b04a, 0, 0.04, 0), bx(0.02, 0.04, 0.02, BLACK, 0, 0.1, 0)], muzzle: [0, 0, 0] }),
  jumppad: () => ({ parts: [cyl(0.12, 0.04, DARK, 0, 0, 0, 0, 0, 0, 16), cyl(0.09, 0.045, 0x34e0a8, 0, 0.005, 0, 0, 0, 0, 16), bx(0.04, 0.05, 0.04, 0xffd23f, 0, 0.03, 0)], muzzle: [0, 0, 0] }),
  tripmine: () => ({ parts: [bx(0.14, 0.04, 0.1, 0x2a1a3a, 0, 0, 0), bx(0.06, 0.045, 0.06, 0xc04cff, 0, 0.005, 0), bx(0.01, 0.06, 0.01, 0xc04cff, 0.05, 0.04, 0)], muzzle: [0, 0, 0] }),
  warpstone: () => ({ parts: [part(new THREE.OctahedronGeometry(0.08), 0x8a4fd6, 0, 0, 0), part(new THREE.OctahedronGeometry(0.05), 0xd9b8ff, 0, 0, 0.02)], muzzle: [0, 0, 0] }),
  warhorn: () => ({ parts: [part(new THREE.ConeGeometry(0.07, 0.3, 10, 1, true), 0xe8d8a8, 0, 0, -0.1, -HALF), bx(0.03, 0.03, 0.08, GOLD, 0, 0, 0.08), cyl(0.075, 0.02, GOLD, 0, 0, -0.25, HALF)], muzzle: [0, 0, -0.3] }),
  rifle: () => ({
    parts: [
      bx(0.08, 0.11, 0.42, DARK, 0, 0.02, -0.1), bx(0.082, 0.022, 0.2, ACC, 0, -0.02, -0.08), bx(0.075, 0.085, 0.26, MID, 0, 0.012, -0.42),
      bx(0.036, 0.036, 0.17, BLACK, 0, 0.025, -0.63), bx(0.05, 0.05, 0.05, BLACK, 0, 0.025, -0.73), bx(0.05, 0.13, 0.06, BLACK, 0, -0.09, 0.04, -0.3),
      bx(0.065, 0.11, 0.24, DARK, 0, 0.0, 0.23), bx(0.07, 0.05, 0.03, BLACK, 0, -0.01, 0.36), bx(0.05, 0.02, 0.11, BLACK, 0, 0.085, -0.06),
      bx(0.008, 0.05, 0.06, BLACK, 0.027, 0.118, -0.06), bx(0.008, 0.05, 0.06, BLACK, -0.027, 0.118, -0.06), bx(0.062, 0.008, 0.06, BLACK, 0, 0.146, -0.06),
    ],
    sub: { mag: { parts: [bx(0.055, 0.19, 0.09, BLACK, 0, -0.12, -0.13, 0.18)] } },
    muzzle: [0, 0.025, -0.77], dot: [0, 0.118, -0.06],
  }),
  burst: () => ({
    parts: [
      bx(0.085, 0.12, 0.5, TAN, 0, 0.02, 0), bx(0.03, 0.03, 0.32, BLACK, 0, 0.095, -0.04), bx(0.03, 0.035, 0.02, BLACK, 0, 0.11, 0.06),
      bx(0.01, 0.035, 0.01, BLACK, 0, 0.11, -0.22), bx(0.036, 0.036, 0.2, BLACK, 0, 0.03, -0.34), bx(0.05, 0.12, 0.06, BLACK, 0, -0.09, -0.02, -0.25),
      bx(0.07, 0.12, 0.04, BLACK, 0, 0.0, 0.26), bx(0.087, 0.02, 0.22, BLACK, 0, -0.03, -0.1),
    ],
    sub: { mag: { parts: [bx(0.05, 0.17, 0.08, BLACK, 0, -0.1, 0.13, 0.1)] } },
    muzzle: [0, 0.03, -0.45],
  }),
  shotgun: () => ({
    parts: [
      bx(0.08, 0.1, 0.26, DARK, 0, 0.02, -0.05), bx(0.045, 0.045, 0.62, BLACK, 0, 0.05, -0.46), bx(0.04, 0.04, 0.45, DARK, 0, 0.0, -0.4),
      bx(0.065, 0.11, 0.3, WOOD, 0, -0.01, 0.22, 0.08), bx(0.05, 0.12, 0.06, WOOD, 0, -0.08, 0.05, -0.3), bx(0.012, 0.014, 0.012, 0xffffff, 0, 0.08, -0.73),
    ],
    sub: { pump: { parts: [bx(0.068, 0.062, 0.18, WOOD, 0, -0.005, -0.42)] } },
    muzzle: [0, 0.05, -0.78],
  }),
  sniper: () => ({
    parts: [
      bx(0.08, 0.1, 0.38, OLIVE, 0, 0.02, -0.05), bx(0.032, 0.032, 0.62, BLACK, 0, 0.035, -0.55), bx(0.05, 0.045, 0.07, BLACK, 0, 0.035, -0.88),
      bx(0.055, 0.055, 0.32, BLACK, 0, 0.12, -0.06), bx(0.07, 0.07, 0.06, BLACK, 0, 0.12, -0.24), bx(0.065, 0.065, 0.05, BLACK, 0, 0.12, 0.12),
      bx(0.02, 0.04, 0.03, BLACK, 0, 0.08, -0.12), bx(0.02, 0.04, 0.03, BLACK, 0, 0.08, 0.02), bx(0.05, 0.12, 0.06, OLIVE, 0, -0.08, 0.06, -0.3),
      bx(0.065, 0.13, 0.32, OLIVE, 0, -0.01, 0.3), bx(0.05, 0.03, 0.15, OLIVE, 0, 0.07, 0.28),
    ],
    sub: {
      bolt: { parts: [bx(0.07, 0.018, 0.018, SILVER, 0.06, 0.05, 0.04), bx(0.03, 0.03, 0.03, SILVER, 0.1, 0.05, 0.04)] },
      mag: { parts: [bx(0.05, 0.08, 0.09, BLACK, 0, -0.07, -0.05)] },
    },
    muzzle: [0, 0.035, -0.93],
  }),
  minigun: () => {
    const bar = [];
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; bar.push(bx(0.03, 0.03, 0.55, BLACK, Math.cos(a) * 0.045, 0.02 + Math.sin(a) * 0.045, -0.45)); }
    bar.push(bx(0.13, 0.13, 0.03, DARK, 0, 0.02, -0.7), bx(0.12, 0.12, 0.03, DARK, 0, 0.02, -0.45));
    return {
      parts: [
        bx(0.16, 0.16, 0.32, DARK, 0, 0.02, -0.05), bx(0.03, 0.03, 0.22, BLACK, 0, 0.15, -0.05), bx(0.03, 0.05, 0.03, BLACK, 0, 0.12, -0.15),
        bx(0.03, 0.05, 0.03, BLACK, 0, 0.12, 0.05), bx(0.05, 0.12, 0.06, BLACK, 0, -0.1, 0.05, -0.2), bx(0.12, 0.13, 0.15, OLIVE, 0.11, -0.04, 0.0),
        bx(0.165, 0.03, 0.2, ACC, 0, -0.04, -0.05),
      ],
      sub: { barrels: { parts: bar, pivot: [0, 0.02, -0.45] } },
      muzzle: [0, 0.02, -0.75],
    };
  },
  rpg: () => ({
    parts: [
      bx(0.12, 0.12, 0.95, OLIVE, 0, 0.06, -0.12), bx(0.15, 0.15, 0.06, DARK, 0, 0.06, 0.36), bx(0.13, 0.13, 0.04, DARK, 0, 0.06, -0.58),
      bx(0.05, 0.12, 0.06, BLACK, 0, -0.07, 0.0, -0.2), bx(0.05, 0.12, 0.06, BLACK, 0, -0.07, -0.3), bx(0.02, 0.05, 0.02, BLACK, 0, 0.145, -0.25),
      bx(0.04, 0.03, 0.02, BLACK, 0, 0.135, 0.05),
    ],
    sub: { rocket: { parts: [part(new THREE.ConeGeometry(0.075, 0.24, 8), RED, 0, 0.06, -0.74, -HALF), bx(0.085, 0.085, 0.07, OLIVE, 0, 0.06, -0.6)] } },
    muzzle: [0, 0.06, -0.62],
  }),
  pistol: () => ({
    parts: [
      bx(0.05, 0.055, 0.25, 0x30343b, 0, 0.045, -0.08), bx(0.046, 0.032, 0.2, BLACK, 0, 0.005, -0.07), bx(0.046, 0.13, 0.07, BLACK, 0, -0.065, 0.02, -0.22),
      bx(0.052, 0.01, 0.05, ACC, 0, 0.074, 0.02), bx(0.01, 0.016, 0.012, 0xffffff, 0, 0.08, -0.19), bx(0.01, 0.016, 0.012, 0xffffff, 0.013, 0.08, 0.03),
      bx(0.01, 0.016, 0.012, 0xffffff, -0.013, 0.08, 0.03),
    ],
    sub: { mag: { parts: [bx(0.036, 0.04, 0.05, BLACK, 0, -0.14, 0.04, -0.22)] } },
    muzzle: [0, 0.045, -0.21],
  }),
  uzi: () => ({
    parts: [
      bx(0.06, 0.085, 0.24, DARK, 0, 0.045, -0.06), bx(0.025, 0.025, 0.06, BLACK, 0, 0.05, -0.21), bx(0.045, 0.13, 0.06, BLACK, 0, -0.05, 0.0, -0.1),
      bx(0.04, 0.06, 0.04, BLACK, 0, -0.02, -0.13), bx(0.01, 0.02, 0.01, BLACK, 0, 0.098, -0.15), bx(0.02, 0.02, 0.01, BLACK, 0, 0.098, 0.03),
      bx(0.062, 0.012, 0.1, ACC, 0, 0.09, -0.05),
    ],
    sub: { mag: { parts: [bx(0.035, 0.12, 0.045, BLACK, 0, -0.15, 0.01, -0.1)] } },
    muzzle: [0, 0.05, -0.25],
  }),
  revolver: () => ({
    parts: [
      bx(0.04, 0.045, 0.2, SILVER, 0, 0.05, -0.16), bx(0.03, 0.025, 0.16, SILVER, 0, 0.02, -0.14), bx(0.045, 0.07, 0.1, SILVER, 0, 0.035, 0.0),
      bx(0.042, 0.12, 0.06, WOOD, 0, -0.06, 0.05, -0.35), bx(0.015, 0.03, 0.02, SILVER, 0, 0.08, 0.05), bx(0.008, 0.02, 0.01, SILVER, 0, 0.082, -0.25),
    ],
    sub: { cyl: { parts: [bx(0.066, 0.066, 0.08, 0x8a9099, 0, 0.035, -0.035), bx(0.07, 0.03, 0.06, 0x8a9099, 0, 0.035, -0.035)], pivot: [0, 0.035, -0.035] } },
    muzzle: [0, 0.05, -0.27],
  }),
  crownblade: () => ({
    parts: [
      bx(0.045, 0.045, 0.3, 0x3a1f6a, 0, 0, 0.1), sph(0.045, GOLD, 0, 0, 0.27), sph(0.022, 0xff0000, 0, 0, 0.31),
      bx(0.3, 0.055, 0.06, GOLD, 0, 0, -0.08), cone(0.03, 0.08, GOLD, 0.12, 0.06, -0.08), cone(0.03, 0.08, GOLD, -0.12, 0.06, -0.08), cone(0.03, 0.1, GOLD, 0, 0.07, -0.08),
      sph(0.032, 0xff0000, 0, 0, -0.115), bx(0.016, 0.11, 1.2, 0xffe9a0, 0, 0, -0.72), bx(0.02, 0.03, 1.16, 0xffffff, 0, 0, -0.72), bx(0.006, 0.012, 1.1, 0xffff00, 0, 0.045, -0.72),
      part(new THREE.ConeGeometry(0.056, 0.16, 4).scale(0.3, 1, 1), 0xffe9a0, 0, 0, -1.4, -HALF),
    ],
    muzzle: [0, 0, -1.4],
  }),
  doom: () => ({
    parts: [
      cyl(0.11, 1.0, 0x17171d, 0, 0.06, -0.12, HALF), cyl(0.125, 0.09, GOLD, 0, 0.06, 0.34, HALF), cyl(0.13, 0.12, GOLD, 0, 0.06, -0.6, HALF), cyl(0.118, 0.05, GOLD, 0, 0.06, -0.15, HALF),
      bx(0.018, 0.018, 0.78, 0xff0000, 0.108, 0.06, -0.12), bx(0.018, 0.018, 0.78, 0xff0000, -0.108, 0.06, -0.12), bx(0.018, 0.018, 0.78, 0xff0000, 0, 0.168, -0.12),
      bx(0.05, 0.13, 0.06, BLACK, 0, -0.09, 0.0, -0.2), bx(0.05, 0.12, 0.06, BLACK, 0, -0.09, -0.3), bx(0.06, 0.06, 0.2, GOLD, 0, 0.21, -0.12), sph(0.028, 0xff0000, 0, 0.21, -0.23),
      cone(0.04, 0.09, GOLD, 0, 0.26, 0.05), cone(0.03, 0.07, GOLD, 0.05, 0.24, 0.05), cone(0.03, 0.07, GOLD, -0.05, 0.24, 0.05),
    ],
    sub: { rocket: { parts: [cone(0.09, 0.26, 0xff2020, 0, 0.06, -0.79, -HALF), cyl(0.09, 0.08, GOLD, 0, 0.06, -0.63, HALF)] } },
    muzzle: [0, 0.06, -0.68],
  }),
  thunder: () => ({
    parts: [
      bx(0.056, 0.06, 0.29, GOLD, 0, 0.045, -0.09), bx(0.05, 0.035, 0.22, 0x17171d, 0, 0.005, -0.08), bx(0.05, 0.13, 0.07, 0x3a1f6a, 0, -0.065, 0.02, -0.22),
      bx(0.01, 0.012, 0.27, 0x00ffff, 0.03, 0.05, -0.09), bx(0.01, 0.012, 0.27, 0x00ffff, -0.03, 0.05, -0.09), sph(0.026, 0x00ffff, 0, 0.045, -0.245),
      bx(0.012, 0.05, 0.02, 0x00ffff, 0, 0.1, -0.02, 0, 0, 0.5), bx(0.012, 0.05, 0.02, 0x00ffff, 0.012, 0.13, -0.02, 0, 0, -0.5),
    ],
    sub: { mag: { parts: [bx(0.04, 0.1, 0.05, 0x00ffff, 0, -0.1, 0.03, -0.22)] } },
    muzzle: [0, 0.045, -0.26],
  }),
  knife: () => ({
    parts: [
      bx(0.036, 0.042, 0.13, BLACK, 0, 0, 0.02), bx(0.05, 0.065, 0.016, 0x555b66, 0, 0, -0.05), bx(0.012, 0.048, 0.22, 0xd4dbe3, 0, 0.004, -0.165),
      bx(0.011, 0.026, 0.05, 0xd4dbe3, 0, 0.014, -0.295), bx(0.013, 0.008, 0.2, ACC, 0, -0.018, -0.16),
    ],
    muzzle: [0, 0, -0.3],
  }),
  katana: () => ({
    parts: [
      bx(0.036, 0.036, 0.26, 0x1a1a1a, 0, 0, 0.06), bx(0.04, 0.012, 0.03, RED, 0, 0.02, 0.0), bx(0.04, 0.012, 0.03, RED, 0, 0.02, 0.1),
      bx(0.09, 0.09, 0.02, GOLD, 0, 0, -0.08), bx(0.012, 0.05, 0.8, 0xdfe5ec, 0, 0.005, -0.49), bx(0.011, 0.03, 0.06, 0xdfe5ec, 0, 0.012, -0.92),
      bx(0.013, 0.01, 0.78, 0xffffff, 0, -0.018, -0.48),
    ],
    muzzle: [0, 0, -0.9],
  }),
  scythe: () => ({
    parts: [
      bx(0.036, 0.036, 1.3, WOOD, 0, 0, -0.35), bx(0.05, 0.05, 0.05, DARK, 0, 0, -0.98), bx(0.05, 0.05, 0.05, DARK, 0, 0, 0.25),
      bx(0.012, 0.55, 0.1, 0xb8c0c8, 0, -0.26, -1.0, 0.25), bx(0.011, 0.14, 0.07, 0xb8c0c8, 0, -0.55, -0.9, 0.7), bx(0.014, 0.5, 0.02, 0xffffff, 0, -0.24, -0.95, 0.25),
    ],
    muzzle: [0, -0.3, -1.0],
  }),
  grenade: () => ({
    parts: [
      part(new THREE.IcosahedronGeometry(0.058, 1), 0x4f7d3a, 0, 0, 0), cyl(0.022, 0.03, 0x8a8f98, 0, 0.065, 0),
      bx(0.012, 0.07, 0.02, 0x8a8f98, 0.025, 0.04, 0, 0, 0, -0.3), part(new THREE.TorusGeometry(0.014, 0.004, 4, 8), 0xd0d4da, -0.02, 0.085, 0),
    ],
    muzzle: [0, 0, 0],
  }),
  flashbang: () => ({
    parts: [cyl(0.036, 0.12, 0x9aa3ad, 0, 0, 0), cyl(0.038, 0.02, 0x3a3f46, 0, 0.03, 0), cyl(0.02, 0.025, 0x6b7280, 0, 0.07, 0), bx(0.012, 0.08, 0.02, 0x6b7280, 0.03, 0.03, 0, 0, 0, -0.2), part(new THREE.TorusGeometry(0.014, 0.004, 4, 8), 0xd0d4da, -0.02, 0.09, 0)],
    muzzle: [0, 0, 0],
  }),
  satchel: () => ({
    parts: [
      bx(0.17, 0.12, 0.08, 0x6b5233, 0, 0, 0), bx(0.172, 0.045, 0.082, 0x5a4329, 0, 0.045, 0), bx(0.03, 0.124, 0.084, 0x3d2e1c, 0.05, 0, 0), bx(0.03, 0.124, 0.084, 0x3d2e1c, -0.05, 0, 0),
      bx(0.05, 0.03, 0.03, 0x2c3036, 0, 0.075, 0), bx(0.018, 0.018, 0.018, 0xff2a2a, 0.04, 0.072, -0.025), cyl(0.004, 0.07, 0x2c3036, -0.06, 0.1, 0.02),
      bx(0.12, 0.01, 0.012, 0x2a2a2a, 0, 0.02, -0.042),
    ],
    muzzle: [0, 0, 0],
  }),
  detonator: () => ({
    parts: [bx(0.05, 0.1, 0.03, 0x3a3f46, 0, 0, 0), bx(0.03, 0.02, 0.02, 0xff2a2a, 0, 0.06, 0), cyl(0.004, 0.09, 0x1c1f23, 0.018, 0.09, 0.006), bx(0.03, 0.015, 0.002, 0x5be08a, 0, 0.02, -0.016)],
    muzzle: [0, 0, 0],
  }),
  medkit: () => ({
    parts: [bx(0.22, 0.15, 0.08, 0xf2f2f2, 0, 0.04, -0.04), bx(0.04, 0.11, 0.012, RED, 0, 0.04, -0.083), bx(0.11, 0.04, 0.012, RED, 0, 0.04, -0.083), bx(0.09, 0.02, 0.02, DARK, 0, 0.125, -0.04), bx(0.224, 0.02, 0.082, RED, 0, -0.025, -0.04)],
    muzzle: [0, 0, 0],
  }),
};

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
  // real skins: each one is a new model
  ['rifle', 'foamblaster', 'Foam Blaster', 35], ['rifle', 'plasma', 'Plasma Carbine', 100], ['pistol', 'flintlock', 'Flintlock', 60], ['pistol', 'raygun', 'Ray Pistol', 100],
  ['shotgun', 'blunderbuss', 'Blunderbuss', 60], ['sniper', 'railgun', 'Railgun', 160], ['knife', 'dragonfang', 'Dragon Fang', 100], ['katana', 'candycane', 'Candy Cane Katana', 60],
  ['katana', 'dragonblade', 'Dragonbone Blade', 110], ['scythe', 'dragonscythe', 'Dragonbone Scythe', 160], ['axe', 'viking', 'Viking Axe', 60], ['fists', 'bearpaw', 'Bear Paws', 35],
  ['rpg', 'shark', 'Shark Launcher', 100], ['grenade', 'snowball', 'Snowball', 12],
  ['sniper', 'nutcracker', 'Nutcracker Sniper', 60], ['sniper', 'longshot', 'Brass Longshot', 110], ['sniper', 'dragonbreath', 'Dragonbreath Sniper', 1000],
  // the Royal Key set
  ['rifle', 'royal', 'Royal Key Rifle', 1000], ['burst', 'royal', 'Royal Key Burst Rifle', 1000], ['shotgun', 'royal', 'Royal Key Shotgun', 1000], ['sniper', 'royal', 'Royal Key Sniper', 1000], ['energy', 'royal', 'Royal Key Energy Rifle', 1000], ['rpg', 'royal', 'Royal Key RPG', 1000], ['bow', 'royal', 'Royal Key Bow', 1000], ['revolver', 'royal', 'Royal Key Revolver', 1000], ['uzi', 'royal', 'Royal Key Uzi', 1000], ['epistols', 'royal', 'Royal Key Energy Pistols', 1000], ['pistol', 'royal', 'Royal Key Handgun', 1000], ['daggers', 'royal', 'Royal Key Daggers', 1000], ['axe', 'royal', 'Royal Key Battle Axe', 1000], ['knife', 'royal', 'Royal Key Claw', 1000], ['grenade', 'royal', 'Royal Key Lock Grenade', 1000],
];
const G_CYAN = 0x00ffff, G_PINK = 0xff00ff, G_GREEN = 0x00ff66;
const sg = (geo, sx, sy, sz) => geo.scale(sx, sy, sz);
const sph = (r, color, x, y, z, sx = 1, sy = 1, sz = 1) => part(sg(new THREE.SphereGeometry(r, 16, 12), sx, sy, sz), color, x, y, z);
const tor = (r, t, color, x, y, z, rx = 0, ry = 0, rz = 0, arc = Math.PI * 2) => part(new THREE.TorusGeometry(r, t, 8, 24, arc), color, x, y, z, rx, ry, rz);
const cone = (r, h, color, x, y, z, rx = 0, ry = 0, rz = 0, seg = 16) => part(new THREE.ConeGeometry(r, h, seg), color, x, y, z, rx, ry, rz);
function flake(r, color, x, y, z) {
  const P = [];
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI) / 3;
    P.push(cube(0.012, r * 2, 0.012, color, 0, 0, 0).rotateX(a).translate(x, y, z));
    for (const sgn of [1, -1]) for (const sb of [1, -1]) P.push(cube(0.01, r * 0.45, 0.01, color, 0, 0, 0).rotateX(a + sb * 0.8).translate(x, y + Math.cos(a) * r * 0.55 * sgn, z + Math.sin(a) * r * 0.55 * sgn));
  }
  return P;
}
const SKIN_BUILD = {
  chancla: () => [bx(0.036, 0.042, 0.11, BLACK, 0, 0, 0.02), bx(0.09, 0.025, 0.28, 0x2f7fe0, 0, -0.01, -0.16), bx(0.092, 0.008, 0.28, 0x9fd4ff, 0, 0.006, -0.16), bx(0.012, 0.03, 0.12, 0xff7a1d, 0.03, 0.02, -0.17, 0, 0.5), bx(0.012, 0.03, 0.12, 0xff7a1d, -0.03, 0.02, -0.17, 0, -0.5)],
  karambit: () => { const P = [bx(0.034, 0.05, 0.12, 0x1a1a1a, 0, 0, 0.02), tor(0.03, 0.008, SILVER, 0, 0, 0.11, 0, HALF)]; for (let i = 0; i < 6; i++) { const a = i * 0.22; P.push(bx(0.01, 0.035, 0.05, 0xd4dbe3, 0, -Math.sin(a) * 0.12 + 0.02, -0.06 - Math.sin(a + 0.3) * 0.1 - i * 0.012, -a)); } return P; },
  cane: () => { const P = []; for (let i = 0; i < 10; i++) P.push(cyl(0.018, 0.035, i % 2 ? 0xf2f2f2 : 0xe8283a, 0, 0, 0.06 - i * 0.034, HALF)); P.push(tor(0.05, 0.018, 0xe8283a, 0, 0.05, -0.29, 0, HALF, 0, Math.PI)); return P; },
  aces: () => [bx(0.03, 0.035, 0.08, BLACK, 0, 0, 0.02), bx(0.006, 0.1, 0.15, 0xf2f2f2, 0, 0, -0.1), bx(0.008, 0.03, 0.03, 0xd61f1f, 0, 0, -0.1, HALF / 2), bx(0.008, 0.014, 0.014, 0x111111, 0, 0.035, -0.04), bx(0.008, 0.014, 0.014, 0x111111, 0, -0.035, -0.16)],
  snow: () => [bx(0.03, 0.035, 0.1, 0x9fd8ff, 0, 0, 0.02), ...flake(0.09, 0xf2f2f2, 0, 0, -0.14), ...flake(0.05, 0x7cc2ff, 0.008, 0, -0.14)],
  shuriken: () => { const P = [bx(0.03, 0.035, 0.08, BLACK, 0, 0, 0.03), cyl(0.025, 0.012, DARK, 0, 0, -0.1, 0, 0, HALF)]; for (let k = 0; k < 4; k++) P.push(cone(0.022, 0.1, SILVER, 0, 0, 0, 0, 0, 0, 4).rotateX(k * HALF).translate(0, Math.cos(k * HALF) * 0.05, -0.1 + Math.sin(k * HALF) * 0.05)); return P; },
  planes: () => [bx(0.03, 0.035, 0.08, 0x3aa0ff, 0, 0, 0.03), cone(0.07, 0.24, 0xf2f2f2, 0, 0, -0.12, -HALF, 0, 0, 3), bx(0.004, 0.05, 0.18, 0xdcdcdc, 0, -0.02, -0.1)],
  keytana: () => [tor(0.07, 0.016, GOLD, 0, 0, 0.12, 0, HALF), bx(0.03, 0.03, 0.82, GOLD, 0, 0, -0.35), bx(0.012, 0.06, 0.04, GOLD, 0, -0.04, -0.62), bx(0.012, 0.08, 0.04, GOLD, 0, -0.05, -0.7), bx(0.012, 0.05, 0.04, GOLD, 0, -0.035, -0.76), bx(0.05, 0.05, 0.03, 0xb88a10, 0, 0, 0.0)],
  glass: () => [bx(0.04, 0.046, 0.15, 0xe6edf3, 0, 0, 0.03), bx(0.044, 0.012, 0.15, 0x8fa0b0, 0, 0.025, 0.03), part(new THREE.ConeGeometry(0.05, 0.36, 4).scale(0.45, 1, 1), 0xbff4ff, 0, 0.012, -0.22, -HALF),
    part(new THREE.ConeGeometry(0.02, 0.13, 4), 0xdafcff, 0.024, 0.03, -0.1, -HALF + 0.35), part(new THREE.ConeGeometry(0.018, 0.1, 4), 0xdafcff, -0.022, -0.02, -0.12, -HALF - 0.35), bx(0.004, 0.012, 0.3, 0x00ffff, 0, 0.012, -0.2)],
  crystal: () => [bx(0.038, 0.038, 0.27, 0x2a1f4a, 0, 0, 0.06), part(new THREE.OctahedronGeometry(0.06), 0x9d7bff, 0, 0, -0.08), part(new THREE.ConeGeometry(0.055, 0.95, 4).scale(0.35, 1, 1), 0xcdbbff, 0, 0, -0.56, -HALF),
    bx(0.006, 0.014, 0.85, 0xff00ff, 0, 0, -0.5), part(new THREE.ConeGeometry(0.025, 0.16, 4), 0xe8ddff, 0.035, 0.04, -0.2, -HALF + 0.5), part(new THREE.ConeGeometry(0.025, 0.14, 4), 0xe8ddff, -0.035, -0.03, -0.3, -HALF - 0.5)],
  diamond: () => [bx(0.032, 0.036, 0.1, 0xdff6ff, 0, 0, 0.03), part(new THREE.OctahedronGeometry(0.034), 0x7ff3ff, 0, 0, 0.1), bx(0.07, 0.02, 0.016, 0x9fe8ff, 0, 0, -0.03),
    part(new THREE.ConeGeometry(0.042, 0.22, 4).scale(0.4, 1, 1), 0xbdf6ff, 0, 0, -0.15, -HALF), bx(0.004, 0.01, 0.18, 0x00ffff, 0, 0, -0.13)],
  saber: () => [cyl(0.03, 0.26, 0x9aa3b2, 0, 0, 0.05, HALF), cyl(0.034, 0.03, BLACK, 0, 0, -0.07, HALF), bx(0.012, 0.03, 0.04, RED, 0.03, 0, 0.05), cyl(0.022, 0.85, G_CYAN, 0, 0, -0.52, HALF), sph(0.022, G_CYAN, 0, 0, -0.945)],
  anchor: () => [cyl(0.02, 0.9, 0x6e4426, 0, 0, -0.3, HALF), cyl(0.03, 0.5, 0x4a515c, 0, 0, -0.95, HALF), bx(0.035, 0.3, 0.035, 0x4a515c, 0, 0, -0.85), tor(0.18, 0.025, 0x4a515c, 0, -0.06, -1.15, 0, HALF, 0, Math.PI), cone(0.04, 0.08, 0x4a515c, 0, 0.12, -1.15, 0, 0, 0, 4), cone(0.04, 0.08, 0x4a515c, 0, -0.24, -1.15, Math.PI, 0, 0, 4), tor(0.04, 0.012, 0x4a515c, 0, 0, -0.7, 0, HALF)],
  keythe: () => [cyl(0.022, 1.0, GOLD, 0, 0, -0.35, HALF), tor(0.08, 0.02, GOLD, 0, 0, 0.2, 0, HALF), bx(0.015, 0.06, 0.2, GOLD, 0, -0.06, -0.9), bx(0.015, 0.06, 0.05, GOLD, 0, -0.1, -0.82), bx(0.012, 0.36, 0.06, 0xffe28a, 0, 0.14, -0.86, 0.3)],
  boxing: () => [sph(0.075, 0xd62828, 0, 0.005, -0.04, 1, 1, 1.15), sph(0.035, 0xd62828, 0.05, -0.02, -0.02), cyl(0.055, 0.06, 0xf2f2f2, 0, 0, 0.06, HALF)],
  brass: () => [bx(0.1, 0.09, 0.1, 0xf5cd30, 0, 0, -0.02), ...[-0.036, -0.012, 0.012, 0.036].map((x) => tor(0.016, 0.006, GOLD, x, 0.02, -0.075, 0, 0, HALF)), bx(0.1, 0.012, 0.02, GOLD, 0, -0.005, -0.075)],
  pencil: () => [cyl(0.07, 0.75, 0xffc61f, 0, 0.04, -0.12, HALF, 0, 0, 6), cone(0.07, 0.18, 0xe6c48a, 0, 0.04, -0.585, -HALF, 0, 0, 6), cone(0.024, 0.06, 0x333333, 0, 0.04, -0.66, -HALF, 0, 0, 6), cyl(0.072, 0.05, SILVER, 0, 0.04, 0.27, HALF), cyl(0.07, 0.07, 0xff7ab6, 0, 0.04, 0.33, HALF), bx(0.05, 0.12, 0.06, BLACK, 0, -0.08, 0.05, -0.2)],
  firework: () => [cyl(0.075, 0.7, 0xd62828, 0, 0.04, -0.12, HALF), ...[-0.3, -0.1, 0.1].map((z) => cyl(0.077, 0.03, GOLD, 0, 0.04, z, HALF)), cone(0.075, 0.14, 0x2f7fe0, 0, 0.04, -0.54, -HALF), ...[0, 1, 2, 3].map((k) => bx(0.01, 0.08, 0.1, GOLD, Math.cos(k * HALF) * 0.08, 0.04 + Math.sin(k * HALF) * 0.08, 0.22)), bx(0.05, 0.12, 0.06, BLACK, 0, -0.08, 0.05, -0.2)],
  broom: () => { const P = [cyl(0.022, 1.0, 0x8a5a33, 0, 0.02, -0.2, HALF), bx(0.05, 0.12, 0.06, 0x6e4426, 0, -0.08, 0.05, -0.3), cyl(0.05, 0.04, 0xc0392b, 0, 0.02, -0.68, HALF)]; for (let k = 0; k < 10; k++) P.push(cyl(0.008, 0.26, k % 2 ? 0xe8c46a : 0xd9b04f, Math.cos(k) * 0.035, 0.02 + Math.sin(k) * 0.035, -0.82, HALF + Math.cos(k) * 0.08, 0, Math.sin(k) * 0.08)); return P; },
  present: () => [bx(0.16, 0.16, 0.3, 0xd62828, 0, 0.02, -0.05), bx(0.162, 0.03, 0.302, 0x34b04a, 0, 0.02, -0.05), bx(0.03, 0.162, 0.302, 0x34b04a, 0, 0.02, -0.05), tor(0.03, 0.01, 0x34b04a, 0.03, 0.11, -0.05, 0, 0, HALF), tor(0.03, 0.01, 0x34b04a, -0.03, 0.11, -0.05, 0, 0, HALF), cyl(0.03, 0.3, DARK, 0, 0.03, -0.33, HALF), bx(0.05, 0.12, 0.06, BLACK, 0, -0.1, 0.06, -0.25)],
  balloon: () => [sph(0.085, 0x3aa0ff, 0, 0, 0, 1, 1.15, 1), cone(0.02, 0.03, 0x3aa0ff, 0, 0.1, 0), sph(0.012, 0x2a7ed0, 0, 0.12, 0)],
  whoopee: () => [sph(0.1, 0xff7ab6, 0, 0, 0, 1, 0.4, 1), cyl(0.02, 0.07, 0xe05a9a, 0, 0, 0.11, HALF)],
  sandwich: () => [bx(0.18, 0.04, 0.16, 0xd9a35b, 0, 0.06, 0), bx(0.2, 0.015, 0.18, 0x4be05b, 0, 0.033, 0), bx(0.17, 0.02, 0.15, 0xe03a3a, 0, 0.015, 0), bx(0.19, 0.01, 0.17, 0xffd23f, 0, 0.0, 0), bx(0.18, 0.04, 0.16, 0xd9a35b, 0, -0.025, 0)],
  briefcase: () => [bx(0.22, 0.16, 0.07, 0x6b3f22, 0, 0, 0), bx(0.08, 0.03, 0.02, BLACK, 0, 0.1, 0), bx(0.03, 0.02, 0.072, GOLD, 0.06, 0.06, 0), bx(0.03, 0.02, 0.072, GOLD, -0.06, 0.06, 0)],
  blaster: () => [bx(0.06, 0.08, 0.22, 0xf2f2f2, 0, 0.03, -0.07), cyl(0.03, 0.12, 0x2f7fe0, 0, 0.03, -0.22, HALF), cyl(0.034, 0.02, G_CYAN, 0, 0.03, -0.27, HALF), bx(0.062, 0.02, 0.14, G_CYAN, 0, 0.065, -0.07), bx(0.045, 0.11, 0.05, 0x2f7fe0, 0, -0.05, 0.03, -0.3)],
  hand: () => [bx(0.08, 0.09, 0.1, 0xf5cd30, 0, 0, 0), bx(0.028, 0.028, 0.14, 0xf5cd30, 0, 0.03, -0.11), bx(0.026, 0.06, 0.026, 0xf5cd30, 0.03, 0.07, -0.01), bx(0.06, 0.03, 0.06, 0xe8b830, 0, -0.035, -0.05)],
  boba: () => [cyl(0.075, 0.2, 0xf2e6d0, 0, 0.03, -0.1, HALF), cyl(0.08, 0.02, 0xd8c4a0, 0, 0.03, -0.21, HALF), cyl(0.02, 0.3, 0x111111, 0, 0.06, -0.33, HALF), ...[0, 1, 2, 3, 4].map((k) => sph(0.02, 0x2a1a10, Math.cos(k * 1.3) * 0.04, -0.01, -0.02 - k * 0.02)), bx(0.05, 0.12, 0.06, BLACK, 0, -0.08, 0.04, -0.25)],
  goal: () => [bx(0.02, 0.18, 0.02, 0xf2f2f2, 0.06, 0.05, 0), bx(0.02, 0.18, 0.02, 0xf2f2f2, -0.06, 0.05, 0), bx(0.14, 0.02, 0.02, 0xf2f2f2, 0, 0.14, 0), bx(0.02, 0.1, 0.02, 0xf2f2f2, 0, -0.06, 0), bx(0.12, 0.12, 0.004, 0xcfd6de, 0, 0.07, 0.05)],
  ak: () => [bx(0.075, 0.1, 0.4, 0x2c3036, 0, 0.02, -0.1), bx(0.07, 0.07, 0.22, 0x8a5a33, 0, 0.0, -0.4), cyl(0.016, 0.24, BLACK, 0, 0.03, -0.62, HALF), bx(0.012, 0.06, 0.012, BLACK, 0, 0.07, -0.68), bx(0.05, 0.13, 0.06, 0x8a5a33, 0, -0.09, 0.05, -0.3),
    bx(0.06, 0.12, 0.26, 0x8a5a33, 0, -0.03, 0.24, 0.15), ...[0, 1, 2].map((k) => bx(0.05, 0.07, 0.06, 0xd9a520, 0, -0.1 - k * 0.055, -0.12 - k * 0.02, 0.3 + k * 0.12))],
  tommy: () => [bx(0.075, 0.1, 0.38, 0x2c3036, 0, 0.02, -0.12), cyl(0.03, 0.28, BLACK, 0, 0.03, -0.42, HALF), ...[0, 1, 2, 3, 4].map((k) => cyl(0.036, 0.012, DARK, 0, 0.03, -0.32 - k * 0.04, HALF)), cyl(0.11, 0.07, 0x2c3036, 0, -0.1, -0.12, 0, 0, HALF),
    bx(0.05, 0.11, 0.05, 0x8a5a33, 0, -0.09, 0.07, -0.3), bx(0.05, 0.1, 0.05, 0x8a5a33, 0, -0.08, -0.3, -0.3), bx(0.06, 0.11, 0.25, 0x8a5a33, 0, -0.02, 0.22, 0.1)],
  shred: () => [bx(0.03, 0.03, 0.55, 0x2a1a10, 0, 0, -0.15), bx(0.05, 0.3, 0.24, 0xd62828, 0, 0.04, -0.55), bx(0.052, 0.12, 0.12, 0xf2f2f2, 0, 0.02, -0.53), bx(0.04, 0.05, 0.1, BLACK, 0, 0.0, 0.16), ...[-0.008, 0, 0.008].map((y) => bx(0.034, 0.002, 0.65, SILVER, 0, y, -0.25))],
  handsaw: () => [bx(0.04, 0.12, 0.12, 0x8a5a33, 0, 0, 0.04), part(sg(new THREE.ConeGeometry(0.12, 0.55, 3), 1, 1, 0.12).rotateZ(HALF), 0xc9d0d8, 0, -0.02, -0.3, 0, HALF, 0), ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => cone(0.012, 0.02, 0x9aa3b2, 0, -0.08 + k * 0.004, -0.1 - k * 0.06, Math.PI, 0, 0, 4))],
  compound: () => { const P = [bx(0.04, 0.2, 0.05, BLACK, 0, 0, 0), bx(0.03, 0.5, 0.04, 0x2c3036, 0, 0.32, -0.08, -0.3), bx(0.03, 0.5, 0.04, 0x2c3036, 0, -0.32, -0.08, 0.3), cyl(0.05, 0.02, RED, 0, 0.56, -0.17, 0, 0, HALF), cyl(0.05, 0.02, RED, 0, -0.56, -0.17, 0, 0, HALF)];
    P.push(bx(0.004, 1.1, 0.004, 0xeeeeee, 0, 0, 0.2), bx(0.004, 1.0, 0.004, 0xbbbbbb, 0.006, 0, 0.17), bx(0.012, 0.012, 0.75, 0x333333, 0.02, 0, -0.08), bx(0.03, 0.03, 0.05, G_GREEN, 0.02, 0, -0.46)); return P; },
  disco: () => [part(new THREE.IcosahedronGeometry(0.08, 1), 0xdfe5ec, 0, 0, 0), cyl(0.01, 0.05, SILVER, 0, 0.09, 0)],
  camera: () => [bx(0.16, 0.1, 0.07, 0x1a1a1a, 0, 0, 0), cyl(0.035, 0.05, 0x333333, 0, 0, -0.05, HALF), cyl(0.025, 0.052, 0x3a7be0, 0, 0, -0.051, HALF), bx(0.04, 0.025, 0.02, 0xf2f2f2, 0.05, 0.065, 0)],
  laser: () => [bx(0.14, 0.15, 0.5, 0x1a1a24, 0, 0.0, -0.05), ...[0, 1, 2].map((k) => tor(0.06, 0.012, G_PINK, 0, 0.0, -0.36 - k * 0.07)), cyl(0.04, 0.25, 0x2a2a3a, 0, 0, -0.45, HALF), sph(0.035, G_PINK, 0, 0, -0.58), bx(0.06, 0.12, 0.08, BLACK, 0, -0.12, 0.08, -0.2), bx(0.142, 0.02, 0.4, G_PINK, 0, 0.06, -0.05)],
  water: () => [bx(0.05, 0.08, 0.2, 0xff7a1d, 0, 0.02, -0.06), cyl(0.05, 0.14, 0x3aa0ff, 0, 0.1, -0.06, HALF), cyl(0.015, 0.1, 0xffd23f, 0, 0.03, -0.2, HALF), bx(0.04, 0.12, 0.05, 0x2f7fe0, 0, -0.07, 0.02, -0.2)],
};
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
    const smoothOne = hasModel(key) && !(theme && SKIN_BUILD[theme]), b = smoothOne ? buildModel(key, light || theme === 'pixel') : BUILD[key]();
    if (!smoothOne && (!theme || !SKIN_BUILD[theme]) && theme !== 'pixel' && MORE[key]) { const m = MORE[key]({ bx, cyl, cube, HALF }); b.parts.push(...m.parts); for (const k in m.sub || {}) if (b.sub && b.sub[k]) b.sub[k].parts.push(...m.sub[k]); }
    if (theme === 'pixel') { b.parts = voxelize([...b.parts, ...Object.values(b.sub || {}).flatMap((sp) => sp.parts)]); b.sub = {}; }
    else if (theme && hasSkinModel(theme, key)) { const o = buildModel(key, true), sk = buildSkin(theme, light, key); b.parts = sk.parts; b.sub = sk.sub || {}; b.muzzle = sk.muzzle || o.muzzle; b.trail = sk.trail || null; b.dot = null; b.tex = sk.tex || null; b.wait = sk.wait || null; }
    else if (theme && SKIN_BUILD[theme]) { b.parts = SKIN_BUILD[theme](); if (MORE_SKIN[theme]) b.parts.push(...MORE_SKIN[theme]({ bx, cyl, cube, HALF })); b.sub = {}; }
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
export function skinMaterial(theme) {
  if (skinMats[theme]) return skinMats[theme];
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
export function makeWeaponMesh(key, { material = baseGunMaterial, dot = false, shadow = false, skin = null, light = false } = {}) {
  if (WEAPONS[key] && WEAPONS[key].sun) return sunWeaponMesh(light); // David's Weapon: a glowing sun, not a gun model
  if (TEXW[key]) skin = null;
  const d = getWeaponData(key, skin, light);
  if (skin) material = skinMaterial(skin);
  if (d.tex) { material = texMaterial(d.tex); if (!d.geo.attributes.uv && d.geo.attributes.tuv) d.geo.setAttribute('uv', d.geo.attributes.tuv); }
  else if (WEAPONS[key] && WEAPONS[key].owner && material === baseGunMaterial) material = skinMaterial('owner');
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
