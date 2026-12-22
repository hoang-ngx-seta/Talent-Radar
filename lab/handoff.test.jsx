import {prepareInterview} from './offerFixture.js';
import { it, expect } from 'vitest';
import { date, seed, advance, offerDecision, finishOnboarding } from './v2/model.js';
import { acknowledge, nextStep, saveScreen } from './v2/hiringSteps.js';
import { assertWrite, policyFor } from './v2/access.js';
import { assign, alerts } from './v2/recruiting.js';
it('acknowledges an approved assignment only for its owner and resets it on reassignment', () => {
  const db = seed(),
    next = structuredClone(db);
  expect(() => acknowledge(db, 'j0', 'Mai Tran')).toThrow();
  expect(() => acknowledge(db, 'j6', 'Linh Pham')).toThrow();
  acknowledge(next, 'j0', 'Linh Pham');
  assertWrite(db, next, policyFor(db, 'recruiter'));
  expect(() => acknowledge(next, 'j0', 'Linh Pham')).toThrow();
  const other = structuredClone(next);
  assign(other, other.jobs[0], 'Mai Tran');
  assertWrite(next, other, policyFor(next, 'ta_manager'));
  expect(other.jobs[0].receivedAt).toBeUndefined();
});
it('retains private recruiter evidence, surfaces follow-up and clears it on progression', () => {
  const db = seed(),
    next = structuredClone(db),
    c = next.candidates[13];
  saveScreen(
    next,
    c.id,
    { verified0: 'on', summary: 'Code sample', follow: date(), decision: 'Proceed' },
    'Linh Pham',
  );
  assertWrite(db, next, policyFor(db, 'recruiter'));
  expect(c.stage).toBe('Screening');
  expect(c.screen.skills).toEqual(['AWS']);
  expect(
    policyFor(next, 'hiring_manager').data.candidates.find((x) => x.id === c.id).screen,
  ).toBeUndefined();
  const due = () =>
    alerts({ db: next, jobs: next.jobs, candidates: next.candidates, allowed: () => true }).some(
      (x) => x.label === 'Screening follow-up due' && x.name === c.name,
    );
  expect(due()).toBe(true);
  advance(next, c.id, 'Interview');
  expect(due()).toBe(false);
  expect(() => saveScreen(next, c.id, { summary: 'x', decision: 'Hold' }, 'Linh Pham')).toThrow();
});
it('uses TA recruitment deadline for near-deadline risk even if staffing starts later', () => {
  const db = seed(),
    job = { ...db.jobs[0], due: date(30), targetDate: date(2) };
  expect(
    alerts({ db, jobs: [job], candidates: [], allowed: () => true }).some(
      (a) => a.label === 'No finalist near deadline',
    ),
  ).toBe(true);
});
it('routes interview decisions to missing panel scores, next round and offer preparation', () => {
  const j = { gate: 'Approved', qty: 1, filled: 0, rounds: ['Technical', 'Client'] };
  const c = {
    stage: 'Interview',
    meeting: date(-2),
    status: 'Completed',
    result: 'pass',
    round: 'Technical',
    panel: [{ user_id: 'p0' }],
  };
  expect(nextStep(c, j)).toBe('Collect scorecards');
  c.cards = { p0: { rating: 4 } };
  expect(nextStep(c, j)).toBe('Arrange next round');
  expect(
    nextStep({ ...c, previousMeetings: [c], round: 'Client', recommendation: 'Hire' }, j),
  ).toBe('Prepare offer');
});
it('keeps verification with TA and stops showing pending checks after hire', () => {
  const db = seed(),
    c = db.candidates[2],
    j = db.jobs[2];
  const act = (s, r, v = {}) => offerDecision(db, c.id, s, v, r);
  act('Draft', 'TA Manager', { expires: date(), start: date(), salary: 1900, checks: true });
  act('Approved', 'CPO');
  expect(nextStep(c, j)).toBe('Send approved offer');
  act('Sent', 'Recruiter',prepareInterview(db,c.id));
  act('Accepted', 'Recruiter');
  expect(nextStep(c, j)).toBe('Checks pending');
  expect(() => act('Passed', 'Recruiter', { reason: 'ok' })).toThrow();
  act('Passed', 'TA Manager', { reason: 'ok' });
  expect(nextStep(c, j)).toBe('Review onboarding');
  j.endDate = date(-1);
  expect(() =>
    finishOnboarding(db, c.id, {
      workspace: true,
      documents: true,
      equipment: true,
      orientation: true,
      access: true,
    }),
  ).toThrow();
});
import { nextRound } from './v2/hiringSteps.js';
it('selects the first unpassed required interview round', () => {
  const j = { rounds: ['Technical', 'Client'] },
    c = { round: 'Technical', status: 'Completed', result: 'pass' };
  expect(nextRound(c, j)).toBe('Client');
  expect(nextRound({ ...c, result: 'fail' }, j)).toBe('Technical');
});
it('blocks new CVs on a reserved Talent Pool seat or a position still awaiting approval', () => {
  const db = seed();
  Object.assign(db.jobs[0], { sources: { 1: 'c18' }, talentIds: ['c18'], workflow: true });
  const recruiter = policyFor(db, 'recruiter');
  for (const job of ['j0', 'j6']) {
    const n = structuredClone(db);
    n.candidates.push({ id: 'wrongSeat', stage: 'Attached', job, seat: 1 });
    expect(() => assertWrite(db, n, recruiter)).toThrow();
  }
});
