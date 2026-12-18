// Procedural WebAudio: bell tolls, card snaps, coin ticks. No audio assets.
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), a.currentTime + dur);
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
}
export const sfx = {
  cast: () => { tone(520, 0.12, 'triangle', 0.07, 240); tone(1560, 0.06, 'sine', 0.03); },
  coin: () => tone(1980, 0.09, 'square', 0.025),
  bell: () => { tone(196, 0.9, 'sine', 0.12); tone(294, 0.7, 'sine', 0.06); tone(587, 0.4, 'sine', 0.03); },
  hurt: () => tone(140, 0.35, 'sawtooth', 0.09, -70),
  seal: () => { tone(880, 0.2, 'sine', 0.06); tone(1320, 0.3, 'sine', 0.05); },
  win: () => [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'triangle', 0.08), i * 130)),
};
