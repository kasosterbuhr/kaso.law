import {
  DEFAULTS, VERSION, RANGES, ROUTES, VOLUME_AXES, COLOR_MODES,
  evaluate, sanitize, readState, writeState, readiness,
  contestWeight, firstThreshold, peak, range, settle, escalationGame, axisToUnit
} from './surface-model.mjs';
import {routeMap, gapBars, settlementPlot, capabilityPlot, filingBars, keepUpPlot} from './surface-plots.mjs';
import {createVolumeViewer} from './volume-3d.mjs';
import {CASES_120, CASE_TIERS, FEATURED_CASE_IDS, getCaseById, getCasesByTier} from '../assets/js/case-corpus.mjs';

const byId = id => document.getElementById(id);
const number = new Intl.NumberFormat('en-US', {maximumFractionDigits: 1});
const dollars = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD', maximumFractionDigits: 0});
const money = value => (value < 0 ? '−' : '') + dollars.format(Math.abs(value));
const score = value => value.toFixed(3);
const pct = value => number.format(value * 100) + '%';
const signed = value => (value > 0 ? '+' : value < 0 ? '−' : '') + score(Math.abs(value));

const params = new URLSearchParams(location.search);
let state = readState(params);
let activeCase = getCaseById(params.get('case') || 26);
let extraState = {
  discipline: 0.80,
  volatility: activeCase.volatility ?? 0.18,
  aiFit: activeCase.aiFit ?? 0.90,
  autoScaleFees: true
};

let camera = 'standard';
let capAngles = null; // Free-orbit {yaw, pitch} when user drags #capability-plot
let mapBox, raf;
const fields = new Map();

// Sandbox acknowledgment sync
const sandboxAck = byId('surface-sandbox-ack');
const sandboxGate = byId('surface-sandbox-gate');
const sandboxShell = byId('surface-interactive-shell');
if (sandboxAck && sandboxShell) {
  const syncSurfaceGate = () => {
    const ok = window.kasoCompliance ? window.kasoCompliance.isSandboxAcknowledged() || sandboxAck.checked : sandboxAck.checked;
    sandboxAck.checked = ok;
    sandboxShell.classList.toggle('is-locked', !ok);
    if (sandboxGate) sandboxGate.classList.toggle('is-acknowledged', ok);
    schedule();
  };
  sandboxAck.addEventListener('change', syncSurfaceGate);
  syncSurfaceGate();
}

const preset = {
  invoice: {},
  before: {a: 0},
  fenceline: {role: 'claim', j: 650, b: 650, a: .5, h: .38, t: .44, q: .58, limited: 550, full: 1800},
  partition: {role: 'claim', j: 6000, b: 800, a: .6, h: .35, t: .42, q: .35, limited: 1200, full: 4500},
  defend: {role: 'defend', j: 2600, exposure: 2600, full: 7500, a: .5, b: 900, t: .38, q: .45},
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

const CUBE_PRESETS = {
  access:        {xAxis: 'a', yAxis: 'b',  zAxis: 'j',          colorMode: 'regime',   cutAxis: 'z', autoScaleFees: true},
  armsrace:      {xAxis: 'a', yAxis: 'ao', zAxis: 'h',          colorMode: 'survival', cutAxis: 'z', autoScaleFees: false},
  squeeze:       {xAxis: 'full', yAxis: 'b', zAxis: 't',        colorMode: 'regime',   cutAxis: 'y', autoScaleFees: false},
  hallucination: {xAxis: 'a', yAxis: 'discipline', zAxis: 'h',  colorMode: 'ev',       cutAxis: 'z', autoScaleFees: false}
};

function element(tag, text, className) {
  const result = document.createElement(tag);
  if (text !== undefined) result.textContent = text;
  if (className) result.className = className;
  return result;
}

function registerField(key, inputs) {
  const existing = fields.get(key) || [];
  fields.set(key, existing.concat(inputs));
}

function fmtMathHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\b(H_O|A_O|q_P|q_D|K_P|K_D|C_C|C_O|A\*)\b/g, m => {
      if (m === 'A*') return '<var class="m">A<sup>*</sup></var>';
      const [base, sub] = m.split('_');
      return `<var class="m">${base}<sub>${sub}</sub></var>`;
    })
    .replace(/\(([HABJTqκσλrαβγ])\)/g, '(<var class="m">$1</var>)')
    .replace(/([HABJTαβγ])\s*=\s*/g, '<var class="m">$1</var> = ');
}

