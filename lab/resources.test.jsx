import { it, expect } from 'vitest';
import { seed, book, release, date, gap, eligible, applyMove, reviewMove } from './v2/model.js';
import { dayCapacity, capacityWindow, forecastCapacity, holdsFor, workday } from './v2/capacity.js';
import { opportunity } from './v2/Resources.jsx';
import { matches } from './v2/workflow.js';
import { policyFor, assertWrite } from './v2/access.js';

it('counts short assignments and hidden load, with inclusive ends and weighted weekdays', () => {
  const p = {
    ready: '2026-12-14',
    assignments: [{ start: '2026-12-16', end: '2026-12-17', pct: 60 }],
    otherLoad: [{ start: '2026-12-17', end: '2026-12-17', pct: 40 }],
  };
  const w = capacityWindow(p, '2026-12-14', '2026-12-20');
  expect(w.segments.map((x) => x.free)).toEqual([100, 40, 0, 100]);
  expect(forecastCapacity(p, '2026-12-14', 7).idle).toBe(3.4);
  expect(dayCapacity(p, '2026-12-13').free).toBe(0);
});
it('uses a free interval before a later full booking in both sourcing and mobility', () => {
  const db = seed(),
    p = db.people[0],
    j = db.jobs[0];
  j.endDate = date(8);
  book(db, p.id, { project: 'Next', start: date(9), pct: 100 });
  expect(eligible(p, j)).toBe(true);
  expect(matches(db, j).find((x) => x.id === p.id).free).toBe(j.due);
  const m = applyMove(db, j.id, p.id, 'Growth');
  reviewMove(db, m.id, 'Hiring Manager', 'receive');
  expect(m.state).toBe('Member confirmation');
  expect(()=>reviewMove(db,m.id,'CPO','policy')).toThrow();
  reviewMove(db,m.id,'Member','confirm');
  expect(m.state).toBe('Policy review');
  reviewMove(db,m.id,'CPO','policy');
  expect(m.override).toBe(false);
  expect(p.assignments.at(-1).end).toBe(j.endDate);
});
it('prevents double booking a reserved interval until expiry while leaving other dates open', () => {
  const db = seed(),
    p = db.people[0],
    j = db.jobs[0];
  const overlap = workday(date(4));
  const hold = Object.assign(db.jobs[6], {
    selected: [p.id],
    due: overlap,
    endDate: date(6),
    holdUntil: Date.now() + 60000,
  });
  j.endDate = overlap;
  expect(opportunity(p, j, holdsFor(db.jobs, p.id))).toBeNull();
  expect(() => book(db, p.id, { job: j.id, start: j.due, pct: 100 })).toThrow('This match is no longer available.');
  book(db, p.id, { project: 'Later', start: date(7), pct: 100 });
  hold.holdUntil = Date.now() - 1;
  book(db, p.id, { job: j.id, start: j.due, pct: 100 });
  expect(p.assignments.at(-1).end).toBe(overlap);
});
it('offers the minimum free effort and never suggests splitting a funded whole seat', () => {
  const db = seed(),
    p = db.people[0],
    j = db.jobs[0];
  const weekday = [5,6,7].map(n=>date(n)).find(day=>![0,6].includes(new Date(day).getUTCDay()));
  book(db, p.id, { project: 'Delta', start: weekday, end: weekday, pct: 60 });
  expect(opportunity(p, j, []).effort).toBe(40);
  expect(opportunity(p, { ...j, sources: { 1: 'open' } }, [])).toBeNull();
  const id = book(db, p.id, { job: j.id, start: j.due, pct: 40 });
  expect(gap(j)).toBe(2.6);
  release(db, p.id, id, 'New priorities', 'TA Manager');
  expect(gap(j)).toBe(3);
  expect(dayCapacity(p, weekday).free).toBe(40);
  expect(p.allocationHistory[0].reason).toBe('New priorities');
});
it('preserves past work and restricts release history edits', () => {
  const db = seed(),
    p = db.people[0];
  p.ready = date(-3);
  p.assignments.push({ id: 'old', project: 'A', pct: 80, start: date(-2), end: date(2) });
  release(db, p.id, 'old', 'Finished');
  expect(dayCapacity(p, date(-1)).load).toBe(80);
  expect(dayCapacity(p, date()).load).toBe(0);
  const next = structuredClone(db);
  next.people[0].allocationHistory = [];
  expect(() => assertWrite(db, next, policyFor(db, 'member'))).toThrow();
});
