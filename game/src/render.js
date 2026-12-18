// Renderer: dense occult-funereal table. Inspector left, duel log + open composition
// right, the Inheritance Queue conveyor owns the centre — never an empty battlefield.
// Every claim label stays pinned to the board until its card resolves.
import { PAL, text, frame, panel, drawBackground, drawKing, drawCard, drawSigilCard, targetingLine } from './art.js';
import { REGISTRY, KINGS, COURTS, KEYWORDS, formById, courtOf } from './data.js';
import { composition, planBest, gradeRun, PLAYER_MAX_HP } from './sim.js';

export const W = 768, H = 480;
const LOG_COLORS = { bone: PAL.bone, mint: PAL.mint, crimson: '#ff8296', amber: PAL.amber, violet: '#d3aaff' };

function wrap(ctx, str, x, y, maxW, size, color, lh = size + 3, weight = 600) {
  const words = str.split(' '); let line = '', yy = y;
  ctx.font = `${weight} ${size}px "Arial Narrow",sans-serif`;
  for (const wd of words) {
    if (ctx.measureText(line + ' ' + wd).width > maxW && line) { text(ctx, line, x, yy, size, color, 'left', weight, 0.3); yy += lh; line = wd; }
    else line = line ? line + ' ' + wd : wd;
  }
  if (line) text(ctx, line, x, yy, size, color, 'left', weight, 0.3);
  return yy + lh;
}
function button(ctx, zones, x, y, w, h, label, action, data, opts = {}) {
  ctx.fillStyle = opts.hot ? 'rgba(227,59,78,0.85)' : opts.mint ? 'rgba(47,214,181,0.20)' : 'rgba(23,20,17,0.92)';
  ctx.fillRect(x, y, w, h);
  frame(ctx, x, y, w, h, opts.hot ? PAL.crimsonHot : opts.mint ? PAL.mint : PAL.bone, 0.9);
  text(ctx, label, x + w / 2, y + h / 2 + 0.5, opts.size ?? 11.5, opts.hot ? '#fff' : PAL.bone, 'center', 800, 1);
  zones.push({ x, y, w, h, action, data, label });
}
function strip(ctx, y = 458) {
  text(ctx, `${REGISTRY.length} INHERITED SPELLS  •  9 KINGS  •  1 SHARED DECK  •  6 KEYWORDS  •  0 ENERGY`, W / 2, y, 13, PAL.amber, 'center', 800, 2);
}

export function render(ctx, state, zones) {
  zones.length = 0;
  drawBackground(ctx, W, H, state.seed % 97);
  if (state.screen === 'title') return renderTitle(ctx, state, zones);
  if (state.screen === 'packs') return renderPacks(ctx, state, zones);
  if (state.screen === 'node') return renderNode(ctx, state, zones);
  if (state.screen === 'draft') return renderDraft(ctx, state, zones);
  if (state.screen === 'codex') return renderCodex(ctx, state, zones);
  if (state.screen === 'audit') return renderAudit(ctx, state, zones);
  return renderDuel(ctx, state, zones);
}

function renderTitle(ctx, state, zones) {
  drawKing(ctx, 500, 66, 240, 330, { seed: 41, boss: true });
  panel(ctx, 18, 30, 470, 118);
  text(ctx, 'YOUR DISCARD PILE', 36, 66, 40, PAL.bone, 'left', 900, 2);
  text(ctx, 'WEARS A CROWN', 36, 106, 40, PAL.crimson, 'left', 900, 2);
  text(ctx, 'EVERY CARD YOU PLAY, THE KING PLAYS BACK.', 36, 134, 16.5, PAL.mint, 'left', 800, 1);
  wrap(ctx, 'One shared deck. Cast up to 3 spells a turn into the Inheritance Queue — the King casts the front card back at you, on its weaker crimson face. Bury your strongest spell behind junk, seal it, poison it, or watch him wear it.', 36, 168, 440, 13.5, PAL.bone, 18);
  const demo = [REGISTRY.find((f) => f.name === 'Grave Meteor'), REGISTRY.find((f) => f.name === 'Coffin Key'), REGISTRY.find((f) => f.name === 'Sour Vintage')];
  demo.forEach((f, i) => drawCard(ctx, f, 36 + i * 104, 232, 92, 128, { lift: true }));
  text(ctx, 'YOUR FACE (MINT)  vs  HIS FACE (CRIMSON)', 36, 376, 12.5, PAL.amber, 'left', 800, 1.4);
  button(ctx, zones, 36, 392, 210, 36, '▶  START THE RUN', 'start', null, { hot: true, size: 15 });
  button(ctx, zones, 258, 392, 190, 36, `CODEX · ${REGISTRY.length} FORMS`, 'codex', null, { mint: true, size: 13 });
  text(ctx, `YOU ${PLAYER_MAX_HP} LIFE  •  FIRST KING 16  •  9 KINGS  •  HIS LIES INVERT EXACTLY`, 36, 446, 12, PAL.dim, 'left', 700, 1.2);
  strip(ctx, 468);
}

