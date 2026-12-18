// Procedural ANIME art, v3: original cel-shaded duelists (spiky hair, sharp
// eyes, thick outlines, flat cel shadow + rim light), a saturated arena sky,
// and glossy anime trading cards. Every character, emblem and card design is
// original to this game, drawn from seeded canvas strokes — no image assets,
// no borrowed IP. Crimson = danger / his face, mint-cyan = yours, gold = gilt.
import { makeRng, hashStr } from './rng.js';
import { courtOf } from './data.js';

// v5 full-board palette (reference-locked): midnight/navy/royal/cyan/
// turquoise/hot-pink/red/gold/cream/violet/green. Every panel is navy with
// layered outlines + sparkles; no plain geometric filler anywhere.
export const PAL = {
  ink: '#101044', midnight: '#101044', navy: '#141C69', royal: '#145DE4',
  cyan: '#00E9FF', turquoise: '#11D6C4', hotpink: '#FA168D', red: '#E92345',
  gold: '#FFD82E', cream: '#FFF8D9', violet: '#8129F2', green: '#00B989',
  charcoal: '#141C69', panel: 'rgba(16,16,68,0.95)', bone: '#FFF8D9',
  dim: '#cfd4ff', crimson: '#E92345', crimsonHot: '#FA168D', mint: '#11D6C4',
  amber: '#FFD82E', darkText: '#101044',
};
export const FONT = '"Arial Narrow","Liberation Sans Narrow","Noto Sans Condensed",Impact,sans-serif';

// Per-court saturated anime palettes: [top, mid, bottom, cream, deep]
const COURT_ART = {
  ember: ['#FFD82E', '#ff5a1f', '#E92345', '#fff3c9', '#6e0a2e'],
  tide: ['#5ff2ff', '#00E9FF', '#145DE4', '#e6fdff', '#122a7a'],
  thorn: ['#ff8ae2', '#8129F2', '#5b1fd6', '#fbeaff', '#2c0a66'],
  gilt: ['#fff06a', '#ffb400', '#f06400', '#fffbe0', '#7a3c00'],
};

