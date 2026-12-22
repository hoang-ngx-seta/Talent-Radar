import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { expect, it, vi } from 'vitest';
import { App } from './v2/main.jsx';
import { eligible, forecast, scoped, seed, upgrade } from './v2/model.js';
import {endorse} from './v2/staffingReview.js';
import {policyFor} from './v2/access.js';
import { transition } from './v2/workflow.js';

function setup() {
  const db = seed(),
    j = db.jobs[0];
  Object.assign(j, {
    gate: 'TA Manager',
    workflow: true,
    monthly: null,
    demandType: 'Pipeline',
    filled: 0,
    qty: 2,
  });
  return { db, j, step: (role, input) => transition(db, j.id, role, input) };
}
const proposal = {
  owner: 'Linh Pham',
  low: 1500,
  high: 2200,
  reason: 'Client requires fluent Japanese',
  reviewed: true,
  selected: [],
};
const budget = { budget: 2300, cost: 2500, cpoNote: 'Pipeline', funded: 2, status: 'Budgeted' };
it('requires a bench decision and blocks CPO approval until a client rate is entered', () => {
  const { db, j, step } = setup();
  expect(db.people.some((p) => eligible(p, j))).toBe(true);
  expect(() => step('CPO', budget)).toThrow();
  expect(() => step('TA Manager', { ...proposal, reason: ' ' })).toThrow();
  step('TA Manager', proposal);
  expect(j.gate).toBe('CPO');
  expect(upgrade(db).jobs[0].monthly).toBeNull();
  expect(forecast([j]).revenue).toBeNull();
  expect(() => step('CPO', budget)).toThrow('Enter the client rate and salary before approving.');
  expect(() => step('CPO', { ...budget, escalate: true })).toThrow('Enter the client rate');
  step('CPO', { ...budget, monthly: 3000 });
  expect(j.gate).toBe('CEO');
  step('CEO', {reason:'Confirmed risk'});
  expect(j.gate).toBe('Approved');
});
it('routes exceptions to CEO and saves only funded seats, preserving the remainder', () => {
  const { db, j, step } = setup();
  step('TA Manager', proposal);
  step('CPO', { ...budget, status: 'Unbudgeted', funded: 1, monthly: 3000 });
  expect(j.gate).toBe('CEO');
  expect(scoped(db, 'Hiring Manager').jobs[0].monthly).toBeUndefined();
  expect(scoped(db, 'TA Manager').jobs[0].monthly).toBeUndefined();
  step('CEO', {reason:'Confirmed risk'});
  expect(j.qty).toBe(1);
  expect(db.jobs.at(-1)).toMatchObject({ qty: 1, gate: 'TA Manager', parent: j.id, partial:{asked:2,approved:1} });
});
it('assigns internal candidates once, before opening remaining vacancies', () => {
  const { db, j, step } = setup();
  const person = db.people.find((p) => eligible(p, j));
  step('TA Manager', { ...proposal, selected: [person.id] });
  expect(()=>step('CPO',{...budget,monthly:3000})).toThrow('HM confirmation');
  expect(j.filled).toBe(0);
  // The receiving HM must verify each person before a seat is committed.
  j.requesterId='hiring_manager';
  endorse(j,policyFor(db,'hiring_manager'),person.id,'JD confirmed',true);
  step('CPO', { ...budget, monthly: 3000 });
  step('CEO', {reason:'Confirmed risk'});
  expect(j.filled).toBe(1);
  expect(person.assignments.some((a) => a.job === j.id)).toBe(true);
  expect(() => step('CPO', budget)).toThrow();
});
it('respects the configured margin threshold and demand type', () => {
  for (const rules of [{ margin: 30 }, { types: ['Pipeline'] }]) {
    const { db, j, step } = setup();
    db.rules = {...db.rules, ...rules};
    step('TA Manager', proposal);
    step('CPO', { ...budget, cost: 2500, monthly: 3000 });
    expect(j.gate).toBe('CEO');
  }
});
it('shows notifications in the header and persists read status by role', async () => {
  localStorage.clear();
  window.scrollTo = vi.fn();
  history.replaceState({}, '', '/demand?lang=en&role=cpo');
  const app = render(React.createElement(App));
  expect(app.container.querySelector('aside')?.textContent).not.toContain('Notifications');
  const click = (name) => userEvent.click(screen.getByRole('button', { name }));
  await click('Notifications');
  await click('Mark all as read');
  await click('Unread');
  expect(screen.getByText('No unread notifications.')).toBeTruthy();
  expect(location.pathname).toBe('/demand');
  await click('Close');
  await click('Notifications');
  await click('Unread');
  expect(screen.getByText('No unread notifications.')).toBeTruthy();
});
it('lets HM submit without a rate and records why a qualified person was skipped', async () => {
  localStorage.clear();
  history.replaceState({}, '', '/overview?lang=en&role=hiring_manager&modal=create');
  render(React.createElement(App));
  expect(screen.queryByLabelText('Client rate (USD/month, optional)')).toBeNull();
  expect(screen.queryByLabelText('Monthly salary (USD)')).toBeNull();
  await userEvent.type(screen.getByLabelText('Position title'), 'Cloud developer');
  await userEvent.selectOptions(screen.getByLabelText('Work location'), 'Hà Nội');
  await userEvent.type(screen.getByLabelText('Required skills, separated by commas'), 'Kubernetes');
  await userEvent.selectOptions(screen.getByLabelText('Project'), 'Aeris');
  await userEvent.click(screen.getByRole('button', { name: 'Save draft' }));
  await userEvent.click(screen.getByRole('tab', { name: /Matching people/ }));
  await userEvent.click(screen.getByLabelText(/Request external recruitment/));
  const send = screen.getByRole('button', { name: 'Send to TA Manager' });
  await userEvent.click(send);
  expect(localStorage.getItem('seta-workforce-sandbox-v2')).toBeNull();
  await userEvent.type(screen.getByLabelText('Reason'), 'Customer needs Japanese');
  await userEvent.click(send);
  const j = JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')).jobs.at(-1);
  expect(j).toMatchObject({
    monthly: null,
    gate: 'TA Manager',
    hmReason: 'Customer needs Japanese',
  });
});
it('keeps a stale shortlist out of allocation until TA reviews it again', () => {
  const { db, j, step } = setup();
  const person = db.people.find((p) => eligible(p, j));
  step('TA Manager', { ...proposal, selected: [person.id] });
  person.inactive = true;
  expect(() => step('CPO', budget)).toThrow();
  expect(j.gate).toBe('CPO');
  step('CPO', { decision: 'return', reason: 'Review availability' });
  expect(j.gate).toBe('TA Manager');
  expect(j.filled).toBe(0);
});
it('saves custom CEO rules from settings', async () => {
  localStorage.clear();
  history.replaceState({}, '', '/settings?lang=en&role=super_admin&tab=rules');
  render(React.createElement(App));
  await userEvent.click(screen.getByLabelText('In negotiation'));
  await userEvent.clear(screen.getByLabelText('Target GM (%)'));
  await userEvent.type(screen.getByLabelText('Target GM (%)'), '30');
  await userEvent.click(screen.getByRole('button', { name: 'Save approval rules' }));
  const db = JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2'));
  expect(db.rules).toMatchObject({ types: ['Pipeline'], margin: 30, unbudgeted: true });
});
it('keeps unread actions separate across roles and lets a user mute reminders', async () => {
  localStorage.clear();
  const db = seed();
  db.candidates[0].meeting = new Date(Date.now() + 3600000).toISOString();
  db.candidates[0].reminder = 12;
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(db));
  history.replaceState({}, '', '/overview?lang=en&role=cpo&modal=notifications');
  const view = render(React.createElement(App));
  const click = (name) => userEvent.click(screen.getByRole('button', { name }));
  expect(view.container.querySelector('dialog').textContent).toContain('Upcoming');
  await userEvent.click(screen.getByText('Notification preferences'));
  await userEvent.click(screen.getByLabelText('Show reminders and request updates'));
  expect(view.container.querySelector('dialog').textContent).not.toContain('Upcoming');
  await click('Mark all as read');
  await click('Close');
  await userEvent.selectOptions(screen.getByLabelText('Test role'), 'ceo');
  await click('Notifications');
  await click('Unread');
  expect(view.container.querySelector('dialog').textContent).toContain('Review exception');
});

