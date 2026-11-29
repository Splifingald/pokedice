# Snowglobe Valley: the winter small world

The user's brief of 2026-11-01: a small world for winter, built like Haunted Hollow (docs/26) around the Ice type, with
a special gameplay in each secret area. This file is the record; the visual game design for review is the artifact
https://claude.ai/artifact/KCHnkbKDiL5VKTrcJz8JcN.

On `version/2_9` (built on `claude/eloquent-galileo-b5uahz`).

**Status:** the content is built (§2–§3, migration 0122). Built, each behind its
own switch (Off): the Gift card and Evergreen Hill's present (§4.0, §4.2, migration 0123), Moonlit Glade's Tracks in
the Snow (§4.1, migration 0124), Crown Shrine's whiteout (§4.3, migration 0125), Spear Pillar's race of time and space
(§4.4, migration 0126), the Hall of Origin's Stairway of Plates (§4.5, no migration of its own) and the Frost
League's Elite Rebattle (§4.8, migration 0160). The user's reviews
(2026-11-01, notes left on the artifact's feedback boxes) are folded in (§6). Until each gameplay is switched on, its
area plays as a plain secret area (a short deck, then its boss or raid).

## 1. The brief, and the calls made on it

| The user asked | Built as |
|---|---|
| Sat 19 Dec → Sun 3 Jan 2027, 15 days | **Sat 19 Dec 12:00 UTC → Sun 3 Jan 12:00 UTC** (13:00 in Paris), Haunted Hollow's hour: exactly 15 × 24 h. Counted inclusively the dates are 16 days; the review asks. |
| Inspired by Haunted Hollow, Ice instead of Ghost | Its rules (3 badges to enter, the world's ₽ and tracks, Home's secret rows, its Pokémon going home at the end) unchanged; **Ice ×1.2** both sides; **XP ×1.5** |
| 3 Ice starters with Alolan Sandshrew and Alolan Vulpix | **Alolan Sandshrew, Sneasel, Alolan Vulpix**, Lv.5 (the user's call, 2026-11-21, §6; the reviews' Mareep, Lillipup and Pikipek stay in the wild). Each evolves once by an item found on the road, never sold (§2.2); all three are wild on Snowy Trail and Pinewood Forest |
| About 125 Pokémon | **125** (`regionSpecies`), all but the three legends catchable before Spear Pillar and the Hall of Origin open |
| About 10 areas + the Frost League | **10 areas + the Frost League** (four Elite Four and Champion Nicholas, no badges) |
| 5 secret areas | Moonlit Glade, Evergreen Hill, Crown Shrine, Spear Pillar, Hall of Origin (§2.3) |
| Shiny Stantler, the first secret boss | Moonlit Glade, **20 caught** (Haunted Hollow's first secret's count; the brief named none) |
| Shiny Delibird from 24 Dec | Evergreen Hill, no count, opens **24 Dec 12:00 UTC** (the world's `opens`) |
| Shiny Abomasnow at 50 caught | Crown Shrine, **50 caught** |
| Shiny Dialga or Palkia, the player's choice, after the league and from 25 Dec | Spear Pillar, **Frost League cleared** + **25 Dec 12:00 UTC**; the race's last gate picks (§4.4) |
| Shiny Arceus at 90 caught, from 1 Jan | Hall of Origin, **90 caught** + **1 Jan 12:00 UTC** |
| Each area its own gameplay | Read as **each secret area** (§4); the review asks whether the main areas get one too |

The date gates use the small worlds' per-area opening dates (`SmallWorld.opens`, docs/21): no new unlock condition. A
secret area opens when its conditions hold **and** its date has come, on the server's clock; Home says "Opens Thu 24 Dec,
13:00" (in Paris) in the player's own time until then.

## 2. The content

`scripts/content-snowglobe-valley.ts` (`pnpm snowglobe-valley`), built with `scripts/world-content.ts`, the builder it
shares with Haunted Hollow (its output unchanged, byte for byte). Names in the ten languages (`area.*`,
`region.world-snowglobe-valley`); pictures are existing ones only (`src/fx/areaArtMap.ts`).

### 2.1 Its rules

- Every area holds an Ice type (wild or on a trainer).
- Every item evolution uses an item the Mart sells (Water Stone, Dawn Stone, Peat Block), but the starters': their
  Ice Stone and Razor Claw are found only (the user's call, 2026-11-21), never before Lv.20, three at a time: 3 Ice
  Stones and 3 Razor Claws in Toy Workshop, 3 Ice Stones in Icicle Cave (`EVOLUTION_FINDS`). Galarian Darumaka,
  Crabrawler and Cetoddle share those Ice Stones.
- No legendary or mythical but the prizes; no fossil; no starter of another region.
- A level-evolving species is wild only below its evolution level, its evolution only from that level on, wild or on
  a trainer (a test checks both; the user's report of 2026-11-21: a wild Staravia at Lv.11 in Pinewood Forest).
- Every Pokémon of Moonlit Glade, Evergreen Hill and Crown Shrine is also found on the road: a secret area closes once
  its boss is caught. Played plainly (its special mode off, or none: Evergreen Hill), a boss beaten and not caught is
  the challenge again, straight away (no present the second time), until caught (the user's call of 2026-11-21).
  Caught, the area is **played again** (the user's call of 2026-11-23): each run's rounds end on its boss as a plain
  one (not shiny but by the wild odds, straight into the fight), and a replay deals **one Gift card**, not three, so
  it gives no more than it should (`bossReplay`, `areaForRound`, `AreaProgress.replayFrom`). Moonlit Glade's Tracks in
  the Snow too: once its outro has played, the glade can be entered again from round 1, its last round ending on a
  classic Stantler, whose K.O. ends the replay (§4.1).
- No Houndour line (the user: it led Haunted Hollow's picks).
- No Ghost type a player must get past (a league or a Crown Shrine wave): a team of Normal types can't touch one, and
  the simulator's all-Normal Lillipup runs stalled on Elite Four Holly's Froslass until it became a Walrein.
- Every deck: 10 cards in a main area, 6 in a secret one, each with 1 item and 1 Pokémon Center; Toy Workshop and
  Icicle Cave deal 2 item cards (4 wild) over a loot deck of their once-only finds alone, so the first round gives them
  all (one a round while the Gift card is on: a gift takes one item card's place, §4.0).

### 2.2 The road

| # | Area | Picture | Lv. | Deck (wild · trainers) | Foes' upgrades | Its Ice | Found once |
|---|---|---|---|---|---|---|---|
| 1 | Snowy Trail | snow | 3–7 | 7 · 1 | 1 | Snom, Swinub, Cubchoo, Alolan Sandshrew, Sneasel, Alolan Vulpix (the starters, rare) | — |
| 2 | Pinewood Forest | forest | 7–12 | 6 · 2 | 1 | Snover, Cubchoo, Alolan Vulpix, Sneasel, Alolan Sandshrew | — |
| 3 | Frozen Pond | lake | 11–16 | 6 · 2 | 2 | Seel, Shellder, Snorunt, Spheal | Water Stone |
| 4 | Holly Village | snowtown | 15–21 | 5 · 3 | 2 | Vanillite | — |
| 5 | Toy Workshop | a761 | 20–26 | 4 · 3 | 2 | Galarian Darumaka | Ice Stone ×3, Razor Claw ×3 (its only finds) |
| 6 | Icicle Cave | icecave | 25–32 | 4 · 3 | 3 | Bergmite, Sneasel, Cryogonal, Swinub, Snorunt, Alolan Sandshrew (rare), Frigibax (very rare) | Ice Stone ×3, Dawn Stone (its only finds) |
| 7 | Frostbite Harbour | harbour | 31–38 | 4 · 4 | 4 | Cetoddle, Eiscue, Sealeo, Dewgong, Lapras (rare) | — |
| 8 | Ember Springs | volcano | 37–44 | 4 · 4 | 4 | Sealeo (bathing) | Peat Block |
| 9 | Blizzard Pass | mountain | 42–50 | 4 · 4 | 4 | Glalie, Beartic, Vanillish, Crabominable, Mamoswine, Froslass | — |
| 10 | Aurora Summit | a54 | 48–56 | 4 · 4 | 4 | Weavile, Walrein, Avalugg, Frosmoth, Jynx, Vanilluxe, Alolan Sandslash and Ninetales (rare) | — |
| 11 | Frost League | league | 52–60 | five fights | 7 | Elite Four Fjord (Water), Gunnar (Steel), Drasna (Dragon), Holly (Ice: Walrein, Glalie, Alolan Ninetales; no Ghost), Champion Nicholas (his ace Abomasnow, Lv.60, Mega Evolves with the Abomasite he holds) | — |

The script holds every pool and trainer; the artifact shows them with their sprites.

### 2.3 The secret areas (as content)

| | Area | Picture | Lv. | Opens | Prize |
|---|---|---|---|---|---|
| S1 | Moonlit Glade | a126 | 24–30 | 20 caught | shiny Stantler Lv.30 (boss) |
| S2 | Evergreen Hill | a858 | 34–40 | 24 Dec 12:00 UTC | shiny Delibird Lv.40 (boss) |
| S3 | Crown Shrine | a855 | 48–55 | 50 caught | shiny Abomasnow Lv.50 (boss) |
| S4 | Spear Pillar | lair-summit | 56–64 | Frost League cleared, 25 Dec 12:00 UTC | shiny Dialga and shiny Palkia Lv.70 (raids) |
| S5 | Hall of Origin | a130 | 52–70 | 90 caught, 1 Jan 12:00 UTC | shiny Arceus Lv.90 (raid) |

Spear Pillar's pool holds the race's types by fork (§4.4), all met elsewhere. The Hall of Origin's holds every Pokémon of
the world that reaches 4 dice, fully evolved and not legendary (§4.5).

Whether each prize carries its hidden talent is the admin's call, boss by boss (Admin → Areas → the boss → Hidden
talent: the game's rule, always, never; docs/51 §1b), while Hidden talents are on.


### 2.4 The Mart

Poké Ball ₽20 · Great Ball ₽50 · Ultra Ball ₽100 · **Master Ball ₽999, 1 per player** · Potion ₽15 · Super Potion ₽35 ·
Hyper Potion ₽80 · Revive ₽300 · Water Stone, Dawn Stone, Peat Block ₽200 each (no Ice Stone nor Razor Claw: found only). No Link Cable
(no trade evolution here).

## 3. Balance

`pnpm snowglobe-balance [encounters] [seeds]` (`scripts/snowglobe-balance.ts`): the headless campaign through the
world's chain, each starter, XP ×1.5, Ice ×1.2 and the world's own tracks. 3 starters × 5 seeds, 400 encounters, with
the starters of 2026-11-21 (Alolan Sandshrew, Sneasel, Alolan Vulpix):

| Area | Lv. | Arriving Lv. | Wipes a run | Cleared |
|---|---|---:|---:|---:|
| Snowy Trail | 3–7 | 5.0 | 0.4 | 15/15 |
| Pinewood Forest | 7–12 | 8.6 | 2.1 | 15/15 |
| Frozen Pond | 11–16 | 16.0 | 1.4 | 15/15 |
| Holly Village | 15–21 | 21.8 | 0.9 | 15/15 |
| Toy Workshop | 20–26 | 27.9 | 2.5 | 15/15 |
| Icicle Cave | 25–32 | 35.7 | 0.9 | 15/15 |
| Frostbite Harbour | 31–38 | 41.6 | 4.8 | 15/15 |
| Ember Springs | 37–44 | 54.2 | 5.0 | 15/15 |
| Blizzard Pass | 42–50 | 65.2 | 0.9 | 15/15 |
| Aurora Summit | 48–56 | 70.8 | 5.0 | 15/15 |
| Frost League | 52–60 | 81.8 | 7.9 | 15/15 |

Every run evolves its partner (Alolan Sandslash, Weavile, Alolan Ninetales) with the stones found in Toy Workshop and
Icicle Cave, and clears the league. For that the simulator now enters a small world as a player does (`enterWorld`:
before, it never held the world, so its Mart sold it nothing) and uses an evolution item from its bag, or saves up for
one its Mart sells, before balls and upgrades (`src/engine/campaign.ts`). Unevolved all the way, 2 runs of 15 missed
the league. The Water and Fire areas (Frostbite Harbour, Ember Springs) are the Ice team's hardest, on purpose.

How it got here: the first pass (the Alolan starters) measured three walls, softened (Toy Workshop's foes' upgrades
3 → 2, Ember Springs' 5 → 4, Aurora Summit 3 wild · 5 trainers at 5 → 4 · 4 at 4). The review's starters are weaker
early: Pinewood Forest's trainers and wild Pokémon went a level lower, Snowy Trail's Starly, Hoothoot and Snom became
rarer (they beat a Grass or lone starter) and its trainers a level lower. The first two areas stay the roughest stretch
(about 3 wipes a run each, against 0.4 and 2 in Haunted Hollow): one Lv.5 Pokémon alone against the wild. Starters
measured and left out: Bounsweet (Grass: 4–9 wipes on the first trail, 2 of 5 runs missed the league), Abra (Kadabra
evolves by trade here), Shinx (fine, but a second Electric), Venipede, Starly and Pidgey (runs missed the league).
Haunted Hollow measured the same way today arrives at its league at Lv.76 with 8 wipes a run there.

## 4. The secret areas' gameplays (designed, for review)

Each will be built as Haunted Hollow's were (docs/28, docs/30): the area's `mode`, a pure engine module, its screen
step, its admin box, **its own Off / On for admin / On for everyone switch, Off by default and checked by the server**,
its `RulesCard` and INFO (docs/15 §20), kitchen-sink states, tests and an e2e spec. Off: the area plays as a plain
secret area. Every number below is the admin's.

### 4.0 The Gift card (every main area; the user's design) — built

**Built** (2026-11-01, Trick or Treat's architecture, docs/29). It ships **Off** (Admin → Events → Gift card); docs/15
§45 is its UI.

- In the ten main areas **the item card becomes a Gift**. Open it for its level's reward, or tap it to make it bigger:
  the next tap breaks it at **20 / 40 / 60 / 80%** from levels 1–4; level 5 is the top. **Owning a Delibird** (team or
  Box) lowers each by 20% (level 1 is safe) and adds a **level 6**.
- **A broken gift is a wild encounter** of the area's pool, fought and caught as usual.
- Rewards (balanced; scaled to the area): 1. **2 of the area's balls** (the best ball its loot pool holds, a Poké Ball
  when none) · 2. **3 of the ball above it** or **2 Super Potions** · 3. **2 Hyper Potions** or **₽ (the area's lowest
  level × 15**, the user's call) · 4. **a Revive** or **an evolution item the world's Mart sells** · 5. **3 Rare Candies** (the user's
  call, up from the proposed 2) · 6. **3 Rare Candies and a Revive**. Where a level has two, one is drawn as the gift
  appears and the player sees it before choosing (OPEN shows what it gives now, a line shows the next level's). A
  player who always taps reaches level 5 3.8% of the time (19.2% with a Delibird), level 6 3.8%. Every number is the
  admin's.
- Its own switch (Off / On for admin / On for everyone), Off by default and checked by the server; Off, the item card
  stays.

**How a deck says it deals gifts**, for any area: its encounter weight **`gift`** (Admin → Areas → Encounter deck:
Gift card). While the switch is on for the player and the area has wild Pokémon, each of its `gift` copies is dealt **in
place of one of its item cards** (`deckCounts`: item − gift, at least 0; the user's call of 2026-11-21, so Toy
Workshop and Icicle Cave keep an item card for their evolution finds); off, the item cards as before, and a gift left in a deck dealt while on is
set aside like any card the area can't produce. Each main area of this world has `gift: 1`, so its deck stays 10 cards
either way.

**What was built** (files):

- **Engine** `src/engine/giftCard.ts`: the switch (`giftOn`, `giftDealable`), the odds (`giftBreakChance`, `giftTop`,
  `giftReachOdds`), Delibird (`hasGiftHelper`: dex 225 in the save's team or Box), the rewards as they land in the area
  (`giftBalls`, `giftEvolutionItems`, `giftPart`, `drawGiftRewards`), one gift (`startGift`, `growGift`, `openGift`,
  `applyGiftOpen`, which puts the reward in the bag as a find would), a boss's present (`startBossPresent`,
  `bossInPresent`), the rules (`giftCardRulesDue`). `src/engine/encounters.ts`: the encounter `{ kind: 'gift' }`,
  `rollGift`, `rollGiftWild` (a broken gift's wild Pokémon: the area's own pool, its levels, shiny odds and talents, never
  a roaming legendary), the `gift` deck card in place of the item cards, the random mode's weights. Types and defaults:
  `GiftCardConfig`, `GiftRewardPart`, `GiftCardSave`, `ENCOUNTER_KINDS` + `gift`, `encounterWeights.gift`,
  `BossDef.present`, `DEFAULT_CONFIG.giftCard`. Extreme's race turns it off; the campaign simulator walks past it.
- **Store** (`src/store/run.ts`): the phase `present`, `run.present` (`PresentRun`: the present, the last tap, what OPEN gave,
  what came out); `growPresent`, `openPresent`, `fightFromPresent`, `leavePresent`; a gift card goes straight to its
  screen, a broken one into the wild battle, a resumed reload comes back to it (`store/resume.ts`).
  `src/store/giftCard.ts`: the server's check, as Trick or Treat's.
- **Screens**: `src/screens/area/PresentView.tsx` (laid out as the battle, `GiftScreen`, `GiftRecap`), the pieces in
  `src/components/GiftCard.tsx` (the stage, plate, level gauge, reward lines, Delibird's chip, preview card, rules),
  the round gauge's gift tile and the area's round mix (only while dealt), the encounter preview while the server is
  asked. Animations `src/fx/timelines/present.ts` (it lands, grows, breaks or bursts, opens); sounds `present.*` in
  `src/audio/sfx.ts`; strings `ui.giftCard.*`, `ui.card.gift`, `ui.home.kind.gift`, `ui.enc.titleGift` in the ten
  languages. Every state on `/kitchen-sink` (`GiftCardBits`), every take on `/kitchen-sink/fx`.
- **Admin**: Events → Gift card (`src/admin/sections/events/GiftCardTab.tsx`; `GIFT_SCHEMA` in `src/admin/schemas.ts`),
  Areas → Encounter deck's Gift card and a boss's "Out of a present", Dev tools' forced next card.
- **Server**: migration **0123** (`supabase/migrations/0123_gift_card.sql`): the `giftCard` row (Off) and
  `gift_card_open()`, inlined in `supabase/seed.sql`.
- **Content**: `scripts/content-snowglobe-valley.ts` gives the ten main areas `gift: 1` (0122 regenerated).
- **Tests**: `tests/engine/gift-card.test.ts` (odds, a Monte Carlo of the engine's taps, Delibird, levels, rewards, a
  broken gift's wild Pokémon, the card only while on, a boss's present, the rules), `tests/gift-card-sql.test.ts`
  (PGlite: the row, the server's switch, a second run, seed.sql), `tests/content/snowglobe-valley.test.ts` (the decks
  on and off), `e2e/gift-card.spec.ts`.

### 4.1 Moonlit Glade: Tracks in the Snow (hide and seek, three rounds)

- **Three rounds** (the user's second review): rounds 1 and 2 on a **3 × 3** glade, each ending on a **normal Stantler**
  (a wild encounter, catchable); round 3 on a **4 × 4** glade, ending on the **shiny Stantler** (its intro, then the boss
  fight, Lv.30). A cleared round is kept through a wipe or a trip Home.
- A bush holds a wild Pokémon (a fight, catchable), a find, a warm cabin (a Pokémon Center) or nothing; once opened it
  shows **hoofprints pointing at Stantler** (8 directions).
- **The first bush opened is never Stantler**: it is placed only after that first tap. On the 4 × 4 it is never next to
  that first bush either (not one of its 8 neighbours), so the last round always takes a little hunting.
- **Taps per snowfall**: 5 on a 3 × 3, 7 on the 4 × 4 (the admin's numbers). Out of taps: snow falls, the prints vanish,
  Stantler moves, the bushes refill, and the first-bush rule holds again.
- Caught: the outro, and the glade closes. A wipe: back at its edge, healed, XP and items kept.
- The artifact's prototype plays all three rounds, with the taps (both sizes) and the prints (every bush, or only the
  empty ones) to tune.

**Built** (branch `claude/eloquent-galileo-b5uahz`), behind its switch `tracks`, **Off**. The rules as above, every
number the admin's (Admin → Areas → Moonlit Glade → **Special mode: Tracks in the Snow**: each round's bushes a side,
taps a snowfall, wild / finds / cabins, "not next to the first", and "hoofprints on empty bushes only"). How it plays:

- **The way in** as the nightmare's (docs/30 §1): Home's CONTINUE says **ENTER THE GLADE**; the intro (the moon rises,
  a reindeer's silhouette leaps across it into the bushes, "Tap to continue ▼"), then the pop-up with four short rules,
  TEAM (healed as at a Center, the team can change), NOT NOW and **BEGIN THE SEARCH** (the server asked first for a
  signed-in player: `tracks_open()`). No travel lock: a trip Home keeps the glade as it was.
- **The bushes**: Stantler is hidden on the glade's first tap, anywhere but that bush (and on the 4 × 4 not one of its 8
  neighbours; on a glade too small for that, anywhere but the first). Then the wild Pokémon, finds and cabins are
  shuffled over the other bushes, the first one included. **The prints** point by row and column: straight when
  Stantler shares the bush's row or column, else the diagonal of its quarter, so they never send the player past it. A
  wild bush is a fight of the area's pool (never Stantler's species: Stantler is only ever the one found), a find its
  loot, a cabin a Pokémon Center's heal.
- **Stantler found**: rounds 1 and 2, a plain wild Stantler at its pool levels (24–28), never shiny; its K.O. clears the
  round (the result card says so), caught or not. Round 3, the area's boss (shiny Stantler Lv.30) with **its own
  entrance** on the battle stage (it rears up under the moon, its coat flashing gold). Fled, a draw, a missed throw: it
  **bolts** (a fresh glade of the same round). Caught: the outro (the bushes settle, fresh snow covers the prints), the
  glade **sealed** (`isAreaSealed`), then **closed for good** once the outro has played (`isAreaClosed`).
- **A wipe**: back at the glade's edge (its way in), the team healed, XP, ₽, items and the cleared rounds kept; the
  glade being searched is gone, a fresh one next time.
- Off: the area plays as a plain secret area (its short deck, then its boss), as before. A glade in a save is kept.

Files: engine `src/engine/tracks.ts`, `src/engine/tracksMode.ts` (hooks in `run.ts`: `isAreaSealed`, `isAreaClosed`,
`applyWipe`, `arriveAtTracks`, `teamSwapsOpen`, the `tracks_round` event); store `src/store/run.ts` (`beginTracks`,
`tapBush`, `meetBush`, `finishTracksOutro`; the found Stantler's K.O. and catch in `settleBattle` / `settleThrow`),
`src/store/tracks.ts` (the server's check); UI `src/components/Tracks.tsx`, `src/screens/area/TracksRun.tsx`,
`src/styles/tracks.css` (docs/15 §46); scenes `src/fx/timelines/tracks.ts`, `src/fx/timelines/cinema/stantler.ts`,
sounds `tracks.*` in `src/audio/sfx.ts`; admin `src/admin/sections/TracksModeBox.tsx`; kitchen sink
`src/screens/kitchen/TracksBits.tsx`; migration `supabase/migrations/0124_tracks_in_the_snow.sql`. Tests
`tests/engine/tracks-in-the-snow.test.ts`, `tests/tracks-in-the-snow-sql.test.ts`, `e2e/tracks-in-the-snow.spec.ts`.

### 4.2 Evergreen Hill: Christmas Eve on the hill — built

- (The Lost Presents were dropped by the review.) A simple deck: 2 wild, 2 trainers, a Pokémon Center and **3 Gift
  cards** (§4.0, Delibird's help included), no item card: its content says `{ wild: 2, trainer: 2, gift: 3 }` (and the
  item card and Center every deck gets), so while the Gift card is on its gifts take the item card's place (8 cards),
  and off it plays as a plain secret area (6 cards, its item card).
- **Delibird's intro** reuses the Gift: after the deck, a different present (silver paper, gold bow, glowing); only
  MAKE IT BIGGER is offered; it grows, shakes and bursts on the last tap: shiny Delibird, Lv.40. Players don't know it
  will break.

**Built** (2026-11-01) on the Gift card's own switch: the boss is marked **`present: true`** (`BossDef.present`, Admin →
Areas → the boss's "Out of a present"; usable by any area's boss). Its challenge (FACE IT, where the boss normally
comes) opens the present screen (`startBossPresent`: a silver present at level 1, no OPEN, no odds, no INFO, "What could
be inside?"); each MAKE IT BIGGER grows it a level, the 5th tap (`giftCard.bossTaps`) bursts it: it strains, rips and
bursts in silver and gold, shiny Delibird pops out with its cry, then **FIGHT!** is the area's `legendaryBoss` fight as
usual (Lv.40, caught as any boss). A returning Delibird (it fled the catch) is a plain card of the deck. Off, the boss
comes as it always did. The present plays again on each new challenge (after a wipe). Files: as §4.0's
(`src/fx/timelines/present.ts`'s `burst`, `PresentView`'s boss state, `challenge()` and `beginBossPresent` in
`src/store/run.ts`), and `tests/content/snowglobe-valley.test.ts` checks the deck and the boss.

### 4.3 Crown Shrine: Whiteout (weather survival)

**Built** (its switch `whiteout`, Off). Engine `src/engine/whiteout.ts` and `whiteoutMode.ts` (the area's settings,
`DEFAULT_WHITEOUT`, the blizzard's wear), the wear in the battle engine (`src/engine/battle.ts`: `weather`, `noBag`, the
`weather` log entry), its hooks in `src/engine/run.ts` (`teamSwapsOpen`, `applyWipe`, `isAreaClosed` / `isAreaSealed`,
`applyFieldItem`, `arriveAtWhiteout`), the run in `src/store/run.ts`; UI `src/components/Whiteout.tsx` and
`src/screens/area/WhiteoutRun.tsx`, its scenes on the pixel engine `src/fx/timelines/whiteout.ts` and Abomasnow's
entrance `src/fx/timelines/cinema/abomasnow.ts`, its sounds (`whiteout.*` in `src/audio/sfx.ts`); admin
`src/admin/sections/WhiteoutModeBox.tsx` (Admin → Areas → Special mode: whiteout); migration
`supabase/migrations/0125_whiteout.sql` (inlined in `supabase/seed.sql`); the mode on Crown Shrine in
`scripts/content-snowglobe-valley.ts` (so 0122 writes it). Tests `tests/engine/whiteout.test.ts`,
`tests/whiteout-fx.test.ts`, `tests/whiteout-sql.test.ts`, `e2e/whiteout.spec.ts`. Its screens: docs/15 §47.

- The weather is **docs/62's Snow**, the game's weather system (`BattleState.weather`, `engine/weather.ts`): every
  Pokémon that isn't Ice type loses **4% of its max HP at its turn**, both sides, with docs/62's snowfall, chip and log
  line. (Weather is otherwise off in small worlds; this area's mode turns it on: `whiteoutWeather` is the fight's
  weather there, before the area's own.) The admin picks the weather (snow, a sandstorm or none); the share is the
  rule's, not a number of the area's.
- **Waves of 2, 3 and 4 foes**, various types, one Ice type in each; the last holds an Ice type and one foe strong
  against each starter line: Glalie · Bronzong (Lv.47); Beartic · Sawsbuck · Absol (48–49); Walrein · Crabominable
  (vs Stoutland) · Lanturn (vs Toucannon) · Ursaluna (vs Ampharos) (49–50), below Abomasnow's Lv.50 (the user's call,
  2026-11-01). No Ghost type.
- **A bonfire after every wave, the last just before Abomasnow**: a cozy animated fire with the team around it; it
  heals 40%, and only there can the team change and items be used. **No bag in battle**: "It's too dangerous to open
  the bag here, items might fly away."
- Abomasnow's intro (the crown tree shakes, it steps out), then the boss, Lv.50, in the blizzard. A wipe: back to wave
  1, healed, XP and items kept.
- As built (the user's design, 2026-11-01): wave 1 Glalie 47, Bronzong 47 · wave 2 Beartic 48, Sawsbuck 48, Absol 49 ·
  wave 3 Walrein 49, Crabominable 49, Lanturn 50, Ursaluna 50 (wild, not catchable, always in that order; the admin's).
  The way in heals as a Center does and opens with the intro (the blizzard rolls in, eyes glow in the crown tree), then
  a pop-up with six short rules, TEAM until it begins, NOT NOW and BRAVE THE BLIZZARD. A bonfire after every wave
  heals **40 % of max HP to every team member still standing** (a K.O. one stays K.O.: the bag is open there, a
  Revive brings it back; my call, the design said "heals the team 40%"); the heal is given once, a reload doesn't give
  it twice. In battle the bag stays shut (the engine refuses items), between fights too but at a bonfire. No travel
  while it's under way (the nightmare's lock: the Mart and menus stay open). The boss caught: the outro, and the shrine
  closes for good (`isAreaClosed`, whatever the switch says later). **The boss beaten but not caught** (a throw that
  fails, or none): back to wave 1, as a wipe (the user's call), the team healed and the way in's intro again. Switch Off: the plain secret area (its 6-card deck, then its boss).

### 4.4 Spear Pillar: the Race of Time and Space (time trial with forks)

- **15 fights in 12:00** from READY!, the clock on the server's time (it runs on with the app closed). Healed at the
  start, no Pokémon Center, the foes can't be caught (all met elsewhere).
- **A fork every 3 fights**, two gates, the next three foes of the chosen type: Fire or Grass · Dark or Psychic · Dragon
  or Ice · Electric or Ground · **Water or Steel**. Each gate also holds a find: an item or a time shard (+0:30).
- The last gate decides the raid: **Water → shiny Palkia, Steel → shiny Dialga**; Lv.70, foes' dice 8, 3 HP bars, teams
  up to Lv.70.
- Out of time or a wipe: back to the start, healed, XP and items kept, no limit.
- **One animation speed for everyone**: inside the race every fight plays at the quick speed whatever the player's
  setting, and auto-battle is off; the timer is tuned on it (the user's call, 2026-11-01).
- **One replay** once that legend is caught, with **other types**: Normal or Fairy · Rock or Flying · Bug or Dragon ·
  Ice or Dark, then only the other gate. Foes +4 levels, **10:00**. The pool holds both runs' types.

**Built** (2026-11-01, Off by default: its switch `timeRace`, Admin → Areas → Spear Pillar → Special mode: race of time
and space). The screens' rules: docs/15 §48.

- Engine: `src/engine/timeRaceMode.ts` (`DEFAULT_TIME_RACE`, every number above, `normaliseTimeRace`, `timeRaceRunsOn`,
  `timeRaceModeOf`, `timeRaceRaidRules`) and `src/engine/timeRace.ts`. The state is in the area's progress
  (`AreaProgress.timeRace`: `active`, `startedAt` and `deadline` on the server's time, `fights`, `path`, `gates`, `met`,
  `shards`, `won` (the legends opened, in order), `wonSeen`, `left`, `tries`), so the clock lives in the save and runs on
  with the app closed: `startTimeRace` (READY!: healed, the clock from now), `timeRacePlan` (the first race, or the replay:
  its forks, the other legend's gate alone at the end, +4 levels, 10:00), `openTimeRaceFork` / `pickTimeRaceGate` (a
  shard moves the deadline, an item goes into the bag), `timeRaceEncounter` (the gate's type from the pool, no species
  twice in a stretch while the pool allows), `winTimeRaceFight` (in time it counts; the last opens the last gate's legend;
  past the clock it counts for nothing), `timeRaceTimeUp` and `timeRaceWipe` (back to the start, healed, XP and items
  kept), `timeRaceLock`, `timeRaceNoCatch`, `timeRaceSealed` (only its raids, until the legend won is caught: then the
  replay), `timeRaceBattleSpeed` (short motion at 1 / 1.5 the pace, inside a try only). `run.ts`: `isAreaSealed`,
  `applyWipe`, `arriveAtTimeRace`, `teamSwapsOpen`, `timeRaceVictoryToRaid`, the `time_race_fight` run event. The raids:
  `progressRaidState` opens each of the area's two raids on its own legend's win (never on the rounds); `raidRules` and
  `raidTeamCap` read the mode's raid numbers (Lv.70, dice 8, 3 bars, teams up to Lv.70); `autoAvailable` is off in the
  area; the autopilot, area Versus and double battles stay out of it.
- Store and screens: `src/store/run.ts` (`beginTimeRace`, `pickRaceGate`, `timeRaceExpired`, `openDueTimeRaceFork`,
  `finishTimeRaceVictory`, `healAndStartTimeRaceRaid`, the fight's win and loss), `src/screens/area/TimeRaceRun.tsx` (the
  guard: every page sends back to the area while a try runs, the clock ends it at 0:00 there), `src/components/TimeRace.tsx`,
  `src/fx/timelines/timeRace.ts`, the sounds `race.*` in `src/audio/sfx.ts`, a `clock` icon; in `Area.tsx`,
  `RoundGauge.tsx`, `BattleView.tsx` (one speed, the clock in its corner), `VictoryView.tsx`, `ContinueBar.tsx`,
  `AreaDetails.tsx`, `Team.tsx`, `ProgressRaidScreen.tsx`; kitchen sink `TimeRaceBits`, FX lab presets. Admin:
  `src/admin/sections/TimeRaceModeBox.tsx`. Strings `ui.timeRace.*` in the ten languages.
- Server: migration `supabase/migrations/0126_time_race.sql` (the switch's row, Off; `time_race_open()`;
  `raid_progress_time_race`, `raid_progress_time_race_won` and 0060's `raid_progress_special_locked` extended: a race
  area's raid takes teams and closes only once the cloud save's `timeRace.won` holds its legend, while the switch is on
  for the caller; Spear Pillar's mode where it has none). `supabase/seed.sql` carries it (inlined in its schema part; its
  Spear Pillar patch is a no-op there).
- Tests: `tests/engine/time-race.test.ts`, `tests/time-race-sql.test.ts`, `e2e/time-race.spec.ts`.
- Calls made in building it: a gate's find shows on the gate before the pick (the choice is the type and the find);
  the gates' items are Hyper Potion ×2, Revive, Max Revive (40/35/10), a shard 35 % of the time; fleeing a fight
  (where the game allows it) brings another foe of the same type and costs the time; READY! needs the server's time (the
  device's clock stands in only for a step taken before it was ever read on the page); the admins' No animations
  stays off for them.

### 4.5 Hall of Origin: the Stairway of Plates (Giratina's run, kept)

- The user's review: **keep it like the Giratina event.** Distortion World's portal run as it is (docs/28: the way in,
  cycles of 5 wild Pokémon and a find, then a boon pick of 3, no Center, no way out but a full K.O.), dressed for Arceus:
  10 landings of a stairway of light, each ended by an altar; the type-damage boon is a Plate.
- **Its Pokémon** (the user's call of 2026-11-29: 22 weren't diverse enough): **every Pokémon of the world that
  reaches 4 dice, fully evolved and not legendary**, 59 species, all met on the road or evolved from one met there, not
  catchable here; Lv.60–64, Delibird and Eiscue Lv.52–55, Baxcalibur rare at Lv.68–70. Every type is among them (a test
  checks the 18 types, another the 4-dice rule). Migration 0161 (§5 step 12).
- The 10th altar: shiny Arceus. The raid: **Lv.90**, foes' dice 10, teams up to Lv.90, **by the daily Arceus raid's
  rules** (the user's call of 2026-11-29: "the same rules as normal Arceus raids"; docs/40): no change as the fight
  starts; after its 1st and 2nd bars a random type, after its 3rd the one that hits hardest, on its last bar a random
  type before every strike, never the same type twice in a row; no charged attack; that raid's 5 bars at 0.85× its HP
  each (`raid.dailyRules`, `raidSpecialFor`). Until then its Plate changed on each of 4 bars (Normal → Ice → Steel → Dragon): the bar types stay
  the admin's to set on a portal raid, ignored while `dailyRules` is on (Admin → Areas → portal run → "Plays its
  Pokémon's daily-raid rules").

**Built** (2026-11-01): the portal run as it is, with a look on its mode. Its screens: docs/15 §49.

- **Engine**: `PortalRunMode.skin` (`'distortion' | 'plates'`; absent: Distortion World's, so Haunted Hollow's mode reads
  exactly as before) and `raid.barTypes` (the raid Pokémon's type as each bar starts) in `src/engine/types.ts`, cleaned
  by `normalisePortal` (`src/engine/portalMode.ts`: `portalSkin`, `PLATE_BARS`). The run's rules don't read the look.
  The raid: `createRaid` takes the area's `barTypes` (a progression raid of a portal area only), `takePlate` puts on the
  bar's type form at the start and after each broken bar (`raidPlate` in `battle.ts`: Arceus's form of that type, every
  die that type; nothing when it has that type already or has no type forms), logged as a `form` with
  `reason: 'plate'`. Its rules pop-up has its own flag (`platesRulesSeen`, `portalRulesSeen(save, skin)`,
  `markPortalRulesSeen`), so a Distortion World veteran still sees it once.
- **Content**: `HALL_OF_ORIGIN_RUN` in `scripts/content-snowglobe-valley.ts` (Distortion World's numbers, `skin:
  'plates'`, raid Lv.90 · dice 10 · 4 bars · teams up to Lv.90 · Normal, Ice, Steel, Dragon), on the Hall of Origin;
  migration 0122 regenerated (it writes each area's `mode`).
- **Screens**: `src/components/portalSkin.ts` (the look's context, `skinKey`, the prize, `plateKey`),
  `src/components/Portal.tsx` and `PortalFx.tsx` (every piece reads the look), `src/fx/timelines/plates.ts` (the way in,
  the altar, an altar lit, the victory, the raid's Plate), `src/fx/glitch.ts` (the light on its Pokémon),
  `src/styles/portal.css` (`.plates-panel`, `.plates-fx-tint`, `.ui-gleam`), the run's screens (`PortalRun.tsx`, the
  gauge, Home's CONTINUE, the area's details, the Team screen's way back, the preview, the wipe card, the toasts, the
  menus' lock), the raid's (the plain look for the Hall's raid, its lock; the `plate` scene, line, banner and history
  row). Words: `ui.plates.*`, `ui.raid.log.plate`, `ui.raid.plateBanner`, `ui.hist.plate`, ten languages.
- **Admin**: Areas → Special mode: portal run → **Its look** (Distortion World / Stairway of Plates) and the raid's type
  on each bar ("The Hall of Origin's Plates" fills Normal, Ice, Steel, Dragon); the same box holds both switches,
  "Distortion World runs" (`portalRun`) and "Stairway of Plates" (`platesRun`).
- **Switch** (the user's call of 2026-11-01): **its own**, `platesRun` (Off / On for admin / On for everyone, Off by
  default), so Arceus's climb opens without touching Distortion World and the other way round. A portal area whose look
  is the Stairway answers to `platesRun`, every other portal area to `portalRun`: one engine helper decides
  (`portalSwitchOf(mode)`, read by `portalRunsOn` and `portalModeOf` in `src/engine/portalMode.ts`, which every screen
  and rule goes through). Off, the Hall plays as a plain secret area (its deck, then its raid).
- **Server**: migration **0127** (`supabase/migrations/0127_plates_run.sql`): the `platesRun` row, Off (an admin's own
  kept), `plates_run_open()`, and 0057's `raid_progress_portal` redefined to pick the switch by the area's look, so
  every raid check that asks it (`raid_progress_special_locked`, the team writers) follows: the Hall's raid is locked
  until its climb is won while `platesRun` is on for the caller, whatever `portalRun` says. The teams are capped at Lv.90
  in the fight by the game (no team is capped on the server since 0065), and the raid's level, dice and bars are the
  game's, as for Giratina. The look and the bars' types live in the same `areas.mode` jsonb, written by 0122.
- **Tests**: `tests/engine/stairway-of-plates.test.ts` (each run on its own switch, the skin leaves Distortion World's
  mode as it was, the Hall's run is Distortion World's, the raid at Lv.90 / 90 / 4 bars, the Plates bar by bar, its rules flag),
  `tests/plates-words.test.ts` (the Plates' names, the look's words, their placeholders),
  `tests/content/snowglobe-valley.test.ts` (the Hall's mode), `tests/plates-run-sql.test.ts` (0127: the row, each raid
  on its own switch); `e2e/stairway.spec.ts` (with `portalRun` Off) (the way in, a blessing, the
  gauge, the victory, the rules for a veteran, the raid's first Plate).

### 4.6 Intros and outros, and closing

Every secret area has an intro and an outro on the pixel FX engine (as docs/53's legends): the moon and a leaping
silhouette, then fresh snow (Moonlit Glade); Delibird dropping presents, then the tree lit (Evergreen Hill); the
blizzard rolling in, then lifting (Crown Shrine); a clock face and a rift, then the legend's roar (Spear Pillar); a
stairway of light, then the Judgment (Hall of Origin). Once its boss is caught a secret area closes for good.

### 4.7 The starting gift (the user's call, 2026-11-21) — built

- Right after the partner pick, **a small blue present** holding the world's starting bag: Snowglobe Valley's
  **2 Potions, 5 Poké Balls, ₽10 and 2 Ice Heals** (`WELCOME_GIFT`). While its switch is on, a fresh start's bag and ₽
  begin empty and the present fills them once opened; off, the new-game bag (5 Poké Balls, 2 Potions) as before.
- Any small world can have one: `SmallWorld.welcomeGift` (₽ and items), Admin → Events → Small worlds → the world →
  Starting gift. Empty: the new-game bag.
- **Its own switch** (Admin → Config → features: Starting gift (small worlds)), Off by default; for a signed-in player
  the server confirms it (`welcome_gift_open()`, 0152) before the pick gives a present.
- The pop-up (docs/15 §45b) comes in the one-time pop-ups' queue at once (`welcomeGift`, owed like a world's goodbye):
  the present, OPEN, then what came out and OK. Closing it opens it too. It waits inside the world only; a player who
  leaves first finds it on the way back. Opened once (`WorldSave.welcome`: due → opened), even if the switch went off
  meanwhile (the bag started empty for it).
- Files: `src/engine/welcomeGift.ts` (`enterWorld`'s `welcome`), `src/store/welcomeGift.ts`,
  `src/components/WelcomeGift.tsx`, the blue look in `src/fx/timelines/present.ts`, `ui.welcomeGift.*` in the ten
  languages, `tests/engine/welcome-gift.test.ts`, `tests/welcome-gift-sql.test.ts`, `/kitchen-sink` (WelcomeGiftBits).

### 4.8 The Frost League's Elite Rebattle (the user's brief, 2026-11-29) — built

> **Your part:** run `0160_snowglobe_rebattle.sql` (§5 step 11), then Admin → Config → **Elite Rebattle (small
> worlds)**: On for admin to try it, On for everyone to open it.

- **What:** the game's Elite Rebattle (docs/19 §5), inside the world: once the Frost League is won, its Elite Four and
  Champion Nicholas again in the four tiers, a gauntlet each (no Center, items allowed, a loss starts the tier over
  healed, each Pokémon pays once a tier at the tier's ₽ multiplier). Its square on the world's Home (under the way to
  finish the world) and its page (`/events/rebattle`) as everywhere else; the rules behind its INFO are the rebattle's.
  It is the one event that reaches inside a small world.
- **Levels:** around **+5 (Bronze), +10 (Silver), +15 (Gold), +20 (Diamond)** over each member's League team (Lv.58–65
  up to 73–80). The tiers' foes' upgrades as everywhere: the League's 7, + 1, + 2, + 3, then 10 in Diamond.
- **Teams** (`REBATTLE` in `scripts/content-snowglobe-valley.ts`), three Pokémon each, mostly the League's, one changed
  here and there; no Ghost type (§2.1):

| | Bronze (+5) | Silver (+10) | Gold (+15) | Diamond (+20) |
|---|---|---|---|---|
| Fjord | Dewgong, Lapras, Cloyster | **Lanturn**, Lapras, Cloyster | Dewgong, **Milotic**, Cloyster | Dewgong, Cloyster, **Gyarados (Mega)** |
| Gunnar | A-Sandslash, Corviknight, Klinklang | A-Sandslash, **Bronzong**, Klinklang | **Tinkaton**, Corviknight, Klinklang | A-Sandslash, Corviknight, **Skarmory (Mega)** |
| Drasna | Altaria, Dragonite, Baxcalibur | the same | the same | Altaria, Dragonite, **Baxcalibur (Mega)** |
| Holly | Glalie, Walrein, A-Ninetales | **Vanilluxe**, Walrein, A-Ninetales | Glalie, **Avalugg**, A-Ninetales | Walrein, A-Ninetales, **Glalie (Mega)** |
| Nicholas | Mamoswine, Weavile, Abomasnow (Mega) | Mamoswine, **Frosmoth**, Abomasnow (Mega) | Mamoswine, **Lapras (Gigantamax)**, Abomasnow (Mega) | **Weavile (Z-Move)**, Lapras (Gigantamax), Abomasnow (Mega) |

- **The powers:** a trainer's Pokémon can carry its own (`TrainerMon.power`: `mega`, `gmax` or `z`; Admin → Trainers →
  the trainer → its Pokémon's power). It Mega Evolves or Gigantamaxes on its first turn, or opens with its Z-Move,
  whatever its place in the team, the region, a small world or the player's own unlocks (`enemyPlanFor`), as the
  Champion's Abomasite already did in the League. Each of a trainer's Pokémon is its own fight, so a Champion's Mega and
  Gigantamax never share one. Nicholas's Abomasnow Mega Evolves in every tier, as it does in the League.
- **Its switch** (docs/15 §20): Admin → Config → features: **Elite Rebattle (small worlds)** (`worldRebattle`), Off by
  default, and the Elite Rebattle's own switch must be on too. For a signed-in player the server confirms it
  (`world_rebattle_open()`, 0160) before START. Off: the world plays as before (no square, its page sends the player
  out, as any event's).
- **The world's leaderboard** still ends at its League (`rebattleOnBoard`): the rebattle is a bonus for its last days,
  not a step of its race. When the world ends its progress stays in the save, unseen.
- Files: `src/engine/powers.ts` (`enemyPlanFor`), `src/engine/rebattle.ts` (`rebattleRegions`),
  `src/engine/events.ts` (`worldRebattleOn`, `eventUnlocked`), `src/store/rebattle.ts` (`startRebattleChecked`),
  `src/screens/events/world.tsx` (its square), `tests/engine/snowglobe-rebattle.test.ts`,
  `tests/snowglobe-rebattle-sql.test.ts`.

## 5. Setting it up (after the review)

The Stairway of Plates (§4.5): 0122 carries the Hall of Origin's mode (its look, its numbers and its raid's Plates);
its switch comes with 0127 (step 7).

1. Run in the Supabase SQL editor
   [`supabase/migrations/0122_snowglobe_valley.sql`](https://github.com/Splifingald/pokedice/blob/version/2_9/supabase/migrations/0122_snowglobe_valley.sql)
   (generated by `pnpm snowglobe-valley --sql`; safe to run again). It writes the region, areas, pools and trainers,
   adds the world to `smallWorlds` (the switch and the other worlds kept) and bumps `configVersion`.
   `supabase/seed.sql` does not carry it (content migrations aren't inlined there, as Haunted Hollow's).
2. Or, over an admin export: `pnpm snowglobe-valley <in.json> <out.json>`, then `pnpm import-bundle`.
3. **The Gift card** (§4.0, §4.2): run
   [`supabase/migrations/0123_gift_card.sql`](https://github.com/Splifingald/pokedice/blob/version/2_9/supabase/migrations/0123_gift_card.sql)
   in the Supabase SQL editor (after 0122: the decks' `gift` copies and Delibird's `present` are in 0122's content). It
   adds the `giftCard` row (Off, an admin's own row kept), `gift_card_open()` (the switch as the server reads it) and
   bumps `configVersion`. Safe to run again. `supabase/seed.sql` carries it too (inlined). Then Admin → Events → Gift
   card: **On for admin** to try it, then **On for everyone**.
4. **Tracks in the Snow** (§4.1): run in the Supabase SQL editor, after 0122,
   [`supabase/migrations/0124_tracks_in_the_snow.sql`](https://github.com/Splifingald/pokedice/blob/version/2_9/supabase/migrations/0124_tracks_in_the_snow.sql)
   (its switch `tracks`, Off, and `tracks_open()`; safe to run again). `supabase/seed.sql` carries it too (inlined).
   Moonlit Glade's mode itself comes with 0122. Then Admin → Areas → Moonlit Glade → Special mode: Tracks in the Snow:
   the switch **On for admin** to try it, **On for everyone** to open it. Publish.
5. **Crown Shrine's whiteout** (§4.3): deploy the client (the switch is Off: nothing changes for anyone), then run
   [`supabase/migrations/0125_whiteout.sql`](https://github.com/Splifingald/pokedice/blob/version/2_9/supabase/migrations/0125_whiteout.sql)
   (after 0122; safe to run again). It gives Crown Shrine its whiteout when it has no mode yet, adds the switch
   `game_config.whiteout` Off, creates `whiteout_open()` and bumps `configVersion`. `supabase/seed.sql` carries it too
   (inlined in its schema part). Then Admin → Areas → Crown Shrine → **Special mode: whiteout**: check the waves, the
   weather and the bonfires' heal; the switch **On for admin** to try it, **On for everyone** to open it. Publish.
6. **The race of time and space** (§4.4), once the client is deployed: run in the Supabase SQL editor
   [`supabase/migrations/0126_time_race.sql`](https://github.com/Splifingald/pokedice/blob/version/2_9/supabase/migrations/0126_time_race.sql)
   (after 0060 and 0122; safe to run again): the switch `timeRace` (Off), Spear Pillar's race where it has no mode yet,
   and the server's checks on Dialga's and Palkia's raids. `supabase/seed.sql` carries it too (inlined). Then Admin →
   Areas → Spear Pillar → Special mode: race of time and space: check the numbers, the switch **On for admin** to try
   it, **On for everyone** to open it. Publish.
7. **The Stairway of Plates' own switch** (§4.5), once the client is deployed: run in the Supabase SQL editor
   [`supabase/migrations/0127_plates_run.sql`](https://github.com/Splifingald/pokedice/blob/version/2_9/supabase/migrations/0127_plates_run.sql)
   (after 0057; safe to run again): the switch `platesRun` (Off, an admin's own kept), `plates_run_open()`, and the raid
   checks reading it for the Hall of Origin (Distortion World's keep `portalRun`); it bumps `configVersion`.
   `supabase/seed.sql` carries it too (inlined). Then Admin → Areas → Hall of Origin → Special mode: portal run: check
   its look and numbers, then the **Stairway of Plates** switch **On for admin** to try it, **On for everyone** to open
   it (Distortion World's switch is left as it is). Publish.

8. **The starters of 2026-11-21** (§1, §6): run in the Supabase SQL editor, after 0122,
   [`supabase/migrations/0150_snowglobe_starters.sql`](https://github.com/Splifingald/pokedice/blob/ccr-d16664f2-7ggbid/supabase/migrations/0150_snowglobe_starters.sql)
   (safe to run again). It sets the region's starters and the world's in `smallWorlds` to Alolan Sandshrew, Sneasel and
   Alolan Vulpix, adds the five wild rows that put all three on Snowy Trail and Pinewood Forest, takes the Ice Stone
   and the Razor Claw out of the world's Mart and out of Holly Village and Icicle Cave's old finds, gives Toy Workshop
   and Icicle Cave their two item cards and their new loot (only the evolution finds), each where its area exists, and
   bumps `configVersion`; nothing else of the world changes. `supabase/seed.sql` does not carry it (content,
   as 0122). Re-running 0122 after it would bring back the old starters: run 0150 again then.

9. **No Pokémon below the level it is reached at** (§2.1): run, after 0122 and 0150,
   [`supabase/migrations/0151_snowglobe_levels.sql`](https://github.com/Splifingald/pokedice/blob/ccr-d16664f2-7ggbid/supabase/migrations/0151_snowglobe_levels.sql)
   (safe to run again). Staravia moves from Pinewood Forest to Holly Village (15–18), Quagsire from Frozen Pond and
   Ampharos from Holly Village to Frostbite Harbour (31–34, 33–36), Sudowoodo from Toy Workshop to Icicle Cave
   (30–32); Clown Jingle's Sudowoodo becomes a Bonsly and Ace Trainer Crystal's Piloswine a Swinub. It bumps
   `configVersion`. Content only: no deploy needed, and `supabase/seed.sql` does not carry it.

10. **The starting gift** (§4.7), once the client is deployed: run
   [`supabase/migrations/0152_welcome_gift.sql`](https://github.com/Splifingald/pokedice/blob/ccr-d16664f2-7ggbid/supabase/migrations/0152_welcome_gift.sql)
   (safe to run again): the switch `welcomeGift` (Off, an admin's own kept), `welcome_gift_open()`, Snowglobe Valley's
   gift in its `smallWorlds` entry, and `configVersion`. `supabase/seed.sql` carries it too (inlined). Then Admin →
   Config → Starting gift (small worlds): **On for admin** to try it (a fresh start in the world: reset your progress
   there first), **On for everyone** before the event opens.

11. **The Frost League's Elite Rebattle** (§4.8), once the client is deployed: run in the Supabase SQL editor
   [`supabase/migrations/0160_snowglobe_rebattle.sql`](https://github.com/Splifingald/pokedice/blob/ccr-d59aa1f8-parir4/supabase/migrations/0160_snowglobe_rebattle.sql)
   (after 0122; generated by `pnpm snowglobe-valley --rebattle-sql`; safe to run again). It writes the 20 tier
   trainers, the world's lineup inside `rebattleLineups` (every region's kept), the switch `worldRebattle` (Off, an
   admin's own kept), `world_rebattle_open()`, and bumps `configVersion`. `supabase/seed.sql` carries it too (inlined).
   Then Admin → Config → **Elite Rebattle (small worlds)**: **On for admin** to try it (the Frost League won in the
   world), **On for everyone** to open it.

12. **The Hall of Origin's Pokémon and its Arceus raid** (§4.5), once the client is deployed: run in the Supabase SQL
   editor
   [`supabase/migrations/0161_hall_of_origin.sql`](https://github.com/Splifingald/pokedice/blob/ccr-d59aa1f8-parir4/supabase/migrations/0161_hall_of_origin.sql)
   (after 0122 and 0159; safe to run again). Its wild rows become the 59 Pokémon of the world that reach 4 dice, and its
   raid plays the daily Arceus raid's rules (5 bars, no fixed Plates); it bumps `configVersion`. Content only:
   `supabase/seed.sql` does not carry it. Run before the client is deployed, an older build plays the raid with 5 bars
   and no Plates (no daily rules), so deploy first.

Later changes, once 0122 has run on live, come as patches of their own (as Haunted Hollow's 0055 onwards), never by
regenerating 0122 (`tests/snowglobe-valley-sql.test.ts` checks that 0122 and its patches land what the script writes).

## 6. The first review (2026-11-01)

The user's notes, left in the artifact's feedback boxes, each answered there:

| Note | What changed |
|---|---|
| Starters too different, Spheal most | Rowlet, Popplio, Mareep: plain three-stage lines, evolving at about the same levels, none strong against Ice (a test); replaced by the third review |
| Ember Springs: no Houndoom line | Gone from the world (a test); Magcargo and Absol take its places |
| Frost League: the Champion's Abomasnow with a Mega Gem | Abomasnow is his ace (last, Lv.60) and he holds an Abomasite: a gem among a trainer's items makes its ace Mega Evolve whatever the region or a small world (`enemyPlanFor`, `tests/engine/trainer-mega-gem.test.ts`). Built |
| A special card in every normal area | The Gift card (§4.0) |
| Moonlit Glade: a prototype; a boss intro; its Pokémon elsewhere | A playable prototype on the artifact; the intro; Stantler, Buneary, Lycanroc on the road |
| Evergreen Hill: not the Lost Presents | Three Gift cards and Delibird's bursting present (§4.2); Delibird and Comfey on the road |
| Crown Shrine | §4.3: docs/62's Snow, waves 2–3–4, bonfires with team and bag, no bag in battle |
| Spear Pillar: animation speed; other types for the replay | §4.4 |
| Every secret area: an intro and an outro | §4.6 |

### The second and third reviews (2026-11-01)

| Note | What changed |
|---|---|
| Spear Pillar: quick speed, no auto-battle | §4.4 |
| Crown Shrine: the waves' levels are fine | Kept |
| Moonlit Glade: three rounds, 3 × 3, 3 × 3, 4 × 4; the first bush never Stantler, never next to it on the 4 × 4 | §4.1 and the prototype |
| Starters: no game starters | Mareep, Lillipup, Pikipek (§3 for the measures) |
| Hall of Origin: like Giratina's, every type, raid Lv.90, the 4 Plate bars | §4.5 |

### The fourth review (2026-11-21)

| Note | What changed |
|---|---|
| Starters: Alolan Sandshrew, Sneasel, Alolan Vulpix, also catchable in the first areas | Built (§1, §3): all three wild on Snowy Trail (rare) and Pinewood Forest; 0150 |
| Their evolution items: found in the Lv.20–25 areas (2 Ice Stones and the Razor Claw), none before, not sold, three times the quantities (shiny hunters), easy to get | Built (§2.1, §2.2): 3 Ice Stones + 3 Razor Claws in Toy Workshop (20–26), 3 Ice Stones in Icicle Cave (25–32), all on the first round (two item cards, only those finds); out of the Mart and of Holly Village; a gift now takes one item card's place, not all of them (§4.0); 0150 |
| A small blue gift right after the partner pick: 2 Potions, 5 Poké Balls, ₽10, 2 Ice Heals | Built (§4.7): its own switch, Off; 0152 |
| Spear Pillar: the race's clock too long | 6:00 for the first run, 5:00 for the replay (`DEFAULT_TIME_RACE`; 7:00 / 6:00 first); 0156 for live |
| Spear Pillar: the same reward behind both doors | A fork's two gates never hold the same find (`drawFind`'s `taken`) |
| Spear Pillar: INFO says which type leads to Dialga or Palkia | "The last gate decides which legend you face": the surprise kept until the last fork |
| Spear Pillar: the last doors name Palkia and Dialga | They don't any more: the legend stays a surprise until its raid |
| Spear Pillar: the theme for the whole area, and its raids | The intro's night for as long as the player is there, and on its raids' page and fights |
| Spear Pillar: its raids' effects (the event only) | `TIME_RACE_SPECIALS` on the race's numbers (Lv.70, 3 bars, dice 8). **Palkia**: snow that spares no one (every Pokémon out, Ice types too, loses 4 % a round; never Palkia), last bar +2 Water dice. **Dialga**: Patience (a round as usual, a round waiting: no strike, hits on it halved, no status takes; a round at ×1.5), last bar +2 Steel dice. Both: freezing lasts one turn. The main game's Dialga and Palkia keep theirs; the Hall of Origin's Arceus keeps its Plates (a test) |
| Spear Pillar: its raids' intro | Dialga's and Palkia's own entrances (docs/53), as anywhere in the game, with Legendary intros on |
| Spear Pillar: the doors should look cooler | Gateways of the ruins: stone pillars and arch, a keystone and a swirling rift in the type's colour (docs/15 §48) |
| Hall of Origin: 3 Pokémon a landing, ₽100 each the first time, the find after the battles | `HALL_OF_ORIGIN_RUN` wild 3, `landingGold` 100 (paid once per landing, kept through a wipe: `PortalState.paid`); on the Stairway the find comes after its battles (`portalCycle`); INFO says the ₽; 0159 for live |
| Moonlit Glade and Evergreen Hill: played again once their shiny is caught | The glade from round 1 after its outro, ending on a classic Stantler; the hill's runs end on a plain Delibird, one Gift card a run (§2.1) |
| Evergreen Hill: closed once the shiny Delibird is caught; missed, only its fight again | Built (§2.1): every small world's secret area played plainly |
| A wild Staravia at Lv.11 in Pinewood Forest | Five Pokémon met below the level they're reached at, moved to areas of their level (§2.1, §5 step 9); a test checks it for wild Pokémon and trainers; 0151 |
| Secret areas' banners: show the date conditions well | A locked row says its date ("Opens Thu 24 Dec, 13:00", with a clock): alone when no condition is left (Evergreen Hill showed nothing), on a line under the condition when both are still to come (Spear Pillar, the Hall of Origin); the toast and the Areas sheet say both (docs/15 §22) |
