import { it, expect } from 'vitest';
import { seed } from './v2/model.js';
import { price, limits } from './v2/approvalFinance.js';
import { proposal, scenario, reasons } from './v2/decision.js';
import { transition } from './v2/workflow.js';
import { assertWrite, policyFor } from './v2/access.js';
import { terms } from './v2/seats.js';

it('uses billed MM for revenue and allocated MM for mixed staffing cost', () => {
  const job = {
    qty: 3,
    monthly: 4000,
    selected: ['p'],
    talentIds: ['c'],
    allocationMonths: 6,
    months: 5.5,
  };
  const v = {
    funded: 3,
    status: 'Budgeted',
    approvedLow: 1800,
    costRows: [{ cost: 2200 }, { high: 2000 }, { high: 2300 }],
  };
  const j = proposal(job, { ...v, ...price({ people: [], rules: seed().rules }, job, v) });
  const f = scenario(j),
    x = limits({}, j, f);
  expect(f.margin).toBeGreaterThan(35);
  expect(x).toMatchObject({
    revenue: 66000,
    total: 44160,
    result: 21840,
    cap: 46200,
    rate: 3823.38,
  });
  expect(x.margin).toBeCloseTo(33.09);
  expect(reasons({}, j)).toEqual([]);
  expect(reasons({}, { ...j, months: 4 })).toContain('Below margin target');
});
it('retains individual limits through CEO approval even when target is met', () => {
  const db = seed(),
    j = db.jobs.find((j) => j.id === 'j6');
  Object.assign(j, {
    months: 6,
    allocationMonths: 6,
    selected: [],
    talentIds: [],
    checked: db.people.map((p) => p.id),
  });
  const next = structuredClone(db);
  transition(next, 'j6', 'CPO', {
    funded: 3,
    status: 'Budgeted',
    approvedLow: 1800,
    budget: 2100,
    costRows: [{ high: 2000 }, { high: 2050 }, { high: 2100 }],
  });
  const saved = next.jobs.find((j) => j.id === 'j6');
  expect(saved.gate).toBe('CEO');
  assertWrite(db, next, policyFor(db, 'cpo'));
  const prior=structuredClone(next);transition(next,saved.id,'CEO',{});assertWrite(prior,next,policyFor(prior,'ceo'));expect(saved.gate).toBe('Approved');
  expect([1, 2, 3].map((i) => terms(saved, i).high)).toEqual([2000, 2050, 2100]);
});
