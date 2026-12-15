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
let uid = 0; // every badge needs its own gradient name
export function rankBadge(info, size = 44) {
  const [n, t] = info.name.split(' '), id = 'rg' + ++uid, W = `fill="#fff" stroke="${info.dark}" stroke-width="5" paint-order="stroke" stroke-linejoin="round"`;
  const mid = t ? `<text x="32" y="42" text-anchor="middle" font-family="Rubik,Arial" font-weight="900" font-size="${t === 'III' ? 23 : 27}" ${W}>${t}</text>`
    : n === 'Nemesis' ? `<path d="M19 20 41 45M45 20 23 45M17 40l8 8M47 40l-8 8" fill="none" stroke="${info.dark}" stroke-width="10" stroke-linecap="round"/><path d="M19 20 41 45M45 20 23 45M17 40l8 8M47 40l-8 8" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`
      : `<path d="M15 43 13 22l11 9 8-14 8 14 11-9-2 21z" ${W}/>`;
  return `<svg class="rank-svg" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="${info.name}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${info.color}"/><stop offset="1" stop-color="${info.dark}"/></linearGradient></defs><path d="M32 3 58 13v21c0 13-11 22-26 27C17 56 6 47 6 34V13z" fill="url(#${id})" stroke="#0d1119" stroke-width="3"/><path d="M32 9 52 17v17c0 10-8 17-20 21" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2.5"/>${mid}</svg>`;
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