export function text(ctx, str, x, y, size, color, align = 'left', weight = 700, spacing = 1) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  try { ctx.letterSpacing = `${spacing}px`; } catch { /* older canvas */ }
  if (size >= 16 && weight >= 900) { // poster outline so big proof text pops
    ctx.strokeStyle = 'rgba(20,12,56,0.85)'; ctx.lineWidth = size / 6.5; ctx.lineJoin = 'round';
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}
// Rounded-rect path (anime sticker panels/cards).
export function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function frame(ctx, x, y, w, h, color = PAL.bone, alpha = 0.8, lw = 1.2) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = lw;
  rr(ctx, x + 0.5, y + 0.5, w - 1, h - 1, Math.min(7, h * 0.16)); ctx.stroke(); ctx.restore();
}
export function panel(ctx, x, y, w, h, fill = PAL.panel) {
  ctx.save();
  ctx.shadowColor = 'rgba(16,8,48,0.55)'; ctx.shadowBlur = 7; ctx.shadowOffsetY = 3;
  ctx.fillStyle = fill; rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.restore();
  frame(ctx, x, y, w, h, PAL.amber, 0.95, 2);
  frame(ctx, x + 3, y + 3, w - 6, h - 6, '#8ff5ff', 0.30, 1.2);
}
// Bright sticker plate with dark text — the thumbnail-readable label surface.
export function plate(ctx, x, y, w, h, fill = '#FFF8D9', edge = PAL.crimson) {
  ctx.save();
  ctx.shadowColor = 'rgba(16,8,48,0.6)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2.5;
  ctx.fillStyle = fill; rr(ctx, x, y, w, h, Math.min(7, h * 0.28)); ctx.fill();
  ctx.restore();
  frame(ctx, x, y, w, h, edge, 1, 2.2);
}
// Filled polygon with thick anime outline.
function poly(ctx, pts, fill, outline = '#101044', lw = 2.4) {
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (outline) { ctx.strokeStyle = outline; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function sparkle(ctx, x, y, r, color = '#ffffff') {
  ctx.save(); ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill(); ctx.restore();
}
function star(ctx, x, y, r, color) {
  ctx.save(); ctx.fillStyle = color; ctx.strokeStyle = '#101044'; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}


// Saturated anime duel arena: cyan-to-magenta sky, sunburst rays, cel clouds,
// stadium stands with a dotted crowd, court banners on pillars, a glowing
// arena ring on the floor, speed lines and confetti sparkles. Bright edge to
// edge — the table sits inside an arena, never on a dark void.
export function drawBackground(ctx, W, H, seed = 7) {
  const rng = makeRng(seed * 31 + 7);
  const g = ctx.createLinearGradient(0, 0, W * 0.35, H);
  g.addColorStop(0, '#145DE4'); g.addColorStop(0.3, '#141C69');
  g.addColorStop(0.58, '#8129F2'); g.addColorStop(0.84, '#FA168D'); g.addColorStop(1, '#E92345');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // sunburst rays from behind the King (upper right)
  const sx = W * 0.84, sy = H * 0.16;
  ctx.save(); ctx.translate(sx, sy);
  for (let i = 0; i < 24; i++) {
    ctx.rotate(Math.PI / 12);
    ctx.fillStyle = i % 2 ? 'rgba(255,240,170,0.20)' : 'rgba(255,255,255,0.07)';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W * 0.95, -26); ctx.lineTo(W * 0.95, 26);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  const sg = ctx.createRadialGradient(sx, sy, 4, sx, sy, 150);
  sg.addColorStop(0, 'rgba(255,252,220,0.98)'); sg.addColorStop(0.4, 'rgba(255,224,140,0.65)');
  sg.addColorStop(1, 'rgba(255,200,110,0)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, 150, 0, 7); ctx.fill();
  ctx.fillStyle = '#fffbe8'; ctx.beginPath(); ctx.arc(sx, sy, 40, 0, 7); ctx.fill();
  ctx.strokeStyle = '#FFD82E'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(sx, sy, 50, 0, 7); ctx.stroke();
  // cel clouds: flat white puffs, lavender cel shadow underneath
  for (let i = 0; i < 9; i++) {
    const cx0 = rng.next() * W, cy0 = 14 + rng.next() * H * 0.42, s = 26 + rng.next() * 52;
    for (const [dy, col] of [[5, 'rgba(120,90,230,0.55)'], [0, 'rgba(255,255,255,0.92)']]) {
      ctx.fillStyle = col;
      for (const [ox, oy, r] of [[-0.9, 0.12, 0.55], [-0.35, -0.18, 0.8], [0.3, -0.28, 0.95], [0.9, 0.05, 0.6], [0, 0.18, 0.85]]) {
        ctx.beginPath(); ctx.ellipse(cx0 + ox * s, cy0 + dy + oy * s * 0.5, r * s, r * s * 0.52, 0, 0, 7); ctx.fill();
      }
    }
  }
  // stadium stands: two raked banks with a confetti crowd, behind the table
  for (const side of [0, 1]) {
    const bx = side ? W * 0.60 : -W * 0.06, bw = W * 0.46;
    for (let row = 0; row < 7; row++) {
      const y = H * 0.30 + row * 15;
      ctx.fillStyle = ['#3b2a9e', '#4a2fb8', '#5b35cc'][row % 3];
      ctx.beginPath();
      ctx.moveTo(bx + row * 7, y); ctx.lineTo(bx + bw - row * 7, y);
      ctx.lineTo(bx + bw - row * 7 - 10, y + 15); ctx.lineTo(bx + row * 7 + 10, y + 15);
      ctx.closePath(); ctx.fill();
      for (let i = 0; i < 46; i++) {
        const px = bx + 12 + rng.next() * (bw - 24), py = y + 3 + rng.next() * 9;
        ctx.fillStyle = ['#ffd9b8', '#ffb3c8', '#a8ecff', '#fff3a8', '#c8ffb8'][Math.floor(rng.next() * 5)];
        ctx.beginPath(); ctx.arc(px, py, 2.6, 0, 7); ctx.fill();
        ctx.fillStyle = ['#E92345', '#00E9FF', '#FFD82E', '#11D6C4', '#ff8ae2'][Math.floor(rng.next() * 5)];
        ctx.fillRect(px - 2.6, py + 2.2, 5.2, 4.5);
      }
    }
  }
  // arena pillars with court banners + gold finials
  const bannerCols = ['#ff5a1f', '#00E9FF', '#8129F2', '#ffb400'];
  for (let i = 0; i < 6; i++) {
    const x = 26 + i * (W - 52) / 5, top = 66 + (i % 2) * 16;
    const pg = ctx.createLinearGradient(x - 9, 0, x + 9, 0);
    pg.addColorStop(0, '#8f7bff'); pg.addColorStop(0.5, '#e9e2ff'); pg.addColorStop(1, '#5b35cc');
    ctx.fillStyle = pg; ctx.fillRect(x - 8, top, 16, H * 0.52);
    ctx.strokeStyle = 'rgba(25,18,56,0.55)'; ctx.lineWidth = 1.6; ctx.strokeRect(x - 8, top, 16, H * 0.52);
    ctx.fillStyle = '#FFD82E'; ctx.beginPath(); ctx.arc(x, top - 8, 9, 0, 7); ctx.fill();
    ctx.strokeStyle = '#101044'; ctx.lineWidth = 1.8; ctx.stroke();
    const bc = bannerCols[i % 4];
    poly(ctx, [[x - 15, top + 16], [x + 15, top + 16], [x + 15, top + 96], [x, top + 78], [x - 15, top + 96]], bc, '#101044', 2);
    poly(ctx, [[x, top + 16], [x + 15, top + 16], [x + 15, top + 96], [x, top + 78]], 'rgba(25,18,56,0.28)', null);
    star(ctx, x, top + 44, 10, '#FFF8D9');
  }
  // arena floor: perspective ring + glowing court sigil circle
  const fg = ctx.createLinearGradient(0, H * 0.72, 0, H);
  fg.addColorStop(0, '#7a2fd6'); fg.addColorStop(1, '#2a1e8e');
  ctx.fillStyle = fg;
  ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(W * 0.14, H * 0.72); ctx.lineTo(W * 0.86, H * 0.72); ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = ['#5ff2ff', '#ff8ae2', '#FFD82E', '#11D6C4'][i];
    ctx.globalAlpha = 0.75 - i * 0.14; ctx.lineWidth = 3.4 - i * 0.5;
    ctx.beginPath(); ctx.ellipse(W / 2, H * 1.02, W * (0.52 - i * 0.11), H * (0.34 - i * 0.07), 0, Math.PI, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // speed lines radiating low + confetti sparkles everywhere
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineCap = 'round';
  for (let i = 0; i < 42; i++) {
    const a = rng.next() * Math.PI * 2, r0 = 120 + rng.next() * 300;
    const x1 = W / 2 + Math.cos(a) * r0, y1 = H * 0.46 + Math.sin(a) * r0 * 0.62;
    ctx.lineWidth = 1 + rng.next() * 2.2;
    ctx.beginPath(); ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + Math.cos(a) * (16 + rng.next() * 34), y1 + Math.sin(a) * (10 + rng.next() * 20));
    ctx.stroke();
  }
  ctx.save(); ctx.globalAlpha = 0.5; // confetti at half strength, behind the labels
  for (let i = 0; i < 90; i++) {
    const x = rng.next() * W, y = rng.next() * H;
    if (i % 3 === 0) sparkle(ctx, x, y, 3 + rng.next() * 6, ['#ffffff', '#FFD82E', '#8ff5ff'][i % 3]);
    else {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rng.next() * 3);
      ctx.fillStyle = ['#E92345', '#FFD82E', '#11D6C4', '#ff8ae2', '#5ff2ff'][i % 5];
      ctx.fillRect(-3.4, -1.7, 6.8, 3.4); ctx.restore();
    }
  }
  ctx.restore();
}


// ---- original anime duelists ---------------------------------------------
// One bust builder, two original characters: the King (platinum-violet mane,
// crimson eyes, crown + a halo fan of your discarded cards, royal cape) and
// the hero (cyan mane, teal eyes, gold circlet, orange scarf). Cel shading =
// flat shadow shapes, thick indigo outlines, white/cyan rim light.
function animeEye(ctx, cx, cy, w, h, iris, sharp, flip) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(flip, 1);
  // white of the eye, sharp almond for the King, rounder for the hero
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.quadraticCurveTo(-w * 0.1, -h * (sharp ? 0.62 : 0.78), w / 2, -h * (sharp ? 0.30 : 0.05));
  ctx.quadraticCurveTo(w * 0.1, h * 0.55, -w / 2, 0);
  ctx.closePath();
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.save(); ctx.clip();
  const ig = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  ig.addColorStop(0, iris[0]); ig.addColorStop(1, iris[1]);
  ctx.fillStyle = ig;
  ctx.beginPath(); ctx.ellipse(0, -h * 0.02, w * 0.30, h * 0.52, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#160a2e';
  ctx.beginPath(); ctx.ellipse(0, -h * 0.02, w * 0.14, h * 0.30, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(-w * 0.10, -h * 0.22, Math.max(1.4, w * 0.10), 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(w * 0.12, h * 0.16, Math.max(1, w * 0.06), 0, 7); ctx.fill();
  ctx.restore();
  // thick upper lash, flicked at the outer corner
  ctx.strokeStyle = '#160a2e'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, h * 0.24);
  ctx.beginPath();
  ctx.moveTo(-w / 2 - w * 0.06, h * 0.06);
  ctx.quadraticCurveTo(-w * 0.1, -h * (sharp ? 0.66 : 0.82), w / 2 + w * 0.10, -h * (sharp ? 0.42 : 0.10));
  ctx.stroke();
  ctx.lineWidth = Math.max(1.2, h * 0.10);
  ctx.beginPath();
  ctx.moveTo(-w * 0.34, h * 0.34);
  ctx.quadraticCurveTo(0, h * 0.58, w * 0.36, h * 0.26);
  ctx.stroke();
  ctx.restore();
}

function drawAnimeBust(ctx, x, y, w, h, king, opts = {}) {
  const cx = x + w / 2, u = w / 160, v = h / 190;
  const X = (d) => cx + d * u, Y = (d) => y + d * v;
  const P = (pts) => pts.map(([a, b]) => [X(a), Y(b)]);
  const OUT = '#101044', lw = Math.max(1.8, 3 * Math.min(u, v));
  ctx.save();
  // aura burst behind the bust
  const ag = ctx.createRadialGradient(cx, Y(88), 4, cx, Y(88), w * 0.78);
  ag.addColorStop(0, king ? 'rgba(255,240,190,0.95)' : 'rgba(190,252,255,0.95)');
  ag.addColorStop(0.55, king ? 'rgba(255,120,160,0.42)' : 'rgba(60,220,255,0.40)');
  ag.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = ag; ctx.fillRect(x - w * 0.4, y - h * 0.18, w * 1.8, h * 1.3);
  ctx.save(); ctx.translate(cx, Y(88));
  for (let i = 0; i < 16; i++) {
    ctx.rotate(Math.PI / 8);
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.20)' : 'rgba(255,255,255,0)';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.85, -w * 0.055); ctx.lineTo(w * 0.85, w * 0.055);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  if (king) { // halo fan of YOUR discarded cards — his crown is your pile
    const cols = ['#ff5a1f', '#00E9FF', '#8129F2', '#ffb400', '#E92345', '#11D6C4', '#ff8ae2'];
    for (let i = -3; i <= 3; i++) {
      ctx.save(); ctx.translate(cx, Y(100)); ctx.rotate(i * 0.40);
      const cw = 30 * u, ch = 46 * v;
      ctx.fillStyle = cols[i + 3]; rr(ctx, -cw / 2, -ch - 54 * v, cw, ch, 4 * u); ctx.fill();
      ctx.strokeStyle = '#FFF8D9'; ctx.lineWidth = Math.max(1.6, 2.6 * u); ctx.stroke();
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, 1.4 * u);
      rr(ctx, -cw / 2 + 3 * u, -ch - 54 * v + 3 * v, cw - 6 * u, ch - 6 * v, 3 * u); ctx.stroke();
      star(ctx, 0, -ch - 54 * v + ch * 0.42, 7 * u, '#FFF8D9');
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(-cw * 0.3, -54 * v - 12 * v, cw * 0.6, 3.4 * v);
      ctx.restore();
    }
  } else { // hero scarf streaming behind
    poly(ctx, P([[-16, 118], [-74, 96], [-58, 122], [-80, 140], [-34, 140], [-14, 132]]), '#ff7a1f', OUT, lw);
    poly(ctx, P([[-16, 118], [-74, 96], [-58, 122], [-40, 124], [-20, 128]]), '#ffb400', null);
    poly(ctx, P([[16, 118], [66, 104], [52, 128], [70, 146], [30, 140], [14, 132]]), '#ff7a1f', OUT, lw);
  }

  // back hair: huge spiky mane silhouette
  const mane = king
    ? [[0, 8], [14, 30], [34, 12], [36, 38], [60, 26], [50, 52], [74, 52], [54, 74], [72, 92], [48, 96], [56, 124], [34, 108], [30, 138], [14, 114], [0, 132], [-14, 114], [-30, 138], [-34, 108], [-56, 124], [-48, 96], [-72, 92], [-54, 74], [-74, 52], [-50, 52], [-60, 26], [-36, 38], [-34, 12], [-14, 30]]
    : [[0, 2], [12, 26], [32, 4], [34, 34], [58, 16], [48, 46], [72, 44], [50, 68], [66, 88], [44, 90], [48, 116], [28, 100], [22, 126], [8, 104], [0, 120], [-10, 102], [-24, 124], [-28, 98], [-50, 112], [-44, 88], [-68, 84], [-48, 64], [-70, 40], [-46, 44], [-56, 14], [-32, 32], [-30, 6], [-12, 26]];
  poly(ctx, P(mane), king ? '#e9e2ff' : '#14c8f2', OUT, lw);
  // cel shadow half of the mane + coloured tips
  ctx.save();
  ctx.beginPath(); P(mane).forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
  ctx.closePath(); ctx.clip();
  ctx.fillStyle = king ? 'rgba(122,84,255,0.55)' : 'rgba(10,90,220,0.50)';
  ctx.beginPath();
  ctx.moveTo(X(6), Y(0)); ctx.lineTo(X(80), Y(20)); ctx.lineTo(X(80), Y(150)); ctx.lineTo(X(18), Y(150));
  ctx.quadraticCurveTo(X(30), Y(80), X(6), Y(0)); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [hx, hy, hr] of [[-34, 30, 0.7], [-14, 18, 0.5], [22, 22, 0.6], [-48, 58, 0.9], [40, 52, 0.8]]) {
    ctx.save(); ctx.translate(X(hx), Y(hy)); ctx.rotate(hr);
    ctx.fillRect(-2.2 * u, -13 * v, 4.4 * u, 26 * v); ctx.restore();
  }
  if (king) { ctx.fillStyle = 'rgba(255,46,120,0.65)'; ctx.fillRect(X(-80), Y(104), 160 * u, 46 * v); }
  ctx.restore();
  poly(ctx, P(mane), null, OUT, lw);

  // cape / jacket shoulders filling the frame bottom
  if (king) {
    poly(ctx, P([[-30, 112], [-78, 150], [-82, 192], [82, 192], [78, 150], [30, 112], [16, 128], [-16, 128]]), '#c40f3d', OUT, lw);
    poly(ctx, P([[16, 128], [30, 112], [78, 150], [82, 192], [30, 192]]), '#7a0a38', null);
    // high royal collar wings
    poly(ctx, P([[-24, 126], [-64, 70], [-58, 140], [-30, 146]]), '#5b1fd6', OUT, lw);
    poly(ctx, P([[24, 126], [64, 70], [58, 140], [30, 146]]), '#3d0f9e', OUT, lw);
    poly(ctx, P([[-24, 126], [-64, 70], [-50, 128], [-30, 140]]), '#FFD82E', null);
    poly(ctx, P([[24, 126], [64, 70], [50, 128], [30, 140]]), '#ffb400', null);
  } else {
    poly(ctx, P([[-30, 114], [-76, 148], [-80, 192], [80, 192], [76, 148], [30, 114], [16, 130], [-16, 130]]), '#0d8a6e', OUT, lw);
    poly(ctx, P([[16, 130], [30, 114], [76, 148], [80, 192], [28, 192]]), '#075e57', null);
    poly(ctx, P([[-30, 114], [-58, 92], [-44, 142], [-24, 140]]), '#11D6C4', OUT, lw);
    poly(ctx, P([[30, 114], [58, 92], [44, 142], [24, 140]]), '#0bbfa5', OUT, lw);
  }
  // torso: royal jacket / hero jacket with cel shadow, trim, brooch
  poly(ctx, P([[-44, 192], [-40, 138], [-16, 124], [0, 152], [16, 124], [40, 138], [44, 192]]),
    king ? '#fff3da' : '#145DE4', OUT, lw);
  poly(ctx, P([[0, 152], [16, 124], [40, 138], [44, 192], [6, 192]]),
    king ? 'rgba(240,180,90,0.55)' : 'rgba(16,20,90,0.45)', null);
  poly(ctx, P([[-16, 124], [0, 152], [16, 124], [10, 118], [-10, 118]]), king ? '#E92345' : '#FFF8D9', OUT, lw * 0.8);
  ctx.strokeStyle = '#FFD82E'; ctx.lineWidth = Math.max(2, 3.4 * u); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(X(-38), Y(142)); ctx.quadraticCurveTo(X(0), Y(160), X(38), Y(142)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(X(-40), Y(168)); ctx.quadraticCurveTo(X(0), Y(184), X(40), Y(168)); ctx.stroke();
  // epaulettes with fringe
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#FFD82E';
    ctx.beginPath(); ctx.ellipse(X(s * 52), Y(140), 19 * u, 11 * v, s * 0.35, 0, 7); ctx.fill();
    ctx.strokeStyle = OUT; ctx.lineWidth = lw * 0.85; ctx.stroke();
    ctx.strokeStyle = '#f06400'; ctx.lineWidth = Math.max(1.4, 2.2 * u);
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(X(s * 52 + i * 6), Y(148)); ctx.lineTo(X(s * 54 + i * 6), Y(162)); ctx.stroke();
    }
    star(ctx, X(s * 52), Y(138), 6.5 * u, king ? '#E92345' : '#11D6C4');
  }
  // gem brooch at the throat
  ctx.save(); ctx.translate(cx, Y(146)); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = king ? '#E92345' : '#11D6C4';
  const bs = 10 * Math.min(u, v) + 3;
  ctx.fillRect(-bs / 2, -bs / 2, bs, bs);
  ctx.strokeStyle = '#FFD82E'; ctx.lineWidth = Math.max(1.8, 2.6 * u); ctx.strokeRect(-bs / 2, -bs / 2, bs, bs);
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(-bs / 2, -bs / 2, bs / 2, bs / 2);
  ctx.restore();

  // neck + face (pointed anime chin, cel shadow on one side)
  poly(ctx, P([[-10, 108], [10, 108], [12, 130], [-12, 130]]), '#f2a97e', OUT, lw * 0.8);
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#ffd7b0';
    ctx.beginPath(); ctx.ellipse(X(s * 29), Y(94), 6.5 * u, 10 * v, s * 0.15, 0, 7); ctx.fill();
    ctx.strokeStyle = OUT; ctx.lineWidth = lw * 0.8; ctx.stroke();
  }
  const face = () => {
    ctx.beginPath();
    ctx.moveTo(X(-27), Y(66));
    ctx.quadraticCurveTo(X(-30), Y(96), X(-16), Y(114));
    ctx.quadraticCurveTo(X(-6), Y(126), X(0), Y(127));
    ctx.quadraticCurveTo(X(6), Y(126), X(16), Y(114));
    ctx.quadraticCurveTo(X(30), Y(96), X(27), Y(66));
    ctx.quadraticCurveTo(X(0), Y(54), X(-27), Y(66));
    ctx.closePath();
  };
  face(); ctx.fillStyle = '#ffd7b0'; ctx.fill();
  ctx.save(); face(); ctx.clip();
  ctx.fillStyle = 'rgba(242,140,90,0.55)';
  ctx.beginPath();
  ctx.moveTo(X(10), Y(54)); ctx.lineTo(X(32), Y(60)); ctx.lineTo(X(32), Y(130)); ctx.lineTo(X(4), Y(130));
  ctx.quadraticCurveTo(X(16), Y(94), X(10), Y(54)); ctx.closePath(); ctx.fill();
  ctx.fillStyle = king ? 'rgba(255,90,140,0.30)' : 'rgba(255,110,150,0.55)';
  ctx.beginPath(); ctx.ellipse(X(-19), Y(104), 7 * u, 4 * v, -0.2, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(X(19), Y(104), 7 * u, 4 * v, 0.2, 0, 7); ctx.fill();
  ctx.restore();
  face(); ctx.strokeStyle = OUT; ctx.lineWidth = lw; ctx.stroke();

  // brows, eyes, nose, mouth
  ctx.strokeStyle = king ? '#4a2a8e' : '#0a4a8e'; ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(2.2, 4 * Math.min(u, v));
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(X(s * 23), Y(king ? 80 : 82));
    ctx.quadraticCurveTo(X(s * 14), Y(king ? 74 : 76), X(s * 5), Y(king ? 79 : 80));
    ctx.stroke();
  }
  animeEye(ctx, X(-14), Y(94), 19 * u, 15 * v, king ? ['#ff7a5c', '#c4002e'] : ['#5ff2ff', '#0a5ae8'], king, 1);
  animeEye(ctx, X(14), Y(94), 19 * u, 15 * v, king ? ['#ff7a5c', '#c4002e'] : ['#5ff2ff', '#0a5ae8'], king, -1);
  ctx.strokeStyle = 'rgba(160,90,50,0.9)'; ctx.lineWidth = Math.max(1.2, 1.8 * u);
  ctx.beginPath(); ctx.moveTo(X(1), Y(100)); ctx.quadraticCurveTo(X(-1.5), Y(107), X(1.5), Y(108)); ctx.stroke();
  if (king) { // arrogant smirk with one fang
    ctx.strokeStyle = '#7a1030'; ctx.lineWidth = Math.max(2, 3.2 * Math.min(u, v));
    ctx.beginPath(); ctx.moveTo(X(-9), Y(114));
    ctx.quadraticCurveTo(X(2), Y(119), X(13), Y(111)); ctx.stroke();
    poly(ctx, P([[7, 113.5], [11, 112], [8.5, 118]]), '#ffffff', OUT, lw * 0.55);
  } else { // determined open grin
    ctx.beginPath();
    ctx.moveTo(X(-10), Y(111)); ctx.quadraticCurveTo(X(0), Y(124), X(11), Y(110));
    ctx.quadraticCurveTo(X(0), Y(115), X(-10), Y(111)); ctx.closePath();
    ctx.fillStyle = '#8e1f38'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = lw * 0.8; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(X(-8), Y(110.6), 17 * u, 3.6 * v);
  }

  // front bangs: zigzag spikes over the forehead + long side locks
  const bangs = king
    ? [[-30, 84], [-30, 56], [-18, 44], [-16, 72], [-6, 40], [-2, 70], [8, 38], [12, 68], [22, 44], [24, 74], [31, 58], [30, 86], [20, 70], [10, 82], [0, 68], [-11, 82], [-21, 70]]
    : [[-30, 82], [-29, 52], [-17, 40], [-15, 68], [-5, 36], [-1, 66], [9, 34], [13, 64], [23, 42], [25, 72], [31, 54], [30, 84], [19, 68], [9, 80], [-1, 66], [-12, 80], [-22, 68]];
  poly(ctx, P(bangs), king ? '#f2ecff' : '#2ad8ff', OUT, lw);
  ctx.save();
  ctx.beginPath(); P(bangs).forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
  ctx.closePath(); ctx.clip();
  ctx.fillStyle = king ? 'rgba(122,84,255,0.50)' : 'rgba(10,90,220,0.45)';
  ctx.fillRect(X(8), Y(30), 26 * u, 60 * v);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [hx, hy] of [[-18, 50], [2, 46], [18, 52]]) {
    ctx.save(); ctx.translate(X(hx), Y(hy)); ctx.rotate(0.45);
    ctx.fillRect(-1.8 * u, -10 * v, 3.6 * u, 20 * v); ctx.restore();
  }
  ctx.restore();
  poly(ctx, P(bangs), null, OUT, lw);
  for (const s of [-1, 1]) { // side locks framing the face
    poly(ctx, P([[s * 26, 62], [s * 38, 78], [s * 33, 112], [s * 40, 134], [s * 27, 122], [s * 25, 92]]),
      king ? '#d9c8ff' : '#0fb4e8', OUT, lw);
    poly(ctx, P([[s * 33, 112], [s * 40, 134], [s * 27, 122]]), king ? '#FA168D' : '#0a5ae8', null);
  }

  if (king) { // tilted gold crown with court gems, worn over the mane
    ctx.save(); ctx.translate(X(15), Y(25)); ctx.rotate(-0.16);
    const cw = 70 * u, ch = 42 * v;
    poly(ctx, [[-cw / 2, ch * 0.4], [-cw / 2, -ch * 0.5], [-cw * 0.22, ch * 0.05], [0, -ch * 0.85],
      [cw * 0.22, ch * 0.05], [cw / 2, -ch * 0.5], [cw / 2, ch * 0.4]], '#FFD82E', OUT, lw);
    poly(ctx, [[0, -ch * 0.85], [cw * 0.22, ch * 0.05], [cw / 2, -ch * 0.5], [cw / 2, ch * 0.4], [0, ch * 0.4]],
      'rgba(240,100,0,0.55)', null);
    ctx.fillStyle = '#f06400'; ctx.fillRect(-cw / 2, ch * 0.18, cw, ch * 0.22);
    ctx.strokeStyle = OUT; ctx.lineWidth = lw * 0.8; ctx.strokeRect(-cw / 2, ch * 0.18, cw, ch * 0.22);
    for (const [gx, gc] of [[-0.32, '#00E9FF'], [0, '#E92345'], [0.32, '#11D6C4']]) {
      ctx.fillStyle = gc; ctx.beginPath(); ctx.arc(gx * cw, ch * 0.29, 4.6 * u, 0, 7); ctx.fill();
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(gx * cw - 1.6 * u, ch * 0.29 - 1.6 * v, 1.5 * u, 0, 7); ctx.fill();
    }
    for (const gx of [-0.5, 0, 0.5]) star(ctx, gx * cw, (gx === 0 ? -ch * 0.95 : -ch * 0.60), 6 * u, '#fff3a8');
    ctx.restore();
  } else { // hero gold circlet + mint gem
    ctx.strokeStyle = '#FFD82E'; ctx.lineWidth = Math.max(3, 5 * Math.min(u, v)); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(X(-27), Y(64)); ctx.quadraticCurveTo(X(0), Y(50), X(27), Y(64)); ctx.stroke();
    ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, 1.4 * u);
    ctx.beginPath(); ctx.moveTo(X(-27), Y(67)); ctx.quadraticCurveTo(X(0), Y(53), X(27), Y(67)); ctx.stroke();
    ctx.save(); ctx.translate(cx, Y(56)); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#11D6C4'; const gs = 11 * Math.min(u, v) + 3;
    ctx.fillRect(-gs / 2, -gs / 2, gs, gs);
    ctx.strokeStyle = OUT; ctx.lineWidth = 1.6; ctx.strokeRect(-gs / 2, -gs / 2, gs, gs);
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(-gs / 2, -gs / 2, gs / 2, gs / 2);
    ctx.restore();
  }

  // duelist arm: King fans three stolen cards, hero raises one card high
  if (!opts.noArm) {
  const armSide = king ? -1 : 1;
  ctx.strokeStyle = OUT; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(9, 17 * u);
  ctx.beginPath(); ctx.moveTo(X(armSide * 44), Y(146));
  ctx.quadraticCurveTo(X(armSide * 68), Y(king ? 150 : 132), X(armSide * 62), Y(king ? 128 : 104)); ctx.stroke();
  ctx.strokeStyle = king ? '#c40f3d' : '#0d8a6e'; ctx.lineWidth = Math.max(6.5, 12.5 * u);
  ctx.beginPath(); ctx.moveTo(X(armSide * 44), Y(146));
  ctx.quadraticCurveTo(X(armSide * 68), Y(king ? 150 : 132), X(armSide * 62), Y(king ? 128 : 104)); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(1.6, 2.6 * u);
  ctx.beginPath(); ctx.moveTo(X(armSide * 50), Y(140));
  ctx.quadraticCurveTo(X(armSide * 70), Y(king ? 142 : 126), X(armSide * 65), Y(king ? 126 : 106)); ctx.stroke();
  const handX = X(armSide * 62), handY = Y(king ? 126 : 100);
  if (!king) { // hero holds a glowing cyan orb, ringed, sparkles orbiting
    const or = 17 * Math.min(u, v) + 4;
    ctx.save();
    ctx.shadowColor = '#00E9FF'; ctx.shadowBlur = 22;
    const og = ctx.createRadialGradient(handX - or * 0.35, handY - or * 0.4, 2, handX, handY, or);
    og.addColorStop(0, '#ffffff'); og.addColorStop(0.35, '#00E9FF');
    og.addColorStop(0.8, '#145DE4'); og.addColorStop(1, '#141C69');
    ctx.fillStyle = og; ctx.beginPath(); ctx.arc(handX, handY, or, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#101044'; ctx.lineWidth = lw * 0.9; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,248,217,0.95)'; ctx.lineWidth = Math.max(1.6, 2.6 * u);
    ctx.beginPath(); ctx.ellipse(handX, handY, or * 1.45, or * 0.42, -0.5, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#FFD82E'; ctx.lineWidth = Math.max(1.2, 1.8 * u);
    ctx.beginPath(); ctx.ellipse(handX, handY, or * 1.45, or * 0.42, -0.5, 0.4, 2.4); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.ellipse(handX - or * 0.38, handY - or * 0.45, or * 0.28, or * 0.16, -0.6, 0, 7); ctx.fill();
    star(ctx, handX + or * 0.15, handY + or * 0.1, or * 0.34, '#FFF8D9');
    sparkle(ctx, handX - or * 1.5, handY - or * 0.9, 6 * u, '#00E9FF');
    sparkle(ctx, handX + or * 1.35, handY - or * 1.15, 5 * u, '#ffffff');
    sparkle(ctx, handX + or * 0.4, handY - or * 1.7, 4.4 * u, '#FFD82E');
    ctx.restore();
  }
  const fan = king ? [0] : [];
  const fanCols = ['#E92345'];
  fan.forEach((rot, i) => {
    ctx.save(); ctx.translate(handX, handY); ctx.rotate(rot - 0.18);
    const cw = 34 * u, ch = 48 * v;
    ctx.shadowColor = 'rgba(20,10,60,0.55)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
    ctx.fillStyle = fanCols[i]; rr(ctx, -cw / 2, -ch, cw, ch, 4 * u); ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = '#FFF8D9'; ctx.lineWidth = Math.max(1.8, 3 * u); ctx.stroke();
    ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, 1.5 * u);
    rr(ctx, -cw / 2 + 3 * u, -ch + 3 * v, cw - 6 * u, ch - 6 * v, 3 * u); ctx.stroke();
    star(ctx, 0, -ch * 0.58, 8 * u, '#FFF8D9');
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(-cw * 0.32, -ch * 0.30, cw * 0.64, 4 * v);
    ctx.fillRect(-cw * 0.32, -ch * 0.18, cw * 0.44, 4 * v);
    ctx.restore();
  });
  ctx.fillStyle = '#ffd7b0';
  ctx.beginPath(); ctx.ellipse(handX, handY + 2 * v, 8.5 * u, 7 * v, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = OUT; ctx.lineWidth = lw * 0.85; ctx.stroke();
  ctx.strokeStyle = 'rgba(160,90,50,0.9)'; ctx.lineWidth = Math.max(1, 1.5 * u);
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.moveTo(handX + i * 4.4 * u, handY - 3 * v);
    ctx.lineTo(handX + i * 4.4 * u, handY + 4 * v); ctx.stroke();
  }
  }
  // rim light down the lit side + sparkles
  ctx.strokeStyle = king ? 'rgba(255,240,190,0.95)' : 'rgba(190,252,255,0.95)';
  ctx.lineWidth = Math.max(2, 3.4 * u); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(X(58), Y(46));
  ctx.quadraticCurveTo(X(76), Y(84), X(64), Y(128)); ctx.stroke();
  sparkle(ctx, X(-66), Y(58), 8 * u, '#ffffff');
  sparkle(ctx, X(70), Y(34), 6.5 * u, '#FFD82E');
  sparkle(ctx, X(-58), Y(168), 6 * u, king ? '#ff8ae2' : '#8ff5ff');
  ctx.restore();
}

