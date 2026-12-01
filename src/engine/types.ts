// Core domain types shared by the engine, the seed script and the UI.
// Pure declarations — no runtime dependencies.

import type { Lang } from '@/i18n/langs'

export const POKE_TYPES = [
  'normal',
  'fire',
  'water',
  'electric',
  'grass',
  'ice',
  'fighting',
  'poison',
  'ground',
  'flying',
  'psychic',
  'bug',
  'rock',
  'ghost',
  'dragon',
  'dark',
  'steel',
  'fairy',
] as const
export type PokeType = (typeof POKE_TYPES)[number]
export type DieType = PokeType | 'base'
export const DIE_TYPES: readonly DieType[] = ['base', ...POKE_TYPES]

/** 'heal' is a self-effect (Grass): it never sits on a Pokémon, it resolves on the attack that rolled it. */
export const STATUS_KINDS = ['burn', 'poison', 'frozen', 'paralyze', 'confuse', 'heal'] as const
export type StatusKind = (typeof STATUS_KINDS)[number]

export type Face = { kind: 'number'; value: number } | { kind: 'status'; status: StatusKind; value: number }

export interface DiceTypeDef {
  type: DieType
  label: string
  color: string
  faces: Face[]
  /** A few words on what the die does, shown under its faces ("Stacking burn"). */
  description: string
  upgradeable: boolean
  countsForMajority: boolean
  sortOrder: number
}

export interface DiceEntry {
  type: DieType
  count: number
}

export type MilestoneEffect = 'UPGRADE_DIE' | 'REPLACE_DIE' | 'ADD_REROLL' | 'ADD_DIE' | 'ADD_HP' | 'EVOLVE'
export interface Milestone {
  level: number
  effect: MilestoneEffect
  /** UPGRADE_DIE / REPLACE_DIE / ADD_DIE target type; defaults to the species' Type 1. */
  dieType?: DieType
  /** REPLACE_DIE source type — the die that gets swapped out; defaults to 'base'. */
  fromDieType?: DieType
  /** ADD_REROLL / ADD_HP amount; defaults to 1 / 0. */
  amount?: number
}

export interface Evolution {
  toDex: number
  /** Evolves on reaching this level… */
  level: number | null
  /** …or when this item (an evolution stone's key) is used on it — then `level` is null. */
  item?: string | null
  /** Only while the player is in this region (Pikachu → Alolan Raichu in Alola). */
  region?: RegionId | null
  /** Never while the player is in this region — where a regional form takes its place (Pikachu → Raichu outside Alola). */
  notInRegion?: RegionId | null
}

/**
 * What kind of form a species row is, when it is not a plain species:
 * - `regional`: an Alolan, Galarian, Hisuian or Paldean form — a Pokémon of its own, caught, evolved and kept;
 * - `mega`: a Mega Evolution — battle only, from a Lv.50 Pokémon of species `of` once Mega Evolution is unlocked;
 * - `gmax`: a Gigantamax form — battle only, for a few turns, once Gigantamax is unlocked (never with a Mega);
 * - `battle`: another battle-only look (Giratina's Origin Forme, Arceus's types) the engine switches to mid-fight;
 * - `appliance`: one of Rotom's appliances (docs/73) — saved like a regional form (caught, levelled, in the Box), but
 *   on the Rotom Pokédex rather than the region's, where Rotom keeps its one entry.
 */
export type FormKind = 'regional' | 'appliance' | 'mega' | 'gmax' | 'battle'

export interface SpeciesForm {
  /** The species this is a form of: the national dex number for a regional form, the Pokémon that turns into it otherwise. */
  of: number
  kind: FormKind
  /** The region this form belongs to (its generation, for `regionOfSpecies`). Unset = the region of `of`. */
  region?: RegionId | null
  /**
   * Battle forms only — when the engine switches to it. `lowHp`: below half HP, swapping one `swapDie.from` die for a
   * `swapDie.to` one (Giratina). `choice`: picked from a menu, every die turning into the form's type (Arceus).
   * `weather`: as a fight under one of `weather` starts, its dice of the species' type turning into the form's
   * (Castform, docs/62 §3).
   */
  trigger?: 'lowHp' | 'choice' | 'weather' | null
  weather?: Weather[] | null
  swapDie?: { from: DieType; to: DieType } | null
  /** A `mega` row that is a Primal Reversion or an Ultra Burst: the same rules, its own name in the game. */
  mechanic?: 'primal' | 'ultra' | null
}

export interface Species {
  dex: number
  name: string
  type1: PokeType
  type2: PokeType | null
  baseHp: number
  maxHp: number
  speed: number
  spriteUrl: string
  dice: DiceEntry[]
  rerolls: number
  /** 1 (always caught) … 9 (legendary): the catch die plus a ball's bonus must reach it. */
  catchValue: number
  evolutions: Evolution[]
  milestones: Milestone[]
  notes?: string | null
  /** Set on every form row (regional, Mega, battle); absent on a plain species. */
  form?: SpeciesForm | null
}

export interface TypeChartRow {
  attacking: PokeType
  defending: PokeType
  multiplier: number
}

export const COMBO_KEYS = [
  'pair',
  'two_pair',
  'three_kind',
  'small_straight',
  'full_house',
  'four_kind',
  'full_straight',
  'five_kind',
] as const
export type ComboKey = (typeof COMBO_KEYS)[number]

export const COMBO_NAMES: Record<ComboKey, string> = {
  pair: 'Pair',
  two_pair: 'Two Pair',
  three_kind: 'Three of a Kind',
  small_straight: 'Small Straight',
  full_house: 'Full House',
  four_kind: 'Four of a Kind',
  full_straight: 'Full Straight',
  five_kind: 'Five of a Kind',
}

/**
 * How big a combo feels (docs/38): 1 a pair or two pairs, 2 three of a kind or a small straight, 3 a full house or four
 * of a kind, 4 a full straight or five of a kind. Presentation only: the damage comes from the combo's own bonus.
 */
export const COMBO_TIERS: Record<ComboKey, 1 | 2 | 3 | 4> = {
  pair: 1,
  two_pair: 1,
  three_kind: 2,
  small_straight: 2,
  full_house: 3,
  four_kind: 3,
  full_straight: 4,
  five_kind: 4,
}

/** A roll's combo tier: 0 with no combo. */
export const comboTier = (key: ComboKey | null | undefined): 0 | 1 | 2 | 3 | 4 => (key ? COMBO_TIERS[key] : 0)

export interface ComboUpgradeRow {
  comboKey: ComboKey
  level: number
  bonus: number
  cost: number
}

export interface DieUpgradeRow {
  dieType: PokeType
  level: number
  bonus: number
  cost: number
}

/**
 * 'casino': the Game Corner — a slot machine the player can play as long as they like (Rocket Hideout). 'trick': Trick
 * or Treat (docs/29) — a ghost tempted with treats and caught with a Trick Ball, dealt only while its switch is on.
 * 'versus': a real player's team (docs/54), dealt only while its switch is on and the server has one for the area.
 * 'gift': the Gift card (docs/64 §4.0) — a present to open or make bigger, dealt only while its switch is on, in place
 * of the area's item cards.
 */
export const ENCOUNTER_KINDS = ['wild', 'trainer', 'center', 'item', 'casino', 'trick', 'versus', 'gift'] as const
export type EncounterKind = (typeof ENCOUNTER_KINDS)[number]
/** Cards in an area's encounter deck; 'legend' is a fled legendary coming back (one per deck until it's caught). */
export type DeckCard = EncounterKind | 'legend'

/** One card of a set opening round (docs/46): what it is, decided in advance. */
export type OpeningCard =
  | { kind: 'wild'; dex: number; level: number }
  /** A trainer from the trainers table; `prize` ₽ for the win, in place of the usual Σ levels. */
  | { kind: 'trainer'; trainerId: string; prize?: number }
  /** A find: `qty` of an item, or Pokédollars (itemKey 'money'). */
  | { kind: 'item'; itemKey: string; qty: number }
  | { kind: 'center' }

/** An area's first rounds, set (docs/46): Route 1's opening. */
export interface OpeningRoundsConfig {
  access: EventAccess
  /** The area they're played in. */
  areaId: string
  /** Its first rounds in order, each card in the order it's met. The rounds after them are shuffled decks as before. */
  rounds: OpeningCard[][]
}

/** Day and night (docs/32): the half of the day an area's wild Pokémon is met in, where the region keeps the time. */
export const DAY_TIMES = ['day', 'night'] as const
export type DayTime = (typeof DAY_TIMES)[number]

export interface WildPoolEntry {
  id: string
  dex: number
  weight: number
  minLevel: number
  maxLevel: number
  /**
   * Met only by day or only by night (docs/32), as in the real games; absent or null = any time. Read only in a region
   * that keeps the time (Johto) while the switch is on: elsewhere every row is met at any hour.
   */
  time?: DayTime | null
}

export interface TrainerPoolEntry {
  id: string
  trainerId: string
  weight: number
}

/** One line of an area's loot table: an item (or Pokédollars, itemKey 'money'), how often, how many, once or not. */
export interface LootEntry {
  id: string
  itemKey: string
  weight: number
  /** Found once per save: struck off the area's table after that. */
  unique: boolean
  /** Quantity found (for money: the ₽ amount), drawn between these. */
  minQty: number
  maxQty: number
  /**
   * A Pokémon posing as this item (docs/61 §3): Voltorb in a Poké Ball. Dealt and shown as the find, it springs out as
   * a wild Pokémon when picked up, at a level between these. Only while its switch is on.
   */
  disguise?: LootDisguise | null
}

export interface LootDisguise {
  dex: number
  minLevel: number
  maxLevel: number
}

/** Battle scenes (public/battle/*.png). */
export const BATTLE_BACKGROUNDS = ['grass', 'sea', 'water', 'rock', 'default'] as const
export type BattleBackground = (typeof BATTLE_BACKGROUNDS)[number]

/**
 * A roadblock boss (docs/61 §2): a Pokémon across the road, not a legendary. Its kind picks its words: Snorlax asleep,
 * Sudowoodo the "tree", Kecleon unseen.
 */
export const ROADBLOCK_KINDS = ['sleeping', 'tree', 'invisible'] as const
export type RoadblockKind = (typeof ROADBLOCK_KINDS)[number]

export interface BossDef {
  dex: number
  level: number
  /** A Pokémon blocking the road rather than a legendary (docs/61 §2): the same rules, its own words. */
  roadblock?: RoadblockKind | null
  /** Victory Road style: the boss triggers when the team's average level reaches this, instead of once every round is done. */
  teamAvgThreshold?: number
  /** Upgrade level this legendary fights at; unset = the area's. */
  upgradeLevel?: number | null
  /** Battle scene for this legendary; unset = the area's. */
  battleBackground?: BattleBackground | null
  /**
   * Always shiny (the Red Gyarados kind of legendary): colours only, nothing about the fight changes. Without it, each
   * appearance rolls the wild odds (`shinyChance`).
   */
  shiny?: boolean
  /**
   * A progression raid (docs/24): fought as a raid in this area once the area is completed, never as a boss, and
   * caught nowhere else here. Only while Raid Battles are switched on for the player; otherwise a boss as before.
   */
  raid?: boolean
  /**
   * It comes out of a present (the Gift card's, docs/64 §4.2: Evergreen Hill's Delibird): its challenge opens on a
   * present that only grows and bursts on the last tap, then the fight. Only while the Gift card is on; a plain boss
   * otherwise.
   */
  present?: boolean
  /**
   * Its hidden talent (docs/51 §1b), the admin's call for this boss: true it always carries it, false never; unset, the
   * game's rule (a legendary always, a starter line never, any other at the wild odds). Only while talents are on.
   */
  talent?: boolean | null
  /**
   * A Titan (docs/62 §7): fought in two phases, the second bigger and stronger after a Herba Mystica, never caught.
   * Only while the Titans' switch is on for the player; otherwise the area has no boss.
   */
  titan?: TitanDef | null
}

/** A Titan's own (docs/62 §7); its numbers are the Titans' config. */
export interface TitanDef {
  /** The species fought instead by a player in Green's look (Violet's side): Iron Treads for Great Tusk. */
  versionDex?: number | null
  /** A second Titan fought beside it in the first phase (Tatsugiri with Dondozo), which jumps in for the second. */
  partner?: { dex: number; level: number } | null
}

/** Levels relative to the team average, both ends included: { min: -15, max: -10 } = 15 to 10 levels below. */
export interface LevelOffsetRange {
  min: number
  max: number
}

/** Per kind of foe; a kind left out (or null) keeps ± game_config.scaleLevelSpread. */
export interface ScaleOffsets {
  wild?: LevelOffsetRange | null
  trainer?: LevelOffsetRange | null
}

export interface Area {
  id: string
  orderIndex: number
  /** Which region's chain this area belongs to. Absent in older data = 'kanto' (see `regionOfArea`). */
  regionId?: RegionId
  name: string
  bannerUrl: string | null
  /** Rounds (full encounter decks) to complete before the gym / legendary waits and the area can clear. Null = never clears (secret areas). */
  roundsToClear: number | null
  minLevel: number
  maxLevel: number
  /**
   * Copies of each card in a deck; Trick or Treat's (docs/29), a real player's (docs/54) and the Gift card's (docs/64
   * §4.0) are optional, as content from before them has none. While the Gift card is on, its copies replace the item
   * cards: an area with `gift` deals no item card then.
   */
  encounterWeights: Record<Exclude<EncounterKind, 'trick' | 'versus' | 'gift'>, number> & {
    trick?: number
    versus?: number
    gift?: number
  }
  backtrackMultiplier: number
  legendaryBoss: BossDef[] | null
  scalesToTeam: boolean
  /** scalesToTeam areas: where foe levels fall around the team average. Unset = ± game_config.scaleLevelSpread. */
  scaleOffsets?: ScaleOffsets | null
  /** Easy areas send a Center next whenever a team member is K.O. */
  easyMode: boolean
  /** Upgrade level (dice and combos) of every foe here; null = game_config.enemyUpgradeLevel. */
  enemyUpgradeLevel: number | null
  /** Battle scene of every fight here (trainers and legendaries may override it); null = 'default'. */
  battleBackground: BattleBackground | null
  /** Hidden areas sit outside the linear chain and unlock when every condition holds. */
  hidden: boolean
  unlockConditions: UnlockCondition[] | null
  /** Gym / Elite trainers fought in order once every round is done; all must fall for the area to clear. */
  gyms: string[]
  wildPool: WildPoolEntry[]
  trainerPool: TrainerPoolEntry[]
  lootPool: LootEntry[]
  /**
   * How the area plays instead of rounds: Distortion World's portal run (docs/28), Newmoon Island's nightmare
   * (docs/30), Moonlit Glade's Tracks in the Snow (docs/64 §4.1), Crown Shrine's whiteout (§4.3), Spear Pillar's race
   * of time and space (§4.4). Absent or null = a plain area.
   */
  mode?: AreaMode | null
}

/**
 * An area's special mode: the portal run (docs/28), the nightmare (docs/30), the Safari (docs/61 §4), Tracks in the Snow
 * (docs/64 §4.1), the whiteout (§4.3) or the time race (§4.4).
 */
export type AreaMode = PortalRunMode | NightmareMode | SafariMode | TracksMode | TimeRaceMode | WhiteoutMode

/** One of the race's two gates at a fork leading to a legend (docs/64 §4.4): its type, and whose raid it opens. */
export interface TimeRaceLegend {
  type: PokeType
  /** The legend's dex: one of the area's raid bosses (`legendaryBoss`). */
  dex: number
}

/**
 * The race of time and space (docs/64 §4.4, Spear Pillar): a time trial. From READY! the clock runs on the server's
 * time: `perFork` fights after each fork, each fork two gates of a type (the next foes of that type, drawn from the
 * area's wild pool); the forks are `forks` then the last one, whose gates are the `legends`' types: the gate taken there
 * opens that legend's raid when the last fight is won within `seconds`. Each gate holds a find: an item, or a time shard
 * (`shard.seconds` more on the clock). No Pokémon Center, no catch, no way out but a full K.O. or the clock; inside it
 * every fight plays at one speed (`speed`) with no auto-battle, so the clock means the same for everyone. Once that
 * legend is caught, one `replay` with its own forks, the other legend's gate alone at the end, foes `levelBonus` higher
 * and `seconds` on the clock. Every number is the admin's.
 */
export interface TimeRaceMode {
  kind: 'timeRace'
  /** The forks before the last, in order: two gate types each. */
  forks: [PokeType, PokeType][]
  /** The last fork's gates: each type opens its legend's raid. */
  legends: TimeRaceLegend[]
  /** Fights after each fork (3). */
  perFork: number
  /** The clock at READY!, in seconds (12:00). */
  seconds: number
  /** A gate's find: a time shard `chance` % of the time (`seconds` more on the clock), else an item from `items`. */
  shard: { chance: number; seconds: number }
  items: { key: string; qty: number; weight: number }[]
  /** The battle's speed inside the race, for everyone (1.5: the quick speed). */
  speed: number
  /** The one replay, once the first legend is caught: its forks, its foes' extra levels, its clock. */
  replay: { forks: [PokeType, PokeType][]; levelBonus: number; seconds: number }
  /** The legends' raids once won: their level, the foe's dice level, its HP bars and the teams' level cap. */
  raid: { level: number; upgradeLevel: number; bars: number; teamCap: number }
}

/** A gate at a fork, as drawn: its type and its find (an item, or a time shard; none when the admin left neither). */
export interface TimeRaceGate {
  type: PokeType
  find: { kind: 'shard'; seconds: number } | { kind: 'item'; key: string; qty: number } | null
}

