import {prepareInterview,rateAccess} from './offerFixture.js';
import React from 'react';
import { expect, it, vi } from 'vitest';
import { cleanup, render, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './v2/main.jsx';
import { seed, date, advance, withdrawHire, offerDecision, upgrade, release } from './v2/model.js';
import { assertWrite, policyFor } from './v2/access.js';
import { transition } from './v2/workflow.js';
import { changeSource, scenario, sourceCapacity, startPool, band } from './v2/decision.js';
import { rank, normalizedRate, financials } from './v2/evaluation.js';
const proposal = {
  owner: 'Linh Pham',
  reviewed: true,
  low: 1700,
  high: 2100,
  talentIds: ['c18'],
  reason: 'Timing',
};
function setup(qty = 2) {
  const db = seed();
  const j = {
    id: 'mixed',
    workflow: true,
    qty,
    filled: 0,
    client: 'Aeris',
    gate: 'TA Manager',
    title: 'Design',
    skills: ['Figma'],
    monthly: 4000,
    due: date(20),
    requesterId: 'hiring_manager',
  };
  db.jobs.push(j);
  transition(db, j.id, 'TA Manager', proposal);
  transition(db, j.id, 'CPO', {
    funded: qty,
    cost: 2500,
    status: 'Budgeted',
    escalate: true,
    cpoNote: 'Pilot',
  });
  transition(db, j.id, 'CEO', {reason:'Pilot approved'});
  return { db, j };
}
it.each([1, 2])('uses the new cost and offer ceiling on exactly one seat for %s', (qty) => {
  const { db, j } = setup(qty);
  changeSource(db, j.id, 'TA Manager', { ...proposal, from: 'c18', high: 2600 });
  changeSource(db, j.id, 'CPO', { cost: 3000, note: 'Approved exception' });
  const before = structuredClone(db);
  changeSource(db, j.id, 'CEO', {});
  assertWrite(before, db, policyFor(before, 'ceo'));
  expect(scenario(j).margin).toBe(qty === 1 ? 25 : 31.25);
  for (let seat = 1; seat <= qty; seat++) {
    const c = { job: j.id, seat, stage: 'Offer', id: 'demo' + seat, events: [] };
    db.candidates.push(c);
    prepareInterview(db,c.id);
    offerDecision(
      db,
      c.id,
      'Draft',
      { salary: 2550, expires: date(3), start: date(8) },
      'TA Manager',
    );
    expect(c.offer.overLimit).toBe(seat !== 1);
    if (seat === 2) expect(() => offerDecision(db, c.id, 'Approved', {}, 'CEO')).toThrow();
  }
});
it('keeps open and named sources independent on hire, withdrawal and reapplication', () => {
  const { db, j } = setup();
  const id = startPool(db, j.id, 'c18');
  const c = db.candidates.find((x) => x.id === id);
  Object.assign(c, { stage: 'Offer', offer: { state: 'Accepted', start: date(10) } });
  expect(() => changeSource(db, j.id, 'TA Manager', { ...proposal, from: 'c18' })).toThrow();
  advance(db, id, 'Hired');
  expect(sourceCapacity(j)).toBe(true);
  withdrawHire(db, id, 'Changed plans');
  expect(startPool(db, j.id, 'c18')).toBeTruthy();
  expect(sourceCapacity(j)).toBe(true);
});
it('limits the assigned handoff to the destination application and rechecks consent', () => {
  const { db, j } = setup();
  const origin = db.candidates.find((c) => c.id === 'c18');
  origin.notes = ['private'];
  origin.email = 'test@example.test';
  const access = policyFor(db, 'recruiter');
  expect(access.data.candidates.some((c) => c.id === 'c18')).toBe(false);
  expect(access.data.jobs.at(-1).followUp[0].id).toBe('c18');
  const next = structuredClone(db);
  const id = startPool(next, j.id, origin.id);
  assertWrite(db, next, access);
  expect(policyFor(next, 'recruiter').data.candidates.find((x) => x.id === id)).toMatchObject({
    seat: 1,
    notes: [],
    job: j.id,
    email: origin.email,
  });
  expect(() => startPool(next, j.id, origin.id)).toThrow();
  origin.consent = 'Withdrawn';
  expect(() => startPool(db, j.id, origin.id)).toThrow();
  expect(policyFor(db, 'recruiter').data.jobs.at(-1).followUp).toEqual([]);
});
it('repairs missing requester ids, splits the unapproved remainder and clears duplicate choices', () => {
  const db = seed();
  delete db.jobs[6].requesterId;
  upgrade(db);
  transition(db, 'j6', 'CPO', { decision: 'returnHM', reason: 'Review' });
  expect(policyFor(db, 'hiring_manager').data.jobs.find((j) => j.id === 'j6')).toMatchObject({
    gate: 'Hiring Manager',
    requesterId: 'hiring_manager',
  });
  transition(db, 'j7', 'CEO', { funded: 1,reason:'Risk' });
  const rest = db.jobs.at(-1);
  expect(rest.hmInternal).toEqual([]);
  expect(rest.history.some((x) => x.gate === 'Approved')).toBe(false);
  const parent = db.jobs[7],
    person = db.people.find((p) => p.id === parent.selected[0]);
  release(db, person.id, person.assignments.find((a) => a.job === parent.id).id);
  expect(sourceCapacity(parent)).toBe(false);
  changeSource(db, parent.id, 'TA Manager', { ...proposal, from: 'internal' });
  expect(parent.changeSource.gate).toBe('CPO');
});
it('estimates employer cost, normalizes daily VND and distinguishes unknown profit', () => {
  expect(
    normalizedRate({ monthly: 5000000, fx: 25000, currency: 'VND', unit: 'Day', daysPerMonth: 20 }),
  ).toBe(4000);
  expect(band({ monthly: 4000, qty: 1 }, 2500, { overhead: 20 })).toBe('Below target');
  expect(financials({ months: 3 }, scenario({ qty: 1, cost: 1200 })).result).toBeNull();
  expect(
    rank({ skills: ['Go'], levels: { Go: 2 } }, { skills: ['Go'], minimum: { Go: 3 } }).missing,
  ).toEqual(['Go']);
});
const key = 'seta-workforce-sandbox-v2';
function open(db, url) {
  cleanup();
  window.scrollTo = vi.fn();
  localStorage.setItem(key, JSON.stringify(db));
  history.replaceState({}, '', url);
  render(<App />);
  return document.querySelector('dialog');
}
it('returns seed j6 through the HM form, keeping the CPO rate private', async () => {
  const db = seed();
  db.jobs[6].monthly = 5100;
  transition(db, 'j6', 'CPO', { decision: 'returnHM', reason: 'Review' });
  const dialog = open(db, '/demand?role=hiring_manager&modal=job&id=j6&lang=en');
  expect(dialog.querySelector('[name=monthly]')).toBeNull();
  await userEvent.selectOptions(dialog.querySelector('[name=city]'), 'Hà Nội');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Save draft' }));
  await userEvent.click(dialog.querySelector('#part-tab-2'));
  await userEvent.click(dialog.querySelector('form button[type=submit]'));
  expect(JSON.parse(localStorage.getItem(key)).jobs[6]).toMatchObject({
    gate: 'TA Manager',
    monthly: 5100,
  });
});
it('gives the assigned recruiter a working button in both languages', async () => {
  for (const lang of ['vi', 'en']) {
    const { db } = setup();
    const dialog = open(db, '/demand?role=recruiter&modal=job&id=mixed&lang=' + lang);
    const btn = [...dialog.querySelectorAll('button')].find(
      (b) => b.parentElement.textContent.includes('Sam Pham') && b.closest('.row'),
    );
    expect(btn).toBeTruthy();
    await userEvent.click(btn);
    expect(JSON.parse(localStorage.getItem(key)).candidates.at(-1)).toMatchObject({
      poolOrigin: 'c18',
      job: 'mixed',
      stage: 'Attached',
    });
  }
});
import { proposeEdit, reviewEdit } from './v2/amendments.js';
import { progress } from './v2/evaluation.js';
import {endorse} from './v2/staffingReview.js';
import { matches } from './v2/workflow.js';
it('holds internal capacity until return and ignores the removed spend cap', () => {
  const db = seed(),
    j = db.jobs[6],
    p = j.selected[0];
  transition(db, j.id, 'CPO', { decision: 'return', reason: 'Revisit' });
  transition(db, j.id, 'TA Manager', { ...proposal, selected: [p], talentIds: [] });
  expect(matches(db, { ...j, id: 'other' }).some((x) => x.id === p)).toBe(false);
  endorse(j,policyFor(db,'hiring_manager'),p,'Confirmed',true);
  transition(db, j.id, 'CPO', { funded: 1, cost: 2000, status: 'Budgeted', partialReason:'One funded seat',envelope: 1750 });
  expect(j.gate).toBe('Approved');
  expect(j.envelope).toBeNull();
});
it('retains the approved JD and rate until authorized and hides financial history from TA', () => {
  const { db, j } = setup();
  upgrade(db);
  let prior = structuredClone(db);
  proposeEdit(j, { description: 'New scope' }, 'Recruiter');
  assertWrite(prior, db, policyFor(prior, 'recruiter'));
  prior = structuredClone(db);
  reviewEdit(j, 'CPO', { monthly: 5067, reason: 'Revised scope' });
  assertWrite(prior, db, policyFor(prior, 'cpo'));
  expect(j.monthly).toBe(4000);
  expect(j.description).toBeUndefined();
  expect(JSON.stringify(policyFor(db, 'ta_manager').data.jobs.at(-1))).not.toContain('5067');
  prior = structuredClone(db);
  reviewEdit(j, 'CEO', { reason: 'OK' });
  assertWrite(prior, db, policyFor(prior, 'ceo'));
  expect(j.monthly).toBe(5067);
  expect(j.description).toBe('New scope');
  expect(JSON.stringify(policyFor(db, 'ta_manager').data.jobs.at(-1))).not.toContain('5067');
});
it('counts assigned, onboarded and billable separately', () => {
  const { db, j } = setup();
  const id = startPool(db, j.id, 'c18');
  const c = db.candidates.at(-1);
  Object.assign(c, { stage: 'Offer', offer: { state: 'Accepted', start: date(10) } });
  expect(progress(db, j, date())['Accepted offers']).toBe(1);
  advance(db, id, 'Hired');
  expect(progress(db, j, date())).toMatchObject({
    'Awaiting onboarding': 1,
    Onboarded: 0,
    'Active allocations': 0,
    'Confirmed billable': 0,
  });
});
it.each(['hiring_manager', 'ta_manager', 'recruiter', 'cpo', 'ceo', 'super_admin', 'member'])(
  'renders both locales and isolates finance for %s',
  (role) => {
    const db = seed();
    const j = db.jobs[6];
    Object.assign(j, {
      monthly: 9123,
      cost: 3432,
      internalCost: 2345,
      envelope: 15555,
      months: 6,
      delayDays: 10,
      history: [
        { time: Date.now(), role: 'CPO', gate: 'CEO', changes: [{ key: 'cost', to: 3432 }] },
      ],
    });
    for (const lang of ['vi', 'en']) {
      const dialog = open(db, '/demand?role=' + role + '&modal=job&id=j6&lang=' + lang);
      if (role === 'member') {
        expect(dialog.getAttribute('aria-label')).toBe(
          lang === 'vi' ? 'Không khả dụng' : 'Unavailable',
        );
        continue;
      }
      expect(dialog.textContent).not.toMatch(/NaN|undefined|Infinity/);
      if(role==='cpo'){
        fireEvent.click(within(dialog).getByRole('tab',{name:lang==='vi'?'Quyết định':'Decision'}));
        expect(dialog.textContent).toContain(lang==='vi'?'Lương offer tối đa / tháng':'Maximum offer salary / month');
      }else if(role==='ceo'){
        expect(dialog.textContent).toContain(
          lang === 'vi' ? 'Chi phí cả kỳ' : 'Cost over term',
        );
      } else
        // The hiring manager reads the client rate back; cost and envelope stay hidden from all of them.
        expect(dialog.textContent.replace(/[,.]/g, '')).not.toMatch(
          role === 'hiring_manager' ? /3432|2345|15555/ : /9123|3432|2345|15555/,
        );
    }
  },
);
import { delegates } from './v2/access.js';
it('limits delegation by role, project and active status', () => {
  const db = seed();
  db.directory = ['ok', 'wrong', 'off', 'unrelated'].map((id) => ({
    id,
    name: id,
    roles: [id === 'wrong' ? 'recruiter' : 'cpo'],
    scope: 'account',
    values: [id === 'unrelated' ? 'AVIA' : 'Aeris'],
    disabled: id === 'off',
  }));
  expect(delegates(db, db.jobs[6]).map((x) => x.id)).toEqual(['ok']);
});
it('ignores legacy support and transfers access to the sole assignee', () => {
  const { db, j } = setup();
  expect(policyFor(db, 'sample-mai').data.jobs.some((x) => x.id === j.id)).toBe(false);
  j.support = 'Mai Tran';
  expect(policyFor(db, 'sample-mai').data.jobs.some((x) => x.id === j.id)).toBe(false);
  j.owner = 'Mai Tran';
  expect(policyFor(db, 'recruiter').data.jobs.some((x) => x.id === j.id)).toBe(false);
  expect(policyFor(db, 'sample-mai').data.jobs.at(-1).followUp[0].id).toBe('c18');
});
it('calculates internal costs and preserves only the approved budget when CEO cuts external seats', () => {
  const db = seed(),
    j = db.jobs[6];
  transition(db, j.id, 'CPO', {
    cost: 2500,
    internalCost: 1600,
    status: 'Budgeted',
    funded: 3,
    monthly: 4000,
    delayDays: 5,
    escalate: true,
    cpoNote: 'Pilot',
  });
  expect(scenario(j).total).toBe(6600);
  expect(financials(j, scenario(j))).toMatchObject({
    savings: 900,
    alternative: 7500,
  });
  const before = structuredClone(db);
  transition(db, j.id, 'CEO', { funded: 1,reason:'Risk' });
  assertWrite(before, db, policyFor(before, 'ceo'));
  expect(scenario(j).total).toBe(1600);
  expect(j.budget).toBeNull();
});
it('accepts optional price in VND per day, preserves overrides and uses the normalized price only in finance', async () => {
  const db = seed();
  db.catalog = { Project: ['Test project'] }; rateAccess(db,'Test project');
  const dialog = open(db, '/demand?role=hiring_manager&modal=create&lang=en');
  const field = (name) => dialog.querySelector('[name=' + name + ']');
  for (const [name, v] of Object.entries({
    client: 'Test project',
    city: 'Hà Nội',
    currency: 'VND',
    unit: 'Day',
  }))
    await userEvent.selectOptions(field(name), v);
  expect(field('daysPerMonth')).toBeNull();
  for (const [name, v] of Object.entries({
    title: 'UI lead',
    monthly: '5000000',
    fx: '25000',

    skills: 'Figma',
    level0: '3',
    years0: '2',
  }))
    if (field(name).tagName === 'SELECT') await userEvent.selectOptions(field(name), v);
    else await userEvent.type(field(name), v);
  await userEvent.click(dialog.querySelector('#part-tab-2'));
  await userEvent.click(dialog.querySelector('form button[type=submit]'));
  const saved = JSON.parse(localStorage.getItem(key));
  expect(saved.jobs.at(-1)).toMatchObject({
    client: 'Test project',
    monthly: 4400,
    minimum: { Figma: 3 },
    years0: '2',
  });
  const ta = policyFor(saved, 'ta_manager').data.jobs.at(-1);
  expect(ta.inputRate).toBeUndefined();
  expect(ta.monthly).toBeUndefined();
  expect(ta.fx).toBeUndefined();
});
it('walks one mixed request through five views and the recruiter inbox without model shortcuts', async () => {
  const saved = () => JSON.parse(localStorage.getItem(key));
  let dialog = open(rateAccess(seed(),'Aeris'), '/demand?role=hiring_manager&modal=create&lang=en');
  const field = (name) => dialog.querySelector('[name=' + name + ']');
  const enter = async (values) => {
    for (const [k, value] of Object.entries(values)) {
      await userEvent.clear(field(k));
      await userEvent.type(field(k), value);
    }
  };
  const submit = () => userEvent.click(dialog.querySelector('form button[type=submit]'));
  await userEvent.selectOptions(field('client'), 'Aeris');
  await userEvent.selectOptions(field('city'), 'Hà Nội');
  await enter({ title: 'Mixed test', qty: '2', skills: 'Figma', monthly: '4000', months: '6' });
  await userEvent.selectOptions(field('staffing'),'Flexible');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Save draft' }));
  await userEvent.click(dialog.querySelector('#part-tab-2'));
  await userEvent.click(
    [...dialog.querySelectorAll('label')]
      .find((x) => x.textContent.includes('Sam Pham'))
      .querySelector('input'),
  );
  await submit();
  const id = saved().jobs.at(-1).id;
  const review = (role) =>
    open(saved(), '/approvals?role=' + role + '&modal=job&id=' + id + '&lang=en');
  dialog = review('ta_manager');
  await userEvent.click(document.querySelector('button[aria-label$="Mai Tran"]'));
  await enter({ low: '1700', high: '2100', reason: 'Timing' });
  await userEvent.click(field('reviewed'));
  await submit();
  expect(saved().jobs.at(-1).gate).toBe('CPO');
  dialog = review('cpo');
  await userEvent.click(within(dialog).getByRole('tab',{name:'Decision'}));
  // Per-person salaries are set inside the revenue, cost and profit table.
  await userEvent.click(within(dialog).getByRole('button', { name: 'Set per person' }));
  await enter({ 'high-0':'2000','high-1':'2200', cpoNote:'Review allocation' });
  await submit();
  expect(saved().jobs.at(-1).gate).toBe('Approved');
  expect(saved().jobs.at(-1).finalDecision.role).toBe('CPO');
  expect(saved().jobs.at(-1).quantityPlan.groups.map(g=>[g.terms.sources,g.quantity])).toEqual([['c18',1],['open',1]]);
  dialog = open(saved(), '/overview?role=sample-mai&modal=notifications&lang=en');
  expect(dialog.textContent).toContain('Contact shortlisted candidates');
  await userEvent.click(
    [...dialog.querySelectorAll('button')].find((b) => b.textContent.includes('Mixed test')),
  );
  dialog = document.querySelector('dialog');
  await userEvent.click(
    [...dialog.querySelectorAll('button')].find((b) => b.textContent === 'Create application'),
  );
  expect(saved().candidates.at(-1)).toMatchObject({ job: id, groupId: 0, poolOrigin: 'c18' });
  expect(sourceCapacity(saved().jobs.at(-1))).toBe(true);
});
