-- Dec 26: Skybreak gives keys and has its own shop
do $$ declare d text; e text; begin
  d := pg_get_functiondef('public.hub_game_result2(bigint,uuid,text,boolean,text,integer,integer)'::regprocedure); e := replace(d, '''fists'',''wings'')', '''fists'',''wings'',''skybreak'')'); if e = d then raise exception 'result'; end if; execute e;
end $$;
insert into public.hub_shop (game, item, price) select 'skybreak', split_part(x, ':', 1), split_part(x, ':', 2)::bigint from unnest(string_to_array('e_ember:180 e_rose:220 e_frost:260 e_sun:420 e_void:999000000000000', ' ')) x on conflict (game, item) do update set price = excluded.price;