function header(ctx, state, title, sub) {
  panel(ctx, 0, 0, W, 42);
  text(ctx, title, 14, 21, 19, PAL.bone, 'left', 900, 1.6);
  text(ctx, sub, W - 14, 21, 13, PAL.amber, 'right', 800, 1.4);
}

function renderPacks(ctx, state, zones) {
  header(ctx, state, 'OPEN THE PACKS — BUILD HIS DECK', `PACK ${5 - state.packsLeft}/4 · DECK ${state.deck.length}/20 · ● ${state.coins} COIN`);
  text(ctx, 'KEEP 3 OF 5. EVERY SPELL YOU KEEP, A KING WILL ONE DAY CAST BACK AT YOU.', W / 2, 60, 14.5, PAL.mint, 'center', 800, 1);
  state.packPicks.forEach((card, i) => {
    const f = formById(card.formId);
    const x = 66 + i * 132, y = 84;
    if (f.rank === 2) { ctx.save(); ctx.shadowColor = PAL.amber; ctx.shadowBlur = 22; ctx.fillStyle = 'rgba(232,182,76,0.25)'; ctx.fillRect(x, y, 112, 156); ctx.restore(); }
    drawCard(ctx, f, x, y, 112, 156, { lift: true, selected: state.selectedUid === card.uid });
    text(ctx, f.rank === 2 ? '★ RANK III' : f.rank === 1 ? 'RANK II' : 'RANK I', x + 56, y + 172, 12, f.rank === 2 ? PAL.amber : PAL.dim, 'center', 800, 1.4);
    zones.push({ x, y, w: 112, h: 156, action: 'pack-pick', data: card.uid, label: f.name });
  });
  panel(ctx, 66, 286, 636, 96);
  text(ctx, 'DRAFT-THEN-BUILD: A SMALL SHARED DECK (20) STAYS CONSISTENT — AND EVERY CARD IN IT IS A FUTURE THREAT.', 84, 308, 13, PAL.bone, 'left', 800, 0.6);
  const comp = composition(state);
  COURTS.forEach((c, i) => {
    text(ctx, `${c.name} ${comp.byCourt[c.id]}`, 84 + i * 150, 338, 17, c.color, 'left', 900, 1.4);
    text(ctx, c.verb.toUpperCase(), 84 + i * 150, 360, 10, PAL.dim, 'left', 700, 0.8);
  });
  strip(ctx, 412);
  text(ctx, 'SEALED AND POISONED CARDS ARE GIFTS HE CANNOT USE. HEAVY CARDS WANT JUNK IN FRONT OF THEM.', W / 2, 440, 12.5, PAL.crimson, 'center', 800, 1);
}

