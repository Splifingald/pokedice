// Snowglobe Valley's trailer, cut (docs/64): the shots scripts/trailer-snowglobe.ts recorded, trimmed to one bar of
// music each (1.6 s at the theme's 150 BPM), cropped and enlarged pixel for pixel, captioned in the game's own font,
// over a soundtrack rendered offline from the game's own sound code: every effect and cry the shots asked for, at the
// moment they did (src/audio/tap.ts), and a winter remake of the battle theme (src/audio/music.ts's own notes, played as
// a music box and sleigh bells). 16:9, 20 seconds, 1080p.
//
//   pnpm exec tsx scripts/trailer-snowglobe-cut.ts <shots dir> <out.mp4> [--fps 30]
//
// Needs ffmpeg. Writes the captions, the end card and the soundtrack next to the shots (<dir>/cut/).
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from '@playwright/test'
import { compileSong, hz, SONG, stepSeconds } from '@/audio/music'
import { arg, startServer } from './clip-rig'

const W = 1920
const H = 1080
const BPM = SONG.bpm
const BAR_S = stepSeconds(BPM) * 16

/** A crop of the 1920 × 1080 frame, enlarged back to it (16:9, so nothing is stretched). */
interface Crop {
  x: number
  y: number
  w: number
}

/** One piece of the trailer: a stretch of a shot, `bars` long, from `from` seconds into it. */
interface Cut {
  shot: string
  from: number
  bars: number
  crop?: Crop
  caption?: string
}

// The battle screen's stage, its dice under it: the middle column of the desktop layout.
const BATTLE: Crop = { x: 560, y: 90, w: 800 }
// A full-screen intro (whiteout, the race, the stairway): its top, closer, its caption box (y ≥ 870) out of the frame.
const INTRO: Crop = { x: 196, y: 0, w: 1528 }
// Moonlit Glade's round heading and its first three rows of bushes.
const GLADE: Crop = { x: 640, y: 470, w: 1000 }
// Spear Pillar's last fork: its clock, its heading and both gates.
const FORK: Crop = { x: 350, y: 330, w: 1200 }

/** The trailer, in the order the event opens its places. Each `from` is read off the shot's frames and sounds. */
const CUTS: Cut[] = [
  { shot: '01-opening', from: 0.2, bars: 1, caption: 'A winter world opens' },
  { shot: '01-opening', from: 2.7, bars: 1, caption: 'Pick your Ice partner' },
  { shot: '02-road-fight', from: 1.6, bars: 1, crop: BATTLE, caption: 'Ice ×1.2 · XP ×1.5' },
  { shot: '03-gift-card', from: 4.2, bars: 1, crop: BATTLE, caption: 'Gift cards on the road' },
  { shot: '04-moonlit-glade', from: 3.0, bars: 1, crop: GLADE, caption: 'Moonlit Glade' },
  { shot: '05-evergreen-hill', from: 6.5, bars: 1, crop: BATTLE, caption: 'Evergreen Hill · 24 Dec' },
  { shot: '06-crown-shrine', from: 2.6, bars: 1, crop: INTRO, caption: 'Crown Shrine' },
  { shot: '07-frost-league', from: 8.3, bars: 1, crop: BATTLE, caption: 'The Frost League' },
  { shot: '08-rebattle', from: 0.4, bars: 0.5, caption: 'Elite Rebattle' },
  { shot: '08-rebattle', from: 8.9, bars: 0.5, crop: BATTLE, caption: 'Elite Rebattle' },
  { shot: '09-spear-intro', from: 1.0, bars: 0.5, crop: INTRO, caption: 'Spear Pillar · 25 Dec' },
  { shot: '10-spear-fork', from: 0.4, bars: 0.5, crop: FORK, caption: 'Time… or space?' },
  { shot: '11-hall-of-origin', from: 1.4, bars: 1, crop: INTRO, caption: 'Hall of Origin · 1 Jan' },
]
/** The end card's bars: the title, the dates, where to play. */
const END_BARS = 1.5

