// 8-bit SFX synthesised at runtime with WebAudio — zero bytes of samples, original by construction.
// Off until App applies the player's sound setting (settings.sound, on by default); browsers block audio until a user
// gesture anyway.
import { tapSound } from './tap'

export type SfxName =
  | 'rattle'
  | 'land'
  | 'hit'
  | 'super'
  | 'faint'
  | 'levelup'
  | 'catch'
  | 'gold'
  | 'button'
  | 'error'
  | 'heal'
  | 'talent'

let enabled = false
let ctx: AudioContext | null = null

export function setSfxEnabled(on: boolean) {
  enabled = on
}

let hushed = false
/**
 * Every sound made on the shared context (the effects, the battle music) stops while `on`: the context is suspended,
 * and nothing new asks for it. Off, it picks up where it was (src/audio/hush.ts).
 */
export function setSfxHushed(on: boolean) {
  hushed = on
  if (!ctx) return
  if (on) void ctx.suspend()
  else if (ctx.state === 'suspended') void ctx.resume()
}

/**
 * The one AudioContext every sound shares; null while sound is off. The battle music (src/audio/music.ts) asks
 * `always`: it checks the Sound setting itself, and a fight resumed on load starts before App has applied it here.
 */
export function audio(always = false): AudioContext | null {
  if ((!enabled && !always) || hushed || typeof window === 'undefined') return null
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx ??= new AC()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

/**
 * Whether the page's audio is open already: a tap or a key has happened (the browser's sticky user activation) or the
 * context runs. A screen that may play before any gesture (the title's logo, docs/38 §9) asks first, so it never
 * makes a context the browser would keep shut, nor warns about it.
 */
export function audioUnlocked(): boolean {
  if (ctx?.state === 'running') return true
  if (typeof navigator === 'undefined') return false
  return !!(navigator as { userActivation?: { hasBeenActive?: boolean } }).userActivation?.hasBeenActive
}

type Note = { f: number; t: number; d: number; type?: OscillatorType; v?: number; slide?: number }

function play(notes: Note[]) {
  const ac = audio()
  if (!ac) return
  const now = ac.currentTime
  const master = ac.createGain()
  master.gain.value = 0.18
  master.connect(ac.destination)
  for (const n of notes) {
    const o = ac.createOscillator()
    const g = ac.createGain()
    o.type = n.type ?? 'square'
    o.frequency.setValueAtTime(n.f, now + n.t)
    if (n.slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, n.slide), now + n.t + n.d)
    g.gain.setValueAtTime(n.v ?? 0.6, now + n.t)
    g.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d)
    o.connect(g)
    g.connect(master)
    o.start(now + n.t)
    o.stop(now + n.t + n.d + 0.02)
  }
}

function noise(duration: number, v = 0.5, t = 0) {
  const ac = audio()
  if (!ac) return
  const len = Math.floor(ac.sampleRate * duration)
  const buf = ac.createBuffer(1, len, ac.sampleRate)
  const d = buf.getChannelData(0)
  let last = 0
  for (let i = 0; i < len; i++) {
    if (i % 6 === 0) last = Math.random() * 2 - 1 // crushed noise
    d[i] = last * (1 - i / len)
  }
  const src = ac.createBufferSource()
  const g = ac.createGain()
  g.gain.value = v * 0.18
  src.buffer = buf
  src.connect(g)
  g.connect(ac.destination)
  src.start(ac.currentTime + t)
}

