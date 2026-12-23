// The places you can hide in. Maple Town is made for this game; the others are the big maps of Rift Rush, seen from a new side.
import { MAPS } from '../js/maps.js';
import { S } from '../js/stages.js';
import { S as OWN } from './shapes.js';
Object.assign(S, OWN);
MAPS.town = {
  name: 'Maple Town', open: false, stage: 'town', W: 128, D: 104, wallH: 16, spawnZ: 9, spawnY: 0.02, scale: 1, clouds: 0.55, floorM: 'grass', floor: 0x6fa352, wall: 0xcfc6b4, wallM: 'concrete', propM: 'concrete',
  sky: [0x4d95e6, 0xe9eef0], sun: 0xffedd2, light: { sun: 2.6, hemi: 1.3, sky: 0xeef2fa, ground: 0x8fa777, fog: [0xe3eaee, 90, 420] }, sunPos: [22, 40, 24.8], shade: 0, envAt: [0, 9, 14], envK: 0.7,
};
export const LIST = [
  { id: 'town', name: 'Maple Town', tip: 'Gigantic: 9 buildings to enter', seek: 270, far: 1 },
  { id: 'village', name: 'Lantern Village', tip: 'Tea house, pond, blossoms', seek: 200 },
  { id: 'docks', name: 'Harbor Docks', tip: 'Containers and cranes', seek: 200 },
  { id: 'station', name: 'Metro Station', tip: 'Tiles, trains, tunnels', seek: 200 },
  { id: 'playground', name: 'Toy Box', tip: 'Giant toys everywhere', seek: 180 },
  { id: 'construction', name: 'Building Site', tip: 'Scaffolds and cabins', seek: 200 },
  { id: 'crossroads', name: 'Crossroads', tip: 'City streets and shops', seek: 200 },
  { id: 'graveyard', name: 'Graveyard', tip: 'Dark, for brave painters', seek: 180 },
];
export { MAPS };
