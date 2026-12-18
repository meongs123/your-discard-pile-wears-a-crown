// Procedural painterly art, v2: BRIGHT funereal dusk. Bone/amber sky, layered
// arches, lanterns, pale fog — no black voids. Cards are FILLED multi-part
// illustrations (court gradient body, cream motif mass, hatching, rim light),
// never neon line icons. Crimson = danger / his face, mint = yours, amber = gold.
import { makeRng, hashStr } from './rng.js';
import { courtOf } from './data.js';

export const PAL = {
  ink: '#241318', charcoal: '#3a2230', panel: 'rgba(46,26,34,0.92)', bone: '#f7ecd2',
  dim: '#d8c9a8', crimson: '#e33b4e', crimsonHot: '#ff5a3c', mint: '#2fd6b5',
  amber: '#f0b84a', violet: '#c99aff', darkText: '#2a1420',
};
export const FONT = '"Arial Narrow","Liberation Sans Narrow","Noto Sans Condensed",Impact,sans-serif';

// Per-court filled palettes: [top, mid, bottom, motifCream, deep]
const COURT_ART = {
  ember: ['#ff9a5c', '#e33b4e', '#7e1a33', '#ffe9c9', '#4a0f22'],
  tide: ['#7df0d4', '#1fbfa5', '#0d6e72', '#eafff6', '#073f47'],
  thorn: ['#e0b3ff', '#9b5de5', '#4c2a85', '#f6eaff', '#2a1550'],
  gilt: ['#ffe29a', '#f0b84a', '#a86a14', '#fff6da', '#5e3c08'],
};

export function text(ctx, str, x, y, size, color, align = 'left', weight = 700, spacing = 1) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  try { ctx.letterSpacing = `${spacing}px`; } catch { /* older canvas */ }
  ctx.fillText(str, x, y);
  ctx.restore();
}
export function frame(ctx, x, y, w, h, color = PAL.bone, alpha = 0.8, lw = 1.2) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = lw;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); ctx.restore();
}
export function panel(ctx, x, y, w, h, fill = PAL.panel) {
  ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
  frame(ctx, x, y, w, h, PAL.amber, 0.75);
  frame(ctx, x + 3, y + 3, w - 6, h - 6, PAL.bone, 0.22);
}
// Bright bone plate with dark text — the thumbnail-readable label surface.
export function plate(ctx, x, y, w, h, fill = '#f7ecd2', edge = PAL.crimson) {
  ctx.save();
  ctx.shadowColor = 'rgba(20,5,10,0.55)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
  ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
  ctx.restore();
  frame(ctx, x, y, w, h, edge, 1, 2);
}

// Layered bright dusk: amber-bone sky, huge pale sun, plum arches with rim
// edges, hanging lanterns, light fog, stipple. Nothing is a dark empty field.
export function drawBackground(ctx, W, H, seed = 7) {
  const rng = makeRng(seed);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#f6cf92'); g.addColorStop(0.34, '#e8906a');
  g.addColorStop(0.62, '#9c4a56'); g.addColorStop(1, '#4a2438');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // huge pale sun disc, upper right behind the King
  const sg = ctx.createRadialGradient(W * 0.82, H * 0.20, 8, W * 0.82, H * 0.20, 190);
  sg.addColorStop(0, 'rgba(255,244,205,0.98)'); sg.addColorStop(0.42, 'rgba(255,214,140,0.75)');
  sg.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.20, 190, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.20, 62, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,150,0.8)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(W * 0.82, H * 0.20, 74, 0, 7); ctx.stroke();
  // cloud / smoke bands, light
  for (let i = 0; i < 7; i++) {
    const y = 18 + i * 34 + rng.range(-8, 8);
    ctx.fillStyle = `rgba(255,232,200,${0.10 + rng.next() * 0.13})`;
    for (let j = 0; j < 5; j++) {
      ctx.beginPath();
      ctx.ellipse(rng.next() * W, y, 70 + rng.next() * 110, 7 + rng.next() * 8, 0, 0, 7);
      ctx.fill();
    }
  }
  // distant funereal arches, three depths, warm plum with pale rim on top edge
  const layers = [
    { base: 0.66, col: '#8a4a58', rim: 'rgba(255,220,170,0.55)', ah: 210, step: 92 },
    { base: 0.80, col: '#65344a', rim: 'rgba(255,205,150,0.45)', ah: 175, step: 78 },
    { base: 0.96, col: '#452238', rim: 'rgba(255,190,140,0.38)', ah: 140, step: 66 },
  ];
  for (const L of layers) {
    const baseY = H * L.base;
    for (let x = -40; x < W + 50; x += L.step) {
      const ah = L.ah + rng.range(-22, 22), aw = L.step * 0.72;
      ctx.fillStyle = L.col;
      ctx.beginPath();
      ctx.moveTo(x, baseY); ctx.lineTo(x, baseY - ah * 0.58);
      ctx.quadraticCurveTo(x + aw / 2, baseY - ah, x + aw, baseY - ah * 0.58);
      ctx.lineTo(x + aw, baseY); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,214,140,0.85)';
      ctx.fillRect(x + aw / 2 - 2, baseY - ah * 0.52, 4, ah * 0.20);
      ctx.strokeStyle = L.rim; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, baseY - ah * 0.58);
      ctx.quadraticCurveTo(x + aw / 2, baseY - ah, x + aw, baseY - ah * 0.58);
      ctx.stroke();
    }
  }
  // hanging lanterns on strings
  for (let i = 0; i < 30; i++) {
    const x = rng.next() * W, y = 26 + rng.next() * H * 0.55, r = 12 + rng.next() * 26;
    ctx.strokeStyle = 'rgba(60,30,40,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, y - 6); ctx.stroke();
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, 'rgba(255,226,160,0.75)'); rg.addColorStop(1, 'rgba(255,200,110,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff0c0';
    ctx.beginPath(); ctx.ellipse(x, y, 3.2, 5.2, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(90,45,30,0.8)';
    ctx.beginPath(); ctx.ellipse(x, y, 4.6, 6.8, 0, 0, 7); ctx.stroke();
  }
  // light fog bands low
  for (let i = 0; i < 4; i++) {
    const y = H * (0.55 + i * 0.13);
    const fg = ctx.createLinearGradient(0, y - 16, 0, y + 16);
    fg.addColorStop(0, 'rgba(255,236,205,0)'); fg.addColorStop(0.5, 'rgba(255,236,205,0.16)');
    fg.addColorStop(1, 'rgba(255,236,205,0)');
    ctx.fillStyle = fg; ctx.fillRect(0, y - 16, W, 32);
  }
  for (let i = 0; i < 1100; i++) {
    ctx.fillStyle = rng.next() > 0.5 ? 'rgba(255,240,210,0.16)' : 'rgba(50,20,35,0.16)';
    ctx.fillRect(rng.next() * W, rng.next() * H, 1.3, 1.3);
  }
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.55, W / 2, H / 2, H * 1.05);
  vg.addColorStop(0, 'rgba(40,10,25,0)'); vg.addColorStop(1, 'rgba(40,10,25,0.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

// Hatch + stipple inside a clipped path (engraving texture over filled mass).
function hatch(ctx, pathFn, color, seed, box, density = 30) {
  const rng = makeRng(seed);
  ctx.save(); pathFn(); ctx.clip();
  ctx.strokeStyle = color; ctx.lineWidth = 1;
  for (let i = 0; i < density * 3; i++) {
    const x = box.x + rng.next() * box.w, y = box.y + rng.next() * box.h;
    ctx.globalAlpha = 0.10 + rng.next() * 0.26;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 8, y + 4.5); ctx.stroke();
  }
  ctx.globalAlpha = 0.55; ctx.fillStyle = color;
  for (let i = 0; i < density * 5; i++) {
    ctx.fillRect(box.x + rng.next() * box.w, box.y + rng.next() * box.h, 1.3, 1.3);
  }
  ctx.restore(); ctx.globalAlpha = 1;
}

