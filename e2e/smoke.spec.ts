import { expect, test, type Page } from '@playwright/test'
import { FAST, fakeSession, makeSave, mockSupabase, STORAGE_KEY } from './helpers'

/** Click the first visible, enabled button among `names` (exact accessible names). Returns the one clicked. */
async function clickAny(page: Page, names: string[]): Promise<string | null> {
  for (const name of names) {
    const btn = page.getByRole('button', { name, exact: true }).first()
    if ((await btn.isVisible().catch(() => false)) && (await btn.isEnabled().catch(() => false))) {
      await btn.click()
      return name
    }
  }
  return null
}

test('new game → first battle → win', async ({ page }) => {
  await mockSupabase(page)
  await page.addInitScript((s) => localStorage.setItem('pokedice.settings', s), FAST)
  await page.goto('/')
  await page.getByRole('button', { name: 'NEW GAME' }).click()
  // The rework: no intro and no character screen (Red, whose look and name change on the trainer card): the lab at
  // once, three Poké Balls on the table; the third holds Squirtle.
  await page.getByRole('button', { name: 'Poké Ball 3 of 3' }).click()
  await page.getByRole('button', { name: 'Pick Squirtle' }).click()
  // LET'S GO! waits for the tap (no button presses itself, 2026-10-27), then the first area.
  await page.getByRole('button', { name: /^let's go/i }).click()
  await expect(page).toHaveURL(/\/area$/)
  // Every round opens with its Pokémon Center, even at full HP (the user's call, 2026-10-27): CONTINUE moves on.
  await expect(page.getByText('Pokémon Center', { exact: true })).toBeVisible({ timeout: 15_000 })
  await page.getByRole('button', { name: 'CONTINUE', exact: true }).click()
  // The round's deck is shuffled: a find (or a Center card) can come before the first fight, so walk past it.
  const attack = page.getByRole('button', { name: 'ATTACK', exact: true })
  const reach = Date.now() + 20_000
  while (Date.now() < reach && !(await attack.isVisible())) {
    await clickAny(page, ['PICK IT UP', 'CONTINUE'])
    await page.waitForTimeout(80)
  }
  await expect(attack).toBeVisible()

  // The fight to its end; the result shows in the battle's panel, NEXT and BACK at its foot.
  const next = page.getByRole('button', { name: 'Next ▸', exact: true })
  const until = Date.now() + 90_000
  while (Date.now() < until) {
    if (await next.isVisible()) break
    await clickAny(page, ['ATTACK', 'CATCH', 'CONTINUE', 'TRY AGAIN', 'SKIP TURN'])
    await page.waitForTimeout(60)
  }
  await expect(next).toBeVisible()
  await expect(page.getByText(/\+\d+ XP/).first()).toBeVisible()
  // No badge yet: the leaderboard is locked.
  await page.goto('/leaderboard')
  await expect(page.getByText('Win your first badge to open the leaderboard')).toBeVisible()
})

test('buy an upgrade', async ({ page }) => {
  await mockSupabase(page)
  const save = makeSave(7, { gold: 500 })
  await page.addInitScript(
    ([s, f]) => {
      localStorage.setItem('pokedice.save', s!)
      localStorage.setItem('pokedice.settings', f!)
    },
    [JSON.stringify(save), FAST],
  )
  // Upgrades is the Mart's tab now (docs/43 §3): the old address opens it there.
  await page.goto('/upgrades')
  await expect(page).toHaveURL(/\/shop\?tab=upgrades/)
  await expect(page.getByRole('tab', { name: /^Upgrades/ })).toHaveAttribute('aria-selected', 'true')
  await page.getByRole('button', { name: /^₽5 Upgrade/ }).first().click() // Pair → Lv.2 costs 5
  await expect(page.getByLabel('495 Pokédollars').first()).toBeVisible()
  await expect(page.getByText(/\+3 damage.*\+4/).first()).toBeVisible()

  await page.getByRole('tab', { name: 'Dice Types' }).click()
  await page.getByRole('button', { name: /^₽10 Upgrade/ }).first().click()
  await expect(page.getByLabel('485 Pokédollars').first()).toBeVisible()
})

test('sign-in flow (mocked Supabase)', async ({ page }) => {
  const calls = await mockSupabase(page)
  await page.addInitScript((s) => localStorage.setItem('pokedice.settings', s), FAST)
  await page.goto('/')

  // 1. CONNECT starts the Google OAuth redirect through Supabase (Discord is off here, so there is no chooser).
  const [req] = await Promise.all([
    page.waitForRequest(/\/auth\/v1\/authorize\?provider=google/),
    page.getByRole('button', { name: 'Connect to back up your save' }).click(),
  ])
  expect(req.url()).toContain('redirect_to=')

  // 2. Coming back with a session: the local save is pushed (newest wins) and the admin link appears.
  const save = makeSave(4, { gold: 12 })
  await page.addInitScript(
    ([key, session, s, f]) => {
      localStorage.setItem(key!, session!)
      localStorage.setItem('pokedice.save', s!)
      localStorage.setItem('pokedice.settings', f!)
    },
    [STORAGE_KEY, JSON.stringify(fakeSession()), JSON.stringify(save), FAST],
  )
  await page.goto('/settings')
  await expect(page.getByText('Backed up with Google (admin@example.com).')).toBeVisible()
  await expect.poll(() => calls.some((c) => c.startsWith('POST /rest/v1/saves'))).toBe(true)
  // The day's one analytics call.
  await expect.poll(() => calls.filter((c) => c.startsWith('POST /rest/v1/rpc/player_ping')).length).toBe(1)

  // SYNC ONLINE at the bottom of the side bar: it just synced, so it rests for 15 minutes.
  const sync = page.getByRole('complementary').getByRole('button', { name: /Sync online/ })
  await expect(sync).toContainText('Last sync: just now')
  await expect(sync).toContainText(/Again in 1[45]:\d\d/)
  await expect(sync).toBeDisabled()

  // 3. The avatar's drawer: signed in, it offers Admin and no Connect.
  await page.getByRole('button', { name: 'Your trainer menu' }).click()
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Admin' })).toBeVisible()
  await expect(page.getByRole('dialog').getByRole('button', { name: 'CONNECT' })).toHaveCount(0)
  await page.keyboard.press('Escape')

  // 4. Disconnecting asks first, and keeps the local save.
  await page.getByRole('main').getByRole('button', { name: 'Disconnect' }).first().click()
  await page.getByRole('dialog').getByRole('button', { name: 'Disconnect' }).click()
  await expect(page.getByText(/local save is kept/)).toBeVisible()
  await page.goto('/home')
  await expect(page.getByRole('heading', { name: /^Exploring / })).toBeAttached()
})

test('the avatar drawer opens the profile, the guide and the settings', async ({ page }) => {
  await mockSupabase(page)
  const save = makeSave(4, { player: { name: 'Sam', character: 'red' } })
  await page.addInitScript(
    ([s, f]) => {
      localStorage.setItem('pokedice.save', s!)
      localStorage.setItem('pokedice.settings', f!)
    },
    [JSON.stringify(save), FAST],
  )
  await page.goto('/home')

  // The header shows the trainer: their look, their name and their badges.
  const avatar = page.getByRole('button', { name: 'Your trainer menu' })
  await expect(avatar).toHaveText('Sam0/8')

  // The avatar opens the trainer card, with the menu under it: CONNECT, and no Admin for a non-admin.
  await avatar.click()
  const card = page.getByRole('dialog', { name: 'Trainer card' })
  await expect(card).toBeVisible()
  await expect(card.getByRole('button', { name: 'Admin' })).toHaveCount(0)
  await expect(card.getByRole('button', { name: 'CONNECT' })).toBeVisible()

  // The card: the player's name and, among its numbers, the badges won in every region (none yet).
  await expect(card.getByText('Sam', { exact: true })).toBeVisible()
  // The card is compact (docs/43 §5.9): the badges as a chip beside the name; the other numbers fold behind Stats.
  await expect(card.getByRole('img', { name: 'Badges: 0' })).toBeVisible()
  await expect(card.getByRole('heading', { name: 'Badge case' })).toHaveCount(0)
  await page.keyboard.press('Escape')

  // The guide is the rules, in a modal rather than its own screen.
  await page.getByRole('button', { name: 'Your trainer menu' }).click()
  await page.getByRole('button', { name: 'How to play' }).click()
  await expect(page.getByRole('dialog', { name: 'How to play' })).toBeVisible()
  await page.keyboard.press('Escape')

  // Settings is a route, so the drawer closes behind it.
  await page.getByRole('button', { name: 'Your trainer menu' }).click()
  await page.getByRole('button', { name: 'Settings' }).click()
  await expect(page).toHaveURL(/\/settings$/)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
