-- Dec 23: player pages. Anybody can look at a player's avatar, things and wins. No email, no country, no keys balance.
create or replace function public.hub_profile(p_id bigint, p_token uuid, p_other bigint) returns json language plpgsql stable security definer set search_path to 'public' as $$
declare s public.rv_stats; pl public.pr_players;
begin
  if not public.rv_auth(p_id, p_token) then return json_build_object('ok', false, 'error', 'auth'); end if;
  select * into pl from public.pr_players where id = p_other;
  if not found then return json_build_object('ok', false, 'error', 'player'); end if;
  select * into s from public.rv_stats where player_id = p_other;
  return (public.ch_person(p_other)::jsonb || jsonb_build_object('ok', true, 'joined', pl.created_at, 'clan', public.rv_clan_tag(p_other), 'level', public.rv_level(coalesce(s.xp, 0)), 'rank', public.rv_rank(coalesce(s.rp, 0)), 'rp', coalesce(s.rp, 0),
    'wins', coalesce(s.wins, 0), 'kills', coalesce(s.kills, 0), 'deaths', coalesce(s.deaths, 0), 'matches', coalesce(s.matches, 0), 'best_streak', coalesce(s.best_streak, 0), 'me', p_id = p_other,
    'bio', (select bio from public.ch_prof where player_id = p_other), 'friends', (select count(*) from public.rv_friends where accepted and (a = p_other or b = p_other)),
    'st', (select case when accepted then 'friends' when requester = p_id then 'sent' else 'incoming' end from public.rv_friends where a = least(p_id, p_other) and b = greatest(p_id, p_other)),
    'games', coalesce((select jsonb_agg(x) from (select game, wins, games, best from public.hub_game_stats where player_id = p_other and games > 0 order by wins desc, games desc limit 8) x), '[]'::jsonb),
    'owned', to_jsonb(coalesce(s.owned, '{}'::text[]))))::json;
end $$;
revoke all on function public.hub_profile(bigint, uuid, bigint) from public;
grant execute on function public.hub_profile(bigint, uuid, bigint) to anon, authenticated;
