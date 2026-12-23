// AD GAMES home: a top bar with tabs, search, keys, notifications and your profile, plus the games.
// Most buttons open the matching part of Rift Rush (shop, battle pass, avatar, friends...).
import { Net } from './net.js';
import { showPlayerCard } from './shop.js';
import { charmThumb } from './tabicons.js';
import { Equip } from './catalog.js';
import { openDM } from './dm.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const hub = $('hub');
export const GAMES = [
  { id: 'rift', name: 'RIFT RUSH', tag: 'ARENA SHOOTER', desc: 'Duels, team fights, ranked and bots', art: 'rift', go: () => enter('play') },
  { id: 'chameleon', name: 'CROWN CHAMELEON', tag: 'HIDE AND SEEK', desc: 'Paint your white body to match the wall and vanish. Giant maps, bots and online rooms', art: 'dash', url: 'chameleon/', fresh: true },
  { id: 'soccer', name: 'CROWN SOCCER', tag: 'SOCCER', desc: 'Jump, kick and head the ball. Quick matches, a cup and online play', art: 'rift', url: 'soccer/', fresh: true },
  { id: 'volley', name: 'CROWN VOLLEY', tag: 'VOLLEYBALL', desc: 'Pass, set and spike on the beach, 1v1 or 2v2', art: 'dash', url: 'volley/', fresh: true },
  { id: 'hoops', name: 'STREET HOOPS', tag: 'BASKETBALL', desc: 'Threes, dunks, steals and blocks', art: 'rift', url: 'hoops/', fresh: true },
  { id: 'penalty', name: 'PENALTY KINGS', tag: 'SOCCER', desc: 'Curl it into the corner, then dive and save the next one', art: 'rift', url: 'penalty/', fresh: true },
  { id: 'pong', name: 'TABLE TENNIS', tag: 'SPORT', desc: 'Your bat follows your hand. Fast hits, spin and long rallies', art: 'dash', url: 'pong/', fresh: true },
  { id: 'vault', name: 'VAULT TAP', tag: 'CLICKER', desc: 'Unlock the vault once, then every tap on the golden key is +1 key', art: 'chess', url: 'vault/' },
  { id: 'booths', name: 'KEY BOOTHS', tag: 'SOCIAL', desc: 'Open a booth with a sign. Players give you keys, you give back', art: 'cards', url: 'booths/' },
  { id: 'zone', name: 'ZONE ROYALE', tag: 'BATTLE ROYALE', desc: 'Loot, fight and stay inside the zone. Last one standing wins', art: 'rift', url: 'zone/' },
  { id: 'hop', name: 'SKY HOP', tag: 'ARCADE', desc: 'Bounce on clouds, grab rockets, go higher than everyone', art: 'dash', url: 'hop/' },
  { id: 'tycoon', name: 'CROWN TYCOON', tag: 'TYCOON', desc: 'Tap the crystal, build machines, rebirth for more money', art: 'chess', url: 'tycoon/' },
  { id: 'snake', name: 'SNAKE ARENA', tag: 'ARENA', desc: 'Eat, grow and outsmart 9 other snakes', art: 'rift', url: 'snake/' },
  { id: 'slice', name: 'SLICE STORM', tag: 'ARCADE', desc: 'Swipe the fruit, dodge the spiky mines', art: 'dash', url: 'slice/' },
  { id: 'bricks', name: 'BRICK BLITZ', tag: 'ARCADE', desc: 'Smash bricks, catch power-ups, beat levels', art: 'chess', url: 'bricks/' },
  { id: 'blocks', name: 'BLOCK BURST', tag: 'PUZZLE', desc: 'Drop blocks, clear lines, chain huge combos', art: 'rift', url: 'blocks/' },
  { id: 'merge', name: 'GEM MERGE', tag: 'PUZZLE', desc: 'Slide and merge gems up to the crown', art: 'chess', url: 'merge/' },
  { id: 'stack', name: 'SKY STACK', tag: 'ARCADE', desc: 'One tap. Stack perfect, build to the sky', art: 'dash', url: 'stack/' },
  { id: 'chess', name: 'CROWN CHESS', tag: 'STRATEGY', desc: 'Bots, puzzles and online games', art: 'chess', url: 'chess/' },
  { id: 'cards', name: 'CROWN CARDS', tag: 'CARD GAME', desc: 'Match colors and numbers on a real table', art: 'cards', url: 'cards/' },
  { id: 'judo', name: 'JUDO CLASH', tag: 'FIGHTING', desc: 'Grip, break balance, throw for ippon', art: 'rift', url: 'judo/' },
  { id: 'pool', name: 'CROWN POOL', tag: 'BILLIARDS', desc: '8-ball with spin, cue camera and real physics', art: 'chess', url: 'pool/' },
  { id: 'kart', name: 'RIFT KART', tag: 'RACING', desc: 'Drift boosts, rift rockets, neon and frost tracks', art: 'rift', url: 'kart/' },
  { id: 'domino', name: 'DOMINO DUEL', tag: 'TILE GAME', desc: 'All Fives dominoes with a spinner, on leather', art: 'chess', url: 'domino/' },
  { id: 'word', name: 'WORD CROWN', tag: 'DAILY PUZZLE', desc: 'Five formal English words a day, with sound', art: 'chess', url: 'word/' },
  { id: 'mystery', name: 'SHADOW MANOR', tag: 'MYSTERY', desc: 'Innocent, Sheriff or the hidden Shade. Collect coins, find who it is', art: 'rift', url: 'mystery/' },
  { id: 'obby', name: 'SKY RIFT OBBY', tag: 'OBBY', desc: '100 stages over 10 worlds, with checkpoints that save', art: 'dash', url: 'obby/' },
  { id: 'dash', name: 'CROWN DASH', tag: 'RHYTHM PLATFORMER', desc: 'Jump to the beat, build your own levels', art: 'dash', url: 'dash/' },
];
const ART = {
  rift: '<path d="M10 38 30 18M30 18l6-8 2 2-8 6M14 30l4 4M38 38 18 18M18 18l-6-8-2 2 8 6M34 30l-4 4"/>',
  chess: '<path d="M16 40h16M18 36h12l-2-14h-8zM17 22h14M20 22l-4-8 5 3 3-6 3 6 5-3-4 8"/>',
  cards: '<path d="M12 14h16v22H12zM20 10h16v22"/>',
  dash: '<path d="M24 8l16 16-16 16L8 24z M24 16l8 8-8 8-8-8z"/>',
};
const card = (g) => `<${g.url ? `a href="${g.url}"` : 'button'} class="hb-game${g.soon ? ' soon' : ''}" data-g="${g.id}">
  <div class="hb-thumb t-${g.art}"><img src="assets/thumbs/${g.id}.jpg?v=13" alt="${g.name}" loading="lazy"><span>${g.soon ? 'COMING SOON' : 'PLAY'}</span>${g.fresh ? '<em class="hb-new">NEW</em>' : ''}</div>
  <b>${g.name}</b><small>${g.tag}</small><p>${g.desc}</p>
  <span class="hb-vote" data-vg="${g.id}"><span role="button" tabindex="0" data-v="1" title="I like it">👍 <i>0</i></span><span role="button" tabindex="0" data-v="-1" title="Not for me">👎 <i>0</i></span></span></${g.url ? 'a' : 'button'}>`;
