// Dev route: every design-system component in every state (docs/15-UI-GUIDELINES.md). Check at 360 px and 1440 px.
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  DIE_TYPES,
  POKE_TYPES,
  STATUS_KINDS,
  deckSize,
  emptyProgress,
  emptyStatus,
  type AreaProgress,
  type DeckCard,
  type PokeType,
  type Species,
} from '@/engine'
import { Chip, LevelTag, NewTag, StatusChip } from '@/components/Chip'
import { CryButton } from '@/components/CryButton'
import { Dialogue } from '@/components/Dialogue'
import { Die, DieFaces } from '@/components/Die'
import { FaceDice, facesStatuses, StatusLines } from '@/components/FaceDice'
import { Gauge } from '@/components/Gauge'
import { GoldPill } from '@/components/GoldPill'
import { HpBar } from '@/components/HpBar'
import { ICONS, PixelIcon, type IconName } from '@/components/icons'
import { ItemSprite } from '@/components/ItemSprite'
import { Modal } from '@/components/Modal'
import { MonTile, TILE_GRID, TileTag } from '@/components/MonTile'
import { PageHead, Wallet } from '@/components/PageHead'
import { Panel } from '@/components/Panel'
import { PixelButton } from '@/components/PixelButton'
import { SearchSelect } from '@/components/SearchSelect'
import { FilterChips, SearchField, Seg } from '@/components/Segmented'
import { SortSelect, TypeSelect } from '@/components/TypeSelect'
import { RecommendedThumb } from '@/components/RecommendedThumb'
import { Medal } from '@/screens/events/RebattlePage'
import { RoundGauge } from '@/screens/area/RoundGauge'
import { Sheet } from '@/components/Sheet'
import { SpriteImg } from '@/components/SpriteImg'
import { StatusIcons } from '@/components/StatusIcons'
import { Toggle } from '@/components/Toggle'
import { TypeBadge, TypeSwatch } from '@/components/TypeBadge'
import { soundOn } from '@/save/storage'
import { pushToast, setSettings, useGame } from '@/store/game'
import { BattleBits } from './kitchen/BattleBits'
import { DoubleBits } from './kitchen/DoubleBits'
import { DayCareBits } from './kitchen/DayCareBits'
import { NicknameBits } from './kitchen/NicknameBits'
import { TradeKitBits } from './kitchen/TradeBits'
import { PushBits } from './kitchen/PushBits'
import { GeneralBits } from './kitchen/GeneralBits'
import { LooksBits } from './kitchen/LooksBits'
import { RulesBits } from './kitchen/RulesBits'
import { HomeBits } from './kitchen/HomeBits'
import { ExtremeBits } from './kitchen/ExtremeBits'
import { ExtremeCenterBits } from './kitchen/ExtremeCenterBits'
import { ExtremeRunBits } from './kitchen/ExtremeRunBits'
import { PartnerBits } from './kitchen/PartnerBits'
import { OnboardingBits } from './kitchen/OnboardingBits'
import { RaidBits, RaidOverhaulBits } from './kitchen/RaidBits'
import { WorldBits } from './kitchen/WorldBits'
import { PortalBits } from './kitchen/PortalBits'
import { PortalRaidBits } from './kitchen/PortalRaidBits'
import { NightmareBits } from './kitchen/NightmareBits'
import { NightmareRaidBits } from './kitchen/NightmareRaidBits'
import { TimeRaceBits } from './kitchen/TimeRaceBits'
import { WhiteoutBits } from './kitchen/WhiteoutBits'
import { TracksBits } from './kitchen/TracksBits'
import { GiftBits } from './kitchen/GiftBits'
import { InviteBits } from './kitchen/InviteBits'
import { WelcomeBackBits } from './kitchen/WelcomeBackBits'
import { BroadcastBits } from './kitchen/BroadcastBits'
import { SupportBits } from './kitchen/SupportBits'
import { TrickBits } from './kitchen/TrickBits'
import { GiftCardBits } from './kitchen/GiftCardBits'
import { WelcomeGiftBits } from './kitchen/WelcomeGiftBits'
import { SideQuestBits } from './kitchen/SideQuestBits'
import { FlavourBits } from './kitchen/FlavourBits'
import { UndergroundBits } from './kitchen/UndergroundBits'
import { FriendshipBits } from './kitchen/FriendshipBits'
import { FriendBattleBits } from './kitchen/FriendBattleBits'
import { CalendarBits } from './kitchen/CalendarBits'
import { HatchingDayBits } from './kitchen/HatchingDayBits'
import { TypeRushBits } from './kitchen/TypeRushBits'
import { BossBits } from './kitchen/BossBits'
import { DayNightBits } from './kitchen/DayNightBits'
import { TalentBits } from './kitchen/TalentBits'
import { OutfitBits } from './kitchen/OutfitBits'
import { AreaVersusBits } from './kitchen/AreaVersusBits'
import { IdleBits } from './kitchen/IdleBits'
import { SuggestionBits } from './kitchen/SuggestionBits'
import { ShinyDexBits } from './kitchen/ShinyDexBits'
import { UnownDexBits } from './kitchen/UnownDexBits'
import { RotomDexBits } from './kitchen/RotomDexBits'
import { PlayerCapBits } from './kitchen/PlayerCapBits'
import { TutorialBits } from './kitchen/TutorialBits'
import { LeagueBits } from './kitchen/LeagueBits'
import { DiceThrowBits } from './kitchen/DiceThrowBits'
import { FeelDiceBits } from './kitchen/FeelDiceBits'
import { HowToBits } from './kitchen/HowToBits'
import { PowersBits } from './kitchen/PowersBits'
import { ShellBits } from './kitchen/ShellBits'
import { DeepShellBits } from './kitchen/DeepShellBits'
import { TeamDeepBits } from './kitchen/TeamDeepBits'
import { PokedexDeepBits } from './kitchen/PokedexDeepBits'
import { EventsDeepBits } from './kitchen/EventsDeepBits'
import { SocialDeepBits } from './kitchen/SocialDeepBits'
import { AreaDeepBits } from './kitchen/AreaDeepBits'
import { BattleSidesBits } from './kitchen/BattleSidesBits'
import { MartDeepBits } from './kitchen/MartDeepBits'
import { RewardBits } from './kitchen/RewardBits'
import { HitFeelBits } from './kitchen/HitFeelBits'
import { FeelBits } from './kitchen/FeelBits'
import { TitleLogoBits } from './kitchen/TitleLogoBits'
import { ReworkBits } from './kitchen/ReworkBits'
import { RotateView } from '@/components/RotateCover'
import { SettingsOverlay } from '@/screens/Settings'
import { BadgeIcon, CrownIcon } from '@/components/BadgeIcon'
import { BoardRow } from '@/components/BoardRow'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Panel title={<h2 className="text-[24px] leading-none">{title}</h2>} className="mb-5">
      <div className="flex flex-wrap items-start gap-3">{children}</div>
    </Panel>
  )
}

