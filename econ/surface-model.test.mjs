import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULTS, evaluate, readiness, firstThreshold, peak, contestWeight, settle, escalationGame,
  readState, writeState, VOLUME_AXES, unitToAxis, axisToUnit, evaluateHyperPoint, simulateMonteCarlo
} from './surface-model.mjs';
import {CASES_120, getCaseById} from '../assets/js/case-corpus.mjs';

const run = patch => evaluate({...DEFAULTS, ...patch});
const near = (a, b, tolerance = 1e-8) => assert.ok(Math.abs(a - b) < tolerance, a + ' ≠ ' + b);

test('reproduces the paper’s readiness values and exact threshold crossing', () => {
  const scores = [[.4,0,.22],[.4,.5,.4675],[.7,0,.385],[.7,.5,.6775],[.7,1,.775],[.85,0,.4675]];
  for (const [h,a,c] of scores) near(readiness(h,a),c);
  const crossing = 1 - Math.sqrt(10/33);
  near(firstThreshold(.40,.45,.20,0),crossing);
  assert.equal(firstThreshold(0,.45,.20,0),null);
  assert.equal(firstThreshold(1,.45,.20,0),0);
  assert.equal(run({a:crossing-.00001,b:700}).winner,'outside');
  assert.equal(run({a:crossing,b:700}).winner,'ai');
});

test('supports adjustable alpha, beta, and gamma parameters on the capability surface', () => {
  // C(H, A) = alpha * H + (beta + gamma * H) * (2A - A^2)
  near(readiness(.5, .5, -.2, 0, .6, .3), .6 * .5 + (.3 - .2 * .5) * .75);
  near(readiness(.4, .5, 0, 0, .55, .25), .22 + .25 * .75);
  const res = run({alpha: .6, beta: .3, gamma: -.2, h: .4, a: .5, b: 900});
  near(res.own, .6 * .4 + (.3 - .08) * .75);
});

test('reproduces the paper’s cash gates, route payoffs, and tie', () => {
  assert.deepEqual(run({}).rows.map(route => route.value),[0,1100,950,500,-100]);
  assert.equal(run({a:0,b:900}).winner,'outside');
  assert.equal(run({a:.5,b:699}).winner,'outside');
  assert.equal(run({a:.5,b:700}).winner,'ai');
  assert.equal(run({a:0,b:1250}).winner,'limited');
  const full = run({a:0,b:2000}).rows.find(route => route.id === 'full');
  assert.equal(full.open,true);
  assert.equal(full.value,-100);
  assert.equal(run({a:0,b:2000}).winner,'limited');
  assert.deepEqual(run({a:0,b:1250,q:.375}).best.map(route => route.id),['outside','limited']);
  assert.equal(run({a:1,b:10000,q:.25}).winner,'outside');
  assert.equal(run({a:1,b:10000,t:.22}).winner,'diy');
});

test('the defense no-response baseline changes the feasible-choice calculation', () => {
  const result = run({role:'defend', exposure:2600, j:2600, q:.45, a:.5, t:.38});
  assert.equal(result.rows[0].value,-2600);
  assert.equal(result.winner,'ai');
  assert.equal(run({role:'defend', exposure:100, j:2600, q:.45, a:.5, t:.38}).winner,'outside');
});

test('settlement reproduces the paper and models added settlement costs', () => {
  const cases = [
    [{}, [1200,2600,1400,1900]], [{kp:300},[1700,2600,900,2150]],
    [{kp:300,kd:150},[1700,2150,450,1925]], [{kp:300,kd:150,qp:.55,qd:.4},[1900,1750,-150,null]],
    [{sp:100,sd:200},[1300,2400,1100,1850]], [{kd:200,kp:0,sp:100,sd:100},[2100,2100,0,2100]]
  ];
  for (const [patch, [floor,ceiling,gap,midpoint]] of cases) {
    const actual = settle({...DEFAULTS,...patch});
    near(actual.floor,floor); near(actual.ceiling,ceiling); near(actual.gap,gap);
    if (midpoint === null) assert.equal(actual.midpoint,null);
    else near(actual.midpoint,midpoint);
  }
  assert.deepEqual(settle({...DEFAULTS,j:0}),settle(DEFAULTS));
});

