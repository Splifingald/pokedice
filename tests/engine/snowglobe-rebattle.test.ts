// Snowglobe Valley's Elite Rebattle (docs/64 §4.8, the user's brief of 2026-11-29): the Frost League again in four
// tiers once won, around +5, +10, +15 and +20 levels, mostly the League's teams. Gold's Champion Mega Evolves his
// Abomasnow and Gigantamaxes a Pokémon; Diamond's adds a Z-Move, and each Elite Four member has a Pokémon that Mega
// Evolves. Inside the world, the rebattle is the one event that reaches, while its own switch is on.
import { describe, expect, it } from 'vitest'
import {
  compileGameData,
  emptyProgress,
  enemyPlanFor,
  enterWorld,
  eventUnlocked,
  gmaxFormsOf,
  leagueArea,
  megaFormsOf,
  newSave,
  rebattleEncounter,
  rebattleLineup,
  rebattleOnHome,
  rebattleOpen,
  rebattleRegions,
  rebattleTiers,
  rebattleUpgradeLevel,
  type BundleRaw,
  type EventAccess,
  type SaveData,
} from '@/engine'
import { BUNDLE } from '@/config/bundle'
import { rebattleOnBoard } from '@/lib/leaderboard'
import {
  REBATTLE,
  REBATTLE_TIERS,
  REGION_ID,
  WORLD_ID,
  snowglobe,
  snowglobeRebattle,
  withSnowglobe,
} from '../../scripts/content-snowglobe-valley'

/** The game with Snowglobe Valley, the world and the rebattle open, and the world rebattle's switch as given. */
function dataWith(world: EventAccess) {
  const raw = withSnowglobe(BUNDLE)
  type Row = Record<string, unknown>
  const c = raw.config as Row & { smallWorlds: Row; events: Row & { rebattle: Row } }
  return compileGameData({
    ...raw,
    config: {
      ...c,
      smallWorlds: { ...c.smallWorlds, access: 'all' },
      events: { ...c.events, rebattle: { ...c.events.rebattle, access: 'all' } },
      worldRebattle: { access: world },
    },
  } as BundleRaw)
}
const data = dataWith('all')
const off = dataWith('off')

const league = snowglobe().areas.find((a) => a.name === 'Frost League')!
const leagueTeams = league.gyms.map((id) => snowglobe().trainers.find((t) => t.id === id)!)
const NOW = Date.parse('2026-12-28T12:00:00Z')
let n = 0
const newId = () => `p${++n}`

/** A Kanto save gone into the world, its League won there or not. */
function inWorld(d = data, won = true): SaveData {
  const s = enterWorld(newSave(4, d, 0, newId), d, d.config.smallWorlds.list.find((w) => w.id === WORLD_ID)!, 10101, NOW, newId)!
  return won ? { ...s, areaProgress: { ...s.areaProgress, [league.id]: { ...emptyProgress(), cleared: true } } } : s
}

const ICE_LEAGUE_GHOSTS = (dex: number) => [data.species[dex]!.type1, data.species[dex]!.type2].includes('ghost')

describe('its content', () => {
  it('has the game’s four tiers, each the Elite Four then the Champion, three Pokémon each', () => {
    expect(REBATTLE_TIERS).toEqual(rebattleTiers(data).map((t) => t.id))
    for (const tier of REBATTLE_TIERS) {
      expect(REBATTLE[tier].map((t) => t.name)).toEqual(leagueTeams.map((t) => t.name))
      expect(REBATTLE[tier].map((t) => t.sprite)).toEqual(
        leagueTeams.map((t) => t.spriteUrl!.replace('/trainers/classes/', '').replace('.png', '')),
      )
      for (const t of REBATTLE[tier]) {
        expect(t.team).toHaveLength(3)
        for (const [dex] of t.team) {
          expect(data.species[dex], `${tier} ${t.name} #${dex}`).toBeTruthy()
          // The world's rule: no Ghost a team of Normal types would be stuck on.
          expect(ICE_LEAGUE_GHOSTS(dex), `${tier} ${t.name} #${dex}`).toBe(false)
        }
      }
    }
  })

  it('stands around +5, +10, +15 and +20 levels over each member’s League team', () => {
    REBATTLE_TIERS.forEach((tier, i) => {
      REBATTLE[tier].forEach((t, k) => {
        const base = leagueTeams[k]!.team.map((m) => m.level)
        for (const [, level] of t.team) {
          expect(level - Math.min(...base), `${tier} ${t.name}`).toBeGreaterThanOrEqual(5 * (i + 1))
          expect(level - Math.max(...base), `${tier} ${t.name}`).toBeLessThanOrEqual(5 * (i + 1) + 1)
        }
      })
    })
  })

  it('keeps mostly the League’s Pokémon: at most one changed a member in each tier', () => {
    for (const tier of REBATTLE_TIERS)
      REBATTLE[tier].forEach((t, k) => {
        const own = new Set(leagueTeams[k]!.team.map((m) => m.dex))
        // Lapras moves from Fjord to the Champion from Gold on: the Champion's own count is two new at most.
        const max = t.role === 'champion' && (tier === 'gold' || tier === 'diamond') ? 2 : 1
        expect(t.team.filter(([dex]) => !own.has(dex)).length, `${tier} ${t.name}`).toBeLessThanOrEqual(max)
      })
  })

  it('gives the Champion a Mega Abomasnow, from Gold a Gigantamax too, in Diamond a Z-Move too', () => {
    const powers = (tier: (typeof REBATTLE_TIERS)[number]) =>
      REBATTLE[tier].at(-1)!.team.flatMap(([dex, , p]) => (p ? [[dex, p]] : []))
    expect(powers('bronze')).toEqual([[460, 'mega']])
    expect(powers('silver')).toEqual([[460, 'mega']])
    expect(powers('gold')).toEqual([
      [131, 'gmax'],
      [460, 'mega'],
    ])
    expect(powers('diamond')).toEqual([
      [461, 'z'],
      [131, 'gmax'],
      [460, 'mega'],
    ])
  })

  it('gives each Elite Four member one Pokémon that Mega Evolves in Diamond, and none before', () => {
    for (const tier of REBATTLE_TIERS)
      for (const t of REBATTLE[tier].slice(0, 4)) {
        const powered = t.team.filter(([, , p]) => p)
        if (tier !== 'diamond') expect(powered, `${tier} ${t.name}`).toEqual([])
        else {
          expect(powered.map(([, , p]) => p), t.name).toEqual(['mega'])
          expect(megaFormsOf(data, powered[0]![0]).length, t.name).toBeGreaterThan(0)
        }
      }
    for (const [dex, , p] of REBATTLE.diamond.at(-1)!.team)
      if (p === 'gmax') expect(gmaxFormsOf(data, dex).length).toBeGreaterThan(0)
  })

  it('writes one trainer a member and tier, and the lineup the game reads', () => {
    const { trainers, lineups } = snowglobeRebattle()
    expect(trainers).toHaveLength(20)
    expect(new Set(trainers.map((t) => t.id)).size).toBe(20)
    expect(data.config.rebattleLineups[REGION_ID]).toEqual(lineups)
    expect(data.trainers[lineups.diamond.at(-1)!]!.team.map((m) => m.power ?? null)).toEqual(['z', 'gmax', 'mega'])
  })
})

