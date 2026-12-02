import {DEFAULTS, ROUTES, evaluate, range, readiness, peak, contestWeight} from './surface-model.mjs';

const compact = new Intl.NumberFormat('en-US', {notation: 'compact', maximumFractionDigits: 1});
const moneyTick = n => (n < 0 ? '−' : '') + '$' + compact.format(Math.abs(n));
const MONO = '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
const SANS = '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

export function fit(canvas) {
  const {width, height} = canvas.getBoundingClientRect();
  if (!width || !height) return null;
  const w = Math.round(width), h = Math.round(height);
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  ctx.font = '500 11.5px ' + MONO;
  return {ctx, w, h};
}

export function mapBounds(w, h, max) {
  return {x: w < 380 ? 54 : 64, y: 14, width: w - (w < 380 ? 66 : 80), height: h - 66, max};
}

export function routeMap(canvas, s, {sensitivity = false, cover = false, max = 3000} = {}) {
  const area = fit(canvas);
  if (!area) return;
  const {ctx, w, h} = area;
  const box = mapBounds(w, h, max);
  const {x, y, width, height} = box;
  const sx = a => x + a * width;
  const sy = cash => y + height * (1 - cash / max);
  const nx = 68, ny = 48;
  const grid = [];
  const seen = new Set();
  const dark = cover ? '#f2f0ea' : '#0b0c0e';

  // Subtle translucent fill palette for 2D phase map so typography stays razor-sharp
  const MAP_FILL = {
    outside: cover ? '#20242c' : '#e4e2da',
    diy:     cover ? '#1d4f91' : '#bfd8f6',
    ai:      cover ? '#0d7a5f' : '#9fe5cf',
    limited: cover ? '#b87914' : '#f7dc9c',
    full:    cover ? '#b82914' : '#f5b8ad',
    tie:     '#6d28d9'
  };

  for (let row = 0; row < ny; row++) {
    const strip = [];
    for (let col = 0; col < nx; col++) {
      const point = {...s, a: (col + .5) / nx, b: (ny - row - .5) / ny * max};
      const result = evaluate(point);
      const id = result.winner;
      seen.add(id);
      strip.push(result);
      const x0 = Math.round(x + col * width / nx), y0 = Math.round(y + row * height / ny);
      const dx = Math.round(x + (col + 1) * width / nx) - x0;
      const dy = Math.round(y + (row + 1) * height / ny) - y0;
      ctx.fillStyle = MAP_FILL[id] || ROUTES[id].color;
      ctx.fillRect(x0, y0, dx, dy);
      if (sensitivity && [[.03, 0], [-.03, 0], [0, .03], [0, -.03]].some(([q, t]) =>
        evaluate({...point, q: range(s.q + q, 0, 1), t: range(s.t + t, 0, 1)}).winner !== id)) {
        ctx.strokeStyle = cover ? 'rgba(255,255,255,0.28)' : 'rgba(11,12,14,0.32)';
        ctx.beginPath(); ctx.moveTo(x0, y0 + dy); ctx.lineTo(x0 + dx, y0); ctx.stroke();
      }
    }
    grid.push(strip);
  }

  function edge(a, b, x0, y0, x1, y1) {
    if (a.winner === b.winner) return;
    const openAcross = a.best.some(route => b.rows.some(row => row.id === route.id && row.open))
      && b.best.some(route => a.rows.some(row => row.id === route.id && row.open));
    ctx.strokeStyle = cover ? '#f2f0ea' : '#0b0c0e';
    ctx.lineWidth = 1.3;
    ctx.setLineDash(openAcross ? [] : [3, 2]);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  for (let row = 0; row < ny; row++) {
    for (let col = 0; col < nx; col++) {
      const x0 = x + col * width / nx, x1 = x + (col + 1) * width / nx;
      const y0 = y + row * height / ny, y1 = y + (row + 1) * height / ny;
      if (col > 0) edge(grid[row][col - 1], grid[row][col], x0, y0, x0, y1);
      if (row > 0) edge(grid[row - 1][col], grid[row][col], x0, y0, x1, y0);
    }
  }
  ctx.setLineDash([]);
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.25;
  ctx.strokeRect(x + .5, y + .5, width - 1, height - 1);

  ctx.fillStyle = dark;
  ctx.font = '500 11px ' + MONO;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 3; i++) ctx.fillText(moneyTick(i * max / 3), x - 7, sy(i * max / 3));
  ctx.textAlign = 'center';
  for (let i = 0; i <= 4; i++) ctx.fillText((i * 25) + '%', sx(i / 4), y + height + 15);
  ctx.font = '700 11.5px ' + SANS;
  ctx.fillText('USABLE AI ASSISTANCE (A)', x + width / 2, h - 10);
  ctx.save(); ctx.translate(12, y + height / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('LIQUID CASH (B)', 0, 0); ctx.restore();

  const cash = Math.min(max, s.b), cy = sy(cash);
  if (cover) {
    ctx.strokeStyle = '#ffffff';
    ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(sx(0), cy); ctx.lineTo(sx(s.a), cy); ctx.stroke();
    ctx.setLineDash([]);
    dot(ctx, sx(0), cy, '#e03116');
    ctx.fillStyle = '#ffffff'; ctx.font = '600 10.5px ' + MONO;
    ctx.textAlign = 'left'; ctx.fillText('$900 GATE →', sx(.03), cy - 12);
    for (const [a, b, label] of [[.22, 2150, 'RULE 115A'], [.74, 1580, 'AI-ASSISTED'], [.46, 330, 'NON-STARTER']]) {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = (w < 365 ? '700 9px ' : '700 10.5px ') + MONO;
      ctx.textAlign = 'center'; ctx.fillText(label, sx(a), sy(b));
    }
  }
  dot(ctx, sx(s.a), cy, '#e03116');
  return {box, seen};
}

function dot(ctx, x, y, fill = '#0b0c0e') {
  ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
}

export function gapBars(canvas, values) {
  const area = fit(canvas);
  if (!area) return;
  const {ctx, w} = area;
  const start = 82, width = w - start - 54;
  ctx.textBaseline = 'middle';
  const cols = ['#a8a499', '#0ea57a', '#8c96ab', '#1648ce'];
  for (const [i, [label, value]] of values.entries()) {
    const y = 14 + i * 35;
    ctx.font = '600 11px ' + SANS;
    ctx.fillStyle = '#0b0c0e'; ctx.fillText(label, 0, y + 9);
    ctx.fillStyle = '#e8e6de';
    ctx.fillRect(start, y, width, 18);
    ctx.fillStyle = cols[i % cols.length];
    ctx.fillRect(start, y, width * value, 18);
    ctx.strokeStyle = '#0b0c0e'; ctx.lineWidth = 1;
    ctx.strokeRect(start + 0.5, y + 0.5, width - 1, 17);
    ctx.font = '600 11px ' + MONO;
    ctx.fillStyle = '#0b0c0e'; ctx.fillText(value.toFixed(3), start + width + 7, y + 9);
  }
}

export function settlementPlot(canvas, {floor, ceiling, gap, midpoint}) {
  const area = fit(canvas);
  if (!area) return;
  const {ctx, w, h} = area;
  const lo = Math.min(0, floor, ceiling), hi = Math.max(1, floor, ceiling);
  const pad = (hi - lo) * .11;
  const x = n => 38 + (n - lo + pad) / (hi - lo + 2 * pad) * (w - 76);
  const middle = h / 2;
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#0b0c0e';
  ctx.beginPath(); ctx.moveTo(20, middle); ctx.lineTo(w - 20, middle); ctx.stroke();
  ctx.fillStyle = gap >= 0 ? '#0ea57a' : '#e03116';
  ctx.fillRect(Math.min(x(floor), x(ceiling)), middle - 10, Math.max(3, Math.abs(x(ceiling) - x(floor))), 20);
  ctx.strokeRect(Math.min(x(floor), x(ceiling)) + 0.5, middle - 9.5, Math.max(3, Math.abs(x(ceiling) - x(floor))) - 1, 19);
  if (midpoint !== null && gap > 0) dot(ctx, x(midpoint), middle, '#0b0c0e');
  ctx.textAlign = 'center';
  for (const [name, value, sign] of [['CLAIMANT FLOOR (T_P)', floor, -1], ['DEFENSE CEILING (T_D)', ceiling, 1]]) {
    const px = x(value);
    ctx.strokeStyle = '#0b0c0e'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(px, middle); ctx.lineTo(px, middle + sign * 24); ctx.stroke();
    ctx.fillStyle = '#0b0c0e';
    ctx.font = '700 10.5px ' + SANS;
    ctx.fillText(name, range(px, 74, w - 74), middle + sign * 36);
    ctx.font = '600 11px ' + MONO;
    ctx.fillText(moneyTick(value), range(px, 38, w - 38), middle + sign * 51);
  }
}

export function capabilityPlot(canvas, s, cameraOrAngles) {
  const area = fit(canvas);
  if (!area) return;
  const {ctx, w, h} = area;
  const presets = {
    standard: {yaw: -0.68, pitch: 0.52},
    skill:    {yaw: -0.18, pitch: 0.36},
    ai:       {yaw: -1.36, pitch: 0.36}
  };
  const ang = typeof cameraOrAngles === 'string'
    ? (presets[cameraOrAngles] || presets.standard)
    : (cameraOrAngles || presets.standard);
  const cosY = Math.cos(ang.yaw), sinY = Math.sin(ang.yaw);
  const cosP = Math.cos(ang.pitch), sinP = Math.sin(ang.pitch);
  const scale = Math.min(w * .62, h * .82);

  const project = (skill, ai, z) => {
    const X = skill - 0.5, Y = ai - 0.5, Z = z - 0.42;
    const rx = X * cosY - Y * sinY;
    const ry = X * sinY + Y * cosY;
    const py = ry * sinP - Z * cosP;
    const depth = ry * cosP + Z * sinP;
    return [w * 0.5 + rx * scale, h * 0.56 + py * scale * 0.88, depth];
  };

  const alpha = s.alpha ?? .55;
  const beta = s.beta ?? .25;
  const penalty = s.verify * (1 - s.reliability);
  const point = (skill, ai) => project(skill, ai, readiness(skill, ai, s.gamma, penalty, alpha, beta));

  function path(points) {
    ctx.beginPath();
    points.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  }

  const n = 18;
  const quads = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const x = i / n, y = j / n, step = 1 / n;
      const p0 = point(x, y), p1 = point(x + step, y), p2 = point(x + step, y + step), p3 = point(x, y + step);
      const depth = (p0[2] + p1[2] + p2[2] + p3[2]) * 0.25;
      const c = readiness(x + step * 0.5, y + step * 0.5, s.gamma, penalty, alpha, beta);
      quads.push({pts: [p0, p1, p2, p3], depth, c});
    }
  }
  quads.sort((a, b) => b.depth - a.depth);

  for (const q of quads) {
    path(q.pts);
    ctx.closePath();
    const above = q.c >= s.t;
    ctx.fillStyle = above
      ? `hsl(${164 - q.c * 18} 68% ${48 - q.c * 16}%)`
      : `hsl(220 14% ${76 - q.c * 24}%)`;
    ctx.fill();
    ctx.strokeStyle = 'rgba(11,12,14,0.22)';
    ctx.lineWidth = 0.65;
    ctx.stroke();
  }

  // Threshold T plane
  path([[0,0],[1,0],[1,1],[0,1]].map(([x,y]) => project(x,y,s.t)));
  ctx.closePath();
  ctx.fillStyle = 'rgba(224, 49, 22, 0.14)';
  ctx.fill();
  ctx.strokeStyle = '#e03116';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 3]);
  ctx.stroke();
  ctx.setLineDash([]);

  if (penalty > 0) {
    path(Array.from({length: n + 1}, (_, i) => point(i / n, peak(i / n, s.gamma, penalty, beta))));
    ctx.strokeStyle = '#0b0c0e';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  dot(ctx, ...point(s.h, s.a), '#e03116');
  dot(ctx, ...point(s.ho, s.ao), '#1648ce');

  ctx.font = '600 10.5px ' + MONO;
  ctx.textAlign = 'left'; ctx.fillStyle = '#0b0c0e';
  ctx.fillText('DRAG TO ORBIT · H (SKILL) × A (AI)', 10, h - 24);
  ctx.fillStyle = '#52565e';
  ctx.fillText('RED = FOCAL PARTY · COBALT = OPPONENT', 10, h - 9);
  ctx.textAlign = 'right'; ctx.fillStyle = '#e03116';
  ctx.fillText('DASHED PLANE = GATE T (' + s.t.toFixed(2) + ')', w - 10, h - 9);
}