const SOUNDS: Record<SfxName, () => void> = {
  rattle: () => {
    for (let i = 0; i < 5; i++) noise(0.03, 0.4, i * 0.05)
  },
  land: () => play([{ f: 180, t: 0, d: 0.06, type: 'triangle', v: 0.8, slide: 90 }]),
  hit: () => {
    noise(0.12, 0.8)
    play([{ f: 220, t: 0, d: 0.1, slide: 60 }])
  },
  super: () => {
    noise(0.18, 1)
    play([
      { f: 330, t: 0, d: 0.08, slide: 110 },
      { f: 660, t: 0.07, d: 0.12, slide: 180 },
    ])
  },
  faint: () => play([{ f: 440, t: 0, d: 0.6, type: 'square', slide: 60 }]),
  levelup: () =>
    play([
      { f: 523, t: 0, d: 0.1 },
      { f: 659, t: 0.1, d: 0.1 },
      { f: 784, t: 0.2, d: 0.1 },
      { f: 1047, t: 0.3, d: 0.25 },
    ]),
  catch: () =>
    play([
      { f: 784, t: 0, d: 0.08 },
      { f: 988, t: 0.09, d: 0.08 },
      { f: 1175, t: 0.18, d: 0.08 },
      { f: 1568, t: 0.3, d: 0.3, type: 'triangle' },
    ]),
  gold: () =>
    play([
      { f: 988, t: 0, d: 0.06 },
      { f: 1319, t: 0.06, d: 0.18 },
    ]),
  button: () => play([{ f: 880, t: 0, d: 0.03, v: 0.3 }]),
  error: () =>
    play([
      { f: 196, t: 0, d: 0.1 },
      { f: 147, t: 0.11, d: 0.16 },
    ]),
  // A hidden talent at work (docs/51): a quick glint, up and back, under the hit's sounds.
  talent: () =>
    play([
      { f: 1319, t: 0, d: 0.05, type: 'triangle', v: 0.6 },
      { f: 1760, t: 0.05, d: 0.05, type: 'triangle', v: 0.6 },
      { f: 2349, t: 0.1, d: 0.16, type: 'triangle', v: 0.5 },
    ]),
  heal: () =>
    play([
      { f: 523, t: 0, d: 0.12, type: 'triangle' },
      { f: 659, t: 0.12, d: 0.12, type: 'triangle' },
      { f: 784, t: 0.24, d: 0.12, type: 'triangle' },
      { f: 1047, t: 0.36, d: 0.3, type: 'triangle' },
    ]),
}

export function sfx(name: SfxName) {
  tapSound('sfx', name)
  if (!enabled) return
  try {
    SOUNDS[name]()
  } catch {
    /* audio is best-effort */
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// The animation cues (src/fx timelines): each one a named sound built from two primitives, a tone and a filtered
// noise burst, scheduled `at` seconds ahead. Same switch as every other sound (`settings.sound`).

interface ToneOpts {
  type?: OscillatorType
  vol?: number
  at?: number
  slide?: number
  attack?: number
}
interface NoiseOpts {
  vol?: number
  at?: number
  freq?: number
  q?: number
  slide?: number
  type?: BiquadFilterType
}

export function tone(freq: number, dur: number, { type = 'square', vol = 0.06, at = 0, slide = 0, attack = 0.005 }: ToneOpts = {}) {
  const a = audio()
  if (!a) return
  const t0 = a.currentTime + at
  const o = a.createOscillator()
  const v = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t0)
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur)
  v.gain.setValueAtTime(0, t0)
  v.gain.linearRampToValueAtTime(vol, t0 + attack)
  v.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  o.connect(v).connect(a.destination)
  o.start(t0)
  o.stop(t0 + dur + 0.02)
}

export function hiss(dur: number, { vol = 0.08, at = 0, freq = 1200, q = 0.8, slide = 0, type = 'bandpass' }: NoiseOpts = {}) {
  const a = audio()
  if (!a) return
  const t0 = a.currentTime + at
  const n = Math.ceil(a.sampleRate * dur)
  const buf = a.createBuffer(1, n, a.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
  const s = a.createBufferSource()
  s.buffer = buf
  const f = a.createBiquadFilter()
  f.type = type
  f.frequency.setValueAtTime(freq, t0)
  if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur)
  f.Q.value = q
  const v = a.createGain()
  v.gain.setValueAtTime(vol, t0)
  v.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  s.connect(f).connect(v).connect(a.destination)
  s.start(t0)
}

/**
 * The Pokémon Center's jingle, the games' own heal tune read off a recording: "ding-dong" three times, then the high
 * note held (B5 G♯5 B5 G♯5 B5 G♯5 E6), each with the harmony under it (E5, G♯4, and E4 under the last). Then the
 * evolution and hatching fanfares.
 */
const CENTER_MELODY = [988, 831, 988, 831, 988, 831, 1319]
const CENTER_HARMONY = [659, 415, 659, 415, 659, 415, 330]
const EVOLVE_FANFARE = [523, 659, 784, 1047, 784, 1047]
const HATCH_FANFARE = [784, 988, 1175, 1568]
const TRADE_JINGLE = [659, 784, 988, 1319]
const GIFT_FANFARE = [659, 880, 1047, 1319]

