// Verified badge: white check in a blue scalloped badge.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PATH = (() => {
  let d = '';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 9.4 : 11.4;
    d += (i ? 'L' : 'M') + (12 + Math.cos(a) * r).toFixed(2) + ' ' + (12 + Math.sin(a) * r).toFixed(2);
  }
  return d + 'Z';
})();
export const VBADGE = `<svg class="vbadge" viewBox="0 0 24 24" aria-label="verified"><path fill="#1d9bf0" stroke="#1d9bf0" stroke-width="1.6" stroke-linejoin="round" d="${PATH}"/><path d="M7.3 12.4l3.1 3.1 6.3-6.6" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export const nameHTML = (name, verified, owner) => `${owner ? '<b class="crown">👑</b> ' : ''}${esc(name)}${verified || owner ? ' ' + VBADGE : ''}${owner ? ' <b class="own-tag">OWNER</b>' : ''}`;
// draw on a 2D canvas, centred at x,y with radius r
export function drawBadge(g, x, y, r) {
  const k = r / 12;
  g.save();
  g.translate(x - 12 * k, y - 12 * k);
  g.scale(k, k);
  const p = new Path2D(PATH);
  g.fillStyle = '#1d9bf0'; g.strokeStyle = '#1d9bf0'; g.lineWidth = 1.6; g.lineJoin = 'round';
  g.fill(p); g.stroke(p);
  g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(7.3, 12.4); g.lineTo(10.4, 15.5); g.lineTo(16.7, 8.9); g.stroke();
  g.restore();
}
