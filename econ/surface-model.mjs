export const VERSION = '1';
export const DEFAULTS = Object.freeze({
  a: 0.5, b: 900, h: 0.4, ao: 0, ho: 0.7, t: 0.45, j: 4000, q: 0.5,
  alpha: 0.55, beta: 0.25, gamma: 0.2, role: 'claim', mode: 'paper', r: 1, verify: 0, reliability: 0.7,
  exposure: 2000, limited: 1250, full: 2000, sj: 4000, qp: 0.5, qd: 0.5, kp: 800, kd: 600,
  sp: 0, sd: 0, court: 300, error: 150, benefit: 0, cases: 15, fixed: 3000,
  tactic: 5, escalation: 2, bias: 0, shortfall: 0, risk: 0
});
export const RANGES = {
  a: [0, 1, .01], b: [0, 10000, 1], h: [0, 1, .01], ao: [0, 1, .01], ho: [0, 1, .01],
  t: [0, 1, .01], j: [0, 100000, 1], q: [0, 1, .005],
  alpha: [0, 1, .01], beta: [0, 1, .01], gamma: [-.2, .2, .01], r: [0, 4, .01],
  verify: [0, 1, .01], reliability: [0, 1, .01], exposure: [0, 100000, 1], limited: [0, 10000, 1],
  full: [0, 25000, 1], sj: [0, 100000, 1], qp: [0, 1, .005], qd: [0, 1, .005], kp: [0, 10000, 1], kd: [0, 10000, 1],
  sp: [0, 10000, 1], sd: [0, 10000, 1], court: [0, 10000, 1], error: [0, 10000, 1], benefit: [0, 30000, 1],
  cases: [1, 500, 1], fixed: [0, 10000, 1], tactic: [0, 20, .1], escalation: [0, 20, .1],
  bias: [0, .5, .01], shortfall: [0, 1, .01], risk: [0, 5, .01]
};
export const ROUTES = {
  outside: {label: 'No filing / Non-starter', short: 'NF', color: '#4c5362', hex: [0.30, 0.33, 0.38], ink: '#f2f0ea'},
  diy: {label: 'Unaided DIY', short: 'DIY', color: '#2b6cb0', hex: [0.22, 0.52, 0.86], ink: '#ffffff'},
  ai: {label: 'AI-assisted route', short: 'AI', color: '#0ea57a', hex: [0.06, 0.72, 0.52], ink: '#06281e'},
  limited: {label: 'Limited-scope (Rule 115A)', short: '115A', color: '#e59a1a', hex: [0.93, 0.62, 0.11], ink: '#231602'},
  full: {label: 'Full representation', short: 'FR', color: '#e03116', hex: [0.88, 0.22, 0.12], ink: '#ffffff'},
  tie: {label: 'Boundary tie', short: '=', color: '#8b5cf6', hex: [0.55, 0.36, 0.96], ink: '#ffffff'}
};
export const range = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const g = a => a * (2 - a);
const EPS = 1e-9;

export function sanitize(input) {
  const s = {...DEFAULTS};
  for (const [key, [lo, hi]] of Object.entries(RANGES)) {
    const val = input[key];
    if ((typeof val === 'number' || (typeof val === 'string' && val.trim())) && Number.isFinite(Number(val))) {
      s[key] = range(Number(val), lo, hi);
    }
  }
  if (['claim', 'defend'].includes(input.role)) s.role = input.role;
  if (['paper', 'ratio', 'difference'].includes(input.mode)) s.mode = input.mode;
  return s;
}

export function readiness(h, a, gamma = .2, penalty = 0, alpha = .55, beta = .25) {
  return range(alpha * h + (beta + gamma * h) * g(a) - penalty * Math.max(0, a - h) ** 2, 0, 1);
}