function renderNode(ctx, state, zones) {
  const king = KINGS[state.kingIndex];
  header(ctx, state, `CHOOSE THE NEXT KING — ${state.kingIndex + 1} OF 9`, `YOU ${state.hp} LIFE · ● ${state.coins} COIN`);
  text(ctx, 'HIS FACE IS HIDDEN. HIS REWARD COURT IS NOT. REVEAL HIM FOR 3 COIN — OR GAMBLE.', W / 2, 60, 14.5, PAL.mint, 'center', 800, 1);
  state.nodes.forEach((node, i) => {
    const x = 74 + i * 220, y = 82;
    const rewardCourt = courtOf(node.reward);
    const color = rewardCourt ? rewardCourt.color : node.reward === 'edict' ? PAL.amber : PAL.mint;
    panel(ctx, x, y, 190, 268);
    if (node.revealed) {
      drawKing(ctx, x + 35, y + 12, 120, 150, { seed: 60 + state.kingIndex * 7 + i, boss: king.boss });
      text(ctx, king.name, x + 95, y + 178, 12.5, PAL.bone, 'center', 900, 0.8);
      text(ctx, `${node.hp} LIFE · LIES ${Math.round(king.lie * 100)}%`, x + 95, y + 196, 12, PAL.crimson, 'center', 800, 1);
    } else {
      drawSigilCard(ctx, x + 45, y + 16, 100, 140, color, 'HIDDEN KING');
      text(ctx, 'IDENTITY HIDDEN', x + 95, y + 178, 12.5, PAL.dim, 'center', 800, 1.2);
      text(ctx, 'SIGIL COLOUR = REWARD COURT', x + 95, y + 196, 10.5, color, 'center', 700, 1);
    }
    const rewardLabel = rewardCourt ? `REWARD: ${rewardCourt.name} PACK` : node.reward === 'edict' ? 'REWARD: CROWN EDICT' : 'REWARD: REMOVE A CARD';
    text(ctx, rewardLabel, x + 95, y + 218, 12.5, color, 'center', 900, 1);
    if (!node.revealed) button(ctx, zones, x + 18, y + 230, 74, 28, 'REVEAL −3●', 'reveal', i, { size: 11 });
    button(ctx, zones, x + (node.revealed ? 18 : 100), y + 230, node.revealed ? 154 : 72, 28, 'FIGHT HIM', 'node', i, { hot: true, size: 11.5 });
  });
  strip(ctx, 392);
  text(ctx, 'THE COURT YOU CHOOSE STEERS YOUR NEXT DRAFT TOWARD THAT COURT.', W / 2, 424, 13, PAL.amber, 'center', 800, 1.2);
  text(ctx, `EDICTS ACTIVE: ${state.edicts.map((e) => e.name).join('  ·  ') || 'NONE'}`, W / 2, 450, 11.5, PAL.dim, 'center', 700, 1);
}

function renderDraft(ctx, state, zones) {
  header(ctx, state, 'A KING IS BURIED — DRAFT 1 OF 3', `YOU ${state.hp} LIFE · ● ${state.coins} COIN · NEXT KING ${state.kingIndex + 1}/9`);
  drawKing(ctx, 624, 60, 128, 190, { seed: 80 + state.kingIndex, boss: KINGS[state.kingIndex]?.boss });
  text(ctx, KINGS[state.kingIndex]?.name ?? '', 688, 262, 11, PAL.crimson, 'center', 900, 0.6);
  text(ctx, 'WAITS FOR YOU', 688, 278, 10, PAL.dim, 'center', 700, 1.4);
  state.draftChoices.forEach((card, i) => {
    const f = formById(card.formId);
    const x = 60 + i * 176, y = 76;
    drawCard(ctx, f, x, y, 140, 196, { lift: true });
    zones.push({ x, y, w: 140, h: 196, action: 'draft-pick', data: card.uid, label: f.name });
    text(ctx, 'CLICK TO DRAFT', x + 70, y + 212, 11.5, PAL.mint, 'center', 800, 1.4);
  });
  panel(ctx, 60, 316, 528, 78);
  text(ctx, 'OR THIN THE DECK: REMOVE YOUR WEAKEST SPELL FOREVER — ONE LESS THREAT TO INHERIT.', 76, 338, 12.5, PAL.bone, 'left', 800, 0.5);
  button(ctx, zones, 76, 352, 240, 30, 'REMOVE WEAKEST + SKIP DRAFT', 'draft-remove', null, { size: 11.5 });
  button(ctx, zones, 330, 352, 160, 30, 'SKIP DRAFT', 'draft-skip', null, { size: 11.5 });
  strip(ctx, 428);
}

