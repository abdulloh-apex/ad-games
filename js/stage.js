// Finished maps made in Blender (assets/maps/<name>): one small model, one baked light picture and one sheet of signs.
// The light (sun, sky, lamps, bounce, soft shadows) is already in the picture, so maps look the same on every
// graphics setting and cost very little to draw. Players still cast live shadows on High and Medium.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { isTouch } from './util.js';

const V = '?v=2', BASE = './assets/maps/';
// r roughness, m metal, t surface pattern (sheet + channel), s pattern size (per metre), k how strong
const SURF = {
  panel: { r: 0.6, t: 'ar', s: 0.3, k: 0.22 }, concrete: { r: 0.82, t: 'ar', s: 0.42, k: 0.5 }, tile: { r: 0.42, t: 'bb', s: 0.5, k: 0.62 },
  metal: { r: 0.42, m: 0.35, t: 'ag', s: 0.7, k: 0.4 }, rubber: { r: 0.5, t: 'ab', s: 0.9, k: 0.5 }, paint: { r: 0.42 }, wood: { r: 0.72, t: 'br', s: 0.42, k: 0.85 },
  fabric: { r: 0.92, t: 'ab', s: 3, k: 0.25 }, leaf: { r: 0.72, t: 'bg', s: 0.8, k: 0.5 }, grass: { r: 0.95, t: 'bg', s: 0.3, k: 0.95 }, dirt: { r: 0.95, t: 'ar', s: 0.3, k: 1.1 },
  stone: { r: 0.88, t: 'ar', s: 0.3, k: 1.0 }, vinyl: { r: 0.26, t: 'ar', s: 0.1, k: 0.1 }, snow: { r: 0.8, t: 'ar', s: 0.16, k: 0.18 }, ice: { r: 0.12, t: 'ar', s: 0.2, k: 0.3 },
  sand: { r: 0.95, t: 'ar', s: 0.8, k: 0.5 }, plaster: { r: 0.9, t: 'ar', s: 0.5, k: 0.4 }, decal: { r: 0.6 }, light: { r: 1 }, gem: { r: 0.12, m: 0.1 }, glass: { r: 0.05, m: 0.1 }, board: { r: 0.5 }, lava: { r: 1 }, water: { r: 0.05 },
};
const wait = {}, tl = new THREE.TextureLoader();
let gl = null, sheets = null;
const tex = (u, srgb, rep) => new Promise((ok, no) => tl.load(u, (t) => {
  t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; ok(t);
}, undefined, no));
function loader() {
  if (!gl) { gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder); sheets = Promise.all([tex(BASE + 'detail-a.webp' + V, false, true), tex(BASE + 'detail-b.webp' + V, false, true)]).then(([a, b]) => ({ a, b })); }
  return gl;
}
function material(kind, baked, u, sh) {
  const f = SURF[kind] || SURF.paint, m = new THREE.MeshStandardMaterial({ roughness: f.r, metalness: f.m || 0 }), glow = kind === 'light', dec = kind === 'decal', pat = f.t && sh[f.t[0]];
  if (kind === 'glass') { m.transparent = true; m.opacity = 0.16; m.depthWrite = false; m.envMapIntensity = 1.4; }
  if (dec) { m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
  if (kind === 'board') m.userData.board = true;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); if (pat) s.uniforms.uPat = { value: pat };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color; attribute vec2 uv1; varying vec4 vCol; varying vec2 vLm; varying vec2 vUvS;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCol = vec4(pow(color.rgb, vec3(2.2)), color.a * 15.94); vLm = uv1; vUvS = uv;');
    let fs = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vCol; varying vec2 vLm; varying vec2 vUvS; uniform sampler2D uLight; uniform sampler2D uPat; uniform sampler2D uDecal; uniform sampler2D uBoard; uniform float uLightK; uniform float uShade; uniform float uTime;`);
    fs = fs.replace('#include <color_fragment>', dec ? 'vec4 dc = texture2D(uDecal, vUvS); diffuseColor = vec4(dc.rgb * vCol.rgb, dc.a); if (dc.a < 0.02) discard;'
      : kind === 'board' ? 'diffuseColor.rgb = texture2D(uBoard, vUvS).rgb;'
      : `diffuseColor.rgb = vCol.rgb;${pat ? `\nfloat pt = texture2D(uPat, vUvS * ${f.s.toFixed(3)}).${{ r: 'r', g: 'g', b: 'b' }[f.t[1]]} - 0.5; diffuseColor.rgb *= 1.0 + pt * ${f.k.toFixed(2)} * 1.6;` : ''}`);
    if (pat) fs = fs.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor - pt * 0.35, 0.05, 1.0);');
    if (glow) fs = fs.replace('#include <opaque_fragment>', 'outgoingLight = vCol.rgb * min(2.4, 0.75 + vCol.a * 0.3);\n#include <opaque_fragment>');
    else if (kind === 'board') fs = fs.replace('#include <opaque_fragment>', 'outgoingLight = diffuseColor.rgb * 1.05 + reflectedLight.indirectSpecular * 0.5;\n#include <opaque_fragment>');
    else if (kind === 'lava') fs = fs.replace('#include <opaque_fragment>', LAVA + '\n#include <opaque_fragment>');
    else if (baked) {
      fs = fs.replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
reflectedLight.directDiffuse = vec3(0.0); reflectedLight.directSpecular *= 0.0;
vec3 lmc = texture2D(uLight, vLm).rgb * uLightK;
float specK = clamp(dot(lmc, vec3(0.4)), 0.12, 1.0);
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  lmc *= 1.0 - uShade * (1.0 - getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowIntensity, directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0]));
#endif
irradiance = ${dec ? 'mix(lmc, vec3(1.0), clamp(vCol.a, 0.0, 1.0))' : 'lmc'} * PI;`).replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\niblIrradiance = vec3(0.0); radiance *= specK;');
    } else fs = fs.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vCol.rgb * vCol.a;');
    s.fragmentShader = fs;
  };
  m.customProgramCacheKey = () => 'stage_' + kind + (baked ? 'b' : 'd');
  return m;
}
const LAVA = `vec2 lp = vUvS * 0.16; float a1 = texture2D(uPat, lp + vec2(uTime * 0.012, uTime * 0.007)).r, b1 = texture2D(uPat, lp * 1.9 - vec2(uTime * 0.009, -uTime * 0.013)).r;
float q = smoothstep(0.35, 0.75, a1 * 0.55 + b1 * 0.55); outgoingLight = mix(vec3(0.75, 0.10, 0.01), vec3(1.7, 0.72, 0.10), q) + vec3(1.0, 0.75, 0.3) * smoothstep(0.72, 0.95, q) * 0.7;`;

