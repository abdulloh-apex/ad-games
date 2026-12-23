// The body every avatar has: one clean block for each arm and leg, one for the chest, one for the head. (Same shape as js/adlook.js.)
// The clothes are one long picture that goes round the block: front, outside, back, inside.
import * as THREE from 'three';
import { pillar, blockGeo } from './adlook.js';
const G = {}, keep = (k, f) => (G[k] ||= f()), AW = 0.384, AZ = 0.4, LW = 0.392;
// pillar() makes four sides: 0 back, 1 right (+x), 2 front, 3 left, 36 points each when it has caps on both ends; map[side] = [u0, u1]
function round(g, map) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const s = g.userData.side[i] ?? 2; const [a, b] = map[s]; uv.setX(i, a + (b - a) * Math.min(0.998, Math.max(0.002, uv.getX(i)))); } return g; }
const sided = (w, d, y1, y0, o) => { const g = pillar(w, d, y1, y0, o), rows = 2 + (o.top ? 3 : 0) + (o.bot ? 3 : 0), S = (g.userData.side = {}); for (let s = 0; s < 4; s++) for (let i = 0; i < rows * 6; i++) S[s * rows * 6 + i] = s; return g; };
const T = [[0.6, 1], [0.4, 0.6], [0, 0.4], [0.6, 0.4]], R = [[0.5, 0.75], [0.25, 0.5], [0, 0.25], [0.75, 1]], L = [[0.5, 0.75], [1, 0.75], [0, 0.25], [0.5, 0.25]]; // chest: front, side, back; limbs: front, outside, back, inside (the left one is mirrored)
const limb = (k, w, d, y1, y0, o) => [keep(k + 'R', () => round(sided(w, d, y1, y0, o), R)), keep(k + 'L', () => round(sided(w, d, y1, y0, o), L))];
export const wrapGeo = {
  torso: () => keep('torso', () => round(sided(0.8, 0.4, 0.4, -0.4, { top: 1, bot: 1 }), T)),
  arm: () => limb('arm', AW, AZ, 0.23, -0.18, { top: 1, v0: 0.26 / 0.67 }), fore: () => limb('fore', AW, AZ, 0.12, -0.14, { v1: 0.26 / 0.67 }),
  thigh: () => limb('thigh', LW, 0.4, 0.2, -0.2, { top: 1, v0: 0.3 / 0.7 }), shin: () => limb('shin', LW, 0.4, 0.13, -0.17, { v1: 0.3 / 0.7 }),
  // a shoe is the end of the leg, h high; its floor is where the old sole was (y -.11)
  shoe: (h) => limb('shoe' + h, LW + 0.014, 0.428, h - 0.11, -0.11, { top: 1 }).map((g) => (g.userData.up ? g : (g.translate(0, 0, 0.055), (g.userData.up = 1), g))),
};
// everything a figure needs to know about its limbs: [right, left] shapes and materials
export function bodyParts(av) { const s = av.wrapS, p = av.wrapP, two = (g) => [g, g]; return { torso: s || av.wrapT ? wrapGeo.torso() : blockGeo.torso(), arm: s ? wrapGeo.arm() : two(blockGeo.arm()), fore: s && !av.foreMat ? wrapGeo.fore() : two(blockGeo.fore()), thigh: p ? wrapGeo.thigh() : two(blockGeo.thigh()), shin: p && !av.shinMat ? wrapGeo.shin() : two(blockGeo.shin()), shoe: av.shoeH ? wrapGeo.shoe(av.shoeH) : two(blockGeo.shoe()) }; }
