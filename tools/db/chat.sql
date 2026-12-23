-- AD Games chat: servers with channels, private chats, groups, answers, reactions, polls, profiles.
-- The games only use these functions. Every call checks who you are (rv_auth) and what you may do in that room (ch_role).
create table if not exists public.ch_servers (id bigint generated always as identity primary key, name text not null, icon text not null default '1f3ae', color text not null default '#2b5bd7', about text, owner bigint references public.pr_players(id) on delete set null, official boolean not null default false, code text unique, key uuid not null default gen_random_uuid(), at timestamptz not null default now());
create table if not exists public.ch_members (server_id bigint not null references public.ch_servers(id) on delete cascade, player_id bigint not null references public.pr_players(id) on delete cascade, role text not null default 'member', at timestamptz not null default now(), primary key (server_id, player_id));
create index if not exists ch_members_p on public.ch_members (player_id);
create table if not exists public.ch_out (server_id bigint not null references public.ch_servers(id) on delete cascade, player_id bigint not null, at timestamptz not null default now(), primary key (server_id, player_id));
create table if not exists public.ch_rooms (id bigint generated always as identity primary key, server_id bigint references public.ch_servers(id) on delete cascade, kind text not null default 'text', name text, topic text, cat text, pos int not null default 0, slow int not null default 0, key uuid not null default gen_random_uuid(), a bigint references public.pr_players(id) on delete cascade, b bigint references public.pr_players(id) on delete cascade, owner bigint, last_id bigint not null default 0, last_at timestamptz, at timestamptz not null default now());
create unique index if not exists ch_rooms_dm on public.ch_rooms (a, b) where kind = 'dm';
create index if not exists ch_rooms_s on public.ch_rooms (server_id);
create table if not exists public.ch_in (room_id bigint not null references public.ch_rooms(id) on delete cascade, player_id bigint not null references public.pr_players(id) on delete cascade, at timestamptz not null default now(), primary key (room_id, player_id));
create index if not exists ch_in_p on public.ch_in (player_id);
create table if not exists public.ch_msgs (id bigint generated always as identity primary key, room_id bigint not null references public.ch_rooms(id) on delete cascade, sender bigint references public.pr_players(id) on delete cascade, kind text not null default 'text', txt text, reply bigint, root bigint, data jsonb, packs text[], answers int not null default 0, pinned boolean not null default false, gone boolean not null default false, edited timestamptz, at timestamptz not null default now());
create index if not exists ch_msgs_r on public.ch_msgs (room_id, id desc); create index if not exists ch_msgs_root on public.ch_msgs (root) where root is not null; create index if not exists ch_msgs_s on public.ch_msgs (sender, at desc);
create table if not exists public.ch_reacts (msg_id bigint not null references public.ch_msgs(id) on delete cascade, player_id bigint not null references public.pr_players(id) on delete cascade, emo text not null, big boolean not null default false, at timestamptz not null default now(), primary key (msg_id, player_id, emo));
create table if not exists public.ch_votes (msg_id bigint not null references public.ch_msgs(id) on delete cascade, player_id bigint not null references public.pr_players(id) on delete cascade, opt int not null, primary key (msg_id, player_id));
create table if not exists public.ch_reads (player_id bigint not null references public.pr_players(id) on delete cascade, room_id bigint not null references public.ch_rooms(id) on delete cascade, last bigint not null default 0, quiet boolean not null default false, primary key (player_id, room_id));
create table if not exists public.ch_prof (player_id bigint primary key references public.pr_players(id) on delete cascade, bio text, mood text, emo text, mode text not null default 'on', deco text, fx text, plate text, color text, banner text, at timestamptz not null default now());
do $$ declare t text; begin foreach t in array array['ch_servers','ch_members','ch_out','ch_rooms','ch_in','ch_msgs','ch_reacts','ch_votes','ch_reads','ch_prof'] loop execute format('alter table public.%I enable row level security', t); execute format('revoke all on public.%I from anon, authenticated', t); end loop; end $$;

-- ---- helpers, not open to the web
create or replace function public.ch_stop(p_id bigint, p_token uuid) returns text language sql stable security definer set search_path to 'public' as $$
  select case when not public.rv_auth(p_id, p_token) then 'auth' when exists (select 1 from public.hub_bans where player_id = p_id and game in ('*', 'chat') and until > now()) then 'banned' end $$;
create or replace function public.ch_boss(p bigint) returns boolean language sql stable security definer set search_path to 'public' as $$ select exists (select 1 from public.rv_admin where player_id = p) $$;
-- owner, mod, member or null
create or replace function public.ch_role(p bigint, p_room bigint) returns text language sql stable security definer set search_path to 'public' as $$
  select case when r.server_id is null then case when exists (select 1 from public.ch_in i where i.room_id = r.id and i.player_id = p) then case when r.owner = p then 'owner' else 'member' end end
    else (select case when public.ch_boss(p) then 'owner' else m.role end from public.ch_members m where m.server_id = r.server_id and m.player_id = p) end from public.ch_rooms r where r.id = p_room $$;
create or replace function public.ch_srole(p bigint, p_server bigint) returns text language sql stable security definer set search_path to 'public' as $$ select case when public.ch_boss(p) then 'owner' else m.role end from public.ch_members m where m.server_id = p_server and m.player_id = p $$;
create or replace function public.ch_person(p bigint) returns json language sql stable security definer set search_path to 'public' as $$
  select json_build_object('id', pl.id, 'name', coalesce(s.rv_name, pl.name), 'look', l.look, 'deco', f.deco, 'plate', f.plate, 'color', f.color, 'mood', f.mood, 'emo', f.emo, 'boss', public.ch_boss(pl.id),
    'mode', case when f.mode = 'off' or not coalesce(h.seen > now() - interval '150 seconds' or s.last_seen > now() - interval '75 seconds', false) then 'off' else coalesce(f.mode, 'on') end, 'play', case when coalesce(f.mode, 'on') <> 'off' and h.seen > now() - interval '150 seconds' and h.game not in ('hub', 'chat') then h.game end)
  from public.pr_players pl left join public.rv_stats s on s.player_id = pl.id left join public.rv_looks l on l.player_id = pl.id left join public.ch_prof f on f.player_id = pl.id left join public.hub_presence h on h.player_id = pl.id where pl.id = p $$;