test('equal AI shifts ratio and difference experiments in opposite directions', () => {
  const a = run({a:0,ao:0}), b = run({a:.5,ao:.5});
  assert.ok(b.other - b.own > a.other - a.own);
  assert.ok(contestWeight(.5,b.own,b.other,'ratio',1) > contestWeight(.5,a.own,a.other,'ratio',1));
  assert.ok(contestWeight(.5,b.own,b.other,'difference',1) < contestWeight(.5,a.own,a.other,'difference',1));
  for (const mode of ['paper','ratio','difference']) near(contestWeight(.42,.66,.2,mode,0),.42);
  near(contestWeight(.42,0,0,'ratio',1),.42);
});

test('verification can create an interior peak, and escalation has an equilibrium', () => {
  const optimum = peak(.4,.2,.5);
  near(optimum,(.33+.5*.4)/(.33+.5));
  assert.ok(readiness(.4,optimum,.2,.5) > readiness(.4,1,.2,.5));
  assert.equal(readiness(.2,1,.2,1),0);
  assert.deepEqual(escalationGame(5,2).filter(c => c.equilibrium).map(c => c.id),['escalate-escalate']);
  assert.deepEqual(escalationGame(1,2).filter(c => c.equilibrium).map(c => c.id),['keep-keep']);
});

test('share URLs accept only supported settings and round-trip a scenario', () => {
  const sample = {...DEFAULTS,a:.32,b:1500,alpha:.6,beta:.3,mode:'ratio',role:'defend',sj:5000};
  assert.deepEqual(readState(writeState(sample)),sample);
  assert.deepEqual(readState(new URLSearchParams('v=100&a=.1')),DEFAULTS);
  assert.deepEqual(readState(new URLSearchParams('v=1&a=20&b=-4&t=&mode=bad&h=Infinity&unused=2')),
    {...DEFAULTS,a:1,b:0});
});

test('volumetric axes round-trip and heuristic+stochastic hyperpoint engine works across 120-case pyramid', () => {
  assert.equal(CASES_120.length, 120);
  for (const key of Object.keys(VOLUME_AXES)) {
    for (const u of [0, 0.25, 0.5, 0.82, 1]) {
      near(axisToUnit(key, unitToAxis(key, u)), u, 1e-6);
    }
  }
  // #001 fenceline offset ($650 stakes vs $1,800 lawyer) is a non-starter without low-cost leverage
  const fenceline = getCaseById(1);
  const nonStarterSnap = evaluateHyperPoint({...DEFAULTS, j: fenceline.stakes, full: fenceline.lawyer, limited: fenceline.limited, b: 300, a: 0, h: fenceline.skill, t: fenceline.threshold});
  assert.equal(nonStarterSnap.winner, 'outside');

  // High-stakes viable claim with cash and verified AI unlocks positive survival probability
  const viableSnap = evaluateHyperPoint({...DEFAULTS, j: 12000, full: 6000, limited: 1300, b: 2500, a: 0.72, h: 0.45, t: 0.44, discipline: 0.9});
  assert.notEqual(viableSnap.winner, 'outside');
  assert.ok(viableSnap.survivalProb > 0.35);

  // Unverified AI increases Rule 11 strike risk relative to verified AI in Monte Carlo simulation
  const unverifiedMc = simulateMonteCarlo({...DEFAULTS, j: 8000, b: 1200, a: 0.9, h: 0.35, t: 0.35, discipline: 0.05}, {trials: 300, seed: 42});
  const verifiedMc = simulateMonteCarlo({...DEFAULTS, j: 8000, b: 1200, a: 0.9, h: 0.35, t: 0.35, discipline: 0.95}, {trials: 300, seed: 42});
  assert.ok(unverifiedMc.probStrike > verifiedMc.probStrike);
  assert.equal(verifiedMc.samples.length, 64);

  // Increasing volatility widens dispersion and lowers high-surplus survival certainty
  const lowVol = evaluateHyperPoint({...DEFAULTS, j: 12000, b: 2500, a: 0.72, h: 0.45, t: 0.44, discipline: 0.9, volatility: 0.06});
  const highVol = evaluateHyperPoint({...DEFAULTS, j: 12000, b: 2500, a: 0.72, h: 0.45, t: 0.44, discipline: 0.9, volatility: 0.38});
  assert.ok(lowVol.survivalProb > highVol.survivalProb);
});