// The King, BIG and bright: plum-crimson robe with gold trim, bone mask,
// crown of your discarded cards (filled, court-coloured), strong pale rim.
export function drawKing(ctx, x, y, w, h, opts = {}) {
  const cx = x + w / 2, rng = makeRng(opts.seed ?? 99);
  ctx.save();
  const ag = ctx.createRadialGradient(cx, y + h * 0.36, 4, cx, y + h * 0.36, w * 0.95);
  ag.addColorStop(0, 'rgba(255,236,190,0.85)'); ag.addColorStop(0.55, 'rgba(255,170,110,0.35)');
  ag.addColorStop(1, 'rgba(255,150,100,0)');
  ctx.fillStyle = ag; ctx.fillRect(x - w * 0.45, y - h * 0.22, w * 1.9, h * 1.35);
  const crownCols = ['#e33b4e', '#1fbfa5', '#9b5de5', '#f0b84a'];
  for (let i = -4; i <= 4; i++) {
    ctx.save();
    ctx.translate(cx, y + h * 0.30); ctx.rotate(i * 0.20);
    const cw = w * 0.21, ch = h * 0.36;
    const cg = ctx.createLinearGradient(0, -ch, 0, 0);
    cg.addColorStop(0, '#fff3d8'); cg.addColorStop(0.35, crownCols[Math.abs(i) % 4]);
    cg.addColorStop(1, '#5e2438');
    ctx.fillStyle = cg;
    ctx.strokeStyle = '#fff3d8'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.rect(-cw / 2, -ch, cw, ch); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff6da';
    ctx.beginPath(); ctx.arc(0, -ch * 0.66, cw * 0.20, 0, 7); ctx.fill();
    ctx.fillStyle = crownCols[(Math.abs(i) + 1) % 4];
    ctx.beginPath(); ctx.arc(0, -ch * 0.66, cw * 0.11, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,246,218,0.85)'; ctx.lineWidth = 1.4;
    for (let l = 0; l < 3; l++) {
      ctx.beginPath();
      ctx.moveTo(-cw * 0.32, -ch * (0.40 - l * 0.12));
      ctx.lineTo(cw * 0.32, -ch * (0.40 - l * 0.12)); ctx.stroke();
    }
    ctx.restore();
  }
  const robe = () => {
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.17, y + h * 0.33);
    ctx.bezierCurveTo(cx - w * 0.54, y + h * 0.52, cx - w * 0.48, y + h * 0.86, cx - w * 0.52, y + h);
    for (let i = 0; i <= 8; i++) ctx.lineTo(cx - w * 0.52 + (w * 1.04 * i) / 8, y + h - (i % 2 ? h * 0.035 : 0));
    ctx.bezierCurveTo(cx + w * 0.48, y + h * 0.86, cx + w * 0.54, y + h * 0.52, cx + w * 0.17, y + h * 0.33);
    ctx.closePath();
  };
  const rg2 = ctx.createLinearGradient(x, y, x + w, y + h);
  rg2.addColorStop(0, '#a03a54'); rg2.addColorStop(0.5, '#6e2745'); rg2.addColorStop(1, '#3d1a33');
  robe(); ctx.fillStyle = rg2; ctx.fill();
  hatch(ctx, robe, '#ffd9a8', (opts.seed ?? 99) + 5, { x, y, w, h }, 46);
  ctx.strokeStyle = 'rgba(240,184,74,0.85)'; ctx.lineWidth = Math.max(1.6, w * 0.016);
  for (const t of [0.52, 0.68, 0.84]) {
    ctx.beginPath();
    ctx.moveTo(cx - w * (0.20 + t * 0.30), y + h * t);
    ctx.quadraticCurveTo(cx, y + h * (t + 0.05), cx + w * (0.20 + t * 0.30), y + h * t);
    ctx.stroke();
  }
  robe(); ctx.strokeStyle = 'rgba(255,243,205,0.95)'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.strokeStyle = '#ff5a3c'; ctx.lineWidth = Math.max(3, w * 0.045);
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.32, y + h * 0.57);
  ctx.quadraticCurveTo(cx, y + h * 0.68, cx + w * 0.32, y + h * 0.55); ctx.stroke();
  for (let i = -1; i <= 1; i++) {
    ctx.fillStyle = '#fff3d8';
    ctx.beginPath(); ctx.arc(cx + i * w * 0.18, y + h * (0.625 - Math.abs(i) * 0.03), w * 0.034, 0, 7); ctx.fill();
    ctx.fillStyle = PAL.crimson;
    ctx.beginPath(); ctx.arc(cx + i * w * 0.18, y + h * (0.625 - Math.abs(i) * 0.03), w * 0.016, 0, 7); ctx.fill();
  }
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#57203c'; ctx.lineWidth = w * 0.13;
  ctx.beginPath(); ctx.moveTo(cx - w * 0.34, y + h * 0.52);
  ctx.quadraticCurveTo(cx - w * 0.64, y + h * 0.66, cx - w * 0.60, y + h * 0.86); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + w * 0.34, y + h * 0.52);
  ctx.quadraticCurveTo(cx + w * 0.64, y + h * 0.66, cx + w * 0.60, y + h * 0.86); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,243,205,0.9)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(cx - w * 0.41, y + h * 0.50);
  ctx.quadraticCurveTo(cx - w * 0.70, y + h * 0.66, cx - w * 0.66, y + h * 0.86); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + w * 0.41, y + h * 0.50);
  ctx.quadraticCurveTo(cx + w * 0.70, y + h * 0.66, cx + w * 0.66, y + h * 0.86); ctx.stroke();
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#f7ecd2';
    ctx.beginPath(); ctx.ellipse(cx + s * w * 0.60, y + h * 0.88, w * 0.055, h * 0.045, s * 0.4, 0, 7); ctx.fill();
  }
  const mw = w * 0.32, mh = h * 0.36, mx = cx - mw / 2, my = y + h * 0.14;
  const mask = () => {
    ctx.beginPath();
    ctx.moveTo(mx, my + mh * 0.18);
    ctx.quadraticCurveTo(cx, my - mh * 0.12, mx + mw, my + mh * 0.18);
    ctx.quadraticCurveTo(mx + mw * 0.94, my + mh * 0.78, cx, my + mh);
    ctx.quadraticCurveTo(mx + mw * 0.06, my + mh * 0.78, mx, my + mh * 0.18);
    ctx.closePath();
  };
  const mg = ctx.createLinearGradient(mx, my, mx + mw, my + mh);
  mg.addColorStop(0, '#fff8e2'); mg.addColorStop(0.55, '#f0dfba'); mg.addColorStop(1, '#c9ae7e');
  mask(); ctx.fillStyle = mg; ctx.fill();
  hatch(ctx, mask, '#8a6f4a', (opts.seed ?? 99) + 9, { x: mx, y: my, w: mw, h: mh }, 16);
  mask(); ctx.strokeStyle = '#4a2438'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = 'rgba(90,64,40,0.85)'; ctx.lineWidth = 1.1;
  for (let i = 0; i < 4; i++) {
    let px = mx + mw * (0.25 + rng.next() * 0.5), py = my + mh * rng.next() * 0.4;
    ctx.beginPath(); ctx.moveTo(px, py);
    for (let s = 0; s < 3; s++) { px += rng.range(-6, 6); py += mh * 0.13; ctx.lineTo(px, py); }
    ctx.stroke();
  }
  for (const s of [-1, 1]) {
    const ex = cx + s * mw * 0.22, ey = my + mh * 0.42;
    const eg = ctx.createRadialGradient(ex, ey, 0, ex, ey, mw * 0.22);
    eg.addColorStop(0, 'rgba(255,90,60,0.95)'); eg.addColorStop(1, 'rgba(227,59,78,0)');
    ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ex, ey, mw * 0.22, 0, 7); ctx.fill();
    ctx.fillStyle = '#2a0a12';
    ctx.beginPath(); ctx.ellipse(ex, ey, mw * 0.12, mh * 0.05, s * 0.25, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff7a5c';
    ctx.beginPath(); ctx.arc(ex, ey, Math.max(2, mw * 0.04), 0, 7); ctx.fill();
  }
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(cx - mw * 0.20, my + mh * 0.76);
  ctx.quadraticCurveTo(cx, my + mh * 0.81, cx + mw * 0.20, my + mh * 0.76); ctx.stroke();
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * mw * 0.09, my + mh * 0.71);
    ctx.lineTo(cx + i * mw * 0.09, my + mh * 0.83); ctx.stroke();
  }
  ctx.restore();
}

