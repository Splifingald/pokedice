// The developer's Ko-fi link, read by Discord's weekly post (the game shows no SUPPORT ME any more): on only when the
// admin switched it on, with a web address.
import { describe, expect, it } from 'vitest'
import { donationEnabled, donationUrl, type DonationConfig, type GameData } from '@/engine'
import { makeData } from '../fixtures'

const on = (patch: Partial<DonationConfig> = {}): GameData =>
  makeData({ donation: { enabled: true, kofiUrl: 'https://ko-fi.com/pokedice', monthlyGoal: 0, currency: 'EUR', startMonth: '', raisedBefore: 0, round: 0, ...patch } })

describe('the Ko-fi link', () => {
  it('is on only when switched on with a link', () => {
    expect(donationEnabled(on())).toBe(true)
    expect(donationEnabled(makeData())).toBe(false)
    expect(donationEnabled(on({ enabled: false }))).toBe(false)
    expect(donationEnabled(on({ kofiUrl: '' }))).toBe(false)
  })

  it('takes a web address only', () => {
    for (const kofiUrl of ['', '   ', 'ko-fi.com/x', 'javascript:alert(1)']) {
      expect(donationUrl(on({ kofiUrl }))).toBeNull()
      expect(donationEnabled(on({ kofiUrl }))).toBe(false)
    }
    expect(donationUrl(on({ kofiUrl: ' https://ko-fi.com/pokedice?ref=1 ' }))).toBe('https://ko-fi.com/pokedice?ref=1')
  })
})
