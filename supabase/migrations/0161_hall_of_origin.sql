-- The Hall of Origin (docs/64 §2.3, §4.5), the user's calls of 2026-11-29. Content only: no SQL function, and
-- supabase/seed.sql does not carry it (as 0150, 0151). Only where the Hall is on the database.
-- 1. Its Pokémon: the Stairway's weren't diverse enough. Its wild rows become every Pokémon of Snowglobe Valley that
--    reaches 4 dice, fully evolved and not legendary (59, `scripts/content-snowglobe-valley.ts`): Lv.60–64 at weight
--    15, Delibird and Eiscue Lv.52–55, Baxcalibur rare (2) at Lv.68–70. Its rows the script no longer has are deleted.
-- 2. Its Arceus raid plays by the daily Arceus raid's rules (`dailyRules`: the type that hits hardest at each new bar,
--    its telegraphed spread attack, a new type before every strike on its last bar, 5 bars and their HP) at the Hall's
--    Lv.90, dice level 10 and team cap 90; the fixed Plates (`barTypes`) go. Needs the build that reads `dailyRules`:
--    an older one plays it with 5 bars and no Plates.
-- 3. The content version, so players load it.
-- Run after 0122 and 0159; safe to run again (run it again after a re-run of 0122).
begin;

-- 1.
delete from area_wild_pool where area_id = 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed' and id not in ('2e13783a-8bf6-5314-83a8-a9537acaf032', '15997575-dfea-5c28-b300-0dfdd06833b8', '76a2cea7-3d8a-5a6a-bd03-f1b6b351b26e', 'f9ef1823-ee81-5006-aae8-8e914c685787', '438693ea-019b-514a-af56-d3dd975a3848', '81137acb-f096-5961-aa4a-d9b0879e63b3', '0f909d9c-10cd-533e-a439-48b75bd32171', 'a28f5792-cccc-5779-89d0-49c4ae4dd62a', 'fb80a5bd-3f29-54e0-bbc2-a8e74d73efc8', 'aff61a2c-d870-55dd-a8c0-90a07a16be93', '22eedd82-9221-5cb0-9739-e0690fcb2910', '05d7c91c-f22e-5b7e-98c4-e9845b1c4658', '5e911aaa-03f1-5f0d-b965-0c2db73c0880', '873d6018-9d14-538b-9c2d-30c14fd778cd', '3a3ff23c-7b60-5f50-b620-2a4fde67d42e', 'b4912e43-bcb4-578a-a21a-dfb7aeff6bd7', '018163f9-24d5-5884-902a-17733f6c7be1', 'd6523b7f-b1db-5d99-8b92-ffacb1454b1a', '30e77e60-3e23-5898-9790-25b5b95ea791', 'a59178f7-1c51-561f-9ec0-bf18d1255779', 'e9fbd68e-2c6c-5e35-9f9b-0752479061a9', '57faee99-1152-56ae-abce-f04bddda4008', 'b69f996f-573a-5ef8-bcd2-706dca6dcb2d', '532a3aeb-55a0-59cc-8e6a-9591b0bb3443', '8fa8c11a-6b3c-526d-9d24-c542bc3b07e1', '63fc6b8a-7be6-5f3d-8040-d2c02089fb4b', '9b2a0bb6-86c6-5b61-8569-f6f01b355f73', '1370761c-b884-520c-8c19-78bb38a15e44', 'a37e114e-2106-59e6-845d-cd23dbb6f7d8', 'f5c583ab-d48b-5e34-94dd-6ab7963876de', 'e5090b2d-9886-5616-96b2-97d098a3a2e4', '0b282380-782f-5de5-be3d-8e947548bc78', '5d27da93-a286-5e94-a606-6fef293f4c82', 'fef56e71-1b5a-55f0-872c-85fdea92a5d2', '29bd862d-3cc0-52b3-8d4a-4a866ef2dbfb', '0dbb5dcb-6878-51eb-aaf9-498aeef91451', '3a925caa-f5ec-5d83-8850-74a0774b491f', '60ad195b-f2fb-5b96-83fa-5a7c2a5193ee', 'ce9eceb9-6155-5d3d-88e9-ea61c6ad08c2', '83c8c16a-4319-5edb-a326-8743b89b2b22', 'ae7972a0-29e3-5d3e-a481-c041cada51fc', '014b1387-3c01-589d-8ef6-0b6f8e1ad12c', 'af55181b-2b75-5268-8861-deca5adbe185', '14a02a56-d8e1-583c-916e-b532e67cd828', 'd3b468ab-4b61-504c-86c1-1d34c2c07625', 'c8bd95b4-e37a-52c2-b6e0-8c68374dc9ba', 'b7f337ce-48c1-5fb8-9048-666f2e90bde5', '19e6d071-31e3-5a64-80f9-efaf214b045b', 'f124f3a7-c812-550e-b359-2bf13a9f9d84', '66d3342a-df1f-5fa4-8e7a-4bee12806497', 'b1b801a2-a414-5fe3-a663-10473e144c24', 'bd73b9d3-bd38-5eba-b69a-f5a93ce6d9fc', 'fca15e35-5f89-555d-a0a3-b1d44d0e7e33', 'd10119b0-7afd-5a10-8ab5-13958cc75202', '022d05ef-3033-5c71-82a4-cf7ee173315e', 'bf69dbb1-7de8-5d74-8274-1529962a5feb', '99c52f0f-71f0-5d2a-ab5c-23a62315b76d', 'c8ff8907-5ade-5387-be94-978cf1c6a44d', '7823a8a3-4b89-528d-b974-80b0bb3bed5a');

