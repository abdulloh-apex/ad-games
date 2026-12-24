-- Dec 24: Key Booths: everybody has a booth by himself, the booth of the owner is always open, players who are online anywhere on AD Games are shown,
-- booths remember their look and hand sign, lists of the best givers, and new booths and signs in the store.
alter table public.hub_booths add column if not exists skin text not null default 's_wood', add column if not exists sign text not null default 'h_card', add column if not exists words int not null default 0, add column if not exists flags int not null default 0;

create or replace function public.hub_booth_look(p_id bigint, p_token uuid, p_skin text, p_sign text, p_words int, p_flags int) returns json language plpgsql security definer set search_path to 'public' as $f$
declare boss boolean; sk text := 's_wood'; si text := 'h_card'; f int := 0; w int := least(greatest(coalesce(p_words, 0), 0), 30);
begin
  if not public.rv_auth(p_id, p_token) then return json_build_object('ok', false, 'error', 'auth'); end if;
  boss := public.ch_boss(p_id);
  if p_skin ~ '^s_[a-z]{2,12}$' and (boss or exists (select 1 from public.hub_owned where player_id = p_id and game = 'booths' and item = p_skin)) then sk := p_skin; end if;
  if p_sign = 'h_none' or (p_sign ~ '^h_[a-z]{2,12}$' and (boss or exists (select 1 from public.hub_owned where player_id = p_id and game = 'booths' and item = p_sign))) then si := p_sign; end if;
  select coalesce(sum(b), 0) into f from (values (1, 'p_sign'), (2, 'p_ball'), (4, 'p_spot')) v(b, k) where (coalesce(p_flags, 0) & b) > 0 and (boss or exists (select 1 from public.hub_owned where player_id = p_id and game = 'booths' and item = k));
  if boss then f := f | (coalesce(p_flags, 0) & 8); end if;
  insert into public.hub_booths (player_id, msg, goal, color, open, updated_at, skin, sign, words, flags) values (p_id, '', 1000, (array['gold','pink','blue','green','purple','red'])[1 + (p_id % 6)::int], true, now(), sk, si, w, f)
  on conflict (player_id) do update set skin = excluded.skin, sign = excluded.sign, words = excluded.words, flags = excluded.flags;
  return json_build_object('ok', true, 'skin', sk, 'sign', si);
end $f$;

create or replace function public.hub_booths_looks(p_ids bigint[]) returns json language sql stable security definer set search_path to 'public' as $f$
  select coalesce(json_agg(json_build_object('id', l.player_id, 'look', l.look)), '[]'::json) from public.rv_looks l where l.player_id = any (p_ids[1:40])
$f$;

create or replace function public.hub_booths_list(p_id bigint, p_token uuid) returns json language plpgsql security definer set search_path to 'public' as $f$
declare ok boolean := public.rv_auth(p_id, p_token); was timestamptz; aw json;
begin
  if ok then
    insert into public.rv_stats (player_id) values (p_id) on conflict (player_id) do nothing;
    insert into public.hub_booths (player_id, msg, goal, color, open, updated_at) values (p_id, '', 1000, (array['gold','pink','blue','green','purple','red'])[1 + (p_id % 6)::int], true, now()) on conflict (player_id) do nothing;
    select updated_at into was from public.hub_booths where player_id = p_id;
    if was < now() - interval '60 seconds' then
      select json_build_object('n', count(*), 'amount', coalesce(sum(amount), 0), 'names', (select string_agg(n, ', ') from (select public.rv_dname(from_id) n from public.hub_donations where to_id = p_id and at > was and at <= now() - interval '30 seconds' group by from_id order by sum(amount) desc limit 3) q)) into aw from public.hub_donations where to_id = p_id and at > was and at <= now() - interval '30 seconds';
    end if;
    update public.hub_booths set updated_at = now() where player_id = p_id;
  end if;
  return json_build_object('ok', true,
    'booths', coalesce((select json_agg(x) from (
      select p.id, public.rv_dname(p.id) name, coalesce(b.msg, '') msg, coalesce(b.goal, 1000) goal, coalesce(b.raised, 0) raised, coalesce(b.color, (array['gold','pink','blue','green','purple','red'])[1 + (p.id % 6)::int]) color, coalesce(b.skin, 's_wood') skin, coalesce(b.sign, 'h_card') sign, coalesce(b.words, 0) words, coalesce(b.flags, 0) flags,
        (ok and p.id = p_id) mine, a.player_id is not null boss, coalesce(h.seen > now() - interval '150 seconds' and coalesce(c.mode, 'on') <> 'off', false) "on", case when h.seen > now() - interval '150 seconds' and coalesce(c.mode, 'on') <> 'off' then h.game end play
      from (select player_id id from public.rv_admin union select player_id from public.hub_booths where open and updated_at > now() - interval '15 minutes' union select player_id from public.hub_presence where seen > now() - interval '150 seconds' union select p_id where ok) p
      join public.pr_players pl on pl.id = p.id left join public.hub_booths b on b.player_id = p.id left join public.rv_admin a on a.player_id = p.id left join public.hub_presence h on h.player_id = p.id left join public.ch_prof c on c.player_id = p.id left join public.rv_stats s on s.player_id = p.id
      where (coalesce(b.open, true) or a.player_id is not null) and (s.banned_until is null or s.banned_until < now()) and (coalesce(c.mode, 'on') <> 'off' or a.player_id is not null or (ok and p.id = p_id) or b.updated_at > now() - interval '15 minutes')
      order by (ok and p.id = p_id) desc, (a.player_id is not null) desc, coalesce(b.updated_at, h.seen) desc limit 40) x), '[]'::json),
    'feed', coalesce((select json_agg(y) from (select d.id, public.rv_dname(d.from_id) "from", public.rv_dname(d.to_id) "to", d.from_id, d.to_id, d.amount, d.at, extract(epoch from now() - d.at)::int age from public.hub_donations d order by d.id desc limit 12) y), '[]'::json),
    'top', json_build_object('gave', coalesce((select json_agg(g) from (select public.rv_dname(from_id) name, sum(amount) n from public.hub_donations group by from_id order by 2 desc limit 5) g), '[]'::json), 'got', coalesce((select json_agg(g) from (select public.rv_dname(player_id) name, raised n from public.hub_booths where raised > 0 order by raised desc limit 5) g), '[]'::json)),
    'got', case when ok then coalesce((select json_agg(z) from (select d.id, public.rv_dname(d.from_id) "from", d.amount from public.hub_donations d where d.to_id = p_id and d.at > now() - interval '30 seconds' order by d.id desc limit 10) z), '[]'::json) else '[]'::json end,
    'away', aw,
    'coins', case when ok then coalesce((select coins from public.rv_stats where player_id = p_id), 0) else null end);
