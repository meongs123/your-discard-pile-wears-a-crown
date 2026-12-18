// Renderer v4.1 (duel field): facing familiar rows + inheritance row of
// landscape queue tiles, full-body duelists locked in flank columns. No side
// inspector/log columns — they are compressed into thin strips and the right
import { PAL, text, frame, panel, plate, rr, drawBackground, drawKing, drawHero, drawKingFull, drawHeroFull, drawCard, drawSigilCard, drawMotif, drawFamiliar, drawCrownPile, targetingLine, drawPortrait, drawCatPortrait, HERO_ART } from './art.js';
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
  text(ctx, label, x + w / 2, y + h / 2 + 0.5, fitSize(ctx, label, w - 12, opts.size ?? 13, 8.5), '#ffffff', 'center', 900, 0.4);
  zones.push({ x, y, w, h, action, data, label });
}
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
function footer(ctx) {
  ctx.fillStyle = PAL.midnight; ctx.fillRect(0, 460, W, 20);
  ctx.fillStyle = PAL.gold; ctx.fillRect(0, 460, W, 2);
  for (const cx0 of [26, W - 26]) {
    ctx.save(); ctx.translate(cx0, 471); ctx.fillStyle = PAL.gold;
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.4; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-10, 6); ctx.lineTo(-10, -5); ctx.lineTo(-4, 0);
    ctx.lineTo(0, -8); ctx.lineTo(4, 0); ctx.lineTo(10, -5); ctx.lineTo(10, 6);
    ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  const ft = 'DIFFERENT HEROES · 9 UNIQUE KINGS · STRATEGIZE · INHERIT · SURVIVE';
  text(ctx, ft, W / 2, 471, fitSize(ctx, ft, W - 110, 15.5, 11), PAL.cream, 'center', 900, 1);
}
function strip(ctx) { footer(ctx); }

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
  boardPanel(ctx, 168, 46, 432, 380);
  rosterRails(ctx, zones, state);
  drawHeroFull(ctx, 33, 36, 142, 322, { variant: state.heroPick ?? 0 });
  drawKingFull(ctx, 593, 36, 142, 322, { variant: 1 });
  plate(ctx, 44, 352, 104, 20, PAL.green, PAL.cream);
  text(ctx, 'YOU · HERO', 96, 362.5, 12.5, '#ffffff', 'center', 900, 0.6);
  plate(ctx, 620, 352, 104, 20, PAL.red, PAL.cream);
  text(ctx, 'KING 2/9', 672, 362.5, 13, '#ffffff', 'center', 900, 0.8);
  text(ctx, 'YOUR DISCARD PILE', W / 2, 82, 37, PAL.cream, 'center', 900, 1.6);
  text(ctx, 'WEARS A CROWN', W / 2, 120, 37, PAL.hotpink, 'center', 900, 1.6);
  plate(ctx, 184, 140, 400, 26, PAL.cream, PAL.red);
  text(ctx, 'CAST IT NOW — HE CASTS IT BACK AT 90%', W / 2, 153.5, 15.5, PAL.darkText, 'center', 900, 0.7);
  wrap(ctx, 'One shared deck of 20. Cast up to 3 spells a turn into the Inheritance Queue — the King inherits the front card and plays YOUR spell back. Bury your strongest behind junk, seal it, or poison it.',
    176, 182, 416, 14, PAL.cream, 18, 700);
  const demo = [REGISTRY.find((f) => f.name === 'Grave Meteor II' && f.court === 'ember'),
    REGISTRY.find((f) => f.name === 'Coffin Key' && f.court === 'gilt'),
    REGISTRY.find((f) => f.name === 'Sour Vintage' && f.court === 'tide')];
  demo.forEach((f, i) => drawCard(ctx, f, 196 + i * 124, 232, 112, 112, { lift: true }));
  plate(ctx, 204, 348, 360, 22, PAL.midnight, PAL.cyan);
  text(ctx, 'GREEN BADGE = YOUR FACE · RED = HIS FACE', W / 2, 359.5, 13, PAL.cyan, 'center', 900, 0.7);
  button(ctx, zones, 176, 376, 200, 38, '▶  START THE RUN', 'start', null, { hot: true, size: 16 });
  button(ctx, zones, 392, 376, 200, 38, `CODEX · ${REGISTRY.length} FORMS`, 'codex', null, { mint: true, size: 14 });
  topChrome(ctx, 'YOUR DISCARD PILE WEARS A CROWN',
    `${REGISTRY.length} SPELLS · 9 KINGS · 1 SHARED DECK · 6 KEYWORDS`,
    'EVERY CARD YOU PLAY, THE KING PLAYS BACK');
  footer(ctx);
  text(ctx, `YOU ${PLAYER_MAX_HP} LIFE  •  FIRST KING ${KINGS[0].hp}  •  HIS LIES INVERT EXACTLY — READ THE LABEL`,
    W / 2, 446, 12, PAL.cream, 'center', 800, 1);
}

