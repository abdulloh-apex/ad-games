-- Dec 26: Storm Fists, the Grand Finals that cost keys
insert into public.hub_shop (game, item, price) select 'fists', split_part(x, ':', 1), split_part(x, ':', 2)::bigint from unnest(string_to_array('f_serpent:1800 f_jaws:2400 f_sky:1200 f_ink:3000 f_chess:3500 f_tree:2200 f_cube:1600', ' ')) x on conflict (game, item) do update set price = excluded.price;
