// Records the short clips a patch note's video is cut from (patch-notes/README.md): each segment below is a page of
// the game played frame by frame, on the dev server, against the e2e tests' fake Supabase (e2e/helpers.ts).
//
//   pnpm exec tsx scripts/patch-clip.ts [--only <segment>] [--fps 60] [--out <dir>]
//
// Time is stepped, not sampled, as in the promo recorder (promo/hero-clip's scripts/record-hero.ts): Playwright's clock
// holds every timer, requestAnimationFrame and performance.now, the CDP Animation domain freezes the document timeline
// (CSS and Web Animations), and the compositor makes a frame only when asked (HeadlessExperimental.beginFrame). Each
// frame moves all three on by exactly 1/fps and takes its picture, so the clip plays at the game's own pace whatever
// the machine's. Writes <out>/<segment>/00000.png…; cut and join them with ffmpeg (see the segment list for 2.8's).
import { rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Page } from '@playwright/test'
import { DEFAULT_CONFIG, emptyProgress, instanceMaxHp, linearAreas, marketShiny, marketWeek } from '@/engine'
import type { SaveData } from '@/engine'
import { EVENTS_ON, fakeSession, gameData, makeSave, mockSupabase, STORAGE_KEY } from '../e2e/helpers'
import { arg, fxLab, record, startServer, visible, type Segment } from './clip-rig'

// The frame, in device pixels: 3:2 like the battle stage (240×160), which fills it at ×6.
const W = 1440
const H = 960
const DAY = 86_400_000
const MOTION_ON = JSON.stringify({ sfx: false, sound: false, reducedMotion: false })

/** Every request to the fake Supabase answered, the save, the session, the settings and the switches in place. */
async function boot(page: Page, save: SaveData, rpc: Record<string, unknown>, config: object) {
  await mockSupabase(page, { rpc: rpc as never })
  await page.addInitScript(
    ([key, session, s, f, cfg]) => {
      localStorage.setItem(key!, session!)
      if (!sessionStorage.getItem('booted')) localStorage.setItem('pokedice.save', s!)
      sessionStorage.setItem('booted', '1')
      localStorage.setItem('pokedice.settings', f!)
      localStorage.setItem('pokedice.devConfig', cfg!)
      for (const r of ['kanto', 'johto', 'hoenn']) localStorage.setItem(`pokedice.sharePrompt.${r}`, '1')
    },
    [STORAGE_KEY, JSON.stringify(fakeSession()), JSON.stringify(save), MOTION_ON, JSON.stringify(config)],
  )
}

const data = gameData()

/** Route 3, the round's last card a real player's (docs/54): CONTINUE turns it over, its intro plays. */
const realPlayer: Segment = {
  name: 'real-player',
  dpr: 1.5,
  seconds: 6,
  async setup({ page, pumped, until }, url) {
    const chain = linearAreas(data, 'kanto')
    const route3 = chain.find((a) => a.name === 'Route 3')!
    const base = makeSave(4, { player: { name: 'Sam', character: 'red' } })
    const box = base.box.map((p) => ({ ...p, dex: 5, level: 16 }))
    const save: SaveData = {
      ...base,
      box: box.map((p) => ({ ...p, currentHp: instanceMaxHp(p, data) })),
      currentAreaId: route3.id,
      areaVersusRulesSeen: true,
      areaProgress: {
        ...base.areaProgress,
        ...Object.fromEntries(
          chain
            .slice(0, chain.indexOf(route3))
            .map((a) => [a.id, { ...emptyProgress(), cleared: true, roundsDone: 9 }]),
        ),
        [route3.id]: { ...emptyProgress(), deck: ['versus'], drawn: ['center', 'wild', 'wild'] },
      },
    }
    await boot(
      page,
      save,
      {
        friend_status: [{ ids: [], unseen: [] }],
        friend_requests: [],
        area_versus_offer: {
          id: '00000000-0000-4000-8000-000000000002',
          name: 'Kenta07',
          avatar: 'green',
          rich: false,
          friend: false,
          playedAt: new Date(Date.now() - 2 * DAY).toISOString(),
          team: [
            { dex: 130, level: 15, shiny: true, talent: false },
            { dex: 25, level: 14, shiny: false, talent: true },
            { dex: 17, level: 14, shiny: false, talent: false },
          ],
          levels: { combo: {}, dice: {} },
        },
        area_versus_met: null,
      },
      { ...EVENTS_ON, areaVersus: { ...DEFAULT_CONFIG.areaVersus, access: 'all' } },
    )
    await pumped(page.goto(`${url}/home`))
    const go = page.getByRole('button', { name: 'CONTINUE', exact: true }).first()
    await until(() => visible(go), 20_000)
    await pumped(page.waitForLoadState('networkidle'))
    await until(async () => false, 800)
  },
  async start({ page, press }) {
    await press(page.getByRole('button', { name: 'CONTINUE', exact: true }).first())
  },
  then: [{ at: 2.7, act: ({ page, press }) => press(page.getByRole('button', { name: /FIGHT/ }).first()) }],
}

