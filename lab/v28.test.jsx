import { it, expect } from 'vitest';
import { date, seed } from './v2/model.js';
import { policyFor, assertWrite } from './v2/access.js';
import { applyJoining, jobCounts } from './v2/joining.js';

function scenario(project = 'Aeris') {
  const db = seed(),
    j = db.jobs[0],
    c = db.candidates[0];
  Object.assign(j, {
    gate: 'Approved',
    project,
    qty: 1,
    filled: 1,
    owner: 'Linh Pham',
    requesterId: 'hiring_manager',
    taken: [1],
  });
  Object.assign(c, {
    stage: 'Hired',
    status: 'Completed',
    job: j.id,
    owner: j.owner,
    seat: 1,
    offer: { state: 'Accepted' },
    onboarding: { status: 'Pending', start: date(-1) },
  });
  db.candidates = [c];
  function act(role, action, day = '', note = 'reference') {
    const before = structuredClone(db),
      a = policyFor(before, role);
    applyJoining(db, a, { action, id: action === 'close' ? j.id : c.id, day, note });
    assertWrite(before, db, a);
  }
  return { db, j, c, act };
}
const hm = 'hiring_manager',
  rec = 'recruiter',
  tam = 'ta_manager';
it.each([
  ['Aeris', hm, rec],
  ['', rec, hm],
])('JN1 / JN2 / KP2 %s uses actual month once without creating workers', (project, who, other) => {
  const { db, j, c, act } = scenario(project);
  c.email = 'duplicate@example.org';
  db.people.push({ email: c.email, id: 'existing', assignments: [] });
  const people = structuredClone(db.people);
  expect(() => act(other, 'join', date())).toThrow();
  expect(() => act(tam, 'join', date())).toThrow();
  expect(() => act(who, 'join', date(1))).toThrow();
  expect(() => act(who, 'join', '2026-02-30')).toThrow();
  expect(jobCounts(db, j)).toMatchObject({ joined: 0, commitments: 1 });
  act(who, 'join', date(-40));
  expect(c.onboarding.placement.period).toBe(date(-40).slice(0, 7));
  expect(c.onboarding.workVerity.status).toBe('Verify identity');
  expect(db.people).toEqual(people);
  expect(jobCounts(db, j)).toMatchObject({ joined: 1, commitments: 0 });
  expect(() => act(who, 'join', date())).toThrow();
  expect(j.gate).toBe('Approved');
  expect(() => act(who, 'close')).toThrow();
  act(tam, 'close');
  expect(j.requestStatus).toBe('S10');
});
it('JN3 retains the seat until verification and independent TAM release', () => {
  const { j, c, act } = scenario();
  act(rec, 'absent');
  act(rec, 'delay', date(4));
  expect(() => act(hm, 'join', date())).toThrow();
  act(tam, 'reject');
  expect(() => act(tam, 'release')).toThrow();
  act(rec, 'verified');
  expect(j.filled).toBe(1);
  expect(() => act(rec, 'release')).toThrow();
  act(tam, 'release');
  expect(j.filled).toBe(0);
  expect(c.stage).toBe('Withdrawn');
  expect(() => act(tam, 'release')).toThrow();
});
it('JN3 changes the planned day only after approval', () => {
  const { j, c, act } = scenario();
  act(rec, 'absent');
  act(rec, 'delay', date(4));
  expect(c.onboarding.start).toBe(date(-1));
  act(tam, 'approve');
  expect(c.onboarding.start).toBe(date(4));
  expect(j.filled).toBe(1);
  expect(c.onboarding.placement).toBeUndefined();
});
it('HC4 blocks open appointments and keeps a sibling job open', () => {
  const { db, j, c, act } = scenario();
  j.requestId = 'R';
  db.jobs[1].requestId = 'R';
  act(hm, 'join', date());
  c.meeting = date() + 'T10:00';
  c.status = 'Scheduled';
  expect(() => act(tam, 'close')).toThrow();
  c.status = 'Completed';
  act(tam, 'close');
  expect(j.gate).toBe('Filled');
  expect(j.requestStatus).toBeUndefined();
});

import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './v2/main.jsx';
import { hiddenReason, profileCommand, afterMonths } from './v2/profilePolicy.js';
import { scoreFit } from './v2/candidateFlow.js';

