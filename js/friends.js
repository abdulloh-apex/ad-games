// FRIENDS tab: search players, friend requests, online status, parties with invites and chat.
import { Net } from './net.js';
import { filterText, isMuted, rememberChat, openReport } from './safety.js';
import { Online } from './online.js';
import { Sound } from './audio.js';
import { nameHTML } from './badge.js';
import { openGift } from './shop.js';
import { initDM, openDM, openGroup, unreadOf, unreadAll, myGroups, grpUnreadOf } from './dm.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let ctx = null; // { meta(), onStart(msg), toast(text, btn, cb) }
let friendsCache = [];
export const myFriends = () => friendsCache.filter((f) => f.state === 'friends');
const dot = () => $('frDot').classList.toggle('hidden', !friendsCache.some((f) => f.state === 'incoming') && !unreadAll());

function toast(html, btnLabel, cb) {
  const t = $('toast');
  t.innerHTML = `<span>${html}</span>${btnLabel ? `<button class="btn small">${btnLabel}</button>` : ''}<button class="x">✕</button>`;
  t.classList.remove('hidden');
  if (btnLabel) t.querySelector('.btn').onclick = () => { t.classList.add('hidden'); cb(); };
  t.querySelector('.x').onclick = () => t.classList.add('hidden');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.add('hidden'), 12000);
}

// group chats: friends only (the server checks), up to 12 people
function renderGroups() {
  const box = $('grpList'), gs = myGroups();
  if (!gs.length) { box.innerHTML = '<div class="muted">No group chats yet. Make one with your friends!</div>'; return; }
  box.innerHTML = '';
  for (const g of gs) {
    const row = document.createElement('div'), n = grpUnreadOf(g.id);
    row.className = 'fr-row';
    row.innerHTML = `<i class="dot on"></i><span class="nm"></span><span class="acts"></span>`;
    row.querySelector('.nm').innerHTML = `${esc(g.name)}<small>${(g.members || []).length} people: ${esc((g.members || []).map((m) => m.name).slice(0, 4).join(', '))}${(g.members || []).length > 4 ? '...' : ''}</small>`;
    const acts = row.querySelector('.acts');
    const b1 = document.createElement('button'); b1.className = 'btn small ' + (n ? 'has-new' : ''); b1.textContent = n ? `💬 ${n}` : '💬 CHAT'; b1.onclick = () => { Sound.play('click', 0.6); openGroup(g); };
    const b2 = document.createElement('button'); b2.className = 'btn small ghost'; b2.textContent = 'LEAVE'; b2.onclick = async () => { if (confirm(`Leave ${g.name}?`)) { await Net.grpLeave(g.id); await window.rvGroupsRefresh?.(); renderGroups(); } };
    acts.append(b1, b2); box.appendChild(row);
  }
}
function groupMaker() {
  const fr = myFriends(), pick = $('grpPick');
  $('grpErr').textContent = '';
  if (!fr.length) { pick.innerHTML = '<div class="muted">Add friends first. Group chats are only for friends.</div>'; }
  else { pick.innerHTML = ''; for (const f of fr) { const l = document.createElement('label'); l.innerHTML = `<input type="checkbox" value="${f.id}"> `; l.append(f.name); pick.appendChild(l); } }
  $('grpMake').classList.remove('hidden');
}
async function loadFriends() {
  window.rvGroupsRefresh?.().then(renderGroups);
  const r = await Net.friends();
  const box = $('friendList');
  if (!r || !r.ok) { box.innerHTML = '<div class="muted">Friends are offline right now.</div>'; return; }
  friendsCache = r.rows;
  dot();
  if (!r.rows.length) { box.innerHTML = '<div class="muted">No friends yet. Search for a name above to add someone.</div>'; return; }
  box.innerHTML = '';
  for (const f of r.rows) {
    const row = document.createElement('div');
    row.className = 'fr-row';
    const status = f.state === 'incoming' ? 'wants to be friends' : f.state === 'sent' ? 'request sent' : f.online ? (f.room ? 'in a private server' : f.status === 'match' ? 'in a match' : 'online') : 'offline';
    row.innerHTML = `<i class="dot ${f.online && f.state === 'friends' ? 'on' : ''}"></i><span class="nm pname" data-pid="${f.id}">${nameHTML(f.name, f.verified, f.owner)}<small>${status}</small></span><span class="acts"></span>`;
    const acts = row.querySelector('.acts');
    const btn = (label, cls, fn) => { const b = document.createElement('button'); b.className = 'btn small ' + cls; b.textContent = label; b.onclick = fn; acts.appendChild(b); };
    if (f.state === 'incoming') {
      btn('ACCEPT', '', async () => { await Net.friendAdd(f.id); Sound.play('buy', 0.5); loadFriends(); });
      btn('✕', 'ghost', async () => { await Net.friendRemove(f.id); loadFriends(); });
    } else if (f.state === 'friends') {
      const n = unreadOf(f.id);
      btn(n ? `💬 ${n}` : '💬 CHAT', n ? 'has-new' : '', () => { Sound.play('click', 0.6); openDM(f); });
      btn('🎁 GIFT', '', () => { Sound.play('click', 0.6); openGift(f); });
      if (Online.party && f.online) btn('INVITE', '', async () => { await Online.invite(f.id); $('partyMsg').className = 'ok'; $('partyMsg').textContent = `Invite sent to ${f.name}.`; });
      if (f.room && (!Online.party || Online.party.code !== f.room)) btn('JOIN', '', () => joinParty(f.room));
      btn('✕', 'ghost', async () => { if (confirm(`Remove ${f.name} from friends?`)) { await Net.friendRemove(f.id); loadFriends(); } });
    } else btn('CANCEL', 'ghost', async () => { await Net.friendRemove(f.id); loadFriends(); });
    box.appendChild(row);
  }
}