function renderCodex(ctx, state, zones) {
  const filtered = REGISTRY.filter((f) =>
    (state.codexCourt === 'all' || f.court === state.codexCourt) &&
    (state.codexRank === 'all' || f.rank === state.codexRank));
  header(ctx, state, `CODEX — ${REGISTRY.length} INHERITED FORMS`, `24 BASE × 4 COURTS × 3 RANKS = ${REGISTRY.length}`);
  const courts = ['all', ...COURTS.map((c) => c.id)];
  courts.forEach((c, i) => {
    const label = c === 'all' ? 'ALL COURTS' : courtOf(c).name;
    button(ctx, zones, 14 + i * 104, 50, 96, 24, label, 'codex-court', c,
      { mint: state.codexCourt === c, size: 11 });
  });
  ['all', 0, 1, 2].forEach((r, i) => {
    button(ctx, zones, 540 + i * 56, 50, 50, 24, r === 'all' ? 'ALL' : 'I'.repeat(r + 1), 'codex-rank', r,
      { mint: state.codexRank === r, size: 11 });
  });
  text(ctx, `SHOWING 24 OF ${filtered.length} MATCHING · ${REGISTRY.length} TOTAL FORMS`, 14, 88, 12.5, PAL.amber, 'left', 800, 1.2);
  text(ctx, 'MINT = YOUR FACE · CRIMSON = HIS FACE', W - 14, 88, 12.5, PAL.mint, 'right', 800, 1.2);
  filtered.slice(0, 24).forEach((f, i) => {
    const x = 14 + (i % 8) * 93, y = 100 + Math.floor(i / 8) * 116;
    drawCard(ctx, f, x, y, 86, 110, {});
    zones.push({ x, y, w: 86, h: 110, action: 'inspect-form', data: f.id, label: f.name });
  });
  button(ctx, zones, 14, 448, 150, 24, '← BACK TO TABLE', 'back', null, { size: 11.5 });
  text(ctx, '6 KEYWORDS: SEALED · POISONED · ANCHOR · FREE · HEAVY · ECHO', W - 14, 460, 12, PAL.bone, 'right', 800, 1.2);
}

function auditPanel(ctx, x, y, w, h, title, color, rows, grade) {
  panel(ctx, x, y, w, h);
  text(ctx, title, x + 18, y + 30, 19, color, 'left', 900, 1);
  text(ctx, grade, x + w - 42, y + 52, 54, PAL.amber, 'center', 900, 0);
  text(ctx, 'GRADE', x + w - 42, y + 86, 10, PAL.dim, 'center', 800, 2);
  let yy = y + 78;
  for (const [k, v, c] of rows) {
    text(ctx, k, x + 18, yy, 13.5, PAL.dim, 'left', 700, 1);
    text(ctx, String(v), x + w - 92, yy, 16, c ?? PAL.bone, 'right', 900, 0.6);
    yy += 36;
  }
  text(ctx, 'QUEUE AUDITED · LIES INVERTED · NO HIDDEN MATHS', x + w / 2, y + h - 14, 9.5, PAL.dim, 'center', 800, 0.8);
}
function renderAudit(ctx, state, zones) {
  const g = gradeRun(state);
  if (state.shotMode === 4 && state.auditPair) {
    header(ctx, state, 'THE AUDIT — WIN AND LOSS, BOTH ON RECORD', `SEED ${state.seed}`);
    const [win, loss] = state.auditPair;
    auditPanel(ctx, 14, 54, 362, 348, 'VICTORY — CROWN BURIED', PAL.mint, win.rows, win.grade);
    auditPanel(ctx, 392, 54, 362, 348, 'DEATH — HE WORE IT WELL', PAL.crimson, loss.rows, loss.grade);
    text(ctx, 'EVERY RUN IS AUDITED: WHAT YOU DEALT, WHAT YOUR OWN CARDS DEALT BACK TO YOU.', W / 2, 420, 13.5, PAL.amber, 'center', 800, 1);
    strip(ctx, 452);
    text(ctx, 'BURY IT BEHIND JUNK · SEAL IT · POISON IT — OR HE WEARS IT', W / 2, 470, 11, PAL.crimson, 'center', 800, 1.2);
    return;
  }
  const win = state.result === 'win';
  header(ctx, state, win ? 'VICTORY — THE CROWN IS BURIED' : 'DEATH — YOUR PILE WEARS THE CROWN', `SEED ${state.seed}`);
  drawKing(ctx, 560, 70, 180, 280, { seed: 41, boss: true });
  auditPanel(ctx, 30, 70, 470, 320, win ? '9 KINGS BURIED' : `FELL TO KING ${state.kingIndex + 1} OF 9`,
    win ? PAL.mint : PAL.crimson, [
      ['DAMAGE YOU DEALT', state.stats.dealt, PAL.mint],
      ['YOUR CARDS CAST BACK AT YOU', state.stats.ownCastBack, PAL.crimson],
      ['DAMAGE FROM YOUR OWN SPELLS', state.stats.ownDamageTaken, PAL.crimson],
      ['SPELLS BURIED BEHIND JUNK', state.stats.buried, PAL.amber],
      ['HIS LIES READ + INVERTED', state.stats.liesRead, PAL.amber],
      ['LIFE REMAINING', `${Math.max(0, state.hp)}/${PLAYER_MAX_HP}`, PAL.bone],
      ...(win ? [] : [['CAUSE OF DEATH', state.lossCause, PAL.crimson]]),
    ], g.grade);
  button(ctx, zones, 30, 408, 220, 36, '▶  NEW RUN', 'restart', null, { hot: true, size: 14 });
  button(ctx, zones, 264, 408, 200, 36, `CODEX · ${REGISTRY.length}`, 'codex', null, { mint: true, size: 13 });
  strip(ctx, 466);
}