function topChrome(ctx, title, stats, headline) {
  ctx.fillStyle = PAL.midnight; ctx.fillRect(0, 0, W, 20);
  frame(ctx, 0, 0, W, 20, PAL.royal, 0.9, 1.4);
  text(ctx, title, 10, 10.5, fitSize(ctx, title, 372, 15, 10), PAL.cream, 'left', 900, 0.6);
  text(ctx, stats, W - 10, 10.5, fitSize(ctx, stats, 330, 13.5, 9.5), PAL.gold, 'right', 900, 0.5);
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
      drawKing(ctx, x + 38, y + 10, 124, 156, { variant: state.kingIndex });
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
  text(ctx, `EDICTS ACTIVE: ${state.edicts.map((e) => e.name).join('  ·  ') || 'NONE'}`, W / 2, 446, 12.5, PAL.bone, 'center', 800, 1);
}

function renderDraft(ctx, state, zones) {
  header(ctx, state, 'A KING IS BURIED — DRAFT 1 OF 3', `YOU ${state.hp} LIFE · ● ${state.coins} COIN · NEXT KING ${state.kingIndex + 1}/9`);
  drawKing(ctx, 612, 56, 140, 206, { variant: state.kingIndex });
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
    drawCard(ctx, f, x, y, 88, 102, { selected: state.codexInspect === f.id });
    zones.push({ x, y, w: 88, h: 102, action: 'inspect-form', data: f.id, label: f.name });
  });
  if (state.codexInspect) {
    const f = formById(state.codexInspect), kw = KEYWORDS[f.keyword];
    plate(ctx, 12, 374, 744, 52, PAL.cream, PAL.red);
    const head = `${f.name.toUpperCase()} · ${courtOf(f.court).name} ${'I'.repeat(f.rank + 1)} · ${f.keyword.toUpperCase()} · YOURS ${f.you} / HIS ${f.keyword === 'Sealed' ? 'FIZZLE' : '−' + f.king}`;
    text(ctx, head, 24, 390, fitSize(ctx, head, 700, 16, 11), PAL.darkText, 'left', 900, 0.3);
    text(ctx, kw.text, 24, 410, fitSize(ctx, kw.text, 700, 13.5, 10), '#4a3a8e', 'left', 800, 0.2);
    text(ctx, 'CLICK TO CLOSE', 744, 390, 10.5, PAL.red, 'right', 900, 0.8);
    zones.push({ x: 12, y: 374, w: 744, h: 52, action: 'codex-inspect-close', data: null, label: 'Close inspector' });
  }
  COURTS.forEach((c, i) => {
    const n = REGISTRY.filter((f) => f.court === c.id).length;
    plate(ctx, 12 + i * 140, 432, 132, 24, '#101044', c.color);
    text(ctx, `${c.name} × ${n}`, 78 + i * 140, 444.5, 15.5, c.glow, 'center', 900, 1.2);
  });
  button(ctx, zones, 580, 432, 176, 24, '← BACK TO TABLE', 'back', null, { mint: true, size: 13 });
  footer(ctx);
}

