// Art v8: original generated sprites + spell-card illustrations (Agnes,
// ../assets/README.md) over procedural arena; procedural duelists/motifs =
// load-failure fallback for every sprite.
import { makeRng, hashStr } from './rng.js';
import { courtOf } from './data.js';
const SPR = {};
export function loadSprites() {
  const names = ['hero', 'king', 'cat',
    ...CARD_ART.map((m) => `card-${m}`),
    ...[7, 9].flatMap((n, k) => Array.from({ length: n },
      (_, i) => `${k ? 'king' : 'hero'}-${i}`))];
  return Promise.all(names.map((n) => new Promise((res) => {
    const im = SPR[n] = new Image();
    im.onload = im.onerror = () => res();
    im.src = new URL(`../assets/${n}.webp`, import.meta.url).href;
  })));
}
const spr = (n) => SPR[n]?.naturalWidth ? SPR[n] : null;
// Motifs with a generated spell illustration (card-<motif>.webp); every other
// motif keeps its procedural icon, which is also the load-failure fallback.
export const CARD_ART = ['bell', 'meteor', 'wave', 'key', 'chalice',
  'crown', 'moth', 'tower', 'serpent', 'bell9'];
export function drawCardArt(ctx, motif, x, y, w, h, courtId, seed) {
  const im = CARD_ART.includes(motif) ? spr(`card-${motif}`) : null;
  if (!im) { drawMotif(ctx, motif, x, y, w, h, courtId, seed); return false; }
  const sc = Math.max(w / im.naturalWidth, h / im.naturalHeight);
  const dw = im.naturalWidth * sc, dh = im.naturalHeight * sc;
  ctx.save(); rr(ctx, x, y, w, h, Math.min(6, h * 0.18)); ctx.clip();
  ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) * 0.42, dw, dh);
  ctx.restore();
  return true;
}
function spritePortrait(ctx, x, y, w, h, im, stops, edge, sel) {
  ctx.save();
  if (sel) { ctx.shadowColor = '#FFD42A'; ctx.shadowBlur = 10; }
  ctx.fillStyle = grad(ctx, x, y, x + w, y + h, stops);
  rr(ctx, x, y, w, h, 7); ctx.fill(); ctx.shadowBlur = 0; ctx.clip();
  const sc = Math.max(w / im.naturalWidth, h / im.naturalHeight);
  const dw = im.naturalWidth * sc, dh = im.naturalHeight * sc;
  ctx.drawImage(im, x + (w - dw) / 2, y + Math.min(0, (h - dh) * 0.25), dw, dh);
  ctx.restore();
  for (const [c, lw, i] of [[sel ? '#FFD42A' : edge, sel ? 3.2 : 2.2, 1],
      ['rgba(255,212,42,0.9)', 1.1, 3.2]]) {
    ctx.strokeStyle = c; ctx.lineWidth = lw;
    rr(ctx, x + i, y + i, w - 2 * i, h - 2 * i, 8 - i); ctx.stroke();
  }
  if (sel) star(ctx, x + w - 3, y + 3, 6, '#FFD42A');
}
export function drawPortrait(ctx, x, y, w, h, kind, variant, sel = false) {
  const king = kind === 'king', v = variant % (king ? 9 : 7);
  const im = spr(`${kind}-${v}`);
  if (!im) return drawPortraitProc(ctx, x, y, w, h, kind, variant, sel);
  const a = king ? KING_ART[v] : HERO_ART[v];
  spritePortrait(ctx, x, y, w, h, im, [[0, king ? '#3a0a3a' : '#0a2a6e'],
    [0.55, a.hairD], [1, king ? '#8e0f3c' : '#1164E8']],
    king ? '#F32496' : '#1164E8', sel);
}
export function drawCatPortrait(ctx, x, y, w, h) {
  const im = spr('cat');
  if (!im) return drawCatProc(ctx, x, y, w, h);
  spritePortrait(ctx, x, y, w, h, im,
    [[0, '#0a2a6e'], [0.55, '#8129E8'], [1, '#F32496']], '#1164E8', false);
}
function spriteFull(ctx, x, y, w, h, im, king) {
  const dh = h * 0.97, dw = dh * im.naturalWidth / im.naturalHeight;
  const full = im.naturalHeight > 500; // full-body vs bust sprite
  const dx = x + w / 2 - dw * (king ? (full ? 0.68 : 0.60) : (full ? 0.34 : 0.38));
  ctx.save();
  ctx.fillStyle = 'rgba(8,6,40,0.45)';
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + h + 2, w * 0.42, 7, 0, 0, 7); ctx.fill();
  ctx.shadowColor = 'rgba(5,4,32,0.55)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 5;
  if (king) { ctx.translate(dx + dw, y + 12); ctx.scale(-1, 1); } // face the hero
  ctx.drawImage(im, king ? 0 : dx, king ? 0 : y + 12, dw, dh);
  ctx.restore();
}

export const PAL = {
  ink: '#101445', midnight: '#101445', navy: '#24216E', royal: '#1164E8',
  cyan: '#00E8F6', turquoise: '#0DCBB7', hotpink: '#F32496', red: '#E51D43',
  gold: '#FFD42A', cream: '#FFF7DC', violet: '#8129E8', green: '#05A77E',
  charcoal: '#24216E', panel: 'rgba(16,20,69,0.95)', bone: '#FFF7DC',
  dim: '#cfd4ff', crimson: '#E51D43', crimsonHot: '#F32496', mint: '#0DCBB7',
  amber: '#FFD42A', darkText: '#101445',
};
export const FONT = '"Arial Narrow","Liberation Sans Narrow","Noto Sans Condensed",Impact,sans-serif';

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
export function plate(ctx, x, y, w, h, fill = '#FFF8D9', edge = PAL.crimson) {
  ctx.save();
  ctx.shadowColor = 'rgba(16,8,48,0.6)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2.5;
  ctx.fillStyle = fill; rr(ctx, x, y, w, h, Math.min(7, h * 0.28)); ctx.fill();
  ctx.restore();
  frame(ctx, x, y, w, h, edge, 1, 2.2);
}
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