// ---- the duel table ----
function inspector(ctx, state) {
  panel(ctx, 4, 62, 142, 368);
  text(ctx, 'INSPECTOR', 75, 76, 12, PAL.amber, 'center', 900, 2.4);
  const uid = state.hoverUid ?? state.selectedUid;
  const card = [...state.hand, ...state.queue].find((c) => c.uid === uid) ?? state.hand[0] ?? state.queue[0];
  if (!card) { text(ctx, 'HOVER A CARD', 75, 120, 11, PAL.dim, 'center', 700, 1); return; }
  const f = formById(card.formId);
  drawCard(ctx, f, 39, 88, 72, 100, { selected: true });
  let y = 202;
  text(ctx, f.name.toUpperCase(), 12, y, 12.5, PAL.bone, 'left', 900, 0.4); y += 16;
  text(ctx, `${courtOf(f.court).name} ${'I'.repeat(f.rank + 1)} · COST ${f.cost}`, 12, y, 10, courtOf(f.court).color, 'left', 800, 0.8); y += 18;
  text(ctx, `YOUR FACE: ${f.you}`, 12, y, 12.5, PAL.mint, 'left', 900, 0.6); y += 14;
  y = wrap(ctx, `${f.kind} + ${courtOf(f.court).verb}.`, 12, y, 128, 10.5, PAL.bone, 13);
  text(ctx, `HIS FACE: −${f.king}`, 12, y + 2, 12.5, PAL.crimson, 'left', 900, 0.6); y += 18;
  y = wrap(ctx, f.keyword === 'Sealed' ? 'He cannot cast it. It fizzles.' : f.keyword === 'Poisoned' ? 'It wounds HIM when he casts it.' : 'He casts this back at you from the queue front.', 12, y, 128, 10.5, PAL.bone, 13);
  const kw = KEYWORDS[f.keyword];
  text(ctx, `${kw.icon} ${f.keyword.toUpperCase()}`, 12, y + 4, 11.5, kw.color, 'left', 900, 1.2); y += 20;
  y = wrap(ctx, kw.text, 12, y, 128, 10, PAL.dim, 12.5);
  // modifier attribution — no hidden maths
  for (const e of state.edicts) {
    const relevant = (e.apply === 'heavy' && f.keyword === 'Heavy') || (e.apply === 'thorn' && f.court === 'thorn') ||
      (e.apply === 'gilt' && f.court === 'gilt') || (e.apply === 'sealed' && f.keyword === 'Sealed') ||
      (e.apply === 'echo' && f.keyword === 'Echo') || e.apply === 'coin';
    if (relevant) y = wrap(ctx, `+ ${e.name}: ${e.text}`, 12, y + 2, 128, 9.5, PAL.amber, 12);
  }
}

