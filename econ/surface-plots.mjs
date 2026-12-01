import {DEFAULTS, ROUTES, evaluate, range, readiness, peak, contestWeight} from './surface-model.mjs';

const compact = new Intl.NumberFormat('en-US', {notation: 'compact', maximumFractionDigits: 1});
const moneyTick = n => (n < 0 ? '−' : '') + '$' + compact.format(Math.abs(n));

export function fit(canvas) {
  const {width, height} = canvas.getBoundingClientRect();
  if (!width || !height) return null;
  const w = Math.round(width), h = Math.round(height);
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  ctx.font = '12px system-ui, sans-serif';
  return {ctx, w, h};
}

export function mapBounds(w, h, max) {
  return {x: w < 380 ? 52 : 60, y: 13, width: w - (w < 380 ? 63 : 76), height: h - 67, max};
}

export function routeMap(canvas, s, {sensitivity = false, cover = false, max = 3000} = {}) {
  const area = fit(canvas);
  if (!area) return;
  const {ctx, w, h} = area;
  const box = mapBounds(w, h, max);
  const {x, y, width, height} = box;
  const sx = a => x + a * width;
  const sy = cash => y + height * (1 - cash / max);
  const nx = 64, ny = 46;
  const grid = [];
  const seen = new Set();
  const dark = cover ? '#d3e4e6' : '#445969';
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
      ctx.fillStyle = ROUTES[id].color;
      ctx.fillRect(x0, y0, dx, dy);
      if (sensitivity && [[.03, 0], [-.03, 0], [0, .03], [0, -.03]].some(([q, t]) =>
        evaluate({...point, q: range(s.q + q, 0, 1), t: range(s.t + t, 0, 1)}).winner !== id)) {
        ctx.strokeStyle = '#22324770';
        ctx.beginPath(); ctx.moveTo(x0, y0 + dy); ctx.lineTo(x0 + dx, y0); ctx.stroke();
      }
    }
    grid.push(strip);
  }

  // Solid divisions indicate a change of ranking among available routes.
  // Dashed divisions show that one of the winners is unavailable across the edge.
  function edge(a, b, x0, y0, x1, y1) {
    if (a.winner === b.winner) return;
    const openAcross = a.best.some(route => b.rows.some(row => row.id === route.id && row.open))
      && b.best.some(route => a.rows.some(row => row.id === route.id && row.open));
    ctx.strokeStyle = '#233e51';
    ctx.lineWidth = 1.15;
    ctx.setLineDash(openAcross ? [] : [3, 2]);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  if (!cover) {
    for (let row = 0; row < ny; row++) {
      for (let col = 0; col < nx; col++) {
        const x0 = x + col * width / nx, x1 = x + (col + 1) * width / nx;
        const y0 = y + row * height / ny, y1 = y + (row + 1) * height / ny;
        if (col > 0) edge(grid[row][col - 1], grid[row][col], x0, y0, x0, y1);
        if (row > 0) edge(grid[row - 1][col], grid[row][col], x0, y0, x1, y0);
      }
    }
  }
  ctx.setLineDash([]);
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + .5, y + .5, width - 1, height - 1);

  ctx.fillStyle = dark;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 3; i++) ctx.fillText(moneyTick(i * max / 3), x - 6, sy(i * max / 3));
  ctx.textAlign = 'center';
  for (let i = 0; i <= 4; i++) ctx.fillText(String(i / 4), sx(i / 4), y + height + 14);
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('Usable AI assistance', x + width / 2, h - 11);
  ctx.save(); ctx.translate(10, y + height / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('Available cash', 0, 0); ctx.restore();

  const cash = Math.min(max, s.b), cy = sy(cash);
  if (cover) {
    ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(sx(0), cy); ctx.lineTo(sx(s.a), cy); ctx.stroke();
    ctx.setLineDash([]);
    dot(ctx, sx(0), cy);
    ctx.fillStyle = '#183d49'; ctx.textAlign = 'left'; ctx.fillText('Same $900', sx(.03), cy - 12);
    for (const [a, b, label] of [[.21, 2100, 'LIMITED REVIEW'], [.735, 1580, 'AI-ASSISTED'], [.46, 350, 'NO FILING']]) {
      ctx.fillStyle = '#17334a';
      ctx.font = (w < 365 ? '700 9px' : '700 11px') + ' system-ui';
      ctx.textAlign = 'center'; ctx.fillText(label, sx(a), sy(b));
    }
  }
  dot(ctx, sx(s.a), cy);
  return {box, seen};
}

