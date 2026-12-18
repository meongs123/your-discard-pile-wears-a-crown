# Sprite + spell-card art assets — attribution

All sprites in this directory are **original generated art created for this
game with Agnes AI** (image generation), prompted from this game's own
character designs (blue-white-gold hero with crystal sceptre; black-red-gold
King with white fur collar and red-crystal sceptre; 7 hero busts + cat
familiar; 9 crowned King busts). No reference image, third-party asset,
texture, model, logo or text was copied or traced.

Processing pipeline (local, deterministic): generated on a flat magenta
background, then chroma-keyed by flood-fill from the borders with a wide
colour tolerance (the generated magenta is not pure `#FF00FF`), magenta
fringe despilled, trimmed, resized (full-body `hero.webp`/`king.webp`
900px tall; roster busts ~200px wide) and encoded as WebP. Total asset
weight is under 0.6 MiB. If any sprite fails to load, the game falls back
to its original procedural canvas characters, so it stays fully playable
offline with zero network requests beyond these local files.

- `hero.webp` / `king.webp` — full-body flank duelists (King flipped in
  canvas to face the hero).
- `hero-0.webp` … `hero-6.webp`, `cat.webp` — HEROES roster rail.
- `king-0.webp` … `king-8.webp` — the 9 Kings (KINGS rail + busts),
  selected from a 12-icon generated sheet.

- `card-bell.webp`, `card-meteor.webp`, `card-wave.webp`, `card-key.webp`,
  `card-chalice.webp`, `card-crown.webp`, `card-moth.webp`,
  `card-tower.webp`, `card-serpent.webp`, `card-bell9.webp` — original
  glossy cel-shaded anime spell illustrations generated for this game with
  Agnes AI (`agnes-image-2.5-flash`) from this game's own spell designs
  (Widow Bell violet ghost flame; Grave Meteor; Salt Confetti turquoise
  wave; Coffin Key gold; Sour Vintage purple goblet imp; Drowned Crown
  underwater; Moth Confession pink-purple; Iron Psalm spellbook tower;
  Pale Serpent cyan wave; The Ninth Bell with numeral IX), prompted with
  no text/letters/watermark/border. Resized to 352px and encoded as WebP
  (~0.33 MiB total for all ten). Drawn cover-cropped into the art window
  of forecast, hand, familiar and codex cards; spells without generated
  art — and any failed load — fall back to the original procedural motif
  icons.
