import {DEFAULTS, VERSION, RANGES, ROUTES, evaluate, sanitize, readState, writeState, readiness,
  contestWeight, firstThreshold, peak, range, settle, escalationGame} from './surface-model.mjs';
import {routeMap, gapBars, settlementPlot, capabilityPlot, filingBars, keepUpPlot} from './surface-plots.mjs';

const byId = id => document.getElementById(id);
const number = new Intl.NumberFormat('en-US', {maximumFractionDigits: 1});
const dollars = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD', maximumFractionDigits: 0});
const money = value => dollars.format(value);
const score = value => value.toFixed(3);
const pct = value => number.format(value * 100) + '%';
const signed = value => (value > 0 ? '+' : value < 0 ? '−' : '') + score(Math.abs(value));
const params = new URLSearchParams(location.search);
let state = readState(params);
let camera = 'standard', mapBox, raf;
const fields = new Map();
const preset = {
  before: {a: 0},
  invoice: {},
  defend: {role: 'defend', j: 2600, exposure: 2600, a: .5, b: 900, t: .38, q: .45},
  review: {a: 0, b: 1250},
  verification: {a: .84, ao: .64, b: 1450, verify: .9, reliability: .35}
};
const adoptions = {none: [0, 0], claimant: [.5, 0], equal: [.5, .5], firm: [.5, 1]};
const bargains = {
  base: {kp: 800, kd: 600, qp: .5, qd: .5, sp: 0, sd: 0, sj: 4000},
  claim: {kp: 300, kd: 600, qp: .5, qd: .5, sp: 0, sd: 0, sj: 4000},
  both: {kp: 300, kd: 150, qp: .5, qd: .5, sp: 0, sd: 0, sj: 4000},
  diverge: {kp: 300, kd: 150, qp: .55, qd: .4, sp: 0, sd: 0, sj: 4000}
};

function update(patch, replace = false) {
  state = sanitize(replace ? patch : {...state, ...patch});
  schedule();
}
function schedule() {
  if (!raf) raf = requestAnimationFrame(() => {
    raf = 0;
    render();
  });
}
function element(tag, text, className) {
  const result = document.createElement(tag);
  if (text !== undefined) result.textContent = text;
  if (className) result.className = className;
  return result;
}
function addControl(host, key, label, hint, options) {
  const wrap = element('div', undefined, 'control');
  const caption = element('label', label);
  caption.htmlFor = 'input-' + key;
  wrap.append(caption);
  let inputs;
  if (options) {
    const input = element('select');
    input.id = caption.htmlFor;
    for (const [id, name] of options) {
      const option = element('option', name);
      option.value = id;
      input.append(option);
    }
    input.addEventListener('change', () => update({[key]: input.value}));
    wrap.append(input);
    inputs = [input];
  } else {
    const [min, max, step] = RANGES[key];
    const holder = element('div', undefined, 'control-inputs');
    const slider = element('input'), entry = element('input');
    slider.type = 'range';
    entry.type = 'number';
    slider.id = caption.htmlFor;
    entry.setAttribute('aria-label', label + ', exact number');
    for (const input of [slider, entry]) {
      input.min = min;
      input.max = max;
      input.step = step;
      input.addEventListener(input === slider ? 'input' : 'change', () => {
        if (input.value !== '') update({[key]: input.value});
        else input.value = state[key];
      });
      holder.append(input);
    }
    wrap.append(holder);
    inputs = [slider, entry];
  }
  if (hint) wrap.append(element('small', hint));
  byId(host).append(wrap);
  fields.set(key, inputs);
}

