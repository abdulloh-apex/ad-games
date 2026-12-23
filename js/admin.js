// Owner-only admin tab: everyone who plays, where they play from, their stats, and ban / suspend / unban.
// Every call is checked on the server (rv_is_admin), so nobody else can use it.
import { RANKS, rankInfo, rankBadge, lvlStar } from './rank.js';
import { Net } from './net.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let players = [], filter = 'all', timer = null, wired = false, view = 'players', reports = [], showDone = false;

const flag = (cc) => (cc && /^[A-Z]{2}$/.test(cc) ? String.fromCodePoint(...[...cc].map((c) => 127397 + c.charCodeAt(0))) : '🌐');
function ago(t) {
  if (!t) return 'never';
  const s = (Date.now() - new Date(t).getTime()) / 1000;
  return s < 60 ? 'just now' : s < 3600 ? Math.floor(s / 60) + ' min ago' : s < 86400 ? Math.floor(s / 3600) + ' h ago' : Math.floor(s / 86400) + ' days ago';
}
function banLeft(u) {
  if (!u) return '';
  if (u === 'infinity' || new Date(u).getFullYear() > 9000) return 'forever';
  const s = (new Date(u).getTime() - Date.now()) / 1000;
  return s < 3600 ? Math.ceil(s / 60) + ' min left' : s < 86400 ? Math.ceil(s / 3600) + ' h left' : Math.ceil(s / 86400) + ' days left';
}
const statusTxt = (p) => (!p.online ? `⚪ Offline · seen ${ago(p.last_seen)}` : p.status === 'match' ? '🟢 Playing a match' : p.status === 'party' ? `🟢 In party ${esc(p.room || '')}` : '🟢 In the menu');