export function peak(h, gamma = .2, penalty = 0, beta = .25) {
  const lift = beta + gamma * h;
  if (lift <= 0 && penalty === 0) return 0;
  return penalty === 0 ? 1 : range((lift + penalty * h) / (lift + penalty), 0, 1);
}

export function firstThreshold(h, threshold, gamma = .2, penalty = 0, alpha = .55, beta = .25) {
  if (readiness(h, 0, gamma, penalty, alpha, beta) + EPS >= threshold) return 0;
  let lo = 0, hi = peak(h, gamma, penalty, beta);
  if (readiness(h, hi, gamma, penalty, alpha, beta) + EPS < threshold) return null;
  for (let i = 0; i < 45; i++) {
    const a = (lo + hi) / 2;
    if (readiness(h, a, gamma, penalty, alpha, beta) >= threshold) hi = a;
    else lo = a;
  }
  return hi;
}

// q sets the neutral-readiness baseline in both contest forms.
export function contestWeight(q, own, other, mode, r) {
  if (mode === 'paper' || q === 0 || q === 1 || r === 0) return q;
  if (mode === 'ratio') {
    if (own === 0 && other === 0) return q;
    const favor = q * own ** r;
    return favor / (favor + (1 - q) * other ** r);
  }
  const logOdds = Math.log(q / (1 - q)) + r * (own - other);
  return 1 / (1 + Math.exp(-logOdds));
}

export function evaluate(s) {
  const alpha = s.alpha ?? .55;
  const beta = s.beta ?? .25;
  const penalty = s.verify * (1 - s.reliability);
  const ready = (h, a) => readiness(h, a, s.gamma, penalty, alpha, beta);
  const own = ready(s.h, s.a);
  const other = ready(s.ho, s.ao);
  const outside = s.role === 'defend' ? -s.exposure : 0;
  const rows = [
    {id: 'outside', cash: 0, time: 0, readiness: null, p: null, value: outside, open: true, gates: []},
    ...[
      ['diy', 500, 400, ready(s.h, 0)],
      ['ai', 700, 350, own],
      ['limited', s.limited, 250, Math.min(1, own + .24)],
      ['full', s.full, 100, ready(.85, 0)]
    ].map(([id, cash, time, skill]) => {
      const p = contestWeight(s.q, skill, other, s.mode, s.r);
      const expected = (s.role === 'defend' ? p - 1 : p) * s.j;
      const risk = s.risk * p * (1 - p) * s.j ** 2 / 20000;
      const gates = [];
      if (cash > s.b + EPS) gates.push('Cash');
      if (skill + EPS < s.t) gates.push('Readiness');
      const perceivedP = Math.min(1, p + s.bias * s.a * (1 - s.h));
      const perceived = (s.role === 'defend' ? perceivedP - 1 : perceivedP) * s.j - cash - time * (1 - s.shortfall);
      return {id, cash, time, readiness: skill, p, value: expected - cash - time - risk, perceived, open: gates.length === 0, gates};
    })
  ];
  const ranked = rows.filter(route => route.open).sort((x, y) => y.value - x.value);
  const best = ranked.filter(route => Math.abs(route.value - ranked[0].value) < EPS);
  return {rows, best, winner: best.length > 1 ? 'tie' : best[0].id, own, other,
    penalty, margin: ranked[1] ? ranked[0].value - ranked[1].value : null};
}

export function settle(s) {
  const floor = s.qp * s.sj - s.kp + s.sp;
  const ceiling = s.qd * s.sj + s.kd - s.sd;
  const raw = ceiling - floor;
  const gap = Math.abs(raw) < EPS ? 0 : raw;
  return {floor, ceiling, gap, midpoint: gap >= 0 ? (floor + ceiling) / 2 : null};
}