// likes and dislikes: one vote per player per game, tap again to take it back
let VOTES = { counts: {}, mine: {} };
function showVotes() {
  for (const el of document.querySelectorAll('.hb-vote')) {
    const id = el.dataset.vg, c = VOTES.counts[id] || { up: 0, down: 0 }, m = VOTES.mine[id] || 0;
    const [u, d] = el.querySelectorAll('[data-v]');
    u.querySelector('i').textContent = c.up || 0; d.querySelector('i').textContent = c.down || 0;
    u.classList.toggle('on', m === 1); d.classList.toggle('on', m === -1);
  }
}
async function loadVotes() { const r = await Net.call('hub_votes_get'); if (r && r.ok) { VOTES = r; showVotes(); } }
async function vote(game, v) {
  if (!Net.me) return;
  const now = (VOTES.mine[game] || 0) === v ? 0 : v, old = VOTES.mine[game] || 0, c = (VOTES.counts[game] ||= { up: 0, down: 0 });
  // show it at once, then take the server's numbers
  if (old === 1) c.up--; if (old === -1) c.down--; if (now === 1) c.up++; if (now === -1) c.down++; VOTES.mine[game] = now; showVotes();
  const r = await Net.call('hub_vote', { p_game: game, p_vote: now }); if (r && r.ok) { VOTES = r; showVotes(); }
}