async function loadReports() {
  const r = await Net.call('rv_admin_reports', { p_all: showDone });
  if (!r || !r.ok) return;
  reports = r.reports || [];
  $('admRepN').textContent = r.open ? r.open : '';
  if (view === 'reports') renderReports();
}
// reports from players: YOU decide what happens (nothing is banned automatically)
function renderReports() {
  const box = $('admList');
  box.innerHTML = `<div class="adm-rhead"><label class="set check"><input type="checkbox" id="admShowDone" ${showDone ? 'checked' : ''}> Show finished reports too</label></div>`;
  $('admShowDone').onchange = (e) => { showDone = e.target.checked; loadReports(); };
  if (!reports.length) { box.insertAdjacentHTML('beforeend', '<div class="adm-empty">No reports right now. 🎉</div>'); return; }
  for (const r of reports) {
    const row = document.createElement('div');
    row.className = 'adm-row rep' + (r.handled ? ' done' : '');
    row.innerHTML = `
      <div class="adm-top"><span class="adm-flag">🚩</span>
        <div class="adm-nm"><b>${esc(r.target_name)}</b> <small>#${r.target} · reported for <b class="rr">${esc(r.reason)}</b> · ${ago(r.created_at)} · by ${esc(r.reporter_name)} (#${r.reporter})</small></div>
        <span class="adm-st">${r.target_reports} report${r.target_reports > 1 ? 's' : ''} in 14 days</span></div>
      ${r.details ? `<div class="rep-d">"${esc(r.details)}"</div>` : ''}
      ${r.chat ? `<pre class="rep-chat">${esc(r.chat)}</pre>` : ''}
      ${r.target_banned ? `<div class="adm-ban">⛔ Already banned · ${banLeft(r.target_banned)}</div>` : ''}
      <div class="adm-act">${r.target_banned ? '<button class="btn small green" data-a="unban">UNBAN</button>' : `<textarea class="txt adm-rs" maxlength="2000" rows="3" placeholder="Why are you banning them? Write as much as you want (players see this).">${esc(r.reason)}</textarea>
        <button class="btn small" data-m="60">SUSPEND 1H</button><button class="btn small" data-m="1440">1 DAY</button><button class="btn small" data-m="10080">7 DAYS</button><button class="btn small red" data-m="0">BAN FOREVER</button>`}
        ${r.handled ? '' : '<button class="btn small ghost" data-a="done">✓ DONE (do nothing)</button>'}</div>`;
    row.querySelectorAll('button[data-m]').forEach((b) => (b.onclick = async () => {
      b.disabled = true;
      const x = await Net.call('rv_admin_ban_v2', { p_target: r.target, p_minutes: +b.dataset.m, p_reason: row.querySelector('.adm-rs').value });
      if (x && x.ok) { await Net.call('rv_admin_report_done', { p_rid: r.id }); loadReports(); } else b.disabled = false;
    }));
    const ub = row.querySelector('button[data-a="unban"]');
    if (ub) ub.onclick = async () => { await Net.call('rv_admin_unban', { p_target: r.target }); loadReports(); };
    const dn = row.querySelector('button[data-a="done"]');
    if (dn) dn.onclick = async () => { dn.disabled = true; await Net.call('rv_admin_report_done', { p_rid: r.id }); loadReports(); };
    box.appendChild(row);
  }
}
// live matches: who is playing with whom, and a button to watch each player invisibly
const canWatch = (p) => p.online && p.status === 'match' && p.room && !(Net.me && p.id === Net.me.id);
function watch(p) { window.dispatchEvent(new CustomEvent('rv-spectate', { detail: { room: p.room, id: p.id, name: p.name } })); }
window.addEventListener('rv-spec-msg', (e) => { const m = $('admSpecMsg'); if (m) m.textContent = e.detail; });
function liveBox() {
  const rooms = new Map();
  for (const p of players) if (canWatch(p)) { if (!rooms.has(p.room)) rooms.set(p.room, []); rooms.get(p.room).push(p); }
  const on = players.filter((p) => p.online);
  const box = document.createElement('div');
  box.className = 'adm-live';
  box.innerHTML = `<h4>🟢 ONLINE NOW: ${on.length} · ⚔ LIVE MATCHES: ${rooms.size}</h4>` +
    (rooms.size ? '' : '<div class="none">Nobody is in an online match right now. Players fighting bots don\'t show here.</div>') + '<div id="admSpecMsg"></div>';
  for (const [room, ps] of rooms) {
    const lm = document.createElement('div');
    lm.className = 'lm';
    ps.forEach((p, i) => {
      if (i) lm.insertAdjacentHTML('beforeend', ps.length === 2 ? '<span class="vs">VS</span>' : '<span class="vs">·</span>');
      const b = document.createElement('button');
      b.className = 'btn small';
      b.textContent = '👁 ' + p.name;
      b.title = 'Watch ' + p.name + ' (nobody can see you)';
      b.onclick = () => watch(p);
      lm.appendChild(b);
    });
    box.insertBefore(lm, box.querySelector('#admSpecMsg'));
  }
  $('admList').prepend(box);
}
async function load() {
  loadReports();
  if (view === 'reports') return;
  const r = await Net.call('rv_admin_players');
  if (!r || !r.ok) { $('admList').innerHTML = '<div class="adm-empty">Only the owner can see this.</div>'; return; }
  players = r.players || [];
  $('setNames').innerHTML = players.map((p) => `<option value="${esc(p.name)}">`).join('');
  render();
}
function render() {
  const q = ($('admSearch').value || '').trim().toLowerCase();
  const on = players.filter((p) => p.online).length, bn = players.filter((p) => p.banned_until).length;
  const cs = {};
  for (const p of players) if (p.country) { const nm = p.country.split('|')[1] || p.country; cs[nm] = (cs[nm] || 0) + 1; }
  const top = Object.entries(cs).sort((a, b) => b[1] - a[1]).slice(0, 6);
  $('admCount').textContent = `· ${players.length}`;
  $('admStats').innerHTML = `<span><b>${players.length}</b> players</span><span><b class="g">${on}</b> online now</span><span><b class="r">${bn}</b> banned</span>` +
    top.map(([n, c]) => { const p = players.find((x) => x.country && (x.country.split('|')[1] || x.country) === n); return `<span>${flag(p.country.split('|')[0])} ${esc(n)} <b>${c}</b></span>`; }).join('');
  // people who opened the site once, never took a name and never played: kept apart, so this list is only real players
  const guest = (p) => !p.matches && !p.online && !p.is_admin && !p.banned_until && !p.flags && !p.reports && /^player ?\d+$/i.test(p.name), names = players.filter((p) => !guest(p)).length;
  $('admCount').textContent = `· ${names}`; $('admStats').firstChild.innerHTML = `<b>${names}</b> players`; $('admStats').firstChild.insertAdjacentHTML('afterend', `<span><b>${players.length - names}</b> visitors without a name</span>`);
  const list = players.filter((p) => (filter === 'guest' ? guest(p) : filter === 'all' && !q ? !guest(p) : filter === 'online' ? p.online : filter === 'banned' ? !!p.banned_until : filter === 'flagged' ? p.flags > 0 : true) && (!q || String(p.name).toLowerCase().includes(q) || String(p.id).includes(q)));
  if (view !== 'players') return;
  $('admList').innerHTML = list.length ? '' : '<div class="adm-empty">No players here.</div>';
  liveBox();
  for (const p of list) {
    const [cc, cn] = (p.country || '|Unknown').split('|');
    const kd = p.deaths ? (p.kills / p.deaths).toFixed(2) : p.kills;
    const row = document.createElement('div');
    row.className = 'adm-row' + (p.banned_until ? ' banned' : '') + (p.online ? ' on' : '');
    row.innerHTML = `
      <div class="adm-top"><span class="adm-flag" title="${esc(cn)}">${flag(cc)}</span>
        <div class="adm-nm"><b>${esc(p.name)}</b>${p.is_admin ? ' <i class="ownr">OWNER</i>' : ''}<small>#${p.id} · ${esc(cn || 'Unknown')} · ${esc(p.device || 'device unknown')}</small></div>
        <span class="adm-st">${statusTxt(p)}</span></div>
      <div class="adm-grid">
        <span>${lvlStar(p.level)} Level ${p.level}<small>${p.xp} XP</small></span>
        <span>🔑 ${p.keys}<small>keys</small></span>
        <span>🏆 ${p.wins} / ${p.losses}<small>wins / losses</small></span>
        <span>💀 ${p.kills} / ${p.deaths}<small>K/D ${kd}</small></span>
        <span>🎮 ${p.matches}<small>matches</small></span>
        <span>🔥 ${p.best_streak}<small>best streak</small></span>
        <span>🎁 ${p.items}<small>items owned</small></span>
        <span>📅 ${new Date(p.joined).toLocaleDateString()}<small>joined</small></span>
        <span class="adm-rk">${rankBadge(rankInfo(p.rp, p.rank), 26)}<span>${esc(p.rank || 'Bronze I')}<small>${p.rp || 0} ELO</small></span></span>
      </div>
      <button class="btn small adm-edit">✏ CHANGE STATS</button>${canWatch(p) ? ' <button class="btn small adm-watch">👁 SPECTATE</button>' : ''}
      ${p.reports ? `<div class="adm-flag-w">🚩 ${p.reports} player report${p.reports > 1 ? 's' : ''} (last 14 days) — see Reports</div>` : ''}
      ${p.flags ? `<div class="adm-flag-w">⚠ ${p.flags} cheat report${p.flags > 1 ? 's' : ''} (last 14 days)${p.flag_reason ? ' · ' + esc(p.flag_reason) : ''}</div>` : ''}
      ${p.banned_until ? `<div class="adm-ban">⛔ BANNED · ${banLeft(p.banned_until)}${p.ban_reason ? `<div class="adm-why">${esc(p.ban_reason)}</div>` : ''}</div>` : ''}
      ${p.is_admin ? '' : `<div class="adm-act">${p.banned_until ? '<button class="btn small green" data-a="unban">UNBAN</button>' : `
        <textarea class="txt adm-rs" maxlength="2000" rows="3" placeholder="Why are you banning them? Write as much as you want (players see this)."></textarea>
        <button class="btn small" data-m="60">SUSPEND 1H</button><button class="btn small" data-m="1440">1 DAY</button><button class="btn small" data-m="10080">7 DAYS</button>
        <button class="btn small red" data-m="0">BAN FOREVER</button>`}</div>`}`;
    row.querySelectorAll('button[data-m]').forEach((b) => (b.onclick = async () => {
      b.disabled = true;
      const r = await Net.call('rv_admin_ban_v2', { p_target: p.id, p_minutes: +b.dataset.m, p_reason: row.querySelector('.adm-rs').value });
      if (r && r.ok) { p.banned_until = r.banned_until; p.ban_reason = row.querySelector('.adm-rs').value; render(); } else b.disabled = false;
    }));
    const wb = row.querySelector('.adm-watch');
    if (wb) wb.onclick = () => watch(p);
    row.querySelector('.adm-edit').onclick = () => { fill(p); $('setMsg').textContent = ''; $('setBox').scrollIntoView({ block: 'nearest' }); $('setWins').focus(); };
    const ub = row.querySelector('button[data-a="unban"]');
    if (ub) ub.onclick = async () => { ub.disabled = true; const r = await Net.call('rv_admin_unban', { p_target: p.id }); if (r && r.ok) { p.banned_until = null; p.ban_reason = null; render(); } };
    $('admList').appendChild(row);
  }
}
// change anyone's level, rank, wins, eliminations... (only the owner: the server checks it too)
const FIELDS = [['setLevel', 'level', 'p_level'], ['setElo', 'rp', 'p_rp'], ['setWins', 'wins', 'p_wins'], ['setLosses', 'losses', 'p_losses'], ['setKills', 'kills', 'p_kills'], ['setDeaths', 'deaths', 'p_deaths'], ['setStreak', 'best_streak', 'p_streak']];
let base = null; // the player in the boxes, with the numbers they had
function fill(p) {
  base = p ? { ...p } : null;
  if (p) $('setName').value = p.name;
  $('setRank').value = ''; $('setElo').disabled = false;
  for (const [id, k] of FIELDS) $(id).value = p && p[k] != null ? p[k] : '';
}
function initSetBox() {
  const sel = $('setRank');
  sel.innerHTML = '<option value="">Keep rank</option>' + RANKS.map((r, i) => `<option value="${i}">${r.name}${r.arch ? ' (top 10)' : ` · ${r.from}+`}</option>`).join('');
  const msg = (t, ok) => { $('setMsg').className = ok ? 'ok' : 'err'; $('setMsg').innerHTML = t; };
  sel.onchange = () => { const r = RANKS[sel.value]; $('setElo').value = r && !r.arch ? r.from : ''; $('setElo').disabled = !!(r && r.arch); };
  const find = () => { const v = $('setName').value.trim().toLowerCase(), p = v && players.find((x) => String(x.name).toLowerCase() === v); if (p) fill(p); else if (base) { const n = $('setName').value; fill(null); $('setName').value = n; } };
  $('setName').oninput = () => { $('setMsg').textContent = ''; find(); };
  $('setMe').onclick = () => { if (Net.me) { $('setName').value = Net.me.name; find(); } };
  $('setBtn').onclick = async () => {
    const name = $('setName').value.trim(), r = RANKS[sel.value], arch = !!(r && r.arch), o = {};
    // only send what you changed, so a match they finish right now is not lost
    for (const [id, k, arg] of FIELDS) { const v = $(id).value.trim(); if (v !== '' && !(arch && k === 'rp') && !(base && base[k] === Math.round(+v))) o[arg] = Math.round(+v); }
    if (arch) o.p_arch = true;
    if (!name) return msg('Write a player name first.');
    if (!Object.keys(o).length) return msg('Change a number first.');
    $('setBtn').disabled = true;
    const x = await Net.adminSet2(base && base.id > 0 ? '#' + base.id : name, o);
    $('setBtn').disabled = false;
    if (!x || !x.ok) return msg({ player: 'No player has that name.', range: 'That number is too big or too small. Level: 0–999, ELO: 0–99999.', admin: 'Only the owner can do this.' }[x && x.error] || 'That did not work. Try again.');
    const i = rankInfo(x.rp, x.rank);
    msg(`✓ <b>${esc(x.name)}</b> is now ${lvlStar(x.level)} level ${x.level} · ${rankBadge(i, 22)} ${i.name} (${x.rp} ELO) · 🥇 ${x.wins} wins · 💀 ${x.kills} eliminations · 🔥 ${x.best_streak} streak`, true);
    fill(x); window.dispatchEvent(new CustomEvent('rv-board'));
    if (Net.me && x.id === Net.me.id) window.dispatchEvent(new CustomEvent('rv-refresh'));
    load();
  };
}
// gift-only items: the Bug Net, Chase's AR and August's weapon (the server checks you are the owner)
const GIVE_MSG = {
  o_reaper: 'Here is the Grim Reaper avatar, worth 10 billion keys. The scythe on the back is for looks. 💀',
  h_headless: 'Here is Headless, worth 10 billion keys. No head at all! 👻',
  ws_scythe_bugnet: 'Thank you for helping me find bugs in Rift Rush! Here is the Bug Net skin for the Reaper. 🐞',
  ws_sniper_umbra: 'Here is the Shadow Sniper, a 10 million coin skin. Only a few players have it! 🌑',
};
function initGiveBox() {
  const item = $('giveItem'), m = $('giveMsg'), out = (t, ok) => { $('giveOut').className = ok ? 'ok' : 'err'; $('giveOut').innerHTML = t; };
  m.value = GIVE_MSG[item.value];
  item.onchange = () => { m.value = GIVE_MSG[item.value]; out(''); };
  $('giveBtn').onclick = async () => {
    const name = $('giveName').value.trim();
    if (!name) return out('Write a player name first.');
    $('giveBtn').disabled = true;
    // a skin needs its weapon too: give the Reaper first (quietly) when giving the Bug Net skin
    if (item.value === 'ws_scythe_bugnet') await Net.adminGive(name, 'scythe', '');
    if (item.value === 'ws_sniper_umbra') await Net.adminGive(name, 'sniper', '');
    const x = await Net.adminGive(name, item.value, m.value.trim());
    $('giveBtn').disabled = false;
    if (!x || !x.ok) return out({ player: 'No player has that name.', admin: 'Only the owner can do this.', item: 'That item does not exist.' }[x && x.error] || 'That did not work. Try again.');
    out(`✓ Sent to <b>${esc(x.name)}</b>${x.had ? ' (they already had it, so they just get your message)' : ''}. They will see your message next time they open the game.`, true);
  };
}
const parseAmt = (v) => { const m = String(v || '').trim().toLowerCase().replace(/[, _]/g, '').match(/^(\d+(?:\.\d+)?)([kmbtq]?)/); return m ? Math.min(9e15, Math.round(parseFloat(m[1]) * ({ '': 1, k: 1e3, m: 1e6, b: 1e9, t: 1e12, q: 1e15 })[m[2]])) : 0; }; // "500t" and "500 trillion" both work
function initKeysBox() {
  const out = (t, ok) => { $('keysOut').className = ok ? 'ok' : 'err'; $('keysOut').innerHTML = t; };
  $('keysBtn').onclick = async () => {
    const name = $('keysName').value.trim(), amt = parseAmt($('keysAmt').value);
    if (!name) return out('Write a player name first.');
    if (!amt) return out('Write how many keys.');
    $('keysBtn').disabled = true;
    const x = await Net.adminKeys(name, amt);
    $('keysBtn').disabled = false;
    if (!x || !x.ok) return out({ player: 'No player has that name.', admin: 'Only the owner can do this.', amount: 'Write how many keys.', full: 'Their keys are already at the most the game can hold.' }[x && x.error] || 'That did not work. Try again.');
    out(`✓ Gave <b>${(+x.added).toLocaleString()}</b> keys to <b>${esc(x.name)}</b>. They have ${(+x.coins).toLocaleString()} now.` + (x.capped ? ' That is the most the game can hold right now.' : ''), true);
    if (Net.me && x.id === Net.me.id) window.dispatchEvent(new CustomEvent('rv-refresh-coins'));
  };
}
export function showAdmin() {
  if (!wired) {
    wired = true;
    initSetBox();
    initGiveBox();
    initKeysBox();
    $('admSearch').oninput = render;
    $('admRefresh').onclick = load;
    $('admView').querySelectorAll('button').forEach((b) => (b.onclick = () => {
      view = b.dataset.v;
      $('admView').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      $('admFilter').classList.toggle('hidden', view !== 'players'); $('admSearch').classList.toggle('hidden', view !== 'players');
      if (view === 'reports') renderReports(); else render();
      load();
    }));
    $('admFilter').querySelectorAll('button').forEach((b) => (b.onclick = () => { filter = b.dataset.f; $('admFilter').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); render(); }));
  }
  load();
  clearInterval(timer);
  timer = setInterval(() => { if ($('tab-admin').classList.contains('hidden')) clearInterval(timer); else load(); }, 15000);
}
