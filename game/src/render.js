// Renderer v4.1 (duel field): facing familiar rows + inheritance row of
// landscape queue tiles, full-body duelists locked in flank columns. No side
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
  plate(ctx, x, y, w, h, '#1d1446', colA);
  const bx = x + 112, bw = w - 120;
  ctx.save(); rr(ctx, bx, y + 4, bw, h - 8, 6); ctx.clip();
  ctx.fillStyle = 'rgba(255,247,230,0.25)'; ctx.fillRect(bx, y + 4, bw, h - 8);
  const g = ctx.createLinearGradient(bx, y, bx + bw, y);
  g.addColorStop(0, colA); g.addColorStop(1, colB);
  ctx.fillStyle = g;
  ctx.fillRect(bx, y + 4, bw * Math.max(0, hp) / Math.max(1, max), h - 8);
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(bx, y + 4, bw, (h - 8) / 2);
  ctx.restore();
  frame(ctx, bx, y + 4, bw, h - 8, '#fff7e6', 0.9, 1.4);
  text(ctx, label, x + 8, y + h / 2 + 0.5, 15.5, '#ffffff', 'left', 900, 0.4);
}
// Solid label plate for a field row — row titles never sit on busy art.
function rowLabel(ctx, x, y, w, label, color, right = '', rightColor = PAL.amber) {
  plate(ctx, x, y, w, 12, '#1d1446', color);
  text(ctx, label, x + 8, y + 6.5, 10.5, color, 'left', 900, 0.7);
  if (right) text(ctx, right, x + w - 8, y + 6.5, 10.5, rightColor, 'right', 900, 0.5);
}
// Character locked inside its flank column: 0.88 wide, slight asymmetric
// lean, hard clip so hair/scarf/cape can never spill over the field.
function flank(ctx, x, y, w, h, lean, draw) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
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
  ctx.strokeStyle = his ? '#ff8ab5' : '#7df0d4'; ctx.lineWidth = 1.8;
  if (!token) ctx.setLineDash([5, 4]);
  rr(ctx, x, y, w, h, 8); ctx.stroke(); ctx.restore();
  if (!token) {
    text(ctx, '◇ EMPTY', x + w / 2, y + h / 2 + 0.5, 10.5, 'rgba(255,247,230,0.9)', 'center', 900, 1);
    return;
  }
  const f = formById(token.formId);
  drawMotif(ctx, f.motif, x + 3, y + 1, w - 6, h - 15, f.court, f.artSeed);
  drawFamiliar(ctx, f.court, x + w - 11, y + 10, 7.5);
  plate(ctx, x + 3, y + h - 14, w - 6, 13, '#fff7e6', courtOf(f.court).color);
  const nmParts = f.name.toUpperCase().split(' ');
  const nm = nmParts[0] + (['II', 'III'].includes(nmParts[nmParts.length - 1]) ? ' ' + nmParts[nmParts.length - 1] : '');
  const ns = fitSize(ctx, nm, w - 34, 10.5, 7);
  text(ctx, nm, x + w / 2 - 6, y + h - 7.5, ns, PAL.darkText, 'center', 900, 0.1);
  ctx.fillStyle = his ? '#d9043d' : '#0a9e7e';
  ctx.beginPath(); ctx.arc(x + w - 10, y + h - 7.5, 8.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#191238'; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, his ? `−${f.king}` : `${f.you}`, x + w - 10, y + h - 7.5, 10.5, '#ffffff', 'center', 900, 0);
  zones.push({ x, y, w, h, action: 'inspect', data: token.uid, label: f.name });
}
// Landscape queue tile: full name, keyword, countdown, small motif, and both
// face numbers big enough to read at a 300px thumbnail.
function queueTile(ctx, zones, x, y, w, h, card, i, selected) {
  const f = formById(card.formId);
  const court = courtOf(f.court);
  const hot = f.king >= 5 && f.keyword !== 'Poisoned' && f.keyword !== 'Sealed';
  ctx.save();
  if (hot) {
    ctx.shadowColor = PAL.crimson; ctx.shadowBlur = 15;
    ctx.fillStyle = 'rgba(227,59,78,0.6)'; rr(ctx, x - 3, y - 3, w + 6, h + 6, 11); ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.fillStyle = '#fff7e6'; rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.restore();
  ctx.save(); rr(ctx, x, y, w, h, 8); ctx.clip();
  const ng = ctx.createLinearGradient(x, y, x + w, y);
  ng.addColorStop(0, '#241463'); ng.addColorStop(0.6, '#3d1f9e'); ng.addColorStop(1, '#241463');
  ctx.fillStyle = ng; ctx.fillRect(x, y, w, 17);
  ctx.fillStyle = court.color; ctx.fillRect(x, y + 17, w, 2.5);
  const nameStr = f.name.toUpperCase();
  text(ctx, nameStr, x + w / 2, y + 9, fitSize(ctx, nameStr, w - 8, 13.5, 9.5), '#ffffff', 'center', 900, 0.1);
  drawMotif(ctx, f.motif, x + 1, y + 19, 35, 24, f.court, f.artSeed);
  text(ctx, `${court.name} ${'I'.repeat(f.rank + 1)}`, x + 18.5, y + 44.5, 7.5, PAL.darkText, 'center', 900, 0.2);
  const kw = f.keyword.toUpperCase();
  text(ctx, kw, x + 40, y + 27.5, fitSize(ctx, kw, w - 44, 14.5, 10), court.color, 'left', 900, 0.2);
  const tag = i === 0 ? 'NEXT · NOW' : i === 1 ? 'THEN · IN 2T' : `#${i + 1} · IN ${i + 1}T`;
  const faceNote = f.keyword === 'Sealed' ? 'IT FIZZLES' : f.keyword === 'Poisoned' ? 'WOUNDS HIM' : tag;
  text(ctx, faceNote, x + 40, y + 41, fitSize(ctx, faceNote, w - 44, 11.5, 9),
    hot ? '#d9043d' : PAL.darkText, 'left', 900, 0.2);
  ctx.fillStyle = '#d9043d'; ctx.fillRect(x, y + h - 20, w / 2, 20);
  ctx.fillStyle = '#0a9e7e'; ctx.fillRect(x + w / 2, y + h - 20, w / 2, 20);
  const hisStr = f.keyword === 'Sealed' ? 'FIZZLE' : `−${f.king}`;
  text(ctx, hisStr, x + w / 4 + (f.keyword === 'Sealed' ? 0 : 7), y + h - 9.5, f.keyword === 'Sealed' ? 14.5 : 20, '#ffffff', 'center', 900, 0);
  if (f.keyword !== 'Sealed')
    text(ctx, f.keyword === 'Poisoned' ? 'HIM' : 'HIS', x + 3, y + h - 15.5, 7.5, '#ffd7dc', 'left', 900, 0.4);
  text(ctx, `${f.you}`, x + w * 0.75 - 7, y + h - 9.5, 20, '#ffffff', 'center', 900, 0);
  text(ctx, 'YOURS', x + w - 4, y + h - 16, 7.5, '#b8fff0', 'right', 900, 0.6);
  ctx.restore();
  ctx.strokeStyle = '#191238'; ctx.lineWidth = 2.4; rr(ctx, x, y, w, h, 8); ctx.stroke();
  if (selected) { ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3.2; rr(ctx, x - 3, y - 3, w + 6, h + 6, 10); ctx.stroke(); }
  zones.push({ x, y, w, h, action: 'inspect', data: card.uid, label: f.name });
}
function renderDuel(ctx, state, zones) {
  const king = KINGS[state.kingIndex];
  const comp = composition(state);
  panel(ctx, 0, 0, W, 22, 'rgba(27,20,70,0.97)');
  text(ctx, 'YOUR DISCARD PILE WEARS A CROWN', 10, 11.5, 16.5, PAL.bone, 'left', 900, 1.2);
  text(ctx, `${REGISTRY.length} SPELLS · 9 KINGS · 1 SHARED DECK · 6 KEYWORDS`, W - 10, 11.5, 14.5, PAL.amber, 'right', 900, 1);
  const hg = ctx.createLinearGradient(0, 22, W, 48);
  hg.addColorStop(0, '#d9043d'); hg.addColorStop(0.55, '#ff2e78'); hg.addColorStop(1, '#ff7a1f');
  ctx.fillStyle = hg; ctx.fillRect(0, 22, W, 26);
  frame(ctx, 0, 22, W, 26, '#ffd7dc', 0.9, 1.6);
  text(ctx, 'EVERY CARD YOU PLAY, THE KING PLAYS BACK', W / 2, 35.5, 24, '#ffffff', 'center', 900, 1.3);
  const mg = ctx.createLinearGradient(110, 50, 658, 362);
  mg.addColorStop(0, 'rgba(36,20,99,0.88)'); mg.addColorStop(0.5, 'rgba(59,31,158,0.82)');
  mg.addColorStop(1, 'rgba(20,60,110,0.88)');
  ctx.save(); ctx.shadowColor = 'rgba(16,8,48,0.6)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
  ctx.fillStyle = mg; rr(ctx, 110, 50, 548, 312, 14); ctx.fill(); ctx.restore();
  frame(ctx, 110, 50, 548, 312, PAL.amber, 0.95, 2.2);
  frame(ctx, 114, 54, 540, 304, '#8ff5ff', 0.35, 1.2);
  flank(ctx, 0, 50, 108, 312, 0.028, () => drawHeroFull(ctx, 0, 50, 108, 312, { seed: 7 }));
  flank(ctx, 660, 50, 108, 312, -0.028, () =>
    drawKingFull(ctx, 660, 50, 108, 312, { seed: 50 + state.kingIndex * 13, boss: king.boss }));
  plate(ctx, 8, 340, 92, 20, '#0a9e7e', '#b8fff0');
  text(ctx, 'YOU · HERO', 54, 350.5, 13, '#ffffff', 'center', 900, 1);
  plate(ctx, 668, 340, 92, 20, '#d9043d', '#ffd7dc');
  text(ctx, `KING ${state.kingIndex + 1}/9${king.boss ? ' ★' : ''}`, 714, 350.5, 13, '#ffffff', 'center', 900, 1);
  // Targeting arc FIRST, routed under the lie bubble — text plates stay on top.
  if (state.lastDamage) {
    if (state.lastDamage.target === 'king') targetingLine(ctx, 276, 146, 656, 124, '#17e6c8', 162);
    else targetingLine(ctx, 656, 124, 112, 152, PAL.crimsonHot, 170);
  }
  lifeBar(ctx, 116, 54, 356, 20, `KING ${Math.max(0, state.kingHp)}/${state.kingMaxHp}`,
    state.kingHp, state.kingMaxHp, '#ff2e4d', '#ff7a1f');
  if (state.flash) {
    plate(ctx, 480, 54, 200, 34, '#d9043d', '#ffd7dc');
    const ft = state.flash.text;
    text(ctx, ft, 580, 65.5, fitSize(ctx, ft, 186, 14.5, 9.5), '#ffffff', 'center', 900, 0.1);
    text(ctx, 'YOUR OWN SPELL, RETURNED', 580, 80, 10.5, '#ffd7dc', 'center', 900, 0.8);
  } else if (state.claim) {
    const contra = state.claim.contradiction;
    plate(ctx, 480, 54, 200, 34, contra ? '#fff7e6' : '#e6fdff', contra ? '#d9043d' : '#0a9e7e');
    ctx.fillStyle = contra ? '#fff7e6' : '#e6fdff';
    ctx.beginPath(); ctx.moveTo(676, 62); ctx.lineTo(706, 56); ctx.lineTo(678, 78); ctx.closePath(); ctx.fill();
    const claimStr = `KING: “${state.claim.text.replace(/^KING CLAIMS( NEXT)?: /, '')}”`;
    text(ctx, claimStr, 580, 65.5, fitSize(ctx, claimStr, 186, 14, 9.5), PAL.darkText, 'center', 900, 0.1);
    text(ctx, contra ? '⚠ LIE — INVERT IT! LABEL IS TRUE' : 'TRUE — LABEL AGREES',
      580, 80, 10.5, contra ? '#d9043d' : '#0a8a6e', 'center', 900, 0.4);
  }
  rowLabel(ctx, 116, 76, 356, 'KING FAMILIAR ROW — YOUR SPENT SPELLS', '#ff8ab5');
  for (let i = 0; i < 5; i++)
    familiarSlot(ctx, zones, 196 + i * 71, 90, 66, 36, state.fieldKing[i], true);
  plate(ctx, 116, 90, 74, 36, '#fff7e6', '#2547e8');
  drawSigilCard(ctx, 120, 94, 20, 28, '#00b7ff', '', 'tide');
  text(ctx, `DECK ${state.deck.length}`, 166, 103, 14.5, '#2547e8', 'center', 900, 0.4);
  text(ctx, `OPEN /${comp.total}`, 166, 117, 9.5, PAL.darkText, 'center', 900, 0.4);
  // crown discard dropped 14px so the bubble above never covers it
  plate(ctx, 552, 104, 100, 36, '#2a1e5e', PAL.amber);
  text(ctx, 'CROWN DISCARD', 602, 112.5, 10.5, PAL.amber, 'center', 900, 0.6);
  drawCrownPile(ctx, 574, 129, 12, state.discard.length);
  text(ctx, `${state.discard.length}`, 620, 130, 18, '#ffffff', 'center', 900, 0);
  rowLabel(ctx, 116, 129, 430, 'INHERITANCE ROW — HE INHERITS FROM THE LEFT', PAL.amber,
    comp.threats ? `⚠ ${comp.threats} CAST-BACK ≥5` : 'NO HEAVY CAST-BACK',
    comp.threats ? '#ff8ab5' : '#7df0d4');
  const qx = 117, qy = 150, qw = 102, qh = 68, qgap = 6;
  for (let i = 0; i < 5; i++) {
    const x = qx + i * (qw + qgap);
    const card = state.queue[i];
    if (!card) {
      ctx.save(); ctx.fillStyle = 'rgba(247,236,210,0.18)'; rr(ctx, x, qy, qw, qh, 8); ctx.fill();
      ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(255,246,218,0.85)'; ctx.lineWidth = 1.8;
      rr(ctx, x, qy, qw, qh, 8); ctx.stroke(); ctx.restore();
      text(ctx, '♛', x + qw / 2, qy + 26, 26, PAL.bone, 'center', 900, 0);
      text(ctx, 'HE STARVES', x + qw / 2, qy + 52, 13, PAL.bone, 'center', 900, 1);
      continue;
    }
    queueTile(ctx, zones, x, qy, qw, qh, card, i, state.selectedUid === card.uid);
    if (i < 4 && state.queue[i + 1]) {
      const same = formById(state.queue[i + 1].formId).court === formById(card.formId).court;
      text(ctx, '›', x + qw + qgap / 2, qy + 30, 16, same ? '#e0b3ff' : PAL.bone, 'center', 900, 0);
      if (same) text(ctx, '◎', x + qw + qgap / 2, qy + 46, 11, '#e0b3ff', 'center', 900, 0);
    }
  }
  text(ctx, `TURN ${state.turn}`, 116, 231.5, 14.5, PAL.bone, 'left', 900, 0.8);
  for (const [ph, x, w] of [['MAIN', 170, 70], ['CAST-BACK', 528, 86]]) {
    const active = state.phase === ph;
    plate(ctx, x, 222, w, 18, active ? '#ffc21f' : 'rgba(29,20,70,0.9)', active ? '#fff7e6' : '#8ff5ff');
    text(ctx, ph, x + w / 2, 231.5, 12.5, active ? PAL.darkText : PAL.dim, 'center', 900, 0.8);
  }
  if (state.lastDamage) {
    const toKing = state.lastDamage.target === 'king';
    plate(ctx, 248, 220, 272, 22, '#1d1446', toKing ? '#17e6c8' : PAL.crimson);
    text(ctx, `−${state.lastDamage.amount}`, 292, 231.5, 21, toKing ? '#7df0d4' : '#ff2e4d', 'center', 900, 0);
    const dl = state.lastDamage.label;
    text(ctx, dl, 322, 231.5, fitSize(ctx, dl, 186, 14.5, 10), '#ffffff', 'left', 900, 0.3);
  }
  rowLabel(ctx, 116, 244, 536, 'YOUR FAMILIAR ROW — CAST FAMILIARS', '#7df0d4',
    `CASTS ${state.castsLeft}/3`, '#7df0d4');
  for (let i = 0; i < 5; i++)
    familiarSlot(ctx, zones, 196 + i * 71, 258, 66, 36, state.fieldYou[i], false);
  const sealedN = state.queue.filter((c) => formById(c.formId).keyword === 'Sealed').length;
  plate(ctx, 116, 258, 74, 36, '#e6fdff', '#0a9e7e');
  text(ctx, '▣ SEALED', 153, 267, 11.5, '#0a8a6e', 'center', 900, 0.6);
  text(ctx, `${sealedN} VAULT`, 153, 280.5, 15.5, PAL.darkText, 'center', 900, 0.4);
  text(ctx, 'QUEUE ONLY', 153, 290.5, 8, PAL.darkText, 'center', 900, 0.4);
  plate(ctx, 552, 258, 100, 36, '#1d1446', PAL.amber);
  COURTS.forEach((c, i) => {
    text(ctx, `${c.name.slice(0, 2)} ${comp.byCourt[c.id]}`, 558 + i * 23, 269, 10.5, c.glow, 'left', 900, 0.1);
  });
  text(ctx, `OPEN ${comp.total}/20`, 602, 284, 11, PAL.bone, 'center', 900, 0.6);
  const nxt = state.queue[0] ? formById(state.queue[0].formId) : null;
  const then = state.queue[1] ? formById(state.queue[1].formId) : null;
  plate(ctx, 116, 297, 536, 23, '#1d1446', PAL.crimson);
  const faceLabel = (f) => f.keyword === 'Sealed' ? 'IT FIZZLES' : f.keyword === 'Poisoned' ? `−${f.king} TO HIM` : `−${f.king}`;
  const nextStr = nxt ? `NEXT HE PLAYS: YOUR ${nxt.name.toUpperCase()} ${faceLabel(nxt)}` : 'NEXT HE PLAYS: NOTHING — CAST FREELY';
  const thenStr = then ? `THEN: ${then.name.toUpperCase()} ${faceLabel(then)}` : '';
  let ntSize = 17;
  const ntW = () => { ctx.font = `900 ${ntSize}px "Arial Narrow","Noto Sans Condensed",sans-serif`;
    return ctx.measureText(nextStr).width + (thenStr ? ctx.measureText(thenStr).width + 22 : 0); };
  while (ntSize > 12 && ntW() > 516) ntSize -= 0.5;
  text(ctx, nextStr, 124, 309, ntSize, '#ff8ab5', 'left', 900, 0.3);
  if (thenStr) text(ctx, thenStr, 644, 309, ntSize, PAL.amber, 'right', 900, 0.3);
  const plan = planBest(state);
  const shortName = (n) => {
    const parts = n.toUpperCase().replace('THE ', '').split(' ');
    const rank = ['II', 'III'].includes(parts[parts.length - 1]) ? ' ' + parts.pop() : '';
    const second = parts[1] ? ' ' + (parts[1].length > 5 ? parts[1].slice(0, 4) + '.' : parts[1]) : '';
    return parts[0] + second + rank;
  };
  plate(ctx, 116, 323, 264, 17, '#fff7e6', '#0a9e7e');
  const planStr = plan.seq.length
    ? `PLAN ▸ ${plan.seq.slice(0, 3).map((c) => shortName(formById(c.formId).name)).join(' → ') + (plan.seq.length > 3 ? ' →…' : '')} ${plan.score >= 0 ? '+' : ''}${plan.score.toFixed(0)}`
    : 'PLAN ▸ END TURN — LET HIM INHERIT JUNK';
  text(ctx, planStr, 248, 332, fitSize(ctx, planStr, 248, 12.5, 8.5), PAL.darkText, 'center', 900, 0.2);
  const inspUid = state.hoverUid ?? state.selectedUid;
  const insp = [...state.hand, ...state.queue].find((c) => c.uid === inspUid) ?? state.hand[0];
  plate(ctx, 388, 323, 264, 17, '#1d1446', PAL.amber);
  if (insp) {
    const f = formById(insp.formId);
    const ed = state.edicts[0];
    const edNote = ed ? (f.keyword === 'Heavy' && ed.apply === 'heavy' ? '+2 HEAVY CROWN' : ed.name.replace('EDICT: ', '')) : 'NO EDICT';
    const inspStr = `INSPECT ${f.name.toUpperCase()} ${f.keyword.toUpperCase()} ${f.you}/−${f.king} · ${edNote}`;
    text(ctx, inspStr, 520, 332, fitSize(ctx, inspStr, 248, 12, 8.5), PAL.amber, 'center', 900, 0.2);
  }
  lifeBar(ctx, 116, 343, 536, 18, `YOU ${Math.max(0, state.hp)}/${PLAYER_MAX_HP} · ●${state.coins}`,
    state.hp, PLAYER_MAX_HP, '#0a9e7e', '#17e6c8');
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
  plate(ctx, 470, 363, 128, 15, '#1d1446', '#17e6c8');
  text(ctx, 'YOUR HAND', 534, 371, 11.5, '#7df0d4', 'center', 900, 1.2);
  panel(ctx, 608, 366, 156, 110);
  text(ctx, 'ECHO STACK', 616, 377, 12, PAL.amber, 'left', 900, 1);
  (state.chain ?? []).slice(0, 2).forEach((c, i) => {
    text(ctx, c.text, 616, 391 + i * 13, fitSize(ctx, c.text, 140, 10.5, 7.5),
      LOG_COLORS[c.kind] ?? PAL.bone, 'left', 800, 0.1);
  });
  const promptStr = state.phase === 'CAST-BACK' && state.castsLeft >= 3
    ? 'PROMPT: HE INHERITED — CAST'
    : state.castsLeft > 0 ? 'PROMPT: CAST OR END TURN' : 'PROMPT: END TURN';
  text(ctx, promptStr, 616, 421, fitSize(ctx, promptStr, 140, 11, 8.5), '#7df0d4', 'left', 900, 0.3);
  if (state.toasts.length) {
    const t = state.toasts[state.toasts.length - 1];
    plate(ctx, 614, 431, 144, 16, '#f0b84a', PAL.crimson);
    const tt = `● ${t.text.toUpperCase()}`;
    text(ctx, tt, 686, 439.5, fitSize(ctx, tt, 132, 11.5, 8), PAL.darkText, 'center', 900, 0.2);
  } else {
    text(ctx, 'KEYS 1-5 CAST · SPACE ENDS', 616, 439.5, 10, PAL.dim, 'left', 800, 0.4);
  }
  button(ctx, zones, 614, 450, 144, 21, 'END TURN ▸ HE INHERITS', 'end-turn', null, { hot: true, size: 11.5 });
}