create or replace function public.ch_people_of(ids bigint[]) returns json language sql stable security definer set search_path to 'public' as $$ select coalesce(json_agg(public.ch_person(i)), '[]'::json) from (select distinct unnest(ids) i limit 260) x where i is not null $$;
create or replace function public.ch_msg(m public.ch_msgs, p bigint) returns json language sql stable security definer set search_path to 'public' as $$
  select json_build_object('id', m.id, 'room', m.room_id, 'by', m.sender, 'kind', m.kind, 'txt', m.txt, 'data', m.data, 'packs', m.packs, 'at', m.at, 'ed', m.edited is not null, 'gone', m.gone, 'pin', m.pinned, 'root', m.root, 'ans', m.answers,
    're', (select json_build_object('id', q.id, 'by', q.sender, 'txt', left(q.txt, 140), 'kind', q.kind, 'gone', q.gone) from public.ch_msgs q where q.id = m.reply),
    'rx', (select json_agg(json_build_object('e', emo, 'n', n, 'me', me, 'big', big) order by f) from (select emo, count(*) n, bool_or(player_id = p) me, bool_or(big) big, min(at) f from public.ch_reacts where msg_id = m.id group by emo) r),
    'votes', case when m.kind = 'poll' then (select json_object_agg(opt, n) from (select opt, count(*) n from public.ch_votes where msg_id = m.id group by opt) v) end, 'mine', case when m.kind = 'poll' then (select opt from public.ch_votes where msg_id = m.id and player_id = p) end) $$;
-- bad words, links and private things are not for channels where everybody reads
create or replace function public.ch_bad(t text, p_free boolean) returns text language sql immutable set search_path to 'public' as $$
  select case when public.rv_badword(t) then 'bad' when p_free then null
    when t ~* '(https?://|www\.|\m[a-z0-9-]+\.(com|net|org|io|gg|ru|uz|me|xyz|link|app|dev|info|site|online|shop|tk|ly|co|tv)\M)' and regexp_replace(t, 'https://abdulloh-apex\.github\.io/[^ ]*', '', 'gi') ~* '(https?://|www\.|\m[a-z0-9-]+\.(com|net|org|io|gg|ru|uz|me|xyz|link|app|dev|info|site|online|shop|tk|ly|co|tv)\M)' then 'link'
    when t ~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}' or t ~ '(\+?\d[ ().-]?){9,}' then 'private' end $$;
create or replace function public.ch_mask(t text) returns text language sql immutable set search_path to 'public' as $$ select string_agg(case when public.rv_badword(w) then repeat('*', least(8, length(w))) else w end, ' ' order by o) from unnest(string_to_array(t, ' ')) with ordinality x(w, o) $$;
create or replace function public.ch_plain(t text) returns text language sql immutable as $$ select nullif(btrim(regexp_replace(regexp_replace(regexp_replace(coalesce(t, ''), '[\u0000-\u0008\u000b-\u001f\u200b\u202a-\u202e\u2066-\u2069]', '', 'g'), '\n{3,}', E'\n\n', 'g'), ' {3,}', '  ', 'g')), '') $$;
create or replace function public.ch_dm_room(x bigint, y bigint) returns bigint language plpgsql security definer set search_path to 'public' as $$
declare r bigint; lo bigint := least(x, y); hi bigint := greatest(x, y);
begin
  select id into r from public.ch_rooms where kind = 'dm' and a = lo and b = hi;
  if r is null then
    insert into public.ch_rooms (kind, a, b) values ('dm', lo, hi) on conflict do nothing returning id into r;
    if r is null then select id into r from public.ch_rooms where kind = 'dm' and a = lo and b = hi; end if;
    insert into public.ch_in (room_id, player_id) values (r, lo), (r, hi) on conflict do nothing;
  end if; return r;
end $$;
create or replace function public.ch_put(p_room bigint, p_by bigint, p_kind text, p_txt text, p_reply bigint, p_root bigint, p_data jsonb) returns public.ch_msgs language plpgsql security definer set search_path to 'public' as $$
declare m public.ch_msgs;
begin
  insert into public.ch_msgs (room_id, sender, kind, txt, reply, root, data, packs) values (p_room, p_by, p_kind, p_txt, p_reply, p_root, p_data,
    case when p_by is null then null when public.ch_boss(p_by) then array['*'] else (select array_agg(item) from public.hub_owned where player_id = p_by and game = 'chat' and item like 'e\_%') end) returning * into m;
  update public.ch_rooms set last_id = m.id, last_at = now() where id = p_room;
  if p_root is not null then update public.ch_msgs set answers = answers + 1 where id = p_root; end if;
  if p_by is not null then insert into public.ch_reads (player_id, room_id, last) values (p_by, p_room, m.id) on conflict (player_id, room_id) do update set last = greatest(public.ch_reads.last, excluded.last); end if;
  return m;