/** Where the race stands, in its area's progress (so it's saved and parked with the region). */
export interface TimeRaceState {
  /** In a try: the player can't leave the area until it is won, lost to the clock or to a full K.O. */
  active: boolean
  /** The server's time at READY! (ms). */
  startedAt?: number
  /** The server's time the clock reaches 0:00 (ms): READY! plus the clock plus the shards picked up. */
  deadline?: number
  /** Fights won this try. */
  fights: number
  /** The gates taken this try, in order (their types). */
  path: PokeType[]
  /** A fork is open: its gates, waiting for the pick. */
  gates?: TimeRaceGate[] | null
  /** Species met since the last fork (the next foe is another one while the pool allows). */
  met?: number[]
  /** Time shards picked up this try. */
  shards?: number
  /** What was left on the clock when the last try was won (ms), for the win's line. */
  left?: number
  /** The legends (dex) whose raid a won try opened, in order: the first race's, then the replay's. */
  won?: number[]
  /** The last win's moment has played. */
  wonSeen?: boolean
  /** Tries started here. */
  tries?: number
}

/** One of the whiteout's foes (docs/64 §4.3): a wild Pokémon at a set level, met in its wave's order. */
export interface WhiteoutFoe {
  dex: number
  level: number
}

/**
 * The whiteout (docs/64 §4.3, Crown Shrine): weather survival. Its `waves` of fixed foes are fought one after the other,
 * as wild Pokémon that can't be caught, in the blizzard: every Pokémon that isn't of the weather's spared types loses
 * the weather's share of its max HP each round, both sides (the raids' rule, engine/raidSpecials.ts). After every wave
 * a bonfire heals the team `bonfirePercent` % of each one's max HP, and it is the only place the team can change and
 * the bag be used; in battle the bag stays shut. After the last bonfire: the area's boss, in the blizzard too. Caught,
 * the area closes for good; a full K.O. sends the player back to wave 1. Every number is the admin's.
 */
export interface WhiteoutMode {
  kind: 'whiteout'
  waves: WhiteoutFoe[][]
  /** The weather of every fight here: snow (Ice spared) or a sandstorm (Rock, Ground, Steel spared); null = none. */
  weather: 'snow' | 'sand' | null
  /** % of max HP a bonfire gives back to every team member still standing (never above its max). */
  bonfirePercent: number
}

/** Where the whiteout stands, in its area's progress (so it's saved and parked with the region). */
export interface WhiteoutState {
  /** Under way: the player can't travel elsewhere until it ends. */
  active: boolean
  /** Waves cleared this try (the next foes are `waves[wave]`). */
  wave: number
  /** Foes beaten in the wave under way. */
  foe: number
  /** At a bonfire (a wave just cleared, or the boss got away): the team and the bag open, MOVE ON next. */
  bonfire?: boolean
  /** This bonfire's heal has been given (a reload doesn't give it twice). */
  warmed?: boolean
  /** Every wave and bonfire behind: the boss is next. */
  boss?: boolean
  /** The boss caught: the blizzard is over, the area closed for good. */
  won?: boolean
  /** The outro has played. */
  wonSeen?: boolean
  /** Tries started here (a wipe ends one). */
  tries?: number
}

/** One round of Tracks in the Snow (docs/64 §4.1): its glade of snowy bushes and what they hold. */
export interface TracksRound {
  /** Bushes on a side: a size × size glade. */
  size: number
  /** Bushes the player may open before the snow falls (a fresh glade, Stantler moved). */
  taps: number
  /** Bushes holding a wild Pokémon of the area's pool, a find of its loot, a warm cabin (a Pokémon Center's heal). */
  wild: number
  finds: number
  cabins: number
  /** Stantler never hides in one of the 8 bushes around the first one opened either (the 4 × 4: a little hunting). */
  apart: boolean
}

/**
 * Tracks in the Snow (docs/64 §4.1, Moonlit Glade): hide and seek with Stantler, round after round. Each round is a
 * glade of snowy bushes; the first opened is never Stantler's (it is hidden only then, away from it). Every bush opened
 * shows hoofprints pointing at it (or only the empty ones, `emptyPrintsOnly`). Each round but the last ends on a wild
 * Stantler (the boss's species, catchable); the last on the area's boss (the shiny Stantler). Every number is the
 * admin's.
 */
export interface TracksMode {
  kind: 'tracks'
  rounds: TracksRound[]
  emptyPrintsOnly: boolean
}

/** What a bush of the glade holds. */
export type TracksBush = 'stantler' | 'wild' | 'find' | 'cabin' | 'empty'

/** The glade being searched (one snowfall's): it lives in the save, so a reload can't reshuffle it. */
export interface TracksField {
  /** Bushes left to open before the snow falls. */
  taps: number
  /** What each bush holds, row by row; null until the first is opened (Stantler is hidden then, away from it). */
  bushes: TracksBush[] | null
  /** The bushes opened, in order. */
  opened: number[]
  /** Stantler was found: its fight (and its catch) decide; back on the glade without it, it has bolted. */
  found?: boolean
  /** Fresh snow fell on this glade (the last one ran out of taps): said on the glade until a bush is opened. */
  snowed?: boolean
  /** Stantler bolted to another bush (it fled, or the throw missed): said on the glade until a bush is opened. */
  bolted?: boolean
}

/** Where Tracks in the Snow stands, in its area's progress (so it's saved and parked with the region). */
export interface TracksState {
  /** In the glade: begun, not over. A trip Home keeps it (and its field). */
  active: boolean
  /** Rounds cleared, kept through a wipe and a trip Home: the next is `rounds[round]`. */
  round: number
  field?: TracksField | null
  /** The shiny Stantler caught: from then on the glade is played again, its last Stantler a classic one. */
  won?: boolean
  /** The outro has played. */
  wonSeen?: boolean
  /** Times the glade was entered (BEGIN). */
  tries?: number
}

/**
 * A Safari (docs/61 §4): a secret area of its own where nobody battles. Its wild cards are Safari encounters, Trick or
 * Treat's gauge with Bait and Safari Balls, while the Safari's switch is on; off, they're fought as wild Pokémon.
 */
export interface SafariMode {
  kind: 'safari'
}

/** One of the nightmare's foes, met in its order (docs/30): a wild Pokémon at a set level. */
export interface NightmareFoe {
  dex: number
  level: number
}

/** An item the nightmare gives once a round is won (docs/30): once for good, not on every try. */
export interface NightmareGift {
  /** The round (1-based) whose win gives it. */
  round: number
  key: string
  qty: number
}

/**
 * The nightmare (docs/30, Newmoon Island): Darkrai's dream. Its `foes` are fought one a round, in their order, as wild
 * Pokémon that can't be caught; after each round but the last, Darkrai's shadow strikes the team for `strikePercent` %
 * of each one's max HP (never a K.O.); a round's `gifts` go into the bag. The player can't travel to another area until
 * it ends (the Mart, the menus and Home stay open). Winning the last round wakes the player, for good, and opens the
 * area's raid at `raid`'s numbers. A full K.O. wakes them too, the rounds back to 0. Every number is the admin's.
 */
export interface NightmareMode {
  kind: 'nightmare'
  foes: NightmareFoe[]
  /** % of max HP Darkrai's shadow takes from every team member after a round (rounded, at least 1, never a K.O.). */
  strikePercent: number
  gifts: NightmareGift[]
  /** The area's raid once the nightmare is over: its level, the foe's dice level, its HP bars and the teams' level cap. */
  raid: { level: number; upgradeLevel: number; bars: number; teamCap: number }
}

/** Where the nightmare stands, in its area's progress (so it's saved and parked with the region). */
export interface NightmareState {
  /** In the nightmare: the player can't travel elsewhere until it ends. */
  active: boolean
  /** Rounds won this try (the next foe is `foes[round]`). */
  round: number
  /** Darkrai's shadow is due to strike (a round was just won): played and applied before the next round. */
  strike?: boolean
  /** The rounds whose gift was given (once for good, kept through wipes). */
  gifted?: number[]
  /** Every round won: woken up for good, the raid open. */
  won?: boolean
  /** The waking's moment has played. */
  wonSeen?: boolean
  /** Tries started here (a wipe ends one). */
  tries?: number
}

/**
 * The portal run (docs/28, Distortion World): an endless deck of `wild` wild Pokémon and `items` finds, shuffled, then
 * a distortion card; close `portals` of them in one go, with no Pokémon Center and no way out but a full K.O. Each
 * distortion offers `offers` boons of distinct kinds drawn by weight; the last one wins the run and opens the area's
 * raid at `raid`'s numbers. Every number is the admin's (Admin → Areas).
 */
/**
 * How a portal run is dressed (docs/28, docs/64 §4.5): Distortion World's portals (the default), or the Hall of
 * Origin's stairway of light, its landings ended by altars and its damage boons named after Arceus's Plates. The
 * rules and numbers are the same either way: only the words and the effects change.
 */
export type PortalSkin = 'distortion' | 'plates'

export interface PortalRunMode {
  kind: 'portal'
  /** Its look (absent: Distortion World's). */
  skin?: PortalSkin
  portals: number
  wild: number
  items: number
  offers: number
  /** Heal every Pokémon still standing by `percent` % of its max HP. */
  heal: { weight: number; percent: number }
  /** Bring one K.O. Pokémon back, with a Revive's HP. */
  revive: { weight: number }
  /** + `amount` damage on every attack of one of the team's dice types (stacks). */
  boost: { weight: number; amount: number }
  /** One more die for one Pokémon, of one of its types, up to `maxDice` dice. */
  die: { weight: number; maxDice: number }
  /** A rare item into the bag, drawn from `items` by weight. */
  item: { weight: number; items: { key: string; weight: number }[] }
  /**
   * ₽ for each portal closed (each landing climbed) the first time only (the Hall of Origin's 100, the user's call of
   * 2026-11-27): a run after a wipe pays only the ones never reached. Absent or 0: none.
   */
  landingGold?: number
  /**
   * The area's raid once the run is won: its level, the foe's dice level, its HP bars and the teams' level cap.
   * `barTypes`: the type the raid Pokémon takes at the start of each bar (the Hall of Origin's Arceus changing its Plate:
   * Normal → Ice → Steel → Dragon), through its type forms; absent or short, it keeps the type it has.
   * `dailyRules`: it plays by its Pokémon's daily raid's own rules (docs/40: Arceus's type changes, its telegraphed
   * spread attack, its last bar, its bars and their HP) at this level, dice level and team cap; `barTypes` is ignored
   * then. The Hall of Origin's Arceus, the user's call of 2026-11-29.
   */
  raid: {
    level: number
    upgradeLevel: number
    bars: number
    teamCap: number
    barTypes?: PokeType[]
    dailyRules?: boolean
  }
}

/** One boon a distortion offers (docs/28), as drawn: who and what it names is fixed when it's offered. */
export type DistortionOffer =
  | { kind: 'heal'; percent: number }
  | { kind: 'revive'; uid: string }
  | { kind: 'boost'; type: PokeType; amount: number }
  | { kind: 'die'; uid: string; type: PokeType }
  | { kind: 'item' }

export type DistortionKind = DistortionOffer['kind']

/** A portal run's card: a wild Pokémon, a find, or the distortion that ends each cycle. */
export type PortalCard = 'wild' | 'item' | 'distortion'

/** Where a portal run stands, in its area's progress (so it's saved and parked with the region). */
export interface PortalState {
  /** Inside a run: the team can't leave the area until it wins or is K.O. */
  active: boolean
  /** Distortions closed this run. */
  closed: number
  /** Cards left in this cycle, drawn from the end (the distortion is the first one, so it comes last). */
  deck: PortalCard[]
  /** A distortion is open: the boons to pick one from. */
  offers?: DistortionOffer[] | null
  /** Run bonuses: + damage on attacks of each type. */
  boosts?: Partial<Record<PokeType, number>>
  /** Run bonuses: extra dice, by Pokémon (instance id). */
  dice?: Record<string, PokeType[]>
  /** Every portal closed: the run is over for good, the raid is open. */
  won?: boolean
  /** The victory's moment has played. */
  wonSeen?: boolean
  /** Runs started here (a wipe ends one). */
  tries?: number
  /** The most portals ever closed in one run here: `landingGold` is paid once for each (kept through a wipe). */
  paid?: number
}

export type UnlockCondition =
  | { kind: 'pokedex'; count: number }
  | { kind: 'maxLevel'; level: number }
  /** Another area is open (reached) — e.g. the Rocket Hideout once Celadon's area is. */
  | { kind: 'area'; areaId: string }
  /** Another area is cleared — e.g. a small world's league beaten, every main area done (docs/26 §2.5). */
  | { kind: 'cleared'; areaId: string }
  /**
   * Every species listed is caught, in any region's Pokédex (docs/61 §1): Snowpoint Temple waits for the three Regis,
   * caught in Hoenn. Caught rather than owned, so trading one away doesn't shut the area again.
   */
  | { kind: 'caught'; dex: number[] }

/**
 * The roaming legendaries. They have no area of their own: once every Pokémon in `requires` has been **caught**, each
 * one that is still uncaught has `chance` of replacing any wild encounter in `regionId`. Catch it and it stops
 * appearing; let it flee and it goes back into the pool.
 */
export interface RoamerConfig {
  regionId: RegionId
  /** Species that must be in the Pokédex first — caught, not merely beaten. */
  requires: number[]
  /** Per roamer, per wild encounter. */
  chance: number
  level: number
  dex: number[]
}

/** One slot machine result: its share of spins (a weight) and the Pokédollars it pays. */
export interface SlotOutcome {
  weight: number
  gold: number
}

/**
 * The Game Corner slot machine. Three reels of Poké Balls and the prize Pokémon; the result is drawn from these
 * weights first, then the reels are laid out to show it (1, 2 or 3 balls — or 3 prize Pokémon, the jackpot).
 */
export interface SlotMachineConfig {
  /** Off (the default since 2026-10-25): no Game Corner card is dealt anywhere, the wheel gives Porygon instead. */
  access: EventAccess
  /** Pokédollars per spin. */
  cost: number
  oneBall: SlotOutcome
  twoBalls: SlotOutcome
  threeBalls: SlotOutcome
  /** Three prize Pokémon: the prize joins you (its gold is paid instead when you already own one at that level or above). */
  jackpot: SlotOutcome
  prizeDex: number
  prizeLevel: number
}

/**
 * The Pokémon Day Care, one for every region (docs/15): your Pokémon gain XP in real time, friends' Pokémon visit, and
 * a compatible pair leaves an Egg at each check.
 */
export interface DayCareConfig {
  /** Opens (with a free Egg) once this many distinct species are caught, counted across every region's Pokédex. */
  unlockPokedex: number
  /** How many of your Pokémon can stay at once. */
  slots: number
  /** How many Pokémon from friends' Day Cares can visit at once. */
  friendSlots: number
  /** XP a resident gains every `tickMinutes` of real time, all the way to the level cap. */
  xpPerTick: number
  tickMinutes: number
  /** Hours between two Egg-group checks: each pair sharing a group can leave an Egg. */
  breedHours: number
  /** Hours between two checks of the pairs with a Ditto in them (Ditto pairs with all but legendaries, slower). */
  breedDittoHours: number
  /** ₽ for Egg now: the next check runs at once and its Egg hatches. */
  rushPrice: number
  /** ₽ the Day Care couple gives when a hatchling isn't kept (you own a plain copy at its level or higher). */
  notKeptGold: number
  /** Chance (0–1) that a Day Care Egg hatches shiny (the wild `shinyChance` is separate). */
  shinyChance: number
  /** Eggs favour species missing from the Pokédex: their weight is this, an owned species' is 1. */
  unownedWeight: number
  /** A hatchling's level: the `hatchRank`-th lowest level you own, minus `hatchOffset`, never below `hatchMinLevel`. */
  hatchRank: number
  hatchOffset: number
  hatchMinLevel: number
}

export interface TrainerMon {
  dex: number
  level: number
  /** The potion this Pokémon holds in a fight (at most one): dealt from the trainer's `items` to its strongest. */
  item?: string
  /** Shiny colours (cosmetic only), set per trainer in the admin. */
  shiny?: boolean
  /** Dealt with its family's hidden talent for this fight (docs/51): never set in the data. */
  talent?: boolean
  /**
   * The power this Pokémon uses, the content's choice (Snowglobe Valley's Elite Rebattle, docs/64 §4.8): it Mega
   * Evolves, Gigantamaxes or opens with its Z-Move whatever its place in the team, the region or the player's unlocks.
   */
  power?: PowerKind
}

export type TrainerRole = 'trainer' | 'leader' | 'elite' | 'champion'

export interface Trainer {
  id: string
  name: string
  spriteUrl: string | null
  team: TrainerMon[]
  role: TrainerRole
  /** Gym leaders award a badge. */
  badge: string | null
  /** Upgrade level this trainer's Pokémon fight at; null = the area's. */
  upgradeLevel: number | null
  /** Battle scene for this trainer's fights (a gym's floor…); null = the area's. */
  battleBackground: BattleBackground | null
  /**
   * Potions the trainer carries (item keys; other items are ignored). Each goes to one Pokémon, highest level first —
   * the best potion to the strongest — and it drinks it when a hit could K.O. it. Missing or empty = none.
   */
  items?: string[] | null
  /**
   * Rival version: this trainer only appears to players who started with this Pokémon (1, 4 or 7), under the name and
   * sprite of the character the player didn't pick. An area lists one version per starter; the others are skipped.
   */
  rivalOf?: number | null
  /**
   * A pair (Twins, a Young Couple, Tate & Liza…): in a region with double battles on, they fight 2 v 2 with two of
   * their Pokémon out at once (docs/33). Elite Four and Champions never do. Missing = no.
   */
  duo?: boolean
}

