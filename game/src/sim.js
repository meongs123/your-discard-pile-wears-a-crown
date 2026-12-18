// Simulation: one shared deck, the Inheritance Queue, two-faced cards, nine Kings.
// Deterministic: every random choice flows through the seeded RNG in state.
// No energy, no block, no map — the queue IS the game. Order is the decision.
import { makeRng } from './rng.js';
import { REGISTRY, KINGS, EDICTS, formById } from './data.js';

export const PLAYER_MAX_HP = 40;
export const HAND_SIZE = 5;
export const CASTS_PER_TURN = 3;

let uidCounter = 1;
const inst = (formId) => ({ uid: uidCounter++, formId, anchored: false });

export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng, screen: 'title', // title|packs|node|duel|draft|codex|audit
    hp: PLAYER_MAX_HP, coins: 6, kingIndex: 0, edicts: [],
    deck: [], hand: [], queue: [], discard: [], kingHand: [],
    kingHp: 0, kingMaxHp: 0, turn: 1, castsLeft: CASTS_PER_TURN,
    claim: null, log: [], toasts: [], nodes: [], packPicks: [], packsLeft: 0,
    draftChoices: [], steerCourt: null,
    stats: { dealt: 0, ownCastBack: 0, ownDamageTaken: 0, buried: 0, kingsKilled: 0, liesRead: 0 },
    result: null, lossCause: '', selectedUid: null, hoverUid: null, codexCourt: 'all', codexRank: 'all',
    lastCast: null, flash: null,
    // duel-field state (visual, no balance effect): familiar tokens on the
    // two familiar rows, phase indicator, echo stack, last damage badge.
    fieldYou: [], fieldKing: [], phase: 'MAIN', chain: [], lastDamage: null,
  };
}

export function log(state, text, kind = 'bone') {
  state.log.push({ text, kind });
  if (state.log.length > 40) state.log.shift();
}
export function toast(state, text, kind = 'coin') {
  state.toasts.push({ text, kind, t: 0 });
  if (state.toasts.length > 4) state.toasts.shift();
}
const hasEdict = (state, apply) => state.edicts.some((e) => e.apply === apply);

// ---- draft-then-build opening: open packs, assemble the shared deck ----
export function startPacks(state) {
  state.screen = 'packs'; state.packsLeft = 4; state.deck = []; state.packPicks = [];
  dealPack(state);
  log(state, 'Open 4 packs. Build the deck the King will inherit.', 'mint');
}
function dealPack(state) {
  // weighted random: rank I common, III rare; steered court biased up
  state.packPicks = [];
  for (let i = 0; i < 5; i++) {
    const form = state.rng.weighted(REGISTRY, (f) =>
      (f.rank === 0 ? 10 : f.rank === 1 ? 4 : 1.4) * (state.steerCourt === f.court ? 2.2 : 1));
    state.packPicks.push(inst(form.id));
  }
}
export function pickFromPack(state, uid) {
  const card = state.packPicks.find((c) => c.uid === uid);
  if (!card) return;
  state.deck.push(card);
  state.packPicks = state.packPicks.filter((c) => c.uid !== uid);
  toast(state, `+ ${formById(card.formId).name}`);
  if (state.packPicks.length <= 2) { // keep 3 of 5 per pack -> 12, then top up below
    state.packsLeft--;
    if (state.packsLeft > 0) dealPack(state);
    else finishDeck(state);
  }
}
function finishDeck(state) {
  // top the shared deck up to 20 with seeded commons so the floor stays consistent
  while (state.deck.length < 20) {
    const form = state.rng.weighted(REGISTRY, (f) => (f.rank === 0 ? 10 : f.rank === 1 ? 3 : 0.8));
    state.deck.push(inst(form.id));
  }
  state.rng.shuffle(state.deck);
  state.edicts = [state.rng.pick(EDICTS)];
  log(state, `${state.edicts[0].name} — ${state.edicts[0].text}`, 'amber');
  offerNodes(state);
}

// ---- node choice: hidden King sigils, visible reward category, paid reveal ----
export function offerNodes(state) {
  state.screen = 'node';
  const rewards = ['ember', 'tide', 'thorn', 'gilt', 'remove', 'edict'];
  state.nodes = [0, 1, 2].map(() => ({
    reward: state.rng.pick(rewards), revealed: false,
    hp: KINGS[state.kingIndex].hp + state.rng.range(-2, 3),
  }));
}
export function revealNode(state, i) {
  if (state.coins < 3 || state.nodes[i].revealed) return false;
  state.coins -= 3; state.nodes[i].revealed = true;
  toast(state, '−3 coin · King revealed');
  return true;
}
export function chooseNode(state, i) {
  const node = state.nodes[i];
  state.steerCourt = ['ember', 'tide', 'thorn', 'gilt'].includes(node.reward) ? node.reward : state.steerCourt;
  startDuel(state, node.hp);
}