insert into area_wild_pool (id, area_id, dex, weight, min_level, max_level)
select v.id::uuid, v.area_id::uuid, v.dex, v.weight, v.min_level, v.max_level
from (values
  ('2e13783a-8bf6-5314-83a8-a9537acaf032', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 461, 15, 60, 64),
  ('15997575-dfea-5c28-b300-0dfdd06833b8', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 473, 15, 60, 64),
  ('76a2cea7-3d8a-5a6a-bd03-f1b6b351b26e', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 365, 15, 60, 64),
  ('f9ef1823-ee81-5006-aae8-8e914c685787', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 713, 15, 60, 64),
  ('438693ea-019b-514a-af56-d3dd975a3848', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 478, 15, 60, 64),
  ('81137acb-f096-5961-aa4a-d9b0879e63b3', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 362, 15, 60, 64),
  ('0f909d9c-10cd-533e-a439-48b75bd32171', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 614, 15, 60, 64),
  ('a28f5792-cccc-5779-89d0-49c4ae4dd62a', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 584, 15, 60, 64),
  ('fb80a5bd-3f29-54e0-bbc2-a8e74d73efc8', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 873, 15, 60, 64),
  ('aff61a2c-d870-55dd-a8c0-90a07a16be93', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 10104, 15, 60, 64),
  ('22eedd82-9221-5cb0-9739-e0690fcb2910', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 10102, 15, 60, 64),
  ('05d7c91c-f22e-5b7e-98c4-e9845b1c4658', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 131, 15, 60, 64),
  ('5e911aaa-03f1-5f0d-b965-0c2db73c0880', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 87, 15, 60, 64),
  ('873d6018-9d14-538b-9c2d-30c14fd778cd', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 91, 15, 60, 64),
  ('3a3ff23c-7b60-5f50-b620-2a4fde67d42e', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 124, 15, 60, 64),
  ('b4912e43-bcb4-578a-a21a-dfb7aeff6bd7', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 130, 15, 60, 64),
  ('018163f9-24d5-5884-902a-17733f6c7be1', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 143, 15, 60, 64),
  ('d6523b7f-b1db-5d99-8b92-ffacb1454b1a', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 162, 15, 60, 64),
  ('30e77e60-3e23-5898-9790-25b5b95ea791', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 164, 15, 60, 64),
  ('a59178f7-1c51-561f-9ec0-bf18d1255779', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 169, 15, 60, 64),
  ('e9fbd68e-2c6c-5e35-9f9b-0752479061a9', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 171, 15, 60, 64),
  ('57faee99-1152-56ae-abce-f04bddda4008', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 181, 15, 60, 64),
  ('b69f996f-573a-5ef8-bcd2-706dca6dcb2d', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 185, 15, 60, 64),
  ('532a3aeb-55a0-59cc-8e6a-9591b0bb3443', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 195, 15, 60, 64),
  ('8fa8c11a-6b3c-526d-9d24-c542bc3b07e1', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 205, 15, 60, 64),
  ('63fc6b8a-7be6-5f3d-8040-d2c02089fb4b', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 219, 15, 60, 64),
  ('9b2a0bb6-86c6-5b61-8569-f6f01b355f73', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 227, 15, 60, 64),
  ('1370761c-b884-520c-8c19-78bb38a15e44', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 323, 15, 60, 64),
  ('a37e114e-2106-59e6-845d-cd23dbb6f7d8', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 324, 15, 60, 64),
  ('f5c583ab-d48b-5e34-94dd-6ab7963876de', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 334, 15, 60, 64),
  ('e5090b2d-9886-5616-96b2-97d098a3a2e4', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 350, 15, 60, 64),
  ('0b282380-782f-5de5-be3d-8e947548bc78', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 358, 15, 60, 64),
  ('5d27da93-a286-5e94-a606-6fef293f4c82', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 359, 15, 60, 64),
  ('fef56e71-1b5a-55f0-872c-85fdea92a5d2', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 398, 15, 60, 64),
  ('29bd862d-3cc0-52b3-8d4a-4a866ef2dbfb', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 428, 15, 60, 64),
  ('0dbb5dcb-6878-51eb-aaf9-498aeef91451', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 437, 15, 60, 64),
  ('3a925caa-f5ec-5d83-8850-74a0774b491f', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 460, 15, 60, 64),
  ('60ad195b-f2fb-5b96-83fa-5a7c2a5193ee', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 508, 15, 60, 64),
  ('ce9eceb9-6155-5d3d-88e9-ea61c6ad08c2', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 586, 15, 60, 64),
  ('83c8c16a-4319-5edb-a326-8743b89b2b22', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 601, 15, 60, 64),
  ('ae7972a0-29e3-5d3e-a481-c041cada51fc', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 615, 15, 60, 64),
  ('014b1387-3c01-589d-8ef6-0b6f8e1ad12c', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 663, 15, 60, 64),
  ('af55181b-2b75-5268-8861-deca5adbe185', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 733, 15, 60, 64),
  ('14a02a56-d8e1-583c-916e-b532e67cd828', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 740, 15, 60, 64),
  ('d3b468ab-4b61-504c-86c1-1d34c2c07625', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 745, 15, 60, 64),
  ('c8bd95b4-e37a-52c2-b6e0-8c68374dc9ba', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 764, 15, 60, 64),
  ('b7f337ce-48c1-5fb8-9048-666f2e90bde5', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 823, 15, 60, 64),
  ('19e6d071-31e3-5a64-80f9-efaf214b045b', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 828, 15, 60, 64),
  ('f124f3a7-c812-550e-b359-2bf13a9f9d84', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 832, 15, 60, 64),
  ('66d3342a-df1f-5fa4-8e7a-4bee12806497', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 869, 15, 60, 64),
  ('b1b801a2-a414-5fe3-a663-10473e144c24', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 899, 15, 60, 64),
  ('bd73b9d3-bd38-5eba-b69a-f5a93ce6d9fc', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 901, 15, 60, 64),
  ('fca15e35-5f89-555d-a0a3-b1d44d0e7e33', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 959, 15, 60, 64),
  ('d10119b0-7afd-5a10-8ab5-13958cc75202', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 975, 15, 60, 64),
  ('022d05ef-3033-5c71-82a4-cf7ee173315e', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 983, 15, 60, 64),
  ('bf69dbb1-7de8-5d74-8274-1529962a5feb', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 10177, 15, 60, 64),
  ('99c52f0f-71f0-5d2a-ab5c-23a62315b76d', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 225, 15, 52, 55),
  ('c8ff8907-5ade-5387-be94-978cf1c6a44d', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 875, 15, 52, 55),
  ('7823a8a3-4b89-528d-b974-80b0bb3bed5a', 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed', 998, 2, 68, 70)
) as v(id, area_id, dex, weight, min_level, max_level)
where exists (select 1 from areas a where a.id = v.area_id::uuid)
on conflict (id) do update set area_id = excluded.area_id, dex = excluded.dex, weight = excluded.weight, min_level = excluded.min_level, max_level = excluded.max_level;

-- 2.
update areas
set mode = jsonb_set(mode, '{raid}', ((mode -> 'raid') - 'barTypes') || '{"bars": 5, "dailyRules": true}'::jsonb)
where id = 'fc6e19d5-9dd7-5ee1-a6ee-8f645d1de9ed' and mode ->> 'kind' = 'portal' and jsonb_typeof(mode -> 'raid') = 'object';

-- 3.
insert into game_config (key, value) values ('configVersion', '1'::jsonb) on conflict (key) do update set value = to_jsonb(coalesce((game_config.value #>> '{}')::int, 0) + 1);
commit;
