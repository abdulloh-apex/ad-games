-- players can never need these rights, the games only use functions
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke truncate, references, trigger on tables from anon, authenticated;

create table if not exists public.hub_flags (key text primary key, val jsonb not null);
alter table public.hub_flags enable row level security;
revoke all on public.hub_flags from anon, authenticated;
insert into public.hub_flags values ('email_login', 'false') on conflict do nothing;

-- one signed-in person = one player. The email itself stays in auth.users and is never shown to anybody
create table if not exists public.hub_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  player_id bigint not null unique references public.pr_players(id) on delete cascade,
  created_at timestamptz not null default now(), last_at timestamptz not null default now()
);
alter table public.hub_accounts enable row level security;
revoke all on public.hub_accounts from anon, authenticated;

create or replace function public.acc_config() returns json language sql stable security definer set search_path to 'public' as $$
  select json_build_object('ok', true, 'email', coalesce((select val = 'true'::jsonb from public.hub_flags where key = 'email_login'), false))
$$;
create or replace function public.acc_ready() returns uuid language sql stable security definer set search_path to 'public' as $$
  select u.id from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until < now())
$$;
-- the player that belongs to me
create or replace function public.acc_me() returns json language plpgsql security definer set search_path to 'public' as $$
declare u uuid := public.acc_ready(); p public.pr_players;
begin
  if u is null then return json_build_object('ok', false, 'error', 'auth'); end if;
  select pl.* into p from public.hub_accounts a join public.pr_players pl on pl.id = a.player_id where a.user_id = u;
  if not found then return json_build_object('ok', true, 'linked', false); end if;
  update public.hub_accounts set last_at = now() where user_id = u;
  return json_build_object('ok', true, 'linked', true, 'id', p.id, 'token', p.token, 'name', p.name);
end $$;
-- first sign-in: the player of this device becomes my account. Later sign-ins: I get my own player back
create or replace function public.acc_link(p_id bigint, p_token uuid) returns json language plpgsql security definer set search_path to 'public' as $$
declare u uuid := public.acc_ready(); p public.pr_players; mine public.hub_accounts;
begin
  if u is null then return json_build_object('ok', false, 'error', 'auth'); end if;
  select * into mine from public.hub_accounts where user_id = u;
  if found then
    select * into p from public.pr_players where id = mine.player_id; update public.hub_accounts set last_at = now() where user_id = u;
    return json_build_object('ok', true, 'id', p.id, 'token', p.token, 'name', p.name, 'back', true);
  end if;
  select * into p from public.pr_players where id = p_id and token = p_token for update;
  if not found or exists (select 1 from public.hub_accounts where player_id = p_id) then
    insert into public.pr_players (name) values ('new ' || gen_random_uuid()) returning * into p;
    update public.pr_players set name = 'Player ' || p.id where id = p.id returning * into p;
  end if;
  begin insert into public.hub_accounts (user_id, player_id) values (u, p.id);
  exception when unique_violation then return public.acc_me(); end;
  return json_build_object('ok', true, 'id', p.id, 'token', p.token, 'name', p.name, 'new', true);
end $$;
-- a new secret for my player: every other device is signed out at once
create or replace function public.acc_others_out() returns json language plpgsql security definer set search_path to 'public' as $$
declare u uuid := public.acc_ready(); p public.pr_players;
begin
  if u is null then return json_build_object('ok', false, 'error', 'auth'); end if;
  update public.pr_players set token = gen_random_uuid(), updated_at = now() where id = (select player_id from public.hub_accounts where user_id = u) returning * into p;
  if not found then return json_build_object('ok', false, 'error', 'none'); end if;
  return json_build_object('ok', true, 'id', p.id, 'token', p.token, 'name', p.name);
end $$;
-- forget my email. The player and all its things stay on this device
create or replace function public.acc_delete() returns json language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null then return json_build_object('ok', false, 'error', 'auth'); end if;
  delete from auth.users where id = auth.uid(); return json_build_object('ok', true);
end $$;
-- does this player already have a sign-in? (only the player itself can ask)
create or replace function public.acc_state(p_id bigint, p_token uuid) returns json language sql stable security definer set search_path to 'public' as $$
  select json_build_object('ok', public.rv_auth(p_id, p_token), 'linked', public.rv_auth(p_id, p_token) and exists (select 1 from public.hub_accounts where player_id = p_id))
$$;
revoke all on function public.acc_ready(), public.acc_me(), public.acc_link(bigint, uuid), public.acc_others_out(), public.acc_delete(), public.acc_config(), public.acc_state(bigint, uuid) from public, anon, authenticated;
grant execute on function public.acc_me(), public.acc_link(bigint, uuid), public.acc_others_out(), public.acc_delete() to authenticated;
grant execute on function public.acc_config(), public.acc_state(bigint, uuid) to anon, authenticated;
