// Procedural painterly ink art: hatching, stippling, fog, rim light, big silhouettes.
// Everything is drawn from seeded strokes at runtime — no image assets, no flat vector,
// no plain geometry. Dark occult funereal palette: near-black, charcoal, bone,
// crimson = danger / the King's face, mint = health / your face, amber sparingly.
import { makeRng, hashStr } from './rng.js';
import { courtOf } from './data.js';

export const PAL = {
  ink: '#0a0908', charcoal: '#171512', panel: '#100e0c', bone: '#e8e0cc', dim: '#9a917c',
  crimson: '#e33b4e', crimsonHot: '#ff5a3c', mint: '#2fd6b5', amber: '#e8b64c', violet: '#b07fe8',
};
export const FONT = '"Arial Narrow","Liberation Sans Narrow",Impact,sans-serif';

export function text(ctx, str, x, y, size, color, align = 'left', weight = 700, spacing = 1) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  try { ctx.letterSpacing = `${spacing}px`; } catch { /* older canvas */ }
  ctx.fillText(str, x, y);
  ctx.restore();
}
export function frame(ctx, x, y, w, h, color = PAL.bone, alpha = 0.55) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); ctx.restore();
}
export function panel(ctx, x, y, w, h, fill = 'rgba(12,10,9,0.88)') {
  ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
  frame(ctx, x, y, w, h);
}

// Layered funereal background: arches, hanging candles, fog bands, stipple grain.
export function drawBackground(ctx, W, H, seed = 7) {
  const rng = makeRng(seed);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#161310'); g.addColorStop(0.55, '#0c0a09'); g.addColorStop(1, '#060505');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // distant arch silhouettes, three depths
  for (let layer = 0; layer < 3; layer++) {
    const baseY = H * (0.62 + layer * 0.14);
    ctx.fillStyle = ['#1d1915', '#141110', '#0d0b0a'][layer];
    for (let x = -30; x < W + 40; x += 74 - layer * 8) {
      const ah = 150 - layer * 34 + rng.range(-16, 16);
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(x, baseY - ah * 0.55);
      ctx.quadraticCurveTo(x + 26, baseY - ah, x + 52, baseY - ah * 0.55);
      ctx.lineTo(x + 52, baseY); ctx.closePath(); ctx.fill();
    }
  }
  // candle glows
  for (let i = 0; i < 26; i++) {
    const x = rng.next() * W, y = H * 0.25 + rng.next() * H * 0.7, r = 14 + rng.next() * 30;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, 'rgba(232,182,76,0.20)'); rg.addColorStop(1, 'rgba(232,182,76,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,140,0.85)';
    ctx.beginPath(); ctx.ellipse(x, y, 1.6, 3.4, 0, 0, 7); ctx.fill();
  }
  // fog bands
  for (let i = 0; i < 5; i++) {
    const y = H * (0.3 + i * 0.16);
    const fg = ctx.createLinearGradient(0, y - 18, 0, y + 18);
    fg.addColorStop(0, 'rgba(200,205,190,0)'); fg.addColorStop(0.5, 'rgba(200,205,190,0.055)');
    fg.addColorStop(1, 'rgba(200,205,190,0)');
    ctx.fillStyle = fg; ctx.fillRect(0, y - 18, W, 36);
  }
  // stipple grain + hatching in the dark
  ctx.fillStyle = 'rgba(232,224,204,0.10)';
  for (let i = 0; i < 900; i++) ctx.fillRect(rng.next() * W, rng.next() * H, 1, 1);
  ctx.strokeStyle = 'rgba(232,224,204,0.05)'; ctx.lineWidth = 1;
  for (let i = 0; i < 70; i++) {
    const x = rng.next() * W, y = rng.next() * H;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 9, y + 5); ctx.stroke();
  }
  // vignette
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

// Hatch-fill a path: diagonal engraving lines clipped inside, plus stipple.
function hatch(ctx, pathFn, color, seed, density = 26) {
  const rng = makeRng(seed);
  ctx.save(); pathFn(); ctx.clip();
  ctx.strokeStyle = color; ctx.lineWidth = 1;
  const b = ctx.canvas;
  for (let i = 0; i < density * 3; i++) {
    const x = rng.next() * b.width, y = rng.next() * b.height;
    ctx.globalAlpha = 0.12 + rng.next() * 0.3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 7, y + 4); ctx.stroke();
  }
  ctx.globalAlpha = 0.5; ctx.fillStyle = color;
  for (let i = 0; i < density * 6; i++) ctx.fillRect(rng.next() * b.width, rng.next() * b.height, 1.2, 1.2);
  ctx.restore(); ctx.globalAlpha = 1;
}

