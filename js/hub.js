// AD GAMES home: a top bar with tabs, search, keys, notifications and your profile, plus the games.
// Most buttons open the matching part of Rift Rush (shop, battle pass, avatar, friends...).
import { Net } from './net.js';
import { showPlayerCard } from './shop.js';
import { charmThumb } from './tabicons.js';
import { Equip } from './catalog.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const hub = $('hub');
export const GAMES = [
  { id: 'rift', name: 'RIFT RUSH', tag: 'ARENA SHOOTER', desc: 'Duels, team fights, ranked and bots', art: 'rift', go: () => enter('play') },
  { id: 'chess', name: 'CROWN CHESS', tag: 'STRATEGY', desc: 'Bots, puzzles and online games', art: 'chess', url: 'chess/' },
  { id: 'cards', name: 'CROWN CARDS', tag: 'CARD GAME', desc: 'Match colors and numbers on a real table', art: 'cards', url: 'cards/' },
  { id: 'judo', name: 'JUDO CLASH', tag: 'FIGHTING', desc: 'Grip, break balance, throw for ippon', art: 'rift', url: 'judo/' },
  { id: 'pool', name: 'CROWN POOL', tag: 'BILLIARDS', desc: '8-ball with spin, cue camera and real physics', art: 'chess', url: 'pool/' },
  { id: 'kart', name: 'RIFT KART', tag: 'RACING', desc: 'Drift boosts, rift rockets, neon and frost tracks', art: 'rift', url: 'kart/' },
  { id: 'domino', name: 'DOMINO DUEL', tag: 'TILE GAME', desc: 'All Fives dominoes with a spinner, on leather', art: 'chess', url: 'domino/' },
  { id: 'word', name: 'WORD CROWN', tag: 'DAILY PUZZLE', desc: 'Five formal English words a day, with sound', art: 'chess', url: 'word/' },
  { id: 'mystery', name: 'SHADOW MANOR', tag: 'MYSTERY', desc: 'Innocent, Sheriff or the hidden Shade. Collect coins, find who it is', art: 'rift', url: 'mystery/' },
  { id: 'obby', name: 'SKY RIFT OBBY', tag: 'OBBY', desc: '50 stages over 5 worlds, with checkpoints that save', art: 'dash', url: 'obby/' },
  { id: 'dash', name: 'CROWN DASH', tag: 'RHYTHM PLATFORMER', desc: 'Jump to the beat, build your own levels', art: 'dash', url: 'dash/' },
];
const ART = {
  rift: '<path d="M10 38 30 18M30 18l6-8 2 2-8 6M14 30l4 4M38 38 18 18M18 18l-6-8-2 2 8 6M34 30l-4 4"/>',
  chess: '<path d="M16 40h16M18 36h12l-2-14h-8zM17 22h14M20 22l-4-8 5 3 3-6 3 6 5-3-4 8"/>',
  cards: '<path d="M12 14h16v22H12zM20 10h16v22"/>',
  dash: '<path d="M24 8l16 16-16 16L8 24z M24 16l8 8-8 8-8-8z"/>',
};
const card = (g) => `<${g.url ? `a href="${g.url}"` : 'button'} class="hb-game${g.soon ? ' soon' : ''}" data-g="${g.id}">
  <div class="hb-thumb t-${g.art}"><img src="assets/thumbs/${g.id}.jpg?v=8" alt="${g.name}" loading="lazy"><span>${g.soon ? 'COMING SOON' : 'PLAY'}</span></div>
  <b>${g.name}</b><small>${g.tag}</small><p>${g.desc}</p></${g.url ? 'a' : 'button'}>`;

