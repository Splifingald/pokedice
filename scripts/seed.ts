/**
 * pnpm seed — compares what this generator would produce (PokeAPI + content.ts, Kanto only) against the committed
 * bundle in src/data, and reports the difference. It writes nothing.
 *
 * It used to *be* the bundle: fetch the 151, lay out Kanto, write src/data/*.json and supabase/seed.sql. The bundle
 * has since moved on — decks and loot retuned in the admin, items added, and Johto and Hoenn seeded on top by
 * `seed-regions` — so a plain re-run would have rolled all of that back. Writing is now behind `--force`.
 *
 * Its exported helpers (dice maths, `buildAreasAndTrainers`, `buildSql`) are still the real thing, and are what
 * `scripts/seed-regions.ts` builds the later regions with.
 *
 * Idempotent and re-runnable: every PokeAPI response is cached in scripts/.cache/, every random choice is seeded,
 * and every generated UUID is derived from a stable name. It never touches a live database.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { TYPE_COLORS } from '../src/theme/colors'
import { DEFAULT_CONFIG } from '../src/engine/defaults'
import { LEAGUE_II } from '../src/engine/rebattle'
import { createRng } from '../src/engine/rng'
import {
  COMBO_KEYS,
  DIE_TYPES,
  POKE_TYPES,
  type Area,
  type BattleBackground,
  type ComboKey,
  type ComboUpgradeRow,
  type DiceEntry,
  type DiceTypeDef,
  type DieType,
  type DieUpgradeRow,
  type Evolution,
  type Face,
  type ItemDef,
  type Milestone,
  type PokeType,
  type Region,
  type Species,
  type StatusKind,
  type Trainer,
  type TypeChartRow,
} from '../src/engine/types'
import { AREAS, LEGENDARIES, lootPlanFor, RARE_IN_CATCH_ALL, STARTERS, type AreaPlan, type Mon } from './content'
import { trainerSprite, type SpriteRegion } from './trainer-sprites'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CACHE_DIR = path.join(ROOT, 'scripts', '.cache')
const DATA_DIR = path.join(ROOT, 'src', 'data')
const SQL_FILE = path.join(ROOT, 'supabase', 'seed.sql')
const API = 'https://pokeapi.co/api/v2'
const SPRITE = (dex: number) => `/pokemon/${String(dex).padStart(3, '0')}_front.png`
const ITEM_SPRITE = (key: string) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${key}.png`
const KANTO = 151

/** Battle scene per area: grass on routes and forests, sea on sea routes, water on lakes, rock in caves, default indoors. */
const AREA_BACKGROUNDS: Record<string, BattleBackground> = {
  'Route 1': 'grass',
  'Routes 22 & 2': 'grass',
  'Viridian Forest': 'grass',
  'Route 3': 'grass',
  'Mt. Moon': 'rock',
  'Route 4 & Nugget Bridge': 'grass',
  'Routes 5 & 6': 'grass',
  "Diglett's Cave & Route 11": 'rock',
  'Routes 9 & 10': 'grass',
  'Rock Tunnel': 'rock',
  'Routes 7 & 8': 'grass',
  'Pokémon Tower': 'default',
  'Routes 12–15': 'grass',
  'Cycling Road': 'grass',
  'Safari Zone': 'grass',
  'Silph Co.': 'default',
  'Sea Routes 19 & 20': 'sea',
  'Seafoam Islands': 'water',
  'Pokémon Mansion': 'default',
  'Route 21': 'sea',
  'Victory Road': 'rock',
  'Indigo Plateau': 'default',
  'Victory Road II': 'rock',
  'Indigo Plateau II': 'default',
  'Power Plant': 'default',
  'Cerulean Cave': 'rock',
  'Faraway Island': 'grass',
}

// ---------------------------------------------------------------- PokeAPI access (cached)