// The King: masked, faceless, exaggerated silhouette; his crown is made of YOUR
// discarded cards fanned behind the bone mask. Crimson eyes, pale rim light.
export function drawKing(ctx, x, y, w, h, opts = {}) {
  const cx = x + w / 2, rng = makeRng(opts.seed ?? 99);
  ctx.save();
  // aura
  const ag = ctx.createRadialGradient(cx, y + h * 0.4, 4, cx, y + h * 0.4, w * 0.85);
  ag.addColorStop(0, opts.boss ? 'rgba(227,59,78,0.30)' : 'rgba(227,59,78,0.18)');
  ag.addColorStop(1, 'rgba(227,59,78,0)');
  ctx.fillStyle = ag; ctx.fillRect(x - w * 0.4, y - h * 0.2, w * 1.8, h * 1.3);
  // crown of discarded cards, fanned
  for (let i = -4; i <= 4; i++) {
    ctx.save();
    ctx.translate(cx, y + h * 0.30); ctx.rotate(i * 0.21);
    const cw = w * 0.20, ch = h * 0.34;
    ctx.fillStyle = i % 2 ? '#241d18' : '#2e241c';
    ctx.strokeStyle = 'rgba(232,224,204,0.75)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.rect(-cw / 2, -ch, cw, ch); ctx.fill(); ctx.stroke();
    ctx.fillStyle = i % 3 === 0 ? PAL.crimson : i % 3 === 1 ? PAL.mint : PAL.amber;
    ctx.beginPath(); ctx.arc(0, -ch * 0.62, cw * 0.16, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(232,224,204,0.35)';
    for (let l = 0; l < 3; l++) { ctx.beginPath(); ctx.moveTo(-cw * 0.32, -ch * (0.38 - l * 0.11)); ctx.lineTo(cw * 0.32, -ch * (0.38 - l * 0.11)); ctx.stroke(); }
    ctx.restore();
  }
  // robe: huge bell silhouette with ragged hem
  const robe = () => {
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.16, y + h * 0.34);
    ctx.bezierCurveTo(cx - w * 0.52, y + h * 0.52, cx - w * 0.46, y + h * 0.86, cx - w * 0.50, y + h);
    for (let i = 0; i <= 8; i++) ctx.lineTo(cx - w * 0.5 + (w * i) / 8, y + h - (i % 2 ? h * 0.035 : 0));
    ctx.bezierCurveTo(cx + w * 0.46, y + h * 0.86, cx + w * 0.52, y + h * 0.52, cx + w * 0.16, y + h * 0.34);
    ctx.closePath();
  };
  robe(); ctx.fillStyle = '#191411'; ctx.fill();
  hatch(ctx, robe, PAL.bone, (opts.seed ?? 99) + 5, 40);
  robe(); ctx.strokeStyle = 'rgba(232,224,204,0.5)'; ctx.lineWidth = 1.4; ctx.stroke();
  // crimson sash + bone clasps
  ctx.strokeStyle = PAL.crimson; ctx.lineWidth = Math.max(2, w * 0.03);
  ctx.beginPath(); ctx.moveTo(cx - w * 0.30, y + h * 0.58); ctx.quadraticCurveTo(cx, y + h * 0.68, cx + w * 0.30, y + h * 0.56); ctx.stroke();
  for (let i = -1; i <= 1; i++) {
    ctx.fillStyle = PAL.bone;
    ctx.beginPath(); ctx.arc(cx + i * w * 0.17, y + h * (0.63 - Math.abs(i) * 0.03), w * 0.028, 0, 7); ctx.fill();
  }
  // long arms reaching toward the queue
  ctx.strokeStyle = '#191411'; ctx.lineWidth = w * 0.11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - w * 0.34, y + h * 0.52); ctx.quadraticCurveTo(cx - w * 0.62, y + h * 0.66, cx - w * 0.58, y + h * 0.84); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + w * 0.34, y + h * 0.52); ctx.quadraticCurveTo(cx + w * 0.62, y + h * 0.66, cx + w * 0.58, y + h * 0.84); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,224,204,0.35)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(cx - w * 0.40, y + h * 0.50); ctx.quadraticCurveTo(cx - w * 0.66, y + h * 0.66, cx - w * 0.62, y + h * 0.84); ctx.stroke();
  // bone mask: elongated, faceless, two crimson eye slits
  const mw = w * 0.30, mh = h * 0.34, mx = cx - mw / 2, my = y + h * 0.16;
  const mask = () => {
    ctx.beginPath();
    ctx.moveTo(mx, my + mh * 0.18);
    ctx.quadraticCurveTo(cx, my - mh * 0.10, mx + mw, my + mh * 0.18);
    ctx.quadraticCurveTo(mx + mw * 0.92, my + mh * 0.78, cx, my + mh);
    ctx.quadraticCurveTo(mx + mw * 0.08, my + mh * 0.78, mx, my + mh * 0.18);
    ctx.closePath();
  };
  mask();
  const mg = ctx.createLinearGradient(mx, my, mx + mw, my + mh);
  mg.addColorStop(0, '#f2ead2'); mg.addColorStop(0.6, '#cfc3a4'); mg.addColorStop(1, '#8d8268');
  ctx.fillStyle = mg; ctx.fill();
  hatch(ctx, mask, '#5c5340', (opts.seed ?? 99) + 9, 18);
  mask(); ctx.strokeStyle = 'rgba(10,9,8,0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
  // cracks
  ctx.strokeStyle = 'rgba(60,52,38,0.8)'; ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    let px = mx + mw * (0.25 + rng.next() * 0.5), py = my + mh * rng.next() * 0.4;
    ctx.beginPath(); ctx.moveTo(px, py);
    for (let s = 0; s < 3; s++) { px += rng.range(-6, 6); py += mh * 0.13; ctx.lineTo(px, py); }
    ctx.stroke();
  }
  // eyes
  for (const s of [-1, 1]) {
    const ex = cx + s * mw * 0.22, ey = my + mh * 0.42;
    const eg = ctx.createRadialGradient(ex, ey, 0, ex, ey, mw * 0.20);
    eg.addColorStop(0, 'rgba(255,90,60,0.95)'); eg.addColorStop(1, 'rgba(227,59,78,0)');
    ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ex, ey, mw * 0.20, 0, 7); ctx.fill();
    ctx.fillStyle = '#1a0508';
    ctx.beginPath(); ctx.ellipse(ex, ey, mw * 0.11, mh * 0.045, s * 0.25, 0, 7); ctx.fill();
    ctx.fillStyle = PAL.crimsonHot;
    ctx.beginPath(); ctx.arc(ex, ey, Math.max(1.6, mw * 0.035), 0, 7); ctx.fill();
  }
  // mouth slit, stitched
  ctx.strokeStyle = '#3a332a'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(cx - mw * 0.20, my + mh * 0.76); ctx.quadraticCurveTo(cx, my + mh * 0.80, cx + mw * 0.20, my + mh * 0.76); ctx.stroke();
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(cx + i * mw * 0.09, my + mh * 0.72); ctx.lineTo(cx + i * mw * 0.09, my + mh * 0.82); ctx.stroke();
  }
  ctx.restore();
}