export type CurableStatus = 'burn' | 'poison' | 'frozen' | 'paralyze' | 'confuse'

export type ItemEffect =
  /** HP, in battle or from the Team screen. */
  | { kind: 'heal'; amount: number }
  /** Status heals — battle only (statuses clear when a battle ends). */
  | { kind: 'cure'; statuses: CurableStatus[] }
  /** Ether / Max Ether: rerolls back, up to the Pokémon's max — battle only. */
  | { kind: 'rerolls'; amount: number }
  /** Revive / Max Revive: brings a K.O.'d Pokémon back with this % of its max HP, in battle or from the Team screen. */
  | { kind: 'revive'; percent: number }
  /** Evolution stones: evolve a Pokémon whose evolution names this item, from the Team screen. */
  | { kind: 'stone' }
  /** Fossils: found, never bought or sold. The Pokémon goes straight to the Box at `level` and revives after `hours`. */
  | { kind: 'fossil'; dex: number; level: number; hours: number }
  /** Rare Candy: levels, from the Team screen. */
  | { kind: 'level'; amount: number }
  /** Poké Balls: added to the catch die. `raidOnly`: thrown in raids alone (the Raid Ball, docs/44). */
  /**
   * `talentBoost` (the Friend Ball, docs/60): a catch with it has more chances to find the Pokémon's hidden talent, by
   * the player's best friendship streak (`friendBallBoost`).
   */
  | { kind: 'ball'; bonus: number; raidOnly?: boolean; talentBoost?: boolean }
  /** The Link Cable: evolves a Pokémon that only evolves by trade (`trade.evolveOnTrade`), from the Team screen. */
  | { kind: 'link' }
  /**
   * The Talent Candy (docs/51): reveals the hidden talent of a Pokémon whose family hasn't found it here, from the Team
   * screen; the whole family carries it from then on. Does nothing while hidden talents are off.
   */
  | { kind: 'talent' }
  /**
   * The Bait: after a ball's throw falls short, its own die (these faces) is thrown and added to the total
   * (engine/catching). Never chosen from the bag: the catch offers it.
   */
  | { kind: 'bait'; faces: number[] }
  /**
   * A Mega Gem (docs/35): lets the Pokémon this Mega form belongs to take it in battle, under the gem rules. Kept in
   * `SaveData.powers.gems`, never in a bag: bought once, never sold.
   */
  | { kind: 'megaGem'; mega: number }

export interface ItemDef {
  key: string
  name: string
  description: string | null
  spriteUrl: string | null
  price: number
  effect: ItemEffect
  /** Sold in the Poké Mart… */
  inShop: boolean
  /** …once the player holds this many badges… */
  shopBadges: number
  /** …and, when set, once this area is unlocked (e.g. Celadon's Dept. Store on Routes 7 & 8). */
  shopArea?: string | null
  /** The only region that stocks it. Unset = every region does. */
  region?: RegionId | null
  /** Sold once per region and never again, whether or not it has been used since. */
  unique?: boolean
}

export interface StatusRules {
  /** Burn and Poison hurt by a share of the victim's max HP each turn (at least 1): Burn `percentPerStack`% per stack. */
  burn: { threshold: number; percentPerStack: number; duration: number }
  /** Poison: one face is enough. It doesn't stack: another only brings its turns back up. */
  poison: { percent: number; duration: number }
  /** Freeze and Paralysis: each face gives a 1-in-`sureAt` chance to land, so `sureAt` faces make it sure. */
  frozen: { sureAt: number; stunTurns: number }
  paralyze: { sureAt: number; stunTurns: number }
  /**
   * Confusion: the victim's next attack still lands, then it takes `recoilPercentPerFace`% of its max HP as recoil per
   * Confuse face that confused it, `maxFaces` at most ("a bit confused", "confused", "very confused").
   */
  confuse: { recoilPercentPerFace: number; maxFaces: number }
}

export type SkipPolicy = 'free' | 'once' | 'none'

/** "Support me": the developer's pop-up and its Ko-fi button (Admin → Config). */
export interface DonationConfig {
  /** Off = the pop-up never shows. It also stays hidden while `kofiUrl` is empty. */
  enabled: boolean
  /** Where the Ko-fi button leads (the developer's ko-fi.com page). */
  kofiUrl: string
  /** The month's target, in `currency`, for the weekly #support-me post on Discord; 0 = the post names none. */
  monthlyGoal: number
  /** The Ko-fi page's currency (ISO code, e.g. EUR): the goal's, and the one the weekly post counts in. */
  currency: string
  /**
   * The first month the goal counts ("2026-10"): from there, what goes past a month's goal covers the next ones, and
   * the weekly post says how many months ahead are covered. '' = the month of Ko-fi's first payment.
   */
  startMonth: string
  /** Raised before Ko-fi's webhook was connected (Ko-fi only reports new payments), counted in `startMonth`. */
  raisedBefore: number
  /** The old reset's counter (it showed the 5th-badge pop-up again). No longer read: the pop-up now comes once a day. */
  round: number
}

/** The special events (docs/18, docs/19), in the order they open: the Fortune Wheel, Raid Battles, the Elite Rebattle. */
export const EVENT_IDS = ['wheel', 'raid', 'rebattle'] as const
export type EventId = (typeof EVENT_IDS)[number]

/**
 * Each event type's switch in the admin (the user's rule, 2026-10-11): off (nowhere in the game), on for the admin only
 * (to try it in production first), on for the admin and the beta testers' list (docs/65 §3, offered only where the
 * feature's server functions read `access_open`), on for everyone. Off by default.
 */
export const EVENT_ACCESS = ['off', 'admin', 'beta', 'all'] as const
export type EventAccess = (typeof EVENT_ACCESS)[number]

/** One place band of the week's rewards: ranks up to `upTo` (after the band before) get these. */
export interface LeagueRewardBand {
  upTo: number
  raidBalls: number
  rareCandies: number
}

/** Real-player battles in areas (docs/54). */
export interface AreaVersusConfig {
  access: EventAccess
  /** A real player's team pays this × a trainer's ₽ for each K.O. */
  prizeMultiplier: number
  /** A team is met this many days after its owner last played there. */
  recentDays: number
  /** An unanswered friend request goes after this many days. */
  requestDays: number
  /** The cards go among the round's last this many. */
  lastCards: number
  /**
   * The level match's own switch (the user's ask, 2026-11-03): a team whose best Pokémon stands more than `levelMargin`
   * above the player's best in the region is scaled down, and fights with the area's dice and combos. Off when missing.
   */
  levelMatchAccess: EventAccess
  /** Their best Pokémon is at most this many levels above the player's best. */
  levelMargin: number
}

export interface VersusLeagueConfig {
  access: EventAccess
  /** The global board's own switch (docs/44 §8): every player of the week, no rewards. Off when missing. */
  globalAccess?: EventAccess
  /** Trophies for a win with 1, 2 or 3 Pokémon left; a loss costs what the opponent had left, the same way. */
  trophies: [number, number, number]
  /** Below this many trophies, a loss costs nothing. */
  safeBelow: number
  /** A group's places. */
  groupSize: number
  /** Players each group is made for on Monday: the rest of its places wait for late players and bots. */
  groupFill: number
  /** Bots seated in each group with room, on each bot day. */
  botsPerDay: number
  /** The days bots are seated (1 = Monday … 7 = Sunday, UTC). */
  botDays: number[]
  /** Opponents are offered within this share of your trophies, and at least `rangeMin` either way. */
  range: number
  rangeMin: number
  /** A win is refused under this many seconds, or under `secondsPerMove` for each of the player's moves. */
  minWinSeconds: number
  secondsPerMove: number
  /** The trophies from which a bot's team gets stronger: a tier each (the last brings all three powers). */
  botTiers: number[]
  /**
   * Where seated bots' trophies are headed by Sunday night: [lowest, highest], most of them near the bottom. Fixed, so
   * every group gets bots as strong as every other's, whatever its players do (the user's rule, 2026-11-01).
   */
  botTargets: [number, number]
  /** ₽ for each trophy at the end of the week. */
  goldPerTrophy: number
  rewards: LeagueRewardBand[]
}

/** What every event has, whatever it does (Admin → Events). */
export interface EventDef {
  /** Off = the event is nowhere in the game: no square on Home, no page, no pop-up. Admin = only the admin sees it. */
  access: EventAccess
  /** Order of the squares on Home: lower comes first. */
  priority: number
  /**
   * The area whose clearing opens it, in any region (the wheel: Routes 7 & 8, the raids: the Safari Zone). Null for the
   * rebattle, which each region's league opens for that region.
   */
  unlockAreaId: string | null
  /** Its picture, for the page's banner and the unlock pop-up: an area picture's key (public/area-art) or a path. */
  banner: string
  /** The unlock pop-up's 2–4 rules: strings.csv keys. They read their numbers from this config (engine/events ruleParams). */
  rules: string[]
}

export type WheelReward =
  | { kind: 'gold'; amount: number }
  | { kind: 'item'; key: string; qty: number }
  /** The jackpot's Pokémon: it joins as a catch does (team, or the Box). */
  | { kind: 'pokemon'; dex: number; level: number; shiny?: boolean }

/** One prize of the Fortune Wheel: it takes `count` equal slices, each won `odds` % of the time. */
export interface WheelPrize {
  reward: WheelReward
  count: number
  odds: number
}

/**
 * One stage of the wheel's jackpot slice (the user's design, 2026-10-25): its prize, won `odds` % of spins whatever the
 * other slices add up to. A Pokémon stage gives way to the next once that Pokémon is caught (shiny: owned shiny); an
 * item stage stays for good. `value` is the ₽ a Pokémon counts for in the wheel's average (an item counts its price).
 */
export interface WheelJackpot {
  reward: WheelReward
  odds: number
  value: number
}

/** The wheel's tickets: one a spin, one free every `everyHours` up to `cap` held, `price` ₽ each while under it. */
export interface WheelTickets {
  everyHours: number
  cap: number
  price: number
  /** What a spin may pay back on average, in ₽ (the admin is warned above it). */
  maxAverage: number
}

export type WheelConfig = EventDef & {
  /** The ordinary slices (the jackpot's slice comes on top of them). */
  slices: WheelPrize[]
  /** The jackpot's stages, in order. */
  jackpot: WheelJackpot[]
  tickets: WheelTickets
}

export const REBATTLE_TIER_IDS = ['bronze', 'silver', 'gold', 'diamond'] as const
export type RebattleTierId = (typeof REBATTLE_TIER_IDS)[number]

/** One tier of the Elite Rebattle: its ₽ multiplier and how far above the League's its upgrade level goes. */
export interface RebattleTier {
  id: RebattleTierId
  /** Every K.O. pays a League trainer's ₽ × this (once per Pokémon per tier). */
  gold: number
  /** Upgrade levels above the League's, or 'max' (10). A trainer's own upgrade level wins over it. */
  upgradeDelta: number | 'max'
}

/** A mythical and its lair: its boss area, where its shiny raid of the calendar is fought too. */
export interface RaidPoolEntry {
  dex: number
  areaId: string
}

/** A fixed date of the raid calendar: 'MM-DD', every year (Pokémon Day's shiny Pikachu, Earth Day's Celebi…). */
export interface RaidAnchor {
  date: string
  dex: number
  shiny: boolean
}

/** One raid Pokémon's own numbers (Admin → Events → Raids), over the defaults; a missing one uses the default. */
export interface RaidMonRules {
  bars?: number
  barHp?: number
  level?: number
  upgradeLevel?: number
}

/** What a super-effective, a resisted and a blocked hit land at in a raid, instead of ×2, ×½ and ×0. */
export interface RaidTypeScale {
  super: number
  resisted: number
  immune: number
}

/** A day of the raid calendar set by hand ('YYYY-MM-DD' → its raid). */
export interface RaidOverride {
  dex: number
  shiny: boolean
}

/** Raid Battles' numbers (docs/18 §3). */
export interface RaidConfig {
  /** HP bars, each the boss's full HP at `level`; their colours, first to last. */
  bars: number
  /** Each bar's HP, in the raid Pokémon's own max HP at `level` (1 = one full HP bar each). */
  barHp: number
  barColors: string[]
  /**
   * The raid's type matchups (the user's design, 2026-10-13): the sides' attacks on the raid Pokémon (super effective
   * only ×1.3), and its own on the sides (resisted ×0.7, and nobody is immune: ×0.5).
   */
  sideTypes: RaidTypeScale
  bossTypes: RaidTypeScale
  /** The raid Pokémon's level and dice / combo upgrade level. */
  level: number
  upgradeLevel: number
  /** The sides' Pokémon fight at this level at most, at this upgrade level. */
  teamCap: number
  sideUpgradeLevel: number
  /** Friends a raid can bring (the other sides are NPC trainers). */
  maxFriends: number
  /** Gifts a helper can get a day, and what they are. */
  helperDailyCap: number
  gifts: { key: string; weight: number }[]
  /** The mythicals (each a shiny raid of the calendar, a boss never shiny in its lair) and their lairs. */
  pool: RaidPoolEntry[]
  /**
   * Progression raids (docs/24): an area's raid boss, fought there once the area is completed. Its numbers are the
   * raid's over these: the sides' level cap, and each raid Pokémon's own (level, bars… and its own team cap).
   */
  progress: { teamCap: number; perMon?: Record<string, RaidMonRules & { teamCap?: number }> }
  /**
   * The calendar: its fixed dates, the lowest level a shiny filler's area may start at, the seed (by the day it applies
   * from: a new one re-plans only the days after it) and the days set by hand.
   */
  calendar: {
    anchors: RaidAnchor[]
    fillerMinLevel: number
    seeds?: { from: string; seed: number }[]
    overrides?: Record<string, RaidOverride>
  }
  /** Each raid Pokémon's own numbers, by dex. */
  perMon?: Record<string, RaidMonRules>
  /** Never an NPC ally, on top of legendaries, mythicals and starter lines. */
  exclude: { pseudo: number[]; extra: number[] }
}

/** Each region's rebattle lineups: per tier, the trainer ids in fight order (scripts/rebattle-teams.ts). */
export type RebattleLineups = Record<string, Partial<Record<RebattleTierId, string[]>>>

export interface EventsConfig {
  /** Home shows a locked "Special events" square from this many Kanto badges until the first event opens. */
  teaserBadges: number
  wheel: WheelConfig
  raid: EventDef & RaidConfig
  rebattle: EventDef & { tiers: RebattleTier[] }
}

/** Live events (docs/20): the kinds the admin can schedule. */
export const LIVE_TYPES = ['shiny', 'shop', 'cash', 'underground', 'calendar', 'hatch', 'rush', 'boss'] as const
export type LiveType = (typeof LIVE_TYPES)[number]

/** One item of a Special Shop: its event price, how many each player may buy (null = no limit), where it's sold. */
export interface LiveShopItem {
  key: string
  price: number
  limit: number | null
  /** Sold while the player plays one of these regions; 'all' = everywhere. */
  regions: RegionId[] | 'all'
}

/**
 * A gift calendar's day (docs/55): one reward, in a quantity. A Pokémon comes `qty` times, each a Pokémon of its own.
 * It lands in the region being played when the player opens it (the gifts' rules, engine/gifts.ts).
 */
export type CalendarReward =
  | { kind: 'item'; key: string; qty: number }
  | { kind: 'gold'; amount: number }
  /**
   * `outfit` (docs/59): the Pokémon comes dressed up (a key of `OUTFITS` its species wears). `talent` (docs/71 §5): it
   * comes with its family's hidden talent; without it, the gifts' usual roll at the wild odds.
   */
  | { kind: 'pokemon'; dex: number; level: number; shiny?: boolean; outfit?: string; talent?: boolean; qty: number }

/** What a Type Rush quest counts (docs/71 §3.3), each for Pokémon of the event's type. */
export const RUSH_QUEST_KINDS = ['catch', 'ko', 'evolve', 'damage', 'hatch', 'combo', 'raid'] as const
export type RushQuestKind = (typeof RUSH_QUEST_KINDS)[number]

/**
 * A Type Rush quest (docs/71 §3.1): one counter, and its steps in order (Catch 10, then Catch 20), each paying its
 * Rush points once reached and validated. `combo`: which combo a combo quest counts (any, by default).
 */
export interface RushQuest {
  id: string
  kind: RushQuestKind
  combo?: ComboKey | 'any'
  steps: { target: number; points: number }[]
}

/** A Community Boss's HP gauge (docs/71 §4.1): its HP, its colour, the reward every participant gets if it breaks. */
export interface BossGauge {
  hp: number
  color: import('./communityBoss').BossColor
  reward: CalendarReward
}

/** A reward on a Type Rush's gauge: given once the player's Rush points reach `at`. */
export interface RushGaugeRow {
  at: number
  reward: CalendarReward
}

/** A week of the month a weekly live event runs in: the 1st to the 4th of that weekday, or the month's last. */
export type LiveWeek = 1 | 2 | 3 | 4 | 'last'

/**
 * A live event that comes back (docs/20 §9), at `time` (UTC, "HH:MM") for `hours`: every year on a date, or every
 * week on a weekday (only some weeks of the month when `weeks` lists them; empty = every week).
 */
export type LiveRepeat =
  | { kind: 'yearly'; month: number; day: number; time: string; hours: number }
  | { kind: 'weekly'; weekday: number; weeks: LiveWeek[]; time: string; hours: number }