describe('a Pokémon’s own power', () => {
  const trainer = { regionId: 'kanto', role: 'elite' as const, ace: false }
  const save = newSave(4, data, 0, newId)

  it('is used whatever its place, the region or the player’s unlocks', () => {
    expect(enemyPlanFor(save, data, { dex: 130, level: 74 }, { ...trainer, power: 'mega' })?.mega).toBe(10041)
    expect(enemyPlanFor(save, data, { dex: 131, level: 79 }, { ...trainer, power: 'gmax' })?.gmax).toBe(10204)
    expect(enemyPlanFor(save, data, { dex: 461, level: 79 }, { ...trainer, power: 'z' })?.z).toBe(true)
  })

  it('leaves a Pokémon without that form as it is', () => {
    expect(enemyPlanFor(save, data, { dex: 461, level: 79 }, { ...trainer, power: 'mega' })).toBeNull()
  })

  it('is nothing without one: an ace in Kanto, before the player has Megas, stays as it was', () => {
    expect(enemyPlanFor(save, data, { dex: 130, level: 74 }, { ...trainer, ace: true })).toBeNull()
  })
})

describe('inside the world', () => {
  it('opens once its League is won, while its switch is on, the one event that reaches inside', () => {
    expect(rebattleRegions(data)).toContain(REGION_ID)
    expect(eventUnlocked('rebattle', inWorld(data, false), data)).toBe(false)
    const s = inWorld()
    expect(rebattleOpen(s, data, REGION_ID)).toBe(true)
    expect(eventUnlocked('rebattle', s, data)).toBe(true)
    expect(rebattleOnHome(s, data)).toBe(true)
    expect(eventUnlocked('wheel', s, data)).toBe(false)
    expect(eventUnlocked('raid', s, data)).toBe(false)
  })

  it('is nowhere while its switch is off', () => {
    const s = inWorld(off)
    expect(rebattleRegions(off)).not.toContain(REGION_ID)
    expect(eventUnlocked('rebattle', s, off)).toBe(false)
    expect(rebattleEncounter(s, off, REGION_ID)).toBeNull()
  })

  it('starts on Bronze’s first member at the League’s upgrades + 1', () => {
    const s = inWorld()
    const enc = rebattleEncounter(s, data, REGION_ID)
    expect(enc?.kind).toBe('gym')
    if (enc?.kind !== 'gym') return
    expect(enc.name).toBe('Elite Four Fjord')
    expect(enc.team.map((m) => m.level)).toEqual([58, 58, 59])
    expect(enc.upgradeLevel).toBe((leagueArea(data, REGION_ID)!.enemyUpgradeLevel ?? 0) + 1)
    expect(rebattleUpgradeLevel(data, REGION_ID, 3)).toBe(10)
    expect(rebattleLineup(s, data, REGION_ID, 3).at(-1)!.team.map((m) => m.power)).toEqual(['z', 'gmax', 'mega'])
  })

  it('stays off the world’s leaderboard, which ends at its League as before', () => {
    expect(rebattleOnBoard(data, REGION_ID)).toBe(0)
    expect(rebattleOnBoard(data, 'kanto')).toBe(rebattleTiers(data).length)
  })
})
