import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi, beforeEach } from 'vitest';
import { App } from './v2/main.jsx';
import { seed, date, offerDecision } from './v2/model.js';
import { policyFor, assertWrite } from './v2/access.js';
import { payLevel, recordPay, applyRateChange } from './v2/candidateFlow.js';
import { saveScreen } from './v2/hiringSteps.js';
import { reviewEdit } from './v2/amendments.js';

const key = 'seta-workforce-sandbox-v2';
const read = () => JSON.parse(localStorage.getItem(key));
beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn();
  window.alert = vi.fn();
});
function visit(url, role, lang = 'en') {
  cleanup();
  history.replaceState({}, '', url + (url.includes('?') ? '&' : '?') + 'role=' + role + '&lang=' + lang);
  return render(<App />).container;
}
const hidden = [
  'budget',
  'approvedLow',
  'offerBands',
  'envelope',
  'costRows',
  'cost',
  'internalCost',
  'salaryCeiling',
  'visibleMargin',
  'targetGM',
  'rateChange',
];
// Offer drafted above the ceiling so the offer carries a computed margin.
function withOffer(db) {
  const c = db.candidates.find((x) => x.id === 'c2');
  const j = db.jobs.find((x) => x.id === c.job);
  j.workflow = true;
  c.offer = { state: 'Draft', salary: 2500, route: 'ceo', margin: 25, cap: j.budget, expires: date(5) };
  return db;
}

it('redacts money fields per role in the projected data', () => {
  const db = withOffer(seed());
  for (const role of ['recruiter', 'ta_manager']) {
    const { jobs, candidates } = policyFor(db, role).data;
    expect(jobs.length).toBeGreaterThan(0);
    for (const j of jobs) {
      for (const k of [...hidden, 'monthly', 'hmRate', 'inputRate']) expect(j, role + ' ' + k).not.toHaveProperty(k);
      for (const h of j.history || []) expect(h).not.toHaveProperty('changes');
    }
    for (const c of candidates)
      for (const o of [c.offer, ...(c.versions || [])].filter(Boolean)) {
        expect(o).not.toHaveProperty('margin');
        expect(o).not.toHaveProperty('cap');
      }
  }
  const hm = policyFor(db, 'hiring_manager').data.jobs;
  expect(hm.some((j) => j.monthly > 0)).toBe(true);
  for (const j of hm) for (const k of hidden) expect(j, 'hm ' + k).not.toHaveProperty(k);
  for (const role of ['cpo', 'ceo']) {
    const j = policyFor(db, role).data.jobs.find((x) => x.id === 'j0');
    expect(j.budget).toBe(2000);
    expect(j.monthly).toBe(4000);
  }
  const cpo = policyFor(db, 'cpo').data.candidates.find((c) => c.id === 'c2');
  expect(cpo.offer.margin).toBe(25);
});

it('never renders rate, margin or ceiling for TAM and Recruiter', () => {
  const db = withOffer(seed());
  const words = /margin|biên lợi|selling rate|giá bán|ceiling|trần|lương offer được duyệt|approved salary|budget|ngân sách/i;
  for (const role of ['recruiter', 'ta_manager'])
    for (const lang of ['en', 'vi']) {
      localStorage.setItem(key, JSON.stringify(db));
      const urls = ['/overview', '/demand', '/positions', '/candidates', '/offers', '/onboarding', '/talent', '/approvals'];
      for (const j of db.jobs) urls.push('/demand?modal=job&id=' + j.id, '/approvals?modal=job&id=' + j.id);
      for (const c of db.candidates.slice(0, 20)) urls.push('/candidates?modal=candidate&id=' + c.id);
      for (const u of urls) {
        const text = visit(u, role, lang).textContent;
        expect(text.match(words), `${role} ${lang} ${u}`).toBeNull();
      }
    }
});

it('HM sees the client rate but no margin, cost or ceiling', () => {
  localStorage.setItem(key, JSON.stringify(seed()));
  for (const id of ['j6', 'j7']) {
    const text = visit('/demand?modal=job&id=' + id, 'hiring_manager').textContent;
    expect(text).toMatch(/4,000/);
    expect(text).not.toMatch(/margin|ceiling|overhead/i);
  }
});

it('assesses pay as Within, Review or Over', () => {
  const db = seed();
  const j = db.jobs.find((x) => x.id === 'j0');
  expect(payLevel(db, j, 2000)).toBe('Within');
  expect(payLevel(db, j, 2200)).toBe('Review');
  expect(payLevel(db, j, 2500)).toBe('Over');
  expect(payLevel(db, { ...j, monthly: null }, 2500)).toBe(null);
  // Before approval there is no CPO ceiling: the 30% margin limit decides.
  expect(payLevel(db, { ...j, gate: 'CPO' }, 2200)).toBe('Within');
  expect(payLevel(db, { ...j, gate: 'CPO' }, 2500)).toBe('Over');
});

