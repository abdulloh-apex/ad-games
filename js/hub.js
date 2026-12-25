// AD GAMES home: a top bar with tabs, search, keys, notifications and your profile, plus the games.
// Avatar, shop, friends and settings open inside the hub; only Play goes into a game.
import { Net } from './net.js';
import { showPlayerCard, Profile } from './shop.js';
import { charmThumb } from './tabicons.js';
import { Equip } from './catalog.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const hub = $('hub');
const INFO = window.ADGames;
export const GAMES = INFO.list.map((g) => ({ ...g, url: g.id === 'rift' ? '' : g.id + '/' }));
const byId = Object.fromEntries(GAMES.map((g) => [g.id, g]));
const I = {
  play: '<svg class="hb-i" viewBox="0 0 24 24"><path d="M7 3.800c0-1.200 1.300-1.900 2.300-1.300l11 7.200c.9.600.9 1.900 0 2.500l-11 7.300c-1 .600-2.300-.1-2.300-1.300z" transform="translate(0 1)"/></svg>',
  like: '<svg class="hb-i" viewBox="0 0 24 24"><path d="M2 10.500h4V21H2zM8 21h8.700c1.200 0 2.200-.8 2.500-1.900l1.700-6.300c.4-1.600-.8-3.100-2.500-3.100H14V5.200C14 3.400 12.900 2.500 11.700 2.500c-.8 0-1.200.5-1.300 1.200L10 7l-2 3.500z"/></svg>',
  men: '<svg class="hb-i" viewBox="0 0 24 24"><circle cx="9" cy="8" r="4"/><path d="M1.500 20c0-4 3.300-6.500 7.500-6.500s7.500 2.500 7.500 6.500z"/><path d="M15.500 4.200a4 4 0 0 1 0 7.600M17.800 14.100c2.800.7 4.700 2.900 4.700 5.900h-3.700" /></svg>',
  back: '<svg class="hb-svg" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
};
const pic = (g) => `assets/thumbs/${g.id}.jpg?v=1798241170`, col = (g) => `--c:${g.c}${g.ink ? ';--ci:' + g.ink : ''}`, href = (g) => g.url || '#game-rift';
// likes, players and who is online: real numbers from the server
let VOTES = { counts: {}, mine: {} }, STATS = null;
const N = (id) => INFO.nums(id, STATS, VOTES.counts);
const statLine = (g) => { const n = N(g.id), o = []; if (n.now) o.push(`<span><i class="hb-live"></i>${n.now} playing now</span>`); if (n.like !== null) o.push(`<span title="${n.up} of ${n.votes} votes">${I.like}${n.like}%</span>`); if (n.share) o.push(`<span title="of all players in the last 7 days">${I.men}${n.share}% play it</span>`); return o.join(''); };
const card = (g, rank = 0) => `<a class="hb-game" href="${href(g)}" data-open="${g.id}" style="${col(g)}">
  <div class="hb-thumb"><img src="${pic(g)}" alt="" loading="lazy">${rank ? `<i class="hb-rank" style="font-style:normal">${rank}</i>` : g.fresh ? '<em class="hb-tag">New</em>' : ''}<i class="hb-go" data-g="${g.id}" title="Play now">${I.play}</i></div>
  <b>${g.name}</b><small>${g.kind}</small><p>${g.line}</p><div class="hb-st" data-st="${g.id}">${statLine(g)}</div></a>`;
