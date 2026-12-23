-- AD Games admin panel. Only the owner (table rv_admin) can use these functions; everybody else gets error 'admin'.
-- Nothing old is changed here: new tables, new functions and two small triggers.
create table if not exists public.hub_bans (player_id bigint not null references public.pr_players(id) on delete cascade, game text not null default '*', until timestamptz not null, reason text, at timestamptz not null default now(), primary key (player_id, game));
create table if not exists public.hub_inbox (id bigint generated always as identity primary key, to_id bigint not null references public.pr_players(id) on delete cascade, keys bigint not null default 0, items jsonb not null default '[]', msg text, seen boolean not null default false, at timestamptz not null default now());
create index if not exists hub_inbox_new on public.hub_inbox (to_id) where not seen;
create table if not exists public.hub_code_extra (code text primary key references public.rv_codes(code) on delete cascade, items jsonb not null default '[]', ends timestamptz);
create table if not exists public.hub_news (id bigint generated always as identity primary key, txt text not null, until timestamptz not null, at timestamptz not null default now());
create table if not exists public.hub_closed (game text primary key, msg text, at timestamptz not null default now());
create table if not exists public.hub_admin_log (id bigint generated always as identity primary key, what text not null, target bigint, data jsonb, at timestamptz not null default now());
alter table public.hub_bans enable row level security; alter table public.hub_inbox enable row level security; alter table public.hub_code_extra enable row level security; alter table public.hub_news enable row level security; alter table public.hub_closed enable row level security; alter table public.hub_admin_log enable row level security;
revoke all on public.hub_bans, public.hub_inbox, public.hub_code_extra, public.hub_news, public.hub_closed, public.hub_admin_log from anon, authenticated;

-- ---- small helpers, not open to the web
create or replace function public.hub_note(p_what text, p_target bigint, p_data jsonb) returns void language sql security definer set search_path to 'public' as $$ insert into public.hub_admin_log (what, target, data) values (p_what, p_target, p_data) $$;
-- keep only items that really exist
create or replace function public.hub_items_ok(p_items jsonb) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(distinct jsonb_build_object('game', x->>'game', 'item', x->>'item')), '[]'::jsonb) from (select * from jsonb_array_elements(case when jsonb_typeof(p_items) = 'array' then p_items else '[]'::jsonb end) limit 200) t(x)
  where case when x->>'game' = 'rift' then exists (select 1 from public.rv_items i where i.id = x->>'item') else exists (select 1 from public.hub_shop s where s.game = x->>'game' and s.item = x->>'item') end $$;
create or replace function public.hub_give_items(p_ids bigint[], p_items jsonb) returns void language plpgsql security definer set search_path to 'public' as $$
declare r text[];
begin
  insert into public.hub_owned (player_id, game, item) select i, x->>'game', x->>'item' from unnest(p_ids) i cross join jsonb_array_elements(p_items) x where x->>'game' <> 'rift' on conflict do nothing;
  select array_agg(x->>'item') into r from jsonb_array_elements(p_items) x where x->>'game' = 'rift';
  if r is not null then
    insert into public.rv_stats (player_id) select unnest(p_ids) on conflict (player_id) do nothing;
    update public.rv_stats s set owned = coalesce(s.owned, '{}') || (select coalesce(array_agg(v), '{}') from unnest(r) v where not (v = any(coalesce(s.owned, '{}')))), updated_at = now() where s.player_id = any(p_ids);
  end if;
end $$;
revoke all on function public.hub_note(text, bigint, jsonb), public.hub_items_ok(jsonb), public.hub_give_items(bigint[], jsonb) from public, anon, authenticated;

