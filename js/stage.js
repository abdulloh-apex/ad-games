// Finished maps made in Blender (assets/maps/<name>): one small model, one baked light picture and one sheet of signs.
// The light (sun, sky, lamps, bounce, soft shadows) is already in the picture, so maps look the same on every
// graphics setting and cost very little to draw. Players still cast live shadows on High and Medium.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { isTouch } from './util.js';

const V = '?v=3', BASE = './assets/maps/';
// r roughness, m metal, t surface pattern (sheet + channel), s pattern size (per metre), k how strong
const SURF = {
  panel: { r: 0.6, t: 'ar', s: 0.3, k: 0.22 }, concrete: { r: 0.82, t: 'ar', s: 0.42, k: 0.5 }, tile: { r: 0.42, t: 'bb', s: 0.5, k: 0.62 },
  metal: { r: 0.42, m: 0.35, t: 'ag', s: 0.7, k: 0.4 }, rubber: { r: 0.5, t: 'ab', s: 0.9, k: 0.5 }, paint: { r: 0.42 }, wood: { r: 0.72, t: 'br', s: 0.42, k: 0.85 },
  fabric: { r: 0.92, t: 'ab', s: 3, k: 0.25 }, leaf: { r: 0.72, t: 'bg', s: 0.8, k: 0.5 }, grass: { r: 0.95, t: 'bg', s: 0.3, k: 0.95 }, dirt: { r: 0.95, t: 'ar', s: 0.3, k: 1.1 },
  stone: { r: 0.88, t: 'ar', s: 0.3, k: 1.0 }, vinyl: { r: 0.26, t: 'ar', s: 0.1, k: 0.1 }, snow: { r: 0.8, t: 'ar', s: 0.16, k: 0.18 }, ice: { r: 0.12, t: 'ar', s: 0.2, k: 0.3 },
  sand: { r: 0.95, t: 'ar', s: 0.8, k: 0.5 }, plaster: { r: 0.9, t: 'ar', s: 0.5, k: 0.4 }, decal: { r: 0.6 }, light: { r: 1 }, gem: { r: 0.12, m: 0.1 }, glass: { r: 0.05, m: 0.1 }, board: { r: 0.5 },
  grid: { r: 0.5, t: 'ar', s: 0.42, k: 0.08, p: 'vec2 q = abs(fract(vUvS) - 0.5), w = fwidth(vUvS), l = smoothstep(0.5 - 0.013 - w, vec2(0.5 - 0.006), q); vec2 e = abs(fract(vUvS * 0.5) - 0.5) * 2.0; float cr = step(0.86, e.x) * step(0.86, e.y); float fd = clamp(0.05 / max(w.x, w.y), 0.0, 1.0); PM = mix(1.0, 0.72 - 0.34 * cr, max(l.x, l.y) * (0.45 + 0.55 * cr) * fd);' },
  brick: { r: 0.85, t: 'ar', s: 0.5, k: 0.4, p: 'vec2 b = vUvS / vec2(0.5, 0.2); float rw = floor(b.y); b.x += 0.5 * mod(rw, 2.0); vec2 f = fract(b), w = fwidth(b) + 0.001, m = smoothstep(vec2(0.0), vec2(0.035, 0.09) + w, min(f, 1.0 - f)); float r1 = fract(sin(dot(floor(b), vec2(12.9, 78.2))) * 43758.5), fd = clamp(0.35 / w.y, 0.0, 1.0); PM = mix(1.0, (0.9 + 0.2 * r1) * mix(0.7, 1.0, m.x * m.y), fd);' },
  slab: { r: 0.8, t: 'ar', s: 0.42, k: 0.42, p: 'vec2 b = vUvS / 1.5; b.x += 0.5 * mod(floor(b.y), 2.0); vec2 f = fract(b), w = fwidth(b) + 0.0005, m = smoothstep(vec2(0.003), vec2(0.014) + w, min(f, 1.0 - f)); float r1 = fract(sin(dot(floor(b), vec2(12.9, 78.2))) * 43758.5), fd = clamp(0.12 / max(w.x, w.y), 0.0, 1.0); PM = mix(1.0, (0.95 + 0.1 * r1) * mix(0.66, 1.0, m.x * m.y), fd);' },
  paper: { r: 0.92, t: 'ar', s: 0.5, k: 0.3, p: 'float x = vUvS.x / 0.32, w = fwidth(x), a = smoothstep(0.5 - w - 0.02, 0.5 + w, abs(fract(x) - 0.5) * 2.0), tn = smoothstep(0.9 - w * 2.0, 0.94, abs(fract(x * 1.0) - 0.5) * 2.0); PM = mix(1.0, mix(0.87, 1.05, a) * mix(1.0, 0.82, tn), clamp(0.5 / w, 0.0, 1.0));' },
  ceil: { r: 0.9, t: 'ar', s: 0.9, k: 0.45, p: 'vec2 b = vUvS / 1.2, f = fract(b), w = fwidth(b) + 0.0005, m = smoothstep(vec2(0.006), vec2(0.02) + w, min(f, 1.0 - f)); PM = mix(1.0, mix(0.62, 1.0, m.x * m.y), clamp(0.12 / max(w.x, w.y), 0.0, 1.0));' },
  shingle: { r: 0.85, t: 'ar', s: 0.5, k: 0.4, p: 'vec2 b = vUvS / vec2(0.42, 0.34); float rw = floor(b.y); b.x += 0.5 * mod(rw, 2.0); vec2 f = fract(b), w = fwidth(b) + 0.001; float r1 = fract(sin(dot(floor(b), vec2(12.9, 78.2))) * 43758.5), e = smoothstep(0.0, 0.05 + w.x, min(f.x, 1.0 - f.x)), g = smoothstep(0.0, 0.32, f.y); PM = mix(1.0, (0.88 + 0.2 * r1) * mix(0.72, 1.0, min(e, g * 0.6 + 0.4)), clamp(0.4 / max(w.x, w.y), 0.0, 1.0));' }, lava: { r: 1, t: 'cr', s: 1, k: 0 }, water: { r: 0.1, t: 'cr', s: 0.05, k: 0 },
};
const wait = {}, tl = new THREE.TextureLoader();
let gl = null, sheets = null;
const tex = (u, srgb, rep) => new Promise((ok, no) => tl.load(u, (t) => {
  t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; ok(t);
}, undefined, no));
function loader() {
  if (!gl) { gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder); sheets = Promise.all([tex(BASE + 'detail-a.webp' + V, false, true), tex(BASE + 'detail-b.webp' + V, false, true), tex(BASE + 'detail-c.webp' + V, false, true)]).then(([a, b, c]) => ({ a, b, c })); }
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
      : `diffuseColor.rgb = vCol.rgb;${pat ? `\nfloat pt = texture2D(uPat, vUvS * ${f.s.toFixed(3)}).${{ r: 'r', g: 'g', b: 'b' }[f.t[1]]} - 0.5; diffuseColor.rgb *= 1.0 + pt * ${f.k.toFixed(2)} * 1.6;` : ''}${f.p ? `\nfloat PM = 1.0; { ${f.p} } diffuseColor.rgb *= PM;` : ''}`);
    if (pat) fs = fs.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor - pt * 0.35, 0.05, 1.0);');
    if (kind === 'water') fs = fs.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness;').replace('#include <normal_fragment_maps>', `vec2 wp = vUvS; vec3 wa = texture2D(uPat, wp * 0.085 + vec2(uTime * 0.012, uTime * 0.008)).rgb, wb = texture2D(uPat, wp * 0.07 + vec2(0.37 - uTime * 0.010, uTime * 0.011)).rgb; float w3 = texture2D(uPat, wp * 0.012 + vec2(-uTime * 0.002, uTime * 0.0015)).r;
