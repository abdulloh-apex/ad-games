// Realistic surface detail, made in the graphics card: worn metal edges, scratches, wood grain, stains and rough spots.
// One switch (DETAIL.value) turns it off on Low graphics.
export const DETAIL = { value: 1 };
const NOISE = `
uniform float uDetail;
float dh(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float dn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(dh(i), dh(i + vec3(1,0,0)), f.x), mix(dh(i + vec3(0,1,0)), dh(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(dh(i + vec3(0,0,1)), dh(i + vec3(1,0,1)), f.x), mix(dh(i + vec3(0,1,1)), dh(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
// ---- weapons. surf = (edge, metal, roughness, wood) for every part. wrap: 0 none, 1 plain colour, 2 pattern
export function gunShader(m, { wrap = 0, key = '', extra = null, scale = '3.2', clean = false } = {}) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uDetail = DETAIL;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 surf; varying vec4 vSurf; varying vec3 vOP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf; vOP = position;');
    if (wrap === 2) sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      vec3 an = abs(normal);
      vMapUv = (an.x > 0.5 ? position.zy : an.y > 0.5 ? position.xz : position.xy) * ${scale};
      #ifdef USE_EMISSIVEMAP
      vEmissiveMapUv = vMapUv;
      #endif`);
    const base = wrap === 0 ? '#include <color_fragment>\n  float cover = 0.0;'
      : `float cl = dot(vColor, vec3(0.299, 0.587, 0.114));
  float cover = smoothstep(0.036, 0.06, cl); // black parts (barrel, grip, sights) stay black steel
  cover *= step(-0.01, vSurf.z); // glowing parts keep their colour
  diffuseColor.rgb = mix(vColor, diffuseColor.rgb * ${wrap === 2 ? 'mix(0.62, 1.15, clamp(cl * 1.6, 0.0, 1.0))' : 'mix(0.72, 1.0, clamp(cl * 2.5, 0.0, 1.0))'}, cover);`;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vSurf; varying vec3 vOP;' + NOISE)
      .replace('#include <color_fragment>', `${base}
  float gGrime = 0.5, gWear = 0.0, gStreak = 0.5, gMet = mix(vSurf.y, metalness, cover), gRgh = mix(vSurf.z, roughness, cover);
  if (vSurf.z < -0.01) diffuseColor.rgb *= 0.3;
  if (uDetail > 0.5) {
    gGrime = dn(vOP * 42.0) * 0.6 + dn(vOP * 110.0) * 0.4;
    gStreak = dn(vec3(vOP.xy * 210.0, vOP.z * 16.0));
    float grain = dn(vec3(vOP.xy * 85.0 + dn(vOP * 14.0) * 2.5, vOP.z * 8.0));
    diffuseColor.rgb *= mix(1.0, 0.5 + 0.75 * grain, vSurf.w * (1.0 - cover));
    ${clean ? 'gGrime = 0.5; gStreak = 0.5;' : ''}
    diffuseColor.rgb *= 0.86 + 0.28 * gGrime;
    diffuseColor.rgb *= 1.0 + (gStreak - 0.5) * 0.3 * gMet;
    gWear = smoothstep(0.08, 0.27, vSurf.x) * smoothstep(0.42, 0.8, dn(vOP * 47.0 + 7.0) * 0.55 + dn(vOP * 190.0) * 0.45);
    vec3 bare = mix(vec3(0.46, 0.48, 0.51), diffuseColor.rgb * 1.7 + 0.04, max(vSurf.w, step(vSurf.y, 0.05)));
    diffuseColor.rgb = mix(diffuseColor.rgb, bare, gWear * 0.6);
  }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gRgh + (gGrime - 0.5) * 0.26 + (gStreak - 0.5) * 0.12 * gMet - gWear * 0.12, 0.07, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = clamp(mix(gMet, max(gMet, 0.9), gWear * step(0.05, vSurf.y)), 0.0, 1.0);');
    // parts with a negative roughness glow in their own colour
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vColor.rgb * step(vSurf.z, -0.01) * 0.62;\n' + (extra || ''));
  };
  m.customProgramCacheKey = () => 'gun_' + wrap + '_' + key + scale + (clean ? 'c' : '');
  return m;
}
// what a part is made of, guessed from its colour (sRGB hex): [metal, roughness, wood]
export function surfOf(hex) {
  const r = (hex >> 16) / 255, g = ((hex >> 8) & 255) / 255, b = (hex & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, s = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1) + 1e-6);
  let h = 0; if (mx > mn) h = mx === r ? ((g - b) / (mx - mn) + 6) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4; h *= 60;
  if (s < 0.28) { if (l < 0.2) return [0.62, 0.46, 0]; if (l < 0.5) return [0.82, 0.4, 0]; if (l < 0.9) return [0.95, 0.24, 0]; return [0, 0.42, 0]; }
  if (h > 36 && h < 52 && s > 0.65 && l > 0.4 && l < 0.6) return [0.95, 0.25, 0]; // gold
  if (h > 12 && h < 38 && l < 0.5 && s > 0.28 && s < 0.72) return [0, 0.5, 1]; // wood
  if (s < 0.5 && l < 0.45) return [0.2, 0.55, 0]; // painted steel
  return [0.05, 0.34, 0]; // plastic and paint
}
// ---- floors and walls: big soft stains, dirt at the bottom of walls, shiny and dull spots. Breaks up the repeating pattern
export function worldShader(m, { grime = 1, shine = 0.25, key = '' } = {}) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uDetail = DETAIL;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(position, 1.0)).xyz; vWN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
  float wMac = 0.5;
  if (uDetail > 0.5) {
    float up = abs(vWN.y);
    wMac = dn(vWP * 0.22) * 0.55 + dn(vWP * 0.9 + 4.0) * 0.45;
    float streaks = dn(vec3(vWP.x * 2.6 + vWP.z * 2.6, vWP.y * 0.35, 1.0)) * (1.0 - up);
    float foot = (1.0 - up) * smoothstep(0.9, 0.0, vWP.y) * step(-0.2, vWP.y);
    diffuseColor.rgb *= 1.0 + ${grime.toFixed(2)} * ((wMac - 0.55) * 0.42 - streaks * 0.1 - foot * (0.14 + 0.2 * wMac));
  }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = clamp(roughnessFactor + (wMac - 0.55) * ${(shine * 2).toFixed(2)}, 0.06, 1.0);`);
  };
  m.customProgramCacheKey = () => 'world_' + key + grime + shine;
  return m;
}