-- ---- what every page asks: am I banned, is this game closed, did I get a gift, is there news
create or replace function public.hub_check(p_id bigint, p_token uuid, p_game text) returns json language plpgsql security definer set search_path to 'public' as $$
declare own boolean := false; b json; g json := '[]'; ok boolean; cl json; nw json;
begin
  ok := public.rv_auth(p_id, p_token);
  if ok then
    own := public.rv_is_admin(p_id, p_token);
    if not own then select json_build_object('until', until, 'reason', reason, 'all', game = '*') into b from public.hub_bans where player_id = p_id and game in ('*', p_game) and until > now() order by (game = '*') desc limit 1; end if;
    with u as (update public.hub_inbox set seen = true where to_id = p_id and not seen returning id, keys, items, msg)
      select coalesce(json_agg(json_build_object('keys', keys, 'items', items, 'msg', msg) order by id), '[]') into g from u;
  end if;
  select json_build_object('msg', msg) into cl from public.hub_closed where game = p_game;
  select coalesce(json_agg(json_build_object('id', id, 'txt', txt) order by id desc), '[]') into nw from public.hub_news where until > now();
  return json_build_object('ok', true, 'owner', own, 'ban', b, 'gifts', g, 'closed', cl, 'news', nw);
end $$;

-- ---- the panel
create or replace function public.hub_admin_home(p_id bigint, p_token uuid) returns json language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.rv_is_admin(p_id, p_token) then return json_build_object('ok', false, 'error', 'admin'); end if;
  return json_build_object('ok', true,
    'players', (select count(*) from public.pr_players), 'named', (select count(*) from public.pr_players p left join public.rv_stats s on s.player_id = p.id where coalesce(s.rv_name, p.name) !~* '^player ?[0-9]+$'),
    'online', (select count(*) from public.hub_presence where seen > now() - interval '150 seconds'), 'today', (select count(distinct player_id) from public.hub_play_days where day = current_date),
    'fresh', (select count(*) from public.pr_players where created_at > now() - interval '7 days'), 'banned', (select count(*) from (select player_id from public.hub_bans where until > now() union select player_id from public.rv_stats where banned_until > now()) b),
    'reports', (select count(*) from public.rv_reports where not handled), 'keys', (select coalesce(sum(coins), 0) from public.rv_stats s where not exists (select 1 from public.rv_admin a where a.player_id = s.player_id)),
    'days', (select json_agg(json_build_object('d', d::date, 'n', (select count(distinct player_id) from public.hub_play_days where day = d::date)) order by d) from generate_series(current_date - 13, current_date, interval '1 day') d),
    'closed', (select coalesce(json_agg(json_build_object('game', game, 'msg', msg)), '[]') from public.hub_closed), 'news', (select coalesce(json_agg(json_build_object('id', id, 'txt', txt, 'until', until) order by id desc), '[]') from public.hub_news where until > now()));
end $$;
create or replace function public.hub_admin_list(p_id bigint, p_token uuid, p_q text, p_filter text, p_off integer) returns json language plpgsql security definer set search_path to 'public' as $$
declare q text := btrim(coalesce(p_q, '')); lk text := '%' || replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_') || '%'; qid bigint := case when q ~ '^#?[0-9]{1,15}$' then ltrim(q, '#')::bigint end;
begin
  if not public.rv_is_admin(p_id, p_token) then return json_build_object('ok', false, 'error', 'admin'); end if;
  return (with b as (
    select p.id, coalesce(s.rv_name, p.name) as name, coalesce(s.coins, 0) as keys, greatest(s.last_seen, h.seen) as seen, case when h.seen > now() - interval '150 seconds' then h.game end as playing, p.created_at as joined, s.country, s.device,
      coalesce(nullif((select b1.until from public.hub_bans b1 where b1.player_id = p.id and b1.until > now() order by (b1.game = '*') desc limit 1), null), case when s.banned_until > now() then s.banned_until end) as ban,
      exists (select 1 from public.rv_admin a where a.player_id = p.id) as owner
    from public.pr_players p left join public.rv_stats s on s.player_id = p.id left join public.hub_presence h on h.player_id = p.id),
  f as (select * from b where (q = '' or name ilike lk or id = qid) and case p_filter when 'online' then playing is not null when 'banned' then ban is not null when 'new' then joined > now() - interval '7 days' when 'all' then true else q <> '' or name !~* '^player ?[0-9]+$' end)
  select json_build_object('ok', true, 'total', (select count(*) from f), 'rows', coalesce((select json_agg(x) from (select * from f order by (lower(name) = lower(q)) desc, case when p_filter = 'rich' then keys end desc nulls last, case when p_filter = 'new' then joined end desc nulls last, seen desc nulls last, id desc limit 40 offset greatest(coalesce(p_off, 0), 0)) x), '[]'::json)));
