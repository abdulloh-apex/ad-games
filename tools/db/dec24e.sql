-- Dec 24: Ember Pines gives keys for every night you live through and has its own small shop
do $$ declare d text; e text; begin
  d := pg_get_functiondef('public.hub_game_result2(bigint,uuid,text,boolean,text,integer,integer)'::regprocedure); e := replace(d, '''slap'',''train'',''heist'',''trail'')', '''slap'',''train'',''heist'',''trail'',''pines'')'); if e = d then raise exception 'result'; end if; execute e;
end $$;
insert into public.hub_shop (game, item, price) select 'pines', split_part(x, ':', 1), split_part(x, ':', 2)::int from unnest(string_to_array('e_moon:120 e_moss:160 e_rose:220 e_sun:500 a_sea:180 a_plum:260 a_forest:320 a_night:480 a_gold:1200 x_mint:150 x_candy:220 x_night:380 x_lava:600 x_gold:1400 p_pack:350 p_boots:500 p_dog:700 c_confetti:100 c_fireworks:240 c_gold:550', ' ')) x on conflict (game, item) do update set price = excluded.price;
