import { it, expect } from 'vitest';
import { seed, date, upgrade } from './v2/model.js';
import { timing, deadline, saveTA, transfers, staffing } from './v2/ta.js';
import { roster } from './v2/recruiting.js';
import { transition } from './v2/workflow.js';
import { policyFor, assertWrite } from './v2/access.js';
import { band } from './v2/decision.js';
const fixture = () => {
  const db = seed();
  const j = {
    id: 'ta1',
    title: 'Design',
    client: 'Aeris',
    skills: ['Figma'],
    workflow: true,
    gate: 'TA Manager',
    qty: 2,
    filled: 0,
    requesterId: 'hiring_manager',
    monthly: 4000,
    due: date(20),
    history: [{ role: 'Hiring Manager', time: Date.now() - 14 * 86400000 }],
  };
  db.jobs.push(j);
  const p = db.people.find((p) => p.id === 'p2');
  p.assignments = [
    {
      id: 'x',
      project: 'AVIA',
      start: date(-4),
      end: date(5),
      pct: 100,
      managerId: 'hiring_manager',
    },
  ];
  upgrade(db);
  const v = {
    selected: ['p2'],
    talentIds: ['c18'],
    reviewed: true,
    owner: 'Linh Pham',
    reason: 'New plan',
    low: 1800,
    high: 2400,
    poolPay: { c18: 2100 },
    scout: 'Search A',
  };
  return { db, j, v };
};
it('counts working hours through lunch, weekend and reassignment', () => {
  const start = Date.parse('2026-12-18T11:30:00+07:00');
  expect(deadline(start, 6)).toBe(Date.parse('2026-12-21T09:30:00+07:00'));
  const j = {
    gate: 'TA Manager',
    history: [
      { time: start, role: 'CPO' },
      { time: start + 50000, assignment: true },
    ],
  };
  // A returned request is not accepted again, so only the submit deadline applies.
  expect(timing(j, { taAccept: 2 }, start + 4 * 3600000).late).toBe(false);
  expect(timing(j, { taAccept: 2, taSubmit: 2 }, start + 4 * 3600000)).toMatchObject({
    returned: true,
    late: true,
  });
  j.taAccepted = start + 100;
  expect(timing(j, { taSubmit: 6 }).due).toBe(deadline(start, 6));
});
it('enforces source manager confirmation and preserves individual pay through approval review', () => {
  const { db, j, v } = fixture();
  const draft = structuredClone(db);
  saveTA(draft, j.id, v, 'ta_manager');
  assertWrite(db, draft, policyFor(db, 'ta_manager'));
  expect(() => transition(draft, j.id, 'TA Manager', v)).toThrow('Manager confirmation');
  const approved = structuredClone(draft);
  approved.releases[0].state = 'approved';
  expect(() => assertWrite(draft, approved, policyFor(draft, 'ta_manager'))).toThrow();
  assertWrite(draft, approved, policyFor(draft, 'hiring_manager'));
  const next = structuredClone(approved);
  transition(next, j.id, 'TA Manager', v);
  assertWrite(approved, next, policyFor(approved, 'ta_manager'));
  expect(next.jobs.at(-1)).toMatchObject({ gate: 'CPO', poolPay: { c18: 2100 }, filled: 0 });
  expect(next.releases).toEqual([]);
  expect(policyFor(next, 'hiring_manager').data.jobs.at(-1).poolPay).toBeUndefined();
  expect(policyFor(next, 'cpo').data.jobs.at(-1).poolPay).toEqual({ c18: 2100 });
  expect(next.candidates.find((c) => c.id === 'c18').pool).toBe(true);
});
it('invalidates confirmation on changes and blocks refused releases', () => {
  const { db, j, v } = fixture();
  saveTA(db, j.id, v, 'ta_manager');
  db.releases[0].state = 'declined';
  expect(() => transition(db, j.id, 'TA Manager', v)).toThrow('Manager confirmation');
  db.releases[0].state = 'approved';
  j.due = date(21);
  expect(transfers(db, j, v.selected)[0].state).toBe('pending');
});
it('allows TA to return an unchanged JD only with a reason, clears private draft', () => {
  const { db, j, v } = fixture();
  saveTA(db, j.id, v, 'ta_manager');
  expect(() => transition(db, j.id, 'TA Manager', { decision: 'returnHM' })).toThrow();
  const next = structuredClone(db);
  transition(next, j.id, 'TA Manager', { decision: 'returnHM', reason: 'Change level' });
  assertWrite(db, next, policyFor(db, 'ta_manager'));
  expect(next.jobs.at(-1)).toMatchObject({
    gate: 'Hiring Manager',
    reason: 'Change level',
    title: j.title,
  });
  expect(next.jobs.at(-1).taDraft).toBeUndefined();
});
it('rejects invalid individual pay and dates, allows unknown selling rates', () => {
  const { db, j, v } = fixture();
  v.selected = [];
  j.monthly = null;
  expect(() => transition(db, j.id, 'TA Manager', { ...v, poolPay: { c18: 2500 } })).toThrow(
    'salary',
  );
  expect(() => transition(db, j.id, 'TA Manager', { ...v, targetDate: date(40) })).toThrow(
    'target date',
  );
  expect(band(j, v.high, {})).toBe('Not assessed');
  transition(db, j.id, 'TA Manager', v);
  expect(j.gate).toBe('CPO');
});
it.each([
  [2600, 'Meets target'],
  [2800, 'Meets target'],
  [2801, 'Below target'],
  [3000, 'Below target'],
])('checks TA salary boundary %i', (high, expected) =>
  expect(band({ monthly: 4000, qty: 1 }, high, { overhead: 0 })).toBe(expected),
);
it('skips public holidays when counting working hours', () => {
  // Thursday 08:00 in Vietnam, 8 working hours fill that day; 16 hours end Friday 17:00.
  const start = Date.parse('2027-01-07T08:00:00+07:00');
  expect(deadline(start, 16)).toBe(Date.parse('2027-01-08T17:00:00+07:00'));
  expect(deadline(start, 16, ['2027-01-08'])).toBe(Date.parse('2027-01-11T17:00:00+07:00'));
});
it('TC5 counts on-time hires per person, so a three-person position filled twice in time reads 2 of 3', () => {
  const db = seed();
  const name = roster(db, { skills: ['Go'] })[0];
  db.jobs.push({ id: 'big', title: 'Go', skills: ['Go'], owner: name, qty: 3, filled: 3, due: date(-10), gate: 'Approved' });
  for (const [i, start] of [date(-20), date(-10), date(-2)].entries())
    db.candidates.push({ id: 'h' + i, name: 'H' + i, job: 'big', stage: 'Hired', applied: date(-40), since: date(-30), onboarding: { start } });
  const before = staffing(seed(), { skills: ['Go'] }).find((x) => x.name === name);
  const row = staffing(db, { skills: ['Go'] }).find((x) => x.name === name);
  expect(row.total - before.total).toBe(3);
  expect(row.onTime - before.onTime).toBe(2);
  expect(row.fit).toBeGreaterThanOrEqual(0);
  expect(row.fit).toBeLessThanOrEqual(100);
});
it('TC6 the TA draft keeps the expected end date', () => {
  const { db, j } = fixture();
  saveTA(db, j.id, { selected: [], talentIds: [], owner: '', targetDate: date(10), targetEnd: date(200) }, 'ta_manager');
  expect(j.taDraft.targetEnd).toBe(date(200));
  expect(j.taDraft.targetDate).toBe(date(10));
});