end $$;
create or replace function public.hub_admin_player(p_id bigint, p_token uuid, p_target bigint) returns json language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.rv_is_admin(p_id, p_token) then return json_build_object('ok', false, 'error', 'admin'); end if;
  if not exists (select 1 from public.pr_players where id = p_target) then return json_build_object('ok', false, 'error', 'player'); end if;
  return (select json_build_object('ok', true, 'id', p.id, 'name', coalesce(s.rv_name, p.name), 'keys', coalesce(s.coins, 0), 'joined', p.created_at, 'seen', greatest(s.last_seen, h.seen), 'playing', case when h.seen > now() - interval '150 seconds' then h.game end, 'country', s.country, 'device', s.device,
    'owner', exists (select 1 from public.rv_admin a where a.player_id = p.id),
    'rift', json_build_object('wins', coalesce(s.wins, 0), 'losses', coalesce(s.losses, 0), 'kills', coalesce(s.kills, 0), 'level', public.rv_level(s.xp), 'matches', coalesce(s.matches, 0)),
    'games', coalesce((select json_agg(json_build_object('game', g.game, 'wins', g.wins, 'games', g.games, 'best', g.best) order by g.games desc) from public.hub_game_stats g where g.player_id = p.id), '[]'::json),
    'plays', coalesce((select json_object_agg(d.game, d.n) from (select game, sum(n) n from public.hub_play_days where player_id = p.id group by game) d), '{}'::json),
    'items', coalesce((select json_agg(json_build_object('game', o.game, 'item', o.item) order by o.at desc) from public.hub_owned o where o.player_id = p.id), '[]'::json), 'riftitems', coalesce(to_json(s.owned), '[]'::json),
    'bans', coalesce((select json_agg(json_build_object('game', b.game, 'until', b.until, 'reason', b.reason)) from (select game, until, reason from public.hub_bans where player_id = p.id and until > now() union all select 'rift', s.banned_until, s.ban_reason where s.banned_until > now() and not exists (select 1 from public.hub_bans where player_id = p.id and game in ('*', 'rift') and until > now())) b), '[]'::json),
    'reports', coalesce((select json_agg(json_build_object('reason', r.reason, 'details', r.details, 'at', r.created_at, 'by', public.rv_dname(r.reporter))) from (select * from public.rv_reports where target = p.id order by created_at desc limit 12) r), '[]'::json),
    'codes', coalesce((select json_agg(r.code order by r.at desc) from public.rv_redeems r where r.player_id = p.id), '[]'::json))
  from public.pr_players p left join public.rv_stats s on s.player_id = p.id left join public.hub_presence h on h.player_id = p.id where p.id = p_target);