/**
 * A live event (docs/20): the whole game changes for a while, the same for everyone, between `start` and `end` (ISO,
 * UTC, server time), or on each date its `repeat` gives. Only the settings of its `type` count; the others stay so
 * switching type back keeps them. Several can run at once.
 */
export interface LiveEvent {
  /**
   * Stable: the pop-up's "seen" and the shop's per-player counts are kept by it. A recurring event's runs each have
   * their own, `<id>@<YYYY-MM-DD>` (the UTC date it starts), so every run is a fresh event for players.
   */
  id: string
  type: LiveType
  /** A one-off event's start and end; a recurring one's runs take theirs from `repeat`. */
  start: string
  end: string
  /** Comes back by itself (null or absent = once, between `start` and `end`). */
  repeat?: LiveRepeat | null
  /** A recurring event's runs ended early ("End now"): the run's UTC date → when it ended. */
  stops?: Record<string, string>
  /** On a run of a recurring event: the event it's a run of. */
  ruleId?: string
  /** Its picture on Home, in the pop-up and over the shop's section: an area picture's key or a path. */
  banner: string
  /** A custom title for an occasion, per language (others fall back to English); empty = the type's own name. */
  title: Partial<Record<string, string>>
  /** Shown (and in effect) from this many badges, every region's counted. */
  minBadges: number
  /** Shiny Parade: wild shiny odds × `multiplier` in some areas, one region or everywhere. */
  shiny: { multiplier: number; scope: 'areas' | 'region' | 'all'; areaIds: string[]; regionId: RegionId | null }
  /** Special Shop: its items. */
  shop: { items: LiveShopItem[] }
  /** Cash Flow: every ₽ earned × `multiplier` (1.5 = +50 %), selling excluded. */
  cash: { multiplier: number }
  /**
   * Gift calendar (docs/55): a door a day from `start`, one reward each (`days[0]` is day 1). Runs once: its `end` is
   * the day after its last, the last day's catch-up.
   */
  calendar: { days: CalendarReward[] }
  /**
   * Hatching Day (docs/71 §2): the Day Care's Egg clocks run × `speed` (with Flame Body's too), and an Egg cracked
   * while it runs is shiny at the Day Care's odds × `shiny`.
   */
  hatch: { speed: number; shiny: number }
  /**
   * Type Rush (docs/71 §3): the player's attacks of `type` hit × `boost`, and quests about Pokémon of that type pay
   * Rush points into `gauge`. A weekly one can take its type from `rotate`, a week each, in order.
   */
  rush: { type: PokeType; rotate: PokeType[]; boost: number; quests: RushQuest[]; gauge: RushGaugeRow[] }
  /**
   * Community Boss (docs/71 §4): the boss (a species, shiny or not) and its HP gauges in the order they break. Runs
   * once; the server counts the damage (migration 0147).
   */
  boss: { dex: number; shiny: boolean; gauges: BossGauge[] }
}

/**
 * A Type Rush run's progress in the save (docs/71 §3.5): each quest's counter, its steps validated, the Rush points
 * banked, the gauge's rewards given, and when it ends (so a last pop-up can settle it after).
 */
export interface RushProgress {
  type: PokeType
  end: string
  counts: Record<string, number>
  done: Record<string, number>
  points: number
  given: number
}

/** The player cap's settings (docs/74, game_config 'ccu'), as migration 0157's ccu_cfg() keeps them. */
export interface PlayerCapConfig {
  /** Off: everyone in, counted. On for admin: the admin's own game waits in line like a regular player's. */
  access: Exclude<EventAccess, 'beta'>
  cap: number
  /** The server gate: calls without an active place are refused (HTTP 428). */
  enforceWrites: boolean
  idleMinutes: number
  heartbeatSeconds: number
  queueHeartbeatSeconds: number
  staleSeconds: number
  reconnectGraceSeconds: number
}

export interface GameConfig {
  configVersion: number
  xpCurve: { A: number; B: number; C: number }
  xpShareMode: 'fighter' | 'team'
  maxTeamSize: number
  maxLevel: number
  comboPayoutMode: 'highestDamage' | 'highestRank'
  skipPolicy: SkipPolicy
  /** No way out of a fight: no FLEE / AVOID on the encounter pop-up and no RUN in battle (overrides skipPolicy). */
  noEscape: boolean
  starters: number[]
  starterLevel: number
  /**
   * × every Pokémon's max HP, the player's and the foes' — the fight-length knob. Damage is never scaled: a hit is
   * exactly what the dice show.
   */
  hpMultiplier: number
  /**
   * Speed = the species' base Speed stat + this × level (docs/52): the weight of a level against the species' Speed.
   * Migration 0093 inserts the same row.
   */
  speedPerLevel: number
  /** Global multiplier on trainer gold — the economy's pacing knob (Phase 10). */
  goldMultiplier: number
  /** Extra gold multiplier for gym leaders, the Elite Four and the Champion. */
  gymGoldMultiplier: number
  /** First encounter of an area is a Center when anyone is hurt. */
  forcedCenterWhenHurt: boolean
  /**
   * 'deck': each area deals its encounters from a shuffled deck, so every deck holds the area's exact mix and a Center
   * is never more than two decks away. 'random': every encounter is rolled independently from the weights.
   */
  encounterMode: 'deck' | 'random'
  /** A new game's bag, item key → quantity. */
  startInventory: Record<string, number>
  /** scalesToTeam areas draw enemy levels from teamAverage ± this. */
  scaleLevelSpread: number
  /** Combo and die track level used by every wild/trainer Pokémon (the player's tracks are theirs alone). */
  enemyUpgradeLevel: number
  /** Versus: every combo and die track of both sides is at this level; nobody brings their own upgrades. */
  versusUpgradeLevel: number
  /** The weekly Versus league (docs/44): its switch and numbers. Migration 0082 inserts the same row; the server reads it. */
  versusLeague?: Partial<VersusLeagueConfig>
  /** Real-player battles in areas (docs/54): its switch and numbers. Migration 0099 inserts the same row. */
  areaVersus?: Partial<AreaVersusConfig>
  /** Switching the active Pokémon on your own turn (costs the turn). Switching after a faint is always free. */
  allowVoluntarySwitch: boolean
  /** Safety valve: two Pokémon immune to each other's every die would otherwise fight forever. Ends in a stalemate. */
  maxBattleTurns: number
  /** Multi EXP: team members who didn't fight get this fraction of each K.O.'s XP (0 = feature off). Players toggle it. */
  multiExpShare: number
  /** …plus this much per level the bench Pokémon is below the fighter (catch-up)… */
  multiExpGapBonus: number
  /** …up to this share (1 = as much as the fighter). */
  multiExpMaxShare: number
  /** × the XP a K.O. gives (the foe's level × this), to the Pokémon and to the area's exploration alike. */
  xpMultiplier: number
  /** Show the round gauge on the area screen: one segment per card of the area's deck, icons for those already met. */
  showRoundGauge: boolean
  /** Under the round gauge, reveal what's ahead: an icon for each card still in the deck, and the gym / legendary at the end. */
  showRoundPreview: boolean
  /** Chance (0–1) that a wild Pokémon is shiny: only its sprites change. */
  shinyChance: number
  /** Chance (0–1) that a fossil revives shiny, wherever it was found: its own odds, never the Shiny Charm's. */
  fossilShinyChance: number
  /** Signed-in players' save goes to the cloud at most this often (minutes) while they play; SYNC ONLINE does it now. */
  cloudSyncMinutes: number
  /** Friends each player can have (both sides of a friendship count it). The database reads the same key. */
  maxFriends: number
  status: StatusRules
  ai: { samples: number; rerollGainThreshold: number }
  slotMachine: SlotMachineConfig
  dayCare: DayCareConfig
  roamers: RoamerConfig
  donation: DonationConfig
  /** The community Discord's invite link (Admin → Config): a button in the player menu. Empty = no button. */
  discordUrl: string
  megaEvolution: MegaConfig
  gigantamax: GigantamaxConfig
  zMove: ZMoveConfig
  /** Arceus, Silvally and Ogerpon can each change type this many times per battle (the TYPE menu). */
  formChangesPerBattle: number
  /** Once-only finds get likelier the more rounds a player has done in their area. */
  uniquePity: PityConfig
  /** Wild Pokémon not caught yet get likelier the more rounds a player has done in their area. */
  newPokemonPity: PityConfig
  /** The special events (docs/18): one game_config row for all of them. */
  events: EventsConfig
  /** The Elite Rebattle's trainers, per region and tier (a row of its own, written by scripts/rebattle-teams.ts). */
  rebattleLineups: RebattleLineups
  /** Extreme mode (docs/22): the second save's rules. */
  extreme: ExtremeConfig
  /** Extreme mode's Pokémon Centers with a boon to pick instead of a heal (docs/47). Migration 0085 inserts its switch. */
  extremeCenters: ExtremeCentersConfig
  /** Live events (docs/20): their switch, and the admin's list, past, running and to come; one runs at a time. */
  liveEvents: { access: EventAccess; list: LiveEvent[] }
  /** Trades (docs/23): their switch and numbers, a game_config row of its own that seeding never writes. */
  trade: TradeConfig
  /**
   * Small worlds (docs/21): their switch, and the admin's list, past, running and to come; one runs at a time.
   * `previewAccess` is the switch of Home's preview before a world starts (§9; unset = off), `finishAccess` the switch
   * of finishing a world early, once every area is cleared and its Pokédex complete (§11; unset = off).
   */
  smallWorlds: { access: EventAccess; previewAccess?: EventAccess; finishAccess?: EventAccess; list: SmallWorld[] }
  /** Gifts with the developer's messages (docs/15 §23): their switch. The server reads the same row. */
  gifts: GiftsConfig
  /**
   * Items with a switch of their own (docs/15 §20), by item key: the Link Cable and the Bait (docs/25). An item
   * switched off is nowhere: not sold, not found, not usable. Items without an entry are always on.
   */
  itemSwitches: Record<string, EventAccess>
  /** The General upgrades (docs/25): their switch and numbers, a game_config row of its own that seeding never writes. */
  general: GeneralConfig
  /** Friend invite rewards (docs/15 §25): their switch and the gauge's tiers. The server reads the same row. */
  inviteRewards: InviteRewardsConfig
  /** Welcome-back gifts (docs/58): their switch, the cooldown and the tiers. The server reads the same row (0103). */
  welcomeBack: WelcomeBackConfig
  /** Push notifications (docs/27): their switch, a game_config row of its own that seeding never writes. */
  push: PushConfig
  /** The areas' portal run (docs/28): its switch. The server reads the same row (0057). */
  portalRun: { access: EventAccess }
  /** The Hall of Origin's Stairway of Plates (docs/64 §4.5): a portal run with its own switch. The server reads it (0127). */
  platesRun: { access: EventAccess }
  /** The areas' nightmare (docs/30): its switch. The server reads the same row (0060). */
  nightmare: { access: EventAccess }
  /** The areas' race of time and space (docs/64 §4.4): its switch. The server reads the same row (0126). */
  timeRace: { access: EventAccess }
  /** The areas' whiteout (docs/64 §4.3, Crown Shrine): its switch. Migration 0125 inserts the same row. */
  whiteout: { access: EventAccess }
  /** Tracks in the Snow (docs/64 §4.1): its switch. The server reads the same row (0124, tracks_open). */
  tracks: { access: EventAccess }
  /** Trainer looks (docs/31): unlockable looks in place of the free list. Off by default. */
  looks: { access: EventAccess }
  /** Trick or Treat (docs/29): its switch, numbers and each area's ghosts. The server reads the switch too. */
  trickOrTreat: TrickOrTreatConfig
  /** The Gift card (docs/64 §4.0): its switch and numbers. The server reads the switch too (0123). */
  giftCard: GiftCardConfig
  /** Pokémon posing as items (docs/61 §3): its switch. The server reads the same row (0111: side_quest_open). */
  disguises: { access: EventAccess }
  /** A small world's starting gift (docs/64 §4.7): its switch. The server reads it too (0152: welcome_gift_open). */
  welcomeGift: { access: EventAccess }
  /** The Safari (docs/61 §4): its switch, its gauge's numbers, tiers and a round's price. The server reads the switch. */
  safari: SafariConfig
  /** Rivals' set meetings (docs/61 §5.2): the switch (the server reads it) and the meetings, the game's own. */
  rivals: RivalsConfig
  /** Gift Pokémon (docs/61 §5.3): the switch (the server reads it), an Egg's hours and the gifts, the game's own. */
  giftMoments: GiftMomentsConfig
  /** Hoenn's fixed weather (docs/62 §3): the switch (the server reads it) and each area's. */
  hoennWeather: WeatherConfig
  /** Galar's weather of the day (docs/62 §4): the switch (the server reads it), each area's odds and the pool shift. */
  galarWeather: WeatherConfig
  /** Kalos hordes (docs/62 §5). */
  hordes: HordesConfig
  /** Alola's island trials (docs/62 §6): the Totems instead of the captains' battles. */
  trials: TrialsConfig
  /** Paldea's Titans (docs/62 §7). */
  titans: TitansConfig
  /** Day and night in Johto (docs/32): its switch. Migration 0061 inserts the same row. */
  dayNight: { access: EventAccess }
  /** Idle mode and the play styles (docs/36): its switch. Migration 0068 inserts the same row. */
  idleMode: { access: EventAccess }
  /**
   * The League heals the team between its battles (docs/42): each one won with another still to fight heals as a
   * Pokémon Center would. Migration 0081 inserts the same row.
   */
  leagueHeal: { access: EventAccess }
  /**
   * A rival's set meeting lost heals the team and lets the area go on instead of a wipe (docs/61 §5.4). Migration 0136
   * inserts the same row.
   */
  rivalLossHeal: { access: EventAccess }
  /**
   * A rival's team matched to the player (docs/61 §5.5): the switch, how the levels follow and how the species follow.
   * Migration 0137 inserts the same row; a missing field keeps the game's default (engine/rivalMatch.ts).
   */
  rivalMatch?: Partial<RivalMatchConfig>
  /**
   * Hidden talents (docs/51): the switch, the odds of a wild Pokémon carrying its talent and of a locked family finding
   * it on an evolution, and the admin's picks per family (by its lowest dex; the bundled ones otherwise). Migration
   * 0094 inserts the same row.
   */
  hiddenTalents: HiddenTalentsConfig
  /**
   * The legends' own cinematics (docs/53): a raid legend's entrance and a mythical boss's, each in its own place. Only
   * how they look and sound, so no server function reads it. Migration 0098 inserts the same row.
   */
  legendCinema: { access: EventAccess }
  /**
   * The gift calendar (docs/55): live events of type `calendar` open only with this on. The doors opened are in each
   * player's save, on the server's clock, so no server function reads it. Migration 0100 inserts the same row.
   */
  giftCalendar: { access: EventAccess }
  /**
   * The champions' own cinematics (docs/56): a League Champion's entrance in its own place before its fight. Only how
   * it looks and sounds, so no server function reads it. Migration 0101 inserts the same row.
   */
  championCinema: { access: EventAccess }
  /**
   * The Gym Leaders' entrance (docs/68): one stadium film for every leader, in its gym type's colours, with its name and
   * picture. Only how it looks and sounds, so no server function reads it. Migration 0141 inserts the same row.
   */
  gymCinema: { access: EventAccess }
  /**
   * Friendship streaks and the Friend Market (docs/60): the switch, what a streak's day pays by tier, the day's cap
   * across every friend, and the weekly market (items with a price and a weekly limit, and the shiny of the week drawn
   * from a pool). The server prices and pays from the same row (migration 0107, friendship_cfg()).
   */
  friendship: FriendshipConfig
  /**
   * Friend Battles (docs/65): live 3 v 3 between two friends, Classic or Draft. The switch (beta testers allowed) and
   * the timers; the server reads the same row (migration 0131, friend_battles_cfg()).
   */
  friendBattles?: Partial<FriendBattlesConfig>
  /**
   * Outfits (docs/59): Pokémon dressed up (Santa Pikachu), given as gifts. Off, an outfit Pokémon looks plain (it keeps
   * its tag). Only looks and evolution in the player's own save, so no server function reads it. Migration 0105 inserts
   * the same row.
   */
  outfits: { access: EventAccess }
  /**
   * The Unown Pokédex (docs/41): the 28 letters, once an area where Unown live is opened; `reward` ₽ for the last one.
   * Migration 0080 inserts the same row.
   */
  unownDex: { access: EventAccess; reward: number }
  /**
   * The Rotom Room (docs/73): Sinnoh's secret area of Rotom's appliance forms, one a week, and the Rotom Pokédex, whose
   * last form brings a shiny Rotom at `prizeLevel`. Migration 0153 inserts the same row; the server reads `access`.
   */
  rotomRoom: { access: EventAccess; prizeLevel: number }
  /**
   * The Elite Rebattle inside a small world (docs/64 §4.8): its League again in four tiers, once won, for a world with
   * a lineup. Migration 0160 inserts the same row; the server reads `access` (world_rebattle_open).
   */
  worldRebattle: { access: EventAccess }
  /**
   * The player cap (docs/74): how many players the game takes at once, the rest waiting in line. Migration 0157 inserts
   * the same row and the server alone applies it (ccu_join); the game reads it only for the rules' numbers. The admin
   * saves it live (Admin → Config → Capacity), not through Publish.
   */
  ccu: PlayerCapConfig
  /**
   * Route 1's set opening (docs/46): its first rounds dealt in a set order, card by card, the rounds after them at
   * random as before. Migration 0081 inserts the same row.
   */
  openingRounds: OpeningRoundsConfig
  /** Double battles (docs/33): their switch, the regions that have them and the wild odds. */
  doubleBattles: DoubleBattlesConfig
  /**
   * The Underground (docs/34): its switch and every number. Each live event of type `underground` uses it; the server
   * reads the same row.
   */
  underground: UndergroundConfig
}

