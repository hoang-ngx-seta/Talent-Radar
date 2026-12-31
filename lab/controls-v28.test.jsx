import { it, expect } from 'vitest';
import { date, seed } from './v2/model.js';
import { policyFor, assertWrite } from './v2/access.js';
import { requestControl, allocationTotals } from './v2/requestControls.js';
import { cancellation } from './v2/cancellation.js';
import { transition } from './v2/workflow.js';
import { resolveIdentity, identityCheck } from './v2/identityReview.js';
import { hiringLimit } from './v2/hiringLimits.js';
import { confirmRequest } from './v2/projectScope.js';
const tam = 'ta_manager',
  hm = 'hiring_manager',
  rec = 'recruiter';
function setup() {
  const db = seed(),
    j = db.jobs[0];
  db.moves = [];
  db.candidates = [];
  Object.assign(j, {
    gate: 'Approved',
    qty: 3,
    requestGroup: 'group',
    owner: 'Linh Pham',
    filled: 0,
    taken: [],
    funded: 3,
    project: 'Aeris',
    requesterId: hm,
    createdBy: hm,
    workflow: true,
    budget: 50,
    salaryLimit: 150,
    sources: { 1: 'open', 2: 'open', 3: 'open' },
    approvedSources: { open: 3 },
    approvalRecord: { count: 3, budget: 150 },
    recruitmentOpen: false,
    criteria: ['React'],
    rounds: ['Technical'],
    due: date(10),
  });
  const qa = {
    ...structuredClone(j),
    id: 'qa',
    title: 'QA',
    qty: 2,
    funded: 2,
    salaryLimit: 100,
    approvalRecord: { count: 2, budget: 100 },
    sources: { 1: 'open', 2: 'open' },
    criteria: [],
  };
  db.jobs = [j, qa];
  const run = (who, action, params = {}, fn = requestControl) => {
    const before = structuredClone(db),
      a = policyFor(before, who);
    fn(db, a, { id: j.id, action, note: 'details', ...params });
    assertWrite(before, db, a);
  };
  return { db, j, qa, run };
}
it('HC1 keeps unopened allocations separate and checks both limits', () => {
  const { db, j, qa, run } = setup();
  expect(allocationTotals(db.jobs)).toMatchObject({ hc: 5, budget: 250 });
  expect(() => allocationTotals([j, { ...qa, qty: 3 }])).toThrow(/1/);
  expect(() => allocationTotals([j, { ...qa, salaryLimit: 110 }])).toThrow(/10/);
  expect(() =>
    allocationTotals([
      { ...j, qty: 4 },
      { ...qa, qty: 1 },
    ]),
  ).toThrow();
  expect(() => run(rec, 'open')).toThrow();
  expect(() => run(tam, 'open', { id: 'qa' })).toThrow(/criteria/);
  expect(hiringLimit(db, j).sendable).toBe(0);
  run(tam, 'open');
  expect(j.requestStatus).toBe('S09');
  expect(hiringLimit(db, j).sendable).toBe(3);
  expect(hiringLimit(db, qa).sendable).toBe(0);
  expect(qa.salaryLimit).toBe(100);
});
it('RQ4 rechecks the last seat at approval, keeping the proposal pending on conflict', () => {
  const { db, j, run } = setup();
  j.recruitmentOpen = true;
  run(hm, 'change', { qty: 2, due: date(15) });
  expect(() => run(hm, 'request', {}, cancellation)).toThrow();
  expect(() => run(hm, 'approve')).toThrow();
  j.taken = [1, 2];
  db.candidates.push({
    id: 'reserved',
    seat: 3,
    job: j.id,
    stage: 'Offer',
    offer: { state: 'Approved', delivery: {} },
  });
  expect(() => run('cpo', 'approve')).toThrow();
  expect(j.qty).toBe(3);
  db.candidates = [];
  run('cpo', 'approve');
  expect(j).toMatchObject({ qty: 2, salaryLimit: 100, closedSeats: [3], originalQty: 3 });
  expect(() => run('cpo', 'approve')).toThrow();
});
it('RQ4 during CPO review changes the date without advancing the parent', () => {
  const { db, j, run } = setup();
  j.gate = 'CPO';
  run(hm, 'change', { due: date(16), qty: 3 });
  expect(() => transition(db, j.id, 'CPO', { decision: 'return', reason: 'reason' })).toThrow(
    /pending/,
  );
  run('cpo', 'approve');
  expect(j).toMatchObject({ gate: 'CPO', due: date(16) });
});
it('RQ5 escalating the proposer, requesting information and withdrawing preserves the review gate', () => {
  const { j, run } = setup();
  j.createdBy = tam;
  j.gate = 'TA Manager';
  const cancel = (who, action) => run(who, action, {}, cancellation);
  cancel(tam, 'request');
  expect(j.cancelRequest.reviewer).toBe('cpo');
  cancel('cpo', 'clarify');
  expect(() => cancel('cpo', 'approve')).toThrow();
  cancel(tam, 'resubmit');
  cancel(tam, 'withdraw');
  expect(j.gate).toBe('TA Manager');
  expect(j.cancelRequest).toBeUndefined();
});
it('RQ3 HM returns to original creator only and confirms a new revision', () => {
  const { db, j, run } = setup();
  Object.assign(j, {
    gate: 'Hiring Manager',
    submittedBy: rec,
    createdBy: rec,
    hmConfirmed: false,
  });
  run(hm, 'returnCreator');
  expect(() => run(tam, 'resubmit')).toThrow();
  run(rec, 'resubmit', { note: 'updated JD' });
  confirmRequest(db, policyFor(db, hm), j.id);
  expect(j).toMatchObject({ specVersion: 2, description: 'updated JD', gate: 'TA Manager' });
});
it('CA1 normalizes two contacts, does not expose hidden identities or merge and requires independent review', () => {
  const { db, j, run } = setup();
  const c = {
    id: 'a',
    name: 'A',
    job: j.id,
    owner: j.owner,
    person: '1',
    email: 'a@example.org',
    stage: 'Screening',
    consent: 'Granted',
  };
  const b = { ...c, id: 'b', person: '2', email: 'b@example.org', phone: '0987777777' };
  db.candidates = [c, b];
  const data = { id: 'review', email: ' A@EXAMPLE.ORG ', phone: '+84 987 777 777' };
  expect(identityCheck(db, [c], data)).toMatchObject({ conflict: true, matches: [{ id: 'a' }] });
  expect(identityCheck(db, [c, b], { email: data.email })).toMatchObject({ id: 'a' });
  expect(identityCheck(db, [c, b], { name: 'A' })).toBeNull();
  run(rec, 'submit', data, resolveIdentity);
  expect(() => run(rec, 'resolve', data, resolveIdentity)).toThrow();
  run(tam, 'resolve', { id: data.id }, resolveIdentity);
  expect(db.identityReviews[0].closed.by).toBe(tam);
  expect(db.candidates.map((x) => x.person)).toEqual(['1', '2']);
});