addControl('core-controls', 'a', 'Usable AI', '0–1 index for this task');
addControl('core-controls', 'b', 'Available cash ($)');
addControl('core-controls', 'h', 'Pre-existing skill', '0–1 index for this task');
addControl('core-controls', 'role', 'Perspective', null, [['claim','Choosing whether to file'],['defend','Already named as defendant']]);
addControl('case-controls', 't', 'Readiness threshold');
addControl('case-controls', 'j', 'Collectible award or exposure ($)');
addControl('case-controls', 'q', 'Assumed favorable outcome weight', '0–1. In paper mode this is the assumed chance of the favorable outcome.');
addControl('case-controls', 'exposure', 'Expected exposure without a defense ($)', 'Used in the defendant view.');
addControl('case-controls', 'limited', 'Cash for limited review ($)');
addControl('case-controls', 'full', 'Cash for full representation ($)');
addControl('advanced-controls', 'mode', 'How readiness enters case value', null, [['paper','Paper: readiness opens routes'],['ratio','Experiment: relative readiness ratio'],['difference','Experiment: readiness point difference']]);
addControl('advanced-controls', 'gamma', 'Skill × AI interaction (γ)', 'Negative favors lower skill at equal use. Positive favors higher skill.');
addControl('advanced-controls', 'r', 'Contest strength (r)', 'Zero restores the assumed baseline.');
addControl('advanced-controls', 'verify', 'Verification burden');
addControl('advanced-controls', 'reliability', 'Assumed tool reliability');
addControl('opponent-controls', 'ao', 'Opponent’s usable AI');
addControl('opponent-controls', 'ho', 'Opponent’s pre-existing skill');
for (const [key, label] of [['sj','Collectible award in the settlement example ($)'], ['qp','Plaintiff belief about recovery'], ['qd','Defense belief about plaintiff recovery'], ['kp','Plaintiff remaining trial cost ($)'], ['kd','Defense remaining trial cost ($)'], ['sp','Plaintiff settlement cost ($)'], ['sd','Defense settlement cost ($)']]) addControl('settle-controls', key, label);
for (const [key, label] of [['court','Court resource cost ($)'], ['error','Expected error cost ($)'], ['benefit','Enforcement benefit ($)']]) addControl('cost-controls', key, label);
addControl('scale-controls', 'cases', 'Cases sharing the same setup');
addControl('scale-controls', 'fixed', 'Fixed implementation cost ($)');
addControl('game-controls', 'tactic', 'Leverage gained when only one side escalates');
addControl('game-controls', 'escalation', 'Resource cost of escalating');
addControl('behavior-controls', 'bias', 'Added optimism (σ)');
addControl('behavior-controls', 'shortfall', 'Share of time cost overlooked');
addControl('behavior-controls', 'risk', 'Risk penalty weight (λ)');

function routeLabel(id) {
  return id === 'outside' && state.role === 'defend' ? 'No response' : ROUTES[id].label;
}
function describe(route) {
  return route.open ? 'Open' : route.gates.join(' and ') + ' gate';
}
function makeTable(host, title, headers, rows) {
  const table = element('table');
  if (title) table.append(element('caption', title, 'fine'));
  const thead = table.createTHead().insertRow();
  for (const title of headers) {
    const cell = element('th', title);
    cell.scope = 'col';
    thead.append(cell);
  }
  const tbody = table.createTBody();
  for (const row of rows) {
    const tr = tbody.insertRow();
    for (const value of row) tr.insertCell().textContent = value;
  }
  byId(host).replaceChildren(table);
}
function metricList(id, values) {
  byId(id).replaceChildren(...values.map(([label, value]) => {
    const wrapper = element('div', undefined, 'metric');
    wrapper.append(element('span', label), element('strong', value));
    return wrapper;
  }));
}

function render() {
  for (const [key, inputs] of fields) {
    for (const input of inputs) if (input.value !== String(state[key])) input.value = state[key];
  }
  const result = evaluate(state);
  renderDecision(result);
  renderCompetition(result);
  renderBargaining();
  if (byId('stakeholders').open) renderStakeholders(result);
  if (byId('math').open) renderMath(result);
  if (byId('evidence').open) filingBars(byId('filing-trend'));
  for (const button of document.querySelectorAll('[data-preset], [data-adopt], [data-settle], [data-camera]')) {
    const {preset: scene, adopt, settle: bargain, camera: view} = button.dataset;
    let selected;
    if (scene) selected = ['a','b','j','role','t','verify','ao'].every(k => state[k] === (preset[scene][k] ?? DEFAULTS[k]));
    else if (adopt) selected = state.a === adoptions[adopt][0] && state.ao === adoptions[adopt][1];
    else if (bargain) selected = Object.entries(bargains[bargain]).every(([key, val]) => state[key] === val);
    else selected = view === camera;
    button.setAttribute('aria-pressed', String(selected));
  }
}

