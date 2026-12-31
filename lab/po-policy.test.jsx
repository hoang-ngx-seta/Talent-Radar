import { it, expect } from 'vitest';
import { date, seed, offerDecision } from './v2/model.js';
import { roleList, policyFor, assertWrite } from './v2/access.js';
import {
  contractDecision,
  marginStatus,
  policyFor as financialPolicy,
  reminder,
  capacityException,
} from './v2/poPolicy.js';
import { moveSaving, portfolio, extendSeat, expiry } from './v2/commitments.js';
import { approvalCounts } from './v2/HiringReport.jsx';
import { prepareInterview } from './offerFixture.js';
import { pendingContract, handoffOwners, offerRoute } from './v2/candidateFlow.js';

it('C01 C10 limits each role to its project and keeps only the seven built-ins', () => {
  const db = seed();
  db.accessRoles = [{ id: 'coo', name: 'COO', permissions: ['budget'] }];
  db.directory = [
    {
      id: 'sam',
      roles: ['member', 'hiring_manager'],
      roleProjects: { hiring_manager: ['Aeris'] },
      rateProjects: ['Aeris'],
    },
  ];
  expect(roleList(db)).toHaveLength(7);
  const a = policyFor(db, 'sam');
  expect(a.forJob({ client: 'Aeris' }).field('rate')).toBe(1);
  expect(a.forJob({ client: 'AVIA' }).field('rate')).toBe(0);
  expect(a.forJob({ client: 'AVIA' }).can('endorse')).toBe(false);
  expect(policyFor(db, 'coo').can('budget')).toBe(false);
});
it('C02 C09 blocks pending changes and requires a different confirmer', () => {
  const db = seed(),
    j = db.jobs[2],
    a = policyFor(db, 'cpo');
  j.commercialStatus = 'Signed';
  contractDecision(j, a, 'cpo', 'Paused');
  expect(pendingContract(j)).toBe(true);
  expect(() => contractDecision(j, a, 'cpo', 'Paused', true)).toThrow();
  const before = structuredClone(db);
  contractDecision(j, policyFor(db, 'ceo'), 'ceo', 'Paused', true);
  assertWrite(before, db, policyFor(before, 'ceo'));
  expect(j.commercialStatus).toBe('Paused');
  expect(pendingContract(j)).toBe(true);
});
it('C03 assigns the evidence, receipt and reconciliation steps to existing roles', () => {
  expect(handoffOwners).toEqual({ hr: ['ta_manager'], pm: ['hiring_manager'], finance: ['cpo'] });
});
it('C04 C06 only permits a versioned counter within an approved negotiation range', () => {
  const db = seed(),
    c = db.candidates[2],
    j = db.jobs[2];
  prepareInterview(db, c.id);
  j.delegation.to = 'hoang';
  const terms = { salary: 1900, high: 2100, start: date(5), expires: date(3) };
  const act = (s, r, v = {}) => offerDecision(db, c.id, s, v, r);
  expect(() => act('Draft', 'Recruiter', terms)).toThrow();
  act('Draft', 'TA Manager', { ...terms, actor: 'sam' });
  expect(c.offer.state).toBe('Draft');
  expect(() => act('Approved', 'CPO', { actor: 'sam' })).toThrow();
  act('Approved', 'CPO', { actor: 'hoang' });
  j.customerApprovalRequired = true;
  const evidence = { reference: 'letter-1', version: 1 };
  expect(() => act('Sent', 'Recruiter', evidence)).toThrow(/Customer/);
  c.customerApproval = { reference: 'client-1' };
  act('Sent', 'Recruiter', evidence);
  act('Counter', 'Recruiter');
  expect(() => act('Draft', 'Recruiter', { ...terms, salary: 2200, high: 2200 })).toThrow();
  expect(()=>act('Draft','Recruiter',{...terms,salary:2000,reason:'Counter'})).toThrow();
  act('Draft', 'TA Manager', { ...terms, salary: 2000,reason:'Counter' });
  expect(c.offer).toMatchObject({ state: 'Approved', version: 2 });
  expect(() => act('Sent', 'Recruiter', evidence)).toThrow(/version/);
  expect(c.versions[0].salary).toBe(1900);
});
it('C05 a budgeted signing bonus does not itself escalate', () => {
  const db = seed(),
    j = { monthly: 4000, bonusLimit: 200 };
  expect(offerRoute(db, j, 1900, 2000, 200).exception).toBe(false);
  expect(offerRoute(db, j, 1900, 2000, 201).exception).toBe(true);
});
it('C11 inherits policy by field and leaves missing margins unknown', () => {
  const db = {
    rules: {
      policies: {
        company: { targetGM: 36, minimumGM: 20, targetDM: 40, minimumDM: 15, overhead: 20 },
        clients: { A: { targetGM: 38 } },
        projects: { B: { targetDM: 42 } },
      },
    },
  };
  const p = financialPolicy(db, { client: 'A', project: 'B' });
  expect(p).toMatchObject({ targetGM: 38, targetDM: 42 });
  expect(marginStatus(p, 39, null)).toBe('unknown');
  expect(marginStatus(p, 19, 49)).toBe('exception');
  expect(marginStatus(p, 37, 49)).toBe('explain');
  expect(marginStatus(p, 39, 49)).toBe('target');
});
it('C12 separates retained negotiations and actual commitments without charging twice', () => {
  const db = {
    jobs: [{ id: 'j', gate: 'Approved', sources: { 1: 'open' }, budget: 2200 }],
    candidates: [
      {
        job: 'j',
        seat: 1,
        offer: {
          state: 'Sent',
          expires: date(1),
          salary: 1900,
          authority: { high: 2100, bonus: 100 },
        },
      },
    ],
  };
  expect(portfolio(db, date())).toMatchObject({
    held: 2100,
    base: 100,
    committed: 0,
    used: 2200,
    bonusHeld: 100,
  });
  db.candidates[0].offer.state = 'Accepted';
  expect(portfolio(db, date())).toMatchObject({ held: 0, committed: 1900, base: 300, used: 2200 });
});
it('C12 prevents reuse of savings before arrival, reconciliation or after exhaustion', () => {
  const db = seed(),
    j = db.jobs[2],
    c = db.candidates[2],
    a = policyFor(db, 'cpo');
  Object.assign(j, {
    sources: { 1: 'open', 2: 'open' },
    budget: 2200,
    policySnapshot: { version: 1 },
    delegation: { by: 'ceo', until: date(2), limit: 500, targets: [j.id] },
    financialEvidence: {
      2: { version: 1, reference: 'gm-dm', gmPassed: true, dmPassed: true, high: 2400 },
    },
  });
  Object.assign(c, { seat: 1, offer: { state: 'Accepted', salary: 2000 } });
  const run = () =>
    moveSaving(
      db,
      a,
      {
        from: { job: j.id, seat: 1 },
        to: { job: j.id, seat: 2 },
        amount: 200,
        reason: 'Hire',
        reference: 'rec',
      },
      date(),
    );
  expect(run).toThrow();
  c.onboarding = { status: 'Completed', completed: date() };
  c.handoff = { pm: date() };
  expect(run).toThrow();
  db.actuals = [{ job: j.id, reference: 'rec', day: date() }];
  run();
  expect(j.raisedCaps).toEqual({ 1: 2000, 2: 2400 });
  expect(run).toThrow();
});
it('C13 reminds each owner and only extends the named seat', () => {
  const db = seed(),
    j = db.jobs[2];
  Object.assign(j, { sources: { 1: 'open', 2: 'open' }, taken: [], approvalUntil: date(2) });
  expect(reminder(date(7), date())).toEqual(['HM', 'TAM']);
  expect(reminder(date(3), date())).toContain('CPO');
  expect(() => extendSeat(j, policyFor(db, 'cpo'), 1, date(5), 'Delivery', date())).toThrow();
  extendSeat(j, policyFor(db, 'ceo'), 1, date(5), 'Delivery', date());
  expect(expiry(j, 1)).toBe(date(5));
  expect(expiry(j, 2)).toBe(date(2));
});
it('C13 checks the duration, all managers and exclusivity even with an exception', () => {
  const db = {
    jobs: [],
    directory: [{ id: 'boss', roles: ['ceo'] }],
    capacityApprovals: [
      {
        id: 'p',
        pid: 'u',
        job: 'j',
        by: 'boss',
        reason: 'handover',
        start: date(),
        until: date(3),
        confirmed: ['a', 'b'],
        maxPct: 120,
      },
    ],
  };
  const p = { id: 'u', assignments: [{ start: date(), end: date(4), managerId: 'a' }] };
  const run = (end) => capacityException(db, p, { id: 'j', requesterId: 'b' }, date(), end, 30, 90);
  expect(run(date(3)).id).toBe('p');
  expect(() => run(date(4))).toThrow();
  p.assignments[0].exclusive = true;
  expect(() => run(date(3))).toThrow();
});
it('C08 C14 counts the decision once after closure and leaves the remainder out', () => {
  const record = { at: Date.now(), count: 2, kinds: ['backfill', 'new'] };
  expect(
    approvalCounts([
      { gate: 'Cancelled', qty: 1, approvalRecord: record },
      { gate: 'Deferred', qty: 3, parent: 'j' },
    ]).total,
  ).toEqual({ new: 1, backfill: 1, unknown: 0 });
});