end $$;
-- keys and items for some players, or for everybody
create or replace function public.hub_admin_gift(p_id bigint, p_token uuid, p_to bigint[], p_all boolean, p_keys bigint, p_items jsonb, p_msg text) returns json language plpgsql security definer set search_path to 'public' as $$
declare ids bigint[]; it jsonb := public.hub_items_ok(p_items); k bigint := least(greatest(coalesce(p_keys, 0), 0), 9000000000000000); m text := nullif(left(btrim(coalesce(p_msg, '')), 200), '');
begin
  if not public.rv_is_admin(p_id, p_token) then return json_build_object('ok', false, 'error', 'admin'); end if;
  if k = 0 and jsonb_array_length(it) = 0 then return json_build_object('ok', false, 'error', 'empty'); end if;
  select array_agg(id) into ids from public.pr_players where case when coalesce(p_all, false) then id <> p_id else id = any(coalesce(p_to, '{}')) end;
  if ids is null then return json_build_object('ok', false, 'error', 'player'); end if;
  perform set_config('hub.admin', '1', true);
  if k > 0 then
    insert into public.rv_stats (player_id) select unnest(ids) on conflict (player_id) do nothing;
    update public.rv_stats set coins = least(9000000000000000::numeric, coins::numeric + k)::bigint, updated_at = now() where player_id = any(ids);
  end if;
  if jsonb_array_length(it) > 0 then perform public.hub_give_items(ids, it); end if;
  insert into public.hub_inbox (to_id, keys, items, msg) select unnest(ids), k, it, m;
  perform public.hub_note('gift', case when array_length(ids, 1) = 1 then ids[1] end, jsonb_build_object('n', array_length(ids, 1), 'all', coalesce(p_all, false), 'keys', k, 'items', it, 'msg', m));
  return json_build_object('ok', true, 'n', array_length(ids, 1), 'keys', k, 'items', jsonb_array_length(it));
end $$;
create or replace function public.hub_admin_take(p_id bigint, p_token uuid, p_target bigint, p_game text, p_item text) returns json language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.rv_is_admin(p_id, p_token) then return json_build_object('ok', false, 'error', 'admin'); end if;
  if p_game = 'rift' then update public.rv_stats set owned = array_remove(owned, p_item), updated_at = now() where player_id = p_target; else delete from public.hub_owned where player_id = p_target and game = p_game and item = p_item; end if;
  perform public.hub_note('take', p_target, jsonb_build_object('game', p_game, 'item', p_item));
  return json_build_object('ok', true);
end $$;
create or replace function public.hub_admin_keys(p_id bigint, p_token uuid, p_target bigint, p_keys bigint) returns json language plpgsql security definer set search_path to 'public' as $$
declare old bigint; k bigint := least(9000000000000000, greatest(0, coalesce(p_keys, 0)));
begin
  if not public.rv_is_admin(p_id, p_token) then return json_build_object('ok', false, 'error', 'admin'); end if;
  if not exists (select 1 from public.pr_players where id = p_target) then return json_build_object('ok', false, 'error', 'player'); end if;
  perform set_config('hub.admin', '1', true);
  insert into public.rv_stats (player_id) values (p_target) on conflict (player_id) do nothing;
  select coins into old from public.rv_stats where player_id = p_target for update;
  update public.rv_stats set coins = k, updated_at = now() where player_id = p_target;
  perform public.hub_note('keys', p_target, jsonb_build_object('from', old, 'to', k));
  return json_build_object('ok', true, 'keys', k);
end $$;
create or replace function public.hub_admin_name(p_id bigint, p_token uuid, p_target bigint, p_name text) returns json language plpgsql security definer set search_path to 'public' as $$
declare t text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')); old text := public.rv_dname(p_target); err text;
begin
  if not public.rv_is_admin(p_id, p_token) then return json_build_object('ok', false, 'error', 'admin'); end if;
  if old is null then return json_build_object('ok', false, 'error', 'player'); end if;
  if t = '' then t := 'Player ' || p_target; else err := public.pr_name_error(t); if err is not null then return json_build_object('ok', false, 'error', err); end if; end if;
  if exists (select 1 from public.pr_players p left join public.rv_stats s on s.player_id = p.id where p.id <> p_target and lower(coalesce(s.rv_name, p.name)) = lower(t)) then return json_build_object('ok', false, 'error', 'taken'); end if;
  begin update public.pr_players set name = t, updated_at = now() where id = p_target; exception when unique_violation then return json_build_object('ok', false, 'error', 'taken'); end;
  update public.rv_stats set rv_name = t, updated_at = now() where player_id = p_target;
  perform public.hub_note('name', p_target, jsonb_build_object('from', old, 'to', t));
  return json_build_object('ok', true, 'name', t);
