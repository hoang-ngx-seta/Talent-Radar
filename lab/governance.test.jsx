import {prepareInterview,approvedExample} from './offerFixture.js';
import { expect, it } from 'vitest';
import { date, seed, offerDecision, finishOnboarding } from './v2/model.js';
import { transition, confirmDelivery, executiveReview, answerQuestion } from './v2/workflow.js';
import { assertWrite, policyFor } from './v2/access.js';
import { contingency, portfolio, fallbackAllowed } from './v2/commitments.js';
import {
  teamTotals,
  reviewTeam,
  marketAction,
  marketAge,
  marketReference,
  demandSummary,
  attendance,
  fulfillment,
} from './v2/governance.js';
import { pendingContract } from './v2/candidateFlow.js';
function setup() {
  const db = seed(),
    j = db.jobs[6];
  Object.assign(j, {
    selected: [],
    qty: 3,
    monthly: 10000,
    checked: [],
    talentIds: [],
    skills: ['Only here'],
    requesterId: 'hiring_manager',
    low: 1000,
    high: 3000,
    seatPlan: [
      { id: 'A', kind: 'new' },
      { id: 'B', kind: 'new' },
      { id: 'C', kind: 'backfill', vacancy: 'V1' },
    ],
  });
  const cpo = (extra = {}) =>
    transition(db, j.id, 'CPO', {
      status: 'Budgeted',
      funded: 3,
      costRows: [{ high: 1900 }, { high: 2000 }, { high: 2200 }],
      ...extra,
    });
  const ceo = (extra = {}) => transition(db, j.id, 'CEO', extra);
  return { db, j, cpo, ceo };
}
it('TC1 keeps the CPO objection when the CEO approves more seats without a comment', () => {
  const { db, j, cpo, ceo } = setup();
  expect(() => cpo({ decision: 'decline', reason: 'No' })).toThrow();
  expect(() => cpo({ oppose: true })).toThrow();
  cpo({ funded: 2, oppose: true, cpoNote: 'Two at most' });
  expect(j.gate).toBe('CEO');
  const old = structuredClone(db);
  ceo({ funded: 3, actor: 'CEO' });
  expect(j.recommendation.reason).toBe('Two at most');
  expect(j.finalDecision).toMatchObject({actor:'CEO', reason:'', at:expect.any(Number), gm:expect.any(Number), dm:expect.any(Number)});
  assertWrite(old, db, policyFor(old, 'ceo'));
  expect(j.recommendation.count).toBe(2);
  expect(j.finalDecision).toMatchObject({ override: true, count: 3 });
});
it.each(['return', 'decline'])('TC3 requires a reason for CEO %s', decision => {
  const {j,cpo,ceo} = setup();
  cpo({oppose:true,cpoNote:'Risk'});
  expect(() => ceo({decision,reason:'  '})).toThrow('Reason required');
  expect(j.gate).toBe('CEO');
  ceo({decision,reason:'Review budget'});
  expect(j.gate).toBe(decision === 'return' ? 'CPO' : 'Declined');
  expect(j.reason).toBe('Review budget');
});
it('splits costs, seat identities and vacancy references together', () => {
  const { db, j, cpo, ceo } = setup();
  cpo({escalate:true,cpoNote:'Review seat selection'});
  const old = structuredClone(db);
  ceo({ funded: 1, seatIds: ['C'], partialReason: 'Backfill first', remainder: 'Declined' });
  assertWrite(old, db, policyFor(old, 'ceo'));
  expect(j.salaryLimit).toBe(2200);
  expect(j.seatPlan[0]).toMatchObject({ id: 'C', until: date(30) });
  expect(db.jobs.at(-1).seatPlan.map((s) => s.id)).toEqual(['A', 'B']);
  expect(db.jobs.at(-1).vacancy).toBe('');
});
it('TC6 preserves a direct CPO decision through HM confirmation without creating a CEO approval', () => {
  const { db, j, cpo } = setup();
  j.minPeople = 3;
  const initial = structuredClone(db);
  cpo({funded:2, partialReason:'Budget', actor:'cpo'});
  assertWrite(initial, db, policyFor(initial, 'cpo'));
  expect(j.gate).toBe('Hiring Manager');
  const old = structuredClone(db);
  confirmDelivery(db, j.id, 'hiring_manager', 'Staged delivery');
  assertWrite(old, db, policyFor(old, 'hiring_manager'));
  expect(db.jobs[6].finalDecision.role).toBe('CPO');
  expect(db.jobs[6].qty).toBe(2);
  expect(db.jobs[6].history.at(-1).role).toBe('Hiring Manager');
});
it('TC2 ignores legacy reserves and keeps the CEO decision until the requesting HM confirms below minimum', () => {
  const { db, j, cpo, ceo } = setup();
  j.minPeople = 3;
  cpo({escalate:true,cpoNote:'Minimum'});
  ceo({ funded: 2, actor: 'CEO', reserveMode:'reserved', reserveAmount:600, reserveSeats:1 });
  expect(j.conditionalApproval.reserve).toBeUndefined();
  expect(j.conditionalApproval.decision.count).toBe(2);
  expect(() => confirmDelivery(db, j.id, 'other', 'x')).toThrow();
  const old = structuredClone(db);
  confirmDelivery(db, j.id, 'hiring_manager', 'Staged delivery');
  assertWrite(old, db, policyFor(old, 'hiring_manager'));
  expect(db.jobs[6].gate).toBe('Approved');
  expect(db.jobs[6].finalDecision.actor).toBe('CEO');
  expect(db.jobs[6].contingency).toBeFalsy();
  expect(() => confirmDelivery(db, j.id, 'hiring_manager', 'repeat')).toThrow();
});
it('routes concurrent questions individually and leaves the gate intact', () => {
  const { db, j } = setup();
  for (const to of ['TAM', 'CPO'])
    executiveReview(db, j.id, 'question', to, policyFor(db, 'ceo'), to);
  const before = structuredClone(db);
  const a = policyFor(before, 'ta_manager');
  expect(() => answerQuestion(j, j.questions[1].id, a, 'test')).toThrow();
  answerQuestion(j, j.questions[0].id, a, 'Reviewed');
  assertWrite(before, db, a);
  expect(j.questions[1].answer).toBeUndefined();
  expect(j.gate).toBe('CPO');
});
it('keeps contract locks separate from backfill and pipeline labels', () => {
  expect(pendingContract({ kind: 'backfill', commercialStatus: 'Pending Signature' })).toBe(true);
  expect(pendingContract({ kind: 'backfill', commercialStatus: 'Signed' })).toBe(false);
  expect(pendingContract({ demandType: 'Backfill' })).toBe(true);
});
it('retains one commitment on no-show until verified', () => {
  const db = seed(),
    c = db.candidates[2],
    j = db.jobs[2];
  Object.assign(c, {
    offer: { salary: 2000, state: 'Approved', route: 'recruiter', start: date(), expires: date() },
  });
  approvedExample(c);
  const evidence=prepareInterview(db,c.id);
  for (const step of ['Sent', 'Accepted']) offerDecision(db, c.id, step, evidence, 'Recruiter');
  const a = policyFor(db, 'ta_manager'),
    before = j.filled;
  attendance(db, c.id, 'verify', 'Call', a);
  expect(() => finishOnboarding(db, c.id, { documents: true })).toThrow();
  expect(fulfillment(db, j).secured).toBeGreaterThan(0);
  expect(j.filled).toBe(before);
  attendance(db, c.id, 'confirmed', 'Confirmed', a);
  expect(j.filled).toBe(before - 1);
  expect(() => attendance(db, c.id, 'confirmed', 'Retry', a)).toThrow();
});
it('avoids charging the same salary twice and keeps conditional amounts out of used funds', () => {
  const j = {
    id: 'a',
    gate: 'Approved',
    sources: { 1: 'open', 2: 'open' },
    budget: 2000,
    selected: ['x'],
    approvedSources: { released: 1 },
  };
  const db = {
    rules: { payrollLimit: 5000 },
    jobs: [j],
    candidates: [{ job: 'a', seat: 1, offer: { state: 'Accepted', salary: 1700 } }],
  };
  for (const mode of ['reserved', 'conditional']) {
    j.contingency = contingency(
      j,
      { reserveMode: mode, reserveAmount: 600, reserveSeats: 1 },
      date(),
    );
    expect(portfolio(db, date())).toMatchObject({
      committed: 1700,
      base: 2300,
      free: mode === 'reserved' ? 400 : 1000,
    });
    const req = { seat: 2, from: 'internal', high: 500, reason: 'Transfer cancelled' };
    expect(fallbackAllowed(j, req, date())).toBe(true);
    expect(fallbackAllowed(j, req, date(61))).toBe(false);
  }
});
it('rolls back the entire team if any row is invalid', () => {
  const { j, db, cpo } = setup();
  cpo({escalate:true,cpoNote:'Team approval'});
  j.requestGroup = 'team';
  const other = { ...structuredClone(j), id: 'line2' };
  db.jobs.push(other);
  const a = policyFor(db, 'ceo');
  expect(() => reviewTeam(db, 'team', { j6: { funded: 3 }, line2: { funded: 7 } }, a)).toThrow();
  expect(j.gate).toBe('CEO');
  reviewTeam(db, 'team', { j6: { funded: 3, reason:'Team' }, line2: { funded: 3, reason:'Team' } }, a);
  expect(db.jobs.filter((x) => x.requestGroup === 'team').map((x) => x.gate)).toEqual([
    'Approved',
    'Approved',
  ]);
});
it('counts a single fixed-price contract only once', () => {
  const rows = [1, 2].map((n) => ({
    id: n,
    contractRef: 'contract',
    pricingModel: 'Fixed Price',
    contractValue: 10000,
    months: 2,
    allocationMonths: 2,
    qty: 1,
    funded: 1,
    selected: [],
    cost: 1500,
  }));
  expect(teamTotals(rows, {})).toMatchObject({ cost: 6000, revenue: 10000, gm: 40 });
});
it('separates commercial probability from CEO approval and deduplicates the supply', () => {
  const db = {
    jobs: [
      {
        id: 'j',
        skills: ['Java'],
        qty: 4,
        filled: 0,
        due: date(),
        commercialStatus: 'Negotiating',
        gate: 'Approved',
        chance: 50,
      },
    ],
    people: [],
    candidates: [1, 2].map((id) => ({ id, person: 'p', job: 'j', stage: 'Interview' })),
  };
  expect(demandSummary(db, date(), 'Java')).toMatchObject({ max: 4, expected: 2, candidates: 1 });
});
it('requires an independent publisher and dates reports from survey time', () => {
  const db = seed(),
    roles = (id) => policyFor(db, id);
  marketAction(db, roles('cpo'), { type: 'source', source: 'Authorized' });
  const req = {
    type: 'submit',
    source: 'Authorized',
    title: 'Java',
    grade: 'Senior',
    city: 'HN',
    survey: date(),
    n: 5,
    low: 1200,
    median: 1500,
    high: 2000,
  };
  marketAction(db, roles('ta_manager'), req);
  expect(marketReference(db, req)).toBeUndefined();
  const publish = { type: 'publish', id: db.market[0].id };
  expect(() => marketAction(db, roles('ta_manager'), publish)).toThrow();
  const old = structuredClone(db);
  marketAction(db, roles('cpo'), publish);
  assertWrite(old, db, policyFor(old, 'cpo'));
  expect(marketReference(db, req).median).toBe(1500);
  expect(marketAge('2025-01-31', '2026-08-01')).toBe('Expired');
});
it('allows only the CPO to approve high-margin budgeted requests', () => {
  const { db, cpo } = setup();
  const old = structuredClone(db);
  cpo();
  for (const actor of ['ceo', 'ta_manager', 'recruiter'])
    expect(() => assertWrite(old, db, policyFor(old, actor))).toThrow();
  assertWrite(old, db, policyFor(old, 'cpo'));
});
