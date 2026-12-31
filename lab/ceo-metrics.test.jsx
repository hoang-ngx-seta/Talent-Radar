import React from 'react';
import { peoplePages, lockedPages } from './v2/locks.js';
import { it, expect } from 'vitest';
import { fireEvent, render, within } from '@testing-library/react';
import { App } from './v2/main.jsx';
import { durations } from './v2/HiringPerformance.jsx';
import { ceoRows, summarize } from './v2/ceoMetrics.js';

const job = { gate: 'Approved', qty: 1, filled: 1, due: '2026-12-20', completedAt: '2026-12-19',
  monthly: 4000, cost: 2400, project: 'One', title: 'Developer' };
const metrics = (jobs, hide = '') => ceoRows({
  jobs: jobs.map((j, id) => ({ ...job, id, ...j })),
  people: [], candidates: [], db: { rules: { margin: 30, overhead: 20 } },
  access: { forJob: () => ({ field: k => k !== hide ? 1 : 0 }) },
}, '2026-12-31');

it('weights GM by planned revenue and counts only due requests with known results', () => {
  const rows = metrics([{}, { qty: 3, cost: 3200 }]);
  expect(summarize(rows)).toMatchObject({ revenue: 16000, cost: 12000, margin: .25, due: 2, onTime: 1 });
  expect(summarize(metrics([{ completedAt: null }, { due: '2027-02-01' },
    { completedAt: '2026-12-23' }]))).toMatchObject({ due: 1, onTime: 0 });
});
it('protects financial fields and counts shared revenue only once', () => {
  expect(summarize(metrics([{}], 'margin')).margin).toBeNull();
  const shared = { contractRef: 'P', contractValue: 20000, pricingModel: 'Fixed Price', months: 2 };
  const rows = metrics([shared, shared]);
  expect(summarize(rows)).toMatchObject({ revenue: 10000, cost: 4800, margin: .52 });
  expect(summarize(rows, true).margin).toBeNull();
});
it('opens a project, switches to positions and filters past deadlines', () => {
  for (const page of peoplePages) lockedPages.add(page);
  localStorage.clear();
  history.replaceState({}, '', '/?role=ceo&lang=en&section=progress');
  render(<App />);
  const panel = document.querySelector('.ceoMetrics');
  const ui = within(panel);
  fireEvent.click(ui.getByText('Commerce Canal', {selector:'button'}));
  expect(panel.querySelectorAll('.metricJob')).toHaveLength(2);
  fireEvent.click(ui.getByRole('button', { name: 'Position' }));
  expect(ui.getByText('Frontend Engineer')).toBeTruthy();
  const months = [...ui.getByLabelText('Hiring deadline').options].map((o) => o.value);
  expect(months[0]).toBe('');
  expect(months.slice(1).every((m) => /^\d{4}-\d{2}$/.test(m))).toBe(true);
  const all = panel.querySelectorAll('tbody tr').length;
  fireEvent.change(ui.getByLabelText('Hiring deadline'), { target: { value: months.at(-1) } });
  expect(panel.querySelectorAll('tbody tr').length).toBeLessThan(all);
  expect(ui.queryByText('No requests due in this period.')).toBeNull();
});

it('keeps add and status filtering together on the former external tab', () => {
  for (const page of peoplePages) lockedPages.add(page);
  localStorage.clear();
  history.replaceState({}, '', '/demand?role=cpo&lang=en&modal=job&id=j1&tab=external');
  render(<App />);
  const dialog = within(document.querySelector('dialog'));
  expect(dialog.queryByRole('tab', { name: 'External candidates' })).toBeNull();
  expect(dialog.getByRole('tab', { name: 'Candidates' })).toHaveAttribute('aria-selected', 'true');
  const pane = within(document.querySelector('.jobPipeline'));
  expect(pane.getByRole('button', { name: 'Add candidate' })).toBeTruthy();
  fireEvent.change(pane.getByRole('combobox'), { target: { value: 'Offer' } });
  expect(document.querySelectorAll('.jobPipeline tbody tr')).toHaveLength(1);
  fireEvent.change(pane.getByRole('combobox'), { target: { value: 'all' } });
  expect(document.querySelectorAll('.jobPipeline tbody tr')).toHaveLength(3);
});

it.each(['ceo', 'cpo', 'ta_manager'])('only shows applicable job actions for %s', role => {
  for (const page of peoplePages) lockedPages.add(page);
  localStorage.clear();
  history.replaceState({}, '', '/demand?role=' + role + '&lang=vi&modal=job&id=j1&tab=manage');
  render(<App />);
  const dialog = within(document.querySelector('dialog'));
  if (role === 'ceo') {
    expect(document.querySelector('[data-pane=manage]')).toBeNull();
    expect(dialog.getByRole('tab', { name: 'Yêu cầu' })).toHaveAttribute('aria-selected','true');
  } else if (role === 'cpo') {
    expect(dialog.getByRole('tab', { name: 'Sửa JD và phỏng vấn' })).toHaveAttribute('aria-selected','true');
    expect(document.querySelector('.singleEdit[open] textarea[name=description]')).toBeTruthy();
  } else {
    expect(dialog.getByRole('tab', { name: 'Điều chỉnh' })).toHaveAttribute('aria-selected','true');
    expect(dialog.getByRole('button', { name: 'Tạm dừng tuyển' })).toBeTruthy();
  }
});


it('scopes the CEO charts and financial totals to the same hiring request', () => {
  for (const page of peoplePages) lockedPages.add(page);
  localStorage.clear();
  history.replaceState({}, '', '/?role=ceo&lang=en&section=bi');
  render(<App />);
  const ui = within(document.querySelector('.decision'));
  fireEvent.change(ui.getByLabelText('Project'), {target:{value:'Commerce Canal'}});
  // All applicants, including the declined application, count in the conversion denominator.
  expect(document.querySelector('.reachChart strong')).toHaveTextContent('5');
  fireEvent.change(ui.getByLabelText('Hiring request'), {target:{value:'j2'}});
  expect(document.querySelector('.reachChart strong')).toHaveTextContent('4');
  expect(document.querySelector('.metricTotal')).toHaveTextContent('$24,000');
  fireEvent.change(ui.getByLabelText('Source metric'), {target:{value:'spend'}});
  expect(document.querySelector('.sourceChart')).toHaveTextContent('Only applications with a recorded cost');
});

it('separates total time to hire, elapsed stages and pending work', () => {
  const history = [{stage:'Attached',at:'2026-11-04'}, {stage:'Screening',at:'2026-11-06'}];
  const data = durations([
    {stage:'Hired',applied:'2026-11-04',since:'2026-11-14',history},
    {stage:'Interview',applied:'2026-11-02',since:'2026-11-13'},
    {stage:'Hired',applied:'2026-11-12',since:'2026-11-11'},
  ], '2026-11-16');
  expect(data.cycle).toBe(10);
  expect(data.closed).toEqual([{stage:'Attached',days:2},{stage:'Screening',days:8}]);
  expect(data.waiting).toEqual([{stage:'Interview',days:3}]);
});