// light: { k } = how bright the picture is. Returns a group; group.userData.tick(dt) moves what moves
export function loadStage(name, info, opt = {}) {
  if (wait[name]) return wait[name];
  const g = loader(), d = BASE + name + '/', V = '?v=' + (info.v || 1);
  return (wait[name] = Promise.all([new Promise((ok, no) => g.load(d + 'stage.glb' + V, ok, undefined, no)), tex(d + 'light.webp' + V, true), !info.decal ? null : tex(d + 'decal.webp' + V, true), sheets]).then(([glb, light, decal, sh]) => {
    light.generateMipmaps = false; light.minFilter = THREE.LinearFilter; if (decal) decal.anisotropy = 8;
    const u = { uLight: { value: light }, uDecal: { value: decal }, uBoard: { value: null }, uLightK: { value: info.light }, uShade: { value: opt.shade ?? 0.5 }, uTime: { value: 0 } }, root = new THREE.Group(), mats = {}, layers = {};
    const list = []; glb.scene.updateMatrixWorld(true); glb.scene.traverse((o) => o.isMesh && list.push(o));
    for (const o of list) {
      const nm = o.material.name || o.name, cut = nm.indexOf('_'), layer = cut < 0 ? 'main' : nm.slice(0, cut), kind = cut < 0 ? nm : nm.slice(cut + 1), key = layer === 'main' ? kind : '~' + kind;
      const m = new THREE.Mesh(o.geometry, (mats[key] ||= material(kind, layer === 'main', u, sh)));
      o.matrixWorld.decompose(m.position, m.quaternion, m.scale); m.updateMatrix(); m.matrixAutoUpdate = false; m.receiveShadow = layer === 'main' && !['light', 'glass', 'board', 'lava'].includes(kind); m.castShadow = false;
      if (kind === 'decal') m.renderOrder = 1; if (kind === 'glass') m.renderOrder = 3;
      (layers[layer] ||= root.add(new THREE.Group()).children[root.children.length - 1]).add(m);
    }
    root.userData = { layers, u, mats, tick(dt) { u.uTime.value += dt; if (opt.tick) opt.tick(root, dt, u.uTime.value); } };
    return root;
  }).catch((e) => { wait[name] = null; throw e; }));
}
// what shiny things mirror: a picture taken inside the map itself
export function stageEnv(root, renderer, at, sky) {
  const pm = new THREE.PMREMGenerator(renderer), sc = new THREE.Scene(), par = root.parent, p0 = root.position.clone(); let sk = null;
  if (sky) { sk = new THREE.Mesh(sky.geometry, sky.material); sc.add(sk); }
  sc.add(root); root.position.set(-at[0], -at[1], -at[2]); const tm = renderer.toneMapping; const rt = pm.fromScene(sc, 0.02, 0.1, 900); renderer.toneMapping = tm;
  root.position.copy(p0); if (par) par.add(root); else sc.remove(root); pm.dispose(); return rt.texture;
}
export const smallScreen = isTouch;