it('HN / Joined persists from the HM modal and survives upgrade', async () => {
  const { db, c } = scenario();
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(db));
  history.replaceState(
    {},
    '',
    '/onboarding?role=hiring_manager&modal=onboard&id=' + c.id + '&lang=en',
  );
  render(<App />);
  await userEvent.type(screen.getByLabelText('Arrival evidence'), 'HR reference');
  await userEvent.click(screen.getByRole('button', { name: 'Confirm arrival' }));
  const saved = JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2'));
  expect(saved.candidates[0].onboarding.status).toBe('Completed');
  expect(saved.people).toHaveLength(db.people.length);
});

function profile() {
  const { db, c, j } = scenario();
  c.stage = 'Screening';
  delete c.onboarding;
  delete c.offer;
  j.filled = 0;
  c.person = 'p';
  c.finder = 'Original';
  c.createdBy = 'creator';
  const other = structuredClone(c);
  other.id = 'other';
  db.candidates.push(other);
  function act(role, action, value = '', note = 'reason', evidence = 'file') {
    const before = structuredClone(db),
      a = policyFor(before, role);
    profileCommand(db, a, { id: c.id, action, value, note, evidence });
    assertWrite(before, db, a);
  }
  return { c, j, db, other, act };
}
it('CA7 hides on day 31, withdrawal or expiry and keeps leap-year boundaries', () => {
  const { db, c } = profile();
  expect(afterMonths('2024-02-29', 24)).toBe('2026-02-28');
  c.consent = 'Pending';
  c.applied = date(-30);
  expect(hiddenReason(c)).toBeUndefined();
  c.applied = date(-31);
  expect(hiddenReason(c)).toBe('pending');
  c.consent = 'Withdrawn';
  expect(policyFor(db, tam).data.candidates.some((x) => x.id === c.id)).toBe(false);
  c.consent = 'Granted';
  c.retainUntil = date(-1);
  expect(hiddenReason(c)).toBe('expired');
  expect(scoreFit(c, db.jobs[0])).toBeNull();
});
it('CA7 requires a reason and admin decision and retains the underlying record', () => {
  const { db, c, act, other } = profile();
  expect(() => act(rec, 'delete', '', ' ')).toThrow();
  act(rec, 'delete');
  expect(() => act(tam, 'approveDeletion')).toThrow();
  expect(policyFor(db, 'super_admin').data.deletionQueue.length).toBeGreaterThan(0);
  act('super_admin', 'approveDeletion');
  expect(other.erasureReview.status).toBe('approved');
  expect(c.name).toBeTruthy();
  expect(policyFor(db, rec).data.candidates).toHaveLength(0);
  expect(scoreFit(c, db.jobs[0])).toBeNull();
});
it('CA5/6 TAM decides level, removal does not restore other applications', () => {
  const { c, other, act, j } = profile();
  expect(() => act(rec, 'blacklist', 'severe', 'reason', '')).toThrow();
  act(rec, 'blacklist', 'severe');
  expect(() => act(rec, 'approve', 'light')).toThrow();
  act(tam, 'approve', 'light');
  expect(c.blacklist.until).toBe(afterMonths(date(), 3));
  expect(scoreFit(c, j)).toBeNull();
  act(rec, 'remove');
  act(tam, 'approve');
  expect(c.suspended).toBe(true);
  act(rec, 'restore');
  expect(c.suspended).toBeUndefined();
  expect(other.suspended).toBe(true);
});
it('KP1 changes sourcing once across applications without transferring ownership', () => {
  const { c, other, act } = profile();
  act(rec, 'finder', 'New');
  expect(c.finder).toBe('Original');
  act(tam, 'approve');
  expect(other.finder).toBe('New');
  expect(c.createdBy).toBe('creator');
  expect(c.owner).toBe('Linh Pham');
  expect(() => act(tam, 'approve')).toThrow();
});