// Card motif silhouettes — original shapes per base spell, court-tinted, hatched.
export function drawMotif(ctx, motif, x, y, w, h, color, seed) {
  const rng = makeRng(seed);
  const cx = x + w / 2, cy = y + h / 2, s = Math.min(w, h);
  ctx.save();
  // glow pool
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, s * 0.75);
  g.addColorStop(0, color + '55'); g.addColorStop(1, color + '00');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#0d0b0a'; ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.2, s * 0.03);
  const shape = (fn) => { ctx.beginPath(); fn(); ctx.fill(); ctx.stroke(); };
  switch (motif) {
    case 'meteor': case 'plague':
      shape(() => { ctx.arc(cx - s * 0.08, cy + s * 0.10, s * 0.30, 0, 7); });
      ctx.strokeStyle = color;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(cx + s * 0.05, cy - s * 0.05 + i * s * 0.09); ctx.lineTo(cx + s * (0.42 - i * 0.04), cy - s * (0.44 - i * 0.07)); ctx.stroke(); }
      break;
    case 'bell': case 'bell9':
      shape(() => { ctx.moveTo(cx - s * 0.30, cy + s * 0.30); ctx.quadraticCurveTo(cx - s * 0.28, cy - s * 0.34, cx, cy - s * 0.40); ctx.quadraticCurveTo(cx + s * 0.28, cy - s * 0.34, cx + s * 0.30, cy + s * 0.30); ctx.closePath(); });
      ctx.beginPath(); ctx.arc(cx, cy + s * 0.40, s * 0.09, 0, 7); ctx.fillStyle = color; ctx.fill();
      break;
    case 'moth': case 'insect':
      for (const d of [-1, 1]) shape(() => { ctx.ellipse(cx + d * s * 0.24, cy - s * 0.10, s * 0.26, s * 0.15, d * -0.6, 0, 7); });
      shape(() => { ctx.ellipse(cx, cy + s * 0.08, s * 0.09, s * 0.34, 0, 0, 7); });
      break;
    case 'tower': case 'choir':
      shape(() => { ctx.rect(cx - s * 0.20, cy - s * 0.42, s * 0.40, s * 0.84); });
      ctx.fillStyle = color;
      for (let i = 0; i < 3; i++) ctx.fillRect(cx - s * 0.06, cy - s * 0.30 + i * s * 0.26, s * 0.12, s * 0.15);
      break;
    case 'wave':
      ctx.lineWidth = Math.max(2, s * 0.07);
      for (let r = 0; r < 3; r++) {
        ctx.beginPath();
        for (let i = 0; i <= 20; i++) { const px = x + (w * i) / 20; const py = cy - s * 0.24 + r * s * 0.24 + Math.sin(i * 0.9 + r) * s * 0.07; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
        ctx.stroke();
      }
      break;
    case 'key':
      ctx.lineWidth = Math.max(2.4, s * 0.08);
      ctx.beginPath(); ctx.arc(cx - s * 0.16, cy - s * 0.16, s * 0.20, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - s * 0.02, cy - s * 0.02); ctx.lineTo(cx + s * 0.34, cy + s * 0.34); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + s * 0.20, cy + s * 0.20); ctx.lineTo(cx + s * 0.34, cy + s * 0.12); ctx.stroke();
      break;
    case 'chalice':
      shape(() => { ctx.moveTo(cx - s * 0.30, cy - s * 0.36); ctx.quadraticCurveTo(cx, cy + s * 0.16, cx + s * 0.30, cy - s * 0.36); ctx.closePath(); });
      ctx.beginPath(); ctx.moveTo(cx, cy + s * 0.02); ctx.lineTo(cx, cy + s * 0.34); ctx.moveTo(cx - s * 0.20, cy + s * 0.40); ctx.lineTo(cx + s * 0.20, cy + s * 0.40); ctx.stroke();
      break;
    case 'thorn': case 'tree':
      ctx.lineWidth = Math.max(2, s * 0.06);
      ctx.beginPath(); ctx.moveTo(cx, cy + s * 0.44); ctx.quadraticCurveTo(cx - s * 0.10, cy, cx + s * 0.06, cy - s * 0.44); ctx.stroke();
      for (let i = 0; i < 6; i++) { const py = cy + s * 0.36 - i * s * 0.14; const d = i % 2 ? 1 : -1; ctx.beginPath(); ctx.moveTo(cx, py); ctx.lineTo(cx + d * s * 0.30, py - s * 0.16); ctx.stroke(); }
      break;
    case 'coin':
      shape(() => { ctx.arc(cx, cy, s * 0.36, 0, 7); });
      shape(() => { ctx.arc(cx, cy, s * 0.26, 0, 7); });
      text(ctx, '✦', cx, cy + 1, s * 0.34, color, 'center');
      break;
    case 'serpent':
      ctx.lineWidth = Math.max(3, s * 0.11); ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) { const t = i / 24; const px = cx + Math.sin(t * 6.2) * s * 0.26; const py = cy + s * 0.42 - t * s * 0.84; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.strokeStyle = '#0d0b0a'; ctx.stroke();
      ctx.lineWidth = Math.max(1.4, s * 0.045); ctx.strokeStyle = color; ctx.stroke();
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(cx + Math.sin(6.2) * s * 0.26, cy - s * 0.42, s * 0.07, 0, 7); ctx.fill();
      break;
    case 'candle':
      shape(() => { ctx.rect(cx - s * 0.14, cy - s * 0.05, s * 0.28, s * 0.48); });
      ctx.fillStyle = PAL.amber; ctx.beginPath(); ctx.ellipse(cx, cy - s * 0.24, s * 0.09, s * 0.18, 0, 0, 7); ctx.fill();
      break;
    case 'mirror': case 'effigy':
      shape(() => { ctx.ellipse(cx, cy - s * 0.06, s * 0.26, s * 0.36, 0, 0, 7); });
      ctx.beginPath(); ctx.moveTo(cx, cy + s * 0.30); ctx.lineTo(cx, cy + s * 0.46); ctx.stroke();
      break;
    case 'eye':
      shape(() => { ctx.moveTo(cx - s * 0.42, cy); ctx.quadraticCurveTo(cx, cy - s * 0.40, cx + s * 0.42, cy); ctx.quadraticCurveTo(cx, cy + s * 0.40, cx - s * 0.42, cy); });
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(cx, cy, s * 0.15, 0, 7); ctx.fill();
      ctx.fillStyle = '#0a0908'; ctx.beginPath(); ctx.arc(cx, cy, s * 0.07, 0, 7); ctx.fill();
      break;
    case 'crown':
      shape(() => { ctx.moveTo(cx - s * 0.40, cy + s * 0.28); ctx.lineTo(cx - s * 0.40, cy - s * 0.22); ctx.lineTo(cx - s * 0.18, cy + s * 0.02); ctx.lineTo(cx, cy - s * 0.38); ctx.lineTo(cx + s * 0.18, cy + s * 0.02); ctx.lineTo(cx + s * 0.40, cy - s * 0.22); ctx.lineTo(cx + s * 0.40, cy + s * 0.28); ctx.closePath(); });
      break;
    case 'blade':
      shape(() => { ctx.moveTo(cx - s * 0.10, cy + s * 0.42); ctx.lineTo(cx + s * 0.30, cy - s * 0.40); ctx.lineTo(cx + s * 0.40, cy - s * 0.28); ctx.lineTo(cx + s * 0.02, cy + s * 0.42); ctx.closePath(); });
      break;
    case 'noose':
      ctx.lineWidth = Math.max(2.4, s * 0.07);
      ctx.beginPath(); ctx.moveTo(cx, y + 2); ctx.lineTo(cx, cy - s * 0.18); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.14, s * 0.20, s * 0.30, 0, 0, 7); ctx.stroke();
      break;
    case 'halo':
      ctx.lineWidth = Math.max(2.4, s * 0.07);
      ctx.beginPath(); ctx.ellipse(cx, cy - s * 0.18, s * 0.34, s * 0.13, -0.15, 0, 7); ctx.stroke();
      shape(() => { ctx.ellipse(cx, cy + s * 0.18, s * 0.16, s * 0.24, 0, 0, 7); });
      break;
    case 'umbrella':
      shape(() => { ctx.arc(cx, cy + s * 0.05, s * 0.42, Math.PI, 0); ctx.closePath(); });
      ctx.beginPath(); ctx.moveTo(cx, cy - s * 0.37); ctx.lineTo(cx, cy + s * 0.34); ctx.quadraticCurveTo(cx, cy + s * 0.46, cx + s * 0.14, cy + s * 0.42); ctx.stroke();
      break;
    default:
      shape(() => { ctx.arc(cx, cy, s * 0.32, 0, 7); });
  }
  // engraving hatch over the motif area + stipple
  ctx.strokeStyle = 'rgba(232,224,204,0.16)'; ctx.lineWidth = 1;
  for (let i = 0; i < 34; i++) {
    const px = x + rng.next() * w, py = y + rng.next() * h;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 6, py + 3.5); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(232,224,204,0.35)';
  for (let i = 0; i < 60; i++) ctx.fillRect(x + rng.next() * w, y + rng.next() * h, 1.1, 1.1);
  ctx.restore();
}

