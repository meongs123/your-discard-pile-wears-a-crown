// Entry: input, screen flow, deterministic screenshot staging (?shot=1..4&seed=N),
// and a bot that plays whole runs so the audit shot shows real simulated outcomes.
import { render, W, H } from './render.js';
import { REGISTRY, KINGS, formById } from './data.js';
import {
  newRun, startPacks, pickFromPack, revealNode, chooseNode, castCard, endTurn,
  pickDraft, removeFromDeck, planBest, gradeRun, log,
} from './sim.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
// Supersample 2x then CSS-downscale: smooth anti-aliased curves, no blocky edges.
canvas.width = W * 2; canvas.height = H * 2; ctx.scale(2, 2);
const zones = [];
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 20261218) >>> 0;
let state = newRun(seed);
let returnScreen = 'title';

const byName = (name, court) => REGISTRY.find((f) => f.name === name && (!court || f.court === court));
let uid = 900000;
const card = (name, court) => ({ uid: uid++, formId: byName(name, court).id, anchored: false });

function stageDuelBase() {
  state.screen = 'duel';
  state.kingIndex = 1; state.kingMaxHp = KINGS[1].hp; state.kingHp = 27; state.hp = 34;
  state.coins = 9; state.turn = 4; state.castsLeft = 2;
  state.edicts = [{ id: 'heavy-crown', name: 'EDICT: HEAVY CROWN', text: 'Heavy cards hit +2 more when buried.', apply: 'heavy' }];
  // 7 deck + 5 hand + 5 queue + 3 discard = the full 20-card shared deck, open
  state.deck = Array.from({ length: 7 }, (_, i) => card(['Salt Confetti', 'Widow Bell II', 'Iron Psalm', 'Funeral Coin III'][i % 4], ['tide', 'thorn', 'gilt', 'ember'][i % 4]));
  state.discard = [card('Candle Tax', 'ember'), card('Funeral Coin', 'gilt'), card('Moth Confession', 'tide')];
  state.phase = 'MAIN';
  state.kingHand = [card('Grave Meteor', 'ember'), card('Sour Vintage', 'tide'), card('Thorn Abacus', 'thorn'), card('Funeral Coin', 'gilt')];
  state.log = [];
  log(state, 'You cast Grave Meteor II 14 → #2.', 'mint');
  log(state, 'His claim contradicts the label.', 'crimson');
  log(state, 'Echo: Widow Bell repeats 3.', 'violet');
  log(state, '+2 coin · buried behind junk', 'amber');
  log(state, 'Sealed Coffin Key at #4.', 'bone');
  log(state, 'PLAN: bury heavy, seal rest.', 'amber');
}