const SORT = {
  popular: (a, b) => { const x = N(a.id), y = N(b.id); return y.week - x.week || y.now - x.now || y.up - x.up; },
  liked: (a, b) => { const s = (g) => { const n = N(g.id); return n.votes ? (n.up + 1) / (n.votes + 2) : 0; }; return s(b) - s(a) || N(b.id).up - N(a.id).up; },
  new: (a, b) => (b.fresh ? 1 : 0) - (a.fresh ? 1 : 0),
  az: (a, b) => a.name.localeCompare(b.name),
};
let cat = 'all', order = 'popular', feat = 0, featT = 0, openId = null;
function home() {
  const el = $('hbHome'), pop = [...GAMES].sort(SORT.popular);
  if (cat === 'all' && order === 'popular') {
    const row = (t, list, c, ranked) => `<div class="hb-rowh"><h2>${t}</h2>${c ? `<button data-cat="${c}">See all ${GAMES.filter((g) => g.cat === c).length}</button>` : ''}</div><div class="hb-row1">${list.map((g, i) => card(g, ranked ? i + 1 : 0)).join('')}</div>`;
    el.className = ''; el.innerHTML = row('Most played this week', pop.slice(0, 8), '', true) + row('New games', GAMES.filter((g) => g.fresh)) + INFO.cats.map(([c, t]) => row(t, pop.filter((g) => g.cat === c), c)).join('');
  } else {
    const l = GAMES.filter((g) => cat === 'all' || g.cat === cat).sort(SORT[order]); el.className = 'hb-grid'; el.style.marginTop = '18px'; el.innerHTML = l.map((g) => card(g)).join('');
  }
  if (el.className === '') el.style.marginTop = '';
}
function playing() {
  const l = [...GAMES].sort((a, b) => N(b.id).now - N(a.id).now || SORT.popular(a, b)).slice(0, 6), on = STATS ? STATS.online || 0 : 0;
  $('hbNow').innerHTML = `<h3><i class="hb-live"></i>${on ? `${on} ${on === 1 ? 'player' : 'players'} online` : 'What people play'}</h3><p>${STATS && STATS.week ? `${STATS.week} players this week` : 'The numbers load in a moment'}</p><div class="hb-nl">${l.map((g, i) => { const n = N(g.id); return `<button class="hb-nr" data-open="${g.id}"><i>${i + 1}</i><img src="${pic(g)}" alt="" loading="lazy"><span><b>${g.name}</b><small>${n.now ? `${n.now} playing now` : n.share ? `${n.share}% of players` : g.kind}</small></span></button>`; }).join('')}</div>`;
}
// the big picture on top: the newest games and the favourite ones take turns
function feature() {
  const pop = [...GAMES].sort(SORT.popular), l = [...new Set([byId.rift, ...GAMES.filter((g) => g.fresh).slice(0, 4), ...pop.slice(0, 2)])].slice(0, 6), el = $('hbHero');
  el.innerHTML = l.map((g, i) => `<div class="hb-fs${i ? '' : ' on'}" data-open="${g.id}" style="${col(g)}"><div class="hb-ft"><em>${g.fresh ? 'New game' : g.kind}</em><h2>${g.name}</h2><p>${g.line}.</p><a class="hb-play" href="${href(g)}" data-g="${g.id}">${I.play}Play</a></div><div><img src="${pic(g)}" alt="" loading="${i < 2 ? 'eager' : 'lazy'}"></div></div>`).join('') + `<div class="hb-dots">${l.map((g, i) => `<button data-dot="${i}" class="${i ? '' : 'on'}" aria-label="${g.name}"></button>`).join('')}</div>`;
  show(0);
}
function show(k) {
  const s = $('hbHero').querySelectorAll('.hb-fs'), d = $('hbHero').querySelectorAll('.hb-dots button'); if (!s.length) return; feat = (k + s.length) % s.length;
  s.forEach((x, i) => { x.classList.toggle('on', i === feat); x.inert = i !== feat; }); d.forEach((x, i) => x.classList.toggle('on', i === feat)); clearTimeout(featT); featT = setTimeout(() => (document.hidden || $('hbHero').matches(':hover') ? show(feat) : show(feat + 1)), 6500);
}
// one game: picture, numbers, what it is, how to play it, and more like it
function gamePage(id) {
  const g = byId[id], n = N(id), m = VOTES.mine[id] || 0; if (!g) return; openId = id;
  const more = [...GAMES].sort(SORT.popular).filter((x) => x.id !== id && x.cat === g.cat).concat([...GAMES].sort(SORT.popular).filter((x) => x.id !== id && x.cat !== g.cat)).slice(0, 6);
  $('hbGameBox').innerHTML = `<button class="hb-back" data-h="home">${I.back}All games</button>
  <div class="gp-top" style="${col(g)}"><img src="${pic(g)}" alt=""><div class="gp-in"><small>${g.kind}</small><h1>${g.name}</h1><p>${g.line}.</p><a class="hb-play" href="${href(g)}" data-g="${g.id}">${I.play}Play</a>
    <div class="gp-vote" data-vg="${id}"><button data-v="1" class="${m === 1 ? 'on' : ''}" aria-pressed="${m === 1}">${I.like}I like it</button><button data-v="-1" class="${m === -1 ? 'on' : ''}" aria-pressed="${m === -1}" aria-label="Not for me">${I.like}</button></div></div></div>
  <div class="gp-nums"><div><b>${!STATS ? '...' : n.share ? n.share + '%' : 'New'}</b><span>${STATS && !n.share ? 'nobody counted yet, be the first this week' : 'of all players played it in the last 7 days'}</span></div><div><b><i class="hb-live"></i>${STATS ? n.now : '...'}</b><span>${n.now === 1 ? 'player is' : 'players are'} in it right now</span></div><div><b>${n.like === null ? '?' : n.like + '%'}</b><span>${n.votes ? `like it (${n.votes} ${n.votes === 1 ? 'vote' : 'votes'})` : 'no votes yet, be the first'}</span></div><div><b>${STATS ? n.week : '...'}</b><span>${n.week === 1 ? 'player' : 'players'} this week</span></div></div>
  <div class="gp-cols"><div><h2>What is it?</h2><p>${g.about}</p><div class="gp-who">${g.who.map((w) => `<span>${w}</span>`).join('')}</div></div><div><h2>How to play</h2><dl class="gp-how">${g.how.map(([k, t]) => `<dt>${k}</dt><dd>${t}</dd>`).join('')}</dl></div></div>
  <div class="hb-rowh"><h2>More games like this</h2></div><div class="hb-row1">${more.map((x) => card(x)).join('')}</div>`;
}
function openGame(id, push = true) { if (!byId[id]) return; if (push) history.pushState({ g: id }, '', '#game-' + id); gamePage(id); page('game'); hub.scrollTop = 0; }
const fromHash = () => { const m = /^#game-([a-z]+)$/.exec(location.hash); return m && byId[m[1]] ? m[1] : null; };
// new numbers: change the texts that are there, build the lists again only when nobody is looking further down
function fresh(all) {
  for (const el of hub.querySelectorAll('[data-st]')) el.innerHTML = statLine(byId[el.dataset.st]);
  playing(); if (all) home(); if (openId && !hub.querySelector('[data-page="game"]').hidden && hub.scrollTop < 40) gamePage(openId); if (!hub.querySelector('[data-page="charts"]').hidden) charts();
}
async function loadVotes() { const r = await Net.call('hub_votes_get'); if (r && r.ok) { VOTES = r; fresh(hub.scrollTop < 200); } }
async function loadStats(first) { const r = await Net.stats(); if (r && r.ok) { STATS = r; fresh(first === true && hub.scrollTop < 200); } }
async function vote(game, v) {
  if (!Net.me) return;
  const now = (VOTES.mine[game] || 0) === v ? 0 : v, old = VOTES.mine[game] || 0, c = (VOTES.counts[game] ||= { up: 0, down: 0 });
  // show it at once, then take the server's numbers
  if (old === 1) c.up--; if (old === -1) c.down--; if (now === 1) c.up++; if (now === -1) c.down++; VOTES.mine[game] = now; if (openId) gamePage(openId);
  const r = await Net.call('hub_vote', { p_game: game, p_vote: now }); if (r && r.ok) { VOTES = r; if (openId) gamePage(openId); fresh(); }
}

// leave the hub and open a part of Rift Rush
// everything about you (avatar, shop, friends, gifts, clans, codes) opens right here under the hub bar; only a match leaves the hub
const ACCT = ['avatar', 'shop', 'friends', 'loadout', 'quests', 'gift', 'clan', 'codes', 'admin'];
function leaveSub() { hub.classList.remove('hb-sub'); document.body.classList.remove('hubview'); for (const b of hub.querySelectorAll('.hb-tabs [data-act]')) b.classList.remove('on'); }
export function enter(tab) {
  $('hbDrawer').classList.add('hidden');
  if (ACCT.includes(tab)) {
    hub.classList.remove('hidden'); hub.classList.add('hb-sub'); document.body.classList.add('hubview'); hub.scrollTop = 0;
    for (const b of hub.querySelectorAll('.hb-tabs [data-h]')) b.classList.remove('on');
    for (const b of hub.querySelectorAll('.hb-tabs [data-act]')) b.classList.toggle('on', b.dataset.act === tab);
    document.body.dataset.sub = tab; dispatchEvent(new CustomEvent('ad-hub-tab', { detail: tab })); return;
  }
  leaveSub(); sessionStorage.setItem('ad_rift', '1'); hub.classList.add('hidden'); dispatchEvent(new CustomEvent('ad-hub-play'));
  const b = tab && document.querySelector(`#tabbar [data-tab="${tab}"]`); if (b) b.click();
}
// a friend's party invite or anything else that needs a match takes you into Rift Rush
const toRift = () => { leaveSub(); sessionStorage.setItem('ad_rift', '1'); hub.classList.add('hidden'); };
addEventListener('rv-tab', (e) => { if (!document.body.classList.contains('hubview')) return; if (!ACCT.includes(e.detail)) toRift(); else { document.body.dataset.sub = e.detail; for (const b of hub.querySelectorAll('.hb-tabs [data-act]')) b.classList.toggle('on', b.dataset.act === e.detail); } });
new MutationObserver(() => { if (document.body.classList.contains('hubview') && $('menu').classList.contains('hidden')) toRift(); }).observe($('menu'), { attributes: true, attributeFilter: ['class'] }); // a match began
function page(p, o) {
  leaveSub();
  for (const s of hub.querySelectorAll('[data-page]')) s.hidden = s.dataset.page !== p;
  for (const b of hub.querySelectorAll('.hb-tabs [data-h]')) b.classList.toggle('on', b.dataset.h === p);
  if (p !== 'game') { openId = null; if (/^#game-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); }
  if (p !== 'player' && PL) PL.stop(); if (p !== 'player' && /^#player-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  if (p === 'players') people();
  if (p === 'charts') charts();
  if (p === 'earn') earn();
  hub.classList.toggle('hb-ct', p === 'chat'); if (p === 'chat') { chats(o); if (location.hash !== '#chat') history.replaceState(null, '', '#chat'); } else if (location.hash === '#chat') history.replaceState(null, '', location.pathname + location.search);
  hub.classList.toggle('hb-adm', p === 'admin'); if (p === 'admin') admin(); else if (location.hash === '#admin') history.replaceState(null, '', location.pathname + location.search);
}
// players: find anybody, open their page (js/player.js)
let PL = null; const pl = async () => (PL ||= await import('./player.js'));
async function people() { (await pl()).browse($('hbPlayers')); }
export async function openPlayer(id, push = true) { id = +id; if (!id) return; hub.classList.remove('hidden'); page('player'); hub.scrollTop = 0; if (push && location.hash !== '#player-' + id) history.pushState(null, '', '#player-' + id); (await pl()).open(id, $('hbPlayer')); }
addEventListener('ad-player', (e) => openPlayer(e.detail));
// the owner's panel: loaded only when he opens it, and the server checks every call
async function admin() {
  if (!Profile.admin) { page('home'); return; } if (location.hash !== '#admin') history.replaceState(null, '', '#admin');
  const m = await import('./hubadmin.js'); m.mount($('hbAdminBox'));
}
addEventListener('ad-hub-rift-admin', () => enter('admin')); addEventListener('ad-account', () => $('hbAcc').classList.remove('hidden')); if (window.ADAccount && window.ADAccount.on) $('hbAcc').classList.remove('hidden');
// the chat has its own page (js/chat.js); a small count on the tab when somebody wrote to you
let CH = null; async function chats(o) { CH ||= await import('./chat.js'); const el = $('hubchat'); if (o && o.with) el.dataset.with = o.with; CH.mount(el); if (o && o.with) CH.openDm(+o.with); }
const chN = (n) => { const i = $('hbChatN'); if (i) { i.textContent = n > 99 ? '99+' : n || ''; i.className = n ? 'n' : 'hidden'; } }; addEventListener('ad-chat-n', (e) => chN(e.detail));
addEventListener('ad-chat', (e) => { hub.classList.remove('hidden'); page('chat', e.detail || {}); }); addEventListener('ad-hub-open', (e) => enter(e.detail)); addEventListener('ad-hub-admin', async (e) => { page('admin'); const m = await import('./hubadmin.js'); m.mount($('hbAdminBox')); m.go('player', e.detail); });
const unread = async () => { if (document.hidden || CH) return; const r = await Net.call('ch_unread'); if (r && r.ok) chN(+r.n); }; setTimeout(unread, 3500); setInterval(unread, 60000);
const REW = [100, 150, 200, 300, 400, 600, 1000];
async function earn(claimed) {
  const r = claimed || await Net.call('hub_daily_get'), msg = $('hbEarnMsg'), btn = $('hbClaim');
  if (!r || !r.ok) { $('hbDays').innerHTML = REW.map((k, i) => `<div class="hb-day"><small>Day ${i + 1}</small><b>${k}</b><i>keys</i></div>`).join(''); msg.textContent = 'Make a name in any AD game first to claim keys.'; btn.disabled = true; return; }
  const s = r.streak || 0, can = r.can !== false && !claimed;
  $('hbDays').innerHTML = REW.map((k, i) => `<div class="hb-day${i < s ? ' got' : ''}${can && i === s % 7 ? ' next' : ''}"><small>Day ${i + 1}</small><b>${k}</b><i>${i < s ? 'claimed' : 'keys'}</i></div>`).join('');
  btn.disabled = !can; btn.textContent = can ? `Claim ${REW[s % 7]} keys` : 'Come back tomorrow';
  msg.textContent = claimed ? `+${claimed.reward} keys! Day ${s} of 7.` : can ? '' : 'You already got today\'s keys.';
}
async function claim() {
  $('hbClaim').disabled = true;
  const r = await Net.call('hub_daily_claim');
  if (r && r.ok) { const ck = $('coinNum'); if (ck) ck.textContent = r.coins; window.dispatchEvent(new CustomEvent('rv-refresh-coins')); earn({ ...r, ok: true, can: false }); }
  else earn();
}
async function charts() {
  $('hbTopGames').innerHTML = [...GAMES].sort(SORT.popular).map((g, i) => { const n = N(g.id); return `<div class="hb-cr" data-open="${g.id}" style="--c:${g.c};--w:${n.share}%"><i>${i + 1}</i><img src="${pic(g)}" alt="" loading="lazy"><span><b>${g.name}</b><u></u></span><em>${n.share ? n.share + '%' : g.fresh ? 'New' : '0%'}<small>${n.like === null ? 'no votes' : n.like + '% like it'}</small></em></div>`; }).join('');
  const box = $('hbTopPlayers'); box.innerHTML = '<div class="hb-muted">Loading</div>';
  const r = await Net.call('hub_board');
  if (!r || r.ok === false) { box.innerHTML = '<div class="hb-muted">Offline. Try again later.</div>'; return; }
  const rows = Array.isArray(r) ? r : [];
  box.innerHTML = rows.map((x, i) => `<div class="hb-row" data-pid="${x.id}"><i>${i + 1}</i><b>${esc(x.name)}</b><small>${(+x.total).toLocaleString()} keys, best ${x.best} days</small></div>`).join('') || '<div class="hb-muted">Nobody yet. Claim your daily keys to be first.</div>';
}
let st = 0;
async function search(q) {
  q = q.trim(); if (!q) { page('home'); return; }
  page('search');
  const lo = q.toLowerCase(), gs = GAMES.filter((g) => (g.name + ' ' + g.kind + ' ' + g.line + ' ' + g.cat).toLowerCase().includes(lo));
  $('hbResGames').innerHTML = gs.length ? gs.map((g) => card(g)).join('') : '<div class="hb-muted">No games found.</div>';
  const box = $('hbResPlayers'); box.innerHTML = '<div class="hb-muted">Searching</div>';
  if (q.length < 2) { box.innerHTML = '<div class="hb-muted">Type two letters or more.</div>'; return; } const m = await pl(); if ($('hbSearch').value.trim() === q) m.find(q, box); return;
}
function me() {
  $('hbMeName').textContent = (Net.me && Net.me.name) || 'Player';
  try { const u = charmThumb({ av: Equip.avatar, outfit: Equip.outfit }); if (u) $('hbMeImg').src = u; } catch {}
}
const HASH0 = location.hash;
export function initHub() {
  $('hbCats').innerHTML = [['all', 'All games'], ...INFO.cats].map(([c, t]) => `<button data-cat="${c}" class="${c === cat ? 'on' : ''}">${t}</button>`).join(''); home(); playing(); feature();
  const setCat = (c) => { cat = c; for (const b of $('hbCats').children) b.classList.toggle('on', b.dataset.cat === c); home(); const p = document.querySelector('.hb-pick'); if (p.getBoundingClientRect().top < 62) hub.scrollTop = p.offsetTop - 60; };
  $('hbSort').onchange = (e) => { order = e.target.value; home(); };
  hub.addEventListener('click', (e) => {
    const vb = e.target.closest('[data-v]'); if (vb) { e.preventDefault(); e.stopPropagation(); vote(vb.closest('[data-vg]').dataset.vg, +vb.dataset.v); return; }
    const dot = e.target.closest('[data-dot]'); if (dot) { show(+dot.dataset.dot); return; }
    const c = e.target.closest('[data-cat]'); if (c) { setCat(c.dataset.cat); return; }
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // a new tab is fine too
    const g = e.target.closest('[data-g]'); if (g) { e.preventDefault(); if (g.dataset.g === 'rift') enter('play'); else location.href = byId[g.dataset.g].url; return; }
    const o = e.target.closest('[data-open]'); if (o) { e.preventDefault(); openGame(o.dataset.open); return; }
    const h = e.target.closest('[data-h]'); if (h) { page(h.dataset.h); $('hbDrawer').classList.add('hidden'); }
    const a = e.target.closest('[data-act]');
    if (a) { const t = a.dataset.act; $('hbDrawer').classList.add('hidden'); if (t === 'profile') { if (Net.me) showPlayerCard(Net.me.id); } else if (t === 'account') window.ADAccount && window.ADAccount.open(); else if (t === 'settings') $('gearBtn').click(); else if (t === 'home') page('home'); else enter(t); }
  });
  $('hbClaim').onclick = claim;
  addEventListener('popstate', () => { const u = /^#player-(\d+)$/.exec(location.hash); if (u) { openPlayer(u[1], false); return; } const g = fromHash(); if (g) openGame(g, false); else if (openId) page('home'); });
  $('hbMenu').onclick = () => $('hbDrawer').classList.toggle('hidden');
  $('hbSearch').addEventListener('input', (e) => { clearTimeout(st); st = setTimeout(() => search(e.target.value), 350); });
  $('hbSearch').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { clearTimeout(st); search(e.target.value); } });
  // the bell lights up with friend requests and unread messages (same dot as the FRIENDS tab)
  const dot = $('frDot'), bell = () => $('hbBellN').classList.toggle('hidden', !dot || dot.classList.contains('hidden'));
  if (dot) new MutationObserver(bell).observe(dot, { attributes: true }); bell();
  addEventListener('rv-profile', me); addEventListener('rv-equip', me); setTimeout(me, 1500);
  addEventListener('rv-profile', loadVotes); setTimeout(loadVotes, 1200); setTimeout(() => loadStats(true), 700); setInterval(() => { if (!document.hidden && !hub.classList.contains('hidden')) loadStats(); }, 45000);
  const g0 = fromHash(), wantA = location.hash === '#admin', wantC = location.hash === '#chat'; if (g0) openGame(g0, false); else page('home'); if (wantC) { if (Net.me) page('chat'); else addEventListener('rv-profile', () => page('chat'), { once: true }); }
  { const u = /^#player-(\d+)$/.exec(HASH0); if (u) { const go = () => openPlayer(u[1]); if (Net.me) go(); else addEventListener('rv-profile', go, { once: true }); } }
  if (wantA) addEventListener('rv-profile', () => Profile.admin && page('admin'), { once: true }); addEventListener('hashchange', () => location.hash === '#admin' && Profile.admin && page('admin'));
}
initHub();