end $$;
-- unread in one room: everything in private chats, only answers and my name in channels
create or replace function public.ch_pings(p bigint, p_room bigint, p_kind text, p_last bigint, p_name text) returns bigint language sql stable security definer set search_path to 'public' as $$
  select count(*) from (select 1 from public.ch_msgs m where m.room_id = p_room and m.id > p_last and m.sender is distinct from p and not m.gone and (p_kind in ('dm', 'group') or m.txt ilike '%@' || replace(replace(p_name, '\', '\\'), '_', '\_') || '%' or (m.txt ~ '@everyone\M' and public.ch_boss(m.sender)) or exists (select 1 from public.ch_msgs q where q.id = m.reply and q.sender = p)) limit 99) x $$;
revoke all on function public.ch_stop(bigint, uuid), public.ch_boss(bigint), public.ch_role(bigint, bigint), public.ch_srole(bigint, bigint), public.ch_person(bigint), public.ch_people_of(bigint[]), public.ch_msg(public.ch_msgs, bigint), public.ch_dm_room(bigint, bigint), public.ch_put(bigint, bigint, text, text, bigint, bigint, jsonb), public.ch_pings(bigint, bigint, text, bigint, text) from public, anon, authenticated;

-- ---- everything on the left side
create or replace function public.ch_home(p_id bigint, p_token uuid) returns json language plpgsql security definer set search_path to 'public' as $$
declare st text := public.ch_stop(p_id, p_token); nm text; b json;
begin
  if st = 'auth' then return json_build_object('ok', false, 'error', 'auth'); end if;
  if st = 'banned' then select json_build_object('until', until, 'reason', reason) into b from public.hub_bans where player_id = p_id and game in ('*', 'chat') and until > now() order by until desc limit 1; return json_build_object('ok', false, 'error', 'banned', 'ban', b); end if;
  nm := public.rv_dname(p_id);
  insert into public.ch_members (server_id, player_id, role) select s.id, p_id, case when public.ch_boss(p_id) then 'owner' else 'member' end from public.ch_servers s where s.official and not exists (select 1 from public.ch_members m where m.server_id = s.id and m.player_id = p_id) on conflict do nothing;
  return json_build_object('ok', true, 'me', public.ch_person(p_id), 'prof', (select row_to_json(f) from public.ch_prof f where f.player_id = p_id), 'coins', coalesce((select coins from public.rv_stats where player_id = p_id), 0),
    'own', case when public.ch_boss(p_id) then (select json_agg(item) from public.hub_shop where game = 'chat') else coalesce((select json_agg(item) from public.hub_owned where player_id = p_id and game = 'chat'), '[]'::json) end,
    'servers', coalesce((select json_agg(json_build_object('id', s.id, 'name', s.name, 'icon', s.icon, 'color', s.color, 'about', s.about, 'official', s.official, 'key', s.key, 'role', case when public.ch_boss(p_id) then 'owner' else m.role end, 'code', case when not s.official then s.code end, 'n', (select count(*) from public.ch_members z where z.server_id = s.id),
        'rooms', (select coalesce(json_agg(json_build_object('id', r.id, 'kind', r.kind, 'name', r.name, 'topic', r.topic, 'cat', r.cat, 'slow', r.slow, 'last', r.last_id, 'read', coalesce(d.last, 0), 'quiet', coalesce(d.quiet, false), 'pings', case when r.last_id > coalesce(d.last, 0) then public.ch_pings(p_id, r.id, r.kind, coalesce(d.last, 0), nm) else 0 end) order by r.pos, r.id), '[]'::json) from public.ch_rooms r left join public.ch_reads d on d.room_id = r.id and d.player_id = p_id where r.server_id = s.id)) order by s.official desc, m.at)
      from public.ch_members m join public.ch_servers s on s.id = m.server_id where m.player_id = p_id), '[]'::json),
    'rooms', coalesce((select json_agg(json_build_object('id', r.id, 'kind', r.kind, 'name', r.name, 'key', r.key, 'owner', r.owner, 'who', (select json_agg(z.player_id order by z.at) from public.ch_in z where z.room_id = r.id), 'last', r.last_id, 'at', r.last_at, 'read', coalesce(d.last, 0), 'quiet', coalesce(d.quiet, false), 'pings', case when r.last_id > coalesce(d.last, 0) then public.ch_pings(p_id, r.id, r.kind, coalesce(d.last, 0), nm) else 0 end,
        'end', (select json_build_object('by', x.sender, 'txt', left(x.txt, 90), 'kind', x.kind, 'gone', x.gone) from public.ch_msgs x where x.id = r.last_id)) order by r.last_at desc nulls last)
      from public.ch_in i join public.ch_rooms r on r.id = i.room_id left join public.ch_reads d on d.room_id = r.id and d.player_id = p_id where i.player_id = p_id and (r.kind = 'group' or r.last_id > 0)), '[]'::json),
    'friends', coalesce((select json_agg(json_build_object('id', case when f.a = p_id then f.b else f.a end, 'st', case when f.accepted then 'friends' when f.requester = p_id then 'sent' else 'incoming' end)) from public.rv_friends f where f.a = p_id or f.b = p_id), '[]'::json),
    'people', public.ch_people_of(array(select case when f.a = p_id then f.b else f.a end from public.rv_friends f where f.a = p_id or f.b = p_id union select z.player_id from public.ch_in i join public.ch_in z on z.room_id = i.room_id where i.player_id = p_id)));
end $$;
create or replace function public.ch_unread(p_id bigint, p_token uuid) returns json language plpgsql security definer set search_path to 'public' as $$
declare nm text; n bigint;
begin
  if public.ch_stop(p_id, p_token) is not null then return json_build_object('ok', false); end if; nm := public.rv_dname(p_id);
  select coalesce(sum(public.ch_pings(p_id, r.id, r.kind, coalesce(d.last, 0), nm)), 0) into n from (select room_id from public.ch_in where player_id = p_id union select r0.id from public.ch_members m join public.ch_rooms r0 on r0.server_id = m.server_id where m.player_id = p_id) q join public.ch_rooms r on r.id = q.room_id left join public.ch_reads d on d.room_id = r.id and d.player_id = p_id where r.last_id > coalesce(d.last, 0) and not coalesce(d.quiet, false);
  return json_build_object('ok', true, 'n', n);
end $$;
create or replace function public.ch_people(p_id bigint, p_token uuid, p_ids bigint[]) returns json language plpgsql security definer set search_path to 'public' as $$
begin if public.ch_stop(p_id, p_token) is not null then return json_build_object('ok', false, 'error', 'auth'); end if; return json_build_object('ok', true, 'people', public.ch_people_of(p_ids[1:200])); end $$;

-- ---- messages
create or replace function public.ch_list(p_id bigint, p_token uuid, p_room bigint, p_before bigint default null, p_after bigint default null, p_root bigint default null, p_known bigint[] default '{}') returns json language plpgsql security definer set search_path to 'public' as $$
declare st text := public.ch_stop(p_id, p_token); ro text; ms public.ch_msgs[];
begin
  if st is not null then return json_build_object('ok', false, 'error', st); end if; ro := public.ch_role(p_id, p_room); if ro is null then return json_build_object('ok', false, 'error', 'room'); end if;
  if p_after is not null then ms := array(select m from public.ch_msgs m where m.room_id = p_room and m.id > p_after and (p_root is null or m.root = p_root) order by m.id limit 80);
  else ms := array(select m from public.ch_msgs m where m.room_id = p_room and (p_before is null or m.id < p_before) and (case when p_root is null then m.root is null and not (m.gone and m.answers = 0) else m.root = p_root or m.id = p_root end) order by m.id desc limit 50); end if;
  return json_build_object('ok', true, 'role', ro, 'more', p_after is null and coalesce(array_length(ms, 1), 0) = 50, 'rows', coalesce((select json_agg(public.ch_msg(m, p_id) order by m.id) from unnest(ms) m), '[]'::json),
    'people', public.ch_people_of(array(select m.sender from unnest(ms) m where not (m.sender = any(p_known)) union select q.sender from unnest(ms) m join public.ch_msgs q on q.id = m.reply where not (q.sender = any(p_known)))));
end $$;
create or replace function public.ch_one(p_id bigint, p_token uuid, p_ids bigint[]) returns json language plpgsql security definer set search_path to 'public' as $$
begin
  if public.ch_stop(p_id, p_token) is not null then return json_build_object('ok', false, 'error', 'auth'); end if;
  return json_build_object('ok', true, 'rows', coalesce((select json_agg(public.ch_msg(m, p_id)) from public.ch_msgs m where m.id = any(p_ids[1:40]) and public.ch_role(p_id, m.room_id) is not null), '[]'::json));
end $$;
create or replace function public.ch_send(p_id bigint, p_token uuid, p_room bigint, p_kind text, p_txt text, p_reply bigint default null, p_root bigint default null, p_data jsonb default null) returns json language plpgsql security definer set search_path to 'public' as $$
declare st text := public.ch_stop(p_id, p_token); r public.ch_rooms; ro text; t text; e text; d jsonb; o text; ops jsonb := '[]'; w numeric; boss boolean;
begin
  if st is not null then return json_build_object('ok', false, 'error', st); end if; select * into r from public.ch_rooms where id = p_room; ro := public.ch_role(p_id, p_room); if ro is null then return json_build_object('ok', false, 'error', 'room'); end if; boss := public.ch_boss(p_id);
  if r.kind = 'news' and ro = 'member' then return json_build_object('ok', false, 'error', 'news'); end if;
  if r.kind = 'dm' and not public.rv_are_friends(r.a, r.b) then return json_build_object('ok', false, 'error', 'friends'); end if;
  if r.server_id is not null and public.rv_dname(p_id) ~* '^player ?[0-9]+$' then return json_build_object('ok', false, 'error', 'name'); end if;
  if not boss and ((select count(*) from public.ch_msgs where sender = p_id and at > now() - interval '10 seconds') >= 8 or (select count(*) from public.ch_msgs where sender = p_id and at > now() - interval '1 day') >= 2500) then return json_build_object('ok', false, 'error', 'fast'); end if;
  if r.slow > 0 and ro = 'member' then select r.slow - extract(epoch from now() - max(at)) into w from public.ch_msgs where sender = p_id and room_id = p_room; if w > 0 then return json_build_object('ok', false, 'error', 'slow', 'wait', ceil(w)); end if; end if;
  if p_root is not null and not exists (select 1 from public.ch_msgs where id = p_root and room_id = p_room and root is null) then p_root := null; end if;
  if p_reply is not null and not exists (select 1 from public.ch_msgs where id = p_reply and room_id = p_room and not gone) then p_reply := null; end if;
  t := left(public.ch_plain(p_txt), 1200);
  if p_kind = 'text' then if t is null then return json_build_object('ok', false, 'error', 'empty'); end if;
  elsif p_kind = 'sticker' then
    o := split_part(coalesce(p_data->>'s', ''), '_', 1); if coalesce(p_data->>'s', '') !~ '^[a-z]{2,8}_[a-z0-9]{1,12}$' then return json_build_object('ok', false, 'error', 'what'); end if;
    if o <> 'crew' and not boss and not exists (select 1 from public.hub_owned where player_id = p_id and game = 'chat' and item = 's_' || o) then return json_build_object('ok', false, 'error', 'own'); end if; t := null; d := jsonb_build_object('s', p_data->>'s');
  elsif p_kind = 'poll' then
    t := left(t, 140); for o in select left(public.ch_plain(x), 60) from jsonb_array_elements_text(case when jsonb_typeof(p_data->'o') = 'array' then p_data->'o' else '[]'::jsonb end) x limit 8 loop if o is not null then ops := ops || to_jsonb(o); end if; end loop;
    if t is null or jsonb_array_length(ops) < 2 then return json_build_object('ok', false, 'error', 'poll'); end if; d := jsonb_build_object('o', ops, 'end', now() + make_interval(hours => least(greatest(coalesce((p_data->>'h')::int, 24), 1), 168)));
  elsif p_kind = 'game' then if coalesce(p_data->>'g', '') !~ '^[a-z]{2,12}$' or coalesce(p_data->>'c', '') !~ '^[A-Z0-9]{0,8}$' then return json_build_object('ok', false, 'error', 'what'); end if; d := jsonb_build_object('g', p_data->>'g', 'c', p_data->>'c'); t := left(t, 100);
  elsif p_kind = 'fun' then
    d := case p_data->>'f' when 'dice' then jsonb_build_object('f', 'dice', 'v', 1 + floor(random() * 6)) when 'coin' then jsonb_build_object('f', 'coin', 'v', case when random() < .5 then 'heads' else 'tails' end) when 'number' then jsonb_build_object('f', 'number', 'v', 1 + floor(random() * 100)) when 'hands' then jsonb_build_object('f', 'hands', 'v', (array['rock', 'paper', 'scissors'])[1 + floor(random() * 3)::int]) when 'ball' then jsonb_build_object('f', 'ball', 'v', floor(random() * 12)) end;
    if d is null then return json_build_object('ok', false, 'error', 'what'); end if; t := left(t, 140);
  else return json_build_object('ok', false, 'error', 'what'); end if;
  if t is not null and not boss then e := public.ch_bad(t || case when p_kind = 'poll' then ' ' || (d->>'o') else '' end, r.server_id is null); if e is not null and r.server_id is not null then return json_build_object('ok', false, 'error', e); end if; if e = 'bad' then t := public.ch_mask(t); end if; end if;
  return json_build_object('ok', true, 'row', public.ch_msg(public.ch_put(p_room, p_id, p_kind, t, p_reply, p_root, d), p_id));
end $$;
create or replace function public.ch_edit(p_id bigint, p_token uuid, p_msg bigint, p_txt text) returns json language plpgsql security definer set search_path to 'public' as $$
declare st text := public.ch_stop(p_id, p_token); m public.ch_msgs; t text := left(public.ch_plain(p_txt), 1200); e text; pub boolean;
begin
  if st is not null then return json_build_object('ok', false, 'error', st); end if; select * into m from public.ch_msgs where id = p_msg and sender = p_id and kind = 'text' and not gone; if not found or public.ch_role(p_id, m.room_id) is null then return json_build_object('ok', false, 'error', 'room'); end if;
  if t is null then return json_build_object('ok', false, 'error', 'empty'); end if; select server_id is not null into pub from public.ch_rooms where id = m.room_id;
  if not public.ch_boss(p_id) then e := public.ch_bad(t, not pub); if e is not null and pub then return json_build_object('ok', false, 'error', e); end if; if e = 'bad' then t := public.ch_mask(t); end if; end if;
  update public.ch_msgs set txt = t, edited = now() where id = p_msg returning * into m; return json_build_object('ok', true, 'row', public.ch_msg(m, p_id));
end $$;
create or replace function public.ch_do(p_id bigint, p_token uuid, p_msg bigint, p_do text) returns json language plpgsql security definer set search_path to 'public' as $$
declare st text := public.ch_stop(p_id, p_token); m public.ch_msgs; ro text; priv boolean;
begin
  if st is not null then return json_build_object('ok', false, 'error', st); end if; select * into m from public.ch_msgs where id = p_msg; ro := public.ch_role(p_id, m.room_id); if m.id is null or ro is null then return json_build_object('ok', false, 'error', 'room'); end if; select server_id is null into priv from public.ch_rooms where id = m.room_id;
  if p_do = 'drop' then
    if m.sender is distinct from p_id and (priv or ro = 'member' or (public.ch_boss(m.sender) and not public.ch_boss(p_id))) then return json_build_object('ok', false, 'error', 'role'); end if;
    update public.ch_msgs set gone = true, txt = null, data = null, pinned = false where id = p_msg returning * into m; delete from public.ch_reacts where msg_id = p_msg;
  elsif p_do in ('pin', 'unpin') then if not priv and ro = 'member' then return json_build_object('ok', false, 'error', 'role'); end if; if p_do = 'pin' and (select count(*) from public.ch_msgs where room_id = m.room_id and pinned) >= 50 then return json_build_object('ok', false, 'error', 'many'); end if; update public.ch_msgs set pinned = (p_do = 'pin') where id = p_msg and not gone returning * into m;
  else return json_build_object('ok', false, 'error', 'what'); end if;
  return json_build_object('ok', true, 'row', public.ch_msg(m, p_id));
end $$;
create or replace function public.ch_react(p_id bigint, p_token uuid, p_msg bigint, p_emo text, p_on boolean, p_big boolean default false) returns json language plpgsql security definer set search_path to 'public' as $$
declare st text := public.ch_stop(p_id, p_token); m public.ch_msgs;
begin
  if st is not null then return json_build_object('ok', false, 'error', st); end if; select * into m from public.ch_msgs where id = p_msg and not gone; if not found or public.ch_role(p_id, m.room_id) is null or p_emo !~ '^[0-9a-f-]{2,30}$' then return json_build_object('ok', false, 'error', 'room'); end if;
  if p_on then
    if p_big and not public.ch_boss(p_id) and not exists (select 1 from public.hub_owned where player_id = p_id and game = 'chat' and item = 'x_burst') then return json_build_object('ok', false, 'error', 'own'); end if;
    if not exists (select 1 from public.ch_reacts where msg_id = p_msg and emo = p_emo) and (select count(distinct emo) from public.ch_reacts where msg_id = p_msg) >= 20 then return json_build_object('ok', false, 'error', 'many'); end if;
    if (select count(*) from public.ch_reacts where player_id = p_id and at > now() - interval '20 seconds') >= 25 then return json_build_object('ok', false, 'error', 'fast'); end if;
    insert into public.ch_reacts (msg_id, player_id, emo, big) values (p_msg, p_id, p_emo, coalesce(p_big, false)) on conflict (msg_id, player_id, emo) do update set big = public.ch_reacts.big or excluded.big;
  else delete from public.ch_reacts where msg_id = p_msg and player_id = p_id and emo = p_emo; end if;
  return json_build_object('ok', true, 'row', public.ch_msg(m, p_id));
end $$;
create or replace function public.ch_who(p_id bigint, p_token uuid, p_msg bigint) returns json language plpgsql security definer set search_path to 'public' as $$
begin
  if public.ch_stop(p_id, p_token) is not null or public.ch_role(p_id, (select room_id from public.ch_msgs where id = p_msg)) is null then return json_build_object('ok', false, 'error', 'room'); end if;
  return json_build_object('ok', true, 'rows', coalesce((select json_agg(json_build_object('e', emo, 'name', public.rv_dname(player_id)) order by at) from (select * from public.ch_reacts where msg_id = p_msg order by at limit 120) x), '[]'::json));
end $$;
create or replace function public.ch_vote(p_id bigint, p_token uuid, p_msg bigint, p_opt int) returns json language plpgsql security definer set search_path to 'public' as $$
declare st text := public.ch_stop(p_id, p_token); m public.ch_msgs;
begin
  if st is not null then return json_build_object('ok', false, 'error', st); end if; select * into m from public.ch_msgs where id = p_msg and kind = 'poll' and not gone; if not found or public.ch_role(p_id, m.room_id) is null then return json_build_object('ok', false, 'error', 'room'); end if;
  if (m.data->>'end')::timestamptz < now() then return json_build_object('ok', false, 'error', 'over'); end if; if p_opt is null or p_opt < 0 or p_opt >= jsonb_array_length(m.data->'o') then return json_build_object('ok', false, 'error', 'what'); end if;
  insert into public.ch_votes (msg_id, player_id, opt) values (p_msg, p_id, p_opt) on conflict (msg_id, player_id) do update set opt = excluded.opt; return json_build_object('ok', true, 'row', public.ch_msg(m, p_id));
end $$;
create or replace function public.ch_read(p_id bigint, p_token uuid, p_room bigint, p_last bigint, p_quiet boolean default null) returns json language plpgsql security definer set search_path to 'public' as $$
begin
  if public.ch_stop(p_id, p_token) is not null or public.ch_role(p_id, p_room) is null then return json_build_object('ok', false, 'error', 'room'); end if;
  insert into public.ch_reads (player_id, room_id, last, quiet) values (p_id, p_room, coalesce(p_last, 0), coalesce(p_quiet, false)) on conflict (player_id, room_id) do update set last = greatest(public.ch_reads.last, excluded.last), quiet = coalesce(p_quiet, public.ch_reads.quiet); return json_build_object('ok', true);
end $$;
create or replace function public.ch_find(p_id bigint, p_token uuid, p_room bigint, p_q text, p_pins boolean default false) returns json language plpgsql security definer set search_path to 'public' as $$
declare q text := '%' || replace(replace(replace(btrim(coalesce(p_q, '')), '\', '\\'), '%', '\%'), '_', '\_') || '%'; sid bigint; ms public.ch_msgs[];
begin
  if public.ch_stop(p_id, p_token) is not null or public.ch_role(p_id, p_room) is null then return json_build_object('ok', false, 'error', 'room'); end if; select server_id into sid from public.ch_rooms where id = p_room;
  if p_pins then ms := array(select m from public.ch_msgs m where m.room_id = p_room and m.pinned order by m.id desc limit 50);
  elsif length(q) < 4 then ms := '{}'; else ms := array(select m from public.ch_msgs m where not m.gone and (m.room_id = p_room or (sid is not null and m.room_id in (select id from public.ch_rooms where server_id = sid))) and m.txt ilike q order by m.id desc limit 40); end if;
  return json_build_object('ok', true, 'rows', coalesce((select json_agg(public.ch_msg(m, p_id) order by m.id desc) from unnest(ms) m), '[]'::json), 'people', public.ch_people_of(array(select m.sender from unnest(ms) m)));
end $$;

-- ---- private chats and groups
create or replace function public.ch_dm(p_id bigint, p_token uuid, p_with bigint) returns json language plpgsql security definer set search_path to 'public' as $$
declare st text := public.ch_stop(p_id, p_token); r bigint;
begin
  if st is not null then return json_build_object('ok', false, 'error', st); end if; if p_with = p_id or not public.rv_are_friends(p_id, p_with) then return json_build_object('ok', false, 'error', 'friends'); end if; r := public.ch_dm_room(p_id, p_with);
  return json_build_object('ok', true, 'room', (select json_build_object('id', id, 'kind', kind, 'key', key, 'who', json_build_array(a, b), 'last', last_id, 'at', last_at) from public.ch_rooms where id = r), 'people', public.ch_people_of(array[p_with]));
end $$;
create or replace function public.ch_group(p_id bigint, p_token uuid, p_room bigint, p_name text, p_add bigint[], p_kick bigint, p_leave boolean default false) returns json language plpgsql security definer set search_path to 'public' as $$
declare st text := public.ch_stop(p_id, p_token); r public.ch_rooms; n text := left(public.ch_plain(p_name), 30); x bigint; c int;
begin
  if st is not null then return json_build_object('ok', false, 'error', st); end if; if n is not null and public.rv_badword(n) then return json_build_object('ok', false, 'error', 'bad'); end if;
  if p_room is null then
    if (select count(*) from public.ch_rooms where kind = 'group' and owner = p_id and at > now() - interval '1 day') >= 10 then return json_build_object('ok', false, 'error', 'fast'); end if;
    if not exists (select 1 from unnest(p_add) i where public.rv_are_friends(p_id, i)) then return json_build_object('ok', false, 'error', 'friends'); end if;
    insert into public.ch_rooms (kind, name, owner, last_at) values ('group', n, p_id, now()) returning * into r; insert into public.ch_in (room_id, player_id) values (r.id, p_id); perform public.ch_put(r.id, null, 'system', public.rv_dname(p_id) || ' made this group', null, null, null);
  else select * into r from public.ch_rooms where id = p_room and kind = 'group'; if not found or public.ch_role(p_id, p_room) is null then return json_build_object('ok', false, 'error', 'room'); end if; if n is not null then update public.ch_rooms set name = n where id = r.id; end if; end if;
  if p_leave then delete from public.ch_in where room_id = r.id and player_id = p_id; if not exists (select 1 from public.ch_in where room_id = r.id) then delete from public.ch_rooms where id = r.id; else perform public.ch_put(r.id, null, 'system', public.rv_dname(p_id) || ' left', null, null, null); if r.owner = p_id then update public.ch_rooms set owner = (select player_id from public.ch_in where room_id = r.id order by at limit 1) where id = r.id; end if; end if; return json_build_object('ok', true); end if;
  if p_kick is not null and r.owner = p_id and p_kick <> p_id then delete from public.ch_in where room_id = r.id and player_id = p_kick; end if;
  select count(*) into c from public.ch_in where room_id = r.id;
  foreach x in array coalesce(p_add, '{}') loop exit when c >= 15; if public.rv_are_friends(p_id, x) and not exists (select 1 from public.ch_in where room_id = r.id and player_id = x) then insert into public.ch_in (room_id, player_id) values (r.id, x); c := c + 1; if p_room is not null then perform public.ch_put(r.id, null, 'system', public.rv_dname(p_id) || ' added ' || public.rv_dname(x), null, null, null); end if; end if; end loop;
  return json_build_object('ok', true, 'id', r.id);
end $$;

-- ---- servers
create or replace function public.ch_server(p_id bigint, p_token uuid, p_server bigint, p_do text, p_data jsonb default '{}') returns json language plpgsql security definer set search_path to 'public' as $$
declare st text := public.ch_stop(p_id, p_token); s public.ch_servers; ro text; n text := left(public.ch_plain(p_data->>'name'), 30); c text; t bigint := (p_data->>'who')::bigint; r public.ch_rooms; i int := 0; x text;
  newcode text := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
begin
  if st is not null then return json_build_object('ok', false, 'error', st); end if;
  if n is not null and public.ch_bad(n, false) is not null then return json_build_object('ok', false, 'error', 'bad'); end if;
  if public.ch_plain(p_data->>'about') is not null and public.ch_bad(p_data->>'about', false) is not null or public.ch_plain(p_data->>'topic') is not null and public.ch_bad(p_data->>'topic', false) is not null or public.ch_plain(p_data->>'cat') is not null and public.ch_bad(p_data->>'cat', false) is not null then return json_build_object('ok', false, 'error', 'bad'); end if;
  if p_do = 'make' then
    if public.rv_dname(p_id) ~* '^player ?[0-9]+$' then return json_build_object('ok', false, 'error', 'name'); end if; if n is null or length(n) < 2 then return json_build_object('ok', false, 'error', 'short'); end if;
    if (select count(*) from public.ch_servers where owner = p_id and not official) >= 5 then return json_build_object('ok', false, 'error', 'many'); end if;
    insert into public.ch_servers (name, icon, color, owner, code) values (n, coalesce(substring(p_data->>'icon' from '^[0-9a-f-]{2,30}$'), '1f3ae'), coalesce(substring(p_data->>'color' from '^#[0-9a-f]{6}$'), '#2b5bd7'), p_id, newcode) returning * into s; insert into public.ch_members values (s.id, p_id, 'owner');
    foreach x in array array['general', 'games', 'memes'] loop i := i + 1; insert into public.ch_rooms (server_id, name, cat, pos) values (s.id, x, 'Talk', i); end loop; perform public.ch_put((select min(id) from public.ch_rooms where server_id = s.id), null, 'system', 'Welcome to ' || s.name || '. Send your friends the invite code.', null, null, null);
    return json_build_object('ok', true, 'id', s.id);
  elsif p_do = 'join' then
    select * into s from public.ch_servers where code = upper(btrim(coalesce(p_data->>'code', ''))) and not official; if not found then return json_build_object('ok', false, 'error', 'code'); end if; if exists (select 1 from public.ch_out where server_id = s.id and player_id = p_id) then return json_build_object('ok', false, 'error', 'out'); end if;
    if (select count(*) from public.ch_members where player_id = p_id) >= 40 or (select count(*) from public.ch_members where server_id = s.id) >= 1000 then return json_build_object('ok', false, 'error', 'many'); end if;
    insert into public.ch_members values (s.id, p_id, 'member') on conflict do nothing; if found then perform public.ch_put((select id from public.ch_rooms where server_id = s.id and kind = 'text' order by pos, id limit 1), null, 'system', public.rv_dname(p_id) || ' joined', null, null, null); end if; return json_build_object('ok', true, 'id', s.id);
  end if;
  select * into s from public.ch_servers where id = p_server; ro := public.ch_srole(p_id, p_server); if s.id is null or ro is null then return json_build_object('ok', false, 'error', 'room'); end if;
  if p_do = 'crew' then return json_build_object('ok', true, 'rows', (select json_agg(json_build_object('id', m.player_id, 'role', case when public.ch_boss(m.player_id) then 'owner' else m.role end)) from (select z.* from public.ch_members z left join public.hub_presence h on h.player_id = z.player_id where z.server_id = s.id and (not s.official or z.role <> 'member' or h.seen > now() - interval '30 days') order by h.seen desc nulls last limit 250) m), 'people', public.ch_people_of(array(select z.player_id from public.ch_members z left join public.hub_presence h on h.player_id = z.player_id where z.server_id = s.id and (not s.official or z.role <> 'member' or h.seen > now() - interval '30 days') order by h.seen desc nulls last limit 250)));
  elsif p_do = 'leave' then if s.official or s.owner = p_id then return json_build_object('ok', false, 'error', 'role'); end if; delete from public.ch_members where server_id = s.id and player_id = p_id; return json_build_object('ok', true); end if;
  if ro = 'member' then return json_build_object('ok', false, 'error', 'role'); end if;
  if p_do = 'edit' and ro = 'owner' then update public.ch_servers set name = coalesce(n, name), icon = coalesce(substring(p_data->>'icon' from '^[0-9a-f-]{2,30}$'), icon), color = coalesce(substring(p_data->>'color' from '^#[0-9a-f]{6}$'), color), about = case when p_data ? 'about' then left(public.ch_plain(p_data->>'about'), 160) else about end where id = s.id;
  elsif p_do = 'code' then update public.ch_servers set code = newcode where id = s.id and not official;
  elsif p_do = 'drop' and ro = 'owner' and not s.official then delete from public.ch_servers where id = s.id;
  elsif p_do = 'room' then
    c := lower(regexp_replace(coalesce(n, ''), '\s+', '-', 'g')); if (p_data->>'id') is not null then select * into r from public.ch_rooms where id = (p_data->>'id')::bigint and server_id = s.id; if not found then return json_build_object('ok', false, 'error', 'room'); end if; end if;
    if coalesce((p_data->>'drop')::boolean, false) then if (select count(*) from public.ch_rooms where server_id = s.id) < 2 then return json_build_object('ok', false, 'error', 'last'); end if; delete from public.ch_rooms where id = r.id; return json_build_object('ok', true); end if;
    if length(c) < 2 or c ~ '[<>"#@]' then return json_build_object('ok', false, 'error', 'short'); end if;
    if r.id is null then if (select count(*) from public.ch_rooms where server_id = s.id) >= 40 then return json_build_object('ok', false, 'error', 'many'); end if; insert into public.ch_rooms (server_id, name, topic, cat, kind, slow, pos) values (s.id, c, left(public.ch_plain(p_data->>'topic'), 120), coalesce(left(public.ch_plain(p_data->>'cat'), 24), 'Talk'), case when p_data->>'kind' = 'news' then 'news' else 'text' end, least(greatest(coalesce((p_data->>'slow')::int, 0), 0), 3600), (select coalesce(max(pos), 0) + 1 from public.ch_rooms where server_id = s.id)) returning * into r;
    else update public.ch_rooms set name = c, topic = left(public.ch_plain(p_data->>'topic'), 120), cat = coalesce(left(public.ch_plain(p_data->>'cat'), 24), cat), kind = case when p_data->>'kind' = 'news' then 'news' else 'text' end, slow = least(greatest(coalesce((p_data->>'slow')::int, 0), 0), 3600) where id = r.id; end if; return json_build_object('ok', true, 'id', r.id);
  elsif p_do in ('mod', 'member', 'kick', 'out') then
    if t is null or t = p_id or t = s.owner or public.ch_boss(t) or (ro <> 'owner' and (p_do in ('mod', 'member') or public.ch_srole(t, s.id) <> 'member')) then return json_build_object('ok', false, 'error', 'role'); end if;
    if p_do in ('mod', 'member') then update public.ch_members set role = p_do where server_id = s.id and player_id = t; else if s.official then return json_build_object('ok', false, 'error', 'role'); end if; delete from public.ch_members where server_id = s.id and player_id = t; if p_do = 'out' then insert into public.ch_out values (s.id, t) on conflict do nothing; end if; end if;
  else return json_build_object('ok', false, 'error', 'role'); end if;
  return json_build_object('ok', true, 'id', s.id);
end $$;

-- ---- profiles
create or replace function public.ch_card(p_id bigint, p_token uuid, p_who bigint) returns json language plpgsql security definer set search_path to 'public' as $$
begin
  if public.ch_stop(p_id, p_token) is not null then return json_build_object('ok', false, 'error', 'auth'); end if; if not exists (select 1 from public.pr_players where id = p_who) then return json_build_object('ok', false, 'error', 'player'); end if;
  return json_build_object('ok', true, 'who', public.ch_person(p_who), 'prof', (select json_build_object('bio', bio, 'fx', fx, 'banner', banner) from public.ch_prof where player_id = p_who), 'since', (select created_at from public.pr_players where id = p_who), 'level', (select public.rv_level(xp) from public.rv_stats where player_id = p_who), 'wins', coalesce((select sum(wins) from public.hub_game_stats where player_id = p_who), 0) + coalesce((select wins from public.rv_stats where player_id = p_who), 0),
    'best', (select json_agg(x) from (select game, wins from public.hub_game_stats where player_id = p_who and wins > 0 order by wins desc limit 3) x), 'st', (select case when accepted then 'friends' when requester = p_id then 'sent' else 'incoming' end from public.rv_friends where a = least(p_id, p_who) and b = greatest(p_id, p_who)),
    'both', (select json_agg(json_build_object('id', s.id, 'name', s.name)) from public.ch_servers s where not s.official and exists (select 1 from public.ch_members m where m.server_id = s.id and m.player_id = p_id) and exists (select 1 from public.ch_members m where m.server_id = s.id and m.player_id = p_who)));
end $$;
create or replace function public.ch_prof_set(p_id bigint, p_token uuid, p_data jsonb) returns json language plpgsql security definer set search_path to 'public' as $$
declare st text := public.ch_stop(p_id, p_token); k text; v text; boss boolean := public.ch_boss(p_id);
begin
  if st is not null then return json_build_object('ok', false, 'error', st); end if; insert into public.ch_prof (player_id) values (p_id) on conflict do nothing;
  for k, v in select key, value from jsonb_each_text(p_data) loop
    if k in ('deco', 'fx', 'plate', 'color', 'banner') then
      if coalesce(v, '') <> '' and (v !~ '^[a-z]_[a-z0-9]{1,16}$' or (exists (select 1 from public.hub_shop where game = 'chat' and item = v) and not boss and not exists (select 1 from public.hub_owned where player_id = p_id and game = 'chat' and item = v))) then return json_build_object('ok', false, 'error', 'own'); end if;
      execute format('update public.ch_prof set %I = nullif($1, ''''), at = now() where player_id = $2', k) using v, p_id;
    elsif k in ('bio', 'mood') then v := left(public.ch_plain(v), case when k = 'bio' then 190 else 60 end); if v is not null and not boss and public.ch_bad(v, false) is not null then return json_build_object('ok', false, 'error', public.ch_bad(v, false)); end if; execute format('update public.ch_prof set %I = $1, at = now() where player_id = $2', k) using v, p_id;
    elsif k = 'emo' then update public.ch_prof set emo = substring(v from '^[0-9a-f-]{2,30}$') where player_id = p_id;
    elsif k = 'mode' and v in ('on', 'idle', 'dnd', 'off') then update public.ch_prof set mode = v where player_id = p_id; end if;
  end loop; return json_build_object('ok', true, 'me', public.ch_person(p_id), 'prof', (select row_to_json(f) from public.ch_prof f where f.player_id = p_id));
end $$;
