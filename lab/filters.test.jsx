import { fireEvent, render, screen, within } from '@testing-library/react';
import React from 'react';
import { beforeEach, expect, it } from 'vitest';
import { App } from './v2/main.jsx';

beforeEach(() => localStorage.clear());
const show = (path) => {
  history.replaceState({}, '', path);
  return render(React.createElement(App));
};
const tools = (app) => app.container.querySelector('.tools');
const filter = (app, name) => within(tools(app)).queryByRole('combobox', { name });
const choose = (name) => {
  fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
  const box = screen.getByRole('checkbox', { name });
  fireEvent.click(box);
  fireEvent.click(screen.getByRole('button', { name: 'Done' }));
};
const rows = (app) => app.container.querySelectorAll('table.dataTable tbody tr').length;

it('TC1 removes a filter type from the candidate bar', () => {
  const app = show('/candidates?role=ta_manager&lang=en');
  expect(filter(app, 'All sources')).toBeTruthy();
  choose('Source');
  expect(filter(app, 'All sources')).toBeNull();
  expect(filter(app, 'All positions')).toBeTruthy();
  expect(filter(app, 'All skills')).toBeTruthy();
  expect(filter(app, 'Status')).toBeTruthy();
});
it('TC2 adds the recruiter filter and narrows the list with it', () => {
  const app = show('/candidates?role=ta_manager&lang=en');
  expect(filter(app, 'All recruiters')).toBeNull();
  const all = rows(app);
  choose('Assigned recruiter');
  const recruiter = filter(app, 'All recruiters');
  expect(recruiter).toBeTruthy();
  fireEvent.change(recruiter, { target: { value: 'Mai Tran' } });
  expect(location.search).toContain('owner=Mai+Tran');
  expect(rows(app)).toBeGreaterThan(0);
  expect(rows(app)).toBeLessThan(all);
});
it('TC3 remembers the choice per role and restores the default', () => {
  let app = show('/candidates?role=ta_manager&lang=en');
  choose('Source');
  app.unmount();
  app = show('/candidates?role=ta_manager&lang=en');
  expect(filter(app, 'All sources')).toBeNull();
  app.unmount();
  app = show('/candidates?role=recruiter&lang=en');
  expect(filter(app, 'All sources')).toBeTruthy();
  app.unmount();
  app = show('/candidates?role=ta_manager&lang=en');
  fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
  fireEvent.click(screen.getByRole('button', { name: 'Back to default' }));
  fireEvent.click(screen.getByRole('button', { name: 'Done' }));
  expect(filter(app, 'All sources')).toBeTruthy();
});
it('TC4 clears the value of a filter type that is removed', () => {
  const app = show('/candidates?role=ta_manager&lang=en&skill=Figma');
  const narrowed = rows(app);
  choose('Skills');
  expect(location.search).not.toContain('skill=');
  expect(filter(app, 'All skills')).toBeNull();
  expect(rows(app)).toBeGreaterThan(narrowed);
});
it('keeps the search box out of the chooser', () => {
  show('/candidates?role=ta_manager&lang=en');
  fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
  const names = screen.getAllByRole('checkbox').map((x) => x.closest('label').textContent);
  expect(names).toEqual([
    'Status',
    'Position',
    'Source',
    'Skills',
    'Assigned recruiter',
    'Seniority',
    'Applied',
  ]);
});

it('TC5 gives the request queue its own filter types and clears them on reset', () => {
  const app = show('/demand?role=ta_manager&lang=en');
  expect(filter(app, 'Filter by Recruiter')).toBeTruthy();
  expect(filter(app, 'Filter by Requester')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Recruiter' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Requester' }));
  fireEvent.click(screen.getByRole('button', { name: 'Done' }));
  expect(filter(app, 'Filter by Recruiter')).toBeNull();
  const requester = filter(app, 'Filter by Requester');
  expect(requester).toBeTruthy();
  const all = app.container.querySelectorAll('.taQueue tbody tr').length;
  const pick = [...requester.options].find((o) => o.value)?.value;
  if (pick) {
    fireEvent.change(requester, { target: { value: pick } });
    expect(app.container.querySelectorAll('.taQueue tbody tr').length).toBeLessThanOrEqual(all);
    fireEvent.click(within(tools(app)).getByRole('button', { name: 'Reset' }));
    expect(filter(app, 'Filter by Requester').value).toBe('');
  }
});
it('adds project, recruiter and due date to the positions list', () => {
  const app = show('/positions?role=ta_manager&lang=en');
  expect(filter(app, 'All projects')).toBeNull();
  const all = rows(app);
  fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
  for (const name of ['Project', 'Recruiter', 'Due date'])
    fireEvent.click(screen.getByRole('checkbox', { name }));
  fireEvent.click(screen.getByRole('button', { name: 'Done' }));
  expect(filter(app, 'Due date')).toBeTruthy();
  fireEvent.change(filter(app, 'All recruiters'), { target: { value: 'Mai Tran' } });
  expect(rows(app)).toBeGreaterThan(0);
  expect(rows(app)).toBeLessThan(all);
  fireEvent.click(within(tools(app)).getByRole('button', { name: 'Reset' }));
  expect(rows(app)).toBe(all);
});
it('adds a project filter to the approval list', () => {
  const app = show('/approvals?role=cpo&lang=en');
  fireEvent.click(screen.getByRole('button', { name: 'Table' }));
  expect(filter(app, 'All skills')).toBeTruthy();
  expect(filter(app, 'All projects')).toBeNull();
  choose('Project');
  expect(filter(app, 'All projects')).toBeTruthy();
});

it('TC6 offers status, position and round on the interviews list and no entry for search', () => {
  const app = show('/interviews?role=ta_manager&lang=en');
  expect(filter(app, 'Interview status')).toBeTruthy();
  expect(filter(app, 'All positions')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
  const names = screen.getAllByRole('checkbox').map((x) => x.closest('label').textContent);
  expect(names).toEqual(['Interview status', 'Position', 'Round']);
  fireEvent.click(screen.getByRole('checkbox', { name: 'Position' }));
  fireEvent.click(screen.getByRole('button', { name: 'Done' }));
  expect(filter(app, 'All positions')).toBeTruthy();
  expect(within(tools(app)).getByRole('textbox', { name: 'Search interviews' })).toBeTruthy();
});
it('adds a position filter to onboarding', () => {
  const app = show('/onboarding?role=ta_manager&lang=en');
  expect(filter(app, 'All positions')).toBeNull();
  choose('Position');
  expect(filter(app, 'All positions')).toBeTruthy();
});
it('adds level to the skills matrix and level and project to the bench', () => {
  let app = show('/skills?role=ta_manager&lang=en');
  choose('Seniority');
  expect(filter(app, 'All levels')).toBeTruthy();
  app.unmount();
  app = show('/bench?role=ta_manager&lang=en');
  expect(filter(app, 'Availability filter')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Seniority' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Availability' }));
  fireEvent.click(screen.getByRole('button', { name: 'Done' }));
  expect(filter(app, 'Availability filter')).toBeNull();
  const level = filter(app, 'All levels');
  const all = app.container.querySelectorAll('.resourceView tbody tr').length;
  fireEvent.change(level, { target: { value: 'Senior' } });
  expect(app.container.querySelectorAll('.resourceView tbody tr').length).toBeLessThan(all);
});