function dot(ctx, x, y) {
  ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#142b37'; ctx.fill();
  ctx.strokeStyle = 'white'; ctx.lineWidth = 2; ctx.stroke();
}

export function gapBars(canvas, values) {
  const area = fit(canvas);
  if (!area) return;
  const {ctx, w} = area;
  const start = 74, width = w - start - 46;
  ctx.textBaseline = 'middle';
  for (const [i, [label, value]] of values.entries()) {
    const y = 13 + i * 35;
    ctx.fillStyle = '#405466'; ctx.fillText(label, 0, y + 9);
    ctx.fillStyle = i % 2 === 0 ? '#cfdbdf' : i === 1 ? '#78d9c7' : '#a8b6e5';
    ctx.fillRect(start, y, width * value, 19);
    ctx.fillStyle = '#203c4a'; ctx.fillText(value.toFixed(3), start + width * value + 5, y + 9);
  }
}

export function settlementPlot(canvas, {floor, ceiling, gap, midpoint}) {
  const area = fit(canvas);
  if (!area) return;
  const {ctx, w, h} = area;
  const lo = Math.min(0, floor, ceiling), hi = Math.max(1, floor, ceiling);
  const pad = (hi - lo) * .09;
  const x = n => 34 + (n - lo + pad) / (hi - lo + 2 * pad) * (w - 68);
  const middle = h / 2;
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#b4c6ca';
  ctx.beginPath(); ctx.moveTo(18, middle); ctx.lineTo(w - 18, middle); ctx.stroke();
  ctx.fillStyle = gap >= 0 ? '#8ee1c7' : '#eab4a7';
  ctx.fillRect(Math.min(x(floor), x(ceiling)), middle - 9, Math.max(2, Math.abs(x(ceiling) - x(floor))), 18);
  if (midpoint !== null && gap > 0) dot(ctx, x(midpoint), middle);
  ctx.textAlign = 'center';
  for (const [name, value, sign] of [['Claimant minimum', floor, -1], ['Defense maximum', ceiling, 1]]) {
    const px = x(value);
    ctx.strokeStyle = '#2c5861'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(px, middle); ctx.lineTo(px, middle + sign * 23); ctx.stroke();
    ctx.fillStyle = '#294856';
    ctx.fillText(name, range(px, 64, w - 64), middle + sign * 35);
    ctx.fillText(moneyTick(value), range(px, 34, w - 34), middle + sign * 50);
  }
}

export function capabilityPlot(canvas, s, camera) {
  const area = fit(canvas);
  if (!area) return;
  const {ctx, w, h} = area;
  const angles = {standard: [.6, .43], skill: [.86, .23], ai: [.27, .84]};
  const [dx, dy] = angles[camera];
  const scale = Math.min(w * .68, h * 1.02);
  const project = (skill, ai, z) => [w / 2 + scale * (dx * (skill - .5) - dy * (ai - .5)),
    h * .78 + scale * (.26 * (skill + ai - 1) - .66 * z)];
  const alpha = s.alpha ?? .55;
  const beta = s.beta ?? .25;
  const penalty = s.verify * (1 - s.reliability);
  const point = (skill, ai) => project(skill, ai, readiness(skill, ai, s.gamma, penalty, alpha, beta));
  function path(points) {
    ctx.beginPath();
    points.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  }
  const n = 16;
  for (let depth = 0; depth <= (n - 1) * 2; depth++) {
    for (let i = 0; i < n; i++) {
      const j = depth - i;
      if (j < 0 || j >= n) continue;
      const x = i / n, y = j / n, step = 1 / n;
      path([point(x, y), point(x + step, y), point(x + step, y + step), point(x, y + step)]);
      ctx.closePath();
      const c = readiness(x, y, s.gamma, penalty, alpha, beta);
      ctx.fillStyle = 'hsl(' + (191 - c * 29) + ' 45% ' + (63 - c * 24) + '%)';
      ctx.fill(); ctx.strokeStyle = '#dceff45e'; ctx.lineWidth = .75; ctx.stroke();
    }
  }
  path([[0,0],[1,0],[1,1],[0,1]].map(([x,y]) => project(x,y,s.t)));
  ctx.closePath(); ctx.fillStyle = '#edb25836'; ctx.fill();
  ctx.strokeStyle = '#987034'; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
  if (penalty > 0) {
    path(Array.from({length: n + 1}, (_, i) => point(i / n, peak(i / n, s.gamma, penalty, beta))));
    ctx.strokeStyle = '#542f63'; ctx.lineWidth = 2.5; ctx.stroke();
  }
  dot(ctx, ...point(s.h, s.a)); dot(ctx, ...point(s.ho, s.ao));
  ctx.textAlign = 'left'; ctx.fillStyle = '#2d4e59';
  ctx.fillText('H → pre-existing skill', 12, h - 26);
  ctx.fillText('A → usable AI', 12, h - 10);
  ctx.textAlign = 'right'; ctx.fillText('Height = readiness', w - 12, h - 10);
}