function renderDecision(result) {
  const {best, winner, margin, rows, penalty} = result;
  const ai = rows.find(row => row.id === 'ai');
  const labels = best.map(row => routeLabel(row.id)).join(' and ');
  const badge = byId('winner-badge');
  badge.textContent = winner === 'outside' && state.role === 'defend' ? 'NR' : ROUTES[winner].short;
  badge.style.background = ROUTES[winner].color;
  badge.style.color = ROUTES[winner].ink;
  byId('winner').textContent = best.length > 1 ? 'Tie: ' + labels : labels;
  byId('best-value').textContent = money(best[0].value);
  byId('winner-note').textContent = (ai.open ? 'The AI-assisted route clears both gates.' : 'AI-assisted route blocked by: ' + ai.gates.join(' and ').toLowerCase() + '.') +
    (margin > 0 ? ' Lead over the next open route: ' + money(margin) + '.' : '');
  const max = Math.max(3000, Math.ceil(state.b / 1000) * 1000);
  const plot = routeMap(byId('route-map'), state, {sensitivity: byId('sensitivity').checked, max});
  if (plot) {
    mapBox = plot.box;
    const legend = [...plot.seen].map(id => {
      const entry = element('li');
      const swatch = element('i', ROUTES[id].short);
      swatch.style.background = ROUTES[id].color;
      swatch.style.color = ROUTES[id].ink;
      entry.append(swatch, routeLabel(id));
      return entry;
    });
    byId('route-legend').replaceChildren(...legend);
  }
  const threshold = firstThreshold(state.h, state.t, state.gamma, penalty);
  const gate = threshold === null ? 'At this skill level, AI alone cannot reach the readiness threshold.' :
    threshold === 0 ? 'The readiness threshold is met without AI.' :
    'The AI route first clears readiness at ' + threshold.toFixed(4) + ' usable assistance.';
  byId('map-summary').textContent = 'Selected: AI ' + score(state.a) + ' and ' + money(state.b) + ' cash. ' + labels + '. ' + gate +
    ' Dashed lines mark changes in availability. Solid lines mark changes in rank. Map edges are sampled.';
  const body = byId('route-table').tBodies[0];
  body.replaceChildren(...rows.map(row => {
    const tr = element('tr');
    if (!row.open) tr.className = 'blocked';
    if (best.includes(row)) tr.className = 'winning';
    for (const value of [routeLabel(row.id), money(row.cash) + ' / ' + money(row.time),
      row.readiness === null ? '—' : score(row.readiness), money(row.value), describe(row)]) tr.append(element('td', value));
    return tr;
  }));
  if (byId('map-table').parentElement.open) {
    const samples = [0, .25, .5, .75, 1];
    makeTable('map-table', 'Sampled routes at five levels of usable AI', ['Cash', ...samples.map(String)],
      [...new Set([0, 700, state.b, 1250, max])].sort((a,b) => a-b).map(b =>
        [money(b), ...samples.map(a => evaluate({...state,a,b}).best.map(row => routeLabel(row.id)).join(' / '))]));
  }
}
function renderCompetition({own, other}) {
  const oldOwn = readiness(state.h, 0, state.gamma), oldOpp = readiness(state.ho, 0, state.gamma);
  gapBars(byId('gap-bars'), [['You before',oldOwn],['You now',own],['Other before',oldOpp],['Other now',other]]);
  byId('gap-note').textContent = 'Modeled litigant: ' + score(oldOwn) + ' → ' + score(own) + '. Opponent: ' + score(oldOpp) + ' → ' + score(other) + '.';
  const contested = mode => pct(contestWeight(state.q, oldOwn, oldOpp, mode, state.r)) + ' → ' + pct(contestWeight(state.q, own, other, mode, state.r));
  const ratio = (a,b) => b > 0 ? (a / b).toFixed(2) + '×' : 'undefined';
  metricList('gap-metrics', [['Your lead in points', signed(oldOwn-oldOpp) + ' → ' + signed(own-other)],
    ['Opponent / your readiness', ratio(oldOpp,oldOwn) + ' → ' + ratio(other,own)], ['Ratio contest weight', contested('ratio')], ['Difference contest weight', contested('difference')]]);
  const selected = byId('gap-mode').value;
  const baseline = contestWeight(state.q,oldOwn,oldOpp,selected,state.r);
  const now = contestWeight(state.q,own,other,selected,state.r);
  keepUpPlot(byId('keep-up'),state,selected,baseline);
  byId('keep-up-note').textContent = 'Under this contest assumption, the selected pairing moves the individual from ' +
    pct(baseline) + ' to ' + pct(now) + '. The dashed diagonal gives both sides the same usable AI.';
}
function renderBargaining() {
  const result = settle(state);
  const {gap, floor, ceiling, midpoint} = result;
  byId('settlement-result').textContent = gap === 0 ? 'One mutually acceptable price' : gap > 0 ? money(gap) + ' of settlement room' : money(-gap) + ' short of agreement';
  byId('settlement-note').textContent = 'At an assumed award of ' + money(state.sj) + ', the claimant’s minimum is ' +
    money(floor) + ' and the defense’s maximum is ' + money(ceiling) + '.' +
    (midpoint === null ? '' : ' The midpoint is ' + money(midpoint) + '.');
  settlementPlot(byId('settlement-plot'), result);
}
function renderStakeholders(result) {
  const contested = result.rows.find(row => row.open && row.id !== 'outside' && result.best.includes(row))
    ?? result.rows.find(row => row.id === 'ai');
  const party = contested.cash + contested.time;
  const system = party + state.kd + state.court + state.error;
  metricList('cost-ledger', [['Individual: ' + routeLabel(contested.id),money(party)],['Opposing resources (assumed)',money(state.kd)],
    ['Court resources (assumed)',money(state.court)],['Expected error cost (assumed)',money(state.error)],
    ['Sum of assumed costs',money(system)],['Cost minus enforcement benefit',money(system - state.benefit)]]);
  byId('scale-note').textContent = money(state.fixed) + ' divided across ' + number.format(state.cases) + ' cases is ' +
    money(state.fixed / state.cases) + ' of fixed cost per case, before review or other variable costs.';
  const cells = escalationGame(state.tactic,state.escalation).map(cell =>
    '(' + cell.payoff.map(n => number.format(n)).join(', ') + ')' + (cell.equilibrium ? ' · equilibrium' : ''));
  makeTable('game-table', '', ['Your move','Opponent keeps','Opponent escalates'],
    [['Keep',cells[0],cells[1]],['Escalate',cells[2],cells[3]]]);
}
function renderMath(result) {
  capabilityPlot(byId('capability-plot'), state, camera);
  const optimum = peak(state.h, state.gamma, result.penalty);
  byId('capability-note').textContent = 'At skill ' + score(state.h) + ', readiness peaks at AI ' + score(optimum) +
    ' under these assumptions. The highlighted dots show the two parties’ settings.';
  makeTable('capability-table', 'Readiness at the selected skill levels', ['Usable AI','Modeled litigant','Opponent'],
    [0,.25,.5,.75,1].map(a => [a, score(readiness(state.h,a,state.gamma,result.penalty)), score(readiness(state.ho,a,state.gamma,result.penalty))]));
  const [outside, ...options] = result.rows;
  const switches = options.filter(row => row.open && row.perceived > outside.value && row.value < outside.value);
  byId('behavior-note').textContent = switches.length ?
    'Looks better than the fallback using the perceived assumptions, but ranks lower in the main calculation: ' + switches.map(row => routeLabel(row.id)).join(', ') + '.' :
    'At this point, no open contested option crosses that boundary.';
}

