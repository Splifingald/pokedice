// Snowglobe Valley's migrations against a real Postgres (PGlite, in process): 0122 and its patch 0150 (the starters,
// 2026-11-21) land the content (docs/64) as its script builds it today, the world joins `smallWorlds` beside Haunted
// Hollow with the admin's switch kept, and running them again changes nothing but the content version. 0122 has run on
// live, so it stays as it was; later changes come as patches (docs/64 §5).
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'
import { BUNDLE } from '@/config/bundle'
import { REGION_ID, WORLD_ID, snowglobe } from '../scripts/content-snowglobe-valley'

const MIG = path.join(__dirname, '..', 'supabase', 'migrations')
const sql = (file: string) => readFileSync(path.join(MIG, file), 'utf8')
const FILE = '0122_snowglobe_valley.sql'
const PATCHES = [
  '0150_snowglobe_starters.sql',
  '0151_snowglobe_levels.sql',
  '0152_welcome_gift.sql',
  '0155_spear_pillar_clock.sql',
  '0156_spear_pillar_clock_6_5.sql',
  '0159_hall_of_origin_landings.sql',
  '0161_hall_of_origin.sql',
]
const runAll = async () => {
  await db.exec(sql(FILE))
  for (const f of PATCHES) await db.exec(sql(f))
}
const h = snowglobe()
let db: PGlite

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
    create function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;`)
  await db.exec(sql('0001_init.sql').replace('create extension if not exists pgcrypto;', ''))
  await db.exec(sql('0016_regions.sql'))
  await db.exec('alter table areas add column if not exists rounds_to_clear int;')
  const dexes = [...new Set(BUNDLE.pokemon.map((p) => p.dex))]
  await db.exec(
    `insert into pokemon (dex, name, type1, base_hp, max_hp, speed, sprite_url, dice, rerolls, catch_value, evolutions, milestones) values ` +
      dexes.map((d) => `(${d}, 'p${d}', 'ice', 10, 100, 5, '', '[]', 1, 3, '[]', '[]')`).join(', '),
  )
  await db.exec(`insert into game_config (key, value) values
    ('smallWorlds', '{"access": "everyone", "list": [{"id": "haunted-hollow-2026", "regionId": "world-haunted-hollow"}]}'),
    ('configVersion', '120')`)
})

const count = async (q: string) => Number((await db.query<{ n: number }>(q)).rows[0]!.n)
const cfg = async (key: string) =>
  (await db.query<{ v: unknown }>(`select value v from game_config where key = $1`, [key])).rows[0]!.v

describe('0122: Snowglobe Valley', () => {
  it('writes its region, areas, pools and trainers', async () => {
    await runAll()
    expect(
      await count(`select count(*)::int n from regions where id = '${REGION_ID}' and enabled = false`),
    ).toBe(1)
    expect(await count(`select count(*)::int n from areas where region_id = '${REGION_ID}'`)).toBe(
      h.areas.length,
    )
    expect(await count(`select count(*)::int n from trainers`)).toBe(h.trainers.length)
    expect(await count('select count(*)::int n from area_wild_pool')).toBe(
      h.areas.reduce((n, a) => n + a.wildPool.length, 0),
    )
    const decks = await db.query<{ id: string; w: unknown; u: unknown; b: unknown }>(
      `select id, encounter_weights w, unlock_conditions u, legendary_boss b from areas where region_id = '${REGION_ID}' order by id`,
    )
    expect(decks.rows).toEqual(
      [...h.areas]
        .sort((x, y) => (x.id < y.id ? -1 : 1))
        .map((a) => ({ id: a.id, w: a.encounterWeights, u: a.unlockConditions, b: a.legendaryBoss })),
    )
  })

  it('adds the world after Haunted Hollow, keeps the switch, and bumps the content version', async () => {
    const worlds = (await cfg('smallWorlds')) as { access: string; list: { id: string }[] }
    expect(worlds.access).toBe('everyone')
    expect(worlds.list.map((w) => w.id)).toEqual(['haunted-hollow-2026', WORLD_ID])
    expect(worlds.list[1]).toEqual(JSON.parse(JSON.stringify(h.world)))
    // 0122, then 0150, 0151, 0152, 0155, 0156, 0159 and 0161.
    expect(await cfg('configVersion')).toBe(128)
  })

  it('has the script’s starters and wild pools once 0150 has run', async () => {
    const region = await db.query<{ s: unknown }>(`select starters s from regions where id = '${REGION_ID}'`)
    expect(region.rows[0]!.s).toEqual(h.region.starters)
    const pools = await db.query<{
      id: string
      area_id: string
      dex: number
      weight: number
      min_level: number
      max_level: number
    }>(`select id, area_id, dex, weight, min_level, max_level from area_wild_pool order by id`)
    expect(pools.rows).toEqual(
      h.areas
        .flatMap((a) =>
          a.wildPool.map((w) => ({
            id: w.id,
            area_id: a.id,
            dex: w.dex,
            weight: w.weight,
            min_level: w.minLevel,
            max_level: w.maxLevel,
          })),
        )
        .sort((x, y) => (x.id < y.id ? -1 : 1)),
    )
  })

  it('has the script’s loot once 0150 has run: the evolution items found only, from Toy Workshop on', async () => {
    const loot = await db.query<{
      id: string
      area_id: string
      item_key: string
      weight: number
      unique_find: boolean
      min_qty: number
      max_qty: number
    }>(`select id, area_id, item_key, weight, unique_find, min_qty, max_qty from area_loot_pool order by id`)
    expect(loot.rows).toEqual(
      h.areas
        .flatMap((a) =>
          a.lootPool.map((l) => ({
            id: l.id,
            area_id: a.id,
            item_key: l.itemKey,
            weight: l.weight,
            unique_find: l.unique,
            min_qty: l.minQty,
            max_qty: l.maxQty,
          })),
        )
        .sort((x, y) => (x.id < y.id ? -1 : 1)),
    )
  })

  it('has the script’s race clock on Spear Pillar once 0156 has run: 6:00, the replay 5:00', async () => {
    const pillar = h.areas.find((a) => a.name === 'Spear Pillar')!
    const mode = (
      await db.query<{ m: { seconds: number; replay: { seconds: number } } }>(
        `select mode m from areas where id = $1`,
        [pillar.id],
      )
    ).rows[0]!.m
    expect([mode.seconds, mode.replay.seconds]).toEqual([360, 300])
    expect(mode).toEqual(JSON.parse(JSON.stringify(pillar.mode)))
  })

  it('has the script’s Hall of Origin run once 0159 has run: 3 Pokémon a landing, ₽100 each', async () => {
    const hall = h.areas.find((a) => a.name === 'Hall of Origin')!
    const mode = (await db.query<{ m: unknown }>(`select mode m from areas where id = $1`, [hall.id])).rows[0]!.m
    expect(mode).toEqual(JSON.parse(JSON.stringify(hall.mode)))
    expect(mode).toMatchObject({ wild: 3, landingGold: 100 })
  })

  it('has the script’s trainers’ teams once 0151 has run', async () => {
    const teams = await db.query<{ id: string; team: unknown }>(`select id, team from trainers order by id`)
    expect(teams.rows).toEqual(
      [...h.trainers].sort((x, y) => (x.id < y.id ? -1 : 1)).map((t) => ({ id: t.id, team: t.team })),
    )
  })

  it('0150 and 0151 leave a database without Snowglobe Valley as it is', async () => {
    const empty = new PGlite()
    await empty.exec(`create table regions (id text primary key, starters jsonb);
      create table areas (id uuid primary key, encounter_weights jsonb);
      create table area_loot_pool (id uuid primary key, area_id uuid, item_key text, weight int, unique_find boolean, min_qty int, max_qty int);
      create table area_wild_pool (id uuid primary key, area_id uuid, dex int, weight int, min_level int, max_level int);
      create table game_config (key text primary key, value jsonb);`)
    await empty.exec('create table trainers (id uuid primary key, team jsonb);')
    // The content patches (0152 is a feature's: its function needs the game's schema).
    for (const f of PATCHES.slice(0, 2)) await empty.exec(sql(f))
    expect((await empty.query('select * from area_wild_pool')).rows).toEqual([])
    expect((await empty.query('select * from area_loot_pool')).rows).toEqual([])
    expect((await empty.query('select * from regions')).rows).toEqual([])
  })

  it('runs again without duplicating anything', async () => {
    await runAll()
    const worlds = (await cfg('smallWorlds')) as { list: { id: string }[] }
    expect(worlds.list.map((w) => w.id)).toEqual(['haunted-hollow-2026', WORLD_ID])
    expect(await count('select count(*)::int n from areas')).toBe(h.areas.length)
    expect(await count('select count(*)::int n from area_wild_pool')).toBe(
      h.areas.reduce((n, a) => n + a.wildPool.length, 0),
    )
    expect(await cfg('configVersion')).toBe(136)
  })
})