export function filingBars(canvas) {
  const area = fit(canvas);
  if (!area) return;
  const {ctx,w,h} = area;
  const data = [['FY2023',27370],['FY2024',31478],['FY2025',41490]];
  const width = w - 100;
  ctx.textBaseline = 'middle';
  data.forEach(([year, value], i) => {
    const y = h / 3 * i + 20;
    ctx.fillStyle = '#304b5a'; ctx.fillText(year, 0, y);
    ctx.fillStyle = '#8ed8c8'; ctx.fillRect(55, y - 11, width * value / 45000, 22);
    ctx.fillStyle = '#173845'; ctx.fillText(value.toLocaleString('en-US'), 60 + width * value / 45000, y);
  });
}

export function cover(canvas) {
  return routeMap(canvas, DEFAULTS, {cover: true});
}

export function keepUpPlot(canvas, s, mode, baseline) {
  const area = fit(canvas);
  if (!area) return;
  const {ctx,w,h} = area;
  const x0 = 48, y0 = 12, width = w - 61, height = h - 57;
  const sx = a => x0 + a * width;
  const sy = a => y0 + (1 - a) * height;
  const count = 42;
  const alpha = s.alpha ?? .55;
  const beta = s.beta ?? .25;
  const penalty = s.verify * (1 - s.reliability);
  const readinessAt = (h, a) => readiness(h, a, s.gamma, penalty, alpha, beta);
  for (let x = 0; x < count; x++) {
    const own = readinessAt(s.h,(x + .5) / count);
    for (let y = 0; y < count; y++) {
      const other = readinessAt(s.ho,(y + .5) / count);
      const delta = contestWeight(s.q,own,other,mode,s.r) - baseline;
      ctx.fillStyle = Math.abs(delta) <= .0025 ? '#e2e8ec' : delta > 0 ? '#93d9c6' : '#edbbb0';
      const left = Math.round(sx(x / count)), right = Math.round(sx((x + 1) / count));
      const top = Math.round(sy((y + 1) / count)), bottom = Math.round(sy(y / count));
      ctx.fillRect(left,top,right-left,bottom-top);
    }
  }
  ctx.strokeStyle = '#596c77';
  ctx.strokeRect(x0,y0,width,height);
  ctx.setLineDash([4,3]);
  ctx.beginPath(); ctx.moveTo(sx(0),sy(0)); ctx.lineTo(sx(1),sy(1)); ctx.stroke();
  ctx.setLineDash([]);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#405466';
  for (const t of [0,.25,.5,.75,1]) ctx.fillText(String(t),sx(t),h - 27);
  ctx.fillText('Individual usable AI',x0 + width / 2,h - 8);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const t of [0,.5,1]) ctx.fillText(String(t),x0 - 7,sy(t));
  ctx.save(); ctx.translate(11,y0 + height / 2); ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center'; ctx.fillText('Opponent usable AI',0,0); ctx.restore();
  dot(ctx,sx(s.a),sy(s.ao));
}
