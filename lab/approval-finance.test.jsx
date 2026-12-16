import { expect, it } from 'vitest';
import { financials } from './v2/evaluation.js';
import { scenario } from './v2/decision.js';
import { transition } from './v2/workflow.js';
import { seed } from './v2/model.js';
const make = (x = {}) => {
  const j = { monthly: 4312, qty: 3, months: 2, allocationMonths: 3, cost: 3000, ...x };
  return financials(j, scenario(j));
};
it('separates billed and allocated months when calculating risk and required rates', () => {
  expect(make()).toMatchObject({
    revenue: 25872,
    total: 27000,
    result: -1128,
    breakEven: 4500,
    target: 6923.08,
  });
  expect(make().margin).toBeCloseTo(-4.36);
  expect(make({ monthly: 6923.08 }).margin).toBeGreaterThanOrEqual(35);
  expect(make({ monthly: 6923.07 }).margin).toBeLessThan(35);
});
it('keeps unknown prices, periods and costs distinct from zero margin', () => {
  expect(make({ monthly: null })).toMatchObject({
    margin: null,
    total: 27000,
    revenue: null,
    result: null,
    breakEven: 4500,
  });
  expect(make({ months: null })).toMatchObject({
    margin: null,
    total: 27000,
    target: null,
    result: null,
  });
  expect(make({ cost: null })).toMatchObject({
    margin: null,
    total: null,
    target: null,
    result: null,
  });
  expect(make({ monthly: 4500 })).toMatchObject({ margin: 0, result: 0 });
});
it('caps delay exposure at total billed revenue and does not deduct it twice', () => {
  expect(make({ delayDays: 100 })).toMatchObject({ delay: 25872, result: -1128 });
});
it('updates the projected term on an internal-only alternative', () => {
  expect(make({ funded: 1, selected: ['p1'], internalCost: 1600 })).toMatchObject({
    total: 4800,
    revenue: 8624,
    breakEven: 2400,
  });
});
it('cannot approve a rejected plan directly and clears old choices on CPO resubmission', () => {
  const db = seed(),
    j = db.jobs[7];
  j.rejectedPlans = { 2: 'Revisit staffing' };
  expect(() => transition(db, j.id, 'CEO', { funded: 2 })).toThrow();
  transition(db, j.id, 'CEO', { decision: 'return', reason: 'Revisit staffing' });
  transition(db, j.id, 'CPO', { funded: 2, cost: 2400, cpoNote: 'New price', status: 'Budgeted' });
  expect(j.rejectedPlans).toBeUndefined();
  transition(db, j.id, 'CEO', { funded: 2 });
  expect(j.gate).toBe('Approved');
});