let searchT = 0;
async function search() {
  const q = $('friendSearch').value.trim();
  const box = $('searchResults');
  if (q.length < 2) { box.innerHTML = ''; return; }
  const r = await Net.search(q);
  if (!r || !r.ok) { box.innerHTML = '<div class="muted">Search is offline.</div>'; return; }
  if (!r.rows.length) { box.innerHTML = '<div class="muted">No players found.</div>'; return; }
  box.innerHTML = '';
  for (const p of r.rows) {
    const known = friendsCache.find((f) => f.id === p.id);
    const row = document.createElement('div');
    row.className = 'fr-row';
    row.innerHTML = `<i class="dot ${p.online ? 'on' : ''}"></i><span class="nm pname" data-pid="${p.id}">${nameHTML(p.name, p.verified, p.owner)}</span><span class="acts"></span>`;
    const b = document.createElement('button');
    b.className = 'btn small';
    b.textContent = known ? (known.state === 'friends' ? 'FRIENDS' : known.state === 'sent' ? 'SENT' : 'ACCEPT') : 'ADD';
    b.disabled = known && known.state !== 'incoming';
    b.onclick = async () => {
      const res = await Net.friendAdd(p.id);
      b.textContent = res && res.ok ? (res.state === 'friends' ? 'FRIENDS' : 'SENT') : 'ERROR';
      b.disabled = true;
      Sound.play('click', 0.6);
      loadFriends();
    };
    row.querySelector('.acts').appendChild(b);
    box.appendChild(row);
  }
}

async function joinParty(code) {
  $('partyMsg').className = ''; $('partyMsg').textContent = 'Joining...';
  const r = await Online.join(code, ctx.meta());
  $('partyMsg').className = r.ok ? 'ok' : 'err';
  $('partyMsg').textContent = r.ok ? 'Joined the party!' : r.msg;
  if (r.ok) {
    ctx.showTab('friends');
    setTimeout(() => {
      const p = Online.party;
      if (p && p.members.size > 6 && [...p.members.values()].sort((a, b) => a.t - b.t).findIndex((m) => m.t === p.joined) >= 6) {
        Online.leave(); $('partyMsg').className = 'err'; $('partyMsg').textContent = 'That party is full (6 players max).';
      }
    }, 2000);
  }
}

// a friend's message shown in the match chat
export function gameDmLine(f, text, mine) {
  const log = $('gameChatLog'), el = document.createElement('div');
  el.className = 'cm dm';
  el.innerHTML = `<b>${mine ? 'To' : 'From'} ${esc(f.name)}:</b> ${esc(text)}`;
  log.appendChild(el);
  while (log.children.length > 40) log.firstChild.remove();
  log.scrollTop = log.scrollHeight;
}
export function addPartyChat(name, text, sys = false, from = 0, only = null) {
  if (!sys && from && isMuted(from)) return;
  if (!sys) { text = filterText(text); name = filterText(name); rememberChat(from, name, text); }
  for (const id of only ? [only] : ['partyChat', 'gameChatLog']) {
    const log = $(id);
    if (!log) continue;
    const el = document.createElement('div');
    el.className = 'cm' + (sys ? ' sys' : '');
    el.innerHTML = sys ? esc(text) : `<b class="${from && (!Net.me || from !== Net.me.id) ? 'cm-who' : ''}" title="Mute or report">${esc(name)}:</b> ${esc(text)}`;
    const who = el.querySelector('.cm-who');
    if (who) who.onclick = () => openReport(from, name);
    log.appendChild(el);
    while (log.children.length > 40) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
    if (id === 'gameChatLog') { el.dataset.t = Date.now(); }
  }
}