function sidePanel(ctx, state, zones) {
  panel(ctx, 622, 62, 142, 368);
  text(ctx, 'DUEL LOG', 693, 76, 12, PAL.amber, 'center', 900, 2.4);
  let y = 94;
  for (const entry of state.log.slice(-8)) {
    if (y > 232) break;
    y = wrap(ctx, entry.text, 630, y, 122, 9.8, LOG_COLORS[entry.kind] ?? PAL.bone, 12, 700);
    y += 2;
  }
  const comp = composition(state);
  text(ctx, 'OPEN DECK · NO SECRETS', 693, 268, 9, PAL.amber, 'center', 900, 0.6);
  COURTS.forEach((c, i) => {
    text(ctx, `${c.name} ${comp.byCourt[c.id]}`, 632 + (i % 2) * 68, 286 + Math.floor(i / 2) * 18, 12, c.color, 'left', 900, 0.8);
  });
  text(ctx, `RANKS I·II·III  ${comp.byRank.join(' · ')}`, 693, 330, 11, PAL.bone, 'center', 800, 0.8);
  text(ctx, `⚠ ${comp.threats} CAST-BACK ≥5 QUEUED`, 693, 350, 9.5, comp.threats ? PAL.crimson : PAL.mint, 'center', 900, 0.3);
  text(ctx, 'CHAIN PROMPT', 693, 374, 10, PAL.dim, 'center', 800, 1.6);
  ['always', 'sometimes', 'never'].forEach((mode, i) => {
    button(ctx, zones, 630 + i * 44, 386, 42, 20, ['ALL', 'SOME', 'NO'][i], 'chain', mode,
      { mint: state.chainPrompt === mode, size: 8.5 });
  });
  state.toasts.slice(-2).forEach((t, i) => {
    text(ctx, t.text, 693, 420 + i * 14, 10.5, t.kind === 'mint' ? PAL.mint : t.kind === 'violet' ? '#d3aaff' : PAL.amber, 'center', 900, 0.6);
  });
}