export function escalationGame(gain, cost) {
  const cells = [
    {id: 'keep-keep', payoff: [0, 0]}, {id: 'keep-escalate', payoff: [-gain, gain - cost]},
    {id: 'escalate-keep', payoff: [gain - cost, -gain]}, {id: 'escalate-escalate', payoff: [-cost, -cost]}
  ];
  return cells.map((cell, i) => ({...cell, equilibrium:
    cell.payoff[0] >= cells[i ^ 2].payoff[0] - EPS && cell.payoff[1] >= cells[i ^ 1].payoff[1] - EPS}));
}

export function readState(params) {
  if (params.has('v') && params.get('v') !== VERSION) return {...DEFAULTS};
  return sanitize(Object.fromEntries(params));
}

export function writeState(state) {
  const params = new URLSearchParams({v: VERSION});
  for (const k of Object.keys(DEFAULTS)) {
    if (state[k] !== DEFAULTS[k]) params.set(k, String(state[k]));
  }
  return params;
}

/* ==========================================================================
   8-DIMENSIONAL VOLUMETRIC HYPERCUBE + HEURISTIC & STOCHASTIC ENGINE
   ========================================================================== */

export const VOLUME_AXES = Object.freeze({
  a: {id: 'a', label: 'Focal Party AI (A)', short: 'AI (A)', min: 0, max: 1, scale: 'linear', fmt: v => Math.round(v * 100) + '%'},
  b: {id: 'b', label: 'Liquid Cash on Hand (B)', short: 'Cash (B)', min: 100, max: 50000, scale: 'log', fmt: v => '$' + Math.round(v).toLocaleString('en-US')},
  j: {id: 'j', label: 'Amount at Stake (J)', short: 'Stakes (J)', min: 200, max: 500000, scale: 'log', fmt: v => '$' + Math.round(v).toLocaleString('en-US')},
  full: {id: 'full', label: 'Attorney Retainer (C_full)', short: 'Counsel ($)', min: 600, max: 95000, scale: 'log', fmt: v => '$' + Math.round(v).toLocaleString('en-US')},
  h: {id: 'h', label: 'Baseline Legal Skill (H)', short: 'Skill (H)', min: 0.1, max: 0.95, scale: 'linear', fmt: v => v.toFixed(2)},
  ao: {id: 'ao', label: 'Opponent AI Adoption (A_opp)', short: 'Opp AI', min: 0, max: 1, scale: 'linear', fmt: v => Math.round(v * 100) + '%'},
  t: {id: 't', label: 'Procedural Gate (T)', short: 'Gate (T)', min: 0.22, max: 0.76, scale: 'linear', fmt: v => v.toFixed(2)},
  discipline: {id: 'discipline', label: 'Rule 11 Verification (V)', short: 'Verify (V)', min: 0, max: 1, scale: 'linear', fmt: v => Math.round(v * 100) + '%'}
});

export const COLOR_MODES = Object.freeze({
  regime: {id: 'regime', label: 'Winning Feasible Route (Categorical)'},
  ev: {id: 'ev', label: 'Heuristic Expected Net Value (EV)'},
  survival: {id: 'survival', label: 'Stochastic Net-Positive Survival P(Net > 0)'},
  readiness: {id: 'readiness', label: 'Capability Readiness Surface C(H, A)'},
  zopa: {id: 'zopa', label: 'Coasean Bargaining Overlap (ZOPA)'}
});

export function unitToAxis(axisId, u) {
  const ax = VOLUME_AXES[axisId] || VOLUME_AXES.a;
  const t = range(u, 0, 1);
  if (ax.scale === 'log') {
    return ax.min * Math.pow(ax.max / ax.min, t);
  }
  return ax.min + t * (ax.max - ax.min);
}

export function axisToUnit(axisId, val) {
  const ax = VOLUME_AXES[axisId] || VOLUME_AXES.a;
  const v = range(val, ax.min, ax.max);
  if (ax.scale === 'log') {
    return range(Math.log(v / ax.min) / Math.log(ax.max / ax.min), 0, 1);
  }
  return range((v - ax.min) / (ax.max - ax.min), 0, 1);
}

