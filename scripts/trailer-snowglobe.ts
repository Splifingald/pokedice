// Snowglobe Valley's 20-second trailer (16:9): its shots recorded frame by frame from the game itself (scripts/clip-rig.ts),
// in the order the event opens them: the world's pop-up, the partner pick and the starting gift, a fight on the road
// and a Gift card, Moonlit Glade, Evergreen Hill, Crown Shrine, the Frost League, the Elite Rebattle, Spear Pillar and
// the Hall of Origin. No legendary is ever shown (the user's call, 2026-11-29): their places and gameplay only.
//
//   pnpm exec tsx scripts/trailer-snowglobe.ts [--only <shot>] [--peek [ms]] [--fps 30] [--out <dir>]
//
// --peek opens each shot's setup in a plain browser and writes one screenshot (<out>/<shot>.peek.png) and its buttons'
// names: a quick look before recording. Otherwise each shot's frames go to <out>/<shot>/.
// The world is served as content (the e2e specs' way: the content cache, a newer version), its switches all on.
import { mkdirSync, readFileSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium, type Locator, type Page } from '@playwright/test'
import {
  compileGameData,
  emptyProgress,
  enterWorld,
  instanceMaxHp,
  regionSpecies,
  type BundleRaw,
  type SaveData,
  type SmallWorld,
  type TimeRaceState,
} from '@/engine'
import { makeSave, mockSupabase, STORAGE_KEY, SUPABASE } from '../e2e/helpers'
import { snowglobe, snowglobeRebattle, withSnowglobe, WORLD_ID } from './content-snowglobe-valley'
import { arg, record, startServer, visible, type Segment } from './clip-rig'

// 1080p, the game's desktop layout at ×1.5 (a 1280 × 720 window).
const W = 1920
const H = 1080
const DPR = 1.5
// Every area open: the Hall of Origin's first hour on New Year's Day, two days before the world ends.
const NOW = '2027-01-01T13:00:00.000Z'
const VERSION = 991_000
const MOTION_ON = JSON.stringify({ sfx: false, sound: false, reducedMotion: false })
// A cleared area's fights play themselves (auto mode): nothing to press but what ends them.
const AUTO = JSON.stringify({ sfx: false, sound: false, reducedMotion: false, autoMode: true })

const load = (f: string) => JSON.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8'))
const FILES = {
  pokemon: 'pokemon.json',
  typeChart: 'type-chart.json',
  diceTypes: 'dice-types.json',
  areas: 'areas.json',
  trainers: 'trainers.json',
  upgrades: 'upgrades.json',
  items: 'items.json',
  config: 'config.json',
  regions: 'regions.json',
  eggGroups: 'egg-groups.json',
}

/** The legendary prizes (Dialga, Palkia, Arceus): never on screen, not even as a shape (the user's call, 2026-11-29). */
const LEGENDS = new Set([483, 484, 493])

/**
 * The game's content with Snowglobe Valley in it, every one of its switches on, open to a save with no badge. `noLegends`
 * takes the legendary bosses off their areas, for a shot whose screen would show the world's prizes (its pop-up).
 */
