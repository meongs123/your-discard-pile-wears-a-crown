// Renderer v4 (duel field): facing monster zones + queue spell/trap row, full-body
// duelists flanking. The duel table owns the whole frame (>=70% main panel). No side
// inspector/log columns — they are compressed into thin strips and the right
// rail under the King. Proof labels (hook, queue countdown, NEXT/THEN, PLAN)
// are sized to read at 300px thumbnail. Every claim label stays pinned.
import { PAL, text, frame, panel, plate, rr, drawBackground, drawKing, drawHero, drawKingFull, drawHeroFull, drawCard, drawSigilCard, drawMotif, drawFamiliar, drawCrownPile, targetingLine } from './art.js';
import { REGISTRY, KINGS, COURTS, KEYWORDS, formById, courtOf } from './data.js';
import { composition, planBest, gradeRun, PLAYER_MAX_HP } from './sim.js';

export const W = 768, H = 480;
const LOG_COLORS = { bone: PAL.bone, mint: '#7df0d4', crimson: '#ffc2d4', amber: PAL.amber, violet: '#e0b3ff' };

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
  ctx.shadowColor = 'rgba(30,8,18,0.55)'; ctx.shadowBlur = 7; ctx.shadowOffsetY = 3;
  ctx.fillStyle = opts.hot ? '#d9043d' : opts.mint ? '#0a9e7e' : 'rgba(36,24,92,0.96)';
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  frame(ctx, x, y, w, h, opts.hot ? '#ffd7dc' : opts.mint ? '#b8fff0' : PAL.amber, 1, 1.8);
  text(ctx, label, x + w / 2, y + h / 2 + 0.5, opts.size ?? 13, '#fff6da', 'center', 900, 1);
  zones.push({ x, y, w, h, action, data, label });
}
// Giant content-number strip, readable at thumbnail.
function strip(ctx, y = 466, size = 17) {
  plate(ctx, 84, y - 13, 600, 26, '#1d1446', PAL.amber);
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
  drawKingFull(ctx, 586, 36, 172, 400, { seed: 41, boss: true });
  drawHeroFull(ctx, 448, 150, 132, 292, { seed: 7 });
  panel(ctx, 14, 24, 478, 122);
  text(ctx, 'YOUR DISCARD PILE', 32, 58, 43, PAL.bone, 'left', 900, 2);
  text(ctx, 'WEARS A CROWN', 32, 100, 43, '#ff2e78', 'left', 900, 2);
  text(ctx, 'EVERY CARD YOU PLAY, THE KING PLAYS BACK.', 32, 130, 18, '#7df0d4', 'left', 900, 1);
  panel(ctx, 14, 154, 386, 70);
  wrap(ctx, 'One shared deck. Cast up to 3 spells a turn into the Inheritance Queue — the King casts the front card back at 90% strength. Bury your strongest spell behind junk, seal it, poison it, or he wears it.',
    28, 168, 358, 14.5, PAL.bone, 18.5, 700);
  const demo = [REGISTRY.find((f) => f.name === 'Grave Meteor II' && f.court === 'ember'),
    REGISTRY.find((f) => f.name === 'Coffin Key' && f.court === 'gilt'),
    REGISTRY.find((f) => f.name === 'Sour Vintage' && f.court === 'tide')];
  demo.forEach((f, i) => drawCard(ctx, f, 24 + i * 108, 232, 98, 132, { lift: true }));
  plate(ctx, 28, 374, 330, 24, '#fff7e6', PAL.crimson);
  text(ctx, 'YOUR FACE (MINT)  vs  HIS FACE (CRIMSON)', 193, 386, 14.5, PAL.darkText, 'center', 900, 1);
  button(ctx, zones, 28, 404, 216, 38, '▶  START THE RUN', 'start', null, { hot: true, size: 16 });
  button(ctx, zones, 256, 404, 200, 38, `CODEX · ${REGISTRY.length} FORMS`, 'codex', null, { mint: true, size: 14 });
  text(ctx, `YOU ${PLAYER_MAX_HP} LIFE  •  FIRST KING ${KINGS[0].hp}  •  9 KINGS  •  HIS LIES INVERT EXACTLY`,
    28, 450, 12.5, PAL.bone, 'left', 800, 1.1);
  strip(ctx, 470, 14);
}

function header(ctx, state, title, sub) {
  panel(ctx, 0, 0, W, 44, 'rgba(27,20,70,0.96)');
  text(ctx, title, 14, 22, 21, PAL.bone, 'left', 900, 1.6);
  text(ctx, sub, W - 14, 22, 14.5, PAL.amber, 'right', 900, 1.4);
}

