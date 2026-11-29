// The Elite Rebattle's gauntlet (docs/19 §5.3): each fight is a League battle on the region's League area, through
// the usual battle screens (/area). store/run.ts hands its K.O.s and losses to the rebattle rules when `run.rebattle`
// is set; these start a fight, move on to the next one and leave. Inside a small world, its own rebattle (docs/64
// §4.8), which the server confirms first for a signed-in player (world_rebattle_open(), migration 0160).
import { create } from 'zustand'
import {
  applyRebattleLoss,
  currentTier,
  eventUnlocked,
  hasAbleTeam,
  inWorldRegion,
  leagueArea,
  rebattleEncounter,
  regionOf,
  worldRebattleOn,
} from '@/engine'
import { t } from '@/i18n'
import { getSupabase } from '@/lib/supabase'
import { commitSave, initialRun, pushToast, useGame } from './game'

const KEEP_MS = 5 * 60 * 1000
let cached: { ok: boolean; at: number; user: string | null } | null = null

/** Forget the server's last answer (tests; a sign-in or out changes who asks). */
export function resetWorldRebattleCheck() {
  cached = null
}

/** The server allows a small world's rebattle for this player: true, false, or false when it can't be reached. */
export async function worldRebattleAllowed(): Promise<boolean> {
  const { data, auth } = useGame.getState()
  if (!worldRebattleOn(data)) return false
  // A guest's switch can only be "On for everyone" (eventOpenTo), which the content already says.
  if (auth.status !== 'signed_in') return true
  const user = auth.email ?? null
  if (cached && cached.user === user && Date.now() - cached.at < KEEP_MS) return cached.ok
  try {
    const client = await getSupabase()
    if (!client) return false
    const { data: ok, error } = await client.rpc('world_rebattle_open')
    if (error) return false
    cached = { ok: ok === true, at: Date.now(), user }
    return cached.ok
  } catch {
    return false
  }
}

/** START / CONTINUE: inside a small world the server says yes first; elsewhere the fight starts at once. */
export async function startRebattleChecked(): Promise<boolean> {
  const { save, data } = useGame.getState()
  if (save && inWorldRegion(save, data) && !(await worldRebattleAllowed())) {
    pushToast(t('ui.events.rebattle.closed'), 'bad')
    return false
  }
  return startRebattle()
}

/** A tier just cleared: its medal card waits on the rebattle page. */
export const useRebattleMedal = create<{ medal: { regionId: string; tier: number; gold: number } | null }>(() => ({ medal: null }))

/**
 * The live region's next gauntlet fight: its trainer's card, ready to engage. A team with nobody left standing (a fight
 * lost outside the gauntlet's own rules) starts the tier over, healed. False when there is nothing to fight.
 */
export function startRebattle(): boolean {
  const { data } = useGame.getState()
  let save = useGame.getState().save
  // Inside a small world no event reaches (docs/21), but its own rebattle while open (docs/64 §4.8).
  if (!save || (inWorldRegion(save, data) && !eventUnlocked('rebattle', save, data))) return false
  const regionId = regionOf(save)
  if (!hasAbleTeam(save)) {
    save = applyRebattleLoss(save, data, regionId)
    commitSave(save)
    // Extreme mode heals nobody: the team rests before it can fight again.
    if (!hasAbleTeam(save)) {
      pushToast(t('ui.extreme.restingToast'), 'bad')
      return false
    }
  }
  const encounter = rebattleEncounter(save, data, regionId)
  const league = leagueArea(data, regionId)
  if (!encounter || !league) return false
  useGame.setState({
    battle: null,
    run: { ...initialRun(), areaId: league.id, phase: 'preview', encounter, rebattle: { regionId, tier: currentTier(save, data, regionId) } },
  })
  return true
}

/** Back to the rebattle page: the gauntlet keeps its place (the next fight waits there). */
export function leaveRebattle(): void {
  const rebattle = useGame.getState().run.rebattle
  useGame.setState({ battle: null, run: { ...initialRun(), rebattle } })
}

/** The page is open again: whatever run brought the player here is over. */
export function clearRebattleRun(): void {
  const { run } = useGame.getState()
  if (run.rebattle && run.phase === 'idle') useGame.setState({ run: initialRun() })
}