// ---------------------------------------------------------------------------------------------------- the music

/** One sound of the soundtrack, as the page will play it through the game's own sound code. */
type Cue =
  | { t: number; kind: 'sfx' | 'fx'; name: string; n?: number }
  | { t: number; kind: 'tone'; f: number; d: number; o: Record<string, unknown> }
  | { t: number; kind: 'hiss'; d: number; o: Record<string, unknown> }
  | { t: number; kind: 'cry'; dex: number; vol: number }

/**
 * The battle theme's own notes (src/audio/music.ts), in winter clothes: its lead as a music box (a triangle, a sine an
 * octave up), its arpeggio as faint bells, its hats as sleigh bells; its bass, kick and snare come in with the secret
 * areas (bar 5), softer. The first half's opening bars, then the second half climbing, then an A major chord held.
 */
function winterTheme(): Cue[] {
  const song = compileSong(SONG)
  const step = stepSeconds(BPM)
  // Which of the song's bars each of the trailer's bars plays (its first four, then its second half's climb).
  const order = [0, 1, 2, 3, 8, 9, 10, 11, 12, 13, 14]
  const out: Cue[] = []
  order.forEach((bar, b) => {
    const full = b >= 4
    for (let i = 0; i < 16; i++) {
      const t = (b * 16 + i) * step
      for (const e of song.byStep[bar * 16 + i] ?? []) {
        const f = e.note != null ? hz(e.note) : 0
        const len = (e.len ?? 1) * step
        if (e.voice === 'lead') {
          out.push({ t, kind: 'tone', f, d: Math.min(1.2, len * 1.8), o: { type: 'triangle', vol: 0.05 } })
          out.push({ t, kind: 'tone', f: f * 2, d: Math.min(0.8, len * 1.2), o: { type: 'sine', vol: 0.018 } })
        } else if (e.voice === 'arp' && i % 2 === 0) {
          out.push({ t, kind: 'tone', f: f * 2, d: 0.25, o: { type: 'sine', vol: full ? 0.012 : 0.008 } })
        } else if (e.voice === 'bass' && full) {
          out.push({ t, kind: 'tone', f, d: len * 0.9, o: { type: 'triangle', vol: 0.06 } })
        } else if (e.voice === 'kick' && full) {
          out.push({ t, kind: 'tone', f: 70, d: 0.14, o: { type: 'sine', vol: 0.12, slide: -40 } })
        } else if (e.voice === 'snare' && full) {
          out.push({ t, kind: 'hiss', d: 0.09, o: { freq: 2200, vol: 0.035 } })
        }
      }
      // Sleigh bells on every eighth, a little louder on the beat.
      if (i % 2 === 0)
        out.push({ t, kind: 'hiss', d: 0.07, o: { freq: 7500, type: 'highpass', vol: i % 4 === 0 ? 0.03 : 0.018 } })
    }
  })
  // The end card: A major, rolled up and held, the bells ringing on.
  const end = order.length * BAR_S
  ;['A3', 'E4', 'A4', 'C#5', 'E5', 'A5'].forEach((name, k) => {
    const m = /^([A-G])(#?)(\d)$/.exec(name)!
    const semi = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1] as 'C'] + (m[2] ? 1 : 0)
    const f = hz(12 * (Number(m[3]) + 1) + semi)
    out.push({ t: end + k * 0.06, kind: 'tone', f, d: 2.2, o: { type: 'triangle', vol: 0.045 } })
    out.push({ t: end + k * 0.06, kind: 'tone', f: f * 2, d: 1.6, o: { type: 'sine', vol: 0.014 } })
  })
  for (let k = 0; k < 8; k++)
    out.push({ t: end + k * 0.12, kind: 'hiss', d: 0.07, o: { freq: 7500, type: 'highpass', vol: 0.03 - k * 0.003 } })
  return out
}