import { setWeights, rescoreJob } from './v2/candidateFlow.js';
it('AI1 V28 reference example scores 71.79 with 60% evidence and skips unknowns', () => {
  const j = { id: 'j', skills: ['Go', 'AWS'], bonus: ['Redis', 'Kafka'], minYears: 5 };
  const c = { consent: 'Granted', skills: ['Go'], skillEvidence: { Redis: 'Not Met' }, years: 4 };
  expect(scoreFit(c, j)).toMatchObject({ score: 71.79, coverage: 60 });
  expect(scoreFit({ consent: 'Granted' }, j)).toMatchObject({ score: null, coverage: 0 });
  expect(scoreFit({ ...c, rights: { ai: false, application: true } }, j)).toBeNull();
});
it('AI1 persists weight versions and prevents unauthorized edits', () => {
  const { db, c, j } = profile();
  Object.assign(j, { skills: ['Java'], grade: 'Senior', languages: [], bonus: [] });
  Object.assign(c, { skills: ['Java'], seniority: 'Junior' });
  c.fit = scoreFit(c, j);
  rescoreJob(db, j.id);
  const before = structuredClone(db);
  const a = policyFor(before, tam);
  const weights = { skills: 50, level: 50, experience: 0, language: 0, domain: 0 };
  expect(() => setWeights(db, policyFor(before, rec), j.id, weights)).toThrow();
  expect(() => setWeights(db, a, j.id, { ...weights, level: 40 })).toThrow();
  expect(() => setWeights(db, a, j.id, weights)).toThrow();
  setWeights(db, a, j.id, { ...weights, reason: 'New skill focus' });
  expect(j.weightReason).toBe('New skill focus');
  assertWrite(before, db, a);
  expect(c.scoreHistory.at(-1).weightVersion).toBe(1);
  expect(c.fit).toMatchObject({ score: 50, weightVersion: 2 });
});

import { transferApplications } from './v2/recruiting.js';
import { creditRound, eligibleRounds, credited } from './v2/roundCredit.js';
import { offerDecision, locked, applyMove, reviewMove } from './v2/model.js';
import { prepareInterview } from './offerFixture.js';
import { hiringLimit } from './v2/hiringLimits.js';

it('CA3 moves 45 of 50 applications in two groups atomically', () => {
  const { db, c } = profile();
  db.directory = ['A', 'B'].map((id) => ({ id, name: id, roles: ['recruiter'] }));
  db.candidates = Array.from({ length: 50 }, (_, i) => ({ ...structuredClone(c), id: 'id' + i }));
  const before = structuredClone(db);
  const changes = db.candidates
    .slice(0, 45)
    .map((row, i) => ({ id: row.id, owner: i < 30 ? 'A' : 'B' }));
  const a = policyFor(before, tam);
  expect(() =>
    transferApplications(db, a, {
      changes: [...changes, { id: 'other', owner: 'A' }],
      note: 'test',
    }),
  ).toThrow();
  expect(db).toEqual(before);
  transferApplications(db, a, { changes, note: 'offboarding' });
  assertWrite(before, db, a);
  for (const [owner, n] of [
    ['A', 30],
    ['B', 15],
    ['Linh Pham', 5],
  ])
    expect(db.candidates.filter((x) => x.owner === owner)).toHaveLength(n);
  expect(db.candidates.every((x) => x.finder === 'Original')).toBe(true);
});
it('CA4 preserves future pool contact permissions and history', () => {
  const { c, act } = profile();
  c.rights.contact = false;
  expect(() => act(rec, 'follow', date(2))).toThrow();
  c.rights.contact = true;
  act(rec, 'follow', date(2));
  act(rec, 'contacted', 'phone', 'follow-up', 'no response');
  expect(c.followUp.done.by).toBe(rec);
  expect(c.stage).toBe('Screening');
});
it('AP3/4 rechecks expiry and requires independent HM recognition per round', () => {
  const { db, c, j, other } = profile();
  const source = { ...structuredClone(j), id: 'source' };
  db.jobs.push(source);
  other.job = source.id;
  other.status = 'Completed';
  other.round = 'Technical';
  other.meeting = date(-100) + 'T10:00';
  other.result = 'pass';
  j.rounds = ['Technical', 'English'];
  expect(eligibleRounds(db, c, j)).toEqual([]);
  db.roundDays = { Technical: 120 };
  const options = eligibleRounds(db, c, j);
  expect(options).toHaveLength(1);
  const act = (role, action) => {
    const before = structuredClone(db),
      a = policyFor(before, role);
    creditRound(db, a, { ...options[0], id: c.id, action, note: 'evidence' });
    assertWrite(before, db, a);
  };
  act(rec, 'propose');
  expect(() => act(tam, 'approve')).toThrow();
  act(hm, 'approve');
  expect(credited(c, j, 'Technical')).toBe(true);
  expect(credited(c, j, 'English')).toBe(false);
  j.skills = ['Changed'];
  expect(credited(c, j, 'Technical')).toBe(false);
});
it('HC3 and KP2 keep internal commitments separate until receiving manager confirms', () => {
  const db = seed(),
    j = db.jobs[0];
  const m = applyMove(db, j.id, 'p0', 'transfer');
  reviewMove(db, m.id, 'Hiring Manager', 'receive');
  expect(() => reviewMove(db, m.id, 'CPO', 'policy')).toThrow();
  reviewMove(db, m.id, 'Member', 'confirm');
  reviewMove(db, m.id, 'CPO', 'policy');
  const before = structuredClone(db),
    a = policyFor(before, hm);
  const prior = jobCounts(db, j);
  const cmd = { id: m.id, action: 'internal', day: date(), note: 'started' };
  applyJoining(db, a, cmd);
  assertWrite(before, db, a);
  expect(jobCounts(db, j).joined).toBe(prior.joined + 1);
  expect(m.joined.type).toBe('Internal Placement');
  expect(() => applyJoining(db, a, cmd)).toThrow();
});
it('OF3 unknown delivery holds the last seat without counting a confirmed offer', () => {
  const db = seed(),
    j = db.jobs[2],
    c = db.candidates[2];
  j.qty = j.filled + 1;
  prepareInterview(db, c.id);
  offerDecision(
    db,
    c.id,
    'Draft',
    { salary: 1900, expires: date(2), start: date(3) },
    'TA Manager',
  );
  offerDecision(db, c.id, 'Approved', { actor: 'cpo' }, 'CPO');
  const send = (state) =>
    offerDecision(db, c.id, state, { reference: 'proof', version: 1 }, 'Recruiter');
  send('Reserve');
  send('Unknown');
  expect(locked(db, j, c.seat)).toBe(true);
  expect(hiringLimit(db, j)).toMatchObject({ sending: 1, committed: 0, sendable: 0 });
  expect(() => send('Sent')).toThrow();
  send('Delivered');
  expect(hiringLimit(db, j)).toMatchObject({ sending: 0, committed: 1, sendable: 0 });
  expect(() => send('Delivered')).toThrow();
});

