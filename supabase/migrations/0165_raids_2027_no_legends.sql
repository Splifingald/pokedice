-- 0165 · Daily raids in 2027 without legendaries or mythicals (the user's call, 2026-12-02).
--
-- The year's plan (src/engine/raidCalendar.ts) puts every legendary and mythical on 2027's weekends and on their fixed
-- dates. This sets the 82 days where the live plan has one to a shiny fully evolved Pokémon instead, as days set by
-- hand (`raid.calendar.overrides`, Admin → Raids shows them as such). The rest of the year is untouched:
--   - the days already set by hand stay as they are (2027-01-01, -02, -03, -05, -09, -10 and -16): a day already in
--     `overrides` when this runs is never replaced;
--   - the other fixed dates (Pikachu on 02-27, Delibird on 12-24), the pseudo-legendaries and the fillers;
--   - Solgaleo on the summer solstice (06-20) and Lunala on the winter one (12-21), the user's two exceptions.
-- The replacements are the 8 fillers not yet in 2027, then fully evolved Pokémon of earlier areas (Lv.26+) that 2027
-- doesn't have at all: no Pokémon is there twice because of this. The themed dates keep a theme (Togekiss on 02-14,
-- Bellossom on the equinox, ghosts for Halloween, Abomasnow for Christmas…).
-- Built from the live content (raid config, areas, wild pools) on 2026-12-02. Only 2027: the fixed dates of the
-- legendaries still apply from 2028 on. Safe to run twice.
begin;