export function startDuel(state, hpOverride) {
  const king = KINGS[state.kingIndex];
  state.screen = 'duel'; state.turn = 1; state.castsLeft = CASTS_PER_TURN;
  state.kingMaxHp = hpOverride ?? king.hp; state.kingHp = state.kingMaxHp;
  state.deck.push(...state.hand, ...state.queue, ...state.discard);
  state.queue = []; state.discard = []; state.hand = [];
  state.fieldYou = []; state.fieldKing = []; state.chain = []; state.lastDamage = null; state.flash = null; state.phase = 'MAIN';
  state.rng.shuffle(state.deck);
  drawTo(state, HAND_SIZE);
  state.kingHand = Array.from({ length: 4 }, () => inst(state.rng.pick(REGISTRY).id));
  makeClaim(state);
  log(state, `${king.name} — ${king.trait}.`, 'crimson');
  log(state, 'Cast up to 3. He inherits the front of the queue.', 'bone');
}

function drawTo(state, n) {
  while (state.hand.length < n) {
    if (!state.deck.length) { state.deck = state.rng.shuffle(state.discard.splice(0)); }
    if (!state.deck.length) break;
    state.hand.push(state.deck.pop());
  }
}

// ---- the King's claim: truth, or a lie that is the exact inverse of truth ----
export function makeClaim(state) {
  const front = state.queue[0];
  const king = KINGS[state.kingIndex];
  if (!front) {
    state.claim = { text: '“NEXT: NOTHING. CAST FREELY.”', lie: false, contradiction: false };
    return;
  }
  const form = formById(front.formId);
  const truthKind = form.king === 0 ? 'A SEALED NOTHING' : form.keyword === 'Poisoned' ? 'A POISONED GIFT' : 'AN ATTACK';
  const lie = state.rng.chance(king.lie);
  const shown = lie ? (truthKind === 'AN ATTACK' ? 'A HARMLESS SHIELD' : 'AN ATTACK') : truthKind;
  state.claim = {
    text: `KING CLAIMS NEXT: ${shown}`,
    lie, truthKind,
    // contradiction is visible: claim vs the persistent queue label
    contradiction: lie,
  };
  if (lie) log(state, 'His claim contradicts the queue label. Lies invert exactly.', 'crimson');
}

// ---- casting: your face now, his face later ----
export function castCard(state, uid) {
  const idx = state.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return false;
  const card = state.hand[idx];
  const form = formById(card.formId);
  if (form.keyword !== 'Free' && state.castsLeft <= 0) return false;
  state.flash = null; // previous cast-back overlay expires on the next action
  state.hand.splice(idx, 1);
  if (form.keyword !== 'Free') state.castsLeft--;
  const buriedBehind = state.queue.length;
  let power = form.you;
  const notes = [];
  if (form.keyword === 'Heavy' && buriedBehind >= 2) {
    power += 4 + (hasEdict(state, 'heavy') ? 2 : 0);
    notes.push(`buried +${4 + (hasEdict(state, 'heavy') ? 2 : 0)}`);
    state.stats.buried++;
    toast(state, '+2 coin · buried behind junk'); state.coins += 2;
  }
  applyFace(state, form, power, 'you');
  state.queue.push(card);
  state.phase = 'MAIN';
  state.fieldYou.push({ uid: card.uid, formId: card.formId });
  if (state.fieldYou.length > 5) state.fieldYou.shift();
  state.lastDamage = { amount: power, target: 'king', label: form.name.toUpperCase() };
  state.chain = [{ text: `1 · YOU CAST ${form.baseName.toUpperCase()} ${power}`, kind: 'mint' }];
  state.lastCast = { uid: card.uid, face: 'you', power };
  const coinGain = 1 + (hasEdict(state, 'coin') ? 1 : 0);
  state.coins += coinGain; toast(state, `+${coinGain} coin · cast ${form.name}`);
  log(state, `You cast ${form.name} ${power}${notes.length ? ` (${notes.join(', ')})` : ''} → queue #${state.queue.length}.`, 'mint');
  echoCheck(state, card);
  makeClaim(state);
  return true;
}