function shareUrl() {
  const url = new URL(location.href);
  url.search = writeState(state).toString();
  url.hash = '';
  return url.href;
}
byId('copy').addEventListener('click', async () => {
  const link = shareUrl();
  try {
    await navigator.clipboard.writeText(link);
    byId('share-status').textContent = 'Link copied';
  } catch {
    const output = byId('share-status');
    const input = element('input');
    input.value = link;
    input.readOnly = true;
    input.setAttribute('aria-label', 'Scenario link to copy');
    output.replaceChildren(input);
    input.select();
  }
});
byId('reset').addEventListener('click', () => {
  update({}, true);
  byId('sensitivity').checked = false;
  byId('gap-mode').value = 'ratio';
  camera = 'standard';
  byId('share-status').textContent = '';
  history.replaceState({}, '', location.pathname + location.hash);
});
byId('download').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify({version: VERSION, assumptions: state}, null, 2)], {type: 'application/json'});
  const link = element('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'kaso-decision-surface-v' + VERSION + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});
for (const button of document.querySelectorAll('[data-preset], [data-adopt], [data-settle], [data-camera]')) {
  button.addEventListener('click', () => {
    const {preset: scene, adopt, settle: bargain, camera: view} = button.dataset;
    if (scene) update(preset[scene], true);
    else if (adopt) update({a: adoptions[adopt][0], ao: adoptions[adopt][1]});
    else if (bargain) update(bargains[bargain]);
    else {camera = view; schedule();}
  });
}
const map = byId('route-map');
map.addEventListener('click', event => {
  if (!mapBox) return;
  const rect = map.getBoundingClientRect();
  const a = (event.clientX - rect.x - mapBox.x) / mapBox.width;
  const cash = 1 - (event.clientY - rect.y - mapBox.y) / mapBox.height;
  if (a >= 0 && a <= 1 && cash >= 0 && cash <= 1) update({a: Math.round(a * 100) / 100, b: Math.round(cash * mapBox.max)});
});
map.addEventListener('keydown', event => {
  const moves = {ArrowLeft: [-.01,0], ArrowRight: [.01,0], ArrowDown: [0,-50], ArrowUp: [0,50]};
  const move = moves[event.key];
  if (!move) return;
  event.preventDefault();
  update({a: Math.round((state.a + move[0]) * 100) / 100, b: state.b + move[1]});
});
function openAnchor() {
  const target = byId(location.hash.slice(1));
  if (target?.tagName === 'DETAILS') target.open = true;
}
window.addEventListener('hashchange', openAnchor);
openAnchor();
for (const detail of document.querySelectorAll('details')) detail.addEventListener('toggle', schedule);
byId('sensitivity').addEventListener('change', schedule);
byId('gap-mode').addEventListener('change', schedule);
new ResizeObserver(schedule).observe(map);
schedule();
