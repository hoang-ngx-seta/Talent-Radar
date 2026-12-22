import React from 'react';
import { screen, render, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { seed } from './v2/model.js';
import { assertWrite, policyFor } from './v2/access.js';
import { transition } from './v2/workflow.js';
import { scenario, reasons } from './v2/decision.js';
import { App } from './v2/main.jsx';
const data = { qty: 1, selected: ['p7'], monthly: 4000, status: 'Budgeted' };
it.each([
  [2600, 'Meets target', false],
  [2800, 'Meets target', false],
  [2801, 'Below target', true],
  [3000, 'Below target', true],
])('checks cost %s', (cost, verdict, ceo) => {
  const j = { ...data, cost };
  expect(scenario(j).verdict).toBe(verdict);
  expect(reasons({rules:{margin:30}}, j).length > 0).toBe(ceo);
  expect(reasons({rules:{margin:30}}, { ...j, selected: [], talentIds: ['c17'] })).toEqual(ceo ? ['Below margin target'] : []);
  expect(reasons({rules:{margin:30}}, { ...j, selected: [], monthly: null })).toContain('Incomplete term data');
});
it('sends margins below 30% to CEO with a rationale, routes higher margins to CEO as well', () => {
  const db = seed(),
    j = db.jobs[6],
    v = { cost: 3000, status: 'Budgeted', funded: 1 };
  expect(() => transition(db, j.id, 'CPO', v)).toThrow('Reason required');
  const low = structuredClone(db);
  transition(low, j.id, 'CPO', { ...v, cpoNote: 'Strategic account' });
  expect(low.jobs[6].gate).toBe('CEO');
  const next = structuredClone(db);
  transition(next, j.id, 'CPO', { ...v, cost: 2700,cpoNote:'Pilot' });
  assertWrite(db, next, policyFor(db, 'cpo'));
  transition(next,j.id,'CEO',{reason:'Pilot'});expect(next.jobs[6]).toMatchObject({ filled: 1, gate: 'Approved', qty: 1 });
  expect(next.jobs.at(-1)).toMatchObject({ qty: 2, selected: [], gate: 'TA Manager' });
});
it('lets CEO approve a subset with RBAC and keeps the remainder pending', () => {
  const db = seed(),
    next = structuredClone(db);
  transition(next, 'j7', 'CEO', { funded: 1,reason:'Risk' });
  assertWrite(db, next, policyFor(db, 'ceo'));
  expect(next.jobs[7].filled).toBe(1);
  expect(next.jobs.at(-1).qty).toBe(1);
});
it('both approvers see the same request with its cost, risk, rationale and staffing breakdown', async () => {
  window.scrollTo = vi.fn();
  localStorage.clear();
  const db = seed();
  const open = (role) => {
    cleanup();
    history.replaceState({}, '', '/approvals?role=' + role + '&modal=job&id=j6&lang=vi');
    render(<App />);
    return document.querySelector('dialog');
  };
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(db));
  let panel = open('cpo');
  await userEvent.click(panel.querySelectorAll('.finTabs button')[1]);
  expect(panel.textContent).toContain('Liam Pham');
  await userEvent.click(panel.querySelectorAll('.finTabs button')[0]);
  await userEvent.clear(panel.querySelector('[name=cost-0]'));
  await userEvent.type(panel.querySelector('[name=cost-0]'), '2460');
  await userEvent.click(panel.querySelector('[name=oppose]'));
  await userEvent.type(panel.querySelector('[name=cpoNote]'), 'Confirm AVIA pipeline');
  await userEvent.click(panel.querySelector('form button[type=submit]'));
  panel = open('ceo');
  for (const text of [
    'Liam Pham',
    'Confirm AVIA pipeline',
    'Không đồng ý',
    'Lãi gộp',
    '38,5%',
  ])
    expect(panel.textContent).toContain(text);
  await userEvent.click(panel.querySelectorAll('.finTabs button')[1]);
  expect(panel.textContent).toContain('Linh Pham');
  const ta = open('ta_manager');
  expect(ta.textContent).not.toContain('38,5%');
  expect(ta.textContent).not.toContain('Confirm AVIA pipeline');
});
it('handles N/A, contact-redacted talent matching and HM revision without losing the original ID', async () => {
  window.scrollTo = vi.fn();
  localStorage.clear();
  const key = 'seta-workforce-sandbox-v2';
  const open = (url) => {
    cleanup();
    history.replaceState({}, '', url);
    render(<App />);
    return document.querySelector('dialog');
  };
  const form = open('/demand?role=hiring_manager&modal=create&lang=en');
  await userEvent.selectOptions(form.querySelector('[name=client]'), 'N/A');
  await userEvent.selectOptions(form.querySelector('[name=city]'), 'Hà Nội');
  for (const [name, value] of Object.entries({
    title: 'UI lead',
    purpose: 'Pipeline',
    skills: 'Figma',
  }))
    await userEvent.type(form.querySelector('[name=' + name + ']'), value);
  await userEvent.click(screen.getByRole('button', { name: 'Save draft' }));
  await userEvent.click(form.querySelector('#part-tab-2'));
  expect(form.textContent).toContain('Sam Pham');
  await userEvent.click(
    [...form.querySelectorAll('label')]
      .find((x) => x.textContent.includes('Sam Pham'))
      .querySelector('input'),
  );
  await userEvent.click(form.querySelector('form button[type=submit]'));
  const db = JSON.parse(localStorage.getItem(key)),
    j = db.jobs.at(-1);
  expect(j).toMatchObject({ client: 'N/A', hmTalent: ['c18'], hmRate: null, monthly: null });
  transition(db, j.id, 'TA Manager', {
    selected: [],
    reviewed: true,
    owner: 'Linh Pham',
    low: 2000,
    high: 2600,
    talentIds: ['c18'],
    reason: 'Location',
  });
  transition(db, j.id, 'CPO', { decision: 'returnHM', reason: 'Confirm pipeline' });
  localStorage.setItem(key, JSON.stringify(db));
  const revise = open('/demand?role=hiring_manager&lang=en&modal=job&id=' + j.id);
  expect(revise.textContent).toContain('Confirm pipeline');
  const title = revise.querySelector('[name=title]');
  await userEvent.type(title, ' UX');
  await userEvent.click(screen.getByRole('button', { name: 'Save draft' }));
  await userEvent.click(revise.querySelector('#part-tab-2'));
  await userEvent.click(revise.querySelector('form button[type=submit]'));
  expect(JSON.parse(localStorage.getItem(key)).jobs.at(-1)).toMatchObject({
    id: j.id,
    gate: 'TA Manager',
    title: 'UI lead UX',
    hmTalent: ['c18'],
  });
});
import { changeSource, sourceCapacity } from './v2/decision.js';
it.each([true, false])('checks Talent Pool fallback authority and reapproval (%s)', (fallback) => {
  let db = seed();
  const j = db.jobs[1];
  Object.assign(j, {
    gate: 'TA Manager',
    skills: ['Figma'],
    qty: 1,
    filled: 0,
    monthly: 4000,
    workflow: true,
  });
  const step = (id, fn) => {
    const n = structuredClone(db);
    fn(n);
    assertWrite(db, n, policyFor(db, id));
    db = n;
  };
  const proposal = {
    owner: 'Linh Pham',
    low: 1700,
    high: 2100,
    reason: 'Availability',
    reviewed: true,
  };
  step('ta_manager', (n) => transition(n, j.id, 'TA Manager', { ...proposal, talentIds: ['c18'] }));
  step('cpo', (n) =>
    transition(n, j.id, 'CPO', { status: 'Budgeted', funded: 1, cost: 2500, fallback, escalate: true, cpoNote: 'Pilot' }),
  );
  step('ceo', (n) => transition(n, j.id, 'CEO', {}));
  expect(sourceCapacity(db.jobs[1])).toBe(false);
  step('ta_manager', (n) => changeSource(n, j.id, 'TA Manager', { ...proposal, from: 'c18' }));
  if (!fallback) {
    expect(db.jobs[1].changeSource.gate).toBe('CPO');
    step('cpo', (n) => changeSource(n,j.id,'CPO',{note:'Reason'}));
    step('ceo',n=>changeSource(n,j.id,'CEO',{note:'Approved'}));
  }
  expect(sourceCapacity(db.jobs[1])).toBe(true);
  expect(db.jobs[1].qty).toBe(1);
  expect(db.jobs[1].talentIds).toEqual([]);
});