/** The effects and cries a cut's shot asked for while it ran, moved onto the trailer's clock (UI clicks left out). */
function shotCues(dir: string, cut: Cut, start: number): Cue[] {
  const file = join(dir, cut.shot, 'taps.json')
  if (!existsSync(file)) return []
  const taps = JSON.parse(readFileSync(file, 'utf8')) as { t: number; kind: string; name: string | number; n?: number }[]
  const span = cut.bars * BAR_S
  return taps
    .filter((x) => x.t >= cut.from && x.t < cut.from + span && !(x.kind === 'sfx' && x.name === 'button'))
    .map((x): Cue => {
      const t = start + x.t - cut.from
      return x.kind === 'cry'
        ? { t, kind: 'cry', dex: Number(x.name), vol: 0.5 }
        : { t, kind: x.kind as 'sfx' | 'fx', name: String(x.name), ...(x.n != null && { n: x.n }) }
    })
}

// ---------------------------------------------------------------------------------------------------- the page

/** In the page: every cue played on one OfflineAudioContext through the game's own sound code; a 16-bit WAV back. */
const RENDER = async ({ cues, seconds, cryUrls }: { cues: Cue[]; seconds: number; cryUrls: Record<number, string> }) => {
  const SR = 44100
  const off = new OfflineAudioContext(2, Math.ceil(SR * seconds), SR)
  let cursor = 0
  // The game asks its one AudioContext for the time: here it is the cue's place on the trailer's clock.
  const proxy = new Proxy(off, {
    get(t, p) {
      if (p === 'currentTime') return cursor
      if (p === 'state') return 'running'
      if (p === 'resume' || p === 'suspend') return () => Promise.resolve()
      const v = Reflect.get(t, p)
      return typeof v === 'function' ? v.bind(t) : v
    },
  })
  ;(window as unknown as { AudioContext: unknown }).AudioContext = function () {
    return proxy
  }
  // The game's own module, from the dev server (a variable: it is the page's path, not one the scripts resolve).
  const sfxPath = '/src/audio/sfx.ts'
  const sfx = (await import(/* @vite-ignore */ sfxPath)) as typeof import('@/audio/sfx')
  sfx.setSfxEnabled(true)
  const cries: Promise<void>[] = []
  for (const c of cues) {
    cursor = c.t
    // The names come from the game itself (its taps): they are its own.
    if (c.kind === 'sfx') sfx.sfx(c.name as Parameters<typeof sfx.sfx>[0])
    else if (c.kind === 'fx') sfx.fxSound(c.name as Parameters<typeof sfx.fxSound>[0], c.n)
    else if (c.kind === 'tone') sfx.tone(c.f, c.d, c.o)
    else if (c.kind === 'hiss') sfx.hiss(c.d, c.o)
    else if (c.kind === 'cry' && cryUrls[c.dex])
      cries.push(
        fetch(cryUrls[c.dex]!)
          .then((r) => r.arrayBuffer())
          .then((b) => off.decodeAudioData(b))
          .then((buf) => {
            const s = off.createBufferSource()
            s.buffer = buf
            const g = off.createGain()
            g.gain.value = c.vol
            s.connect(g).connect(off.destination)
            s.start(c.t)
          })
          .catch(() => {}),
      )
  }
  await Promise.all(cries)
  const out = await off.startRendering()
  const n = out.length
  const view = new DataView(new ArrayBuffer(44 + n * 4))
  const str = (o: number, s: string) => [...s].forEach((ch, i) => view.setUint8(o + i, ch.charCodeAt(0)))
  str(0, 'RIFF')
  view.setUint32(4, 36 + n * 4, true)
  str(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 2, true)
  view.setUint32(24, SR, true)
  view.setUint32(28, SR * 4, true)
  view.setUint16(32, 4, true)
  view.setUint16(34, 16, true)
  str(36, 'data')
  view.setUint32(40, n * 4, true)
  const l = out.getChannelData(0)
  const r = out.getChannelData(1)
  for (let i = 0; i < n; i++) {
    view.setInt16(44 + i * 4, Math.max(-1, Math.min(1, l[i]!)) * 0x7fff, true)
    view.setInt16(46 + i * 4, Math.max(-1, Math.min(1, r[i]!)) * 0x7fff, true)
  }
  const bytes = new Uint8Array(view.buffer)
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}