it('evaluates only on save and logs who, when and level', () => {
  const db = seed();
  const c = db.candidates.find((x) => x.id === 'c1');
  expect(c.payCheck).toBeUndefined();
  saveScreen(db, 'c1', { summary: 'ok', decision: 'Verify', expected: '2200' }, 'Mai Tran');
  expect(c.payCheck.screening).toMatchObject({ level: 'Review', by: 'Mai Tran' });
  expect(c.payCheck.screening.at).toBeGreaterThan(0);
  saveScreen(db, 'c1', { summary: 'ok', decision: 'Verify', expected: '1500' }, 'Mai Tran');
  expect(c.payCheck.screening.level).toBe('Within');
  expect(c.payLog.map((x) => x.level)).toEqual(['Within', 'Review']);
  expect(JSON.stringify(c.payLog)).not.toMatch(/2200|1500/);
});

it('shows no level while typing, then the pill after saving screening', async () => {
  const db = seed();
  db.candidates.find((x) => x.id === 'c13').payCheck = undefined;
  localStorage.setItem(key, JSON.stringify(db));
  const view = visit('/candidates?modal=candidate&id=c13', 'recruiter');
  const summary = [...view.querySelectorAll('summary')].find((s) => /Screening notes|Edit screening/.test(s.textContent));
  await userEvent.click(summary);
  await userEvent.type(view.querySelector('[name=expected]'), '2500');
  expect(view.querySelector('.payLevel')).toBeNull();
  await userEvent.type(view.querySelector('[name=summary]'), 'Strong Go background');
  await userEvent.click(screen.getByRole('button', { name: 'Save screening' }));
  expect(read().candidates.find((x) => x.id === 'c13').payCheck.screening.level).toBe('Over');
  expect(view.querySelector('.payLevel').textContent).toBe('Over limit');
  expect(view.textContent).not.toMatch(/margin|ceiling/i);
});

it('routes the offer by level and records it', () => {
  const db = seed();
  const j = db.jobs.find((x) => x.id === 'j2');
  j.workflow = true;
  const c = db.candidates.find((x) => x.id === 'c2');
  const v = { salary: 2300, expires: date(3), start: date(10), actor: 'Linh Pham' };
  offerDecision(db, 'c2', 'Draft', v, 'Recruiter');
  expect(c.payCheck.offer.level).toBe('Review');
  expect(c.offer.route).toBe('cpo');
});

it('recomputes the ceiling on a rate change and re-routes unsent offers only', () => {
  const db = seed();
  const j = db.jobs.find((x) => x.id === 'j2');
  j.workflow = true;
  const [a, b] = [db.candidates.find((x) => x.id === 'c2'), db.candidates.find((x) => x.id === 'c7')];
  a.offer = { state: 'Approved', route: 'recruiter', approver: 'Within approved salary', salary: 2000 };
  b.stage = 'Offer';
  b.offer = { state: 'Sent', route: 'recruiter', salary: 2000, sent: date() };
  j.amendment = { changes: { monthly: 3000 }, gate: 'CEO', role: 'CPO', time: Date.now() };
  reviewEdit(j, 'CEO', { reason: 'Client cut the rate', actor: 'CEO' }, db);
  expect(j.monthly).toBe(3000);
  expect(j.salaryCeiling).toBe(1750);
  expect(j.budget).toBe(1750);
  expect(j.rateChange.at).toBeGreaterThan(0);
  expect(a.offer.state).toBe('Draft');
  // 2000 at a 3000 rate leaves 20% margin: back to Draft and CEO approval.
  expect(a.offer.route).toBe('ceo');
  expect(a.payCheck.offer.level).toBe('Over');
  expect(b.offer).toMatchObject({ state: 'Sent', salary: 2000 });
  // CPO is told; TAM and Recruiter never see the change marker.
  expect(policyFor(db, 'cpo').data.jobs.find((x) => x.id === 'j2').rateChange).toBeTruthy();
  expect(policyFor(db, 'ta_manager').data.jobs.find((x) => x.id === 'j2')).not.toHaveProperty('rateChange');
  applyRateChange(db, j, 3000, 'CEO');
  expect(j.salaryCeiling).toBe(1750);
});

it('notifies the CPO about the rate change', async () => {
  const db = seed();
  db.jobs.find((x) => x.id === 'j2').rateChange = { at: Date.now(), by: 'CEO' };
  localStorage.setItem(key, JSON.stringify(db));
  const view = visit('/overview?modal=notifications', 'cpo');
  expect(view.textContent).toContain('Selling rate changed');
});

it('lets the CEO write the rate change with its offer re-check', () => {
  const db = seed();
  const j = db.jobs.find((x) => x.id === 'j2');
  j.workflow = true;
  db.candidates.find((x) => x.id === 'c2').offer = { state: 'Approved', route: 'recruiter', approver: 'Within approved salary', salary: 2000 };
  j.amendment = { changes: { monthly: 3000 }, gate: 'CEO', role: 'CPO', time: Date.now() };
  const next = structuredClone(db);
  reviewEdit(next.jobs.find((x) => x.id === 'j2'), 'CEO', { reason: 'Client cut the rate', actor: 'CEO' }, next);
  expect(() => assertWrite(db, next, policyFor(db, 'ceo'))).not.toThrow();
});