/** Double battles (docs/33): two of yours against two foes, in the regions ticked here. */
export interface DoubleBattlesConfig {
  access: EventAccess
  /** The regions where they happen: wild Pokémon in pairs, duo trainers, Tate & Liza. */
  regions: RegionId[]
  /** % of the wild encounters there that come as a pair. */
  wildChance: number
}

/** The Underground's orbs (docs/34): three colours, one per team seat, and three sizes. */
export const ORB_COLOURS = ['red', 'blue', 'green'] as const
export type OrbColour = (typeof ORB_COLOURS)[number]
export const ORB_SIZES = ['s', 'm', 'l'] as const
export type OrbSize = (typeof ORB_SIZES)[number]
export type OrbBag = Record<OrbColour, Record<OrbSize, number>>

/** What a wall can hide: an orb of each size, a fossil, a plate. */
export const UG_LOOT = ['orbS', 'orbM', 'orbL', 'fossil', 'plate'] as const
export type UgLoot = (typeof UG_LOOT)[number]

/** One level of the pickaxe: its die's six faces (layers a strike takes off) and its price in ₽. */
export interface PickaxeLevel {
  faces: number[]
  price: number
}

/**
 * The Underground (docs/34): Explorakits open walls of tiles 1–3 layers deep; a strike rolls the pickaxe die. What a
 * wall hides is won only once all its tiles are dug out, before the strikes run out. Everything here is the admin's.
 */
export interface UndergroundConfig {
  /** The switch (docs/15 §20): off (nowhere in the game, Arceus unlocked), on for the admin only, on for everyone. */
  access: EventAccess
  /**
   * Its own switch (docs/34 §12): a collapsed wall can take another kit (held, or bought on the spot), which gives it a
   * new gauge; its layers and what it hides stay as they are.
   */
  refresh: EventAccess
  kits: {
    /** The Mart's price of an Explorakit (₽). */
    price: number
    /** Explorakits each player may buy per event; 0 = no limit (a null would be lost merging over the defaults). */
    limit: number
    /** Free kits: `freeAmount` every `freePeriodHours`, coming one at a time, at most `freeCap` waiting. */
    freeAmount: number
    freePeriodHours: number
    freeCap: number
  }
  wall: {
    cols: number
    rows: number
    /** Strikes before the wall collapses. */
    strikes: number
    /** Shares (any scale) of tiles 1, 2 and 3 layers deep. */
    layers: [number, number, number]
    /** How many things a wall hides. */
    itemsMin: number
    itemsMax: number
    /** A strike's 4 neighbours lose the roll minus this (0 = as much as the tile). */
    neighbourLoss: number
  }
  loot: {
    /** How often each kind is drawn for a wall. */
    weights: Record<UgLoot, number>
    /** Each kind's footprint, in tiles. */
    shapes: Record<UgLoot, { w: number; h: number }>
    /** An orb's colour odds. */
    colours: Record<OrbColour, number>
  }
  /** An orb's selling price (₽), by colour and size. */
  prices: Record<OrbColour, Record<OrbSize, number>>
  /** The pickaxe: level 0 first; it starts at 0 each event. */
  pickaxe: PickaxeLevel[]
  /** Orbs sell at full price only once the team has all its seats (one per colour). */
  sellNeedsFull: boolean
  /**
   * With `sellNeedsFull`, the share (%) of their price orbs sell for outside a full team: players who don't team up
   * can still sell, for a small part of it. 0 = no selling until the team is full.
   */
  soloShare: number
}

/** One thing buried in a wall, at (x, y) for w × h tiles. */
export interface WallThing {
  kind: UgLoot
  x: number
  y: number
  w: number
  h: number
  /** An orb's colour. */
  colour?: OrbColour
  /** A fossil's item key. */
  item?: string
  /** A plate's type. */
  plate?: PokeType
}

/** An Underground wall being dug: kept in the save after every strike, so it resumes after a reload. */
export interface Wall {
  /** Unique within the event: the haul is applied once per wall. */
  id: string
  cols: number
  rows: number
  /** Layers left per tile, row by row. */
  depth: number[]
  things: WallThing[]
  /** Strikes this wall allows (the admin's number when it was dealt) and strikes used. */
  strikes: number
  used: number
  /** Strikes used on its earlier gauges, before a kit gave it a new one (docs/34 §12). */
  usedBefore?: number
  /** The neighbours' loss when it was dealt. */
  neighbourLoss: number
}

/** The Underground in a save (docs/34): one event's kits, pickaxe, orb bag and open wall. A new event starts afresh. */
export interface UndergroundSave {
  eventId: string
  /** Free kits waiting, and when the next one comes (server ms; null while at the cap). */
  freeKits: number
  freeAt: number | null
  /** Bought kits waiting, and how many were bought this event (the limit). */
  boughtKits: number
  boughtCount: number
  /** The pickaxe's level. */
  pickaxe: number
  bag: OrbBag
  wall: Wall | null
  /** Walls opened this event (wall ids are numbered from it). */
  walls: number
  /** Walls whose haul is in this save (last 50). */
  hauls: string[]
  /** Teammates' orbs already in the bag, by the server's id (last 100): each lands once. */
  received?: string[]
  /** Orbs owed to teammates, per wall, until the server has them (docs/34 §3). */
  outbox?: { wallId: string; orbs: { colour: OrbColour; size: OrbSize; to: string }[] }[]
  /** The rules pop-up has been shown this event. */
  rulesSeen?: boolean
}

/** A Trick or Treat ghost's rarity (docs/29): it picks the ghost and sets its gauge. */
export const TRICK_TIERS = ['common', 'rare', 'veryRare'] as const
export type TrickTier = (typeof TRICK_TIERS)[number]

/** Where a section of the Trick or Treat gauge starts (0–100) and the d6 a Trick Ball needs there. */
export interface TrickSection {
  from: number
  need: number
}

/** One rarity tier's gauge: how often it's picked, its sections, and where the flee zone starts. */
export interface TrickTierConfig {
  /** Its weight when the card picks a ghost from the area's list. */
  weight: number
  /** The gauge's sections, each from its `from` to the next one's (or the flee zone): higher ones are easier. */
  sections: TrickSection[]
  /** The gauge reaching this (0–100) makes it flee. */
  flee: number
}

/** One ghost on an area's Trick or Treat list. */
export interface TrickGhost {
  dex: number
  tier: TrickTier
}

/**
 * Trick or Treat (docs/29): a card in the area's deck. A ghost floats in; Treats fill its gauge by a random amount, a
 * Trick Ball rolls a d6 against the section the gauge is in, a miss makes it restless (the gauge goes up), and the flee
 * zone ends it. Treats and Trick Balls are endless and not items.
 */
export interface TrickOrTreatConfig {
  /** The switch (docs/15 §20): off (the card is never dealt), on for the admin only, on for everyone. Off by default. */
  access: EventAccess
  /** A Treat fills the gauge by a whole number between these. */
  treatMin: number
  treatMax: number
  /** A Trick Ball that misses fills the gauge by this. */
  failPush: number
  tiers: Record<TrickTier, TrickTierConfig>
  /** Each area's ghosts, by area id. An area without a list deals no Trick or Treat card. */
  areas: Record<string, TrickGhost[]>
}

/**
 * The Safari (docs/61 §4): Trick or Treat's numbers (Bait is its Treat, the Safari Ball its Trick Ball) with their own
 * values, each Safari area's tier overrides (`areas`: a Pokémon not listed takes its tier from its catch value), and the
 * price of a round: the first rounds in each Safari area free, the next ones paid in the region's ₽.
 */
export interface SafariConfig extends TrickOrTreatConfig {
  /** Rounds free in each Safari area, per save. */
  freeRounds: number
  /** ₽ for each round after them. */
  roundPrice: number
}

/**
 * A set moment's place (docs/61 §5): an area, the round it comes in (the rounds done there: 0 = the first) and how many
 * cards of that round are turned over before it. It comes on top of the deck and uses no card.
 */
export interface MomentPoint {
  areaId: string
  round: number
  after: number
}

/**
 * A rival's meeting (docs/61 §5.2): one trainer per version, the player's starter picking it (`Trainer.rivalOf`), or one
 * for everyone. Met once per save, only while the area isn't cleared.
 */
export interface RivalMeeting extends MomentPoint {
  id: string
  trainers: string[]
}

/**
 * A gift Pokémon (docs/61 §5.3): the giver (a trainer's name, translated as one; its picture), what's given, and how.
 * `dex`: one Pokémon, or several to pick one from; `byStarter`: the one for the player's starter instead (the Unova
 * monkey); `egg`: an Egg hatching after `eggHours`, the Odd Egg (`dex` several) one of them at random; `price`: ₽ to pay
 * (the Magikarp salesman). `level`: absent = the area's lowest. Met once per save, a cleared area's on the next visit.
 */
export interface GiftMoment extends MomentPoint {
  id: string
  giver: string
  sprite: string
  dex: number[]
  byStarter?: Record<string, number>
  level?: number
  egg?: boolean
  /** An Egg's own shiny odds (the Odd Egg's); absent = the wild odds. */
  shinyChance?: number
  price?: number
}

/** How a rival's levels follow the player's team (docs/61 §5.5): see `matchLevels`. */
export type RivalLevelMode = 'asWritten' | 'cap' | 'mirror' | 'pairs'
/** How a rival's species follow (docs/61 §5.5): see `matchStages`. */
export type RivalStageMode = 'asWritten' | 'byLevel' | 'player'

export interface RivalMatchConfig {
  access: EventAccess
  levels: RivalLevelMode
  /** Levels above the player's (below when negative), under `cap`, `mirror` and `pairs`. */
  margin: number
  stages: RivalStageMode
}

export interface RivalsConfig {
  access: EventAccess
  meetings: RivalMeeting[]
}

export interface GiftMomentsConfig {
  access: EventAccess
  /** Hours a gift Egg takes to hatch (the user's call, 2026-11-01: 6). */
  eggHours: number
  gifts: GiftMoment[]
}

/** The region flavours' weather (docs/62 §2): what it does is the raids' own rules. */
export const WEATHER_KINDS = ['clear', 'overcast', 'rain', 'thunderstorm', 'sun', 'sand', 'snow', 'fog', 'ash'] as const
export type Weather = (typeof WEATHER_KINDS)[number]

/** An area's weather (docs/62 §3–4): one that never changes, two taking turns a round each, or the odds of the day's. */
export interface AreaWeather {
  fixed?: Weather | null
  alternate?: Weather[] | null
  /** Weights of each weather of the day (UTC), the same for everyone. */
  daily?: Partial<Record<Weather, number>> | null
}

/** Hoenn's or Galar's weather (docs/62): the switch (the server reads it) and each area's weather, by area id. */
export interface WeatherConfig {
  access: EventAccess
  areas: Record<string, AreaWeather>
  /** Galar: × the weight of the wild Pokémon of the day's weather's types (no species added or taken away). */
  poolTimes?: number
}

/** Kalos hordes (docs/62 §5): the switch (the server reads it) and the numbers. */
export interface HordesConfig {
  access: EventAccess
  /** % of the wild cards that come as a horde. */
  chance: number
  /** Hordes at most per visit to an area (the round's cards). */
  perArea: number
  /** How many come. */
  size: number
  /** Levels below the one rolled (never under Lv 2). */
  levelDrop: number
  /** % of hordes with one of another species. */
  mixedChance: number
  /** Pool entries up to this weight (the rarest) never make a horde. */
  minWeight: number
  regions: RegionId[]
}

/** An island trial (docs/62 §6): the Totem fought instead of a captain's battle, or a trial of its own. */
export interface TrialDef {
  id: string
  /** The Z-Crystal it gives: Z-Moves of this type (docs/62 §6). */
  crystal?: PokeType | null
  areaId: string
  /** The gym battle this trial replaces: a captain's, or (`own`) a row there only for the trial. */
  trainerId: string
  /** The gym exists only as this trial (Vast Poni Canyon's): with the switch off, the area doesn't have it. */
  own?: boolean
  /** Who greets the player ('Ilima', 'Hapu'). */
  captain: string
  /** The place said in the greeting ('the Verdant Cavern'). */
  place: string
  totem: number
  level: number
  /** The allies it calls, in turn. */
  allies: number[]
  allyLevel: number
}

export interface TrialsConfig {
  access: EventAccess
  /** × the Totem's max HP. */
  hpTimes: number
  /** Extra dice of its type: its aura. */
  extraDice: number
  /** Allies it calls in a fight, at most. */
  calls: number
  trials: TrialDef[]
  /** The other battles that give a Z-Crystal (the kahunas', Mina's), by trainer id. */
  crystals?: Record<string, PokeType>
}

/** The Titans (docs/62 §7): the switch (the server reads it), the second phase's numbers and the reward. */
export interface TitansConfig {
  access: EventAccess
  hpTimes: number
  extraDice: number
  /** Dondozo with Tatsugiri in its mouth (Commander): its own numbers. */
  commanderHpTimes: number
  commanderExtraDice: number
  gold: number
  items: { key: string; qty: number }[]
}

/** The region flavours, each with its switch and its rules (docs/62). */
export const FLAVOUR_KEYS = ['hoennWeather', 'galarWeather', 'hordes', 'trials', 'titans'] as const
export type FlavourKey = (typeof FLAVOUR_KEYS)[number]

export interface FlavoursSave {
  /** The flavours whose rules have been shown once. */
  seen?: FlavourKey[]
}

/** The set moments a save has met (docs/61 §5): each one's id, once. */
export interface MomentsSave {
  done: string[]
}

/** Trick or Treat's look: the haunted one (docs/29) or the Safari's (docs/61 §4). */
export type LureTheme = 'trick' | 'safari'

/** Trick or Treat in a save (docs/29): its rules pop-up shown. */
export interface TrickSave {
  rulesSeen?: boolean
}

/**
 * What a Gift card's level gives (docs/64 §4.0), one part of a reward: the area's own ball (the best its finds hold)
 * or the one above it, an item, Pokédollars (`qty` × the area's level) or an evolution item its Mart sells.
 */
export const GIFT_REWARD_KINDS = ['ball', 'betterBall', 'item', 'money', 'evolution'] as const
export type GiftRewardKind = (typeof GIFT_REWARD_KINDS)[number]

export interface GiftRewardPart {
  kind: GiftRewardKind
  /** The item, for `item`. */
  key?: string
  qty: number
}

/**
 * The Gift card (docs/64 §4.0): a present to OPEN for its level's reward or MAKE BIGGER, each tap able to break it, a
 * broken one a wild Pokémon of the area. Owning the helper (Delibird) makes every tap safer and adds a level.
 */
export interface GiftCardConfig {
  /** The switch (docs/15 §20): off (the item card as before), on for the admin only, on for everyone. Off by default. */
  access: EventAccess
  /**
   * The % a MAKE IT BIGGER tap breaks the gift, by the level it is at (first = level 1). The level after the last is the
   * top: it can't grow.
   */
  breakChances: number[]
  /** Owning this Pokémon (team or Box): every tap `safer` % less likely to break, `extraLevels` more on top. */
  helper: { dex: number; safer: number; extraLevels: number }
  /** Each level's reward (first = level 1): its options, one drawn as the gift appears; a level past the list takes the last. */
  rewards: GiftRewardPart[][][]
  /** Poké Balls from worst to best: an area's ball is the best of these in its finds, its better ball the next one. */
  balls: string[]
  /** A boss that comes out of a present (`BossDef.present`): the taps until it bursts. */
  bossTaps: number
}

/** The Gift card in a save (docs/64 §4.0): its rules pop-up shown. */
export interface GiftCardSave {
  rulesSeen?: boolean
}

/**
 * Push notifications (docs/27-PUSH-NOTIFICATIONS.md): a Day Care Egg, the day's raid, a live event starting. The server
 * reads the same row: it takes no subscription and sends nothing while the switch is off.
 */
export interface PushConfig {
  /** The switch (docs/15 §20): off (nowhere in the game), on for the admin only, on for everyone. Off by default. */
  access: EventAccess
  /** The local hour the day's raid is announced at (it opens at midnight UTC, the middle of the night for many). */
  raidHour: number
  /** No Egg is announced between these local hours (from, to): it waits until `to`. Equal hours = no quiet time. */
  quietHours: [number, number]
}

/**
 * Friend invite rewards (docs/15 §25): each new player a player invites (their invite link) who wins their first badge
 * fills a gauge; each tier reached gives its gifts once, opened like the developer's gifts.
 */
export interface InviteRewardsConfig {
  /** The switch (docs/15 §20): off (nowhere in the game, no invite counted), on for the admin only, on for everyone. */
  access: EventAccess
  /** The gauge's stops, fewest friends first (engine/invites.ts cleans them): `friends` invited with a badge → `gifts`. */
  tiers: InviteTier[]
}

/** One stop on the invite gauge: this many invited players with their first badge, and what it gives. */
export interface InviteTier {
  friends: number
  gifts: Gift[]
}

/**
 * Welcome-back gifts (docs/58): a player back after days away gets a developer's message carrying the gifts of the
 * highest tier their absence reached, at most once every `cooldownDays`. The server reads the same row (0103).
 */
export interface WelcomeBackConfig {
  /** The switch (docs/15 §20): off (no message is sent), on for the admin only, on for everyone. Off by default. */
  access: EventAccess
  /** At most one welcome-back gift every this many days (the player's own calendar days). */
  cooldownDays: number
  /** The tiers, fewest days first (engine/welcomeBack.ts cleans them): only the highest one reached is given. */
  tiers: WelcomeBackTier[]
}