it('toggles one item without navigating or clearing its task and follows the correct approval', async () => {
  localStorage.clear();
  history.replaceState({}, '', '/overview?lang=en&role=cpo&modal=notifications');
  render(<App />);
  const click = (name) => userEvent.click(screen.getByRole('button', { name }));
  const count = () => Number(document.querySelector('.bellTotal')?.textContent || 0);
  const before = count();
  await click(/Mark as read.*Backend Engineer/);
  expect(count()).toBe(before - 1);
  await click('Unread');
  expect(screen.queryByRole('button', { name: /Review budget.*Backend Engineer/ })).toBeNull();
  await click('Action required');
  await click(/Mark as unread.*Backend Engineer/);
  expect(count()).toBe(before);
  expect(location.pathname).toBe('/overview');
  await click(/Review budget.*Backend Engineer/);
  expect(location.pathname).toBe('/approvals');
  // The item opens inside the inbox, not as a dialog over it.
  expect(new URLSearchParams(location.search).get('modal')).toBeNull();
  expect(document.querySelector('.finHeader h2').textContent).toBe('Backend Engineer');
});
it('enforces recruiter and offer on an internal-only TAM transition independent of form validation', () => {
  const { db, j, step } = setup();
  j.qty = 1;
  const data = { ...proposal, selected: [db.people.find((p) => eligible(p, j)).id] };
  for (const changes of [
    { owner: '' },
    { owner: 'Unknown' },
    { low: '' },
    { high: '' },
    { low: -1 },
    { high: 100 },
    { high: Infinity },
    { reviewed: false },
  ]) {
    expect(() => step('TA Manager', { ...data, ...changes })).toThrow();
    expect(j.gate).toBe('TA Manager');
  }
  step('TA Manager', data);
  expect(j).toMatchObject({ gate: 'CPO', owner: data.owner, low: data.low, high: data.high });
});

