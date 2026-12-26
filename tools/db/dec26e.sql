-- Dec 26: Apex Drive, our own limousine
insert into public.hub_shop (game, item, price) values ('drive', 'c_lim', 900) on conflict (game, item) do update set price = excluded.price;
