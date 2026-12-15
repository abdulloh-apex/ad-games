// Ranked: the ranks, their badges and the rank card. Ranks work like in Rivals: 18 steps of 200 ELO, then Nemesis and Archnemesis.
const $ = (id) => document.getElementById(id);
const METALS = [['Bronze', '#c97a3a', '#7c431a'], ['Silver', '#c9d2de', '#6d7887'], ['Gold', '#ffd23f', '#a86f00'], ['Platinum', '#62e6d4', '#1c7f78'], ['Diamond', '#62b4ff', '#1b4fb0'], ['Onyx', '#a78bff', '#33206e'], ['Nemesis', '#ff4b5f', '#7d0a1c'], ['Archnemesis', '#ff9a3d', '#b3001e']];
const ROM = ['I', 'II', 'III'];
// every rank you can pick, with the ELO it starts at
export const RANKS = [...METALS.slice(0, 6).flatMap(([n], i) => ROM.map((r, k) => ({ name: `${n} ${r}`, from: (i * 3 + k) * 200 }))), { name: 'Nemesis', from: 3600 }, { name: 'Archnemesis', from: 3600, arch: true }];
export function rankInfo(rp, name) {
  rp = Math.max(0, +rp || 0);
  const i = rp >= 3600 ? (name === 'Archnemesis' ? 19 : 18) : Math.floor(rp / 200), r = RANKS[i], m = METALS.find((x) => r.name.startsWith(x[0]));
  return { name: r.name, i, color: m[1], dark: m[2], from: r.from, next: i < 18 ? r.from + 200 : null, nextName: i < 18 ? RANKS[i + 1].name : null };
}
// own medal design: a metal coin with rays, a different symbol for every rank, and 1, 2 or 3 stars for the level
let uid = 0; // every badge needs its own gradient name
const LOOK = { // light, middle, dark, edge glow, symbol
  Bronze: ['#ffcf9e', '#c4743a', '#5a2c10', '', 'M32 15c2 7 9 9 9 17a9 9 0 0 1-18 0c0-4 2-6 4-8 0 3 1 4 3 4 2-4 0-8 2-13z'],
  Silver: ['#ffffff', '#aab4c2', '#4a5361', '', 'M32 12l4 5v15h6v4h-7.500v8h-5v-8H22v-4h6V17z'],
  Gold: ['#fff6c4', '#f0b51e', '#855000', '', 'M32 13l3 8 7-5-3 8 9 1-7 5 7 5-9 1 3 8-7-5-3 8-3-8-7 5 3-8-9-1 7-5-7-5 9-1-3-8 7 5z'],
  Platinum: ['#e6fffb', '#4fcfbe', '#0f5f5a', '', 'M35 12 21 33h9l-3 13 15-20h-9z'],
  Diamond: ['#eef8ff', '#4f9dff', '#12388f', '#4f9dff', 'M32 12v34M17.300 20.500l29.400 17M46.700 20.500l-29.400 17M32 18l-5-4M32 18l5-4M32 40l-5 4M32 40l5 4M22 23.200l-6 1.500M22 23.200l-1.500-6M42 34.800l6-1.500M42 34.800l1.500 6M42 23.200l6 1.500M42 23.200l1.500-6M22 34.800l-6-1.500M22 34.800l-1.500 6'],
  Onyx: ['#d9c8ff', '#7b55e0', '#1a0f3d', '#8a5cff', 'M38 13a16 16 0 1 0 8 25 13 13 0 0 1-8-25zM44 18l1.600 4 4 1.600-4 1.600L44 29l-1.600-3.800-4-1.600 4-1.600z'],
  Nemesis: ['#ffd0d4', '#e0223c', '#4d0512', '#ff2b4b', 'M32 13c-8.500 0-14 5.600-14 12.500 0 4.600 2.200 7.700 5.500 9.700V41h4v-3h2.500v3h4v-3h2.500v3h4v-5.800c3.300-2 5.500-5.100 5.500-9.700C46 18.600 40.500 13 32 13zM26 23.500a3.600 3.600 0 1 1 0 7.200 3.600 3.600 0 0 1 0-7.200zm12 0a3.600 3.600 0 1 1 0 7.200 3.600 3.600 0 0 1 0-7.200zM32 30l2 4h-4z'],
  Archnemesis: ['#fff0c0', '#ff7a1f', '#7a0010', '#ff5a1f', 'M12 29c5-9 12-13 20-13s15 4 20 13c-5 9-12 13-20 13s-15-4-20-13zM32 18.500c-4 6-4 15 0 21 4-6 4-15 0-21z'],
};
const STAR = (x, y, r) => { let d = ''; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, q = k % 2 ? r * 0.45 : r; d += (k ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(2) + ' ' + (y + Math.sin(a) * q).toFixed(2); } return d + 'z'; };
export function rankBadge(info, size = 44) {
  const [n, t] = info.name.split(' '), id = 'rg' + ++uid, [L, M, D, glow, sym] = LOOK[n], stars = t ? t.length : 0, top = !t, line = n === 'Diamond';
  let rays = ''; const N = top ? 12 : 16, r1 = top ? 31.500 : 29.500, r2 = top ? 24.500 : 27;
  for (let k = 0; k < N * 2; k++) { const a = (k * Math.PI) / N - Math.PI / 2, r = k % 2 ? r2 : r1; rays += (k ? 'L' : 'M') + (32 + Math.cos(a) * r).toFixed(2) + ' ' + (30 + Math.sin(a) * r).toFixed(2); }
  const st = stars === 1 ? [[32, 56]] : stars === 2 ? [[25, 55], [39, 55]] : stars === 3 ? [[19, 52.500], [32, 56.500], [45, 52.500]] : [];
  return `<svg class="rank-svg" width="${size}" height="${size}" viewBox="0 -2 64 66" role="img" aria-label="${info.name}"${glow ? ` style="filter:drop-shadow(0 0 ${(size / 11).toFixed(1)}px ${glow})"` : ''}>
<defs><linearGradient id="${id}" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="${L}"/><stop offset=".38" stop-color="${M}"/><stop offset=".6" stop-color="${D}"/><stop offset=".8" stop-color="${M}"/><stop offset="1" stop-color="${L}"/></linearGradient><radialGradient id="${id}b" cx=".38" cy=".28" r=".85"><stop offset="0" stop-color="${M}"/><stop offset="1" stop-color="${D}"/></radialGradient><linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${L}"/></linearGradient></defs>
<path d="${rays}z" fill="url(#${id})" stroke="#0a0c10" stroke-width="1.6" stroke-linejoin="round"/><circle cx="32" cy="30" r="23" fill="url(#${id})" stroke="${D}" stroke-width="1"/><circle cx="32" cy="30" r="19.500" fill="url(#${id}b)" stroke="#0a0c10" stroke-opacity=".55" stroke-width="1.400"/>
<path d="${sym}" transform="translate(0 1.400)" fill="${line ? 'none' : '#000'}" stroke="${line ? '#000' : 'none'}" stroke-width="3.400" stroke-linecap="round" opacity=".4" fill-rule="evenodd"/><path d="${sym}" fill="${line ? 'none' : `url(#${id}c)`}" stroke="${line ? '#fff' : D}" stroke-width="${line ? 2.6 : 0.8}" stroke-linecap="round" stroke-linejoin="round" fill-rule="evenodd"/>
<path d="M14.500 24a19 19 0 0 1 33-6.500" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.800" stroke-linecap="round"/>${st.map(([x, y]) => `<path d="${STAR(x, y, 7.2)}" fill="url(#${id}c)" stroke="#0a0c10" stroke-width="1.500" stroke-linejoin="round"/>`).join('')}</svg>`;
}
const bar = (info, rp) => `<span class="lvl-bar"><b style="width:${info.next ? Math.round(((rp - info.from) / 200) * 100) : 100}%;background:${info.color}"></b></span>`;
// level star with room for 3 numbers
export const lvlStar = (n, small = true) => `<i class="lvl-star${small ? ' sm' : ''}${n > 99 ? ' l3' : ''}">${n || 0}</i>`;
// the card on the PLAY tab, so you always see your rank
export function showRankCard(p) {
  const el = $('playRank');
  if (!el || p.rp == null) return;
  const i = rankInfo(p.rp, p.rank);
  el.innerHTML = `${rankBadge(i, 46)}<div><b style="color:${i.color}">${i.name.toUpperCase()}</b>${bar(i, p.rp)}<small>${p.rp} ELO${i.next ? ` · ${i.next - p.rp} to ${i.nextName}` : ''}${p.rwins != null ? ` · ${p.rwins}W ${p.rlosses}L` : ''}</small></div>`;
  el.classList.remove('hidden');
}
// after a ranked match: what you won or lost
export function rankResult(before, rp, rank, change) {
  const a = rankInfo(before.rp, before.rank), b = rankInfo(rp, rank), up = b.i > a.i, down = b.i < a.i;
  return `<div class="rank-res${up ? ' up' : ''}">${rankBadge(b, 60)}<div>${up ? '<em>RANK UP!</em>' : down ? '<em class="dn2">RANK DOWN</em>' : ''}<b style="color:${b.color}">${b.name.toUpperCase()}</b>${bar(b, rp)}<small>${rp} ELO${b.next ? ` · ${b.next - rp} to ${b.nextName}` : ''}</small></div><span class="${change < 0 ? 'minus' : change > 0 ? 'plus' : ''}">${change > 0 ? '+' : ''}${change}</span></div>`;
}
