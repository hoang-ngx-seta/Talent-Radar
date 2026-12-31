import {moveMeeting} from './v2/Schedule.jsx';
import React from 'react';
import { beforeEach, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { App } from './v2/main.jsx';
import { lockedPages, peoplePages } from './v2/locks.js';
import { seedTicket } from './v2/ticketSamples.js';
import { assertWrite, policyFor } from './v2/access.js';
import { applyJoining } from './v2/joining.js';
import { date, offerDecision } from './v2/model.js';

beforeEach(() => {
  localStorage.clear();
  peoplePages.forEach((page) => lockedPages.add(page));
});

it.each([
  ['recruiter', 'Soạn offer'],
  ['ta_manager', 'Soạn offer'],
])('shows offer status and the next step for %s', (role, action) => {
  history.replaceState({}, '', '/offers?lang=vi&role=' + role);
  render(<App />);
  const row = screen.getByText('Ben Vu').closest('tr');
  expect(row.textContent).toContain('Chờ soạn');
  expect(row.textContent).toContain(action);
});

it('opens the policy tab independently of access settings', () => {
  history.replaceState({}, '', '/settings?lang=vi&role=super_admin&tab=policies');
  render(<App />);
  expect(
    within(screen.getByRole('main')).getByRole('tab', { selected: true }).textContent,
  ).toContain('Chính sách');
});

it.each([
  ['joining', 'hiring_manager', 'join'],
  ['unassigned', 'recruiter', 'join'],
  ['absence', 'recruiter', 'absent'],
])('supports the intended onboarding action in %s', (sample, role, action) => {
  const db = seedTicket(sample);
  const before = structuredClone(db);
  const access = policyFor(before, role);
  applyJoining(db, access, { id: 'c2', action, day: date(), note: 'Demo evidence' });
  assertWrite(before, db, access);
  expect(seedTicket().candidates.find((c) => c.id === 'c2').onboarding).toBeUndefined();
});

it('allows delivery of the approved offer sample', () => {
  const db = seedTicket('approved');
  const c = db.candidates.find((c) => c.id === 'c2');
  offerDecision(
    db,
    c.id,
    'Sent',
    { reference: 'Offer letter', version: c.offer.version },
    'Recruiter',
  );
  expect(c.offer.state).toBe('Sent');
});

it.each([
  ['demand', 'Trạng thái yêu cầu'],
  ['positions', 'Tình hình tuyển'],
])('distinguishes the status column in %s on desktop and mobile', (page, label) => {
  history.replaceState({}, '', '/' + page + '?role=ta_manager&lang=vi');
  const { container } = render(<App />);
  expect(container.querySelector('th[data-col="Status"]').textContent).toBe(label);
  expect(container.querySelector('td[data-label="' + label + '"]')).toBeTruthy();
});

import { profileCommand } from './v2/profilePolicy.js';
import { shortlisted } from './v2/hiringSteps.js';
import { requestApproval } from './v2/decision.js';

it('records first contact once across applications without changing the stage', () => {
  const db = seedTicket();
  const c = db.candidates.find(row => row.id === 'c4');
  const sibling = { ...structuredClone(c), person: c.person || c.id, id: 'second', job: 'j0' };
  db.candidates.push(sibling);
  const before = structuredClone(db);
  const access = policyFor(before, 'recruiter');
  const command = { id: c.id, action: 'firstContact', value: 'Phone', note: 'Confirmed' };
  profileCommand(db, access, command);
  assertWrite(before, db, access);
  expect(c.stage).toBe('Attached');
  expect(sibling.firstContact).toEqual(c.firstContact);
  expect(() => profileCommand(db, access, command)).toThrow();
});

it('shortlists only the screened position while its application is active', () => {
  const c = seedTicket('shortlist').candidates.find(row => row.id === 'c4');
  expect(shortlisted(c)).toBe(true);
  for (const patch of [{ job: 'j2' }, { stage: 'Rejected' }, { consent: 'Withdrawn' }])
    expect(shortlisted({ ...c, ...patch })).toBe(false);
});

it('requires CEO review for investment without a project even within the plan', () => {
  const db = seedTicket();
  const job = { ...db.jobs[6], project: '', client: 'N/A', demandType: 'Internal',
    qty: 1, funded: 1, selected: [], monthly: null, cost: 1000, months: 3, status: 'Budgeted',
    planStatus: 'Approved', investmentBudget: 50000, planSeats: 4, costCenter: 'Tech',
    investmentOwner: 'CPO', planRef: '2027', reviewDate: date(7) };
  expect(requestApproval(db, job)).toMatchObject({ route: 'ceo', gm: null, dm: null });
});

it('FP6 suggests a pause after three unanswered contacts and needs a separate confirmation', () => {
  const db = seedTicket();
  const c = db.candidates.find(row => row.id === 'c4');
  const run = (action, value = '', evidence = '') => {
    const before = structuredClone(db);
    const access = policyFor(before, 'recruiter');
    profileCommand(db, access, { id: c.id, action, value, evidence, note: 'Test' });
    assertWrite(before, db, access);
  };
  for (let i = 0; i < 3; i++) {
    expect(() => run('pauseContact')).toThrow();
    run('follow', date());
    run('contacted', 'Phone', 'no response');
  }
  expect(c.followUp.paused).toBeUndefined();
  run('pauseContact');
  expect(c.followUp.paused.by).toBe('recruiter');
  expect(c.blacklist).toBeFalsy();
  run('follow', date(1));
  expect(c.followUp.paused).toBeUndefined();
  expect(c.profileHistory.filter(e => e.action === 'contacted')).toHaveLength(3);
});

it('moves a booked interview across days and protects past, conflicting and completed slots',()=>{
  const db=seedTicket('shortlist');
  const m=db.candidates[0], other=db.candidates[3];
  m.duration=45;
  m.invitation={subject:'Design',sequence:3,email:['hello@example.test']};
  const before=structuredClone(m);
  const target=date(9)+'T10:30';
  const id=moveMeeting(db,before,target);
  expect(m).toMatchObject({roomId:id,meeting:target,duration:45,invitation:{sequence:4,subject:'Design',email:['hello@example.test']}});
  expect(()=>moveMeeting(db,m,date(-1)+'T11:30')).toThrow('Choose a future time.');
  other.panel=m.panel;
  other.meeting=date(9)+'T13:00';
  expect(()=>moveMeeting(db,m,date(9)+'T12:30')).toThrow(/overlapping/);
  expect(m.meeting).toBe(target);
  m.status='Completed';
  expect(()=>moveMeeting(db,m,date(9)+'T15:30')).toThrow();
});
