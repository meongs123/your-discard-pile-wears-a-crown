// Seeded deterministic RNG (mulberry32) + Fisher-Yates shuffle + weighted pick.
// The whole simulation runs on these: same seed + same choices = same run, always.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (n) => Math.floor(next() * n),
    range: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    shuffle(arr) { // Fisher-Yates, in place, seeded
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    },
    weighted(items, weightOf) { // weighted random by cumulative weights
      let total = 0;
      for (const it of items) total += weightOf(it);
      let roll = next() * total;
      for (const it of items) { roll -= weightOf(it); if (roll <= 0) return it; }
      return items[items.length - 1];
    },
  };
}
// Small string hash so art variation is stable per card form without touching the sim RNG.
export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