export function filingBars(canvas) {
  const area = fit(canvas);
  if (!area) return;
  const {ctx, w, h} = area;
  const data = [['FY2023', 27370], ['FY2024', 31478], ['FY2025', 41490]];
  const width = w - 118;
  ctx.textBaseline = 'middle';
  data.forEach(([year, value], i) => {
    const y = h / 3 * i + 22;
    ctx.font = '700 11px ' + MONO;
    ctx.fillStyle = '#0b0c0e'; ctx.fillText(year, 0, y);
    ctx.fillStyle = '#e6e4dc'; ctx.fillRect(60, y - 11, width, 22);
    ctx.fillStyle = i === 2 ? '#e03116' : '#0b0c0e';
    ctx.fillRect(60, y - 11, width * value / 45000, 22);
    ctx.fillStyle = '#0b0c0e';
    ctx.fillText(value.toLocaleString('en-US'), 66 + width * value / 45000, y);
  });
}

export function cover(canvas) {
  return routeMap(canvas, DEFAULTS, {cover: true});
}

export function keepUpPlot(canvas, s, mode, baseline) {
  const area = fit(canvas);
  if (!area) return;
  const {ctx, w, h} = area;
  const x0 = 52, y0 = 12, width = w - 66, height = h - 56;
  const sx = a => x0 + a * width;
  const sy = a => y0 + (1 - a) * height;
  const count = 44;
  const alpha = s.alpha ?? .55;
  const beta = s.beta ?? .25;
  const penalty = s.verify * (1 - s.reliability);
  const readinessAt = (h, a) => readiness(h, a, s.gamma, penalty, alpha, beta);
  for (let x = 0; x < count; x++) {
    const own = readinessAt(s.h, (x + .5) / count);
    for (let y = 0; y < count; y++) {
      const other = readinessAt(s.ho, (y + .5) / count);
      const delta = contestWeight(s.q, own, other, mode, s.r) - baseline;
      ctx.fillStyle = Math.abs(delta) <= .0025 ? '#e4e2da' : delta > 0 ? '#9be3cb' : '#f4b7ab';
      const left = Math.round(sx(x / count)), right = Math.round(sx((x + 1) / count));
      const top = Math.round(sy((y + 1) / count)), bottom = Math.round(sy(y / count));
      ctx.fillRect(left, top, right - left, bottom - top);
    }
  }
  ctx.strokeStyle = '#0b0c0e';
  ctx.lineWidth = 1.25;
  ctx.strokeRect(x0 + 0.5, y0 + 0.5, width - 1, height - 1);
  ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.moveTo(sx(0), sy(0)); ctx.lineTo(sx(1), sy(1)); ctx.stroke();
  ctx.setLineDash([]);
  ctx.textAlign = 'center';
  ctx.font = '500 10.5px ' + MONO;
  ctx.fillStyle = '#0b0c0e';
  for (const t of [0, .25, .5, .75, 1]) ctx.fillText(Math.round(t * 100) + '%', sx(t), h - 25);
  ctx.font = '700 11px ' + SANS;
  ctx.fillText('FOCAL PARTY USABLE AI (A)', x0 + width / 2, h - 8);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = '500 10.5px ' + MONO;
  for (const t of [0, .5, 1]) ctx.fillText(Math.round(t * 100) + '%', x0 - 7, sy(t));
  ctx.save(); ctx.translate(12, y0 + height / 2); ctx.rotate(-Math.PI / 2);
  ctx.font = '700 11px ' + SANS;
  ctx.textAlign = 'center'; ctx.fillText('OPPONENT AI (A_OPP)', 0, 0); ctx.restore();
  dot(ctx, sx(s.a), sy(s.ao), '#e03116');
}