export function drawKing(ctx, x, y, w, h, opts = {}) {
  drawAnimeBust(ctx, x, y, w, h, true, opts);
}
export function drawHero(ctx, x, y, w, h, opts = {}) {
  drawAnimeBust(ctx, x, y, w, h, false, opts);
}


// Anime spell-creature motif: bold cel-shaded mass, thick indigo outline,
// flat offset shadow, inner detail, sparkle field. One silhouette per spell.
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
    fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.45, cream); fg.addColorStop(0.8, top); fg.addColorStop(1, mid);
    return fg;
  };
  const shape = (fn) => {
    ctx.save(); ctx.translate(s * 0.035, s * 0.045); // flat cel shadow
    ctx.beginPath(); fn(); ctx.fillStyle = 'rgba(25,18,56,0.38)'; ctx.fill(); ctx.restore();
    ctx.beginPath(); fn();
    ctx.fillStyle = fillGrad(); ctx.fill();
    ctx.strokeStyle = '#101044'; ctx.lineWidth = Math.max(2.2, s * 0.048); ctx.lineJoin = 'round'; ctx.stroke();
    ctx.save(); ctx.beginPath(); fn(); ctx.clip(); // cel shade band
    ctx.fillStyle = 'rgba(25,18,56,0.20)';
    ctx.fillRect(cx + s * 0.10, y, w, h); ctx.restore();
  };
  const detail = (fn, col = deep, lw = 0.03) => {
    ctx.beginPath(); fn();
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.6, s * lw * 1.25); ctx.stroke();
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
  for (let i = 0; i < 7; i++) {
    sparkle(ctx, x + rng.next() * w, y + rng.next() * h, 2.5 + rng.next() * 4.5,
      ['#ffffff', '#FFD82E', '#8ff5ff'][i % 3]);
  }
  ctx.restore();
}


