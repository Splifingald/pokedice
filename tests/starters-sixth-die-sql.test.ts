// Every region's three starters roll a 6th die from Lv.75, fully evolved: the bundle's rows, and migration 0165 against a
// real Postgres (PGlite, in process), which turns the live rows into the bundle's, then changes nothing when run again.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'
import { BUNDLE } from '@/config/bundle'
import { effectiveStats, type Milestone } from '@/engine'
import { data } from './fixtures'

const SQL = readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '0165_starters_sixth_die.sql'), 'utf8')
const JOHTO = [154, 157, 160, 10233]
/** Theirs already came at Lv.75. */
const HOENN = [254, 257, 260]
const HISUI = [10233, 10236, 10244]
/** Each region's starters, and the last stage of each (the one evolution line a starter has, two steps on). */
const FINALS = BUNDLE.regions!.flatMap((r) => r.starters ?? []).flatMap((dex) => {
  let at = [dex]
  for (;;) {
    const next = at.flatMap((d) => data.species[d]!.evolutions.map((e) => e.toDex))
    if (!next.length) return at
    at = next
  }
})
const ALL = [...new Set([...FINALS, ...HISUI])]
const milestones = (dex: number) => data.species[dex]!.milestones

describe("the starters' 6th die", () => {
  it('comes at Lv.75 for every fully evolved starter, never a 7th', () => {
    expect(ALL.length).toBeGreaterThanOrEqual(27 + HISUI.length)
    for (const dex of ALL) {
      const s = data.species[dex]!
      expect(effectiveStats(s, 74, data).dice, s.name).toHaveLength(5)
      expect(effectiveStats(s, 75, data).dice, s.name).toHaveLength(6)
      expect(effectiveStats(s, 100, data).dice, s.name).toHaveLength(6)
      // Always one of its own types.
      const die = s.milestones.find((m) => m.level === 75 && m.effect === 'ADD_DIE')!.dieType
      expect([s.type1, s.type2], s.name).toContain(die)
    }
  })

  describe('0165', () => {
    let db: PGlite
    const rows = async () =>
      new Map(
        (await db.query<{ dex: number; milestones: Milestone[] }>('select dex, milestones from pokemon')).rows.map(
          (r) => [r.dex, r.milestones],
        ),
      )
    /** The rows as they were live before it. */
    const before = (dex: number): Milestone[] =>
      HOENN.includes(dex)
        ? milestones(dex)
        : JOHTO.includes(dex)
          ? milestones(dex).map((m) => (m.level === 75 ? { ...m, level: 80 } : m))
          : milestones(dex).filter((m) => m.level !== 75)

    beforeAll(async () => {
      db = new PGlite()
      await db.exec(`create table pokemon (dex int primary key, milestones jsonb not null);
        create table game_config (key text primary key, value jsonb);
        insert into game_config values ('configVersion', '297');`)
      for (const dex of [...ALL, 25])
        await db.query('insert into pokemon values ($1, $2)', [dex, JSON.stringify(before(dex))])
      await db.exec(SQL)
    })

    it("makes the live rows the bundle's, and touches no other Pokémon", async () => {
      const live = await rows()
      for (const dex of [...ALL, 25]) expect(live.get(dex), String(dex)).toEqual(milestones(dex))
      expect((await db.query<{ v: number }>(`select value v from game_config where key = 'configVersion'`)).rows[0]!.v).toBe(298)
    })

    it("run again, it adds nothing and keeps the admin's edits", async () => {
      const edited = [{ level: 70, effect: 'ADD_DIE', dieType: 'dragon' }]
      await db.query('update pokemon set milestones = $1 where dex = 6', [JSON.stringify(edited)])
      const was = await rows()
      await db.exec(SQL)
      expect(await rows()).toEqual(was)
    })
  })
})