import { completionSummary } from './v2/joining.js';
it('KP3 distinguishes pending cancellation from partial and full cancellation', () => {
  const { db, j, c } = scenario();
  j.qty = 5;
  j.gate = 'Cancellation Pending';
  c.onboarding.status = 'Completed';
  db.candidates = [c, { ...c, id: '2' }, { ...c, id: '3' }];
  expect(completionSummary(db, j)).toMatchObject({
    original: 5,
    effective: 5,
    closed: 0,
    remaining: 2,
  });
  j.gate = 'Cancelled';
  expect(completionSummary(db, j)).toMatchObject({
    state: 'partial',
    joined: 3,
    effective: 3,
    original: 5,
    closed: 2,
    remaining: 0,
  });
  db.candidates = [];
  expect(completionSummary(db, j)).toMatchObject({
    state: 'cancelled',
    effective: 0,
    remaining: 0,
  });
});

import { reminderTime, remindersFor } from './v2/reminders.js';
it('NT2 recomputes open reminders from the original date across holidays', () => {
  expect(reminderTime('follow', '2027-01-08', 2, ['2027-01-11'])).toBe(
    +new Date('2027-01-13T00:00:00'),
  );
  expect(reminderTime('blacklist', '2027-01-11', 1)).toBe(+new Date('2027-01-08T00:00:00'));
  const { db, c } = scenario();
  c.onboarding.start = '2027-01-10';
  const d = { db, access: policyFor(db, tam) };
  const now = +new Date('2027-01-08T12:00:00');
  expect(remindersFor(c, d, now)).toHaveLength(1);
  db.rules.notifications = { joining: { offsets: [1, 0] } };
  expect(remindersFor(c, d, now)).toHaveLength(0);
});

