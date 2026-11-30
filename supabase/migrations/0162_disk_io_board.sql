-- The Disk IO budget (docs/66 §6, 2026-11-29). Supabase warned that the project was spending its Disk IO budget (free
-- plan, Nano compute: 0.5 GB). Two read paths of the database, made lighter; the save uploads behind most writes are
-- cut in the game (cloudSyncMinutes, once a day).
--
-- 1. versus_board(): same signature and columns as 0139's, same answers. A call still took ~330 ms on 12,475 page
--    reads: the cached stats (one jsonb of ~22 kB, compressed) were read and decompressed again for each of the ~460
--    teams, and power_open()/general_open() ran once per row (the `caller` CTE was folded into every row). Now the
--    cache is read once into rows (jsonb_each) and joined, the caller's switches are worked out once, and "beaten" is
--    one index read of the caller's own wins (versus_battles_one_win_realm), joined: 482 page reads for the same rows.
-- 2. The `own_save` policy on saves reads auth.uid() once per statement, not once per row (Supabase's advisor
--    auth_rls_initplan). Same rule.
-- 3. work_mem 8 MB (8192 kB) for the game's roles (anon, authenticated), from Nano's 2 MB. PostgREST reads a function's rows
--    (`select * from versus_board()`) into a buffer of work_mem, and the board passed 2 MB (~460 teams): every call
--    wrote it all to a temporary file and read it back, ~1.6 GB in the 13 hours after the restart of 2026-11-29, the
--    database's largest use of the Disk IO budget. PostgREST applies the impersonated role's settings on each request;
--    `notify pgrst` reloads them. One buffer per sort or function scan of a running request: a few dozen MB at most.
--
-- Run after 0139; safe to run again. supabase/seed.sql doesn't inline it (it carries 0139's board, which stays right).

begin;

-- ---------------------------------------------------------------- 1. the board

do $do$
begin
  if to_regclass('public.versus_teams') is null then
    return;
  end if;
  execute $ddl$
    create or replace function versus_board(p_realm text default 'main')
    returns table (
      user_id uuid,
      is_me boolean,
      name text,
      "character" text,
      team jsonb,
      ids jsonb,
      version int,
      attack_wins int,
      defense_wins int,
      beaten boolean,
      rich boolean,
      powers jsonb
    )
    language sql volatile security definer set search_path = public as $body$
      -- Materialized: each is worked out once, not folded into every row.
      with caller as materialized (
        select auth.uid() me, power_open('mega') mega, power_open('gmax') gmax, power_open('z') z, general_open() rich_on
      ),
      -- The cache as rows, decompressed once (versus_board_stats builds it again when 15 minutes old).
      cached as materialized (
        select e.key::uuid uid, e.value s from jsonb_each(versus_board_stats(p_realm)) e
      ),
      -- The teams the caller has beaten, each version once (versus_battles_one_win_realm is unique on it).
      won as materialized (
        select b.defender_id, b.defender_version
        from versus_battles b, caller k
        where b.realm = p_realm and b.attacker_id = k.me and b.won
      )
      select
        v.user_id,
        v.user_id = k.me,
        coalesce(c.name, 'Trainer'),
        coalesce(c.avatar, 'red'),
        v.team,
        case when v.user_id = k.me then v.ids end,
        v.version,
        coalesce(
          (x.s ->> 'a')::int,
          (select count(*)::int from versus_battles b where b.realm = v.realm and b.attacker_id = v.user_id and b.won)
        ),
        coalesce(
          (x.s ->> 'd')::int,
          (
            select count(*)::int from (
              select distinct b.attacker_id, b.defender_version from versus_battles b
              where b.realm = v.realm and b.defender_id = v.user_id and not b.won
            ) held
          )
        ),
        w.defender_id is not null,
        k.rich_on and coalesce(
          (x.s ->> 'r')::boolean,
          exists (select 1 from player_cards pc where pc.user_id = v.user_id and pc.rich)
        ),
        versus_powers_shown(
          coalesce(
            x.s -> 'p',
            (select s.data -> 'powers' from saves s where s.user_id = v.user_id and s.realm = v.realm),
            '{}'::jsonb
          ),
          k.mega, k.gmax, k.z
        )
      from versus_teams v
      cross join caller k
      -- Your own row is never read from the cache: your wins and powers are counted live.
      left join cached x on x.uid = v.user_id and v.user_id is distinct from k.me
      left join won w on w.defender_id = v.user_id and w.defender_version = v.version
      left join player_cards c on c.user_id = v.user_id and c.realm = v.realm
      where v.realm = p_realm
      order by v.updated_at desc
      limit 1000
    $body$
  $ddl$;
  revoke all on function versus_board(text) from public;
  grant execute on function versus_board(text) to anon, authenticated;
end
$do$;

-- ---------------------------------------------------------------- 2. own_save, auth.uid() once per statement

drop policy if exists "own_save" on saves;
create policy "own_save" on saves for all
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------- 3. room for the board in memory

-- In kB, as a bare number: PostgREST lowercases the value it applies, and Postgres refuses "8mb" (its units are
-- case-sensitive), which failed every request on 2026-11-30 06:16–07:40 UTC.
alter role anon set work_mem = 8192;
alter role authenticated set work_mem = 8192;

commit;

notify pgrst, 'reload config';
