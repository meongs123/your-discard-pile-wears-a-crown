// Renderer v3 (anime): the duel table owns the whole frame (>=70% main panel). No side
// inspector/log columns — they are compressed into thin strips and the right
// rail under the King. Proof labels (hook, queue countdown, NEXT/THEN, PLAN)
// are sized to read at 300px thumbnail. Every claim label stays pinned.
import { PAL, text, frame, panel, plate, drawBackground, drawKing, drawHero, drawCard, drawSigilCard, targetingLine } from './art.js';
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
  drawKing(ctx, 516, 40, 244, 362, { seed: 41, boss: true });
  drawHero(ctx, 394, 208, 158, 218, { seed: 7 });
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

// ---- the duel table: full-width, King rail on the right ----
function renderDuel(ctx, state, zones) {
  const king = KINGS[state.kingIndex];
  // banner: title + giant numbers
  panel(ctx, 0, 0, W, 30, 'rgba(27,20,70,0.97)');
  text(ctx, 'YOUR DISCARD PILE WEARS A CROWN', 12, 15, 19, PAL.bone, 'left', 900, 1.4);
  text(ctx, `${REGISTRY.length} SPELLS · 9 KINGS · 1 SHARED DECK`, W - 12, 15, 17, PAL.amber, 'right', 900, 1.2);
  // hook band: one huge sentence, thumbnail-readable
  const hg = ctx.createLinearGradient(0, 30, W, 60);
  hg.addColorStop(0, '#d9043d'); hg.addColorStop(0.55, '#ff2e78'); hg.addColorStop(1, '#ff7a1f');
  ctx.fillStyle = hg; ctx.fillRect(0, 30, W, 30);
  frame(ctx, 0, 30, W, 30, '#ffd7dc', 0.9, 1.6);
  text(ctx, 'EVERY CARD YOU PLAY, THE KING PLAYS BACK', W / 2, 45, 25, '#ffffff', 'center', 900, 1.4);

  // ---- right rail: the King, BIG, then his life plate, PLAN, buttons ----
  drawKing(ctx, 582, 62, 156, 188, { seed: 50 + state.kingIndex * 13, boss: king.boss });
  plate(ctx, 594, 252, 168, 52, '#fff7e6', PAL.crimson);
  text(ctx, king.name, 678, 264, 12.5, PAL.darkText, 'center', 900, 0.3);
  text(ctx, `KING ${Math.max(0, state.kingHp)}/${state.kingMaxHp}`, 678, 288, 25, '#d9043d', 'center', 900, 0.8);
  ctx.fillStyle = '#d9d2ff'; ctx.fillRect(602, 297, 152, 5);
  ctx.fillStyle = PAL.crimson;
  ctx.fillRect(602, 297, 152 * Math.max(0, state.kingHp) / Math.max(1, state.kingMaxHp), 5);

  // PLAN + inspector + chain, compressed into the rail
  panel(ctx, 594, 308, 168, 96);
  if (state.shotMode === 2) {
    text(ctx, '9 KINGS · LIFE', 678, 320, 13.5, PAL.amber, 'center', 900, 1.2);
    KINGS.forEach((k, i) => {
      const x = 618 + (i % 3) * 52, y = 340 + Math.floor(i / 3) * 20;
      text(ctx, `${i + 1}${k.boss ? '★' : ''} ${k.hp}`, x, y, 15, k.boss ? '#ff6b9d' : PAL.bone, 'center', 900, 0.4);
    });
    text(ctx, 'BOSS EVERY 3RD · LAST CASTS ×2', 678, 398, 10.5, PAL.dim, 'center', 900, 0.6);
  }
  const plan = planBest(state);
  const shortName = (n) => {
    const parts = n.toUpperCase().replace('THE ', '').split(' ');
    const rank = ['II', 'III'].includes(parts[parts.length - 1]) ? ' ' + parts.pop() : '';
    const second = parts[1] ? ' ' + (parts[1].length > 5 ? parts[1].slice(0, 4) + '.' : parts[1]) : '';
    return parts[0] + second + rank;
  };
  if (state.shotMode !== 2) text(ctx, 'PLAN ▸ BEST ORDER', 678, 320, 13, PAL.amber, 'center', 900, 1.2);
  const planText = plan.seq.length
    ? plan.seq.map((c) => shortName(formById(c.formId).name)).join(' → ')
    : 'END TURN — LET HIM INHERIT JUNK';
  const planEndY = state.shotMode !== 2 ? wrap(ctx, planText, 604, 336, 148, 12, PAL.bone, 14, 800) : 336;
  if (plan.seq.length && state.shotMode !== 2) {
    text(ctx, `NET ${plan.score >= 0 ? '+' : ''}${plan.score.toFixed(0)} AFTER HIS FACE`, 678, Math.min(planEndY + 2, 372), 11.5, '#7df0d4', 'center', 900, 0.6);
  }
  const inspUid = state.hoverUid ?? state.selectedUid;
  const insp = [...state.hand, ...state.queue].find((c) => c.uid === inspUid) ?? state.hand[0];
  if (insp && state.shotMode !== 2 && (!state.toasts.length || state.shotMode === 1)) {
    const f = formById(insp.formId);
    const edictNote = state.edicts.length ? ` · ${state.edicts[0].name.replace('EDICT: ', '')}` : '';
    const insp1 = `INSPECT: ${f.name.toUpperCase()} · ${f.keyword.toUpperCase()}`;
    const insp2 = `YOURS ${f.you} · HIS −${f.king}${edictNote}`;
    const fit = (str, size) => { ctx.font = `900 ${size}px "Arial Narrow","Noto Sans Condensed",sans-serif`;
      while (size > 8.5 && ctx.measureText(str).width > 158) { size -= 0.5; ctx.font = `900 ${size}px "Arial Narrow","Noto Sans Condensed",sans-serif`; } return size; };
    text(ctx, insp1, 678, 384, fit(insp1, 11), PAL.dim, 'center', 900, 0.2);
    text(ctx, insp2, 678, 397, fit(insp2, 10.5), PAL.dim, 'center', 800, 0.2);
  }
  button(ctx, zones, 594, 408, 168, 34, 'END TURN ▸ HE INHERITS', 'end-turn', null, { hot: true, size: 13.5 });
  button(ctx, zones, 594, 446, 168, 28, `CODEX ${REGISTRY.length} · ● ${state.coins}`, 'codex', null, { mint: true, size: 13 });

  // ---- top-left: his hand sigils + big state badges + log/composition strip ----
  drawHero(ctx, 2, 48, 105, 140, { noArm: true });
  plate(ctx, 16, 142, 72, 17, '#0a9e7e', '#b8fff0');
  text(ctx, 'YOU', 52, 150.5, 13, '#ffffff', 'center', 900, 2);
  for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]])
    text(ctx, 'HIS HAND — THREAT COURT', 104 + ox, 70 + oy, 12, '#1d1446', 'left', 900, 0.8);
  text(ctx, 'HIS HAND — THREAT COURT', 104, 70, 12, PAL.bone, 'left', 900, 0.8);
  state.kingHand.forEach((card, i) => {
    const f = formById(card.formId);
    drawSigilCard(ctx, 104 + i * 47, 78, 44, 80, courtOf(f.court).color, courtOf(f.court).name, f.court);
  });
  const badges = [
    [`YOU ${Math.max(0, state.hp)}`, `/${PLAYER_MAX_HP} LIFE`, '#0a9e7e'],
    [`TURN ${state.turn}`, `CASTS ${state.castsLeft}/3`, '#1d1446'],
    [`KING ${state.kingIndex + 1}/9`, king.boss ? '★ BOSS' : 'LIE INVERTS', '#d9043d'],
  ];
  badges.forEach(([big, small, col], i) => {
    const x = 292 + i * 100;
    plate(ctx, x, 64, 94, 48, '#fff7e6', col);
    text(ctx, big, x + 47, 82, 19, col, 'center', 900, 0.6);
    text(ctx, small, x + 47, 100, 11.5, PAL.darkText, 'center', 900, 1);
  });
  // open composition + threat count + last log lines, one dense strip
  const comp = composition(state);
  panel(ctx, 292, 116, 294, 42);
  COURTS.forEach((c, i) => {
    text(ctx, `${c.name} ${comp.byCourt[c.id]}`, 302 + i * 72, 128, 13.5, c.glow, 'left', 900, 0.8);
  });
  text(ctx, comp.threats ? `⚠ ${comp.threats} CAST-BACK ≥5 QUEUED` : 'NO HEAVY CAST-BACK QUEUED',
    302, 147, 12.5, comp.threats ? '#ff6b9d' : '#7df0d4', 'left', 900, 0.6);
  text(ctx, `RANKS ${comp.byRank.join('·')}`, 578, 147, 12.5, PAL.bone, 'right', 900, 0.8);

  // ---- claim / flash banner (persistent label, contradiction crimson) ----
  if (state.flash) {
    plate(ctx, 12, 160, 574, 32, '#d9043d', '#ffd7dc');
    text(ctx, state.flash.text, 299, 176, 21, '#ffffff', 'center', 900, 1);
  } else if (state.claim) {
    const contra = state.claim.contradiction;
    plate(ctx, 12, 160, 574, 32, contra ? '#d9043d' : '#fff7e6', contra ? '#ffd7dc' : PAL.crimson);
    text(ctx, state.claim.text + (contra ? '  ⚠ LIE — INVERT IT!' : ''), 299, 176, 18,
      contra ? '#ffffff' : PAL.darkText, 'center', 900, 0.8);
  }

  // ---- THE CONVEYOR: Inheritance Queue, big cards, huge pinned labels ----
  const qx = 14, qy = 230, qw = 104, qh = 106, gap = 13;
  for (let i = 0; i < 5; i++) {
    const x = qx + i * (qw + gap);
    const card = state.queue[i];
    if (!card) {
      ctx.save();
      ctx.fillStyle = 'rgba(247,236,210,0.20)'; ctx.fillRect(x, qy, qw, qh);
      ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(255,246,218,0.85)'; ctx.lineWidth = 1.8;
      ctx.strokeRect(x, qy, qw, qh); ctx.restore();
      ctx.fillStyle = 'rgba(255,246,218,0.35)';
      ctx.beginPath();
      const gx = x + qw / 2, gy = qy + 34;
      ctx.moveTo(gx - 24, gy + 16); ctx.lineTo(gx - 24, gy - 14); ctx.lineTo(gx - 10, gy + 2);
      ctx.lineTo(gx, gy - 22); ctx.lineTo(gx + 10, gy + 2); ctx.lineTo(gx + 24, gy - 14);
      ctx.lineTo(gx + 24, gy + 16); ctx.closePath(); ctx.fill();
      text(ctx, '?', x + qw / 2, qy + 38, 30, PAL.bone, 'center', 900, 0);
      text(ctx, 'HE STARVES', x + qw / 2, qy + 68, 13, PAL.bone, 'center', 900, 1.2);
      plate(ctx, x - 4, 196, qw + 8, 30, '#fff7e6', PAL.amber);
      text(ctx, 'QUEUE DRAINED', x + qw / 2, 211, 14, PAL.darkText, 'center', 900, 0.6);
      continue;
    }
    const f = formById(card.formId);
    const turns = i + 1;
    const hot = f.king >= 5 && f.keyword !== 'Poisoned' && f.keyword !== 'Sealed';
    if (hot) {
      ctx.save(); ctx.shadowColor = PAL.crimson; ctx.shadowBlur = 18;
      ctx.fillStyle = 'rgba(227,59,78,0.5)'; ctx.fillRect(x - 3, qy - 3, qw + 6, qh + 6); ctx.restore();
    }
    drawCard(ctx, f, x, qy, qw, qh, { selected: state.selectedUid === card.uid });
    // pinned countdown label — the proof, sized for 300px
    const line1 = f.keyword === 'Sealed' ? `#${i + 1} SEALED` : f.keyword === 'Poisoned' ? `#${i + 1} POISONED` : `#${i + 1} HE CASTS THIS`;
    const line2 = f.keyword === 'Sealed' ? 'IT FIZZLES' : f.keyword === 'Poisoned' ? `−${f.king} TO HIM` : `IN ${turns} TURN${turns > 1 ? 'S' : ''} −${f.king}`;
    plate(ctx, x - 4, 196, qw + 8, 30, hot ? '#d9043d' : '#fff7e6', hot ? '#ffd7dc' : courtOf(f.court).color);
    const fitQ = (str, size) => { ctx.font = `900 ${size}px "Arial Narrow","Noto Sans Condensed",sans-serif`;
      while (size > 9 && ctx.measureText(str).width > qw + 2) { size -= 0.5; ctx.font = `900 ${size}px "Arial Narrow","Noto Sans Condensed",sans-serif`; } return size; };
    text(ctx, line1, x + qw / 2, 204, fitQ(line1, 11.5), hot ? '#ffd7dc' : '#4a3a8e', 'center', 900, 0.4);
    text(ctx, line2, x + qw / 2, 217, fitQ(line2, 17.5), hot ? '#ffffff' : PAL.darkText, 'center', 900, 0.2);
    zones.push({ x, y: qy, w: qw, h: qh, action: 'inspect', data: card.uid, label: f.name });
    if (i < 4 && state.queue[i + 1]) {
      const sameCourt = formById(state.queue[i + 1].formId).court === f.court;
      ctx.strokeStyle = sameCourt ? '#e0b3ff' : 'rgba(255,246,218,0.9)';
      ctx.lineWidth = sameCourt ? 3.4 : 2;
      ctx.beginPath(); ctx.moveTo(x + qw + 1, qy + qh / 2); ctx.lineTo(x + qw + gap - 1, qy + qh / 2); ctx.stroke();
      text(ctx, '›', x + qw + gap / 2, qy + qh / 2 - 12, 16, sameCourt ? '#e0b3ff' : PAL.bone, 'center', 900, 0);
      if (sameCourt) text(ctx, 'ECHO', x + qw + gap / 2, qy + qh + 8, 9.5, '#e0b3ff', 'center', 900, 0.6);
    }
  }

  // ---- NEXT / THEN strip, huge ----
  const nxt = state.queue[0] ? formById(state.queue[0].formId) : null;
  const then = state.queue[1] ? formById(state.queue[1].formId) : null;
  plate(ctx, 12, 340, 574, 28, '#1d1446', PAL.crimson);
  const faceLabel = (f) => f.keyword === 'Sealed' ? 'IT FIZZLES' : f.keyword === 'Poisoned' ? `−${f.king} TO HIM` : `−${f.king}`;
  const nextStr = nxt ? `NEXT HE PLAYS: YOUR ${nxt.name.toUpperCase()} ${faceLabel(nxt)}` : 'NEXT HE PLAYS: NOTHING — CAST FREELY';
  const thenStr = then ? `THEN: ${then.name.toUpperCase()} ${faceLabel(then)}` : '';
  let ntSize = 18.5;
  const ntWidth = () => { ctx.font = `900 ${ntSize}px "Arial Narrow","Noto Sans Condensed",sans-serif`;
    return ctx.measureText(nextStr).width + (thenStr ? ctx.measureText(thenStr).width + 26 : 0); };
  while (ntSize > 13 && ntWidth() > 548) ntSize -= 0.5;
  text(ctx, nextStr, 22, 354, ntSize, '#ff8ab5', 'left', 900, 0.4);
  if (thenStr) text(ctx, thenStr, 576, 354, ntSize, PAL.amber, 'right', 900, 0.4);

  // ---- your hand: 5 big tagged cards ----
  state.hand.forEach((card, i) => {
    const f = formById(card.formId);
    const x = 14 + i * 117, y = 382;
    const castable = f.keyword === 'Free' || state.castsLeft > 0;
    drawCard(ctx, f, x, y, 104, 90, { lift: true, selected: state.selectedUid === card.uid, dim: !castable });
    if (f.keyword === 'Free') frame(ctx, x - 2, y - 2, 108, 94, PAL.amber, 1, 2.4);
    zones.push({ x, y, w: 104, h: 90, action: 'cast', data: card.uid, label: f.name });
  });

  // log toasts, thin line over the hand's top edge (never covering cards)
  const lastLog = state.log[state.log.length - 1];
  if (lastLog && state.shotMode !== 2) {
    text(ctx, lastLog.text.toUpperCase().slice(0, 76), 12, 375, 11.5, LOG_COLORS[lastLog.kind] ?? PAL.bone, 'left', 800, 0.6);
  }
  if (state.toasts.length && state.shotMode !== 2 && state.shotMode !== 1) {
    const t = state.toasts[state.toasts.length - 1];
    plate(ctx, 602, 386, 152, 16, '#f0b84a', PAL.crimson);
    text(ctx, t.text.toUpperCase().slice(0, 24), 678, 394, 11, PAL.darkText, 'center', 900, 0.5);
  }

}
