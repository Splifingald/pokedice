// Snowglobe Valley's content (docs/64 §3): the user's brief of 2026-11-01 holds in the data itself.
import { describe, expect, it } from 'vitest'
import {
  areaOpenAt,
  DEFAULT_WHITEOUT,
  normaliseWhiteout,
  compileGameData,
  deckAbilities,
  deckCounts,
  effectiveStats,
  lootCopies,
  evolutionsIn,
  isTradeEvolution,
  isLegendary,
  regionSpecies,
  smallWorlds,
  worldPrizes,
  worldProblems,
  DEFAULT_PORTAL_RUN,
  normalisePortal,
  DEFAULT_TRACKS,
  tracksModeOf,
  type GameData,
} from '@/engine'
import { BUNDLE } from '@/config/bundle'
import {
  AREAS,
  DATES,
  EVOLUTION_FINDS,
  REGION_ID,
  STARTERS,
  WORLD_ID,
  snowglobe,
  snowglobeSql,
  withSnowglobe,
} from '../../scripts/content-snowglobe-valley'

const data: GameData = compileGameData(withSnowglobe(BUNDLE))
const h = snowglobe()
const typesOf = (dex: number) => {
  const s = data.species[dex]!
  return [s.type1, s.type2].filter(Boolean)
}
const areaMons = (a: (typeof h.areas)[number]) => [
  ...a.wildPool.map((w) => w.dex),
  ...[...a.trainerPool.map((p) => p.trainerId), ...a.gyms].flatMap((t) =>
    data.trainers[t]!.team.map((m) => m.dex),
  ),
]
const areaId = (name: string) => h.areas.find((a) => a.name === name)!.id
const PRIZES = [234, 225, 460, 483, 484, 493]

