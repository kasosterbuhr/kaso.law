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
  outside: {label: 'No filing', short: 'NF', color: '#e6e8ee', ink: '#35435a'},
  diy: {label: 'Unaided DIY', short: 'DIY', color: '#acd4f5', ink: '#153c60'},
  ai: {label: 'AI-assisted route', short: 'AI', color: '#77dcca', ink: '#06433c'},
  limited: {label: 'Limited-scope review', short: 'LR', color: '#f7d780', ink: '#533b08'},
  full: {label: 'Full representation', short: 'FR', color: '#c8b6ed', ink: '#452d72'},
  tie: {label: 'Tied routes', short: '=', color: '#353f51', ink: '#fff'}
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