/** A caption: the game's dark plate, its Jersey font, bottom left; transparent around it. */
const CAPTION = (text: string) => `
  <div style="position:fixed;inset:0;background:transparent;font-family:'Jersey 25','Jersey 15',sans-serif">
    <div style="position:absolute;left:72px;bottom:64px;padding:10px 26px 14px;background:#1d2340;color:#fff;
      font-size:64px;line-height:1;letter-spacing:.02em;box-shadow:0 0 0 4px #fff,0 0 0 8px #1d2340,8px 8px 0 4px rgba(0,0,0,.35)">
      ${text}
    </div>
  </div>`

/** The end card: the snowy town, the title, the dates, where to play. */
const END = `
  <div style="position:fixed;inset:0;background:#0d1530 url(/area-art/snowtown.png) center/cover no-repeat;
    image-rendering:pixelated;font-family:'Jersey 25','Jersey 15',sans-serif;color:#fff;text-align:center">
    <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(13,21,48,.15),rgba(13,21,48,.75))"></div>
    <div style="position:absolute;left:0;right:0;top:300px">
      <div style="font-size:52px;letter-spacing:.3em;color:#bfe3ff">POKÉDICE · SMALL WORLD</div>
      <div style="font-size:190px;line-height:1;margin-top:12px;text-shadow:0 8px 0 #25557f,0 14px 0 rgba(0,0,0,.35)">
        Snowglobe Valley</div>
      <div style="display:inline-block;margin-top:40px;padding:12px 30px 16px;background:#d8333f;font-size:66px;
        box-shadow:0 0 0 5px #fff,10px 10px 0 5px rgba(0,0,0,.35)">Sat 19 Dec → Sun 3 Jan</div>
      <div style="margin-top:44px;font-size:56px;color:#eaf3fa">poke-dice.netlify.app</div>
    </div>
  </div>`