// Shot 1 — THE DECISION: Meteor at queue #2, pinned label, lying King, PLAN strip.
function stageShot1() {
  stageDuelBase();
  state.shotMode = 1; // toast suppressed in render so INSPECT + edict lines show
  state.queue = [card('Widow Bell', 'thorn'), card('Grave Meteor II', 'ember'), card('Salt Confetti', 'tide'),
    card('Coffin Key', 'gilt'), card('Sour Vintage', 'tide')];
  state.hand = [card('Drowned Crown II', 'ember'), card('Moth Confession', 'thorn'), card('Iron Psalm II', 'gilt'),
    card('Pale Serpent', 'tide'), card('The Ninth Bell', 'ember')];
  state.claim = { text: 'KING CLAIMS: HARMLESS SHIELD', lie: true, contradiction: true };
  state.selectedUid = state.queue[1].uid;
  state.fieldYou = state.queue.map((c) => ({ uid: c.uid, formId: c.formId }));
  state.fieldKing = state.discard.map((c) => ({ uid: c.uid, formId: c.formId }));
  state.lastDamage = { amount: 14, target: 'king', label: 'GRAVE METEOR II' };
  state.chain = [{ text: '1 · YOU CAST METEOR II 14', kind: 'mint' },
    { text: '2 · ECHO REPEATS 3', kind: 'violet' }];
  state.toasts = [{ text: '+2 coin · buried behind junk', kind: 'coin', t: 0 }];
  state.stats = { dealt: 23, ownCastBack: 2, ownDamageTaken: 5, buried: 1, kingsKilled: 1, liesRead: 1 };
}
// Shot 2 — THE CONSEQUENCE: he casts your buried Meteor II back for −13 (90% face).
function stageShot2() {
  stageDuelBase();
  state.shotMode = 2;
  state.hp = 21; state.kingHp = 18; state.turn = 6; state.castsLeft = 3;
  // Queue refilled to 5 after his cast-back; the Meteor joins the discard.
  // Open composition stays sim-true: 6 deck + 5 hand + 5 queue + 4 discard = 20.
  state.deck = state.deck.slice(0, 6);
  state.discard = [...state.discard, card('Grave Meteor II', 'ember')];
  state.phase = 'CAST-BACK';
  state.queue = [card('Salt Confetti', 'tide'), card('Coffin Key', 'gilt'), card('Sour Vintage', 'tide'),
    card('Iron Psalm', 'gilt'), card('Funeral Coin', 'ember')];
  state.hand = [card('Widow Bell', 'thorn'), card('Moth Confession', 'ember'), card('Bone Orchard', 'gilt'),
    card('Ash Confession', 'thorn'), card('Confetti Plague', 'tide')];
  state.flash = { text: 'HE CAST YOUR METEOR II BACK −13', t: 0 };
  state.claim = { text: 'KING CLAIMS: AN ATTACK', lie: false, contradiction: false };
  state.selectedUid = state.hand[0].uid;
  state.fieldYou = state.queue.map((c) => ({ uid: c.uid, formId: c.formId }));
  state.fieldKing = state.discard.map((c) => ({ uid: c.uid, formId: c.formId }));
  state.lastDamage = { amount: 13, target: 'you', label: 'GRAVE METEOR II' };
  state.chain = [{ text: '1 · HE CASTS METEOR II −13', kind: 'crimson' },
    { text: '2 · LIE INVERTED — TRUE', kind: 'amber' }];
  state.toasts = [{ text: '+1 coin · survived your own spell', kind: 'coin', t: 0 }];
  log(state, 'He casts YOUR Meteor II: −13.', 'crimson');
  log(state, 'His lie inverted: label true.', 'amber');
  log(state, '+1 coin · survived it.', 'amber');
  state.stats = { dealt: 47, ownCastBack: 3, ownDamageTaken: 19, buried: 2, kingsKilled: 1, liesRead: 2 };
}
// Shot 3 — THE SCALE: codex grid over the full 288-form registry.
function stageShot3() {
  state.screen = 'codex'; state.codexCourt = 'all'; state.codexRank = 'all';
}
// Bot plays a full run with the PLAN solver; used for the audit shot + tests.
export function autoPlay(runSeed, reckless = false) {
  const s = newRun(runSeed);
  startPacks(s);
  let guard = 0;
  while (s.screen !== 'audit' && guard++ < 600) {
    if (s.screen === 'packs') {
      const best = [...s.packPicks].sort((a, b) => formById(b.formId).you - formById(a.formId).you)[0];
      pickFromPack(s, best.uid);
    } else if (s.screen === 'node') chooseNode(s, 0);
    else if (s.screen === 'draft') pickDraft(s, s.draftChoices[0].uid);
    else if (s.screen === 'duel') {
      if (reckless) { // strongest first, never bury, never seal: how runs die
        const sorted = [...s.hand].sort((a, b) => formById(b.formId).you - formById(a.formId).you);
        for (const c of sorted.slice(0, 3)) castCard(s, c.uid);
      } else {
        const plan = planBest(s);
        for (const c of plan.seq) castCard(s, c.uid);
      }
      if (s.kingHp > 0) endTurn(s);
      else endTurn(s);
    } else break;
  }
  return s;
}
function auditRows(s) {
  return {
    grade: gradeRun(s).grade,
    rows: [
      ['SEED', s.seed], ['KINGS BURIED', `${s.stats.kingsKilled} / 9`, '#2fd6b5'],
      ['SPELL POWER DEALT', s.stats.dealt, '#2fd6b5'],
      ['YOUR CARDS CAST BACK', s.stats.ownCastBack, '#e33b4e'],
      ['DAMAGE FROM OWN SPELLS', s.stats.ownDamageTaken, '#e33b4e'],
      ['SPELLS BURIED BEHIND JUNK', s.stats.buried, '#e8b64c'],
      ['HIS LIES READ + INVERTED', s.stats.liesRead, '#e8b64c'],
      ...(s.result === 'loss' ? [['CAUSE', 'YOUR OWN PILE', '#e33b4e']] : [['LIFE REMAINING', `${Math.max(0, s.hp)} / 40`, '#2a1420']]),
    ],
  };
}
// Shot 4 — THE AUDIT: a real simulated win and a real simulated loss, side by side.
function stageShot4() {
  let win = null, loss = null;
  for (let i = 0; i < 400 && (!win || !loss); i++) {
    if (!win) { const s = autoPlay(seed + i * 7919); if (s.result === 'win') win = s; }
    if (!loss) { const s = autoPlay(seed + i * 104729, true); if (s.result === 'loss') loss = s; }
  }
  state.screen = 'audit'; state.shotMode = 4;
  state.auditPair = [auditRows(win ?? autoPlay(seed)), auditRows(loss ?? autoPlay(seed + 1))];
}

const shot = params.get('shot');
if (shot === '1') stageShot1();
else if (shot === '2') stageShot2();
else if (shot === '3') stageShot3();
else if (shot === '4') stageShot4();