describe('Snowglobe Valley', () => {
  it('is a sound world for the admin, Ice ×1.2 and XP ×1.5', () => {
    const list = smallWorlds(data)
    const w = list.find((x) => x.id === WORLD_ID)!
    expect(worldProblems(list, w, data)).toEqual([])
    expect(w.boosters).toEqual([{ type: 'ice', multiplier: 1.2 }])
    expect(w.xpMultiplier).toBe(1.5)
    expect(w.starters).toEqual(STARTERS)
  })

  it('offers the three Ice starters, each evolving once by an item found on the road, all three wild in the first areas', () => {
    // The user's call (2026-11-21): Alolan Sandshrew, Sneasel, Alolan Vulpix.
    expect(STARTERS.map((d) => data.species[d]!.name)).toEqual(['Alolan Sandshrew', 'Sneasel', 'Alolan Vulpix'])
    const first = AREAS.slice(0, 2).map((a) => h.areas.find((x) => x.name === a.name)!)
    for (const d of STARTERS) {
      const name = data.species[d]!.name
      expect(typesOf(d), name).toContain('ice')
      // Only the evolutions this world allows (a regional one happens in its region alone).
      const evos = evolutionsIn(data.species[d]!.evolutions ?? [], REGION_ID)
      expect(evos, name).toHaveLength(1)
      expect(Object.keys(EVOLUTION_FINDS), name).toContain(evos[0]!.item)
      expect(isTradeEvolution(data, d, evos[0]!.toDex)).toBe(false)
      expect(evolutionsIn(data.species[evos[0]!.toDex]!.evolutions ?? [], REGION_ID), name).toEqual([])
      // The two not picked can be caught from the start: on Snowy Trail and Pinewood Forest both.
      for (const a of first) expect(a.wildPool.some((w) => w.dex === d && w.weight > 0), `${a.name}: ${name}`).toBe(true)
    }
  })

  it('never sells the starters’ evolution items, and gives them three at a time from Lv.20, easy to find', () => {
    // The user's call (2026-11-21): 2 Ice Stones and a Razor Claw, tripled for players raising several (shinies).
    expect(EVOLUTION_FINDS).toEqual({ 'ice-stone': 6, 'razor-claw': 3 })
    const sold = new Set(h.world.shop.map((r) => r.key))
    for (const [key, total] of Object.entries(EVOLUTION_FINDS)) {
      expect(sold.has(key), key).toBe(false)
      const finds = h.areas.flatMap((a) => a.lootPool.filter((l) => l.itemKey === key).map((l) => ({ a, l })))
      expect(finds.reduce((n, f) => n + f.l.maxQty, 0), key).toBe(total)
      for (const { a, l } of finds) {
        // Found once per area, three at a time, in the Lv.20–25 stretch (Toy Workshop 20–26, Icicle Cave 25–32).
        expect([a.name, l.unique, l.minQty, l.maxQty]).toEqual([a.name, true, 3, 3])
        expect(a.minLevel, a.name).toBeGreaterThanOrEqual(20)
        expect(a.minLevel, a.name).toBeLessThanOrEqual(25)
        // Easy: the loot deck is only once-only finds, no more cards than the round's two item cards, so the first
        // round gives them all (one a round while a gift takes the other card's place).
        const copies = a.lootPool.reduce((n, e) => n + lootCopies(e), 0)
        expect(a.lootPool.every((e) => e.unique), a.name).toBe(true)
        expect(copies, a.name).toBeLessThanOrEqual(a.encounterWeights.item)
        expect(a.encounterWeights.item, a.name).toBe(2)
      }
    }
  })

  it('lets every Pokémon of Moonlit Glade, Evergreen Hill and Crown Shrine be found on the road too', () => {
    // Their bosses close them once caught (the user's review), so nothing may be met only there.
    const road = compileGameData({
      ...withSnowglobe(BUNDLE),
      areas: withSnowglobe(BUNDLE).areas.filter((a) => !(a.regionId === REGION_ID && a.hidden)),
    })
    const onRoad = regionSpecies(road, REGION_ID)
    for (const name of ['Moonlit Glade', 'Evergreen Hill', 'Crown Shrine'])
      for (const w of h.areas.find((a) => a.name === name)!.wildPool)
        expect(onRoad.has(w.dex), `${name}: ${data.species[w.dex]!.name}`).toBe(true)
  })

  it('makes the Hall of Origin Distortion World’s portal run, dressed as the Stairway of Plates (docs/64 §4.5)', () => {
    const hall = h.areas.find((a) => a.name === 'Hall of Origin')!
    const mode = normalisePortal(hall.mode)!
    // The run's rules and numbers are Distortion World's; only its look and its raid are its own.
    const { skin, raid, wild, landingGold, ...rules } = mode
    const { raid: _dwRaid, wild: _dwWild, ...dwRules } = DEFAULT_PORTAL_RUN
    expect(rules).toEqual(dwRules)
    expect(skin).toBe('plates')
    // 3 Pokémon a landing and ₽100 each the first time (the user's call, 2026-11-27).
    expect([wild, landingGold]).toEqual([3, 100])
    expect(raid).toEqual({
      level: 90,
      upgradeLevel: 10,
      bars: 5,
      teamCap: 90,
      // The daily Arceus raid's rules (the user's call of 2026-11-29), not its Plates bar by bar.
      dailyRules: true,
    })
    // The world's only portal run, and its mode reaches the migration (worldSql writes modes).
    expect(h.areas.filter((a) => a.mode?.kind === 'portal').map((a) => a.name)).toEqual(['Hall of Origin'])
    expect(snowglobeSql()).toContain('"skin":"plates"')
  })

  it('puts every type among the Hall of Origin’s Pokémon (the user’s review)', () => {
    const hall = h.areas.find((a) => a.name === 'Hall of Origin')!
    const types = new Set(hall.wildPool.flatMap((w) => typesOf(w.dex)))
    expect([...types].sort()).toEqual([
      'bug',
      'dark',
      'dragon',
      'electric',
      'fairy',
      'fighting',
      'fire',
      'flying',
      'ghost',
      'grass',
      'ground',
      'ice',
      'normal',
      'poison',
      'psychic',
      'rock',
      'steel',
      'water',
    ])
  })

  it('has no Houndour line (the user: it led Haunted Hollow’s picks)', () => {
    expect([228, 229].filter((d) => regionSpecies(data, REGION_ID).has(d))).toEqual([])
  })

  it('makes Abomasnow the Champion’s ace: his last and strongest', () => {
    const league = h.areas.find((a) => a.name === 'Frost League')!
    const champ = data.trainers[league.gyms.at(-1)!]!
    expect(champ.role).toBe('champion')
    const top = Math.max(...champ.team.map((m) => m.level))
    expect(champ.team.at(-1)).toEqual({ dex: 460, level: top })
    expect(champ.team.filter((m) => m.level === top)).toHaveLength(1)
  })

  it('makes Crown Shrine a whiteout: three waves below Abomasnow’s level, an Ice type in each, no Ghost to get past', () => {
    const shrine = h.areas.find((a) => a.name === 'Crown Shrine')!
    const mode = normaliseWhiteout(shrine.mode)!
    expect(shrine.mode).toEqual(DEFAULT_WHITEOUT)
    expect(mode.waves.map((w) => w.length)).toEqual([2, 3, 4])
    const boss = shrine.legendaryBoss![0]!
    expect(boss).toEqual({ dex: 460, level: 50, shiny: true })
    for (const w of mode.waves) {
      expect(w.some((f) => typesOf(f.dex).includes('ice'))).toBe(true)
      for (const f of w) {
        expect(typesOf(f.dex), data.species[f.dex]!.name).not.toContain('ghost')
        expect(f.level).toBeLessThanOrEqual(boss.level)
      }
    }
  })

  it('runs Sat 19 Dec 2026 → Sun 3 Jan 2027, exactly 15 days', () => {
    const w = h.world
    expect(new Date(w.start).getUTCDay()).toBe(6)
    expect(new Date(w.end).getUTCDay()).toBe(0)
    expect((Date.parse(w.end) - Date.parse(w.start)) / 86_400_000).toBe(15)
  })

  it('opens Evergreen Hill on Christmas Eve, Spear Pillar on Christmas Day and the Hall of Origin on New Year’s Day', () => {
    const before = (iso: string) => Date.parse(iso) - 1
    for (const [name, iso] of [
      ['Evergreen Hill', DATES.christmasEve],
      ['Spear Pillar', DATES.christmas],
      ['Hall of Origin', DATES.newYear],
    ] as const) {
      expect(areaOpenAt(data, areaId(name), before(iso)), name).toBe(false)
      expect(areaOpenAt(data, areaId(name), Date.parse(iso)), name).toBe(true)
    }
    // At the world's own hour, 12:00 UTC, on their day (the user's call).
    expect([DATES.christmasEve, DATES.christmas, DATES.newYear]).toEqual([
      '2026-12-24T12:00:00.000Z',
      '2026-12-25T12:00:00.000Z',
      '2027-01-01T12:00:00.000Z',
    ])
  })

  it('has 125 Pokémon to catch, all but its legendary prizes catchable before Spear Pillar and the Hall of Origin open', () => {
    const all = regionSpecies(data, REGION_ID)
    expect(all.size).toBe(125)
    const without = compileGameData({
      ...withSnowglobe(BUNDLE),
      areas: withSnowglobe(BUNDLE).areas.filter(
        (a) => a.name !== 'Spear Pillar' && a.name !== 'Hall of Origin',
      ),
    })
    const before = regionSpecies(without, REGION_ID)
    expect([...all].filter((d) => !before.has(d)).sort((a, b) => a - b)).toEqual([483, 484, 493])
  })

  it('gives shiny Stantler, Delibird, Abomasnow, Dialga, Palkia and Arceus as its prizes', () => {
    const w = smallWorlds(data).find((x) => x.id === WORLD_ID)!
    expect(worldPrizes(data, w).map((p) => p.dex)).toEqual(PRIZES)
  })

  it('holds an Ice type in every area', () => {
    for (const a of h.areas)
      expect(
        areaMons(a).some((d) => typesOf(d).includes('ice')),
        a.name,
      ).toBe(true)
  })

  it('sells every item its Pokémon evolve with, but the starters’ (found on the road)', () => {
    const sold = new Set([...h.world.shop.map((r) => r.key), ...Object.keys(EVOLUTION_FINDS)])
    for (const dex of regionSpecies(data, REGION_ID))
      for (const e of data.species[dex]!.evolutions ?? [])
        if (e.item && regionSpecies(data, REGION_ID).has(e.toDex))
          expect(sold, `${data.species[dex]!.name}: ${e.item}`).toContain(e.item)
  })

  it('meets a level-evolving species in the wild only below its evolution level', () => {
    for (const a of h.areas)
      for (const w of a.wildPool)
        for (const e of data.species[w.dex]!.evolutions ?? [])
          if (e.level != null && regionSpecies(data, REGION_ID).has(e.toDex))
            expect(w.maxLevel, `${a.name}: ${data.species[w.dex]!.name}`).toBeLessThan(e.level)
  })

  it('meets a species reached by level only from that level on, wild or on a trainer (the user’s report)', () => {
    // A wild Staravia at Lv.11 in Pinewood Forest, when Starly evolves at 14 (2026-11-21).
    const reachedAt = new Map<number, number>()
    for (const s of Object.values(data.species))
      for (const e of evolutionsIn(s.evolutions ?? [], REGION_ID))
        if (e.level != null) reachedAt.set(e.toDex, Math.min(reachedAt.get(e.toDex) ?? Infinity, e.level))
    for (const a of h.areas) {
      for (const w of a.wildPool) {
        const at = reachedAt.get(w.dex)
        if (at != null) expect(w.minLevel, `${a.name}: ${data.species[w.dex]!.name}`).toBeGreaterThanOrEqual(at)
      }
      for (const id of [...a.trainerPool.map((p) => p.trainerId), ...a.gyms])
        for (const m of data.trainers[id]!.team) {
          const at = reachedAt.get(m.dex)
          if (at != null)
            expect(m.level, `${a.name}: ${data.trainers[id]!.name}'s ${data.species[m.dex]!.name}`).toBeGreaterThanOrEqual(at)
        }
    }
  })

  it('deals in the Hall of Origin every Pokémon of the world that reaches 4 dice, fully evolved, not legendary', () => {
    // The user's call of 2026-11-29: its Pokémon weren't diverse enough.
    const strong = [...regionSpecies(data, REGION_ID)].filter((d) => {
      const s = data.species[d]!
      return !s.evolutions.length && !isLegendary(data, d) && effectiveStats(s, data.config.maxLevel, data).dice.length >= 4
    })
    const hall = h.areas.find((a) => a.name === 'Hall of Origin')!.wildPool.map((w) => w.dex)
    expect([...hall].sort((x, y) => x - y)).toEqual(strong.sort((x, y) => x - y))
    expect(hall.length).toBeGreaterThanOrEqual(50)
  })

  it('has no legendary or mythical but its prizes', () => {
    // The Egg groups' flag covers both (Arceus is a mythical).
    const met = h.areas.flatMap(areaMons)
    expect([...new Set(met.filter((d) => isLegendary(data, d)))]).toEqual([])
    for (const d of PRIZES) expect(isLegendary(data, d), `#${d}`).toBe(d >= 483)
  })

  it('deals 10 cards in every main area and 6 in a secret one, each with one item (two where the evolution items are) and one Center', () => {
    for (const a of h.areas) {
      const w = a.encounterWeights
      const total = w.wild + w.trainer + w.item + w.center + (w.casino ?? 0) + (w.trick ?? 0)
      if (a.name === 'Frost League') {
        expect(total).toBe(0)
        expect(w.gift ?? 0).toBe(0)
        expect(a.gyms).toHaveLength(5)
        continue
      }
      expect([a.name, total]).toEqual([a.name, a.hidden ? 6 : 10])
      const finds = a.lootPool.some((l) => l.itemKey in EVOLUTION_FINDS)
      expect([a.name, w.item, w.center]).toEqual([a.name, finds ? 2 : 1, 1])
    }
    expect(AREAS).toHaveLength(16)
  })

  it('turns each main area’s item card into a Gift card while its switch is on, and Evergreen Hill into three (docs/64 §4.0, §4.2)', () => {
    const on = { ...data, config: { ...data.config, giftCard: { ...data.config.giftCard, access: 'all' as const } } }
    const dealt = (d: GameData, name: string) => {
      const a = d.areas.find((x) => x.id === areaId(name))!
      return deckCounts(a.encounterWeights, deckAbilities(a, d))
    }
    for (const a of h.areas.filter((x) => !x.hidden && x.name !== 'Frost League')) {
      expect([a.name, a.encounterWeights.gift]).toEqual([a.name, 1])
      // Off (the default): the item cards, as before; on: a Gift in one's place, the deck still 10 cards (Toy Workshop
      // and Icicle Cave keep their second item card, so the evolution items are still found).
      const items = a.encounterWeights.item
      expect(dealt(data, a.name)).toMatchObject({ item: items, gift: 0 })
      expect(dealt(on, a.name)).toMatchObject({ item: items - 1, gift: 1 })
      expect(Object.values(dealt(on, a.name)).reduce((x, y) => x + y, 0)).toBe(10)
    }
    // Evergreen Hill: 2 wild, 2 trainers, a Center and 3 Gift cards, no item card; off, a plain secret area's 6 cards.
    expect(dealt(on, 'Evergreen Hill')).toMatchObject({ wild: 2, trainer: 2, center: 1, item: 0, gift: 3 })
    expect(dealt(data, 'Evergreen Hill')).toMatchObject({ wild: 2, trainer: 2, center: 1, item: 1, gift: 0 })
    // The other secret areas deal no gift.
    for (const name of ['Moonlit Glade', 'Crown Shrine', 'Spear Pillar', 'Hall of Origin'])
      expect(dealt(on, name).gift).toBe(0)
  })

  it('opens its secret areas as the user set: 20 caught, Christmas Eve, 50 caught, the League then Christmas, 90 caught then New Year', () => {
    const secrets = h.areas.filter((a) => a.hidden)
    expect(secrets.map((a) => [a.name, a.unlockConditions, a.legendaryBoss])).toEqual([
      ['Moonlit Glade', [{ kind: 'pokedex', count: 20 }], [{ dex: 234, level: 30, shiny: true }]],
      // Delibird comes out of a present while the Gift card is on (docs/64 §4.2).
      ['Evergreen Hill', [], [{ dex: 225, level: 40, shiny: true, present: true }]],
      ['Crown Shrine', [{ kind: 'pokedex', count: 50 }], [{ dex: 460, level: 50, shiny: true }]],
      [
        'Spear Pillar',
        [{ kind: 'cleared', areaId: h.region.leagueAreaId }],
        [
          { dex: 483, level: 70, shiny: true, raid: true },
          { dex: 484, level: 70, shiny: true, raid: true },
        ],
      ],
      [
        'Hall of Origin',
        [{ kind: 'pokedex', count: 90 }],
        [{ dex: 493, level: 90, shiny: true, raid: true }],
      ],
    ])
  })

  it('plays Moonlit Glade as Tracks in the Snow (docs/64 §4.1) while its switch is on; each secret has its own mode', () => {
    const secrets = h.areas.filter((a) => a.hidden)
    // Evergreen Hill's gameplay is its gift cards and Delibird's present (§4.2), not a mode.
    expect(secrets.map((a) => [a.name, a.mode?.kind ?? null])).toEqual([
      ['Moonlit Glade', 'tracks'],
      ['Evergreen Hill', null],
      ['Crown Shrine', 'whiteout'],
      ['Spear Pillar', 'timeRace'],
      ['Hall of Origin', 'portal'],
    ])
    expect(secrets[0]!.mode).toEqual(DEFAULT_TRACKS)
    // The switch ships Off: the glade is a plain secret area until the admin turns it on.
    expect(tracksModeOf(secrets[0], data)).toBeNull()
  })
})