end $f$;

create or replace function public.hub_donate(p_id bigint, p_token uuid, p_to bigint, p_amount integer) returns json language plpgsql security definer set search_path to 'public' as $f$
declare c bigint; r bigint; amt integer;
begin
  if not public.rv_auth(p_id, p_token) then return json_build_object('ok', false, 'error', 'auth'); end if;
  if p_to = p_id then return json_build_object('ok', false, 'error', 'self'); end if;
  if coalesce(p_amount, 0) < 1 or p_amount > 100000000 then return json_build_object('ok', false, 'error', 'amount'); end if;
  if not exists (select 1 from public.pr_players where id = p_to) then return json_build_object('ok', false, 'error', 'player'); end if;
  -- a player who never opened a booth can get keys too; only somebody who closed his booth can not. The booth of the owner always takes gifts
  insert into public.hub_booths (player_id, msg, goal, color, open, updated_at) values (p_to, '', 1000, (array['gold','pink','blue','green','purple','red'])[1 + (p_to % 6)::int], true, now() - interval '1 day') on conflict (player_id) do nothing;
  if not public.ch_boss(p_to) and not exists (select 1 from public.hub_booths where player_id = p_to and open) then return json_build_object('ok', false, 'error', 'closed'); end if;
  if exists (select 1 from public.hub_donations where from_id = p_id and at > now() - interval '1 second') then return json_build_object('ok', false, 'error', 'slow'); end if;
  insert into public.rv_stats (player_id) values (p_id), (p_to) on conflict (player_id) do nothing;
  -- lock both rows in id order so two gifts at once cannot deadlock
  perform 1 from public.rv_stats where player_id in (p_id, p_to) order by player_id for update;
  select coalesce(coins, 0) into c from public.rv_stats where player_id = p_id;
  if coalesce(c, 0) < p_amount then return json_build_object('ok', false, 'error', 'keys', 'coins', coalesce(c, 0)); end if;
  select coalesce(coins, 0) into r from public.rv_stats where player_id = p_to;
  amt := least(p_amount::bigint, 9000000000000000 - r)::integer;
  if amt <= 0 then return json_build_object('ok', false, 'error', 'full'); end if;
  update public.rv_stats set coins = coins - amt, updated_at = now() where player_id = p_id returning coins into c;
  update public.rv_stats set coins = coalesce(coins, 0) + amt, updated_at = now() where player_id = p_to;
  update public.hub_booths set raised = raised + amt where player_id = p_to;
  insert into public.hub_donations (from_id, to_id, amount) values (p_id, p_to, amt);
  return json_build_object('ok', true, 'amount', amt, 'coins', c);
end $f$;

revoke all on function public.hub_booth_look(bigint, uuid, text, text, int, int), public.hub_booths_looks(bigint[]) from public;
grant execute on function public.hub_booth_look(bigint, uuid, text, text, int, int), public.hub_booths_looks(bigint[]) to anon, authenticated;
insert into public.hub_shop (game, item, price) select 'booths', split_part(x, ':', 1), split_part(x, ':', 2)::bigint from unnest(string_to_array('s_lemon:180 s_pizza:380 s_ship:1100 s_castle:1400 s_aqua:1700 s_ufo:2100 s_ice:2600 s_train:3200 s_vault:4500 s_palace:9000 h_paddle:80 h_wood:150 h_heart:220 h_bubble:300 h_arrow:400 h_star:550 h_lights:800 h_banner:1200 h_key:1800 h_screen:2800 h_gold:4500 h_sky:9000', ' ')) x on conflict (game, item) do update set price = excluded.price;