function renderDuel(ctx, state, zones) {
  const king = KINGS[state.kingIndex];
  // banner + hook
  panel(ctx, 0, 0, W, 40);
  text(ctx, 'YOUR DISCARD PILE WEARS A CROWN', 12, 20, 17.5, PAL.bone, 'left', 900, 1.4);
  text(ctx, `${REGISTRY.length} SPELLS · 9 KINGS · 1 DECK · ● ${state.coins}`, W - 12, 20, 13.5, PAL.amber, 'right', 900, 1.2);
  ctx.fillStyle = 'rgba(60,8,16,0.85)'; ctx.fillRect(0, 40, W, 20);
  text(ctx, 'EVERY CARD YOU PLAY, THE KING PLAYS BACK —', 12, 50, 12.5, '#ff8296', 'left', 900, 0.6);
  text(ctx, 'BURY YOUR STRONGEST SPELL BEHIND JUNK', W - 12, 50, 12.5, PAL.mint, 'right', 900, 0.6);

  inspector(ctx, state);
  sidePanel(ctx, state, zones);

  // King portrait, big and bright, top-right of the table
  drawKing(ctx, 512, 58, 104, 132, { seed: 50 + state.kingIndex * 13, boss: king.boss });
  const nameWords = king.name.split(' ');
  const nameMid = Math.ceil(nameWords.length / 2);
  text(ctx, nameWords.slice(0, nameMid).join(' '), 568, 196, 10, PAL.bone, 'center', 900, 0.4);
  text(ctx, nameWords.slice(nameMid).join(' '), 568, 209, 10, PAL.bone, 'center', 900, 0.4);
  text(ctx, `KING ${Math.max(0, state.kingHp)}`, 568, 226, 19, PAL.crimson, 'center', 900, 1);
  // life bar
  ctx.fillStyle = '#2a1216'; ctx.fillRect(520, 236, 96, 7);
  ctx.fillStyle = PAL.crimson; ctx.fillRect(520, 236, 96 * Math.max(0, state.kingHp) / state.kingMaxHp, 7);
  frame(ctx, 520, 236, 96, 7, PAL.bone, 0.5);

  // His hand: sigils, threat-court colour visible
  text(ctx, 'HIS HAND — SIGIL COLOUR = THREAT COURT', 156, 70, 10.5, PAL.dim, 'left', 800, 1.2);
  state.kingHand.forEach((card, i) => {
    const f = formById(card.formId);
    drawSigilCard(ctx, 156 + i * 62, 78, 54, 74, courtOf(f.court).color, courtOf(f.court).name);
  });
  text(ctx, `TURN ${state.turn}`, 452, 86, 15, PAL.bone, 'center', 900, 1.4);
  text(ctx, `CASTS ${state.castsLeft}/3`, 452, 106, 12, state.castsLeft ? PAL.mint : PAL.crimson, 'center', 900, 1.2);
  text(ctx, `KING ${state.kingIndex + 1}/9`, 452, 124, 12, PAL.amber, 'center', 900, 1.2);

  // His claim — persistent label; contradiction highlighted crimson
  if (state.claim) {
    const contra = state.claim.contradiction;
    ctx.fillStyle = contra ? 'rgba(120,10,24,0.92)' : 'rgba(18,15,13,0.92)';
    ctx.fillRect(150, 154, 300, 22);
    frame(ctx, 150, 154, 300, 22, contra ? PAL.crimsonHot : PAL.bone, 0.95);
    text(ctx, state.claim.text + (contra ? '  ⚠ LIE!' : ''), 300, 165, contra ? 11.5 : 12.5,
      contra ? '#ffd7dc' : PAL.bone, 'center', 900, 0.7);
  }

  // THE CONVEYOR — Inheritance Queue, dense with pinned labels
  text(ctx, 'INHERITANCE QUEUE → HE CASTS FROM THE FRONT', 150, 185, 11, PAL.amber, 'left', 900, 1.4);
  const qx = 154, qy = 224, qw = 62, qh = 82, gap = 15;
  for (let i = 0; i < 5; i++) {
    const x = qx + i * (qw + gap);
    const card = state.queue[i];
    if (!card) {
      ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(232,224,204,0.35)';
      ctx.strokeRect(x, qy, qw, qh); ctx.restore();
      text(ctx, '?', x + qw / 2, qy + qh / 2 - 14, 22, PAL.dim, 'center', 900, 0);
      text(ctx, 'EMPTY', x + qw / 2, qy + qh / 2 + 8, 10, PAL.dim, 'center', 800, 1.6);
      text(ctx, `IN ${i + 1} TURNS`, x + qw / 2, qy + qh / 2 + 24, 8.5, PAL.amber, 'center', 800, 0.6);
      text(ctx, `#${i + 1}`, x + qw / 2, qy - 8, 10.5, PAL.dim, 'center', 800, 1);
      continue;
    }
    const f = formById(card.formId);
    const turns = i + 1;
    const labelTop = f.keyword === 'Sealed' ? 'SEALED' : f.keyword === 'Poisoned' ? 'POISONED' : 'HE CASTS';
    const label = f.keyword === 'Sealed' ? 'IT FIZZLES' : f.keyword === 'Poisoned' ? `−${f.king} TO HIM` : `IN ${turns} TURN${turns > 1 ? 'S' : ''} −${f.king}`;
    const hot = f.king >= 5 && f.keyword !== 'Poisoned';
    if (hot) { ctx.save(); ctx.shadowColor = PAL.crimson; ctx.shadowBlur = 16; ctx.fillStyle = 'rgba(227,59,78,0.35)'; ctx.fillRect(x - 3, qy - 3, qw + 6, qh + 6); ctx.restore(); }
    drawCard(ctx, f, x, qy, qw, qh, { selected: state.selectedUid === card.uid });
    // pinned claim label above the card — never leaves the board
    ctx.fillStyle = hot ? 'rgba(120,10,24,0.95)' : 'rgba(10,9,8,0.92)';
    const lw = 74;
    ctx.fillRect(x + qw / 2 - lw / 2, qy - 28, lw, 26);
    frame(ctx, x + qw / 2 - lw / 2, qy - 28, lw, 26, hot ? PAL.crimsonHot : courtOf(f.court).color, 0.9);
    text(ctx, `#${i + 1} ${labelTop}`, x + qw / 2, qy - 21, 8, hot ? '#ffb3bc' : PAL.dim, 'center', 800, 0.2);
    text(ctx, label, x + qw / 2, qy - 9, 10.5, hot ? '#ffe3e7' : PAL.bone, 'center', 900, 0.1);
    zones.push({ x, y: qy, w: qw, h: qh, action: 'inspect', data: card.uid, label: f.name });
    // adjacency connector to the next card (Echo/Anchor live here)
    if (i < 4 && state.queue[i + 1]) {
      const sameCourt = formById(state.queue[i + 1].formId).court === f.court;
      ctx.strokeStyle = sameCourt ? PAL.violet : 'rgba(232,224,204,0.4)';
      ctx.lineWidth = sameCourt ? 2.4 : 1.2;
      ctx.beginPath(); ctx.moveTo(x + qw + 1, qy + qh / 2); ctx.lineTo(x + qw + gap - 1, qy + qh / 2); ctx.stroke();
      text(ctx, '›', x + qw + gap / 2, qy + qh / 2 - 9, 13, sameCourt ? PAL.violet : PAL.dim, 'center', 900, 0);
      if (sameCourt) text(ctx, 'ECHO', x + qw + gap / 2, qy + qh + 9, 8, PAL.violet, 'center', 900, 0.8);
    }
  }
  // targeting line from queue front to the King portrait (his inheritance path)
  if (state.queue.length) targetingLine(ctx, qx + qw / 2, qy, 556, 116);

  // NEXT / THEN — native to the mechanic
  const nxt = state.queue[0] ? formById(state.queue[0].formId) : null;
  const then = state.queue[1] ? formById(state.queue[1].formId) : null;
  panel(ctx, 150, 312, 468, 22);
  text(ctx, nxt ? `NEXT HE PLAYS: YOUR ${nxt.name.toUpperCase()} −${nxt.king}` : 'NEXT HE PLAYS: NOTHING — CAST FREELY',
    158, 323, 12, PAL.crimson, 'left', 900, 0.6);
  if (then) text(ctx, `THEN: ${then.name.toUpperCase()} −${then.king}`, 610, 323, 12, PAL.amber, 'right', 900, 0.6);

  // Your hand
  state.hand.forEach((card, i) => {
    const f = formById(card.formId);
    const x = 158 + i * 92, y = 338;
    const castable = f.keyword === 'Free' || state.castsLeft > 0;
    drawCard(ctx, f, x, y, 78, 90, { lift: true, selected: state.selectedUid === card.uid, dim: !castable });
    if (f.keyword === 'Free') text(ctx, 'FREE CAST', x + 39, y - 3, 9, PAL.amber, 'center', 900, 1);
    zones.push({ x, y, w: 78, h: 90, action: 'cast', data: card.uid, label: f.name });
  });

  // flash banner when he casts your card back — sits over the claim slot,
  // never over the queue labels (the pinned evidence stays readable)
  if (state.flash) {
    ctx.fillStyle = 'rgba(120,10,24,0.94)'; ctx.fillRect(150, 148, 468, 28);
    frame(ctx, 150, 148, 468, 28, PAL.crimsonHot, 1);
    text(ctx, state.flash.text, 384, 162, 17, '#ffe3e7', 'center', 900, 0.8);
  }

  // bottom strip: life totals, PLAN, phase buttons (only legal ones lit)
  panel(ctx, 0, 434, W, 46);
  text(ctx, `YOU ${Math.max(0, state.hp)}`, 12, 450, 22, PAL.mint, 'left', 900, 1);
  text(ctx, `/ ${PLAYER_MAX_HP} LIFE`, 12, 469, 9.5, PAL.dim, 'left', 800, 1.4);
  const plan = planBest(state);
  const shortName = (n) => n.toUpperCase().split(' ').filter((w) => w !== 'THE').map((w) => (w.length > 7 ? w.slice(0, 6) + '.' : w)).join(' ');
  const planText = plan.seq.length
    ? `PLAN ▸ ${plan.seq.map((c) => shortName(formById(c.formId).name)).join(' → ')}  (NET ${plan.score >= 0 ? '+' : ''}${plan.score.toFixed(0)})`
    : 'PLAN ▸ END TURN — LET HIM INHERIT JUNK';
  if (state.shotMode !== 2) {
    text(ctx, planText.slice(0, 58), 118, 450, 10, PAL.amber, 'left', 900, 0.2);
    text(ctx, `DEALT ${state.stats.dealt} · OWN CARDS BACK ${state.stats.ownCastBack} · BURIED ${state.stats.buried} · SEED ${state.seed}`,
      118, 468, 10.5, PAL.dim, 'left', 700, 0.8);
  }
  button(ctx, zones, 520, 442, 150, 30, 'END TURN ▸ HE INHERITS', 'end-turn', null, { hot: true, size: 10.5 });
  button(ctx, zones, 676, 442, 84, 30, `CODEX ${REGISTRY.length}`, 'codex', null, { mint: true, size: 11 });
  if (state.shotMode === 2) {
    // roster of the 9 Kings with sim-true life totals, clear of both buttons
    panel(ctx, 112, 436, 400, 42);
    text(ctx, KINGS.map((k, i) => `${i + 1}${k.boss ? '★' : ''} ${k.hp}`).join('   '), 312, 449, 11, PAL.amber, 'center', 900, 0.8);
    text(ctx, '9 KINGS · BOSS EVERY 3RD · THE LAST CASTS TWICE', 312, 466, 10, PAL.bone, 'center', 800, 0.8);
  }
}