update game_config
set value = jsonb_set(
  value,
  '{raid,calendar,overrides}',
  (
    select jsonb_object_agg(day, jsonb_build_object('dex', dex, 'shiny', true))
    from (values
    ('2027-01-17', 972),  -- Sun  Meltan ✦ (mythical)                -> Houndstone ✦ (The Dalizapa Passage & Montenevera)
    ('2027-01-23', 779),  -- Sat  Calyrex ✦ (legendary)              -> Bruxish ✦ (Routes 13 & 14, Haina Desert & Tapu Village)
    ('2027-01-24', 626),  -- Sun  Volcanion ✦ (mythical)             -> Bouffalant ✦ (Route 9 & Opelucid City)
    ('2027-01-30', 586),  -- Sat  Raikou ✦ (legendary)               -> Sawsbuck ✦ (Icirrus City & the Moor of Icirrus)
    ('2027-01-31', 758),  -- Sun  Ho-Oh ✦ (legendary)                -> Salazzle ✦ (The Poké Pelago)
    ('2027-02-06', 73),   -- Sat  Moltres ✦ (legendary)              -> Tentacruel ✦ (Sea Routes 19 & 20)
    ('2027-02-07', 424),  -- Sun  Tapu Fini ✦ (legendary)            -> Ambipom ✦ (Route 205 & the Valley Windworks)
    ('2027-02-13', 845),  -- Sat  Thundurus ✦ (legendary)            -> Cramorant ✦ (Route 9 & Spikemuth)
    ('2027-02-14', 468),  -- Sun  Enamorus ✦ (legendary)             -> Togekiss ✦ (Celestic Town & Route 210)
    ('2027-02-20', 587),  -- Sat  Cobalion ✦ (legendary)             -> Emolga ✦ (Mistralton City & Route 7)
    ('2027-02-21', 213),  -- Sun  Regice ✦ (legendary)               -> Shuckle ✦ (Cianwood City)
    ('2027-02-28', 970),  -- Sun  Tapu Koko ✦ (legendary)            -> Glimmora ✦ (The Dalizapa Passage & Montenevera)
    ('2027-03-06', 463),  -- Sat  Okidogi ✦ (legendary)              -> Lickilicky ✦ (Route 212 & Pastoria City)
    ('2027-03-07', 28),   -- Sun  Lugia ✦ (legendary)                -> Sandslash ✦ (Victory Road)
    ('2027-03-13', 226),  -- Sat  Wo-Chien ✦ (legendary)             -> Mantine ✦ (Routes 40 & 41)
    ('2027-03-14', 537),  -- Sun  Virizion ✦ (legendary)             -> Seismitoad ✦ (Icirrus City & the Moor of Icirrus)
    ('2027-03-20', 182),  -- Sat  Shaymin ✦ (mythical)               -> Bellossom ✦ (Mt. Silver)
    ('2027-03-21', 455),  -- Sun  Cresselia ✦ (legendary)            -> Carnivine ✦ (The Great Marsh)
    ('2027-03-22', 195),  -- Mon  Kyogre ✦ (legendary)               -> Quagsire ✦ (Routes 42 & 43 and the Lake of Rage)
    ('2027-03-27', 844),  -- Sat  Pecharunt ✦ (mythical)             -> Sandaconda ✦ (Routes 7 & 8)
    ('2027-03-28', 521),  -- Sun  Zapdos ✦ (legendary)               -> Unfezant ✦ (Dragonspiral Tower)
    ('2027-04-01', 106),  -- Thu  Hoopa ✦ (mythical)                 -> Hitmonlee ✦ (Victory Road)
    ('2027-04-03', 870),  -- Sat  Xerneas ✦ (legendary)              -> Falinks ✦ (Routes 7 & 8)
    ('2027-04-04', 927),  -- Sun  Tapu Lele ✦ (legendary)            -> Dachsbun ✦ (West Province (Area Two) & Medali)
    ('2027-04-10', 528),  -- Sat  Latias ✦ (legendary)               -> Swoobat ✦ (Twist Mountain)
    ('2027-04-11', 591),  -- Sun  Glastrier ✦ (legendary)            -> Amoonguss ✦ (Icirrus City & the Moor of Icirrus)
    ('2027-04-17', 359),  -- Sat  Suicune ✦ (legendary)              -> Absol ✦ (Mt. Pyre & Routes 122–123)
    ('2027-04-18', 435),  -- Sun  Mesprit ✦ (legendary)              -> Skuntank ✦ (Route 205 & the Valley Windworks)
    ('2027-04-22', 357),  -- Thu  Celebi ✦ (mythical)                -> Tropius ✦ (Routes 118 & 119)
    ('2027-04-24', 707),  -- Sat  Zygarde ✦ (legendary)              -> Klefki ✦ (Routes 15 & 16 and the Lost Hotel)
    ('2027-04-25', 369),  -- Sun  Spectrier ✦ (legendary)            -> Relicanth ✦ (Lilycove City, Route 124 & Shoal Cave)
    ('2027-05-01', 961),  -- Sat  Regigigas ✦ (legendary)            -> Wugtrio ✦ (The Terarium)
    ('2027-05-02', 99),   -- Sun  Regirock ✦ (legendary)             -> Kingler ✦ (Sea Routes 19 & 20)
    ('2027-05-08', 920),  -- Sat  Regieleki ✦ (legendary)            -> Lokix ✦ (West Province (Area Two) & Medali)
    ('2027-05-09', 941),  -- Sun  Registeel ✦ (legendary)            -> Kilowattrel ✦ (West Province (Area Two) & Medali)
    ('2027-05-15', 615),  -- Sat  Rayquaza ✦ (legendary)             -> Cryogonal ✦ (Twist Mountain)
    ('2027-05-16', 770),  -- Sun  Melmetal ✦ (mythical)              -> Palossand ✦ (The Poké Pelago)
    ('2027-05-22', 124),  -- Sat  Ogerpon ✦ (legendary)              -> Jynx ✦ (Seafoam Islands)
    ('2027-05-23', 925),  -- Sun  Keldeo ✦ (mythical)                -> Maushold ✦ (West Province (Area Two) & Medali)
    ('2027-05-29', 55),   -- Sat  Ting-Lu ✦ (legendary)              -> Golduck ✦ (Seafoam Islands)
    ('2027-05-30', 618),  -- Sun  Kyurem ✦ (legendary)               -> Stunfisk ✦ (Icirrus City & the Moor of Icirrus)
    ('2027-06-05', 419),  -- Sat  Regidrago ✦ (legendary)            -> Floatzel ✦ (Lake Valor & Lake Acuity)
    ('2027-06-06', 264),  -- Sun  Zekrom ✦ (legendary)               -> Linoone ✦ (Petalburg City)
    ('2027-06-08', 222),  -- Tue  Manaphy ✦ (mythical)               -> Corsola ✦ (Cianwood City)
    ('2027-06-12', 523),  -- Sat  Landorus ✦ (legendary)             -> Zebstrika ✦ (Mistralton City & Route 7)
    ('2027-06-13', 823),  -- Sun  Terrakion ✦ (legendary)            -> Corviknight ✦ (Routes 7 & 8)
    ('2027-06-19', 678),  -- Sat  Mew ✦ (mythical)                   -> Meowstic ✦ (The Friend Safari)
    ('2027-06-21', 956),  -- Mon  Meloetta ✦ (mythical)              -> Espathra ✦ (The Alfornada Cavern & Alfornada)
    ('2027-06-26', 621),  -- Sat  Silvally ✦ (legendary)             -> Druddigon ✦ (Dragonspiral Tower)
    ('2027-06-27', 949),  -- Sun  Zarude ✦ (mythical)                -> Toedscruel ✦ (The Alfornada Cavern & Alfornada)
    ('2027-07-03', 110),  -- Sat  Entei ✦ (legendary)                -> Weezing ✦ (Pokémon Mansion)
    ('2027-07-04', 945),  -- Sun  Urshifu ✦ (legendary)              -> Grafaiai ✦ (Tagtree Thicket & the Navi Squad's Base)
    ('2027-07-07', 358),  -- Wed  Jirachi ✦ (mythical)               -> Chimecho ✦ (Mt. Pyre & Routes 122–123)
    ('2027-07-10', 973),  -- Sat  Azelf ✦ (legendary)                -> Flamigo ✦ (West Province (Area Two) & Medali)
    ('2027-07-11', 871),  -- Sun  Uxie ✦ (legendary)                 -> Pincurchin ✦ (Route 9 & Spikemuth)
    ('2027-07-14', 668),  -- Wed  Victini ✦ (mythical)               -> Pyroar ✦ (The Friend Safari)
    ('2027-07-17', 89),   -- Sat  Tapu Bulu ✦ (legendary)            -> Muk ✦ (Pokémon Mansion)
    ('2027-07-18', 614),  -- Sun  Palkia ✦ (legendary)               -> Beartic ✦ (Dragonspiral Tower)
    ('2027-07-24', 505),  -- Sat  Munkidori ✦ (legendary)            -> Watchog ✦ (Mistralton City & Route 7)
    ('2027-07-25', 877),  -- Sun  Heatran ✦ (legendary)              -> Morpeko ✦ (Routes 7 & 8)
    ('2027-07-31', 876),  -- Sat  Tornadus ✦ (legendary)             -> Indeedee ✦ (Glimwood Tangle & Ballonlea)
    ('2027-08-01', 24),   -- Sun  Koraidon ✦ (legendary)             -> Arbok ✦ (Victory Road)
    ('2027-08-07', 573),  -- Sat  Yveltal ✦ (legendary)              -> Cinccino ✦ (Route 9 & Opelucid City)
    ('2027-08-08', 836),  -- Sun  Zacian ✦ (legendary)               -> Boltund ✦ (The Max Lair)
    ('2027-08-12', 80),   -- Thu  Deoxys ✦ (mythical)                -> Slowbro ✦ (Seafoam Islands)
    ('2027-08-14', 473),  -- Sat  Zamazenta ✦ (legendary)            -> Mamoswine ✦ (Routes 216 & 217 and Snowpoint City)
    ('2027-08-15', 400),  -- Sun  Articuno ✦ (legendary)             -> Bibarel ✦ (Route 212 & Pastoria City)
    ('2027-08-21', 105),  -- Sat  Groudon ✦ (legendary)              -> Marowak ✦ (Victory Road)
    ('2027-08-22', 107),  -- Sun  Miraidon ✦ (legendary)             -> Hitmonchan ✦ (Victory Road)
    ('2027-08-28', 474),  -- Sat  Necrozma ✦ (legendary)             -> Porygon-Z ✦ (Veilstone City & the Galactic HQ)
    ('2027-08-29', 119),  -- Sun  Chi-Yu ✦ (legendary)               -> Seaking ✦ (Sea Routes 19 & 20)
    ('2027-09-04', 317),  -- Sat  Diancie ✦ (mythical)               -> Swalot ✦ (The Battle Frontier)
    ('2027-09-05', 916),  -- Sun  Chien-Pao ✦ (legendary)            -> Oinkologne ✦ (West Province (Area Two) & Medali)
    ('2027-09-11', 87),   -- Sat  Fezandipiti ✦ (legendary)          -> Dewgong ✦ (Seafoam Islands)
    ('2027-09-12', 863),  -- Sun  Terapagos ✦ (legendary)            -> Perrserker ✦ (Routes 7 & 8)
    ('2027-09-18', 828),  -- Sat  Phione ✦ (mythical)                -> Thievul ✦ (Routes 7 & 8)
    ('2027-09-19', 351),  -- Sun  Mewtwo ✦ (legendary)               -> Castform ✦ (Routes 118 & 119)
    ('2027-10-30', 778),  -- Sat  Giratina ✦ (legendary)             -> Mimikyu ✦ (Routes 15 & 16 and the Thrifty Megamart)
    ('2027-10-31', 354),  -- Sun  Darkrai ✦ (mythical)               -> Banette ✦ (Mt. Pyre & Routes 122–123)
    ('2027-11-01', 426),  -- Mon  Marshadow ✦ (mythical)             -> Drifblim ✦ (Route 205 & the Valley Windworks)
    ('2027-12-25', 460),  -- Sat  Magearna ✦ (mythical)              -> Abomasnow ✦ (Routes 216 & 217 and Snowpoint City)
    ('2027-12-31', 569)   -- Fri  Dialga ✦ (legendary)               -> Garbodor ✦ (Route 9 & Opelucid City)
    ) as v(day, dex)
  ) || coalesce(value #> '{raid,calendar,overrides}', '{}'::jsonb)
)
where key = 'events' and jsonb_typeof(value #> '{raid,calendar}') = 'object';

-- The game reloads its content when the version changes.
insert into game_config (key, value) values ('configVersion', '1'::jsonb) on conflict (key) do update set value = to_jsonb(coalesce((game_config.value #>> '{}')::int, 0) + 1);
commit;
