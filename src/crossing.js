// Оформление переправы. Все координаты в игровых пикселях, как у обычных досок.
import { IMG } from './assets.js';
import { TILE } from './levels.js';

export const BRIDGE_DELAY = 0.30;
export const STREAM_DEPTH = 24;

function line(ctx, points, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.stroke();
}

function bolt(ctx, x, y, r) {
  const metal = ctx.createLinearGradient(x, y - r, x, y + r);
  metal.addColorStop(0, '#f9e5a7');
  metal.addColorStop(0.48, '#b18b48');
  metal.addColorStop(1, '#655034');
  ctx.fillStyle = metal;
  ctx.strokeStyle = '#60482e';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  line(ctx, [x - r * 0.45, y + r * 0.25, x + r * 0.45, y - r * 0.25], '#6b573b', 1);
}

function board(ctx, x, y, w, h) {
  if (IMG.planks) ctx.drawImage(IMG.planks, x, y - h * 0.15, w, h);
  else {
    const wood = ctx.createLinearGradient(0, y, 0, y + h);
    wood.addColorStop(0, '#edca80');
    wood.addColorStop(0.4, '#b27d45');
    wood.addColorStop(1, '#6a472e');
    ctx.fillStyle = wood;
    ctx.fillRect(x, y, w, h * 0.85);
  }
}

