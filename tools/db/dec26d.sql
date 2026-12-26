-- Dec 26: Apex Drive, the cars that are not BMWs
insert into public.hub_shop (game, item, price) select 'drive', split_part(x, ':', 1), split_part(x, ':', 2)::bigint from unnest(string_to_array('c_g63:500 c_911:700 c_con:1300 c_gt:1900 c_f1:2600 c_vform:999000000000000', ' ')) x on conflict (game, item) do update set price = excluded.price;
