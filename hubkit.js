// Shared account + keys for AD GAMES mini games (same player as Rift Rush: localStorage 'rv_identity').
const LB = { url: 'https://qcwrkqcoehmpftdwwkwj.supabase.co', key: 'sb_publishable_S1aFNRGCgsl8yxPbBEGd6g_g6iJyaj9' };
let me = null;
try { me = JSON.parse(localStorage.getItem('rv_identity') || localStorage.getItem('pr2_me') || 'null'); } catch {}
if (!(me && me.id && me.token)) me = null;
async function rpc(fn, args) {
  const r = await fetch(LB.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: LB.key }, body: JSON.stringify(args || {}) });
  return r.json();
}
export const Hub = {
  get me() { return me; },
  async keys() {
    try {
      if (!me) { const r = await rpc('pr_join'); if (r && r.id && r.token) { me = { id: r.id, token: r.token, name: r.name }; localStorage.setItem('rv_identity', JSON.stringify(me)); } }
      if (!me) return null;
      const k = await rpc('hub_keys', { p_id: me.id, p_token: me.token });
      return k && k.ok ? k.coins : null;
    } catch { return null; }
  },
  // game: 'judo' | 'pool' | 'kart' | 'domino' | 'word'; level: easy | normal | hard | expert
  async result(game, won, level, secs, score = null) {
    if (!me) return null;
    try { const r = await rpc(['mystery', 'obby'].includes(game) ? 'hub_game_result2' : 'hub_game_result', { p_id: me.id, p_token: me.token, p_game: game, p_won: !!won, p_level: level, p_secs: Math.round(secs), p_score: score }); return r && r.ok ? r : null; } catch { return null; }
  },
  name() { return (me && me.name) || 'YOU'; },
};
