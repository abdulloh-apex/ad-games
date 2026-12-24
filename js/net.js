// Leaderboard + names, no sign up. Uses the shared player table (pr_players)
// and this game's own stats (rv_stats) through safe database functions.
export const URL = 'https://qcwrkqcoehmpftdwwkwj.supabase.co';
export const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFjd3JrcWNvZWhtcGZ0ZHd3a3dqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxNDgxNjAsImV4cCI6MjExMTcyNDE2MH0.jOqumWIX9lEGFMnO-CvPZExtZHdAJIYyrzVqTJi7xGA';
const STORE = 'rv_identity';

async function rpc(fn, args = {}, keep = false) {
  const r = await fetch(`${URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
    keepalive: keep, // still sends when the page is closing
  });
  if (!r.ok) { const e = new Error(`${fn} ${r.status}`); try { e.code = (await r.json()).code; } catch {} throw e; }
  return r.json();
}

const ERR = {
  taken: 'That name is taken. Try another one.',
  bad: 'That name is not allowed. Pick a nicer one.',
  short: 'Name must be at least 3 characters.',
  long: 'Name must be 16 characters or less.',
  chars: 'Use letters, numbers, spaces, _ . - only.',
  rude: 'Please choose a different name.',
  reserved: 'That name is not allowed.',
  auth: 'Could not save. Refresh and try again.',
};

export const Net = {
  me: null,
  async init() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (saved && saved.id && saved.token) {
        const r = await rpc('pr_me', { p_id: saved.id, p_token: saved.token });
        if (r && r.ok) {
          this.me = { id: saved.id, token: saved.token, name: r.name };
          this.save();
          return this.me;
        }
      }
      const j = await rpc('pr_join');
      this.me = { id: j.id, token: j.token, name: j.name };
      this.save();
    } catch (e) {
      console.warn('offline', e);
    }
    return this.me;
  },
  save() {
    try { localStorage.setItem(STORE, JSON.stringify(this.me)); } catch {}
  },
  // free once a week, in between it costs 50 keys (pay = true)
  async rename(name, pay) {
    if (!this.me) return { ok: false, msg: 'Offline right now.' };
    try {
      const r = await rpc('rv_rename', { p_id: this.me.id, p_token: this.me.token, p_name: name, ...(pay ? { p_pay: true } : {}) });
      if (r.ok) { this.me.name = r.name; this.save(); if (r.paid) dispatchEvent(new CustomEvent('rv-refresh-coins')); return { ok: true }; }
      if (r.error === 'wait' || r.error === 'coins') { const d = new Date(r.free_at).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }); return { ok: false, wait: r.error === 'wait', msg: r.error === 'wait' ? `Free again on ${d}. Press Save once more to change it now for 100 keys.` : `Free again on ${d}. Changing it now costs 100 keys.` }; }
      return { ok: false, msg: ERR[r.error] || 'Could not save that name.' };
    } catch { return { ok: false, msg: 'Offline right now.' }; }
  },
  dmSend(to, text) { return this.call('rv_dm_send', { p_to: to, p_text: text }); },
  dmList(id, after) { return this.call('rv_dm_list', { p_with: id, p_after: after || 0 }); },
  dmInbox() { return this.call('rv_dm_inbox'); },
  // group chats (friends only, checked on the server)
  grpCreate(name, ids) { return this.call('rv_grp_create', { p_name: name, p_members: ids }); },
  grpList() { return this.call('rv_grp_list'); },
  grpMsgs(g, after) { return this.call('rv_grp_msgs', { p_group: g, p_after: after || 0 }); },
  grpSend(g, text) { return this.call('rv_grp_send', { p_group: g, p_text: text }); },
  grpAdd(g, id) { return this.call('rv_grp_add', { p_group: g, p_friend: id }); },
  grpLeave(g) { return this.call('rv_grp_leave', { p_group: g }); },
  rankedStart(mid) { return this.call('rv_ranked_start', { p_match: mid }); },
  rankedMe(mid) { return this.call('rv_ranked_me', { p_match: mid || null }); },
  adminSet(name, level, rp, arch) { return this.call('rv_admin_set', { p_name: name, p_level: level, p_rp: rp, p_arch: !!arch }); },
  adminSet2(name, o) { return this.call('rv_admin_set2', { p_name: name, ...o }); },
  adminGive(name, item, msg) { return this.call('rv_admin_give', { p_name: name, p_item: item, p_msg: msg }); },
  async bots() { try { return await rpc('rv_bots_list', {}); } catch { return null; } },
  async submit2(o) {
    if (!this.me) return { ok: false, error: 'offline' };
    try {
      return await rpc('rv_submit2', { p_id: this.me.id, p_token: this.me.token, p_mode: o.mode, p_win: o.win, p_kills: o.kills, p_deaths: o.deaths, p_heads: o.heads, p_wkills: o.wk, p_dur: o.dur, p_match: o.mid || null, p_ranked: !!o.ranked }, !!o.closing);
    } catch { return { ok: false, error: 'offline' }; }
  },
  quests() { return this.call('rv_quests'); },
  claim(period, i) { return this.call('rv_quest_claim', { p_period: period, p_i: i }); },
  flag(target, reason) { return this.call('rv_flag', { p_target: target, p_reason: reason }); },
  async adminIds() { if (!this._adm) { try { this._adm = new Set(await rpc('rv_admin_ids', {})); } catch { this._adm = new Set(); } } return this._adm; },
  // how many people play which game: the same for everybody, no account needed
  async stats() { try { return await rpc('hub_stats_get', {}); } catch { return null; } },
  async call(fn, extra = {}) {
    if (!this.me) return { ok: false, error: 'offline' };
    try { return await rpc(fn, { p_id: this.me.id, p_token: this.me.token, ...extra }); }
    catch (e) { return { ok: false, error: 'offline', code: e && e.code }; }
  },
  profile() { return this.call('rv_profile'); },
  charmAvatar(look) { return this.call('rv_charm_avatar', { p_avatar: look }); },
  charms() { return rpc('rv_charm_list', {}); },
  openCase(id) { return this.call('rv_open_case', { p_case: id }); },
  async ping(status, room) {
    const r = await this.call('rv_ping', { p_status: status, p_room: room || null });
    if (r && r.ok) window.dispatchEvent(new CustomEvent(r.banned_until ? 'rv-banned' : 'rv-unbanned', { detail: r }));
    if (r && r.ok && !this._geo) { this._geo = true; this.sendGeo(); }
    return r;
  },
  // only the country is saved (no IP, no city), so the owner can see where players are from
  async sendGeo() {
    let country = null;
    try { const ctl = new AbortController(); setTimeout(() => ctl.abort(), 4000); const j = await (await fetch('https://get.geojs.io/v1/ip/country.json', { signal: ctl.signal })).json(); if (j && j.name) country = `${j.country}|${j.name}`; } catch {}
    if (!country) { const reg = (navigator.language || '').split('-')[1]; if (reg) country = `${reg.toUpperCase()}|${reg.toUpperCase()}`; }
    const ua = navigator.userAgent, mob = /Mobi|Android|iPhone|iPad/i.test(ua);
    const br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
    const os = /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'ChromeOS' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '';
    return this.call('rv_geo', { p_country: country, p_device: `${mob ? '📱' : '💻'} ${os} ${br}`.trim() });
  },
  search(q) { return this.call('rv_search', { p_q: q }); },
  friendAdd(id) { return this.call('rv_friend_add', { p_other: id }); },
  friendRemove(id) { return this.call('rv_friend_remove', { p_other: id }); },
  friends() { return this.call('rv_friends_list'); },
  friendOwned(id) { return this.call('rv_friend_owned', { p_other: id }); },
  gift(to, item) { return this.call('rv_gift', { p_to: to, p_item: item }); },
  giftsNew() { return this.call('rv_gifts_new'); },
  playerCard(id) { return this.call('rv_player_card', { p_other: id }); },
  card(id) { return this.call('rv_card', { p_target: id }); },
  lookSet(look) { return this.call('rv_look_set', { p_look: look }); },
  daily(claim) { return this.call('rv_daily_v2', { p_claim: !!claim }); },
  xmas(add) { return this.call('rv_xmas', { p_add: !!add }); },
  clanInfo() { return this.call('rv_clan_info'); },
  clanCreate(name, tag) { return this.call('rv_clan_create', { p_name: name, p_tag: tag }); },
  clanJoin(tag) { return this.call('rv_clan_join', { p_tag: tag }); },
  clanLeave() { return this.call('rv_clan_leave'); },
  clanInvite(id) { return this.call('rv_clan_invite', { p_target: id }); },
  clanInvites() { return this.call('rv_clan_invites_list'); },
  clanInviteAnswer(clan, yes) { return this.call('rv_clan_invite_answer', { p_clan: clan, p_accept: !!yes }); },
  clanKick(id) { return this.call('rv_clan_kick', { p_target: id }); },
  async clanTop() { try { return await rpc('rv_clan_top', { p_limit: 20 }); } catch { return null; } },
  buy(item) { return this.call('rv_buy', { p_item: item }); },
  redeem(code) { return this.call('rv_redeem', { p_code: code }); },
  // the owner code brings back the owner's own whole account (same player, name, keys, items, friends)
  async ownerClaim(code) { try { return await rpc('hub_owner_claim', { p_code: code }); } catch { return null; } },
  useAccount(a) { this.me = { id: a.id, token: a.token, name: a.name }; this.save(); },
  adminKeys(name, amount) { return this.call('rv_admin_keys', { p_name: name, p_amount: amount }); },
  codeCreate(code, coins, item, max) { return this.call('rv_code_create2', { p_code: code, p_coins: coins, p_item: item || null, p_max: max }); },
  codeList() { return this.call('rv_code_list'); },
  codeDelete(code) { return this.call('rv_code_delete', { p_code: code }); },
  async board(tab) {
    try { return tab === 'week' ? await rpc('rv_board_week', { p_limit: 1000, p_id: this.me ? this.me.id : null }) : await rpc('rv_board', { p_tab: tab, p_limit: 1000, p_id: this.me ? this.me.id : null }); }
    catch { return null; }
  },
};
