-- Dec 26: Apex Drive gives keys for races and quests and has its own shop
do $$ declare d text; e text; begin
  d := pg_get_functiondef('public.hub_game_result2(bigint,uuid,text,boolean,text,integer,integer)'::regprocedure); if d not like '%''drive''%' then e := replace(d, '''skybreak'')', '''skybreak'',''drive'')'); if e = d then raise exception 'result'; end if; execute e; end if;
  d := pg_get_functiondef('public.hub_prize(bigint,uuid,text,text,text)'::regprocedure); if d not like '%''drive''%' then e := replace(d, 'if p_game <> ''fists'' then', 'if p_game <> ''fists'' and not (p_game = ''drive'' and p_kind = ''quest'') then'); if e = d then raise exception 'prize'; end if; execute e; end if;
end $$;
insert into public.hub_shop (game, item, price) select 'drive', split_part(x, ':', 1), split_part(x, ':', 2)::bigint from unnest(string_to_array('c_x5:200 c_night:450 c_xnight:550 c_trail:750 c_safe:1100 c_race:1500 c_void:999000000000000 c_xvoid:999000000000000 p_silver:60 p_blue:60 p_red:60 p_sky:90 p_green:90 p_orange:90 p_wine:120 p_yellow:120 p_sand:120 p_void:999000000000000', ' ')) x on conflict (game, item) do update set price = excluded.price;
