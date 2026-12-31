import {prepareInterview} from './offerFixture.js';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { App } from './v2/main.jsx';
import {
  advance,
  book,
  coverage,
  date,
  eligible,
  finishOnboarding,
  forecast,
  gap,
  loadOn,
  offerDecision,
  release,
  seed,
  upgrade,
} from './v2/model.js';

beforeEach(() => {
  localStorage.clear();
  history.replaceState({}, '', '/');
  window.scrollTo = vi.fn();
});
it('splits effort across projects, handles boundaries and releases only one allocation', () => {
  const db = seed(),
    p = db.people[0],
    j = db.jobs[0];
  const a = book(db, p.id, { job: j.id, pct: 60, start: date(), end: date(7) });
  expect(gap(j)).toBe(2.4);
  book(db, p.id, { project: 'Delta', pct: 40, start: date(2), end: date(6) });
  expect(loadOn(p, date(2))).toBe(100);
  expect(() =>
    book(db, p.id, { project: 'Zeta', pct: 1, start: date(6), end: date(10) }),
  ).toThrow();
  expect(loadOn(p, date(8))).toBe(0);
  release(db, p.id, a);
  expect(loadOn(p, date(2))).toBe(40);
  expect(gap(j)).toBe(3);
  expect(() => release(db, p.id, a)).toThrow();
});
it('respects proficiency and optimizes shared matches', () => {
  const db = seed(),
    j = db.jobs[0],
    p = db.people[0];
  j.minimum = { AWS: 5 };
  p.levels = { AWS: 3 };
  expect(eligible(p, j)).toBe(false);
  const jobs = [
    { ...j, id: 'a', skills: ['Go'], qty: 1, filled: 0 },
    { ...j, id: 'b', minimum: {}, qty: 1, filled: 0 },
  ];
  const people = [p, { ...p, id: 'other', skills: ['Go'] }];
  expect(coverage(jobs, people).map((x) => x.missing)).toEqual([0, 0]);
});
it('weights only remaining unapproved demand and separates expected income', () => {
  const j = { ...seed().jobs[0], qty: 4, filled: 2, gate: 'CPO', chance: 50, monthly: 1000 };
  expect(forecast([j, { ...j, gate: 'Declined' }])).toMatchObject({ expected: 1, revenue: 1000 });
});
it('distinguishes offer acceptance, reserved seats, actual onboarding, and duplicate attempts', () => {
  const db = seed(),
    c = db.candidates[2],
    j = db.jobs[2],
    n = db.people.length;
  expect(() => advance(db, c.id, 'Hired')).toThrow();
  offerDecision(db, c.id, 'Draft', { start: date(), expires: date(), salary: 2500 }, 'TA Manager');
  // 2500 USD is above the approved 2200 and leaves a 25% margin, so only CEO can approve.
  expect(() => offerDecision(db,c.id,'Approved',{},'CEO')).toThrow();
  offerDecision(db,c.id,'Approved',{},'CPO');
  offerDecision(db,c.id,'Approved',{reason:'Exception'},'CEO');
  offerDecision(db, c.id, 'Sent', prepareInterview(db,c.id), 'Recruiter');
  offerDecision(db, c.id, 'Accepted', {}, 'Recruiter');
  expect(db.people).toHaveLength(n);
  expect(gap(j)).toBe(2);
  expect(() => finishOnboarding(db, c.id, {})).toThrow();
  finishOnboarding(db, c.id, {
    workspace: true,
    orientation: true,
    documents: true,
    equipment: true,
    access: true,
  });
  expect(db.people).toHaveLength(n + 1);
  expect(() =>
    finishOnboarding(db, c.id, {
      workspace: true,
      orientation: true,
      documents: true,
      equipment: true,
      access: true,
    }),
  ).toThrow();
});
it('does not erase old data on upgrade', () => {
  const db = seed();
  db.log.push({ msg: 'keep' });
  expect(upgrade(upgrade(db)).log).toHaveLength(1);
});
it('shows sample planning controls only to eligible roles', async () => {
  history.replaceState({}, '', '/allocation?lang=vi');
  render(React.createElement(App));
  await userEvent.click(screen.getByRole('button', { name: 'Tạo phân bổ' }));
  expect(screen.getByLabelText('Tỷ lệ phân bổ (%)')).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Đóng' }));
  await userEvent.selectOptions(screen.getByLabelText('Vai trò thử nghiệm'), 'member');
  await userEvent.click(screen.getByRole('button', { name: 'Lịch dự án của tôi' }));
  expect(screen.queryByText('Tạo phân bổ')).toBeNull();
});
it('records a sent offer and starts the onboarding queue without creating a worker early', async () => {
  const db=seed(), c=db.candidates[2];
  prepareInterview(db,c.id);
  offerDecision(db,c.id,'Draft',{salary:2100,expires:date(1),start:date(3)},'TA Manager');
  offerDecision(db,c.id,'Approved',{},'CPO');
  localStorage.setItem('seta-workforce-sandbox-v2',JSON.stringify(db));
  history.replaceState({}, '', '/offers?role=ta_manager&modal=candidate&id=c2&lang=en');
  render(React.createElement(App));
  await userEvent.type(screen.getByLabelText('Delivery reference'),'mail-001');
  await userEvent.click(screen.getByRole('button',{name:'Reserve for sending'}));
  await userEvent.selectOptions(screen.getByLabelText('Delivery result'),'Delivered');
  await userEvent.type(screen.getByLabelText('Reconciliation evidence'),'mail-001');
  for (const name of ['Save delivery result', 'Record acceptance', 'Review onboarding']) {
    await userEvent.click(screen.getByRole('button', { name }));
  }
  expect(screen.getByLabelText('Documents verified')).toBeTruthy();
  expect(screen.queryByRole('button',{name:'Confirm arrival'})).toBeNull();
  expect(screen.getByText('Receiving HM confirms arrival.')).toBeTruthy();
  expect(screen.getByText('Verify documents and arrival on or after the start date.')).toBeTruthy();
});
it('lets the author withdraw an offer that is still waiting for approval', async () => {
  history.replaceState({}, '', '/offers?modal=candidate&id=c2&lang=en');
  render(React.createElement(App));
  await userEvent.type(screen.getByLabelText('Proposed salary / month (USD)'), '9000');
  await userEvent.click(screen.getByRole('button', { name: 'Submit offer for approval' }));
  await userEvent.click(screen.getByRole('button', { name: 'Offers' }));
  await userEvent.click(
    screen.getByRole('button', { name: new RegExp(seed().candidates[2].name) }),
  );
  expect(screen.queryByLabelText('Proposed salary / month (USD)')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Withdraw to edit' }));
  await userEvent.click(screen.getByRole('button', { name: 'Offers' }));
  await userEvent.click(
    screen.getByRole('button', { name: new RegExp(seed().candidates[2].name) }),
  );
  expect(screen.getByLabelText('Proposed salary / month (USD)')).toBeTruthy();
});
it('supports cancelling one appointment and keeps it out of upcoming events', async () => {
  history.replaceState({}, '', '/interviews?lang=en');
  render(React.createElement(App));
  await userEvent.click(screen.getByRole('button', { name: /Elena Tran/ }));
  await userEvent.selectOptions(screen.getByLabelText('Outcome'), 'cancel');
  await userEvent.type(screen.getByLabelText('Reason'), 'Conflict');
  await userEvent.click(screen.getByRole('button', { name: 'Save outcome' }));
  await userEvent.selectOptions(screen.getByLabelText('Interview status'), 'future');
  expect(screen.queryByText('Elena Tran')).toBeNull();
});
it('blocks expired acceptance, invalid dates and insufficient fractional headcount', () => {
  const db = seed(),
    c = db.candidates[2],
    j = db.jobs[2];
  c.offer = { state: 'Sent', expires: date(-1), start: date(2) };
  expect(() => offerDecision(db, c.id, 'Accepted', {}, 'Recruiter')).toThrow();
  j.qty = j.filled + 0.5;
  expect(() =>
    offerDecision(db, c.id, 'Draft', { start: date(), expires: date(), salary: 100 }, 'TA Manager'),
  ).toThrow();
  expect(() =>
    book(db, 'p0', { project: 'Test', start: date(4), end: date(1), pct: 30 }),
  ).toThrow();
});
it('accepts an interview panel and prevents overlapping assignments for the same interviewer', async () => {
  history.replaceState({}, '', '/interviews?modal=schedule&id=c3');
  render(React.createElement(App));
  expect(screen.getByLabelText('Interview panel')).toBeTruthy();
  await userEvent.type(screen.getByLabelText('Interview panel'), 'Tuan Vu');
  expect(screen.getByRole('button', { name: 'Tuan Vu ×' })).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Save sample interview' }));
  expect(
    JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')).candidates[3].panel,
  ).toHaveLength(2);
  await userEvent.click(screen.getByRole('button', { name: 'Schedule interview' }));
  expect(screen.getByRole('button', { name: 'Save sample interview' }).disabled).toBe(true);
  await userEvent.click(screen.getByRole('button', { name: /Next available time/ }));
  expect(screen.getByRole('button', { name: 'Save sample interview' }).disabled).toBe(false);
});
it('returns an unstarted seat on withdrawal and keeps the history', async () => {
  const db = seed(),
    c = db.candidates[2],
    j = db.jobs[2],
    before = gap(j);
  offerDecision(
    db,
    c.id,
    'Draft',
    { salary: 1500, start: date(10), expires: date(7) },
    'TA Manager',
  );
  offerDecision(db, c.id, 'Approved', {}, 'CPO');
  offerDecision(db, c.id, 'Sent', prepareInterview(db,c.id), 'Recruiter');
  offerDecision(db, c.id, 'Accepted', {}, 'Recruiter');
  const { withdrawHire } = await import('./v2/model.js');
  withdrawHire(db, c.id, 'Changed plans');
  expect(c.stage).toBe('Withdrawn');
  expect(c.rejection).toBe('Changed plans');
  expect(gap(j)).toBe(before);
  expect(() => withdrawHire(db, c.id, 'Repeated')).toThrow();
});
it('allows early checklist progress but no premature staff record', async () => {
  const db = seed(),
    c = db.candidates[2];
  offerDecision(db, c.id, 'Draft', { salary: 2500, start: date(7), expires: date(7) }, 'TA Manager');
  offerDecision(db,c.id,'Approved',{},'CPO');
  offerDecision(db,c.id,'Approved',{reason:'Exception'},'CEO');
  offerDecision(db, c.id, 'Sent', prepareInterview(db,c.id), 'Recruiter');
  offerDecision(db, c.id, 'Accepted', {}, 'Recruiter');
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(db));
  history.replaceState({}, '', '/onboarding?modal=onboard&id=c2&lang=en');
  render(React.createElement(App));
  await userEvent.click(screen.getByLabelText('Documents verified'));
  await userEvent.click(screen.getByRole('button', { name: 'Save progress' }));
  const record = JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2'));
  expect(record.candidates[2].onboarding.documents).toBe(true);
  expect(record.people).toHaveLength(db.people.length);
});