/** One welcome-back tier: away at least `minDays` days (back the next day = 1), and what it gives. */
export interface WelcomeBackTier {
  minDays: number
  gifts: Gift[]
}

/** The invite rewards a save has opened (docs/15 §25). */
export interface InvitesSave {
  /** Tiers (by their number of friends) whose gifts are in this save already: a tier is put in once. */
  done: number[]
  /** The rules pop-up has been shown (once, when the rewards open; INFO on the Friends page shows it again). */
  rulesSeen?: boolean
}

/** Gifts with the developer's messages (docs/15 §23). */
export interface GiftsConfig {
  /** The switch (docs/15 §20): off (no gift shows or opens; they wait), on for the admin only, on for everyone. */
  access: EventAccess
}

/** A gift's region: a region's id, or `'latest'`, the newest region the player has started (engine/gifts.ts). */
export type GiftRegion = string

/**
 * One gift on a message, as the admin set it (Admin → Messages, or a player's profile): an item and how many, a
 * Pokémon at a level, shiny or not, Pokédollars, or Heart Scales. Each goes to its region's Bag, Box or ₽, the Heart
 * Scales to the player's wallet.
 */
export type Gift =
  | { kind: 'item'; key: string; qty: number; region: GiftRegion }
  /** `outfit` (docs/59): the Pokémon comes dressed up. `talent` (docs/71 §5): with its hidden talent, for sure. */
  | { kind: 'pokemon'; dex: number; level: number; shiny?: boolean; outfit?: string; talent?: boolean; region: GiftRegion }
  | { kind: 'gold'; amount: number; region: GiftRegion }
  /**
   * Heart Scales (docs/60), a message's only: the server adds them to the player's wallet as it hands the gifts over
   * (migration 0121), so a message carrying them goes to an account. `region` is kept for the shape, never read.
   */
  | { kind: 'heartScales'; amount: number; region: GiftRegion }

/** The gifts a save has opened (docs/15 §23). */
export interface GiftsSave {
  /** Messages whose gifts are in this save already (the last 100): a gift is put in once. */
  done: number[]
  /** The rules pop-up has been shown (once, before the first gift opens; INFO shows it again). */
  rulesSeen?: boolean
}

/**
 * The Upgrades screen's General tab (docs/25): slow, very expensive upgrades bought with any region's ₽ and kept for
 * every region. The server reads `access` too (the golden name).
 */
export interface GeneralConfig {
  /** The switch (docs/15 §20): off (nowhere in the game), on for the admin only, on for everyone. Off by default. */
  access: EventAccess
  /** Capture Luck, one row per level: % chance a wild Pokémon that broke free stays for one more throw, and its price. */
  luck: { chance: number; cost: number }[]
  /** Offline earnings, one row per level: ₽ per hour spent out of the game, and its price. */
  offline: { perHour: number; cost: number }[]
  /** Offline earnings before any level is bought (level 0), ₽ per hour. 0: none. */
  offlineBase: number
  /** An absence earns for this many hours at most. */
  offlineMaxHours: number
  /** "I am just rich": its price. A golden name in every social feature, nothing else. */
  richCost: number
  /** The Shiny Charm's own switch (docs/15 §20), inside the General tab's: off, on for the admin only, on for everyone. */
  charmAccess: EventAccess
  /**
   * The Shiny Charm, one row per level: the wild shiny odds it gives, as "1 in `oneIn`", and its price. It never makes
   * them worse than game_config's `shinyChance`.
   */
  charm: { oneIn: number; cost: number }[]
}

/** Trades (docs/23-TRADING-PLAN.md): listings, like the games' GTS. The server reads the same row. */
export interface TradeConfig {
  /** The switch (docs/15 §20): off (nowhere in the game), on for the admin only, on for everyone. Off by default. */
  access: EventAccess
  /** Open listings a player can have at once. */
  maxListings: number
  /** A listing nobody takes ends after this many days, and its Pokémon comes back. */
  listingDays: number
  /** Listings a player can take per UTC day. */
  tradesPerDay: number
  /** A traded Pokémon arrives at the level of the one given, at most this (unless its species only exists higher). */
  levelCap: number
  /** Badges needed to post or take, every region's counted together. */
  minBadges: number
  /** Trade evolutions, [from, to]: they evolve the moment they arrive in a trade, and never by level. */
  evolveOnTrade: [number, number][]
  /** Never tradable, on top of legendaries and mythicals (the Ultra Beasts by default). */
  exclude: number[]
  /** Listings the board picks for a player (docs/23 §2.1); a search still shows every match. */
  boardPicks: number
  /** NEW PICKS a player can ask for per UTC day: the board shows others. */
  boardRerolls: number
}

/** One booster of a small world: every hit of this type, both sides', × `multiplier`. */
export interface WorldBooster {
  type: PokeType
  multiplier: number
}

/** One row of a small world's Mart: its price in the world's ₽, how many each player may buy (null = no limit). */
export interface WorldShopItem {
  key: string
  price: number
  limit: number | null
}

/**
 * A small world (docs/21): a time-limited, themed region of its own, built in the admin, where a shiny mythical is won.
 * Its region row (Config → Regions) holds its areas and trainers, which point at it like any region's; the rest of what
 * makes it a world is here. Between `start` and `end` (ISO, UTC, server time) it can be entered; when it ends, all of it
 * is gone but the mythical.
 */
export interface SmallWorld {
  /** Stable: a save keeps the world it holds by it. */
  id: string
  /** Its region: a region row whose dexRange overlaps no real region. */
  regionId: RegionId
  start: string
  end: string
  /** A custom title per language (others fall back to English); empty = the region's name. */
  title: Partial<Record<string, string>>
  /** Its picture on Home, in the pop-ups and over its Mart: an area picture's key or a path. */
  banner: string
  /** The colours Home wears inside it: the main colour, an accent, the ground's tint (CSS colours). */
  theme: { main: string; accent: string; ground: string }
  /** Shown (and open) from this many badges, every region's counted. */
  minBadges: number
  /** The three partners offered for the fresh start (at the region's starter level). */
  starters: number[]
  /** × every XP earned in the world. */
  xpMultiplier: number
  boosters: WorldBooster[]
  /** What its Mart sells, and nothing else. */
  shop: WorldShopItem[]
  /**
   * The shiny mythical: the boss of `areaId` (an area of the world), at `level`. `talent`: its hidden talent in the
   * fight, as a boss's (`BossDef.talent`); unset, it carries it (a mythical always does).
   */
  mythical: { dex: number; level: number; areaId: string; talent?: boolean | null }
  /** Areas that open at a date-time (ISO, UTC) as well as when the one before is cleared. */
  opens: Record<string, string>
  /** Home shows it greyed, with a countdown, this many hours before its start (docs/21 §9). 0 = no preview. */
  previewHours: number
  /**
   * The starting gift (docs/64 §4.7): what a blue present holds for a fresh start, right after the partner pick, while
   * its switch (`welcomeGift`) is on: the bag and ₽ start empty and the present fills them. None: the new-game bag.
   */
  welcomeGift?: WelcomeGift
}

/** A small world's starting gift: ₽ and items (key → how many). */
export interface WelcomeGift {
  gold: number
  items: Record<string, number>
}

/**
 * Extreme mode (docs/22): a second save, opened by a league, with no Pokémon Centers, K.O.s that last hours, and
 * healing only while the player is out of the game.
 */
export interface ExtremeConfig {
  /**
   * The admin's switch, as for the events: off (nowhere: no pop-up, no title card, no menu row; Extreme saves are
   * kept), on for the admin only (to try it in production first), on for everyone. Off by default.
   */
  access: EventAccess
  /** The region whose league opens it in the main save ("the second league"). */
  unlockRegion: RegionId
  /** Pokémon Centers in the encounter deck, as in the main game. */
  centers: boolean
  /** A lost round heals the team, as in the main game. */
  wipeHeals: boolean
  /** Real hours a K.O. Pokémon rests before it comes back. */
  koHours: number
  /** The HP it comes back with. */
  koReviveHp: number
  /** % of max HP healed per hour spent out of the game (0 = never). */
  awayHealPctPerHour: number
  /** Absences shorter than this (minutes) don't heal. */
  awayMinMinutes: number
  /** Potions and Revives can be used. */
  items: boolean
}

/**
 * Extreme mode's Pokémon Centers (docs/47): no healing machine, a boon to pick out of `offers`, the team heal always one
 * of them, the others drawn by weight as distinct kinds. Every number is the admin's.
 */
export interface ExtremeCentersConfig {
  /** Off / On for admin / On for everyone; off by default. Off (or with `extreme.centers` on), Centers are as before. */
  access: EventAccess
  /** Boons on offer at each Center, the team heal included. */
  offers: number
  /** Always on offer: every Pokémon still standing, team and Box, heals this % of its max HP. */
  heal: { percent: number }
  /** One Pokémon the player picks back to full HP; a K.O. one is back at once. */
  full: { weight: number }
  /**
   * One healing item into the bag: a potion (the best of `potions` the badges in the region allow), a Revive or a Max
   * Revive, by these weights.
   */
  item: { weight: number; potion: number; revive: number; maxRevive: number; potions: { key: string; badges: number }[] }
  /**
   * +1 die of one of its types for a team member, for `hours` of real time; never past `maxDice` dice, and only once
   * `badges` badges are won in the region being played.
   */
  buff: { weight: number; hours: number; maxDice: number; badges: number }
  /** ₽: `trainers` × what an average trainer of the area pays. */
  donor: { weight: number; trainers: number }
  /**
   * A team member for a random Pokémon of the region, `levels` higher, at full HP: the same evolution stage, its fight
   * value (max HP × dice at that level) within `band` % when any is. Never a legendary or a mythical.
   */
  rocket: { weight: number; levels: number; band: number }
}

/**
 * Pity for what a player hasn't got from an area yet: past `startRounds` rounds done there, the chance that an item
 * find is one of its once-only finds (`uniquePity`), or that a wild Pokémon is one not caught yet (`newPokemonPity`),
 * rises linearly to `maxMultiplier` × its usual odds at `fullRounds`, and stays there. It never passes 100 %.
 */
export interface PityConfig {
  /** Rounds done in the area before the odds start to rise (×1 up to here). */
  startRounds: number
  /** Rounds done at which the odds reach `maxMultiplier`. */
  fullRounds: number
  /** × the usual odds from `fullRounds` on. 1 = no pity. */
  maxMultiplier: number
}

/** Gigantamax: a button in battle once the player has reached `region`; never in the same battle as a Mega. */
export interface GigantamaxConfig {
  region: RegionId
  /** It lasts this many of the Pokémon's own turns, then it shrinks back (or when it leaves the field). */
  turns: number
  /** Trainers Gigantamax their ace in these regions (leaders, Elite Four, Champions), once the player has it too. */
  trainerRegions: RegionId[]
  /** The rules of 2026-10-18 (docs/35), behind their own switch: off, Gigantamax works as above. */
  boost: GmaxBoostConfig
}

/** Gigantamax's newer rules (docs/35): a badge to open it, more dice, a heal, its own once per battle. */
export interface GmaxBoostConfig {
  access: EventAccess
  /** Badges of `gigantamax.region` that open it there (Kabu's, the 3rd); elsewhere, the region's league. */
  badges: number
  /** Dice of its first type it gains for its turns. */
  dice: number
  /** % of its max HP it heals as it Gigantamaxes (kept after it shrinks back). */
  healPercent: number
}

/** Mega Evolution's gem rules (docs/35), behind their own switch: off, Mega Evolution works as `MegaConfig` says. */
export interface MegaGemsConfig {
  access: EventAccess
  /** Badges of `megaEvolution.region` that open it there (Korrina's, the 3rd); elsewhere, the region's league. */
  badges: number
  /** Its own turns a Mega lasts (the one it Mega Evolves in included), then it changes back. */
  turns: number
  /** The gems a badge of `megaEvolution.region` comes with: badge number (1 = the first) and gem item key. */
  rewards: { badge: number; gem: string }[]
}

/** Z-Moves (docs/35): once per battle, the attack's type adds an effect. Off by default. */
export interface ZMoveConfig {
  access: EventAccess
  /** The region whose badges open them (Alola)… */
  region: RegionId
  /** …at this badge (Lana's Waterium Z, the 3rd); elsewhere, the region's league. */
  badges: number
  perBattle: number
  /** Ice: the chance (%) it freezes the foe. */
  freezeChance: number
  /** Electric: the chance (%) it paralyzes the foe. */
  paralyzeChance: number
  /** Fire: Burn stacks it lands. */
  burnStacks: number
  /** Grass: % of the user's max HP it heals. */
  healPercent: number
  /** Fighting: % more damage on the Z-Move itself… */
  recklessPercent: number
  /** …and the share (%) of what it dealt the user takes back. */
  recklessRecoilPercent: number
  /** Every other type: % more damage on the Z-Move itself. */
  damagePercent: number
  /** Trainers' aces use one in these regions (`megaEvolution.trainerRoles`), once the player has them too. */
  trainerRegions: RegionId[]
}

/** Mega Evolution: no stone, no item — a button in battle, once the player has reached `region`. */
export interface MegaConfig {
  /** Starting this region (or being past it) turns Mega Evolution on, in every region. */
  region: RegionId
  /** The Pokémon must be at least this level. */
  level: number
  /** Mega Evolutions (or Gigantamax) per battle, for the whole team. */
  perBattle: number
  /** Trainers Mega Evolve their ace in these regions (leaders, Elite Four, Champions), once the player has it too. */
  trainerRegions: RegionId[]
  /** Trainer roles that use Mega Evolution and Gigantamax. */
  trainerRoles: TrainerRole[]
  /** The gem rules of 2026-10-18 (docs/35), behind their own switch. */
  gems: MegaGemsConfig
}

// ---------------------------------------------------------------- save data (01-GAME-SPEC §9)

export interface HiddenTalentsConfig {
  access: EventAccess
  /** A wild Pokémon (a ghost, an Egg, a gift…) carries its family's talent: 0–1. */
  wildChance: number
  /** A locked family finds its talent as one of its Pokémon evolves: 0–1. */
  evolveChance: number
  /** Family (its lowest dex) → talent key, over the bundled ones (src/data/talents.json). */
  families: Record<string, string>
}

export interface PokemonInstance {
  id: string
  dex: number
  level: number
  /** XP accumulated towards the next level. */
  xp: number
  currentHp: number
  caughtAt: number
  /** Shiny colours (cosmetic only). */
  shiny?: boolean
  /** A fossil being revived: it waits in the Box until this time (ms) — no team, no items, no Day Care, not in the Pokédex yet. */
  revivesAt?: number
  /** The fossil item it came from (for its picture while it revives). */
  fossil?: string
  /** A gift Egg (docs/61 §5.3) waiting to hatch at `revivesAt`, in the Box as a fossil waits; `hatchShiny` when it hatches. */
  egg?: boolean
  hatchShiny?: boolean
  /** Extreme mode: when it was K.O. (ms, server time). It rests until `koHours` later. Absent = not on the clock. */
  koAt?: number
  /** Extreme mode's Pokébuff (docs/47): one more die of this type in its battles until `until` (ms, real time). */
  buff?: { type: PokeType; until: number }
  /** The name its trainer gave it (`engine/nickname.ts`). It goes with it in a trade; absent = its species' name. */
  nickname?: string
  /** Unown only (docs/41): its letter, 'a'–'z', '!' or '?'. Absent = an A (`letterOf`). */
  letter?: string
  /**
   * Its outfit (docs/59), a key of `OUTFITS` (src/engine/outfits.ts): 'santa'. Only its look: it evolves only into a
   * species that wears the same outfit, an Egg it leaves hatches plain, and it goes with it in a trade. Absent = none.
   */
  outfit?: string
  /**
   * It carries its family's hidden talent (docs/51): set when its family is unlocked in its region (`syncTalents`), or
   * when it arrives with it (a trade, a gift). Never taken off. Absent = no talent.
   */
  talent?: boolean
}

export interface AreaProgress {
  /** Rounds completed here (a round counts once its last card is dealt with; a wipe loses the round in progress). */
  roundsDone: number
  /** A Safari (docs/61 §4): rounds begun here, the free ones included; a round is paid for as it's dealt. */
  safariRounds?: number
  /** The current round has already been counted (its deck ran out): don't count it twice. */
  roundCounted?: boolean
  /** Exploration XP from before rounds replaced the gauge: converted to `roundsDone` on load, then dropped. */
  xp?: number
  cleared: boolean
  bossDefeated: boolean
  /** Dex numbers of this area's legendary bosses already beaten. */
  bossesDefeated: number[]
  /**
   * Dex numbers of this area's bosses caught here. In a small world each boss is its own catch (docs/26 §2.5), so it
   * stays catchable until this says so, whatever the Pokédex holds; elsewhere the Pokédex decides.
   */
  bossesCaught?: number[]
  /**
   * A small world's secret area replayed once its prize is caught (docs/64 §2.1): the rounds done when this run began;
   * its boss, a plain one, comes back once `roundsToClear` more are done.
   */
  replayFrom?: number
  /** Trainer ids of this area's gym / Elite battles already won. */
  gymsDefeated: string[]
  /** Encounter cards left in this area's current deck (drawn from the end). Dealt afresh when empty. */
  deck?: DeckCard[]
  /** Loot entry ids left in this area's loot deck. */
  lootDeck?: string[]
  /** Unique loot entries already found here. */
  uniqueFound?: string[]
  /** Rounds started here. A round is one full encounter deck, opened by a Pokémon Center when one would help. */
  round?: number
  /** Cards met so far this round, in order (the round gauge shows them). */
  drawn?: DeckCard[]
  /** The last encounter here was a Pokémon Center: the next one can't be (no two Centers in a row). */
  lastCenter?: boolean
  /** The deck in play is the set opening's round of this index (docs/46), not a shuffled one. */
  opening?: number
  /** A portal run here (docs/28): where it stands, its bonuses, whether it's won. */
  portal?: PortalState
  /** The nightmare here (docs/30): its round, Darkrai's strike due, the gifts given, whether it's over. */
  nightmare?: NightmareState
  /** The race of time and space here (docs/64 §4.4): its clock, its gates, the legends it opened. */
  timeRace?: TimeRaceState
  /** The whiteout here (docs/64 §4.3): its wave, a bonfire, the boss next, whether it's over. */
  whiteout?: WhiteoutState
  /** Tracks in the Snow here (docs/64 §4.1): the rounds cleared, the glade being searched, whether it's over. */
  tracks?: TracksState
  /** Extreme mode (docs/47): a Pokémon Center has been met here (a secret area has only its first). */
  centerMet?: boolean
  /** Extreme mode (docs/47): the team was K.O. here; the round starts over at a Center that only swaps. */
  wiped?: boolean
  /** Kalos hordes met this round (docs/62 §5): the round and how many. */
  hordes?: { round: number; n: number }
}