it('rejects a disabled default recruiter at submit even with a stale form', () => {
  const {db, j, step} = setup();
  db.directory = [{name:proposal.owner, roles:['recruiter'], disabled:true}];
  expect(() => step('TA Manager', proposal)).toThrow('Choose a recruiter.');
  expect(j.gate).toBe('TA Manager');
});
it('routes old unreviewed positions through TAM before finance', () => {
  const db = seed();
  Object.assign(db.jobs[0], {workflow:false, gate:'CPO'});
  const j = upgrade(db).jobs[0];
  expect(j).toMatchObject({workflow:true,gate:'TA Manager'});
  expect(() => transition(db,j.id,'CPO',budget)).toThrow();
});
it('resubmits a declined legacy position as a tracked TAM review', async () => {
  const key = 'seta-workforce-sandbox-v2';
  const db = seed();
  Object.assign(db.jobs[0], {gate:'Declined', workflow:false, filled:0});
  localStorage.clear();
  localStorage.setItem(key,JSON.stringify(db));
  history.replaceState({},'', '/positions?modal=job&id=j0&role=ta_manager&lang=en');
  window.scrollTo=vi.fn();
  const view = render(<App />);
  try {
    await userEvent.click(view.getByRole('tab',{name:'Manage'}));
    await userEvent.click(view.getByRole('button',{name:'Submit for review'}));
    const j = JSON.parse(localStorage.getItem(key)).jobs[0];
    expect(j).toMatchObject({workflow:true,gate:'TA Manager'});
    expect(j.history.at(-1)).toMatchObject({gate:'TA Manager'});
  } finally {
    view.unmount();
    localStorage.clear();
  }
});