// Fast deterministic PRNG (Mulberry32) for reproducible stochastic shells & clouds
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Approximate standard normal CDF (Abramowitz & Stegun 7.1.26) for 60fps voxel survival field
function normCdf(x) {
  const sign = x < 0 ? -1 : 1;
  const z = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * z);
  const erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z);
  return 0.5 * (1 + sign * erf);
}

/**
 * Evaluates both the deterministic heuristic law-and-economics surface AND
 * the analytical stochastic dispersion at any point in the 8D litigation space.
 */
export function evaluateHyperPoint(baseState, overrides = {}) {
  const pState = {...baseState, ...overrides};
  const j = Math.max(50, pState.j ?? 4000);
  const b = Math.max(0, pState.b ?? 900);
  const a = range(pState.a ?? 0.5, 0, 1);
  const ao = range(pState.ao ?? 0, 0, 1);
  const h = range(pState.h ?? 0.4, 0, 1);
  const ho = range(pState.ho ?? 0.7, 0, 1);
  const t = range(pState.t ?? 0.45, 0.05, 0.95);
  const q = range(pState.q ?? 0.5, 0.02, 0.98);
  const alpha = pState.alpha ?? 0.55;
  const beta = (pState.beta ?? 0.25) * (0.55 + 0.45 * (pState.aiFit ?? 1));
  const gamma = pState.gamma ?? 0.2;
  const discipline = range(pState.discipline ?? (1 - (pState.verify ?? 0) * (1 - (pState.reliability ?? 0.7))), 0, 1);
  const hallucinationPenalty = (1 - discipline) * 0.46;
  const volatility = range(pState.volatility ?? 0.18, 0.04, 0.45);

  // Scale full and limited fees realistically when stakes J vary across 3D axes unless explicitly overridden
  const full = overrides.full !== undefined
    ? overrides.full
    : (overrides.j !== undefined && baseState.autoScaleFees !== false
      ? Math.max(900, Math.round(650 + Math.pow(j, 0.78) * 2.35))
      : (pState.full ?? 2000));
  const limited = overrides.limited !== undefined
    ? overrides.limited
    : Math.min(full * 0.65, Math.max(400, Math.round((pState.limited ?? 1250) * Math.pow(j / Math.max(500, baseState.j || 4000), 0.28))));

  const filingCash = Math.round(65 + Math.min(420, Math.pow(j, 0.34) * 9));
  const diyCash = Math.max(120, filingCash + Math.round(Math.min(900, Math.pow(j, 0.36) * 8)));
  const aiCash = diyCash + 65 + Math.round(discipline * 65);
  const diyTime = Math.round(220 + Math.pow(j, 0.42) * 14);
  const aiTime = Math.round(diyTime * (1 - 0.48 * g(a) + 0.16 * discipline * a));
  const limTime = Math.round(diyTime * 0.46);
  const fullTime = Math.round(90 + Math.pow(j, 0.28) * 8);

  const ownReady = readiness(h, a, gamma, hallucinationPenalty, alpha, beta);
  const diyReady = readiness(h, 0, gamma, 0, alpha, beta);
  const oppReady = readiness(ho, ao, 0.2, 0.02, 0.55, 0.25);
  const limReady = Math.min(1, readiness(Math.max(h, 0.55), a * 0.85, Math.max(0.1, gamma), hallucinationPenalty * 0.15, alpha, beta) + 0.18);
  const fullReady = Math.min(1, readiness(0.86, Math.max(0.35, a * 0.5), 0.2, 0, 0.55, 0.25) + 0.12);

  const mode = pState.mode === 'paper' ? 'difference' : (pState.mode || 'difference');
  const r = pState.r ?? 1.35;
  const outsideVal = pState.role === 'defend' ? -(pState.exposure ?? j) : 0;

  // Rule 11 / procedural strike probability (Magesh et al. 2025; Dahl et al. 2024)
  const strikeFor = (id, rdy) => {
    if (id === 'outside') return 0;
    if (id === 'full') return 0.012;
    if (id === 'limited') return range(0.02 + 0.04 * Math.max(0, t - rdy), 0.015, 0.08);
    if (id === 'ai') {
      const unverifiedGap = a * (1 - discipline) * (1.15 - 0.55 * h);
      return range(0.03 + 0.34 * unverifiedGap + 0.18 * Math.max(0, t - rdy), 0.02, 0.58);
    }
    return range(0.05 + 0.22 * Math.max(0, t - rdy) + 0.06 * (1 - h), 0.03, 0.38);
  };

  const candidates = [
    {id: 'outside', cash: 0, time: 0, readiness: 0, p: 0, strike: 0, value: outsideVal, open: true, gates: []},
    ...[
      ['diy', diyCash, diyTime, diyReady],
      ['ai', aiCash, aiTime, ownReady],
      ['limited', limited, limTime, limReady],
      ['full', full, fullTime, fullReady]
    ].map(([id, cash, time, rdy]) => {
      const pMerits = contestWeight(q, rdy, oppReady, mode, r);
      const strike = strikeFor(id, rdy);
      const pEff = (1 - strike) * pMerits;
      const gross = (pState.role === 'defend' ? pEff - 1 : pEff) * j;
      const riskPen = (pState.risk ?? 0) * pEff * (1 - pEff) * (j * j) / Math.max(20000, j * 4);
      const val = gross - cash - time - riskPen;
      const gates = [];
      if (cash > b + EPS) gates.push('Cash');
      if (rdy + EPS < t) gates.push('Readiness');
      return {id, cash, time, readiness: rdy, p: pEff, pMerits, strike, value: val, open: gates.length === 0, gates};
    })
  ];

  const openRoutes = candidates.filter(c => c.open).sort((x, y) => y.value - x.value);
  const bestRoute = openRoutes[0] || candidates[0];
  const winner = bestRoute.id;

  // Priest-Klein dynamic ZOPA width: AI cuts K_P/K_D while unverified AI widens (q_P - q_D)
  const kp = Math.max(120, (diyCash + diyTime) * (1 - 0.38 * a));
  const kd = Math.max(120, full * 0.42 * (1 - 0.35 * ao));
  const optimismDivergence = (1 - discipline) * 0.22 * a * (1 - 0.5 * h) + (pState.bias ?? 0) * a;
  const zopa = kp + kd - optimismDivergence * j;

  // Analytical stochastic survival probability P(Realized Net > outsideVal)
  let survivalProb = 0;
  let evStd = 0;
  if (winner !== 'outside') {
    const bernoulliStd = Math.sqrt(Math.max(0.01, bestRoute.p * (1 - bestRoute.p))) * j * (0.55 + volatility);
    const costStd = (bestRoute.cash + bestRoute.time) * (0.18 + 0.35 * volatility);
    evStd = Math.hypot(bernoulliStd, costStd);
    const advantage = bestRoute.value - outsideVal;
    survivalProb = range((1 - bestRoute.strike * 0.65) * normCdf(advantage / Math.max(40, evStd)), 0.01, 0.99);
  }

  return {
    winner,
    best: bestRoute,
    routes: candidates,
    ownReady,
    oppReady,
    zopa,
    survivalProb,
    evStd,
    evNormalized: Math.tanh((bestRoute.value - outsideVal) / Math.max(400, j * 0.45))
  };
}