import { hiringSnapshot } from './v2/hiringLimits.js';
import { upgrade } from './v2/model.js';
it('HC1 keeps old allocations through clarification then moves only approved seats and restores them', () => {
  const { db, j, qa, run } = setup();
  Object.assign(qa, { funded: 2, budget: 50, approvedSources: { open: 2 }, criteria: ['Testing'] });
  run(tam, 'change', { due: j.due, qty: 2, target: qa.id });
  expect(() => run(tam, 'open', { id: qa.id })).toThrow();
  run('cpo', 'clarify');
  expect(() => run('cpo', 'approve')).toThrow();
  expect(j.qty).toBe(3);
  expect(qa.qty).toBe(2);
  run(tam, 'supplement');
  run('cpo', 'approve');
  expect(j.qty).toBe(2);
  expect(qa.qty).toBe(3);
  expect(qa.salaryLimit).toBe(150);
  expect(j.salaryLimit).toBe(100);
  run(tam, 'open', { id: qa.id });
  run(tam, 'open');
  const restored = upgrade(hiringSnapshot(db));
  expect(restored.jobs.map((job) => hiringLimit(restored, job).sendable)).toEqual([2, 3]);
});
it('HC1 rejects an unfunded transfer without changing either allocation', () => {
  const { j, qa, run } = setup();
  qa.budget = 51;
  run(tam, 'change', { due: j.due, qty: 2, target: qa.id });
  expect(() => run('cpo', 'approve')).toThrow(/budget/);
  expect([j.qty, qa.qty]).toEqual([3, 2]);
  run(tam, 'withdraw');
  expect(qa.allocationLock).toBeUndefined();
});
it('RQ4 does not free an unnumbered in-flight offer and is never auto-applied', () => {
  const { db, j, run } = setup();
  j.filled = 2;
  j.taken = [1, 2];
  db.candidates = [
    { id: 'flight', job: j.id, stage: 'Offer', offer: { state: 'Approved', delivery: {} } },
  ];
  run(hm, 'change', { qty: 2, due: j.due });
  expect(() => run('cpo', 'approve')).toThrow();
  expect(j.revisionRequest.status).toBe('resolving');
  expect(() => run(hm, 'submit')).toThrow();
  delete db.candidates[0].offer.delivery;
  expect(() => run('cpo', 'approve')).toThrow();
  run(hm, 'submit');
  expect(j.qty).toBe(3);
  run('cpo', 'approve');
  expect(j.qty).toBe(2);
});
it('RQ4 in-flight non-project recruitment needs CEO approval', () => {
  const { j, run } = setup();
  j.project = '';
  j.recruitmentOpen = true;
  run(tam, 'change', { qty: 3, due: date(14) });
  expect(() => run('cpo', 'approve')).toThrow();
  run('ceo', 'approve');
  expect(j.due).toBe(date(14));
});
