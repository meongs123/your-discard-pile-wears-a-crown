// YOUR DISCARD PILE WEARS A CROWN — every card you play, the King plays back.
// One shared deck, an Inheritance Queue conveyor, two-faced spells: your mint face
// now, his crimson face when he inherits the front of the queue. Bury your strongest
// spell behind junk, seal it, or poison it. 288 inherited forms (24 base x 4 courts
// x 3 ranks), 9 Kings, 6 keywords, zero energy. Deterministic seeded simulation,
// procedural painterly-ink canvas art, no dependencies, fully offline.
//
// Revision v5 (full board): reference-proportioned duel board — navy strip +
// hot-pink headline, full-body hero (cyan orb) and King (gold crown, star
// card) in the flanks, forecast cards with HIS/YOURS badges, DUEL LOG | hand |
// ECHO STACK foot; same chrome/palette on every screen. PLAN/INSPECT/log/echo/
// codex are all clickable in-duel. Mechanics and balance unchanged.
// This program only hands the game in: it copies game/ and screenshots/ beside this
// file into the output directory and writes dossier.json with the vendored library.
// It builds nothing and writes nothing into the repository, so it runs cleanly in a
// read-only checkout. Locally: `node serve.ts` to play, or
// `MAKEFUN_OUTPUT_DIR=out node main.ts` to produce the dossier by hand.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's own caps for this bounty: 160 KiB of source text in the dossier,
// at most 4 screenshots of at most 256 KiB, game/ within its file/byte/path limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}
try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`dossier refused: ${err.message}`);
  process.exitCode = 1;
}