function addControl(host, key, label, hint, options) {
  const hostEl = byId(host);
  if (!hostEl) return;
  const wrap = element('div', undefined, 'control');
  const caption = document.createElement('label');
  caption.innerHTML = fmtMathHtml(label);
  const uid = host + '-input-' + key;
  caption.htmlFor = uid;
  wrap.append(caption);
  let inputs;
  if (options) {
    const input = element('select');
    input.id = uid;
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
    slider.id = uid;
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
  hostEl.append(wrap);
  registerField(key, inputs);
}

// Populate controls for Sections 01–06 (surface-morphing parameters first!)
addControl('cap-controls', 'gamma', 'Skill × AI interaction (γ)', '−0.20 substitution · 0 neutral · +0.20 complementarity');
addControl('cap-controls', 'beta', 'AI substitution lift (β)', 'Default 0.25');
addControl('cap-controls', 'alpha', 'Skill weight (α)', 'Default 0.55');
addControl('cap-controls', 't', 'Readiness threshold (T)', 'Default 0.45');
addControl('cap-controls', 'h', 'Baseline skill (H)', '0–1 index (claimant default 0.40)');
addControl('cap-controls', 'a', 'Usable AI (A)', '0–1 index (default 0.50)');

addControl('core-controls', 'j', 'Modeled stakes (J) $');
addControl('core-controls', 'full', 'Full counsel retainer ($)');
addControl('core-controls', 'limited', 'Rule 115A review fee ($)');
addControl('core-controls', 't', 'Readiness threshold (T)');
addControl('core-controls', 'h', 'Baseline skill (H)', '0–1 index for modeled task');
addControl('core-controls', 'a', 'Usable AI (A)', '0–1 index for modeled task');
addControl('core-controls', 'b', 'Available liquid cash (B) $');
addControl('core-controls', 'role', 'Modeled posture', null, [['claim','Prospective claimant'],['defend','Involuntary respondent / defendant']]);

addControl('case-controls', 'q', 'Assumed collection belief (q)', '0–1 illustrative parameter.');
addControl('case-controls', 'exposure', 'Default exposure without response ($)', 'Used in respondent posture.');
addControl('advanced-controls', 'mode', 'How readiness enters modeled value', null, [['paper','Paper: readiness opens routes'],['ratio','Experiment: relative readiness ratio'],['difference','Experiment: readiness point difference']]);
addControl('advanced-controls', 'r', 'Contest strength (r)', 'Zero restores baseline q.');
addControl('advanced-controls', 'verify', 'Verification friction weight (κ)');
addControl('advanced-controls', 'reliability', 'Assumed tool reliability');

addControl('opponent-controls', 'ao', 'Opponent usable AI (A_O)');
addControl('opponent-controls', 'ho', 'Opponent baseline skill (H_O)');

for (const [key, label] of [
  ['sj','Modeled claim stakes (J) $'],
  ['qp','Claimant belief (q_P)'],
  ['qd','Defense belief (q_D)'],
  ['kp','Claimant remaining trial cost (K_P) $'],
  ['kd','Defense remaining trial cost (K_D) $'],
  ['sp','Claimant separate settlement cost ($)'],
  ['sd','Defense separate settlement cost ($)']
]) addControl('settle-controls', key, label);

for (const [key, label] of [['court','Court administrative cost ($)'], ['error','Expected error cost ($)'], ['benefit','Public deterrence benefit ($)']]) addControl('cost-controls', key, label);
addControl('scale-controls', 'cases', 'Cases sharing fixed setup');
addControl('scale-controls', 'fixed', 'Fixed AI integration cost ($)');
addControl('game-controls', 'tactic', 'Leverage gained from unilateral escalation');
addControl('game-controls', 'escalation', 'Resource cost of escalating');
addControl('behavior-controls', 'bias', 'Added optimism (σ)');
addControl('behavior-controls', 'shortfall', 'Share of personal time overlooked');
addControl('behavior-controls', 'risk', 'Risk-aversion weight (λ)');

/* ==========================================================================
   INITIALIZE 3D VOLUMETRIC VIEWER & 120-CASE CORPUS CONTROLS
   ========================================================================== */
function fullHyperState() {
  return {
    ...state,
    ...extraState,
    // Keep opponent AI responsive inside the 3D volumetric field even on default page load
    mode: state.mode === 'paper' ? 'ratio' : state.mode,
    r: state.r > 0 ? state.r : 0.45,
    // Keep j / full / exposure un-clamped when high-tier cases (>100k) are loaded
    j: activeCase && state.j === Math.min(100000, activeCase.stakes) ? activeCase.stakes : state.j,
    full: activeCase && state.full === Math.min(25000, activeCase.lawyer) ? activeCase.lawyer : state.full
  };
}

const xSel = byId('vol-x-axis'), ySel = byId('vol-y-axis'), zSel = byId('vol-z-axis');
for (const sel of [xSel, ySel, zSel]) {
  for (const ax of Object.values(VOLUME_AXES)) {
    const opt = element('option', ax.label);
    opt.value = ax.id;
    sel.append(opt);
  }
}
xSel.value = 'a';
ySel.value = 'b';
zSel.value = 'j';

const colorSel = byId('vol-color-mode');
for (const cm of Object.values(COLOR_MODES)) {
  const opt = element('option', cm.label);
  opt.value = cm.id;
  colorSel.append(opt);
}
colorSel.value = 'regime';

let activeTier = 'all';
function populateCaseDropdown() {
  const list = getCasesByTier(activeTier);
  const sel = byId('vol-case-select');
  sel.replaceChildren();
  for (const c of list) {
    const opt = element('option', `${c.code} · [${CASE_TIERS[c.tier].short.split('·')[1].trim()}] ${c.title} — ${money(c.stakes)}`);
    opt.value = String(c.id);
    sel.append(opt);
  }
  if (list.some(c => c.id === activeCase.id)) {
    sel.value = String(activeCase.id);
  } else if (list.length) {
    sel.value = String(list[0].id);
  }
}

function renderFeaturedChips() {
  const wrap = byId('vol-featured-chips');
  wrap.replaceChildren();
  for (const id of FEATURED_CASE_IDS) {
    const c = getCaseById(id);
    const btn = element('button', `${c.code} ${c.title.split('(')[0].trim().slice(0, 24)}`, 'chip-btn');
    btn.type = 'button';
    btn.classList.toggle('active', c.id === activeCase.id);
    btn.addEventListener('click', () => loadCorpusCase(c));
    wrap.append(btn);
  }
}

function renderDossier(c) {
  const tierInfo = CASE_TIERS[c.tier] || CASE_TIERS.small_claims;
  byId('dos-code').textContent = c.code;
  byId('dos-tier').textContent = tierInfo.short.toUpperCase();
  byId('dos-tier').style.borderColor = tierInfo.color;
  byId('dos-tier').style.color = tierInfo.color;
  byId('dos-docket').textContent = `${c.docket} · ${c.side === 'claim' ? 'CLAIMANT' : 'RESPONDENT'}`;
  byId('dos-title').textContent = c.title;
  byId('dos-desc').textContent = c.description;
  byId('dos-stats').textContent = `Stakes ${money(c.stakes)} · Counsel ${money(c.lawyer)} · 115A ${money(c.limited)} · Base q ${(c.base * 100).toFixed(0)}% · Gate T ${c.threshold.toFixed(2)}`;
  byId('dos-play-link').href = `./play.html?case=${c.id}`;
  byId('dos-tree-link').href = `./explorer.html?case=${c.id}`;
  renderFeaturedChips();
}

const viewer = createVolumeViewer({
  glCanvas: byId('vol-gl'),
  hudCanvas: byId('vol-hud'),
  sliceCanvas: byId('vol-slice'),
  cases: CASES_120,
  onSelectCase(c) {
    loadCorpusCase(c);
  },
  onHoverCase(c) {
    byId('vol-hover-readout').textContent = c
      ? `PIN ${c.code} · ${c.title.toUpperCase()} (${money(c.stakes)} STAKES — CLICK TO LOAD)`
      : 'DRAG TO ORBIT · PINCH / CTRL+SCROLL TO ZOOM · TAP ANY 3D PIN';
  },
  onProbeChange(patch) {
    const sPatch = {};
    for (const [k, v] of Object.entries(patch)) {
      if (k === 'discipline') {
        extraState.discipline = range(v, 0, 1);
        byId('vol-discipline').value = extraState.discipline.toFixed(2);
        byId('vol-discipline-out').textContent = Math.round(extraState.discipline * 100) + '%';
      } else if (k in DEFAULTS) {
        sPatch[k] = v;
      }
    }
    if (Object.keys(sPatch).length) state = sanitize({...state, ...sPatch});
    schedule();
  }
});

function loadCorpusCase(c) {
  activeCase = c;
  extraState.volatility = c.volatility ?? 0.18;
  extraState.aiFit = c.aiFit ?? 0.85;
  byId('vol-volatility').value = extraState.volatility.toFixed(2);
  byId('vol-volatility-out').textContent = extraState.volatility.toFixed(2);

  state = sanitize({
    ...state,
    role: c.side,
    j: Math.min(RANGES.j[1], c.stakes),
    sj: Math.min(RANGES.sj[1], c.stakes),
    exposure: Math.min(RANGES.exposure[1], c.stakes),
    full: Math.min(RANGES.full[1], c.lawyer),
    limited: Math.min(RANGES.limited[1], c.limited),
    b: Math.min(RANGES.b[1], c.defaultCash),
    h: c.skill,
    ho: c.oppSkill,
    ao: c.oppAi,
    t: c.threshold,
    q: c.base
  });
  if ([...byId('vol-case-select').options].some(o => Number(o.value) === c.id)) {
    byId('vol-case-select').value = String(c.id);
  }
  renderDossier(c);
  schedule();
}

function renderVolumeTelemetry(stats) {
  if (!stats) return;
  const {regimeCounts, totalVoxels, mc} = stats;
  const bar = byId('vol-regime-bar');
  const leg = byId('vol-regime-legend');
  bar.replaceChildren();
  leg.replaceChildren();

  for (const id of ['outside', 'diy', 'ai', 'limited', 'full']) {
    const count = regimeCounts[id] || 0;
    const share = count / Math.max(1, totalVoxels);
    if (share > 0.002) {
      const seg = element('div');
      seg.style.width = (share * 100).toFixed(2) + '%';
      seg.style.background = ROUTES[id].color;
      seg.title = `${ROUTES[id].label}: ${(share * 100).toFixed(1)}% of 3D volume`;
      bar.append(seg);
    }
    const item = element('span');
    const dot = element('i');
    dot.style.background = ROUTES[id].color;
    item.append(dot, `${ROUTES[id].short}: ${(share * 100).toFixed(0)}%`);
    leg.append(item);
  }

  if (mc) {
    const rMeta = ROUTES[mc.winner] || ROUTES.outside;
    const routeEl = byId('mc-route-name');
    routeEl.textContent = rMeta.label;
    routeEl.style.color = mc.winner === 'outside' ? '#a1a7b3' : rMeta.color;

    const evEl = byId('mc-heur-ev');
    evEl.textContent = money(mc.heuristicEv);
    evEl.style.color = mc.heuristicEv >= 0 ? '#10b981' : '#ff5c38';

    const cells = [
      ['MC Median (P50)', money(mc.p50)],
      ['P10 → P90 Band', `${money(mc.p10)} / ${money(mc.p90)}`],
      ['P(Beat No-Filing)', pct(mc.probBetterThanLumping)],
      ['Rule 11 Strike Risk', pct(mc.probStrike)],
      ['Pre-Trial ZOPA Deal', pct(mc.probSettle)],
      ['Case Volatility (σ)', extraState.volatility.toFixed(2)]
    ];
    byId('mc-metrics').replaceChildren(...cells.map(([k, v]) => {
      const d = element('div', undefined, 'mc-cell');
      d.append(element('span', k), element('strong', v));
      return d;
    }));
  }
}

// Wire Volume UI Controls
byId('vol-tier-pills').querySelectorAll('button').forEach(btn => {
  btn.addEventListener('click', () => {
    activeTier = btn.dataset.tier;
    byId('vol-tier-pills').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    populateCaseDropdown();
    const stats = viewer.setConfig({tierFilter: activeTier}, {rebake: false});
    renderVolumeTelemetry(stats);
  });
});

byId('vol-case-select').addEventListener('change', e => {
  loadCorpusCase(getCaseById(e.target.value));
});

document.querySelectorAll('[data-cubepreset]').forEach(btn => {
  btn.addEventListener('click', () => {
    const cfg = CUBE_PRESETS[btn.dataset.cubepreset];
    if (!cfg) return;
    document.querySelectorAll('[data-cubepreset]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    xSel.value = cfg.xAxis;
    ySel.value = cfg.yAxis;
    zSel.value = cfg.zAxis;
    colorSel.value = cfg.colorMode;
    extraState.autoScaleFees = cfg.autoScaleFees;
    document.querySelectorAll('[data-cutaxis]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cutaxis === cfg.cutAxis)));
    const stats = viewer.setConfig({
      xAxis: cfg.xAxis,
      yAxis: cfg.yAxis,
      zAxis: cfg.zAxis,
      colorMode: cfg.colorMode,
      cutAxis: cfg.cutAxis,
      baseState: fullHyperState()
    }, {rebake: true});
    renderVolumeTelemetry(stats);
  });
});

for (const [sel, key] of [[xSel, 'xAxis'], [ySel, 'yAxis'], [zSel, 'zAxis'], [colorSel, 'colorMode']]) {
  sel.addEventListener('change', () => {
    document.querySelectorAll('[data-cubepreset]').forEach(b => b.setAttribute('aria-pressed', 'false'));
    const stats = viewer.setConfig({[key]: sel.value, baseState: fullHyperState()}, {rebake: true});
    renderVolumeTelemetry(stats);
  });
}

function bindCutPair(axis, minId, maxId, outId) {
  const minEl = byId(minId), maxEl = byId(maxId), outEl = byId(outId);
  const sync = () => {
    let lo = Number(minEl.value), hi = Number(maxEl.value);
    if (lo > hi - 0.06) {
      if (document.activeElement === minEl) { lo = hi - 0.06; minEl.value = lo.toFixed(2); }
      else { hi = lo + 0.06; maxEl.value = hi.toFixed(2); }
    }
    outEl.textContent = `${Math.round(lo * 100)}% – ${Math.round(hi * 100)}%`;
    const key = axis === 'x' ? 'cutX' : axis === 'y' ? 'cutY' : 'cutZ';
    document.querySelectorAll('[data-cutaxis]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cutaxis === axis)));
    viewer.setConfig({[key]: [lo, hi], cutAxis: axis}, {rebake: false});
  };
  minEl.addEventListener('input', sync);
  maxEl.addEventListener('input', sync);
}
bindCutPair('x', 'cut-x-min', 'cut-x-max', 'cut-x-out');
bindCutPair('y', 'cut-y-min', 'cut-y-max', 'cut-y-out');
bindCutPair('z', 'cut-z-min', 'cut-z-max', 'cut-z-out');

document.querySelectorAll('[data-cutaxis]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-cutaxis]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    viewer.setConfig({cutAxis: btn.dataset.cutaxis}, {rebake: false});
  });
});

function setCutInputs(cx, cy, cz) {
  byId('cut-x-min').value = cx[0]; byId('cut-x-max').value = cx[1];
  byId('cut-y-min').value = cy[0]; byId('cut-y-max').value = cy[1];
  byId('cut-z-min').value = cz[0]; byId('cut-z-max').value = cz[1];
  byId('cut-x-out').textContent = `${Math.round(cx[0]*100)}% – ${Math.round(cx[1]*100)}%`;
  byId('cut-y-out').textContent = `${Math.round(cy[0]*100)}% – ${Math.round(cy[1]*100)}%`;
  byId('cut-z-out').textContent = `${Math.round(cz[0]*100)}% – ${Math.round(cz[1]*100)}%`;
}

byId('vol-reset-cuts').addEventListener('click', () => {
  setCutInputs([0, 1], [0, 1], [0, 1]);
  viewer.setConfig({cutX: [0, 1], cutY: [0, 1], cutZ: [0, 1]}, {rebake: false});
});

byId('vol-slice-half').addEventListener('click', () => {
  const ax = viewer.getConfig().cutAxis || 'y';
  const cx = ax === 'x' ? [0.5, 1] : [0, 1];
  const cy = ax === 'y' ? [0.45, 1] : [0, 1];
  const cz = ax === 'z' ? [0, 0.52] : [0, 1];
  setCutInputs(cx, cy, cz);
  viewer.setConfig({cutX: cx, cutY: cy, cutZ: cz}, {rebake: false});
});

byId('vol-slice-focal').addEventListener('click', () => {
  const cfg = viewer.getConfig();
  const s = fullHyperState();
  const uy = range(axisToUnit(cfg.yAxis, s[cfg.yAxis] ?? 900), 0.08, 0.92);
  const uz = range(axisToUnit(cfg.zAxis, s[cfg.zAxis] ?? 4000), 0.08, 0.92);
  setCutInputs([0, 1], [uy, 1], [0, uz]);
  viewer.setConfig({cutX: [0, 1], cutY: [uy, 1], cutZ: [0, uz], cutAxis: 'y'}, {rebake: false});
});

byId('vol-density').addEventListener('input', e => {
  const d = Number(e.target.value);
  byId('vol-density-out').textContent = Math.round(d * 100) + '%';
  viewer.setConfig({density: d}, {rebake: false});
});

byId('vol-discipline').addEventListener('input', e => {
  extraState.discipline = Number(e.target.value);
  byId('vol-discipline-out').textContent = Math.round(extraState.discipline * 100) + '%';
  state = sanitize({...state, verify: Number(((1 - extraState.discipline) * 1.2).toFixed(2))});
  schedule();
});

byId('vol-volatility').addEventListener('input', e => {
  extraState.volatility = Number(e.target.value);
  byId('vol-volatility-out').textContent = extraState.volatility.toFixed(2);
  schedule();
});

byId('vol-carve-nf').addEventListener('change', e => {
  const stats = viewer.setConfig({carveNonStarters: e.target.checked}, {rebake: true});
  renderVolumeTelemetry(stats);
});
byId('vol-show-pins').addEventListener('change', e => viewer.setConfig({showPins: e.target.checked}, {rebake: false}));
byId('vol-show-cloud').addEventListener('change', e => viewer.setConfig({showCloud: e.target.checked}, {rebake: false}));

// Live Section 00 parameter shocks that visibly morph the 3D field in real time
byId('vol-param-ao').addEventListener('input', e => {
  const ao = Number(e.target.value);
  update({
    ao,
    mode: state.mode === 'paper' ? 'ratio' : state.mode,
    r: state.r > 0 ? state.r : 0.45
  });
});
byId('vol-param-full').addEventListener('input', e => {
  extraState.autoScaleFees = false;
  update({full: Number(e.target.value)});
});
byId('vol-param-h').addEventListener('input', e => update({h: Number(e.target.value)}));
byId('vol-param-t').addEventListener('input', e => update({t: Number(e.target.value)}));
byId('vol-param-gamma').addEventListener('input', e => update({gamma: Number(e.target.value)}));

document.querySelectorAll('[data-volcam]').forEach(btn => {
  btn.addEventListener('click', () => viewer.setCameraPreset(btn.dataset.volcam));
});
byId('vol-spin-btn').addEventListener('click', () => {
  const next = !viewer.getConfig().autoSpin;
  byId('vol-spin-btn').setAttribute('aria-pressed', String(next));
  viewer.setConfig({autoSpin: next}, {rebake: false});
});
byId('vol-zoom-in').addEventListener('click', () => viewer.zoomBy(0.86));
byId('vol-zoom-out').addEventListener('click', () => viewer.zoomBy(1.16));
byId('vol-reroll-mc').addEventListener('click', () => {
  const mc = viewer.rerollStochastic();
  renderVolumeTelemetry({...viewer.setConfig({}, {rebake: false}), mc});
});

// Click-and-drag 3D orbit on Section 01 Capability Surface (#capability-plot)
const capCanvas = byId('capability-plot');
let capDrag = null;
capCanvas.style.cursor = 'grab';
capCanvas.addEventListener('pointerdown', e => {
  capCanvas.setPointerCapture(e.pointerId);
  const start = capAngles || {yaw: -0.68, pitch: 0.52};
  capDrag = {x: e.clientX, y: e.clientY, yaw: start.yaw, pitch: start.pitch};
  capCanvas.style.cursor = 'grabbing';
});
capCanvas.addEventListener('pointermove', e => {
  if (!capDrag) return;
  capAngles = {
    yaw: capDrag.yaw + (e.clientX - capDrag.x) * 0.009,
    pitch: range(capDrag.pitch + (e.clientY - capDrag.y) * 0.008, 0.08, 1.38)
  };
  schedule();
});
const endCapDrag = () => { capDrag = null; capCanvas.style.cursor = 'grab'; };
capCanvas.addEventListener('pointerup', endCapDrag);
capCanvas.addEventListener('pointercancel', endCapDrag);

/* ==========================================================================
   CORE RENDER CYCLE FOR ALL SECTIONS
   ========================================================================== */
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

function routeLabel(id) {
  return id === 'outside' && state.role === 'defend' ? 'No response (default)' : ROUTES[id].label;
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
    const lbl = document.createElement('span');
    lbl.innerHTML = fmtMathHtml(label);
    wrapper.append(lbl, element('strong', value));
    return wrapper;
  }));
}