function drawBridge(ctx, b, t) {
  const age = t - b.triggeredAt;
  const fall = b.gone ? age - BRIDGE_DELAY : 0;
  if (fall > 0.34) return;
  const tremble = Number.isFinite(b.triggeredAt) && !b.gone ? Math.sin(age * 76) * (0.7 + age * 3) : 0;
  const x = b.col * TILE, y = b.row * TILE;
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - fall / 0.34);
  for (let i = 0; i < b.width; i++) {
    ctx.save();
    ctx.translate(x + (i + 0.5) * TILE, y + tremble * (i % 2 ? 1 : -1) + fall * fall * 740);
    ctx.rotate((i % 2 ? -1 : 1) * (0.025 + fall * 1.5));
    board(ctx, -TILE / 2, 0, TILE + 1, 18);
    // Смоляной раскол и парная бечёвка видны ещё до первого шага.
    line(ctx, [-13, 1, -9, 5, -13, 8, -6, 13], '#674328', 1.7);
    for (const k of [8, 12]) {
      line(ctx, [k, 0, k + 2, 12], '#65462a', 3.8);
      line(ctx, [k - 0.5, 0, k + 1, 10], '#dbbd7d', 1.6);
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawSpring(ctx, s, t) {
  const age = t - s.triggeredAt;
  const kick = age < 0.55 ? 9 * Math.exp(-age * 6) * Math.sin(age * 27) : 0;
  const x = s.col * TILE, w = s.width * TILE, y = s.row * TILE;
  board(ctx, x + 4, y + 26, w - 8, 13);
  for (const mid of [x + w * 0.24, x + w * 0.76]) {
    for (let i = 0; i < 3; i++) {
      const cy = y + 12 - kick + i * (6 + kick / 3);
      ctx.beginPath();
      ctx.ellipse(mid, cy, 10, 3.8 + kick * 0.07, -0.15, 0, Math.PI * 2);
      ctx.lineWidth = 3.7;
      ctx.strokeStyle = '#543c35';
      ctx.stroke();
      ctx.strokeStyle = '#d78354';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  board(ctx, x - 1, y - kick, w + 2, 12);
  const mx = x + w / 2;
  ctx.fillStyle = '#8a4030';
  ctx.fillRect(mx - 11, y - 1 - kick, 22, 10);
  line(ctx, [mx - 5, y + 5 - kick, mx, y + 1 - kick, mx + 5, y + 5 - kick], '#ffe39e', 2.2);
  bolt(ctx, x + 7, y + 4 - kick, 2.1);
  bolt(ctx, x + w - 7, y + 4 - kick, 2.1);
}

function wheel(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  line(ctx, [-45, 52, -12, 0, 24, 52], '#614a37', 12);
  line(ctx, [-45, 51, -12, -2, 23, 50], '#af8658', 6);
  ctx.save();
  ctx.rotate(t * 0.43);
  for (let i = 0; i < 10; i++) {
    ctx.rotate(Math.PI / 5);
    line(ctx, [0, 0, 0, -55], '#6a452e', 8);
    line(ctx, [-1, -4, -1, -52], '#c79a5d', 3);
    board(ctx, -12, -58, 24, 10);
  }
  for (const [radius, color, width] of [[44, '#69492f', 9], [43, '#bb9059', 4], [48, '#806240', 2]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  bolt(ctx, 0, 0, 9);
  ctx.restore();
}

function reeds(ctx, x, y, facing, t) {
  const sway = Math.sin(t * 1.5 + x) * 1.5;
  for (let i = 0; i < 6; i++) {
    const dx = (i - 2) * 3 * facing, h = 11 + ((i * 11) % 18);
    line(ctx, [x + dx * 0.3, y, x + dx + sway, y - h], i % 2 ? '#758a42' : '#58743b', 2.2);
    if (i === 2 || i === 4) line(ctx, [x + dx + sway, y - h, x + dx + sway + 1, y - h - 4], '#89633d', 3.5);
  }
}

function stream(ctx, left, right, surface, t, cx, viewW) {
  const a = Math.max(left, cx - 2), b = Math.min(right, cx + viewW + 2);
  if (b <= a) return;
  const water = ctx.createLinearGradient(0, surface, 0, surface + 88);
  water.addColorStop(0, '#9dd4c6');
  water.addColorStop(0.12, '#6db3ab');
  water.addColorStop(0.58, '#418e91');
  water.addColorStop(1, '#285e66');
  ctx.save();
  ctx.beginPath();
  ctx.rect(a, surface - 4, b - a, 240);
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(a, surface + 240);
  for (let x = a; x < b + 6; x += 6) ctx.lineTo(x, surface + 2 * Math.sin(x / 24 - t * 2));
  ctx.lineTo(b + 6, surface + 240);
  ctx.fillStyle = water;
  ctx.fill();
  for (let j = 0; j < 3; j++) {
    const shift = (t * (13 + j * 4)) % 70;
    for (let k = Math.floor((a - shift) / 70) - 1; k * 70 + shift < b + 10; k++) {
      const x = k * 70 + shift + j * 13;
      const y = surface + 4 + j * 10 + 2 * Math.sin(k + t * 2);
      line(ctx, [x, y + 1, x + 5, y, x + 13 + j * 2, y], j ? '#8ec9bc' : '#d5ecce', j ? 1.2 : 2);
    }
  }
  ctx.restore();
  reeds(ctx, left + 4, surface + 3, 1, t);
  reeds(ctx, right - 4, surface + 3, -1, t);
}

export function drawCrossing(ctx, level, wheelCol, cx, viewW, t) {
  const visible = (a, b) => b >= cx - 12 && a <= cx + viewW + 12;
  const ground = (level.h - 2) * TILE;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const wheelX = (wheelCol + 0.6) * TILE;
  if (Number.isFinite(wheelCol) && visible(wheelX - 60, wheelX + 60)) wheel(ctx, wheelX, ground + 14, t);
  for (const s of level.streams) {
    if (visible(s.col * TILE, s.end * TILE)) stream(ctx, s.col * TILE, s.end * TILE, ground + STREAM_DEPTH, t, cx, viewW);
  }
  for (const b of level.bridges) if (visible(b.col * TILE, (b.col + b.width) * TILE)) drawBridge(ctx, b, t);
  for (const s of level.springs) if (visible(s.col * TILE, (s.col + s.width) * TILE)) drawSpring(ctx, s, t);
  ctx.restore();
}
