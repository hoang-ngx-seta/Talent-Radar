import {prepareInterview} from './offerFixture.js';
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
    delegation: {by:'ceo',to:'cpo',until:date(7),high:2500},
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
  expect(j.gate).toBe('Approved');
  return { db, j };
}
it('CPO applies an in-policy amendment without a CEO queue entry',()=>{
  const {db,j}=approved();
  proposeEdit(j,{description:'Updated scope'},'Hiring Manager');
  const before=structuredClone(db);
  reviewEdit(j,'CPO',{monthly:5200,reason:'Signed change'},db);
  expect(j.amendment).toBeUndefined();
  expect(j.monthly).toBe(5200);
  expect(j.description).toBe('Updated scope');
  assertWrite(before,db,policyFor(before,'cpo'));
});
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
  prepareInterview(db,c.id);
  offerDecision(db, c.id, 'Draft', { salary, expires: date(3), start: date(8) }, 'TA Manager');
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

it('TC1 CPO approves a budgeted request at target', () => {
  expect(approved().j.gate).toBe('Approved');
});

it('requires CPO recommendation and CEO approval on either side of the floor', () => {
  let { db, j } = approved();
  let c = offer(db, j, 2800);
  expect(c.offer).toMatchObject({ overLimit: true, route: 'cpo' });
  offerDecision(db, c.id, 'Approved', {}, 'CPO');
  expect(c.offer.state).toBe('Draft');offerDecision(db,c.id,'Approved',{reason:'Exception'},'CEO');
  expect(c.offer.state).toBe('Approved');
  ({ db, j } = approved());
  c = offer(db, j, 3000);
  expect(c.offer.route).toBe('cpo');
  expect(() => offerDecision(db, c.id, 'Approved', {}, 'CEO')).toThrow();
  offerDecision(db,c.id,'Approved',{},'CPO');
  offerDecision(db, c.id, 'Approved', {reason:'Exception'}, 'CEO');
  expect(c.offer.state).toBe('Approved');
});

