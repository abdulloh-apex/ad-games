// CHALLENGES tab: daily + weekly challenges, your ranked rank, and weapon mastery
import { Net } from './net.js';
import { WEAPONS } from './weapons.js';
import { WEAPON_ITEMS, MASTERY, masteryOf, Owned } from './catalog.js';
import { weaponThumb } from './tabicons.js';
import { rankInfo, rankBadge, showRankCard } from './rank.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const left = (s) => (s > 86400 ? `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h` : `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`);
let ctx = { onKeys: () => {}, profile: {} };
export function initQuests(c) { ctx = c; }

export async function showQuests() {
  const r = await Net.quests();
  if (!r || !r.ok) { $('qDaily').innerHTML = '<div class="muted">Go online to see your challenges.</div>'; return; }
  Object.assign(ctx.profile, { wkills: r.wkills || {}, rp: r.rp, rank: r.rank, rwins: r.rwins, rlosses: r.rlosses });
  showRankCard(ctx.profile);
  const ri = rankInfo(r.rp || 0, r.rank), pct = ri.next ? Math.round(((r.rp - ri.from) / (ri.next - ri.from)) * 100) : 100;
  $('qRank').innerHTML = `${rankBadge(ri, 58)}<div class="rk-txt"><small>RANKED 1v1</small><b style="color:${ri.color}">${ri.name.toUpperCase()}</b>
    <span class="lvl-bar"><b style="width:${pct}%;background:${ri.color}"></b></span><small>${r.rp} ELO${ri.next ? ` · ${ri.next - r.rp} to ${ri.nextName}` : ''} · ${r.rwins}W ${r.rlosses}L</small></div>
    <div class="rk-help">Turn on <b>🏆 RANKED 1v1</b> next to FIND MATCH. Beat a player: +25 ELO or more. Lose: −15. Nobody online? You play a bot: win +15, lose −10. Bots get harder when your rank goes up. Leaving counts as a loss. <b>Riftborn</b> starts at 3600 ELO, and the 10 best players are <b>Rift Legend</b>.</div>`;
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