// leave the hub and open a part of Rift Rush
// account things (avatar, earn keys, friends, gift, clans, codes) open right here under the hub bar;
// only Rift Rush's own parts (play, weapons, its shop) leave the hub
const ACCT = ['avatar', 'admin'];
function leaveSub() { hub.classList.remove('hb-sub'); document.body.classList.remove('hubview'); for (const b of hub.querySelectorAll('.hb-tabs [data-act]')) b.classList.remove('on'); }
export function enter(tab) {
  $('hbDrawer').classList.add('hidden');
  if (ACCT.includes(tab)) {
    hub.classList.remove('hidden'); hub.classList.add('hb-sub'); document.body.classList.add('hubview'); hub.scrollTop = 0;
    for (const b of hub.querySelectorAll('.hb-tabs [data-h]')) b.classList.remove('on');
    for (const b of hub.querySelectorAll('.hb-tabs [data-act]')) b.classList.toggle('on', b.dataset.act === tab);
    const b = document.querySelector(`#tabbar [data-tab="${tab}"]`); if (b) b.click(); return;
  }
  leaveSub(); sessionStorage.setItem('ad_rift', '1'); hub.classList.add('hidden');
  const b = tab && document.querySelector(`#tabbar [data-tab="${tab}"]`); if (b) b.click();
}
// a friend's party invite or anything else that needs a match takes you into Rift Rush
addEventListener('rv-tab', (e) => { if (document.body.classList.contains('hubview') && !ACCT.includes(e.detail)) { leaveSub(); sessionStorage.setItem('ad_rift', '1'); hub.classList.add('hidden'); } });
function page(p) {
  leaveSub();
  for (const s of hub.querySelectorAll('[data-page]')) s.hidden = s.dataset.page !== p;
  for (const b of hub.querySelectorAll('.hb-tabs [data-h]')) b.classList.toggle('on', b.dataset.h === p);
  if (p === 'charts') charts();
  if (p === 'earn') earn();
  if (p === 'chat') chats();
}
// the hub's own chat list: your friends, tap one to talk (stickers and emojis inside)
async function chats() {
  const box = $('hbChats'); box.innerHTML = '<div class="hb-muted">LOADING...</div>';
  const r = await Net.friends();
  if (!r || !r.ok) { box.innerHTML = '<div class="hb-muted">MAKE A NAME IN ANY AD GAME TO CHAT WITH FRIENDS.</div>'; return; }
  const rows = r.rows.filter((f) => f.state === 'friends' || f.state === 'incoming');
  box.innerHTML = rows.map((f) => `<div class="hb-chat${f.online ? ' on' : ''}"><i class="hb-av">${esc((f.name || '?')[0].toUpperCase())}</i><b>${esc(f.name)}<small>${f.state === 'incoming' ? 'WANTS TO BE FRIENDS' : f.online ? 'ONLINE' : 'OFFLINE'}</small></b>${f.state === 'incoming' ? `<button data-accept="${f.id}">ACCEPT</button>` : `<button data-chat="${f.id}" data-name="${esc(f.name)}">💬 CHAT</button>`}</div>`).join('')
    || '<div class="hb-muted">NO FRIENDS YET. SEARCH A NAME ABOVE, OPEN THEIR PROFILE AND ADD THEM.</div>';
}
// a big moving banner for the newest games
function hero() {
  const list = [...GAMES.filter((g) => g.fresh), ...GAMES.filter((g) => !g.fresh && !g.soon)], el = $('hbHero'); if (!el || !list.length) return;
  el.innerHTML = list.map((g, i) => `<a class="hb-slide${i ? '' : ' on'}" href="${g.url || '#'}" data-g="${g.id}"><img src="assets/thumbs/${g.id}.jpg?v=13" alt="" loading="${i < 2 ? 'eager' : 'lazy'}"><div class="hb-slide-t"><em>${g.fresh ? 'NEW GAME' : g.tag}</em><h2>${g.name}</h2><p>${g.desc}</p><span>▶ PLAY NOW</span></div></a>`).join('') + `<div class="hb-dots">${list.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>`;
  let k = 0; setInterval(() => { const s = el.querySelectorAll('.hb-slide'), d = el.querySelectorAll('.hb-dots i'); s[k].classList.remove('on'); d[k].classList.remove('on'); k = (k + 1) % s.length; s[k].classList.add('on'); d[k].classList.add('on'); }, 4500);
}
const REW = [100, 150, 200, 300, 400, 600, 1000];
async function earn(claimed) {
  const r = claimed || await Net.call('hub_daily_get'), msg = $('hbEarnMsg'), btn = $('hbClaim');
  if (!r || !r.ok) { $('hbDays').innerHTML = REW.map((k, i) => `<div class="hb-day"><small>DAY ${i + 1}</small><b>${k}</b><i>KEYS</i></div>`).join(''); msg.textContent = 'Make a name in any AD game first to claim keys.'; btn.disabled = true; return; }
  const s = r.streak || 0, can = r.can !== false && !claimed;
  $('hbDays').innerHTML = REW.map((k, i) => `<div class="hb-day${i < s ? ' got' : ''}${can && i === s % 7 ? ' next' : ''}"><small>DAY ${i + 1}</small><b>${k}</b><i>${i < s ? '✓ CLAIMED' : 'KEYS'}</i></div>`).join('');
  btn.disabled = !can; btn.textContent = can ? `CLAIM ${REW[s % 7]} KEYS` : 'COME BACK TOMORROW';
  msg.textContent = claimed ? `+${claimed.reward} keys! Day ${s} of 7.` : can ? '' : 'You already got today\'s keys.';
}
async function claim() {
  $('hbClaim').disabled = true;
  const r = await Net.call('hub_daily_claim');
  if (r && r.ok) { const ck = $('coinNum'); if (ck) ck.textContent = r.coins; window.dispatchEvent(new CustomEvent('rv-refresh-coins')); earn({ ...r, ok: true, can: false }); }
  else earn();
}
async function charts() {
  const sc = (g) => { const c = VOTES.counts[g.id] || {}; return (c.up || 0) - (c.down || 0); };
  $('hbTopGames').innerHTML = [...GAMES].sort((a, b) => sc(b) - sc(a)).map((g, i) => `<div class="hb-row" data-g="${g.id}"><i>${i + 1}</i><b>${g.name}</b><small>👍 ${(VOTES.counts[g.id] || {}).up || 0}</small></div>`).join('');
  const box = $('hbTopPlayers'); box.innerHTML = '<div class="hb-muted">LOADING...</div>';
  const r = await Net.call('hub_board');
  if (!r || r.ok === false) { box.innerHTML = '<div class="hb-muted">OFFLINE. TRY AGAIN LATER.</div>'; return; }
  const rows = Array.isArray(r) ? r : [];
  box.innerHTML = rows.map((x, i) => `<div class="hb-row" data-pid="${x.id}"><i>${i + 1}</i><b>${esc(x.name)}</b><small>${(+x.total).toLocaleString()} KEYS · BEST ${x.best} DAYS</small></div>`).join('') || '<div class="hb-muted">NOBODY YET. CLAIM YOUR DAILY KEYS TO BE FIRST.</div>';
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
    const vb = e.target.closest('[data-v]'); if (vb) { e.preventDefault(); e.stopPropagation(); vote(vb.closest('[data-vg]').dataset.vg, +vb.dataset.v); return; }
    const g = e.target.closest('[data-g]'), go = GAMES.find((x) => g && x.id === g.dataset.g);
    if (go && go.go) { e.preventDefault(); go.go(); }
    const h = e.target.closest('[data-h]'); if (h) { page(h.dataset.h); $('hbDrawer').classList.add('hidden'); }
    const a = e.target.closest('[data-act]');
    if (a) { const t = a.dataset.act; $('hbDrawer').classList.add('hidden'); if (t === 'profile') { if (Net.me) showPlayerCard(Net.me.id); } else if (t === 'settings') { enter(null); $('gearBtn').click(); } else if (t === 'home') page('home'); else enter(t); }
  });
  $('hbClaim').onclick = claim; hero();
  hub.addEventListener('click', async (e) => {
    const c = e.target.closest('[data-chat]'); if (c) { openDM({ id: +c.dataset.chat, name: c.dataset.name }); return; }
    const a = e.target.closest('[data-accept]'); if (a) { a.disabled = true; await Net.friendAdd(+a.dataset.accept); chats(); }
  });
  $('hbMenu').onclick = () => $('hbDrawer').classList.toggle('hidden');
  $('hbSearch').addEventListener('input', (e) => { clearTimeout(st); st = setTimeout(() => search(e.target.value), 350); });
  $('hbSearch').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { clearTimeout(st); search(e.target.value); } });
  // the bell lights up with friend requests and unread messages (same dot as the FRIENDS tab)
  const dot = $('frDot'), bell = () => $('hbBellN').classList.toggle('hidden', !dot || dot.classList.contains('hidden'));
  if (dot) new MutationObserver(bell).observe(dot, { attributes: true }); bell();
  addEventListener('rv-profile', me); addEventListener('rv-equip', me); setTimeout(me, 1500);
  addEventListener('rv-profile', loadVotes); setTimeout(loadVotes, 1200);
  page('home');
}
initHub();
