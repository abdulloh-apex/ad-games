// FRIENDS tab: search players, friend requests, online status, parties with invites and chat.
import { Net } from './net.js';
import { filterText, isMuted, rememberChat, openReport } from './safety.js';
import { Online } from './online.js';
import { Sound } from './audio.js';
import { nameHTML } from './badge.js';
import { openGift } from './shop.js';
import { initDM, openDM, unreadOf, unreadAll } from './dm.js';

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

async function loadFriends() {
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
    const status = f.state === 'incoming' ? 'wants to be friends' : f.state === 'sent' ? 'request sent' : f.online ? (f.room ? 'in a party' : f.status === 'match' ? 'in a match' : 'online') : 'offline';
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

function renderParty(p) {
  $('partyNone').classList.toggle('hidden', !!p);
  $('partyIn').classList.toggle('hidden', !p);
  if (!p) return;
  $('partyCodeShow').textContent = p.code;
  const list = $('partyMembers');
  list.innerHTML = '';
  for (const [id, m] of p.members) {
    const row = document.createElement('div');
    row.className = 'fr-row';
    row.innerHTML = `<i class="dot on"></i><span class="nm">${nameHTML(m.name, m.verified, m.owner)}${id === p.host ? ' <small class="host">HOST</small>' : ''}${id === Online.myId ? ' <small>(you)</small>' : ''}</span>`;
    list.appendChild(row);
  }
  const host = Online.isHost;
  $('partyStart').classList.toggle('hidden', !host);
  $('partyWait').classList.toggle('hidden', host);
  $('partyStart').disabled = p.members.size < 2;
  $('partyStart').textContent = p.members.size < 2 ? 'WAITING FOR FRIENDS...' : `START MATCH (${p.members.size} PLAYERS)`;
}

export function initFriends(c) {
  ctx = c;
  initDM({ inMatch: ctx.inMatch, gameLine: gameDmLine, toast: (n, t, cb) => toast(`<b>${esc(n)}:</b> ${esc(t)}`, 'REPLY', cb), changed: () => { dot(); if (ctx.tab() === 'friends') loadFriends(); } });
  $('friendSearch').addEventListener('input', () => { clearTimeout(searchT); searchT = setTimeout(search, 300); });
  $('partyCreate').onclick = async () => {
    Sound.unlock();
    $('partyMsg').className = ''; $('partyMsg').textContent = 'Creating party...';
    const r = await Online.create(ctx.meta());
    $('partyMsg').className = r.ok ? 'ok' : 'err';
    $('partyMsg').textContent = r.ok ? 'Party created. Invite your friends!' : r.msg;
    loadFriends();
  };
  $('partyJoin').onclick = () => joinParty($('partyCode').value);
  $('partyCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') joinParty($('partyCode').value); });
  $('partyLeave').onclick = async () => { await Online.leave(); $('partyMsg').textContent = ''; loadFriends(); };
  $('partyCopy').onclick = () => { try { navigator.clipboard.writeText(Online.party.code); $('partyMsg').className = 'ok'; $('partyMsg').textContent = 'Code copied!'; } catch {} };
  $('partyStart').onclick = () => {
    const p = Online.party;
    if (!p || !Online.isHost || p.members.size < 2) return;
    const ids = [...p.members.entries()].sort((a, b) => a[1].t - b[1].t).map(([id]) => id).slice(0, 6);
    const teams = {};
    ids.forEach((id, i) => (teams[id] = i % 2 ? 'B' : 'A'));
    const msg = { map: ctx.mapId(), teams, seed: (Math.random() * 1e9) | 0 };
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
  Online.on('party', (p) => { renderParty(p); });
  Online.on('invite', (inv) => {
    Sound.play('beep', 0.6);
    toast(`<b>${esc(inv.name)}</b> invited you to their party`, 'JOIN', () => joinParty(inv.code));
  });
  Online.on('msg', (m) => { if (m.t === 'chat') addPartyChat(m.n, m.x, false, m.i); });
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