end $$;
-- p_games: ['*'] is every game. p_minutes 0 is forever
create or replace function public.hub_admin_ban(p_id bigint, p_token uuid, p_target bigint, p_games text[], p_minutes integer, p_reason text) returns json language plpgsql security definer set search_path to 'public' as $$
declare u timestamptz; why text := nullif(left(btrim(coalesce(p_reason, '')), 500), ''); gs text[];
begin
  if not public.rv_is_admin(p_id, p_token) then return json_build_object('ok', false, 'error', 'admin'); end if;
  if exists (select 1 from public.rv_admin where player_id = p_target) then return json_build_object('ok', false, 'error', 'owner'); end if;
  if not exists (select 1 from public.pr_players where id = p_target) then return json_build_object('ok', false, 'error', 'player'); end if;
  gs := case when p_games is null or '*' = any(p_games) then array['*'] else (select array_agg(g) from unnest(p_games) g where g ~ '^[a-z]{2,12}$') end;
  if gs is null then return json_build_object('ok', false, 'error', 'game'); end if;
  u := case when coalesce(p_minutes, 0) <= 0 then 'infinity'::timestamptz else now() + make_interval(mins => p_minutes) end;
  insert into public.hub_bans (player_id, game, until, reason) select p_target, unnest(gs), u, why on conflict (player_id, game) do update set until = excluded.until, reason = excluded.reason, at = now();
  -- the games that check bans on the server themselves
  if gs && array['*', 'rift'] then insert into public.rv_stats (player_id) values (p_target) on conflict (player_id) do nothing; update public.rv_stats set banned_until = u, ban_reason = why where player_id = p_target; end if;
  if gs && array['*', 'chess'] then insert into public.cc_bans (player_id, until, reason, by_id, created_at) values (p_target, case when u = 'infinity' then null else u end, left(why, 200), p_id, now()) on conflict (player_id) do update set until = excluded.until, reason = excluded.reason, by_id = excluded.by_id, created_at = now(); update public.cc_games set status = 'cancelled', updated_at = now() where status = 'waiting' and seeker = p_target; end if;
  perform public.hub_note('ban', p_target, jsonb_build_object('games', to_jsonb(gs), 'minutes', coalesce(p_minutes, 0), 'reason', why));
  return json_build_object('ok', true, 'until', u);
end $$;
create or replace function public.hub_admin_unban(p_id bigint, p_token uuid, p_target bigint, p_game text) returns json language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.rv_is_admin(p_id, p_token) then return json_build_object('ok', false, 'error', 'admin'); end if;
  delete from public.hub_bans where player_id = p_target and (p_game is null or game = p_game);
  if p_game is null or p_game in ('*', 'rift') then update public.rv_stats set banned_until = null, ban_reason = null where player_id = p_target; end if;
  if p_game is null or p_game in ('*', 'chess') then delete from public.cc_bans where player_id = p_target; end if;
  perform public.hub_note('unban', p_target, jsonb_build_object('game', p_game));
  return json_build_object('ok', true);
end $$;
create or replace function public.hub_admin_bans(p_id bigint, p_token uuid) returns json language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.rv_is_admin(p_id, p_token) then return json_build_object('ok', false, 'error', 'admin'); end if;
  return json_build_object('ok', true, 'rows', coalesce((select json_agg(json_build_object('id', b.player_id, 'name', public.rv_dname(b.player_id), 'game', b.game, 'until', b.until, 'reason', b.reason, 'at', b.at) order by b.at desc nulls last) from (
    select player_id, game, until, reason, at from public.hub_bans where until > now()
    union all select s.player_id, 'rift', s.banned_until, s.ban_reason, null from public.rv_stats s where s.banned_until > now() and not exists (select 1 from public.hub_bans h where h.player_id = s.player_id and h.game in ('*', 'rift') and h.until > now())) b), '[]'::json));
