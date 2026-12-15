// CHALLENGES tab: daily + weekly challenges, your ranked rank, and weapon mastery
import { Net } from './net.js';
import { WEAPONS } from './weapons.js';
import { WEAPON_ITEMS, MASTERY, masteryOf, Owned } from './catalog.js';
import { weaponThumb } from './tabicons.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const RANKS = [['Bronze', 0, '#c97a3a'], ['Silver', 200, '#c0c8d4'], ['Gold', 500, '#ffd23f'], ['Platinum', 900, '#5fe0d0'], ['Diamond', 1400, '#5fb2ff'], ['Onyx', 2000, '#9a7bff'], ['Nightmare', 3000, '#ff2b4b']];
export const rankInfo = (rp) => { let i = 0; RANKS.forEach((r, k) => { if (rp >= r[1]) i = k; }); return { name: RANKS[i][0], color: RANKS[i][2], next: RANKS[i + 1] ? RANKS[i + 1][1] : null, from: RANKS[i][1] }; };
const left = (s) => (s > 86400 ? `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h` : `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`);
let ctx = { onKeys: () => {}, profile: {} };
export function initQuests(c) { ctx = c; }

export async function showQuests() {
  const r = await Net.quests();
  if (!r || !r.ok) { $('qDaily').innerHTML = '<div class="muted">Go online to see your challenges.</div>'; return; }
  Object.assign(ctx.profile, { wkills: r.wkills || {}, rp: r.rp, rank: r.rank });
  const ri = rankInfo(r.rp || 0), pct = ri.next ? Math.round(((r.rp - ri.from) / (ri.next - ri.from)) * 100) : 100;
  $('qRank').innerHTML = `<div class="rk-badge" style="--rc:${ri.color}">🏆</div><div class="rk-txt"><small>RANKED 1v1</small><b style="color:${ri.color}">${ri.name.toUpperCase()}</b>
    <span class="lvl-bar"><b style="width:${pct}%;background:${ri.color}"></b></span><small>${r.rp} RP${ri.next ? ` · ${ri.next - r.rp} RP to the next rank` : ' · top rank!'} · ${r.rwins}W ${r.rlosses}L</small></div>
    <div class="rk-help">Turn on <b>🏆 RANKED 1v1</b> next to FIND MATCH. Win = +25 RP, lose = −15 RP. It only counts when both players' games report the same result.</div>`;
  $('qDayEnd').textContent = `· new ones in ${left(r.day_ends)}`;
  $('qWeekEnd').textContent = `· new ones in ${left(r.week_ends)}`;
  const list = (el, arr, period) => {
    el.innerHTML = '';
    for (const q of arr || []) {
      const done = q.progress >= q.goal, row = document.createElement('div');
      row.className = 'q-row' + (q.claimed ? ' claimed' : done ? ' done' : '');
      row.innerHTML = `<div class="q-txt"><b>${esc(q.text)}</b><span class="lvl-bar"><b style="width:${Math.round((q.progress / q.goal) * 100)}%"></b></span><small>${q.progress} / ${q.goal}</small></div>
        <button class="btn small">${q.claimed ? '✓ CLAIMED' : done ? `CLAIM <i class="key"></i>${q.reward}` : `<i class="key"></i>${q.reward}`}</button>`;
      const b = row.querySelector('button');
      b.disabled = q.claimed || !done;
      b.onclick = async () => { b.disabled = true; const x = await Net.claim(period, q.i); if (x && x.ok) { ctx.onKeys(x.coins); } showQuests(); };
      el.appendChild(row);
    }
  };
  list($('qDaily'), r.daily, 'd');
  list($('qWeekly'), r.weekly, 'w');
  const ms = $('qMastery');
  ms.innerHTML = '';
  const mine = WEAPON_ITEMS.filter((w) => Owned.has(w.id)).map((w) => ({ id: w.id, k: (r.wkills || {})[w.id] || 0 })).sort((a, b) => b.k - a.k);
  for (const { id, k } of mine) {
    const lv = masteryOf(k), next = MASTERY[lv], prev = lv ? MASTERY[lv - 1] : 0, d = document.createElement('div');
    d.className = 'q-ms' + (lv >= 10 ? ' max' : '');
    d.innerHTML = `<img src="${weaponThumb(id)}"><b>${WEAPONS[id].name}</b><span class="ms-lv">${lv >= 10 ? 'MASTERED' : 'LEVEL ' + lv}</span>
      <span class="lvl-bar"><b style="width:${next ? Math.round(((k - prev) / (next - prev)) * 100) : 100}%"></b></span><small>${k} eliminations${next ? ' · ' + (next - k) + ' to level ' + (lv + 1) : ''}</small>`;
    ms.appendChild(d);
  }
}
