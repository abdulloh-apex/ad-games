-- Dec 24: Trail Kings gives keys for wins and has its own small shop
do $$ declare d text; e text; begin
  d := pg_get_functiondef('public.hub_game_result2(bigint,uuid,text,boolean,text,integer,integer)'::regprocedure); e := replace(d, '''slap'',''train'',''heist'')', '''slap'',''train'',''heist'',''trail'')'); if e = d then raise exception 'result'; end if; execute e;
end $$;
insert into public.hub_shop (game, item, price) select 'trail', split_part(x, ':', 1), split_part(x, ':', 2)::int from unnest(string_to_array('b_scoot:150 b_dirt:320 b_chop:600 b_night:1000 b_bull:1600 b_crown:2600 k_bush:120 k_brick:200 k_gift:300 k_candy:420 k_ice:600 k_train:900 k_gold:1500 m_canyon:500 m_bay:900 x_paint:260 x_candy:420 x_storm:800 p_boost:350 p_jump:300 p_shield:500 c_confetti:100 c_fireworks:240 c_gold:550', ' ')) x on conflict (game, item) do update set price = excluded.price;