/** The timelines' sounds, by cue. `n` varies a sound inside a series (each Razor Leaf chip a step higher). */
const FX_SOUNDS = {
  'fire.inhale': () => hiss(0.45, { freq: 400, slide: 1200, vol: 0.05 }),
  'fire.stream': () => hiss(1.1, { freq: 900, type: 'lowpass', vol: 0.09 }),
  'fire.hit': () => hiss(0.25, { freq: 300, vol: 0.12 }),
  'water.charge': () => hiss(0.4, { freq: 2400, slide: -1200, vol: 0.04 }),
  'water.jet': () => hiss(1.05, { freq: 1800, q: 0.6, vol: 0.08 }),
  'leaf.chip': (n = 0) => tone(900 + n * 40, 0.05, { type: 'square', vol: 0.025 }),
  'leaf.slash': () => hiss(0.3, { freq: 3000, slide: -2000, vol: 0.08 }),
  'thunder.charge': () => hiss(0.6, { freq: 3000, q: 4, vol: 0.03 }),
  'thunder.strike': () => {
    hiss(0.3, { freq: 2500, slide: -2200, vol: 0.1 })
    tone(70, 0.3, { type: 'sawtooth', vol: 0.05, slide: -30 })
  },
  'psychic.focus': () => {
    tone(220, 1.4, { type: 'sine', vol: 0.05, slide: 220 })
    tone(223, 1.4, { type: 'sine', vol: 0.04, slide: 260 })
  },
  'psychic.slam': () => hiss(0.35, { freq: 500, vol: 0.1 }),
  'catch.throw': () => hiss(0.3, { freq: 1500, slide: 1500, vol: 0.04 }),
  'catch.open': () => tone(500, 0.3, { type: 'square', vol: 0.04, slide: 700 }),
  'catch.close': () => tone(1200, 0.06, { vol: 0.04 }),
  'catch.wobble': () => tone(180, 0.05, { type: 'square', vol: 0.06 }),
  'catch.settle': () => tone(140, 0.04, { type: 'square', vol: 0.05 }),
  'catch.gotcha': () => {
    tone(880, 0.12, { vol: 0.05 })
    tone(1320, 0.3, { vol: 0.05, at: 0.12 })
  },
  'catch.break': () => hiss(0.25, { freq: 900, vol: 0.1 }),
  // The Bait lands beside the ball (docs/25): a soft plop, then a little two-note "ooh".
  'catch.bait': () => {
    tone(260, 0.06, { type: 'square', vol: 0.05, slide: -80 })
    tone(660, 0.08, { vol: 0.03, at: 0.12 })
    tone(880, 0.12, { vol: 0.03, at: 0.2 })
  },
  // Broke free but stays put (Capture Luck): a short, cheeky hop.
  'catch.stay': () => tone(520, 0.08, { type: 'square', vol: 0.04, slide: 260 }),
  // Trick or Treat (docs/29): a Treat tossed and eaten, the gauge ticking up, and the ghost fading into the night.
  'trick.toss': () => tone(520, 0.22, { type: 'triangle', vol: 0.04, slide: 420 }),
  'trick.munch': () => {
    hiss(0.05, { freq: 900, vol: 0.06 })
    hiss(0.05, { freq: 700, vol: 0.06, at: 0.1 })
    tone(784, 0.1, { type: 'square', vol: 0.03, at: 0.2 })
  },
  'trick.fill': (n = 0) => tone(440 + n * 30, 0.04, { type: 'square', vol: 0.025 }),
  'trick.flee': () => {
    tone(660, 0.7, { type: 'triangle', vol: 0.05, slide: -480 })
    tone(668, 0.7, { type: 'sine', vol: 0.04, slide: -500 })
  },
  'legend.pulse': () => tone(55, 0.3, { type: 'sine', vol: 0.12 }),
  'legend.shatter': () => hiss(0.6, { freq: 4000, slide: -3500, vol: 0.05 }),
  'legend.heart': () => tone(48, 0.25, { type: 'sine', vol: 0.14 }),
  'legend.roar': () => {
    tone(180, 0.9, { type: 'sawtooth', vol: 0.07, slide: -120 })
    tone(184, 0.9, { type: 'sawtooth', vol: 0.05, slide: -130 })
    hiss(0.8, { freq: 600, type: 'lowpass', vol: 0.1 })
  },
  'ball.pop': () => tone(700, 0.15, { vol: 0.04, slide: 500 }),
  'center.place': (n = 0) => tone(660 + n * 70, 0.06, { vol: 0.03 }),
  // 8-bit: a square lead over a triangle harmony, a short attack, the last note held.
  'center.note': (n = 0) => {
    const i = n % CENTER_MELODY.length
    const long = i === CENTER_MELODY.length - 1
    tone(CENTER_MELODY[i]!, long ? 0.7 : 0.22, { type: 'square', vol: 0.05, attack: 0.004 })
    tone(CENTER_HARMONY[i]!, long ? 0.7 : 0.22, { type: 'triangle', vol: 0.07, attack: 0.004 })
    if (long) tone(988, 0.7, { type: 'square', vol: 0.025, attack: 0.004 })
  },
  'evolve.white': () => tone(392, 0.4, { type: 'triangle', vol: 0.05, slide: 200 }),
  'evolve.touch': () => tone(1319, 0.2, { type: 'square', vol: 0.04 }),
  'evolve.swap': (n = 0) => tone(330 + n * 26, 0.06, { type: 'square', vol: 0.03 }),
  'evolve.burst': () => {
    hiss(0.5, { vol: 0.08, freq: 2400 })
    tone(1047, 0.5, { type: 'square', vol: 0.04 })
  },
  'evolve.fanfare': (n = 0) => tone(EVOLVE_FANFARE[n]!, n === 5 ? 0.6 : 0.12, { type: 'square', vol: 0.045 }),
  'hatch.wobble': () => hiss(0.04, { vol: 0.05, freq: 900 }),
  'hatch.crack': () => hiss(0.08, { vol: 0.07, freq: 4200 }),
  'hatch.burst': () => {
    hiss(0.35, { vol: 0.09, freq: 3000 })
    tone(1568, 0.3, { type: 'square', vol: 0.035 })
  },
  'hatch.fanfare': (n = 0) => tone(HATCH_FANFARE[n]!, n === 3 ? 0.5 : 0.12, { type: 'square', vol: 0.045 }),
  // A shiny hatchling: the two-tone chime (B6, then E7), as the stars ring out.
  'hatch.shiny': (n = 0) => tone(n ? 2637 : 1976, n ? 0.2 : 0.12, { type: 'square', vol: n ? 0.03 : 0.035 }),
  // A gift (docs/15 §23): it falls and lands, wobbles, the bow springs, the lid pops, each thing rises out, a fanfare.
  'gift.drop': () => tone(1100, 0.45, { type: 'triangle', vol: 0.03, slide: -650 }),
  'gift.land': () => hiss(0.1, { freq: 420, vol: 0.07 }),
  'gift.wobble': () => hiss(0.04, { vol: 0.05, freq: 700 }),
  'gift.untie': () => {
    tone(660, 0.12, { type: 'square', vol: 0.03, slide: 500 })
    hiss(0.12, { freq: 2600, vol: 0.04 })
  },
  'gift.pop': () => {
    hiss(0.35, { vol: 0.09, freq: 2800 })
    tone(1319, 0.3, { type: 'square', vol: 0.035, slide: 300 })
  },
  'gift.item': (n = 0) => tone(784 * Math.pow(2, (n % 6) / 6), 0.14, { type: 'square', vol: 0.035, slide: 400 }),
  'gift.shiny': () => tone(2637, 0.2, { type: 'triangle', vol: 0.04 }),
  'gift.fanfare': (n = 0) => tone(GIFT_FANFARE[n]!, n === 3 ? 0.5 : 0.12, { type: 'square', vol: 0.045 }),
  // The Gift card (docs/64 §4.0): a present lands, wobbles, grows a step higher each level (a rising chime, the
  // level's note), strains, rips and bursts (a crunch and a puff), or opens (the gifts' own untie and pop, then a
  // chime per thing). Delibird's present (§4.2) bursts with a bigger bang.
  'present.land': () => hiss(0.08, { freq: 500, vol: 0.06 }),
  'present.wobble': () => hiss(0.04, { vol: 0.045, freq: 760 }),
  'present.grow': (n = 1) => {
    const f = 523 * Math.pow(2, (Math.min(6, n) - 1) / 6)
    tone(f, 0.08, { type: 'square', vol: 0.035 })
    tone(f * 1.5, 0.08, { type: 'square', vol: 0.03, at: 0.07 })
    tone(f * 2, 0.16, { type: 'triangle', vol: 0.04, at: 0.14 })
  },
  'present.strain': () => tone(196, 0.35, { type: 'sawtooth', vol: 0.03, slide: 90 }),
  'present.rip': () => hiss(0.1, { vol: 0.08, freq: 3600, slide: -1800 }),
  'present.break': () => {
    hiss(0.4, { vol: 0.1, freq: 1400, slide: -1000 })
    tone(330, 0.3, { type: 'square', vol: 0.04, slide: -200 })
  },
  'present.burst': () => {
    hiss(0.6, { vol: 0.11, freq: 2400, slide: -1600 })
    tone(1047, 0.5, { type: 'square', vol: 0.04, slide: 500 })
    tone(1568, 0.4, { type: 'triangle', vol: 0.04, at: 0.12 })
  },
  'present.untie': () => {
    tone(660, 0.12, { type: 'square', vol: 0.03, slide: 500 })
    hiss(0.12, { freq: 2600, vol: 0.04 })
  },
  'present.open': () => {
    hiss(0.3, { vol: 0.08, freq: 2800 })
    tone(1319, 0.3, { type: 'square', vol: 0.035, slide: 300 })
  },
  'present.item': (n = 0) => tone(784 * Math.pow(2, (n % 6) / 6), 0.14, { type: 'square', vol: 0.035, slide: 400 }),
  // A trade (docs/23): drawn into the ball, up the link, the other ball down it, open, and a short jingle.
  'trade.recall': () => tone(880, 0.25, { type: 'triangle', vol: 0.04, slide: -500 }),
  'trade.shut': () => hiss(0.06, { freq: 900, vol: 0.06 }),
  'trade.up': () => {
    hiss(0.45, { freq: 700, slide: 2600, vol: 0.05 })
    tone(392, 0.4, { type: 'square', vol: 0.03, slide: 600 })
  },
  'trade.wipe': () => hiss(0.25, { freq: 1800, slide: -1300, vol: 0.035 }),
  // The balls come out of their gates: a rising hum along the cable.
  'trade.link': () => {
    tone(523, 0.9, { type: 'triangle', vol: 0.035, slide: 260 })
    tone(784, 0.9, { type: 'square', vol: 0.015, slide: 390, at: 0.05 })
  },
  // They cross: a bright chord over a soft burst.
  'trade.cross': () => {
    hiss(0.35, { freq: 3200, vol: 0.05 })
    tone(1319, 0.5, { type: 'square', vol: 0.03 })
    tone(1661, 0.5, { type: 'triangle', vol: 0.04, at: 0.03 })
    tone(1976, 0.6, { type: 'triangle', vol: 0.035, at: 0.06 })
  },
  'trade.down': () => tone(1047, 0.45, { type: 'square', vol: 0.03, slide: -650 }),
  'trade.land': () => hiss(0.08, { freq: 500, vol: 0.06 }),
  'trade.open': () => {
    hiss(0.3, { vol: 0.06, freq: 2200 })
    tone(1319, 0.25, { type: 'square', vol: 0.035 })
  },
  'trade.shiny': (n = 0) => tone(n ? 2093 : 1568, 0.18, { type: 'triangle', vol: 0.04 }),
  'trade.jingle': (n = 0) => tone(TRADE_JINGLE[n]!, n === 3 ? 0.4 : 0.1, { type: 'square', vol: 0.04 }),
  // Mega Evolution and Gigantamax are the biggest moments of a fight: layered chords, a sub boom and a rising charge,
  // not single beeps.
  'mega.key': () => {
    tone(1568, 0.25, { type: 'square', vol: 0.05 })
    tone(2093, 0.3, { type: 'triangle', vol: 0.05, at: 0.06 })
  },
  'mega.beam': () => {
    tone(392, 0.7, { type: 'sawtooth', vol: 0.05, slide: 700 })
    tone(523, 0.7, { type: 'triangle', vol: 0.07, slide: 900 })
    hiss(0.6, { freq: 2400, vol: 0.05, slide: 2000 })
  },
  'mega.orb': () => {
    tone(196, 0.8, { type: 'sawtooth', vol: 0.06, slide: 400 })
    tone(392, 0.8, { type: 'triangle', vol: 0.07, slide: 520 })
  },
  'mega.swap': (n = 0) => tone(440 + n * 45, 0.06, { type: 'square', vol: 0.04 }),
  // A Z-Move (docs/35): the power gathering in a rising sweep, then a bright chord as the Z blazes.
  'z.charge': () => {
    tone(262, 0.7, { type: 'sawtooth', vol: 0.045, slide: 780 })
    hiss(0.6, { freq: 1200, vol: 0.04, slide: 2600 })
  },
  'z.blaze': () => {
    tone(1047, 0.35, { type: 'square', vol: 0.045 })
    tone(1568, 0.4, { type: 'triangle', vol: 0.05, at: 0.05 })
    hiss(0.3, { freq: 3000, vol: 0.05, slide: -2200 })
  },
  'mega.crack': () => {
    hiss(0.45, { freq: 2200, vol: 0.08 })
    tone(1760, 0.3, { type: 'square', vol: 0.035, slide: 800 })
  },
  'mega.burst': () => {
    hiss(0.9, { vol: 0.16, freq: 1200, slide: -900 })
    tone(55, 0.9, { type: 'sine', vol: 0.22, slide: -20 })
    tone(110, 0.7, { type: 'sawtooth', vol: 0.06, slide: -40 })
    ;[784, 988, 1175].forEach((f) => tone(f, 0.6, { type: 'square', vol: 0.035 }))
  },
  'mega.fanfare': (n = 0) => {
    const f = [659, 784, 1047, 1319][n]!
    const d = n === 3 ? 0.8 : 0.13
    tone(f, d, { type: 'square', vol: 0.055 })
    tone(f * 0.75, d, { type: 'square', vol: 0.03 })
    tone(f / 2, d, { type: 'triangle', vol: 0.06 })
  },
  'gmax.recall': () => tone(880, 0.35, { type: 'triangle', vol: 0.06, slide: -600 }),
  'gmax.grow': () => {
    tone(82, 1.1, { type: 'sawtooth', vol: 0.06, slide: 260 })
    tone(41, 1.1, { type: 'sine', vol: 0.16, slide: 120 })
    hiss(1.0, { freq: 300, vol: 0.06, slide: 900 })
  },
  'gmax.throw': () => hiss(0.4, { freq: 900, vol: 0.08, slide: 1200 }),
  'gmax.open': () => {
    tone(220, 0.9, { type: 'square', vol: 0.05, slide: -100 })
    tone(55, 0.9, { type: 'sine', vol: 0.18 })
  },
  'gmax.step': () => {
    hiss(0.3, { freq: 160, vol: 0.16 })
    tone(45, 0.35, { type: 'sine', vol: 0.25, slide: -15 })
  },
  'gmax.reveal': () => {
    hiss(1.1, { freq: 160, vol: 0.18 })
    tone(49, 1.2, { type: 'sine', vol: 0.25 })
    tone(98, 1.0, { type: 'sawtooth', vol: 0.07 })
    ;[196, 247, 294].forEach((f) => tone(f, 0.9, { type: 'square', vol: 0.03 }))
  },
  'gmax.fanfare': (n = 0) => {
    const f = [392, 494, 587, 784][n]!
    const d = n === 3 ? 0.85 : 0.14
    tone(f, d, { type: 'square', vol: 0.055 })
    tone(f * 0.75, d, { type: 'square', vol: 0.03 })
    tone(f / 4, d, { type: 'sawtooth', vol: 0.05 })
  },
  'gmax.shrink': () => {
    tone(440, 0.6, { type: 'triangle', vol: 0.06, slide: -320 })
    hiss(0.5, { freq: 1200, vol: 0.05, slide: -900 })
  },
  'form.flash': () => tone(1047, 0.25, { type: 'square', vol: 0.04 }),
  'starter.drop': () => tone(1200, 0.5, { type: 'triangle', vol: 0.03, slide: -700 }),
  'starter.land': () => hiss(0.08, { freq: 500, vol: 0.06 }),
  'starter.open': () => tone(880, 0.12, { type: 'square', vol: 0.04 }),
  'starter.fanfare': (n = 0) => tone([523, 659, 784, 1047][n]!, 0.12, { type: 'square', vol: 0.04 }),
  // Distortion World's portal run (docs/28): the breach tearing open (a falling rumble under a rising hiss), and a
  // portal closing (a short downward chime).
  'portal.breach': () => {
    hiss(1.4, { freq: 300, slide: 2400, vol: 0.07 })
    tone(110, 1.2, { type: 'sawtooth', vol: 0.04, slide: -60 })
    tone(220, 0.5, { type: 'square', vol: 0.03, at: 0.6, slide: -140 })
  },
  'portal.close': () => {
    tone(988, 0.1, { type: 'triangle', vol: 0.05 })
    tone(659, 0.1, { type: 'triangle', vol: 0.05, at: 0.1 })
    tone(330, 0.22, { type: 'triangle', vol: 0.05, at: 0.2 })
  },
  // Darkrai's nightmare (docs/30): night falling (two detuned notes sliding down), a breath on the neck (a low hiss
  // swelling twice), the shadow gathering (a dark hum rising), its beams (a falling zap over a rush of noise), and
  // waking up (a soft chime climbing, dawn).
  'nightmare.fall': () => {
    tone(330, 1.4, { type: 'triangle', vol: 0.05, slide: -170 })
    tone(336, 1.4, { type: 'sine', vol: 0.04, slide: -180 })
  },
  'nightmare.breath': () => {
    hiss(0.55, { freq: 260, type: 'lowpass', vol: 0.09 })
    hiss(0.7, { freq: 220, type: 'lowpass', vol: 0.1, at: 0.6 })
  },
  'nightmare.charge': () => {
    tone(70, 0.55, { type: 'sawtooth', vol: 0.05, slide: 90 })
    hiss(0.55, { freq: 300, slide: 900, vol: 0.04 })
  },
  'nightmare.beam': () => {
    tone(880, 0.32, { type: 'sawtooth', vol: 0.04, slide: -700 })
    hiss(0.35, { freq: 1800, slide: -1500, vol: 0.08 })
  },
  'nightmare.wake': () => {
    tone(523, 0.18, { type: 'triangle', vol: 0.04 })
    tone(784, 0.18, { type: 'triangle', vol: 0.04, at: 0.16 })
    tone(1047, 0.45, { type: 'triangle', vol: 0.045, at: 0.32 })
  },
  // The race of time and space (docs/64 §4.4): the clock's tick (a dry click, higher in its last 30 s), the rift
  // tearing space open (a rising hiss over a wobbling hum), a gate taken (two quick notes up), a time shard (a bright
  // glassy chime climbing) and time and space settling at the win (a low bell under a chord).
  'race.tick': (n = 0) => tone(n ? 1760 : 1320, 0.03, { type: 'square', vol: n ? 0.035 : 0.025 }),
  'race.rift': () => {
    hiss(1.1, { freq: 500, slide: 2600, vol: 0.06 })
    tone(150, 1.0, { type: 'triangle', vol: 0.04, slide: 60 })
    tone(156, 1.0, { type: 'sine', vol: 0.03, slide: 50 })
  },
  'race.gate': () => {
    tone(659, 0.07, { type: 'square', vol: 0.04 })
    tone(988, 0.12, { type: 'square', vol: 0.04, at: 0.07 })
  },
  'race.shard': () => {
    tone(1568, 0.08, { type: 'triangle', vol: 0.045 })
    tone(2093, 0.08, { type: 'triangle', vol: 0.045, at: 0.07 })
    tone(2637, 0.22, { type: 'triangle', vol: 0.04, at: 0.14 })
  },
  'race.settle': () => {
    tone(131, 1.2, { type: 'triangle', vol: 0.06 })
    tone(523, 0.9, { type: 'triangle', vol: 0.035, at: 0.1 })
    tone(659, 0.9, { type: 'triangle', vol: 0.03, at: 0.2 })
    tone(784, 1.0, { type: 'triangle', vol: 0.03, at: 0.3 })
  },
  // Crown Shrine's whiteout (docs/64 §4.3): the blizzard rolling in (a long wind rising), the eyes glowing in the
  // crown tree, a bonfire catching (a crackle and a warm low note), the tree shaking its snow off, the blizzard
  // lifting (the wind falling away into a bright major chord).
  'whiteout.wind': () => {
    hiss(2.2, { freq: 500, slide: 900, q: 1.4, vol: 0.06 })
    hiss(2.0, { freq: 1400, slide: -600, q: 2, vol: 0.03, at: 0.3 })
  },
  'whiteout.eyes': () => {
    tone(1568, 0.12, { type: 'square', vol: 0.025 })
    tone(1568, 0.12, { type: 'square', vol: 0.025, at: 0.16 })
    tone(98, 0.6, { type: 'sawtooth', vol: 0.04, at: 0.1 })
  },
  'whiteout.fire': () => {
    for (let i = 0; i < 6; i++) hiss(0.04, { freq: 2600 - i * 180, vol: 0.05, at: i * 0.07 + (i % 2) * 0.02 })
    tone(196, 0.9, { type: 'triangle', vol: 0.035, at: 0.1 })
    tone(294, 0.7, { type: 'triangle', vol: 0.025, at: 0.3 })
  },
  'whiteout.shake': () => {
    hiss(0.9, { freq: 320, type: 'lowpass', vol: 0.1 })
    tone(60, 0.6, { type: 'sawtooth', vol: 0.05, slide: -20 })
  },
  'whiteout.lift': () => {
    hiss(1.4, { freq: 900, slide: -700, vol: 0.05 })
    tone(523, 0.3, { type: 'triangle', vol: 0.035, at: 0.6 })
    tone(659, 0.3, { type: 'triangle', vol: 0.035, at: 0.72 })
    tone(784, 0.7, { type: 'triangle', vol: 0.04, at: 0.84 })
  },
  // Tracks in the Snow (docs/64 §4.1): the winter wind (a soft high hiss swelling), a leap (a quick rising whistle), a
  // bush rustling (two short bursts of noise, as branches), the snow falling (a long hush), Stantler found (a bright
  // two-note bell, a sleigh's) and Stantler bolting (hooves: three quick low taps).
  'tracks.wind': () => {
    hiss(1.6, { freq: 2400, type: 'highpass', vol: 0.025 })
    hiss(1.2, { freq: 700, slide: 300, vol: 0.02, at: 0.5 })
  },
  'tracks.leap': () => tone(440, 0.3, { type: 'triangle', vol: 0.035, slide: 520 }),
  'tracks.rustle': () => {
    hiss(0.12, { freq: 3200, vol: 0.06 })
    hiss(0.14, { freq: 2600, vol: 0.05, at: 0.13 })
  },
  'tracks.snow': () => hiss(1.4, { freq: 5200, type: 'highpass', vol: 0.03 }),
  'tracks.found': () => {
    tone(1319, 0.12, { type: 'triangle', vol: 0.04 })
    tone(1760, 0.3, { type: 'triangle', vol: 0.04, at: 0.1 })
  },
  'tracks.bolt': () => {
    for (const at of [0, 0.08, 0.16]) tone(140, 0.05, { type: 'square', vol: 0.04, at, slide: -40 })
  },
  // The Underground (docs/34): a pickaxe's clink on rock (lower and heavier the bigger the roll), the wall rumbling
  // down, and a little chime when something is dug out whole.
  'ug.strike': (n = 1) => {
    tone(1400 - n * 300, 0.05, { type: 'square', vol: 0.05, slide: -200 })
    hiss(0.08 + n * 0.03, { freq: 900 - n * 150, vol: 0.06 + n * 0.02 })
  },
  'ug.collapse': () => {
    hiss(0.9, { freq: 220, type: 'lowpass', vol: 0.14 })
    tone(90, 0.7, { type: 'sawtooth', vol: 0.05, slide: -50 })
  },
  'ug.found': () => {
    tone(1047, 0.08, { type: 'triangle', vol: 0.04 })
    tone(1568, 0.2, { type: 'triangle', vol: 0.04, at: 0.08 })
  },
  // The juice pass (docs/34 §13): a 3's crack (a sharp high snap over a low thump), the stamp landing at the end (a
  // dull thud), a wall cleared (a quick rising fanfare), a haul card turning (a soft tick) and a new gauge (the rock
  // knitting back: quick rising clicks).
  'ug.crit': () => {
    hiss(0.05, { freq: 4200, type: 'highpass', vol: 0.08 })
    tone(70, 0.25, { type: 'sawtooth', vol: 0.06, slide: -30 })
  },
  'ug.stamp': () => {
    tone(110, 0.12, { type: 'square', vol: 0.06, slide: -60 })
    hiss(0.14, { freq: 300, type: 'lowpass', vol: 0.1 })
  },
  'ug.clear': () => {
    tone(523, 0.1, { type: 'square', vol: 0.035 })
    tone(659, 0.1, { type: 'square', vol: 0.035, at: 0.1 })
    tone(784, 0.1, { type: 'square', vol: 0.035, at: 0.2 })
    tone(1047, 0.4, { type: 'square', vol: 0.04, at: 0.3 })
  },
  'ug.reveal': () => tone(880, 0.05, { type: 'triangle', vol: 0.035, slide: 220 }),
  'ug.refill': () => {
    for (let i = 0; i < 5; i++) tone(500 + i * 120, 0.04, { type: 'square', vol: 0.03, at: i * 0.05 })
  },
  'impact.windup': () => hiss(0.2, { freq: 700, slide: 900, vol: 0.04 }),
  'impact.hit': () => {
    hiss(0.18, { freq: 420, vol: 0.12 })
    tone(150, 0.14, { type: 'square', vol: 0.05, slide: -80 })
  },
} satisfies Record<string, (n?: number) => void>

export type FxSound = keyof typeof FX_SOUNDS

export function fxSound(name: FxSound, n?: number) {
  tapSound('fx', name, n)
  if (!enabled) return
  try {
    FX_SOUNDS[name](n)
  } catch {
    /* audio is best-effort */
  }
}
