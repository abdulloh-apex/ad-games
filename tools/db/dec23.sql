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

-- PRICES: fair prices, worked out from how many keys an hour of play really gives. Weapons, owner things and everything from 9,999 up stay as they are.
do $$ begin if pg_get_functiondef('public.acc_config()'::regprocedure) like '%book%' then raise exception 'the new prices are already on'; end if; end $$;
create function public.tmp_neat(n numeric) returns int language sql immutable as $$ select (case when n < 60 then round(n / 5) * 5 when n < 250 then round(n / 10) * 10 when n < 1000 then round(n / 50) * 50 else round(n / 100) * 100 end)::int $$;
update public.rv_items set price = case split_part(id, '_', 1) when 'pet' then public.tmp_neat(150 + 5 * price) when 'au' then public.tmp_neat(4 * price) else greatest(10, public.tmp_neat((0.5 * power(price::float8, 1.35))::numeric)) end
  where price > 0 and price < 9999 and strpos(id, '_') > 0 and id <> 'h_headless' and id !~ '^ws_(doom|thunder|crownblade)_';
update public.rv_items i set price = v.p from (values
(240,'o_beach o_sunny'),
(250,'o_cloud o_bubble'),
(300,'o_pastel o_street o_stargirl o_cozy o_lilac an_bubbly'),
(350,'an_zombie'),
(400,'o_skullcap o_rocker o_beret o_frostwolf o_l_freekick'),
(450,'an_robot o_l_buzzerbeater o_l_koipond o_l_topscorer'),
(500,'o_emo o_greyhood o_silver o_l_kitchenboss o_l_oldschoolsprint'),
(550,'an_stylish o_l_quietlibrary o_l_fastbreak o_l_tidechaser o_l_pondprince o_l_bamboonap o_l_palmbay'),
(600,'an_toon o_l_homecomingking o_l_sharkweek o_l_doctorspark o_l_snowbunny o_l_honeybear o_l_nightclinic o_l_finishline'),
(650,'o_l_sugarbaker o_l_workshopelf o_l_ivyhall o_l_dinoday o_l_springmeadow o_l_softwings o_l_paintday'),
(700,'an_ninja o_l_headboy o_l_voltdunker o_l_sideb o_l_caseclosed o_l_denimdrifter o_l_farmfresh'),
(750,'o_l_pitlane o_l_halfpipehero o_l_snowday o_l_sundaygentleman o_l_forestmushroom o_l_losttemple'),
(800,'o_l_junglelens o_l_parismorning o_l_cherrypop'),
(850,'o_l_streetcaptain o_l_mainstagedj o_l_midnightstream o_l_cocoamorning o_l_highwayrebel o_l_raincheck o_l_cometkid o_l_poleposition o_l_foxshrine'),
(900,'o_l_velvetraven o_l_roadmovie o_l_beatmaker o_l_wanderingronin o_l_rooftopshadow o_l_mailpilot o_l_cityqueen'),
(950,'o_l_nightcourier o_l_trailscout o_l_lastlap o_l_pearlgala o_l_midnightgala o_l_rosegala o_l_jadecomet o_l_thegooddoctor'),
(1000,'an_hero o_l_elvenarcher o_l_encore'),
(1100,'o_l_emeraldgala o_l_clocktower'),
(1200,'o_horns an_levitate o_l_emeraldcorsair o_l_sakurablade o_l_chromedoll o_l_dewfairy'),
(1300,'o_l_captainbrine o_l_oldstargazer o_l_redtidequeen'),
(1400,'o_l_ravenwing o_l_dragontamer o_l_tidalwitch o_l_grovekeeper'),
(1500,'o_l_firstfootprint o_l_marsmechanic o_l_violetimp'),
(1600,'o_l_orbitcadet o_l_emberlord'),
(1700,'o_l_roseknight'),
(1900,'o_l_steelfalcon'),
(2000,'o_l_wintercourt'),
(2100,'o_l_silversentinel o_l_morningangel o_l_silvervalkyrie'),
(2200,'o_l_ironoath o_l_crimsonshogun o_l_boneshogun o_l_frostprince'),
(2600,'o_l_goldenpaladin')) v(p, ids) where i.id = any(string_to_array(v.ids, ' ')) and i.price < 9999;
insert into public.rv_items (id, price) select unnest(string_to_array(v.ids, ' ')), v.p from (values ('an_tiptoe',200), ('an_penguin an_parade',250), ('an_toocool an_dizzy',300), ('an_beat an_boots',350), ('an_crab',400), ('an_ape',450), ('an_puppet',500), ('an_speed',550), ('an_samurai',600), ('an_backslide an_ballet',650), ('an_skate',700), ('an_stone',750), ('an_moon',800), ('an_royal',900), ('an_glitch',1000), ('an_crawl',1100), ('an_rider',1300), ('an_rocket',1400), ('an_monk',1600), ('an_genie',1800), ('lg_right lg_left',2000), ('an_aura',2200)) v(ids, p) on conflict (id) do update set price = excluded.price;
-- the big looks get a fair price too. They are bought in the shop only, never out of a case.
update public.rv_items i set price = v.p, shop_only = true from (values (4500,'pa_void pa_abyss pa_storm pa_inferno pa_blackhole pa_galaxy pa_blizzard pa_sakura pa_rage pa_runes pa_souls pa_holy'), (5000,'eg_shadow'), (7000,'o_reaper'), (9000,'h_headless'), (9500,'o_nemesis')) v(p, ids) where i.id = any(string_to_array(v.ids, ' '));
update public.hub_shop set price = public.tmp_neat((0.6 * power(price::float8, 1.25))::numeric) where price > 0 and price < 1000 and game <> 'chat';
insert into public.hub_shop (game, item, price) select 'bee', split_part(x, ':', 1), split_part(x, ':', 2)::int from unnest(string_to_array('r_gym:240 r_garden:650 r_night:1100 s_wood:100 s_chalk:140 s_candy:240 s_ocean:300 s_coal:400 s_gold:1000 p_heart:500 p_time:240 p_count:300 p_first:750 c_confetti:100 c_fireworks:240 c_gold:550', ' ')) x on conflict (game, item) do update set price = excluded.price;
insert into public.hub_shop (game, item, price) select 'sleigh', split_part(x, ':', 1), split_part(x, ':', 2)::int from unnest(string_to_array('d_racer:60 d_tobog:100 d_tube:140 d_box:170 d_saucer:210 d_sand:300 d_cactus:350 d_bob:500 d_rail:650 d_sleigh:750 d_luge:950 d_carpet:1100 d_scarab:1500 d_barge:1900 d_rocket:2400 d_sun:3300 l_bloom:1200 t_ice:140 t_leaf:210 t_fire:350 t_star:500 t_night:750 t_gold:1100 p_life:550 p_start:240 p_magnet:700 p_double:450 c_confetti:100 c_fireworks:240 c_gold:550', ' ')) x on conflict (game, item) do update set price = excluded.price;
drop function public.tmp_neat(numeric);

-- results from the two new games, new case prices, and the sign that the new price list is on
do $$ declare d text; e text; begin
  d := pg_get_functiondef('public.hub_game_result2(bigint,uuid,text,boolean,text,integer,integer)'::regprocedure); e := replace(d, '''pong'',''hockey'')', '''pong'',''hockey'',''bee'',''sleigh'')'); if e = d then raise exception 'result'; end if; execute e;
  d := pg_get_functiondef('public.rv_open_case(bigint,uuid,text)'::regprocedure); e := replace(d, 'when ''skin'' then 50 when ''avatar'' then 15 when ''hat'' then 15', 'when ''skin'' then 120 when ''avatar'' then 40 when ''hat'' then 40'); if e = d then raise exception 'case'; end if; execute e;
  d := pg_get_functiondef('public.acc_config()'::regprocedure); e := replace(d, '(''ok'', true,', '(''ok'', true, ''book'', 2,'); if e = d then raise exception 'config'; end if; execute e;
end $$;
