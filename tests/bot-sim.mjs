// Headless proof: registry size, determinism (same seed = same run), bot completes runs.
import { REGISTRY } from '../game/src/data.js';
import { newRun, startPacks, pickFromPack, chooseNode, castCard, endTurn, pickDraft, planBest } from '../game/src/sim.js';
import { formById } from '../game/src/data.js';

function autoPlay(seed) {
  const s = newRun(seed);
  startPacks(s);
  let guard = 0;
  while (s.screen !== 'audit' && guard++ < 600) {
    if (s.screen === 'packs') pickFromPack(s, [...s.packPicks].sort((a, b) => formById(b.formId).you - formById(a.formId).you)[0].uid);
    else if (s.screen === 'node') chooseNode(s, 0);
    else if (s.screen === 'draft') pickDraft(s, s.draftChoices[0].uid);
    else if (s.screen === 'duel') { for (const c of planBest(s).seq) castCard(s, c.uid); endTurn(s); }
    else break;
  }
  return s;
}
const fingerprint = (s) => JSON.stringify([s.result, s.hp, s.stats, s.kingIndex, s.coins]);

console.log('registry forms:', REGISTRY.length);
if (REGISTRY.length !== 288) throw new Error('registry must be 24x4x3=288');
const a = autoPlay(20261218), b = autoPlay(20261218);
console.log('seed 20261218 run A:', fingerprint(a));
console.log('seed 20261218 run B:', fingerprint(b));
if (fingerprint(a) !== fingerprint(b)) throw new Error('determinism broken');
let wins = 0, losses = 0;
for (let i = 0; i < 60; i++) {
  const s = autoPlay(1000 + i * 7919);
  if (s.screen !== 'audit') throw new Error(`run ${i} did not finish (screen=${s.screen})`);
  if (s.result === 'win') wins++; else losses++;
}
console.log(`60 bot runs finished: ${wins} wins, ${losses} losses`);
console.log('ALL TESTS PASS');