// Chibi court familiar: a tiny original anime spirit per court, big eyes and
// all, riding the corner of the card art. Ember = flame imp, Tide = wave
// sprite, Thorn = vine imp, Gilt = coin imp.
export function drawFamiliar(ctx, courtId, cx, cy, r) {
  const cols = { ember: ['#ff8a1f', '#E92345'], tide: ['#2ad8ff', '#145DE4'],
    thorn: ['#c86bff', '#5b1fd6'], gilt: ['#FFD82E', '#f06400'] }[courtId] ?? ['#ff8a1f', '#E92345'];
  ctx.save();
  ctx.shadowColor = 'rgba(20,10,60,0.5)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
  // ears / crest per court
  ctx.fillStyle = cols[1]; ctx.strokeStyle = '#101044'; ctx.lineWidth = Math.max(1.2, r * 0.14);
  if (courtId === 'ember') {
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.7, cy - r * 0.4);
    ctx.quadraticCurveTo(cx - r * 0.9, cy - r * 1.5, cx - r * 0.2, cy - r * 1.1);
    ctx.quadraticCurveTo(cx, cy - r * 1.9, cx + r * 0.35, cy - r * 1.15);
    ctx.quadraticCurveTo(cx + r * 0.95, cy - r * 1.45, cx + r * 0.7, cy - r * 0.4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (courtId === 'tide') {
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.75, cy - r * 0.35);
    ctx.quadraticCurveTo(cx - r * 1.1, cy - r * 1.3, cx - r * 0.25, cy - r * 1.05);
    ctx.quadraticCurveTo(cx + r * 0.3, cy - r * 1.7, cx + r * 0.55, cy - r * 0.95);
    ctx.quadraticCurveTo(cx + r * 1.05, cy - r * 1.1, cx + r * 0.75, cy - r * 0.35);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (courtId === 'thorn') {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * r * 0.35, cy - r * 0.75);
      ctx.quadraticCurveTo(cx + s * r * 1.25, cy - r * 1.5, cx + s * r * 1.05, cy - r * 0.45);
      ctx.quadraticCurveTo(cx + s * r * 0.7, cy - r * 0.8, cx + s * r * 0.35, cy - r * 0.75);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  } else {
    ctx.beginPath(); ctx.arc(cx, cy - r * 1.05, r * 0.42, 0, 7); ctx.fill(); ctx.stroke();
    star(ctx, cx, cy - r * 1.05, r * 0.3, '#FFF8D9');
  }
  // round body, cel shadow, belly
  const bg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  bg.addColorStop(0, '#FFF8D9'); bg.addColorStop(0.45, cols[0]); bg.addColorStop(1, cols[1]);
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.92, 0, 0, 7); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = '#101044'; ctx.lineWidth = Math.max(1.4, r * 0.16); ctx.stroke();
  ctx.fillStyle = 'rgba(255,247,230,0.9)';
  ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.42, r * 0.48, r * 0.36, 0, 0, 7); ctx.fill();
  // huge anime eyes + mouth + blush
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(cx + s * r * 0.36, cy - r * 0.12, r * 0.24, r * 0.32, 0, 0, 7); ctx.fill();
    ctx.fillStyle = cols[1];
    ctx.beginPath(); ctx.ellipse(cx + s * r * 0.36, cy - r * 0.08, r * 0.15, r * 0.23, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#160a2e';
    ctx.beginPath(); ctx.ellipse(cx + s * r * 0.36, cy - r * 0.06, r * 0.07, r * 0.13, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx + s * r * 0.30, cy - r * 0.20, r * 0.06, 0, 7); ctx.fill();
    ctx.strokeStyle = '#160a2e'; ctx.lineWidth = Math.max(1.2, r * 0.13); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx + s * r * 0.36, cy - r * 0.14, r * 0.25, Math.PI * 1.08, Math.PI * 1.95); ctx.stroke();
    ctx.fillStyle = 'rgba(255,110,150,0.65)';
    ctx.beginPath(); ctx.ellipse(cx + s * r * 0.62, cy + r * 0.18, r * 0.18, r * 0.10, 0, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = '#7a1030'; ctx.lineWidth = Math.max(1.2, r * 0.12);
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.14, r * 0.16, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  sparkle(ctx, cx + r * 0.95, cy - r * 0.75, r * 0.34, '#ffffff');
  ctx.restore();
}

