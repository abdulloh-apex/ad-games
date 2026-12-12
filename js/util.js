export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (arr) => arr[(Math.random() * arr.length) | 0];
// frame-rate independent smoothing
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const wrapAngle = (a) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};
export const dampAngle = (a, b, k, dt) => a + wrapAngle(b - a) * (1 - Math.exp(-k * dt));

const KEY = 'rv_settings';
const DEF = { sens: 1, fov: 78, vol: 70, quality: null, showFps: false };
export const Settings = Object.assign({}, DEF, (() => {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
})());
export function saveSettings() {
  try { localStorage.setItem(KEY, JSON.stringify(Settings)); } catch {}
}
export const isTouch = (() => {
  try {
    return matchMedia('(pointer: coarse)').matches || ('ontouchstart' in window && navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches);
  } catch { return false; }
})();
if (!Settings.quality) Settings.quality = isTouch ? 'medium' : 'high';
