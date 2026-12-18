import React from 'react';
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { date, offerDecision, seed } from './v2/model.js';
import { assertWrite, policyFor } from './v2/access.js';
import { transition } from './v2/workflow.js';
import { changeSource } from './v2/decision.js';
import { proposeEdit, reviewEdit } from './v2/amendments.js';
import { App } from './v2/main.jsx';

const KEY = 'seta-workforce-sandbox-v2';
const read = () => JSON.parse(localStorage.getItem(KEY));
// One approved external seat: rate 5,000, salary up to 2,500, so margin 40%.
function approved() {
  const db = seed();
  const j = {
    id: 'ok1',
    workflow: true,
    qty: 1,
    filled: 0,
    client: 'Aeris',
    gate: 'TA Manager',
    title: 'DevOps Engineer',
    skills: ['Figma'],
    monthly: 5000,
    hmRate: 5000,
    due: date(20),
    requesterId: 'hiring_manager',
  };
  db.jobs.push(j);
  transition(db, j.id, 'TA Manager', {
    owner: 'Linh Pham',
    reviewed: true,
    low: 2000,
    high: 2500,
    talentIds: ['c18'],
    reason: 'Timing',
  });
  transition(db, j.id, 'CPO', { funded: 1, cost: 3000, status: 'Budgeted' });
  return { db, j };
}
function offer(db, j, salary) {
  const c = {
    id: 'off1',
    name: 'An Nguyen',
    job: j.id,
    seat: 1,
    poolOrigin: 'c18',
    stage: 'Offer',
    skills: [],
    events: [],
    ratings: {},
    notes: [],
    consent: 'Granted',
  };
  db.candidates.push(c);
  offerDecision(db, c.id, 'Draft', { salary, expires: date(3), start: date(8) }, 'Recruiter');
  return c;
}
function open(db, role, id = '') {
  cleanup();
  window.scrollTo = vi.fn();
  localStorage.setItem(KEY, JSON.stringify(db));
  history.replaceState({}, '', '/approvals?role=' + role + '&lang=vi' + id);
  render(<App />);
}
const pick = (name) =>
  fireEvent.click(
    [...document.querySelectorAll('.reviewRows button')].find((b) => b.textContent.includes(name)),
  );
const pane = () => document.querySelector('.reviewSplit > .decPane');

it('a missing contract term does not force CEO approval', () => {
  expect(approved().j.gate).toBe('Approved');
});

it('the CPO approves an offer above the limit at 30% margin or more, and only the CEO below it', () => {
  let { db, j } = approved();
  let c = offer(db, j, 2800);
  expect(c.offer).toMatchObject({ overLimit: true, route: 'cpo' });
  offerDecision(db, c.id, 'Approved', {}, 'CPO');
  expect(c.offer.state).toBe('Approved');
  ({ db, j } = approved());
  c = offer(db, j, 3000);
  expect(c.offer.route).toBe('ceo');
  expect(() => offerDecision(db, c.id, 'Approved', {}, 'CPO')).toThrow();
  offerDecision(db, c.id, 'Approved', {}, 'CEO');
  expect(c.offer.state).toBe('Approved');
});

it('a source change follows the 30% rule and records the new recruiter', () => {
  for (const [high, gate] of [
    [2700, 'Approved'],
    [3200, 'CEO'],
  ]) {
    const { db, j } = approved();
    changeSource(db, j.id, 'TA Manager', {
      from: 'c18',
      low: 2100,
      high,
      owner: 'Mai Tran',
      reason: 'Declined',
    });
    const before = structuredClone(db);
    if (gate === 'CEO') expect(() => changeSource(structuredClone(db), j.id, 'CPO', {})).toThrow();
    changeSource(db, j.id, 'CPO', { note: 'Client needs it' });
    assertWrite(before, db, policyFor(before, 'cpo'));
    expect(!!j.changeSource).toBe(gate === 'CEO');
    if (gate === 'Approved') expect(j.owner).toBe('Mai Tran');
  }
});

it('an offer cannot be sent while a client rate change is pending, and the recruiter sees no amount', () => {
  const { db, j } = approved();
  const c = offer(db, j, 2400);
  offerDecision(db, c.id, 'Approved', {}, 'CPO');
  proposeEdit(j, { description: 'New scope' }, 'Hiring Manager');
  reviewEdit(j, 'CPO', { monthly: 4123, reason: 'Client asked' }, db);
  expect(() => offerDecision(db, c.id, 'Sent', {}, 'Recruiter')).toThrow(/rate change/);
  const seen = policyFor(db, 'recruiter').data.jobs.find((x) => x.id === j.id);
  expect(seen.amendment.rate).toBe(true);
  expect(JSON.stringify(seen)).not.toContain('4123');
  reviewEdit(j, 'CEO', { reject: true, reason: 'Keep the rate' }, db);
  offerDecision(db, c.id, 'Sent', {}, 'Recruiter');
  expect(c.offer.state).toBe('Sent');
});

it('offers and rate changes are decided from the same approval inbox', () => {
  const { db, j } = approved();
  offer(db, j, 2800);
  const other = { ...structuredClone(j), id: 'ok2', title: 'React Developer' };
  db.jobs.push(other);
  proposeEdit(other, { description: 'New scope' }, 'Hiring Manager');
  reviewEdit(other, 'CPO', { monthly: 4000, reason: 'Client asked' }, db);
  open(db, 'ceo');
  pick('React Developer');
  expect(pane().textContent).toMatch(/Biên lợi nhuận.*25%/);
  open(db, 'cpo');
  pick('An Nguyen');
  expect(pane().textContent).toContain('Vượt mức đã duyệt $300');
  fireEvent.click(within(pane()).getByRole('button', { name: 'Duyệt offer' }));
  expect(read().candidates.find((c) => c.id === 'off1').offer.state).toBe('Approved');
  expect(document.querySelector('.reviewRows').textContent).not.toContain('An Nguyen');
});

it('warns when the approved salary is above the TAM proposal', () => {
  open(seed(), 'cpo', '&modal=job&id=j6');
  const input = document.querySelector('[name=budget]');
  expect(document.querySelector('table.ledger').textContent).not.toContain('Cao hơn TAM');
  fireEvent.change(input, { target: { value: Number(input.value) + 100 } });
  expect(document.querySelector('table.ledger').textContent).toContain(
    'Cao hơn TAM $100',
  );
});
