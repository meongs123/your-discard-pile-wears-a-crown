// Renderer v4.1 (duel field): facing familiar rows + inheritance row of
// landscape queue tiles, full-body duelists locked in flank columns. No side
// inspector/log columns — they are compressed into thin strips and the right
// rail under the King. Proof labels (hook, queue countdown, NEXT/THEN, PLAN)
// are sized to read at 300px thumbnail. Every claim label stays pinned.
import { PAL, text, frame, panel, plate, rr, drawBackground, drawKing, drawHero, drawKingFull, drawHeroFull, drawCard, drawSigilCard, drawMotif, drawFamiliar, drawCrownPile, targetingLine } from './art.js';
import { REGISTRY, KINGS, COURTS, KEYWORDS, formById, courtOf } from './data.js';
import { composition, planBest, gradeRun, PLAYER_MAX_HP } from './sim.js';

export const W = 768, H = 480;
const LOG_COLORS = { bone: PAL.bone, mint: '#11D6C4', crimson: '#ffc2d4', amber: PAL.amber, violet: '#e0b3ff' };

function wrap(ctx, str, x, y, maxW, size, color, lh = size + 3, weight = 600) {
  const words = str.split(' '); let line = '', yy = y;
  ctx.font = `${weight} ${size}px "Arial Narrow","Noto Sans Condensed",sans-serif`;
  for (const wd of words) {
    if (ctx.measureText(line + ' ' + wd).width > maxW && line) { text(ctx, line, x, yy, size, color, 'left', weight, 0.3); yy += lh; line = wd; }
    else line = line ? line + ' ' + wd : wd;
  }
  if (line) text(ctx, line, x, yy, size, color, 'left', weight, 0.3);
  return yy + lh;
}
function button(ctx, zones, x, y, w, h, label, action, data, opts = {}) {
  ctx.save();
  ctx.shadowColor = 'rgba(16,16,68,0.6)'; ctx.shadowBlur = 7; ctx.shadowOffsetY = 3;
  const bg = ctx.createLinearGradient(x, y, x, y + h);
  if (opts.hot) { bg.addColorStop(0, PAL.hotpink); bg.addColorStop(1, PAL.red); }
  else if (opts.mint) { bg.addColorStop(0, PAL.turquoise); bg.addColorStop(1, PAL.green); }
  else { bg.addColorStop(0, PAL.royal); bg.addColorStop(1, PAL.navy); }
  ctx.fillStyle = bg; rr(ctx, x, y, w, h, Math.min(9, h * 0.3)); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  rr(ctx, x + 3, y + 2.5, w - 6, h * 0.38, Math.min(7, h * 0.2)); ctx.fill();
  ctx.restore();
  frame(ctx, x, y, w, h, PAL.cream, 0.95, 1.9);
  frame(ctx, x + 2.5, y + 2.5, w - 5, h - 5, opts.hot ? PAL.gold : PAL.cyan, 0.55, 1.1);
  text(ctx, label, x + w / 2, y + h / 2 + 0.5, opts.size ?? 13, '#ffffff', 'center', 900, 0.8);
  zones.push({ x, y, w, h, action, data, label });
}
// Navy board with layered outlines (gold outer, cyan inner) + corner sparkles.
function boardPanel(ctx, x, y, w, h) {
  const g = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
  g.addColorStop(0, 'rgba(20,28,105,0.94)'); g.addColorStop(0.55, 'rgba(16,16,68,0.95)');
  g.addColorStop(1, 'rgba(20,93,228,0.88)');
  ctx.save(); ctx.shadowColor = 'rgba(16,16,68,0.65)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 14); ctx.fill(); ctx.restore();
  frame(ctx, x, y, w, h, PAL.gold, 0.95, 2.4);
  frame(ctx, x + 4, y + 4, w - 8, h - 8, PAL.cyan, 0.4, 1.2);
  for (const [sx, sy] of [[x + 14, y + 14], [x + w - 14, y + 14], [x + 14, y + h - 14], [x + w - 14, y + h - 14]]) {
    ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.moveTo(sx, sy - 5); ctx.quadraticCurveTo(sx, sy, sx + 5, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy + 5); ctx.quadraticCurveTo(sx, sy, sx - 5, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy - 5); ctx.fill(); ctx.restore();
  }
}
// Giant content-number strip, readable at thumbnail.
function strip(ctx, y = 466, size = 17) {
  plate(ctx, 84, y - 13, 600, 26, '#101044', PAL.amber);
  text(ctx, `${REGISTRY.length} SPELLS  ·  9 KINGS  ·  1 SHARED DECK  ·  6 KEYWORDS  ·  0 ENERGY`,
    W / 2, y + 0.5, size, PAL.amber, 'center', 900, 1.6);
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
  // v5: same full-board frame — hero left, King right, board centre.
  flank(ctx, 0, 46, 124, 356, 0.02, () => drawHeroFull(ctx, -12, 46, 124, 356, { seed: 7 }), 0, 144);
  flank(ctx, 644, 46, 124, 356, -0.02, () => drawKingFull(ctx, 644, 46, 124, 356, { seed: 41, boss: true }), 624, 144);
  plate(ctx, 6, 404, 112, 22, PAL.green, PAL.cream);
  text(ctx, 'YOU · HERO', 62, 415.5, 13.5, '#ffffff', 'center', 900, 1);
  plate(ctx, 650, 404, 112, 22, PAL.red, PAL.cream);
  text(ctx, 'KING 9/9 ★', 706, 415.5, 13.5, '#ffffff', 'center', 900, 1);
  boardPanel(ctx, 124, 46, 520, 380);
  text(ctx, 'YOUR DISCARD PILE', W / 2, 82, 37, PAL.cream, 'center', 900, 1.6);
  text(ctx, 'WEARS A CROWN', W / 2, 120, 37, PAL.hotpink, 'center', 900, 1.6);
  plate(ctx, 164, 140, 440, 26, PAL.cream, PAL.red);
  text(ctx, 'CAST IT NOW — HE CASTS IT BACK AT 90%', W / 2, 153.5, 15.5, PAL.darkText, 'center', 900, 0.7);
  wrap(ctx, 'One shared deck of 20. Cast up to 3 spells a turn into the Inheritance Queue — the King inherits the front card and plays YOUR spell back. Bury your strongest behind junk, seal it, or poison it.',
    152, 182, 464, 14, PAL.cream, 18, 700);
  const demo = [REGISTRY.find((f) => f.name === 'Grave Meteor II' && f.court === 'ember'),
    REGISTRY.find((f) => f.name === 'Coffin Key' && f.court === 'gilt'),
    REGISTRY.find((f) => f.name === 'Sour Vintage' && f.court === 'tide')];
  demo.forEach((f, i) => drawCard(ctx, f, 196 + i * 132, 232, 112, 112, { lift: true }));
  plate(ctx, 204, 348, 360, 22, PAL.midnight, PAL.cyan);
  text(ctx, 'GREEN BADGE = YOUR FACE · RED = HIS FACE', W / 2, 359.5, 13, PAL.cyan, 'center', 900, 0.7);
  button(ctx, zones, 152, 376, 224, 38, '▶  START THE RUN', 'start', null, { hot: true, size: 16 });
  button(ctx, zones, 392, 376, 224, 38, `CODEX · ${REGISTRY.length} FORMS`, 'codex', null, { mint: true, size: 14 });
  topChrome(ctx, 'YOUR DISCARD PILE WEARS A CROWN',
    `${REGISTRY.length} SPELLS · 9 KINGS · 1 SHARED DECK · 6 KEYWORDS`,
    'EVERY CARD YOU PLAY, THE KING PLAYS BACK');
  strip(ctx, 452, 15);
  text(ctx, `YOU ${PLAYER_MAX_HP} LIFE  •  FIRST KING ${KINGS[0].hp}  •  HIS LIES INVERT EXACTLY — READ THE LABEL`,
    W / 2, 470, 12, PAL.cream, 'center', 800, 1);
}

