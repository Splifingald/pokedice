// The frame-stepped recorder the game's clips are made with (patch notes, trailers): each segment is a page of the game
// played frame by frame on the dev server, against the e2e tests' fake Supabase (e2e/helpers.ts).
//
// Time is stepped, not sampled, as in the promo recorder (promo/hero-clip's scripts/record-hero.ts): Playwright's clock
// holds every timer, requestAnimationFrame and performance.now, the CDP Animation domain freezes the document timeline
// (CSS and Web Animations), and the compositor makes a frame only when asked (HeadlessExperimental.beginFrame). Each
// frame moves all three on by exactly 1/fps and takes its picture, so the clip plays at the game's own pace whatever
// the machine's. Writes <dir>/00000.png…; scripts/patch-clip.ts and scripts/trailer-snowglobe.ts cut them with ffmpeg.
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium, type CDPSession, type Locator, type Page } from '@playwright/test'

export function arg(name: string): string | null {
  const i = process.argv.indexOf(`--${name}`)
  if (i < 0) return null
  const v = process.argv[i + 1]
  return v == null || v.startsWith('--') ? '' : v
}

export async function startServer(port = 5197): Promise<{ url: string; stop: () => void }> {
  // The e2e tests' settings (playwright.config.ts): a fake Supabase the routes below answer.
  const child: ChildProcess = spawn('pnpm', ['exec', 'vite', '--port', String(port), '--strictPort'], {
    env: {
      ...process.env,
      VITE_SUPABASE_URL: 'http://127.0.0.1:54399',
      VITE_SUPABASE_ANON_KEY: 'e2e-anon-key',
      VITE_ADMIN_EMAIL: 'admin@example.com',
      E2E_BUILD_ID: 'e2e',
    },
    stdio: 'ignore',
  })
  const url = `http://localhost:${port}`
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(url)).ok) return { url, stop: () => child.kill() }
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  child.kill()
  throw new Error('The dev server did not start')
}

// Runs in the page: every CSS animation, transition and Web Animation moves `dt` ms on the frozen timeline. One first
// seen this frame starts from 0 (framer-motion stamps its own with the faked clock, the CSS ones the frozen timeline's).
export const STEP_ANIMATIONS = `(dt) => {
  const seen = (window.__clipSeen ||= new WeakSet())
  for (const a of document.getAnimations()) {
    if (a.playState === 'paused' || a.playState === 'idle') continue
    if (!seen.has(a)) {
      seen.add(a)
      a.currentTime = 0
      continue
    }
    if (a.playState === 'finished') continue
    a.currentTime = (a.currentTime ?? 0) + dt * a.playbackRate
  }
}`

// React renders from MessageChannel tasks (not faked): a few round trips let what the timers set off reach the DOM.
export const SETTLE = `new Promise((done) => {
  let n = 0
  const c = new MessageChannel()
  c.port1.onmessage = () => (++n < 4 ? c.port2.postMessage(0) : done())
  c.port2.postMessage(0)
})`

/** What a segment can do to its page: step frames (kept or not), press things, wait for them. */
export interface Rig {
  page: Page
  /** Runs `work` while the compositor makes tiny frames (nothing loads or answers without one); time stands still. */
  pumped: <T>(work: Promise<T>) => Promise<T>
  /** One frame of game time; its picture when `keep`. */
  frame: (keep: boolean) => Promise<Buffer | null>
  /** Steps frames (not kept) until `ok` holds, for at most `ms` of game time. */
  until: (ok: () => Promise<boolean>, ms?: number) => Promise<void>
  press: (target: Locator) => Promise<void>
}

export interface Segment {
  name: string
  /** The page's pixel ratio: the game's screens at 1.5 (a 960×640 window, the desktop layout, bigger words). */
  dpr: number
  /** Seconds of frames to keep from the start. */
  seconds: number
  /** The page made ready, time stepped as needed. */
  setup: (rig: Rig, url: string) => Promise<void>
  /** At the first kept frame. */
  start: (rig: Rig) => Promise<void>
  /** Later presses, from `at` seconds; with `when`, on the first frame from then on where it holds (a button shown). */
  then?: { at: number; act: (rig: Rig) => Promise<void>; when?: (rig: Rig) => Promise<boolean> }[]
}