it('OF3 O02 checks approved envelope and blocks unsigned addenda', () => {
  const db = seed(),
    j = db.jobs[2],
    c = db.candidates[2];
  prepareInterview(db, c.id);
  j.commercialStatus = 'Pending Signature';
  j.approvalRecord = { count: 1 };
  j.salaryLimit = 1900;
  offerDecision(
    db,
    c.id,
    'Draft',
    { salary: 1900, expires: date(2), start: date(3) },
    'TA Manager',
  );
  offerDecision(db, c.id, 'Approved', { actor: 'cpo' }, 'CPO');
  const send = () =>
    offerDecision(db, c.id, 'Reserve', { reference: 'ref', version: 1 }, 'Recruiter');
  j.pendingAddendum = true;
  expect(send).toThrow();
  delete j.pendingAddendum;
  j.salaryLimit = 1899;
  expect(send).toThrow();
  j.salaryLimit = 1900;
  send();
  expect(c.offer.delivery).toBeTruthy();
});
it('OF4 keeps one commitment during negotiation and prevents recruiter revisions', () => {
  const db = seed(),
    c = db.candidates[2],
    j = db.jobs[2];
  prepareInterview(db, c.id);
  const v = { salary: 1900, high: 2000, expires: date(2), start: date(3) };
  offerDecision(db, c.id, 'Draft', v, 'TA Manager');
  offerDecision(db, c.id, 'Approved', { actor: 'cpo' }, 'CPO');
  offerDecision(db, c.id, 'Sent', { reference: 'ref', version: 1 }, 'Recruiter');
  offerDecision(db, c.id, 'Counter', { reason: 'salary' }, 'Recruiter');
  const revise = (role) =>
    offerDecision(db, c.id, 'Draft', { ...v, salary: 1950, reason: 'salary' }, role);
  expect(() => revise('Recruiter')).toThrow();
  revise('TA Manager');
  expect(hiringLimit(db, j).committed).toBe(1);
  expect(() => offerDecision(db, c.id, 'Accepted', { version: 1 }, 'Recruiter')).toThrow();
  offerDecision(db, c.id, 'Reserve', { reference: 'ref2', version: 2 }, 'Recruiter');
  expect(hiringLimit(db, j)).toMatchObject({ committed: 1, sending: 0 });
  offerDecision(db, c.id, 'FailedSend', { reference: 'bounce', version: 2 }, 'Recruiter');
  expect(hiringLimit(db, j).committed).toBe(1);
});

import { cancellation, finishCancellations } from './v2/cancellation.js';
import { recall } from './v2/recall.js';
import { upgrade } from './v2/model.js';
it('RQ5 blocks simultaneous cancellation, preserves Joined and completes S11 after final obligation', () => {
  const { db, j, c, act } = scenario();
  const cancel = (role, action) => {
    const before = structuredClone(db),
      a = policyFor(before, role);
    cancellation(db, a, { id: j.id, action, note: 'scope' });
    assertWrite(before, db, a);
  };
  cancel(hm, 'request');
  expect(() => cancel(hm, 'approve')).toThrow();
  expect(() => cancel(hm, 'request')).toThrow();
  cancel(hm, 'withdraw');
  expect(j.cancelRequest).toBeUndefined();
  cancel(hm, 'request');
  cancel('cpo', 'approve');
  expect(j.gate).toBe('Cancellation Pending');
  act(hm, 'join', date());
  finishCancellations(db);
  expect(j.requestStatus).toBe('S11');
  expect(c.onboarding.status).toBe('Completed');
});
it.each(['correction', 'unsuitable', 'expired'])(
  'OF5 %s freezes acceptance and releases once',
  (kind) => {
    const { db, c, j } = profile();
    c.stage = 'Offer';
    c.offer = { state: 'Sent', version: 1, expires: date(1), approver: 'CPO' };
    const request = (role, action) => {
      const before = structuredClone(db),
        a = policyFor(before, role);
      recall(db, a, { id: c.id, action, note: 'evidence', version: 1 });
      assertWrite(before, db, a);
    };
    request(tam, kind === 'expired' ? 'correction' : kind);
    expect(() => offerDecision(db, c.id, 'Accepted', { version: 1 }, 'Recruiter')).toThrow();
    if (kind === 'expired') {
      c.offer.expires = date(-1);
      upgrade(db);
      expect(c.offer.state).toBe('Expired');
      expect(c.offer.recall).toBeUndefined();
    } else {
      request('cpo', 'approve');
      expect(c.stage).toBe(kind === 'correction' ? 'Offer' : 'Rejected');
    }
    expect(() => request('cpo', 'approve')).toThrow();
    expect(hiringLimit(db, j).committed).toBe(0);
  },
);

