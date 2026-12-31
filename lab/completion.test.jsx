import {prepareInterview,approvedExample} from './offerFixture.js';
import { it, expect } from 'vitest';
import { seed, date, upgrade, advance, finishOnboarding, startOffer, offerDecision } from './v2/model.js';
import { transition } from './v2/workflow.js';
import { assertWrite, policyFor } from './v2/access.js';
import { approvalCounts } from './v2/HiringReport.jsx';
import { applyJoining, jobCounts } from './v2/joining.js';
import { offerStatus } from './v2/candidateFlow.js';

it('counts approved mixed seats by approval month, BU and project without treating missing data as new', () => {
  const j = {
    qty: 3,
    gate: 'Approved',
    client: 'A',
    project: 'P',
    finalDecision: { at: new Date(2026, 11, 1).getTime() },
    seatPlan: [{ kind: 'new' }, { kind: 'backfill' }],
  };
  const jobs = [j, { ...j, gate: 'CEO' }, { ...j, client: 'B', project: 'R', qty: 1 }];
  const org = { A: { unit: 'BU1' } };
  expect(approvalCounts(jobs, org).total).toEqual({ new: 2, backfill: 1, unknown: 1 });
  expect(approvalCounts(jobs, org, '2026-12', 'BU1', 'P').total).toEqual({
    new: 1,
    backfill: 1,
    unknown: 1,
  });
  expect(approvalCounts(jobs, org, '2026-11').rows).toEqual([]);
});
it('restricts employee reviews to an independent responsible manager including when old CPO grants survive', () => {
  const db = seed(),
    p = db.people[0],
    hm = policyFor(db, 'hiring_manager');
  expect(hm.canAssess(p)).toBe(true);
  expect(hm.canAssess(db.people[1])).toBe(false);
  db.directory = [{ id: 'self', roles: ['hiring_manager'], person: p.id }];
  p.managerId = 'self';
  expect(policyFor(db, 'self').canAssess(p)).toBe(false);
  const next = structuredClone(db);
  next.people[0].verified = 'CPO';
  expect(() => assertWrite(db, next, policyFor(db, 'cpo'))).toThrow();
});
it('TC5 keeps an unconfirmed legacy replacement blocked until CPO confirms the contract', () => {
  const db = seed(),
    j = db.jobs[2],
    c = db.candidates[2];
  j.demandType = 'Backfill';
  delete j.commercialStatus;
  upgrade(db);
  expect(j.commercialStatus).toBe('Unconfirmed');
  c.offer = { salary: 2000, state: 'Approved', route: 'recruiter', expires: date(), start: date() };
  expect(offerStatus(j, c.offer)).toBe('Pending verification');
  expect(() => offerDecision(db, c.id, 'Sent', prepareInterview(db,c.id), 'Recruiter')).toThrow('Pending contract');
  approvedExample(c);
  j.contractProposal={by:'hiring_manager',value:'Signed'};
  expect(() => offerDecision(db, c.id, 'Sent', prepareInterview(db,c.id), 'Recruiter')).toThrow();
  expect(c.offer.state).toBe('Approved');
  const next = structuredClone(db);
  next.jobs[2].contractDecision={confirmedBy:'cpo',by:'hiring_manager',reference:'sample-contract',value:'Signed'};
  delete next.jobs[2].contractProposal;
  next.jobs[2].commercialStatus = 'Signed';
  expect(() => assertWrite(db, next, policyFor(db, 'recruiter'))).toThrow();
  assertWrite(db, next, policyFor(db, 'cpo'));
  expect(offerStatus(next.jobs[2], c.offer)).toBe('Approved');
  offerDecision(next, c.id, 'Sent', prepareInterview(next,c.id), 'Recruiter');
  expect(next.candidates[2].offer.state).toBe('Sent');
});
it.each(['Budgeted', 'Unbudgeted'])('carries a %s HM request through REC, TAM, CPO, exceptions and onboarding', status => {
  const db = seed(),
    j = {
      id: 'end-to-end',
      delegation: {by:'ceo',to:'cpo',until:date(7),high:2100},
      requesterId: 'hiring_manager',
      workflow: true,
      gate: 'TA Manager',
      qty: 1,
      filled: 0,
      monthly: 5000,
      title: 'Designer',
      skills: ['Design QA'],
      client: 'Aeris',
      due: date(10),
      commercialStatus: 'Signed',
      kind: 'new',
    };
  db.jobs.push(j);
  transition(db, j.id, 'TA Manager', {
    owner: 'Linh Pham',
    reviewed: true,
    low: 1700,
    high: 2100,
    reason: 'Capacity',
    talentIds: [],
  });
  transition(db, j.id, 'CPO', { funded: 1, status, cost: 2300, cpoNote: 'Review budget' });
  if (status === 'Unbudgeted') {
    expect(j.gate).toBe('CEO');
    transition(db, j.id, 'CEO', {reason:'Additional budget approved'});
  }
  expect(j.gate).toBe('Approved');
  const c = {
    id: 'new-hire',
    job: j.id,
    name: 'New hire',
    skills: j.skills,
    stage: 'Attached',
    events: [],
    seat: 1,
    consent: 'Granted',
    rights: { application: true },
  };
  db.candidates.push(c);
  advance(db, c.id, 'Screening');
  advance(db, c.id, 'Interview');
  prepareInterview(db,c.id);
  const pay = { salary: 1900, start: date(), expires: date() };
  startOffer(db, c.id, pay, 'Recruiter');
  expect(c.offer.state).toBe('Proposed');
  offerDecision(db, c.id, 'Draft', { ...pay, high: 2000 }, 'TA Manager');
  offerDecision(db, c.id, 'Approved', {}, 'CPO');
  if (status === 'Unbudgeted') {
    expect(c.offer.route).toBe('ceo');
    expect(c.offer.state).toBe('Draft');
    offerDecision(db, c.id, 'Approved', {reason:'Budget confirmed'}, 'CEO');
  }
  expect(c.offer.state).toBe('Approved');
  const delivery = {reference:'sample-letter', version:c.offer.version};
  offerDecision(db, c.id, 'Reserve', delivery, 'Recruiter');
  offerDecision(db, c.id, 'Delivered', delivery, 'Recruiter');
  offerDecision(db, c.id, 'Accepted', {}, 'Recruiter');
  expect(jobCounts(db,j)).toMatchObject({ joined: 0, commitments: 1, ready: false });
  // The legacy completion path creates a worker locally. The HM flow queues a handoff.
  const legacy = structuredClone(db);
  finishOnboarding(legacy, c.id, { documents: true });
  const worker = legacy.candidates.find(a => a.id === c.id).workerId;
  expect(legacy.people.filter(p => p.id === worker)).toHaveLength(1);
  const join = { action: 'join', id: c.id, day: date(), note: 'Arrival confirmed' };
  expect(() => applyJoining(db, policyFor(db,'recruiter'), join)).toThrow();
  const hm = policyFor(db,'hiring_manager');
  applyJoining(db, hm, join);
  expect(() => applyJoining(db, hm, join)).toThrow();
  expect(c.onboarding).toMatchObject({ status:'Completed', workVerity:{status:'Pending'} });
  expect(jobCounts(db,j)).toMatchObject({ joined: 1, commitments: 0, ready: true });
  applyJoining(db, policyFor(db,'ta_manager'), {action:'close',id:j.id});
  expect(j.gate).toBe('Filled');
  expect(j.filled).toBe(1);
  expect(c.workerId).toBeUndefined();
});
import { closeJob, settleOffer, finalizeCancellation } from './v2/model.js';
import { importMarket } from './v2/governance.js';