// private server settings: the host keeps them and sends them to everyone in the server
function psCfg(p) {
  if (!p.cfg) p.cfg = { map: ctx.mapId(), win: 5, mode: 'auto', teams: {}, fmt: 'free', bots: 0 };
  return p.cfg;
}
// party modes: 1v1 ... 3v3v3. 'free' = any size, two teams
const FMTS = ['free', '1v1', '2v2', '3v3', '1v1v1', '2v2v2', '3v3v3'];
const fmtSlots = (f) => (f && f !== 'free' ? f.split('v').map(Number) : null);
const TCOL = { A: ['blue', 'BLUE'], B: ['red', 'RED'], C: ['purple', 'PURPLE'] };
// who goes on which team: players first (host picks or round robin), then bots fill the gaps
function psAssign(p, cfg) {
  const slots = fmtSlots(cfg.fmt), T = slots && slots.length === 3 ? ['A', 'B', 'C'] : ['A', 'B'];
  const cap = (t) => (slots ? slots[T.indexOf(t)] : 99);
  const ids = [...p.members.entries()].sort((a, b) => a[1].t - b[1].t).map(([id]) => id).slice(0, 9);
  const cnt = { A: 0, B: 0, C: 0 }, teams = {};
  const smallest = () => T.filter((t) => cnt[t] < cap(t)).sort((a, b) => cnt[a] - cnt[b] || T.indexOf(a) - T.indexOf(b))[0];
  if (slots && ids.length > slots.reduce((a, b) => a + b, 0)) return { err: `Too many players for ${cfg.fmt}.`, teams, bots: [], T };
  for (const id of ids) {
    const want = cfg.mode === 'pick' ? cfg.teams[id] : null;
    const t = want && T.includes(want) && cnt[want] < cap(want) ? want : smallest();
    teams[id] = t; cnt[t]++;
  }
  const free = slots ? slots.reduce((a, b) => a + b, 0) - ids.length : 9 - ids.length;
  const bots = [];
  for (let i = 0; i < Math.min(cfg.bots | 0, free); i++) { const t = smallest(); if (!t) break; bots.push(t); cnt[t]++; }
  const err = T.some((t) => !cnt[t]) ? 'Every team needs at least one player or bot.' : slots && T.some((t) => cnt[t] < cap(t)) ? `Need ${slots.reduce((a, b) => a + b, 0) - ids.length - bots.length} more for ${cfg.fmt}. Press FILL.` : '';
  return { err, teams, bots, T };
}
function psSend() {
  const p = Online.party;
  if (!p || !Online.isHost) return;
  Online.send('cfg', { c: p.cfg });
  renderParty(p);
}
function renderParty(p) {
  $('partyNone').classList.toggle('hidden', !!p);
  $('partyIn').classList.toggle('hidden', !p);
  if (!p) return;
  $('partyCodeShow').textContent = p.code;
  const host = Online.isHost, cfg = psCfg(p);
  if (host && !p.cfgSent) { p.cfgSent = true; Online.send('cfg', { c: cfg }); }
  const sel = $('psMap');
  if (sel.options.length === 0) for (const [id, n] of ctx.maps()) sel.add(new Option(n, id));
  sel.value = cfg.map; sel.disabled = !host;
  for (const b of $('psWin').children) { b.classList.toggle('on', +b.dataset.w === cfg.win); b.disabled = !host; }
  for (const b of $('psTeams').children) { b.classList.toggle('on', b.dataset.t === cfg.mode); b.disabled = !host; }
  for (const b of $('psFmt').children) { b.classList.toggle('on', b.dataset.f === cfg.fmt); b.disabled = !host; }
  for (const b of $('psBots').querySelectorAll('button')) b.disabled = !host;
  const as = psAssign(p, cfg);
  $('psBotN').textContent = as.bots.length;
  $('psNote').textContent = host ? 'You are the host. Invite friends from the list.' : 'The host picks the map and teams.';
  const list = $('partyMembers');
  list.innerHTML = '';
  let i = 0;
  for (const [id, m] of [...p.members.entries()].sort((a, b) => a[1].t - b[1].t)) {
    const tm = as.teams[id]; i++;
    const row = document.createElement('div');
    row.className = 'fr-row';
    row.innerHTML = `<i class="dot on"></i><span class="nm">${nameHTML(m.name, m.verified, m.owner)}${id === p.host ? ' <small class="host">HOST</small>' : ''}${id === Online.myId ? ' <small>(you)</small>' : ''}</span>`;
    if (tm) {
      const b = document.createElement('button');
      b.className = 'btn small ps-team ' + TCOL[tm][0];
      b.textContent = TCOL[tm][1];
      b.disabled = !host;
      b.onclick = () => { cfg.mode = 'pick'; cfg.teams[id] = as.T[(as.T.indexOf(tm) + 1) % as.T.length]; psSend(); };
      row.appendChild(b);
    }
    list.appendChild(row);
  }
  as.bots.forEach((tm, k) => {
    const row = document.createElement('div');
    row.className = 'fr-row bot-row';
    row.innerHTML = `<i class="dot"></i><span class="nm">🤖 Bot ${k + 1}</span><span class="btn small ps-team ${TCOL[tm][0]}">${TCOL[tm][1]}</span>`;
    list.appendChild(row);
  });
  const total = p.members.size + as.bots.length;
  $('partyStart').classList.toggle('hidden', !host);
  $('partyWait').classList.toggle('hidden', host);
  $('partyStart').disabled = total < 2 || !!as.err;
  $('partyStart').textContent = total < 2 ? 'ADD A BOT OR INVITE A FRIEND' : as.err ? as.err.toUpperCase() : `START ${cfg.fmt === 'free' ? 'MATCH' : cfg.fmt.toUpperCase()} (${p.members.size} PLAYERS${as.bots.length ? ` + ${as.bots.length} BOTS` : ''})`;
}