end $$;
-- codes: the table rv_codes stays, items of the other games and the end time are kept beside it
create or replace function public.hub_admin_code_make(p_id bigint, p_token uuid, p_code text, p_keys bigint, p_items jsonb, p_max integer, p_hours integer) returns json language plpgsql security definer set search_path to 'public' as $$
declare c text := upper(btrim(coalesce(p_code, ''))); it jsonb := public.hub_items_ok(p_items); k bigint := least(greatest(coalesce(p_keys, 0), 0), 9000000000000000);
begin
  if not public.rv_is_admin(p_id, p_token) then return json_build_object('ok', false, 'error', 'admin'); end if;
  if c !~ '^[A-Z0-9_-]{3,24}$' then return json_build_object('ok', false, 'error', 'code'); end if;
  if k = 0 and jsonb_array_length(it) = 0 then return json_build_object('ok', false, 'error', 'empty'); end if;
  begin insert into public.rv_codes (code, coins, item, max_uses) values (c, k, null, least(greatest(coalesce(p_max, 0), 0), 1000000)); exception when unique_violation then return json_build_object('ok', false, 'error', 'exists'); end;
  insert into public.hub_code_extra (code, items, ends) values (c, it, case when coalesce(p_hours, 0) > 0 then now() + make_interval(hours => p_hours) end);
  perform public.hub_note('code', null, jsonb_build_object('code', c, 'keys', k, 'items', it, 'max', p_max, 'hours', p_hours));
  return json_build_object('ok', true, 'code', c);
end $$;
create or replace function public.hub_admin_codes(p_id bigint, p_token uuid) returns json language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.rv_is_admin(p_id, p_token) then return json_build_object('ok', false, 'error', 'admin'); end if;
  return json_build_object('ok', true, 'rows', coalesce((select json_agg(json_build_object('code', c.code, 'keys', c.coins, 'items', coalesce(e.items, '[]'::jsonb) || case when c.item is null then '[]'::jsonb else jsonb_build_array(jsonb_build_object('game', 'rift', 'item', c.item)) end, 'max', c.max_uses, 'uses', c.uses, 'on', c.active, 'ends', e.ends, 'at', c.created_at,
    'who', (select coalesce(json_agg(public.rv_dname(r.player_id)), '[]') from (select player_id from public.rv_redeems where code = c.code order by at desc limit 8) r)) order by c.created_at desc) from public.rv_codes c left join public.hub_code_extra e on e.code = c.code), '[]'::json));
end $$;
create or replace function public.hub_admin_code_set(p_id bigint, p_token uuid, p_code text, p_do text) returns json language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.rv_is_admin(p_id, p_token) then return json_build_object('ok', false, 'error', 'admin'); end if;
  if p_do = 'delete' then delete from public.rv_codes where code = p_code; else update public.rv_codes set active = (p_do = 'on') where code = p_code; end if;
  perform public.hub_note('code_' || case when p_do in ('delete', 'on') then p_do else 'off' end, null, jsonb_build_object('code', p_code));
  return json_build_object('ok', true);
end $$;
create or replace function public.hub_code_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare e public.hub_code_extra;
begin
  if exists (select 1 from public.hub_bans where player_id = new.player_id and game = '*' and until > now()) then raise exception 'banned'; end if;
  select * into e from public.hub_code_extra where code = new.code;
  if found then
    if e.ends is not null and e.ends <= now() then raise exception 'ended'; end if;
    if jsonb_array_length(e.items) > 0 then perform public.hub_give_items(array[new.player_id], e.items); insert into public.hub_inbox (to_id, items) values (new.player_id, e.items); end if;
  end if;
  return new;
end $$;
revoke all on function public.hub_code_trg() from public, anon, authenticated;
create or replace trigger hub_code_give after insert on public.rv_redeems for each row execute function public.hub_code_trg();
-- somebody who is banned from everything can not earn keys (the owner can still give them)
create or replace function public.hub_ban_keys_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.coins > old.coins and coalesce(current_setting('hub.admin', true), '') <> '1' and exists (select 1 from public.hub_bans where player_id = new.player_id and game = '*' and until > now()) then new.coins := old.coins; end if;
  return new;
