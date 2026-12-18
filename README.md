# Your Discard Pile Wears a Crown — every card you play, the King plays back

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
![rank](https://make.fun/badge/best-card-game-20261218-0000/meongs123/your-discard-pile-wears-a-crown/rank.svg)
![reward](https://make.fun/badge/best-card-game-20261218-0000/meongs123/your-discard-pile-wears-a-crown/reward.svg)

**288 inherited spells · 9 Kings · 1 shared deck · 6 keywords · 0 energy**

One shared deck. Cast up to 3 spells a turn into the **Inheritance Queue** — the
conveyor in the middle of the table — and the King casts the front card back at you
on its crimson face at 90% strength. Every card is two-faced: your green face now, his red
face later. The decision is never *whether* he inherits your spell, only *when* and
*behind what*. Bury your Grave Meteor behind junk, seal it so it fizzles in his
hands, or poison it so it wounds him instead.

## The systems, enumerated

- **288 forms, sim-true**: 24 base spells × 4 courts × 3 ranks, generated into a
  registry; every strip number is read from `REGISTRY.length`. Courts differ in
  effect, not colour: Ember burns, Tide draws, Thorn reflects, Gilt armours.
- **6 keywords**: Sealed (he cannot cast it), Poisoned (it wounds him), Anchor
  (holds the queue a turn), Free (doesn't count toward 3 casts), Heavy (+4 buried
  behind 2+ cards), Echo (repeats beside its own court).
- **The queue is public information**: every queue tile is a landscape label —
  full name, keyword, countdown ("THEN · IN 2T"), and both face numbers big
  (his −13 red HIS badge, your 14 green YOURS badge) — plus a NEXT/THEN strip, open deck
  composition per court/rank, and the exact count of heavy (≥5) cast-backs
  waiting. No memory burden.
- **The King lies, and lies invert exactly**: he announces the next card ("A
  HARMLESS SHIELD"); a false claim is always the precise opposite of the truth and
  contradicts the pinned queue label, highlighted crimson. Read the label, invert
  the lie.
- **PLAN strip**: a knapsack-style subset+order search over your hand (node-budgeted)
  recommends the cast sequence that maximises damage now minus his face later,
  discounted by burial depth. Clicking PLAN casts that exact sequence; clicking
  INSPECT steps through queue + hand; the duel log opens full-record; ECHO STACK
  selects the echo card; CODEX 288 (or key C) opens the registry mid-duel.
- **Draft-then-build opening**: open 4 packs, keep 3 of 5 (12 drafted spells),
  seeded commons top the shared deck up to the 20 cards he will inherit.
  Between Kings: draft 1-of-3 or remove your weakest
  spell forever. The reward court you pick steers the next draft.
- **Hidden Kings, visible rewards**: the next King's face is a glowing sigil whose
  colour shows the reward court; reveal his identity and life for 3 coin, or gamble.
- **Crown Edicts**: persistent run modifiers, always attributed in the inspector
  strip ("INSPECT GRAVE METEOR II HEAVY 14/−13 · +2 HEAVY CROWN") — no hidden
  maths. Open deck composition, threat count, coloured duel log and coin
  toasts stay pinned on the table.
- **Duel field (v7 roster)**: two facing fields — the King's familiar row on top
  (your spent spells, returned as familiars), the inheritance row in the
  middle is the Inheritance Queue as landscape tiles, your familiar row below
  (familiars summoned by your casts; a cast-back moves its token to his row).
  Crown-discard pile, open deck count (7 + 5 hand + 5 queue + 3 discard = 20,
  always), sealed vault counting sealed cards in the queue only, LIFE bars
  top and bottom ("KING 27/38"), a MAIN / CAST-BACK phase track with turn
  counter (cast-back stays lit until your next cast), curved hand fan, echo
  stack with a live PROMPT line, targeting arc routed under the lie bubble,
  a centre-field damage badge, and the King's lie in a speech bubble beside
  his head. The cast-back flash and damage badge expire on your next action
  or after a few seconds. Layout principles only — every character is
  original generated sprite art (Agnes, `game/assets/README.md`), spell
  illustrations original generated art, emblems original procedural canvas.
- **9 Kings, boss every third**, the last casts two cards a turn. You start at 40
  life; the Kings run 34/38/60/52/56/82/64/74/104 life and his face hits at 90%
  of yours, while mend/ward/gilt healing is a trickle (a third / a quarter / +1).
  Balance is measured, not vibes: the PLAN bot wins **40 of 60** seeded full runs
  (`node tests/bot-sim.mjs`). One misread bluff hurts badly — it does not end the run.
- **Audit**: every run ends graded — spell power dealt (overkill and mend
  counted), your own cards cast back at you,
  damage from your own spells, spells buried, lies read. Win and loss both on record.
- **Deterministic**: seeded RNG everywhere (Fisher-Yates shuffle, weighted pack
  draws); same seed + same choices = same run. `node tests/bot-sim.mjs` proves it
  and plays 60 full bot runs headlessly.

## Look

Original anime duelists, shown FULL-BODY flanking the duel field from the
moment the game starts: generated sprite art (Agnes, chroma-keyed WebP,
under 0.6 MiB total — see `game/assets/README.md`) drawn on a 2x
supersampled canvas, the board and rails layered over their capes. The
King wears a black-red-gold robe with a large white fur collar, long
white hair, sharp red eyes, a jagged gold crown and a raised red-crystal
sceptre, flipped to face you. The hero has spiky blue hair, blue-white-
gold layered armour, a flared cape, a gold crown and a raised crystal
sceptre. Picking another roster hero/King swaps the flank figure to that
character's bust sprite; if a sprite ever fails to load, the original
procedural bezier duelists render instead. Portrait rails flank them:
7 hero faces plus the cat familiar, and the other 8 Kings, each an
individual generated anime portrait in a gold-trimmed frame. Behind the
field sits a saturated cyan-to-magenta gradient backdrop with a sunburst
and half-strength confetti. Cards are glossy original anime trading
cards: generated spell illustrations (10 signature spells — Widow Bell,
Grave Meteor, Salt Confetti, Coffin Key, Sour Vintage, Drowned Crown,
Moth Confession, Iron Psalm, Pale Serpent, The Ninth Bell) in the art
window of forecast, hand and codex cards, a court familiar, rarity
stars, holo shine, and the two face numbers in big corner discs;
remaining spells keep their procedural motif icons, which are also the
load-failure fallback — nothing traced or copied. Crimson
is danger and his face; mint-cyan is health and yours; gold is gilt. The
hook band and the NEXT/THEN strip are sized for a 300px thumbnail, and each
queue card pins its countdown and damage in a ribbon on the card.

## Run it

```sh
node serve.ts          # http://localhost:8080 — keyboard 1-5 cast, Space ends turn
node tests/bot-sim.mjs # registry + determinism + 60 bot runs
MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in: copies game/ + screenshots/, writes dossier.json
```

Static files under `game/`, zero dependencies, no network. Screenshots are staged
deterministically with `?shot=1..4&seed=20261218` (see `shots.json`).

Entered in [make.fun best-card-game-20261218-0000](https://make.fun/bounty/best-card-game-20261218-0000).
MIT licensed.

## v8 card art + sprite roster layout

The duel screen follows the roster pakem at 768×480: navy title strip
(288 SPELLS · 9 KINGS · 1 SHARED DECK · 6 KEYWORDS) over a hot-pink
headline, a HEROES rail of 8 portraits — 7 selectable heroes (blue/gold
frames; picking one re-skins the big hero) plus the cat familiar — and a
KINGS rail with the other 8 Kings (magenta/gold; picking one inspects
him). Between the rails stand the big hero — blue-white-gold armour,
flared cape, gold crown, raised crystal sceptre — and the King —
black-red-gold robe, large white fur collar, jagged gold crown, long
white hair, sharp red eyes, raised red-crystal sceptre — both original
generated full-body sprites (Agnes) layered behind the board edges,
procedural duelists as load-failure fallback. Centre board: KING life bar
+ claim/LIE bubble, familiar rows, inheritance row of 5 forecast cards
(keyword, countdown, HIS/YOURS faces), turn strip, NEXT/THEN, PLAN/INSPECT,
YOU life bar; foot: DUEL LOG | angled hand | ECHO STACK + END TURN, over the
footer DIFFERENT HEROES · 9 UNIQUE KINGS · STRATEGIZE · INHERIT · SURVIVE.
Palette: navy `#101445`, indigo `#24216E`, royal `#1164E8`, cyan `#00E8F6`,
turquoise `#0DCBB7`, magenta `#F32496`, crimson `#E51D43`, violet `#8129E8`,
gold `#FFD42A`, cream `#FFF7DC`, emerald `#05A77E`. All numbers are read
from live simulation state; mechanics and balance are unchanged.

v8 adds the generated spell-card illustrations above (352px WebP, ~0.33 MiB
for all ten, attribution in `game/assets/README.md`), raises the hand fan
so the HIS/YOURS badges clear the footer, and enlarges the key 300px
labels (hook, NEXT/THEN, life bars, END TURN, forecast names/badges).
Mechanics, roster, layout and palette are unchanged from v7.