const VARIANTS = ['primary', 'secondary', 'gold', 'success', 'danger', 'ghost', 'dark'] as const

/** The real setting, so the cry buttons' "off" state shows too. */
function SoundToggle() {
  const on = useGame((s) => soundOn(s.settings))
  return (
    <Toggle label="Sound" on={on} onChange={(v) => setSettings({ sound: v, sfx: v })} className="w-full max-w-md" />
  )
}

/** The round gauge in each state, on an area with a round of six or more cards. */
function RoundGaugeStates() {
  const data = useGame((s) => s.data)
  const area = data.areas.find((a) => deckSize(a) >= 6)
  if (!area) return null
  const n = deckSize(area)
  const mid: AreaProgress = { ...emptyProgress(), drawn: ['wild', 'center'], deck: Array<DeckCard>(n - 2).fill('wild') }
  const ahead: AreaProgress = {
    ...emptyProgress(),
    drawn: ['wild', 'trainer', 'wild'],
    deck: ['center', ...Array<DeckCard>(n - 4).fill('wild')],
  }
  const done: AreaProgress = { ...emptyProgress(), drawn: Array.from({ length: n }, (_, i) => (i % 3 ? 'wild' : 'trainer')) }
  // A Gift card met and one still to come (docs/64 §4.0), beside a Center and a real player's card.
  const gifts: AreaProgress = {
    ...emptyProgress(),
    drawn: ['wild', 'gift'],
    deck: ['versus', ...Array<DeckCard>(Math.max(0, n - 6)).fill('wild'), 'gift', 'center'],
  }
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <RoundGauge area={area} progress={mid} />
      <RoundGauge area={area} progress={emptyProgress()} />
      <RoundGauge area={area} progress={done} />
      <RoundGauge area={area} progress={gifts} />
      {/* A fight's strip (the card being played white) and Home's banner (the rest grey, a Center ahead). */}
      <div className="relative h-[14px] bg-panel">
        <RoundGauge area={area} progress={ahead} strip className="absolute inset-x-0 top-0" />
      </div>
      <div className="pixel-btn px-3 py-2">
        <RoundGauge area={area} progress={ahead} banner />
      </div>
      <div className="relative h-[14px] bg-panel">
        <RoundGauge area={area} progress={gifts} strip className="absolute inset-x-0 top-0" />
      </div>
      <div className="pixel-btn px-3 py-2">
        <RoundGauge area={area} progress={gifts} banner />
      </div>
      <div className="flex flex-col gap-1.5 border-t-[3px] border-edge bg-parchment px-3 py-2">
        <RoundGauge area={area} progress={mid} compact />
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-2.5">
          <PixelButton size="lg" className="px-2">
            Home
          </PixelButton>
          <PixelButton variant="primary" size="lg" className="px-2">
            Continue
          </PixelButton>
        </div>
      </div>
    </div>
  )
}