// Glossy original anime trading card: saturated court frame, holo shine,
// burst-ray art window with the spell creature + court familiar, rarity
// stars, and the two face numbers in big corner discs (HIS crimson left,
// YOURS mint right) so the decision reads at thumbnail size.
export function drawCard(ctx, form, x, y, w, h, opts = {}) {
  const court = courtOf(form.court);
  const [top, mid, bot, cream, deep] = COURT_ART[form.court];
  ctx.save();
  if (opts.lift) { ctx.shadowColor = 'rgba(20,10,60,0.65)'; ctx.shadowBlur = 11; ctx.shadowOffsetY = 5; }
  const bg = ctx.createLinearGradient(x, y, x + w * 0.5, y + h);
  bg.addColorStop(0, top); bg.addColorStop(0.5, mid); bg.addColorStop(1, bot);
  ctx.fillStyle = bg; rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = '#101044'; ctx.lineWidth = 2.6; rr(ctx, x, y, w, h, 8); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,247,230,0.95)'; ctx.lineWidth = 1.6;
  rr(ctx, x + 3, y + 3, w - 6, h - 6, 6); ctx.stroke();
  if (opts.selected) { ctx.strokeStyle = '#FFD82E'; ctx.lineWidth = 3.2; rr(ctx, x - 3, y - 3, w + 6, h + 6, 10); ctx.stroke(); }
  // art window: burst rays + sky, creature motif, familiar in the corner
  const ax = x + w * 0.07, ay = y + h * 0.345, aw = w * 0.86, ah = h * 0.415;
  ctx.save(); rr(ctx, ax, ay, aw, ah, 6); ctx.clip();
  const sky = ctx.createLinearGradient(ax, ay, ax, ay + ah);
  sky.addColorStop(0, '#b8fbff'); sky.addColorStop(0.55, cream); sky.addColorStop(1, top);
  ctx.fillStyle = sky; ctx.fillRect(ax, ay, aw, ah);
  ctx.save(); ctx.translate(ax + aw / 2, ay + ah * 0.52);
  for (let i = 0; i < 14; i++) {
    ctx.rotate(Math.PI / 7);
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.38)' : 'rgba(255,210,62,0.20)';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(aw * 0.85, -ah * 0.10); ctx.lineTo(aw * 0.85, ah * 0.10);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  drawMotif(ctx, form.motif, ax + 1, ay + 1, aw - 2, ah - 2, form.court, form.artSeed);
  if (Math.min(aw, ah) >= 34) drawFamiliar(ctx, form.court, ax + aw * 0.83, ay + ah * 0.74, Math.min(aw, ah) * 0.2775);
  ctx.restore();
  ctx.strokeStyle = '#101044'; ctx.lineWidth = 2; rr(ctx, ax, ay, aw, ah, 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,247,230,0.9)'; ctx.lineWidth = 1.2; rr(ctx, ax + 2.5, ay + 2.5, aw - 5, ah - 5, 5); ctx.stroke();
  // name plate (indigo, gold edge) + rarity stars
  const nameH = Math.max(15, h * 0.155);
  const ng = ctx.createLinearGradient(x, y, x + w, y);
  ng.addColorStop(0, '#141C69'); ng.addColorStop(0.6, '#3d1f9e'); ng.addColorStop(1, '#141C69');
  ctx.fillStyle = ng; rr(ctx, x + 4, y + 4, w - 8, nameH, 5); ctx.fill();
  ctx.strokeStyle = '#FFD82E'; ctx.lineWidth = 1.6; ctx.stroke();
  let nameSize = Math.max(9, Math.min(14.5, w * 0.155));
  const label = form.name.toUpperCase();
  ctx.font = `900 ${nameSize}px ${FONT}`;
  while (nameSize > 8 && ctx.measureText(label).width > w - 12) {
    nameSize -= 0.5; ctx.font = `900 ${nameSize}px ${FONT}`;
  }
  text(ctx, label, x + w / 2, y + 4 + nameH / 2 + 0.5, nameSize, '#ffffff', 'center', 900, 0.2);
  // court / rank / keyword strip on white sticker
  const cy2 = y + h * 0.26;
  ctx.fillStyle = '#FFF8D9'; rr(ctx, x + 4, cy2 - h * 0.055, w - 8, h * 0.11, 5); ctx.fill();
  ctx.strokeStyle = deep; ctx.lineWidth = 1.5; ctx.stroke();
  const stripLabel = `${court.name} ${'I'.repeat(form.rank + 1)} · ${form.keyword.toUpperCase()}`;
  let stripSize = Math.max(8, Math.min(11, w * 0.125 - 1.5));
  ctx.font = `900 ${stripSize}px ${FONT}`;
  while (stripSize > 7.5 && ctx.measureText(stripLabel).width > w - 16) {
    stripSize -= 0.5; ctx.font = `900 ${stripSize}px ${FONT}`;
  }
  text(ctx, stripLabel, x + w / 2, cy2 + 0.5, stripSize, deep, 'center', 900, 0.2);
  for (let i = 0; i <= form.rank; i++) { // rarity stars tucked in art corner
    star(ctx, ax + 9 + i * 11, ay + 9, 4.6, '#FFD82E');
  }
  // two-face corner discs
  const r = Math.max(12, Math.min(17, w * 0.17));
  const ny = y + h - r - 3;
  for (const [nx, val, col, lab] of [
    [x + r + 5, `−${form.king}`, '#E92345', 'HIS'],
    [x + w - r - 5, `${form.you}`, '#00B989', 'YOURS'],
  ]) {
    ctx.save();
    ctx.shadowColor = 'rgba(20,10,60,0.6)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
    const dg = ctx.createRadialGradient(nx - r * 0.35, ny - r * 0.4, 2, nx, ny, r);
    dg.addColorStop(0, '#ffffff'); dg.addColorStop(0.28, col); dg.addColorStop(1, col);
    ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(nx, ny, r, 0, 7); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#101044'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(nx, ny, r, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,247,230,0.95)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(nx, ny, r - 2.6, 0, 7); ctx.stroke();
    text(ctx, val, nx, ny - r * 0.14, r * 1.02, '#ffffff', 'center', 900, 0);
    text(ctx, lab, nx, ny + r * 0.52, Math.max(6.5, r * 0.42), 'rgba(255,247,230,0.98)', 'center', 900, 0.6);
  }
  for (let i = 0; i < form.cost; i++) {
    ctx.fillStyle = '#FFD82E';
    ctx.beginPath(); ctx.arc(x + w / 2 + (i - (form.cost - 1) / 2) * 10, ny + r * 0.35, 3.4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#101044'; ctx.lineWidth = 1; ctx.stroke();
  }
  // holo shine sweep
  ctx.save(); rr(ctx, x, y, w, h, 8); ctx.clip();
  const hg = ctx.createLinearGradient(x, y + h, x + w, y);
  hg.addColorStop(0.38, 'rgba(255,255,255,0)'); hg.addColorStop(0.5, 'rgba(255,255,255,0.30)');
  hg.addColorStop(0.62, 'rgba(140,240,255,0.16)'); hg.addColorStop(0.74, 'rgba(255,255,255,0)');
  ctx.fillStyle = hg; ctx.fillRect(x, y, w, h);
  ctx.restore();
  if (opts.dim) { ctx.fillStyle = 'rgba(24,16,70,0.45)'; rr(ctx, x, y, w, h, 8); ctx.fill(); }
  ctx.restore();
}

