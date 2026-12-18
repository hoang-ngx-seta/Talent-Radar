import React from 'react';
import { render, screen, within, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi, beforeEach } from 'vitest';
import { App } from './v2/main.jsx';
import { seed, date, upgrade } from './v2/model.js';
import { policyFor, assertWrite } from './v2/access.js';
import { alerts, assign, monthStats } from './v2/recruiting.js';
const key = 'seta-workforce-sandbox-v2';
const read = () => JSON.parse(localStorage.getItem(key));
function visit(role, extra = '', lang = 'en') {
  cleanup();
  history.replaceState({}, '', '/overview?role=' + role + '&lang=' + lang + extra);
  return render(<App />).container;
}
beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn();
  window.alert = vi.fn();
});
const click = (name) => userEvent.click(screen.getByRole('button', { name }));
it('moves a position and its active candidates from Linh to the manager and keeps sourcing attribution', async () => {
  const db = seed();
  db.candidates[0].finder = 'Origin';
  localStorage.setItem(key, JSON.stringify(db));
  const view = visit('ta_manager');
  expect(view.querySelector('.outlook')).toBeNull();
  await click('Assign recruiter / Platform Engineer');
  const form = view.querySelector('form');
  await userEvent.selectOptions(form.elements.owner, 'TA Manager');
  await userEvent.click(form.querySelector('[type=submit]'));
  expect(read().jobs[0].owner).toBe('TA Manager');
  expect(read().candidates[0]).toMatchObject({ owner: 'TA Manager', finder: 'Origin' });
  await click('My work');
  expect(view.querySelector('.hiringGrid').textContent).toContain('Platform Engineer');
  expect(view.querySelector('.hiringGrid').textContent).not.toContain('Product Designer');
  const rec = visit('recruiter');
  expect(rec.textContent).not.toContain('Platform Engineer');
  expect(rec.textContent).not.toContain('Alex Le');
  expect(rec.querySelector('.pagehead').textContent).toContain('Add candidate');
  expect(rec.querySelector('.hiringGrid').textContent).not.toContain('USD');
  expect(rec.textContent).not.toContain('Gross margin');
});
it('retains individual monthly targets, denies recruiter changes and shows actuals from recorded dates', async () => {
  const view = visit('ta_manager');
  const row = within(view.querySelectorAll('.hiringGrid')[1].querySelector('tbody tr'));
  await userEvent.click(row.getByRole('button', { name: 'Set targets' }));
  const field = view.querySelector('[name=onboarded]');
  await userEvent.clear(field);
  await userEvent.type(field, '8');
  await click('Save targets');
  const db = read();
  expect(db.targets[date().slice(0, 7)]['Linh Pham'].onboarded).toBe(8);
  const rec = visit('recruiter');
  expect(rec.querySelectorAll('.hiringGrid')[1].textContent).toContain('0 / 8');
  expect(rec.textContent).not.toContain('Set targets');
  expect(() => assertWrite(db, { ...db, targets: {} }, policyFor(db, 'recruiter'))).toThrow();
  const c = {
    stage: 'Hired',
    applied: date(-4),
    since: date(),
    offer: { sent: date(), state: 'Accepted', responded: date() },
    onboarding: { status: 'Completed', completed: date() },
  };
  expect(monthStats([c, { pool: true, applied: date() }], date().slice(0, 7))).toMatchObject({
    onboarded: 1,
    offers: 1,
    acceptance: 100,
    time: 4,
  });
});
it('applies all four SLA boundaries and dismisses resolved warnings', () => {
  const now = Date.now();
  const j = {
    id: 'a',
    gate: 'Approved',
    qty: 1,
    filled: 0,
    due: date(7),
    approvedAt: now - 48 * 3600000,
  };
  const d = { jobs: [j], candidates: [], db: {}, allowed: () => true };
  const labels = () => alerts(d).map((x) => x.label);
  expect(labels()).toEqual(['No CV received', 'No finalist near deadline']);
  const c = {
    id: 'b',
    job: 'a',
    stage: 'Interview',
    updatedAt: now - 3 * 86400000,
    meeting: new Date(now - 25 * 3600000).toISOString(),
  };
  d.candidates.push(c);
  expect(labels()).toEqual([
    'No finalist near deadline',
    'No candidate update',
    'Feedback overdue',
  ]);
  d.db.rules = { recruitment: { first: 49, feedback: 25, stale: 4, final: 6 } };
  expect(labels()).toEqual([]);
  d.db.rules = {};
  Object.assign(c, { stage: 'Offer', updatedAt: now, feedback: 'passed' });
  expect(labels()).toEqual([]);
});
it('persists alert settings and uses the same thresholds for the bell and the desk', async () => {
  const db = seed();
  db.jobs[0].approvedAt = Date.now() - 3600000 * 3;
  db.candidates = db.candidates.filter((c) => c.job !== 'j0');
  localStorage.setItem(key, JSON.stringify(db));
  history.replaceState({}, '', '/settings?role=super_admin&lang=en&tab=rules');
  render(<App />);
  const f = screen.getByLabelText('Hours to first CV');
  await userEvent.clear(f);
  await userEvent.type(f, '2');
  await click('Save approval rules');
  expect(read().rules.recruitment.first).toBe(2);
  visit('recruiter');
  expect(screen.getByText('No CV received')).toBeTruthy();
  await click('Notifications');
  expect(within(screen.getByRole('dialog')).getByText('No CV received')).toBeTruthy();
});
it('blocks secondary access and moving a request past TA even when a recruiter can edit JDs', () => {
  const db = seed();
  db.jobs[0].support = 'Mai Tran';
  upgrade(db);
  expect(db.jobs[0].support).toBeUndefined();
  const copy = structuredClone(db);
  assign(copy, copy.jobs[0], 'Mai Tran');
  expect(() => assertWrite(db, copy, policyFor(db, 'recruiter'))).toThrow();
  const draft = structuredClone(db);
  draft.jobs.push({
    id: 'proxy',
    client: 'Aeris',
    owner: 'Linh Pham',
    workflow: true,
    gate: 'TA Manager',
  });
  assertWrite(db, draft, policyFor(db, 'recruiter'));
  // Sent on the Hiring Manager's behalf: it waits at the TA Manager, unassigned.
  expect(draft.jobs.at(-1)).toMatchObject({
    gate: 'TA Manager',
    owner: null,
    requesterId: 'hiring_manager',
    submittedBy: 'recruiter',
  });
  const backdoor = structuredClone(draft);
  backdoor.jobs.at(-1).gate = 'CPO';
  expect(() => assertWrite(draft, backdoor, policyFor(draft, 'recruiter'))).toThrow();
});
