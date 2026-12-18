# Character sprite assets — attribution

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
