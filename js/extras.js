// Daily login reward, clans and the Christmas event card.
import { Net } from './net.js';
import { Sound } from './audio.js';
import { Profile, setCoins, setTab } from './shop.js';
import { nameHTML } from './badge.js';
import { lvlStar } from './rank.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = '<i class="key"></i>';
const overlay = (id) => { let el = $(id); if (!el) { el = document.createElement('div'); el.id = id; el.className = 'overlay hidden'; document.body.appendChild(el); } return el; };

// ---------------------------------------------------------------- daily login reward (7 days in a row)
// shows when you open the game until you claim it, then not again until the next day (UTC, like the server)
let dailyShown = false;
const dayNow = () => new Date().toISOString().slice(0, 10), dayKey = () => 'rv_daily_' + ((Net.me && Net.me.id) || 0);
const dayDone = () => { try { return localStorage.getItem(dayKey()) === dayNow(); } catch { return false; } }, setDone = () => { try { localStorage.setItem(dayKey(), dayNow()); } catch {} };
async function daily() {
  if (dailyShown || dayDone()) return;
  const r = await Net.daily(false);
  if (!r || !r.ok) return;
  if (r.claimed) { setDone(); return; }
  if (dailyShown) return; dailyShown = true;
  const el = overlay('dailyPop');
  const tiles = r.rewards.map((k, i) => `<div class="dl-day${i + 1 < r.day ? ' got' : i + 1 === r.day ? ' now' : ''}${i === 6 ? ' big' : ''}"><small>DAY ${i + 1}</small><b>${i === 6 ? '🎁' : '🔑'}</b><span>${KEY}${k}</span>${i + 1 < r.day ? '<i>✓</i>' : ''}</div>`).join('');
  el.innerHTML = `<div class="dl-box"><div class="dl-title">DAILY REWARD</div><div class="dl-sub">Come back every day. Day 7 is the biggest!</div><div class="dl-row">${tiles}</div><button class="btn play-btn" id="dlClaim">CLAIM ${KEY}${r.rewards[r.day - 1]}</button><div class="dl-err" id="dlErr"></div></div>`;
  el.classList.remove('hidden');
  const btn = $('dlClaim'), close = () => el.classList.add('hidden');
  btn.onclick = async () => {
    btn.disabled = true; btn.textContent = 'CLAIMING...'; let x = null;
    for (let i = 0; i < 3; i++) { x = await Net.daily(true); if (x && x.ok && x.claimed) break; if (x && x.code === '22003') break; await new Promise((q) => setTimeout(q, 700 * (i + 1))); } // a short hiccup: just try again
    btn.disabled = false;
    if (x && x.ok && x.claimed) { setDone(); if (x.got) { setCoins(x.coins, true); Sound.play('buy', 0.8); } close(); return; }
    if (x && x.code === '22003') { // the key pouch is completely full: nothing can be added, so it counts as done for today
      setDone(); $('dlErr').textContent = 'Your key pouch is full! You already have the most keys anyone can have.'; $('dlErr').classList.add('ok'); btn.textContent = 'NICE!'; btn.onclick = close; Sound.play('buy', 0.6); return;
    }
    $('dlErr').textContent = x && x.error === 'banned' ? 'You are banned right now.' : 'No connection. It will be here next time you open the game.'; btn.textContent = 'OK'; btn.onclick = close;
  };
}