export function initFriends(c) {
  ctx = c;
  initDM({ inMatch: ctx.inMatch, gameLine: gameDmLine, toast: (n, t, cb) => toast(`<b>${esc(n)}:</b> ${esc(t)}`, 'REPLY', cb), changed: () => { dot(); if (ctx.tab() === 'friends') loadFriends(); } });
  $('friendSearch').addEventListener('input', () => { clearTimeout(searchT); searchT = setTimeout(search, 300); });
  $('grpNew').onclick = groupMaker;
  $('grpCancel').onclick = () => $('grpMake').classList.add('hidden');
  $('grpCreate').onclick = async () => {
    const ids = [...$('grpPick').querySelectorAll('input:checked')].map((x) => +x.value);
    if (!ids.length) { $('grpErr').textContent = 'Pick at least one friend.'; return; }
    $('grpCreate').disabled = true;
    const r = await Net.grpCreate(filterText($('grpName').value.trim()).slice(0, 24), ids.slice(0, 11));
    $('grpCreate').disabled = false;
    if (!r || !r.ok) { $('grpErr').textContent = { many: 'You are in too many groups.', fast: 'You made a lot of groups today. Try tomorrow.', friends: 'Pick friends only.', banned: 'You cannot make groups right now.' }[r && r.error] || 'Could not make the group. Check your internet.'; return; }
    $('grpMake').classList.add('hidden'); $('grpName').value = '';
    await window.rvGroupsRefresh?.(); renderGroups();
    const g = myGroups().find((x) => x.id === r.id); if (g) openGroup(g);
  };
  $('partyCreate').onclick = async () => {
    Sound.unlock();
    $('partyMsg').className = ''; $('partyMsg').textContent = 'Creating server...';
    const r = await Online.create(ctx.meta());
    $('partyMsg').className = r.ok ? 'ok' : 'err';
    $('partyMsg').textContent = r.ok ? 'Server created. Invite your friends!' : r.msg;
    loadFriends();
  };
  $('partyJoin').onclick = () => joinParty($('partyCode').value);
  $('partyCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') joinParty($('partyCode').value); });
  $('partyLeave').onclick = async () => { await Online.leave(); $('partyMsg').textContent = ''; loadFriends(); };
  $('partyCopy').onclick = () => { try { navigator.clipboard.writeText(Online.party.code); $('partyMsg').className = 'ok'; $('partyMsg').textContent = 'Code copied!'; } catch {} };
  $('partyStart').onclick = () => {
    const p = Online.party;
    if (!p || !Online.isHost) return;
    const cfg = psCfg(p), as = psAssign(p, cfg);
    if (as.err || p.members.size + as.bots.length < 2) { $('partyMsg').className = 'err'; $('partyMsg').textContent = as.err || 'Add a bot or invite a friend.'; return; }
    const teams = { ...as.teams }, bots = {};
    ctx.partyBots(as.bots.length).forEach((b, k) => { teams[-(k + 1)] = as.bots[k]; bots[-(k + 1)] = b; });
    const msg = { map: cfg.map, win: cfg.win, teams, bots, fmt: cfg.fmt, seed: (Math.random() * 1e9) | 0 };
    Online.send('start', msg);
    ctx.onStart(msg);
  };
  const sendChat = (input) => {
    const v = input.value.trim().slice(0, 120);
    if (!v || !Online.party) return;
    Online.send('chat', { n: Net.me.name, x: filterText(v) });
    addPartyChat(Net.me.name, v, false, Net.me.id);
    input.value = '';
  };
  $('partyChatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') sendChat(e.target); });
  $('partyChatSend').onclick = () => sendChat($('partyChatInput'));
  Online.on('party', (p) => { if (p && Online.isHost) p.cfgSent = false; renderParty(p); });
  $('psMap').onchange = (e) => { const p = Online.party; if (p) { psCfg(p).map = e.target.value; psSend(); } };
  $('psWin').onclick = (e) => { const w = +e.target.dataset.w, p = Online.party; if (p && w) { psCfg(p).win = w; psSend(); } };
  $('psTeams').onclick = (e) => { const t = e.target.dataset.t, p = Online.party; if (p && t) { psCfg(p).mode = t; psSend(); } };
  $('psFmt').onclick = (e) => { const f = e.target.dataset.f, p = Online.party; if (p && FMTS.includes(f)) { psCfg(p).fmt = f; psSend(); } };
  const botSet = (fn) => { const p = Online.party; if (!p) return; const c = psCfg(p); c.bots = Math.max(0, Math.min(8, fn(c, p))); psSend(); };
  $('psBotAdd').onclick = () => botSet((c) => psAssign(Online.party, c).bots.length + 1);
  $('psBotSub').onclick = () => botSet((c) => psAssign(Online.party, c).bots.length - 1);
  $('psBotFill').onclick = () => botSet((c, p) => { const s = fmtSlots(c.fmt); return s ? s.reduce((a, b) => a + b, 0) - p.members.size : Math.max(1, 2 - p.members.size); });
  $('psOpen').onclick = () => { ctx.showTab('friends'); setTimeout(() => $('psHead').scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); };
  Online.on('invite', (inv) => {
    Sound.play('beep', 0.6);
    toast(`<b>${esc(inv.name)}</b> invited you to their private server`, 'JOIN', () => joinParty(inv.code));
  });
  Online.on('msg', (m) => {
    if (m.t === 'chat') addPartyChat(m.n, m.x, false, m.i);
    const p = Online.party;
    // only take settings from the host
    if (m.t === 'cfg' && p && m.i === p.host && m.c && typeof m.c === 'object' && !Online.isHost) {
      const c = m.c;
      p.cfg = { map: String(c.map || ''), win: [3, 5, 7].includes(c.win) ? c.win : 5, mode: c.mode === 'pick' ? 'pick' : 'auto', teams: c.teams && typeof c.teams === 'object' ? c.teams : {}, fmt: FMTS.includes(c.fmt) ? c.fmt : 'free', bots: Math.max(0, Math.min(8, c.bots | 0)) };
      renderParty(p);
    }
  });
  // presence heartbeat + refresh friends
  const beat = () => {
    if (!Net.me) return;
    Net.ping(ctx.inMatch() ? 'match' : Online.party ? 'party' : 'menu', Online.party ? Online.party.code : null);
    if (Online.party && !ctx.inMatch()) Online.updateMeta(ctx.meta());
    if (ctx.tab() !== 'friends' && !ctx.inMatch()) loadFriends();
  };
  setInterval(beat, 30000);
  setInterval(() => { if (ctx.tab() === 'friends') loadFriends(); }, 15000);
  setTimeout(() => { beat(); Online.init(); loadFriends(); }, 1500);
}
export function friendsTabShown() { loadFriends(); renderParty(Online.party); if (Online.party) Online.updateMeta(ctx.meta()); }
