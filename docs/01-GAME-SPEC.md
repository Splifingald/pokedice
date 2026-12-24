# Pokédice — Game Design Specification

**Version:** 1.10 · **Author:** Grégoire · **Status:** built · v1.2 added the Grass Heal face, Multi EXP and starters in the catch-all pool; v1.3 added full Kanto, gyms, secret areas, area type insights and the in-game help; v1.4 added encounter decks, easy areas, and HP-based pacing (damage is exactly the dice); v1.5 added item finds with loot decks, the classic items, one-item-per-turn battles, dice-based catching with Poké Balls, and Pokédollars (₽); v1.6 doubled Pokémon XP (`xpMultiplier`), rolls the dice automatically at the start of each turn, allows a voluntary switch after the roll, and reworked the UI (side / bottom bar, encounter pop-up, Pokédex "where to find it"); v1.7 made Speed the base stat ÷ 10 (rounded down), set XP per K.O. back to the foe's level for the Pokémon and the exploration bar alike with every XP requirement about ÷ 4, added dice descriptions, the `noEscape` rule (on by default) and the optional `showRoundPreview`; v1.8 made dice grow with levels and evolutions (§4.2 dice schedule, 1–5 dice) and gave each attack a single type, its most effective dice type (§2.3); v1.9 added Revive / Max Revive, selling to the Mart, energy (§5.5), status dice drawn as numbers with a coloured outline, and shiny trainer Pokémon, and removed passive HP regen; v1.10 replaced the exploration gauge with rounds (§1.1), gave Ditto its Transform (§2.5), added evolution stones and fossils (§5.3, §4.6) and a phone-first victory recap (§10.3)
**Nature:** personal, non-commercial fan project. No monetisation; Nintendo assets are referenced as public sprite URLs, never redistributed.

This document is the single source of truth for *rules*. `02-DATA-MODEL.md` covers storage and seeding, `03-BUILD-PLAN.md` covers implementation.

---

## 1. Core loop

```
New game  →  choose a starter (Bulbasaur / Charmander / Squirtle, Lv.5)
Map       →  pick an unlocked Area
             └─ Area runs a chain of weighted Encounters, each previewed before you commit
                  ├─ Wild Pokémon    → battle → catch throw (d6 + ball ≥ catch value)
                  ├─ Trainer         → 1–3 battles in a row → Pokédollars
                  ├─ Pokémon Center  → full heal + team swap
                  ├─ Legendary boss  → fixed, once, challenged once every round is done
                  └─ Item find       → an item or Pokédollars from the area's loot deck
             └─ Going through the whole deck is a round; an area asks for 1–2 rounds
             └─ Rounds done (+ its gym / legendary beaten) → next Area unlocked
₽         →  Upgrade menu (dice + combos, account-wide) and the Poké Mart (stock grows with badges)
Goal      →  clear the areas, then 151/151 in the Pokédex
```

### 1.1 Encounter chain