// A portrait card: hairline bone frame, black interior, art fills the card,
// attack crimson bottom-left, health/value mint bottom-right, keyword + court colour.
export function drawCard(ctx, form, x, y, w, h, opts = {}) {
  const court = courtOf(form.court);
  ctx.save();
  if (opts.lift) { ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6; }
  ctx.fillStyle = '#0b0a09'; ctx.fillRect(x, y, w, h);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  // art fills most of the card
  drawMotif(ctx, form.motif, x + 3, y + h * 0.20, w - 6, h * 0.58, court.color, form.artSeed);
  // court colour band + hairline frame
  ctx.fillStyle = court.color; ctx.fillRect(x, y, w, 3);
  frame(ctx, x, y, w, h, opts.selected ? PAL.amber : PAL.bone, opts.selected ? 1 : 0.65);
  if (opts.selected) frame(ctx, x - 2, y - 2, w + 4, h + 4, PAL.amber, 0.8);
  // name (condensed uppercase, wrapped to 2 lines max, shrunk to fit the frame)
  let nameSize = Math.max(8, Math.min(12, w * 0.145));
  const words = form.name.toUpperCase().split(' ');
  const lines = [''];
  for (const wd of words) {
    if ((lines[lines.length - 1] + ' ' + wd).trim().length > (w > 95 ? 14 : 9) && lines.length < 2) lines.push(wd);
    else lines[lines.length - 1] = (lines[lines.length - 1] + ' ' + wd).trim();
  }
  ctx.font = `800 ${nameSize}px ${FONT}`;
  while (nameSize > 7.5 && lines.some((ln) => ctx.measureText(ln).width > w - 8)) {
    nameSize -= 0.5;
    ctx.font = `800 ${nameSize}px ${FONT}`;
  }
  lines.forEach((ln, i) => text(ctx, ln, x + w / 2, y + 10 + i * (nameSize + 1), nameSize, PAL.bone, 'center', 800, 0.2));
  // court + rank + cost pips top corners
  text(ctx, `${court.name} ${'I'.repeat(form.rank + 1)}`, x + w / 2, y + h * 0.705, Math.max(7, w * 0.105), court.color, 'center', 800, 1.2);
  // keyword tag
  const kwColor = { Sealed: '#8ff5dd', Poisoned: '#b6e34c', Anchor: '#7fb2e8', Free: PAL.amber, Heavy: '#ff7a5c', Echo: PAL.violet }[form.keyword];
  text(ctx, form.keyword.toUpperCase(), x + w / 2, y + h * 0.80, Math.max(7.5, w * 0.12), kwColor, 'center', 800, 1.4);
  // two faces: your power mint right, his crimson left — big bold numbers
  const numSize = Math.max(15, w * 0.30);
  text(ctx, `−${form.king}`, x + w * 0.20, y + h * 0.905, numSize, PAL.crimson, 'center', 900, 0);
  text(ctx, `${form.you}`, x + w * 0.80, y + h * 0.905, numSize, PAL.mint, 'center', 900, 0);
  text(ctx, 'HIS', x + w * 0.20, y + h - 5, 6, PAL.dim, 'center', 700, 1);
  text(ctx, 'YOURS', x + w * 0.80, y + h - 5, 6, PAL.dim, 'center', 700, 1);
  if (opts.dim) { ctx.fillStyle = 'rgba(5,4,4,0.55)'; ctx.fillRect(x, y, w, h); }
  ctx.restore();
}

// Hidden card: glowing sigil, but the threat-category colour still shows.
export function drawSigilCard(ctx, x, y, w, h, color, label) {
  ctx.save();
  ctx.fillStyle = '#0b0a09'; ctx.fillRect(x, y, w, h);
  frame(ctx, x, y, w, h, PAL.bone, 0.6);
  const cx = x + w / 2, cy = y + h * 0.44;
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, w * 0.7);
  g.addColorStop(0, color + '66'); g.addColorStop(1, color + '00');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = color; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(cx, cy, w * 0.26, 0, 7); ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i <= 5; i++) {
    const a = -Math.PI / 2 + (i * 4 * Math.PI) / 5;
    const px = cx + Math.cos(a) * w * 0.26, py = cy + Math.sin(a) * w * 0.26;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.stroke();
  if (label) text(ctx, label, cx, y + h * 0.85, Math.max(7.5, w * 0.13), color, 'center', 800, 1.2);
  ctx.restore();
}

export function targetingLine(ctx, x1, y1, x2, y2, color = PAL.crimsonHot) {
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
  ctx.shadowColor = color; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - 34, x2, y2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x2, y2, 4, 0, 7); ctx.fill();
  ctx.restore();
}
export { hashStr };
