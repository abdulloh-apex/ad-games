// BATTLE PASS (free track): play matches + finish challenges to earn pass XP and unlock 30 tiers
import { Net } from './net.js';
import { WRAPS, AURAS, Owned, setOwned } from './catalog.js';
import { wrapSwatch } from './weapons.js';

const $ = (id) => document.getElementById(id);
let ctx = { onKeys: () => {} };
export function initBattlePass(c) { ctx = c; }
const itemOf = (id) => WRAPS.find((w) => w.id === id) || AURAS.find((a) => a.id === id);
const hex = (n) => '#' + (n || 0).toString(16).padStart(6, '0');

function rewardHtml(t) {
  if (t.k) return `<div class="bp-ic keys"><i class="key"></i></div><b>${t.k}</b><small>KEYS</small>`;
  const it = itemOf(t.i);
  if (!it) return '<div class="bp-ic">?</div><b>???</b>';
  if (it.id.startsWith('au_')) return `<div class="bp-ic aura" style="--ac:${hex(it.color)}"><span>✦</span></div><b>${it.name}</b><small>AURA</small>`;
  return `<div class="bp-ic wrap" style="background:${wrapSwatch(it)}"></div><b>${it.name}</b><small>WRAP</small>`;
}

export async function showBattlePass() {
  const box = $('bpBox');
  if (!box) return;
  const r = await Net.call('rv_bp', {});
  if (!r || !r.ok) { box.innerHTML = '<div class="bp-head"><b>❄ BATTLE PASS</b><small>Coming online soon…</small></div>'; return; }
  const per = r.per, xp = r.xp || 0, tier = Math.min(30, Math.floor(xp / per)), claimed = new Set(r.claimed || []);
  const canClaim = [...Array(tier)].some((_, i) => !claimed.has(i + 1));
  const daysLeft = Math.max(0, Math.ceil((new Date(r.ends) - Date.now()) / 864e5));
  box.innerHTML = `
    <div class="bp-head"><div><small>SEASON ${r.season}</small><b>❄ ${r.name} BATTLE PASS</b><small>FREE · ends in ${daysLeft} days</small></div>
      <div class="bp-prog"><span>TIER <b>${tier}</b> / 30</span><span class="lvl-bar"><b style="width:${tier >= 30 ? 100 : Math.round(((xp % per) / per) * 100)}%"></b></span>
      <small>${tier >= 30 ? 'Pass complete! 🏆' : `${per - (xp % per)} XP to tier ${tier + 1}`}</small></div>
      <button class="btn small ${canClaim ? 'green' : 'ghost'}" id="bpAll" ${canClaim ? '' : 'disabled'}>CLAIM ALL</button></div>
    <div class="bp-help">Earn pass XP by playing matches (win = more XP) and finishing challenges (daily +100, weekly +300). Every tier is ${per} XP.</div>
    <div class="bp-track" id="bpTrack"></div>`;
  const tr = $('bpTrack');
  r.tiers.forEach((t, i) => {
    const n = i + 1, got = claimed.has(n), open = n <= tier;
    const d = document.createElement('button');
    d.className = 'bp-tier' + (got ? ' got' : open ? ' open' : '') + (n === 30 ? ' final' : '') + (t.i ? ' item' : '');
    d.innerHTML = `<span class="bp-n">${n}</span>${rewardHtml(t)}<span class="bp-st">${got ? '✓ CLAIMED' : open ? 'CLAIM!' : '🔒'}</span>`;
    d.disabled = got || !open;
    d.onclick = () => claim(n);
    tr.appendChild(d);
  });
  // scroll so your current tier is in view
  const cur = tr.children[Math.max(0, Math.min(29, tier - 1))];
  if (cur) tr.scrollLeft = Math.max(0, cur.offsetLeft - 60);
  $('bpAll').onclick = () => claim(0);
}

async function claim(n) {
  const x = await Net.call('rv_bp_claim', { p_tier: n });
  if (x && x.ok) {
    setOwned(x.owned || []);
    ctx.onKeys(x.coins);
    const names = (x.items || []).map((id) => (itemOf(id) || {}).name).filter(Boolean);
    ctx.toast && ctx.toast(`🎁 ${x.keys ? x.keys + ' keys' : ''}${x.keys && names.length ? ' + ' : ''}${names.join(', ')}`);
  }
  showBattlePass();
}