export function KitchenSink() {
  const data = useGame((s) => s.data)
  const settings = useGame((s) => s.settings)
  const [hp, setHp] = useState(80)
  const [gold, setGold] = useState(1240)
  const [roll, setRoll] = useState(0)
  const [selected, setSelected] = useState<number[]>([1])
  const [modal, setModal] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [settingsOver, setSettingsOver] = useState<null | 'fight' | 'free'>(null)
  const [mon, setMon] = useState<Species | null>(data.species[6] ?? null)
  const [gaugeVal, setGaugeVal] = useState(30)
  const [seg, setSeg] = useState<'combos' | 'dice'>('combos')
  const [filter, setFilter] = useState<'all' | 'catch' | 'secret' | 'cleared'>('all')
  const [q, setQ] = useState('')
  const [ksType, setKsType] = useState<PokeType | 'all'>('all')
  const [ksSort, setKsSort] = useState<'level' | 'dex' | 'az'>('level')
  const [toggle, setToggle] = useState(true)

  const faceFor = (t: (typeof DIE_TYPES)[number], i: number) => data.diceTypes[t]?.faces[(i + roll) % 6] ?? null
  const statusFace = (t: (typeof DIE_TYPES)[number]) => data.diceTypes[t]?.faces.find((f) => f.kind === 'status') ?? null

  return (
    <main className="mx-auto max-w-6xl px-3 py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-display">Kitchen sink</h1>
        <Link to="/kitchen-sink/fx" className="underline">
          FX lab ▶
        </Link>
        <div className="flex flex-wrap gap-2">
          <Seg
            label="Animations"
            value={settings.reducedMotion ? 'off' : (settings.animations ?? 'full')}
            onChange={(v) => setSettings(v === 'off' ? { reducedMotion: true } : { reducedMotion: false, animations: v })}
            options={[
              { id: 'full', label: 'Full' },
              { id: 'short', label: 'Short' },
              { id: 'off', label: 'None' },
            ]}
          />
          {/* Every component in both themes: flip this and scroll. */}
          <Seg
            label="Theme"
            value={settings.theme ?? 'light'}
            onChange={(v) => setSettings({ theme: v })}
            options={[
              { id: 'light', label: 'Light' },
              { id: 'dark', label: 'Dark' },
              { id: 'auto', label: 'Auto' },
            ]}
          />
          <Link to="/" className="pixel-btn flex min-h-[44px] items-center px-3 text-lg">
            Title
          </Link>
        </div>
      </div>

      <Section title="Frames">
        <Panel className="w-56">Panel: the 9-slice frame, a lip, a dithered shadow.</Panel>
        <Panel variant="dark" className="w-56">
          Dark panel
        </Panel>
        <Panel variant="dialogue" className="w-56">
          Dialogue frame, with its inner ring.
        </Panel>
        <Panel title="With a title" className="w-56">
          Body
        </Panel>
        <div className="pixel-plate w-56 px-2.5 pb-2.5 pt-1.5">
          <div className="flex items-center gap-2">
            <span className="text-[24px] leading-none">Safari Zone</span>
            <LevelTag level={24} className="ml-auto" />
          </div>
          <span className="font-pixel-sm text-[16px] text-muted">Plate: flat ring, clipped corners</span>
        </div>
        <div className="hatched w-56 p-3">Unavailable (dotted)</div>
      </Section>

      <Section title="PixelButton">
        {VARIANTS.map((v) => (
          <PixelButton key={v} variant={v}>
            {v}
          </PixelButton>
        ))}
        <div className="flex w-full flex-wrap items-end gap-3">
          <PixelButton size="sm">small</PixelButton>
          <PixelButton size="md">medium</PixelButton>
          <PixelButton size="lg" variant="primary">
            Large
          </PixelButton>
          <PixelButton size="xl" variant="primary" className="sheen">
            <PixelIcon name="play" size={24} />
            Continue
          </PixelButton>
          <PixelButton size="lg" variant="gold" className="sheen">
            New region
          </PixelButton>
          <PixelButton disabled>disabled</PixelButton>
          <PixelButton variant="primary" disabled>
            primary off
          </PixelButton>
          {/* Shut by a lock: still focusable, the reason in its name, a tap says it. */}
          <PixelButton shut="Finish the fight first">shut</PixelButton>
          <PixelButton size="sm" variant="danger" shut="Finish the fight first">
            Delete save
          </PixelButton>
        </div>
        {/* The tight case: a full-width button, the largest size, and the longest label a translation produces.
            The label shrinks to fit rather than running past the frame. */}
        <div className="w-[300px]" data-test="fit">
          <PixelButton size="lg" variant="success" className="w-full whitespace-nowrap">
            <PixelIcon name="map" size={20} />
            ALLER À LA NOUVELLE ZONE
          </PixelButton>
        </div>
      </Section>

      <Section title="CryButton">
        {/* A species, a Mega with its own cry, a form that borrows its species'. Gone while sound is off. */}
        {[
          [25, 'Pikachu'],
          [10034, 'Mega Charizard X'],
          [10103, 'Alolan Vulpix'],
        ].map(([dex, name]) => (
          <div key={dex} className="flex items-center gap-2">
            <CryButton dex={dex as number} name={name as string} />
            <span className="text-lg">{name}</span>
          </div>
        ))}
        <SoundToggle />
      </Section>

      <Section title="Chips · tags · toggle">
        {(['plain', 'gold', 'green', 'done', 'red', 'blue', 'lock', 'dark'] as const).map((tone) => (
          <Chip key={tone} tone={tone}>
            {tone}
          </Chip>
        ))}
        <NewTag />
        <LevelTag level={36} />
        {/* RecommendedThumb: inline after a name, and over a sprite's corner (a raid team's Pokémon worth bringing). */}
        <span className="flex items-center gap-1.5 text-[18px]">
          Charizard <RecommendedThumb size={18} />
        </span>
        <span className="relative inline-block">
          <SpriteImg dex={6} size={48} />
          <RecommendedThumb overlay />
        </span>
        <div className="flex w-full flex-wrap gap-2">
          {STATUS_KINDS.map((s, i) => (
            <StatusChip key={s} status={s} count={i % 2 ? '50%' : undefined} lit={i % 3 !== 2} />
          ))}
        </div>
        <Toggle label="A toggle" hint="Its hint, in Jersey 15" on={toggle} onChange={setToggle} className="w-full max-w-md" />
      </Section>

      <Section title="Segmented · filter chips · search">
        <Seg
          label="Upgrades"
          tabs
          value={seg}
          onChange={setSeg}
          options={[
            { id: 'combos', label: 'Combos', count: 5 },
            { id: 'dice', label: 'Dice', count: 15 },
          ]}
          className="w-full max-w-sm"
        />
        <FilterChips
          label="Show"
          value={filter}
          onChange={setFilter}
          options={[
            { id: 'all', label: 'All', count: 28 },
            { id: 'catch', label: 'To catch', count: 4 },
            { id: 'secret', label: 'Secret', count: 4 },
            { id: 'cleared', label: 'Cleared', count: 15 },
          ]}
          className="w-full"
        />
        <SearchField id="ks-search" label="Search an area or a Pokémon" value={q} onChange={setQ} className="w-full max-w-sm" />
        {/* TypeSelect: every type, then one picked (its colour beside it). */}
        <TypeSelect value={ksType} onChange={setKsType} types={['fire', 'water', 'grass', 'electric']} className="w-full" />
        <TypeSelect value="fire" onChange={() => undefined} types={['fire', 'water']} className="w-full" />
        {/* SortSelect: the raid team's order, beside its TypeSelect. */}
        <div className="flex w-full flex-wrap gap-2">
          <SortSelect
            label="Sort by"
            value={ksSort}
            onChange={setKsSort}
            options={[
              { id: 'level', label: 'Highest level' },
              { id: 'dex', label: 'Pokédex No.' },
              { id: 'az', label: 'Name (A–Z)' },
            ]}
            className="min-w-0 flex-[1_1_140px]"
          />
          <TypeSelect value={ksType} onChange={setKsType} types={['fire', 'water']} className="min-w-0 flex-[1_1_140px]" />
        </div>
      </Section>

      <Section title="Dialogue">
        <Dialogue className="w-full max-w-xl" text={`A wild PIDGEY appeared! (roll ${roll})`} />
        <PixelButton size="sm" onClick={() => setRoll((r) => r + 1)}>
          Replay
        </PixelButton>
      </Section>

      <Section title="TypeBadge / TypeSwatch">
        {DIE_TYPES.map((t) => (
          <TypeBadge key={t} type={t} />
        ))}
        <div className="flex w-full flex-wrap gap-2">
          {POKE_TYPES.map((t) => (
            <TypeBadge key={t} type={t} size="sm" />
          ))}
        </div>
        <div className="flex flex-wrap gap-1">
          {DIE_TYPES.map((t) => (
            <TypeSwatch key={t} type={t} />
          ))}
        </div>
      </Section>

      <Section title="HpBar">
        <div className="flex w-full max-w-md flex-col gap-2">
          {[100, 60, 35, 10, 0].map((p) => (
            <HpBar key={p} hp={p} max={100} />
          ))}
          <HpBar hp={hp} max={100} />
          <div className="flex gap-2">
            <PixelButton size="sm" variant="danger" onClick={() => setHp((h) => Math.max(0, h - 17))}>
              Hit −17
            </PixelButton>
            <PixelButton size="sm" variant="success" onClick={() => setHp(100)}>
              Heal
            </PixelButton>
          </div>
        </div>
      </Section>

      <Section title="SpriteImg">
        <SpriteImg dex={6} size={96} />
        <SpriteImg dex={25} size={96} flip />
        <SpriteImg dex={150} size={96} silhouette />
        <SpriteImg dex={9999} size={96} />
        <SpriteImg dex={143} size={48} />
      </Section>

      <Section title="Die — 19 skins (click to select, reroll replays the tumble)">
        <div className="flex w-full flex-wrap gap-3">
          {DIE_TYPES.map((t, i) => (
            <div key={t} className="flex flex-col items-center gap-1">
              <Die
                type={t}
                face={faceFor(t, i)}
                rollKey={`${t}-${roll}`}
                delay={i * 0.03}
                selected={selected.includes(i)}
                onClick={() => setSelected((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]))}
              />
              <span className="font-pixel-sm text-sm">{t}</span>
            </div>
          ))}
        </div>
        <PixelButton variant="primary" onClick={() => setRoll((r) => r + 1)}>
          Reroll all
        </PixelButton>
        <div className="flex flex-wrap items-end gap-4">
          <Die type="fire" face={statusFace('fire')} label="status face" />
          <Die type="ice" face={statusFace('ice')} />
          <Die type="electric" face={statusFace('electric')} />
          <Die type="poison" face={statusFace('poison')} />
          <Die type="psychic" face={statusFace('psychic')} />
          <Die type="grass" face={data.diceTypes.grass.faces[3]} combo label="combo" />
          <Die type="grass" face={data.diceTypes.grass.faces[3]} combo label="combo" />
          <Die type="water" face={data.diceTypes.water.faces[2]} selected label="selected" />
          <Die type="fire" face={data.diceTypes.fire.faces[0]} locked label="locked" />
          <Die type="water" face={null} />
          {/* Values without pips show their number, centred like the pips. */}
          <Die type="ground" face={{ kind: 'number', value: 0 }} label="number face 0" />
          <Die type="flying" face={{ kind: 'number', value: 7 }} label="number face 7" />
          <Die type="dragon" face={{ kind: 'number', value: 8 }} label="number face 8" />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          {[24, 28, 32, 40, 44, 54, 64, 80].map((s) => (
            <Die key={s} type="base" face={{ kind: 'number', value: 5 }} size={s} label={`${s}px`} />
          ))}
        </div>
        <div className="flex w-full flex-col gap-2">
          {(['base', 'normal', 'dragon', 'bug', 'fire'] as const).map((t) => (
            <div key={t} className="flex items-center gap-2">
              <span className="w-20 font-pixel-sm">{t}</span>
              <DieFaces type={t} faces={data.diceTypes[t].faces} size={40} />
            </div>
          ))}
        </div>
      </Section>

      <Section title="FaceDice · StatusLines (Pokémon sheet, Upgrades)">
        <div className="flex w-full max-w-md flex-col gap-2">
          {(['electric', 'fire', 'grass'] as const).map((ty) => (
            <div key={ty} className="flex flex-col gap-1">
              <FaceDice type={ty} faces={data.diceTypes[ty].faces} />
              <StatusLines statuses={facesStatuses(data.diceTypes[ty].faces)} />
            </div>
          ))}
        </div>
      </Section>

      <Section title="PageHead · Wallet · MonTile · ItemSprite (atlas)">
        <div className="flex w-full flex-col gap-2">
          <PageHead icon="navShop" title="Poké Mart" as="h2">
            <Wallet />
          </PageHead>
          <ul className={TILE_GRID}>
            <li>
              <MonTile dex={25} number="#025" name="Pikachu" label="Pikachu" onClick={() => {}} tags={<TileTag tone="new">NEW</TileTag>} />
            </li>
            <li>
              <MonTile dex={1} number="#001" name="???" missing label="???" onClick={() => {}} tags={<TileTag tone="near">Nearby</TileTag>} />
            </li>
            <li>
              <MonTile dex={6} name="Charizard" sub="Lv.36" label="Charizard" onClick={() => {}} />
            </li>
            <li>
              <MonTile dex={94} name="Gengar" sub="Lv.42" locked label="Gengar, Locked until Lv.42" onClick={() => {}} />
            </li>
          </ul>
          <div className="flex flex-wrap gap-2">
            {['poke-ball', 'great-ball', 'potion', 'thunder-stone', 'old-amber'].map((k) => (
              <ItemSprite key={k} item={data.items[k]} size={32} />
            ))}
          </div>
        </div>
      </Section>

      <Section title="Rebattle medals — Bronze, Silver, Gold, Diamond (sm · md · big)">
        {(['sm', 'md', 'big'] as const).map((size) => (
          <div key={size} className="flex items-end gap-4">
            {[0, 1, 2, 3].map((tier) => (
              <Medal key={tier} tier={tier} size={size} />
            ))}
          </div>
        ))}
      </Section>

      <Section title="Gauge">
        <div className="flex w-full max-w-md flex-col gap-2">
          <Gauge value={0} max={60} />
          <Gauge value={gaugeVal} max={60} />
          <Gauge value={60} max={60} />
          <Gauge value={1234} max={null} label="VICTORY ROAD" />
          <PixelButton size="sm" onClick={() => setGaugeVal((v) => (v + 7) % 61)}>
            +7
          </PixelButton>
        </div>
      </Section>

      <Section title="RoundGauge — a round under way, its start, just done, with gifts; compact over an action bar">
        <RoundGaugeStates />
      </Section>

      <Section title="Rewards' game feel (docs/38): gold from 0, coins to the top bar, XP steps, pixel confetti, Pokédex card, Upgrades' buttons and pop">
        <RewardBits />
      </Section>

      <Section title="GoldPill · Toast · Modal · Sheet">
        <GoldPill amount={gold} />
        <PixelButton size="sm" onClick={() => setGold((g) => g + 57)}>
          +57 gold
        </PixelButton>
        <PixelButton size="sm" onClick={() => pushToast('Content updated')}>
          Toast info
        </PixelButton>
        <PixelButton size="sm" variant="success" onClick={() => pushToast('Cloud save loaded', 'good')}>
          Toast good
        </PixelButton>
        <PixelButton size="sm" variant="danger" onClick={() => pushToast('Not enough gold', 'bad')}>
          Toast bad
        </PixelButton>
        <PixelButton size="sm" variant="dark" onClick={() => setModal(true)}>
          Open modal
        </PixelButton>
        <PixelButton size="sm" onClick={() => setSheet(true)}>
          Open sheet
        </PixelButton>
        <Modal open={modal} onClose={() => setModal(false)} title="A modal">
          <p className="copy mb-3">Escape or click outside to close. Tab stays inside.</p>
          <div className="flex gap-2">
            <PixelButton variant="primary" onClick={() => setModal(false)}>
              OK
            </PixelButton>
            <PixelButton onClick={() => setSheet(true)}>Sheet on top</PixelButton>
          </div>
        </Modal>
        <Sheet
          open={sheet}
          onClose={() => setSheet(false)}
          title="Kanto"
          sub="15 cleared · 2/4 secrets found · 61/151 caught"
          head={<SearchField id="ks-sheet-q" label="Search an area or a Pokémon" value={q} onChange={setQ} />}
          footer={
            <PixelButton variant="primary" className="w-full" onClick={() => setSheet(false)}>
              Continue here
            </PixelButton>
          }
        >
          <ul className="flex flex-col gap-2.5">
            {data.areas.slice(0, 12).map((a) => (
              <li key={a.id} className="flex items-center gap-2 bg-paper p-2.5 shadow-card">
                <span className="min-w-0 flex-1 truncate text-[21px] leading-none">{a.name}</span>
                <LevelTag level={a.minLevel} />
              </li>
            ))}
          </ul>
        </Sheet>
      </Section>

      <Section title="SearchSelect">
        <div className="w-full max-w-sm">
          <SearchSelect
            options={data.speciesList}
            value={mon}
            onChange={setMon}
            getKey={(p) => p.dex}
            getLabel={(p) => `${p.dex} ${p.name}`}
            renderOption={(p) => (
              <span className="flex items-center gap-2">
                <SpriteImg dex={p.dex} size={32} />
                <span className="font-mono text-sm text-muted">#{String(p.dex).padStart(3, '0')}</span>
                <span className="truncate">{p.name}</span>
                <TypeBadge type={p.type1} size="sm" />
                {p.type2 && <TypeBadge type={p.type2} size="sm" />}
              </span>
            )}
          />
        </div>
      </Section>

      <Section title="Badges · crown · board rows">
        <div className="flex flex-wrap gap-2 bg-[#2b3a63] p-2">
          {[
            'Boulder Badge',
            'Cascade Badge',
            'Thunder Badge',
            'Rainbow Badge',
            'Soul Badge',
            'Marsh Badge',
            'Volcano Badge',
            'Earth Badge',
            'Zephyr Badge',
            'Storm Badge',
            'Relic Badge',
            'Glacier Badge',
            'Fairy Badge',
            'Normalium Z',
          ].map((b) => (
            <BadgeIcon key={b} badge={b} earned size={36} />
          ))}
          <BadgeIcon badge="Boulder Badge" earned={false} size={36} />
          <CrownIcon earned size={36} label="Crown" />
          <CrownIcon earned={false} size={36} label="Crown — not earned yet" />
        </div>
        <ol className="m-0 grid w-full max-w-[420px] list-none gap-1.5 p-0">
          <BoardRow
            rank={1}
            look="/characters/red.png"
            name="Red"
            team={[
              { dex: 25, level: 88 },
              { dex: 6, level: 85 },
            ]}
            value="Lv.88"
          />
          <BoardRow
            rank={2}
            look="/characters/green.png"
            name="Leaf"
            isMe
            team={[{ dex: 3, level: 60 }]}
            value="Lv.60"
          />
          <BoardRow
            rank={7}
            look="/characters/red.png"
            name="Blue"
            team={[{ dex: 9, level: 41 }]}
            value="Lv.41"
          />
        </ol>
      </Section>

      <Section title="Battle: stage, plates, tray, readout, team pips (and the raid's compact ones, speed button), Bag, catch">
        <BattleBits />
      </Section>

      <Section title="Double battles: the four-Pokémon stage (front pair big, partners behind), name-less plates, target picker, two leads">
        <DoubleBits />
      </Section>

      <Section title="Battle powers: Mega plates (timed, last turn, older rules), G-MAX, Z-MOVE hints, a dual-type's Z-Move type pick, the Mart's Mega Gems (open, poor, shut, empty), rules and INFO (docs/35)">
        <PowersBits />
      </Section>

      <Section title="Game feel, hits (docs/38): a shiny's entrance, hits of each weight and their settle, the K.O.'s boss stop and drop">
        <HitFeelBits />
      </Section>

      <Section title="The area rework (docs/15 §6): AutoButton, PokeCard (Center, send-out), a label on two lines, BottomDock">
        <ReworkBits />
      </Section>

      <Section title="PartnerMoment: the lab (new game, new region)">
        <PartnerBits />
      </Section>
      <Section title="Onboarding and menus: the default name, Settings' one Delete and its question, the Inbox, SENT OUT (docs/38 §8)">
        <OnboardingBits />
      </Section>

      <Section title="Day Care: Egg, hearts, tags, slot cards, empty slots, Egg now, the Egg card">
        <DayCareBits />
      </Section>

      <Section title="Nicknames: the name on a Pokémon's sheet (tap to rename), the dialog without and with a nickname">
        <NicknameBits />
      </Section>

      <Section title="RulesModal · InfoButton: a feature's rules (the unlock pop-up, the INFO copy)">
        <RulesBits />
      </Section>

      <Section title="Home: the Coming up line (each thing still to open), the big button (CONTINUE, a challenge, greyed out, GO TO with Stay here, CONTINUE with the green GO TO), the leaderboard tip">
        <HomeBits />
      </Section>

      <Section title="General upgrades: the tab's cards, rules and INFO, while you were away, golden names (docs/25)">
        <GeneralBits />
      </Section>

      <Section title="Shiny Pokédex: the Pokédex / Shiny switch, the shiny page's tiles (owned shiny, caught, unknown, nearby), complete, rules and INFO (docs/39)">
        <ShinyDexBits />
      </Section>

      <Section title="Unown Pokédex: the switch with its Unown page, Home's banner (none, under way, complete), the 28 letters, complete, the result card's line, rules and INFO (docs/41)">
        <UnownDexBits />
      </Section>
      <Section title="Rotom Room and Rotom Pokédex: the switch with its Rotom page, the week's card, the form bar, Home's banner (this week, caught and back Monday, complete), the five tiles, complete, the result card's line, the forms' sprites, INFO (docs/73)">
        <RotomDexBits />
      </Section>
      <Section title="Player cap: the waiting line (first, far back, sent back for being idle, signed in, asking, Support me off), SUPPORT ME and its rules behind INFO (docs/74)">
        <PlayerCapBits />
      </Section>

      <Section title="Dice tutorial: the pixel hand (up, down, still), Prof. Oak's bubble (a step, SHOW ME, the way back), a step framed high and low (docs/46 §5)">
        <TutorialBits />
      </Section>

      <Section title="Versus league: the header, the 3 opponents (the admin's BOT tag), the group's board and its rewards, the result card in each state, the week's reward message, the Raid Ball, rules and INFO (docs/44)">
        <LeagueBits />
      </Section>

      <Section title="Trainer looks: the row and its red dot, the menu in each state, locked looks, rules and INFO (docs/31)">
        <LooksBits />
      </Section>

      <Section title="Trades: visibility, wants, time left, board rows (every state), listing sheet, share, rules, the trade scene, results">
        <TradeKitBits />
      </Section>

      <Section title="Push notifications: each feature's question (and an iPhone tab's), Settings' panel in every state">
        <PushBits />
      </Section>

      <Section title="Gifts: under a message (ready, open it, asking, waiting), opened, what arrived, rules, the opening">
        <GiftBits />
      </Section>

      <Section title="Invite rewards: the gauge in every state, the Friends page’s card, Prof. Oak’s invite, ready, rules, the opening">
        <InviteBits />
      </Section>

      <Section title="Welcome back: the developer's message on a return (the pop-up, its words per tier, My messages in every state, INFO, the rules, the opening)">
        <WelcomeBackBits />
      </Section>

      <Section title="Links and videos in the developer's words, and global messages: the pop-up on Home (alone with a video and a gift, links, the gift waiting, two at once), My messages (docs/69)">
        <BroadcastBits />
      </Section>

      <Section title="Support me: the developer's asks (Discord, invite, Ko-fi), with and without a Discord link">
        <SupportBits />
      </Section>

      <Section title="SettingsOverlay: Settings opened over a fight (what would end it shut, BACK TO THE FIGHT), and with nothing shut (BACK)">
        <PixelButton size="sm" onClick={() => setSettingsOver('fight')}>
          Over a fight
        </PixelButton>
        <PixelButton size="sm" onClick={() => setSettingsOver('free')}>
          Nothing shut
        </PixelButton>
        <SettingsOverlay
          open={settingsOver != null}
          onClose={() => setSettingsOver(null)}
          shut={settingsOver === 'fight' ? 'Finish the fight first' : null}
          fight={settingsOver === 'fight'}
        />
      </Section>

      <Section title="RotateCover: a phone held sideways (over the whole game, nothing to dismiss)">
        <div className="flex w-full justify-center bg-parchment p-3 shadow-ring">
          <RotateView />
        </div>
      </Section>

      <Section title="The shell: a page loading (wobbling, still), each toast (info, good, long, an error with its ✕)">
        <ShellBits />
      </Section>

      <Section title="Deep pass: Social's views · SplitView (docs/43)">
        <DeepShellBits />
      </Section>

      <Section title="Team deep pass (docs/43 §5.4): PokeCard states, MonTile level tag, BoxFilter, TeamSwapDock">
        <TeamDeepBits />
      </Section>

      <Section title="Pokédex (docs/43 §5.6): the head's gauge, every tile, the grid's keys, the fold, the entry as a sheet and docked">
        <PokedexDeepBits />
      </Section>

      <Section title="Events and onboarding (docs/43 §5.10–5.11): StagePanel, the dock, tickets, the hall, How to play's folds">
        <EventsDeepBits />
      </Section>

      <Section title="Deep pass: Social and Settings (board rows and meters, FIGHT, SocialColumns, SocialDock, adding a friend, the compact trainer card, the menu's foot)">
        <SocialDeepBits />
      </Section>

      <Section title="The area loop's deep pass (docs/43 §5.3): StagePanel, Stamp, KeyHints, the switch's cards, the forfeit flag">
        <AreaDeepBits />
      </Section>

      <Section title="A computer's fight (docs/42 §3): the Bag's column and the team's, in every state">
        <BattleSidesBits />
      </Section>

      <Section title="Mart deep pass (docs/43 §5.5): ItemTile in every state, ItemDetail as a sheet and docked, the quantity buttons, SmallInfo">
        <MartDeepBits />
      </Section>

      <Section title="Extreme mode: rules, band, title card, K.O. rest, resting team, while you were away, switch">
        <ExtremeBits />
      </Section>

      <Section title="Extreme Pokémon Centers (docs/47): the boons, a pick's confirm, who for, Team Rocket's reveal, the Center a K.O. sends, the Pokébuff">
        <ExtremeCenterBits />
      </Section>

      <Section title="Extreme as a speedrun (docs/48): a region's card in every state, the restart that asks twice, the board">
        <ExtremeRunBits />
      </Section>

      <Section title="Raids: the NPC partners pop-up (each state), a legendary raid's card open and caught">
        <RaidBits />
      </Section>
      <Section title="Raid overhaul (docs/40)">
        <RaidOverhaulBits />
      </Section>

      <Section title="Small worlds: square, pop-up, partner pick, strip, squares inside, boosters, dice level, mythical card, closing, away page">
        <WorldBits />
      </Section>

      <Section title="Portal run (Distortion World): the portal, gauge, breach and its pop-up, rules, boons, bonuses, shader, screen distortion, victory">
        <PortalBits />
      </Section>
      <Section title="The Stairway of Plates (Hall of Origin): the altar, landings' gauge, the way in and its pop-up, rules, an altar's blessings (a Plate), bonuses, light on its Pokémon, the screen's gleam, an altar lit, shiny Arceus coming down">
        <PortalBits skin="plates" />
      </Section>
      <Section title="Giratina's area raid (Distortion World): the themed raid page, its pop-up, the raid's stage and a bar's tear">
        <PortalRaidBits />
      </Section>
      <Section title="Darkrai's nightmare (Newmoon Island): the moon, gauge, way in (intro, then its pop-up), rules, a haunted foe, Darkrai's strike, result cards, the locked Areas button, the waking">
        <NightmareBits />
      </Section>
      <Section title="Darkrai's area raid (the nightmare): the themed raid page, its pop-up, the raid's stage and a bar's shadow, the screen's vignette">
        <NightmareRaidBits />
      </Section>
      <Section title="The race of time and space (Spear Pillar): the clock and rift, the countdown, the gauge, a fork's gates (first, last, the replay's alone), the way in (intro, then its pop-up; the replay's), rules, result and lost-try cards, the wins (Dialga, Palkia)">
        <TimeRaceBits />
      </Section>
      <Section title="Whiteout (Crown Shrine): the shrine, the gauge of waves, the blizzard's chip and snow over a fight, the way in (intro, then its pop-up), rules, the bonfire (catching, warmed, the last, one Pokémon, six), the wave's card, the shut bag, the locked Areas button, the end">
        <WhiteoutBits />
      </Section>
      <Section title="Tracks in the Snow (Moonlit Glade): the glade, gauge, bushes and prints, the glade's panel (fresh, searched, a bush rustling, the snow falling, bolted, found), the 4 × 4 at 360 px, a playable glade, way in, rules, result card, wipe line, outro">
        <TracksBits />
      </Section>
      <Section title="The side quests (docs/61): a roadblock's words, a Pokémon posing as a find (before and as it springs out), the Safari, rivals and gifts">
        <SideQuestBits />
      </Section>
      <Section title="The region flavours (docs/62): the weather (its chips, its recap factor, its fall on a stage), a horde, an island trial, the Titans, the auras, the fights' lines, the rules">
        <FlavourBits />
      </Section>
      <Section title="Trick or Treat: the gauge of each tier, the screen in each state (idle, after a Treat, a Treat and a throw playing, a miss, caught, fled), the recaps, the pieces, preview cards, rules">
        <TrickBits />
      </Section>
      <Section title="The Gift card (docs/64 §4.0, §4.2): the present at every level in both looks, the level gauge, rewards, the plate and Delibird's chip, the screen in each state (lands, grows, with Delibird, at the top, breaks, broken, opening, opened), Delibird's present (idle, growing, bursting, shiny Delibird out), the result cards, the preview card, rules">
        <GiftCardBits />
      </Section>
      <Section title="A small world's starting gift (docs/64 §4.7): the blue present at each size, its pop-up waiting (OPEN) and opened (what came out, OK)">
        <WelcomeGiftBits />
      </Section>
      <Section title="The Underground: the cave, the crack gauge, a wall in each state (fresh, half dug with a strike flashing, cleared, collapsing), the pickaxe die and faces, orbs and plates, the haul, the plates and orb bag, the team seats, the rules">
        <UndergroundBits />
      </Section>
      <Section title="The gift calendar: a door in every state (shut, today's, last chance, opened with each kind of gift, missed, busy), a calendar on its 10th day, Home's card (gold, later, done), the rules card and INFO, a door's opening (docs/55)">
        <CalendarBits />
      </Section>
      <Section title="Hatching Day: its tag, the Day Care chip (one, two added up), Home's square, the Day Care page's strip (days left, last hours) (docs/71 §2)">
        <HatchingDayBits />
      </Section>
      <Section title="Type Rush: its tag and art, Home's square, the reward gauge (empty, partway, a reward popping, full), quest cards (to do, ready, ticking, a later step, done, damage), the recap's ×1.2, INFO (docs/71 §3)">
        <TypeRushBits />
      </Section>
      <Section title="Community Boss: its tag, Home's square, the gauges (fresh, two broken, all broken), the arena (a full field, only yours) (docs/71 §4)">
        <BossBits />
      </Section>
      <Section title="Friendship streaks and the Friend Market: coins, a streak badge (kept, waiting), the tiers' ladder, today's gauge, the Friend Ball's catch tag, the Friendship card (streaks waiting, none, loading, failed), a friend's streak (waiting, kept, top, lost, none), the shiny of the week (to buy, too poor, sold out), the items, the rules card and INFO, a purchase's opening (docs/60)">
        <FriendshipBits />
      </Section>
      <Section title="Friend Battles: the shield tag (up, used), the mode tags, the time chip and gauge, face to face, a challenge to answer, a match on, the rules card, INFO and the challenge sheet, and each step of a match — waiting, its outcomes, the coin (yours, theirs), the draft (your pick, theirs), the order (Draft's, Classic's ready, waiting) (docs/65)">
        <FriendBattleBits />
      </Section>
      <Section title="Day and night (Johto): the top bar's chip by day and by night, the fights' indicator, the list tags (its half, the other half), rules">
        <DayNightBits />
      </Section>
      <Section title="Hidden talents: the gem (base, super, unknown), every talent, the sheet's box (carried, known, never met), the encounter's line, the result cards, the battle log, the trade toggle, rules (docs/51)">
        <TalentBits />
      </Section>
      <Section title="Outfits: the sheet's chip (a tap: the rules), the hat on a tile or a gift (each size), Santa Pikachu in each view (and Raichu, which has no outfit), the rules pop-up (docs/59)">
        <OutfitBits />
      </Section>
      <Section title="Real-player battles: the intro, the tag, the card (a stranger, a rich friend), the rules, the result's part (won, lost; each friend request state), the Friends page's requests (docs/54)">
        <AreaVersusBits />
      </Section>
      <Section title="Idle mode and the play styles: the style cards (each picked, none), a new game's question, the area's switch (AUTO-MODE, Idle mode; off, on, the tip), the autopilot's note, rules (docs/36)">
        <IdleBits />
      </Section>
      <Section title="Players' suggestions: the favourite toggle and heart, shiny Box tiles, the area grid's shiny star, PASS on an owned catch, auto-mode's HEAL offer (docs/67)">
        <SuggestionBits />
      </Section>
      <Section title="Dice throws: a tray at each motion level (full, short, the OS's calm drop, off), reroll of the picked dice only, slow motion, frozen mid-throw, the status faces, the foe's size, at rest (docs/37)">
        <DiceThrowBits />
      </Section>
      <Section title="Game feel, the dice and the readout: the count-up at each combo tier (full, short, off), a pick's ↻ tag, the combo's brackets and rings, the last die's squash, the last reroll's jitter, dice in hand, the readout counting (docs/38)">
        <FeelDiceBits />
      </Section>
      <Section title="How to play, animated: the four cards playing, a still with PLAY (calm), PLAY to the end (off); the button pictures (docs/38 §8b)">
        <HowToBits />
      </Section>
      <Section title="Taps, haptics and music: a pressed button, the haptics test pad, Settings' music and vibration rows (each state), the battle loop (docs/38)">
        <FeelBits />
      </Section>
      <Section title="The title's dice logo (game feel): each motion level, the throw frozen mid-flight and at its flash, two rows or one (docs/38 §9)">
        <TitleLogoBits />
      </Section>

      <Section title="StatusIcons · PixelIcon">
        <StatusIcons
          status={{ ...emptyStatus(), burn: { stacks: 3, turns: 2 }, poison: { turns: 3 }, frozen: 2, paralyze: 1, confused: 2 }}
        />
        <div className="flex flex-wrap gap-3">
          {(Object.keys(ICONS) as IconName[]).map((n) => (
            <span key={n} className="flex flex-col items-center gap-1 font-pixel-sm text-tag">
              <PixelIcon name={n} size={n.startsWith('nav') ? 32 : 24} />
              {n}
            </span>
          ))}
        </div>
      </Section>
    </main>
  )
}