function syncVolumeQuickSliders() {
  const ao = byId('vol-param-ao'), fullEl = byId('vol-param-full'), hEl = byId('vol-param-h'), tEl = byId('vol-param-t'), gEl = byId('vol-param-gamma');
  if (!ao) return;
  ao.value = String(state.ao);
  byId('vol-param-ao-out').textContent = Math.round(state.ao * 100) + '%';
  fullEl.value = String(Math.min(15000, Math.max(500, state.full)));
  byId('vol-param-full-out').textContent = money(state.full);
  hEl.value = String(state.h);
  byId('vol-param-h-out').textContent = state.h.toFixed(2);
  tEl.value = String(Math.min(0.80, Math.max(0.15, state.t)));
  byId('vol-param-t-out').textContent = state.t.toFixed(2);
  gEl.value = String(Math.min(0.25, Math.max(-0.25, state.gamma)));
  byId('vol-param-gamma-out').textContent = (state.gamma > 0 ? '+' : '') + state.gamma.toFixed(2);
}

function render() {
  for (const [key, inputs] of fields) {
    for (const input of inputs) if (input.value !== String(state[key])) input.value = state[key];
  }
  syncVolumeQuickSliders();
  const volStats = viewer.setConfig({
    activeCaseId: activeCase?.id || 26,
    baseState: fullHyperState()
  }, {rebake: true});
  renderVolumeTelemetry(volStats);

  const result = evaluate(state);
  renderCapability(result);
  renderDecision(result);
  renderCompetition(result);
  renderBargaining();
  if (byId('stakeholders').open) renderStakeholders(result);
  if (byId('evidence').open) filingBars(byId('filing-trend'));

  for (const button of document.querySelectorAll('[data-preset], [data-adopt], [data-settle], [data-camera], [data-gamma]')) {
    const {preset: scene, adopt, settle: bargain, camera: view, gamma: gVal} = button.dataset;
    let selected;
    if (scene) selected = ['a','b','j','role','t','verify','ao','full','limited','h','q'].every(k => state[k] === (preset[scene][k] ?? DEFAULTS[k]));
    else if (adopt) selected = state.a === adoptions[adopt][0] && state.ao === adoptions[adopt][1];
    else if (bargain) selected = Object.entries(bargains[bargain]).every(([key, val]) => state[key] === val);
    else if (gVal !== undefined) selected = Math.abs(state.gamma - Number(gVal)) < 1e-6;
    else selected = !capAngles && view === camera;
    button.setAttribute('aria-pressed', String(selected));
  }
}