function echoCheck(state, card) {
  const form = formById(card.formId);
  if (form.keyword !== 'Echo') return;
  const i = state.queue.findIndex((c) => c.uid === card.uid);
  const neighbour = state.queue[i - 1] || state.queue[i + 1];
  if (neighbour && formById(neighbour.formId).court === form.court) {
    const bonus = 3 + (hasEdict(state, 'echo') ? 2 : 0);
    state.kingHp -= bonus;
    log(state, `Echo adjacency: ${form.name} repeats for ${bonus}.`, 'violet');
    toast(state, `ECHO +${bonus}`, 'violet');
  }
}

function applyFace(state, form, power, who) {
  // court effect differs by court, whoever casts
  if (who === 'you') {
    if (form.kind === 'mend') state.hp = Math.min(PLAYER_MAX_HP, state.hp + Math.ceil(power / 3)); // mend is a trickle, not a refill
    else if (form.kind === 'ward') { state.hp = Math.min(PLAYER_MAX_HP, state.hp + Math.ceil(power / 4)); state.kingHp -= Math.ceil(power / 2); }
    else state.kingHp -= power;
    if (form.court === 'ember') { state.kingHp -= 1; log(state, 'Ember burn +1.', 'crimson'); }
    if (form.court === 'tide') { drawTo(state, state.hand.length + 1); log(state, 'Tide draws a card.', 'mint'); }
    if (form.court === 'thorn') { const r = 1 + (hasEdict(state, 'thorn') ? 2 : 0); state.kingHp -= r; log(state, `Thorn reflects ${r}.`, 'violet'); }
    if (form.court === 'gilt') { const g = 1 + (hasEdict(state, 'gilt') ? 2 : 0); state.hp = Math.min(PLAYER_MAX_HP, state.hp + g); log(state, `Gilt armours +${g} life.`, 'amber'); }
    state.stats.dealt += power;
  } else {
    state.hp -= power;
    state.stats.ownDamageTaken += power;
  }
}

// ---- end turn: the King casts the front of YOUR queue back at you ----
export function endTurn(state) {
  const king = KINGS[state.kingIndex];
  state.flash = null; state.lastDamage = null; // overlays expire on the next action
  const inherited = state.queue.length > 0;
  state.phase = 'CAST-BACK';
  for (let n = 0; n < king.casts; n++) {
    const card = state.queue[0];
    if (!card) break;
    const form = formById(card.formId);
    if (form.keyword === 'Anchor' && !card.anchored) {
      card.anchored = true;
      log(state, `${form.name} anchors the queue. He waits.`, 'bone');
      toast(state, '+1 coin · anchor held'); state.coins += 1;
      continue;
    }
    state.queue.shift();
    state.stats.ownCastBack++;
    if (form.keyword === 'Sealed') {
      const pay = 2 + (hasEdict(state, 'sealed') ? 3 : 0);
      state.coins += pay;
      log(state, `Sealed: ${form.name} fizzles in his hands. +${pay} coin.`, 'mint');
      toast(state, `SEALED +${pay} coin`, 'mint');
    } else if (form.keyword === 'Poisoned') {
      state.kingHp -= form.king;
      log(state, `Poisoned gift: he casts ${form.name} and wounds himself −${form.king}.`, 'mint');
      toast(state, `POISON −${form.king} TO HIM`, 'mint');
    } else {
      applyFace(state, form, form.king, 'king');
      state.flash = { text: `HE CASTS YOUR ${form.name.toUpperCase()} −${form.king}`, t: 0 };
      log(state, `He casts YOUR ${form.name} back: −${form.king} life.`, 'crimson');
      if (state.hp > 0) { toast(state, '+1 coin · survived your own spell'); state.coins += 1; }
    }
    state.discard.push(card);
    state.fieldYou = state.fieldYou.filter((t) => t.uid !== card.uid);
    state.fieldKing.push({ uid: card.uid, formId: card.formId });
    if (state.fieldKing.length > 5) state.fieldKing.shift();
    state.lastDamage = { amount: form.king, target: form.keyword === 'Poisoned' ? 'king' : 'you', label: form.name.toUpperCase() };
    state.chain = [{ text: `1 · HE CASTS ${form.baseName.toUpperCase()} ${form.keyword === 'Sealed' ? 'FIZZLES' : `−${form.king}`}`, kind: 'crimson' },
      ...(state.claim?.lie ? [{ text: '2 · LIE INVERTED — TRUE', kind: 'amber' }] : [])];
    if (state.claim?.lie) { state.stats.liesRead++; log(state, 'His lie inverted: the label told the truth.', 'amber'); }
  }
  if (state.kingHp <= 0) return kingDies(state);
  if (state.hp <= 0) return playerDies(state, 'Your own discard pile executed you.');
  state.turn++; state.castsLeft = CASTS_PER_TURN;
  state.phase = inherited ? 'CAST-BACK' : 'MAIN'; // cast-back stays lit until your next cast
  drawTo(state, HAND_SIZE);
  makeClaim(state);
}