- Each area defines weights for `wild`, `trainer`, `center`, `item`.
- **Encounter deck** (`game_config.encounterMode = 'deck'`, the default): an area's weight for each kind **is the number of copies of that card in its deck** (v1.6 — e.g. wild 8, Center 1, item 1 is a 10-card deck); kinds the area can't produce (no wild pool / no trainers / no loot) get none. The deck is shuffled, one card is drawn per encounter, and what's left is saved per area; a fresh deck is dealt when it runs out. Every deck therefore holds the area's exact mix, and a Center is never more than 18 encounters away with the bundled 10-card decks. With `encounterMode = 'random'` each encounter is rolled independently from the weights instead (at 10 % Centers, 1 run in 100 goes 43+ encounters without one).
- Forced encounters — the entry Center, an easy-area Center and dev-tool picks — and the challenges the player chooses (gym battles and due legendaries, taken with CHALLENGE / FACE IT on the area screen, or put off with NOT YET) come on top of the deck and use no card. A skipped encounter has used its card.
- **Rounds** (v1.6): going through an area's whole deck is a **round**; the next round deals a fresh, shuffled deck. Every round **opens with a Pokémon Center**, outside the deck (the Center cards inside it still count), unless it would do nothing — every Pokémon, team and Box, at full HP and nobody in the Box to swap in. The area screen's **round gauge** shows one segment per card, with an icon for each encounter already met this round and blanks for what's to come (`game_config.showRoundGauge` hides it). With `showRoundPreview` (off by default, v1.7) a row under it reveals the cards still to come and the gym badge / legendary waiting at the end. `AreaProgress.round` counts rounds; `drawn` holds the cards met this round; `roundStartXp` is the gauge when it began. A wipe loses the round (§6.4).
- **Pity for new Pokémon** (`game_config.newPokemonPity`): the more rounds a player has done in an area, the likelier its wild Pokémon they haven't caught. A Wild card picks from the area's wild pool by weight; up to `startRounds` (5) rounds done that's all, and from there the chance that the wild Pokémon is one not caught yet rises linearly to `maxMultiplier` (×10) its usual odds (their share of the pool) at `fullRounds` (50), and stays there — never past 100 %. The ones not caught are weighted up together, so their odds among themselves don't change; nothing changes once every one is caught, or while none is. Roamers and legendaries aren't touched. Same curve as the once-only finds' (§5.4); Admin → Config → *New Pokémon — pity*; Areas → Wild pool shows each Pokémon's usual odds → its odds at full pity when it's the last one not caught.
- **Never two Pokémon Centers in a row** (v1.7): decks are dealt with their Centers apart, a round that opens with a Center doesn't turn a Center over first, and after any Center (round-opening, forced or from the deck) the next encounter is something else — a Center card on top waits one encounter. `AreaProgress.lastCenter` remembers the last one. When only Centers are
  left in the deck right after a Center (a legendary's lair is 6 Centers and 2 finds), they are turned over at once and
  the round ends and counts (`recordDraws`); before, they were set aside one draw at a time, a new deck was dealt in
  the middle of a draw and the round never counted, so the gauge jumped back and the lair's legendary never came.
- **Forced Center:** the *first* encounter on entering an area is a **Pokémon Center** if and only if at least one team member is below full HP. Otherwise it is drawn normally.
- **Easy areas** (`easyMode`, set per area in admin): whenever a team member is at 0 HP, the next encounter is a Center.
- **Preview before commit.** Every rolled encounter is first shown in a pop-up — wild: sprite, name, level, types, and whether it is a new catch; trainer: name, sprite, and the team size with levels — with the team to pick a lead from. The player then chooses:
  - **FIGHT** — start it.
  - **FLEE** (a wild Pokémon) / **AVOID** (an ordinary trainer) — discard it and roll a different encounter before the battle starts. Free. Not available for the Pokémon Center, a gym battle or a legendary boss.
  - `game_config.skipPolicy` (`'free'` | `'once'` | `'none'`, default `'free'`) exists because free unlimited skipping lets a player fish for ideal matchups. If playtesting shows that's a problem, switch it to `'once'` (one skip per encounter, the second roll is committed).
- **RUN** is additionally available *inside* a wild battle: it ends the encounter immediately with no XP, no Pokédollars, no catch, and rolls the next encounter. Damage taken is kept. Trainer battles and legendary bosses cannot be fled.
- The chain is endless — the player continues until every round is done, or leaves via the Map.
- **Rounds to clear** (v1.10, replacing the exploration gauge): each area has `roundsToClear` (DB `areas.rounds_to_clear`; null = never clears, the secret areas). A round counts once the last card of its deck is dealt with (won, healed, picked up…); a wipe drops the deck, so the round in progress never counts, and rounds already done are never lost. The area header shows **Round n/N** after the area name (a ✓ once every round is done, the index hidden) and one gauge, unlabelled, for the round being explored; easy mode stays a hidden rule (never shown); a toast says "Round 1/2 complete!" or "… cleared!". Balancing (v1.10): areas that used to clear in under one deck got smaller decks (same mix, fewer copies) and 1 round; Route 1, Routes 22 & 2 and Safari Zone need 2 — about 180 main-route encounters against ~163 before. Saves from before convert: a cleared area has all its rounds, otherwise the share of the old gauge filled, rounded down (`LEGACY_GAUGE`). Content without round counts (an old database) is refused as not playable. In `encounterMode: 'random'` no rounds are dealt, so areas don't clear there.
- Map, Team, Shop, Upgrades, Pokédex and Settings are reachable **between** encounters at any time.

### 1.2 Starting the game

Title → a short intro → pick one of **Bulbasaur, Charmander, Squirtle at level 5**. It goes straight into the team (slots 2 and 3 empty). The chosen starter is marked caught in the Pokédex; the other two are catchable as **rare** encounters in **Cerulean Cave** (the post-game secret area — added so 151/151 is reachable), and each is also a **very rare** find (weight 1) in one early area: Bulbasaur in Viridian Forest, Charmander on Route 4 & Nugget Bridge, Squirtle on Routes 5 & 6. They appear in no trainer team.

---

## 2. Battle

### 2.1 Setup

- Player team = up to **3 active Pokémon**. Before each fight the player picks which one to send.
- **Speed** (the species' base Speed stat + its level, docs/52; base ÷ 10 from v1.7 until then) decides who acts first. Tie → player. With `noEscape` (the default, v1.7) there is no FLEE / AVOID before a fight and no RUN during one.
- Each Pokémon enters with a **reroll budget = its `rerolls` stat**, spent over the whole battle, not per turn.

### 2.2 A turn

1. **Status tick** — damage-over-time on the acting Pokémon resolves first (Burn, Poison). A K.O. here ends the turn.
2. **Stun check** — if Frozen- or Paralyze-stunned, the turn is skipped and the stun counter decrements.
3. **Roll** — all of the Pokémon's dice are thrown. The game throws them for the player as the turn starts (v1.6):
   items, a voluntary switch and RUN all stay available after the roll. A stunned Pokémon with no item that could help
   skips its turn on its own.
4. **Reroll phase** — the player taps dice to select them and presses REROLL: selected dice are rethrown, unselected are kept. **One press = one reroll spent**, however many dice were selected. Repeat until the budget is empty or the player presses ATTACK. The AI does the same thing internally (§8).
5. **Resolve** — §2.3.
6. **Apply status faces** — §3.2.
7. Turn passes.

A Pokémon at 0 HP faints. Player side: if another active Pokémon is alive, the player picks a replacement — free, does not cost a turn. If all 3 are down → **wipe**, §6.4.

### 2.3 Damage formula

The attack **as a whole** takes one type (v1.8): the one among the Pokémon's dice types that hits the defender hardest.

```
attackType     = the dice type with the highest typeMultiplier(type, defender)
dieDamage(d)   = (faceValue(d) + dieUpgradeBonus(d.type)) × typeMultiplier(attackType, defender)
comboDamage    = comboBonus(bestCombo) × typeMultiplier(attackType, defender)
rawDamage      = Σ dieDamage(d) + comboDamage          (base dice included)
finalDamage    = max(1, round(rawDamage))
```

Example: Kabuto (2 water dice, 1 rock die, 1 base die) vs Pidgeotto (Normal/Flying) attacks as **Rock**: every die, the base die included, is ×2.

- `faceValue` — the rolled face's number. Status faces use their **fallback value** (§3.1).
- `dieUpgradeBonus` — account-wide die track (§5.2), applied **per die, before** the type multiplier. **Base dice have no track and always contribute +0.**
- `typeMultiplier` — Gen 6+ 18-type chart, product over the defender's types: `mult(atk,def1) × mult(atk,def2)`, clamped to `{0, 0.5, 1, 2}` — a double weakness counts as ×2, a double resistance as ×0.5; an immunity stays ×0.
- `attackType` — **base dice never set it** (`countsForMajority` = false, the column keeps its old name). Equal multipliers break to: the type with the most dice, then Type 1, Type 2, then the highest-value die. Only base dice → untyped (×1).
- **Immunity:** when the attack type's multiplier is 0 (every dice type is useless), the attack does 0 and inflicts **no status**. A Normal-only Pokémon can't touch a Ghost at all.
- **Deadlock:** if the foe can't hurt the active Pokémon, no teammate can hurt the foe, and no burn / poison / confusion is pending, the battle ends at once as a stalemate (no rewards, no wipe) instead of at `maxBattleTurns`.
- **No global multiplier.** What the dice show (after upgrades and type) is what hits — never a hidden scale on the result (v1.4 removed the old `damageScale` knob). Fight length is tuned through HP instead: `hpMultiplier` (§4, default 1 since v1.8, 1.4 before; admin-editable), plus dice counts and the upgrade tracks.
- Floored at 1, *unless* the attack type's multiplier is 0 — then damage is 0 and the UI says "It doesn't affect [name]…".

**There is deliberately no level term in the damage formula.** A Pokémon's raw output comes only from its dice; the player's damage growth comes from the **upgrade tracks**. Levels give HP, which means an un-upgraded player's fights get steadily *longer* as they progress, and buying upgrades is what pulls them back. That tension is the economy.

**Verified by simulation** — turns to kill in a neutral mirror match, by how far the player has pushed both upgrade tracks (2500 rolls per cell, greedy reroll AI, HP at `hpMultiplier` 1, the default since v1.8):

| Matchup | HP | track 1 | track 3 | track 5 | track 7 | track 10 |
|---|---|---|---|---|---|---|
| Charmander L5 (2 dice) | 20 | 2.3 | 1.8 | 1.4 | 1.1 | 0.8 |
| Charmeleon L20 (3 dice) | 59 | 4.0 | 2.9 | 2.2 | 1.6 | 1.1 |
| Charizard L40 (5 dice; since v1.8 that is Charizard L50) | 124 | 4.1 | 3.1 | 2.4 | 1.8 | 1.3 |
| Charizard L60 | 182 | 6.0 | 4.5 | 3.6 | 2.7 | 1.9 |
| Snorlax L50 (5 dice) | 235 | 7.4 | 5.5 | 4.3 | 3.3 | 2.4 |
| Mewtwo L80 (6 dice) | 284 | 7.5 | 5.3 | 4.2 | 3.1 | 2.2 |

Read the diagonal: staying in a healthy **3–5 turn** band means being around track level 1 in the first areas, 3–5 by the mid game, and 7 by the end. **The gold payout rate is what has to deliver that pace** — that is the number to tune in Phase 10, not the damage formula. If late fights drag, trainers are not paying enough; if everything dies in one turn, they are paying too much.

The UI shows the big total; tap/hover reveals the per-die breakdown (`4 FIRE ×2 = 8`).

### 2.4 Combos

Evaluated over the full dice set, using fallback values for status faces.

| Key | Name | Condition | Bonus L1 | Per level |
|---|---|---|---|---|
| `pair` | Pair | 2 dice equal | +2 | +1 |
| `two_pair` | Two Pair | two distinct pairs | +5 | +1 |
| `three_kind` | Three of a Kind | 3 dice equal | +6 | +2 |
| `small_straight` | Small Straight | 4 consecutive values | +8 | +2 |
| `full_house` | Full House | 3 equal + 2 equal | +10 | +3 |
| `four_kind` | Four of a Kind | 4 dice equal | +14 | +3 |
| `full_straight` | Full Straight | 5 consecutive values | +18 | +4 |
| `five_kind` | Five of a Kind | 5 dice equal | +25 | +5 |

**Payout rule — highest *damage*, not highest rank.** Every combo present in the roll is detected, each one's current damage is computed (its upgrade level **and** the attack-type multiplier), and the **single most damaging** one pays. This is deliberate: a player who has taken Pair to level 9 and left Two Pair at level 1 should see their Pair fire.

One combo pays per roll. Straights are scanned over the **distinct sorted face values**, so duplicates don't break them and non-1..6 values participate (`4-5-6-7` is a valid small straight; Ghost's 0 and Ground's 8 can extend runs).

---

### 2.5 Ditto's Transform (v1.10)

Ditto never gains dice of its own. When a battle starts, and again whenever its opponent changes (a switch, a trainer's next Pokémon), it copies the opponent's dice — a copying opponent lends its own set — and rolls them itself, with its own rerolls and its own side's upgrade levels. A foe's Ditto copies your active Pokémon. The battle log says "Ditto copied X's dice!".

### 2.6 Double battles (docs/33)

In the regions the admin ticks (Hoenn → Paldea by default, switch Off until opened): 10 % of wild encounters come as a
pair, duo trainers (the Twins, Young Couples…) and Tate & Liza always fight 2 v 2. Two of yours go out; every round all
four act once by Speed (a tie goes to yours); you pick the foe you attack, foes attack one of yours at random. A
trainer's whole team is one battle, the next one coming out in a fallen one's spot; a K.O. of yours is replaced from
the bench, or the other fights on alone. Each K.O. gives its full XP to both of yours out; after a wild pair, a throw
at each one. Never for the Elite Four, Champions, legendaries, raids, Versus, Extreme mode, small worlds or the special
areas.

## 3. Dice

Every Pokémon owns at least one die, gained by level and evolution (§4.2). There is no cap: every `ADD_DIE` milestone lands (Lugia's Lv.75 die is its sixth, as is every region's fully evolved starters': run [`0165_starters_sixth_die.sql`](https://github.com/Splifingald/pokedice/blob/claude/nifty-allen-m5mogb/supabase/migrations/0165_starters_sixth_die.sql) once; `supabase/seed.sql` carries the same rows). Two categories:

- **Base die** — the plain filler die, faces `1,2,3,4,5,6`. It has **no upgrade track and can never be upgraded**, and it never sets the attack type (but takes its multiplier, v1.8). Off-white with grey pips.
- **Typed dice** — one per type, 18 of them (Normal included). Each has its own 10-level upgrade track and its own colour.

### 3.1 Die faces

| Type | Faces | Avg | Notes |
|---|---|---|---|
| **Base** | 1, 2, 3, 4, 5, 6 | 3.50 | filler, **not upgradeable**, off-white `#f7f2e0` |
| Normal | 1, 2, 3, 4, 5, 6 | 3.50 | same faces as Base but **fully upgradeable**, warm tan `#c8b88a` |
| Water | 2, 3, 3, 4, 4, 5 | 3.50 | low variance |
| Fire | **Burn**, 2, 3, 4, 5, 6 | 3.50 | Burn value 1 |
| Grass | 1, 2, **Heal**, 4, 5, 6 | 3.50 | Heal value 3 (v1.2) |
| Ice | **Frozen**, 2, 3, 4, 5, 6 | 3.50 | Frozen value 1 |
| Electric | 1, 2, 3, **Paralyze**, 5, 6 | 3.50 | Paralyze value 4 |
| Bug | 1, 1, 1, 4, 4, 4 | 2.50 | triples machine |
| Ghost | 0, 0, 3, 5, 6, 7 | 3.50 | high variance |
| Psychic | 1, 2, 3, 4, 5, **Confuse** | 2.83 | Confuse value 2 |
| Dark | 1, 1, 3, 4, 5, 7 | 3.50 | |
| Fairy | 0, 2, 2, 4, 4, 6 | 3.00 | |
| Steel | 3, 3, 3, 4, 4, 4 | 3.50 | guaranteed combo fodder |
| Rock | 2, 2, 2, 4, 5, 6 | 3.50 | |
| Ground | 0, 1, 1, 4, 4, 8 | 3.00 | boom or bust |
| Fighting | 2, 3, 4, 5, 6, 7 | 4.50 | |
| Flying | 1, 2, 3, 4, 4, 7 | 3.50 | |
| Poison | **Poison**, 2, 3, 4, 5, 6 | 3.50 | Poison value 1 |
| **Dragon** | 2, 3, 4, 5, 6, 8 | 4.67 | strongest die in the game, no status |

All face lists are data, editable in admin.

> **Why the Base/Normal split:** mono-Normal Pokémon (Snorlax, Chansey, Tauros, Ditto, Eevee, Porygon, Kangaskhan, Lickitung, Meowth, Rattata) receive **Normal-type** dice from the composition algorithm, which have a full upgrade curve — so they are not trapped on an unupgradeable set. The Base die is only ever filler.

### 3.2 Status effects

All statuses **clear when the battle ends**. HP damage persists (§6).

A single face is enough for every status (since 2026-10): no pairs or three of a kind to chase. A status face also counts as its number (its corner) for damage and combos. Every number below is `game_config.status`, set in Admin → Config.

| Status | Trigger | Effect | Stacking |
|---|---|---|---|
| **Burn** | ≥1 Burn face | 4 % of the victim's max HP per stack (at least 1) at the start of its turn, 3 turns | **Stacks.** 3 Burn faces in one roll = 3 stacks. Duration refreshes. The face is worth 1. |
| **Poison** | ≥1 Poison face | 5 % of the victim's max HP (at least 1) at the start of its turn, **5 turns** (`poison.percent`, `poison.duration`) | **Does not stack.** More faces, or a new poisoning, only bring the turns back up. The face is worth 1. |
| **Frozen** | each Frozen face: a **1-in-3 chance** (`frozen.sureAt` = 3), so 3 faces in one roll freeze for sure | victim stunned 2 turns | Refreshes, doesn't stack. A missed chance is logged ("avoided being frozen! (33% chance)"). The face is worth 1. |
| **Paralyze** | each Paralyze face: a **50 % chance** (`paralyze.sureAt` = 2), so 2 faces paralyze for sure | victim stunned 1 turn | Refreshes. A missed chance is logged too. The face is worth 4. |
| **Confuse** | ≥1 Confuse face; the faces set how confused: 1 "a bit confused", 2 "confused", 3+ "very confused" (`confuse.maxFaces` = 3) | the victim's **next attack** still hits its target normally, then the victim takes **recoil** of `confuse.recoilPercentPerFace` % (10 %) of its own max HP per level, so 10 / 20 / 30 % (rounded, min 1), and confusion clears | The stronger confusion holds: a lighter one never lowers it. A Psychic Z-Move confuses at the top level. The face is worth 2. |
| **Heal** | ≥1 Heal face | a *self*-effect: the **attacker** heals the **Heal faces' value plus their die's upgrade bonus** (Grass Lv.3: 3 + 2 a face), on top of the damage it deals; capped at max HP | Nothing to stack. The face is worth 3. |

The chance draws come from the battle's own RNG, only when a chance is short of sure, so a roll with no Freeze or Paralysis face draws exactly as before. Battles saved before the rework stored confusion as `true`: `confusionLevel` reads it as level 1.

**Setting it up:** run [`supabase/migrations/0073_status_faces.sql`](https://github.com/Splifingald/pokedice/blob/feature/version_2_3/supabase/migrations/0073_status_faces.sql) in the Supabase SQL editor (`supabase/seed.sql` carries it too, inlined). It rewrites the `status` row with the new rules (Burn keeps the admin's numbers) and bumps `configVersion`; until it runs, the stored Poison numbers (10 %, 3 turns) still apply.

- DoT ticks at the **start of the victim's turn**, before the stun check, and can K.O.
- A stunned Pokémon still ticks DoT and still burns down its stun counter.
- Confusion and stun can coexist; stun resolves first and the skipped turn does **not** consume the confusion.

### 3.3 Dice composition

Each Pokémon's set is a list of `{type, count}` where `type` may be `base` or any of the 18 types. Generation for all 151 is in `02-DATA-MODEL.md` §3.4.

---

## 4. Pokémon & progression

### 4.1 Stats

| Field | Source |
|---|---|
| Dex no., Name, Type 1, Type 2 | PokeAPI |
| Base HP | real HP stat at **level 1** |
| Max HP | real HP stat at **level 100** |
| Speed | the real base Speed stat (Bulbasaur 45, Charmander 65, Squirtle 43); a battle adds `speedPerLevel` (1) × level (docs/52) |
| Sprite | `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/{dex}.png` |
| Dice | generated, editable |
| Rerolls | generated = dice count on arrival, +1 with every die gained later, editable |
| Evolutions | `[{toDex, level}]`; **multiple entries → the target is rolled at random** |
| Milestones | `[{level, effect}]` |

**HP at level L** = `round((baseHp + (maxHp − baseHp) × (L − 1) / 99 + milestone +HP) × hpMultiplier)`. `hpMultiplier` (game_config, default 1 since v1.8 — 1.4 before — admin-editable) is the fight-length knob: HP is what gets scaled, never damage. When it changes, every saved Pokémon keeps its HP %.

### 4.2 Level milestones

Every level raises HP by the interpolation above. Specific levels additionally do one of:

- `UPGRADE_DIE` — replace one **base** die with a typed die
- `REPLACE_DIE` — replace one die of `fromDieType` (defaults to `base`) with a `dieType` die; skipped if that type is absent from the set or the two types match. Typed dice stay ahead of base dice in the tray.
- `ADD_REROLL` — +1 reroll budget
- `ADD_DIE` — append a die (type specified; defaults to Type 1)
- `EVOLVE` — become another species: dice set, types, HP curve and rerolls are replaced by the new species'; level, XP and current HP **percentage** carry over

**Dice schedule (v1.8).** Dice come with levels and evolutions, and every die gained later brings +1 reroll (`ADD_DIE` + `ADD_REROLL` at the same level). The first die is always Type 1; the next ones follow the §3 split (Data model §3.4).

| Pokémon | Dice on arrival | Dice gained later |
|---|---|---|
| Before its first evolution (or a lone stage of a line) | 1 | 2nd at Lv.5 — weak species wait: BST < 300 → Lv.6, < 280 → Lv.7, < 260 → Lv.8 (Rattata, Pidgey…) |
| Middle stage of a 3-stage line | 3 | — |
| Final stage of a 3-stage line | 4 | 5th at Lv.50 |
| Final stage of a 2-stage line | 3 | 4th at Lv.36; 5th at Lv.50 if BST ≥ 450 |
| No evolution at all | 1 | 2nd as above, 3rd at Lv.20; if BST ≥ 450 also 4th at Lv.36 and 5th at Lv.50 (weaker ones — Onix, Ditto, Porygon… — stop at 3) |
| Caterpie & Weedle lines | 1 / 2 / 3 by stage | 4th at Lv.36 on the final stage, no 5th |
| Legendaries (birds, Mewtwo) | 5 | — |
| Mew | 4 | 5th at Lv.40 |
| Magikarp | 1 | never (Gyarados follows the 2-stage rule) |
| Dragonair | 3 | 4th at Lv.40 (Dragonite: 4 on arrival, 5th at Lv.50) |
| Omanyte, Kabuto (revived) | 2 | — (their evolutions follow the 2-stage rule) |
| Aerodactyl (revived) | 4 | 5th at Lv.50 |

Examples: Bulbasaur 1 die → 2 at Lv.5, Ivysaur 3, Venusaur 4 → 5 at Lv.50; Pidgey gets its 2nd die at Lv.8; Snorlax grows 1 → 5 over Lv.5 / 20 / 36 / 50; Mewtwo has 5 from the start.

Evolution is **automatic and cannot be cancelled**. It plays on the victory screen: silhouette → flash → new sprite → "X evolved into Y!" → a card showing the new dice set, rerolls and HP. When a species has several evolution targets the game rolls one at random and the animation is the reveal — there is no choice prompt.

### 4.3 XP and levelling

- **XP from a K.O. = the defeated Pokémon's level × `xpMultiplier`** (default **×1**; v1.6 used ×2, v1.7 went back to ×1 and divided every XP requirement by about 4).
- It goes to the **Pokémon that fought**. (v1.7–1.9 also filled the exploration gauge with it; rounds replaced the gauge in v1.10.) (`game_config.xpShareMode = 'fighter' | 'team'`, default `'fighter'`.)
- **Multi EXP** (v1.2): team members who didn't fight and aren't fainted get an additional `multiExpShare` (default **30 %**, min 1) of that XP. The gauge still counts the K.O. once. Players toggle it in Settings (**on by default**); the share is a `game_config` value (0 disables the feature).
- **Catching**: XP is awarded for the K.O. as usual; the catch throw comes after it (§4.4). **No Pokédollars.**
- `xpToNext(L) = ceil(A × L^B) + C`, defaults **A = 0.5, B = 1.15, C = 1** (v1.7; e.g. 5 XP at Lv.5, 46 at Lv.50), all in `game_config` with a plotted curve in admin.
- Max level **100**; overflow XP is discarded.

### 4.4 Catching

- After a wild (or legendary) Pokémon is K.O.'d, the player may throw the **catch die** — a d6 — with **one ball** from the bag: Poké Ball +1, Great Ball +2, Ultra Ball +3, Master Ball +9. If `die + bonus ≥ catch value` the Pokémon is caught; otherwise it **flees**. There is no way to skip the throw (v1.7): the player always throws, with or without a ball.
- Every species has a **catch value** 1–9 (`pokemon.catch_value`, admin-editable; 1 = always caught). It is seeded from the Gen 1 capture rate: ≥ 255 → 1, ≥ 190 → 2, ≥ 120 → 3, ≥ 75 → 4, ≥ 45 → 5, ≥ 30 → 6, ≥ 20 → 7, ≥ 10 → 8, below → 9 (the legendary birds and Mewtwo). With a bare d6, values 7–9 need a ball.
- **Who can be caught:** a species not in the Pokédex yet, or — wild only — a **stronger copy** of one you own (higher level than your weakest copy). That catch **replaces** the weaker copy in place: same team slot, the new level, full HP, XP reset.
- **Shiny and normal are separate Pokémon** in the Box and on the team, and share one Pokédex entry. A wild shiny always joins as an extra copy and is never released as a duplicate; a plain catch only ever measures itself against — and only ever replaces — your plain copies, so a stronger plain Pidgey never takes your shiny Pidgey's place, and when the shiny is the only one you own the plain one joins as its own Pokémon.
- Caught **at the level it was met**, at full HP.
- **Where it goes:**
  - team has an empty slot → it **joins the team immediately**;
  - team is full → **"Add to team?"**, letting the player swap it in for one of the 3 on the spot (the replaced Pokémon goes to the Box). Declining sends it to the Box.
  - The Pokémon Center remains the place for full, unhurried team management.
- Losing (or fleeing) the fight → no throw; the species stays catchable.

### 4.5 Legendary bosses

Articuno, Zapdos, Moltres, Mewtwo and Mew are **not** in wild pools. Each is attached to one area as a `legendaryBossDex`. When that area's gauge reaches 100 %, the next encounter is **forced** to be that legendary, at a fixed level, un-skippable and un-fleeable, with a dedicated intro (darkened screen, cry, name card).

- Win → XP awarded, the area's next-area unlock is granted, then the catch throw (catch value 9: an Ultra Ball with a 6, or a Master Ball). **If it flees, it comes back:** until it's caught, every encounter deck dealt in that area holds one extra "legend" card that brings it back at the same level.
- Lose → normal wipe handling (§6.4), and the boss can be challenged again right away (finished rounds stay finished). It is never missable.
- An area with no `legendaryBossDex` simply unlocks the next area once every round is done.
- **Always shiny** (`legendary_boss[].shiny`, Admin → Areas): the boss is shiny every time it appears — the challenge card, the fight, the catch and the Box. Colours only: nothing about the fight or the catch changes. Johto's Red Gyarados at the Lake of Rage ships with it on.
- **Every other legendary can still be shiny**, at the wild odds (`shinyChance`), rolled afresh each time it appears: each CHALLENGE (so declining with NOT YET, or losing, and challenging again rolls again), each return after it fled the throw, and each time a roamer turns up.

---

### 4.6 Fossils (v1.10)

- Helix Fossil and Dome Fossil are once-only finds in Mt. Moon, Old Amber in Silph Co. (`effect: {kind: 'fossil', dex, level: 20, hours: 24}`). They're never bought or sold, and wild Omanyte, Kabuto and Aerodactyl are gone (weight 0).
- Found, the fossil goes straight to the Box as its Pokémon at Lv.20, reviving (`PokemonInstance.revivesAt`, `fossil`): a timer gauge replaces its HP; it can't join the team, go to the Day Care or take items, and isn't in the Pokédex or counted for duplicates yet. After 24 h (checked on load and every minute) it revives at full HP and joins the Pokédex.
- **Shiny fossils** (2026-10-30): a fossil revives shiny at its own odds, `game_config.fossilShinyChance` (1 in 10 by default; Admin → Config → Encounters), wherever it was found: field finds, the Mart, the Underground. The Shiny Charm and a Shiny Parade never change them, and Extreme mode has none. The roll is seeded by the Pokémon's id (`fossilRevivesShiny`, `engine/fossils.ts`), so it is settled from the find and a reload can't roll it again; the revive toast says when it's shiny.

## 5. Economy & upgrades

### 5.1 Pokédollars (₽)

- **Trainers pay Pokédollars:** `₽ = Σ levels of the trainer's Pokémon you defeated` × `goldMultiplier` (gym battles × `gymGoldMultiplier` too), **paid once their last Pokémon falls** (2026-11-04): a fight lost or given up before that pays none. Item finds can also turn up Pokédollars (§5.4). Internally the save field and config keys keep the name `gold`.
- Wild fights, catches and legendary bosses pay none.
- Replaying a cleared area applies its `backtrackMultiplier` (**default 0.5**) to both Pokédollars and XP.

### 5.2 Upgrade menu (account-wide, always accessible)

Two tracks, both global — they apply to every Pokémon owned, present and future.

**Combo track** — 8 combos × 10 levels, bonuses per §2.4.
Cost to reach level L: `round(base × 1.55^(L−2))`, `base` = `{pair 5, two_pair 12, three_kind 15, small_straight 20, full_house 25, four_kind 35, full_straight 45, five_kind 60}`. Level 1 is free (owned from the start).

**Die track** — **18 typed dice × 10 levels**. The bonus is added to *each* die of that type before the type multiplier.
- Bonus per level: `[0, 1, 2, 3, 4, 6, 8, 10, 12, 15]` — flattened so that all ten levels stay relevant across a full playthrough rather than being exhausted by the mid game
- Cost to reach level L: `round(10 × 1.55^(L−2))`
- **The Base die has no track.** It is not listed in the upgrade menu.

Every number is a seeded database row and fully editable in admin — these are starting points, not commitments.

### 5.3 Poké Mart (HUD-accessible between encounters)

Each item has `in_shop` and `shop_badges` (admin-editable, with its effect and price): it's sold once the player holds that many badges.

| Item | Effect | Used | Price ₽ | Badges |
|---|---|---|---|---|
| Potion | +20 HP | battle, Team screen | 15 | 0 |
| Super Potion | +50 HP | battle, Team screen | 35 | 1 |
| Hyper Potion | +120 HP | battle, Team screen | 80 | 4 |
| Revive (v1.9) | revives a K.O.'d Pokémon with half its max HP | battle, Team screen | 200 | 6 |
| Max Revive (v1.9) | revives a K.O.'d Pokémon with all its HP | battle, Team screen | 350 | 8 |
| Antidote | cures poison | battle | 10 | 0 |
| Paralyze Heal | cures paralysis | battle | 12 | 0 |
| Burn Heal | cures a burn | battle | 12 | 1 |
| Ice Heal | cures freezing | battle | 12 | 2 |
| Ether | +1 reroll (up to the max) | battle | 40 | 3 |
| Max Ether | +3 rerolls (up to the max) | battle | 100 | 6 |
| Poké Ball | +1 to the catch die | catch | 20 | 0 |
| Great Ball | +2 | catch | 50 | 2 |
| Ultra Ball | +3 | catch | 100 | 4 |
| Rare Candy | +1 level (with milestones and evolution) | Team screen | — | found only |
| Fire / Water / Thunder / Leaf / Moon Stone (v1.10) | evolves the Pokémon that needs it | Team screen | 200 | once Routes 7 & 8 (Celadon) is reached (`shopArea`) |
| Helix Fossil / Dome Fossil / Old Amber (v1.10) | Omanyte / Kabuto / Aerodactyl, revived in 24 h (§4.6) | — | — | found only, can't be sold |
| Master Ball | never misses (+9) | catch | — | found only (Silph Co.) |

- **In battle: one item per turn** — before or after the roll, or while stunned — and it **doesn't end the turn**. A frozen or paralyzed Pokémon gets a choice when its turn starts: cure it (Ice Heal / Paralyze Heal — the turn then goes ahead) or skip the turn.
- A new game starts with **5 Poké Balls and 2 Potions** (`game_config.startInventory`).
- Inventory is part of the save.
- **Selling** (v1.9): the Mart's **Sell · Bag** tab lists every item held (it doubles as the bag) and buys back anything the Mart stocks (`in_shop`, whatever the badges) for **half its price, rounded down**. Found-only items (Rare Candy, Master Ball) can't be sold.
- **Revives in battle** go on a K.O.'d teammate on the bench (it can be sent in afterwards); like any item, no turn is used.

### 5.5 Energy (v1.9, removed 2026-10-28)

Energy is gone for good (the user's call: it was Off and will never be used): no cost, no counter, no Config box;
migration 0084 deletes its row and saves drop their `energy` on load. What it was:

- `game_config.energy = { enabled, max, minutesPerEnergy }`, default **on, 50, 30 min** (admin: Config → Energy). Off = no cost and no counter.
- **Discovering an encounter costs 1 energy** (NEXT ENCOUNTER / EXPLORE). Free: gym / Elite Four / Champion battles and legendaries (CHALLENGE / FACE IT, or a fled legendary's card), and **every Pokémon Center** (round-opening, forced or from the deck), as is any encounter when nobody can fight.
- A save starts full; energy comes back **1 per `minutesPerEnergy`** in real time, offline too, up to `max` (`SaveData.energy = { value, at }`; absent = full). A wipe refunds nothing.
- At 0, NEXT ENCOUNTER is disabled with a countdown to the next point (unless the next encounter is known to be a Center: one the game sends, or a Center card on top of the deck). The top bar shows `⚡ n/max`; tapping it gives the next point and full-refill times. The rules moved from the top bar's "?" to Settings → How to play.
- **New session** (v1.9): coming back to the tab after 24 h or more away (hidden, or the device asleep) reloads the page for the latest build and content — once the current fight is over, if one is running.

- **Evolution stones** (v1.10): stone Pokémon evolve only with their stone, as in the originals — Pikachu (Thunder), Clefairy, Jigglypuff, Nidorina, Nidorino (Moon), Vulpix, Growlithe (Fire), Poliwhirl, Shellder, Staryu (Water), Gloom, Weepinbell, Exeggcute (Leaf), and Eevee, whose stone picks the form (Water → Vaporeon, Thunder → Jolteon, Fire → Flareon). An evolution entry holds `item` instead of `level`. Used from the Team screen, it plays the evolution scene. Found once each: Moon Stone in Mt. Moon and the Rocket Hideout, Fire Stone in the Pokémon Mansion, Thunder Stone in the Power Plant, Water Stone in Seafoam Islands, Leaf Stone in the Safari Zone. An item's `shopArea` (DB `items.shop_area`) keeps it out of the Mart until that area is unlocked.

### 5.4 Item finds

- `item` is a fourth encounter kind — default **1 card per 10-card encounter deck**. An item find draws from the area's **loot deck**: its loot table (`area_loot_pool`: an item or `money`, weight, quantity range, once-only flag) where each weight is that find's number of copies (a once-only find: one), shuffled exactly like the encounter deck; what's left is saved per area.
- The loot grows with the journey: Potions, Poké Balls and small change early; Great Balls and status heals mid-game; Hyper Potions, Ultra Balls, Max Ethers, Rare Candy and bigger Pokédollar finds late. **Once-only finds** — a Rare Candy in Mt. Moon, the Nugget's ₽250 on Nugget Bridge, the Master Ball in Silph Co.… — leave the table once found (one card per deck at most until then).
- **Pity for once-only finds** (`game_config.uniquePity`): the more rounds a player has done in an area, the likelier its once-only finds. Up to `startRounds` (5) rounds done the loot deck decides alone; from there the chance that an item find is once-only rises linearly to `maxMultiplier` (×10) its usual odds (its share of the loot deck) at `fullRounds` (50), and stays there — never past 100 %. A roll before the draw tops the deck's odds up; the find's own card stays in the deck and is skipped once it has been found. Admin → Config → *Once-only finds — pity*; Areas → Loot shows each once-only find's usual odds → its odds at full pity.
- Picking it up is the whole encounter; it can't be skipped.

---

## 6. HP, healing and failure

1. **HP persists** across encounters and across areas.
2. **Pokémon Center** encounter: full heal for team and box (and the Day Care's residents), team-swap UI, then continue. Forced as the first encounter of an area when anyone is hurt, and — in easy areas — whenever a team member is K.O. (§1.1).
3. **No passive regen** (removed in v1.9): HP never comes back by itself. Healing = Pokémon Centers, potions, Revives (§5.3), Grass Heal faces in battle, and the full heal after a wipe. The Day Care heals no one: a Pokémon comes home from it with its HP %.
4. **Wipe** (all 3 active at 0 HP): **the round is lost**. Return to the **start of the current area**, **team fully healed**; the round in progress doesn't count, and rounds already done stay done (v1.10). The deck is dropped, so the next encounter starts a **new, freshly shuffled round**. Pokémon levels and XP, items and Pokédollars are all kept.

---

## 7. Areas

| Field | Meaning |
|---|---|
| `orderIndex` | position in the chain |
| `name`, `bannerUrl` | display |
| `roundsToClear` | rounds (full decks) to clear the area (`null` = never; v1.10 replaced `xpToUnlockNext`) |
| `minLevel` / `maxLevel` | wild encounter band |
| `encounterWeights` | `{wild, trainer, center, item}` — the mix of each encounter deck (§1.1); admin shows the resulting card counts |
| `backtrackMultiplier` | default 0.5 |
| `legendaryBossDex` | optional, §4.5 |
| `scalesToTeam` | boolean — if true, enemy levels track the team's average (Cerulean Cave) |
| `scaleOffsets` | scaling areas only: `{ wild, trainer: { min, max } }`, levels relative to the team average (e.g. wild −15…−10, trainers −10…−5); a kind left empty keeps ± `scaleLevelSpread` |
| `easyMode` | boolean — a Center comes next whenever a team member is K.O. (§1.1) |
| `hidden`, `unlockConditions` | secret areas outside the linear chain, opened by conditions (§7.3) |
| `gyms` | ordered trainer ids (gym leader / Elite Four / Champion), challenged once every round is done (§7.2) |
| wild pool | `[{dex, weight, minLevel, maxLevel}]` |
| trainer pool | `[{trainerId, weight}]` |

A **Trainer** is `{name, spriteUrl, team: [{dex, level} × 1–3]}`. Between each of a trainer's Pokémon the player may switch freely.

Areas unlock in order; any unlocked area is replayable from the Map at reduced rewards.

### 7.1 Seeded content — Kanto in order of discovery (v1.3)

Rosters follow Red/Blue/FireRed/LeafGreen (version exclusives merged; gifts and static Pokémon such as Eevee, Lapras,
Snorlax or Porygon are rare wild encounters nearby; since v1.10 the fossils are finds, §4.6). The Gauge column below is the pre-v1.10 exploration target (v1.7: the v1.6 values ÷ 4); rounds replaced it (§1.1).

| # | Area | Wild Lv | Gauge | Gate |
|---|---|---|---|---|
| 1 | Route 1 | 2–5 | 15 | — |
| 2 | Routes 22 & 2 | 3–7 | 20 | — |
| 3 | Viridian Forest | 4–8 | 30 | **Brock** (Boulder Badge) |
| 4 | Route 3 | 5–10 | 40 | — |
| 5 | Mt. Moon | 7–12 | 50 | — |
| 6 | Route 4 & Nugget Bridge | 9–15 | 60 | **Misty** (Cascade) |
| 7 | Routes 5 & 6 (S.S. Anne) | 12–18 | 70 | **Lt. Surge** (Thunder) |
| 8 | Diglett's Cave & Route 11 | 13–22 | 80 | — |
| 9 | Routes 9 & 10 | 14–22 | 85 | — |
| 10 | Rock Tunnel | 15–23 | 90 | — |
| 11 | Routes 7 & 8 (Celadon, Rocket Hideout) | 17–26 | 105 | **Erika** (Rainbow) |
| 12 | Pokémon Tower | 15–25 | 105 | — |
| 13 | Routes 12–15 | 22–30 | 120 | — |
| 14 | Cycling Road | 24–32 | 130 | — |
| 15 | Safari Zone (Fuchsia) | 24–33 | 140 | **Koga** (Soul) |
| 16 | Silph Co. — trainers only | 29–41 | 125 | **Sabrina** (Marsh) |
| 17 | Sea Routes 19 & 20 | 28–38 | 150 | — |
| 18 | Seafoam Islands | 30–40 | 160 | **Articuno** Lv.50 |
| 19 | Pokémon Mansion (Cinnabar) | 32–42 | 175 | **Blaine** (Volcano) |
| 20 | Route 21 (Viridian Gym) | 30–40 | 180 | **Giovanni** (Earth) |
| 21 | Victory Road | 38–47 | 205 | **Moltres** Lv.50 |
| 22 | Indigo Plateau — trainers only | 45–55 | 100 | **Elite Four** Lorelei → Bruno → Agatha → Lance → **Champion** Blue |

**Secret areas** (hidden, condition-based):

| Area | Condition | Notes |
|---|---|---|
| Power Plant | 50 Pokémon in the Pokédex | Electric Pokémon; **Zapdos** Lv.50 when the gauge fills |
| Cerulean Cave | a Pokémon at Lv.55+ | endless, `scalesToTeam` (team avg ± 3), every non-legendary species incl. the starters (rare), trainers for gold; **Mewtwo** Lv.70 at team average 60 |
| Faraway Island | 150 Pokémon in the Pokédex | **Mew** Lv.65 waits on arrival |

Cerulean Cave is the grinding ground, the gold farm and the guaranteed place to finish the Pokédex.

**Foe upgrade levels** (v1.7): every foe fights with all of its dice and combo tracks at one upgrade level (§5.2 tables), taken from — first found wins — the trainer's or legendary's own `upgradeLevel`, the area's `enemyUpgradeLevel`, then `game_config.enemyUpgradeLevel` (1). The bundled content sets it per area as a balancing rule, not a game rule: 1 up to and including Viridian Forest, then one more after each Gym Leader's area (Route 3 = 2 … Route 21 = 8, Victory Road and Indigo Plateau = 9); a secret area copies the last main-route area whose minimum level is at or below its own (Power Plant 5, Cerulean Cave and Faraway Island 9). No trainer or legendary override is set yet.

### 7.2 Gyms

Gym leaders, the Elite Four and the Champion are trainers with a `role` (`leader` / `elite` / `champion`) listed in an
area's ordered `gyms`. Once every round is done the player can **CHALLENGE** them, one after another, whenever they choose — or keep exploring first: finished rounds stay finished (v1.6). Once a gym battle starts there's no running,
fought as a trainer gauntlet (switch freely between their Pokémon). Each uses its real top-3 team. Leaders award their
**badge**; every gym battle pays `gymGoldMultiplier` (×2) gold. Losing is a normal wipe; they wait for a rematch. An area
clears when every round is done **and** every gym battle and round legendary is won.

### 7.3 Unlocks

- **Linear** areas open in `orderIndex` order when the previous linear area is cleared.
- **Hidden** areas sit outside that chain and open when every `unlockCondition` holds:
  `{kind:'pokedex', count}` (species caught) or `{kind:'maxLevel', level}` (highest level owned). The Map shows them as
  "???" with progress bars, and a "secret area appeared" card plays the moment one opens.
- **Closed areas:** an area with no deck — no wild Pokémon, trainers or Game Corner, only Pokémon Centers and
  items, e.g. a legendary's lair — closes once nothing is left to do there: every gym battle won, every legendary beaten
  **and caught** (one that fled the catch keeps it open). The Map shows CLOSED and it can't be entered anymore; a player
  still inside sees "Nothing left to do here" and only the way back to the Map. Areas with a deck never close.

### 7.4 Area insights

The Map and the area header show each area's **Encounter types** — its 2–3 main types, weighted over its wild pool and
trainer teams (v1.7: shown as badges only, top right of the area; the old "Recommended types" were removed). A gym trainer's type is shown on the
Map only when it makes up at least 40 % of its team (a primary type counts 1, a secondary ½), so a mixed team such as
Champion Blue's shows none. An area whose wild species are all caught gets a check mark and a green outline.

**Completion:** a Pokédex screen tracks `n/151`. Reaching 151 shows a completion card. That is the stated goal of the game.

UI language: **English**. Pokémon names: English.

---

## 8. Enemy AI

Wild and trainer Pokémon obey **exactly the same rules** — same dice, combos, reroll budget and statuses. No cheating; difficulty comes from levels and team composition in the area data.

Reroll heuristic, one pass per available reroll:
1. Compute the current roll's damage.
2. **If it already kills the target, attack now.** Damage past the target's last hit point buys nothing, and the
   reroll budget is spent for the whole battle (§2), so a reroll here is a reroll missing from a later turn. This is
   the one rule that looks at the target rather than the dice, so it needs the caller to say what the target's HP is;
   the measurements that have no target to kill — the per-roll turns-to-kill table above — do not, and skip it.
3. Build candidate keep-sets: the largest matching group; any straight draw of ≥3 distinct consecutive values; all dice with face value ≥5; any status face (each one already does something, so **always kept**).
4. Estimate expected damage after rerolling the complement, via a cheap Monte-Carlo (200 samples, per-die-type face tables precomputed).
5. Reroll the best candidate's complement if its expected damage beats the current damage by **>8 %**; otherwise attack now.

The player's **auto-mode** is this same heuristic driving the player's side, so it obeys rule 2 too — over 4,000
sampled battles it was taking 602 rerolls on rolls that already killed, 7.3 % of every reroll it spent, and now takes
none. Giving the enemy the same rule moved the win rate over 6,000 matched battles by 0.04 pp, which is noise, so both
sides play it.

---

## 9. Save data

Local-first. `localStorage` is always written. When signed in with Google the same blob is pushed to Supabase (debounced 2 s) and pulled on load; **newest `updatedAt` wins silently**, with a small toast naming which side won.

```ts
type Save = {
  version: 1
  updatedAt: number              // epoch ms
  gold: number
  pokedex: number[]              // dex numbers caught
  box: PokemonInstance[]         // every caught Pokémon
  team: string[]                 // up to 3 instance ids, order matters
  inventory: Record<string, number>
  comboLevels: Record<ComboKey, number>   // 1..10
  dieLevels: Record<DieType, number>      // 1..10, no entry for 'base'
  currentAreaId: string
  areaProgress: Record<string, { xp: number; cleared: boolean; bossDefeated: boolean }>
  settings: { sfx: boolean; reducedMotion: boolean; multiExp: boolean }
}

type PokemonInstance = {
  id: string        // uuid
  dex: number
  level: number
  xp: number
  currentHp: number
  caughtAt: number
}
```

Validated with Zod on load; a failure falls back to a fresh save and archives the broken blob under `pokedice.save.corrupt`.

---

## 10. Presentation

### 10.1 Visual direction — Game Boy Color / GBA cartridge

- Font: **Jersey 25** (self-hosted) throughout; pixel mono fallback for numbers.
- Palette: parchment `#e8e0c8`, ink `#2a2438`, panel `#f7f2e0`, shadow `#6b6480`, gold `#e8b44a`, danger `#c2452d`, HP green `#4aa84a` → yellow `#e8c44a` → red `#c2452d`.
- Panels: 3 px `#2a2438` border, 2 px inner light border, hard drop shadow, border-radius ≤ 2 px. Dialogue-box framing for all narration.
- 18 type colours (standard Pokémon type colours darkened ~15 % to sit on parchment) drive dice, badges and particles. Base dice are off-white with grey pips; Normal-type dice are warm tan — visibly different at a glance.
- **Art assets are generated, not sourced.** Area banners are 118×16 pixel strips (`graphics/banners`, published to `public/banners/` by `pnpm art`); areas share scenes, and a `#flip` suffix on the URL mirrors one so it reads as a new place. Trainers get a generic pixel silhouette badge tinted by their specialty type. Both are plain URL fields in admin, so real art can replace them at any time without a code change.
- Sprites: `image-rendering: pixelated`, 3× desktop / 2× mobile.
- Animations: dice tumble-and-settle (CSS 3D, ~600 ms staggered), damage numbers punch and float, HP bars drain on an eased tween, type-coloured particle burst on hit, screen shake scaled by effectiveness, white flash on K.O.
- `prefers-reduced-motion` and the in-game setting collapse everything to instant transitions.
- Layout: desktop = fixed 3-panel battle scene (enemy top-right, player bottom-left, dice tray along the bottom). Mobile stacks to one column with the tray pinned to the bottom safe area. Minimum width 360 px.

### 10.2 Audio — SFX and cries, on by default

8-bit sound effects synthesised at runtime (dice rattle, dice land, hit, super-effective, faint, level-up, catch, gold, button, error, and the animation cues), plus the Pokémon cries from Pokémon Showdown's CDN (battle entrances, Megas with a cry of their own, a button on a Pokémon's sheet). **One Sound switch in Settings, on by default.** No music in v1. Details in `13-SHOWDOWN-SPRITES.md` → Cries and `15-UI-GUIDELINES.md` §9.

---

## 11. Admin

Access requires Google sign-in **and** email `gregoire.ftn@gmail.com`, enforced twice: a client route guard and an RLS policy on every config table (`02-DATA-MODEL.md` §2.1). Full panel spec in `03-BUILD-PLAN.md` Phase 8.

---

## 12. Out of scope for v1

- Revives, Full Heal, Escape Rope and the other classic items
- Abilities, held items, moves, natures, IVs/EVs
- Music
- Multiplayer, leaderboards
- Pokémon beyond #151

### 10.3 Victory recap (v1.10)

Built for phones: the recap scrolls inside its card and the action button (SKIP while rewards appear, then CONTINUE, or NEXT BATTLE) stays pinned at the bottom, always yellow — with a green GO TO NEW AREA above it when this win opened the next area (the round is counted as the fight ends, so AREA CLEARED is one of the rewards). One row per Pokémon — sprite, name, level, XP gained and its XP bar — with one line of icon chips under it: a green **⇧ Lv.n** (the sprite pulses and shakes, pixel confetti flies), then yellow chips for what it gained — `+ [die]`, `[old die] → [new die]`, `+ [reroll]`, `+n [heart]` — and "Evolving into …". A catch with a full team asks "Add X to your team?" with the three team members side by side (tap one to swap it out); CONTINUE sends the catch to the Box. Gold, catches, badges and area news follow. Evolutions play after CONTINUE, one after another, before the game moves on; a stone used from the Team screen plays the same scene. The wipe and stalemate screens pin their button the same way.
