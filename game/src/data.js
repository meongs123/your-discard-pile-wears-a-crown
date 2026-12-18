// Content registry: 24 base spells x 4 courts x 3 ranks = 288 inherited forms.
// Every strip number in the game is read from REGISTRY.length, never typed by hand.
// Courts differ in EFFECT, not just colour: Ember burns, Tide draws, Thorn reflects,
// Gilt armours. Each form is two-faced: your face (mint) and the King's face (crimson,
// weaker — or a poisoned gift that turns on him).
import { hashStr } from './rng.js';

export const COURTS = [
  { id: 'ember', name: 'EMBER', color: '#E92345', glow: '#FA168D', verb: 'burns +1 more' },
  { id: 'tide', name: 'TIDE', color: '#145DE4', glow: '#00E9FF', verb: 'draws a card' },
  { id: 'thorn', name: 'THORN', color: '#8129F2', glow: '#FA168D', verb: 'reflects 1 back' },
  { id: 'gilt', name: 'GILT', color: '#c78a00', glow: '#FFD82E', verb: 'armours +1 life' },
];
export const courtOf = (id) => COURTS.find((c) => c.id === id);

export const KEYWORDS = {
  Sealed: { icon: '▣', color: '#8ff5dd', text: 'The King cannot cast it. It fizzles at the front of the queue.' },
  Poisoned: { icon: '☠', color: '#b6e34c', text: 'When the King casts it, it wounds HIM instead of you.' },
  Anchor: { icon: '⚓', color: '#7fb2e8', text: 'It holds the queue one extra turn. Everything behind it waits.' },
  Free: { icon: '✦', color: '#ffd98a', text: 'Casting it does not count toward your 3 cards a turn.' },
  Heavy: { icon: '▼', color: '#ff7a5c', text: 'Buried behind 2+ cards it hits +4. The King inherits the weight too.' },
  Echo: { icon: '◎', color: '#d3aaff', text: 'Beside a card of its own court in the queue, it repeats for 3.' },
};

// 24 original base spells: [name, base power, motif, keyword, kind]
// kind: strike (damage), mend (heal self), ward (shield), hex (damage + curse coin)
const BASES = [
  ['Grave Meteor', 9, 'meteor', 'Heavy', 'strike'],
  ['Widow Bell', 4, 'bell', 'Echo', 'strike'],
  ['Moth Confession', 3, 'moth', 'Free', 'hex'],
  ['Iron Psalm', 4, 'tower', 'Anchor', 'ward'],
  ['Salt Confetti', 2, 'wave', 'Free', 'strike'],
  ['Coffin Key', 5, 'key', 'Sealed', 'strike'],
  ['Sour Vintage', 3, 'chalice', 'Poisoned', 'mend'],
  ['Thorn Abacus', 4, 'thorn', 'Echo', 'strike'],
  ['Funeral Coin', 3, 'coin', 'Free', 'hex'],
  ['Pale Serpent', 6, 'serpent', 'Poisoned', 'strike'],
  ['Candle Tax', 3, 'candle', 'Anchor', 'hex'],
  ['Bone Orchard', 4, 'tree', 'Heavy', 'mend'],
  ['Mirror Widow', 5, 'mirror', 'Echo', 'ward'],
  ['Ash Confession', 4, 'eye', 'Sealed', 'hex'],
  ['Drowned Crown', 6, 'crown', 'Heavy', 'strike'],
  ['Paper Guillotine', 6, 'blade', 'Sealed', 'strike'],
  ['Velvet Noose', 4, 'noose', 'Anchor', 'strike'],
  ['Saint of Static', 3, 'halo', 'Echo', 'mend'],
  ['Gilt Termite', 3, 'insect', 'Poisoned', 'hex'],
  ['Hollow Choir', 5, 'choir', 'Echo', 'strike'],
  ['Wax Effigy', 4, 'effigy', 'Poisoned', 'ward'],
  ['Last Umbrella', 3, 'umbrella', 'Anchor', 'ward'],
  ['Confetti Plague', 4, 'plague', 'Free', 'strike'],
  ['The Ninth Bell', 7, 'bell9', 'Heavy', 'strike'],
];