normal = normalize((viewMatrix * vec4((wa.r - 0.5) * 0.34, 1.0, (wb.r - 0.5) * 0.34, 0.0)).xyz); float net = min(wa.g, wb.b) * 1.5, fw = clamp(length(vViewPosition) / 120.0, 0.0, 1.0);
diffuseColor.rgb *= 0.86 + 0.26 * w3; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.97, 1.0), clamp(net, 0.0, 1.0) * 0.62 * (1.0 - fw));`);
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
const LAVA = `vec2 lp = vUvS; vec3 la = texture2D(uPat, lp * 0.052 + vec2(uTime * 0.006, uTime * 0.004)).rgb, lb = texture2D(uPat, lp * 0.043 + vec2(0.41 - uTime * 0.005, uTime * 0.006)).rgb; float ls = texture2D(uPat, lp * 0.016 + vec2(uTime * 0.0015, -uTime * 0.002)).r, ln = clamp((la.g + lb.b) * 0.62, 0.0, 1.0), pul = 0.9 + 0.1 * sin(uTime * 1.3 + ls * 12.0);
outgoingLight = mix(vec3(0.80, 0.15, 0.008), vec3(1.18, 0.34, 0.015), smoothstep(0.25, 0.8, ls)); outgoingLight = mix(outgoingLight, vec3(1.45, 0.74, 0.13), ln * (0.25 + 0.6 * ls)) * pul; outgoingLight = mix(outgoingLight, vec3(1.0, 0.38, 0.06), clamp(length(vViewPosition) / 200.0, 0.0, 0.85));`;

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
