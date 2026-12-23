import { expect, it } from 'vitest';
import { migrateHiringGroups } from './v2/hiringGroups.js';
import React from 'react';
import { render } from '@testing-library/react';
import { Language, language } from './v2/i18n.js';
import { HiringQuantities } from './v2/Flows.jsx';
import {
  hiringLimit,
  hiringSnapshot,
  restoreHiringPlan,
  selectApprovedTerms,
} from './v2/hiringLimits.js';
import { extendApproval } from './v2/commitments.js';
import { date } from './v2/seatDates.js';

function legacy() {
  return {
    jobs: [
      {
        id: 'J',
        qty: 5,
        funded: 5,
        filled: 1,
        taken: [1],
        budget: 40,
        seatPlan: Array.from({ length: 5 }, (_, i) => ({ id: String(i), until: '2030-05-01' })),
      },
    ],
    candidates: [{ id: 'A', job: 'J', stage: 'Offer', offer: { state: 'Sent' }, seat: 2 }],
    people: [{ assignments: [{ job: 'J', seat: 1 }] }],
  };
}
it('TC1 migrates once and preserves assignments and active offers', () => {
  const old = legacy(),
    db = migrateHiringGroups(old);
  expect(migrateHiringGroups(db)).toEqual(db);
  const groups = db.jobs[0].hiringGroups;
  expect(groups).toHaveLength(1);
  expect(groups[0]).toMatchObject({ quantity: 5, filled: 1 });
  expect(db.candidates[0].groupId).toBe(groups[0].id);
  expect(db.people[0].assignments[0].groupId).toBe(groups[0].id);
  expect(old.candidates[0].seat).toBe(2);
  old.candidates[0].seat = 1;
  expect(() => migrateHiringGroups(old)).toThrow(/reconcile/);
  expect(old.jobs[0].taken).toEqual([1]);
});
it('TC2 separates salary ceilings and expiry dates within one job', () => {
  const old = legacy();
  old.jobs[0].costRows = [40, 40, 40, 50, 50].map((high) => ({ high }));
  const groups = () => migrateHiringGroups(old).jobs[0].hiringGroups;
  expect(groups().map((g) => [g.quantity, g.high, g.until])).toEqual([
    [3, 40, '2030-05-01'],
    [2, 50, '2030-05-01'],
  ]);
  old.jobs[0].seatExpiry = { 5: '2031-01-01' };
  expect(groups().map((g) => g.quantity)).toEqual([3, 1, 1]);
});

it('TC3 separates remaining hires from outstanding offers without double counting', () => {
  const db = legacy(),
    job = db.jobs[0],
    c = db.candidates[0];
  Object.assign(job, { gate: 'Approved', qty: 3, funded: 3, seatPlan: undefined });
  const limits = () => hiringLimit(db, job);
  expect(limits()).toMatchObject({ remaining: 2, sendable: 1 });
  c.offer.expires = date(-1);
  expect(limits().sendable).toBe(2);
  c.offer.state = 'Accepted';
  expect(limits().sendable).toBe(1);
  c.offer.state = 'Declined';
  expect(limits().sendable).toBe(2);
  c.offer.state = 'Accepted';
  c.stage = 'Hired';
  job.filled++;
  job.taken.push(2);
  expect(limits()).toMatchObject({ remaining: 1, committed: 0, sendable: 1 });
});

it('TC4 extends the matching group, excluding internal assignments and other deadlines', () => {
  const db = legacy(),
    j = db.jobs[0];
  Object.assign(j, {
    gate: 'Approved',
    sources: { 1: 'internal', 2: 'open', 3: 'open', 4: 'open', 5: 'open' },
    seatExpiry: { 2: date(-1), 3: date(-1), 4: date(5), 5: date(5) },
  });
  db.candidates = [];
  const access = {
    identity: 'ceo',
    forJob: () => ({ has: (role) => role === 'ceo' }),
    includesJob: () => true,
  };
  expect(hiringLimit(db, j).sendable).toBe(2);
  extendApproval(j, access, 1, date(10), 'Project extended', date());
  expect(j.seatExpiry).toEqual({ 2: date(10), 3: date(10), 4: date(5), 5: date(5) });
  expect(hiringLimit(db, j).sendable).toBe(4);
  expect(j.filled).toBe(1);
});

it('TC5 shows group details only for differing terms on the same job', () => {
  const db = legacy(),
    j = db.jobs[0];
  j.gate = 'Approved';
  const view = () => (
    <Language.Provider value={language('vi')}>
      <HiringQuantities job={j} db={db} />
    </Language.Provider>
  );
  const ui = render(view());
  expect(ui.queryByRole('list')).toBeNull();
  expect(ui.container.textContent).toContain('Có thể gửi thêm Offer 3');
  j.costRows = [40, 40, 40, 50, 50].map((high) => ({ high }));
  ui.rerender(view());
  expect(ui.getAllByRole('listitem')).toHaveLength(2);
  expect(ui.container.textContent).not.toMatch(/suất|seat/i);
  ui.unmount();
});

it('round-trips quantity data and nonconsecutive matching approvals through storage', () => {
  const db = legacy(),
    j = db.jobs[0];
  j.gate = 'Approved';
  j.seatPlan.forEach((p, i) => (p.id = 'J-' + (i + 1)));
  j.costRows = [40, 50, 40, 50, 40].map((high) => ({ high }));
  const stored = JSON.parse(JSON.stringify(hiringSnapshot(db)));
  expect(stored.jobs[0].quantityPlan.groups.map((g) => g.quantity)).toEqual([3, 2]);
  expect(stored.candidates[0].seat).toBeUndefined();
  expect(hiringLimit(stored, stored.jobs[0]).sendable).toBe(3);
  restoreHiringPlan(stored.jobs[0], stored);
  expect(stored).toEqual(db);
  const second = { id: 'B', job: j.id, seat: 2 };
  selectApprovedTerms(db, j, second, true);
  expect(second.seat).toBe(4);
  j.taken.push(4);
  expect(() => selectApprovedTerms(db, j, second, true)).toThrow(/committed/);
});