// Filled multi-part motif: cream mass + deep outline + inner detail + sparkle
// field + ground shadow. Distinct silhouette per base spell.
export function drawMotif(ctx, motif, x, y, w, h, courtId, seed) {
  const [top, mid, bot, cream, deep] = COURT_ART[courtId] ?? COURT_ART.ember;
  const rng = makeRng(seed);
  const cx = x + w / 2, cy = y + h / 2, s = Math.min(w, h);
  ctx.save();
  const hg = ctx.createRadialGradient(cx, cy, 2, cx, cy, s * 0.72);
  hg.addColorStop(0, 'rgba(255,246,218,0.75)'); hg.addColorStop(0.7, 'rgba(255,230,180,0.28)');
  hg.addColorStop(1, 'rgba(255,230,180,0)');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(cx, cy, s * 0.72, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,218,0.65)'; ctx.lineWidth = Math.max(1.2, s * 0.022);
  ctx.beginPath(); ctx.arc(cx, cy, s * 0.52, 0, 7); ctx.stroke();
  ctx.fillStyle = 'rgba(255,250,230,0.9)';
  for (let i = 0; i < 14; i++) {
    const px = x + rng.next() * w, py = y + rng.next() * h, r = 1 + rng.next() * 2.2;
    ctx.beginPath();
    ctx.moveTo(px, py - r * 2); ctx.lineTo(px + r * 0.6, py); ctx.lineTo(px, py + r * 2);
    ctx.lineTo(px - r * 0.6, py); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(30,10,20,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, y + h * 0.92, s * 0.36, s * 0.07, 0, 0, 7); ctx.fill();

  const fillGrad = () => {
    const fg = ctx.createLinearGradient(x, y, x, y + h);
    fg.addColorStop(0, '#fffaf0'); fg.addColorStop(0.55, cream); fg.addColorStop(1, mid);
    return fg;
  };
  const shape = (fn) => {
    ctx.beginPath(); fn();
    ctx.fillStyle = fillGrad(); ctx.fill();
    ctx.strokeStyle = deep; ctx.lineWidth = Math.max(1.6, s * 0.032); ctx.stroke();
  };
  const detail = (fn, col = deep, lw = 0.03) => {
    ctx.beginPath(); fn();
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.2, s * lw); ctx.stroke();
  };
  const dot = (px, py, r, col) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
  };

  switch (motif) {
    case 'meteor': case 'plague': {
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = [top, mid, '#ff5a3c', cream][i];
        ctx.beginPath();
        ctx.moveTo(cx - s * 0.05, cy + s * (0.02 + i * 0.09));
        ctx.quadraticCurveTo(cx + s * 0.30, cy - s * (0.30 - i * 0.05), cx + s * (0.48 - i * 0.05), cy - s * (0.50 - i * 0.08));
        ctx.quadraticCurveTo(cx + s * 0.18, cy - s * (0.12 - i * 0.04), cx + s * 0.10, cy + s * (0.16 + i * 0.05));
        ctx.closePath(); ctx.fill();
      }
      shape(() => ctx.arc(cx - s * 0.14, cy + s * 0.14, s * 0.32, 0, 7));
      dot(cx - s * 0.24, cy + s * 0.05, s * 0.09, mid);
      dot(cx - s * 0.05, cy + s * 0.24, s * 0.07, bot);
      dot(cx - s * 0.20, cy + s * 0.28, s * 0.05, deep);
      detail(() => { ctx.arc(cx - s * 0.14, cy + s * 0.14, s * 0.22, 0.4, 2.4); }, 'rgba(255,255,255,0.9)', 0.04);
      break;
    }
    case 'bell': case 'bell9': {
      shape(() => {
        ctx.moveTo(cx - s * 0.34, cy + s * 0.30);
        ctx.quadraticCurveTo(cx - s * 0.32, cy - s * 0.36, cx, cy - s * 0.44);
        ctx.quadraticCurveTo(cx + s * 0.32, cy - s * 0.36, cx + s * 0.34, cy + s * 0.30);
        ctx.closePath();
      });
      ctx.fillStyle = mid; ctx.fillRect(cx - s * 0.36, cy + s * 0.26, s * 0.72, s * 0.10);
      ctx.strokeStyle = deep; ctx.lineWidth = Math.max(1.4, s * 0.028);
      ctx.strokeRect(cx - s * 0.36, cy + s * 0.26, s * 0.72, s * 0.10);
      dot(cx, cy + s * 0.46, s * 0.10, deep);
      dot(cx, cy - s * 0.48, s * 0.07, mid);
      detail(() => { ctx.moveTo(cx - s * 0.20, cy - s * 0.28); ctx.quadraticCurveTo(cx - s * 0.24, cy, cx - s * 0.22, cy + s * 0.20); }, 'rgba(255,255,255,0.85)', 0.045);
      if (motif === 'bell9') text(ctx, 'IX', cx, cy - s * 0.02, s * 0.30, deep, 'center', 900, 0);
      break;
    }
    case 'moth': case 'insect': {
      for (const d of [-1, 1]) {
        shape(() => ctx.ellipse(cx + d * s * 0.26, cy - s * 0.14, s * 0.28, s * 0.17, d * -0.55, 0, 7));
        shape(() => ctx.ellipse(cx + d * s * 0.22, cy + s * 0.16, s * 0.20, s * 0.12, d * 0.5, 0, 7));
        dot(cx + d * s * 0.32, cy - s * 0.18, s * 0.07, mid);
        dot(cx + d * s * 0.32, cy - s * 0.18, s * 0.035, deep);
      }
      shape(() => ctx.ellipse(cx, cy + s * 0.06, s * 0.10, s * 0.36, 0, 0, 7));
      dot(cx, cy - s * 0.34, s * 0.09, deep);
      detail(() => { ctx.moveTo(cx, cy - s * 0.40); ctx.quadraticCurveTo(cx - s * 0.22, cy - s * 0.58, cx - s * 0.34, cy - s * 0.50); });
      detail(() => { ctx.moveTo(cx, cy - s * 0.40); ctx.quadraticCurveTo(cx + s * 0.22, cy - s * 0.58, cx + s * 0.34, cy - s * 0.50); });
      break;
    }
    case 'tower': case 'choir': {
      shape(() => ctx.rect(cx - s * 0.22, cy - s * 0.34, s * 0.44, s * 0.78));
      shape(() => {
        ctx.moveTo(cx - s * 0.30, cy - s * 0.34); ctx.lineTo(cx, cy - s * 0.56);
        ctx.lineTo(cx + s * 0.30, cy - s * 0.34); ctx.closePath();
      });
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i === 1 ? '#ff5a3c' : mid;
        ctx.fillRect(cx - s * 0.07, cy - s * 0.24 + i * s * 0.24, s * 0.14, s * 0.16);
        ctx.strokeStyle = deep; ctx.lineWidth = 1.2;
        ctx.strokeRect(cx - s * 0.07, cy - s * 0.24 + i * s * 0.24, s * 0.14, s * 0.16);
      }
      break;
    }
    case 'wave': {
      for (let r = 0; r < 3; r++) {
        ctx.fillStyle = [cream, top, mid][r];
        ctx.beginPath();
        const baseY = cy - s * 0.26 + r * s * 0.26;
        ctx.moveTo(x + 2, baseY + s * 0.16);
        for (let i = 0; i <= 20; i++) {
          const px = x + 2 + ((w - 4) * i) / 20;
          const py = baseY + Math.sin(i * 0.95 + r * 1.3) * s * 0.09;
          ctx.lineTo(px, py);
        }
        ctx.lineTo(x + w - 2, baseY + s * 0.20); ctx.lineTo(x + 2, baseY + s * 0.20);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = deep; ctx.lineWidth = Math.max(1.2, s * 0.024); ctx.stroke();
      }
      dot(cx + s * 0.24, cy - s * 0.40, s * 0.08, '#fff6da');
      break;
    }
    case 'key': {
      ctx.lineCap = 'round';
      ctx.strokeStyle = deep; ctx.lineWidth = Math.max(5, s * 0.13);
      ctx.beginPath(); ctx.moveTo(cx - s * 0.06, cy - s * 0.06); ctx.lineTo(cx + s * 0.36, cy + s * 0.36); ctx.stroke();
      ctx.strokeStyle = cream; ctx.lineWidth = Math.max(3, s * 0.085);
      ctx.beginPath(); ctx.moveTo(cx - s * 0.06, cy - s * 0.06); ctx.lineTo(cx + s * 0.36, cy + s * 0.36); ctx.stroke();
      shape(() => ctx.arc(cx - s * 0.20, cy - s * 0.20, s * 0.24, 0, 7));
      dot(cx - s * 0.20, cy - s * 0.20, s * 0.11, bot);
      ctx.fillStyle = cream; ctx.strokeStyle = deep; ctx.lineWidth = Math.max(1.4, s * 0.03);
      ctx.beginPath(); ctx.rect(cx + s * 0.16, cy + s * 0.26, s * 0.20, s * 0.10); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.rect(cx + s * 0.28, cy + s * 0.36, s * 0.10, s * 0.16); ctx.fill(); ctx.stroke();
      break;
    }
    case 'chalice': {
      shape(() => {
        ctx.moveTo(cx - s * 0.34, cy - s * 0.38);
        ctx.quadraticCurveTo(cx - s * 0.30, cy + s * 0.10, cx, cy + s * 0.12);
        ctx.quadraticCurveTo(cx + s * 0.30, cy + s * 0.10, cx + s * 0.34, cy - s * 0.38);
        ctx.closePath();
      });
      ctx.fillStyle = '#7e1a33';
      ctx.beginPath(); ctx.ellipse(cx, cy - s * 0.38, s * 0.34, s * 0.08, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,150,150,0.8)';
      ctx.beginPath(); ctx.ellipse(cx - s * 0.12, cy - s * 0.40, s * 0.14, s * 0.035, -0.15, 0, 7); ctx.fill();
      shape(() => ctx.rect(cx - s * 0.05, cy + s * 0.12, s * 0.10, s * 0.24));
      shape(() => {
        ctx.moveTo(cx - s * 0.24, cy + s * 0.46); ctx.lineTo(cx + s * 0.24, cy + s * 0.46);
        ctx.lineTo(cx + s * 0.12, cy + s * 0.34); ctx.lineTo(cx - s * 0.12, cy + s * 0.34);
        ctx.closePath();
      });
      dot(cx, cy - s * 0.12, s * 0.08, mid);
      break;
    }
    case 'thorn': case 'tree': {
      ctx.lineCap = 'round';
      ctx.strokeStyle = deep; ctx.lineWidth = Math.max(5, s * 0.11);
      ctx.beginPath(); ctx.moveTo(cx, cy + s * 0.46);
      ctx.quadraticCurveTo(cx - s * 0.12, cy, cx + s * 0.08, cy - s * 0.46); ctx.stroke();
      ctx.strokeStyle = cream; ctx.lineWidth = Math.max(2.6, s * 0.06);
      ctx.beginPath(); ctx.moveTo(cx, cy + s * 0.46);
      ctx.quadraticCurveTo(cx - s * 0.12, cy, cx + s * 0.08, cy - s * 0.46); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const py = cy + s * 0.36 - i * s * 0.15, d = i % 2 ? 1 : -1;
        ctx.fillStyle = i % 2 ? mid : top;
        ctx.beginPath();
        ctx.moveTo(cx + d * s * 0.02, py);
        ctx.quadraticCurveTo(cx + d * s * 0.26, py - s * 0.10, cx + d * s * 0.38, py - s * 0.24);
        ctx.quadraticCurveTo(cx + d * s * 0.16, py - s * 0.02, cx + d * s * 0.02, py + s * 0.06);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = deep; ctx.lineWidth = 1.2; ctx.stroke();
      }
      dot(cx + s * 0.08, cy - s * 0.48, s * 0.07, '#ff5a3c');
      break;
    }
    case 'coin': {
      shape(() => ctx.arc(cx, cy, s * 0.40, 0, 7));
      ctx.strokeStyle = mid; ctx.lineWidth = Math.max(2, s * 0.045);
      ctx.beginPath(); ctx.arc(cx, cy, s * 0.30, 0, 7); ctx.stroke();
      text(ctx, '✦', cx, cy + 1, s * 0.42, deep, 'center', 900, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        dot(cx + Math.cos(a) * s * 0.35, cy + Math.sin(a) * s * 0.35, s * 0.028, deep);
      }
      break;
    }
    case 'serpent': {
      ctx.lineCap = 'round';
      const path = () => {
        ctx.beginPath();
        for (let i = 0; i <= 28; i++) {
          const t = i / 28;
          const px = cx + Math.sin(t * 6.4) * s * 0.27;
          const py = cy + s * 0.44 - t * s * 0.86;
          i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
      };
      ctx.strokeStyle = deep; ctx.lineWidth = Math.max(7, s * 0.17); path(); ctx.stroke();
      ctx.strokeStyle = cream; ctx.lineWidth = Math.max(4.5, s * 0.115); path(); ctx.stroke();
      ctx.strokeStyle = mid; ctx.lineWidth = Math.max(2, s * 0.05); ctx.setLineDash([s * 0.07, s * 0.09]);
      path(); ctx.stroke(); ctx.setLineDash([]);
      const hx = cx + Math.sin(6.4) * s * 0.27, hy = cy - s * 0.42;
      shape(() => ctx.ellipse(hx, hy, s * 0.13, s * 0.09, 0.5, 0, 7));
      dot(hx + s * 0.04, hy - s * 0.03, s * 0.03, '#e33b4e');
      detail(() => {
        ctx.moveTo(hx + s * 0.11, hy + s * 0.03); ctx.lineTo(hx + s * 0.24, hy + s * 0.08);
        ctx.moveTo(hx + s * 0.24, hy + s * 0.08); ctx.lineTo(hx + s * 0.30, hy + s * 0.02);
        ctx.moveTo(hx + s * 0.24, hy + s * 0.08); ctx.lineTo(hx + s * 0.31, hy + s * 0.13);
      }, '#e33b4e', 0.035);
      break;
    }
    case 'candle': {
      const cg2 = ctx.createRadialGradient(cx, cy - s * 0.26, 2, cx, cy - s * 0.26, s * 0.5);
      cg2.addColorStop(0, 'rgba(255,230,160,0.9)'); cg2.addColorStop(1, 'rgba(255,200,110,0)');
      ctx.fillStyle = cg2; ctx.beginPath(); ctx.arc(cx, cy - s * 0.26, s * 0.5, 0, 7); ctx.fill();
      shape(() => ctx.rect(cx - s * 0.16, cy - s * 0.04, s * 0.32, s * 0.50));
      ctx.fillStyle = mid;
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.16, cy - s * 0.04);
      ctx.quadraticCurveTo(cx - s * 0.08, cy + s * 0.14, cx - s * 0.02, cy - s * 0.02);
      ctx.quadraticCurveTo(cx + s * 0.06, cy + s * 0.10, cx + s * 0.16, cy - s * 0.04);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath(); ctx.ellipse(cx, cy - s * 0.24, s * 0.11, s * 0.22, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff3c0';
      ctx.beginPath(); ctx.ellipse(cx, cy - s * 0.20, s * 0.055, s * 0.13, 0, 0, 7); ctx.fill();
      break;
    }
    case 'mirror': case 'effigy': {
      shape(() => ctx.ellipse(cx, cy - s * 0.08, s * 0.30, s * 0.40, 0, 0, 7));
      ctx.fillStyle = bot;
      ctx.beginPath(); ctx.ellipse(cx, cy - s * 0.08, s * 0.21, s * 0.31, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,246,218,0.85)';
      ctx.beginPath(); ctx.ellipse(cx - s * 0.08, cy - s * 0.20, s * 0.07, s * 0.16, 0.35, 0, 7); ctx.fill();
      dot(cx + s * 0.06, cy - s * 0.02, s * 0.045, '#ff5a3c');
      dot(cx - s * 0.10, cy - s * 0.02, s * 0.045, '#ff5a3c');
      shape(() => ctx.rect(cx - s * 0.05, cy + s * 0.30, s * 0.10, s * 0.18));
      break;
    }
    case 'eye': {
      shape(() => {
        ctx.moveTo(cx - s * 0.46, cy);
        ctx.quadraticCurveTo(cx, cy - s * 0.46, cx + s * 0.46, cy);
        ctx.quadraticCurveTo(cx, cy + s * 0.46, cx - s * 0.46, cy);
      });
      dot(cx, cy, s * 0.20, mid);
      dot(cx, cy, s * 0.11, deep);
      dot(cx - s * 0.05, cy - s * 0.06, s * 0.04, '#ffffff');
      for (let i = -2; i <= 2; i++) {
        detail(() => {
          ctx.moveTo(cx + i * s * 0.16, cy - s * (0.34 - Math.abs(i) * 0.07));
          ctx.lineTo(cx + i * s * 0.20, cy - s * (0.50 - Math.abs(i) * 0.07));
        }, deep, 0.04);
      }
      break;
    }
    case 'crown': {
      shape(() => {
        ctx.moveTo(cx - s * 0.42, cy + s * 0.30);
        ctx.lineTo(cx - s * 0.42, cy - s * 0.26); ctx.lineTo(cx - s * 0.19, cy + s * 0.02);
        ctx.lineTo(cx, cy - s * 0.42); ctx.lineTo(cx + s * 0.19, cy + s * 0.02);
        ctx.lineTo(cx + s * 0.42, cy - s * 0.26); ctx.lineTo(cx + s * 0.42, cy + s * 0.30);
        ctx.closePath();
      });
      ctx.fillStyle = mid; ctx.fillRect(cx - s * 0.42, cy + s * 0.18, s * 0.84, s * 0.12);
      ctx.strokeStyle = deep; ctx.lineWidth = 1.4;
      ctx.strokeRect(cx - s * 0.42, cy + s * 0.18, s * 0.84, s * 0.12);
      dot(cx, cy - s * 0.46, s * 0.07, '#e33b4e');
      dot(cx - s * 0.42, cy - s * 0.30, s * 0.06, '#1fbfa5');
      dot(cx + s * 0.42, cy - s * 0.30, s * 0.06, '#9b5de5');
      dot(cx, cy + s * 0.24, s * 0.06, '#fff6da');
      dot(cx - s * 0.24, cy + s * 0.24, s * 0.045, '#fff6da');
      dot(cx + s * 0.24, cy + s * 0.24, s * 0.045, '#fff6da');
      break;
    }
    case 'blade': {
      shape(() => {
        ctx.moveTo(cx - s * 0.06, cy + s * 0.30);
        ctx.quadraticCurveTo(cx + s * 0.10, cy - s * 0.20, cx + s * 0.38, cy - s * 0.48);
        ctx.quadraticCurveTo(cx + s * 0.42, cy - s * 0.10, cx + s * 0.14, cy + s * 0.32);
        ctx.closePath();
      });
      detail(() => {
        ctx.moveTo(cx + s * 0.02, cy + s * 0.26);
        ctx.quadraticCurveTo(cx + s * 0.16, cy - s * 0.14, cx + s * 0.34, cy - s * 0.40);
      }, mid, 0.04);
      ctx.fillStyle = deep;
      ctx.save(); ctx.translate(cx - s * 0.04, cy + s * 0.36); ctx.rotate(0.5);
      ctx.fillRect(-s * 0.24, -s * 0.045, s * 0.48, s * 0.09); ctx.restore();
      shape(() => ctx.rect(cx - s * 0.16, cy + s * 0.36, s * 0.09, s * 0.16));
      dot(cx - s * 0.12, cy + s * 0.56, s * 0.06, mid);
      break;
    }
    case 'noose': {
      ctx.lineCap = 'round';
      ctx.strokeStyle = deep; ctx.lineWidth = Math.max(5, s * 0.11);
      ctx.beginPath(); ctx.moveTo(cx, y + 2); ctx.lineTo(cx, cy - s * 0.20); ctx.stroke();
      ctx.strokeStyle = cream; ctx.lineWidth = Math.max(3, s * 0.07);
      ctx.beginPath(); ctx.moveTo(cx, y + 2); ctx.lineTo(cx, cy - s * 0.20); ctx.stroke();
      ctx.strokeStyle = deep; ctx.lineWidth = Math.max(6, s * 0.14);
      ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.16, s * 0.22, s * 0.32, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = cream; ctx.lineWidth = Math.max(3.5, s * 0.09);
      ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.16, s * 0.22, s * 0.32, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = mid; ctx.lineWidth = Math.max(1.6, s * 0.035); ctx.setLineDash([s * 0.06, s * 0.06]);
      ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.16, s * 0.22, s * 0.32, 0, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
      dot(cx, cy - s * 0.18, s * 0.07, mid);
      break;
    }
    case 'halo': {
      ctx.strokeStyle = deep; ctx.lineWidth = Math.max(5, s * 0.10);
      ctx.beginPath(); ctx.ellipse(cx, cy - s * 0.26, s * 0.36, s * 0.14, -0.12, 0, 7); ctx.stroke();
      ctx.strokeStyle = '#f0b84a'; ctx.lineWidth = Math.max(3, s * 0.065);
      ctx.beginPath(); ctx.ellipse(cx, cy - s * 0.26, s * 0.36, s * 0.14, -0.12, 0, 7); ctx.stroke();
      shape(() => ctx.ellipse(cx, cy + s * 0.16, s * 0.20, s * 0.30, 0, 0, 7));
      dot(cx - s * 0.07, cy + s * 0.06, s * 0.035, deep);
      dot(cx + s * 0.07, cy + s * 0.06, s * 0.035, deep);
      detail(() => {
        ctx.moveTo(cx - s * 0.08, cy + s * 0.24);
        ctx.quadraticCurveTo(cx, cy + s * 0.28, cx + s * 0.08, cy + s * 0.24);
      });
      break;
    }
    case 'umbrella': {
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = [cream, mid, top, bot][i];
        ctx.beginPath();
        ctx.moveTo(cx, cy + s * 0.06);
        ctx.arc(cx, cy + s * 0.06, s * 0.46, Math.PI + (i * Math.PI) / 4, Math.PI + ((i + 1) * Math.PI) / 4);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = deep; ctx.lineWidth = 1.3; ctx.stroke();
      }
      ctx.lineCap = 'round';
      ctx.strokeStyle = deep; ctx.lineWidth = Math.max(3.5, s * 0.07);
      ctx.beginPath();
      ctx.moveTo(cx, cy - s * 0.40); ctx.lineTo(cx, cy + s * 0.34);
      ctx.quadraticCurveTo(cx, cy + s * 0.50, cx + s * 0.16, cy + s * 0.44); ctx.stroke();
      dot(cx, cy - s * 0.44, s * 0.05, mid);
      break;
    }
    default: {
      shape(() => ctx.arc(cx, cy, s * 0.34, 0, 7));
      dot(cx, cy, s * 0.14, mid);
    }
  }
  ctx.strokeStyle = 'rgba(255,250,235,0.35)'; ctx.lineWidth = 1;
  for (let i = 0; i < 26; i++) {
    const px = x + rng.next() * w, py = y + rng.next() * h;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 7, py + 4); ctx.stroke();
  }
  ctx.restore();
}

