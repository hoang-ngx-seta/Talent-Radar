import React from 'react';
import { render, fireEvent, within } from '@testing-library/react';
import { it, expect, vi } from 'vitest';
import { App } from './v2/main.jsx';
import { requests, skills, workforce, intervals, hiringSeries } from './v2/hmStats.js';
const march = { start: '2032-03-01', end: '2032-03-30' };
const j = {
  id: 'j',
  client: 'Aeris',
  gate: 'Approved',
  qty: 2,
  filled: 2,
  skills: ['Go'],
  minimum: { Go: 4 },
  due: '2032-03-10',
  createdAt: '2032-02-29',
};
it('groups submissions and full staffing separately across a leap day', () => {
  const hires = [
    { id: 'c', job: 'j', stage: 'Hired', since: '2032-03-06', onboarding: { start: '2032-03-12' } },
  ];
  const people = [
    { id: 'hire-c', assignments: [{ job: 'j', pct: 100, start: '2032-03-12' }] },
    { id: 'p', assignments: [{ job: 'j', bookedAt: '2032-03-03', start: '2032-03-07', pct: 100 }] },
  ];
  const rows = requests([j], people, hires, '2032-03-30');
  expect(rows[0].completed).toBe('2032-03-06');
  expect(rows[0].ready).toBe('2032-03-12');
  expect(rows[0].staff).toHaveLength(1);
  const ranges = intervals('2032-03-06', true, 2);
  expect(hiringSeries(rows, ranges, false).map((p) => p.values)).toEqual([
    [1, 0],
    [0, 1],
  ]);
  expect(hiringSeries(rows, ranges, true).map((p) => p.values)).toEqual([
    [2, 0],
    [0, 2],
  ]);
});
it('counts 22 weekdays as one MM and does not duplicate partially staffed people', () => {
  const people = [{ ready: march.start, assignments: [{ ...march, project: 'Aeris', pct: 50 }] }];
  expect(workforce(people, [], march, '', true, march.start).values).toEqual([0.5, 0.5, 0, 0]);
  expect(workforce(people, [], march, '', false, march.start).values).toEqual([1, 0, 0, 0]);
  expect(workforce(people, [], march, 'Aeris', true, march.start).values).toEqual([0.5, 0, 0, 0]);
  expect(workforce(people, [], march, 'AVIA', true, march.start).values).toEqual([0, 0, 0, 0]);
});
it('reserves the strongest people for higher requirements and separates unknown levels', () => {
  const people = [3, 4, null].map((Go) => ({ skills: ['Go'], levels: { Go } }));
  const [row] = skills(people, [{ ...j, minimum: { Go: 3 }, qty: 1 }, j], 3);
  expect(row.short).toBe(1);
  expect(row.groups[0]).toHaveLength(1);
  expect(row.qualified).toHaveLength(2);
});
it('excludes busy people from shortfall coverage and keeps existing assignees', () => {
  const people = ['j', 'other'].map((job) => ({
    skills: ['Go'],
    levels: { Go: 4 },
    ready: march.start,
    assignments: [{ ...march, job, pct: 100 }],
  }));
  expect(skills(people, [j], 3, march.start, march.end)[0].short).toBe(1);
  expect(
    hiringSeries(requests([{ ...j, createdAt: null }], [], [], march.end), [march], false)[0]
      .values,
  ).toEqual([null, null]);
});
it('keeps a manager’s project selection across dashboard tabs and language changes', () => {
  localStorage.clear();
  window.scrollTo = vi.fn();
  history.replaceState({}, '', '/?role=hiring_manager&lang=en');
  const { container } = render(<App />);
  const view = within(container.querySelector('.hmOverview'));
  expect(view.queryByText('Commerce Canal')).toBeNull();
  fireEvent.change(view.getByLabelText('Filter projects'), { target: { value: 'Aeris' } });
  expect(view.queryByText('Business Analyst')).toBeNull();
  fireEvent.click(view.getByText('Week'));
  fireEvent.click(view.getByText('People'));
  fireEvent.click(view.getByText('Workforce'));
  expect(view.getByLabelText('Filter projects').value).toBe('Aeris');
  fireEvent.click(view.getByText('Person-months'));
  fireEvent.click(within(container).getAllByText('VIE')[0]);
  expect(view.getByLabelText('Lọc dự án').value).toBe('Aeris');
  expect(view.getByText('Tháng công').getAttribute('aria-pressed')).toBe('true');
});
