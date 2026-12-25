-- Dec 25: Storm Wings gives keys and has its own shop
do $$ declare d text; e text; begin
  d := pg_get_functiondef('public.hub_game_result2(bigint,uuid,text,boolean,text,integer,integer)'::regprocedure); e := replace(d, '''pines'',''fists'')', '''pines'',''fists'',''wings'')'); if e = d then raise exception 'result'; end if; execute e;
end $$;
insert into public.hub_shop (game, item, price) select 'wings', split_part(x, ':', 1), split_part(x, ':', 2)::bigint from unnest(string_to_array('j_kestrel:350 j_manta:700 j_scythe:1100 j_mistral:1700 j_comet:2600 j_abyss:999000000000000 p_ice:80 p_sand:100 p_wood:100 p_red:160 p_sun:160 p_mint:160 p_navy:220 p_steel:420 p_cop:520 p_gold:1400 p_chr:1800 p_void:999000000000000 s_red:90 s_blue:90 s_green:90 s_gold:240 s_rain:600 s_void:999000000000000 p_tank:350 p_armor:450 p_aim:500 c_confetti:100 c_fireworks:240 c_gold:550', ' ')) x on conflict (game, item) do update set price = excluded.price;