function kingDies(state) {
  state.stats.kingsKilled++;
  state.coins += 8; toast(state, '+8 coin · King buried');
  log(state, `${KINGS[state.kingIndex].name} is buried under your spells.`, 'amber');
  if (state.kingIndex >= KINGS.length - 1) {
    state.screen = 'audit'; state.result = 'win';
    return;
  }
  state.kingIndex++;
  // between-Kings draft 1-of-3 (steered) — then a removal choice rides along
  state.draftChoices = [0, 1, 2].map(() => inst(state.rng.weighted(REGISTRY, (f) =>
    (f.rank === 0 ? 6 : f.rank === 1 ? 5 : 2.4) * (state.steerCourt === f.court ? 2.4 : 1)).id));
  state.screen = 'draft';
}
function playerDies(state, cause) {
  state.screen = 'audit'; state.result = 'loss'; state.lossCause = cause;
}
export function pickDraft(state, uid) {
  const card = state.draftChoices.find((c) => c.uid === uid);
  if (card) { state.deck.push(card); log(state, `Drafted ${formById(card.formId).name} into the shared deck.`, 'mint'); }
  offerNodes(state);
}
export function removeFromDeck(state, uid) {
  const i = state.deck.findIndex((c) => c.uid === uid);
  if (i >= 0) { log(state, `Removed ${formById(state.deck[i].formId).name} from the deck forever.`, 'amber'); state.deck.splice(i, 1); }
}

// ---- open information: composition + exact threat count (fair puzzle) ----
export function composition(state) {
  const byCourt = { ember: 0, tide: 0, thorn: 0, gilt: 0 };
  const byRank = [0, 0, 0];
  for (const c of [...state.deck, ...state.hand, ...state.queue, ...state.discard]) {
    const f = formById(c.formId); byCourt[f.court]++; byRank[f.rank]++;
  }
  const threats = state.queue.filter((c) => formById(c.formId).king >= 5).length;
  return { byCourt, byRank, threats, total: state.deck.length + state.hand.length + state.queue.length + state.discard.length };
}

// ---- PLAN strip: knapsack-style subset+order search under a node budget ----
export function planBest(state, nodeBudget = 6000) {
  const hand = state.hand.slice(0, 6);
  let best = { score: -Infinity, seq: [] };
  let nodes = 0;
  const scoreSeq = (seq) => {
    let s = 0;
    seq.forEach((card, i) => {
      const f = formById(card.formId);
      let power = f.you;
      if (f.keyword === 'Heavy' && state.queue.length + i >= 2) power += 4;
      s += power; // damage now
      // his face later, discounted by how deep it is buried
      const depth = state.queue.length + i;
      s -= f.king * (depth === 0 ? 1.15 : depth === 1 ? 0.8 : 0.45);
      if (f.keyword === 'Sealed' || f.keyword === 'Poisoned') s += 3;
      if (f.keyword === 'Free') s += 1;
    });
    return s;
  };
  const walk = (seq, rest, castsUsed) => {
    if (++nodes > nodeBudget) return;
    if (seq.length) {
      const s = scoreSeq(seq);
      if (s > best.score) best = { score: s, seq: [...seq] };
    }
    if (seq.length >= 4) return;
    for (let i = 0; i < rest.length; i++) {
      const f = formById(rest[i].formId);
      const cost = f.keyword === 'Free' ? 0 : 1;
      if (castsUsed + cost > state.castsLeft) continue;
      walk([...seq, rest[i]], rest.filter((_, j) => j !== i), castsUsed + cost);
    }
  };
  walk([], hand, 0);
  return { ...best, nodes };
}

export function gradeRun(state) {
  const s = state.stats;
  const score = s.kingsKilled * 100 + s.dealt - s.ownDamageTaken * 2 + s.buried * 6 + s.liesRead * 4;
  const grade = state.result === 'win' ? (score > 1450 ? 'S' : score > 1200 ? 'A' : 'B')
    : s.kingsKilled >= 6 ? 'C' : s.kingsKilled >= 3 ? 'D' : 'F';
  return { score, grade };
}
