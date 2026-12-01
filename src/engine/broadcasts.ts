// Global messages (docs/69-GLOBAL-MESSAGES.md): the developer writes once, in Admin › Messages, a title, words (links
// and YouTube videos welcome: lib/richText.ts) and, if they like, gifts for everyone, for every player or only those
// holding so many badges, every region's together. Each player who qualifies finds it as a developer's message (docs/15
// §23: the gift under it, My messages, the Inbox count), and it pops up on Home. No switch, no rules and no INFO: the
// user's call, 2026-11-08.
//
// The server decides (migration 0143, broadcast_claim): it writes the player's copy of every message running that
// their badges reach, once. These are the same rules in the game's terms: the badge range, the limits the
// admin's form keeps to, and the tests that hold the engine and the SQL together.
import { LANGS, type Lang } from '@/i18n/langs'
import { isExtreme } from './extreme'
import { badgesHeld } from './liveEvents'
import type { GameData, SaveData } from './types'

export const BROADCAST_TITLE_MAX = 120
export const BROADCAST_BODY_MAX = 4000
/** A badge bound is a whole number from 0 to this (every region's badges together stay far below). */
export const BROADCAST_BADGES_MAX = 999

/** Who a message goes to: at least `minBadges` badges, and at most `maxBadges` when set (every region's together). */
export interface BroadcastAudience {
  minBadges: number
  maxBadges: number | null
}

/** This many badges are within the message's range (both ends included). */
export const broadcastReaches = (a: BroadcastAudience, badges: number): boolean =>
  badges >= a.minBadges && (a.maxBadges == null || badges <= a.maxBadges)

/** The range is one the server takes: whole numbers 0–999, the most no lower than the least. */
export const broadcastAudienceOk = (a: BroadcastAudience): boolean =>
  Number.isInteger(a.minBadges) &&
  a.minBadges >= 0 &&
  a.minBadges <= BROADCAST_BADGES_MAX &&
  (a.maxBadges == null ||
    (Number.isInteger(a.maxBadges) && a.maxBadges >= a.minBadges && a.maxBadges <= BROADCAST_BADGES_MAX))

/**
 * The game asks the server for the messages this player is owed from the main save: the Extreme save's badges aren't
 * the player's own count (they get theirs back in the main game). No switch: the user's call, 2026-11-08.
 */
export const broadcastsAsk = (save: SaveData): boolean => !isExtreme(save)

/** The badges the game tells the server: every region's, live and parked (the trainer card's count). */
export const broadcastBadges = (save: SaveData, data: GameData): number =>
  Math.min(BROADCAST_BADGES_MAX, badgesHeld(save, data))

/**
 * A message with an end date stops by itself then (migration 0163): no one new gets it, the copies sent stay. Null
 * runs until the admin stops it. An unreadable date counts as no end, as the server never holds one.
 */
export const broadcastEnded = (expiresAt: string | null, now: number): boolean => {
  const end = expiresAt == null ? NaN : Date.parse(expiresAt)
  return Number.isFinite(end) && now >= end
}

/** One language's version of a message: its own title and words (both, held to English's limits). */
export interface BroadcastText {
  title: string
  body: string
}

/** A message's other languages (migration 0164): any of them, none required. English is the message's own. */
export type BroadcastTranslations = Partial<Record<Exclude<Lang, 'en'>, BroadcastText>>

/** Every language a message can add to its English. */
export const BROADCAST_LANGS = LANGS.filter((l): l is Exclude<Lang, 'en'> => l !== 'en')

const textOk = (t: unknown): t is BroadcastText => {
  if (!t || typeof t !== 'object') return false
  const { title, body } = t as Record<string, unknown>
  return (
    typeof title === 'string' &&
    typeof body === 'string' &&
    title.trim().length >= 1 &&
    title.trim().length <= BROADCAST_TITLE_MAX &&
    body.trim().length >= 1 &&
    body.trim().length <= BROADCAST_BODY_MAX
  )
}

/** The translations are ones the server takes: known languages only, each with a title and words in bounds. */
export const broadcastTranslationsOk = (t: unknown): boolean =>
  !!t &&
  typeof t === 'object' &&
  !Array.isArray(t) &&
  Object.entries(t).every(
    ([lang, v]) =>
      (BROADCAST_LANGS as readonly string[]).includes(lang) &&
      textOk(v) &&
      Object.keys(v).every((k) => k === 'title' || k === 'body'),
  )

/**
 * The title and words a player reads in their language: its translation when the message has one, else the English.
 * Anything malformed in what the server sent reads as English.
 */
export const broadcastTextIn = (english: BroadcastText, translations: unknown, lang: Lang): BroadcastText => {
  if (lang === 'en' || !translations || typeof translations !== 'object') return english
  const t = (translations as Record<string, unknown>)[lang]
  return textOk(t) ? { title: t.title, body: t.body } : english
}
