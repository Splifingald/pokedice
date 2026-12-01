// One page per special event (docs/18): /events/wheel, /events/raid, /events/rebattle, reached from its Home square.
// No tabs between events. The page opens on the event's banner: its picture, the back arrow, the title, the live status.
import type { ReactNode } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { EVENT_IDS, eventOn, eventUnlocked, inWorld, raidOverhaulRulesDue, type EventId } from '@/engine'
import { BackButton } from '@/components/PageHead'
import { useT } from '@/i18n/react'
import { countdown } from '@/lib/format'
import { useSeenOnOpen } from '@/lib/useSeenOnOpen'
import { useGame } from '@/store/game'
import { useTodayRaid } from '@/store/raid'
import { useWheelTickets } from '@/store/wheel'
import { currentTier, rebattleComplete, rebattleEncounter, regionOf } from '@/engine'
import { useRaidRun } from '@/store/raidBattle'
import { RaidPage } from './RaidPage'
import { RaidView } from './RaidView'
import { RebattlePage, tierName } from './RebattlePage'
import { EventPicture, eventRulesDue, markEventRead } from './shared'
import { seeRaidOverhaulRules } from './RaidRules'
import { cx } from '@/theme/util'
import { WheelPage } from './WheelPage'
import { WorldAwayPage } from './world'

const isEventId = (id: string | undefined): id is EventId =>
  !!id && (EVENT_IDS as readonly string[]).includes(id)

/** The banner: the event's picture with a plate on it, like the Day Care's yard. */
export function EventBanner({ id, status }: { id: EventId; status?: ReactNode }) {
  const { t } = useT()
  const data = useGame((s) => s.data)
  const navigate = useNavigate()
  return (
    <EventPicture
      id={id}
      data={data}
      className={cx(
        // Shorter on a short phone, so the stage and its dock fit under it (360×640).
        '-mx-3 -mt-4 min-h-[96px] shadow-[0_2px_0_rgb(var(--c-edge))] [@media(min-height:740px)]:min-h-[132px]',
        'lg:mx-0 lg:mt-0 lg:min-h-[120px] lg:shadow-card',
      )}
    >
      <div className="pixel-plate absolute left-2 top-2 z-[1] flex max-w-[calc(100%-16px)] items-center gap-0.5 pb-1.5 pl-1 pr-2.5 pt-0.5">
        <BackButton onClick={() => navigate('/home')} />
        <span className="grid min-w-0 gap-0.5">
          <h1 className="m-0 text-[24px] font-normal leading-none">{t(`ui.events.${id}.name`)}</h1>
          {status && (
            <small className="truncate font-pixel-sm text-[16px] leading-none text-muted">{status}</small>
          )}
        </span>
      </div>
    </EventPicture>
  )
}

/** The banner's live line: the wheel's next free ticket, the raid's time left, the rebattle's fight. */
function useEventStatus(id: EventId): string | undefined {
  const { t } = useT()
  const wheel = useWheelTickets()
  const raid = useTodayRaid()
  const save = useGame((s) => s.save)
  const data = useGame((s) => s.data)
  if (id === 'raid' && raid.raid && raid.msLeft != null)
    return t(raid.raid.caught ? 'ui.events.raid.newIn' : 'ui.events.raid.endsIn', {
      time: countdown(raid.msLeft),
    })
  if (id === 'wheel' && wheel.known)
    return wheel.msLeft == null
      ? t('ui.events.wheel.full')
      : t('ui.events.wheel.nextTicket', { time: countdown(wheel.msLeft) })
  if (id === 'rebattle' && save) {
    const region = regionOf(save)
    if (rebattleComplete(save, data, region))
      return t('ui.events.rebattle.medalTitle', { tier: tierName(t, data, 2) })
    const next = rebattleEncounter(save, data, region)
    if (next?.kind === 'gym')
      return `${tierName(t, data, currentTier(save, data, region))} · ${t('ui.events.rebattle.fightOf', { n: next.index, total: next.total })}`
  }
  return undefined
}

/** Each event's page lays itself out (stage and panel, docs/43 §5.11), its banner on top. */
function EventBody({ id, head }: { id: EventId; head: ReactNode }) {
  if (id === 'wheel') return <WheelPage head={head} />
  if (id === 'rebattle') return <RebattlePage head={head} />
  return <RaidPage head={head} />
}

export function EventsScreen() {
  const { id } = useParams()
  const save = useGame((s) => s.save)
  const data = useGame((s) => s.data)
  const raidRun = useRaidRun((s) => s.run)
  const { t } = useT()
  // Inside a small world no event reaches (docs/21): the page says to leave first. Its own rebattle does (docs/64 §4.8).
  if (isEventId(id) && save && inWorld(save, data) && eventOn(data, id) && !eventUnlocked(id, save, data))
    return <WorldAwayPage title={t(`ui.events.${id}.name`)} kind="events" />
  // A closed or unknown event goes back Home (a stale link, an event switched off in Admin).
  if (!isEventId(id) || !save || !eventUnlocked(id, save, data)) return <Navigate to="/home" replace />
  // A raid being fought takes the whole screen.
  if (id === 'raid' && raidRun?.source.kind === 'daily') return <RaidView key={raidRun.id} run={raidRun} />
  return <EventPage id={id} />
}

function EventPage({ id }: { id: EventId }) {
  const status = useEventStatus(id)
  const save = useGame((s) => s.save)
  const data = useGame((s) => s.data)
  // The event's rules are behind INFO at the page's foot; opening it is enough for Home's notice (docs/15 §20).
  useSeenOnOpen(eventRulesDue(id, save), () => markEventRead(id))
  useSeenOnOpen(id === 'raid' && !!save && raidOverhaulRulesDue(save, data), seeRaidOverhaulRules)
  return <EventBody id={id} head={<EventBanner id={id} status={status} />} />
}