// ---------------------------------------------------------------- clans
const CLAN_ERR = { name: 'Clan name: 3 to 20 letters or numbers.', tag: 'Tag: 2 to 4 letters or numbers.', bad: 'That name is not allowed.', taken: 'That name or tag is taken.', coins: 'You need 25 keys to make a clan.', inclan: 'Leave your clan first.', none: 'No clan has that tag.', full: 'That clan is full (20 players).', banned: 'You are banned right now.', leader: 'Only the clan leader can invite.', many: 'Too many invites waiting. Try later.' };
function clanMsg(t, ok) { const m = $('clanMsg'); m.className = ok ? 'ok' : 'err'; m.textContent = t; }
async function renderClan() {
  const mine = $('clanMine');
  if (!Profile.online) { mine.innerHTML = '<div class="muted">Clans are offline right now.</div>'; return; }
  const [r, top] = await Promise.all([Net.clanInfo(), Net.clanTop()]);
  const tl = $('clanTop');
  tl.innerHTML = Array.isArray(top) && top.length ? top.map((c) => `<div class="fr-row clan-row"><span class="rk">#${c.rank}</span><span class="nm"><b class="clan-tag">[${esc(c.tag)}]</b> ${esc(c.name)}<small>${c.members} member${c.members === 1 ? '' : 's'}</small></span><span class="v">🏆 ${c.wins}</span></div>`).join('') : '<div class="muted">No clans yet. Make the first one!</div>';
  if (!r || !r.ok) { mine.innerHTML = '<div class="muted">Clans are offline right now.</div>'; return; }
  if (!r.clan) {
    mine.innerHTML = `<div id="clanInv"></div><h3>MAKE A CLAN</h3><div class="clan-make">
        <label class="clan-field"><span>CLAN NAME <small>3 to 20 letters or numbers</small></span><input id="clanName" class="txt" maxlength="20" placeholder="Example: Snow Kings"></label>
        <label class="clan-field tag"><span>TAG <small>2 to 4</small></span><input id="clanTag" class="txt tag-in" maxlength="4" placeholder="SK1"></label>
        <button class="btn play-btn" id="clanMake">CREATE CLAN ${KEY}25</button><div id="clanMakeMsg" class="clan-msg"></div></div>
      <h3>JOIN A CLAN</h3><div class="clan-form"><label class="clan-field tag"><span>TAG</span><input id="clanJoinTag" class="txt tag-in" maxlength="4" placeholder="SK1"></label><button class="btn" id="clanJoin">JOIN</button></div>
      <div class="muted">Clans show their tag next to your name and climb the clan board with every win.</div>`;
    $('clanTag').oninput = () => ($('clanTag').value = $('clanTag').value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
    $('clanJoinTag').oninput = () => ($('clanJoinTag').value = $('clanJoinTag').value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
    const makeMsg = (t, ok) => { const m = $('clanMakeMsg'); m.className = 'clan-msg ' + (ok ? 'ok' : 'err'); m.textContent = t; };
    $('clanMake').onclick = async () => {
      const nm = $('clanName').value.trim().replace(/\s+/g, ' '), tg = $('clanTag').value.trim();
      // check here first so the player sees what to fix right under the button
      if (!/^[A-Za-z0-9 ]{3,20}$/.test(nm)) { Sound.play('empty', 0.5); makeMsg(CLAN_ERR.name); $('clanName').focus(); return; }
      if (!/^[A-Z0-9]{2,4}$/.test(tg)) { Sound.play('empty', 0.5); makeMsg(CLAN_ERR.tag); $('clanTag').focus(); return; }
      $('clanMake').disabled = true; makeMsg('Making your clan...', true);
      const x = await Net.clanCreate(nm, tg);
      $('clanMake').disabled = false;
      if (x && x.ok) { setCoins(x.coins, true); Sound.play('buy', 0.7); clanMsg('Clan created!', true); renderClan(); } else { Sound.play('empty', 0.5); makeMsg(CLAN_ERR[x && x.error] || 'Could not make the clan. Try again.'); }
    };
    showInvites();
    $('clanJoin').onclick = async () => {
      const x = await Net.clanJoin($('clanJoinTag').value.trim());
      if (x && x.ok) { Sound.play('buy', 0.6); clanMsg('You joined the clan!', true); renderClan(); } else { Sound.play('empty', 0.5); clanMsg(CLAN_ERR[x && x.error] || 'Could not join.'); }
    };
    return;
  }
  const c = r.clan, lead = r.role === 'leader';
  mine.innerHTML = `<div class="clan-head"><div class="clan-badge">${esc(c.tag)}</div><div><b>${esc(c.name)}</b><small>Clan rank <em>#${c.rank}</em> of ${c.total} · 🏆 ${c.wins} wins · ${c.members}/20 members</small></div></div>
    <h3>MEMBERS</h3><div class="fr-list" id="clanMembers"></div>${lead || Profile.admin ? `<h3>INVITE PLAYERS</h3><div class="clan-form"><input id="clanInvQ" class="txt" maxlength="20" placeholder="Search any player..."></div><div class="fr-list clan-inv-list" id="clanInvList"></div>` : ''}<button class="btn ghost small" id="clanLeave">LEAVE CLAN</button>`;
  if (lead || Profile.admin) inviteBox(r.rows);
  const box = $('clanMembers');
  for (const m of r.rows) {
    const row = document.createElement('div');
    row.className = 'fr-row';
    row.innerHTML = `<i class="dot ${m.online ? 'on' : ''}"></i><span class="nm pname" data-pid="${m.id}">${lvlStar(m.level)} ${nameHTML(m.name)}<small>${m.role === 'leader' ? '👑 Leader' : 'Member'} · ${m.wins} wins</small></span><span class="acts"></span>`;
    if (lead && m.role !== 'leader') {
      const b = document.createElement('button'); b.className = 'btn small ghost'; b.textContent = 'KICK';
      b.onclick = async () => { if (confirm(`Kick ${m.name} from the clan?`)) { await Net.clanKick(m.id); renderClan(); } };
      row.querySelector('.acts').appendChild(b);
    }
    box.appendChild(row);
  }
  $('clanLeave').onclick = async () => { if (confirm(lead ? 'Leave your clan? The next member becomes leader.' : 'Leave your clan?')) { await Net.clanLeave(); clanMsg('You left the clan.', true); renderClan(); } };
}

// clan invites: leaders invite friends or any player; the player accepts or declines
async function showInvites() {
  const box = $('clanInv'); if (!box) return;
  const r = await Net.clanInvites();
  if (!r || !r.ok || !r.rows.length) { box.innerHTML = ''; return; }
  box.innerHTML = '<h3>CLAN INVITES</h3><div class="fr-list"></div>';
  const list = box.querySelector('.fr-list');
  for (const v of r.rows) {
    const row = document.createElement('div'); row.className = 'fr-row clan-invite';
    row.innerHTML = `<span class="nm"><b class="clan-tag">[${esc(v.tag)}]</b> ${esc(v.name)}<small>Invited by ${esc(v.by)} · ${v.members}/20 members</small></span><span class="acts"><button class="btn small play-btn">ACCEPT</button><button class="btn small ghost">DECLINE</button></span>`;
    const [yes, no] = row.querySelectorAll('button');
    const answer = async (ok) => {
      yes.disabled = no.disabled = true;
      const x = await Net.clanInviteAnswer(v.id, ok);
      if (x && x.ok) { Sound.play(ok ? 'buy' : 'empty', 0.6); clanMsg(ok ? `You joined ${v.name}!` : 'Invite declined.', true); renderClan(); }
      else { yes.disabled = no.disabled = false; Sound.play('empty', 0.5); clanMsg(CLAN_ERR[x && x.error] || 'Could not answer the invite.'); }
    };
    yes.onclick = () => answer(true); no.onclick = () => answer(false);
    list.appendChild(row);
  }
}
function inviteBox(members) {
  const list = $('clanInvList'), q = $('clanInvQ'), inClan = new Set(members.map((m) => m.id)), sent = new Set();
  const draw = (rows, empty) => {
    list.innerHTML = '';
    rows = rows.filter((p) => !inClan.has(p.id));
    if (!rows.length) { list.innerHTML = `<div class="muted">${empty}</div>`; return; }
    for (const p of rows.slice(0, 30)) {
      const row = document.createElement('div'); row.className = 'fr-row';
      row.innerHTML = `<i class="dot ${p.online ? 'on' : ''}"></i><span class="nm pname" data-pid="${p.id}">${nameHTML(p.name, p.verified, p.owner)}</span><span class="acts"></span>`;
      const b = document.createElement('button'); b.className = 'btn small';
      b.textContent = sent.has(p.id) ? 'INVITED' : 'INVITE'; b.disabled = sent.has(p.id);
      b.onclick = async () => {
        b.disabled = true;
        const x = await Net.clanInvite(p.id);
        if (x && x.ok) { sent.add(p.id); b.textContent = 'INVITED'; Sound.play('buy', 0.5); clanMsg(`Invite sent to ${p.name}.`, true); }
        else { b.disabled = false; Sound.play('empty', 0.5); clanMsg(x && x.error === 'inclan' ? `${p.name} is already in a clan.` : CLAN_ERR[x && x.error] || 'Could not send the invite.'); }
      };
      row.querySelector('.acts').appendChild(b); list.appendChild(row);
    }
  };
  const friends = async () => { const r = await Net.friends(); draw(r && r.ok ? r.rows.filter((f) => f.state === 'friends') : [], 'Add friends, or search for any player above.'); };
  let t = 0;
  q.oninput = () => { clearTimeout(t); t = setTimeout(async () => {
    const s = q.value.trim(); if (s.length < 2) return friends();
    const r = await Net.search(s); draw(r && r.ok ? r.rows : [], 'No players found.');
  }, 300); };
  friends();
}

// ---------------------------------------------------------------- Christmas event: Snow Brawl
const xmasOn = () => window.XMAS !== false;
async function xmasCard() {
  const old = $('xmasCard');
  if (!xmasOn()) { if (old) old.remove(); document.querySelectorAll('.xmas-mode').forEach((b) => b.remove()); return; }
  const r = await Net.xmas(false);
  if (!r || !r.ok || !r.live) { document.querySelectorAll('.xmas-mode').forEach((b) => b.remove()); if (old) old.remove(); return; }
  // the card sits on top of the avatar in the middle column, so the avatar always stays below it and in full view
  const wrap = document.querySelector('#tab-play .preview-wrap.lobby');
  if (!wrap) return;
  const el = old || document.createElement('div');
  el.id = 'xmasCard'; el.className = 'xmas-card';
  const n = Math.min(r.n, r.goal);
  el.innerHTML = `<div class="xc-top"><b>❄ SNOW BRAWL EVENT</b><small>until Jan 6</small></div><div class="xc-body"><span class="xc-hat">🎅</span><div><span>${r.has ? 'You won the <b>Golden Santa Hat</b>! Wear it in AVATAR.' : `Play <b>${r.goal} Snow Brawls</b> to win the <b>Golden Santa Hat</b>`}</span><div class="lvl-bar"><b style="width:${(n / r.goal) * 100}%"></b></div><small>${n} / ${r.goal}</small></div></div>${r.has ? '' : '<button class="btn small" id="xcPlay">PLAY SNOW BRAWL</button>'}`;
  if (el.parentNode !== wrap) { wrap.insertBefore(el, wrap.firstChild); requestAnimationFrame(() => dispatchEvent(new Event('resize'))); }
  if ($('xcPlay')) $('xcPlay').onclick = () => { const b = document.querySelector('#gameSeg [data-v="xmas"]'); if (b) b.click(); setTab('play'); };
}
// after a Snow Brawl: count it and say how far you are
export async function xmasAfter() {
  if (!xmasOn()) return '';
  const r = await Net.xmas(true);
  if (!r || !r.ok || !r.live) return '';
  xmasCard();
  if (r.got) { Sound.play('buy', 0.9); return '<div class="rx q">🎅 You won the <b>Golden Santa Hat</b>! Wear it in AVATAR.</div>'; }
  if (r.has) return '';
  return `<div class="rx m">❄ Snow Brawl event: <b>${Math.min(r.n, r.goal)} / ${r.goal}</b> matches</div>`;
}

window.addEventListener('rv-profile', () => { daily(); xmasCard(); });
window.addEventListener('rv-clan', renderClan);