/**
 * Runs a true N-trial Monte Carlo simulation (with both heuristic base and stochastic
 * evidentiary, Rule 11 strike, and pre-trial settlement draws) for a focal point.
 */
export function simulateMonteCarlo(state, {trials = 400, seed = 20261201} = {}) {
  const snap = evaluateHyperPoint(state);
  const rand = seed === 'crypto' && globalThis.crypto?.getRandomValues
    ? () => { const u = new Uint32Array(1); globalThis.crypto.getRandomValues(u); return u[0] / 4294967296; }
    : mulberry32(Number(seed) || 20261201);

  const route = snap.best;
  const j = Math.max(50, state.j ?? 4000);
  const vol = range(state.volatility ?? 0.18, 0.05, 0.45);
  const outsideVal = state.role === 'defend' ? -(state.exposure ?? j) : 0;

  if (route.id === 'outside') {
    return {
      winner: 'outside',
      heuristicEv: outsideVal,
      mean: outsideVal,
      p10: outsideVal,
      p25: outsideVal,
      p50: outsideVal,
      p75: outsideVal,
      p90: outsideVal,
      probBetterThanLumping: 0,
      probStrike: 0,
      probSettle: 0,
      samples: Array.from({length: 48}, () => ({net: outsideVal, zone: 'outside', da: 0, db: 0, dj: 0}))
    };
  }

  const nets = new Float64Array(trials);
  let strikes = 0, settles = 0, wins = 0, better = 0;
  const cloud = [];
  const zopaOpenProb = snap.zopa > 0 ? range(0.42 + 0.34 * Math.tanh(snap.zopa / Math.max(300, j * 0.3)), 0.12, 0.86) : 0.14;

  for (let i = 0; i < trials; i++) {
    // Box-Muller normal shock for evidentiary merit & cost friction
    const u1 = Math.max(1e-7, rand()), u2 = rand();
    const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const z1 = Math.sqrt(-2 * Math.log(u1)) * Math.sin(2 * Math.PI * u2);

    const pDraw = range(route.pMerits + z0 * vol * 0.65, 0.02, 0.98);
    const costShock = Math.max(0.65, 1 + z1 * vol * 0.45);
    const uDisposition = rand();

    let net, zone;
    if (uDisposition < route.strike) {
      // Procedural / Rule 11 strike: lose claim + incur sunk prep & sanction/motion friction
      strikes++;
      zone = 'strike';
      const gross = state.role === 'defend' ? -j : 0;
      net = gross - (route.cash + route.time) * costShock * 1.12;
    } else if (rand() < zopaOpenProb) {
      // Pre-hearing settlement inside noisy ZOPA
      settles++;
      zone = 'settle';
      const share = range(pDraw + (rand() - 0.5) * 0.14, 0.12, 0.88);
      const gross = (state.role === 'defend' ? share - 1 : share) * j;
      net = gross - (route.cash * 0.85 + route.time * 0.72) * costShock;
    } else if (rand() < pDraw) {
      wins++;
      zone = 'win';
      const gross = state.role === 'defend' ? 0 : j;
      net = gross - (route.cash * 1.18 + route.time * 1.15) * costShock;
    } else {
      zone = 'loss';
      const gross = state.role === 'defend' ? -j : 0;
      net = gross - (route.cash * 1.18 + route.time * 1.15) * costShock;
    }

    nets[i] = net;
    if (net > outsideVal) better++;
    if (i < 64) {
      cloud.push({net, zone, da: z0 * vol * 0.35, db: z1 * vol * 0.35, dj: (rand() - 0.5) * vol * 0.5});
    }
  }

  const sorted = Float64Array.from(nets).sort();
  const qAt = p => sorted[Math.min(trials - 1, Math.max(0, Math.floor(p * (trials - 1))))];
  const mean = sorted.reduce((acc, v) => acc + v, 0) / trials;

  return {
    winner: route.id,
    heuristicEv: route.value,
    mean,
    p10: qAt(0.10),
    p25: qAt(0.25),
    p50: qAt(0.50),
    p75: qAt(0.75),
    p90: qAt(0.90),
    probBetterThanLumping: better / trials,
    probStrike: strikes / trials,
    probSettle: settles / trials,
    probTrialWin: wins / trials,
    samples: cloud
  };
}