async function main() {
  const dir = resolve(process.argv[2] ?? '')
  const outFile = resolve(process.argv[3] ?? 'trailer.mp4')
  const fps = Number(arg('fps') || 30)
  const work = join(dir, 'cut')
  mkdirSync(work, { recursive: true })

  // The trailer's clock: each cut where the one before it ended.
  let at = 0
  const timeline = CUTS.map((c) => {
    const start = at
    at += c.bars * BAR_S
    return { ...c, start }
  })
  const endAt = at
  const total = endAt + END_BARS * BAR_S
  const cues = [...winterTheme(), ...timeline.flatMap((c) => shotCues(dir, c, c.start))].sort((a, b) => a.t - b.t)
  // The end card's own moment: the starter's fanfare as the title lands.
  cues.push({ t: endAt, kind: 'fx', name: 'starter.fanfare' })

  const server = await startServer(5196)
  const browser = await chromium.launch({
    ...(process.env.HTTPS_PROXY && { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } }),
  })
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H } })
    // The bundler names the functions it hands the page (its __name helper): the page gets one that does nothing.
    await page.addInitScript({ content: 'window.__name = function (f) { return f }' })
    // A blank page of the dev server's own (its fonts, art and modules at hand), not the game.
    const blank = `${server.url}/__trailer`
    await page.route(blank, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body></body></html>' }))
    await page.goto(blank)
    const shot = async (html: string, file: string, transparent: boolean) => {
      await page.setContent(
        `<html><head><base href="${server.url}/"><style>@font-face{font-family:'Jersey 25';src:url(/fonts/jersey25-latin.woff2)}
        @font-face{font-family:'Jersey 15';src:url(/fonts/jersey15-latin.woff2)}html,body{margin:0;background:transparent}</style>
        </head><body>${html}</body></html>`,
        { waitUntil: 'domcontentloaded' },
      )
      await page.evaluate(() => document.fonts.ready)
      await page.waitForLoadState('networkidle')
      await page.screenshot({ path: file, omitBackground: transparent })
    }
    for (const [i, c] of timeline.entries()) if (c.caption) await shot(CAPTION(c.caption), join(work, `cap-${i}.png`), true)
    await shot(END, join(work, 'end.png'), false)

    // The soundtrack, through the game's own sound code (its page is the dev server's, for the modules).
    await page.goto(blank)
    const dexes = [...new Set(cues.flatMap((c) => (c.kind === 'cry' ? [c.dex] : [])))]
    const cryUrls: Record<number, string> = await page.evaluate(async (list) => {
      const criesPath = '/src/audio/cries.ts'
      const cries = (await import(/* @vite-ignore */ criesPath)) as typeof import('@/audio/cries')
      return Object.fromEntries(list.map((d: number) => [d, cries.cryUrl(d)]).filter(([, u]) => !!u))
    }, dexes)
    const wav = await page.evaluate(RENDER, { cues, seconds: total + 0.5, cryUrls })
    writeFileSync(join(work, 'sound.wav'), Buffer.from(wav, 'base64'))
    console.log(`✓ soundtrack: ${cues.length} sounds, cries of ${dexes.join(', ') || 'none'}`)
  } finally {
    await browser.close()
    server.stop()
  }

  // The picture: each cut's frames, cropped and enlarged pixel for pixel, its caption over it; then the end card,
  // pushed in slowly, faded in from white. The soundtrack under it all, its loudness evened.
  const inputs: string[] = []
  const chains: string[] = []
  const labels: string[] = []
  timeline.forEach((c, i) => {
    const first = Math.round(c.from * fps)
    const count = Math.round(c.bars * BAR_S * fps)
    inputs.push('-framerate', String(fps), '-start_number', String(first), '-i', join(dir, c.shot, '%05d.png'))
    const v = inputs.filter((x) => x === '-i').length - 1
    const crop = c.crop
      ? `crop=${c.crop.w}:${Math.round((c.crop.w * 9) / 16)}:${c.crop.x}:${c.crop.y},scale=${W}:${H}:flags=neighbor,`
      : ''
    let chain = `[${v}:v]trim=end_frame=${count},setpts=PTS-STARTPTS,${crop}format=rgba[s${i}]`
    if (c.caption) {
      inputs.push('-i', join(work, `cap-${i}.png`))
      const capIn = inputs.filter((x) => x === '-i').length - 1
      chain += `;[s${i}][${capIn}:v]overlay=0:0:format=auto[c${i}]`
      labels.push(`[c${i}]`)
    } else labels.push(`[s${i}]`)
    chains.push(chain)
  })
  const endFrames = Math.round(END_BARS * BAR_S * fps)
  inputs.push('-loop', '1', '-framerate', String(fps), '-i', join(work, 'end.png'))
  const endIn = inputs.filter((x) => x === '-i').length - 1
  chains.push(
    `[${endIn}:v]trim=end_frame=${endFrames},setpts=PTS-STARTPTS,scale=${W * 2}:${H * 2},` +
      `zoompan=z='1+0.04*on/${endFrames}':d=1:s=${W}x${H}:fps=${fps},format=rgba,fade=t=in:st=0:d=0.25:color=white[end]`,
  )
  labels.push('[end]')
  inputs.push('-i', join(work, 'sound.wav'))
  const audioIn = inputs.filter((x) => x === '-i').length - 1
  const filter = [
    ...chains,
    `${labels.join('')}concat=n=${labels.length}:v=1:a=0,format=yuv420p[v]`,
    `[${audioIn}:a]atrim=end=${total},loudnorm=I=-15:TP=-1.5,afade=t=out:st=${total - 0.6}:d=0.6[a]`,
  ].join(';')
  execFileSync(
    'ffmpeg',
    ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filter, '-map', '[v]', '-map', '[a]', '-r', String(fps),
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', outFile],
    { stdio: 'inherit' },
  )
  console.log(`✓ ${outFile}: ${total.toFixed(1)} s`)
}

await main()