function renderCapability(result) {
  const {own, other, penalty} = result;
  capabilityPlot(byId('capability-plot'), state, capAngles || camera);
  const optimum = peak(state.h, state.gamma, penalty, state.beta);
  const minAi = firstThreshold(state.h, state.t, state.gamma, penalty, state.alpha, state.beta);
  const equalOpp = readiness(state.ho, state.a, state.gamma, penalty, state.alpha, state.beta);
  metricList('cap-metrics', [
    ['Claimant index C(H, A)', score(own) + (own >= state.t ? ' (≥ T)' : ' (< T)')],
    ['Opponent index C(H_O, A_O)', score(other)],
    ['Equal-AI gap (C_C − C_O at A)', signed(own - equalOpp)],
    ['Minimum AI to clear T (A*)', minAi === null ? 'Unreachable' : score(minAi)]
  ]);
  byId('capability-note').textContent = 'Illustrative normalized index — not a win probability or case evaluation. At H = ' + score(state.h) +
    ', α = ' + state.alpha.toFixed(2) + ', β = ' + state.beta.toFixed(2) + ', γ = ' + signed(state.gamma).slice(0, 6) +
    ', readiness peaks at A = ' + score(optimum) + '.';
  makeTable('capability-table', 'Illustrative readiness indices across usable AI levels', ['Usable AI (A)','Modeled claimant','Modeled opponent'],
    [0,.25,.5,.75,1].map(a => [a, score(readiness(state.h,a,state.gamma,penalty,state.alpha,state.beta)), score(readiness(state.ho,a,state.gamma,penalty,state.alpha,state.beta))]));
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
  byId('winner-note').textContent = (ai.open ? 'The AI-assisted route clears both cash and readiness gates.' : 'AI-assisted route blocked by: ' + ai.gates.join(' and ').toLowerCase() + '.') +
    (margin > 0 ? ' Modeled margin over next open route: ' + money(margin) + '.' : '');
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
  const threshold = firstThreshold(state.h, state.t, state.gamma, penalty, state.alpha, state.beta);
  const gate = threshold === null ? 'At this baseline skill H, AI alone cannot reach readiness threshold T.' :
    threshold === 0 ? 'Readiness threshold T is cleared without AI.' :
    'The AI-assisted route first clears T at A* = ' + threshold.toFixed(4) + '.';
  byId('map-summary').textContent = 'Selected coordinate: AI = ' + score(state.a) + ', Cash B = ' + money(state.b) + ' → ' + labels + '. ' + gate +
    ' Dashed lines mark gate boundaries; solid lines mark rank switches.';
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
    makeTable('map-table', 'Sampled highest-value open routes across usable AI', ['Cash (B)', ...samples.map(String)],
      [...new Set([0, 700, state.b, 1250, max])].sort((a,b) => a-b).map(b =>
        [money(b), ...samples.map(a => evaluate({...state,a,b}).best.map(row => routeLabel(row.id)).join(' / '))]));
  }
}

