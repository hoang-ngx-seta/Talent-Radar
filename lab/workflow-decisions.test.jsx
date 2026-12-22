import {prepareInterview,approvedExample} from './offerFixture.js';
import { it, expect } from 'vitest';
import {
  seed,
  offerDecision,
  finishOnboarding,
  applyMove,
  reviewMove,
  withdrawHire,
  date,
  closeJob,
  finalizeCancellation,
  decideInterview,
  waiveCard,
  submitRound,
  samePerson,
  book,
} from './v2/model.js';
import {
  rejectTo,
  scoreFit,
  suggestJobs,
  rescoreJob,
  offerRoute,
  completeHandoff,
  stuck,
} from './v2/candidateFlow.js';
import { policyFor, assertWrite } from './v2/access.js';
import { transition, executiveReview, extendHold } from './v2/workflow.js';
import { capacityWindow, holdDeadline } from './v2/capacity.js';
import { talent, nearTalent, sourceNeedsCEO } from './v2/decision.js';
import { internalMatch } from './v2/internalMatch.js';
import { progress } from './v2/evaluation.js';

function request() {
  const db = seed(),
    j = db.jobs[6];
  Object.assign(j, {
    selected: [],
    qty: 5,
    monthly: 10000,
    skills: ['Specialist'],
    talentIds: [],
    checked: [],
    low: 1000,
    high: 2000,
  });
  return { db, j };
}
function approve(db, j, cost, params = {}) {
  return transition(db, j.id, 'CPO', { status: 'Budgeted', funded: j.qty, cost, ...params });
}
it.each([
  [7001, 'CEO'],
  [7000, 'CEO'],
  [6501, 'CEO'],
  [6500, 'Approved'],
  [5800, 'Approved'],
])('routes unrounded cost %s with CPO rationale below 35%', (cost, gate) => {
  const { db, j } = request();
  db.rules={...db.rules,margin:35};
  if (cost > 6500) expect(() => approve(db, j, cost)).toThrow('Reason');
  expect(approve(db, j, cost, { cpoNote: cost > 6500 ? 'Pilot' : '' })).toBe(gate);
});
it.each(['TA Manager', 'Hiring Manager', 'Deferred', 'Declined'])(
  'keeps the original counts and clears old terms for %s',
  (remainder) => {
    const { db, j } = request();
    approve(db, j, 5000, { funded: 3, partialReason: 'Budget', remainder, deferUntil: date(3) });
    expect(j.finalDecision.role).toBe('CPO');
    expect(j.qty).toBe(3);
    expect(db.jobs.at(-1)).toMatchObject({
      gate: remainder,
      qty: 2,
      partial: { asked: 5, approved: 3 },
      high: null,
      budget: null,
    });
  },
);
it('requires HM confirmation below minimum and denies TA rejection', () => {
  const { db, j } = request();
  j.minPeople = 4;
  approve(db,j,5000,{funded:3,partialReason:'Limit'});expect(j.gate).toBe('Hiring Manager');
  expect(j.qty).toBe(5);
  j.gate = 'TA Manager';
  expect(() => transition(db, j.id, j.gate, { decision: 'decline', reason: 'No' })).toThrow(
    'Access',
  );
});
it('retains the original hold on escalation, allows one extension and returns expired holds', () => {
  const db = seed(),
    j = db.jobs[6];
  const friday = new Date(2026, 11, 18, 10);
  expect(new Date(holdDeadline(['2026-12-21'], +friday)).getDate()).toBe(24);
  const until = (j.holdUntil = Date.now() + 5000);
  approve(db, j, 2900, { escalate: true, cpoNote: 'Risk' });
  expect(j.holdUntil).toBe(until);
  const rm = policyFor(db, 'ta_manager');
  extendHold(db, j, 2, rm, 'Client meeting');
  expect(() => extendHold(db, j, 1, rm, 'More')).toThrow();
  j.holdUntil = Date.now() - 1;
  transition(db, j.id, 'CEO', {reason:'Approved risk'});
  expect(j.gate).toBe('TA Manager');
  expect(j.filled).toBe(0);
});
it('keeps CEO questions separate from commitments and routes directly back to HM', () => {
  const db = seed(),
    j = db.jobs[7];
  executiveReview(db, j.id, 'question', 'Date?', policyFor(db, 'ceo'));
  expect(j.gate).toBe('CEO');
  expect(() => transition(db, j.id, 'CEO', { decision: 'returnHM' })).toThrow('Reason');
  transition(db, j.id, 'CEO', { decision: 'returnHM', reason: 'Date' });
  expect(j.gate).toBe('Hiring Manager');
});
it('prices a signing bonus using the active floor while retaining approved terms', () => {
  const db = { rules: { ...seed().rules, margin: 40, overhead: 0 } },
    j = { monthly: 10000, budget: 6000, status: 'Budgeted' };
  expect(offerRoute(db, j, 6000).route).toBe('cpo');
  expect(offerRoute(db, j, 6000, 6000, 1).route).toBe('cpo');
  expect(sourceNeedsCEO(db, j, 6001)).toBe(true);
});
function opening() {
  const db = seed(),
    c = db.candidates[2],
    j = db.jobs[2];
  j.qty = j.filled + 1;
  Object.assign(c, {
    seat: 1,
    offer: { state: 'Approved', route:'recruiter', salary: 2000, expires: date(), start: date(), checks: true },
  });
  approvedExample(c);
  const evidence=prepareInterview(db,c.id);
  const act = (state) => offerDecision(db, c.id, state, evidence, 'Recruiter');
  return { db, j, c, act };
}
it('rechecks pipeline limits at send, including the authorized write', () => {
  const { db, j, act } = opening();
  j.demandType = 'Pipeline'; j.commercialStatus='Pipeline';
  expect(() => act('Sent')).toThrow('Pending contract');
  j.pipelineApproval = { by: 'CEO', until: date(-1), seats: 1, amount: 2000, fallback: 'Bench' };
  expect(() => act('Sent')).toThrow('Pending contract');
  Object.assign(j.pipelineApproval, { until: date(), amount: 1999 });
  expect(() => act('Sent')).toThrow('Pending contract');
  j.pipelineApproval.amount = 2000;
  expect(()=>act('Sent')).toThrow('Pending contract');
  j.commercialStatus='Signed';
  const before = structuredClone(db);
  act('Sent');
  expect(j.pipelineApproval.seats).toBe(1);
  assertWrite(before, db, policyFor(before, 'recruiter'));
});
it('locks the last seat before checks and revalidates previously opened moves', () => {
  const { db, j, c, act } = opening();
  const m = applyMove(db, j.id, 'p0', 'Transfer');
  c.seat = m.seat;
  act('Sent');
  for (const state of ['Sent', 'Accepted']) {
    if (state === 'Accepted') act(state);
    expect(() => applyMove(db, j.id, 'p1', 'Apply')).toThrow();
    expect(() => reviewMove(db, m.id, 'Hiring Manager', 'receive')).toThrow();
    expect(c.offer.state).toBe(state);
  }
});
it('reopens exactly once and retains standby evidence', () => {
  const { db, j, c, act } = opening(),
    other = db.candidates.find((x) => x.job === j.id && x !== c);
  c.offer.checks = false;
  act('Sent');
  act('Accepted');
  expect(other.standby.winner).toBe(c.id);
  withdrawHire(db, c.id, 'Changed plans');
  expect(other.job).toBe(j.id);
  expect(other.standby).toBeUndefined();
  expect(() => withdrawHire(db, c.id, 'Again')).toThrow();
  expect(j.filled).toBe(j.qty - 1);
});
it.each(['Pending', 'Withdrawn', 'Expired', 'Contacted'])(
  'blocks use of %s profiles including stale scores',
  (state) => {
    const db = seed(),
      c = db.candidates[18],
      j = db.jobs.find((x) => x.id === c.job);
    c.fit = { score: 100 };
    if (state === 'Expired') c.retainUntil = date(-1);
    else if (state === 'Contacted') c.origin = state;
    else c.consent = state;
    expect(scoreFit(c, j)).toBeNull();
    expect(suggestJobs(c, db.jobs)).toEqual([]);
    expect([...talent(db, j), ...nearTalent(db, j)].some((x) => x.id === c.id)).toBe(false);
    rescoreJob(db, j.id);
    expect(c.fit).toBeUndefined();
    expect(() => rejectTo(db, c.id, 'Test', 'Talent Pool')).toThrow();
  },
);
it('does not merge on name and birth date', () => {
  const p = { name: 'Alex', birthday: '2000-01-01' };
  expect(samePerson(p, { ...p })).toBe(false);
});
it('checks time boundaries and releases only the cancelled allocation', () => {
  const db = seed(),
    p = db.people[0],
    j = db.jobs[0];
  j.requiredPct = 50;
  j.endDate = date(180);
  book(db, p.id, { project: 'Other', start: date(), pct: 50 });
  book(db, p.id, { job: j.id, start: j.due, pct: 50 });
  expect(capacityWindow(p, j.endDate, j.endDate).free).toBe(0);
  expect(capacityWindow(p, date(181), date(181)).free).toBe(50);
  closeJob(db, j.id, 'Cancelled', 'Client');
  finalizeCancellation(db, j.id, 'CPO', date());
  expect(capacityWindow(p, j.due, j.endDate).free).toBe(50);
  expect(p.allocationHistory.at(-1).job).toBe(j.id);
});
it('keeps submitted scorecards and requires independent review for unanimous no hire', () => {
  const j = { id: 'job', requesterId: 'HM' },
    m = {
      criteria: ['Java'],
      panel: [{ user_id: 'a' }, { user_id: 'b' }, { user_id: 'c', optional: true, due: date(-1) }],
      cards: {},
    };
  for (const id of ['a', 'b'])
    m.cards[id] = {
      result: 'pass',
      recommendation: id === 'a' ? 'Hire' : 'Next round',
      scores: [{ criterion: 'Java', evidence: 'Code' }],
    };
  expect(() => waiveCard(m, j, 'HM', 'a', 'Late')).toThrow();
  waiveCard(m, j, 'HM', 'c', 'Late');
  submitRound(m);
  expect(() => decideInterview(m, j, 'Other', 'Hire', 'OK')).toThrow();
  decideInterview(m, j, 'HM', 'Hire', 'Strong code');
  expect(m.cards.b.recommendation).toBe('Next round');
  Object.values(m.cards).forEach((x) => (x.recommendation = 'No hire'));
  expect(() => decideInterview(m, j, 'HM', 'Hire', 'OK')).toThrow('Independent');
});
it('keeps verified level but requests reassessment after 24 months', () => {
  const p = { ...seed().people[0], skills: ['Java'], levels: { Java: 4 }, assessed: date(-1100) };
  const m = internalMatch(p, { skills: ['Java'], minimum: { Java: 4 }, due: date() });
  expect(m.verify).toContain('Java');
  expect(p.levels.Java).toBe(4);
});
it('keeps stage and activity thresholds separate', () => {
  const db = seed(),
    c = db.candidates[0];
  c.meeting = null;
  c.since = date(-6);
  db.rules = { recruitment: { stale: 10, stage: 5 } };
  expect(stuck(db).find((x) => x.c === c).to).toBe('Recruiter');
});
it('starts billing only after arrival and actual PM confirmation', () => {
  const { db, j, c, act } = opening();
  c.offer.checks = false;
  act('Sent');
  act('Accepted');
  c.onboarding.start = date(1);
  expect(() => finishOnboarding(db, c.id, { documents: true })).toThrow();
  c.onboarding.start = date();
  finishOnboarding(db, c.id, { documents: true });
  const bill = () => completeHandoff(db, c.id, 'finance', ['cpo'], 'f');
  expect(bill).toThrow();
  completeHandoff(db, c.id, 'pm', ['hiring_manager'], j.requesterId || 'hiring_manager');
  bill();
  expect(progress(db, j, date())['Confirmed billable']).toBe(1);
});

