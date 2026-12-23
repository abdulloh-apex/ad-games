-- Lets wins in Bullseye Valley and the other small games pay keys (same rules as the sports games: 8 to 30 keys for a win, at most 200 a day for each game).
-- Not run yet: it changes the live function hub_game_result2, so the owner has to say yes first.
do $$ declare d text; begin
select pg_get_functiondef(oid) into d from pg_proc where proname='hub_game_result2' and pronamespace='public'::regnamespace;
if d not like '%''archery''%' then d := replace(d, '''pong'',''hockey'')', '''pong'',''hockey'',''archery'',''zone'',''snake'',''hop'',''slice'',''bricks'',''blocks'',''merge'',''stack'')'); execute d; end if; end $$;