// Hidden card back, original anime design: swirling vortex, crown-and-eye
// emblem, stars; the threat court is named on the sticker at the foot.
export function drawSigilCard(ctx, x, y, w, h, color, label, courtId) {
  const art = COURT_ART[courtId] ?? [color, color, '#3d1f9e', '#FFF8D9', '#141C69'];
  ctx.save();
  ctx.shadowColor = 'rgba(20,10,60,0.6)'; ctx.shadowBlur = 9; ctx.shadowOffsetY = 4;
  const bg = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
  bg.addColorStop(0, art[0]); bg.addColorStop(0.55, art[1]); bg.addColorStop(1, art[2]);
  ctx.fillStyle = bg; rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = '#101044'; ctx.lineWidth = 2.6; rr(ctx, x, y, w, h, 8); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,247,230,0.95)'; ctx.lineWidth = 1.6;
  rr(ctx, x + 3, y + 3, w - 6, h - 6, 6); ctx.stroke();
  const cx = x + w / 2, cy = y + h * 0.40, s = Math.min(w, h);
  ctx.save(); rr(ctx, x + 4, y + 4, w - 8, h - 8, 6); ctx.clip();
  ctx.translate(cx, cy);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.30)' : 'rgba(255,255,255,0)';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 0.95, -s * 0.09); ctx.lineTo(s * 0.95, s * 0.09);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  const hg = ctx.createRadialGradient(cx, cy, 2, cx, cy, s * 0.62);
  hg.addColorStop(0, 'rgba(255,247,230,0.9)'); hg.addColorStop(1, 'rgba(255,247,230,0)');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(cx, cy, s * 0.62, 0, 7); ctx.fill();
  // crown emblem with an eye gem
  ctx.fillStyle = '#FFD82E'; ctx.strokeStyle = '#101044'; ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.34, cy + s * 0.20);
  ctx.lineTo(cx - s * 0.34, cy - s * 0.22); ctx.lineTo(cx - s * 0.15, cy);
  ctx.lineTo(cx, cy - s * 0.36); ctx.lineTo(cx + s * 0.15, cy);
  ctx.lineTo(cx + s * 0.34, cy - s * 0.22); ctx.lineTo(cx + s * 0.34, cy + s * 0.20);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f06400'; ctx.fillRect(cx - s * 0.34, cy + s * 0.08, s * 0.68, s * 0.12);
  ctx.strokeRect(cx - s * 0.34, cy + s * 0.08, s * 0.68, s * 0.12);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(cx, cy - s * 0.02, s * 0.15, s * 0.09, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#101044'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = art[1]; ctx.beginPath(); ctx.arc(cx, cy - s * 0.02, s * 0.055, 0, 7); ctx.fill();
  ctx.fillStyle = '#160a2e'; ctx.beginPath(); ctx.arc(cx, cy - s * 0.02, s * 0.026, 0, 7); ctx.fill();
  for (const [ox, oy] of [[-0.34, -0.30], [0, -0.44], [0.34, -0.30]]) {
    star(ctx, cx + ox * s, cy + oy * s, s * 0.075, '#FFF8D9');
  }
  text(ctx, '?', cx, cy + s * 0.40, s * 0.30, '#ffffff', 'center', 900, 0);
  sparkle(ctx, x + w * 0.16, y + h * 0.14, 5, '#ffffff');
  sparkle(ctx, x + w * 0.86, y + h * 0.62, 4.4, '#FFD82E');
  if (label) {
    const lh = Math.max(15, h * 0.19);
    ctx.fillStyle = '#141C69'; rr(ctx, x + 4, y + h - lh, w - 8, lh - 4, 5); ctx.fill();
    ctx.strokeStyle = '#FFD82E'; ctx.lineWidth = 1.5; ctx.stroke();
    let ls = Math.max(9, w * 0.16);
    ctx.font = `900 ${ls}px ${FONT}`;
    while (ls > 7.5 && ctx.measureText(label).width > w - 12) { ls -= 0.5; ctx.font = `900 ${ls}px ${FONT}`; }
    text(ctx, label, cx, y + h - lh / 2 - 1, ls, '#ffffff', 'center', 900, 0.6);
  }
  ctx.restore();
}