interface ApiPokemon {
  id: number
  types: { slot: number; type: { name: string } }[]
  stats: { base_stat: number; stat: { name: string } }[]
}
interface ApiSpecies {
  id: number
  capture_rate: number
  names: { name: string; language: { name: string } }[]
  evolution_chain: { url: string }
}
interface ApiEvoDetail {
  min_level: number | null
  trigger: { name: string }
  item: { name: string } | null
}
interface ApiChainLink {
  species: { name: string; url: string }
  evolution_details: ApiEvoDetail[]
  evolves_to: ApiChainLink[]
}
interface ApiChain {
  id: number
  chain: ApiChainLink
}
interface ApiType {
  name: string
  damage_relations: {
    double_damage_to: { name: string }[]
    half_damage_to: { name: string }[]
    no_damage_to: { name: string }[]
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * pokeapi.co refuses connections from CI and from a sandboxed checkout, so nothing is fetched from it directly.
 * PokeAPI publishes the identical JSON as a static export — one `index.json` per endpoint — and that is what we read.
 * URLs stay in `${API}/…` form because the API's own responses cross-reference each other that way, and the cache key
 * is still derived from the API-relative path, so a cache filled by `seed-regions` is a cache this script hits too.
 */
const MIRROR = 'https://raw.githubusercontent.com/PokeAPI/api-data/master/data/api/v2'
const mirrorUrl = (url: string) => {
  // Cross-references come back absolute from the live API and root-relative from the static export; accept both.
  const pathname = url.startsWith('/') ? url : new URL(url).pathname
  return `${MIRROR}${pathname.replace(/^\/api\/v2/, '').replace(/\/$/, '')}/index.json`
}

async function getJson<T>(url: string): Promise<T> {
  const key =
    url
      .replace(API, '')
      .replace(/^\/api\/v2/, '')
      .replace(/[^a-z0-9]+/gi, '_')
      .replace(/^_|_$/g, '') + '.json'
  const file = path.join(CACHE_DIR, key)
  if (existsSync(file)) return JSON.parse(await readFile(file, 'utf8')) as T
  let lastErr: unknown
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const res = await fetch(mirrorUrl(url))
      if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`)
      const json = (await res.json()) as T
      await writeFile(file, JSON.stringify(json))
      return json
    } catch (err) {
      lastErr = err
      await sleep(400 * 2 ** attempt)
    }
  }
  throw lastErr
}

async function mapPool<T, R>(items: T[], concurrency: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length)
  let cursor = 0
  const workers = Array.from({ length: concurrency }, async () => {
    while (cursor < items.length) {
      const i = cursor++
      out[i] = await fn(items[i]!)
    }
  })
  await Promise.all(workers)
  return out
}

const dexFromUrl = (url: string) => Number(url.replace(/\/$/, '').split('/').pop())

// ---------------------------------------------------------------- rules (02-DATA-MODEL §3)

export function hpAtLevel(baseStat: number, level: number): number {
  return Math.floor(((2 * baseStat + 31) * level) / 100) + level + 10
}

/** Gen-1 capture rate (3–255) → catch value for the catch die (d6 + ball): 1 always … 9 legendary. */
export function catchValueFromRate(rate: number): number {
  if (rate >= 255) return 1
  if (rate >= 190) return 2
  if (rate >= 120) return 3
  if (rate >= 75) return 4
  if (rate >= 45) return 5
  if (rate >= 30) return 6
  if (rate >= 20) return 7
  if (rate >= 10) return 8
  return 9
}

export function diceCountFromBst(bst: number): number {
  if (bst < 330) return 2
  if (bst < 430) return 3
  if (bst < 500) return 4
  if (bst < 570) return 5
  return 6
}

export function composeDice(diceCount: number, type1: PokeType, type2: PokeType | null): DiceEntry[] {
  const baseCount = Math.max(1, Math.ceil(diceCount / 3))
  const typedCount = diceCount - baseCount
  let type1Count = typedCount
  let type2Count = 0
  if (type2 && typedCount >= 2) {
    type2Count = Math.max(1, Math.floor(typedCount / 3))
    type1Count = typedCount - type2Count
  }
  const dice: DiceEntry[] = []
  if (type1Count > 0) dice.push({ type: type1, count: type1Count })
  if (type2 && type2Count > 0) dice.push({ type: type2, count: type2Count })
  dice.push({ type: 'base', count: baseCount })
  return dice
}

// ---------------------------------------------------------------- dice schedule (v1.8)
// A Pokémon's dice grow with its evolution stage and level; every new die comes with a reroll.

/** Caterpie and Weedle: their lines gain dice by evolving. */
export const BUG_LINES = new Set([10, 11, 12, 13, 14, 15])

/** Per-family choices (v1.8): Dragonair grows while it waits for Lv.55, Magikarp stays at 1 die, revived fossils start
 * stronger, Mew grows into its 5th die. */
const FAMILY_PLANS: Record<number, DicePlan> = {
  129: { start: 1, adds: [] }, // Magikarp
  132: { start: 2, adds: [] }, // Ditto: copies its opponent's dice in battle, never gains its own
  138: { start: 2, adds: [] }, // Omanyte
  140: { start: 2, adds: [] }, // Kabuto
  142: { start: 4, adds: [50] }, // Aerodactyl
  148: { start: 3, adds: [40] }, // Dragonair
  151: { start: 4, adds: [40] }, // Mew
}

/** The dice of an n-dice set: 1 = the main type, then the usual mix (base, second type, base, main type…). */
export function diceForCount(n: number, type1: PokeType, type2: PokeType | null): DieType[] {
  if (n <= 1) return [type1]
  return composeDice(n, type1, type2).flatMap((d) => Array.from({ length: d.count }, () => d.type))
}

/** Level a first-stage Pokémon gets its 2nd die: 5, later for weak ones (Rattata, Pidgey, Magikarp…). */
export function secondDieLevel(bst: number): number {
  return bst < 260 ? 8 : bst < 280 ? 7 : bst < 300 ? 6 : 5
}

export interface DicePlan {
  /** Dice on arrival (hatched, caught at any level, or right after evolving). */
  start: number
  /** Levels at which one more die comes, in order. */
  adds: number[]
}

/**
 * How many dice a species has and when it gains more.
 * - first stage of a line: 1 die, a 2nd at Lv.5 (weak ones later); more only by evolving
 * - middle of a 3-stage line: 3 dice on evolving
 * - final of a 3-stage line: 4 dice on evolving, a 5th at Lv.50
 * - Caterpie / Weedle lines: 1 → 2 → 3 by evolving, a 4th at Lv.36, no 5th
 * - final of a 2-stage line: 3 dice, a 4th at Lv.36, a 5th at Lv.50 when strong (BST ≥ 450)
 * - single-stage Pokémon: 1 die, then Lv.5 (weak ones later) / 20 / 36 / 50 when strong; weak ones stop at 3 (Lv.20)
 * - legendaries: 5 dice
 * - FAMILY_PLANS overrides: Magikarp, Ditto, fossils, Dragonair, Mew
 */
export function dicePlan(dex: number, stage: number, lineLength: number, bst: number, legendary: boolean): DicePlan {
  const strong = bst >= 450
  const family = FAMILY_PLANS[dex]
  if (family) return { start: family.start, adds: [...family.adds] }
  if (legendary) return { start: 5, adds: [] }
  if (BUG_LINES.has(dex)) return stage === 1 ? { start: 1, adds: [] } : stage === 2 ? { start: 2, adds: [] } : { start: 3, adds: [36] }
  const second = secondDieLevel(bst)
  // Non-evolvers: strong ones reach 5 dice by Lv.50, weaker ones (Onix, Ditto, Porygon…) stop at 3.
  if (lineLength === 1) return { start: 1, adds: strong ? [second, 20, 36, 50] : [second, 20] }
  if (stage === 1) return { start: 1, adds: [second] }
  if (lineLength >= 3 && stage === 2) return { start: 3, adds: [] }
  if (lineLength >= 3) return { start: 4, adds: [50] }
  return { start: 3, adds: [36, ...(strong ? [50] : [])] }
}

const groupDice = (dice: DieType[]): DiceEntry[] => {
  const out: DiceEntry[] = []
  for (const t of dice) {
    const e = out.find((d) => d.type === t)
    if (e) e.count += 1
    else out.push({ type: t, count: 1 })
  }
  return out
}

/** The one die `after` has that `before` doesn't. */
const addedDie = (before: DieType[], after: DieType[]): DieType => {
  const left = [...before]
  for (const t of after) {
    const i = left.indexOf(t)
    if (i < 0) return t
    left.splice(i, 1)
  }
  return after[after.length - 1]!
}

export function diceSchedule(
  s: Pick<Species, 'type1' | 'type2' | 'evolutions'>,
  plan: DicePlan,
): Pick<Species, 'dice' | 'rerolls' | 'milestones'> {
  const milestones: Milestone[] = []
  plan.adds.forEach((level, i) => {
    const dieType = addedDie(diceForCount(plan.start + i, s.type1, s.type2), diceForCount(plan.start + i + 1, s.type1, s.type2))
    milestones.push({ level, effect: 'ADD_DIE', dieType }, { level, effect: 'ADD_REROLL', amount: 1 })
  })
  const byLevel = s.evolutions.flatMap((e) => (e.level != null ? [e.level] : []))
  if (byLevel.length) milestones.push({ level: Math.min(...byLevel), effect: 'EVOLVE' })
  return { dice: groupDice(diceForCount(plan.start, s.type1, s.type2)), rerolls: plan.start, milestones }
}

/** Apply the dice schedule to every species (stages come from the evolution graph). */
export function applyDiceSchedule(list: Species[], bstOf: (dex: number) => number): Species[] {
  const parent = new Map<number, number>()
  for (const s of list) for (const e of s.evolutions) parent.set(e.toDex, s.dex)
  const byDex = new Map(list.map((s) => [s.dex, s]))
  const stageOf = (dex: number): number => (parent.has(dex) ? 1 + stageOf(parent.get(dex)!) : 1)
  const rootOf = (dex: number): number => (parent.has(dex) ? rootOf(parent.get(dex)!) : dex)
  const depth = (dex: number): number => 1 + Math.max(0, ...(byDex.get(dex)?.evolutions ?? []).map((e) => depth(e.toDex)))
  const legendary = new Set<number>(LEGENDARIES)
  return list.map((s) => ({
    ...s,
    ...diceSchedule(s, dicePlan(s.dex, stageOf(s.dex), depth(rootOf(s.dex)), bstOf(s.dex), legendary.has(s.dex))),
  }))
}

function evolutionLevel(details: ApiEvoDetail[]): { level: number; note: string } {
  const byLevel = details.find((d) => d.trigger.name === 'level-up' && d.min_level)
  if (byLevel?.min_level) return { level: byLevel.min_level, note: '' }
  const byItem = details.find((d) => d.trigger.name === 'use-item')
  if (byItem) return { level: 28, note: `${byItem.item?.name ?? 'stone'} → assigned Lv.28` }
  const byTrade = details.find((d) => d.trigger.name === 'trade')
  if (byTrade) return { level: 34, note: 'trade → assigned Lv.34' }
  return { level: 30, note: 'happiness/other → assigned Lv.30' }
}

// ---------------------------------------------------------------- dice faces (01-GAME-SPEC §3.1)

const N = (value: number): Face => ({ kind: 'number', value })
const S = (status: StatusKind, value: number): Face => ({ kind: 'status', status, value })
const nums = (...v: number[]) => v.map(N)

const FACES: Record<DieType, Face[]> = {
  base: nums(1, 2, 3, 4, 5, 6),
  normal: nums(1, 2, 3, 4, 5, 6),
  water: nums(2, 3, 3, 4, 4, 5),
  fire: [S('burn', 1), ...nums(2, 3, 4, 5, 6)],
  grass: [...nums(1, 2), S('heal', 3), ...nums(4, 5, 6)],
  ice: [S('frozen', 1), ...nums(2, 3, 4, 5, 6)],
  electric: [...nums(1, 2, 3), S('paralyze', 4), ...nums(5, 6)],
  bug: nums(1, 1, 1, 4, 4, 4),
  ghost: nums(0, 0, 3, 5, 6, 7),
  psychic: [...nums(1, 2, 3, 4, 5), S('confuse', 2)],
  dark: nums(1, 1, 3, 4, 5, 7),
  fairy: nums(0, 2, 2, 4, 4, 6),
  steel: nums(3, 3, 3, 4, 4, 4),
  rock: nums(2, 2, 2, 4, 5, 6),
  ground: nums(0, 1, 1, 4, 4, 8),
  fighting: nums(2, 3, 4, 5, 6, 7),
  flying: nums(1, 2, 3, 4, 4, 7),
  poison: [S('poison', 1), ...nums(2, 3, 4, 5, 6)],
  dragon: nums(2, 3, 4, 5, 6, 8),
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

const DIE_DESCRIPTIONS: Record<DieType, string> = {
  base: 'Plain 1 to 6',
  normal: 'Steady 1 to 6',
  fire: 'Stacking burn',
  water: 'Reliable, no 1s or 6s',
  electric: 'Chance to paralyze',
  grass: 'Chance to heal',
  ice: 'Chance to freeze',
  fighting: 'Hard hitter, 2 to 7',
  poison: 'Chance to poison',
  ground: 'All or nothing',
  flying: 'Chance of a big 7',
  psychic: 'Chance to confuse',
  bug: 'Only 1s and 4s',
  rock: 'Low but sturdy',
  ghost: 'Blanks or big hits',
  dragon: 'Strong, up to 8',
  dark: 'Risky, up to 7',
  steel: 'Always 3 or 4',
  fairy: 'Even numbers only',
}

function buildDiceTypes(): DiceTypeDef[] {
  return DIE_TYPES.map((type, i) => ({
    type,
    label: cap(type),
    color: TYPE_COLORS[type],
    faces: FACES[type],
    description: DIE_DESCRIPTIONS[type],
    upgradeable: type !== 'base',
    countsForMajority: type !== 'base',
    sortOrder: i,
  }))
}

// ---------------------------------------------------------------- upgrades (01-GAME-SPEC §5.2)

const COMBO_TABLE: Record<ComboKey, { l1: number; per: number; base: number }> = {
  pair: { l1: 2, per: 1, base: 5 },
  two_pair: { l1: 5, per: 1, base: 12 },
  three_kind: { l1: 6, per: 2, base: 15 },
  small_straight: { l1: 8, per: 2, base: 20 },
  full_house: { l1: 10, per: 3, base: 25 },
  four_kind: { l1: 14, per: 3, base: 35 },
  full_straight: { l1: 18, per: 4, base: 45 },
  five_kind: { l1: 25, per: 5, base: 60 },
}
const DIE_BONUS = [0, 1, 2, 3, 4, 6, 8, 10, 12, 15]
const GROWTH = 1.55

function buildUpgrades(): { combos: ComboUpgradeRow[]; dice: DieUpgradeRow[] } {
  const combos: ComboUpgradeRow[] = []
  for (const comboKey of COMBO_KEYS) {
    const t = COMBO_TABLE[comboKey]
    for (let level = 1; level <= 10; level++) {
      combos.push({
        comboKey,
        level,
        bonus: t.l1 + t.per * (level - 1),
        cost: level === 1 ? 0 : Math.round(t.base * GROWTH ** (level - 2)),
      })
    }
  }
  const dice: DieUpgradeRow[] = []
  for (const dieType of POKE_TYPES) {
    for (let level = 1; level <= 10; level++) {
      dice.push({
        dieType,
        level,
        bonus: DIE_BONUS[level - 1]!,
        cost: level === 1 ? 0 : Math.round(10 * GROWTH ** (level - 2)),
      })
    }
  }
  return { combos, dice }
}

// The classic items, by their English names. `shopBadges`: the Poké Mart stocks it once you hold that many badges.
const item = (key: string, name: string, description: string, price: number, effect: ItemDef['effect'], shopBadges: number | null): ItemDef => ({
  key,
  name,
  description,
  spriteUrl: ITEM_SPRITE(key),
  price,
  effect,
  inShop: shopBadges != null,
  shopBadges: shopBadges ?? 0,
})

const ITEMS: ItemDef[] = [
  item('potion', 'Potion', 'Restores 20 HP to one Pokémon.', 15, { kind: 'heal', amount: 20 }, 0),
  item('super-potion', 'Super Potion', 'Restores 50 HP to one Pokémon.', 35, { kind: 'heal', amount: 50 }, 1),
  item('hyper-potion', 'Hyper Potion', 'Restores 120 HP to one Pokémon.', 80, { kind: 'heal', amount: 120 }, 4),
  item('revive', 'Revive', 'Revives a fainted Pokémon with half its max HP. In battle or from the Team screen.', 200, { kind: 'revive', percent: 50 }, 6),
  item('max-revive', 'Max Revive', 'Revives a fainted Pokémon with all its HP. In battle or from the Team screen.', 350, { kind: 'revive', percent: 100 }, 8),
  item('antidote', 'Antidote', 'Cures a poisoned Pokémon. In battle.', 10, { kind: 'cure', statuses: ['poison'] }, 0),
  item('paralyze-heal', 'Paralyze Heal', 'Cures paralysis — the Pokémon can act this very turn. In battle.', 12, { kind: 'cure', statuses: ['paralyze'] }, 0),
  item('burn-heal', 'Burn Heal', 'Cures a burn. In battle.', 12, { kind: 'cure', statuses: ['burn'] }, 1),
  item('ice-heal', 'Ice Heal', 'Thaws a frozen Pokémon — it can act this very turn. In battle.', 12, { kind: 'cure', statuses: ['frozen'] }, 2),
  item('ether', 'Ether', 'Gives the Pokémon in battle one reroll back (up to its maximum).', 40, { kind: 'rerolls', amount: 1 }, 3),
  item('max-ether', 'Max Ether', 'Gives the Pokémon in battle three rerolls back (up to its maximum).', 100, { kind: 'rerolls', amount: 3 }, 6),
  item('rare-candy', 'Rare Candy', 'Raises a Pokémon by one level. Use it from the Team screen.', 300, { kind: 'level', amount: 1 }, null),
  item('poke-ball', 'Poké Ball', 'Adds 1 to the catch die.', 20, { kind: 'ball', bonus: 1 }, 0),
  item('great-ball', 'Great Ball', 'A good ball: adds 2 to the catch die.', 50, { kind: 'ball', bonus: 2 }, 2),
  item('ultra-ball', 'Ultra Ball', 'A high-performance ball: adds 3 to the catch die.', 100, { kind: 'ball', bonus: 3 }, 4),
  item('master-ball', 'Master Ball', 'The best ball there is. It never misses.', 1000, { kind: 'ball', bonus: 9 }, null),
]

// ---------------------------------------------------------------- deterministic UUIDs

export function stableUuid(name: string): string {
  const h = createHash('sha1').update(`pokedice:${name}`).digest('hex')
  const variant = ((parseInt(h.slice(16, 18), 16) & 0x3f) | 0x80).toString(16)
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${variant}${h.slice(18, 20)}-${h.slice(20, 32)}`
}

// ---------------------------------------------------------------- main

async function fetchSpecies(): Promise<Species[]> {
  const dexes = Array.from({ length: KANTO }, (_, i) => i + 1)
  console.log('· fetching 151 pokemon + species…')
  const mons = await mapPool(dexes, 8, (d) => getJson<ApiPokemon>(`${API}/pokemon/${d}`))
  const species = await mapPool(dexes, 8, (d) => getJson<ApiSpecies>(`${API}/pokemon-species/${d}`))

  const chainUrls = [...new Set(species.map((s) => s.evolution_chain.url))]
  console.log(`· fetching ${chainUrls.length} evolution chains…`)
  const chains = await mapPool(chainUrls, 8, (u) => getJson<ApiChain>(u))

  const evolutions = new Map<number, Evolution[]>()
  const evoNotes = new Map<number, string[]>()
  const walk = (link: ApiChainLink) => {
    const from = dexFromUrl(link.species.url)
    for (const child of link.evolves_to) {
      const to = dexFromUrl(child.species.url)
      if (from <= KANTO && to <= KANTO) {
        const { level, note } = evolutionLevel(child.evolution_details)
        const list = evolutions.get(from) ?? []
        list.push({ toDex: to, level })
        evolutions.set(from, list)
        if (note) evoNotes.set(from, [...(evoNotes.get(from) ?? []), `→ #${to}: ${note}`])
      }
      walk(child)
    }
  }
  chains.forEach((c) => walk(c.chain))

  const bstOf = new Map<number, number>()
  const list = mons.map((mon, i) => {
    const sp = species[i]!
    const dex = mon.id
    const types = [...mon.types].sort((a, b) => a.slot - b.slot).map((t) => t.type.name as PokeType)
    const stat = (name: string) => mon.stats.find((s) => s.stat.name === name)?.base_stat ?? 0
    const bst = mon.stats.reduce((sum, s) => sum + s.base_stat, 0)
    bstOf.set(mon.id, bst)
    const hpStat = stat('hp')
    const type1 = types[0]!
    const type2 = types[1] ?? null
    const diceCount = diceCountFromBst(bst)
    const evos = evolutions.get(dex) ?? []
    const name = sp.names.find((n) => n.language.name === 'en')?.name ?? `#${dex}`
    const notes = [`BST ${bst}`, ...(evoNotes.get(dex) ?? [])].join(' · ')
    return {
      dex,
      name,
      type1,
      type2,
      baseHp: hpAtLevel(hpStat, 1),
      maxHp: hpAtLevel(hpStat, 100),
      speed: stat('speed'), // the real base Speed stat; battles add the level (docs/50)
      spriteUrl: SPRITE(dex),
      dice: composeDice(diceCount, type1, type2),
      rerolls: diceCount,
      catchValue: catchValueFromRate(sp.capture_rate),
      evolutions: evos,
      milestones: [],
      notes,
    } satisfies Species
  })
  // Dice, rerolls and milestones follow the evolution stage (see dicePlan).
  return applyDiceSchedule(list, (dex) => bstOf.get(dex) ?? 0)
}

async function fetchTypeChart(): Promise<TypeChartRow[]> {
  console.log('· fetching 18 types…')
  // The static export indexes resources by id, not by name, so resolve the names through the endpoint's own index.
  const index = await getJson<{ results: { name: string; url: string }[] }>(`${API}/type`)
  const urlOf = new Map(index.results.map((r) => [r.name, r.url]))
  const types = await mapPool([...POKE_TYPES], 6, (t) => {
    const url = urlOf.get(t)
    if (!url) throw new Error(`no such type: ${t}`)
    return getJson<ApiType>(url)
  })
  const valid = new Set<string>(POKE_TYPES)
  const rows: TypeChartRow[] = []
  for (const t of types) {
    const add = (list: { name: string }[], multiplier: number) => {
      for (const d of list) {
        if (valid.has(d.name))
          rows.push({ attacking: t.name as PokeType, defending: d.name as PokeType, multiplier })
      }
    }
    add(t.damage_relations.double_damage_to, 2)
    add(t.damage_relations.half_damage_to, 0.5)
    add(t.damage_relations.no_damage_to, 0)
  }
  rows.sort((a, b) => a.attacking.localeCompare(b.attacking) || a.defending.localeCompare(b.defending))
  return rows
}

/** What changes from one region to the next; everything omitted is Kanto's. */
export interface BuildOptions {
  /** The area plans to build. Defaults to Kanto's. */
  plans?: AreaPlan[]
  /** Stamped on every area built here. */
  regionId?: string
  /** This region's starters, kept out of every hand-written wild pool and every trainer team. */
  starters?: number[]
  /** Which species the catch-all ('ALL') pool may draw from; defaults to every non-legendary. */
  catchAll?: (dex: number) => boolean
  /** Sprite set for this region's trainers. */
  spriteRegion?: SpriteRegion
  /** Battle scene by area name; falls back to Kanto's table, then 'default'. */
  backgrounds?: Record<string, BattleBackground>
  /** Item keys loot may name. Defaults to this script's ITEMS, which the committed bundle has since grown past. */
  itemKeys?: Set<string>
}

export function buildAreasAndTrainers(pokemon: Species[], opts: BuildOptions = {}): { areas: Area[]; trainers: Trainer[] } {
  const plans = opts.plans ?? AREAS
  const regionId = opts.regionId ?? 'kanto'
  const spriteRegion = opts.spriteRegion ?? 'kanto'
  const backgrounds = opts.backgrounds ?? AREA_BACKGROUNDS
  const rng = createRng(20260913)
  const byDex = new Map(pokemon.map((p) => [p.dex, p]))
  const legendaries = new Set(LEGENDARIES)
  const starters = new Set(opts.starters ?? STARTERS)
  const areas: Area[] = []
  const trainers: Trainer[] = []

  for (const plan of plans) {
    const areaId = stableUuid(`area:${plan.key}`)
    // The catch-all pool (Cerulean Cave) includes the starters so 151/151 is reachable; hand-written pools don't.
    const wildRows =
      plan.wild === 'ALL'
        ? pokemon
            .filter((p) => !legendaries.has(p.dex) && (opts.catchAll?.(p.dex) ?? true))
            .map((p) => [p.dex, RARE_IN_CATCH_ALL.has(p.dex) || starters.has(p.dex) ? 3 : 10, plan.minLevel, plan.maxLevel] as const)
        : plan.wild
    // Pool ids are derived from `wild:<area>:<dex>`, so the same species twice in one pool collides on one id — a
    // duplicate primary key the database would reject and the admin would show as permanently unsaved.
    const dexSeen = new Set<number>()
    for (const [dex] of wildRows) {
      if (dexSeen.has(dex)) throw new Error(`${plan.name}: #${dex} is in the wild pool twice`)
      dexSeen.add(dex)
      if (legendaries.has(dex)) throw new Error(`${plan.name}: #${dex} is a legendary`)
      if (plan.wild !== 'ALL' && starters.has(dex)) throw new Error(`${plan.name}: #${dex} is a starter`)
      if (!byDex.has(dex)) throw new Error(`${plan.name}: unknown dex #${dex}`)
    }
    const wildPool = wildRows.map(([dex, weight, minLevel, maxLevel]) => ({
      id: stableUuid(`wild:${plan.key}:${dex}`),
      dex,
      weight,
      minLevel,
      maxLevel,
    }))

    const typesOf = (dex: number): PokeType[] => {
      const s = byDex.get(dex)!
      return s.type2 ? [s.type1, s.type2] : [s.type1]
    }
    const checkTeam = (who: string, team: Mon[]) => {
      if (!team.length || team.length > 3) throw new Error(`${plan.name} / ${who}: teams have 1–3 Pokémon`)
      for (const [dex, level] of team) {
        if (!byDex.has(dex)) throw new Error(`${plan.name} / ${who}: unknown dex #${dex}`)
        if (legendaries.has(dex) || starters.has(dex)) throw new Error(`${plan.name} / ${who}: #${dex} is a legendary or starter`)
        if (level < 1 || level > 100) throw new Error(`${plan.name} / ${who}: bad level ${level}`)
      }
    }

    const trainerPool = plan.trainers.map((tp, i) => {
      const trainerId = stableUuid(`trainer:${plan.key}:${i}:${tp.name}`)
      let team: Mon[]
      if (tp.team) team = tp.team
      else {
        // Generated from the area's pool around the area's level band (Cerulean Cave rescales at runtime anyway).
        const size = tp.size ?? 2
        const n = plan.trainers.length
        const lo = plan.minLevel + 1
        const hi = Math.max(lo, plan.maxLevel - 1)
        const baseLevel = Math.round(lo + ((hi - lo) * i) / Math.max(1, n - 1))
        const matches = (dex: number) => !tp.specialty || typesOf(dex).includes(tp.specialty)
        // Trainers never field a starter.
        const drawable = wildPool.filter((w) => !starters.has(w.dex))
        const specialists = drawable.filter((w) => matches(w.dex))
        const chosen: number[] = []
        const draw = (from: typeof wildPool) => {
          const left = from.filter((w) => !chosen.includes(w.dex))
          const pick = rng.weighted(left, (w) => w.weight)
          if (pick) chosen.push(pick.dex)
        }
        while (chosen.length < size && specialists.some((w) => !chosen.includes(w.dex))) draw(specialists)
        while (chosen.length < size && drawable.some((w) => !chosen.includes(w.dex))) draw(drawable)
        team = chosen.map((dex) => [dex, Math.min(plan.maxLevel, Math.max(plan.minLevel, baseLevel + rng.int(-1, 1)))])
      }
      checkTeam(tp.name, team)
      trainers.push({
        id: trainerId,
        name: tp.name,
        spriteUrl: trainerSprite(tp.name, 'trainer', spriteRegion),
        team: team.map(([dex, level]) => ({ dex, level })),
        role: 'trainer',
        badge: null,
        upgradeLevel: null,
        battleBackground: null,
      })
      return { id: stableUuid(`trainerpool:${plan.key}:${i}:${tp.name}`), trainerId, weight: 10 }
    })

    // Gym leaders / Elite Four / Champion: fought in order once every round is done; not in the random pool.
    const gyms = (plan.gyms ?? []).map((g, j) => {
      const id = stableUuid(`gym:${plan.key}:${j}:${g.name}`)
      checkTeam(g.name, g.team)
      trainers.push({
        id,
        name: g.name,
        // A rival version shows as the character the player didn't pick (resolved in play); Green by default.
        spriteUrl: g.rivalOf != null ? '/characters/green.png' : trainerSprite(g.name, g.role, spriteRegion),
        team: g.team.map(([dex, level]) => ({ dex, level })),
        role: g.role,
        badge: g.badge ?? null,
        upgradeLevel: null,
        // Gyms, the Elite Four and the Champion fight indoors.
        battleBackground: 'default',
        ...(g.rivalOf != null && { rivalOf: g.rivalOf }),
        ...(gymPotions(g.role, g.badge) && { items: [gymPotions(g.role, g.badge)!] }),
      })
      return id
    })

    const itemKeys = opts.itemKeys ?? new Set(ITEMS.map((i) => i.key))
    const lootPool = lootPlanFor(plan).map(([itemKey, weight, minQty, maxQty, once], i) => {
      if (itemKey !== 'money' && !itemKeys.has(itemKey)) throw new Error(`${plan.name}: unknown loot item ${itemKey}`)
      return { id: stableUuid(`loot:${plan.key}:${i}:${itemKey}`), itemKey, weight, unique: !!once, minQty, maxQty }
    })

    areas.push({
      id: areaId,
      orderIndex: plan.orderIndex,
      regionId,
      name: plan.name,
      bannerUrl: `/banners/${plan.banner.scene}.png${plan.banner.flip ? '#flip' : ''}`,
      roundsToClear: plan.roundsToClear,
      minLevel: plan.minLevel,
      maxLevel: plan.maxLevel,
      encounterWeights: { wild: 0, trainer: 0, center: 0, item: 0, casino: 0, ...plan.weights },
      backtrackMultiplier: plan.backtrackMultiplier,
      legendaryBoss: plan.bosses,
      scalesToTeam: plan.scalesToTeam,
      easyMode: !!plan.easyMode,
      enemyUpgradeLevel: null, // set below, once every area is known
      battleBackground: backgrounds[plan.name] ?? AREA_BACKGROUNDS[plan.name] ?? 'default',
      hidden: !!plan.hidden,
      unlockConditions: plan.conditions?.map((c) => (c.kind === 'area' ? { ...c, areaId: stableUuid(`area:${c.areaId}`) } : c)) ?? null,
      gyms,
      wildPool,
      trainerPool,
      lootPool,
    })
  }
  assignEnemyUpgradeLevels(areas, trainers)
  return { areas, trainers }
}

/**
 * Balancing rule (not a game rule): foes fight at upgrade level 1 until the first badge can be won, then one level
 * higher after each area that holds a Gym Leader. A secret area takes the level of the last main-route area whose
 * minimum level is at or below its own.
 */
export function assignEnemyUpgradeLevels(areas: Area[], trainers: Trainer[]) {
  const byId = new Map(trainers.map((t) => [t.id, t]))
  const chain = areas.filter((a) => !a.hidden).sort((a, b) => a.orderIndex - b.orderIndex)
  let badges = 0
  for (const a of chain) {
    a.enemyUpgradeLevel = 1 + badges
    badges += a.gyms.filter((id) => byId.get(id)?.role === 'leader' && byId.get(id)?.badge).length
  }
  for (const a of areas.filter((x) => x.hidden)) {
    const like = chain.filter((c) => c.minLevel <= a.minLevel).at(-1) ?? chain[0]
    a.enemyUpgradeLevel = like?.enemyUpgradeLevel ?? 1
  }
}

// ---------------------------------------------------------------- SQL emission

const sqlVal = (v: unknown): string => {
  if (v === null || v === undefined) return 'null'
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  if (typeof v === 'object') return `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`
  return `'${String(v).replace(/'/g, "''")}'`
}

/** Rows per insert statement: small enough that `splitSeedSql` can cut the file into pasteable parts between them. */
const ROWS_PER_INSERT = 250

export function upsert(table: string, cols: string[], rows: unknown[][], conflict: string[]): string {
  if (!rows.length) return `-- ${table}: no rows\n`
  const updates = cols.filter((c) => !conflict.includes(c))
  const onConflict = updates.length
    ? `on conflict (${conflict.join(', ')}) do update set ${updates.map((c) => `${c} = excluded.${c}`).join(', ')}`
    : `on conflict (${conflict.join(', ')}) do nothing`
  const statements: string[] = []
  for (let i = 0; i < rows.length; i += ROWS_PER_INSERT) {
    const values = rows
      .slice(i, i + ROWS_PER_INSERT)
      .map((r) => `  (${r.map(sqlVal).join(', ')})`)
      .join(',\n')
    statements.push(`insert into ${table} (${cols.join(', ')}) values\n${values}\n${onConflict};\n`)
  }
  return statements.join('\n')
}

/**
 * seed.sql cut into parts small enough to paste into the Supabase SQL editor, which chokes on the whole file. Part 1
 * carries the schema changes; every part is its own transaction, run in order. Each statement is an idempotent upsert,
 * so running the parts one after the other ends exactly where the single file does, and a part that fails can simply
 * be run again. Cuts fall only between top-level data statements, never inside the schema prelude.
 */
export function splitSeedSql(sql: string, maxBytes = 200_000): string[] {
  const body = sql.slice(sql.indexOf('begin;\n') + 'begin;\n'.length, sql.lastIndexOf('commit;'))
  const starts = [...body.matchAll(/^(insert into |delete from |-- \w+: no rows)/gm)].map((m) => m.index!)
  const pieces = [body.slice(0, starts[0]), ...starts.map((at, i) => body.slice(at, starts[i + 1]))]
  const chunks: string[] = []
  let current = ''
  for (const piece of pieces) {
    if (current && Buffer.byteLength(current + piece) > maxBytes) {
      chunks.push(current)
      current = ''
    }
    current += piece
  }
  if (current) chunks.push(current)
  return chunks.map(
    (chunk, i) =>
      `-- Pokédice seed data, part ${i + 1} of ${chunks.length}. Generated by \`pnpm seed-sql\` — do not edit by hand.\n` +
      `-- Run the parts in order (1 first: it carries the schema changes). Together they are supabase/seed.sql.\n` +
      `begin;\n${chunk.trim()}\ncommit;\n`,
  )
}

/** Kanto's gyms in order: the badge tells which gym a leader holds. */
const GYM_BADGES = ['Boulder', 'Cascade', 'Thunder', 'Rainbow', 'Soul', 'Marsh', 'Volcano', 'Earth'].map((b) => `${b} Badge`)

/**
 * The potion a gym battle carries by default (user's balancing, 2026-09-18): gyms 1–3 none, 4–5 a Potion, 6–7 a Super
 * Potion, the 8th gym, the Elite Four and the Champion a Hyper Potion. Plain trainers carry none.
 */
export function gymPotions(role: string, badge: string | null | undefined): string | null {
  if (role === 'elite' || role === 'champion') return 'hyper-potion'
  if (role !== 'leader') return null
  const gym = badge ? GYM_BADGES.indexOf(badge) + 1 : 0
  return gym >= 8 ? 'hyper-potion' : gym >= 6 ? 'super-potion' : gym >= 4 ? 'potion' : null
}

/** game_config keys removed from the game (passive regen, 2026-09-19): seed.sql deletes them. */
const RETIRED_CONFIG_KEYS = ['regenPercentPerHour']

/**
 * Schema the data needs but 0001_init.sql has not got: the `regions` table and `areas.region_id` (0016), then the
 * player cards and the per-region `leaderboard()` that reads them (0033), and the cards' one Day Care (0034, which
 * redefines 0033's card writer, so it comes after it), the events (0035), Extreme mode's realms (0039: it redefines the
 * cards', the friends' and the events' functions) and the lighter save writes (0040, last: it redefines 0039's card
 * writer, so a re-run never leaves an older one behind), then Trades (0044: it redefines 0039's delete_my_data), the
 * progression raids' tables and functions (0045: its own transaction lines dropped, as this file is one; its content
 * steps are no-ops before the data below), 0046 (a raid's team from its area's region; delete_my_data for trades and
 * raids both), 0047 (the admin reads the trade listings), 0049 (the General upgrades: it redefines the card writer and
 * the friends', boards' and trades' functions), then 0053 (push notifications: it redefines delete_my_data once more)
 * and 0054 (the cross-region Shiny and Raids boards: it redefines 0049's leaderboard), then 0056 (Trick or Treat: its
 * row, Off, inserted if missing, and the switch's server check; its decks' step is a no-op before Haunted Hollow's
 * content, 0052), then 0057 (Distortion World's portal run, docs/28: `areas.mode`, its switch, and 0045's and 0046's
 * raid functions redefined; its Distortion World patch is a no-op before Haunted Hollow's content, which the bundle
 * hasn't got), then 0060 (Newmoon Island's nightmare, docs/30: its switch, and 0057's raid functions redefined; its
 * Newmoon Island patch is a no-op there too), then 0061 (day and night in Johto, docs/32: `area_wild_pool.time_of_day`
 * and its switch, Off; its tags are the bundle's own, written below), then 0062 (double battles, docs/33: `trainers.duo`, which the trainers
 * below need, and the switch's row; its new trainers are no-ops before the areas, then come with the bundle), then 0063 (the Underground's teams, docs/34: its row, Off, and
 * delete_my_data once more), then 0065 (raid teams at their own levels: 0039's and 0060's team writers
 * redefined), then 0066 (the small worlds on the leaderboard: it redefines 0054's leaderboard), then 0068 (idle mode,
 * docs/36: its switch's row, Off), then 0069 (recorded dice throws, docs/37: its switch's row, Off), then 0070 (the
 * Underground's solo price, docs/34: its row gains `soloShare`, so it comes after 0063), then 0072 (recurring live
 * events, docs/20 §9: 0063's ug_live redefined, so it comes after it), then 0073 (the status faces' new rules,
 * docs/01 §3.2: the `status` row rewritten), then 0074 (the game-feel pass, haptics and battle music, docs/38: their
 * switches' rows, Off), then 0075 (the shiny Pokédex, docs/39: its switch's row, Off), then 0076 (the raid
 * overhaul, docs/40: its switch's row, Off, and raid_progress_dex taking the Mega raids' keys, so it comes after
 * 0045), then 0078 (the Elite Rebattle on the Progression board: it redefines 0049's card writer, so it comes after
 * it), then 0079 (game feel, haptics and battle music on for everyone: 0074's rows, so it comes after it), then 0080
 * (the Unown Pokédex, docs/41: its switch's row, Off, and its prize), then 0081 (the League's heal, docs/42: its
 * switch's row, Off), then 0083 (Route 1's set opening, docs/46: its switch's
 * row, Off, Youngster Joey and Oddish on Route 1, which the upserts below then write again), then 0084, 0085 and
 * 0087 (their headers say what), then 0088 (an old page's plain upsert refused over an existing save) and 0089 (a
 * player's raids won, read back), then 0090 (Versus teams at their own levels: 0039's team writer redefined), and the
 * later ones listed below (0108: the trade board's picks, after the trades' own; 0124: Tracks in the Snow's switch
 * and tracks_open; 0126: the race of time and space's switch and its raids' checks, after 0060's, its Spear Pillar patch
 * a no-op here, the bundle has no Snowglobe Valley; 0127: the Stairway of Plates' own switch, after 0057's
 * raid_progress_portal, which it redefines; 0142: the Underground's row gains `refresh`, after 0063). Folded into
 * seed.sql
 * so there is
 * one file to run rather than several in a particular order. The
 * migrations stay the single source of that SQL — they are written to be idempotent, so re-running them costs little.
 */
export async function regionsPrelude(): Promise<string> {
  const parts = await Promise.all(
    [
      '0016_regions.sql',
      '0033_friends.sql',
      '0034_day_care.sql',
      '0035_events.sql',
      '0039_extreme_realm.sql',
      '0040_lighter_save_writes.sql',
      '0044_trades.sql',
      '0045_progress_raids.sql',
      '0046_progress_raids_worlds.sql',
      '0047_trades_admin_read.sql',
      '0049_general_upgrades.sql',
      '0053_push.sql',
      '0054_leaderboard_cross_region.sql',
      '0056_trick_or_treat.sql',
      '0057_hh_distortion_world.sql',
      '0060_hh_nightmare.sql',
      '0061_day_night.sql',
      '0062_double_battles.sql',
      '0063_underground.sql',
      '0064_battle_powers.sql',
      '0065_raid_true_levels.sql',
      '0066_leaderboard_worlds.sql',
      '0068_idle_mode.sql',
      '0069_dice_throws.sql',
      '0070_underground_solo_sell.sql',
      '0071_kofi.sql',
      '0072_live_recurring.sql',
      '0073_status_faces.sql',
      '0074_game_feel.sql',
      '0075_shiny_dex.sql',
      '0076_raid_overhaul.sql',
      '0078_leaderboard_rebattle.sql',
      '0079_game_feel_on.sql',
      '0080_unown_dex.sql',
      '0081_league_heal.sql',
      '0083_route_1_opening.sql',
      '0084_switches_retired.sql',
      '0085_extreme_centers.sql',
      '0087_extreme_speedrun.sql',
      '0088_saves_no_overwrite.sql',
      '0089_raids_done_mine.sql',
      '0090_versus_true_levels.sql',
      '0093_kofi_months.sql',
      '0094_speed_by_level.sql',
      '0095_hidden_talents.sql',
      '0096_talent_candy.sql',
      '0098_legend_cinema.sql',
      '0100_gift_calendar.sql',
      '0101_champion_cinema.sql',
      '0105_outfits.sql',
      '0108_trade_picks.sql',
      '0123_gift_card.sql',
      '0127_plates_run.sql',
      '0126_time_race.sql',
      '0125_whiteout.sql',
      '0124_tracks_in_the_snow.sql',
      '0136_rival_loss_heal.sql',
      '0138_rival_match.sql',
      '0141_gym_cinema.sql',
      '0139_versus_board_cache.sql',
      '0142_underground_refresh.sql',
      '0152_welcome_gift.sql',
      '0154_rotom_room_switch.sql',
      '0160_snowglobe_rebattle.sql',
    ].map(async (name) => {
      const sql = (await readFile(path.join(ROOT, 'supabase', 'migrations', name), 'utf8')).replace(/^(begin|commit);\n/gm, '')
      return `-- ↓ supabase/migrations/${name}, inlined so this file stands alone.\n${sql}`
    }),
  )
  return parts.join('\n')
}

export function buildSql(b: {
  regions?: Region[]
  pokemon: Species[]
  typeChart: TypeChartRow[]
  diceTypes: DiceTypeDef[]
  areas: Area[]
  trainers: Trainer[]
  upgrades: { combos: ComboUpgradeRow[]; dice: DieUpgradeRow[] }
  items: ItemDef[]
  config: Record<string, unknown>
}, prelude = ''): string {
  const parts = [
    '-- Pokédice seed data. Generated by `pnpm seed-sql` — do not edit by hand.',
    '-- The only file you need to run: it carries the schema changes made after 0001_init.sql as well as the data, so',
    '-- a live database can take it on its own. Safe to re-run — every statement is idempotent and every insert is an',
    '-- upsert on a stable key. It never touches player saves.',
    'begin;',
    // Columns added after 0001_init.sql, so a live database can take this file on its own (no-ops when present).
    'alter table areas add column if not exists scale_offsets jsonb;',
    'alter table areas add column if not exists rounds_to_clear int;',
    // An area's special mode (0057, docs/28). Not written below: no bundled area has one, and an upsert of nulls would
    // wipe the admin's Distortion World's.
    'alter table areas add column if not exists mode jsonb;',
    'alter table items add column if not exists shop_area uuid;',
    'alter table items add column if not exists region text;',
    'alter table items add column if not exists once_only boolean not null default false;',
    'alter table pokemon add column if not exists form jsonb;',
    // Day and night (0061, docs/32): a wild Pokémon met only by day or only by night.
    'alter table area_wild_pool add column if not exists time_of_day text;',
    // Pokémon posing as items (docs/61 §3, migration 0111).
    'alter table area_loot_pool add column if not exists disguise jsonb;',
    prelude,
    upsert(
      'type_chart',
      ['attacking', 'defending', 'multiplier'],
      b.typeChart.map((r) => [r.attacking, r.defending, r.multiplier]),
      ['attacking', 'defending'],
    ),
    upsert(
      'dice_types',
      ['type', 'label', 'color', 'faces', 'description', 'upgradeable', 'counts_for_majority', 'sort_order'],
      b.diceTypes.map((d) => [d.type, d.label, d.color, d.faces, d.description, d.upgradeable, d.countsForMajority, d.sortOrder]),
      ['type'],
    ),
    upsert(
      'pokemon',
      [
        'dex',
        'name',
        'type1',
        'type2',
        'base_hp',
        'max_hp',
        'speed',
        'sprite_url',
        'dice',
        'rerolls',
        'catch_value',
        'evolutions',
        'milestones',
        'notes',
        'form',
      ],
      b.pokemon.map((p) => [
        p.dex,
        p.name,
        p.type1,
        p.type2,
        p.baseHp,
        p.maxHp,
        p.speed,
        p.spriteUrl,
        p.dice,
        p.rerolls,
        p.catchValue,
        p.evolutions,
        p.milestones,
        p.notes ?? null,
        p.form ?? null,
      ]),
      ['dex'],
    ),
    upsert(
      'regions',
      ['id', 'name', 'order_index', 'dex_range', 'starters', 'starter_level', 'league_area_id', 'next_region', 'enabled'],
      (b.regions ?? []).map((r) => [r.id, r.name, r.orderIndex, r.dexRange, r.starters, r.starterLevel, r.leagueAreaId, r.nextRegion, r.enabled]),
      ['id'],
    ),
    upsert(
      'areas',
      [
        'id',
        'order_index',
        'region_id',
        'name',
        'banner_url',
        'rounds_to_clear',
        'min_level',
        'max_level',
        'encounter_weights',
        'backtrack_multiplier',
        'legendary_boss',
        'scales_to_team',
        'scale_offsets',
        'easy_mode',
        'enemy_upgrade_level',
        'battle_background',
        'hidden',
        'unlock_conditions',
        'gyms',
      ],
      b.areas.map((a) => [
        a.id,
        a.orderIndex,
        a.regionId ?? 'kanto',
        a.name,
        a.bannerUrl,
        a.roundsToClear,
        a.minLevel,
        a.maxLevel,
        a.encounterWeights,
        a.backtrackMultiplier,
        a.legendaryBoss,
        a.scalesToTeam,
        a.scaleOffsets ?? null,
        a.easyMode,
        a.enemyUpgradeLevel,
        a.battleBackground,
        a.hidden,
        a.unlockConditions,
        a.gyms,
      ]),
      ['id'],
    ),
    upsert(
      'trainers',
      ['id', 'name', 'sprite_url', 'team', 'role', 'badge', 'upgrade_level', 'battle_background', 'rival_of', 'items', 'duo'],
      b.trainers.map((t) => [t.id, t.name, t.spriteUrl, t.team, t.role, t.badge, t.upgradeLevel, t.battleBackground, t.rivalOf ?? null, t.items ?? [], !!t.duo]),
      ['id'],
    ),
    upsert(
      'area_wild_pool',
      ['id', 'area_id', 'dex', 'weight', 'min_level', 'max_level', 'time_of_day'],
      b.areas.flatMap((a) => a.wildPool.map((w) => [w.id, a.id, w.dex, w.weight, w.minLevel, w.maxLevel, w.time ?? null])),
      ['id'],
    ),
    upsert(
      'area_trainer_pool',
      ['id', 'area_id', 'trainer_id', 'weight'],
      b.areas.flatMap((a) => a.trainerPool.map((t) => [t.id, a.id, t.trainerId, t.weight])),
      ['id'],
    ),
    upsert(
      'area_loot_pool',
      ['id', 'area_id', 'item_key', 'weight', 'unique_find', 'min_qty', 'max_qty', 'disguise'],
      b.areas.flatMap((a) =>
        a.lootPool.map((l) => [l.id, a.id, l.itemKey, l.weight, l.unique, l.minQty, l.maxQty, l.disguise ?? null]),
      ),
      ['id'],
    ),
    upsert(
      'combo_upgrades',
      ['combo_key', 'level', 'bonus', 'cost'],
      b.upgrades.combos.map((r) => [r.comboKey, r.level, r.bonus, r.cost]),
      ['combo_key', 'level'],
    ),
    upsert(
      'die_upgrades',
      ['die_type', 'level', 'bonus', 'cost'],
      b.upgrades.dice.map((r) => [r.dieType, r.level, r.bonus, r.cost]),
      ['die_type', 'level'],
    ),
    upsert(
      'items',
      ['key', 'name', 'description', 'sprite_url', 'price', 'effect', 'in_shop', 'shop_badges', 'shop_area', 'region', 'once_only'],
      b.items.map((i) => [
        i.key,
        i.name,
        i.description,
        i.spriteUrl,
        i.price,
        i.effect,
        i.inShop,
        i.shopBadges,
        i.shopArea ?? null,
        i.region ?? null,
        i.unique ?? false,
      ]),
      ['key'],
    ),
    // game_config values are jsonb; wrap scalars so they serialise as JSON too.
    upsert(
      'game_config',
      ['key', 'value'],
      Object.entries(b.config).map(([k, v]) => [k, `__JSON__${JSON.stringify(v)}`]),
      ['key'],
    ).replace(/'__JSON__(.*?)'(?=\)|,)/g, (_m, json: string) => `'${json}'::jsonb`),
    // Settings the game no longer has, so a live database drops them too.
    `delete from game_config where key in (${RETIRED_CONFIG_KEYS.map((k) => `'${k}'`).join(', ')});`,
    'commit;',
  ]
  return parts.join('\n')
}

async function writeJson(name: string, data: unknown) {
  await writeFile(path.join(DATA_DIR, name), JSON.stringify(data, null, 1) + '\n')
}

/** Everything this script can generate from PokeAPI plus `content.ts` — Kanto only, as it has always been. */
async function generate() {
  await mkdir(CACHE_DIR, { recursive: true })
  const pokemon = await fetchSpecies()
  const typeChart = await fetchTypeChart()
  const all = buildAreasAndTrainers(pokemon)
  // Victory Road II and Indigo Plateau II left the game (the Elite Rebattle replaces them): content.ts still has them.
  const areas = all.areas.filter((a) => !(a.id in LEAGUE_II))
  const used = new Set(areas.flatMap((a) => [...a.gyms, ...a.trainerPool.map((t) => t.trainerId)]))
  const trainers = all.trainers.filter((t) => used.has(t.id))
  return {
    pokemon,
    typeChart,
    diceTypes: buildDiceTypes(),
    areas,
    trainers,
    upgrades: buildUpgrades(),
    items: ITEMS,
    config: { ...DEFAULT_CONFIG } as Record<string, unknown>,
  }
}

// ---------------------------------------------------------------- report mode (the default)
//
// The generator is no longer the source of truth, and has not been for a long time: the bundle in src/data is edited
// in the admin — decks retuned, loot rewritten, items added — and grown by `seed-regions` to 386 species across three
// regions. Regenerating would silently roll all of that back, so the default run only *compares* and says what it
// found. That turns a footgun into the one useful thing a stale generator can still do: tell you how far the shipped
// content has drifted from the rules that first produced it.

interface Divergence {
  committed: number
  generated: number
  identical: number
  /** Which fields differ, and in how many records — the shape of the drift, not a wall of diffs. */
  fields: Record<string, number>
  onlyCommitted: string[]
  onlyGenerated: string[]
}

function diffRows<T extends object>(committed: T[], generated: T[], keyOf: (row: T) => string): Divergence {
  const left = new Map(committed.map((r) => [keyOf(r), r]))
  const right = new Map(generated.map((r) => [keyOf(r), r]))
  const out: Divergence = {
    committed: left.size,
    generated: right.size,
    identical: 0,
    fields: {},
    onlyCommitted: [...left.keys()].filter((k) => !right.has(k)),
    onlyGenerated: [...right.keys()].filter((k) => !left.has(k)),
  }
  for (const [key, a] of left) {
    const b = right.get(key)
    if (!b) continue
    const differing = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(
      (f) => JSON.stringify(a[f as keyof T]) !== JSON.stringify(b[f as keyof T]),
    )
    if (!differing.length) out.identical++
    for (const f of differing) out.fields[f] = (out.fields[f] ?? 0) + 1
  }
  return out
}

async function readCommitted<T>(name: string): Promise<T | null> {
  const file = path.join(DATA_DIR, name)
  if (!existsSync(file)) return null
  return JSON.parse(await readFile(file, 'utf8')) as T
}

function printDivergence(label: string, d: Divergence) {
  const drifted = d.identical < Math.min(d.committed, d.generated)
  const mark = d.onlyCommitted.length || d.onlyGenerated.length || drifted ? '·' : '✓'
  console.log(
    `${mark} ${label.padEnd(12)} committed ${String(d.committed).padStart(4)} · generated ` +
      `${String(d.generated).padStart(4)} · identical ${String(d.identical).padStart(4)}`,
  )
  const fields = Object.entries(d.fields).sort((a, b) => b[1] - a[1])
  if (fields.length) console.log(`    drifted fields: ${fields.map(([f, n]) => `${f} (${n})`).join(', ')}`)
  const sample = (list: string[]) => list.slice(0, 6).join(', ') + (list.length > 6 ? `, …` : '')
  if (d.onlyCommitted.length)
    console.log(`    only in the bundle (${d.onlyCommitted.length}): ${sample(d.onlyCommitted)}`)
  if (d.onlyGenerated.length)
    console.log(`    only from the generator (${d.onlyGenerated.length}): ${sample(d.onlyGenerated)}`)
}

async function report() {
  const built = await generate()
  console.log('\nComparing what scripts/ would generate against the committed bundle in src/data:\n')

  const areas = (await readCommitted<Area[]>('areas.json')) ?? []
  // The generator only ever knew Kanto, so a Johto area is not "missing" — it is simply out of its scope.
  const kantoAreas = areas.filter((a) => (a.regionId ?? 'kanto') === 'kanto')
  const later = areas.length - kantoAreas.length

  printDivergence('pokemon', diffRows(((await readCommitted<Species[]>('pokemon.json')) ?? []).filter((p) => p.dex <= KANTO), built.pokemon, (p) => String(p.dex)))
  printDivergence('areas', diffRows(kantoAreas, built.areas, (a) => a.name))
  printDivergence('trainers', diffRows((await readCommitted<Trainer[]>('trainers.json')) ?? [], built.trainers, (t) => t.id))
  printDivergence('items', diffRows((await readCommitted<ItemDef[]>('items.json')) ?? [], built.items, (i) => i.key))
  printDivergence('dice-types', diffRows((await readCommitted<DiceTypeDef[]>('dice-types.json')) ?? [], built.diceTypes, (d) => d.type))
  printDivergence(
    'type-chart',
    diffRows((await readCommitted<TypeChartRow[]>('type-chart.json')) ?? [], built.typeChart, (r) => `${r.attacking}>${r.defending}`),
  )

  const committedConfig = (await readCommitted<Record<string, unknown>>('config.json')) ?? {}
  const configKeys = [...new Set([...Object.keys(committedConfig), ...Object.keys(built.config)])]
  const changedConfig = configKeys.filter((k) => JSON.stringify(committedConfig[k]) !== JSON.stringify(built.config[k]))
  console.log(
    `${changedConfig.length ? '·' : '✓'} ${'config'.padEnd(12)} ${configKeys.length} keys · ` +
      `${configKeys.length - changedConfig.length} identical`,
  )
  if (changedConfig.length) console.log(`    retuned: ${changedConfig.join(', ')}`)

  const speciesAfterKanto = ((await readCommitted<Species[]>('pokemon.json')) ?? []).filter((p) => p.dex > KANTO).length
  const regions = (await readCommitted<Region[]>('regions.json')) ?? []
  console.log(
    `\n  Out of this generator's reach: ${speciesAfterKanto} species past #${KANTO}, ${later} areas outside Kanto, ` +
      `${regions.length} regions.`,
  )
  console.log(`  Those come from \`pnpm seed-regions\`, and the SQL from \`pnpm seed-sql\`.`)
  console.log(
    `\n  Nothing was written. To overwrite src/data and supabase/seed.sql with Kanto-only generated content — ` +
      `losing\n  everything above — run \`pnpm seed --force\`.\n`,
  )
}

// ---------------------------------------------------------------- write mode (--force)

async function regenerate() {
  await mkdir(DATA_DIR, { recursive: true })
  await mkdir(path.dirname(SQL_FILE), { recursive: true })
  console.warn(
    '! --force: rewriting src/data/*.json and supabase/seed.sql from the generator. This is Kanto only — every\n' +
      '  region, every species past #151 and every admin retune in the committed bundle is about to be dropped.\n' +
      '  Run `pnpm seed-regions` afterwards to build Johto and Hoenn back on top.',
  )
  const built = await generate()
  await writeJson('pokemon.json', built.pokemon)
  await writeJson('type-chart.json', built.typeChart)
  await writeJson('dice-types.json', built.diceTypes)
  await writeJson('areas.json', built.areas)
  await writeJson('trainers.json', built.trainers)
  await writeJson('upgrades.json', built.upgrades)
  await writeJson('items.json', built.items)
  await writeJson('config.json', built.config)
  await writeFile(SQL_FILE, buildSql(built, await regionsPrelude()))

  console.log(
    `✓ ${built.pokemon.length} pokemon · ${built.typeChart.length} type-chart rows · ${built.diceTypes.length} dice types · ` +
      `${built.areas.length} areas · ${built.trainers.length} trainers · ${built.upgrades.combos.length} combo rows · ` +
      `${built.upgrades.dice.length} die rows · ${built.items.length} items`,
  )
  console.log(`✓ wrote src/data/*.json and supabase/seed.sql`)
}

/** Writing is opt-in: a bare `pnpm seed` reports and touches nothing. */
export function seedMode(argv: readonly string[]): 'report' | 'write' {
  return argv.includes('--force') ? 'write' : 'report'
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const run = seedMode(process.argv.slice(2)) === 'write' ? regenerate : report
  run().catch((err) => {
    console.error(err)
    process.exit(1)
  })
}
