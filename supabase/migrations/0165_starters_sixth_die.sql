-- Every region's three starters roll a 6th die from Lv.75 once fully evolved (Hoenn's already did). Their Hisuian forms
-- too. Safe to run again: a Pokémon that already gains a die at Lv.60 or later is left alone, so the admin's edits are
-- kept. supabase/seed.sql carries the same milestones in the bundle's own rows (not inlined).
-- 1. Johto's three and Hisuian Typhlosion: the 6th die they had at Lv.80 comes at Lv.75.
-- 2. The others: one more die at Lv.75, of the type their Lv.50 die isn't (their own type when they have one).
-- 3. configVersion + 1, so players fetch the new content.
begin;

-- 1.
update pokemon set milestones = (
  select jsonb_agg(
    case when m->>'effect' = 'ADD_DIE' and (m->>'level')::int = 80 then m || '{"level":75}'::jsonb else m end
    order by i)
  from jsonb_array_elements(milestones) with ordinality as e(m, i)
)
where dex in (154, 157, 160, 10233)
  and milestones @> '[{"effect":"ADD_DIE","level":80}]'::jsonb;

-- 2.
update pokemon p
set milestones = p.milestones || jsonb_build_array(jsonb_build_object('level', 75, 'effect', 'ADD_DIE', 'dieType', s.die))
from (
  values
    (3, 'grass'), -- Venusaur
    (6, 'fire'), -- Charizard
    (9, 'water'), -- Blastoise
    (389, 'ground'), -- Torterra
    (392, 'fighting'), -- Infernape
    (395, 'water'), -- Empoleon
    (497, 'grass'), -- Serperior
    (500, 'fighting'), -- Emboar
    (503, 'water'), -- Samurott
    (652, 'fighting'), -- Chesnaught
    (655, 'psychic'), -- Delphox
    (658, 'dark'), -- Greninja
    (724, 'ghost'), -- Decidueye
    (727, 'dark'), -- Incineroar
    (730, 'fairy'), -- Primarina
    (812, 'grass'), -- Rillaboom
    (815, 'fire'), -- Cinderace
    (818, 'water'), -- Inteleon
    (908, 'dark'), -- Meowscarada
    (911, 'ghost'), -- Skeledirge
    (914, 'fighting'), -- Quaquaval
    (10236, 'dark'), -- Hisuian Samurott
    (10244, 'fighting') -- Hisuian Decidueye
) as s(dex, die)
where p.dex = s.dex
  and not exists (
    select 1 from jsonb_array_elements(p.milestones) m
    where m->>'effect' = 'ADD_DIE' and (m->>'level')::int >= 60
  );

-- 3.
insert into game_config (key, value) values ('configVersion', '1'::jsonb) on conflict (key) do update set value = to_jsonb(coalesce((game_config.value #>> '{}')::int, 0) + 1);
commit;
