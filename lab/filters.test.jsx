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