it('C03 requires independent receipt before creating the employee', async () => {
  const { recordArrival, receiveHire } = await import('./v2/model.js');
  const db = seed(),
    c = db.candidates[2],
    j = db.jobs[2];
  c.stage = 'Hired';
  c.onboarding = { status: 'Pending', start: date() };
  j.requesterId = 'hiring_manager';
  recordArrival(db, c.id, policyFor(db, 'ta_manager'), date(), 'HR-1', { documents: true });
  expect(c.workerId).toBeUndefined();
  expect(() => receiveHire(db, c.id, policyFor(db, 'ta_manager'))).toThrow();
  const before = structuredClone(db),
    hm = policyFor(before, 'hiring_manager');
  receiveHire(db, c.id, hm);
  assertWrite(before, db, hm);
  expect(c.workerId).toBeTruthy();
});

it('C14 preserves the closed period and appends a reasoned correction', async () => {
  const { closeMonth } = await import('./v2/reportPeriods.js');
  const db = seed(),
    a = policyFor(db, 'cpo');
  db.jobs[2].approvalRecord = {
    count: 2,
    at: new Date(2025, 0, 5).getTime(),
    kinds: ['backfill', 'new'],
  };
  closeMonth(db, a, '2025-01', 'Reconciled', date());
  db.jobs[2].approvalRecord.kinds[0] = 'new';
  expect(() => closeMonth(db, a, '2025-01', '', date())).toThrow();
  closeMonth(db, a, '2025-01', 'Reclassified', date());
  expect(db.reportPeriods.map((p) => p.version)).toEqual([1, 2]);
  expect(approvalCounts(db.reportPeriods[0].rows).total.backfill).toBe(1);
  expect(approvalCounts(db.reportPeriods[1].rows).total.new).toBe(2);
});

it('C05 C11 separates project recruiting fees from direct costs', () => {
  const j = { monthly: 4000, months: 2, chargeLimits: { agency: 100 }, bonusLimit: 100 };
  const decision = offerRoute({ rules: { overhead: 0 } }, j, 2000, 2200, 100, { agency: 100 });
  expect(decision.dm).toBeCloseTo(48.75);
  expect(decision.margin).toBeCloseTo(47.5);
  expect(decision.exception).toBe(false);
});

it.each([undefined, null, '', -1, NaN])('no estimated offer margins when overhead is %s', overhead => {
  const db = seed();
  const j = { monthly: 4000, policySnapshot: { ...financialPolicy(db, {}), overhead } };
  expect(offerRoute(db, j, 2000, 2200)).toMatchObject({
    route: 'blocked', status: 'unknown', dm: null, margin: null,
  });
});

it('treats explicitly configured zero overhead as a valid rate', () => {
  const db = seed();
  db.rules.overhead = 0;
  expect(offerRoute(db, {monthly: 4000}, 2000, 2200)).toMatchObject({
    route: 'cpo', status: 'target', dm: 50, margin: 50,
  });
});
