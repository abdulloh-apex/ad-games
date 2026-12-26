// The admin panel of the AD Games hub. Only the owner sees it, and the server checks every single call again (rv_is_admin).
// Players, gifts for any game, codes, bans, reports, shared levels, closing a game, news on the hub and a history of everything.
import { Net, URL as NURL, KEY as NKEY } from './net.js';
import { ALL_ITEMS, WEAPON_ITEMS } from './catalog.js';
import { itemName, itemVisual, nice } from './shop.js';
import { ITEMS } from '../store/items.js?v=1798306758';
import { powersOf, read, write } from '../ownerpowers.js?v=1798306758';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const G = Object.fromEntries(window.ADGames.list.map((g) => [g.id, g])), gname = (id) => (id === '*' ? 'Every game' : id === 'hub' ? 'Games page' : id === 'chat' ? 'Chat' : (G[id] || { name: id }).name), pic = (id) => `assets/thumbs/${id === 'chat' ? 'hub_chat' : id}.jpg?v=1798306758`;
const n0 = (n) => Number(n || 0).toLocaleString('en-US'), many = (n, w) => `${n0(n)} ${w}${n === 1 ? '' : 's'}`;
const big = (n) => (n >= 1e15 ? +(n / 1e15).toFixed(2) + 'Q' : n >= 1e12 ? +(n / 1e12).toFixed(2) + 'T' : n >= 1e9 ? +(n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? +(n / 1e6).toFixed(2) + 'M' : n0(n));
// 5k, 2.5m and 1t work too
export const num = (s) => { const t = String(s ?? '').trim(); if (!t) return 0; const m = /^([\d.,\s]+)([kmbtq]?)$/i.exec(t); return m ? Math.min(9e15, Math.floor(parseFloat(m[1].replace(/[,\s]/g, '')) * ({ k: 1e3, m: 1e6, b: 1e9, t: 1e12, q: 1e15 }[m[2].toLowerCase()] || 1))) : NaN; };
const ago = (t) => { if (!t) return 'never seen'; const s = (Date.now() - new Date(t)) / 1000; return s < 90 ? 'just now' : s < 3600 ? Math.floor(s / 60) + ' min ago' : s < 86400 ? Math.floor(s / 3600) + ' h ago' : s < 172800 ? 'yesterday' : Math.floor(s / 86400) + ' days ago'; };
const till = (u) => { if (!u) return ''; if (u === 'infinity' || new Date(u).getFullYear() > 9000) return 'forever'; const s = (new Date(u) - Date.now()) / 1000; return s < 0 ? 'over' : s < 3600 ? Math.ceil(s / 60) + ' min left' : s < 86400 ? Math.ceil(s / 3600) + ' h left' : Math.ceil(s / 86400) + ' days left'; };
const day = (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), flag = (c) => (/^[A-Z]{2}$/.test(c || '') ? String.fromCodePoint(...[...c].map((x) => 127397 + x.charCodeAt(0))) : '');
const KEY = '<svg class="ha-k" viewBox="0 0 24 24"><circle cx="7.5" cy="12" r="4.5"/><path d="M12 12h9.5M18 12v4"/></svg>';
const call = async (fn, a) => (await Net.call('hub_admin_' + fn, a)) || { ok: false, error: 'offline' };
const WHY = { admin: 'Only the owner can do this.', offline: 'No connection. Try again.', player: 'That player was not found.', empty: 'Add keys or an item first.', exists: 'You already have a code with that name.', code: 'A code needs 3 to 24 letters or numbers, no spaces.', owner: 'You can not ban yourself.', taken: 'Somebody else has that name.', short: 'That name is too short.', long: 'A name can have 16 letters.', rude: 'That name is not allowed.', chars: 'Use letters and numbers only.', reserved: 'That name is not allowed.' };
const why = (r) => WHY[r && r.error] || 'That did not work. Try again.';

// ---- everything that can be given: the stores of the games and all of Rift Rush
const RK = [['weapon', 'Weapons', (i) => WEAPON_ITEMS.some((w) => w.id === i.id)], ['ws_', 'Gun skins'], ['w_', 'Wraps'], ['au_', 'Gun auras'], ['pa_', 'Body auras'], ['o_', 'Bundles'], ['pet_', 'Pets'], ['em_', 'Emotes'], ['fin_', 'Finishers'], ['h_', 'Hats'], ['hr_', 'Hair'], ['fa_', 'Faces'], ['s_', 'Shirts'], ['p_', 'Pants'], ['sh_', 'Shoes'], ['b_', 'Back']];
const SK = { energy: 'Kick light', jet: 'Jets', paint: 'Paints', smoke: 'Smoke', bow: 'Bows', arrow: 'Arrows', skin: 'Looks', power: 'Helpers', win: 'Win effects', badge: 'Badges', trail: 'Trails', board: 'Tables', car: 'Cars', wheel: 'Wheels', horn: 'Horns', ball: 'Balls', cue: 'Cues', back: 'Card backs', deck: 'Decks', crown: 'Crowns', crash: 'Crash effects', chute: 'Parachutes', pet: 'Pets', hat: 'Hats', flag: 'Flags', spark: 'Tap effects', gift: 'Gift effects', blade: 'Daggers', blaster: 'Blasters', puff: 'Puffs', gi: 'Judogi', slam: 'Landings', land: 'Worlds', tool: 'Tools', room: 'Rooms', piece: 'Pieces', ring: 'Rings', namec: 'Name colours', plate: 'Name plates', cardpic: 'Card pictures', cardfx: 'Card effects', emos: 'Emoji packs', stk: 'Stickers' };
const cap = (s) => s[0].toUpperCase() + s.slice(1);
let RIFT = null; const seen = new Set();
const rift = () => (RIFT ||= ALL_ITEMS.filter((i) => i.price > 0 && !seen.has(i.id) && seen.add(i.id)).map((i) => { const k = RK.find(([p, , f]) => (f ? f(i) : i.id.startsWith(p))); let n; try { n = nice(itemName(i.id)); } catch {} return { id: i.id, name: n || i.name || i.id, kind: k ? k[0] : 'more', price: i.price, raw: i }; }));
const goods = (g) => (g === 'rift' ? rift() : (ITEMS[g] || []).filter((x) => x.price > 0)), kinds = (g) => { const have = new Set(goods(g).map((x) => x.kind)); return g === 'rift' ? [...RK.map((k) => [k[0], k[1]]), ['more', 'More avatar parts']].filter(([k]) => have.has(k)) : [...have].map((k) => [k, SK[k] || cap(k)]); };
export const thing = (g, id) => { const x = goods(g).find((i) => i.id === id); return x ? x.name : id; };
const SHOPS = ['rift', 'chat', ...window.ADGames.list.map((g) => g.id).filter((g) => g !== 'rift' && (ITEMS[g] || []).some((x) => x.price > 0))];

// ---- state
let root, view = 'home', who = new Map(), all = false, P = null, home = null, tick = 0;
const bag = { give: new Map(), code: new Map() }, pk = { g: 'rift', k: '', q: '', n: 48 };
const NAV = [['home', 'Overview'], ['players', 'Players'], ['give', 'Give'], ['codes', 'Codes'], ['bans', 'Bans'], ['reports', 'Reports'], ['powers', 'Powers'], ['games', 'Games'], ['levels', 'Levels'], ['news', 'News'], ['sign', 'Sign-in'], ['history', 'History']];
const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
let tt = 0; const say = (t, bad) => { const m = $('.ha-say'); m.textContent = t; m.className = 'ha-say on' + (bad ? ' bad' : ''); clearTimeout(tt); tt = setTimeout(() => m.classList.remove('on'), 4200); };
const body = (h) => { $('.ha-in').innerHTML = h; };
const wait = () => body('<p class="ha-m">Loading</p>');

export function mount(el) {
  root = el; if (root.dataset.on) return go(view); root.dataset.on = 1;
  root.innerHTML = `<div class="ha"><nav class="ha-nav" aria-label="Admin">${NAV.map(([k, t]) => `<button data-n="${k}">${t}<i></i></button>`).join('')}<button data-n="rift">Rift Rush tools</button></nav><div class="ha-in"></div><p class="ha-say" role="status"></p></div>`;
  root.addEventListener('click', (e) => { e.stopPropagation(); click(e); }); for (const n of ['keydown', 'keyup', 'pointerdown']) root.addEventListener(n, (e) => e.stopPropagation());
  root.addEventListener('input', input); root.addEventListener('submit', (e) => { e.preventDefault(); const f = FORMS[e.target.dataset.f]; if (f && !e.target.dataset.busy) { e.target.dataset.busy = 1; Promise.resolve(f(new FormData(e.target), e.target)).catch(() => say(WHY.offline, true)).finally(() => delete e.target.dataset.busy); } });
  go('home'); count();
}
async function count() { const r = await Net.call('rv_admin_reports', { p_all: false }), i = $('[data-n="reports"] i'); if (r && r.ok && i) i.textContent = r.open || ''; }
export function go(v, id) {
  if (v === 'rift') { dispatchEvent(new CustomEvent('ad-hub-rift-admin')); return; }
  if (v !== view) { pk.q = ''; pk.n = 48; } view = v; tick++; $$('.ha-nav button').forEach((b) => b.classList.toggle('on', b.dataset.n === (v === 'player' ? 'players' : v))); const on = $('.ha-nav .on'); on && on.scrollIntoView({ block: 'nearest', inline: 'center' });
  ({ home: vHome, players: vPlayers, player: () => vPlayer(id), give: vGive, codes: vCodes, bans: vBans, reports: vReports, games: vGames, powers: vPowers, levels: vLevels, news: vNews, sign: vSign, history: vHistory })[v]();
}
const mine = () => { const t = tick; return () => t === tick; };

// ---- overview
async function vHome() {
  const me = mine(); if (!home) wait(); const r = await call('home'), h = await call('history', { p_off: 0 }); if (!me()) return; if (!r.ok) return body(`<p class="ha-m">${why(r)}</p>`); home = r;
  const mx = Math.max(1, ...r.days.map((d) => d.n));
  body(`<h1 class="hb-h1">Overview</h1>
  <div class="ha-nums"><button data-to="online"><b>${n0(r.online)}</b>online now</button><div><b>${n0(r.today)}</b>played today</div><button data-to="named"><b>${n0(r.named)}</b>players with a name</button><button data-to="new"><b>${n0(r.fresh)}</b>new accounts in 7 days</button><button data-n="reports"><b>${n0(r.reports)}</b>open reports</button><button data-n="bans"><b>${n0(r.banned)}</b>banned</button><div><b>${big(r.keys)}</b>keys held by players</div></div>
  <div class="ha-two"><section><h2>Players each day</h2><div class="ha-bars" role="img" aria-label="Players each day, last 14 days">${r.days.map((d, i) => `<span style="--h:${(d.n / mx) * 100}%"${i === 13 ? ' class="now"' : ''}><em>${d.n || ''}</em><u></u><small>${+d.d.slice(8)}</small></span>`).join('')}</div></section>
  <section><h2>Do something</h2><div class="ha-do"><button data-n="give"><b>Give keys or items</b>to one player, a few, or everybody</button><button data-n="codes"><b>Make a code</b>keys and items from any game</button><button data-n="news"><b>Write news</b>shows on top of the games page</button><button data-n="games"><b>Close a game</b>while something is being fixed</button></div></section></div>
  <h2>What you did last</h2>${hist((h.rows || []).slice(0, 6)) || '<p class="ha-m">Nothing yet.</p>'}`);
}
// ---- players
let pf = 'named', pq = '', poff = 0, prow = [];
const FILT = [['named', 'With a name'], ['online', 'Online'], ['new', 'New'], ['rich', 'Most keys'], ['banned', 'Banned'], ['all', 'Everyone']];
const prowH = (p, act = '') => `<button class="ha-p${p.playing ? ' on' : ''}" data-p="${p.id}"><i>${esc((p.name || '?')[0].toUpperCase())}</i><span><b>${esc(p.name)}${p.owner ? ' <em>you</em>' : ''}${p.ban ? ' <em class="r">banned</em>' : ''}</b><small>${flag(p.country)} #${p.id}, ${p.playing ? (p.playing === 'hub' ? 'on the games page' : 'playing ' + esc(gname(p.playing))) : ago(p.seen)}</small></span><strong>${KEY}${big(p.keys)}</strong>${act}</button>`;
function vPlayers() {
  body(`<h1 class="hb-h1">Players</h1><input class="ha-t" data-i="pq" placeholder="Search a name or #number" value="${esc(pq)}" autocomplete="off" spellcheck="false"><div class="ha-chips">${FILT.map(([k, t]) => `<button data-pf="${k}" class="${k === pf ? 'on' : ''}">${t}</button>`).join('')}</div><p class="ha-m" data-tot></p><div class="ha-list" data-pl></div>`); loadP(true);
}
async function loadP(first) {
  if (first) { poff = 0; prow = []; } const me = mine(), q = pq, f = pf, r = await call('list', { p_q: q, p_filter: f, p_off: poff }); if (!me() || q !== pq || f !== pf) return; const el = $('[data-pl]'); if (!el) return; if (!r.ok) { el.innerHTML = `<p class="ha-m">${why(r)}</p>`; return; }
  prow.push(...r.rows); poff += r.rows.length; $('[data-tot]').textContent = many(r.total, 'player'); el.innerHTML = prow.map((p) => prowH(p)).join('') + (poff < r.total ? '<button class="ha-b2" data-more>Show more</button>' : '');
}
async function vPlayer(id) {
  tick++; const me = mine(); if (!P || P.id !== id) { P = null; wait(); } const r = await call('player', { p_target: id }); if (!me()) return; if (!r.ok) return body(`<p class="ha-m">${why(r)}</p>`); P = r; drawP();
}
function drawP() {
  const p = P, pl = Object.entries(p.plays).sort((a, b) => b[1] - a[1]), gs = new Map(p.games.map((g) => [g.game, g])), rows = [...new Set([...pl.map((x) => x[0]), ...gs.keys()])].filter((g) => g !== 'hub' && g !== 'rift' && G[g]);
  const own = [...p.items.map((x) => [x.game, x.item]), ...p.riftitems.filter((i) => { const x = rift().find((y) => y.id === i); return !!x; }).map((i) => ['rift', i])], by = {}; for (const [g, i] of own) (by[g] ||= []).push(i);
  body(`<button class="hb-back" data-n="players"><svg class="hb-svg" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>All players</button>
  <div class="ha-ph"><i>${esc((p.name || '?')[0].toUpperCase())}</i><div><h1>${esc(p.name)}</h1><p>${flag(p.country)} #${p.id}${p.device ? ', ' + esc(p.device) : ''}. Joined ${day(p.joined)}, ${p.playing ? `<b class="g">${p.playing === 'hub' ? 'on the games page' : 'playing ' + esc(gname(p.playing))} now</b>` : 'seen ' + ago(p.seen)}</p></div><strong>${KEY}<span title="${n0(p.keys)}">${big(p.keys)}</span></strong></div>
  ${p.bans.map((b) => `<div class="ha-ban"><span><b>Banned from ${esc(b.game === '*' ? 'every game' : gname(b.game))}</b>, ${till(b.until)}${b.reason ? `. Reason: ${esc(b.reason)}` : ''}</span><button data-un="${esc(b.game)}" data-id="${p.id}">Unban</button></div>`).join('')}
  <div class="ha-two"><form data-f="keys" class="ha-c"><h2>Keys</h2><div class="ha-chips">${[100, 1000, 10000, 1e6].map((k) => `<button type="button" data-q="${k}">+${big(k)}</button>`).join('')}</div><label>How many<input class="ha-t" name="k" placeholder="5000, 20k or 1m" autocomplete="off" inputmode="text"></label><div class="ha-r"><button class="ha-b" name="do" value="add">Give</button><button class="ha-b2" type="button" data-setk>Set to exactly this</button></div><button type="button" class="ha-a" data-giveto>Give an item instead</button></form>
  ${p.owner ? '<div class="ha-c"><h2>This is you</h2><p class="ha-m">You have every item and all the keys already.</p></div>' : `<form data-f="ban" class="ha-c" id="haBan"><h2>Ban</h2>${banFields()}<button class="ha-b red">Ban ${esc(p.name)}</button></form>`}</div>
  <div class="ha-two"><section><h2>Games</h2>${rows.length || p.rift.matches ? `<div class="ha-tb"><div class="h"><span>Game</span><span>Played</span><span>Won</span><span>Best</span><span></span></div>${p.rift.matches ? `<div><span>Rift Rush</span><span>${n0(p.rift.matches)}</span><span>${n0(p.rift.wins)}</span><span>level ${p.rift.level}</span><button data-n="rift">Change</button></div>` : ''}${rows.map((g) => { const s = gs.get(g) || {}; return `<div data-gr="${g}"><span>${esc(gname(g))}</span><span>${n0(s.games)}</span><span>${n0(s.wins)}</span><span>${s.best == null ? '' : n0(s.best)}</span><button data-ed="${g}">Change</button></div>`; }).join('')}</div>` : '<p class="ha-m">No games finished yet.</p>'}</section>
  <form data-f="name" class="ha-c"><h2>Name</h2><label>New name<input class="ha-t" name="n" value="${esc(p.name)}" maxlength="16" autocomplete="off"></label><div class="ha-r"><button class="ha-b2">Change name</button><button class="ha-b2" type="button" data-noname>Remove the name</button></div></form></div>
  <h2>Items (${own.length})</h2>${own.length ? Object.entries(by).map(([g, l]) => `<details class="ha-own"${Object.keys(by).length < 3 && l.length < 30 ? ' open' : ''}><summary>${esc(gname(g))}<small>${l.length}</small></summary><div class="ha-tags">${l.map((i) => `<span>${esc(thing(g, i))}<button data-take="${esc(i)}" data-tg="${g}" aria-label="Take ${esc(thing(g, i))} away" title="Take away">×</button></span>`).join('')}</div></details>`).join('') : '<p class="ha-m">Nothing bought or given yet.</p>'}
  ${p.reports.length ? `<h2>Reports about ${esc(p.name)}</h2><div class="ha-list">${p.reports.map((r) => `<div class="ha-rep"><b>${esc(r.reason)}</b> <small>by ${esc(r.by)}, ${ago(r.at)}</small>${r.details ? `<p>${esc(r.details)}</p>` : ''}</div>`).join('')}</div>` : ''}${p.codes.length ? `<p class="ha-m">Used codes: ${p.codes.map(esc).join(', ')}</p>` : ''}`);
}
const TIMES = [[60, '1 hour'], [1440, '1 day'], [10080, '7 days'], [43200, '30 days'], [0, 'Forever']];
const banFields = () => `<label>From<select class="ha-t" name="g"><option value="*">Every game and the chat</option><option value="chat">Only the chat</option>${window.ADGames.list.map((g) => `<option value="${g.id}">${g.name}</option>`).join('')}</select></label><fieldset class="ha-seg"><legend>For how long</legend>${TIMES.map(([m, t], i) => `<label><input type="radio" name="m" value="${m}"${i === 1 ? ' checked' : ''}><span>${t}</span></label>`).join('')}</fieldset><label>Why (the player sees this)<textarea class="ha-t" name="r" maxlength="500" rows="2"></textarea></label>`;

// ---- choosing items, the same for gifts and codes
const bagH = (b) => [...bag[b].values()].map((x) => `<span>${esc(x.name)}<small>${esc(gname(x.game))}</small><button type="button" data-drop="${esc(x.game + ':' + x.id)}" data-b="${b}" aria-label="Remove ${esc(x.name)}">×</button></span>`).join('');
const picker = (b) => `<div class="ha-tags" data-bag="${b}">${bagH(b)}</div><div class="ha-pick" data-pick="${b}"><div class="ha-gs">${SHOPS.map((g) => `<button type="button" data-pg="${g}" class="${g === pk.g ? 'on' : ''}"><img src="${pic(g)}" alt="" loading="lazy">${esc(gname(g))}</button>`).join('')}</div><div class="ha-r"><select class="ha-t" data-i="pk" aria-label="Kind"></select><input class="ha-t" data-i="pks" placeholder="Search an item" autocomplete="off" value="${esc(pk.q)}"></div><div class="ha-grid"></div></div>`;
let pt = [];
function shelf() {
  const el = $('[data-pick]'); if (!el) return; const b = el.dataset.pick, ks = kinds(pk.g), g = el.querySelector('.ha-grid'); if (pk.k && !ks.some((k) => k[0] === pk.k)) pk.k = '';
  el.querySelector('select').innerHTML = `<option value="">All kinds</option>${ks.map(([k, t]) => `<option value="${k}"${k === pk.k ? ' selected' : ''}>${t}</option>`).join('')}`;
  const q = pk.q.trim().toLowerCase(), l = goods(pk.g).filter((x) => (!pk.k || x.kind === pk.k) && (!q || x.name.toLowerCase().includes(q))); pt.length = 0; g.innerHTML = '';
  for (const x of l.slice(0, pk.n)) { const d = document.createElement('button'); d.type = 'button'; d.className = 'ha-it' + (bag[b].has(pk.g + ':' + x.id) ? ' on' : ''); d.dataset.it = x.id; d.innerHTML = `${pk.g === 'rift' ? '<div class="v"></div>' : ''}<b>${esc(x.name)}</b><small>${KEY}${big(x.price)}</small>`; if (pk.g === 'rift') pt.push([d.firstChild, x.raw]); g.append(d); }
  if (!l.length) g.innerHTML = '<p class="ha-m">Nothing found.</p>'; if (l.length > pk.n) g.insertAdjacentHTML('beforeend', `<button type="button" class="ha-b2" data-pmore>Show more (${n0(l.length - pk.n)})</button>`); if (pt.length) requestAnimationFrame(paint);
}
function paint() { const t = performance.now(); while (pt.length && performance.now() - t < 12) { const [el, x] = pt.shift(); if (el.isConnected) try { el.append(itemVisual(x)); } catch {} } if (pt.length) requestAnimationFrame(paint); }
const bags = (b) => { const t = $(`[data-bag="${b}"]`); if (t) t.innerHTML = bagH(b); sum(); };

// ---- give
function vGive() {
  body(`<h1 class="hb-h1">Give</h1><form data-f="give"><h2>Who gets it</h2><label class="ha-ck"><input type="checkbox" data-i="all"${all ? ' checked' : ''}><span>Everybody who has an account</span></label><div data-who${all ? ' hidden' : ''}><div class="ha-tags" data-wt></div><input class="ha-t" data-i="wq" placeholder="Type a player's name" autocomplete="off" spellcheck="false"><div class="ha-list" data-wl></div></div>
  <h2>Keys</h2><input class="ha-t ha-nk" name="k" data-i="sum" placeholder="0, 500, 20k or 1m" autocomplete="off"><h2>Items</h2>${picker('give')}
  <h2>Message</h2><input class="ha-t" name="m" maxlength="200" placeholder="They see it with the gift (you can leave it empty)" autocomplete="off"><div class="ha-foot"><p data-sum></p><button class="ha-b" data-go>Give</button></div></form>`); whoT(); shelf(); sum();
}
const whoT = () => { const t = $('[data-wt]'); if (t) t.innerHTML = [...who].map(([id, n]) => `<span>${esc(n)}<button type="button" data-off="${id}" aria-label="Remove ${esc(n)}">×</button></span>`).join(''); };
let sure = false;
function sum() {
  const s = $('[data-sum]'); if (!s) return; sure = false; const f = $('form[data-f="give"]'), k = num(f.k.value), i = bag.give.size, b = $('[data-go]'), w = all ? 'everybody' : who.size === 1 ? [...who.values()][0] : many(who.size, 'player');
  const what = [k > 0 ? `${big(k)} key${k === 1 ? '' : 's'}` : '', i ? many(i, 'item') : ''].filter(Boolean).join(' and '); s.textContent = Number.isNaN(k) ? 'That is not a number.' : !what ? 'Choose keys or items.' : !all && !who.size ? 'Choose a player.' : `${what} for ${w}`; b.disabled = Number.isNaN(k) || !what || (!all && !who.size); b.textContent = 'Give'; b.classList.remove('red');
}
// ---- codes
const rnd = () => { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', a = crypto.getRandomValues(new Uint8Array(8)); return 'AD-' + [...a].map((x) => A[x % A.length]).join(''); };
async function vCodes() {
  body(`<h1 class="hb-h1">Codes</h1><form data-f="code"><div class="ha-two"><div><h2>New code</h2><label>Code<span class="ha-r"><input class="ha-t up" name="c" maxlength="24" placeholder="WINTER26" autocomplete="off" spellcheck="false"><button type="button" class="ha-b2" data-rnd>Make one up</button></span></label><label>Keys<input class="ha-t" name="k" placeholder="0, 500 or 20k" autocomplete="off"></label></div>
  <div><h2>Limits</h2><label>How many people can use it<input class="ha-t" name="x" inputmode="numeric" placeholder="Empty means no limit" autocomplete="off"></label><fieldset class="ha-seg"><legend>It works for</legend>${[[24, '1 day'], [72, '3 days'], [168, '7 days'], [720, '30 days'], [0, 'Always']].map(([h, t], i) => `<label><input type="radio" name="h" value="${h}"${i === 4 ? ' checked' : ''}><span>${t}</span></label>`).join('')}</fieldset></div></div><h2>Items in the code</h2>${picker('code')}<div class="ha-foot"><p>Everybody can use a code once.</p><button class="ha-b">Make the code</button></div></form><h2>Your codes</h2><div class="ha-list" data-cl><p class="ha-m">Loading</p></div>`); shelf(); loadC();
}
async function loadC() {
  const me = mine(), r = await call('codes'), el = $('[data-cl]'); if (!me() || !el) return; if (!r.ok) { el.innerHTML = `<p class="ha-m">${why(r)}</p>`; return; }
  el.innerHTML = r.rows.map((c) => { const end = c.ends && new Date(c.ends) < Date.now(), full = c.max > 0 && c.uses >= c.max; return `<div class="ha-code${!c.on || end || full ? ' off' : ''}"><button class="cp" data-cp="${esc(c.code)}" title="Copy">${esc(c.code)}</button><span>${[c.keys ? `${big(c.keys)} keys` : '', ...c.items.slice(0, 4).map((i) => esc(thing(i.game, i.item))), c.items.length > 4 ? `${c.items.length - 4} more` : ''].filter(Boolean).join(', ')}<small>Used ${c.uses}${c.max ? ` of ${n0(c.max)}` : ''}${c.uses ? ` (${c.who.map(esc).join(', ')}${c.uses > c.who.length ? ' and more' : ''})` : ''}. ${end ? 'It has ended.' : !c.on ? 'Turned off.' : full ? 'Nobody else can use it.' : c.ends ? till(c.ends) + '.' : 'No end date.'}</small></span><button class="ha-b2" data-cs="${c.on ? 'off' : 'on'}" data-c="${esc(c.code)}">${c.on ? 'Turn off' : 'Turn on'}</button><button class="ha-b2 r" data-cs="delete" data-c="${esc(c.code)}">Delete</button></div>`; }).join('') || '<p class="ha-m">No codes yet.</p>';
}
// ---- bans
async function vBans() {
  body(`<h1 class="hb-h1">Bans</h1><h2>Ban somebody</h2><input class="ha-t" data-i="bq" placeholder="Type a player's name" autocomplete="off" spellcheck="false"><div class="ha-list" data-wl></div><h2>Banned now</h2><div class="ha-list" data-bl><p class="ha-m">Loading</p></div>`);
  const me = mine(), r = await call('bans'), el = $('[data-bl]'); if (!me() || !el) return;
  el.innerHTML = !r.ok ? `<p class="ha-m">${why(r)}</p>` : r.rows.map((b) => `<div class="ha-ban"><span><button class="ha-a" data-p="${b.id}">${esc(b.name)}</button> from ${esc(b.game === '*' ? 'every game' : gname(b.game))}, ${till(b.until)}${b.reason ? `. Reason: ${esc(b.reason)}` : ''}</span><button data-un="${esc(b.game)}" data-id="${b.id}">Unban</button></div>`).join('') || '<p class="ha-m">Nobody is banned.</p>';
}
// ---- reports from players
let old = false;
async function vReports() {
  const me = mine(); wait(); const r = await Net.call('rv_admin_reports', { p_all: old }); if (!me()) return; const l = (r && r.reports) || []; $('[data-n="reports"] i').textContent = (r && r.open) || '';
  body(`<h1 class="hb-h1">Reports</h1><p class="ha-m">Players send these when somebody is mean or cheats. Nobody gets banned by itself, you decide.</p><label class="ha-ck"><input type="checkbox" data-i="old"${old ? ' checked' : ''}><span>Show finished ones too</span></label><div class="ha-list">${l.map((x) => `<div class="ha-rep${x.handled ? ' off' : ''}"><p><button class="ha-a" data-p="${x.target}">${esc(x.target_name)}</button> was reported for <b>${esc(x.reason)}</b> <small>by ${esc(x.reporter_name)}, ${ago(x.created_at)}. ${many(x.target_reports, 'report')} in 14 days${x.target_banned ? ', banned now' : ''}</small></p>${x.details ? `<p>${esc(x.details)}</p>` : ''}${x.chat ? `<pre>${esc(x.chat)}</pre>` : ''}<div class="ha-r">${x.target_banned ? '' : `<button class="ha-b2 r" data-p="${x.target}" data-toban>Ban ${esc(x.target_name)}</button>`}${x.handled ? '' : `<button class="ha-b2" data-done="${x.id}">Finished</button>`}</div></div>`).join('') || '<p class="ha-m">No reports right now.</p>'}</div>`);
}
// ---- games: who plays what, close one for repairs
async function vGames() {
  const me = mine(); wait(); const [r, s] = await Promise.all([call('home'), Net.stats()]); if (!me()) return; if (!r.ok) return body(`<p class="ha-m">${why(r)}</p>`); home = r; const shut = Object.fromEntries(r.closed.map((c) => [c.game, c])), st = (s && s.games) || {};
  body(`<h1 class="hb-h1">Games</h1><p class="ha-m">A closed game shows a short message to everybody except you, so you can still test it.</p><div class="ha-list">${window.ADGames.list.slice().sort((a, b) => ((st[b.id] || {}).week || 0) - ((st[a.id] || {}).week || 0)).map((g) => { const n = st[g.id] || {}, c = shut[g.id]; return `<form class="ha-g${c ? ' off' : ''}" data-f="close" data-g="${g.id}"><img src="${pic(g.id)}" alt="" loading="lazy"><span><b>${g.name}</b><small>${n.now ? many(n.now, 'player') + ' in it now, ' : ''}${many(n.week || 0, 'player')} this week, opened ${many(n.plays || 0, 'time')}</small></span>${c ? `<em>Closed${c.msg ? ': ' + esc(c.msg) : ''}</em><button class="ha-b">Open it</button>` : `<input class="ha-t" name="m" maxlength="200" placeholder="Message, like: Back in one hour" autocomplete="off"><button class="ha-b2">Close it</button>`}</form>`; }).join('')}</div>`);
}
// ---- powers: what the owner can do inside every game. The switches live in this tab, the game reads the same ones
const SAME = { god: ['god', 'wall'], inf: ['inf', 'turbo', 'balls', 'ammo', 'nitro', 'items', 'meter', 'grip'], fly: ['fly'], hide: ['hide', 'ghost'], speed: ['speed'], helpers: ['helpers'] };
const BIG = [['god', 'God mode', 'Nothing can hurt you or eliminate you'], ['inf', 'Infinite stuff', 'Wood, food, ammo, boost and power never end'], ['fly', 'Fly', 'Fly or walk through walls'], ['hide', 'Invisible', 'Bots and monsters do not see you'], ['speed', 'Super speed', 'Move much faster'], ['helpers', 'All helpers', 'Every helper of the stores, without buying']];
const PG = window.ADGames.list.filter((g) => powersOf(g.id).length), keysOf = (g, k) => powersOf(g).filter(([id, , , t]) => !t && SAME[k].includes(id) && !(k === 'hide' && id === 'ghost' && g === 'zone')).map((p) => p[0]);
const allOn = (k) => PG.every((g) => { const s = read(g.id); return keysOf(g.id, k).every((id) => s[id]); }), tog = (on, attr, name) => `<button class="ha-tg${on ? ' on' : ''}" ${attr} aria-pressed="${!!on}" aria-label="${esc(name)}"></button>`;
let pwOpen = '';
function vPowers() {
  body(`<h1 class="hb-h1">Powers</h1><p class="ha-m">Only you have these. Switch them on here, then open the game in this tab. Inside a game the yellow Owner button, or the O key, shows the same switches and the buttons you press once. They turn off when you close the tab, and they never work against real people online.</p>
  <h2>In every game</h2><div class="ha-pwb">${BIG.map(([k, n, d]) => `<div class="ha-pw"><span><b>${n}</b><small>${d}, in ${many(PG.filter((g) => keysOf(g.id, k).length).length, 'game')}</small></span>${tog(allOn(k), `data-pall="${k}"`, n)}</div>`).join('')}</div><div class="ha-r"><button class="ha-b2" data-poff>Turn everything off</button></div>
  <h2>One game</h2><div class="ha-list">${PG.map((g) => { const s = read(g.id), l = powersOf(g.id), on = l.filter(([k, , , t]) => !t && s[k]).length; return `<details class="ha-pg"${pwOpen === g.id ? ' open' : ''} data-pgm="${g.id}"><summary><img src="${pic(g.id)}" alt="" loading="lazy"><span><b>${g.name}</b><small data-pc="${g.id}">${on ? `${on} on` : many(l.length, 'power')}</small></span><a class="ha-b2" href="${g.url || "#game-rift"}">Open</a></summary>${l.map(([k, n, d, t]) => `<div class="ha-pw"><span><b>${n}</b><small>${d}</small></span>${t ? '<em>in the game</em>' : tog(s[k], `data-pw="${g.id}:${k}"`, n)}</div>`).join('')}</details>`; }).join('')}
  <div class="ha-pw"><span><b>Rift Rush</b><small>Type /help in the chat of the game for fly, god mode, invisible and more</small></span><button class="ha-b2" data-n="rift">Rift Rush tools</button></div><div class="ha-pw"><span><b>Crown Chess</b><small>It has its own owner tools, behind the Owner button on the board</small></span></div></div>`);
  $$('.ha-pg').forEach((x) => x.addEventListener('toggle', () => { if (x.open) pwOpen = x.dataset.pgm; else if (pwOpen === x.dataset.pgm) pwOpen = ''; }));
}
function pwDraw() { $$('[data-pw]').forEach((b) => { const [g, k] = b.dataset.pw.split(':'), on = !!read(g)[k]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); $$('[data-pall]').forEach((b) => { const on = allOn(b.dataset.pall); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); $$('[data-pc]').forEach((el) => { const g = el.dataset.pc, s = read(g), l = powersOf(g), on = l.filter(([k, , , t]) => !t && s[k]).length; el.textContent = on ? `${on} on` : many(l.length, 'power'); }); }
// ---- levels that players shared in Crown Dash
let lq = '';
function vLevels() { body(`<h1 class="hb-h1">Crown Dash levels</h1><p class="ha-m">Levels players made and shared. Hide the bad ones, put the best ones first. Hidden levels show here when you search.</p><input class="ha-t" data-i="lq" placeholder="Search a level or its maker" value="${esc(lq)}" autocomplete="off"><div class="ha-list" data-ll></div>`); loadL(); }
async function loadL() {
  const me = mine(), q = lq, r = await call('levels', { p_q: q }), el = $('[data-ll]'); if (!me() || !el || q !== lq) return;
  el.innerHTML = !r.ok ? `<p class="ha-m">${why(r)}</p>` : r.rows.map((l) => `<div class="ha-code${l.is_public ? '' : ' off'}"><span><b>${esc(l.name)}</b>${l.featured ? ' <em>first</em>' : ''}<small>by ${l.author_id ? `<button class="ha-a" data-p="${l.author_id}">${esc(l.author_name)}</button>` : esc(l.author_name)}, ${many(l.plays, 'play')}, ${many(l.likes, 'like')}, ${day(l.created_at)}${l.description ? '. ' + esc(l.description) : ''}</small></span><a class="ha-b2" href="dash/?level=${l.id}">Play</a><button class="ha-b2" data-lv="${l.id}" data-fe="${!l.featured}">${l.featured ? 'Not first' : 'Put first'}</button><button class="ha-b2 r" data-lv="${l.id}" data-pu="${!l.is_public}">${l.is_public ? 'Hide' : 'Show again'}</button></div>`).join('') || '<p class="ha-m">No levels found.</p>';
}
// ---- news
async function vNews() {
  const me = mine(); wait(); const r = await call('home'); if (!me()) return; home = r.ok ? r : home;
  body(`<h1 class="hb-h1">News</h1><form data-f="news"><p class="ha-m">One line on top of the games page. Every player can close it.</p><label>News<textarea class="ha-t" name="t" maxlength="200" rows="2" placeholder="New bows in Bullseye Valley today!"></textarea></label><fieldset class="ha-seg"><legend>Show it for</legend>${[[6, '6 hours'], [24, '1 day'], [72, '3 days'], [168, '7 days']].map(([h, t], i) => `<label><input type="radio" name="h" value="${h}"${i === 1 ? ' checked' : ''}><span>${t}</span></label>`).join('')}</fieldset><button class="ha-b">Show the news</button></form><h2>On the page now</h2><div class="ha-list">${((r.ok && r.news) || []).map((n) => `<div class="ha-code"><span>${esc(n.txt)}<small>${till(n.until)}</small></span><button class="ha-b2 r" data-nx="${n.id}">Take down</button></div>`).join('') || '<p class="ha-m">No news.</p>'}</div>`);
}
// ---- sign-in: is Google on, are email codes on
async function vSign() {
  const me = mine(); wait(); let g = false, m = false; try { g = !!(await (await fetch(NURL + '/auth/v1/settings', { headers: { apikey: NKEY } })).json()).external.google; m = !!(await (await fetch(NURL + '/rest/v1/rpc/acc_config', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: NKEY }, body: '{}' })).json()).email; } catch {} if (!me()) return;
  body(`<h1 class="hb-h1">Sign-in</h1><p class="ha-m">Players see the yellow Sign in button when at least one of these two is on.</p><div class="ha-list"><div class="ha-code${g ? '' : ' off'}"><span><b>Google</b><small>${g ? 'On. Players can continue with Google.' : 'Off. It turns on by itself when the Google keys are saved in Supabase.'}</small></span></div><div class="ha-code${m ? '' : ' off'}"><span><b>Code by email</b><small>${m ? 'On. Players get a code and type it in.' : 'Off. Turn it on when the email sender is saved in Supabase, then try it with your own email.'}</small></span><button class="${m ? 'ha-b2' : 'ha-b'}" data-em="${!m}">${m ? 'Turn off' : 'Turn on'}</button></div></div>`);
}
// ---- history
const its = (l) => (l || []).slice(0, 5).map((i) => `${esc(thing(i.game, i.item))} (${esc(gname(i.game))})`).join(', ') + ((l || []).length > 5 ? ` and ${l.length - 5} more` : '');
const HT = { gift: (h, d) => `Gave ${[d.keys ? big(d.keys) + ' keys' : '', its(d.items)].filter(Boolean).join(' and ')} to ${d.all ? `everybody (${n0(d.n)})` : h.name ? nm(h) : many(d.n, 'player')}`, take: (h, d) => `Took ${esc(thing(d.game, d.item))} (${esc(gname(d.game))}) from ${nm(h)}`, keys: (h, d) => `Changed the keys of ${nm(h)} from ${big(d.from)} to ${big(d.to)}`, name: (h, d) => `Changed a name from ${esc(d.from)} to ${esc(d.to)}`, ban: (h, d) => `Banned ${nm(h)} from ${d.games.map((g) => esc(g === '*' ? 'every game' : gname(g))).join(', ')} ${d.minutes ? 'for ' + ((TIMES.find((t) => t[0] === d.minutes) || [0, d.minutes + ' minutes'])[1]) : 'forever'}`, unban: (h, d) => `Unbanned ${nm(h)}${d.game && d.game !== '*' ? ' from ' + esc(gname(d.game)) : ''}`, code: (h, d) => `Made the code ${esc(d.code)}`, code_on: (h, d) => `Turned on the code ${esc(d.code)}`, code_off: (h, d) => `Turned off the code ${esc(d.code)}`, code_delete: (h, d) => `Deleted the code ${esc(d.code)}`, news: (h, d) => `News: ${esc(d.txt)}`, news_off: () => 'Took down a news line', flag: (h, d) => `Turned email codes ${d.on ? 'on' : 'off'}`, close: (h, d) => `Closed ${esc(gname(d.game))}`, open: (h, d) => `Opened ${esc(gname(d.game))}`, level: (h, d) => `${d.public === false ? 'Hid' : d.public ? 'Showed' : d.featured ? 'Put first' : 'Changed'} Crown Dash level ${d.level}`, stats: (h, d) => `Changed ${esc(gname(d.game))} numbers of ${nm(h)}` };
const nm = (h) => `<button class="ha-a" data-p="${h.target}">${esc(h.name || 'a player')}</button>`;
const hist = (l) => (l.length ? `<div class="ha-hist">${l.map((h) => `<p><span>${(HT[h.what] || (() => esc(h.what)))(h, h.data || {})}</span><small>${ago(h.at)}</small></p>`).join('')}</div>` : '');
async function vHistory() { const me = mine(); wait(); const r = await call('history', { p_off: 0 }); if (me()) body(`<h1 class="hb-h1">History</h1><p class="ha-m">Everything you did here, newest first.</p>${r.ok ? hist(r.rows) || '<p class="ha-m">Nothing yet.</p>' : `<p class="ha-m">${why(r)}</p>`}`); }

// ---- what the buttons do
const FORMS = {
  async keys(f) { const k = num(f.get('k')); if (!(k > 0)) return say('Write how many keys.', true); const r = await call('gift', { p_to: [P.id], p_all: false, p_keys: k, p_items: [], p_msg: '' }); if (!r.ok) return say(why(r), true); say(`${P.name} got ${big(k)} keys.`); vPlayer(P.id); },
  async name(f) { const r = await call('name', { p_target: P.id, p_name: f.get('n') }); if (!r.ok) return say(why(r), true); say(`The name is ${r.name} now.`); vPlayer(P.id); },
  async ban(f) { const r = await call('ban', { p_target: P.id, p_games: [f.get('g')], p_minutes: +f.get('m'), p_reason: f.get('r') }); if (!r.ok) return say(why(r), true); say(`${P.name} is banned.`); vPlayer(P.id); },
  async give(f) {
    const k = num(f.get('k')), b = $('[data-go]'); if (all && !sure) { sure = true; b.textContent = 'Yes, give it to everybody'; b.classList.add('red'); return; }
    b.disabled = true; const r = await call('gift', { p_to: all ? null : [...who.keys()], p_all: all, p_keys: k, p_items: [...bag.give.values()].map((x) => ({ game: x.game, item: x.id })), p_msg: f.get('m') }); if (!r.ok) { sum(); return say(why(r), true); }
    say(`Done. ${many(r.n, 'player')} got ${[r.keys ? big(r.keys) + ' keys' : '', r.items ? many(r.items, 'item') : ''].filter(Boolean).join(' and ')}.`); bag.give.clear(); who.clear(); all = false; vGive();
  },
  async code(f) { const k = num(f.get('k')), x = num(f.get('x')); if (Number.isNaN(k) || Number.isNaN(x)) return say('That is not a number.', true); const r = await call('code_make', { p_code: f.get('c'), p_keys: k, p_items: [...bag.code.values()].map((i) => ({ game: i.game, item: i.id })), p_max: x, p_hours: +f.get('h') }); if (!r.ok) return say(why(r), true); bag.code.clear(); say(`${r.code} works now.`); vCodes(); },
  async close(f, el) { const shut = !el.classList.contains('off'), r = await call('close', { p_game: el.dataset.g, p_shut: shut, p_msg: f.get('m') || '' }); if (!r.ok) return say(why(r), true); say(`${gname(el.dataset.g)} is ${shut ? 'closed' : 'open again'}.`); vGames(); },
  async news(f) { const r = await call('news', { p_txt: f.get('t'), p_hours: +f.get('h'), p_off: null }); if (!r.ok) return say(r.error === 'empty' ? 'Write something first.' : why(r), true); say('Everybody can see it now.'); vNews(); },
};
async function click(e) {
  const t = (s) => e.target.closest(s); let b;
  if ((b = t('[data-p]'))) { const id = +b.dataset.p, ban = b.hasAttribute('data-toban'); if (t('[data-wl]') && view === 'give') { who.set(id, b.querySelector('b').textContent.replace(/ (you|banned)$/, '')); $('[data-i="wq"]').value = ''; $('[data-wl]').innerHTML = ''; whoT(); return sum(); } const jump = ban || (view === 'bans' && t('[data-wl]')); go('player', id); root.closest('#hub').scrollTop = 0; if (jump) { const w = setInterval(() => { const x = $('#haBan'); if (x) { clearInterval(w); x.scrollIntoView({ block: 'center' }); x.r.focus({ preventScroll: true }); } }, 80); setTimeout(() => clearInterval(w), 6000); } return; }
  if ((b = t('[data-n]'))) { root.closest('#hub').scrollTop = 0; return go(b.dataset.n); }
  if ((b = t('[data-to]'))) { pf = b.dataset.to; pq = ''; return go('players'); }
  if ((b = t('[data-pf]'))) { pf = b.dataset.pf; $$('[data-pf]').forEach((x) => x.classList.toggle('on', x === b)); return loadP(true); }
  if (t('[data-more]')) return loadP();
  if ((b = t('[data-q]'))) { b.closest('form').k.value = n0(+b.dataset.q); return; }
  if (t('[data-giveto]')) { who.clear(); who.set(P.id, P.name); all = false; return go('give'); }
  if ((b = t('[data-setk]'))) { const v = b.closest('form').k.value; if (!v.trim() || Number.isNaN(num(v))) return say('Write how many keys.', true); const r = await call('keys', { p_target: P.id, p_keys: num(v) }); if (!r.ok) return say(why(r), true); say(`${P.name} has ${big(r.keys)} keys now.`); return vPlayer(P.id); }
  if (t('[data-noname]')) { const r = await call('name', { p_target: P.id, p_name: '' }); if (!r.ok) return say(why(r), true); say(`The name is ${r.name} now.`); return vPlayer(P.id); }
  if ((b = t('[data-un]'))) { b.disabled = true; const r = await call('unban', { p_target: +b.dataset.id, p_game: b.dataset.un }); if (!r.ok) { b.disabled = false; return say(why(r), true); } say('Unbanned.'); return view === 'player' ? vPlayer(P.id) : vBans(); }
  if ((b = t('[data-take]'))) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Take away?'; b.classList.add('sure'); return; } b.disabled = true; const r = await call('take', { p_target: P.id, p_game: b.dataset.tg, p_item: b.dataset.take }); if (!r.ok) return say(why(r), true); say(`${thing(b.dataset.tg, b.dataset.take)} is taken away.`); b.parentElement.remove(); return; }
  if ((b = t('[data-ed]'))) { const g = b.dataset.ed, s = P.games.find((x) => x.game === g) || {}, row = b.parentElement; row.classList.add('ed'); row.innerHTML = `<span>${esc(gname(g))}</span>${[['games', s.games], ['wins', s.wins], ['best', s.best]].map(([k, v]) => `<input class="ha-t" data-v="${k}" inputmode="numeric" aria-label="${k}" value="${v ?? 0}">`).join('')}<button data-sv="${g}">Save</button>`; return; }
  if ((b = t('[data-sv]'))) { const v = (k) => num(b.parentElement.querySelector(`[data-v="${k}"]`).value), a = { p_games: v('games'), p_wins: v('wins'), p_best: v('best') }; if (Object.values(a).some((x) => Number.isNaN(x) || x > 2e9)) return say('That is not a number.', true); const r = await call('set', { p_target: P.id, p_game: b.dataset.sv, ...a }); if (!r.ok) return say(why(r), true); say('Saved.'); return vPlayer(P.id); }
  if ((b = t('[data-off]'))) { who.delete(+b.dataset.off); whoT(); return sum(); }
  if ((b = t('[data-drop]'))) { bag[b.dataset.b].delete(b.dataset.drop); bags(b.dataset.b); $$('.ha-it.on').forEach((x) => x.classList.toggle('on', bag[$('[data-pick]').dataset.pick].has(pk.g + ':' + x.dataset.it))); return; }
  if ((b = t('[data-pg]'))) { pk.g = b.dataset.pg; pk.k = ''; pk.n = 48; $$('[data-pg]').forEach((x) => x.classList.toggle('on', x === b)); return shelf(); }
  if (t('[data-pmore]')) { pk.n += 96; return shelf(); }
  if ((b = t('[data-it]'))) { const w = $('[data-pick]').dataset.pick, k = pk.g + ':' + b.dataset.it, m = bag[w]; if (m.has(k)) m.delete(k); else m.set(k, { game: pk.g, id: b.dataset.it, name: thing(pk.g, b.dataset.it) }); b.classList.toggle('on', m.has(k)); return bags(w); }
  if ((b = t('[data-rnd]'))) { b.closest('form').c.value = rnd(); return; }
  if ((b = t('[data-cp]'))) { try { await navigator.clipboard.writeText(b.dataset.cp); say(`${b.dataset.cp} is copied.`); } catch { say(b.dataset.cp); } return; }
  if ((b = t('[data-cs]'))) { if (b.dataset.cs === 'delete' && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Really delete?'; return; } b.disabled = true; const r = await call('code_set', { p_code: b.dataset.c, p_do: b.dataset.cs }); if (!r.ok) say(why(r), true); return loadC(); }
  if ((b = t('[data-done]'))) { b.disabled = true; await Net.call('rv_admin_report_done', { p_rid: +b.dataset.done }); return vReports(); }
  if ((b = t('[data-lv]'))) { b.disabled = true; const r = await call('level', { p_level: +b.dataset.lv, p_public: b.dataset.pu ? b.dataset.pu === 'true' : null, p_featured: b.dataset.fe ? b.dataset.fe === 'true' : null }); if (!r.ok) say(why(r), true); return loadL(); }
  if ((b = t('[data-em]'))) { b.disabled = true; const r = await call('flag', { p_key: 'email_login', p_on: b.dataset.em === 'true' }); if (!r.ok) say(why(r), true); return vSign(); }
  if ((b = t('[data-pw]'))) { const [g, k] = b.dataset.pw.split(':'), s = read(g); s[k] = !s[k]; write(g, s); return pwDraw(); }
  if ((b = t('[data-pall]'))) { const k = b.dataset.pall, on = !allOn(k); for (const g of PG) { const l = keysOf(g.id, k); if (!l.length) continue; const s = read(g.id); for (const id of l) s[id] = on; write(g.id, s); } say(on ? 'On in every game. Open one in this tab.' : 'Off in every game.'); return pwDraw(); }
  if (t('[data-poff]')) { for (const g of PG) write(g.id, {}); say('Every power is off.'); return pwDraw(); }
  if ((b = t('[data-nx]'))) { b.disabled = true; const r = await call('news', { p_txt: null, p_hours: null, p_off: +b.dataset.nx }); if (!r.ok) say(why(r), true); return vNews(); }
}
let it = 0;
function input(e) {
  const i = e.target.dataset.i, v = e.target.value; if (!i) return;
  if (i === 'all') { all = e.target.checked; $('[data-who]').hidden = all; return sum(); }
  if (i === 'old') { old = e.target.checked; return vReports(); }
  if (i === 'sum') return sum();
  if (i === 'pk') { pk.k = v; pk.n = 48; return shelf(); }
  clearTimeout(it); it = setTimeout(async () => {
    if (i === 'pq') { pq = v; loadP(true); } else if (i === 'pks') { pk.q = v; pk.n = 48; shelf(); } else if (i === 'lq') { lq = v; loadL(); }
    else if (i === 'wq' || i === 'bq') { const el = $('[data-wl]'); if (!v.trim()) { el.innerHTML = ''; return; } const me = mine(), r = await call('list', { p_q: v, p_filter: 'all', p_off: 0 }); if (me() && e.target.value === v) el.innerHTML = r.ok ? r.rows.filter((p) => i === 'wq' || !p.owner).slice(0, 8).map((p) => prowH(p)).join('') || '<p class="ha-m">No player with that name.</p>' : `<p class="ha-m">${why(r)}</p>`; }
  }, 260);
}
