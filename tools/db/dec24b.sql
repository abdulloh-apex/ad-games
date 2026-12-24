-- Dec 24: one name change a week is free, another one costs 100 keys (it was 50)
do $$ declare d text; e text; begin
  d := pg_get_functiondef('public.rv_rename(bigint,uuid,text,boolean)'::regprocedure);
  e := replace(replace(replace(d, '''cost'', 50', '''cost'', 100'), 's.coins < 50', 's.coins < 100'), 'cost := 50;', 'cost := 100;');
  if e = d or e ~ '\m50\M' then raise exception 'name price not found'; end if; execute e;
end $$;