it('imports only validated batches with independent publication', () => {
  const db = seed(),
    a = policyFor(db, 'ta_manager');
  db.marketSources = ['Provider'];
  const text = ['Java', 'Senior', 'HCM', date(), 1000, 1400, 2000, 10].join('\t');
  expect(() => importMarket(db, a, 'Unknown', text)).toThrow();
  expect(() => importMarket(db, a, 'Provider', text + '\n' + text)).toThrow();
  expect(db.market?.length || 0).toBe(0);
  const before = structuredClone(db);
  importMarket(db, a, 'Provider', text + '\n' + text.replace('Java', 'Go'));
  assertWrite(before, db, policyFor(before, 'ta_manager'));
  expect(db.market).toHaveLength(2);
  expect(db.market.every((r) => !r.publishedBy)).toBe(true);
});
it.each(['Sent', 'Accepted'])(
  'preserves %s commitments until HR and CPO separately record external resolution',
  (state) => {
    const db = seed(),
      j = db.jobs[2],
      c = db.candidates[2];
    c.offer = {
      salary: 2000,
      state: 'Approved',
      route: 'recruiter',
      version: 1,
      start: date(),
      expires: date(),
    };
    approvedExample(c);
    offerDecision(db, c.id, 'Sent', prepareInterview(db,c.id), 'Recruiter');
    if (state === 'Accepted') offerDecision(db, c.id, 'Accepted', {}, 'Recruiter');
    closeJob(db, j.id, 'Cancelled', 'Project lost');
    expect(() => settleOffer(db, c.id, policyFor(db, 'cpo'), 'premature')).toThrow();
    for (const role of ['ta_manager', 'cpo']) {
      const before = structuredClone(db);
      settleOffer(db, c.id, policyFor(before, role), role + ' case ref');
      assertWrite(before, db, policyFor(before, role));
      if (role === 'ta_manager')
        expect(() => finalizeCancellation(db, j.id, 'CPO', date())).toThrow();
    }
    expect(c.offer.state).toBe('Cancelled');
    finalizeCancellation(db, j.id, 'CPO', date());
    expect(j.gate).toBe('Cancelled');
  },
);
import { recordActuals, reconciliation } from './v2/actuals.js';
it('reconciles monthly totals and OT once and restricts corrections to Finance', () => {
  const db = seed(),
    fin = policyFor(db, 'cpo'),
    input = {
      job: db.jobs[2].id,
      reference: 'T1',
      month: date().slice(0, 7),
      hours: 154,
      overtime: 10,
      plannedHours: 160,
      actualCost: 2100,
      plannedCost: 2000,
    };
  expect(() => recordActuals(db, policyFor(db, 'recruiter'), input, date())).toThrow();
  const before = structuredClone(db);
  recordActuals(db, fin, input, date());
  assertWrite(before, db, policyFor(before, 'cpo'));
  expect(policyFor(db, 'recruiter').data.actuals).toEqual([]);
  expect(() => recordActuals(db, fin, input, date())).toThrow();
  recordActuals(db, fin, { ...input, reference: 'T2', overtime: 9 }, date());
  expect(reconciliation(db.actuals)).toMatchObject([{ hourVariance: 3, costVariance: 100 }]);
});