it('a source change follows the 30% rule and records the new recruiter', () => {
  for (const [high, gate] of [
    [2700, 'CEO'],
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
    changeSource(db,j.id,'CEO',{note:'OK'}); expect(j.owner).toBe('Mai Tran');
  }
});

it('an offer cannot be sent while a client rate change is pending, and the recruiter sees no amount', () => {
  const { db, j } = approved();
  const c = offer(db, j, 2400);
  offerDecision(db, c.id, 'Approved', {}, 'CPO');
  expect(c.offer.state).toBe('Approved');
  proposeEdit(j, { description: 'New scope' }, 'Hiring Manager');
  reviewEdit(j, 'CPO', { monthly: 4123, reason: 'Client asked' }, db);
  expect(() => offerDecision(db, c.id, 'Sent', prepareInterview(db,c.id), 'Recruiter')).toThrow(/rate change/);
  const seen = policyFor(db, 'recruiter').data.jobs.find((x) => x.id === j.id);
  expect(seen.amendment.rate).toBe(true);
  expect(JSON.stringify(seen)).not.toContain('4123');
  reviewEdit(j, 'CEO', { reject: true, reason: 'Keep the rate' }, db);
  offerDecision(db, c.id, 'Sent', prepareInterview(db,c.id), 'Recruiter');
  expect(c.offer.state).toBe('Sent');
});

it('TC3 shows blocked offer warnings above all costs and keeps the decision bar separate', () => {
  const { db, j } = approved();
  const c = offer(db, j, 2800);
  c.offer.charges = { allowance: 50, relocation: 500, referral: 100 };
  c.offer.route = 'blocked';
  open(db, 'cpo');
  pick('An Nguyen');
  const table = pane().querySelector('table');
  expect(table.previousElementSibling.getAttribute('role')).toBe('alert');
  expect(table.textContent).toContain('Di chuyển');
  expect(table.textContent.indexOf('(GM)')).toBeGreaterThan(0);
  expect(table.textContent.indexOf('(GM)')).toBeLessThan(table.textContent.indexOf('Di chuyển'));
  expect(pane().lastElementChild.classList.contains('decBar')).toBe(true);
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
  fireEvent.click(within(pane()).getByRole('button', { name: 'Trình CEO' }));
  expect(read().candidates.find((c) => c.id === 'off1').offer.route).toBe('ceo');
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

const openAs = (role, id, db) => {
  window.scrollTo = vi.fn();
  cleanup();
  if (db) localStorage.setItem(KEY, JSON.stringify(db));
  history.replaceState({}, '', `/approvals?role=${role}&modal=job&id=${id}&lang=vi`);
  render(<App />);
  return document.querySelector('dialog');
};

const choose = (panel, kind) => fireEvent.click(panel.querySelector(`tr[data-option=${kind}] input`));

it('TC5 the option table compares three ways to staff and marks the TAM proposal', () => {
  localStorage.clear();
  const panel = openAs('cpo', 'j6', seed());
  const table = panel.querySelector('table[aria-label="Chọn phương án"]');
  const rows = [...table.querySelectorAll('tbody tr')];
  expect(rows.map((r) => r.dataset.option)).toEqual(['mix', 'external', 'internal']);
  const mix = rows[0];
  expect(mix.querySelector('input').checked).toBe(true);
  expect(mix.querySelector('.proposedTag').textContent).toBe('TAM đề xuất');
  expect(mix.textContent).toContain('1 nội bộ, 2 tuyển ngoài');
  expect(mix.textContent).toContain('$6,320');
  expect(mix.textContent).toContain('47,3%');
  // Three external hires at the proposed ceiling: 3 x 2,050 x 1.2.
  expect(rows[1].textContent).toContain('Ước tính');
  expect(rows[1].textContent).toContain('$7,380');
  expect(rows[1].textContent).toContain('38,5%');
  expect(rows[1].textContent).toContain('Có 1 người nội bộ khớp, cần ghi lý do');
  expect(rows[2].querySelector('input').disabled).toBe(true);
  expect(rows[2].textContent).toContain('Chỉ 1/3 người nội bộ khớp và rảnh');
  expect(panel.querySelector('table.ledger')).toBeTruthy();
});

it('lets the CPO refer a decision to the CEO with a reason, without recording opposition', () => {
  localStorage.clear();
  const panel = openAs('cpo', 'j6', seed());
  const toggle = within(panel).getByLabelText('Gửi CEO');
  const submit = panel.querySelector('form footer button.primary');
  expect(panel.textContent).not.toContain('Không đồng ý');
  fireEvent.click(toggle);
  expect(submit.textContent).toContain('Trình CEO');
  expect(panel.querySelector('[name=cpoNote]').required).toBe(true);
  fireEvent.click(toggle);
  expect(submit.textContent).toContain('Duyệt yêu cầu');
  fireEvent.click(toggle);
  fireEvent.change(panel.querySelector('[name=cpoNote]'), { target: { value: 'Xin ý kiến CEO' } });
  fireEvent.click(submit);
  const j = read().jobs.find(x => x.id === 'j6');
  expect(j.gate).toBe('CEO');
  expect(j.recommendation).toMatchObject({ opposed: false, reason: 'Xin ý kiến CEO' });
});

it('allows the CEO to return the submitted plan directly to CPO', () => {
  localStorage.clear();
  const panel = openAs('ceo', 'j7', seed());
  expect(panel.querySelector('.reqCheck')).toBeNull();
  fireEvent.change(within(panel).getByLabelText('Trả về'), { target: { value: 'return' } });
  fireEvent.change(panel.querySelector('footer input[required]'), { target: { value: 'Kiểm tra lại ngân sách' } });
  fireEvent.click(within(panel).getByRole('button', { name: 'Xác nhận' }));
  expect(read().jobs.find(x => x.id === 'j7').gate).toBe('CPO');
});

it('TC6 choosing another option sends the request back to TAM with that option', () => {
  localStorage.clear();
  const panel = openAs('cpo', 'j6', seed());
  choose(panel, 'external');
  expect(panel.querySelector('table.ledger')).toBeNull();
  expect(panel.querySelector('.optionAway').textContent).toContain('quay về TAM');
  const main = panel.querySelector('form footer button.primary');
  expect(main.textContent).toContain('Trả về TAM chọn lại người');
  fireEvent.click(main);
  const reason = panel.querySelector('footer input[required]');
  expect(reason.value).toContain('Ngoài toàn bộ, 3 người');
  fireEvent.click(within(panel).getByRole('button', { name: 'Xác nhận' }));
  const j = read().jobs.find((x) => x.id === 'j6');
  expect(j.gate).toBe('TA Manager');
  expect(j.askedOption).toEqual({ kind: 'external', count: 3, by: 'CPO' });
  expect(j.history.at(-1).reason).toContain('Ngoài toàn bộ');
});

it('TC7 TAM sees the option that was asked for and it clears when TAM submits again', () => {
  localStorage.clear();
  let panel = openAs('cpo', 'j6', seed());
  choose(panel, 'external');
  fireEvent.click(panel.querySelector('form footer button.primary'));
  fireEvent.click(within(panel).getByRole('button', { name: 'Xác nhận' }));
  panel = openAs('ta_manager', 'j6');
  fireEvent.click(within(panel).getByRole('tab', { name: /Nhân sự/ }));
  expect(panel.querySelector('.askedOption').textContent).toBe('CPO yêu cầu: Ngoài toàn bộ, 3 người');
  const db = read();
  const j = db.jobs.find((x) => x.id === 'j6');
  transition(db, 'j6', 'TA Manager', {
    owner: j.owner,
    reviewed: true,
    low: j.low,
    high: j.high,
    selected: [],
    talentIds: [],
    reason: 'Tuyển ngoài toàn bộ theo yêu cầu của CPO',
  });
  expect(j.gate).toBe('CPO');
  expect(j.askedOption).toBeNull();
});

it('TC8 the CEO choosing another option returns the request to the CPO', () => {
  localStorage.clear();
  const panel = openAs('ceo', 'j7', seed());
  expect(panel.querySelector('form footer button.primary').textContent).toContain('Duyệt 2 người');
  choose(panel, 'external');
  const main = panel.querySelector('form footer button.primary');
  expect(main.textContent).toContain('Trả về CPO');
  fireEvent.click(main);
  fireEvent.click(within(panel).getByRole('button', { name: 'Xác nhận' }));
  const j = read().jobs.find((x) => x.id === 'j7');
  expect(j.gate).toBe('CPO');
  expect(j.askedOption).toMatchObject({ kind: 'external', by: 'CEO' });
});

it('prices all staffing options using the same billed effort', () => {
  localStorage.clear();
  const db = seed();
  db.jobs.find(j => j.id === 'j6').requiredPct = 50;
  const panel = openAs('cpo', 'j6', db);
  const external = panel.querySelector('[data-option=external]');
  expect(external.textContent).toContain('23%');
  expect(external.textContent).not.toContain('38,5%');
});

it('rejects an invalid negotiation ceiling before it reaches the CEO', () => {
  const { db, j } = approved();
  const c = offer(db,j,2800);
  expect(() => offerDecision(db,c.id,'Approved',{high:2700},'CPO')).toThrow('Check the budget.');
  expect(c.offer.recommendation).toBeUndefined();
});