function bundle(noLegends = false): BundleRaw {
  const b = withSnowglobe(Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, load(f)])) as unknown as BundleRaw)
  type Row = Record<string, unknown>
  const c = b.config as Row & { smallWorlds: Row & { list: SmallWorld[] }; events: Row & { rebattle: Row } }
  const on = { access: 'all' }
  const areas = noLegends
    ? b.areas.map((a) =>
        a.legendaryBoss?.some((x) => LEGENDS.has(x.dex))
          ? { ...a, legendaryBoss: a.legendaryBoss.filter((x) => !LEGENDS.has(x.dex)) }
          : a,
      )
    : b.areas
  // Straight to the powers (a trailer's cut, not the fights' length): the League's Nicholas sends his Abomasnow alone,
  // and Gold's his Lapras then Abomasnow.
  const league = snowglobe().areas.find((a) => a.name === 'Frost League')!
  const champ = league.gyms.at(-1)!
  const goldChamp = snowglobeRebattle().lineups.gold.at(-1)!
  const trainers = b.trainers.map((t) =>
    t.id === champ
      ? { ...t, team: t.team.filter((m) => m.dex === 460) }
      : t.id === goldChamp
        ? { ...t, team: t.team.filter((m) => m.dex !== 473) }
        : t,
  )
  return {
    ...b,
    areas,
    trainers,
    config: {
      ...c,
      configVersion: VERSION,
      smallWorlds: {
        ...c.smallWorlds,
        access: 'all',
        list: c.smallWorlds.list.map((w) => (w.id === WORLD_ID ? { ...w, minBadges: 0 } : w)),
      },
      events: { ...c.events, rebattle: { ...c.events.rebattle, ...on } },
      worldRebattle: on,
      welcomeGift: on,
      giftCard: on,
      tracks: on,
      whiteout: on,
      timeRace: on,
      platesRun: on,
    },
  } as BundleRaw
}
const CONTENT = bundle()
const NO_LEGENDS = bundle(true)
const DATA = compileGameData(CONTENT)
const world = DATA.config.smallWorlds.list.find((w) => w.id === WORLD_ID)!
const areaId = (name: string) => snowglobe().areas.find((a) => a.name === name)!.id

/** The fake server, the content cache holding the world, the save and the settings: as the e2e specs boot. */
async function boot(page: Page, save: SaveData, content: BundleRaw = CONTENT, settings = MOTION_ON) {
  await mockSupabase(page, { rpc: { event_time: () => ({ now: NOW, day: NOW.slice(0, 10) }) } })
  await page.route(`${SUPABASE}/rest/v1/game_config*`, async (route) => {
    if (!route.request().url().includes('configVersion')) return route.fallback()
    const object = (route.request().headers()['accept'] ?? '').includes('vnd.pgrst.object')
    const body = object ? { value: VERSION } : [{ value: VERSION }]
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
  })
  // Every sound the game asks for, on its own clock (src/audio/tap.ts): the soundtrack is laid on them. A plain string,
  // as the bundler's helpers (its __name) don't exist in the page.
  await page.addInitScript({
    content:
      'window.__taps = []; window.__soundTap = function (kind, name, n) { window.__taps.push({ t: performance.now(), kind: kind, name: name, n: n }) };',
  })
  await page.addInitScript(
    ([s, f, b, v, key]) => {
      localStorage.removeItem(key!)
      if (!sessionStorage.getItem('booted')) localStorage.setItem('pokedice.save', s!)
      sessionStorage.setItem('booted', '1')
      localStorage.setItem('pokedice.settings', f!)
      // No toast in the trailer ("Content updated" and the like).
      document.addEventListener('DOMContentLoaded', () => {
        const css = document.createElement('style')
        css.textContent = 'section[data-stay-live][aria-live="polite"] { display: none !important }'
        document.head.appendChild(css)
      })
      const req = indexedDB.open('pokedice', 1)
      req.onupgradeneeded = () => req.result.createObjectStore('content')
      req.onsuccess = () => {
        req.result
          .transaction('content', 'readwrite')
          .objectStore('content')
          .put({ version: Number(v), build: 'e2e', bundle: JSON.parse(b!) }, 'remote')
      }
    },
    [JSON.stringify(save), settings, JSON.stringify(content), String(VERSION), STORAGE_KEY],
  )
}

const kanto = () => makeSave(4, { player: { name: 'Sam', character: 'red' } })
let n = 0
const id = () => `tr-${++n}`

/** The world's Pokémon but its legends: caught, every secret area's count is met (20, 50, 90). */
const CAUGHT = [...regionSpecies(DATA, world.regionId)].filter((d) => !LEGENDS.has(d))