export function drawBackground(ctx, W, H, seed = 7) {
  const rng = makeRng(seed * 31 + 7);
  const g = ctx.createLinearGradient(0, 0, W * 0.35, H);
  g.addColorStop(0, '#145DE4'); g.addColorStop(0.3, '#141C69');
  g.addColorStop(0.58, '#8129F2'); g.addColorStop(0.84, '#FA168D'); g.addColorStop(1, '#E92345');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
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
  for (let i = 0; i < 9; i++) {
    const cx0 = rng.next() * W, cy0 = 14 + rng.next() * H * 0.42, s = 26 + rng.next() * 52;
    for (const [dy, col] of [[5, 'rgba(120,90,230,0.55)'], [0, 'rgba(255,255,255,0.92)']]) {
      ctx.fillStyle = col;
      for (const [ox, oy, r] of [[-0.9, 0.12, 0.55], [-0.35, -0.18, 0.8], [0.3, -0.28, 0.95], [0.9, 0.05, 0.6], [0, 0.18, 0.85]]) {
        ctx.beginPath(); ctx.ellipse(cx0 + ox * s, cy0 + dy + oy * s * 0.5, r * s, r * s * 0.52, 0, 0, 7); ctx.fill();
      }
    }
  }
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


export const HERO_ART = [
  { name: 'AZURE HEIR', hair: '#1164E8', hair2: '#00E8F6', hairD: '#0a2a8e', out: '#1164E8', out2: '#FFF7DC', eye: ['#00E8F6', '#1164E8'], style: 'spiky' },
  { name: 'ROSE DUELIST', hair: '#F32496', hair2: '#ff9ecd', hairD: '#8e0f5c', out: '#F32496', out2: '#FFF7DC', eye: ['#ff9ecd', '#c4005c'], style: 'long' },
  { name: 'VERDANT HOOD', hair: '#05A77E', hair2: '#0DCBB7', hairD: '#045c46', out: '#05A77E', out2: '#083d2e', eye: ['#0DCBB7', '#045c46'], style: 'hood' },
  { name: 'PEARL ORACLE', hair: '#d9ccff', hair2: '#ffffff', hairD: '#8129E8', out: '#8129E8', out2: '#FFF7DC', eye: ['#c9a8ff', '#5b1fd6'], style: 'long' },
  { name: 'EMBER BLADE', hair: '#E51D43', hair2: '#ff8a3c', hairD: '#7a0a24', out: '#E51D43', out2: '#2a0a18', eye: ['#ffb03c', '#c43c00'], style: 'spiky' },
  { name: 'SOLAR BARD', hair: '#f2b705', hair2: '#ffe98a', hairD: '#a86a00', out: '#c78a00', out2: '#FFF7DC', eye: ['#0DCBB7', '#0a6e8e'], style: 'long', skin: '#c98a5a', skinD: '#a86a3c' },
  { name: 'GOGGLE SAGE', hair: '#7a4a21', hair2: '#c98a4a', hairD: '#3d2410', out: '#0DCBB7', out2: '#5b3a1a', eye: ['#ffb03c', '#7a4a00'], style: 'goggles' },
];
export const KING_ART = [
  { hair: '#e8e2f2', hair2: '#ffffff', hairD: '#8e7ab8', robe: '#1c0a1e', lining: '#E51D43', accent: '#FFD42A', eye: ['#ff6a4a', '#c40000'], style: 'crown' },
  { hair: '#f4eefc', hair2: '#ffffff', hairD: '#9a86c4', robe: '#160714', lining: '#E51D43', accent: '#FFD42A', eye: ['#ff5a3c', '#b80000'], style: 'crown' },
  { hair: '#2a2a3a', hair2: '#4a5a4a', hairD: '#101018', robe: '#1d2b22', lining: '#05A77E', accent: '#FFD42A', eye: ['#0DCBB7', '#045c46'], style: 'crown' },
  { hair: '#c9a8ff', hair2: '#e9dcff', hairD: '#6e3ac8', robe: '#2a1a5e', lining: '#8129E8', accent: '#00E8F6', eye: ['#c9a8ff', '#5b1fd6'], style: 'long' },
  { hair: '#8ae8ff', hair2: '#e6fdff', hairD: '#1164E8', robe: '#0a2a6e', lining: '#00E8F6', accent: '#FFF7DC', eye: ['#00E8F6', '#0a4a8e'], style: 'crown' },
  { hair: '#f2c84a', hair2: '#ffe98a', hairD: '#a86a00', robe: '#2a1408', lining: '#f06400', accent: '#E51D43', eye: ['#ffb03c', '#a84a00'], style: 'crown' },
  { hair: '#d8d8e2', hair2: '#ffffff', hairD: '#5a5a72', robe: '#16162a', lining: '#8129E8', accent: '#0DCBB7', eye: ['#0DCBB7', '#045c46'], style: 'skull' },
  { hair: '#ffd7ec', hair2: '#ffffff', hairD: '#F32496', robe: '#2a0a24', lining: '#F32496', accent: '#FFD42A', eye: ['#ff9ecd', '#c4005c'], style: 'long' },
  { hair: '#3a3a4a', hair2: '#6e6e8a', hairD: '#101018', robe: '#241428', lining: '#E51D43', accent: '#FFD42A', eye: ['#ff7a5c', '#8e0000'], style: 'demon' },
];
const OUT = '#101445';
function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
function P(ctx, cmds, fill, lw = 2.2, stroke = OUT) {
  ctx.beginPath();
  for (const c of cmds) {
    if (c[0] === 'M') ctx.moveTo(c[1], c[2]);
    else if (c[0] === 'L') ctx.lineTo(c[1], c[2]);
    else if (c[0] === 'Q') ctx.quadraticCurveTo(c[1], c[2], c[3], c[4]);
    else if (c[0] === 'C') ctx.bezierCurveTo(c[1], c[2], c[3], c[4], c[5], c[6]);
    else ctx.closePath();
  }
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke && lw) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function S(ctx, cmds, color, lw) { P(ctx, cmds, null, lw, color); }
function E(ctx, x, y, rx, ry, fill, lw = 0, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, 7);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw) { ctx.strokeStyle = OUT; ctx.lineWidth = lw; ctx.stroke(); }
}
function lock(ctx, bx, by, tx, ty, w, fill, bend = 0.25) {
  const dx = tx - bx, dy = ty - by, len = Math.hypot(dx, dy) || 1;
  const px = -dy / len, py = dx / len;
  const mx = bx + dx * 0.55 + px * len * bend * 0.22, my = by + dy * 0.55 + py * len * bend * 0.22;
  P(ctx, [['M', bx + px * w, by + py * w],
    ['Q', mx + px * w * 0.72, my + py * w * 0.72, tx, ty],
    ['Q', mx - px * w * 0.72, my - py * w * 0.72, bx - px * w, by - py * w], ['Z']], fill, 1.9);
  S(ctx, [['M', bx + px * w * 0.3, by + py * w * 0.3],
    ['Q', mx + px * w * 0.2, my + py * w * 0.2, bx + dx * 0.82, by + dy * 0.82]], 'rgba(255,255,255,0.55)', 1.5);
}
function animeEye(ctx, cx, cy, w, h, iris, sharp, flip) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(flip, 1);
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.quadraticCurveTo(-w * 0.1, -h * (sharp ? 0.62 : 0.8), w / 2, -h * (sharp ? 0.3 : 0.02));
  ctx.quadraticCurveTo(w * 0.1, h * 0.58, -w / 2, 0); ctx.closePath();
  ctx.fillStyle = '#fff'; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = grad(ctx, 0, -h / 2, 0, h / 2, [[0, iris[0]], [1, iris[1]]]);
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.31, h * 0.54, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#160a2e';
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.145, h * 0.31, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(-w * 0.1, -h * 0.24, Math.max(1.2, w * 0.1), 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(w * 0.13, h * 0.18, Math.max(0.8, w * 0.06), 0, 7); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#160a2e'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.8, h * 0.25);
  ctx.beginPath(); ctx.moveTo(-w / 2 - w * 0.07, h * 0.07);
  ctx.quadraticCurveTo(-w * 0.1, -h * (sharp ? 0.68 : 0.85), w / 2 + w * 0.12, -h * (sharp ? 0.44 : 0.1));
  ctx.stroke();
  ctx.lineWidth = Math.max(1, h * 0.1);
  ctx.beginPath(); ctx.moveTo(-w * 0.34, h * 0.36);
  ctx.quadraticCurveTo(0, h * 0.6, w * 0.36, h * 0.27); ctx.stroke();
  ctx.restore();
}
function face(ctx, cx, cy, r, king, v) {
  const skin = v.skin ?? '#ffd9b8', skinD = v.skinD ?? '#f0a878';
  for (const s of [-1, 1]) E(ctx, cx + s * r * 0.98, cy + r * 0.18, r * 0.2, r * 0.32, skin, 1.7, s * 0.15);
  const fc = [['M', cx - r * 0.92, cy - r * 0.55],
    ['C', cx - r * 1.02, cy + r * 0.25, cx - r * 0.62, cy + r * 0.92, cx - r * 0.2, cy + r * 1.12],
    ['Q', cx, cy + r * 1.22, cx + r * 0.2, cy + r * 1.12],
    ['C', cx + r * 0.62, cy + r * 0.92, cx + r * 1.02, cy + r * 0.25, cx + r * 0.92, cy - r * 0.55],
    ['Q', cx, cy - r * 0.95, cx - r * 0.92, cy - r * 0.55], ['Z']];
  P(ctx, fc, skin, 2.1);
  ctx.save(); ctx.beginPath(); ctx.rect(cx, cy - r, r * 1.1, r * 2.3); ctx.clip();
  P(ctx, fc, 'rgba(240,150,95,0.38)', 0, null); ctx.restore();
  P(ctx, fc, null, 2.1);
  E(ctx, cx - r * 0.62, cy + r * 0.52, r * 0.24, r * 0.13, king ? 'rgba(255,90,140,0.28)' : 'rgba(255,110,150,0.5)', 0, -0.2);
  E(ctx, cx + r * 0.62, cy + r * 0.52, r * 0.24, r * 0.13, king ? 'rgba(255,90,140,0.28)' : 'rgba(255,110,150,0.5)', 0, 0.2);
  ctx.strokeStyle = king ? '#4a2a6e' : v.hairD; ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.8, r * 0.13);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    const bx = (king ? r * 0.1 : -r * 0.07);
    ctx.moveTo(cx + bx + s * r * 0.76, cy - r * (king ? 0.36 : 0.26));
    ctx.quadraticCurveTo(cx + bx + s * r * 0.44, cy - r * (king ? 0.56 : 0.46), cx + bx + s * r * 0.14, cy - r * (king ? 0.28 : 0.34));
    ctx.stroke();
  }
  const fx = king ? r * 0.1 : -r * 0.07; // 3/4 turn toward the opponent
  animeEye(ctx, cx + fx - r * 0.44, cy + r * 0.1, r * (king ? 0.64 : 0.6), r * (king ? 0.6 : 0.54), v.eye, king, 1);
  animeEye(ctx, cx + fx + r * 0.44, cy + r * 0.08, r * (king ? 0.72 : 0.56), r * (king ? 0.62 : 0.56), v.eye, king, -1);
  S(ctx, [['M', cx + r * 0.03, cy + r * 0.3], ['Q', cx - r * 0.06, cy + r * 0.52, cx + r * 0.05, cy + r * 0.56]],
    'rgba(160,90,50,0.9)', Math.max(1, r * 0.06));
  if (king) {
    S(ctx, [['M', cx - r * 0.3, cy + r * 0.78], ['Q', cx + r * 0.08, cy + r * 0.96, cx + r * 0.44, cy + r * 0.68]],
    '#7a1030', Math.max(1.8, r * 0.11));
    P(ctx, [['M', cx + r * 0.24, cy + r * 0.76], ['L', cx + r * 0.38, cy + r * 0.71],
    ['L', cx + r * 0.29, cy + r * 0.92], ['Z']], '#fff', 1.1);
  } else {
    P(ctx, [['M', cx - r * 0.34, cy + r * 0.7], ['Q', cx, cy + r * 1.08, cx + r * 0.38, cy + r * 0.66],
    ['Q', cx, cy + r * 0.82, cx - r * 0.34, cy + r * 0.7], ['Z']], '#8e1f38', 1.7);
    ctx.fillStyle = '#fff'; ctx.fillRect(cx - r * 0.27, cy + r * 0.7, r * 0.56, r * 0.12);
  }
  void skinD;
}
function hair(ctx, cx, cy, r, v, king) {
  const g = grad(ctx, cx - r, cy - r * 1.6, cx + r, cy + r * 1.6,
    [[0, v.hair2], [0.45, v.hair], [1, v.hairD]]);
  if (v.style === 'hood') {
    P(ctx, [['M', cx - r * 1.25, cy + r * 1.5],
    ['C', cx - r * 1.5, cy - r * 0.4, cx - r * 0.9, cy - r * 1.75, cx, cy - r * 1.8],
    ['C', cx + r * 0.95, cy - r * 1.75, cx + r * 1.5, cy - r * 0.3, cx + r * 1.2, cy + r * 1.5],
    ['Q', cx + r * 0.7, cy + r * 1.05, cx + r * 0.78, cy + r * 0.1],
    ['Q', cx + r * 0.8, cy - r * 0.85, cx, cy - r * 0.95],
    ['Q', cx - r * 0.8, cy - r * 0.85, cx - r * 0.78, cy + r * 0.1],
    ['Q', cx - r * 0.7, cy + r * 1.05, cx - r * 1.25, cy + r * 1.5], ['Z']], g, 2.3);
    S(ctx, [['M', cx - r * 0.95, cy - r * 1.25], ['Q', cx, cy - r * 1.95, cx + r * 0.95, cy - r * 1.2]],
    '#FFD42A', r * 0.12);
    return;
  }
  if (v.style === 'long' || king) { // flowing back mane to the shoulders
    for (const s of [-1, 1]) {
    lock(ctx, cx + s * r * 0.98, cy - r * 0.7, cx + s * r * 1.52, cy + r * 2.5, r * 0.3, g, s * 0.5);
    lock(ctx, cx + s * r * 0.82, cy - r * 1.0, cx + s * r * 1.28, cy + r * 2.9, r * 0.26, g, s * 0.35);
    }
  }
  P(ctx, [['M', cx - r * 1.08, cy + r * 0.55],
    ['C', cx - r * 1.3, cy - r * 0.75, cx - r * 0.62, cy - r * 1.55, cx + r * 0.05, cy - r * 1.58],
    ['C', cx + r * 0.78, cy - r * 1.6, cx + r * 1.32, cy - r * 0.7, cx + r * 1.08, cy + r * 0.55],
    ['Q', cx + r * 0.55, cy - r * 0.28, cx, cy - r * 0.18],
    ['Q', cx - r * 0.55, cy - r * 0.28, cx - r * 1.08, cy + r * 0.55], ['Z']], g, 2.3);
  const spikes = king
    ? [[-0.7, -1.2, -1.2, -1.5], [-0.25, -1.45, -0.45, -1.95], [0.3, -1.45, 0.52, -1.9], [0.75, -1.15, 1.22, -1.38]]
    : [[-0.85, -0.95, -1.7, -1.35], [-0.5, -1.35, -1.05, -2.25], [-0.05, -1.5, -0.18, -2.5],
    [0.42, -1.42, 0.78, -2.35], [0.85, -1.0, 1.72, -1.3], [-1.0, -0.3, -1.85, -0.35], [1.0, -0.3, 1.85, -0.3]];
  for (const [bx, by, tx, ty] of spikes)
    lock(ctx, cx + bx * r, cy + by * r, cx + tx * r, cy + ty * r, r * 0.34, g, tx > bx ? 0.4 : -0.4);
  const bangs = (king || v.style === 'long')
    ? [[-0.9, -0.7, -1.08, -0.05], [-0.55, -0.95, -0.68, -0.38], [-0.15, -1.05, -0.22, -0.55],
    [0.25, -1.02, 0.34, -0.5], [0.62, -0.9, 0.78, -0.3], [0.95, -0.55, 1.14, 0.3], [-1.0, -0.45, -1.2, 0.34]]
    : [[-0.85, -0.75, -0.95, 0.02], [-0.5, -0.95, -0.42, -0.2], [-0.12, -1.02, 0.02, -0.3],
    [0.28, -1.0, 0.44, -0.16], [0.66, -0.88, 0.86, 0.0], [0.95, -0.55, 1.12, 0.42], [-1.0, -0.45, -1.18, 0.46]];
  for (const [bx, by, tx, ty] of bangs)
    lock(ctx, cx + bx * r, cy + by * r, cx + tx * r, cy + ty * r, r * 0.3, g, 0.3);
  for (let i = -3; i <= 3; i++) { // layered strand detail over the cap
    S(ctx, [['M', cx + i * r * 0.24, cy - r * 1.42],
      ['Q', cx + i * r * 0.34, cy - r * 0.8, cx + i * r * 0.3, cy - r * 0.3]],
      i % 2 ? 'rgba(255,255,255,0.6)' : 'rgba(16,20,69,0.35)', Math.max(1, r * 0.055));
  }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) // long side locks, cel lines
    S(ctx, [['M', cx + s * r * (0.72 + i * 0.14), cy - r * 0.5],
      ['Q', cx + s * r * (0.95 + i * 0.16), cy + r * 0.7, cx + s * r * (0.88 + i * 0.18), cy + r * (1.5 + i * 0.35)]],
      i % 2 ? 'rgba(255,255,255,0.55)' : 'rgba(16,20,69,0.3)', Math.max(1, r * 0.05));
  if (v.style === 'demon') for (const s of [-1, 1]) {
    P(ctx, [['M', cx + s * r * 0.72, cy - r * 1.25],
    ['C', cx + s * r * 1.35, cy - r * 1.9, cx + s * r * 1.5, cy - r * 2.5, cx + s * r * 1.28, cy - r * 2.95],
    ['C', cx + s * r * 1.02, cy - r * 2.3, cx + s * r * 0.62, cy - r * 1.95, cx + s * r * 0.42, cy - r * 1.35],
    ['Z']], grad(ctx, cx, cy - r * 3, cx, cy - r, [[0, '#ff8a5c'], [1, '#8e0f24']]), 2.1);
  }
}
function tiara(ctx, cx, cy, r, gem = '#00E8F6') {
  S(ctx, [['M', cx - r * 0.95, cy - r * 0.62], ['Q', cx, cy - r * 1.28, cx + r * 0.95, cy - r * 0.62]],
    '#FFD42A', r * 0.2);
  for (const s of [-1, 1]) { // gold side wings
    lock(ctx, cx + s * r * 0.8, cy - r * 0.78, cx + s * r * 1.45, cy - r * 1.5, r * 0.16,
    grad(ctx, cx, cy - r * 1.6, cx, cy - r * 0.6, [[0, '#fff3a8'], [1, '#f06400']]), s * 0.4);
  }
  P(ctx, [['M', cx, cy - r * 1.78], ['L', cx + r * 0.3, cy - r * 1.18], ['L', cx, cy - r * 0.72],
    ['L', cx - r * 0.3, cy - r * 1.18], ['Z']],
    grad(ctx, cx, cy - r * 1.8, cx, cy - r * 0.7, [[0, '#e6fdff'], [0.5, gem], [1, '#1164E8']]), 2);
  S(ctx, [['M', cx, cy - r * 1.78], ['L', cx, cy - r * 0.72]], 'rgba(255,255,255,0.85)', 1.4);
  sparkle(ctx, cx + r * 0.42, cy - r * 1.55, r * 0.2, '#ffffff');
}
function crown(ctx, cx, cy, r, v, tall = 1) {
  ctx.save(); ctx.translate(cx + r * 0.14, cy - r * 1.32); ctx.rotate(-0.07);
  const w = r * 1.62, h = r * 1.12 * tall;
  const g = grad(ctx, -w / 2, -h, w / 2, 0, [[0, '#fff3a8'], [0.5, '#FFD42A'], [1, '#f06400']]);
  P(ctx, [['M', -w / 2, 0], ['L', -w / 2, -h * 0.72], ['Q', -w * 0.36, -h * 0.3, -w * 0.27, -h * 0.42],
    ['L', -w * 0.16, -h * 1.02], ['Q', -w * 0.06, -h * 0.45, 0, -h * 0.5],
    ['L', w * 0.1, -h * 1.18], ['Q', w * 0.2, -h * 0.45, w * 0.3, -h * 0.42],
    ['L', w * 0.42, -h * 0.88], ['Q', w * 0.48, -h * 0.4, w / 2, -h * 0.55],
    ['L', w / 2, 0], ['Q', 0, h * 0.16, -w / 2, 0], ['Z']], g, 2.2);
  for (const gx of [-0.36, -0.08, 0.2, 0.42]) // crimson enamel between gold spikes
    P(ctx, [['M', gx * w, -h * 0.34], ['L', (gx + 0.09) * w, -h * 0.78], ['L', (gx + 0.18) * w, -h * 0.34], ['Z']],
      grad(ctx, 0, -h, 0, 0, [[0, '#ff5a7a'], [1, '#8e0f24']]), 1.3);
  P(ctx, [['M', -w / 2, -h * 0.24], ['Q', 0, -h * 0.06, w / 2, -h * 0.24], ['L', w / 2, 0],
    ['Q', 0, h * 0.16, -w / 2, 0], ['Z']], grad(ctx, -w / 2, 0, w / 2, 0, [[0, '#8e0f24'], [0.5, '#E51D43'], [1, '#8e0f24']]), 1.6);
  S(ctx, [['M', -w / 2, -h * 0.24], ['Q', 0, -h * 0.06, w / 2, -h * 0.24]], '#FFD42A', 2);
  for (const [gx, gc] of [[-0.32, v.accent ?? '#00E8F6'], [0, '#E51D43'], [0.32, '#00E8F6']]) {
    E(ctx, gx * w, -h * 0.1, r * 0.13, r * 0.16, gc, 1.4);
    E(ctx, gx * w - r * 0.04, -h * 0.15, r * 0.045, r * 0.045, '#fff', 0);
  }
  for (const gx of [-0.5, -0.16, 0.1, 0.42]) star(ctx, gx * w, -h * (gx === 0.1 ? 1.3 : 0.98), r * 0.13, '#fff3a8');
  ctx.restore();
}
function goggles(ctx, cx, cy, r) {
  S(ctx, [['M', cx - r * 1.05, cy - r * 0.95], ['Q', cx, cy - r * 1.5, cx + r * 1.05, cy - r * 0.95]],
    '#5b3a1a', r * 0.22);
  for (const s of [-1, 1]) {
    E(ctx, cx + s * r * 0.48, cy - r * 1.08, r * 0.42, r * 0.36,
    grad(ctx, cx, cy - r * 1.5, cx, cy - r * 0.7, [[0, '#e6fdff'], [1, '#0DCBB7']]), 2.4);
    E(ctx, cx + s * r * 0.48, cy - r * 1.08, r * 0.42, r * 0.36, null, 0);
    ctx.strokeStyle = '#FFD42A'; ctx.lineWidth = r * 0.11;
    ctx.beginPath(); ctx.ellipse(cx + s * r * 0.48, cy - r * 1.08, r * 0.42, r * 0.36, 0, 0, 7); ctx.stroke();
    E(ctx, cx + s * r * 0.34, cy - r * 1.22, r * 0.13, r * 0.08, 'rgba(255,255,255,0.9)', 0, -0.5);
  }
}
function drawPortraitProc(ctx, x, y, w, h, kind, variant, selected = false) {
  const king = kind === 'king';
  const v = king ? KING_ART[variant % 9] : HERO_ART[variant % 7];
  ctx.save();
  if (selected) { ctx.shadowColor = '#FFD42A'; ctx.shadowBlur = 10; }
  ctx.fillStyle = grad(ctx, x, y, x + w, y + h,
    [[0, king ? '#3a0a3a' : '#0a2a6e'], [0.55, v.hairD], [1, king ? '#8e0f3c' : '#1164E8']]);
  rr(ctx, x, y, w, h, 7); ctx.fill(); ctx.shadowBlur = 0;
  rr(ctx, x, y, w, h, 7); ctx.clip();
  ctx.save(); ctx.translate(x + w / 2, y + h * 0.52);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0)';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, -w * 0.09); ctx.lineTo(w, w * 0.09);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  const cx = x + w / 2, cy = y + h * 0.47, r = Math.min(w, h) * 0.36;
  const out = king ? v.robe : v.out, out2 = king ? v.lining : v.out2;
  P(ctx, [['M', x - 2, y + h + 2], ['C', x + w * 0.08, y + h * 0.78, cx - r * 0.9, y + h * 0.72, cx - r * 0.55, y + h * 0.7],
    ['Q', cx, y + h * 0.88, cx + r * 0.55, y + h * 0.7],
    ['C', cx + r * 0.9, y + h * 0.72, x + w * 0.92, y + h * 0.78, x + w + 2, y + h + 2], ['Z']],
    grad(ctx, x, y + h * 0.7, x, y + h, [[0, out], [1, out2]]), 2);
  if (king) for (let i = -2; i <= 2; i++) // big white fur collar, portrait scale
    E(ctx, cx + i * r * 0.42, y + h * 0.78 + Math.abs(i) * 1.6, r * 0.34, r * 0.27,
      grad(ctx, cx, y + h * 0.68, cx, y + h * 0.9, [[0, '#ffffff'], [1, '#cfc4e8']]), 1.4, i * 0.18);
  else for (const s of [-1, 1]) // layered pauldron plates
    for (let i = 0; i < 3; i++)
      P(ctx, [['M', cx + s * r * 0.3, y + h * (0.72 + i * 0.07)],
      ['Q', cx + s * r * 1.15, y + h * (0.66 + i * 0.07), cx + s * r * 1.3, y + h * (0.82 + i * 0.07)],
      ['Q', cx + s * r * 0.7, y + h * (0.86 + i * 0.07), cx + s * r * 0.3, y + h * (0.84 + i * 0.07)], ['Z']],
      grad(ctx, cx, y + h * 0.66, cx + s * w / 2, y + h, [[0, i === 1 ? '#FFD42A' : '#ffffff'], [0.6, v.out], [1, v.hairD]]), 1.4);
  P(ctx, [['M', cx - r * 0.55, y + h * 0.7], ['Q', cx, y + h * 0.9, cx + r * 0.55, y + h * 0.7],
    ['Q', cx, y + h * 0.8, cx - r * 0.55, y + h * 0.7], ['Z']], king ? '#E51D43' : '#FFD42A', 1.4);
  E(ctx, cx, y + h * 0.86, r * 0.17, r * 0.2, king ? '#E51D43' : '#00E8F6', 1.4);
  P(ctx, [['M', cx - r * 0.34, cy + r * 0.95], ['L', cx + r * 0.34, cy + r * 0.95],
    ['L', cx + r * 0.4, y + h * 0.74], ['L', cx - r * 0.4, y + h * 0.74], ['Z']],
    v.skin ?? '#f0b088', 1.6);
  if (v.style === 'skull') {
    E(ctx, cx, cy, r * 1.02, r * 1.18, grad(ctx, cx, cy - r, cx, cy + r, [[0, '#ffffff'], [1, '#b8b8cc']]), 2.2);
    for (const s of [-1, 1]) {
    E(ctx, cx + s * r * 0.42, cy - r * 0.05, r * 0.3, r * 0.36, '#101018', 1.6);
    E(ctx, cx + s * r * 0.42, cy - r * 0.02, r * 0.11, r * 0.13, '#0DCBB7', 0);
    }
    P(ctx, [['M', cx, cy + r * 0.28], ['L', cx + r * 0.16, cy + r * 0.55], ['L', cx - r * 0.16, cy + r * 0.55], ['Z']], '#101018', 1.2);
    for (let i = -2; i <= 2; i++)
    S(ctx, [['M', cx + i * r * 0.18, cy + r * 0.78], ['L', cx + i * r * 0.18, cy + r * 1.02]], '#5a5a72', 1.6);
    crown(ctx, cx, cy + r * 0.12, r * 0.8, v, 0.85);
  } else {
    face(ctx, cx, cy, r, king, v);
    hair(ctx, cx, cy, r, v, king);
    if (king) crown(ctx, cx, cy + r * 0.22, r * 0.84, v, 0.92);
    else if (v.style === 'goggles') goggles(ctx, cx, cy, r);
    else if (variant % 7 === 0) tiara(ctx, cx, cy, r);
    else if (v.style !== 'hood') {
    E(ctx, cx + r * 0.95, cy - r * 0.55, r * 0.16, r * 0.2, '#FFD42A', 1.3);
    star(ctx, cx - r * 1.05, cy - r * 0.7, r * 0.2, '#FFF7DC');
    }
  }
  sparkle(ctx, x + w * 0.16, y + h * 0.18, Math.min(w, h) * 0.09, '#ffffff');
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = selected ? '#FFD42A' : king ? '#F32496' : '#1164E8';
  ctx.lineWidth = selected ? 3.2 : 2.2; rr(ctx, x + 1, y + 1, w - 2, h - 2, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,212,42,0.9)'; ctx.lineWidth = 1.1;
  rr(ctx, x + 3.2, y + 3.2, w - 6.4, h - 6.4, 5.5); ctx.stroke();
  if (selected) star(ctx, x + w - 3, y + 3, 6, '#FFD42A');
  ctx.restore();
}
export function drawKing(ctx, x, y, w, h, opts = {}) {
  drawPortrait(ctx, x, y, w, h, 'king', opts.variant ?? ((opts.seed ?? 1) % 9), false);
}
export function drawHero(ctx, x, y, w, h, opts = {}) {
  drawPortrait(ctx, x, y, w, h, 'hero', opts.variant ?? 0, false);
}
function drawCatProc(ctx, x, y, w, h) { // roster slot 8: cat familiar
  ctx.save();
  ctx.fillStyle = grad(ctx, x, y, x + w, y + h, [[0, '#0a2a6e'], [0.55, '#8129E8'], [1, '#F32496']]);
  rr(ctx, x, y, w, h, 7); ctx.fill(); rr(ctx, x, y, w, h, 7); ctx.clip();
  const cx = x + w / 2, cy = y + h * 0.52, r = Math.min(w, h) * 0.34;
  for (const s of [-1, 1]) {
    P(ctx, [['M', cx + s * r * 0.85, cy - r * 0.55], ['L', cx + s * r * 1.05, cy - r * 1.45],
    ['L', cx + s * r * 0.25, cy - r * 0.95], ['Z']],
    grad(ctx, cx, cy - r * 1.5, cx, cy, [[0, '#e6fdff'], [1, '#8ae8ff']]), 1.9);
    P(ctx, [['M', cx + s * r * 0.78, cy - r * 0.72], ['L', cx + s * r * 0.92, cy - r * 1.22],
    ['L', cx + s * r * 0.42, cy - r * 0.88], ['Z']], '#ff9ecd', 1.1);
  }
  E(ctx, cx, cy, r * 1.08, r * 0.95, grad(ctx, cx, cy - r, cx, cy + r, [[0, '#ffffff'], [0.6, '#cfeaff'], [1, '#8ae8ff']]), 2);
  for (const s of [-1, 1]) {
    animeEye(ctx, cx + s * r * 0.42, cy - r * 0.08, r * 0.5, r * 0.52, ['#00E8F6', '#1164E8'], false, s);
    E(ctx, cx + s * r * 0.72, cy + r * 0.34, r * 0.22, r * 0.12, 'rgba(255,110,150,0.65)', 0, s * 0.2);
    for (let i = 0; i < 3; i++)
      S(ctx, [['M', cx + s * r * 0.55, cy + r * (0.18 + i * 0.14)],
      ['Q', cx + s * r * 0.95, cy + r * (0.12 + i * 0.16), cx + s * r * 1.25, cy + r * (0.05 + i * 0.2)]],
      'rgba(16,20,69,0.65)', 1.1);
  }
  P(ctx, [['M', cx - r * 0.14, cy + r * 0.28], ['L', cx + r * 0.14, cy + r * 0.28], ['L', cx, cy + r * 0.46], ['Z']], '#F32496', 1.2);
  S(ctx, [['M', cx, cy + r * 0.46], ['Q', cx - r * 0.18, cy + r * 0.62, cx - r * 0.34, cy + r * 0.5]], '#7a1030', 1.5);
  S(ctx, [['M', cx, cy + r * 0.46], ['Q', cx + r * 0.18, cy + r * 0.62, cx + r * 0.34, cy + r * 0.5]], '#7a1030', 1.5);
  E(ctx, cx, cy - r * 0.82, r * 0.16, r * 0.2, '#FFD42A', 1.3);
  sparkle(ctx, x + w * 0.16, y + h * 0.16, 3.4, '#ffffff');
  ctx.restore();
  ctx.strokeStyle = '#1164E8'; ctx.lineWidth = 2.2; rr(ctx, x + 1, y + 1, w - 2, h - 2, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,212,42,0.9)'; ctx.lineWidth = 1.1;
  rr(ctx, x + 3.2, y + 3.2, w - 6.4, h - 6.4, 5.5); ctx.stroke();
}