function auditPanel(ctx, x, y, w, h, title, color, rows, grade, bust) {
  plate(ctx, x, y, w, h, '#FFF8D9', color);
  ctx.save(); rr(ctx, x + 3, y + 47, w - 6, h - 50, 7); ctx.clip(); // patterned, not plain
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,212,42,0.16)' : 'rgba(0,232,246,0.13)';
    ctx.beginPath(); ctx.moveTo(x + i * 46 - 60, y + h); ctx.lineTo(x + i * 46 + 30, y + 44);
    ctx.lineTo(x + i * 46 + 52, y + 44); ctx.lineTo(x + i * 46 - 38, y + h); ctx.closePath(); ctx.fill();
  }
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = ['rgba(243,36,150,0.35)', 'rgba(255,212,42,0.5)', 'rgba(17,100,232,0.3)'][i % 3];
    ctx.beginPath(); ctx.arc(x + 14 + (i * 67) % (w - 28), y + 62 + (i * 41) % (h - 96), 2.4, 0, 7); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = color; ctx.fillRect(x, y, w, 44);
  text(ctx, title, x + 16, y + 22, 19, '#ffffff', 'left', 900, 0.8);
  text(ctx, grade, x + w - 40, y + 74, 56, '#E92345', 'center', 900, 0);
  text(ctx, 'GRADE', x + w - 40, y + 106, 11, PAL.darkText, 'center', 900, 2.4);
  if (bust === 'hero') drawHero(ctx, x + w - 84, y + 118, 78, 100, { variant: 0 });
  if (bust === 'king') drawKing(ctx, x + w - 84, y + 118, 78, 100, { variant: 1 });
  let yy = y + 70;
  for (const [k, v, c] of rows) {
    text(ctx, k, x + 16, yy, 14.5, '#4a3a8e', 'left', 800, 0.8);
    text(ctx, String(v), x + w - 96, yy, 21, ({ '#2fd6b5': '#00B989', '#e33b4e': '#E92345', '#e8b64c': '#b87a00' }[c] ?? c ?? PAL.darkText), 'right', 900, 0.4);
    ctx.strokeStyle = 'rgba(90,70,50,0.25)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 16, yy + 15); ctx.lineTo(x + w - 96, yy + 15); ctx.stroke();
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
  drawKingFull(ctx, 548, 56, 196, 348, { variant: state.kingIndex });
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
function rowLabel(ctx, x, y, w, label, color, right = '', rightColor = PAL.amber) {
  plate(ctx, x, y, w, 12, '#101044', color);
  const rw = right ? ctx.measureText(right).width : 0;
  text(ctx, label, x + 8, y + 6.5, fitSize(ctx, label, w - 24 - rw, 10.5, 8), color, 'left', 900, 0.3);
  if (right) text(ctx, right, x + w - 8, y + 6.5, fitSize(ctx, right, w * 0.42, 10.5, 8), rightColor, 'right', 900, 0.3);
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
  drawMotif(ctx, f.motif, x + 1, y + 22, 34, 26, f.court, f.artSeed);
  drawFamiliar(ctx, f.court, x + 28, y + 29, 7);
  const kw = f.keyword.toUpperCase();
  text(ctx, kw, x + 37, y + 31, fitSize(ctx, kw, w - 41, 15.5, 8), court.color, 'left', 900, 0);
  const tag = i === 0 ? 'NEXT · NOW' : i === 1 ? 'THEN · IN 2T' : `#${i + 1} · IN ${i + 1}T`;
  const faceNote = f.keyword === 'Sealed' ? `FIZZLE #${i + 1}·${i + 1}T` : f.keyword === 'Poisoned' ? `WOUNDS #${i + 1}·${i + 1}T` : tag;
  text(ctx, faceNote, x + 36, y + 44, fitSize(ctx, faceNote, w - 40, 11.5, 7.5),
    hot ? PAL.red : PAL.darkText, 'left', 900, 0.1);
  const by = y + h - 23;
  const hg2 = ctx.createLinearGradient(x, by, x, y + h);
  hg2.addColorStop(0, PAL.hotpink); hg2.addColorStop(1, PAL.red);
  ctx.fillStyle = hg2; ctx.fillRect(x, by, w / 2, 23);
  const yg = ctx.createLinearGradient(x, by, x, y + h);
  yg.addColorStop(0, PAL.turquoise); yg.addColorStop(1, PAL.green);
  ctx.fillStyle = yg; ctx.fillRect(x + w / 2, by, w / 2, 23);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x, by, w, 6);
  if (f.keyword === 'Sealed') {
    text(ctx, 'FIZZLE', x + w / 4, by + 12, fitSize(ctx, 'FIZZLE', w / 2 - 7, 14, 10), '#ffffff', 'center', 900, 0);
  } else {
    text(ctx, f.keyword === 'Poisoned' ? 'HIM' : 'HIS', x + w / 4, by + 5.5, 8, PAL.cream, 'center', 900, 0.8);
    text(ctx, `−${f.king}`, x + w / 4, by + 16.5, 15.5, '#ffffff', 'center', 900, 0);
  }
  text(ctx, 'YOURS', x + w * 0.75, by + 5.5, 8, '#eafff8', 'center', 900, 0.8);
  text(ctx, `${f.you}`, x + w * 0.75, by + 16.5, 15.5, '#ffffff', 'center', 900, 0);
  ctx.restore();
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.6; rr(ctx, x, y, w, h, 9); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.2; rr(ctx, x + 2.5, y + 2.5, w - 5, h - 5, 7); ctx.stroke();
  if (selected) { ctx.strokeStyle = PAL.gold; ctx.lineWidth = 3.4; rr(ctx, x - 3, y - 3, w + 6, h + 6, 11); ctx.stroke(); }
  zones.push({ x, y, w, h, action: 'inspect', data: card.uid, label: f.name });
}
function rosterRails(ctx, zones, state) {
  const pick = state.heroPick ?? 0;
  plate(ctx, 2, 46, 40, 14, PAL.navy, PAL.cyan);
  text(ctx, 'HEROES', 22, 53.5, 9.5, PAL.cyan, 'center', 900, 0.4);
  for (let i = 0; i < 7; i++) {
    const y = 62 + i * 49.5;
    drawPortrait(ctx, 2, y, 40, 47.5, 'hero', i, i === pick);
    zones.push({ x: 2, y, w: 40, h: 47.5, action: 'roster-hero', data: i, label: HERO_ART[i].name });
  }
  drawCatPortrait(ctx, 2, 62 + 7 * 49.5, 40, 47.5);
  zones.push({ x: 2, y: 62 + 7 * 49.5, w: 40, h: 47.5, action: 'roster-hero', data: 0, label: 'CAT FAMILIAR' });
  plate(ctx, 726, 46, 40, 14, PAL.navy, PAL.hotpink);
  text(ctx, 'KINGS', 746, 53.5, 9.5, '#ff8ab5', 'center', 900, 0.4);
  const others = KINGS.map((k, i) => i).filter((i) => i !== state.kingIndex);
  others.forEach((ki, j) => {
    const y = 62 + j * 49.5;
    drawPortrait(ctx, 726, y, 40, 47.5, 'king', ki, state.kingPick === ki);
    zones.push({ x: 726, y, w: 40, h: 47.5, action: 'roster-king', data: ki, label: KINGS[ki].name });
  });
}
function castBackBurst(ctx, state) {
  const toYou = state.lastDamage?.target === 'you';
  const cx = toYou ? 96 : 672, cy = 196;
  ctx.save(); ctx.translate(cx, cy);
  for (let i = 0; i < 14; i++) {
    ctx.rotate(Math.PI / 7);
    ctx.fillStyle = i % 2 ? 'rgba(255,212,42,0.85)' : (toYou ? 'rgba(229,29,67,0.8)' : 'rgba(13,203,183,0.8)');
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(84, -11); ctx.lineTo(84, 11);
    ctx.closePath(); ctx.fill();
  }
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 52);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, toYou ? '#F32496' : '#0DCBB7');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 52, 0, 7); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.1);
  plate(ctx, -52, -17, 104, 34, toYou ? PAL.red : PAL.green, PAL.cream);
  text(ctx, `−${state.lastDamage.amount}`, 0, -6, 21, '#ffffff', 'center', 900, 0);
  text(ctx, toYou ? 'CAST BACK!' : 'YOU HIT HIM', 0, 9, 10.5, PAL.cream, 'center', 900, 0.8);
  ctx.restore();
}
function renderDuel(ctx, state, zones) {
  const king = KINGS[state.kingIndex];
  const comp = composition(state);
  const pick = state.heroPick ?? 0;
  boardPanel(ctx, 168, 46, 432, 328);
  rosterRails(ctx, zones, state);
  drawHeroFull(ctx, 33, 36, 142, 322, { variant: pick });
  drawKingFull(ctx, 593, 36, 142, 322, { variant: state.kingIndex });
  plate(ctx, 44, 352, 104, 20, PAL.green, PAL.cream);
  const heroLabel = `YOU · ${HERO_ART[pick].name}`;
  text(ctx, heroLabel, 96, 362.5, fitSize(ctx, heroLabel, 96, 12.5, 9), '#ffffff', 'center', 900, 0.4);
  plate(ctx, 620, 352, 104, 20, PAL.red, PAL.cream);
  text(ctx, `KING ${state.kingIndex + 1}/9${king.boss ? ' ★' : ''}`, 672, 362.5, 13, '#ffffff', 'center', 900, 0.8);
  if (state.lastDamage) {
    if (state.lastDamage.target === 'king') targetingLine(ctx, 300, 150, 640, 130, PAL.turquoise, 168);
    else targetingLine(ctx, 640, 130, 110, 170, PAL.hotpink, 150);
    if (state.flash || state.lastDamage.target === 'you') castBackBurst(ctx, state);
  }
  lifeBar(ctx, 176, 50, 238, 21, `KING ${Math.max(0, state.kingHp)}/${state.kingMaxHp}`,
    state.kingHp, state.kingMaxHp, PAL.red, PAL.hotpink);
  if (state.flash) {
    plate(ctx, 420, 50, 172, 36, PAL.red, PAL.cream);
    const ft = state.flash.text;
    text(ctx, ft, 506, 61.5, fitSize(ctx, ft, 158, 14, 9.5), '#ffffff', 'center', 900, 0.1);
    text(ctx, 'YOUR OWN SPELL, RETURNED', 506, 76, 10.5, PAL.cream, 'center', 900, 0.8);
  } else if (state.claim) {
    const contra = state.claim.contradiction;
    plate(ctx, 420, 50, 172, 36, contra ? PAL.cream : '#e6fdff', contra ? PAL.red : PAL.green);
    ctx.fillStyle = contra ? PAL.cream : '#e6fdff';
    ctx.beginPath(); ctx.moveTo(588, 58); ctx.lineTo(616, 52); ctx.lineTo(590, 74); ctx.closePath(); ctx.fill();
    const claimStr = `KING: “${state.claim.text.replace(/^KING CLAIMS( NEXT)?: /, '')}”`;
    text(ctx, claimStr, 506, 61.5, fitSize(ctx, claimStr, 158, 13.5, 9.5), PAL.darkText, 'center', 900, 0.1);
    text(ctx, contra ? '⚠ LIE — INVERT IT! LABEL IS TRUE' : 'TRUE — LABEL AGREES',
      506, 76, 10, contra ? PAL.red : PAL.green, 'center', 900, 0.3);
  }
  const cellX = (i) => 176 + i * 60.17, cellW = 55;
  rowLabel(ctx, 176, 74, 238, 'KING FAMILIAR ROW — YOUR SPENT SPELLS', '#ff8ab5');
  plate(ctx, cellX(0), 90, cellW, 38, PAL.cream, PAL.royal);
  drawSigilCard(ctx, cellX(0) + 3, 94, 16, 30, PAL.cyan, '', 'tide');
  text(ctx, `DECK ${state.deck.length}`, cellX(0) + 37, 102, 12.5, PAL.royal, 'center', 900, 0.2);
  text(ctx, `OPEN /${comp.total}`, cellX(0) + 37, 116, 8, PAL.darkText, 'center', 900, 0.2);
  for (let i = 0; i < 5; i++)
    familiarSlot(ctx, zones, cellX(i + 1), 90, cellW, 38, state.fieldKing[i], true);
  plate(ctx, cellX(6), 90, cellW, 38, PAL.midnight, PAL.gold);
  text(ctx, 'CROWN', cellX(6) + 27.5, 97, 10, PAL.gold, 'center', 900, 1.2);
  text(ctx, 'DISCARD', cellX(6) + 27.5, 107, 10, PAL.gold, 'center', 900, 0.8);
  drawCrownPile(ctx, cellX(6) + 14, 120, 8.5, state.discard.length);
  text(ctx, `${state.discard.length}`, cellX(6) + 40, 120, 17, '#ffffff', 'center', 900, 0);
  zones.push({ x: cellX(6), y: 90, w: cellW, h: 38, action: 'log-toggle', data: null, label: 'Crown discard — duel log' });
  rowLabel(ctx, 176, 131, 416, 'INHERITANCE ROW — HE INHERITS FROM THE LEFT', PAL.gold,
    comp.threats ? `⚠ ${comp.threats} CAST-BACK ≥5` : 'NO HEAVY CAST-BACK',
    comp.threats ? '#ff8ab5' : PAL.turquoise);
  const qx = 176, qy = 147, qw = 79, qh = 76, qgap = 5.25;
  for (let i = 0; i < 5; i++) {
    const x = qx + i * (qw + qgap);
    const card = state.queue[i];
    if (!card) {
      ctx.save(); ctx.fillStyle = 'rgba(255,247,220,0.16)'; rr(ctx, x, qy, qw, qh, 9); ctx.fill();
      ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(255,247,220,0.85)'; ctx.lineWidth = 1.8;
      rr(ctx, x, qy, qw, qh, 9); ctx.stroke(); ctx.restore();
      text(ctx, '♛', x + qw / 2, qy + 28, 26, PAL.cream, 'center', 900, 0);
      text(ctx, 'HE STARVES', x + qw / 2, qy + 56, 13, PAL.cream, 'center', 900, 1);
      continue;
    }
    queueTile(ctx, zones, x, qy, qw, qh, card, i, state.selectedUid === card.uid);
    if (i < 4 && state.queue[i + 1]) {
      const same = formById(state.queue[i + 1].formId).court === formById(card.formId).court;
      text(ctx, '›', x + qw + qgap / 2, qy + 32, 15, same ? '#e0b3ff' : PAL.cream, 'center', 900, 0);
      if (same) text(ctx, '◎', x + qw + qgap / 2, qy + 48, 10, '#e0b3ff', 'center', 900, 0);
    }
  }
  plate(ctx, 176, 227, 52, 21, PAL.navy, PAL.cyan);
  text(ctx, `TURN ${state.turn}`, 202, 238, 12.5, '#ffffff', 'center', 900, 0.4);
  for (const [ph, x, w] of [['MAIN', 232, 52], ['CAST-BACK', 484, 108]]) {
    const active = state.phase === ph;
    plate(ctx, x, 227, w, 21, active ? PAL.gold : PAL.midnight, active ? PAL.cream : PAL.cyan);
    text(ctx, ph, x + w / 2, 238, 12.5, active ? PAL.darkText : PAL.dim, 'center', 900, 0.8);
  }
  if (state.lastDamage) {
    const toKing = state.lastDamage.target === 'king';
    plate(ctx, 288, 227, 192, 21, PAL.midnight, toKing ? PAL.turquoise : PAL.red);
    text(ctx, `−${state.lastDamage.amount}`, 314, 238, 20, toKing ? PAL.turquoise : PAL.hotpink, 'center', 900, 0);
    const dl = state.lastDamage.label;
    text(ctx, dl, 338, 238, fitSize(ctx, dl, 134, 14.5, 10), '#ffffff', 'left', 900, 0.3);
  } else {
    plate(ctx, 288, 227, 192, 21, PAL.midnight, PAL.royal);
    text(ctx, king.name, 384, 238, fitSize(ctx, king.name, 180, 13.5, 10), PAL.cream, 'center', 900, 0.6);
  }
  rowLabel(ctx, 176, 251, 416, 'YOUR FAMILIAR ROW — CAST FAMILIARS', PAL.turquoise,
    `CASTS ${state.castsLeft}/3`, PAL.turquoise);
  const sealedN = state.queue.filter((c) => formById(c.formId).keyword === 'Sealed').length;
  plate(ctx, cellX(0), 267, cellW, 38, '#e6fdff', PAL.green);
  text(ctx, '▣ SEALED', cellX(0) + 27.5, 276, 10, PAL.green, 'center', 900, 0.4);
  text(ctx, `${sealedN} VAULT`, cellX(0) + 27.5, 289, 13.5, PAL.darkText, 'center', 900, 0.2);
  text(ctx, 'QUEUE ONLY', cellX(0) + 27.5, 300, 7.5, PAL.darkText, 'center', 900, 0.2);
  for (let i = 0; i < 5; i++)
    familiarSlot(ctx, zones, cellX(i + 1), 267, cellW, 38, state.fieldYou[i], false);
  plate(ctx, cellX(6), 267, cellW, 38, PAL.midnight, PAL.gold);
  const compA = COURTS.slice(0, 2).map((c) => `${c.name.slice(0, 2)} ${comp.byCourt[c.id]}`).join(' · ');
  const compB = COURTS.slice(2).map((c) => `${c.name.slice(0, 2)} ${comp.byCourt[c.id]}`).join(' · ');
  text(ctx, compA, cellX(6) + 27.5, 276, fitSize(ctx, compA, 50, 11, 8.5), PAL.cream, 'center', 900, 0.2);
  text(ctx, compB, cellX(6) + 27.5, 288, fitSize(ctx, compB, 50, 11, 8.5), PAL.cream, 'center', 900, 0.2);
  text(ctx, `OPEN ${comp.total}/20`, cellX(6) + 27.5, 300, fitSize(ctx, `OPEN ${comp.total}/20`, 50, 10.5, 8.5), PAL.gold, 'center', 900, 0.2);
  const nxt = state.queue[0] ? formById(state.queue[0].formId) : null;
  const then = state.queue[1] ? formById(state.queue[1].formId) : null;
  plate(ctx, 176, 308, 416, 23, PAL.midnight, PAL.red);
  const faceLabel = (f) => f.keyword === 'Sealed' ? 'IT FIZZLES' : f.keyword === 'Poisoned' ? `−${f.king} TO HIM` : `−${f.king}`;
  const nextStr = nxt ? `NEXT #1 HE PLAYS: ${nxt.name.toUpperCase()} ${faceLabel(nxt)}` : 'NEXT HE PLAYS: NOTHING — CAST FREELY';
  const thenStr = then ? `THEN #2: ${then.name.toUpperCase()} ${faceLabel(then)}` : '';
  let ntSize = 18;
  const ntW = () => { ctx.font = `900 ${ntSize}px "Arial Narrow","Noto Sans Condensed",sans-serif`;
    return ctx.measureText(nextStr).width + (thenStr ? ctx.measureText(thenStr).width + 18 : 0); };
  while (ntSize > 11 && ntW() > 398) ntSize -= 0.5;
  text(ctx, nextStr, 184, 320, ntSize, '#ff8ab5', 'left', 900, 0.3);
  if (thenStr) text(ctx, thenStr, 584, 320, ntSize, PAL.gold, 'right', 900, 0.3);
  const plan = planBest(state);
  const shortName = (n) => {
    const parts = n.toUpperCase().replace('THE ', '').split(' ');
    const rank = ['II', 'III'].includes(parts[parts.length - 1]) ? ' ' + parts.pop() : '';
    return parts[0] + rank;
  };
  plate(ctx, 176, 334, 188, 19, PAL.cream, PAL.green);
  const planStr = plan.seq.length
    ? `PLAN ▸ ${plan.seq.slice(0, 3).map((c) => shortName(formById(c.formId).name)).join(' → ') + (plan.seq.length > 3 ? ' →…' : '')} ${plan.score >= 0 ? '+' : ''}${plan.score.toFixed(0)}`
    : 'PLAN ▸ END TURN — LET HIM INHERIT JUNK';
  text(ctx, planStr, 270, 344, fitSize(ctx, planStr, 176, 12.5, 9), PAL.darkText, 'center', 900, 0.1);
  zones.push({ x: 176, y: 334, w: 188, h: 19, action: 'plan-cast', data: null, label: 'Cast the PLAN sequence' });
  plate(ctx, 368, 334, 224, 19, PAL.midnight, PAL.gold);
  let inspStr;
  if (state.kingPick != null) {
    const k = KINGS[state.kingPick];
    inspStr = `KING ${state.kingPick + 1}/9 ${k.name} · ${k.hp} HP · LIES ${Math.round(k.lie * 100)}%`;
  } else {
    const inspUid = state.hoverUid ?? state.selectedUid;
    const pools = [['QUEUE', state.queue], ['HAND', state.hand],
      ['YOUR FAM', state.fieldYou ?? []], ['HIS FAM', state.fieldKing ?? []]];
    let found = null;
    for (const [where, pool] of pools) {
      const idx = pool.findIndex((c) => c && c.uid === inspUid);
      if (idx >= 0) { found = { card: pool[idx], where: where === 'QUEUE' ? `Q#${idx + 1}` : where }; break; }
    }
    const insp = found?.card ?? state.hand[0];
    if (insp) {
      const f = formById(insp.formId);
      const ed = state.edicts[0];
      const edNote = ed ? (f.keyword === 'Heavy' && ed.apply === 'heavy' ? '+2 HEAVY' : ed.name.replace('EDICT: ', '')) : 'NO EDICT';
      inspStr = `INSPECT ${f.name.toUpperCase()} ${f.keyword.toUpperCase()} ${f.you}/−${f.king} ${edNote}`;
    }
  }
  if (inspStr) text(ctx, inspStr, 480, 344, fitSize(ctx, inspStr, 212, 12.5, 9.5), PAL.gold, 'center', 900, 0.1);
  zones.push({ x: 368, y: 334, w: 224, h: 19, action: 'inspect-cycle', data: null, label: 'Inspect next card' });
  lifeBar(ctx, 176, 356, 416, 18, `YOU ${Math.max(0, state.hp)}/${PLAYER_MAX_HP} · ●${state.coins}`,
    state.hp, PLAYER_MAX_HP, PAL.green, PAL.turquoise);
  panel(ctx, 46, 378, 154, 80);
  text(ctx, 'DUEL LOG', 54, 389, 12, PAL.gold, 'left', 900, 1);
  const logLines = [];
  for (const entry of state.log) {
    let line = '';
    ctx.font = '700 9.5px "Arial Narrow","Noto Sans Condensed",sans-serif';
    for (const wd of entry.text.split(' ')) {
      if (ctx.measureText(line + ' ' + wd).width > 126 && line) { logLines.push({ ln: line, kind: entry.kind }); line = wd; }
      else line = line ? line + ' ' + wd : wd;
    }
    if (line) logLines.push({ ln: line, kind: entry.kind });
    if (logLines.length) logLines[logLines.length - 1].end = true;
  }
  const logGroups = [[]];
  for (const e of logLines) { logGroups[logGroups.length - 1].push(e); if (e.end) logGroups.push([]); }
  let logShown = [];
  for (let gi = logGroups.length - 1; gi >= 0; gi--) {
    const g = logGroups[gi];
    if (g.length && logShown.length + g.length <= 5) logShown = [...g, ...logShown];
    else if (g.length) break;
  }
  logShown.forEach((e, i) => {
    text(ctx, e.ln, 54, 405 + i * 11.5, 9.5, LOG_COLORS[e.kind] ?? PAL.cream, 'left', 700, 0.1);
  });
  zones.push({ x: 46, y: 398, w: 154, h: 60, action: 'log-toggle', data: null, label: 'Open duel log' });
  button(ctx, zones, 126, 381, 68, 17, `CODEX ${REGISTRY.length}`, 'codex', null, { mint: true, size: 10.5 });
  const n = state.hand.length;
  state.hand.forEach((card, i) => {
    const f = formById(card.formId);
    const t = n > 1 ? i / (n - 1) - 0.5 : 0;
    const cxp = 384 + t * 302, cyp = 420 - (0.5 - Math.abs(t)) * 10;
    const castable = f.keyword === 'Free' || state.castsLeft > 0;
    ctx.save(); ctx.translate(cxp, cyp); ctx.rotate(t * 0.1);
    drawCard(ctx, f, -35, -42, 70, 84, { lift: true, selected: state.selectedUid === card.uid, dim: !castable });
    if (f.keyword === 'Free') frame(ctx, -38, -44, 76, 88, PAL.gold, 1, 2.4);
    ctx.restore();
    zones.push({ x: cxp - 36, y: cyp - 42, w: 72, h: 84, action: 'cast', data: card.uid, label: f.name });
  });
  plate(ctx, 340, 375, 88, 15, PAL.midnight, PAL.cyan);
  text(ctx, 'YOUR HAND', 384, 383, fitSize(ctx, 'YOUR HAND', 80, 11.5, 9.5), PAL.cyan, 'center', 900, 0.6);
  panel(ctx, 568, 378, 154, 80);
  text(ctx, 'ECHO STACK', 576, 389, 12, PAL.gold, 'left', 900, 1);
  (state.chain ?? []).slice(0, 2).forEach((c, i) => {
    text(ctx, c.text, 576, 403 + i * 12, fitSize(ctx, c.text, 138, 10.5, 7.5),
      LOG_COLORS[c.kind] ?? PAL.cream, 'left', 800, 0.1);
  });
  zones.push({ x: 568, y: 395, w: 154, h: 26, action: 'echo-inspect', data: null, label: 'Inspect echo stack' });
  if (state.toasts.length) {
    const t = state.toasts[state.toasts.length - 1];
    plate(ctx, 574, 421, 142, 14, PAL.gold, PAL.red);
    const tt = `● ${t.text.toUpperCase()}`;
    text(ctx, tt, 645, 428.5, fitSize(ctx, tt, 128, 10.5, 7.5), PAL.darkText, 'center', 900, 0.2);
  } else {
    const promptStr = state.phase === 'CAST-BACK' && state.castsLeft >= 3
      ? 'PROMPT: HE INHERITED — CAST'
      : state.castsLeft > 0 ? 'PROMPT: CAST OR END TURN' : 'PROMPT: END TURN';
    text(ctx, promptStr, 576, 428, fitSize(ctx, promptStr, 138, 11, 8.5), PAL.turquoise, 'left', 900, 0.3);
  }
  button(ctx, zones, 574, 438, 142, 18, 'END TURN ▸ HE INHERITS', 'end-turn', null, { hot: true, size: 12.5 });
  topChrome(ctx, 'YOUR DISCARD PILE WEARS A CROWN',
    `${REGISTRY.length} SPELLS · 9 KINGS · 1 SHARED DECK · 6 KEYWORDS`,
    'EVERY CARD YOU PLAY, THE KING PLAYS BACK');
  footer(ctx);
  if (state.logOpen) {
    boardPanel(ctx, 184, 92, 400, 296);
    text(ctx, 'DUEL LOG — FULL RECORD', W / 2, 112, 17, PAL.gold, 'center', 900, 1);
    logLines.slice(-19).forEach((e, i) => {
      text(ctx, e.ln, 204, 134 + i * 13, 11.5, LOG_COLORS[e.kind] ?? PAL.cream, 'left', 700, 0.2);
    });
    text(ctx, 'CLICK TO CLOSE', W / 2, 376, 11, PAL.cyan, 'center', 900, 1.2);
    zones.push({ x: 184, y: 92, w: 400, h: 296, action: 'log-toggle', data: null, label: 'Close duel log' });
  }
}