function renderCompetition({own, other}) {
  const oldOwn = readiness(state.h, 0, state.gamma, 0, state.alpha, state.beta);
  const oldOpp = readiness(state.ho, 0, state.gamma, 0, state.alpha, state.beta);
  gapBars(byId('gap-bars'), [['Claimant pre-AI',oldOwn],['Claimant post-AI',own],['Opponent pre-AI',oldOpp],['Opponent post-AI',other]]);
  byId('gap-note').textContent = 'Modeled claimant index: ' + score(oldOwn) + ' → ' + score(own) + '. Modeled opponent index: ' + score(oldOpp) + ' → ' + score(other) + '.';
  const contested = mode => pct(contestWeight(state.q, oldOwn, oldOpp, mode, state.r)) + ' → ' + pct(contestWeight(state.q, own, other, mode, state.r));
  const ratio = (a,b) => b > 0 ? (a / b).toFixed(2) + '×' : 'undefined';
  metricList('gap-metrics', [
    ['Claimant point gap', signed(oldOwn-oldOpp) + ' → ' + signed(own-other)],
    ['Opponent / claimant ratio', ratio(oldOpp,oldOwn) + ' → ' + ratio(other,own)],
    ['Ratio contest weight', contested('ratio')],
    ['Difference contest weight', contested('difference')]
  ]);
  const selected = byId('gap-mode').value;
  const baseline = contestWeight(state.q,oldOwn,oldOpp,selected,state.r);
  const now = contestWeight(state.q,own,other,selected,state.r);
  keepUpPlot(byId('keep-up'),state,selected,baseline);
  byId('keep-up-note').textContent = 'Under this illustrative contest function, the selected pairing moves the modeled claimant weight from ' +
    pct(baseline) + ' to ' + pct(now) + '. Dashed diagonal denotes equal usable AI.';
}

