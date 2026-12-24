-- Dec 24: Storm Fists: keys for the quests of the day and for hidden treasures (each treasure once, each quest once a day)
create table if not exists public.hub_prizes (player_id bigint not null, game text not null, kind text not null, key text not null, day date not null, at timestamptz not null default now(), primary key (player_id, game, kind, key, day));
alter table public.hub_prizes enable row level security;
revoke all on public.hub_prizes from anon, authenticated;
create or replace function public.hub_prize(p_id bigint, p_token uuid, p_game text, p_kind text, p_key text) returns json language plpgsql security definer set search_path to 'public' as $f$
declare n int; k bigint; c int; it text; d date := current_date;
begin
  if not public.rv_auth(p_id, p_token) then return json_build_object('ok', false, 'error', 'auth'); end if;
  if p_game <> 'fists' then return json_build_object('ok', false, 'error', 'game'); end if;
  if p_kind = 'quest' and p_key ~ '^q[1-3]$' then n := 60;
  elsif p_kind = 'chest' and p_key ~ '^a_(city|bay|gorge|fair|sky)[1-4]$' then n := 50; d := date '2000-01-01';
  else return json_build_object('ok', false, 'error', 'key'); end if;
  insert into public.hub_prizes (player_id, game, kind, key, day) values (p_id, p_game, p_kind, p_key, d) on conflict do nothing;
  if not found then return json_build_object('ok', true, 'gained', 0); end if;
  insert into public.rv_stats (player_id) values (p_id) on conflict (player_id) do nothing;
  update public.rv_stats set coins = coalesce(coins, 0) + n, updated_at = now() where player_id = p_id returning coins into k;
  if p_kind = 'chest' then
    select count(*) into c from public.hub_prizes where player_id = p_id and game = p_game and kind = 'chest';
    if c >= 20 then insert into public.hub_owned (player_id, game, item) select p_id, 'fists', 'u_hunter' where not exists (select 1 from public.hub_owned where player_id = p_id and game = 'fists' and item = 'u_hunter'); it := 'u_hunter'; end if;
  end if;
  return json_build_object('ok', true, 'gained', n, 'coins', k, 'item', it);
end $f$;
revoke all on function public.hub_prize(bigint, uuid, text, text, text) from public;
grant execute on function public.hub_prize(bigint, uuid, text, text, text) to anon, authenticated;
insert into public.hub_shop (game, item, price) values ('fists', 'u_hunter', 6000) on conflict (game, item) do update set price = excluded.price;