// ---- FULL-BODY duelists, smooth edition: flowing bezier coat tails, tapered
// gradient legs, rounded boots, soft ground shadow. No boxes, no pixel steps —
// every silhouette is a curve, shaded with soft multi-layer gradients. The
// cel bust (hair, face, jacket, card arm) rides on top of the legs.
export function drawFullBody(ctx, x, y, w, h, king, opts = {}) {
  const cx = x + w / 2, hipY = y + h * 0.545, footY = y + h - 4;
  const u = w / 120;
  ctx.save();
  // soft elliptical ground shadow
  const sg = ctx.createRadialGradient(cx, footY, 2, cx, footY, w * 0.52);
  sg.addColorStop(0, 'rgba(24,10,60,0.55)'); sg.addColorStop(0.7, 'rgba(24,10,60,0.28)');
  sg.addColorStop(1, 'rgba(24,10,60,0)');
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.ellipse(cx, footY, w * 0.52, h * 0.035, 0, 0, 7); ctx.fill();
  // flowing coat / cape tails behind the legs (smooth S-curves)
  const tailCols = king ? ['#c40f3d', '#7a0a38'] : ['#0d8a6e', '#075e57'];
  for (const s of [-1, 1]) {
    const tg = ctx.createLinearGradient(cx, hipY, cx + s * w * 0.5, footY);
    tg.addColorStop(0, tailCols[0]); tg.addColorStop(1, tailCols[1]);
    ctx.fillStyle = tg; ctx.strokeStyle = '#101044'; ctx.lineWidth = Math.max(1.6, 2.4 * u);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + s * w * 0.10, hipY - h * 0.06);
    ctx.bezierCurveTo(cx + s * w * 0.52, hipY + h * 0.10, cx + s * w * 0.46, hipY + h * 0.30,
      cx + s * w * 0.34, footY - h * 0.015);
    ctx.bezierCurveTo(cx + s * w * 0.24, footY - h * 0.10, cx + s * w * 0.20, hipY + h * 0.22,
      cx + s * w * 0.06, hipY + h * 0.10);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // gold / mint trim sweep along the tail edge
    ctx.strokeStyle = king ? 'rgba(255,194,31,0.95)' : 'rgba(23,230,200,0.95)';
    ctx.lineWidth = Math.max(1.4, 2.2 * u); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + s * w * 0.44, hipY + h * 0.14);
    ctx.bezierCurveTo(cx + s * w * 0.45, hipY + h * 0.28, cx + s * w * 0.38, footY - h * 0.05,
      cx + s * w * 0.34, footY - h * 0.02);
    ctx.stroke();
  }
  // tapered legs: dynamic stance, one knee bent, gradient cel shading
  const legCols = king ? ['#fff3da', '#e8b64c', '#8e5a14'] : ['#145DE4', '#122a7a', '#0a1440'];
  const legs = [
    { s: -1, hip: -0.13, knee: -0.27, ankle: -0.33, bend: 0.012 },
    { s: 1, hip: 0.13, knee: 0.30, ankle: 0.38, bend: -0.02 },
  ];
  for (const L of legs) {
    const hx = cx + L.hip * w, kx = cx + L.knee * w, ax = cx + L.ankle * w;
    const ky = hipY + (footY - hipY) * 0.52, ay = footY - h * 0.055;
    const lg = ctx.createLinearGradient(hx - w * 0.1, hipY, hx + w * 0.12, footY);
    lg.addColorStop(0, legCols[0]); lg.addColorStop(0.55, legCols[1]); lg.addColorStop(1, legCols[2]);
    ctx.fillStyle = lg; ctx.strokeStyle = '#101044'; ctx.lineWidth = Math.max(1.7, 2.6 * u);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(hx - w * 0.115, hipY - h * 0.03);
    ctx.bezierCurveTo(hx - w * 0.13, hipY + h * 0.14, kx - w * 0.085, ky - h * 0.06, kx - w * 0.068, ky);
    ctx.bezierCurveTo(kx - w * 0.06, ky + h * 0.10, ax - w * 0.052, ay - h * 0.05, ax - w * 0.05, ay);
    ctx.lineTo(ax + w * 0.055, ay);
    ctx.bezierCurveTo(ax + w * 0.058, ay - h * 0.08, kx + w * 0.072, ky + h * 0.06, kx + w * 0.078, ky);
    ctx.bezierCurveTo(kx + w * 0.095, ky - h * 0.08, hx + w * 0.125, hipY + h * 0.12, hx + w * 0.115, hipY - h * 0.03);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // soft highlight ribbon down the thigh + knee glow
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = Math.max(1.6, 3 * u); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx - w * 0.035, hipY + h * 0.03);
    ctx.bezierCurveTo(kx - w * 0.03, ky - h * 0.08, ax - w * 0.015, ay - h * 0.10, ax - w * 0.012, ay - h * 0.02);
    ctx.stroke();
    // rounded boot with cuff, toe sweep and sole shine
    const bg2 = ctx.createLinearGradient(ax, ay - h * 0.05, ax, footY);
    bg2.addColorStop(0, king ? '#E92345' : '#11D6C4'); bg2.addColorStop(1, king ? '#7a0a38' : '#075e57');
    ctx.fillStyle = bg2; ctx.strokeStyle = '#101044'; ctx.lineWidth = Math.max(1.7, 2.6 * u);
    ctx.beginPath();
    ctx.moveTo(ax - w * 0.052, ay - h * 0.045);
    ctx.bezierCurveTo(ax - w * 0.058, ay + h * 0.01, ax - w * 0.05, footY - h * 0.012, ax - w * 0.02, footY - h * 0.006);
    ctx.bezierCurveTo(ax + w * 0.10, footY, ax + w * 0.16, footY - h * 0.008, ax + w * 0.155, footY - h * 0.026);
    ctx.bezierCurveTo(ax + w * 0.10, footY - h * 0.045, ax + w * 0.055, ay + h * 0.005, ax + w * 0.052, ay - h * 0.045);
    ctx.bezierCurveTo(ax + w * 0.02, ay - h * 0.062, ax - w * 0.02, ay - h * 0.062, ax - w * 0.052, ay - h * 0.045);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFD82E';
    ctx.beginPath(); ctx.ellipse(ax, ay - h * 0.048, w * 0.055, h * 0.014, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#101044'; ctx.lineWidth = Math.max(1.2, 1.8 * u); ctx.stroke();
    star(ctx, ax + w * 0.07, footY - h * 0.028, Math.max(3, 4.6 * u), '#FFF8D9');
  }
  // sash belt where bust meets legs
  const beltG = ctx.createLinearGradient(cx - w * 0.3, hipY, cx + w * 0.3, hipY);
  beltG.addColorStop(0, king ? '#7a0a38' : '#075e57'); beltG.addColorStop(0.5, king ? '#E92345' : '#11D6C4');
  beltG.addColorStop(1, king ? '#7a0a38' : '#075e57');
  ctx.fillStyle = beltG; ctx.strokeStyle = '#101044'; ctx.lineWidth = Math.max(1.6, 2.4 * u);
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.27, hipY - h * 0.035);
  ctx.quadraticCurveTo(cx, hipY + h * 0.012, cx + w * 0.27, hipY - h * 0.035);
  ctx.quadraticCurveTo(cx, hipY + h * 0.045, cx - w * 0.27, hipY - h * 0.005);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(cx, hipY + h * 0.004); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#FFD82E'; const bs = Math.max(7, w * 0.085);
  ctx.fillRect(-bs / 2, -bs / 2, bs, bs);
  ctx.strokeStyle = '#101044'; ctx.lineWidth = 1.6; ctx.strokeRect(-bs / 2, -bs / 2, bs, bs);
  ctx.restore();
  // flowing hair ribbons streaming sideways (smooth tapered bezier strands)
  const hairCols = king ? ['#e9e2ff', '#8129F2'] : ['#2ad8ff', '#0a5ae8'];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y0 = y + h * (0.16 + i * 0.07), sway = h * (0.05 + i * 0.035);
      const hg2 = ctx.createLinearGradient(cx, y0, cx + s * w * 0.62, y0 + sway);
      hg2.addColorStop(0, hairCols[0]); hg2.addColorStop(1, hairCols[1]);
      ctx.fillStyle = hg2; ctx.strokeStyle = '#101044'; ctx.lineWidth = Math.max(1.4, 2 * u);
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + s * w * 0.16, y0);
      ctx.bezierCurveTo(cx + s * w * 0.44, y0 - sway * 0.4, cx + s * w * 0.58, y0 + sway * 0.5,
        cx + s * w * 0.64, y0 + sway);
      ctx.bezierCurveTo(cx + s * w * 0.48, y0 + sway * 0.72, cx + s * w * 0.30, y0 + h * 0.045,
        cx + s * w * 0.15, y0 + h * 0.05);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  // hero scarf / king cape wave sweeping behind the waist
  const waveCols = king ? ['#E92345', '#7a0a38'] : ['#ff7a1f', '#f06400'];
  const wg = ctx.createLinearGradient(cx - w * 0.6, hipY, cx + w * 0.6, hipY);
  wg.addColorStop(0, waveCols[1]); wg.addColorStop(0.5, waveCols[0]); wg.addColorStop(1, waveCols[1]);
  ctx.fillStyle = wg; ctx.strokeStyle = '#101044'; ctx.lineWidth = Math.max(1.5, 2.2 * u);
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.58, hipY - h * 0.10);
  ctx.bezierCurveTo(cx - w * 0.30, hipY - h * 0.02, cx + w * 0.28, hipY - h * 0.14, cx + w * 0.58, hipY - h * 0.05);
  ctx.bezierCurveTo(cx + w * 0.30, hipY + h * 0.015, cx - w * 0.28, hipY + h * 0.03, cx - w * 0.58, hipY - h * 0.10);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  // cel bust on top: hair, face, jacket, raised card arm
  drawAnimeBust(ctx, x - w * 0.06, y, w * 1.12, h * 0.60, king, opts);
}
export function drawKingFull(ctx, x, y, w, h, opts = {}) { drawFullBody(ctx, x, y, w, h, true, opts); }
export function drawHeroFull(ctx, x, y, w, h, opts = {}) { drawFullBody(ctx, x, y, w, h, false, opts); }