/** The Friends page's Friendship card, then the Friend Market, then the shiny of the week bought and opened. */
const friendship: Segment = {
  name: 'friendship',
  dpr: 1.5,
  seconds: 12,
  async setup({ page, pumped, until }, url) {
    const today = new Date().toISOString().slice(0, 10)
    const day = (n: number) => new Date(Date.now() + n * DAY).toISOString().slice(0, 10)
    const week = marketWeek(today)
    const shiny = marketShiny(week, data)!
    const ago = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()
    const friend = (id: string, name: string, avatar: string, team: [number, number][], h: number) => ({
      user_id: id,
      name,
      avatar,
      region: 'kanto',
      area_id: null,
      max_level: Math.max(...team.map(([, l]) => l)),
      team: team.map(([dex, level]) => ({ dex, level })),
      since: '2026-10-03T10:00:00Z',
      updated_at: ago(h),
      is_new: false,
    })
    const MISTY = '22222222-0000-4000-8000-000000000002'
    const BROCK = '22222222-0000-4000-8000-000000000003'
    const ERIKA = '22222222-0000-4000-8000-000000000004'
    let status = {
      day: today,
      week,
      shiny,
      balance: 186,
      earned: 9,
      total: 420,
      streaks: [
        { friend: MISTY, streak: 12, best: 12, lastDay: day(-1), lastKind: 'raid' },
        { friend: BROCK, streak: 3, best: 3, lastDay: today, lastKind: 'trade' },
        { friend: ERIKA, streak: 34, best: 34, lastDay: day(-1), lastKind: 'egg' },
      ],
      today: [{ friend: BROCK, kind: 'trade', streak: 3, coins: 3 }],
      bought: { 'rare-candy': 8 } as Record<string, number>,
      pending: [] as unknown[],
    }
    const save = makeSave(4, { player: { name: 'Sam', character: 'red' }, friendship: { rulesSeen: true } })
    await boot(
      page,
      save,
      {
        friend_code: 'K7QM4XD9',
        friend_list: [
          friend(
            MISTY,
            'Misty',
            'green',
            [
              [120, 21],
              [121, 24],
            ],
            2,
          ),
          friend(
            BROCK,
            'Brock',
            'kanto/hiker',
            [
              [74, 12],
              [95, 14],
            ],
            5,
          ),
          friend(
            ERIKA,
            'Erika',
            'kanto/lass',
            [
              [45, 31],
              [114, 28],
            ],
            1,
          ),
        ],
        friend_status: [{ ids: [MISTY, BROCK, ERIKA], unseen: [] }],
        friend_seen: null,
        friend_requests: [],
        friend_profile: [
          {
            user_id: MISTY,
            name: 'Misty',
            avatar: 'green',
            region: 'kanto',
            area_id: null,
            updated_at: ago(2),
            since: '2026-10-03T10:00:00Z',
            regions: [
              {
                region: 'kanto',
                team: [
                  { dex: 120, level: 21 },
                  { dex: 121, level: 24 },
                ],
                pokedex: 40,
                maxLevel: 24,
                shinies: 1,
                progress: {},
                badges: [],
                endgame: false,
              },
            ],
            versus: null,
          },
        ],
        friendship_status: () => status,
        friend_market_buy: (body: { p_key: string }) => {
          status = { ...status, balance: status.balance - 150, bought: { ...status.bought, shiny: 1 } }
          return {
            id: 'clip-buy',
            key: body.p_key,
            gifts: [{ kind: 'pokemon', dex: shiny, level: 15, shiny: true, region: 'latest' }],
            balance: status.balance,
          }
        },
        friend_market_applied: null,
      },
      { ...EVENTS_ON, friendship: { ...data.config.friendship, access: 'all' } },
    )
    await pumped(page.goto(`${url}/friends`))
    const card = page.getByTestId('friendship-card')
    await until(() => visible(card), 20_000)
    await pumped(page.waitForLoadState('networkidle'))
    await until(async () => false, 800)
  },
  async start() {},
  then: [
    { at: 1.6, act: ({ page, press }) => press(page.getByTestId('open-market')) },
    {
      at: 3.0,
      act: ({ page, press }) =>
        press(page.getByTestId('market-shiny').getByRole('button', { name: /Buy 1 for 150 Heart Scales/ })),
    },
  ],
}

const SEGMENTS: Segment[] = [
  // Fought at the Indigo Plateau: the Elite Four's picture (the user's pick, 2026-11-01).
  fxLab('blue', "Cinematic: Champion Blue's entrance", 8, 'league'),
  realPlayer,
  friendship,
  fxLab('lugia', "Cinematic: #249's raid entrance", 8),
]

async function main() {
  const fps = Number(arg('fps') || 60)
  const only = arg('only')
  const out = resolve(arg('out') || 'patch-clip')
  const server = await startServer()
  try {
    for (const seg of SEGMENTS) {
      if (only && only !== seg.name) continue
      const dir = join(out, seg.name)
      rmSync(dir, { recursive: true, force: true })
      await record(server.url, seg, fps, dir, { w: W, h: H })
    }
  } finally {
    server.stop()
  }
}

await main()