// leave the hub and open a part of Rift Rush
export function enter(tab) {
  sessionStorage.setItem('ad_rift', '1'); hub.classList.add('hidden'); $('hbDrawer').classList.add('hidden');
  const b = tab && document.querySelector(`#tabbar [data-tab="${tab}"]`); if (b) b.click();
}
function page(p) {
  for (const s of hub.querySelectorAll('[data-page]')) s.hidden = s.dataset.page !== p;
  for (const b of hub.querySelectorAll('.hb-tabs [data-h]')) b.classList.toggle('on', b.dataset.h === p);
  if (p === 'charts') charts();
}
async function charts() {
  $('hbTopGames').innerHTML = GAMES.map((g, i) => `<div class="hb-row" data-g="${g.id}"><i>${i + 1}</i><b>${g.name}</b><small>${g.tag}</small></div>`).join('');
  const box = $('hbTopPlayers'); box.innerHTML = '<div class="hb-muted">LOADING...</div>';
  const r = await Net.board('wins');
  if (!r || !r.rows) { box.innerHTML = '<div class="hb-muted">OFFLINE. TRY AGAIN LATER.</div>'; return; }
  box.innerHTML = r.rows.filter((x) => !x.bot).slice(0, 15).map((x, i) => `<div class="hb-row" data-pid="${x.id}"><i>${i + 1}</i><b>${esc(x.name)}</b><small>${x.value ?? x.wins ?? ''} WINS</small></div>`).join('') || '<div class="hb-muted">NO PLAYERS YET.</div>';
}
let st = 0;
async function search(q) {
  q = q.trim(); if (!q) { page('home'); return; }
  page('search');
  const lo = q.toLowerCase(), gs = GAMES.filter((g) => g.name.toLowerCase().includes(lo) || g.tag.toLowerCase().includes(lo));
  $('hbResGames').innerHTML = gs.length ? gs.map(card).join('') : '<div class="hb-muted">NO GAMES FOUND.</div>';
  const box = $('hbResPlayers'); box.innerHTML = '<div class="hb-muted">SEARCHING...</div>';
  const r = q.length >= 2 ? await Net.search(q) : null;
  if ($('hbSearch').value.trim() !== q) return;
  const rows = (r && r.rows) || [];
  box.innerHTML = rows.length ? rows.slice(0, 20).map((p) => `<div class="hb-row" data-pid="${p.id}"><i>◆</i><b>${esc(p.name)}</b><small>${p.online ? 'ONLINE' : 'OFFLINE'} · VIEW PROFILE</small></div>`).join('') : '<div class="hb-muted">NO PLAYERS FOUND.</div>';
}
function me() {
  $('hbMeName').textContent = (Net.me && Net.me.name) || 'PLAYER';
  try { const u = charmThumb({ av: Equip.avatar, outfit: Equip.outfit }); if (u) $('hbMeImg').src = u; } catch {}
}
export function initHub() {
  $('hbHome').innerHTML = GAMES.map(card).join('');
  hub.addEventListener('click', (e) => {
    const g = e.target.closest('[data-g]'), go = GAMES.find((x) => g && x.id === g.dataset.g);
    if (go && go.go) { e.preventDefault(); go.go(); }
    const h = e.target.closest('[data-h]'); if (h) { page(h.dataset.h); $('hbDrawer').classList.add('hidden'); }
    const a = e.target.closest('[data-act]');
    if (a) { const t = a.dataset.act; $('hbDrawer').classList.add('hidden'); if (t === 'profile') { if (Net.me) showPlayerCard(Net.me.id); } else if (t === 'settings') { enter(null); $('gearBtn').click(); } else enter(t); }
  });
  $('hbMenu').onclick = () => $('hbDrawer').classList.toggle('hidden');
  $('hbSearch').addEventListener('input', (e) => { clearTimeout(st); st = setTimeout(() => search(e.target.value), 350); });
  $('hbSearch').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { clearTimeout(st); search(e.target.value); } });
  // the bell lights up with friend requests and unread messages (same dot as the FRIENDS tab)
  const dot = $('frDot'), bell = () => $('hbBellN').classList.toggle('hidden', !dot || dot.classList.contains('hidden'));
  if (dot) new MutationObserver(bell).observe(dot, { attributes: true }); bell();
  addEventListener('rv-profile', me); addEventListener('rv-equip', me); setTimeout(me, 1500);
  page('home');
}
initHub();