const RANK_NAMES = ['I', 'II', 'III'];
const RANK_MULT = [1, 1.5, 2.1];

function buildRegistry() {
  const forms = [];
  for (const court of COURTS) {
    BASES.forEach(([name, power, motif, keyword, kind], bi) => {
      for (let rank = 0; rank < 3; rank++) {
        const you = Math.max(1, Math.round(power * RANK_MULT[rank]));
        // The King's face: 90% of yours — nearly full strength. Poisoned gifts turn inward.
        const king = keyword === 'Poisoned' ? Math.max(2, Math.round(you * 0.55))
          : keyword === 'Sealed' ? 0
          : Math.max(1, Math.round(you * 0.9));
        forms.push({
          id: `${court.id}-${bi}-${rank}`,
          name: rank === 0 ? name : `${name} ${RANK_NAMES[rank]}`,
          baseName: name, court: court.id, rank, motif, keyword, kind,
          cost: rank + 1, you, king,
          artSeed: hashStr(`${court.id}:${name}:${rank}`),
        });
      }
    });
  }
  return forms;
}
export const REGISTRY = buildRegistry();
export const formById = (id) => REGISTRY.find((f) => f.id === id);

// 9 Kings of the campaign. Boss every third; the last casts two cards a turn.
export const KINGS = [
  { name: 'KING OF RECEIPTS', hp: 34, casts: 1, lie: 0.25, trait: 'counts every coin twice' },
  { name: 'THE PALE ACCOUNTANT', hp: 38, casts: 1, lie: 0.3, trait: 'his claims invert when false' },
  { name: 'BOSS · MOTHER OF QUEUES', hp: 60, casts: 1, lie: 0.4, trait: 'the queue hurries for her', boss: true },
  { name: 'KING OF WET ASH', hp: 52, casts: 1, lie: 0.35, trait: 'burns what he inherits' },
  { name: 'THE UNBURIED', hp: 56, casts: 1, lie: 0.45, trait: 'poison tastes like wine to him' },
  { name: 'BOSS · THE NINTH BELLKEEPER', hp: 82, casts: 1, lie: 0.5, trait: 'every bell is a countdown', boss: true },
  { name: 'KING OF SMALL PRINT', hp: 64, casts: 1, lie: 0.5, trait: 'read his labels, not his mouth' },
  { name: 'THE LAST EXECUTOR', hp: 74, casts: 1, lie: 0.55, trait: 'your will, read aloud, at you' },
  { name: 'FINAL · YOUR DISCARD PILE', hp: 104, casts: 2, lie: 0.6, trait: 'it wears the crown. It casts twice.', boss: true },
];

// Crown Edicts: persistent run modifiers, always attributed in the inspector.
export const EDICTS = [
  { id: 'heavy-crown', name: 'EDICT: HEAVY CROWN', text: 'Heavy cards hit +2 more when buried.', apply: 'heavy' },
  { id: 'mint-tithe', name: 'EDICT: MINT TITHE', text: '+1 coin on every cast you make.', apply: 'coin' },
  { id: 'thorn-diadem', name: 'EDICT: THORN DIADEM', text: 'Thorn reflects +2 more.', apply: 'thorn' },
  { id: 'sealed-vault', name: 'EDICT: SEALED VAULT', text: 'Sealed fizzles pay +3 coins.', apply: 'sealed' },
  { id: 'gilt-mercy', name: 'EDICT: GILT MERCY', text: 'Gilt armours +2 more life.', apply: 'gilt' },
  { id: 'echo-chapel', name: 'EDICT: ECHO CHAPEL', text: 'Echo repeats for +2 more.', apply: 'echo' },
];
