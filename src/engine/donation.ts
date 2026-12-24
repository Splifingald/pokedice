// The developer's Ko-fi page (Admin → Config): only Discord's weekly #support-me post reads it (docs/23 §11). The game
// itself shows no SUPPORT ME button or pop-up any more (the user's call, 2026-12-24).
import type { GameData } from './types'

/** A web address a link may open (nothing else: no javascript: or data: links). */
export const isDonationUrl = (url: string): boolean => /^https?:\/\/\S+$/i.test(url.trim())

/** The Ko-fi link, when it is a usable web address; null otherwise. */
export function donationUrl(data: GameData): string | null {
  const url = String(data.config.donation.kofiUrl ?? '').trim()
  return isDonationUrl(url) ? url : null
}

/** Switched on in Admin with a usable link: only then does the weekly post go out. */
export const donationEnabled = (data: GameData): boolean => data.config.donation.enabled && !!donationUrl(data)