end $$;
revoke all on function public.hub_ban_keys_trg() from public, anon, authenticated;
create or replace trigger hub_ban_keys before update of coins on public.rv_stats for each row execute function public.hub_ban_keys_trg();
-- news on top of the hub, closing a game for repairs, shared Crown Dash levels, history
create or replace function public.hub_admin_news(p_id bigint, p_token uuid, p_txt text, p_hours integer, p_off bigint) returns json language plpgsql security definer set search_path to 'public' as $$
declare t text := left(btrim(coalesce(p_txt, '')), 200);
begin
  if not public.rv_is_admin(p_id, p_token) then return json_build_object('ok', false, 'error', 'admin'); end if;
  if p_off is not null then delete from public.hub_news where id = p_off; perform public.hub_note('news_off', null, null); return json_build_object('ok', true); end if;
  if t = '' then return json_build_object('ok', false, 'error', 'empty'); end if;
  insert into public.hub_news (txt, until) values (t, now() + make_interval(hours => least(greatest(coalesce(p_hours, 24), 1), 8760)));
  perform public.hub_note('news', null, jsonb_build_object('txt', t, 'hours', p_hours));
  return json_build_object('ok', true);
end $$;
create or replace function public.hub_admin_close(p_id bigint, p_token uuid, p_game text, p_shut boolean, p_msg text) returns json language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.rv_is_admin(p_id, p_token) then return json_build_object('ok', false, 'error', 'admin'); end if;
  if p_game !~ '^[a-z]{2,12}$' or p_game = 'hub' then return json_build_object('ok', false, 'error', 'game'); end if;
  if p_shut then insert into public.hub_closed (game, msg) values (p_game, nullif(left(btrim(coalesce(p_msg, '')), 200), '')) on conflict (game) do update set msg = excluded.msg, at = now(); else delete from public.hub_closed where game = p_game; end if;
  perform public.hub_note(case when p_shut then 'close' else 'open' end, null, jsonb_build_object('game', p_game, 'msg', p_msg));
  return json_build_object('ok', true);
end $$;
create or replace function public.hub_admin_levels(p_id bigint, p_token uuid, p_q text) returns json language plpgsql security definer set search_path to 'public' as $$
declare q text := btrim(coalesce(p_q, ''));
begin
  if not public.rv_is_admin(p_id, p_token) then return json_build_object('ok', false, 'error', 'admin'); end if;
  return json_build_object('ok', true, 'rows', coalesce((select json_agg(x) from (select id, name, description, author_id, author_name, is_public, featured, plays, likes, objects, created_at from public.gd_levels where (is_public or q <> '') and (q = '' or name ilike '%' || q || '%' or author_name ilike '%' || q || '%') order by created_at desc limit 60) x), '[]'::json));
end $$;
create or replace function public.hub_admin_level(p_id bigint, p_token uuid, p_level bigint, p_public boolean, p_featured boolean) returns json language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.rv_is_admin(p_id, p_token) then return json_build_object('ok', false, 'error', 'admin'); end if;
  update public.gd_levels set is_public = coalesce(p_public, is_public), featured = coalesce(p_featured, featured) where id = p_level;
  perform public.hub_note('level', null, jsonb_build_object('level', p_level, 'public', p_public, 'featured', p_featured));
  return json_build_object('ok', true);
end $$;
create or replace function public.hub_admin_history(p_id bigint, p_token uuid, p_off integer) returns json language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.rv_is_admin(p_id, p_token) then return json_build_object('ok', false, 'error', 'admin'); end if;
  return json_build_object('ok', true, 'rows', coalesce((select json_agg(x) from (select id, what, target, case when target is not null then public.rv_dname(target) end as name, data, at from public.hub_admin_log order by id desc limit 60 offset greatest(coalesce(p_off, 0), 0)) x), '[]'::json));
end $$;