import { reopenOffer } from './v2/model.js';
it('OF4 TAM can reopen a valid V1 only after V2 is returned, without redispatch', () => {
  const db = seed(),
    c = db.candidates[2],
    j = db.jobs[2];
  prepareInterview(db, c.id);
  const v = { salary: 1900, high: 2000, expires: date(2), start: date(3) };
  const decide = (state, role, values = {}) => offerDecision(db, c.id, state, values, role);
  decide('Draft', 'TA Manager', v);
  decide('Approved', 'CPO', { actor: 'cpo' });
  decide('Sent', 'Recruiter', { reference: 'ref', version: 1 });
  decide('Counter', 'Recruiter', { reason: 'terms' });
  decide('Draft', 'TA Manager', { ...v, start: date(4), reason: 'terms' });
  const request = { id: c.id, version: 2, note: 'original terms' };
  const restore = (role) => reopenOffer(db, policyFor(db, role), request);
  expect(() => restore(tam)).toThrow();
  decide('Returned', 'CPO', { reason: 'no' });
  expect(() => restore('recruiter')).toThrow();
  j.cancelRequest = { status: 'pending' };
  expect(() => restore(tam)).toThrow();
  delete j.cancelRequest;
  const before = structuredClone(db);
  restore(tam);
  assertWrite(before, db, policyFor(before, tam));
  expect(c.offer).toMatchObject({
    state: 'Sent',
    version: 1,
    reference: 'ref',
    expires: v.expires,
  });
  expect(hiringLimit(db, j).committed).toBe(1);
  expect(() => restore(tam)).toThrow();
  decide('Counter', 'Recruiter', { reason: 'salary' });
  decide('Draft', 'TA Manager', { ...v, salary: 1950, reason: 'salary' });
  expect(c.offer.version).toBe(3);
});

it.each(['Delivered', 'FailedSend'])(
  'RQ5 resolves unknown delivery exactly once on %s',
  (result) => {
    const db = seed(),
      j = db.jobs[2],
      c = db.candidates[2];
    j.qty = j.filled + 1;
    prepareInterview(db, c.id);
    offerDecision(
      db,
      c.id,
      'Draft',
      { salary: 1900, expires: date(2), start: date(3) },
      'TA Manager',
    );
    offerDecision(db, c.id, 'Approved', { actor: 'cpo' }, 'CPO');
    const send = (state) => {
      const before = structuredClone(db);
      offerDecision(db, c.id, state, { reference: 'proof', version: 1 }, 'Recruiter');
      assertWrite(before, db, policyFor(before, rec));
      upgrade(db);
    };
    send('Reserve');
    send('Unknown');
    j.createdBy = rec;
    cancellation(db, policyFor(db, rec), { id: j.id, action: 'request', note: 'stop' });
    cancellation(db, policyFor(db, 'cpo'), { id: j.id, action: 'approve', note: 'stop' });
    expect(j.gate).toBe('Cancellation Pending');
    send(result);
    expect(() => send(result)).toThrow();
    if (result === 'Delivered') {
      expect(j.gate).toBe('Cancellation Pending');
      send('Declined');
    }
    expect(j.requestStatus).toBe('S11');
  },
);

it('CA3 proposes without moving, requires a separate TAM and preserves concurrent assignments', () => {
  const { db, c, other } = profile();
  function run(role, action, changes) {
    const before = structuredClone(db),
      a = policyFor(before, role);
    const skipped = transferApplications(db, a, { action, changes, note: 'handover' });
    assertWrite(before, db, a);
    return skipped;
  }
  const picks = [c, other].map((x) => ({ id: x.id, from: 'Linh Pham', owner: 'Mai Tran' }));
  run(rec, 'propose', [picks[0]]);
  expect(c.owner).toBe('Linh Pham');
  const review = () => [{ ...picks[0], requestAt: c.transferRequest.at }];
  expect(() => run(rec, 'approve', review())).toThrow();
  run(tam, 'reject', review());
  expect(c.owner).toBe('Linh Pham');
  run(rec, 'propose', [picks[0]]);
  run(tam, 'approve', review());
  expect(c.owner).toBe('Mai Tran');
  expect(run(tam, 'assign', picks)).toEqual([{ id: c.id, reason: 'owner' }]);
  expect(other.owner).toBe('Mai Tran');
  expect(c.ownerHistory).toHaveLength(1);
});