export const visible = (l: Locator) => l.isVisible().catch(() => false)

// Runs in the page: the area picture `id` under the stage, as a battle there has it (BattleStage: the stage's own
// background cleared, the picture's battle window behind it), through the dev server's own modules.
export const ART_UNDER = (id: string) => `(async () => {
  const scenes = await import('/src/fx/scenes.ts')
  const art = await import('/src/fx/areaArt.ts')
  const map = await import('/src/fx/areaArtMap.ts')
  scenes.setArtUnderStage(true)
  const place = art.artPlacement(art.battleWindow(map.ART_GEOMETRY[${JSON.stringify(id)}]))
  const box = document.createElement('div')
  box.style.cssText = 'position:fixed;inset:0;overflow:hidden;z-index:2147483646;background:#000'
  const img = document.createElement('img')
  img.src = art.artUrl(${JSON.stringify(id)})
  img.style.cssText = 'position:absolute;max-width:none;image-rendering:pixelated'
  Object.assign(img.style, place)
  box.appendChild(img)
  document.body.appendChild(box)
  await img.decode()
})()`

/**
 * The FX lab's stage (dev only, /kitchen-sink/fx) filling the frame at ×6, playing one timeline from its start; with
 * `art`, that area picture under it, as in the game (the champions' intros dissolve into it).
 */
export function fxLab(name: string, preset: string, seconds: number, art?: string): Segment {
  return {
    name,
    dpr: 1,
    seconds,
    async setup({ page, pumped, until }, url) {
      await pumped(page.goto(`${url}/kitchen-sink/fx`))
      const select = page.locator('select').first()
      await until(() => visible(select), 20_000)
      const label = await pumped(
        select.evaluate(
          (s: HTMLSelectElement, want) => Array.from(s.options).find((o) => o.text === want)?.text ?? null,
          preset,
        ),
      )
      if (!label) throw new Error(`No FX lab timeline named "${preset}"`)
      await pumped(select.selectOption({ label }))
      await pumped(
        page.addStyleTag({
          content: `html, body { background: #000 !important; overflow: hidden !important }
          canvas.pixelated { position: fixed !important; inset: 0 !important; width: 100vw !important;
            height: 100vh !important; z-index: 2147483647 !important; }`,
        }),
      )
      if (art) await pumped(page.evaluate(ART_UNDER(art)))
      // Its sprites and pictures in, before the replay.
      await pumped(page.waitForLoadState('networkidle'))
      await until(async () => false, 1500)
    },
    async start({ page, pumped }) {
      await pumped(
        page.evaluate(() =>
          Array.from(document.querySelectorAll('button'))
            .find((b) => b.textContent?.trim() === 'Replay')
            ?.click(),
        ),
      )
    },
  }
}

/** The picture's size in device pixels, and the game's clock at the start (the real time when absent). */
export interface ClipFrame {
  w: number
  h: number
  clockAt?: Date
}