// The crowned discard pile: a fanned stack of spent cards wearing a big gold
// crown — the crown-discard zone, drawn smooth with soft shadow.
export function drawCrownPile(ctx, cx, cy, s, count) {
  ctx.save();
  const cols = ['#ff5a1f', '#00E9FF', '#8129F2', '#ffb400', '#11D6C4'];
  for (let i = -2; i <= 2; i++) {
    ctx.save(); ctx.translate(cx, cy + s * 0.30); ctx.rotate(i * 0.30);
    const cw = s * 0.52, ch = s * 0.78;
    const g = ctx.createLinearGradient(0, -ch, 0, 0);
    g.addColorStop(0, '#FFF8D9'); g.addColorStop(0.35, cols[i + 2]); g.addColorStop(1, cols[i + 2]);
    ctx.shadowColor = 'rgba(20,10,60,0.55)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
    ctx.fillStyle = g; rr(ctx, -cw / 2, -ch, cw, ch, s * 0.08); ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = '#101044'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,247,230,0.95)'; ctx.lineWidth = 1.4;
    rr(ctx, -cw / 2 + 3, -ch + 3, cw - 6, ch - 6, s * 0.06); ctx.stroke();
    star(ctx, 0, -ch * 0.55, s * 0.13, '#FFF8D9');
    ctx.restore();
  }
  // big tilted crown on top of the pile
  ctx.save(); ctx.translate(cx, cy - s * 0.34); ctx.rotate(-0.14);
  const cw = s * 0.96, ch = s * 0.52;
  const cg = ctx.createLinearGradient(-cw / 2, -ch / 2, cw / 2, ch / 2);
  cg.addColorStop(0, '#fff06a'); cg.addColorStop(0.55, '#FFD82E'); cg.addColorStop(1, '#f06400');
  poly(ctx, [[-cw / 2, ch * 0.42], [-cw / 2, -ch * 0.42], [-cw * 0.22, ch * 0.02], [0, -ch * 0.78],
    [cw * 0.22, ch * 0.02], [cw / 2, -ch * 0.42], [cw / 2, ch * 0.42]], cg, '#101044', 2.4);
  ctx.fillStyle = '#f06400'; ctx.fillRect(-cw / 2, ch * 0.16, cw, ch * 0.26);
  ctx.strokeStyle = '#101044'; ctx.lineWidth = 1.8; ctx.strokeRect(-cw / 2, ch * 0.16, cw, ch * 0.26);
  for (const [gx, gc] of [[-0.32, '#00E9FF'], [0, '#E92345'], [0.32, '#11D6C4']]) {
    ctx.fillStyle = gc; ctx.beginPath(); ctx.arc(gx * cw, ch * 0.29, s * 0.075, 0, 7); ctx.fill();
    ctx.strokeStyle = '#101044'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(gx * cw - s * 0.025, ch * 0.29 - s * 0.025, s * 0.024, 0, 7); ctx.fill();
  }
  for (const gx of [-0.5, 0, 0.5]) star(ctx, gx * cw, (gx === 0 ? -ch * 0.88 : -ch * 0.52), s * 0.10, '#fff3a8');
  ctx.restore();
  sparkle(ctx, cx - s * 0.62, cy - s * 0.30, s * 0.12, '#ffffff');
  sparkle(ctx, cx + s * 0.64, cy - s * 0.05, s * 0.10, '#FFD82E');
  ctx.restore();
}

export function targetingLine(ctx, x1, y1, x2, y2, color = PAL.crimsonHot, ctrlY = null) {
  const cy = ctrlY ?? Math.min(y1, y2) - 34;
  ctx.save();
  ctx.strokeStyle = '#fff3a8'; ctx.lineWidth = 7; ctx.setLineDash([8, 5]); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, cy, x2, y2); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, cy, x2, y2); ctx.stroke();
  ctx.setLineDash([]);
  star(ctx, x2, y2, 9, color);
  ctx.restore();
}
export { hashStr };