it('isolates role grants on different projects for both reads and writes', () => {
  const db = seed();
  db.directory = [
    {
      id: 'combined',
      name: 'Owner',
      roles: ['cpo', 'hiring_manager'],
      scope: 'all',
      roleProjects: { cpo: ['Aeris'], hiring_manager: ['AVIA'] },
    },
  ];
  const a = policyFor(db, 'combined');
  expect(a.data.jobs.find((j) => j.id === 'j0').budget).toBeGreaterThan(0);
  expect(a.data.jobs.find((j) => j.id === 'j1').budget).toBeUndefined();
  const next = structuredClone(db);
  next.jobs[1].budget = 1000;
  expect(() => assertWrite(db, next, a)).toThrow('Access');
});
it('limits delegation by job and expiry', () => {
  const { db, j } = request();
  j.delegate = { id: 'cover', job: j.id, by: 'cpo', until: Date.now() + 10000 };
  db.directory = [
    { id: 'cover', name: 'Cover', roles: ['cpo'], scope: 'project', values: ['Aeris'] },
  ];
  const next = structuredClone(db);
  approve(next, next.jobs[6], 5800, { actor: 'Cover', identity: 'cover' });
  assertWrite(db, next, policyFor(db, 'cover'));
  expect(next.jobs[6].history.at(-1).delegatedBy).toBe('cpo');
  j.delegate.until = Date.now() - 1000;
  expect(() => assertWrite(db, next, policyFor(db, 'cover'))).toThrow();
});
it('keeps a self application private until employee confirmation and routes a disputed release to CEO', () => {
  const db = seed(),
    p = db.people[0],
    j = db.jobs[0];
  j.requesterId = 'receiving';
  j.requiredPct = 50;
  book(db, p.id, { project: 'Other', start: date(), pct: 50 });
  p.assignments[0].managerId = 'original';
  db.directory = [{ id: 'original', name: 'Original', roles: ['hiring_manager'], scope: 'all' }];
  const m = applyMove(db, j.id, p.id, 'Development');
  const review = (actor, role, action) =>
    reviewMove(db, m.id, role, action, 'Schedule', false, actor);
  expect(policyFor(db, 'original').data.moves).toHaveLength(0);
  expect(() => review('original', 'Hiring Manager', 'receive')).toThrow();
  review('receiving', 'Hiring Manager', 'receive');
  expect(policyFor(db, 'original').data.moves).toHaveLength(0);
  review(p.id, 'Member', 'confirm');
  expect(policyFor(db, 'original').data.moves).toHaveLength(1);
  expect(() => review('receiving', 'Hiring Manager', 'release')).toThrow();
  review('original', 'Hiring Manager', 'reject');
  expect(m.state).toBe('Delivery review');
  review('ceo', 'CEO', 'resolve');
  expect(p.assignments).toHaveLength(1);
  review('original', 'Hiring Manager', 'release');
  expect(p.assignments.at(-1).pct).toBe(50);
  expect(m.history.at(-1).actor).toBe('original');
});
it('blocks another send for a reserved seat even with spare headcount', () => {
  const { db, j, c, act } = opening();
  j.qty += 1;
  const other = { ...structuredClone(c), id: 'parallel' };
  db.candidates.push(other);
  act('Sent');
  expect(() => offerDecision(db, other.id, 'Sent', {}, 'Recruiter')).toThrow();
  expect(other.offer.state).toBe('Approved');
});
it('does not lose an outstanding offer during cancellation', () => {
  const { db, j, c, act } = opening();
  act('Sent');
  closeJob(db, j.id, 'Cancelled', 'Project lost');
  expect(c.offer.state).toBe('Sent');
  expect(() => finalizeCancellation(db, j.id, 'CPO', date())).toThrow();
  act('Declined');
  finalizeCancellation(db, j.id, 'CPO', date());
  expect(j.gate).toBe('Cancelled');
});