export async function record(url: string, seg: Segment, fps: number, dir: string, size: ClipFrame) {
  const { w: W, h: H } = size
  const browser = await chromium.launch({
    args: [
      '--deterministic-mode',
      '--enable-begin-frame-control',
      '--disable-component-update',
      // The real pixel ratio, not an emulated one: the frames then come back at device size.
      `--force-device-scale-factor=${seg.dpr}`,
    ],
    // Showdown's animated sprites come through the container's proxy; the game itself is local.
    ...(process.env.HTTPS_PROXY && {
      proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' },
    }),
  })
  const context = await browser.newContext({
    viewport: { width: Math.round(W / seg.dpr), height: Math.round(H / seg.dpr) },
    reducedMotion: 'no-preference',
    colorScheme: 'light',
    locale: 'en-US',
  })
  // A page under frame control has to be opened that way, through the browser's Target domain.
  const opener = await context.newPage()
  const { targetInfo } = await (await context.newCDPSession(opener)).send('Target.getTargetInfo')
  const opened = context.waitForEvent('page')
  await (
    await browser.newBrowserCDPSession()
  ).send('Target.createTarget', {
    url: 'about:blank',
    browserContextId: targetInfo.browserContextId,
    enableBeginFrameControl: true,
  })
  const page = await opened
  await opener.close()
  page.on('pageerror', (e) => console.warn(`[${seg.name}] page error: ${e.message}`))
  const cdp: CDPSession = await context.newCDPSession(page)

  const step = 1000 / fps
  let ticks = 1000
  const beginFrame = (advance: number, shot: boolean) => {
    ticks += advance
    return cdp.send('HeadlessExperimental.beginFrame', {
      frameTimeTicks: ticks,
      interval: step,
      ...(shot && { screenshot: { format: 'png' as const } }),
    })
  }
  const pumped = async <T>(work: Promise<T>): Promise<T> => {
    let done = false
    const settled = work.finally(() => (done = true))
    while (!done) {
      await beginFrame(0.01, false)
      await new Promise((r) => setTimeout(r, 5))
    }
    return settled
  }
  let virtual = 0
  let last: string | undefined
  const frame = async (keep: boolean) => {
    const target = virtual + step
    await page.clock.runFor(Math.round(target) - Math.round(virtual))
    await page.evaluate(`(${STEP_ANIMATIONS})(${step})`)
    virtual = target
    await page.evaluate(SETTLE)
    const r = await beginFrame(step, keep)
    if (!keep) return null
    last = r.screenshotData ?? last
    if (!last) throw new Error(`[${seg.name}] no picture`)
    return Buffer.from(last, 'base64')
  }
  const until = async (ok: () => Promise<boolean>, ms = 10_000) => {
    for (let t = 0; t < ms; t += step) {
      if (await ok()) return
      await frame(false)
    }
  }
  // A click straight on the element: the mouse's coordinates don't survive --force-device-scale-factor.
  const press = async (target: Locator) => {
    const hit = await pumped(target.evaluate((el: HTMLElement) => (el.click(), true)))
    if (!hit) throw new Error(`[${seg.name}] nothing to press`)
    console.log(`[${seg.name}] pressed ${target}`)
  }
  const rig: Rig = { page, pumped, frame, until, press }

  // Real time unless the clip asks for its own (a world open only some days), so "2 days ago" and the market's week
  // read as the fake server's answers say.
  const at = size.clockAt ?? new Date()
  await page.clock.install({ time: at })
  await page.clock.pauseAt(new Date(at.getTime() + 1000))
  await cdp.send('Animation.enable')
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 0 })
  await seg.setup(rig, url)

  mkdirSync(dir, { recursive: true })
  // The game's clock as the first kept frame starts: the sounds it asks for are timed from here (src/audio/tap.ts).
  await page.evaluate(() => ((window as { __clipT0?: number }).__clipT0 = performance.now()))
  await seg.start(rig)
  const pending = [...(seg.then ?? [])].sort((a, b) => a.at - b.at)
  const total = Math.round(seg.seconds * fps)
  for (let i = 0; i < total; i++) {
    while (pending.length && i >= Math.round(pending[0]!.at * fps)) {
      const next = pending[0]!
      if (next.when && !(await next.when(rig))) break
      pending.shift()
      await next.act(rig)
    }
    writeFileSync(join(dir, `${String(i).padStart(5, '0')}.png`), (await frame(true))!)
  }
  // The sounds the shot asked for, when a listener was set (the page's `__taps`): seconds from its first frame.
  const taps = await page.evaluate(() => {
    const w = window as { __taps?: { t: number; kind: string; name: string | number; n?: number }[]; __clipT0?: number }
    return w.__taps ? w.__taps.map((x) => ({ ...x, t: (x.t - (w.__clipT0 ?? 0)) / 1000 })) : null
  })
  if (taps) writeFileSync(join(dir, 'taps.json'), `${JSON.stringify(taps, null, 1)}\n`)
  console.log(`[${seg.name}] ${total} frames in ${dir}${taps ? `, ${taps.length} sounds` : ''}`)
  await browser.close()
}