/** A save inside the world on Alolan Vulpix, its Pokédex full but the legends, `patch` over its block. */
function inside(patch: (s: SaveData) => SaveData = (s) => s, partner = 10103): SaveData {
  const s = enterWorld({ ...kanto(), events: { worldSeen: [WORLD_ID] } }, DATA, world, partner, Date.parse(NOW), id)!
  // Every rules pop-up seen: the trailer shows the play, not the first-time pop-ups.
  const seen = {
    portalRulesSeen: true,
    platesRulesSeen: true,
    whiteoutRulesSeen: true,
    tracksRulesSeen: true,
    raidRulesSeen: true,
    giftCard: { rulesSeen: true },
  }
  return patch({ ...s, ...seen, pokedex: [...new Set([...s.pokedex, ...CAUGHT])] })
}

/** Its Pokémon: strong ones, so every fight on screen is won quickly. */
function team(s: SaveData, mons: [number, number][]): SaveData {
  const box = mons.map(([dex, level], i) => {
    const p = { id: `tr-mon-${i}`, dex, level, xp: 0, currentHp: 1, caughtAt: 0 }
    return { ...p, currentHp: instanceMaxHp(p, DATA) }
  })
  return { ...s, box, team: box.map((p) => p.id), pokedex: [...new Set([...s.pokedex, ...mons.map(([d]) => d)])] }
}

const cleared = (ids: string[]) =>
  Object.fromEntries(ids.map((i) => [i, { ...emptyProgress(), cleared: true }]))

// ---------------------------------------------------------------------------------------------------- the shots

type Step = NonNullable<Segment['then']>[number]

/**
 * The shot's presses in order, each once its button is on screen and enabled, and `after` seconds after the one before
 * at the earliest (each shot is recorded long, at the game's own pace, and cut at the end). One waiting holds back the
 * ones after it.
 */
function presses(...steps: [after: number, target: (page: Page) => Locator][]): Step[] {
  let at = 0
  return steps.map(([after, target]) => {
    at += after
    return {
      at,
      when: async ({ page }) => {
        const l = target(page).first()
        return (await l.isVisible().catch(() => false)) && (await l.isEnabled().catch(() => false))
      },
      act: ({ page, press }) => press(target(page).first()),
    }
  })
}