export interface SaveData {
  version: 1
  updatedAt: number
  gold: number
  pokedex: number[]
  box: PokemonInstance[]
  team: string[]
  inventory: Record<string, number>
  comboLevels: Record<ComboKey, number>
  dieLevels: Record<PokeType, number>
  currentAreaId: string
  areaProgress: Record<string, AreaProgress>
  settings: {
    /** Superseded by `sound` (src/save/storage.ts). */
    sfx: boolean
    sound?: boolean
    reducedMotion: boolean
    animations?: 'full' | 'short'
    multiExp: boolean
    /** Auto engaged: a cleared area's fights play themselves (and with the play styles on, the autopilot runs). */
    autoMode?: boolean
    /** The play style (docs/36). Unset = from before the styles: "Auto on explored areas" (engine/autopilot). */
    playStyle?: PlayStyle
    /** Raids: the ally sides' turns at 1.5× speed. */
    raidFast?: boolean
    lang?: Lang
    theme?: 'light' | 'dark' | 'auto'
  }
  /** The hpMultiplier current HP was last measured against (absent = ×1), so a change keeps every HP %. */
  hpScale?: number
  /** Who the player is: a name and one of the two trainer sprites (absent on older saves = Red, no name). */
  player?: PlayerProfile
  /**
   * The Day Care, one for every region whichever is live: who's staying (out of their region's team and Box
   * meanwhile), friends' visitors, the two check clocks and the Egg waiting.
   */
  dayCare?: DayCareState
  /** Residents the Day Care sent home when it had too many (the move to one Day Care): one toast, then cleared. */
  dayCareNotice?: { dex: number[] }
  /** When the admin last edited this save (cheats): that cloud save then wins the next sync, even with less progress. */
  adminEditAt?: number
  /**
   * When the player last changed this save themselves. `updatedAt` moves with every change, the clocks' too (the
   * offline pay, an Extreme absence healed, a fossil revived); this one doesn't, and breaks the sync's ties
   * (`decideSync`). Absent on saves from before it: `updatedAt` stands in.
   */
  playedAt?: number
  /** The player has opened the leaderboard (Prof. Oak sends them there once). */
  leaderboardVisited?: boolean
  /** Versus's rules pop-up has been shown (once, when Versus opens; its INFO button shows them again). */
  versusRulesSeen?: boolean
  /** The weekly Versus league's rules card has been read (docs/44): its own flag, as players who had Versus see it too. */
  versusLeagueRulesSeen?: boolean
  /** Retired: real-player battles' rules pop-up was shown (it no longer opens by itself, 2026-11-02). Old saves keep it. */
  areaVersusRulesSeen?: boolean
  /** Friend Battles' rules card has been read on its page (docs/65; INFO shows them again). */
  friendBattlesRulesSeen?: boolean
  /** The portal run's rules pop-up (docs/28) has been shown (once; INFO shows them again). */
  portalRulesSeen?: boolean
  /** The same for a portal run dressed as the Stairway of Plates (docs/64 §4.5): its own, as its words are its own. */
  platesRulesSeen?: boolean
  /** The nightmare's rules pop-up (docs/30) has been shown (once; INFO shows them again). */
  nightmareRulesSeen?: boolean
  /** The whiteout's rules pop-up (docs/64 §4.3) has been shown (once; INFO shows them again). */
  whiteoutRulesSeen?: boolean
  /** Tracks in the Snow's rules (docs/64 §4.1) have been read on its way in (they show there every time). */
  tracksRulesSeen?: boolean
  /** The region being played. Absent on saves from before the second region = 'kanto'. */
  region?: RegionId
  /** The regions not being played, each holding everything that region owns. */
  parked?: Partial<Record<RegionId, RegionSave>>
  /** Legacy: regions folded forward by a league, back when that happened. Read by nothing — regions never pool now. */
  merged?: RegionId[]
  /** Keys of the `unique` items the Mart has already sold here. They never come back, used or not. */
  boughtUnique?: string[]
  /** The regions whose 5th-badge donation pop-up was shown. No longer read (engine/donation's rule since 2026-11-06). */
  donationSeen?: { round: number; regions: RegionId[] }
  /** The regions whose "a new region is open" pop-up has been closed: it opens by itself once per region. */
  regionOfferSeen?: RegionId[]
  /** The special events (docs/18): what's been seen and done. Shared by every region; absent = nothing yet. */
  events?: EventsSave
  /** Which save this is (docs/22). Absent = the main one, so every save from before is main. */
  mode?: SaveMode
  /** An Extreme save's away-healing bookkeeping. */
  extreme?: ExtremeSave
  /** Main save: when the unlock league was first seen done. Extreme mode stays open from then on. */
  extremeUnlockedAt?: number
  /** Main save: Extreme mode's rules pop-up has been shown (once, when it opens; INFO shows it again). */
  extremeRulesSeen?: boolean
  /** The Extreme page's rules card has been read in this save (docs/48; INFO shows them again). */
  extremePageSeen?: boolean
  /**
   * The shiny Pokédex (docs/39): every species owned shiny in each region, kept when it leaves (a trade, a release)
   * as the Pokédex keeps its catches. Filled whatever the switch says, so it's whole the day it opens.
   */
  shinyDex?: Partial<Record<RegionId, number[]>>
  /** The shiny Pokédex's rules pop-up has been shown (once, at the first league beaten; INFO shows it again). */
  shinyDexSeen?: boolean
  /**
   * The Pokémon wearing the heart (docs/67): instance ids, listed first in the raid team picker. Kept whatever the
   * switch says; ids of Pokémon that left are dropped at the next toggle.
   */
  favourites?: string[]
  /**
   * The Unown Pokédex (docs/41): the letters found in each region, kept when the Unown leaves (one copy per species
   * in the Box). Filled whatever the switch says.
   */
  unownDex?: Partial<Record<RegionId, string[]>>
  /**
   * Hidden talents (docs/51): the families whose talent is unlocked, by region (each family by its lowest dex). Every
   * Pokémon of an unlocked family carries the talent there.
   */
  talents?: Partial<Record<RegionId, number[]>>
  /** The families whose talent has been met (a talented one seen, or unlocked): the sheet names it from then on. */
  talentsMet?: number[]
  /** Retired: the hidden talents' rules pop-up was shown (it no longer opens by itself, 2026-11-01). Old saves keep it. */
  talentRulesSeen?: boolean
  /** Outfits (docs/59): their rules pop-up seen, once for good. */
  outfitRulesSeen?: boolean
  /** The regions whose Unown Pokédex prize was paid (once each). */
  unownDexPaid?: RegionId[]
  /** The Unown Pokédex's rules pop-up has been shown (once, when it opens; INFO shows it again). */
  unownDexSeen?: boolean
  /**
   * The Rotom Pokédex (docs/73): Rotom's appliance forms owned in Sinnoh (their dex numbers), kept when they leave.
   * Filled whatever the switch says.
   */
  rotomDex?: number[]
  /** The complete Rotom Pokédex's shiny Rotom was given (once). */
  rotomDexPaid?: boolean
  /** The Rotom Pokédex's page has been opened (ends Home's notice; INFO shows its rules). */
  rotomDexSeen?: boolean
  /**
   * The Rotom Room's week (docs/73): the week (its Monday, "2026-11-23") and the form drawn for it, one the player
   * didn't own (null: all owned). Pinned at the week's start, so a catch mid-week doesn't move it.
   */
  rotomRoom?: { week: string; form: number | null }
  /** The dice tutorial after Route 1's first round (docs/46 §5): shown and not finished, or finished for good. */
  diceTutorial?: 'started' | 'done'
  /** The reroll lesson in a new player's first fight (docs/46 §6) has played. */
  rerollLesson?: 'done'
  /** The item tutorial (docs/46 §7) has shown: the Bag pointed at once, in a fight below half HP. */
  itemLesson?: 'done'
  /** Trades (docs/23): listed Pokémon, the trades already applied, the last ones done. Absent = never traded. */
  trades?: TradesSave
  /** Gifts from the developer (docs/15 §23): the ones opened, and the rules seen. Absent = none yet. */
  gifts?: GiftsSave
  /** Friend invite rewards (docs/15 §25): the tiers opened, and the rules seen. Absent = none yet. */
  invites?: InvitesSave
  /** Friendship streaks and the Friend Market (docs/60): the rules read, purchases put away. Absent = none yet. */
  friendship?: FriendshipSave
  /** The General upgrades (docs/25), for every region of this save. Absent = none bought. */
  general?: GeneralSave
  /** Trick or Treat (docs/29): its rules seen. Absent = never met. */
  trickOrTreat?: TrickSave
  /** The Gift card (docs/64 §4.0): its rules seen. Absent = never met. */
  giftCard?: GiftCardSave
  /** The Safari (docs/61 §4): its rules pop-up shown. */
  safari?: TrickSave
  /** The set moments met: rivals' meetings and gifts (docs/61 §5). */
  moments?: MomentsSave
  /** The region flavours (docs/62): the rules seen of each. */
  flavours?: FlavoursSave
  /** The Underground (docs/34): the running event's kits, pickaxe, orbs and wall. Gone when the event ends. */
  underground?: UndergroundSave
  /** Arceus's plates found in the Underground, by type: kept for good. Each lets the player's Arceus take its type. */
  plates?: PokeType[]
  /** Trainer looks (docs/31): the unlocked looks already seen in the menu, and its rules pop-up shown. */
  looks?: LooksSave
  /** Day and night (docs/32): its rules seen. Absent = never in Johto with it on. */
  dayNight?: { rulesSeen?: boolean }
  /** Mega Gems, and the battle powers' rules seen (docs/35), for every region of this save. Absent = none yet. */
  powers?: PowersSave
  /** Idle mode (docs/36): its rules seen, and a lost round's detour under way. Absent = neither. */
  idle?: IdleSave
  /**
   * An encounter under way when the page was left (src/store/resume.ts), so the next load picks it up where it stood.
   * Only in this device's stored copy: the game's save in memory and the cloud copy never carry it.
   */
  resume?: ResumeSnapshot
}

/**
 * Explored (the default): cleared areas play themselves when asked. Idle: every area does. (Classic, auto nowhere, was
 * dropped on 2026-10-25: a save that has it reads as unset, so Explored.)
 */
export const PLAY_STYLES = ['explored', 'idle'] as const
export type PlayStyle = (typeof PLAY_STYLES)[number]

/**
 * A lost round's detour (docs/36): one round in the area before (`to`), then back to the one lost (`from`). `rounds`
 * is the rounds `to` had done when it began: one more, and the detour is over.
 */
export interface IdleDetour {
  from: string
  to: string
  rounds: number
}

export interface IdleSave {
  /** Written by builds that had Idle's rules pop-up (gone, docs/36): no longer read, kept so those saves load as ever. */
  rulesSeen?: boolean
  detour?: IdleDetour
}

/**
 * The run and the battle as they stood, and where both dice streams were, so a reload rolls exactly what staying would
 * have. Their shapes are the store's (RunState, BattleSlice): the engine never reads this, the store checks it.
 */
export interface ResumeSnapshot {
  v: 1
  run: Record<string, unknown>
  battle: { id: number; state: Record<string, unknown>; log: unknown[] } | null
  rng: { run: number; battle: number }
}

/** The three battle powers (docs/35). */
export const POWER_KINDS = ['mega', 'gmax', 'z'] as const
export type PowerKind = (typeof POWER_KINDS)[number]

/** Mega Gems and the battle powers' pop-ups (docs/35). */
export interface PowersSave {
  /** Mega Gems held (item keys): from a badge or the Mart, each once, never sold. */
  gems?: string[]
  /** Each power's rules pop-up has been shown (once; INFO shows it again). */
  seen?: PowerKind[]
  /**
   * The powers whose badge has been won (Kalos's 3rd, Galar's, Alola's), whatever the switches say: Versus reads them
   * from the save on the server, as it reads the gems (docs/35 §5).
   */
  earned?: PowerKind[]
}

/** Trainer looks (docs/31): only what was seen; what is unlocked is worked out from progress (engine/looks). */
export interface LooksSave {
  /** Unlocked looks already seen in the menu: the red dot counts the others. */
  seen?: string[]
  rulesSeen?: boolean
  /** Event looks granted outright, for good (docs/31 §7): written by SQL into the cloud save, kept by every sync. */
  earned?: string[]
}

/** The General upgrades bought (docs/25), and the offline earnings' clock. */
export interface GeneralSave {
  /** Capture Luck's level (0 = none). */
  luck?: number
  /** Offline earnings' level (0 = none). */
  offline?: number
  /** "I am just rich": a golden name in the social features. */
  rich?: boolean
  /** The Shiny Charm's level (0 = none). */
  charm?: number
  /** The page went hidden or closed here (server time, ms): offline earnings run from then until the return. */
  awayFrom?: number
  /** Time (ms) the last absence spent towards a ₽ it didn't reach: it counts in the next one. */
  carryMs?: number
  /** The General tab's rules pop-up has been shown (once; INFO shows it again). */
  rulesSeen?: boolean
  /** The Shiny Charm's rules have been shown: in the General tab's pop-up, or its own once that was seen already. */
  charmSeen?: boolean
}

/** What a listing asks for (docs/23 §1.1): one species, any the poster doesn't own, or anything. */
/** `talent`: that species, carrying its hidden talent (docs/51). */
export type TradeWant = { kind: 'species'; dex: number; talent?: true } | { kind: 'notOwned' } | { kind: 'any' }

export const TRADE_VISIBILITY = ['public', 'friends', 'private'] as const
/** Who sees a listing: the trade board (every signed-in player), friends only, or only people with its link. */
export type TradeVisibility = (typeof TRADE_VISIBILITY)[number]

/** A Pokémon on the trade board: out of its Box, frozen, still yours until the trade is done. */
export interface TradeOut {
  /** The server's listing id. */
  listing: string
  /** Its link's code. */
  code: string
  /** The region whose Box it left: it goes back there. */
  region: RegionId
  mon: PokemonInstance
  at: number
  endsAt: number
  want: TradeWant
  visibility: TradeVisibility
}

/** How a Pokémon that arrived was kept (the catch rule, docs/23 §1.4). */
/**
 * How a traded Pokémon was kept: the catch rule's four, `locked` (above that region's best level, it waits there until
 * one reaches it), or `pending` (more than one region's Pokédex lists it, and its trainer hasn't picked yet).
 */
export type TradeOutcome = 'new' | 'replaced' | 'merged' | 'shiny' | 'locked' | 'pending'

/** One trade done, for the Done list: who with, what went and what came. */
export interface TradeLogEntry {
  id: string
  at: number
  /** 'poster': your listing was taken; 'taker': you took theirs. */
  role: 'poster' | 'taker'
  /** The other trainer's name as it was then… */
  with: string
  /** …and whether it shone gold ("I am just rich", docs/25). */
  withRich?: boolean
  gave: { dex: number; level: number; shiny?: boolean; nickname?: string }
  /** The species that arrived, at the level it arrived at (before a trade evolution), and the name it came with. */
  got: { dex: number; level: number; shiny?: boolean; nickname?: string }
  evolvedTo?: number
  outcome: TradeOutcome
  /** The region whose Box it went to (absent: its home region, as before the choice, or still to pick). */
  region?: RegionId
}

/**
 * A traded Pokémon whose trainer still has to pick its Box: more than one region they've started lists it in its
 * Pokédex (docs/23 §1.4). It waits here, out of every Box, until they do.
 */
export interface TradeLanding {
  /** The trade's id, as its log entry has it. */
  id: string
  /** As it arrived: at its arrival level, evolved by the trade if it was a trade evolution. */
  inst: PokemonInstance
  /** The species that arrived, before a trade evolution: it joins the Pokédex too. */
  dex: number
}

/** The board's picks today (docs/23 §2.1): NEW PICKS used, and the listings shown before them, least recently first. */
export interface TradePicks {
  /** The UTC day (days since 1970) these count for: a new day starts afresh. */
  day: number
  rerolls: number
  skip: string[]
}

export interface TradesSave {
  out: TradeOut[]
  /** Trade ids already applied to this save (the last 50): a trade is applied exactly once. */
  done: string[]
  /** The last trades done, newest first. */
  log?: TradeLogEntry[]
  /** Your listings taken while you were away, not looked at yet: the gold dot. */
  unseen?: string[]
  /** Traded Pokémon waiting for their trainer to pick the Box they go to. */
  landing?: TradeLanding[]
  /** The rules pop-up has been shown (once; INFO shows it again). */
  rulesSeen?: boolean
  /** The board's NEW PICKS today. */
  picks?: TradePicks
}