function renderPacks(ctx, state, zones) {
  header(ctx, state, 'OPEN THE PACKS — BUILD HIS DECK', `PACK ${5 - state.packsLeft}/4 · DECK ${state.deck.length}/20 · ● ${state.coins} COIN`);
  plate(ctx, 104, 50, 560, 26, '#fff7e6', '#0a9e7e');
  text(ctx, 'KEEP 3 OF 5. EVERY SPELL YOU KEEP, A KING WILL CAST BACK AT YOU.', W / 2, 63, 15, PAL.darkText, 'center', 900, 0.8);
  state.packPicks.forEach((card, i) => {
    const f = formById(card.formId);
    const x = 56 + i * 136, y = 86;
    if (f.rank === 2) { ctx.save(); ctx.shadowColor = PAL.amber; ctx.shadowBlur = 24; ctx.fillStyle = 'rgba(240,184,74,0.4)'; ctx.fillRect(x, y, 120, 164); ctx.restore(); }
    drawCard(ctx, f, x, y, 120, 164, { lift: true, selected: state.selectedUid === card.uid });
    plate(ctx, x + 14, y + 170, 92, 20, f.rank === 2 ? '#f0b84a' : '#fff7e6', PAL.crimson);
    text(ctx, f.rank === 2 ? '★ RANK III' : f.rank === 1 ? 'RANK II' : 'RANK I', x + 60, y + 180, 13, PAL.darkText, 'center', 900, 1.2);
    zones.push({ x, y, w: 120, h: 164, action: 'pack-pick', data: card.uid, label: f.name });
  });
  panel(ctx, 56, 292, 656, 92);
  text(ctx, 'DRAFT-THEN-BUILD: A SMALL SHARED DECK (20) STAYS CONSISTENT — AND EVERY CARD IN IT IS A FUTURE THREAT.',
    76, 314, 14, PAL.bone, 'left', 900, 0.5);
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
  plate(ctx, 94, 50, 580, 26, '#fff7e6', '#0a9e7e');
  text(ctx, 'HIS FACE IS HIDDEN. HIS REWARD COURT IS NOT. REVEAL HIM FOR 3 COIN — OR GAMBLE.', W / 2, 63, 14.5, PAL.darkText, 'center', 900, 0.8);
  state.nodes.forEach((node, i) => {
    const x = 66 + i * 224, y = 86;
    const rewardCourt = courtOf(node.reward);
    const color = rewardCourt ? rewardCourt.glow : node.reward === 'edict' ? PAL.amber : '#7df0d4';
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
  plate(ctx, 596, 268, 164, 40, '#1d1446', PAL.crimson);
  text(ctx, KINGS[state.kingIndex]?.name ?? '', 678, 282, 12, '#ff6b9d', 'center', 900, 0.4);
  text(ctx, 'WAITS FOR YOU', 678, 298, 11, PAL.dim, 'center', 800, 1.6);
  state.draftChoices.forEach((card, i) => {
    const f = formById(card.formId);
    const x = 48 + i * 184, y = 66;
    drawCard(ctx, f, x, y, 152, 208, { lift: true });
    zones.push({ x, y, w: 152, h: 208, action: 'draft-pick', data: card.uid, label: f.name });
    plate(ctx, x + 26, y + 216, 100, 20, '#fff7e6', '#0a9e7e');
    text(ctx, 'CLICK TO DRAFT', x + 76, y + 226, 12, PAL.darkText, 'center', 900, 1.2);
  });
  panel(ctx, 48, 322, 540, 84);
  text(ctx, 'OR THIN THE DECK: REMOVE YOUR WEAKEST SPELL FOREVER — ONE LESS THREAT TO INHERIT.',
    66, 344, 13.5, PAL.bone, 'left', 900, 0.5);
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
  plate(ctx, 12, 80, 380, 24, '#fff7e6', PAL.crimson);
  text(ctx, `SHOWING 24 OF ${filtered.length} MATCHING · ${REGISTRY.length} TOTAL`, 202, 92, 14.5, PAL.darkText, 'center', 900, 1);
  plate(ctx, 404, 80, 352, 24, '#1d1446', '#0a9e7e');
  text(ctx, 'MINT DISC = YOUR FACE · CRIMSON = HIS', 580, 92, 14.5, '#7df0d4', 'center', 900, 1);
  shown.forEach((f, i) => {
    const x = 12 + (i % 8) * 94, y = 110 + Math.floor(i / 8) * 108;
    drawCard(ctx, f, x, y, 88, 102, {});
    zones.push({ x, y, w: 88, h: 102, action: 'inspect-form', data: f.id, label: f.name });
  });
  // court counts, big, under the grid
  COURTS.forEach((c, i) => {
    const n = REGISTRY.filter((f) => f.court === c.id).length;
    plate(ctx, 12 + i * 140, 438, 132, 26, '#1d1446', c.color);
    text(ctx, `${c.name} × ${n}`, 78 + i * 140, 451, 15.5, c.glow, 'center', 900, 1.2);
  });
  button(ctx, zones, 580, 438, 176, 26, '← BACK TO TABLE', 'back', null, { mint: true, size: 13 });
}

function auditPanel(ctx, x, y, w, h, title, color, rows, grade, bust) {
  // bright bone panel, dark text, huge numbers — no dark void, no overlap
  plate(ctx, x, y, w, h, '#fff7e6', color);
  ctx.fillStyle = color; ctx.fillRect(x, y, w, 44);
  text(ctx, title, x + 16, y + 22, 19, '#ffffff', 'left', 900, 0.8);
  text(ctx, grade, x + w - 40, y + 74, 56, '#d9043d', 'center', 900, 0);
  text(ctx, 'GRADE', x + w - 40, y + 106, 11, PAL.darkText, 'center', 900, 2.4);
  if (bust === 'hero') drawHero(ctx, x + w - 74, y + 122, 68, 88, { noArm: true });
  if (bust === 'king') drawKing(ctx, x + w - 74, y + 122, 68, 88, { noArm: true });
  let yy = y + 70;
  for (const [k, v, c] of rows) {
    text(ctx, k, x + 16, yy, 14.5, '#4a3a8e', 'left', 800, 0.8);
    text(ctx, String(v), x + w - 92, yy, 21, ({ '#2fd6b5': '#0a8a6e', '#e33b4e': '#d9043d', '#e8b64c': '#b87a00' }[c] ?? c ?? PAL.darkText), 'right', 900, 0.4);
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
    auditPanel(ctx, 12, 52, 366, 352, 'VICTORY — CROWN BURIED', '#0a9e7e', win.rows, win.grade, 'hero');
    auditPanel(ctx, 390, 52, 366, 352, 'DEATH — HE WORE IT WELL', '#d9043d', loss.rows, loss.grade, 'king');
    plate(ctx, 84, 410, 600, 26, '#1d1446', PAL.amber);
    text(ctx, 'WHAT YOU DEALT — AND WHAT YOUR OWN CARDS DEALT BACK TO YOU', W / 2, 423, 15.5, PAL.amber, 'center', 900, 1);
    strip(ctx, 452, 16);
    return;
  }
  const win = state.result === 'win';
  header(ctx, state, win ? 'VICTORY — THE CROWN IS BURIED' : 'DEATH — YOUR PILE WEARS THE CROWN', `SEED ${state.seed}`);
  drawKing(ctx, 548, 60, 196, 300, { seed: 41, boss: true });
  auditPanel(ctx, 24, 60, 500, 336, win ? '9 KINGS BURIED' : `FELL TO KING ${state.kingIndex + 1} OF 9`,
    win ? '#0a9e7e' : '#d9043d', [
      ['SPELL POWER DEALT', state.stats.dealt, '#0a9e7e'],
      ['YOUR CARDS CAST BACK AT YOU', state.stats.ownCastBack, '#d9043d'],
      ['DAMAGE FROM YOUR OWN SPELLS', state.stats.ownDamageTaken, '#d9043d'],
      ['SPELLS BURIED BEHIND JUNK', state.stats.buried, '#a86a14'],
      ['HIS LIES READ + INVERTED', state.stats.liesRead, '#a86a14'],
      ['LIFE REMAINING', `${Math.max(0, state.hp)}/${PLAYER_MAX_HP}`, PAL.darkText],
      ...(win ? [] : [['CAUSE OF DEATH', 'YOUR OWN PILE', '#d9043d']]),
    ], g.grade);
  button(ctx, zones, 24, 408, 230, 38, '▶  NEW RUN', 'restart', null, { hot: true, size: 15 });
  button(ctx, zones, 268, 408, 210, 38, `CODEX · ${REGISTRY.length}`, 'codex', null, { mint: true, size: 14 });
  strip(ctx, 464, 15);
}

// ---- v4 DUEL FIELD: two facing fields, original layout principles only ----
// King monster zone (top) / spell-trap row = Inheritance Queue (middle) /
// your monster zone (bottom), full-body duelists flanking, LP bars top+bottom,
// phase pills centre, hand fan curved along the foot. All art procedural.
function lpBar(ctx, x, y, w, label, hp, max, colA, colB) {
  plate(ctx, x, y, w, 20, '#1d1446', colA);
  const bw = w - 196;
  ctx.save(); rr(ctx, x + 188, y + 4, bw, 12, 6); ctx.clip();
  ctx.fillStyle = 'rgba(255,247,230,0.25)'; ctx.fillRect(x + 188, y + 4, bw, 12);
  const g = ctx.createLinearGradient(x + 188, y, x + 188 + bw, y);
  g.addColorStop(0, colA); g.addColorStop(1, colB);
  ctx.fillStyle = g;
  ctx.fillRect(x + 188, y + 4, bw * Math.max(0, hp) / Math.max(1, max), 12);
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(x + 188, y + 4, bw, 5);
  ctx.restore();
  frame(ctx, x + 188, y + 4, bw, 12, '#fff7e6', 0.9, 1.4);
  text(ctx, label, x + 8, y + 10.5, 15.5, '#ffffff', 'left', 900, 0.6);
}
function monsterSlot(ctx, zones, x, y, w, h, token, his) {
  ctx.save();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, his ? 'rgba(217,4,61,0.34)' : 'rgba(10,158,126,0.34)');
  g.addColorStop(1, 'rgba(29,20,70,0.55)');
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = his ? '#ff8ab5' : '#7df0d4'; ctx.lineWidth = 1.8;
  if (!token) ctx.setLineDash([5, 4]);
  rr(ctx, x, y, w, h, 9); ctx.stroke(); ctx.restore();
  if (!token) {
    text(ctx, '◇', x + w / 2, y + h / 2 - 6, 20, 'rgba(255,247,230,0.75)', 'center', 900, 0);
    text(ctx, 'EMPTY', x + w / 2, y + h - 9, 9.5, 'rgba(255,247,230,0.85)', 'center', 900, 1.2);
    return;
  }
  const f = formById(token.formId);
  drawMotif(ctx, f.motif, x + 4, y + 2, w - 8, h - 20, f.court, f.artSeed);
  drawFamiliar(ctx, f.court, x + w - 15, y + h - 24, 11);
  plate(ctx, x + 3, y + h - 16, w - 6, 13, '#fff7e6', courtOf(f.court).color);
  let ns = 10.5; const nmParts = f.name.toUpperCase().split(' '); const nm = nmParts[0] + (['II','III'].includes(nmParts[nmParts.length-1]) ? ' '+nmParts[nmParts.length-1] : '');
  ctx.font = `900 ${ns}px "Arial Narrow","Noto Sans Condensed",sans-serif`;
  while (ns > 7 && ctx.measureText(nm).width > w - 34) { ns -= 0.5; ctx.font = `900 ${ns}px "Arial Narrow","Noto Sans Condensed",sans-serif`; }
  text(ctx, nm, x + w / 2 - 6, y + h - 9.5, ns, PAL.darkText, 'center', 900, 0.2);
  ctx.fillStyle = his ? '#d9043d' : '#0a9e7e';
  ctx.beginPath(); ctx.arc(x + w - 10, y + h - 9.5, 8.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#191238'; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, his ? `−${f.king}` : `${f.you}`, x + w - 10, y + h - 9.5, 10.5, '#ffffff', 'center', 900, 0);
  zones.push({ x, y, w, h, action: 'inspect', data: token.uid, label: f.name });
}
function renderDuel(ctx, state, zones) {
  const king = KINGS[state.kingIndex];
  const comp = composition(state);
  // title + hook
  panel(ctx, 0, 0, W, 22, 'rgba(27,20,70,0.97)');
  text(ctx, 'YOUR DISCARD PILE WEARS A CROWN', 10, 11.5, 16.5, PAL.bone, 'left', 900, 1.2);
  text(ctx, `${REGISTRY.length} SPELLS · 9 KINGS · 1 SHARED DECK · 6 KEYWORDS`, W - 10, 11.5, 14.5, PAL.amber, 'right', 900, 1);
  const hg = ctx.createLinearGradient(0, 22, W, 48);
  hg.addColorStop(0, '#d9043d'); hg.addColorStop(0.55, '#ff2e78'); hg.addColorStop(1, '#ff7a1f');
  ctx.fillStyle = hg; ctx.fillRect(0, 22, W, 26);
  frame(ctx, 0, 22, W, 26, '#ffd7dc', 0.9, 1.6);
  text(ctx, 'EVERY CARD YOU PLAY, THE KING PLAYS BACK', W / 2, 35.5, 24, '#ffffff', 'center', 900, 1.3);

  // field mat (centre) — smooth gradient arena floor with zone glow
  const mg = ctx.createLinearGradient(110, 50, 658, 362);
  mg.addColorStop(0, 'rgba(36,20,99,0.88)'); mg.addColorStop(0.5, 'rgba(59,31,158,0.82)');
  mg.addColorStop(1, 'rgba(20,60,110,0.88)');
  ctx.save(); ctx.shadowColor = 'rgba(16,8,48,0.6)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
  ctx.fillStyle = mg; rr(ctx, 110, 50, 548, 312, 14); ctx.fill(); ctx.restore();
  frame(ctx, 110, 50, 548, 312, PAL.amber, 0.95, 2.2);
  frame(ctx, 114, 54, 540, 304, '#8ff5ff', 0.35, 1.2);

  // FULL-BODY duelists flanking the field, big and bright
  drawHeroFull(ctx, 0, 50, 108, 312, { seed: 7 });
  drawKingFull(ctx, 660, 50, 108, 312, { seed: 50 + state.kingIndex * 13, boss: king.boss });
  plate(ctx, 8, 340, 92, 20, '#0a9e7e', '#b8fff0');
  text(ctx, 'YOU · HERO', 54, 350.5, 13, '#ffffff', 'center', 900, 1);
  plate(ctx, 668, 340, 92, 20, '#d9043d', '#ffd7dc');
  text(ctx, `KING ${state.kingIndex + 1}/9${king.boss ? ' ★' : ''}`, 714, 350.5, 13, '#ffffff', 'center', 900, 1);

  // King LP bar (top) + persistent lie bubble by his head
  lpBar(ctx, 116, 54, 398, `KING LP ${Math.max(0, state.kingHp)}/${state.kingMaxHp}`, state.kingHp, state.kingMaxHp, '#ff2e4d', '#ff7a1f');
  if (state.flash) {
    plate(ctx, 500, 54, 200, 40, '#d9043d', '#ffd7dc');
    const ft = state.flash.text;
    let fs = 15; ctx.font = `900 ${fs}px "Arial Narrow","Noto Sans Condensed",sans-serif`;
    while (fs > 9 && ctx.measureText(ft).width > 172) { fs -= 0.5; ctx.font = `900 ${fs}px "Arial Narrow","Noto Sans Condensed",sans-serif`; }
    text(ctx, ft, 600, 68, fs, '#ffffff', 'center', 900, 0.3);
    text(ctx, 'YOUR OWN SPELL, RETURNED', 600, 86, 11, '#ffd7dc', 'center', 900, 1);
  } else if (state.claim) {
    const contra = state.claim.contradiction;
    plate(ctx, 500, 54, 200, 40, contra ? '#fff7e6' : '#e6fdff', contra ? '#d9043d' : '#0a9e7e');
    ctx.fillStyle = contra ? '#fff7e6' : '#e6fdff';
    ctx.beginPath(); ctx.moveTo(696, 66); ctx.lineTo(728, 58); ctx.lineTo(698, 82); ctx.closePath(); ctx.fill();
    const claimStr = `💬 ${state.claim.text.replace('KING CLAIMS NEXT:', 'KING: NEXT').replace('KING CLAIMS:', 'KING:')}`;
    let cs2 = 13.5; ctx.font = `900 ${cs2}px "Arial Narrow","Noto Sans Condensed",sans-serif`;
    while (cs2 > 9.5 && ctx.measureText(claimStr).width > 170) { cs2 -= 0.5; ctx.font = `900 ${cs2}px "Arial Narrow","Noto Sans Condensed",sans-serif`; }
    text(ctx, claimStr, 600, 67, cs2, PAL.darkText, 'center', 900, 0.3);
    text(ctx, contra ? '⚠ LIE — INVERT IT! LABEL IS TRUE' : 'TRUE — LABEL AGREES',
      600, 84, 11, contra ? '#d9043d' : '#0a8a6e', 'center', 900, 0.6);
  }

  // ---- KING MONSTER ZONE (top row) + deck zone + crowned graveyard ----
  text(ctx, 'KING MONSTER ZONE — YOUR SPENT SPELLS', 204, 80, 10.5, '#ff8ab5', 'left', 900, 1);
  for (let i = 0; i < 5; i++)
    monsterSlot(ctx, zones, 204 + i * 73, 86, 68, 48, state.fieldKing[i], true);
  // deck zone (open count)
  plate(ctx, 116, 86, 82, 48, '#fff7e6', '#2547e8');
  drawSigilCard(ctx, 121, 91, 27, 38, '#00b7ff', '', 'tide');
  text(ctx, 'DECK', 174, 98, 13, PAL.darkText, 'center', 900, 1.4);
  text(ctx, `${state.deck.length}`, 174, 115, 21, '#2547e8', 'center', 900, 0);
  text(ctx, `OPEN /${comp.total}`, 174, 127, 9, PAL.darkText, 'center', 900, 0.6);
  // graveyard: crowned discard pile, big
  plate(ctx, 570, 86, 82, 48, '#2a1e5e', PAL.amber);
  drawCrownPile(ctx, 588, 115, 22, state.discard.length);
  text(ctx, 'GRAVE', 628, 100, 11, PAL.amber, 'center', 900, 0.6);
  text(ctx, `${state.discard.length}`, 628, 118, 20, '#ffffff', 'center', 900, 0);

  // ---- SPELL / TRAP ROW = INHERITANCE QUEUE (the hook, centre) ----
  text(ctx, 'SPELL / TRAP ROW = INHERITANCE QUEUE — HE INHERITS FROM THE LEFT', 130, 141, 11, PAL.amber, 'left', 900, 0.8);
  text(ctx, comp.threats ? `⚠ ${comp.threats} CAST-BACK ≥5` : 'NO HEAVY CAST-BACK', 638, 141, 11.5,
    comp.threats ? '#ff8ab5' : '#7df0d4', 'right', 900, 0.8);
  const qx = 130, qy = 146, qw = 96, qh = 62, qgap = 7;
  for (let i = 0; i < 5; i++) {
    const x = qx + i * (qw + qgap);
    const card = state.queue[i];
    if (!card) {
      ctx.save(); ctx.fillStyle = 'rgba(247,236,210,0.18)'; rr(ctx, x, qy, qw, qh, 9); ctx.fill();
      ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(255,246,218,0.85)'; ctx.lineWidth = 1.8;
      rr(ctx, x, qy, qw, qh, 9); ctx.stroke(); ctx.restore();
      text(ctx, '♛', x + qw / 2, qy + 24, 24, PAL.bone, 'center', 900, 0);
      text(ctx, 'HE STARVES', x + qw / 2, qy + 46, 12.5, PAL.bone, 'center', 900, 1);
      continue;
    }
    const f = formById(card.formId);
    const hot = f.king >= 5 && f.keyword !== 'Poisoned' && f.keyword !== 'Sealed';
    if (hot) {
      ctx.save(); ctx.shadowColor = PAL.crimson; ctx.shadowBlur = 16;
      ctx.fillStyle = 'rgba(227,59,78,0.55)'; rr(ctx, x - 3, qy - 3, qw + 6, qh + 6, 11); ctx.fill(); ctx.restore();
    }
    drawCard(ctx, f, x, qy, qw, qh, { selected: state.selectedUid === card.uid });
    const tag = i === 0 ? 'NEXT' : i === 1 ? 'THEN' : `#${i + 1}`;
    const face = f.keyword === 'Sealed' ? 'FIZZLES' : f.keyword === 'Poisoned' ? `−${f.king} TO HIM` : `· IN ${i + 1}T −${f.king}`;
    plate(ctx, x - 2, qy + qh - 15, qw + 4, 17, hot ? '#d9043d' : '#fff7e6', hot ? '#ffd7dc' : courtOf(f.court).color);
    text(ctx, `${tag} ${face}`, x + qw / 2, qy + qh - 6.5, 13.5, hot ? '#ffffff' : PAL.darkText, 'center', 900, 0.3);
    zones.push({ x, y: qy, w: qw, h: qh, action: 'inspect', data: card.uid, label: f.name });
    if (i < 4 && state.queue[i + 1]) {
      const same = formById(state.queue[i + 1].formId).court === f.court;
      text(ctx, '›', x + qw + qgap / 2, qy + qh / 2 - 8, 18, same ? '#e0b3ff' : PAL.bone, 'center', 900, 0);
      if (same) text(ctx, 'ECHO', x + qw + qgap / 2, qy + qh + 7, 8.5, '#e0b3ff', 'center', 900, 0.4);
    }
  }

  // ---- phase indicator (centre) + turn counter ----
  const phases = ['DRAW', 'MAIN', 'CAST-BACK', 'END'];
  text(ctx, `TURN ${state.turn}`, 130, 221, 15, PAL.bone, 'left', 900, 1);
  phases.forEach((ph, i) => {
    const x = 212 + i * 92, active = state.phase === ph;
    plate(ctx, x, 212, 86, 18, active ? '#ffc21f' : 'rgba(29,20,70,0.9)', active ? '#fff7e6' : '#8ff5ff');
    text(ctx, ph, x + 43, 221.5, 13, active ? PAL.darkText : PAL.dim, 'center', 900, 1);
  });
  text(ctx, `CASTS ${state.castsLeft}/3`, 638, 221, 14, '#7df0d4', 'right', 900, 0.8);

  // ---- YOUR MONSTER ZONE (bottom row) + sealed vault + open composition ----
  text(ctx, 'YOUR MONSTER ZONE — CAST FAMILIARS', 204, 238, 10.5, '#7df0d4', 'left', 900, 1);
  for (let i = 0; i < 5; i++)
    monsterSlot(ctx, zones, 204 + i * 73, 244, 68, 48, state.fieldYou[i], false);
  const sealedN = [...state.queue, ...state.discard, ...state.hand]
    .filter((c) => formById(c.formId).keyword === 'Sealed').length;
  plate(ctx, 116, 244, 82, 48, '#e6fdff', '#0a9e7e');
  text(ctx, '▣ SEALED', 157, 256, 12.5, '#0a8a6e', 'center', 900, 0.8);
  text(ctx, `${sealedN} VAULT`, 157, 274, 16, PAL.darkText, 'center', 900, 0.6);
  text(ctx, 'HE CAN’T CAST', 157, 287, 9, PAL.darkText, 'center', 900, 0.6);
  plate(ctx, 570, 244, 82, 48, '#1d1446', PAL.amber);
  COURTS.forEach((c, i) => {
    text(ctx, `${c.name.slice(0, 2)} ${comp.byCourt[c.id]}`, 582 + (i % 2) * 40, 256 + Math.floor(i / 2) * 16,
      12, c.glow, 'left', 900, 0.4);
  });
  text(ctx, `OPEN ${comp.total}/20`, 611, 287, 10, PAL.bone, 'center', 900, 0.6);

  // ---- NEXT / THEN strip, huge ----
  const nxt = state.queue[0] ? formById(state.queue[0].formId) : null;
  const then = state.queue[1] ? formById(state.queue[1].formId) : null;
  plate(ctx, 116, 296, 536, 24, '#1d1446', PAL.crimson);
  const faceLabel = (f) => f.keyword === 'Sealed' ? 'IT FIZZLES' : f.keyword === 'Poisoned' ? `−${f.king} TO HIM` : `−${f.king}`;
  const nextStr = nxt ? `NEXT HE PLAYS: YOUR ${nxt.name.toUpperCase()} ${faceLabel(nxt)}` : 'NEXT HE PLAYS: NOTHING — CAST FREELY';
  const thenStr = then ? `THEN: ${then.name.toUpperCase()} ${faceLabel(then)}` : '';
  let ntSize = 17;
  const ntW = () => { ctx.font = `900 ${ntSize}px "Arial Narrow","Noto Sans Condensed",sans-serif`;
    return ctx.measureText(nextStr).width + (thenStr ? ctx.measureText(thenStr).width + 22 : 0); };
  while (ntSize > 12 && ntW() > 516) ntSize -= 0.5;
  text(ctx, nextStr, 124, 308.5, ntSize, '#ff8ab5', 'left', 900, 0.3);
  if (thenStr) text(ctx, thenStr, 644, 308.5, ntSize, PAL.amber, 'right', 900, 0.3);

  // ---- PLAN strip + inspector with edict attribution ----
  const plan = planBest(state);
  const shortName = (n) => {
    const parts = n.toUpperCase().replace('THE ', '').split(' ');
    const rank = ['II', 'III'].includes(parts[parts.length - 1]) ? ' ' + parts.pop() : '';
    const second = parts[1] ? ' ' + (parts[1].length > 5 ? parts[1].slice(0, 4) + '.' : parts[1]) : '';
    return parts[0] + second + rank;
  };
  plate(ctx, 116, 322, 264, 18, '#fff7e6', '#0a9e7e');
  const planStr = plan.seq.length
    ? `PLAN ▸ ${plan.seq.slice(0, 3).map((c) => shortName(formById(c.formId).name)).join(' → ') + (plan.seq.length > 3 ? ' →…' : '')} ${plan.score >= 0 ? '+' : ''}${plan.score.toFixed(0)}`
    : 'PLAN ▸ END TURN — LET HIM INHERIT JUNK';
  let ps = 12.5; ctx.font = `900 ${ps}px "Arial Narrow","Noto Sans Condensed",sans-serif`;
  while (ps > 8.5 && ctx.measureText(planStr).width > 216) { ps -= 0.5; ctx.font = `900 ${ps}px "Arial Narrow","Noto Sans Condensed",sans-serif`; }
  text(ctx, planStr, 248, 331.5, ps, PAL.darkText, 'center', 900, 0.3);
  const inspUid = state.hoverUid ?? state.selectedUid;
  const insp = [...state.hand, ...state.queue].find((c) => c.uid === inspUid) ?? state.hand[0];
  plate(ctx, 388, 322, 264, 18, '#1d1446', PAL.amber);
  if (insp) {
    const f = formById(insp.formId);
    const ed = state.edicts[0];
    const edNote = ed ? (f.keyword === 'Heavy' && ed.apply === 'heavy' ? '+2 HEAVY CROWN' : ed.name.replace('EDICT: ', '')) : 'NO EDICT';
    const inspStr = `INSPECT ${f.name.toUpperCase()} ${f.keyword.toUpperCase()} ${f.you}/−${f.king} · ${edNote}`;
    let is2 = 12; ctx.font = `900 ${is2}px "Arial Narrow","Noto Sans Condensed",sans-serif`;
    while (is2 > 8.5 && ctx.measureText(inspStr).width > 228) { is2 -= 0.5; ctx.font = `900 ${is2}px "Arial Narrow","Noto Sans Condensed",sans-serif`; }
    text(ctx, inspStr, 520, 331.5, is2, PAL.amber, 'center', 900, 0.3);
  }
  // your LP bar (bottom of the field)
  lpBar(ctx, 116, 342, 536, `YOUR LP ${Math.max(0, state.hp)}/${PLAYER_MAX_HP} · ● ${state.coins} COIN`,
    state.hp, PLAYER_MAX_HP, '#0a9e7e', '#17e6c8');

  // targeting line + giant damage number
  if (state.lastDamage) {
    const toKing = state.lastDamage.target === 'king';
    if (toKing) targetingLine(ctx, 384, 150, 668, 132, '#17e6c8');
    else targetingLine(ctx, 668, 132, 100, 150, PAL.crimsonHot);
    const dx = toKing ? 714 : 54;
    text(ctx, `−${state.lastDamage.amount}`, dx, 168, 46, toKing ? '#7df0d4' : '#ff2e4d', 'center', 900, 0);
    plate(ctx, dx - 48, 192, 96, 16, '#1d1446', toKing ? '#17e6c8' : PAL.crimson);
    text(ctx, state.lastDamage.label, dx, 200.5, 10.5, '#ffffff', 'center', 900, 0.4);
  }

  // ---- bottom row: duel log (coloured) | hand fan | chain + buttons ----
  panel(ctx, 4, 366, 156, 110);
  text(ctx, 'DUEL LOG', 12, 377, 12, PAL.amber, 'left', 900, 1.4);
  const logLines = [];
  for (const entry of state.log) {
    let line = '';
    for (const wd of entry.text.split(' ')) {
      if ((line + ' ' + wd).length > 26 && line) { logLines.push({ ln: line, kind: entry.kind }); line = wd; }
      else line = line ? line + ' ' + wd : wd;
    }
    if (line) logLines.push({ ln: line, kind: entry.kind });
  }
  logLines.slice(-7).forEach((e, i) => {
    text(ctx, e.ln, 12, 390 + i * 12.5, 10, LOG_COLORS[e.kind] ?? PAL.bone, 'left', 700, 0.2);
  });
  // hand fan, curved
  const n = state.hand.length;
  state.hand.forEach((card, i) => {
    const f = formById(card.formId);
    const t = n > 1 ? i / (n - 1) - 0.5 : 0;
    const cxp = 384 + t * 316, cyp = 426 - (0.5 - Math.abs(t)) * 20;
    const castable = f.keyword === 'Free' || state.castsLeft > 0;
    ctx.save(); ctx.translate(cxp, cyp); ctx.rotate(t * 0.34);
    drawCard(ctx, f, -38, -50, 76, 100, { lift: true, selected: state.selectedUid === card.uid, dim: !castable });
    if (f.keyword === 'Free') frame(ctx, -40, -52, 80, 104, PAL.amber, 1, 2.4);
    ctx.restore();
    zones.push({ x: cxp - 38, y: cyp - 50, w: 76, h: 100, action: 'cast', data: card.uid, label: f.name });
  });
  plate(ctx, 462, 363, 140, 15, '#1d1446', '#17e6c8');
  text(ctx, 'YOUR HAND — CLICK TO CAST', 532, 371, 10.5, '#7df0d4', 'center', 900, 0.6);

  panel(ctx, 608, 366, 156, 110);
  text(ctx, 'CHAIN / RESOLVE', 616, 377, 12, PAL.amber, 'left', 900, 1);
  (state.chain ?? []).slice(0, 2).forEach((c, i) => {
    let cs = 10.5; ctx.font = `800 ${cs}px "Arial Narrow","Noto Sans Condensed",sans-serif`;
    while (cs > 7.5 && ctx.measureText(c.text).width > 126) { cs -= 0.5; ctx.font = `800 ${cs}px "Arial Narrow","Noto Sans Condensed",sans-serif`; }
    text(ctx, c.text, 616, 391 + i * 13, cs, LOG_COLORS[c.kind] ?? PAL.bone, 'left', 800, 0.2);
  });
  text(ctx, 'PROMPT:', 616, 421, 10.5, PAL.dim, 'left', 900, 0.8);
  [['ALWAYS', 'always'], ['SOME', 'sometimes'], ['NEVER', 'never']].forEach(([lab, val], i) => {
    button(ctx, zones, 662 + i * 33, 413, 31, 16, lab, 'chain', val,
      { mint: state.chainPrompt === val, size: 9 });
  });
  if (state.toasts.length) {
    const t = state.toasts[state.toasts.length - 1];
    plate(ctx, 614, 431, 144, 16, '#f0b84a', PAL.crimson);
    let ts = 11.5; const tt = `● ${t.text.toUpperCase()}`;
    ctx.font = `900 ${ts}px "Arial Narrow","Noto Sans Condensed",sans-serif`;
    while (ts > 8 && ctx.measureText(tt).width > 122) { ts -= 0.5; ctx.font = `900 ${ts}px "Arial Narrow","Noto Sans Condensed",sans-serif`; }
    text(ctx, tt, 686, 439.5, ts, PAL.darkText, 'center', 900, 0.3);
  }
  button(ctx, zones, 614, 450, 144, 21, 'END TURN ▸ HE INHERITS', 'end-turn', null, { hot: true, size: 11.5 });
}