// A portrait card, filled court gradient, big motif, name plate, keyword plate,
// huge two-face numbers in corner discs: HIS crimson left, YOURS mint right.
export function drawCard(ctx, form, x, y, w, h, opts = {}) {
  const court = courtOf(form.court);
  const [top, mid, bot, cream, deep] = COURT_ART[form.court];
  ctx.save();
  if (opts.lift) { ctx.shadowColor = 'rgba(30,8,18,0.65)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5; }
  const bg = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
  bg.addColorStop(0, top); bg.addColorStop(0.5, mid); bg.addColorStop(1, bot);
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  const ax = x + w * 0.07, ay = y + h * 0.345, aw = w * 0.86, ah = h * 0.415;
  ctx.fillStyle = 'rgba(255,244,214,0.30)';
  ctx.beginPath();
  ctx.moveTo(ax, ay + ah); ctx.lineTo(ax, ay + ah * 0.30);
  ctx.quadraticCurveTo(ax + aw / 2, ay - ah * 0.16, ax + aw, ay + ah * 0.30);
  ctx.lineTo(ax + aw, ay + ah); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,218,0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
  drawMotif(ctx, form.motif, ax + 2, ay + 2, aw - 4, ah - 4, form.court, form.artSeed);
  frame(ctx, x, y, w, h, opts.selected ? '#fff3c0' : cream, 1, opts.selected ? 3 : 2);
  frame(ctx, x + 3, y + 3, w - 6, h - 6, deep, 0.55, 1);
  if (opts.selected) frame(ctx, x - 3, y - 3, w + 6, h + 6, PAL.amber, 1, 2.4);
  const nameH = Math.max(15, h * 0.155);
  ctx.fillStyle = 'rgba(38,16,28,0.92)'; ctx.fillRect(x + 3, y + 3, w - 6, nameH);
  frame(ctx, x + 3, y + 3, w - 6, nameH, cream, 0.5, 1);
  let nameSize = Math.max(9, Math.min(14.5, w * 0.155));
  const label = form.name.toUpperCase();
  ctx.font = `900 ${nameSize}px ${FONT}`;
  while (nameSize > 8 && ctx.measureText(label).width > w - 10) {
    nameSize -= 0.5; ctx.font = `900 ${nameSize}px ${FONT}`;
  }
  text(ctx, label, x + w / 2, y + 3 + nameH / 2 + 0.5, nameSize, PAL.bone, 'center', 900, 0.2);
  const cy2 = y + h * 0.26;
  ctx.fillStyle = 'rgba(38,16,28,0.88)'; ctx.fillRect(x + 3, cy2 - h * 0.055, w - 6, h * 0.11);
  const stripLabel = `${court.name} ${'I'.repeat(form.rank + 1)} · ${form.keyword.toUpperCase()}`;
  let stripSize = Math.max(8, Math.min(11, w * 0.125 - 1.5));
  ctx.font = `900 ${stripSize}px ${FONT}`;
  while (stripSize > 7.5 && ctx.measureText(stripLabel).width > w - 14) {
    stripSize -= 0.5; ctx.font = `900 ${stripSize}px ${FONT}`;
  }
  text(ctx, stripLabel, x + w / 2, cy2 + 0.5, stripSize, cream, 'center', 900, 0.2);
  const r = Math.max(12, Math.min(17, w * 0.17));
  const ny = y + h - r - 3;
  for (const [nx, val, col, lab] of [
    [x + r + 5, `−${form.king}`, '#c21833', 'HIS'],
    [x + w - r - 5, `${form.you}`, '#0d8a6e', 'YOURS'],
  ]) {
    ctx.save();
    ctx.shadowColor = 'rgba(20,5,12,0.6)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(nx, ny, r, 0, 7); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#fff6da'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(nx, ny, r, 0, 7); ctx.stroke();
    text(ctx, val, nx, ny - r * 0.14, r * 1.02, '#ffffff', 'center', 900, 0);
    text(ctx, lab, nx, ny + r * 0.52, Math.max(6.5, r * 0.42), 'rgba(255,246,218,0.95)', 'center', 900, 0.6);
  }
  for (let i = 0; i < form.cost; i++) {
    ctx.fillStyle = PAL.amber;
    ctx.beginPath(); ctx.arc(x + w / 2 + (i - (form.cost - 1) / 2) * 10, ny + r * 0.35, 3.4, 0, 7); ctx.fill();
    ctx.strokeStyle = deep; ctx.lineWidth = 1; ctx.stroke();
  }
  if (opts.dim) { ctx.fillStyle = 'rgba(40,18,30,0.45)'; ctx.fillRect(x, y, w, h); }
  ctx.restore();
}

// Hidden card: filled court gradient, big bone crown sigil, threat court named.
export function drawSigilCard(ctx, x, y, w, h, color, label, courtId) {
  const art = COURT_ART[courtId] ?? [color, color, '#4a2438', '#fff6da', '#2a1420'];
  ctx.save();
  ctx.shadowColor = 'rgba(30,8,18,0.55)'; ctx.shadowBlur = 9; ctx.shadowOffsetY = 4;
  const bg = ctx.createLinearGradient(x, y, x, y + h);
  bg.addColorStop(0, art[0]); bg.addColorStop(0.55, art[1]); bg.addColorStop(1, art[2]);
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  frame(ctx, x, y, w, h, '#fff6da', 0.95, 2);
  frame(ctx, x + 3, y + 3, w - 6, h - 6, art[4], 0.5, 1);
  const cx = x + w / 2, cy = y + h * 0.42, s = Math.min(w, h);
  const hg = ctx.createRadialGradient(cx, cy, 2, cx, cy, s * 0.62);
  hg.addColorStop(0, 'rgba(255,246,218,0.8)'); hg.addColorStop(1, 'rgba(255,246,218,0)');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(cx, cy, s * 0.62, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff6da'; ctx.strokeStyle = art[4]; ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.34, cy + s * 0.24);
  ctx.lineTo(cx - s * 0.34, cy - s * 0.20); ctx.lineTo(cx - s * 0.15, cy + s * 0.02);
  ctx.lineTo(cx, cy - s * 0.34); ctx.lineTo(cx + s * 0.15, cy + s * 0.02);
  ctx.lineTo(cx + s * 0.34, cy - s * 0.20); ctx.lineTo(cx + s * 0.34, cy + s * 0.24);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = art[1];
  ctx.beginPath(); ctx.arc(cx, cy + s * 0.10, s * 0.07, 0, 7); ctx.fill();
  text(ctx, '?', cx, cy + s * 0.44, s * 0.30, '#fff6da', 'center', 900, 0);
  if (label) {
    const lh = Math.max(15, h * 0.19);
    ctx.fillStyle = 'rgba(38,16,28,0.9)'; ctx.fillRect(x + 3, y + h - lh, w - 6, lh - 3);
    text(ctx, label, cx, y + h - lh / 2 - 1, Math.max(9, w * 0.16), '#fff6da', 'center', 900, 1);
  }
  ctx.restore();
}

export function targetingLine(ctx, x1, y1, x2, y2, color = PAL.crimsonHot) {
  ctx.save();
  ctx.strokeStyle = '#fff3c0'; ctx.lineWidth = 4.4; ctx.setLineDash([7, 5]);
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - 30, x2, y2); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - 30, x2, y2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x2, y2, 5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff3c0'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.restore();
}
export { hashStr };