it('requires explicit rights for a CV even before an ID exists', () => {
  expect(scoreFit({ skills: ['Java'] }, { skills: ['Java'] })).toBeNull();
  const db = seed(),
    c = db.candidates[0];
  c.rights.future = false;
  expect(() => rejectTo(db, c.id, 'Not selected', 'Talent Pool')).toThrow();
  expect(c.stage).toBe('Interview');
});
it('erases scores and contact data atomically and marks linked records for review', () => {
  const db = seed(),
    c = db.candidates[0];
  Object.assign(c, {
    email: 'applicant@example.test',
    person: 'P1',
    fit: { score: 98 },
    cvText: 'private',
  });
  db.candidates[1].person = 'P1';
  const next = structuredClone(db);
  rejectTo(next, c.id, 'Request', 'Erase data');
  assertWrite(db, next, policyFor(db, 'ta_manager'));
  expect(next.candidates[1].erasureReview.owner).toBe('HR Operations');
  for (const key of ['email', 'cvText', 'fit', 'person', 'cards'])
    expect(next.candidates[0][key]).toBeUndefined();
});
it('requires HM to consider a different team at equal FTE before approval', () => {
  const { db, j } = request();
  Object.assign(j, { gate: 'TA Manager', qty: 1, requiredPct: 100 });
  const propose = (pct) =>
    transition(db, j.id, 'TA Manager', {
      decision: 'reshape',
      count: 2,
      pct,
      reason: 'Two specialists',
    });
  expect(() => propose(75)).toThrow();
  expect(propose(50)).toBe('Hiring Manager');
  expect(j.qty).toBe(1);
  expect(j.alternative).toMatchObject({ qty: 2, requiredPct: 50 });
});
it('restores only the applications paused by the failed offer', () => {
  const { db, j, c, act } = opening();
  c.person = 'worker';
  const sibling = db.candidates[0];
  sibling.person = c.person;
  const unrelated = db.candidates[1];
  Object.assign(unrelated, {
    person: c.person,
    stage: 'Paused',
    pausedBy: j.id,
    pauseOffer: 'other',
  });
  act('Sent');
  act('Accepted');
  expect(sibling.stage).toBe('Paused');
  offerDecision(db, c.id, 'Failed', { reason: 'Review' }, 'TA Manager');
  expect(sibling.stage).toBe('Interview');
  expect(sibling.reconfirm).toBe(true);
  expect(unrelated.stage).toBe('Paused');
});