/** 1. The world opens: its pop-up on Home, ENTER, the partner pick, LET'S GO, and the small blue present opening. */
const opening: Segment = {
  name: '01-opening',
  dpr: DPR,
  seconds: 14,
  async setup({ page, pumped, until }, url) {
    await boot(page, { ...kanto(), events: {} }, NO_LEGENDS)
    await pumped(page.goto(`${url}/home`))
    const pop = page.getByRole('dialog', { name: 'Snowglobe Valley' })
    await until(() => visible(pop), 30_000)
    await until(async () => false, 600)
  },
  async start() {},
  then: presses(
    [1.2, (p) => p.getByRole('button', { name: 'Enter', exact: true })],
    [0.5, (p) => p.getByRole('dialog', { name: /^Pick your partner/ }).getByRole('button', { name: 'Poké Ball 3 of 3' })],
    [0.6, (p) => p.getByRole('dialog', { name: /^Pick your partner/ }).getByRole('button', { name: /^Pick / })],
    [0.8, (p) => p.getByRole('button', { name: /let's go/i })],
    [1.4, (p) => p.getByRole('button', { name: 'OPEN', exact: true })],
  ),
}

const SNOWY = areaId('Snowy Trail')

/** 2. On the road: Snowy Trail cleared, its next fight plays itself, Alolan Vulpix's Ice hits ×1.2. */
const roadFight: Segment = {
  name: '02-road-fight',
  dpr: DPR,
  seconds: 12,
  async setup({ page, pumped, until }, url) {
    const save = inside((s) =>
      team(
        {
          ...s,
          settings: { ...s.settings, autoMode: true },
          areaProgress: { [SNOWY]: { ...emptyProgress(), cleared: true, roundsDone: 1, deck: ['wild', 'wild', 'wild'] } },
        },
        [[10103, 14]],
      ),
    )
    await boot(page, save, CONTENT, AUTO)
    await pumped(page.goto(`${url}/home`))
    // Cleared, it offers the next area first: STAY HERE plays its next fight, by itself (auto mode).
    await until(() => visible(page.getByRole('button', { name: /^stay here/i })), 30_000)
    await until(async () => false, 500)
  },
  async start({ page, press }) {
    await press(page.getByRole('button', { name: /^stay here/i }))
  },
}

/** 2b. A Gift card on the trail: MAKE IT BIGGER twice, then OPEN. */
const giftCard: Segment = {
  name: '03-gift-card',
  dpr: DPR,
  seconds: 10,
  async setup({ page, pumped, until }, url) {
    const save = inside((s) =>
      team(
        {
          ...s,
          giftCard: { rulesSeen: true },
          areaProgress: { [SNOWY]: { ...emptyProgress(), deck: ['wild', 'gift'] } },
        },
        [[10103, 8]],
      ),
    )
    await boot(page, save)
    await pumped(page.goto(`${url}/home`))
    const go = page.getByRole('button', { name: /^continue/i }).first()
    await until(() => visible(go), 30_000)
    await until(async () => false, 500)
  },
  async start({ page, press }) {
    await press(page.getByRole('button', { name: /^continue/i }).first())
  },
  then: presses(
    [1.6, (p) => p.getByRole('button', { name: /^MAKE IT BIGGER/ })],
    [1.2, (p) => p.getByRole('button', { name: /^MAKE IT BIGGER/ })],
    [1.4, (p) => p.getByRole('button', { name: /^OPEN: / })],
  ),
}

/** A shot that starts on Home with `save`, CONTINUE (or `go`) pressed as the shot starts. */
function fromHome(
  name: string,
  seconds: number,
  save: () => SaveData,
  steps: Step[] = [],
  go: RegExp = /^continue/i,
  settings = MOTION_ON,
  path = '/home',
  /** Seconds the page holds before `go` is pressed (as its first step). */
  hold = 0,
): Segment {
  return {
    name,
    dpr: DPR,
    seconds,
    async setup({ page, pumped, until }, url) {
      await boot(page, save(), CONTENT, settings)
      await pumped(page.goto(`${url}${path}`))
      await until(() => visible(page.getByRole('button', { name: go }).first()), 30_000)
      await until(async () => false, 500)
    },
    async start({ page, press }) {
      if (!hold) await press(page.getByRole('button', { name: go }).first())
    },
    then: hold ? [...presses([hold, (p) => p.getByRole('button', { name: go })]), ...steps.map((x) => ({ ...x, at: x.at + hold }))] : steps,
  }
}

const bush = (i: number) => (p: Page) => p.locator(`[data-bush="${i}"]`)

/** 3. Moonlit Glade's last round (20 caught): two bushes and their hoofprints, then Stantler's, shiny. */
const GLADE = areaId('Moonlit Glade')
const moonlitGlade = fromHome(
  '04-moonlit-glade',
  9,
  () =>
    inside((s) => ({
      ...team(s, [[10104, 40]]),
      currentAreaId: GLADE,
      tracksRulesSeen: true,
      areaProgress: {
        [GLADE]: {
          ...emptyProgress(),
          roundsDone: 2,
          tracks: {
            active: true,
            round: 2,
            field: {
              taps: 7,
              bushes: Array.from({ length: 16 }, (_, i) => (i === 10 ? 'stantler' : i === 5 ? 'find' : 'empty')),
              opened: [],
            },
            tries: 1,
          },
        },
      },
    })),
  presses([1.2, bush(1)], [0.9, bush(13)], [0.9, bush(6)], [1.0, bush(10)], [2.2, (p) => p.getByRole('button', { name: 'FIGHT', exact: true })]),
)

/** An area's rounds all played, its deck empty: its boss is due (FACE IT). */
const bossDue = (area: string) => ({
  ...emptyProgress(),
  roundsDone: DATA.areas.find((a) => a.id === area)?.roundsToClear ?? 1,
  round: 1,
  roundCounted: true,
  deck: [],
})

/** 4. Evergreen Hill (24 Dec): the shining present under the tree, made bigger till it bursts: shiny Delibird. */
const HILL = areaId('Evergreen Hill')
const bigger = (p: Page) => p.getByRole('button', { name: /^MAKE IT BIGGER/ })
const evergreenHill = fromHome(
  '05-evergreen-hill',
  12,
  () => inside((s) => ({ ...team(s, [[10104, 45]]), currentAreaId: HILL, areaProgress: { [HILL]: bossDue(HILL) } })),
  presses([1.4, bigger], [0.8, bigger], [0.8, bigger], [0.8, bigger], [0.9, bigger]),
  /face it/i,
)

const button = (name: string | RegExp) => (p: Page) =>
  p.getByRole('button', typeof name === 'string' ? { name, exact: true } : { name })

/** 5. Crown Shrine (50 caught): the blizzard rolls in, eyes glow in the crown tree; then a wave in the snow. */
const SHRINE = areaId('Crown Shrine')
const crownShrine = fromHome(
  '06-crown-shrine',
  14,
  () =>
    inside((s) => ({
      ...team(s, [[10104, 60]]),
      currentAreaId: SHRINE,
      whiteoutRulesSeen: false,
      inventory: { potion: 2 },
      areaProgress: { [SHRINE]: { ...emptyProgress() } },
    })),
  presses(
    [3.2, button('Tap to continue')],
    [1.0, button('Brave the blizzard')],
    [0.8, button('FIGHT')],
    [1.2, button('ATTACK')],
    [0.6, button('ATTACK')],
    [0.6, button('ATTACK')],
    [0.6, button('ATTACK')],
  ),
  /^enter the blizzard/i,
)

/** 6. The Frost League: the Elite Four beaten, Champion Nicholas, whose Abomasnow Mega Evolves. */
const LEAGUE = areaId('Frost League')
const leagueGyms = DATA.areas.find((a) => a.id === LEAGUE)!.gyms
const chain = snowglobe()
  .areas.filter((a) => !a.hidden && a.id !== LEAGUE)
  .map((a) => a.id)
const frostLeague = fromHome(
  '07-frost-league',
  14,
  () =>
    inside((s) => ({
      ...team(s, [[461, 70]]),
      currentAreaId: LEAGUE,
      areaProgress: {
        ...cleared(chain),
        [LEAGUE]: { ...emptyProgress(), gymsDefeated: leagueGyms.slice(0, 4) },
      },
    })),
  presses([2.2, button('ATTACK')], [4.5, button('ATTACK')], [2.0, button('ATTACK')]),
  /^challenge champion/i,
)

/** 7. The Elite Rebattle (after the League): its page, Gold's Champion, whose Lapras Gigantamaxes. */
const rebattle = fromHome(
  '08-rebattle',
  16,
  () =>
    inside((s) => ({
      ...team(s, [[461, 80]]),
      currentAreaId: LEAGUE,
      areaProgress: { ...cleared([...chain, LEAGUE]) },
      events: {
        ...s.events,
        seen: ['wheel', 'rebattle'],
        rebattle: { [world.regionId]: { done: 2, step: 4, paid: [] } },
      },
    })),
  presses([1.2, button('FIGHT')], [2.4, button('ATTACK')], [4.5, button('ATTACK')], [2.0, button('ATTACK')]),
  /^continue: /i,
  MOTION_ON,
  '/events/rebattle',
  1.6,
)

/** Spear Pillar's forks before the legends' (its mode, as the content has it). */
const spearForks = () =>
  (DATA.areas.find((a) => a.id === areaId('Spear Pillar'))!.mode as unknown as { forks: string[][] }).forks

/** 8. Spear Pillar (the League won, 25 Dec): time and space torn open, the race's intro. */
const PILLAR = areaId('Spear Pillar')
const pillarSave = (race?: TimeRaceState) => () =>
  inside((s) => ({
    ...team(s, [[461, 80]]),
    currentAreaId: PILLAR,
    areaProgress: { ...cleared([...chain, LEAGUE]), [PILLAR]: { ...emptyProgress(), ...(race && { timeRace: race }) } },
  }))
const spearIntro = fromHome('09-spear-intro', 8, pillarSave(), presses([4.0, button('Tap to continue')]), /^enter the race/i)

/** 8b. The last fork, the clock running: the Water gate or the Steel one, space or time. */
const T = Date.parse(NOW)
const spearFork = fromHome(
  '10-spear-fork',
  8,
  pillarSave({
    active: true,
    startedAt: T - 300_000,
    deadline: T + 168_000,
    // The race's last fork: 12 fights won through its 4 forks, Palkia's Water gate or Dialga's Steel one.
    fights: 12,
    path: spearForks().map((f) => f[0]! as TimeRaceState['path'][number]),
    gates: [
      { type: 'water', find: { kind: 'shard', seconds: 30 } },
      { type: 'steel', find: { kind: 'item', key: 'hyper-potion', qty: 1 } },
    ],
    tries: 1,
  }),
  [],
  /^steel gate: /i,
  MOTION_ON,
  // A race under way holds the player in its area (Home sends back there).
  '/area',
  2.6,
)

/** 9. The Hall of Origin (90 caught, 1 Jan): the way onto the stairway of light, its first landing. */
const HALL = areaId('Hall of Origin')
const hall = fromHome(
  '11-hall-of-origin',
  12,
  () =>
    inside((s) => ({
      ...team(s, [[461, 85]]),
      currentAreaId: HALL,
      areaProgress: { ...cleared([...chain, LEAGUE]), [HALL]: { ...emptyProgress() } },
    })),
  presses([3.6, button('Tap to continue')], [1.4, button('Ready!')], [1.6, button('FIGHT')], [1.2, button('ATTACK')], [0.7, button('ATTACK')]),
  /^climb the stairway/i,
)

const SHOTS: Segment[] = [
  opening,
  roadFight,
  giftCard,
  moonlitGlade,
  evergreenHill,
  crownShrine,
  frostLeague,
  rebattle,
  spearIntro,
  spearFork,
  hall,
]

// ---------------------------------------------------------------------------------------------------- the run

/**
 * --peek: the shot's setup in a plain browser (no frame control, real time) and a screenshot after it plus `wait` ms:
 * a quick look at what the screen holds, to name its buttons. Writes <out>/<shot>.peek.png.
 */
async function peek(url: string, seg: Segment, out: string, wait: number) {
  const browser = await chromium.launch()
  const page = await browser.newPage({
    viewport: { width: W / DPR, height: H / DPR },
    deviceScaleFactor: DPR,
    reducedMotion: 'no-preference',
  })
  page.on('pageerror', (e) => console.warn(`[${seg.name}] page error: ${e.message}`))
  page.on('console', (m) => m.type() === 'error' && console.warn(`[${seg.name}] console: ${m.text().slice(0, 300)}`))
  await page.clock.install({ time: new Date(NOW) })
  const rig = {
    page,
    pumped: <T>(w: Promise<T>) => w,
    frame: async () => null,
    until: async (ok: () => Promise<boolean>, ms = 10_000) => {
      for (let t = 0; t < ms && !(await ok()); t += 100) await page.waitForTimeout(100)
    },
    press: async (l: Locator) => void (await l.click()),
  }
  await seg.setup(rig, url)
  await page.waitForTimeout(wait)
  await page.screenshot({ path: join(out, `${seg.name}.peek.png`) })
  console.log(`[${seg.name}] buttons:`, await page.evaluate(() => Array.from(document.querySelectorAll('button')).map((b) => `${b.getAttribute('aria-label') ?? b.textContent?.trim()}${b.checkVisibility() ? '' : ' (hidden)'}`).join(' | ')))
  await browser.close()
}

async function main() {
  const fps = Number(arg('fps') || 30)
  const only = arg('only')
  const peeking = arg('peek')
  const out = resolve(arg('out') || 'trailer-snowglobe')
  mkdirSync(out, { recursive: true })
  const server = await startServer(5198)
  try {
    for (const seg of SHOTS) {
      if (only && !seg.name.includes(only)) continue
      if (peeking != null) {
        await peek(server.url, seg, out, Number(peeking || 1000))
        continue
      }
      const dir = join(out, seg.name)
      rmSync(dir, { recursive: true, force: true })
      await record(server.url, seg, fps, dir, { w: W, h: H, clockAt: new Date(NOW) })
    }
  } finally {
    server.stop()
  }
}

await main()