// v5 chrome on every screen: navy top strip (title + content numbers) over a
// hot-pink headline band with gold crowns — same frame as the duel board.
function topChrome(ctx, title, stats, headline) {
  ctx.fillStyle = PAL.midnight; ctx.fillRect(0, 0, W, 20);
  frame(ctx, 0, 0, W, 20, PAL.royal, 0.9, 1.4);
  text(ctx, title, 10, 10.5, 15, PAL.cream, 'left', 900, 1.1);
  text(ctx, stats, W - 10, 10.5, 13.5, PAL.gold, 'right', 900, 0.9);
  const hg = ctx.createLinearGradient(0, 20, W, 46);
  hg.addColorStop(0, PAL.red); hg.addColorStop(0.5, PAL.hotpink); hg.addColorStop(1, PAL.red);
  ctx.fillStyle = hg; ctx.fillRect(0, 20, W, 26);
  frame(ctx, 0, 20, W, 26, PAL.cream, 0.85, 1.5);
  for (const cx0 of [34, W - 34]) { // gold crown glyph flanking the headline
    ctx.save(); ctx.translate(cx0, 33);
    ctx.fillStyle = PAL.gold; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.8; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-13, 8); ctx.lineTo(-13, -6); ctx.lineTo(-6, 1); ctx.lineTo(0, -11);
    ctx.lineTo(6, 1); ctx.lineTo(13, -6); ctx.lineTo(13, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PAL.red; ctx.beginPath(); ctx.arc(0, 3.5, 2.6, 0, 7); ctx.fill();
    ctx.fillStyle = PAL.cyan;
    for (const gx of [-8, 8]) { ctx.beginPath(); ctx.arc(gx, 3.5, 2, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  text(ctx, headline, W / 2, 33.5, fitSize(ctx, headline, W - 130, 23, 13), '#ffffff', 'center', 900, 1.1);
  // sparkle dust over the bands
  for (const [sx, sy, sr] of [[150, 8, 3], [330, 13, 2.4], [470, 7, 3], [90, 33, 3.4], [678, 33, 3.4]]) {
    ctx.save(); ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(sx, sy - sr); ctx.quadraticCurveTo(sx, sy, sx + sr, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy + sr); ctx.quadraticCurveTo(sx, sy, sx - sr, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy - sr); ctx.fill(); ctx.restore();
  }
}
function header(ctx, state, title, sub) {
  topChrome(ctx, title, sub, 'EVERY CARD YOU PLAY, THE KING PLAYS BACK');
}

function renderPacks(ctx, state, zones) {
  header(ctx, state, 'OPEN THE PACKS — BUILD HIS DECK', `PACK ${5 - state.packsLeft}/4 · DECK ${state.deck.length}/20 · ● ${state.coins} COIN`);
  plate(ctx, 104, 50, 560, 26, '#FFF8D9', '#00B989');
  const packHead = 'KEEP 3 OF 5. EVERY SPELL YOU KEEP, A KING WILL CAST BACK AT YOU.';
  text(ctx, packHead, W / 2, 63, fitSize(ctx, packHead, 536, 15, 10), PAL.darkText, 'center', 900, 0.4);
  state.packPicks.forEach((card, i) => {
    const f = formById(card.formId);
    const x = 56 + i * 136, y = 86;
    if (f.rank === 2) { ctx.save(); ctx.shadowColor = PAL.amber; ctx.shadowBlur = 24; ctx.fillStyle = 'rgba(240,184,74,0.4)'; ctx.fillRect(x, y, 120, 164); ctx.restore(); }
    drawCard(ctx, f, x, y, 120, 164, { lift: true, selected: state.selectedUid === card.uid });
    plate(ctx, x + 14, y + 170, 92, 20, f.rank === 2 ? '#f0b84a' : '#FFF8D9', PAL.crimson);
    text(ctx, f.rank === 2 ? '★ RANK III' : f.rank === 1 ? 'RANK II' : 'RANK I', x + 60, y + 180, 13, PAL.darkText, 'center', 900, 1.2);
    zones.push({ x, y, w: 120, h: 164, action: 'pack-pick', data: card.uid, label: f.name });
  });
  panel(ctx, 56, 292, 656, 92);
  const packNote = 'DRAFT-THEN-BUILD: A SMALL SHARED DECK (20) STAYS CONSISTENT — EVERY CARD IS A FUTURE THREAT.';
  text(ctx, packNote, 76, 314, fitSize(ctx, packNote, 616, 14, 10), PAL.bone, 'left', 900, 0.3);
  const comp = composition(state);
  COURTS.forEach((c, i) => {
    text(ctx, `${c.name} ${comp.byCourt[c.id]}`, 76 + i * 162, 344, 19, c.glow, 'left', 900, 1.4);
    text(ctx, c.verb.toUpperCase(), 76 + i * 162, 366, 11, PAL.dim, 'left', 800, 0.8);
  });
  strip(ctx, 408, 16);
  text(ctx, 'SEALED AND POISONED CARDS ARE GIFTS HE CANNOT USE. HEAVY CARDS WANT JUNK IN FRONT OF THEM.',
    W / 2, 440, 14, '#ffc2d4', 'center', 900, 1);
}

function renderNode(ctx, state, zones) {
  const king = KINGS[state.kingIndex];
  header(ctx, state, `CHOOSE THE NEXT KING — ${state.kingIndex + 1} OF 9`, `YOU ${state.hp} LIFE · ● ${state.coins} COIN`);
  plate(ctx, 94, 50, 580, 26, '#FFF8D9', '#00B989');
  const nodeNote = 'HIS FACE IS HIDDEN. HIS REWARD COURT IS NOT. REVEAL HIM FOR 3 COIN — OR GAMBLE.';
  text(ctx, nodeNote, W / 2, 63, fitSize(ctx, nodeNote, 556, 14.5, 10), PAL.darkText, 'center', 900, 0.4);
  state.nodes.forEach((node, i) => {
    const x = 66 + i * 224, y = 86;
    const rewardCourt = courtOf(node.reward);
    const color = rewardCourt ? rewardCourt.glow : node.reward === 'edict' ? PAL.amber : '#11D6C4';
    panel(ctx, x, y, 200, 282);
    if (node.revealed) {
      drawKing(ctx, x + 38, y + 10, 124, 156, { seed: 60 + state.kingIndex * 7 + i, boss: king.boss });
      text(ctx, king.name, x + 100, y + 182, 13.5, PAL.bone, 'center', 900, 0.8);
      text(ctx, `${node.hp} LIFE · LIES ${Math.round(king.lie * 100)}%`, x + 100, y + 202, 13, '#ff6b9d', 'center', 900, 1);
    } else {
      drawSigilCard(ctx, x + 46, y + 14, 108, 150, color, 'HIDDEN KING', rewardCourt?.id);
      text(ctx, 'IDENTITY HIDDEN', x + 100, y + 182, 13.5, PAL.bone, 'center', 900, 1.2);
      text(ctx, 'SIGIL COLOUR = REWARD COURT', x + 100, y + 202, 11.5, color, 'center', 800, 1);
    }
    const rewardLabel = rewardCourt ? `REWARD: ${rewardCourt.name} PACK` : node.reward === 'edict' ? 'REWARD: CROWN EDICT' : 'REWARD: REMOVE A CARD';
    text(ctx, rewardLabel, x + 100, y + 226, 13.5, color, 'center', 900, 1);
    if (!node.revealed) button(ctx, zones, x + 16, y + 240, 80, 30, 'REVEAL −3●', 'reveal', i, { size: 12 });
    button(ctx, zones, x + (node.revealed ? 16 : 104), y + 240, node.revealed ? 168 : 80, 30, 'FIGHT HIM', 'node', i, { hot: true, size: 13 });
  });
  strip(ctx, 394, 16);
  text(ctx, 'THE COURT YOU CHOOSE STEERS YOUR NEXT DRAFT TOWARD THAT COURT.', W / 2, 428, 14, PAL.amber, 'center', 900, 1.2);
  text(ctx, `EDICTS ACTIVE: ${state.edicts.map((e) => e.name).join('  ·  ') || 'NONE'}`, W / 2, 454, 12.5, PAL.bone, 'center', 800, 1);
}

function renderDraft(ctx, state, zones) {
  header(ctx, state, 'A KING IS BURIED — DRAFT 1 OF 3', `YOU ${state.hp} LIFE · ● ${state.coins} COIN · NEXT KING ${state.kingIndex + 1}/9`);
  drawKing(ctx, 612, 56, 140, 206, { seed: 80 + state.kingIndex, boss: KINGS[state.kingIndex]?.boss });
  plate(ctx, 596, 268, 164, 40, '#101044', PAL.crimson);
  text(ctx, KINGS[state.kingIndex]?.name ?? '', 678, 282, 12, '#ff6b9d', 'center', 900, 0.4);
  text(ctx, 'WAITS FOR YOU', 678, 298, 11, PAL.dim, 'center', 800, 1.6);
  state.draftChoices.forEach((card, i) => {
    const f = formById(card.formId);
    const x = 48 + i * 184, y = 66;
    drawCard(ctx, f, x, y, 152, 208, { lift: true });
    zones.push({ x, y, w: 152, h: 208, action: 'draft-pick', data: card.uid, label: f.name });
    plate(ctx, x + 26, y + 216, 100, 20, '#FFF8D9', '#00B989');
    text(ctx, 'CLICK TO DRAFT', x + 76, y + 226, 12, PAL.darkText, 'center', 900, 1.2);
  });
  panel(ctx, 48, 322, 540, 84);
  const thinNote = 'OR THIN THE DECK: REMOVE YOUR WEAKEST SPELL FOREVER — ONE LESS THREAT TO INHERIT.';
  text(ctx, thinNote, 66, 344, fitSize(ctx, thinNote, 504, 13.5, 10), PAL.bone, 'left', 900, 0.3);
  button(ctx, zones, 66, 358, 264, 34, 'REMOVE WEAKEST + SKIP DRAFT', 'draft-remove', null, { size: 12.5 });
  button(ctx, zones, 344, 358, 170, 34, 'SKIP DRAFT', 'draft-skip', null, { size: 13 });
  strip(ctx, 432, 16);
}

function renderCodex(ctx, state, zones) {
  const filtered = REGISTRY.filter((f) =>
    (state.codexCourt === 'all' || f.court === state.codexCourt) &&
    (state.codexRank === 'all' || f.rank === state.codexRank));
  // Stride-sample 24 across the whole filtered registry so every court and
  // rank shows in the grid (never 24 of one colour).
  let step = 37;
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  while (filtered.length > 24 && gcd(step, filtered.length) !== 1) step += 2;
  const shown = Array.from({ length: Math.min(24, filtered.length) },
    (_, i) => filtered[(i * step) % filtered.length]);
  header(ctx, state, `CODEX — ${REGISTRY.length} INHERITED SPELLS`, `24 BASE × 4 COURTS × 3 RANKS = ${REGISTRY.length}`);
  const courts = ['all', ...COURTS.map((c) => c.id)];
  courts.forEach((c, i) => {
    const label = c === 'all' ? 'ALL COURTS' : courtOf(c).name;
    button(ctx, zones, 12 + i * 106, 50, 98, 26, label, 'codex-court', c,
      { mint: state.codexCourt === c, size: 12.5 });
  });
  ['all', 0, 1, 2].forEach((r, i) => {
    button(ctx, zones, 548 + i * 54, 50, 48, 26, r === 'all' ? 'ALL' : 'I'.repeat(r + 1), 'codex-rank', r,
      { mint: state.codexRank === r, size: 12.5 });
  });
  plate(ctx, 12, 80, 380, 24, '#FFF8D9', PAL.crimson);
  text(ctx, `SHOWING 24 OF ${filtered.length} MATCHING · ${REGISTRY.length} TOTAL`, 202, 92, 14.5, PAL.darkText, 'center', 900, 1);
  plate(ctx, 404, 80, 352, 24, '#101044', '#00B989');
  text(ctx, 'GREEN BADGE = YOUR FACE · RED = HIS FACE', 580, 92, 14.5, '#11D6C4', 'center', 900, 1);
  shown.forEach((f, i) => {
    const x = 12 + (i % 8) * 94, y = 110 + Math.floor(i / 8) * 108;
    drawCard(ctx, f, x, y, 88, 102, {});
    zones.push({ x, y, w: 88, h: 102, action: 'inspect-form', data: f.id, label: f.name });
  });
  // court counts, big, under the grid
  COURTS.forEach((c, i) => {
    const n = REGISTRY.filter((f) => f.court === c.id).length;
    plate(ctx, 12 + i * 140, 438, 132, 26, '#101044', c.color);
    text(ctx, `${c.name} × ${n}`, 78 + i * 140, 451, 15.5, c.glow, 'center', 900, 1.2);
  });
  button(ctx, zones, 580, 438, 176, 26, '← BACK TO TABLE', 'back', null, { mint: true, size: 13 });
}

function auditPanel(ctx, x, y, w, h, title, color, rows, grade, bust) {
  // bright bone panel, dark text, huge numbers — no dark void, no overlap
  plate(ctx, x, y, w, h, '#FFF8D9', color);
  ctx.fillStyle = color; ctx.fillRect(x, y, w, 44);
  text(ctx, title, x + 16, y + 22, 19, '#ffffff', 'left', 900, 0.8);
  text(ctx, grade, x + w - 40, y + 74, 56, '#E92345', 'center', 900, 0);
  text(ctx, 'GRADE', x + w - 40, y + 106, 11, PAL.darkText, 'center', 900, 2.4);
  if (bust === 'hero') drawHero(ctx, x + w - 74, y + 122, 68, 88, { noArm: true });
  if (bust === 'king') drawKing(ctx, x + w - 74, y + 122, 68, 88, { noArm: true });
  let yy = y + 70;
  for (const [k, v, c] of rows) {
    text(ctx, k, x + 16, yy, 14.5, '#4a3a8e', 'left', 800, 0.8);
    text(ctx, String(v), x + w - 92, yy, 21, ({ '#2fd6b5': '#00B989', '#e33b4e': '#E92345', '#e8b64c': '#b87a00' }[c] ?? c ?? PAL.darkText), 'right', 900, 0.4);
    ctx.strokeStyle = 'rgba(90,70,50,0.25)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 16, yy + 15); ctx.lineTo(x + w - 92, yy + 15); ctx.stroke();
    yy += 33;
  }
  text(ctx, 'QUEUE AUDITED · LIES INVERTED · NO HIDDEN MATHS', x + w / 2, y + h - 16, 11.5, '#4a3a8e', 'center', 900, 1);
}
function renderAudit(ctx, state, zones) {
  const g = gradeRun(state);
  if (state.shotMode === 4 && state.auditPair) {
    header(ctx, state, 'THE AUDIT — WIN AND LOSS, BOTH ON RECORD', `SEED ${state.seed}`);
    const [win, loss] = state.auditPair;
    auditPanel(ctx, 12, 52, 366, 352, 'VICTORY — CROWN BURIED', '#00B989', win.rows, win.grade, 'hero');
    auditPanel(ctx, 390, 52, 366, 352, 'DEATH — HE WORE IT WELL', '#E92345', loss.rows, loss.grade, 'king');
    plate(ctx, 84, 410, 600, 26, '#101044', PAL.amber);
    text(ctx, 'WHAT YOU DEALT — AND WHAT YOUR OWN CARDS DEALT BACK TO YOU', W / 2, 423, 15.5, PAL.amber, 'center', 900, 1);
    strip(ctx, 452, 16);
    return;
  }
  const win = state.result === 'win';
  header(ctx, state, win ? 'VICTORY — THE CROWN IS BURIED' : 'DEATH — YOUR PILE WEARS THE CROWN', `SEED ${state.seed}`);
  drawKing(ctx, 548, 60, 196, 300, { seed: 41, boss: true });
  auditPanel(ctx, 24, 60, 500, 336, win ? '9 KINGS BURIED' : `FELL TO KING ${state.kingIndex + 1} OF 9`,
    win ? '#00B989' : '#E92345', [
      ['SPELL POWER DEALT', state.stats.dealt, '#00B989'],
      ['YOUR CARDS CAST BACK AT YOU', state.stats.ownCastBack, '#E92345'],
      ['DAMAGE FROM YOUR OWN SPELLS', state.stats.ownDamageTaken, '#E92345'],
      ['SPELLS BURIED BEHIND JUNK', state.stats.buried, '#a86a14'],
      ['HIS LIES READ + INVERTED', state.stats.liesRead, '#a86a14'],
      ['LIFE REMAINING', `${Math.max(0, state.hp)}/${PLAYER_MAX_HP}`, PAL.darkText],
      ...(win ? [] : [['CAUSE OF DEATH', 'YOUR OWN PILE', '#E92345']]),
    ], g.grade);
  button(ctx, zones, 24, 408, 230, 38, '▶  NEW RUN', 'restart', null, { hot: true, size: 15 });
  button(ctx, zones, 268, 408, 210, 38, `CODEX · ${REGISTRY.length}`, 'codex', null, { mint: true, size: 14 });
  strip(ctx, 464, 15);
}

// ---- v4.1 DUEL FIELD: two facing fields, original layout principles only ----
// King familiar row (top) / inheritance row = Inheritance Queue (middle) /
// your familiar row (bottom), full-body duelists locked in their flank
// columns, LIFE bars top+bottom, phase track centre, hand fan along the foot.
// Queue cards are landscape tiles (full name, keyword, both face numbers big)
// — never a portrait card squeezed sideways. All art procedural.
function fitSize(ctx, str, maxW, start, min) {
  let s = start;
  ctx.font = `900 ${s}px "Arial Narrow","Noto Sans Condensed",sans-serif`;
  while (s > min && ctx.measureText(str).width > maxW) {
    s -= 0.5; ctx.font = `900 ${s}px "Arial Narrow","Noto Sans Condensed",sans-serif`;
  }
  return s;
}
function lifeBar(ctx, x, y, w, h, label, hp, max, colA, colB) {
  plate(ctx, x, y, w, h, '#101044', colA);
  const bx = x + 112, bw = w - 120;
  ctx.save(); rr(ctx, bx, y + 4, bw, h - 8, 6); ctx.clip();
  ctx.fillStyle = 'rgba(255,247,230,0.25)'; ctx.fillRect(bx, y + 4, bw, h - 8);
  const g = ctx.createLinearGradient(bx, y, bx + bw, y);
  g.addColorStop(0, colA); g.addColorStop(1, colB);
  ctx.fillStyle = g;
  ctx.fillRect(bx, y + 4, bw * Math.max(0, hp) / Math.max(1, max), h - 8);
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(bx, y + 4, bw, (h - 8) / 2);
  ctx.restore();
  frame(ctx, bx, y + 4, bw, h - 8, '#FFF8D9', 0.9, 1.4);
  text(ctx, label, x + 8, y + h / 2 + 0.5, 15.5, '#ffffff', 'left', 900, 0.4);
}
// Solid label plate for a field row — row titles never sit on busy art.
function rowLabel(ctx, x, y, w, label, color, right = '', rightColor = PAL.amber) {
  plate(ctx, x, y, w, 12, '#101044', color);
  text(ctx, label, x + 8, y + 6.5, 10.5, color, 'left', 900, 0.7);
  if (right) text(ctx, right, x + w - 8, y + 6.5, 10.5, rightColor, 'right', 900, 0.5);
}
// Character locked inside its flank column: 0.88 wide, slight asymmetric
// lean, hard clip so hair/scarf/cape can never spill over the field.
function flank(ctx, x, y, w, h, lean, draw, clipX = x, clipW = w) {
  ctx.save();
  ctx.beginPath(); ctx.rect(clipX, y, clipW, h); ctx.clip();
  const cx = x + w / 2, feet = y + h;
  ctx.translate(cx, feet); ctx.rotate(lean); ctx.scale(0.88, 0.97); ctx.translate(-cx, -feet);
  draw();
  ctx.restore();
}
function familiarSlot(ctx, zones, x, y, w, h, token, his) {
  ctx.save();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, his ? 'rgba(217,4,61,0.34)' : 'rgba(10,158,126,0.34)');
  g.addColorStop(1, 'rgba(29,20,70,0.55)');
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = his ? '#ff8ab5' : '#11D6C4'; ctx.lineWidth = 1.8;
  if (!token) ctx.setLineDash([5, 4]);
  rr(ctx, x, y, w, h, 8); ctx.stroke(); ctx.restore();
  if (!token) {
    text(ctx, '◇ EMPTY', x + w / 2, y + h / 2 + 0.5, 10.5, 'rgba(255,247,230,0.9)', 'center', 900, 1);
    return;
  }
  const f = formById(token.formId);
  drawMotif(ctx, f.motif, x + 3, y + 1, w - 6, h - 15, f.court, f.artSeed);
  drawFamiliar(ctx, f.court, x + w - 11, y + 10, 7.5);
  plate(ctx, x + 3, y + h - 14, w - 6, 13, '#FFF8D9', courtOf(f.court).color);
  const nmParts = f.name.toUpperCase().split(' ');
  const nm = nmParts[0] + (['II', 'III'].includes(nmParts[nmParts.length - 1]) ? ' ' + nmParts[nmParts.length - 1] : '');
  const ns = fitSize(ctx, nm, w - 34, 10.5, 7);
  text(ctx, nm, x + w / 2 - 6, y + h - 7.5, ns, PAL.darkText, 'center', 900, 0.1);
  ctx.fillStyle = his ? '#E92345' : '#00B989';
  ctx.beginPath(); ctx.arc(x + w - 10, y + h - 7.5, 8.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#101044'; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, his ? `−${f.king}` : `${f.you}`, x + w - 10, y + h - 7.5, 10.5, '#ffffff', 'center', 900, 0);
  zones.push({ x, y, w, h, action: 'inspect', data: token.uid, label: f.name });
}
// Forecast card (v5): big name band, motif + keyword, countdown, and the two
// face badges — red HIS (what he plays back) vs green YOURS (what you dealt).
function queueTile(ctx, zones, x, y, w, h, card, i, selected) {
  const f = formById(card.formId);
  const court = courtOf(f.court);
  const hot = f.king >= 5 && f.keyword !== 'Poisoned' && f.keyword !== 'Sealed';
  ctx.save();
  if (hot) {
    ctx.shadowColor = PAL.red; ctx.shadowBlur = 14;
    ctx.fillStyle = 'rgba(233,35,69,0.55)'; rr(ctx, x - 3, y - 3, w + 6, h + 6, 11); ctx.fill();
    ctx.shadowBlur = 0;
  }
  const bg = ctx.createLinearGradient(x, y, x, y + h);
  bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.55, PAL.cream); bg.addColorStop(1, '#ffe9a8');
  ctx.fillStyle = bg; rr(ctx, x, y, w, h, 9); ctx.fill();
  ctx.restore();
  ctx.save(); rr(ctx, x, y, w, h, 9); ctx.clip();
  const ng = ctx.createLinearGradient(x, y, x + w, y);
  ng.addColorStop(0, PAL.navy); ng.addColorStop(0.6, PAL.royal); ng.addColorStop(1, PAL.navy);
  ctx.fillStyle = ng; ctx.fillRect(x, y, w, 19);
  ctx.fillStyle = court.color; ctx.fillRect(x, y + 19, w, 3);
  const nameStr = f.name.toUpperCase();
  text(ctx, nameStr, x + w / 2, y + 10, fitSize(ctx, nameStr, w - 14, 14, 9), '#ffffff', 'center', 900, 0.1);
  drawMotif(ctx, f.motif, x + 1, y + 22, 38, 26, f.court, f.artSeed);
  drawFamiliar(ctx, f.court, x + 31, y + 29, 7);
  text(ctx, `${court.name} ${'I'.repeat(f.rank + 1)}`, x + 20, y + 57, 8, PAL.darkText, 'center', 900, 0.2);
  const kw = f.keyword.toUpperCase();
  text(ctx, kw, x + 42, y + 32, fitSize(ctx, kw, w - 46, 15.5, 10.5), court.color, 'left', 900, 0.2);
  const tag = i === 0 ? 'NEXT · NOW' : i === 1 ? 'THEN · IN 2T' : `#${i + 1} · IN ${i + 1}T`;
  const faceNote = f.keyword === 'Sealed' ? 'IT FIZZLES' : f.keyword === 'Poisoned' ? 'WOUNDS HIM' : tag;
  text(ctx, faceNote, x + 42, y + 48, fitSize(ctx, faceNote, w - 46, 12, 9),
    hot ? PAL.red : PAL.darkText, 'left', 900, 0.2);
  // bottom face strip: HIS red | YOURS green, tours countdown on yours side
  const by = y + h - 22;
  const hg2 = ctx.createLinearGradient(x, by, x, y + h);
  hg2.addColorStop(0, PAL.hotpink); hg2.addColorStop(1, PAL.red);
  ctx.fillStyle = hg2; ctx.fillRect(x, by, w / 2, 22);
  const yg = ctx.createLinearGradient(x, by, x, y + h);
  yg.addColorStop(0, PAL.turquoise); yg.addColorStop(1, PAL.green);
  ctx.fillStyle = yg; ctx.fillRect(x + w / 2, by, w / 2, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(x, by, w, 7);
  const hisStr = f.keyword === 'Sealed' ? 'FIZZLE' : `−${f.king}`;
  text(ctx, f.keyword === 'Poisoned' ? 'HIM' : 'HIS', x + w / 4, by + 5.5, 7.5, PAL.cream, 'center', 900, 0.8);
  text(ctx, hisStr, x + w / 4, by + 15, f.keyword === 'Sealed' ? 13.5 : 17.5, '#ffffff', 'center', 900, 0);
  text(ctx, 'YOURS', x + w * 0.75, by + 5.5, 7.5, '#eafff8', 'center', 900, 0.8);
  text(ctx, `${f.you}`, x + w * 0.75, by + 15, 17.5, '#ffffff', 'center', 900, 0);
  ctx.restore();
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.6; rr(ctx, x, y, w, h, 9); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.2; rr(ctx, x + 2.5, y + 2.5, w - 5, h - 5, 7); ctx.stroke();
  if (selected) { ctx.strokeStyle = PAL.gold; ctx.lineWidth = 3.4; rr(ctx, x - 3, y - 3, w + 6, h + 6, 11); ctx.stroke(); }
  zones.push({ x, y, w, h, action: 'inspect', data: card.uid, label: f.name });
}
function renderDuel(ctx, state, zones) {
  // v5 FULL BOARD (reference proportions at 768x480): navy strip + hot-pink
  // headline, full-body hero/King in 124px flanks, 520px board centre
  // (KING bar, familiar rows, 5 forecast cards, turn strip, ticker,
  // PLAN/INSPECT, YOU bar), DUEL LOG | angled hand | ECHO STACK + END TURN.
  const king = KINGS[state.kingIndex];
  const comp = composition(state);
  boardPanel(ctx, 124, 46, 520, 330);
  flank(ctx, 0, 46, 124, 300, 0.02, () => drawHeroFull(ctx, -12, 46, 124, 300, { seed: 7 }), 0, 144);
  flank(ctx, 644, 46, 124, 300, -0.02, () =>
    drawKingFull(ctx, 644, 46, 124, 300, { seed: 50 + state.kingIndex * 13, boss: king.boss }), 624, 144);
  plate(ctx, 6, 349, 112, 22, PAL.green, PAL.cream);
  text(ctx, 'YOU · HERO', 62, 360.5, 13.5, '#ffffff', 'center', 900, 1);
  plate(ctx, 650, 349, 112, 22, PAL.red, PAL.cream);
  text(ctx, `KING ${state.kingIndex + 1}/9${king.boss ? ' ★' : ''}`, 706, 360.5, 13.5, '#ffffff', 'center', 900, 1);
  if (state.lastDamage) {
    if (state.lastDamage.target === 'king') targetingLine(ctx, 300, 150, 648, 130, PAL.turquoise, 168);
    else targetingLine(ctx, 648, 130, 120, 156, PAL.hotpink, 176);
  }
  lifeBar(ctx, 132, 50, 318, 21, `KING ${Math.max(0, state.kingHp)}/${state.kingMaxHp}`,
    state.kingHp, state.kingMaxHp, PAL.red, PAL.hotpink);
  if (state.flash) {
    plate(ctx, 458, 50, 178, 36, PAL.red, PAL.cream);
    const ft = state.flash.text;
    text(ctx, ft, 547, 61.5, fitSize(ctx, ft, 164, 14, 9.5), '#ffffff', 'center', 900, 0.1);
    text(ctx, 'YOUR OWN SPELL, RETURNED', 547, 76, 10.5, PAL.cream, 'center', 900, 0.8);
  } else if (state.claim) {
    const contra = state.claim.contradiction;
    plate(ctx, 458, 50, 178, 36, contra ? PAL.cream : '#e6fdff', contra ? PAL.red : PAL.green);
    ctx.fillStyle = contra ? PAL.cream : '#e6fdff';
    ctx.beginPath(); ctx.moveTo(632, 58); ctx.lineTo(660, 52); ctx.lineTo(634, 74); ctx.closePath(); ctx.fill();
    const claimStr = `KING: “${state.claim.text.replace(/^KING CLAIMS( NEXT)?: /, '')}”`;
    text(ctx, claimStr, 547, 61.5, fitSize(ctx, claimStr, 164, 13.5, 9.5), PAL.darkText, 'center', 900, 0.1);
    text(ctx, contra ? '⚠ LIE — INVERT IT! LABEL IS TRUE' : 'TRUE — LABEL AGREES',
      547, 76, 10, contra ? PAL.red : PAL.green, 'center', 900, 0.3);
  }
  const cellX = (i) => 132 + i * 72.6, cellW = 68;
  rowLabel(ctx, 132, 74, 318, 'KING FAMILIAR ROW — YOUR SPENT SPELLS', '#ff8ab5');
  plate(ctx, cellX(0), 90, cellW, 38, PAL.cream, PAL.royal);
  drawSigilCard(ctx, cellX(0) + 4, 94, 20, 30, PAL.cyan, '', 'tide');
  text(ctx, `DECK ${state.deck.length}`, cellX(0) + 46, 102, 13.5, PAL.royal, 'center', 900, 0.3);
  text(ctx, `OPEN /${comp.total}`, cellX(0) + 46, 116, 9, PAL.darkText, 'center', 900, 0.3);
  for (let i = 0; i < 5; i++)
    familiarSlot(ctx, zones, cellX(i + 1), 90, cellW, 38, state.fieldKing[i], true);
  // crown discard shares the row's last cell, under the claim bubble
  plate(ctx, cellX(6) - 4, 90, cellW + 4, 38, PAL.midnight, PAL.gold);
  text(ctx, 'CROWN DISCARD', cellX(6) + 32, 98.5, fitSize(ctx, 'CROWN DISCARD', 66, 9.5, 7.5), PAL.gold, 'center', 900, 0.2);
  drawCrownPile(ctx, cellX(6) + 16, 116, 11, state.discard.length);
  text(ctx, `${state.discard.length}`, cellX(6) + 50, 117, 19, '#ffffff', 'center', 900, 0);
  zones.push({ x: cellX(6) - 4, y: 90, w: cellW + 4, h: 38, action: 'log-toggle', data: null, label: 'Crown discard — duel log' });
  rowLabel(ctx, 132, 131, 504, 'INHERITANCE ROW — HE INHERITS FROM THE LEFT', PAL.gold,
    comp.threats ? `⚠ ${comp.threats} CAST-BACK ≥5` : 'NO HEAVY CAST-BACK',
    comp.threats ? '#ff8ab5' : PAL.turquoise);
  const qx = 132, qy = 147, qw = 96, qh = 76, qgap = 6;
  for (let i = 0; i < 5; i++) {
    const x = qx + i * (qw + qgap);
    const card = state.queue[i];
    if (!card) {
      ctx.save(); ctx.fillStyle = 'rgba(255,248,217,0.16)'; rr(ctx, x, qy, qw, qh, 9); ctx.fill();
      ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(255,248,217,0.85)'; ctx.lineWidth = 1.8;
      rr(ctx, x, qy, qw, qh, 9); ctx.stroke(); ctx.restore();
      text(ctx, '♛', x + qw / 2, qy + 28, 26, PAL.cream, 'center', 900, 0);
      text(ctx, 'HE STARVES', x + qw / 2, qy + 56, 13, PAL.cream, 'center', 900, 1);
      continue;
    }
    queueTile(ctx, zones, x, qy, qw, qh, card, i, state.selectedUid === card.uid);
    if (i < 4 && state.queue[i + 1]) {
      const same = formById(state.queue[i + 1].formId).court === formById(card.formId).court;
      text(ctx, '›', x + qw + qgap / 2, qy + 32, 16, same ? '#e0b3ff' : PAL.cream, 'center', 900, 0);
      if (same) text(ctx, '◎', x + qw + qgap / 2, qy + 48, 11, '#e0b3ff', 'center', 900, 0);
    }
  }
  // turn / action strip
  plate(ctx, 132, 227, 62, 21, PAL.navy, PAL.cyan);
  text(ctx, `TURN ${state.turn}`, 163, 238, 13.5, '#ffffff', 'center', 900, 0.6);
  for (const [ph, x, w] of [['MAIN', 198, 62], ['CAST-BACK', 522, 114]]) {
    const active = state.phase === ph;
    plate(ctx, x, 227, w, 21, active ? PAL.gold : PAL.midnight, active ? PAL.cream : PAL.cyan);
    text(ctx, ph, x + w / 2, 238, 12.5, active ? PAL.darkText : PAL.dim, 'center', 900, 0.8);
  }
  if (state.lastDamage) {
    const toKing = state.lastDamage.target === 'king';
    plate(ctx, 264, 227, 254, 21, PAL.midnight, toKing ? PAL.turquoise : PAL.red);
    text(ctx, `−${state.lastDamage.amount}`, 300, 238, 20, toKing ? PAL.turquoise : PAL.hotpink, 'center', 900, 0);
    const dl = state.lastDamage.label;
    text(ctx, dl, 330, 238, fitSize(ctx, dl, 178, 14.5, 10), '#ffffff', 'left', 900, 0.3);
  } else {
    plate(ctx, 264, 227, 254, 21, PAL.midnight, PAL.royal);
    text(ctx, king.name, 391, 238, fitSize(ctx, king.name, 240, 13.5, 10), PAL.cream, 'center', 900, 0.6);
  }
  rowLabel(ctx, 132, 251, 504, 'YOUR FAMILIAR ROW — CAST FAMILIARS', PAL.turquoise,
    `CASTS ${state.castsLeft}/3`, PAL.turquoise);
  const sealedN = state.queue.filter((c) => formById(c.formId).keyword === 'Sealed').length;
  plate(ctx, cellX(0), 267, cellW, 38, '#e6fdff', PAL.green);
  text(ctx, '▣ SEALED', cellX(0) + 34, 276, 11, PAL.green, 'center', 900, 0.5);
  text(ctx, `${sealedN} VAULT`, cellX(0) + 34, 289, 14.5, PAL.darkText, 'center', 900, 0.3);
  text(ctx, 'QUEUE ONLY', cellX(0) + 34, 300, 7.5, PAL.darkText, 'center', 900, 0.3);
  for (let i = 0; i < 5; i++)
    familiarSlot(ctx, zones, cellX(i + 1), 267, cellW, 38, state.fieldYou[i], false);
  plate(ctx, cellX(6) - 4, 267, cellW + 4, 38, PAL.midnight, PAL.gold);
  const compStr = COURTS.map((c) => `${c.name.slice(0, 2)}${comp.byCourt[c.id]}`).join(' ');
  text(ctx, compStr, cellX(6) + 32, 278, fitSize(ctx, compStr, 60, 11, 7.5), PAL.cream, 'center', 900, 0.1);
  text(ctx, `OPEN ${comp.total}/20`, cellX(6) + 32, 294, 11.5, PAL.cream, 'center', 900, 0.5);
  const nxt = state.queue[0] ? formById(state.queue[0].formId) : null;
  const then = state.queue[1] ? formById(state.queue[1].formId) : null;
  plate(ctx, 132, 308, 504, 23, PAL.midnight, PAL.red);
  const faceLabel = (f) => f.keyword === 'Sealed' ? 'IT FIZZLES' : f.keyword === 'Poisoned' ? `−${f.king} TO HIM` : `−${f.king}`;
  const nextStr = nxt ? `NEXT HE PLAYS: YOUR ${nxt.name.toUpperCase()} ${faceLabel(nxt)}` : 'NEXT HE PLAYS: NOTHING — CAST FREELY';
  const thenStr = then ? `THEN: ${then.name.toUpperCase()} ${faceLabel(then)}` : '';
  let ntSize = 16.5;
  const ntW = () => { ctx.font = `900 ${ntSize}px "Arial Narrow","Noto Sans Condensed",sans-serif`;
    return ctx.measureText(nextStr).width + (thenStr ? ctx.measureText(thenStr).width + 20 : 0); };
  while (ntSize > 11.5 && ntW() > 484) ntSize -= 0.5;
  text(ctx, nextStr, 140, 320, ntSize, '#ff8ab5', 'left', 900, 0.3);
  if (thenStr) text(ctx, thenStr, 628, 320, ntSize, PAL.gold, 'right', 900, 0.3);
  const plan = planBest(state);
  const shortName = (n) => {
    const parts = n.toUpperCase().replace('THE ', '').split(' ');
    const rank = ['II', 'III'].includes(parts[parts.length - 1]) ? ' ' + parts.pop() : '';
    const second = parts[1] ? ' ' + (parts[1].length > 5 ? parts[1].slice(0, 4) + '.' : parts[1]) : '';
    return parts[0] + second + rank;
  };
  plate(ctx, 132, 334, 248, 19, PAL.cream, PAL.green);
  const planStr = plan.seq.length
    ? `PLAN ▸ ${plan.seq.slice(0, 3).map((c) => shortName(formById(c.formId).name)).join(' → ') + (plan.seq.length > 3 ? ' →…' : '')} ${plan.score >= 0 ? '+' : ''}${plan.score.toFixed(0)}`
    : 'PLAN ▸ END TURN — LET HIM INHERIT JUNK';
  text(ctx, planStr, 256, 344, fitSize(ctx, planStr, 232, 12.5, 8.5), PAL.darkText, 'center', 900, 0.2);
  zones.push({ x: 132, y: 334, w: 248, h: 19, action: 'plan-cast', data: null, label: 'Cast the PLAN sequence' });
  const inspUid = state.hoverUid ?? state.selectedUid;
  const insp = [...state.hand, ...state.queue].find((c) => c.uid === inspUid) ?? state.hand[0];
  plate(ctx, 388, 334, 248, 19, PAL.midnight, PAL.gold);
  if (insp) {
    const f = formById(insp.formId);
    const ed = state.edicts[0];
    const edNote = ed ? (f.keyword === 'Heavy' && ed.apply === 'heavy' ? '+2 HEAVY CROWN' : ed.name.replace('EDICT: ', '')) : 'NO EDICT';
    const inspStr = `INSPECT ${f.name.toUpperCase()} ${f.keyword.toUpperCase()} ${f.you}/−${f.king} · ${edNote}`;
    text(ctx, inspStr, 512, 344, fitSize(ctx, inspStr, 232, 12, 8.5), PAL.gold, 'center', 900, 0.2);
  }
  zones.push({ x: 388, y: 334, w: 248, h: 19, action: 'inspect-cycle', data: null, label: 'Inspect next card' });
  lifeBar(ctx, 132, 356, 504, 18, `YOU ${Math.max(0, state.hp)}/${PLAYER_MAX_HP} · ●${state.coins}`,
    state.hp, PLAYER_MAX_HP, PAL.green, PAL.turquoise);
  // ---- bottom row: DUEL LOG | YOUR HAND (angled, glossy) | ECHO + END TURN
  panel(ctx, 4, 380, 164, 96);
  text(ctx, 'DUEL LOG', 12, 391, 12.5, PAL.gold, 'left', 900, 1.2);
  button(ctx, zones, 104, 384, 58, 15, `CODEX ${REGISTRY.length}`, 'codex', null, { mint: true, size: 9.5 });
  const logLines = [];
  for (const entry of state.log) {
    let line = '';
    for (const wd of entry.text.split(' ')) {
      if ((line + ' ' + wd).length > 27 && line) { logLines.push({ ln: line, kind: entry.kind }); line = wd; }
      else line = line ? line + ' ' + wd : wd;
    }
    if (line) logLines.push({ ln: line, kind: entry.kind });
    if (logLines.length) logLines[logLines.length - 1].end = true;
  }
  const logShown = logLines.slice(-6);
  if (logShown.length === 6 && logLines.length > 6 && !logLines[logLines.length - 7].end) logShown.shift();
  logShown.forEach((e, i) => {
    text(ctx, e.ln, 12, 406 + i * 12, 10, LOG_COLORS[e.kind] ?? PAL.cream, 'left', 700, 0.2);
  });
  zones.push({ x: 4, y: 400, w: 164, h: 76, action: 'log-toggle', data: null, label: 'Open duel log' });
  const n = state.hand.length;
  state.hand.forEach((card, i) => {
    const f = formById(card.formId);
    const t = n > 1 ? i / (n - 1) - 0.5 : 0;
    const cxp = 384 + t * 340, cyp = 432 - (0.5 - Math.abs(t)) * 18;
    const castable = f.keyword === 'Free' || state.castsLeft > 0;
    ctx.save(); ctx.translate(cxp, cyp); ctx.rotate(t * 0.32);
    drawCard(ctx, f, -42, -52, 84, 104, { lift: true, selected: state.selectedUid === card.uid, dim: !castable });
    if (f.keyword === 'Free') frame(ctx, -44, -54, 88, 108, PAL.gold, 1, 2.4);
    ctx.restore();
    zones.push({ x: cxp - 42, y: cyp - 52, w: 84, h: 104, action: 'cast', data: card.uid, label: f.name });
  });
  plate(ctx, 330, 364, 108, 15, PAL.midnight, PAL.cyan);
  text(ctx, 'YOUR HAND', 384, 372, 11.5, PAL.cyan, 'center', 900, 1.2);
  panel(ctx, 600, 380, 164, 96);
  text(ctx, 'ECHO STACK', 608, 391, 12.5, PAL.gold, 'left', 900, 1);
  (state.chain ?? []).slice(0, 2).forEach((c, i) => {
    text(ctx, c.text, 608, 405 + i * 13, fitSize(ctx, c.text, 148, 10.5, 7.5),
      LOG_COLORS[c.kind] ?? PAL.cream, 'left', 800, 0.1);
  });
  zones.push({ x: 600, y: 396, w: 164, h: 28, action: 'echo-inspect', data: null, label: 'Inspect echo stack' });
  const promptStr = state.phase === 'CAST-BACK' && state.castsLeft >= 3
    ? 'PROMPT: HE INHERITED — CAST'
    : state.castsLeft > 0 ? 'PROMPT: CAST OR END TURN' : 'PROMPT: END TURN';
  text(ctx, promptStr, 608, 433, fitSize(ctx, promptStr, 138, 11, 8.5), PAL.turquoise, 'left', 900, 0.3);
  if (state.toasts.length) {
    const t = state.toasts[state.toasts.length - 1];
    plate(ctx, 606, 441, 152, 15, PAL.gold, PAL.red);
    const tt = `● ${t.text.toUpperCase()}`;
    text(ctx, tt, 682, 449, fitSize(ctx, tt, 132, 11, 8), PAL.darkText, 'center', 900, 0.2);
  } else {
    text(ctx, 'KEYS 1-5 CAST · SPACE ENDS', 608, 449, 10, PAL.dim, 'left', 800, 0.4);
  }
  button(ctx, zones, 606, 458, 152, 16, 'END TURN ▸ HE INHERITS', 'end-turn', null, { hot: true, size: 11 });
  topChrome(ctx, 'YOUR DISCARD PILE WEARS A CROWN',
    `${REGISTRY.length} SPELLS · 9 KINGS · 1 SHARED DECK · 6 KEYWORDS`,
    'EVERY CARD YOU PLAY, THE KING PLAYS BACK');
  if (state.logOpen) { // expanded duel log overlay, click anywhere on it to close
    boardPanel(ctx, 184, 92, 400, 296);
    text(ctx, 'DUEL LOG — FULL RECORD', W / 2, 112, 17, PAL.gold, 'center', 900, 1);
    logLines.slice(-19).forEach((e, i) => {
      text(ctx, e.ln, 204, 134 + i * 13, 11.5, LOG_COLORS[e.kind] ?? PAL.cream, 'left', 700, 0.2);
    });
    text(ctx, 'CLICK TO CLOSE', W / 2, 376, 11, PAL.cyan, 'center', 900, 1.2);
    zones.push({ x: 184, y: 92, w: 400, h: 296, action: 'log-toggle', data: null, label: 'Close duel log' });
  }
}