export type SaveMode = 'main' | 'extreme'

/** Time spent out of the game, waiting to heal (all in ms, server time). */
export interface ExtremeSave {
  /** The page went hidden or closed here, and hasn't been back since. */
  awayFrom?: number
  /** Absences already over but not healed yet (the player came back mid-fight, or the real time wasn't known). */
  pending?: [number, number][]
  /** A Pokémon Center's boons waiting for the pick (docs/47), so a reload can't draw them again. */
  center?: { areaId: string; offers: CenterBoon[] }
  /** The Centers' rules pop-up has been shown (docs/47; INFO shows it again). */
  centerRulesSeen?: boolean
  /** Each region's run (docs/48): its id, when it started and was won (ms, real time), the best time ever (ms). */
  runs?: Partial<Record<RegionId, ExtremeRun>>
}

/** One region's run in Extreme mode (docs/48): a race from its starter to its League. */
export interface ExtremeRun {
  /** A new id at every start, so the server can tell a restart from the same run. */
  id: string
  startedAt: number
  /** The League won: the timer stopped here. */
  finishedAt?: number
  /** The fastest League ever won in this region (ms), kept through restarts. */
  best?: number
  /** A region played before runs existed whose League was already won: no time to count until it's restarted. */
  untimed?: boolean
}

/** One boon a Pokémon Center offers in Extreme mode (docs/47). Each names what it gives, but the Rocket Trade. */
export type CenterBoon =
  | { kind: 'heal'; percent: number }
  | { kind: 'full' }
  | { kind: 'item'; itemKey: string }
  | { kind: 'buff'; uid: string; type: PokeType }
  | { kind: 'donor'; gold: number }
  | { kind: 'rocket' }
export type CenterBoonKind = CenterBoon['kind']

/** The special events' state in a save. Every field is optional: absent means "never". */
export interface EventsSave {
  /** Events whose unlock pop-up has been shown (or that opened alongside the one that was). */
  seen?: EventId[]
  /** The UTC day of the last spin while the wheel was free once a day (before its tickets): read by nothing now. */
  wheelDay?: string
  /** That spin's prize until it's paid (when the wheel stops, or on the next start if the page closed mid-spin). */
  wheelPending?: WheelReward
  /** Fortune Wheel tickets held; none yet = a full stack (the cap). */
  wheelTickets?: number
  /** When the next free ticket comes (ms); null or absent while the stack is full. */
  wheelTicketAt?: number | null
  /** The wheel's rules pop-up, shown once on its page since it takes tickets. */
  wheelRulesSeen?: boolean
  /** The Elite Rebattle, per region. */
  rebattle?: Record<string, RebattleProgress>
  /** Today's raid, and the last week's (the repeat window reads it). */
  raid?: TodayRaid
  raidHistory?: { day: string; dex: number }[]
  /** Pool species unlocked (also worked out from cleared areas and catches; this keeps what a moment announced). */
  raidPool?: number[]
  /** Raid Pokémon caught before completing their area: each joins its region's Box once that area is completed. */
  raidLocked?: RaidLock[]
  /** Your raid team: three instance ids, any region's Box (until set, your three highest-level Pokémon). */
  raidTeam?: string[]
  /** Raids won, a raid being won when its Pokémon is caught (the server keeps the count the leaderboard shows). */
  raidsWon?: number
  /** Progression raids caught (docs/24), by key (`areaId:dex`): each closes for good. */
  raidsDone?: string[]
  /** The team left on each progression raid, by key: three instance ids from that raid's region's Box. */
  raidTeams?: Record<string, string[]>
  /**
   * The NPC trainers offered on START with empty slots: drawn from this seed for this raid (`daily:YYYY-MM-DD` or a
   * progression raid's key), so a reload offers the same four; each try draws a new seed.
   */
  raidNpc?: { key: string; seed: number }
  /** The raid overhaul's rules pop-up has been shown (docs/40): once; the raid pages' INFO shows it again. */
  raidRulesSeen?: boolean
  /** The legendaries whose raid entrance has played once (docs/40): from then on it has a Skip. */
  raidIntrosSeen?: number[]
  /** Live events whose pop-up has been shown (ids). */
  liveSeen?: string[]
  /** Special Shop purchases, per live event id then item key: what counts against each item's limit. */
  liveBought?: Record<string, Record<string, number>>
  /** Gift calendars' doors opened (docs/55), per live event id: the days (1 = the first). A door opens once. */
  calendarOpened?: Record<string, number[]>
  /** Type Rushes' progress (docs/71 §3.5), per run id; kept 30 days after its end. */
  rush?: Record<string, RushProgress>
  /** Pokémon placed on a Community Boss (docs/71 §4.2), per event id: away from their Box until it ends. */
  boss?: Record<string, import('./communityBoss').BossPlaced[]>
  /** The gift calendar's rules card was read (GOT IT): once, for every calendar; INFO shows them again. */
  calendarRulesSeen?: boolean
  /** The small world this save holds (its block is the live region or a parked one), or the one that just closed. */
  world?: WorldSave
  /** Small worlds whose opening pop-up has been shown (ids). */
  worldSeen?: string[]
  /** Small worlds whose closing pop-up has been shown (ids). */
  worldBye?: string[]
  /** Small worlds the player finished early (docs/21 §11): closed for them for good, even while they still run. */
  worldDone?: string[]
  /** Shiny mythicals won in a small world, waiting for their home region to be started. */
  worldPending?: WorldCatch[]
  /**
   * A closed small world's Pokémon gone home (docs/26 §1), each waiting in its region, locked, until that region has a
   * Pokémon at its level (`engine/homecoming.ts`). Not in any Box or Pokédex until then.
   */
  worldHome?: WorldHomer[]
}

/** The small world a save holds: which, where it was entered from, and what happened there. */
export interface WorldSave {
  /** The world (SmallWorld.id). */
  id: string
  /** Its region: the block of that id is the world's Box, bag, ₽ and areas. */
  regionId: RegionId
  /** The region to go back to. */
  from: RegionId
  /** The partner picked for the fresh start. */
  partner: number
  /** Its shiny mythical has been caught (it left the world at once). */
  caught?: boolean
  /** Its Mart's purchases, item key → how many (each row's limit counts them). */
  bought?: Record<string, number>
  /** The world has closed: its block is gone; this stays until its closing pop-up has been shown. */
  closed?: boolean
  /** How many of its Pokémon went home to each region when it closed (its closing pop-up says so). */
  home?: Record<RegionId, number>
  /** The player finished it early (docs/21 §11): it closed for them, every area cleared and its Pokédex complete. */
  finished?: boolean
  /** The pop-up offering to finish it has been shown. */
  finishSeen?: boolean
  /** The starting gift (docs/64 §4.7): waiting to be opened, or opened. Unset: none was given. */
  welcome?: 'due' | 'opened'
}

/** A closed small world's Pokémon, waiting in its home region until that region's best reaches its level. */
export interface WorldHomer {
  /** The Pokémon as it left the world (healed); its level is the level it waits for. */
  inst: PokemonInstance
  /** Where it waits and arrives: its species' region (from a world), or the region it was sent to. */
  region: RegionId
  /** The world it came from. */
  worldId?: string
  /** The region it was sent on from (docs/05), when it didn't come from a world. */
  from?: RegionId
  /** The trainer it came from in a trade (docs/23 §1.4), when it arrived above the region's best level. */
  tradedBy?: string
  /** Bought at the Friend Market (docs/60): it waits in its species' region until one there reaches its level. */
  market?: true
  /** A live event's reward (docs/71 §5: a Type Rush's gauge, a Community Boss's gauge): it waits the same way. */
  reward?: true
}

/** A shiny mythical won in a small world, waiting for its home region to be started. */
export interface WorldCatch {
  dex: number
  level: number
  shiny: boolean
  /** The world it was won in. */
  worldId: string
}

/** A raid catch waiting for its area: it joins that area's region's Box once the area is completed. */
export interface RaidLock {
  dex: number
  shiny: boolean
  areaId: string
  /** The UTC day it was caught. */
  day: string
}

/** The day's raid: the UTC day, the species and whether it's shiny, the area it's fought in front of. */
export interface TodayRaid {
  day: string
  dex: number
  shiny: boolean
  areaId: string
  caught: boolean
  tries: number
}

/** Where a player stands in one region's Elite Rebattle. */
export interface RebattleProgress {
  /** Tiers cleared (0–3). */
  done: number
  /** The next trainer of the current tier's gauntlet (0 = its first). */
  step: number
  /** The K.O.s already paid: `tier:trainerId:index` (each Pokémon pays once per tier). */
  paid: string[]
}

/**
 * Everything a region owns. The live region's copy is the top level of `SaveData` — so no engine or screen code
 * needs to know regions exist — and the others sit parked in `SaveData.parked`.
 */
export interface RegionSave {
  gold: number
  pokedex: number[]
  box: PokemonInstance[]
  team: string[]
  inventory: Record<string, number>
  comboLevels: Record<ComboKey, number>
  dieLevels: Record<PokeType, number>
  currentAreaId: string
  areaProgress: Record<string, AreaProgress>
  boughtUnique?: string[]
}

export interface DayCareResident {
  inst: PokemonInstance
  /** When it was dropped off (ms): XP accrues from here, in real time. */
  since: number
  /** The region it was left from: taking it back puts it in that region's Box (regions never pool). */
  region: RegionId
}

/**
 * A friend's Pokémon visiting: a snapshot of one sitting in their Day Care (docs/15, Phase 4). The save never holds
 * the friend's instance and never writes to their save; it stays theirs.
 */
export interface DayCareGuest {
  /** The friend's user id. */
  owner: string
  /** For "Lea's", as it was when invited. */
  ownerName: string
  ownerAvatar: string
  /** The friend's instance id, to check it is still there. */
  inst: string
  dex: number
  /** Its level when last refreshed. */
  level: number
  shiny?: boolean
  addedAt: number
}

/** One step of the friendship streak (docs/60): from its first day on, each new day of the streak pays `coins`. */
export interface FriendshipTier {
  from: number
  coins: number
}

/** A Friend Market item: its price in Heart Scales and how many a player can buy a week. */
export interface FriendMarketItem {
  key: string
  price: number
  limit: number
}

/** Friend Battles' numbers (docs/65), every time in seconds. */
export interface FriendBattlesConfig {
  access: EventAccess
  /** A challenge waits this long for its answer. */
  expiry: number
  /** A draft pick, the team's order, a turn. */
  pick: number
  order: number
  turn: number
  /** A player not seen this long during a match loses it. */
  grace: number
  /** The Bonus Shield: the % of the first attack's damage the first picker's team takes. */
  shield: number
  classic: boolean
  draft: boolean
  /**
   * Battle tickets (docs/65 §15): `ticketDaily` given at each UTC midnight while a player holds fewer than `ticketCap`
   * (never past it); the Friend Market sells them at `ticketPrice` Heart Scales, `ticketWeekly` a week (bought ones can
   * go past the cap). A fight costs each player one, taken as it starts.
   */
  ticketDaily: number
  ticketCap: number
  ticketPrice: number
  ticketWeekly: number
  /** Lv.100 battles offered beside Lv.50 (docs/65 §16). */
  lv100: boolean
  /** After a switch, the side's own turns that go by before it may switch again (docs/65 §18). 0 = no cooldown. */
  switchCooldown: number
}

export interface FriendshipConfig {
  access: EventAccess
  tiers: FriendshipTier[]
  dailyCap: number
  market: FriendMarketItem[]
  /** The shiny of the week: its price, its level and the pool it turns through, a species a week. */
  shiny: { price: number; level: number; pool: number[] }
  /**
   * The Friend Ball's hidden-talent boost by the player's best live streak, one per tier (the first also below it):
   * ×1, ×2, ×3, ×4, ×5. Read by the game only (the catch is the game's).
   */
  ballBoost: number[]
}

/** Friendship in a save (docs/60): the rules read, purchases put away, Eggs to tell the server about. */
export interface FriendshipSave {
  rulesSeen?: boolean
  /** The last market purchases put in the save (their ids): one handed back twice is applied once. */
  applied?: string[]
  /** Friends (user ids) whose Pokémon helped make an Egg, not told to the server yet. */
  eggs?: string[]
}

/** One parent of an Egg, for "Eevee and Ditto (Noor) left it": the species, and whose it is when it's a visitor. */
export interface EggParent {
  dex: number
  /** The friend's name, for a guest. */
  owner?: string
  /** The friend's user id, for a guest: the Egg keeps the friendship streak going (docs/60). */
  ownerId?: string
}

/** What an Egg holds once it has hatched, before it reaches a Box: its species, and the shiny and talent rolls. */
export interface Hatchling {
  dex: number
  shiny?: true
  talent?: true
}

export interface DayCareState {
  residents: DayCareResident[]
  /** Friends' Pokémon visiting, at most `friendSlots`, no empty entries (the UI draws the free slots). */
  guests: DayCareGuest[]
  /** The gift Egg (the first one) has been hatched. */
  eggClaimed: boolean
  /** The player has been to the Day Care screen (the unlock tutorial sends them there once). */
  visited?: boolean
  /** When the last Egg-group check ran (ms). */
  breedAt?: number
  /** When the last Ditto check ran (ms). */
  dittoAt?: number
  /**
   * The Egg waiting to hatch: one at a time. `gift` is the free first one. `hatchling` is what it holds, rolled the
   * first time it hatches and kept until the player picks its Box, so closing the game mid-hatch rolls nothing again.
   */
  egg?: { at: number; parents?: [EggParent, EggParent]; gift?: true; hatchling?: Hatchling }
}

export type PlayerCharacter = 'red' | 'green'
export interface PlayerProfile {
  name: string
  character: PlayerCharacter
  /** The look on the leaderboard and in Versus (src/lib/avatars). Absent: the character. */
  avatar?: string
}

/** The raw bundle — exactly the shape of src/data/*.json (camelCase DB rows). */
export interface BundleRaw {
  pokemon: Species[]
  typeChart: TypeChartRow[]
  diceTypes: DiceTypeDef[]
  areas: Area[]
  trainers: Trainer[]
  upgrades: { combos: ComboUpgradeRow[]; dice: DieUpgradeRow[] }
  items: ItemDef[]
  config: Record<string, unknown>
  /** Absent in bundles from before the second region: everything is then Kanto. */
  regions?: Region[]
  /** Static canon, not content: src/config/bundle.ts adds it (src/data/egg-groups.json), the database never has it. */
  eggGroups?: Record<string, EggGroupEntry>
  /**
   * Each family's hidden talent, the game's own pick (docs/51: src/data/talents.json, `pnpm talents`), added like the
   * Egg groups; the admin's picks (game_config `hiddenTalents.families`) go over it.
   */
  talentFamilies?: Record<string, string>
}

/**
 * A species' breeding data, from Pokémon Showdown (`pnpm egg-groups`): its Egg groups as Showdown names them ("Water
 * 1", "Undiscovered"…), its gender when fixed (M, F or N for genderless), and `l: 1` for legendaries and mythicals.
 */
export interface EggGroupEntry {
  g: string[]
  s?: 'M' | 'F' | 'N'
  l?: 1
}

export type RegionId = string

/**
 * A region is a self-contained run of the game: its own chain of areas, its own starters, its own Pokédex page and
 * leaderboard. The player keeps only their character when they move on.
 */
export interface Region {
  id: RegionId
  name: string
  orderIndex: number
  /** The National Dex span this region's Pokédex page shows, inclusive. */
  dexRange: [number, number]
  starters: number[]
  starterLevel: number
  /** Clearing this area (every gym and round done) is "the league is done": it offers the next region. */
  leagueAreaId: string
  /** The region this one's league unlocks; null for the last. */
  nextRegion: RegionId | null
  /** Off = invisible everywhere: no prompt, no switcher chip, no Pokédex page, no board. Kanto is always on. */
  enabled: boolean
}

/** Compiled, lookup-friendly form every engine function receives. */
export interface GameData {
  species: Record<number, Species>
  speciesList: Species[]
  diceTypes: Record<DieType, DiceTypeDef>
  /** key `${attacking}>${defending}`, absent = 1 */
  typeChart: Record<string, number>
  comboUpgrades: Record<ComboKey, ComboUpgradeRow[]>
  dieUpgrades: Record<PokeType, DieUpgradeRow[]>
  items: Record<string, ItemDef>
  areas: Area[]
  trainers: Record<string, Trainer>
  config: GameConfig
  /** Every region, in order. Always at least Kanto. */
  regions: Region[]
  /** Breeding data by dex (engine/daycare.ts): empty when a bundle came without it, and then nothing pairs. */
  eggGroups: Record<number, EggGroupEntry>
  /** Family (its lowest dex) → its hidden talent, the game's own pick (docs/51). */
  talentFamilies: Record<string, string>
  /**
   * The Rotom Room as its content says it, all five weeks (docs/73): the store shows the player this week's in `areas`
   * (`withRotomWeek`), and this keeps the whole room to start from again. Absent until then.
   */
  rotomRoomBase?: Area
  /** Who's playing, set by the store: the admin sees the events switched on for the admin only. Absent = a player. */
  /**
   * Who's playing: the admin (signed in), a beta tester (docs/65 §3: the server's list, read by friend_status), and the
   * Extreme save's race (docs/48: its online features off).
   */
  viewer?: { admin: boolean; beta?: boolean; race?: boolean }
}