function renderBargaining() {
  const result = settle(state);
  const {gap, floor, ceiling, midpoint} = result;
  byId('settlement-result').textContent = gap === 0 ? 'Single mutually acceptable point ($0 range)' : gap > 0 ? money(gap) + ' settlement range' : money(-gap) + ' bargaining impasse (negative range)';
  byId('settlement-note').textContent = 'At fictional stakes J = ' + money(state.sj) + ', claimant floor = ' +
    money(floor) + ' and defense ceiling = ' + money(ceiling) + '.' +
    (midpoint === null ? ' Relative optimism exceeds combined trial costs saved.' : ' Illustrative midpoint = ' + money(midpoint) + '.');
  settlementPlot(byId('settlement-plot'), result);
}

function renderStakeholders(result) {
  const contested = result.rows.find(row => row.open && row.id !== 'outside' && result.best.includes(row))
    ?? result.rows.find(row => row.id === 'ai');
  const party = contested.cash + contested.time;
  const system = party + state.kd + state.court + state.error;
  metricList('cost-ledger', [
    ['Claimant: ' + routeLabel(contested.id),money(party)],
    ['Opposing resources (assumed)',money(state.kd)],
    ['Court administration (assumed)',money(state.court)],
    ['Expected error cost (assumed)',money(state.error)],
    ['Total modeled system cost',money(system)],
    ['System cost net of deterrence',money(system - state.benefit)]
  ]);
  byId('scale-note').textContent = money(state.fixed) + ' amortized across ' + number.format(state.cases) + ' dockets equals ' +
    money(state.fixed / state.cases) + ' of fixed setup cost per case.';
  const cells = escalationGame(state.tactic,state.escalation).map(cell =>
    '(' + cell.payoff.map(n => number.format(n)).join(', ') + ')' + (cell.equilibrium ? ' · equilibrium' : ''));
  makeTable('game-table', '', ['Claimant strategy','Opponent restrains','Opponent escalates'],
    [['Restrain',cells[0],cells[1]],['Escalate',cells[2],cells[3]]]);
  const [outside, ...options] = result.rows;
  const switches = options.filter(row => row.open && row.perceived > outside.value && row.value < outside.value);
  byId('behavior-note').textContent = switches.length ?
    'Behavioral distortion flips perceived net value above no-filing for: ' + switches.map(row => routeLabel(row.id)).join(', ') + '.' :
    'At current settings, no open contested route flips from negative to positive perceived value.';
}

