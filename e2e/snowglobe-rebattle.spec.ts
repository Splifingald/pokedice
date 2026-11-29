// Snowglobe Valley's Elite Rebattle (docs/64 §4.8), with the world served as content (as e2e/stairway.spec.ts does):
// inside the world, the Frost League won, its square on Home leads to its page, whose START brings Bronze's first
// member, Elite Four Fjord, Lv.58–59. Its own switch off, the world plays as before: no square, and its page sends
// the player out as any event's.
import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { compileGameData, emptyProgress, enterWorld, type BundleRaw, type EventAccess, type SaveData } from '../src/engine'
import { snowglobe, withSnowglobe, WORLD_ID } from '../scripts/content-snowglobe-valley'
import { FAST, makeSave, mockSupabase, STORAGE_KEY, SUPABASE } from './helpers'

const NOW = '2026-12-28T12:00:00.000Z'
const VERSION = 990_494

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

/** The game's content with Snowglobe Valley open, the Elite Rebattle on, and the world rebattle's switch as given. */
function bundle(world: EventAccess): BundleRaw {
  const b = withSnowglobe(Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, load(f)])) as unknown as BundleRaw)
  const c = b.config as Record<string, unknown> & { smallWorlds: object; events: { rebattle: object } }
  return {
    ...b,
    config: {
      ...c,
      configVersion: VERSION,
      smallWorlds: { ...c.smallWorlds, access: 'all' },
      events: { ...c.events, rebattle: { ...c.events.rebattle, access: 'all' } },
      worldRebattle: { access: world },
    },
  } as BundleRaw
}

const LEAGUE = snowglobe().areas.find((a) => a.name === 'Frost League')!.id
let n = 0
const id = () => `e2e-r-${++n}`

/** Inside Snowglobe Valley, its Frost League won, with Mewtwo Lv.100. */
function wonLeague(world: EventAccess): SaveData {
  const data = compileGameData(bundle(world))
  const s = enterWorld(
    { ...makeSave(4), events: { worldSeen: [WORLD_ID], seen: ['wheel', 'rebattle'] } },
    data,
    data.config.smallWorlds.list.find((w) => w.id === WORLD_ID)!,
    10101,
    Date.parse(NOW),
    id,
  )!
  return {
    ...s,
    box: [{ id: 'mon-0', dex: 150, level: 100, xp: 0, currentHp: 9999, caughtAt: 0 }],
    team: ['mon-0'],
    pokedex: [10101, 150],
    currentAreaId: LEAGUE,
    areaProgress: { ...s.areaProgress, [LEAGUE]: { ...emptyProgress(), cleared: true } },
  }
}

async function boot(page: Page, world: EventAccess) {
  await mockSupabase(page, { rpc: { event_time: () => ({ now: NOW, day: NOW.slice(0, 10) }) } })
  await page.route(`${SUPABASE}/rest/v1/game_config*`, async (route) => {
    if (!route.request().url().includes('configVersion')) return route.fallback()
    const object = (route.request().headers()['accept'] ?? '').includes('vnd.pgrst.object')
    const body = object ? { value: VERSION } : [{ value: VERSION }]
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
  })
  await page.addInitScript(
    ([s, f, b, v, key]) => {
      localStorage.removeItem(key!)
      if (!localStorage.getItem('pokedice.save')) localStorage.setItem('pokedice.save', s!)
      localStorage.setItem('pokedice.settings', f!)
      const req = indexedDB.open('pokedice', 1)
      req.onupgradeneeded = () => req.result.createObjectStore('content')
      req.onsuccess = () => {
        req.result
          .transaction('content', 'readwrite')
          .objectStore('content')
          .put({ version: Number(v), build: 'e2e', bundle: JSON.parse(b!) }, 'remote')
      }
    },
    [JSON.stringify(wonLeague(world)), FAST, JSON.stringify(bundle(world)), String(VERSION), STORAGE_KEY],
  )
}

test('inside the world, its League won: the rebattle’s square, its page, and Bronze’s first fight', async ({ page }) => {
  await boot(page, 'all')
  await page.goto('/home')
  await page.getByRole('button', { name: /^Elite Rebattle, Bronze tier: next, Elite Four Fjord/ }).click()
  await expect(page).toHaveURL(/\/events\/rebattle$/)
  await expect(page.getByRole('button', { name: 'Info: how Elite Rebattle works' })).toBeVisible()
  await page.getByRole('button', { name: 'Start the Bronze tier' }).click()
  await expect(page).toHaveURL(/\/area$/)
  await expect(page.getByText('Elite Four Fjord').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'FIGHT', exact: true })).toBeVisible()
})

test('its switch off: no square on the world’s Home, and its page sends the player out', async ({ page }) => {
  await boot(page, 'off')
  await page.goto('/home')
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: /^Elite Rebattle/ })).toHaveCount(0)
  await page.goto('/events/rebattle')
  await expect(page.getByRole('button', { name: 'Start the Bronze tier' })).toHaveCount(0)
})
