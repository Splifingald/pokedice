// Snowglobe Valley's Elite Rebattle migration (0160, docs/64 §4.8) against a real Postgres (PGlite, in process): its
// trainers as the script builds them, its lineup beside every region's, the switch Off (an admin's kept), the server's
// check following the switch, and running it again changes nothing but the content version.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'
import { REGION_ID, snowglobeRebattle, snowglobeRebattleSql } from '../scripts/content-snowglobe-valley'

const FILE = path.join(__dirname, '..', 'supabase', 'migrations', '0160_snowglobe_rebattle.sql')
const SQL = readFileSync(FILE, 'utf8')
const rb = snowglobeRebattle()
let db: PGlite

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`create role anon; create role authenticated;
    create table trainers (id uuid primary key, name text, sprite_url text, team jsonb, role text, badge text,
      upgrade_level int, battle_background text, rival_of int, items jsonb);
    create table game_config (key text primary key, value jsonb);
    create table admins (on_ boolean);
    insert into admins values (false);
    create function is_admin() returns boolean language sql stable as $$ select on_ from admins $$;
    insert into game_config (key, value) values
      ('rebattleLineups', '{"kanto": {"bronze": ["k1"]}}'),
      ('configVersion', '200');`)
})

const cfg = async (key: string) =>
  (await db.query<{ v: unknown }>(`select value v from game_config where key = $1`, [key])).rows[0]?.v
const open = async () => (await db.query<{ o: boolean }>('select world_rebattle_open() o')).rows[0]!.o

describe('0160: Snowglobe Valley’s Elite Rebattle', () => {
  it('is the script’s own output', () => {
    expect(SQL).toBe(snowglobeRebattleSql())
  })

  it('writes the tier trainers, their powers in their teams', async () => {
    await db.exec(SQL)
    const rows = await db.query<{ id: string; team: unknown; role: string }>('select id, team, role from trainers order by id')
    expect(rows.rows).toEqual(
      [...rb.trainers].sort((a, b) => (a.id < b.id ? -1 : 1)).map((t) => ({ id: t.id, team: t.team, role: t.role })),
    )
  })

  it('sets the world’s lineup beside every region’s, Off, and bumps the content version', async () => {
    expect(await cfg('rebattleLineups')).toEqual({ kanto: { bronze: ['k1'] }, [REGION_ID]: rb.lineups })
    expect(await cfg('worldRebattle')).toEqual({ access: 'off' })
    expect(await cfg('configVersion')).toBe(201)
  })

  it('answers the server’s check by the switch: off, the admin alone, everyone', async () => {
    expect(await open()).toBe(false)
    await db.exec(`update game_config set value = '{"access": "admin"}' where key = 'worldRebattle'`)
    expect(await open()).toBe(false)
    await db.exec('update admins set on_ = true')
    expect(await open()).toBe(true)
    await db.exec(`update admins set on_ = false; update game_config set value = '{"access": "all"}' where key = 'worldRebattle'`)
    expect(await open()).toBe(true)
    await db.exec(`update game_config set value = '"nonsense"' where key = 'worldRebattle'`)
    expect(await open()).toBe(false)
  })

  it('runs again without duplicating anything, the admin’s switch kept', async () => {
    await db.exec(`update game_config set value = '{"access": "admin"}' where key = 'worldRebattle'`)
    await db.exec(SQL)
    expect(Number((await db.query<{ n: number }>('select count(*)::int n from trainers')).rows[0]!.n)).toBe(20)
    expect(await cfg('worldRebattle')).toEqual({ access: 'admin' })
    expect(await cfg('configVersion')).toBe(202)
  })
})