let overlayTimer = null, overlayKey = '';
function armOverlayExpiry() {
  const key = `${state.flash?.text ?? ''}|${state.lastDamage ? state.lastDamage.amount + state.lastDamage.label : ''}`;
  if (key === overlayKey) return;
  overlayKey = key;
  clearTimeout(overlayTimer);
  if (key !== '|' && !shot) { // flash + damage badge expire on a timer (or next action)
    overlayTimer = setTimeout(() => {
      state.flash = null; state.lastDamage = null; overlayKey = '|'; draw();
    }, 2800);
  }
}
function draw() { render(ctx, state, zones); armOverlayExpiry(); }
draw();

function toGame(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * (W / r.width), y: (ev.clientY - r.top) * (H / r.height) };
}
canvas.addEventListener('mousemove', (ev) => {
  const p = toGame(ev);
  const z = zones.find((z) => p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h);
  state.hoverUid = z && (z.action === 'cast' || z.action === 'inspect') ? z.data : null;
  canvas.style.cursor = z ? 'pointer' : 'default';
  draw();
});
canvas.addEventListener('click', (ev) => {
  const p = toGame(ev);
  const z = [...zones].reverse().find((z) => p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h);
  if (!z) return;
  state.flash = null; state.lastDamage = null; // overlay expires on the next action
  const hpBefore = state.hp, kingBefore = state.kingHp;
  switch (z.action) {
    case 'start': startPacks(state); sfx.bell(); break;
    case 'restart': state = newRun((seed + Math.floor(performance.now())) >>> 0); startPacks(state); break;
    case 'codex': returnScreen = state.screen === 'codex' ? returnScreen : state.screen; state.screen = 'codex'; break;
    case 'back': state.screen = returnScreen === 'codex' ? 'title' : returnScreen; break;
    case 'codex-court': state.codexCourt = z.data; break;
    case 'codex-rank': state.codexRank = z.data; break;
    case 'pack-pick': state.selectedUid = z.data; pickFromPack(state, z.data); sfx.coin(); break;
    case 'reveal': if (revealNode(state, z.data)) sfx.coin(); break;
    case 'node': chooseNode(state, z.data); sfx.bell(); break;
    case 'cast':
      state.selectedUid = z.data;
      if (castCard(state, z.data)) sfx.cast();
      break;
    case 'inspect': state.selectedUid = z.data; break;
    case 'inspect-form': break;
    case 'plan-cast': { // cast the exact PLAN sequence the strip advertises
      const plan = planBest(state);
      let castAny = false;
      for (const c of plan.seq) if (castCard(state, c.uid)) castAny = true;
      if (castAny) sfx.cast();
      break;
    }
    case 'inspect-cycle': { // step the inspector through queue + hand
      const all = [...state.queue, ...state.hand];
      if (all.length) {
        const i = all.findIndex((c) => c.uid === state.selectedUid);
        state.selectedUid = all[(i + 1) % all.length].uid;
      }
      break;
    }
    case 'log-toggle': state.logOpen = !state.logOpen; break;
    case 'echo-inspect': { // select the queue card the echo stack refers to
      const echo = state.queue.find((c) => formById(c.formId).keyword === 'Echo') ?? state.queue[0];
      if (echo) state.selectedUid = echo.uid;
      break;
    }
    case 'end-turn': endTurn(state); sfx.bell(); break;
    case 'draft-pick': pickDraft(state, z.data); sfx.coin(); break;
    case 'draft-skip': pickDraft(state, -1); break;
    case 'draft-remove': {
      const weakest = [...state.deck].sort((a, b) => formById(a.formId).you - formById(b.formId).you)[0];
      if (weakest) removeFromDeck(state, weakest.uid);
      pickDraft(state, -1);
      break;
    }
  }
  if (state.hp < hpBefore) sfx.hurt();
  if (state.kingHp < kingBefore && state.screen === 'duel') sfx.cast();
  if (state.screen === 'audit' && state.result === 'win') sfx.win();
  draw();
});
window.addEventListener('keydown', (ev) => {
  if (state.screen === 'duel' && (ev.key === ' ' || ev.key === 'Enter')) { endTurn(state); sfx.bell(); draw(); }
  if (ev.key >= '1' && ev.key <= '5' && state.screen === 'duel') {
    const c = state.hand[Number(ev.key) - 1];
    if (c && castCard(state, c.uid)) { sfx.cast(); draw(); }
  }
  if ((ev.key === 'c' || ev.key === 'C') && state.screen !== 'codex') {
    returnScreen = state.screen; state.screen = 'codex'; draw();
  }
  if (ev.key === 'Escape' && state.screen === 'codex') { state.screen = returnScreen; draw(); }
  else if (ev.key === 'Escape' && state.screen === 'duel') {
    if (confirm('Abandon this run and return to the title?')) { state = newRun(seed); draw(); }
  }
});
window.__game = { get state() { return state; }, autoPlay, REGISTRY, KINGS };