function shareUrl() {
  const url = new URL(location.href);
  const p = writeState(state);
  if (activeCase && activeCase.id !== 26) p.set('case', String(activeCase.id));
  url.search = p.toString();
  url.hash = '';
  return url.href;
}

byId('copy').addEventListener('click', async () => {
  const link = shareUrl();
  try {
    await navigator.clipboard.writeText(link);
    byId('share-status').textContent = 'Copied ✓';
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
  activeCase = getCaseById(26);
  extraState = {discipline: 0.80, volatility: 0.17, aiFit: 0.90, autoScaleFees: true};
  byId('vol-discipline').value = '0.80'; byId('vol-discipline-out').textContent = '80%';
  byId('vol-volatility').value = '0.17'; byId('vol-volatility-out').textContent = '0.17';
  setCutInputs([0, 1], [0, 1], [0, 1]);
  viewer.setConfig({cutX: [0, 1], cutY: [0, 1], cutZ: [0, 1]}, {rebake: false});
  viewer.setCameraPreset('iso');
  renderDossier(activeCase);
  populateCaseDropdown();
  update({}, true);
  byId('sensitivity').checked = false;
  byId('gap-mode').value = 'ratio';
  camera = 'standard';
  capAngles = null;
  byId('share-status').textContent = '';
  history.replaceState({}, '', location.pathname + location.hash);
});

byId('download').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify({version: VERSION, simulationOnly: true, activeCase: activeCase.code, assumptions: state}, null, 2)], {type: 'application/json'});
  const link = element('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'kaso-law-decision-surface-v' + VERSION + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

for (const button of document.querySelectorAll('[data-preset], [data-adopt], [data-settle], [data-camera], [data-gamma]')) {
  button.addEventListener('click', () => {
    const {preset: scene, adopt, settle: bargain, camera: view, gamma: gVal} = button.dataset;
    if (scene) update(preset[scene], true);
    else if (adopt) update({a: adoptions[adopt][0], ao: adoptions[adopt][1]});
    else if (bargain) update(bargains[bargain]);
    else if (gVal !== undefined) update({gamma: Number(gVal)});
    else {camera = view; capAngles = null; schedule();}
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

const ro = new ResizeObserver(() => {
  viewer.resize();
  schedule();
});
ro.observe(byId('vol-stage'));
ro.observe(byId('vol-slice'));
ro.observe(map);
ro.observe(capCanvas);

populateCaseDropdown();
if (params.has('case')) {
  loadCorpusCase(activeCase);
} else {
  renderDossier(activeCase);
  schedule();
}