function limb(ctx, pts, widths, fill, lw = 2.2) {
  const left = [], right = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    left.push([pts[i][0] - dy / len * widths[i], pts[i][1] + dx / len * widths[i]]);
    right.push([pts[i][0] + dy / len * widths[i], pts[i][1] - dx / len * widths[i]]);
  }
  const cmds = [['M', left[0][0], left[0][1]]];
  for (let i = 1; i < left.length; i++) {
    const mx = (left[i - 1][0] + left[i][0]) / 2, my = (left[i - 1][1] + left[i][1]) / 2;
    cmds.push(['Q', left[i - 1][0], left[i - 1][1], mx, my]);
  }
  cmds.push(['Q', left[left.length - 1][0], left[left.length - 1][1],
    pts[pts.length - 1][0], pts[pts.length - 1][1]]);
  for (let i = right.length - 1; i >= 1; i--) {
    const mx = (right[i][0] + right[i - 1][0]) / 2, my = (right[i][1] + right[i - 1][1]) / 2;
    cmds.push(['Q', right[i][0], right[i][1], mx, my]);
  }
  cmds.push(['Q', right[0][0], right[0][1], pts[0][0], pts[0][1]], ['Z']);
  P(ctx, cmds, fill, lw);
}
function hand(ctx, x, y, r, skin, grip = false) {
  E(ctx, x, y, r, r * 0.88, skin, 1.9, 0.3);
  ctx.strokeStyle = 'rgba(160,90,50,0.9)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * r * 0.42, y - r * (grip ? 0.1 : 0.55));
    ctx.quadraticCurveTo(x + i * r * 0.5, y + r * 0.2, x + i * r * 0.36, y + r * 0.55);
    ctx.stroke();
  }
  E(ctx, x + r * 0.82, y + r * 0.25, r * 0.34, r * 0.5, skin, 1.5, 0.7);
}
function sceptre(ctx, x, y, king, v) {
  S(ctx, [['M', x, y + 52], ['Q', x + (king ? 3 : -3), y + 24, x, y]], '#8e5a14', 5.5);
  S(ctx, [['M', x, y + 52], ['Q', x + (king ? 3 : -3), y + 24, x, y]], '#FFD42A', 3.2);
  for (const s of [-1, 1]) lock(ctx, x + s * 3, y + 8, x + s * 15, y - 12, 3.4,
    grad(ctx, x, y - 14, x, y + 10, [[0, '#fff3a8'], [1, '#f06400']]), s * 0.5);
  const gem = king ? '#E51D43' : '#00E8F6';
  ctx.save(); ctx.shadowColor = gem; ctx.shadowBlur = 16;
  P(ctx, [['M', x, y - 30], ['L', x + 11, y - 8], ['L', x, y + 12], ['L', x - 11, y - 8], ['Z']],
    grad(ctx, x, y - 30, x, y + 12, [[0, '#ffffff'], [0.45, gem], [1, king ? '#8e0f3c' : '#1164E8']]), 2.2);
  ctx.restore();
  S(ctx, [['M', x, y - 30], ['L', x, y + 12]], 'rgba(255,255,255,0.9)', 1.6);
  S(ctx, [['M', x - 11, y - 8], ['L', x + 11, y - 8]], 'rgba(16,20,69,0.45)', 1.3);
  sparkle(ctx, x - 17, y - 22, 5.5, '#ffffff');
  sparkle(ctx, x + 18, y - 14, 4.5, '#FFD42A');
  void v;
}
function aura(ctx, king) {
  const g = ctx.createRadialGradient(0, 130, 6, 0, 130, 118);
  g.addColorStop(0, king ? 'rgba(255,240,190,0.95)' : 'rgba(190,252,255,0.95)');
  g.addColorStop(0.55, king ? 'rgba(243,36,150,0.38)' : 'rgba(0,232,246,0.36)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(-124, -8, 248, 316);
  ctx.save(); ctx.translate(0, 132);
  for (let i = 0; i < 16; i++) {
    ctx.rotate(Math.PI / 8);
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.17)' : 'rgba(255,255,255,0)';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(122, -8); ctx.lineTo(122, 8);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  const sg = ctx.createRadialGradient(0, 296, 2, 0, 296, 58);
  sg.addColorStop(0, 'rgba(16,20,69,0.55)'); sg.addColorStop(1, 'rgba(16,20,69,0)');
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.ellipse(0, 296, 58, 10, 0, 0, 7); ctx.fill();
}
function enter(ctx, x, y, w, h) {
  ctx.save();
  const s = Math.min(w / 124, h / 302);
  ctx.translate(x + w / 2, y + (h - 302 * s) / 2);
  ctx.scale(s, s); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
}
export function drawKingFull(ctx, x, y, w, h, opts = {}) {
  const v = (opts.variant ?? 1) % 9;
  const im = spr(v === 1 ? 'king' : `king-${v}`);
  if (im) spriteFull(ctx, x, y, w, h, im, true); else drawKingBody(ctx, x, y, w, h, opts);
}
export function drawHeroFull(ctx, x, y, w, h, opts = {}) {
  const v = (opts.variant ?? 0) % 7;
  const im = spr(v === 0 ? 'hero' : `hero-${v}`);
  if (im) spriteFull(ctx, x, y, w, h, im, false); else drawHeroBody(ctx, x, y, w, h, opts);
}

function drawHeroBody(ctx, x, y, w, h, opts = {}) {
  const v = HERO_ART[(opts.variant ?? 0) % 7];
  const skin = v.skin ?? '#ffd9b8';
  enter(ctx, x, y, w, h);
  aura(ctx, false);
  for (const s of [-1, 1]) {
    P(ctx, [['M', s * 12, 114], ['C', s * 58, 132, s * 66, 208, s * 52, 296],
    ['C', s * 40, 264, s * 28, 205, s * 8, 166], ['Q', s * 4, 138, s * 12, 114], ['Z']],
    grad(ctx, 0, 110, s * 58, 296, [[0, v.out], [0.6, '#24216E'], [1, '#101445']]), 2.3);
    S(ctx, [['M', s * 56, 164], ['C', s * 62, 216, s * 56, 262, s * 51, 293]], '#FFD42A', 2.8);
    S(ctx, [['M', s * 40, 150], ['C', s * 46, 205, s * 40, 250, s * 34, 282]], 'rgba(0,232,246,0.65)', 2);
  }
  const hg = grad(ctx, -30, 20, 30, 150, [[0, v.hair2], [0.5, v.hair], [1, v.hairD]]);
  if (v.style === 'long') for (const s of [-1, 1]) {
    lock(ctx, s * 16, 62, s * 40, 168, 9, hg, s * 0.45);
    lock(ctx, s * 8, 54, s * 28, 182, 7.5, hg, s * 0.35);
  }
  const legG = grad(ctx, -34, 170, 38, 296, [[0, '#ffffff'], [0.45, '#cfe4ff'], [0.8, v.out], [1, v.hairD]]);
  limb(ctx, [[-11, 176], [-19, 222], [-24, 262], [-25, 284]], [13, 10.5, 8, 6.5], legG);
  limb(ctx, [[12, 176], [27, 218], [31, 254], [35, 284]], [13, 10.5, 8, 6.5], legG);
  for (const [kx, ky] of [[-19, 222], [27, 218]]) { // knee guards + gems
    E(ctx, kx, ky, 10.5, 9, grad(ctx, kx, ky - 10, kx, ky + 10, [[0, '#fff3a8'], [1, '#f06400']]), 2);
    E(ctx, kx, ky, 4, 4.6, '#00E8F6', 1.4);
  }
  for (const [tx, ty, s] of [[-15, 196, -1], [18, 196, 1], [-21, 246, -1], [30, 240, 1]])
    S(ctx, [['M', tx - 8, ty], ['Q', tx, ty + 5, tx + 8, ty]], '#FFD42A', 2.2);
  for (const [bx, s] of [[-25, -1], [35, 1]]) { // pointed sabatons
    P(ctx, [['M', bx - 8, 278], ['C', bx - 9, 290, bx - 4, 296, bx + s * 4, 296],
    ['C', bx + s * 17, 296, bx + s * 21, 292, bx + s * 15, 287],
    ['C', bx + s * 9, 282, bx + 7, 279, bx + 7, 276], ['Q', bx, 272, bx - 8, 278], ['Z']],
    grad(ctx, bx, 274, bx, 297, [[0, v.out], [1, '#101445']]), 2.2);
    S(ctx, [['M', bx - 8, 280], ['Q', bx, 285, bx + 8, 280]], '#FFD42A', 2.6);
    star(ctx, bx + s * 9, 289, 3.6, '#FFF7DC');
  }
  limb(ctx, [[24, 122], [42, 148], [38, 176]], [10, 8.5, 7],
    grad(ctx, 20, 116, 48, 180, [[0, '#ffffff'], [0.55, v.out], [1, v.hairD]]));
  E(ctx, 42, 148, 8.5, 8, '#FFD42A', 2);
  hand(ctx, 37, 182, 8, skin);
  P(ctx, [['M', -27, 112], ['C', -31, 138, -24, 158, -16, 176],
    ['Q', 0, 186, 16, 176], ['C', 24, 158, 31, 138, 27, 112],
    ['Q', 12, 100, 0, 104], ['Q', -12, 100, -27, 112], ['Z']],
    grad(ctx, -30, 100, 30, 186, [[0, '#ffffff'], [0.42, '#dbeaff'], [0.75, v.out], [1, v.hairD]]), 2.5);
  P(ctx, [['M', 8, 104], ['C', 24, 112, 30, 136, 23, 158], ['C', 19, 168, 16, 174, 13, 178],
    ['Q', 6, 150, 8, 104], ['Z']], 'rgba(17,100,232,0.4)', 0, null);
  P(ctx, [['M', -20, 116], ['Q', 0, 132, 20, 116], ['Q', 14, 146, 0, 158], ['Q', -14, 146, -20, 116], ['Z']],
    grad(ctx, 0, 112, 0, 160, [[0, '#ffffff'], [1, '#a8d4ff']]), 2);
  S(ctx, [['M', -20, 116], ['Q', 0, 132, 20, 116]], '#FFD42A', 3);
  S(ctx, [['M', -14, 150], ['Q', 0, 158, 14, 150]], '#FFD42A', 2.2);
  S(ctx, [['M', -12, 164], ['Q', 0, 170, 12, 164]], 'rgba(16,20,69,0.5)', 2);
  for (let i = 0; i < 3; i++) // layered breastplate rows, blue-white-gold
    P(ctx, [['M', -21 + i * 2, 128 + i * 15], ['Q', 0, 140 + i * 15, 21 - i * 2, 128 + i * 15],
    ['Q', 15 - i * 2, 146 + i * 15, 0, 152 + i * 14], ['Q', -15 + i * 2, 146 + i * 15, -21 + i * 2, 128 + i * 15], ['Z']],
    grad(ctx, -22, 124 + i * 15, 22, 154 + i * 14,
      [[0, '#ffffff'], [0.5, i === 1 ? '#8ae8ff' : '#dbeaff'], [1, v.out]]), 1.8);
  for (const s of [-1, 1]) S(ctx, [['M', s * 19, 120], ['Q', s * 24, 146, s * 17, 174]], '#FFD42A', 2.4);
  P(ctx, [['M', 0, 126], ['L', 7, 138], ['L', 0, 152], ['L', -7, 138], ['Z']],
    grad(ctx, 0, 124, 0, 154, [[0, '#e6fdff'], [0.5, '#00E8F6'], [1, '#1164E8']]), 2);
  P(ctx, [['M', -19, 174], ['Q', 0, 184, 19, 174], ['L', 18, 188], ['Q', 0, 197, -18, 188], ['Z']],
    grad(ctx, -20, 172, 20, 196, [[0, '#fff3a8'], [0.5, '#FFD42A'], [1, '#f06400']]), 2.2);
  P(ctx, [['M', 0, 178], ['L', 6.5, 185], ['L', 0, 193], ['L', -6.5, 185], ['Z']], '#00E8F6', 1.8);
  for (const s of [-1, 1]) {
    P(ctx, [['M', s * 6, 188], ['C', s * 22, 188, s * 30, 198, s * 29, 214],
    ['C', s * 20, 208, s * 12, 204, s * 5, 202], ['Q', s * 3, 194, s * 6, 188], ['Z']],
    grad(ctx, 0, 186, s * 30, 216, [[0, v.out], [1, v.hairD]]), 2.1);
    S(ctx, [['M', s * 10, 196], ['Q', s * 20, 200, s * 27, 210]], '#FFD42A', 2.2);
  }
  limb(ctx, [[-24, 120], [-42, 102], [-46, 76]], [10.5, 8.5, 7],
    grad(ctx, -50, 70, -18, 126, [[0, '#ffffff'], [0.55, v.out], [1, v.hairD]]));
  E(ctx, -42, 102, 8.5, 8, '#FFD42A', 2);
  ctx.save(); ctx.translate(-47, 74); ctx.scale(1.22, 1.22); ctx.translate(47, -74); sceptre(ctx, -47, 58, false, v); ctx.restore();
  hand(ctx, -46, 74, 7.6, skin, true);
  for (const s of [-1, 1]) {
    for (let i = 2; i >= 0; i--) {
    P(ctx, [['M', s * (16 + i * 3), 104 + i * 7],
    ['C', s * (34 + i * 4), 96 + i * 7, s * (42 + i * 3), 112 + i * 7, s * (36 + i * 2), 126 + i * 6],
    ['Q', s * 26, 118 + i * 7, s * (16 + i * 3), 116 + i * 7], ['Z']],
    grad(ctx, s * 14, 94, s * 44, 140, [[0, i === 1 ? '#FFD42A' : '#ffffff'], [0.55, v.out], [1, v.hairD]]), 2.1);
    }
    star(ctx, s * 30, 108, 4.6, '#FFF7DC');
  }
  P(ctx, [['M', -14, 102], ['C', -34, 92, -48, 96, -56, 108], ['C', -42, 112, -28, 114, -16, 114],
    ['Q', -12, 108, -14, 102], ['Z']], grad(ctx, -56, 92, -12, 116, [[0, '#00E8F6'], [1, '#ffffff']]), 2);
  P(ctx, [['M', -13, 100], ['Q', 0, 112, 13, 100], ['Q', 8, 92, 0, 92], ['Q', -8, 92, -13, 100], ['Z']], '#FFF7DC', 2);
  P(ctx, [['M', -7, 84], ['L', 7, 84], ['L', 8, 102], ['Q', 0, 107, -8, 102], ['Z']], skin, 1.8);
  face(ctx, -1, 60, 24, false, v);
  hair(ctx, -1, 60, 24, v, false);
  if (v.style === 'goggles') goggles(ctx, -1, 60, 24);
  else if (v.style !== 'hood') tiara(ctx, -1, 60, 24);
  S(ctx, [['M', -34, 118], ['C', -38, 150, -30, 176, -18, 190]], 'rgba(190,252,255,0.95)', 2.8);
  S(ctx, [['M', 30, 128], ['C', 40, 150, 40, 168, 36, 178]], 'rgba(255,255,255,0.8)', 2.2);
  sparkle(ctx, -52, 130, 5.5, '#ffffff'); sparkle(ctx, 50, 96, 4.5, '#FFD42A');
  sparkle(ctx, 44, 238, 4, '#8ff5ff');
  ctx.restore();
}

function drawKingBody(ctx, x, y, w, h, opts = {}) {
  const v = KING_ART[(opts.variant ?? 1) % 9];
  const skin = '#ffe3c4';
  enter(ctx, x, y, w, h);
  aura(ctx, true);
  const hg = grad(ctx, -34, 16, 34, 220, [[0, v.hair2], [0.5, v.hair], [1, v.hairD]]);
  for (const s of [-1, 1]) {
    lock(ctx, s * 15, 58, s * 44, 196, 10.5, hg, s * 0.5);
    lock(ctx, s * 7, 50, s * 32, 222, 8.5, hg, s * 0.38);
    lock(ctx, s * 20, 74, s * 52, 168, 8, hg, s * 0.55);
  }
  for (const s of [-1, 1]) {
    P(ctx, [['M', s * 10, 122], ['C', s * 48, 142, s * 60, 216, s * 54, 294],
    ['Q', s * 42, 284, s * 36, 294], ['C', s * 30, 240, s * 20, 190, s * 6, 160],
    ['Q', s * 2, 138, s * 10, 122], ['Z']],
    grad(ctx, 0, 116, s * 60, 296, [[0, v.robe], [0.62, '#e8dcc2'], [1, v.lining]]), 2.4);
    P(ctx, [['M', s * 34, 168], ['C', s * 46, 216, s * 50, 258, s * 48, 290],
    ['Q', s * 40, 282, s * 35, 290], ['C', s * 31, 242, s * 26, 200, s * 18, 172], ['Z']],
    grad(ctx, s * 16, 164, s * 52, 294, [[0, v.lining], [1, '#5e0a24']]), 1.8);
    S(ctx, [['M', s * 52, 190], ['C', s * 56, 236, s * 55, 268, s * 53, 292]], '#FFD42A', 2.6);
    for (const [ex, ey] of [[40, 214], [44, 248], [42, 276]]) {
    ctx.strokeStyle = 'rgba(255,212,42,0.9)'; ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.arc(s * ex, ey, 5.2, s > 0 ? 0.4 : 2.2, s > 0 ? 4.6 : 6.4); ctx.stroke();
    E(ctx, s * ex, ey, 1.7, 1.7, '#FFD42A', 0);
    }
  }
  limb(ctx, [[-9, 196], [-15, 240], [-17, 282]], [10.5, 8.5, 6.5],
    grad(ctx, -22, 192, 4, 288, [[0, '#3a1430'], [1, '#101018']]));
  limb(ctx, [[10, 196], [19, 238], [24, 282]], [10.5, 8.5, 6.5],
    grad(ctx, 2, 192, 30, 288, [[0, '#4a1838'], [1, '#101018']]));
  for (const [bx, s] of [[-17, -1], [24, 1]]) {
    P(ctx, [['M', bx - 7.5, 276], ['C', bx - 8.5, 289, bx - 3, 296, bx + s * 5, 296],
    ['C', bx + s * 18, 296, bx + s * 22, 291, bx + s * 15, 286],
    ['C', bx + s * 8, 281, bx + 6.5, 278, bx + 6.5, 274], ['Q', bx, 270, bx - 7.5, 276], ['Z']],
    grad(ctx, bx, 272, bx, 297, [[0, '#2a0a24'], [1, '#08080f']]), 2.2);
    S(ctx, [['M', bx - 7.5, 279], ['Q', bx, 284, bx + 7.5, 279]], '#FFD42A', 2.6);
    E(ctx, bx + s * 8, 288, 3, 3.6, '#E51D43', 1.3);
  }
  limb(ctx, [[-23, 124], [-42, 140], [-40, 164]], [11, 9, 7],
    grad(ctx, -48, 118, -16, 170, [[0, v.robe], [0.6, v.lining], [1, '#5e0a24']]));
  P(ctx, [['M', -48, 156], ['Q', -40, 150, -32, 156], ['L', -34, 172], ['Q', -40, 166, -46, 172], ['Z']],
    '#fff', 1.9); // fur cuff
  hand(ctx, -39, 176, 8, skin);
  for (let i = -1; i <= 1; i++) // claw nails
    lock(ctx, -39 + i * 5, 182, -39 + i * 7, 192, 1.7, '#FFF7DC', 0.2);
  P(ctx, [['M', -24, 112], ['C', -27, 142, -20, 168, -14, 192],
    ['Q', 0, 202, 14, 192], ['C', 20, 168, 27, 142, 24, 112],
    ['Q', 10, 101, 0, 105], ['Q', -10, 101, -24, 112], ['Z']],
    grad(ctx, -26, 100, 26, 202, [[0, '#4a0f2e'], [0.55, '#24081e'], [1, '#0d0514']]), 2.4);
  P(ctx, [['M', -13, 108], ['Q', 0, 126, 13, 108], ['Q', 7, 146, 0, 168], ['Q', -7, 146, -13, 108], ['Z']],
    grad(ctx, 0, 104, 0, 170, [[0, v.lining], [1, '#5e0a24']]), 1.9);
  for (const s of [-1, 1]) {
    S(ctx, [['M', s * 17, 122], ['C', s * 21, 144, s * 17, 166, s * 11, 186]], '#FFD42A', 2.2);
    for (const ey of [134, 152, 170]) {
    ctx.strokeStyle = 'rgba(255,212,42,0.92)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(s * 16, ey, 4.4, s > 0 ? 0.6 : 2.4, s > 0 ? 4.8 : 6.6); ctx.stroke();
    }
  }
  P(ctx, [['M', 0, 122], ['L', 7.5, 135], ['L', 0, 150], ['L', -7.5, 135], ['Z']],
    grad(ctx, 0, 120, 0, 152, [[0, '#ffd7e8'], [0.5, '#E51D43'], [1, '#8e0f3c']]), 2);
  for (const s of [-1, 1]) {
    P(ctx, [['M', s * 13, 104], ['C', s * 34, 112, s * 38, 140, s * 30, 176],
    ['C', s * 26, 210, s * 30, 252, s * 36, 290], ['Q', s * 24, 282, s * 17, 288],
    ['C', s * 14, 240, s * 12, 190, s * 11, 150], ['Q', s * 10, 122, s * 13, 104], ['Z']],
    grad(ctx, s * 8, 100, s * 40, 292, [[0, '#3d0a24'], [0.45, '#160714'], [0.8, '#2a0a1e'], [1, '#12040f']]), 2.4);
    S(ctx, [['M', s * 13.5, 112], ['C', s * 12, 160, s * 13, 224, s * 18, 286]], v.lining, 4.2);
    S(ctx, [['M', s * 16.5, 114], ['C', s * 15, 162, s * 16, 224, s * 21, 284]], '#FFD42A', 2);
    S(ctx, [['M', s * 30, 140], ['C', s * 27, 180, s * 29, 232, s * 34, 284]], 'rgba(200,160,90,0.55)', 2.4);
  }
  P(ctx, [['M', -18, 184], ['Q', 0, 193, 18, 184], ['L', 17, 197], ['Q', 0, 205, -17, 197], ['Z']],
    grad(ctx, -19, 182, 19, 205, [[0, '#fff3a8'], [0.5, '#FFD42A'], [1, '#f06400']]), 2.2);
  P(ctx, [['M', 0, 187], ['L', 6.5, 194], ['L', 0, 202], ['L', -6.5, 194], ['Z']], '#E51D43', 1.8);
  limb(ctx, [[23, 122], [42, 104], [47, 78]], [11, 9, 7],
    grad(ctx, 18, 72, 52, 128, [[0, '#4a1030'], [0.55, '#1c0a1e'], [1, v.lining]]));
  P(ctx, [['M', 39, 88], ['Q', 47, 82, 55, 88], ['L', 53, 102], ['Q', 47, 96, 41, 102], ['Z']], '#fff', 1.9);
  ctx.save(); ctx.translate(48, 76); ctx.scale(1.28, 1.28); ctx.translate(-48, -76); sceptre(ctx, 48, 58, true, v); ctx.restore();
  hand(ctx, 47, 76, 7.6, skin, true);
  for (const s of [-1, 1]) {
    for (let row = 0; row < 2; row++) for (let i = 0; i < 5; i++) { // huge fur collar, 2 rows
    const fx = s * (6 + i * 9.5), fy = 100 + row * 13 + Math.abs(i - 1.4) * 4.5;
    E(ctx, fx, fy, 12.5 - i * 0.7, 10 - i * 0.5,
    grad(ctx, fx, fy - 10, fx, fy + 10, [[0, '#ffffff'], [1, row ? '#cfc4e8' : '#e9e2f8']]), 1.9, s * 0.35);
    }
    E(ctx, s * 27, 116, 5.5, 6.5, '#E51D43', 1.6); // shoulder gems
    E(ctx, s * 25.4, 113.6, 1.7, 1.7, '#fff', 0);
  }
  P(ctx, [['M', -8, 82], ['L', 8, 82], ['L', 9, 102], ['Q', 0, 107, -9, 102], ['Z']], skin, 1.8);
  if (v.style === 'skull') {
    E(ctx, 1, 60, 22, 25, grad(ctx, 0, 34, 0, 88, [[0, '#ffffff'], [1, '#b8b8cc']]), 2.3);
    for (const s of [-1, 1]) {
    E(ctx, 1 + s * 9, 58, 6.4, 7.6, '#101018', 1.7);
    E(ctx, 1 + s * 9, 59, 2.4, 2.8, '#0DCBB7', 0);
    }
    P(ctx, [['M', 1, 68], ['L', 4.4, 74], ['L', -2.4, 74], ['Z']], '#101018', 1.3);
    for (let i = -2; i <= 2; i++) S(ctx, [['M', 1 + i * 3.8, 80], ['L', 1 + i * 3.8, 86]], '#5a5a72', 1.7);
  } else {
    face(ctx, 1, 58, 23.5, true, v);
    hair(ctx, 1, 58, 23.5, v, true);
  }
  crown(ctx, 1, 62, 22, v, 1.05);
  S(ctx, [['M', 36, 126], ['C', 42, 170, 40, 230, 46, 284]], 'rgba(255,240,190,0.95)', 2.8);
  S(ctx, [['M', -34, 132], ['C', -40, 180, -38, 236, -44, 286]], 'rgba(255,255,255,0.75)', 2.2);
  sparkle(ctx, 54, 128, 5.5, '#FFD42A'); sparkle(ctx, -52, 104, 4.5, '#ffffff');
  sparkle(ctx, -46, 244, 4, '#ff9ecd');
  ctx.restore();
}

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


export function drawFamiliar(ctx, courtId, cx, cy, r) {
  const cols = { ember: ['#ff8a1f', '#E92345'], tide: ['#2ad8ff', '#145DE4'],
    thorn: ['#c86bff', '#5b1fd6'], gilt: ['#FFD82E', '#f06400'] }[courtId] ?? ['#ff8a1f', '#E92345'];
  ctx.save();
  ctx.shadowColor = 'rgba(20,10,60,0.5)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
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
  const bg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  bg.addColorStop(0, '#FFF8D9'); bg.addColorStop(0.45, cols[0]); bg.addColorStop(1, cols[1]);
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.92, 0, 0, 7); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = '#101044'; ctx.lineWidth = Math.max(1.4, r * 0.16); ctx.stroke();
  ctx.fillStyle = 'rgba(255,247,230,0.9)';
  ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.42, r * 0.48, r * 0.36, 0, 0, 7); ctx.fill();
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
  const ax = x + w * 0.07, ay = y + h * 0.345, aw = w * 0.86, ah = h * 0.415;
  ctx.save(); rr(ctx, ax, ay, aw, ah, 6); ctx.clip();
  const hasArt = CARD_ART.includes(form.motif) && spr(`card-${form.motif}`);
  if (hasArt) {
    drawCardArt(ctx, form.motif, ax, ay, aw, ah, form.court, form.artSeed);
  } else {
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
  }
  if (Math.min(aw, ah) >= 34) drawFamiliar(ctx, form.court, ax + aw * 0.85, ay + ah * 0.76, Math.min(aw, ah) * 0.24);
  ctx.restore();
  ctx.strokeStyle = '#101044'; ctx.lineWidth = 2; rr(ctx, ax, ay, aw, ah, 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,247,230,0.9)'; ctx.lineWidth = 1.2; rr(ctx, ax + 2.5, ay + 2.5, aw - 5, ah - 5, 5); ctx.stroke();
  const nameH = Math.max(15, h * 0.155);
  const ng = ctx.createLinearGradient(x, y, x + w, y);
  ng.addColorStop(0, '#141C69'); ng.addColorStop(0.6, '#3d1f9e'); ng.addColorStop(1, '#141C69');
  ctx.fillStyle = ng; rr(ctx, x + 4, y + 4, w - 8, nameH, 5); ctx.fill();
  ctx.strokeStyle = '#FFD82E'; ctx.lineWidth = 1.6; ctx.stroke();
  let nameSize = Math.max(10, Math.min(15.5, w * 0.17));
  const label = form.name.toUpperCase();
  ctx.font = `900 ${nameSize}px ${FONT}`;
  while (nameSize > 6 && ctx.measureText(label).width > w - 16) {
    nameSize -= 0.5; ctx.font = `900 ${nameSize}px ${FONT}`;
  }
  text(ctx, label, x + w / 2, y + 4 + nameH / 2 + 0.5, nameSize, '#ffffff', 'center', 900, 0);
  const cy2 = y + h * 0.26;
  ctx.fillStyle = '#FFF8D9'; rr(ctx, x + 4, cy2 - h * 0.055, w - 8, h * 0.11, 5); ctx.fill();
  ctx.strokeStyle = deep; ctx.lineWidth = 1.5; ctx.stroke();
  const stripLabel = `${court.name} ${'I'.repeat(form.rank + 1)} · ${form.keyword.toUpperCase()}`;
  let stripSize = Math.max(8.5, Math.min(12, w * 0.14 - 1));
  ctx.font = `900 ${stripSize}px ${FONT}`;
  while (stripSize > 7.5 && ctx.measureText(stripLabel).width > w - 16) {
    stripSize -= 0.5; ctx.font = `900 ${stripSize}px ${FONT}`;
  }
  text(ctx, stripLabel, x + w / 2, cy2 + 0.5, stripSize, deep, 'center', 900, 0.2);
  for (let i = 0; i <= form.rank; i++) { // rarity stars tucked in art corner
    star(ctx, ax + 9 + i * 11, ay + 9, 4.6, '#FFD82E');
  }
  const r = Math.max(12.5, Math.min(18, w * 0.18));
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
    text(ctx, lab, nx, ny + r * 0.54, Math.max(7.5, r * 0.5), 'rgba(255,247,230,0.98)', 'center', 900, 0.4);
  }
  for (let i = 0; i < form.cost; i++) {
    ctx.fillStyle = '#FFD82E';
    ctx.beginPath(); ctx.arc(x + w / 2 + (i - (form.cost - 1) / 2) * 10, ny + r * 0.35, 3.4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#101044'; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.save(); rr(ctx, x, y, w, h, 8); ctx.clip();
  const hg = ctx.createLinearGradient(x, y + h, x + w, y);
  hg.addColorStop(0.38, 'rgba(255,255,255,0)'); hg.addColorStop(0.5, 'rgba(255,255,255,0.30)');
  hg.addColorStop(0.62, 'rgba(140,240,255,0.16)'); hg.addColorStop(0.74, 'rgba(255,255,255,0)');
  ctx.fillStyle = hg; ctx.fillRect(x, y, w, h);
  ctx.restore();
  if (opts.dim) { ctx.fillStyle = 'rgba(24,16,70,0.45)'; rr(ctx, x, y, w, h, 8); ctx.fill(); }
  ctx.restore();
}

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
