// A dev-only window on every sound the game asks for: scripts/trailer-snowglobe.ts listens (window.__soundTap) while it
// records a shot's frames, then lays the soundtrack on the very moments the game played them. Asked even while sound is
// off; compiled out of production builds.
export type SoundKind = 'sfx' | 'fx' | 'cry'

type Tap = (kind: SoundKind, name: string | number, n?: number) => void

export function tapSound(kind: SoundKind, name: string | number, n?: number) {
  if (!import.meta.env.DEV) return
  ;(globalThis as { __soundTap?: Tap }).__soundTap?.(kind, name, n)
}
